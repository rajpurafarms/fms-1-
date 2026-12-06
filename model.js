import {randomUUID} from 'node:crypto';

export const initial = () => ({fields:[], templates:[], cycles:[], tasks:[], items:[], batches:[], work:[]});
export const today = () => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date());
const id = () => randomUUID();
function requireThat(ok,message) { if (!ok) throw Object.assign(new Error(message),{status:400}); }
function name(v) { requireThat(typeof v==='string' && v.trim().length>0 && v.length<=120,'Enter a name.'); return v.trim(); }
function num(v,min=0,max=1e9) {
  requireThat(v!=='' && v!=null && Number.isFinite(Number(v)) && Number(v)>=min && Number(v)<=max,'Enter a valid number.');
  return Number(v);
}
function date(v) {
  requireThat(typeof v==='string' && /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v,'Select a valid date.');
  return v;
}
function addDays(v,n) { return new Date(Date.parse(v)+n*86400000).toISOString().slice(0,10); }
function find(list,key) {
  const row=list.find(r=>r.id===key);
  requireThat(row,'Select a valid record.');
  return row;
}
function effective(rows,day) { return rows.filter(r=>r.date<=day).sort((a,b)=>b.date.localeCompare(a.date))[0]; }
const rounded = (v,d=1e6) => Math.round(v*d)/d;

export function view(s,role) {
  const tasks=s.tasks.map(t=>{
    const cycle=find(s.cycles,t.cycle);
    return {...t,field:find(s.fields,cycle.field).label,crop:cycle.crop,
      blocked: Boolean(t.previous && find(s.tasks,t.previous).status!=='Finished'),
      overdue:t.status!=='Finished' && t.end<today()};
  });
  if(role==='manager') return {role,today:today(),tasks,items:s.items,fields:s.fields.map(({id,label})=>({id,label}))};
  const inventory=s.items.map(i=>({...i,onHand:rounded(s.batches.filter(b=>b.item===i.id).reduce((a,b)=>a+b.remaining,0))}));
  return {...s,role,today:today(),tasks,inventory};
}

