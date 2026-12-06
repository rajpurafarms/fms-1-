import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import api from './api/farm.js';

process.env.FARM_LOCAL='1';
const port=Number(process.env.PORT||3000);
const files={'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/style.css':['style.css','text/css']};
createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost:'+port);
    if(url.pathname==='/api/farm') {
      const params={method:req.method,headers:req.headers};
      if(req.method==='POST') {params.body=req;params.duplex='half';}
      const response=await api.fetch(new Request(url,params));
      res.writeHead(response.status,Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    const entry=files[url.pathname];
    if(!entry) {res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':entry[1]});
    res.end(await readFile(new URL('./public/'+entry[0],import.meta.url)));
  } catch {res.writeHead(500).end();}
}).listen(port,'127.0.0.1',()=>console.log('Farm Manager at http://localhost:'+port));
