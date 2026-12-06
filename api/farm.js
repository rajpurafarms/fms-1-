import {createHmac,timingSafeEqual} from 'node:crypto';
import {readFile,writeFile,rename} from 'node:fs/promises';
import {initial,view,apply} from '../model.js';

let pool;
let localQueue=Promise.resolve();
async function withState(action) {
  if(process.env.DATABASE_URL) {
    if(!pool) {
      const {Pool}=await import('pg');
      pool=new Pool({connectionString:process.env.DATABASE_URL,max:2});
    }
    await pool.query('CREATE TABLE IF NOT EXISTS farm_state (id integer PRIMARY KEY, data jsonb NOT NULL)');
    await pool.query('INSERT INTO farm_state VALUES (1,$1) ON CONFLICT DO NOTHING',[initial()]);
    const client=await pool.connect();
    try {
      await client.query('BEGIN');
      const {rows:[row]}=await client.query('SELECT data FROM farm_state WHERE id=1 FOR UPDATE');
      const result=action(row.data);
      if(result.write) await client.query('UPDATE farm_state SET data=$1 WHERE id=1',[row.data]);
      await client.query('COMMIT');
      return result.body;
    } catch(error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
  }
  if(process.env.FARM_LOCAL!=='1' || process.env.VERCEL) throw Error('DATABASE_URL required');
  const run=localQueue.then(async()=>{
    const file=process.env.FARM_STATE_FILE||'.farm-state.json';
    let state=initial();
    try {state=JSON.parse(await readFile(file,'utf8'));} catch(e) {if(e.code!=='ENOENT') throw e;}
    const result=action(state);
    if(result.write) {
      await writeFile(file+'.tmp',JSON.stringify(state),{mode:0o600});
      await rename(file+'.tmp',file);
    }
    return result.body;
  });
  localQueue=run.catch(()=>{});
  return run;
}

function equal(a,b) {
  const x=Buffer.from(a??''), y=Buffer.from(b??'');
  return x.length===y.length&&timingSafeEqual(x,y);
}
const json=(body,status=200,headers={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store',...headers}});
const sign=(v,key)=>createHmac('sha256',key).update(v).digest('base64url');

export default {async fetch(req) {
  const {FARM_ADMIN_PASSWORD:admin,FARM_MANAGER_PASSWORD:manager,FARM_SESSION_SECRET:key}=process.env;
  if(!admin || !manager || admin===manager || !key || Math.min(admin.length,manager.length)<12 || key.length<32)
    return json({error:'Set the server credentials before opening the app.'},503);
  const secure=new URL(req.url).protocol==='https:'||process.env.VERCEL ? '; Secure':'';
  const cookie='farm_session=';
  const cookieFlags='; Path=/; HttpOnly; SameSite=Strict'+secure;
  try {
    if(!['GET','POST'].includes(req.method)) return json({error:'Method unavailable.'},405);
    if(req.method==='POST'&&!req.headers.get('content-type')?.startsWith('application/json')) return json({error:'JSON required.'},415);
    let body=null;
    if(req.method==='POST') {
      const raw=await req.text();
      if(raw.length>20000) return json({error:'Entry is too large.'},413);
      try { body=JSON.parse(raw); } catch {return json({error:'Invalid entry.'},400);}
      if(!body || typeof body!=='object') return json({error:'Invalid entry.'},400);
    }
    if(body?.type==='login') {
      const role=body.role;
      if(!['admin','manager'].includes(role)||typeof body.password!=='string'||!equal(body.password,role==='admin'?admin:manager))
        return json({error:'Incorrect role or password.'},401);
      const expires=Date.now()+8*60*60*1000;
      const token=role+'.'+expires;
      return json({role},200,{'Set-Cookie':cookie+token+'.'+sign(token,key)+'; Max-Age=28800'+cookieFlags});
    }
    if(body?.type==='logout') return json({},200,{'Set-Cookie':cookie+'; Max-Age=0'+cookieFlags});
    const [role,expires,signature]=(req.headers.get('cookie')??'').split(/;\s*/).find(c=>c.startsWith(cookie))?.slice(cookie.length).split('.')??[];
    if(!['admin','manager'].includes(role)||!(Number(expires)>Date.now())||!equal(signature,sign(role+'.'+expires,key)))
      return json({error:'Sign in to continue.'},401);
    return json(await withState(state=>{
      if(body) apply(state,role,body);
      return {write:Boolean(body),body:view(state,role)};
    }));
  } catch(error) {
    if(!error.status) console.error(error);
    return json({error:error.status?error.message:'The app could not save or load this request.'},error.status??500);
  }
}};