export function apply(s,role,a) {
  if(role!=='admin' && a.type!=='work') throw Object.assign(new Error('Admin access required.'),{status:403});
  switch(a.type) {
    case 'field':
      s.fields.push({id:id(),label:name(a.label),acres:num(a.acres,.001)});
      break;
    case 'template': {
      const start=num(a.start,-365,1000), end=num(a.end,start,1000);
      requireThat(Number.isInteger(start)&&Number.isInteger(end)&&((start<0)===(end<0)),'Use whole days in the same planting stage.');
      const variety=name(a.variety);
      const previous=a.previous ? find(s.templates,a.previous) : null;
      requireThat(!previous || previous.variety===variety,'Use a prerequisite from the same variety.');
      s.templates.push({id:id(),variety,label:name(a.label),start,end,previous:previous?.id});
      break;
    }
    case 'cycle': {
      const field=find(s.fields,a.field);
      requireThat(!s.cycles.some(c=>c.field===field.id && !c.finished),'This field has an active cycle.');
      const variety=name(a.variety);
      requireThat(s.templates.some(t=>t.variety===variety),'Add a schedule template for this variety first.');
      const cycle={id:id(),field:field.id,variety,crop:name(a.crop),secondary:a.secondary?.trim()?name(a.secondary):'',planned:date(a.planned),actual:null,splits:[]};
      cycle.splits.push({date:date(a.effective),main:cycle.secondary?num(a.main,0,100):100});
      s.cycles.push(cycle);
      schedule(s,cycle,false);
      break;
    }
    case 'plant': {
      const c=find(s.cycles,a.cycle);
      requireThat(!c.actual&&!c.finished,'This cycle already has an actual planting date or is closed.');
      const day=date(a.date);
      requireThat(day<=today(),'Actual planting cannot be in the future.');
      c.actual=day;
      schedule(s,c,true);
      break;
    }
    case 'finish': {
      const c=find(s.cycles,a.cycle);
      requireThat(c.actual&&!c.finished,'Only an active planted cycle can close.');
      requireThat(s.tasks.filter(t=>t.cycle===c.id).every(t=>t.status==='Finished'),'Complete the cycle tasks first.');
      c.finished=true;
      break;
    }
    case 'split': {
      const c=find(s.cycles,a.cycle), day=date(a.date);
      requireThat(c.secondary&&!c.splits.some(r=>r.date===day),'Use an intercropped cycle and a new effective date.');
      c.splits.push({date:day,main:num(a.main,0,100)});
      break;
    }
    case 'rate': {
      const day=date(a.date);
      s.rates??=[];
      requireThat(!s.rates.some(r=>r.date===day),'A labor rate already starts on that date.');
      s.rates.push({date:day,hourly:num(a.hourly)});
      break;
    }
    case 'item': {
      const unit=name(a.unit);
      requireThat(['kg','L','bags','bottles'].includes(unit),'Select an input unit.');
      s.items.push({id:id(),label:name(a.label),unit});
      break;
    }
    case 'purchase': {
      const item=find(s.items,a.item);
      const day=date(a.date);
      requireThat(day<=today(),'Purchase date cannot be in the future.');
      s.batches.push({id:id(),item:item.id,date:day,remaining:num(a.quantity,.000001),price:num(a.price)});
      break;
    }
    case 'work': {
      const day=date(a.date);
      requireThat(day<=today(),'Activity date cannot be in the future.');
      const task=find(s.tasks,a.task), cycle=find(s.cycles,task.cycle);
      requireThat(!cycle.finished && task.status!=='Finished','This task is already closed.');
      if(task.previous) {
        const prerequisite=find(s.tasks,task.previous);
        requireThat(prerequisite.status==='Finished' && prerequisite.finishedOn<=day,'Finish the prerequisite on or before the activity date.');
      }
      requireThat(['In Progress','Finished'].includes(a.status),'Select a valid task status.');
      if(task.lastActivity) requireThat(day>=task.lastActivity,'Use an activity date on or after the previous entry for this task.');
      const split=effective(cycle.splits,day);
      requireThat(split,'Ask the Admin to set crop splits for the activity date.');
      const hours=num(a.hours,0,24), rate=effective(s.rates??[],day);
      requireThat(hours===0 || rate,'Ask the Admin to set a labor rate for the activity date.');
      requireThat(Array.isArray(a.inputs)&&a.inputs.length<=5,'Enter up to five inputs.');
      const allocations=[];
      for(const input of a.inputs) {
        const item=find(s.items,input.item);
        let remaining=num(input.quantity,.000001);
        const batches=s.batches.filter(b=>b.item===item.id && b.date<=day && b.remaining>0).sort((a,b)=>a.date.localeCompare(b.date));
        for(const batch of batches) {
          const quantity=Math.min(remaining,batch.remaining);
          batch.remaining=rounded(batch.remaining-quantity);
          remaining=rounded(remaining-quantity);
          allocations.push({batch:batch.id,item:item.id,quantity,unitPrice:batch.price});
          if(remaining===0) break;
        }
        requireThat(remaining===0,'Insufficient dated stock for '+item.label+'.');
      }
      const labor=rounded(hours*(rate?.hourly??0),100);
      const materials=rounded(allocations.reduce((sum,b)=>sum+b.quantity*b.unitPrice,0),100);
      const total=rounded(labor+materials,100);
      const mainCost=rounded(total*split.main/100,100);
      s.work.push({id:id(),task:task.id,cycle:cycle.id,date:day,status:a.status,hours,hourly:rate?.hourly,
        crop:cycle.crop,secondary:cycle.secondary,mainPercent:split.main,allocations,labor,materials,total,mainCost,secondaryCost:rounded(total-mainCost,100)});
      task.status=a.status;
      task.lastActivity=day;
      if(a.status==='Finished') task.finishedOn=day;
      break;
    }
    default: requireThat(false,'Unknown action.');
  }
}

function schedule(s,c,planted) {
  const templates=s.templates.filter(t=>t.variety===c.variety && (t.start>=0)===planted);
  for(const t of templates) {
    const previous=t.previous?s.tasks.find(r=>r.cycle===c.id&&r.template===t.previous):null;
    requireThat(!t.previous || previous,'A prerequisite must be scheduled before its dependent task.');
    const anchor=planted?c.actual:c.planned;
    s.tasks.push({id:id(),cycle:c.id,template:t.id,label:t.label,start:addDays(anchor,t.start),end:addDays(anchor,t.end),previous:previous?.id,status:'Not Started',assignee:'Farm Manager'});
  }
}
