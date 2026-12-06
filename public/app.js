const app=document.querySelector('#app');
const message=document.querySelector('#message');
const logout=document.querySelector('#logout');
let state, tab='Tasks';
const esc=(value='')=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const amt=value=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(value);
const list=(rows,display='label')=>rows.map(row=>[row.id,typeof display==='function'?display(row):row[display]]);
const field=(label,name,type='text',attrs='required')=>'<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" '+attrs+'></label>';
const date=(label,name='date',past=false)=>field(label,name,'date','required'+(past?' max="'+state.today+'"':''));
const number=(label,name,min='0',step='any')=>field(label,name,'number','required min="'+min+'" step="'+step+'"');
const select=(label,name,options,optional=false)=>'<label>'+esc(label)+'<select name="'+name+'" '+(optional?'':'required')+'><option value="">'+(optional?'None':'Select')+'</option>'+options.map(([value,label])=>'<option value="'+esc(value)+'">'+esc(label)+'</option>').join('')+'</select></label>';
const form=(type,fields,label)=>'<form data-type="'+type+'">'+fields+'<button class="primary">'+label+'</button></form>';
const box=(title,body)=>'<details><summary>'+title+'</summary>'+body+'</details>';
const grid=body=>'<div class="grid">'+body+'</div>';
const table=(columns,rows)=>rows.length?'<div class="table"><table><thead><tr>'+columns.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p>No entries yet.</p>';
function notify(text='',error=false) {message.textContent=text;message.className=error?'error':'';}
async function request(body) {
  const res=await fetch('/api/farm',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
  const data=await res.json();
  if(!res.ok) throw Object.assign(new Error(data.error),{status:res.status});
  return data;
}
function render() {
  logout.hidden=!state;
  if(!state) {
    app.innerHTML='<section class="card login"><h1>Sign in</h1>'+form('login',select('Role','role',[['admin','Admin'],['manager','Farm Manager']])+field('Password','password','password','required autocomplete="current-password"'),'Sign in')+'</section>';
    return;
  }
  const pages=state.role==='admin'?['Tasks','Crop setup','Inventory','Crop costs']:['Tasks'];
  app.innerHTML='<h1>'+esc(tab)+'</h1>'+(pages.length>1?'<nav aria-label="Sections">'+pages.map(p=>'<button data-tab="'+p+'" aria-current="'+(p===tab)+'">'+p+'</button>').join('')+'</nav>':'')+
    ({'Tasks':tasks,'Crop setup':cropSetup,Inventory:inventory,'Crop costs':costs}[tab])();
}
function tasks() {
  const available=state.tasks.filter(t=>t.status!=='Finished').sort((a,b)=>a.end.localeCompare(b.end));
  const late=available.filter(t=>t.overdue).length;
  const due=available.filter(t=>!t.overdue && t.start<=state.today && t.end>=state.today).length;
  const finished=state.tasks.filter(t=>t.status==='Finished');
  return '<p>'+late+' overdue · '+due+' in the current task window</p>'+
    grid(available.map(t=>{
      const badge=t.overdue?'Overdue':t.start<=state.today?'Due now':'Upcoming';
      const inputs=Array.from({length:5},(_,i)=>'<div class="input-row">'+select('Input '+(i+1),'item'+i,list(state.items,row=>row.label+' ('+row.unit+')'),true)+field('Quantity','quantity'+i,'number','min="0.000001" step="any"')+'</div>').join('');
      return '<article class="card"><span class="tag '+(t.overdue?'warn':'')+'">'+badge+'</span><h2>'+esc(t.label)+'</h2><p>'+esc(t.field)+' · '+esc(t.crop)+'<br>'+esc(t.start)+' to '+esc(t.end)+'<br>'+esc(t.assignee)+' · '+esc(t.status)+'</p>'+
        (t.blocked?'<p>Blocked until '+esc(state.tasks.find(p=>p.id===t.previous)?.label)+' is finished.</p>':
        box('Log work',form('work','<input type="hidden" name="task" value="'+esc(t.id)+'">'+date('Actual activity date','date',true)+select('Status','status',[['In Progress','In Progress'],['Finished','Finished']])+number('Total labor hours','hours')+box('Add inputs used',inputs),'Save work')))+'</article>';
    }).join(''))+(available.length?'':'<p>No open tasks.</p>')+box('Completed tasks',table(['Task','Field','Finished'],finished.map(t=>[t.label,t.field,t.finishedOn])));
}
function cropSetup() {
  const cycles=list(state.cycles,c=>state.fields.find(f=>f.id===c.field)?.label+' · '+c.crop);
  return grid(
    box('Add field',form('field',field('Field name','label')+number('Acres','acres','.001'),'Add field'))+
    box('Add task template',form('template',field('Variety','variety')+field('Task name','label')+
      '<small>Use negative days before planned planting, and zero or positive days from actual planting.</small>'+
      number('First day','start','-365','1')+number('Last day','end','-365','1')+
      select('Prerequisite','previous',list(state.templates,t=>t.variety+' · '+t.label),true),'Add template'))+
    box('Plan crop cycle',form('cycle',select('Field','field',list(state.fields))+field('Main crop','crop')+
      select('Variety','variety',[...new Set(state.templates.map(t=>t.variety))].map(v=>[v,v]))+
      field('Secondary crop, if any','secondary','text','')+number('Main crop share (%)','main')+
      date('Split effective from','effective')+date('Planned planting date','planned'),'Plan cycle'))+
    box('Record planting',form('plant',select('Cycle','cycle',cycles.filter(([id])=>!state.cycles.find(c=>c.id===id).actual))+
      date('Actual planting date','date',true),'Record planting'))+
    box('Change crop split',form('split',select('Cycle','cycle',cycles.filter(([id])=>state.cycles.find(c=>c.id===id).secondary))+
      number('Main crop share (%)','main')+date('Effective date'),'Save split'))+
    box('Close crop cycle',form('finish',select('Cycle','cycle',cycles.filter(([id])=>state.cycles.some(c=>c.id===id&&c.actual&&!c.finished))),'Close cycle'))
  )+'<h2>Crop cycles</h2>'+table(['Field','Crop','Variety','Planned','Actual','Status'],state.cycles.map((c,i)=>[state.fields.find(f=>f.id===c.field)?.label,c.crop,c.variety,c.planned,c.actual??'Pending',c.finished?'Closed':'Open']))+
    '<h2>Schedule templates</h2>'+table(['Variety','Task','First day','Last day'],state.templates.map(t=>[t.variety,t.label,t.start,t.end]));
}
function inventory() {
  return grid(
    box('Add farm input',form('item',field('Input name','label')+select('Stock unit','unit',['kg','L','bags','bottles'].map(v=>[v,v])),'Add input'))+
    box('Record purchase batch',form('purchase',select('Input','item',list(state.items,i=>i.label+' ('+i.unit+')'))+date('Purchase date','date',true)+number('Quantity','quantity','.000001')+number('Cost per stock unit (₹)','price'),'Save purchase'))
  )+'<h2>Stock on hand</h2>'+table(['Input','Quantity','Unit'],state.inventory.map(i=>[i.label,i.onHand,i.unit]))+
    '<h2>Purchase batches</h2>'+table(['Input','Purchase date','Quantity left','Cost per stock unit'],state.batches.map(b=>[state.items.find(i=>i.id===b.item)?.label,b.date,b.remaining,amt(b.price)]));
}
function costs() {
  const sum=key=>state.work.reduce((a,w)=>a+w[key],0);
  return grid([['Labor','labor'],['Inputs','materials'],['Total logged cost','total']].map(([label,key])=>'<div class="card"><p>'+label+'</p><h2>'+amt(sum(key))+'</h2></div>').join(''))+
    box('Set effective labor rate',form('rate',date('Effective date')+number('Hourly labor rate (₹)','hourly'),'Save labor rate'))+
    '<h2>Cost by crop cycle</h2>'+table(['Field','Crop','Allocated cost'],state.cycles.flatMap(c=>{
      const work=state.work.filter(w=>w.cycle===c.id);
      const field=state.fields.find(f=>f.id===c.field)?.label;
      return [[field,c.crop,amt(work.reduce((a,w)=>a+w.mainCost,0))],...(c.secondary?[[field,c.secondary,amt(work.reduce((a,w)=>a+w.secondaryCost,0))]]:[])];
    }))+'<h2>Activity cost log</h2>'+table(['Activity date','Task','Rate per hour','Labor','Inputs','Main share','Total'],state.work.map(w=>[w.date,state.tasks.find(t=>t.id===w.task)?.label,w.hourly===undefined?'':amt(w.hourly),amt(w.labor),amt(w.materials),w.mainPercent+'%',amt(w.total)]));
}
app.addEventListener('click',event=>{
  const next=event.target.closest('[data-tab]')?.dataset.tab;
  if(next) {tab=next;notify();render();}
});
app.addEventListener('submit',async event=>{
  event.preventDefault();
  const form=event.target, button=form.querySelector('button');
  const data=Object.fromEntries(new FormData(form));
  data.type=form.dataset.type;
  if(data.type==='work') {
    data.inputs=[];
    for(let i=0;i<5;i++) {
      const item=data['item'+i], quantity=data['quantity'+i];
      if(Boolean(item)!==Boolean(quantity)) {notify('Select an input and enter its quantity together.',true);return;}
      if(item) data.inputs.push({item,quantity});
    }
  }
  button.disabled=true;
  notify();
  try {
    if(data.type==='login') {await request(data);state=await request();tab='Tasks';}
    else {state=await request(data);notify('Saved.');}
    render();
  } catch(error) {notify(error.message,true);}
  finally {button.disabled=false;}
});
logout.addEventListener('click',async()=>{
  try {await request({type:'logout'});state=null;tab='Tasks';notify();render();}
  catch(error) {notify(error.message,true);}
});
try {state=await request();} catch(error) {if(error.status!==401) notify(error.message,true);}
render();
