import {reserveForecast} from './goals.mjs';
import {debtExpenses} from './debts.mjs';
import {recurringRows,validateRecurring,saveRecurring,stopRecurring} from './recurring-income.mjs';
import {uid,copy,fail,post,totals,addSafe,changed} from './model.mjs';
import {creditLedger,isCredit,dueForMonth} from './credit.mjs';
import {paymentExpenses} from './scheduled-payments.mjs';

export const MODES={month:'Текущий месяц',m2:'2 месяца',m3:'3 месяца',m4:'4 месяца',all:'Все долги'};
export const defaultPlanning=()=>({version:1,incomes:[],occurrences:[],links:[],mode:'month',onboarding:'pending'});
export const planning=d=>d.planning||(d.planning={...defaultPlanning(),onboarding:'skipped'});
// Legacy B1 priority preserves the mode actually displayed on Home.
export const planningMode=d=>[d.planning?.mode,d.planning?.lastMode,d.planning?.defaultMode].find(m=>Object.hasOwn(MODES,m))||'month';
export function migratePlanningMode(d){if(!d.planning)return;const p=d.planning;p.mode=planningMode(d);delete p.lastMode;delete p.defaultMode;}
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const int=n=>Number.isSafeInteger(n)&&n>=0;
const actual=o=>o&&!o.cancelled&&!o.pending&&o.kind==='income';
export function validatePlanningShape(d){
 const p=d.planning;if(!p)return;if(p.version!==1||(p.mode!==undefined&&!Object.hasOwn(MODES,p.mode))||(p.defaultMode!==undefined&&!Object.hasOwn(MODES,p.defaultMode))||(p.lastMode!=null&&!Object.hasOwn(MODES,p.lastMode))||!['pending','done','skipped'].includes(p.onboarding))fail('PLANNING');
 for(const [key,max]of [['incomes',200],['occurrences',20000],['links',20000]]){if(!Array.isArray(p[key])||p[key].length>max)fail('SIZE');const ids=new Set();for(const r of p[key]){if(!r||typeof r.id!=='string'||r.id.length>150||ids.has(r.id))fail('PLANNING');ids.add(r.id);}}
 for(const r of p.incomes){if(r.recurringVersion===2)validateRecurring(r);if(typeof r.name!=='string'||!r.name.trim()||r.name.length>100||!int(r.amount)||r.amount<=0||!validDate(r.start)||!['once','monthly','salary-split','daily','weekly','yearly'].includes(r.repeat)||r.end&&(!validDate(r.end)||r.end<r.start)||typeof r.archived!=='boolean')fail('PLANNING');if(r.repeat==='salary-split'&&(!int(r.advanceAmount)||r.advanceAmount<=0||r.advanceAmount>=r.amount||!Number.isInteger(r.advanceDay)||r.advanceDay<1||r.advanceDay>31))fail('PLANNING');if(r.accountId&&!d.accounts.some(a=>a.id===r.accountId&&!isCredit(a))||r.categoryId&&!d.categories.some(c=>c.id===r.categoryId&&c.type==='income'))fail('PLANNING');}
 for(const r of p.occurrences){if(!p.incomes.some(i=>i.id===r.incomeId)||!validDate(r.date)||!int(r.amount)||!['open','closed','skipped'].includes(r.status))fail('PLANNING');}
 const used=new Map();for(const l of p.links){const o=d.operations.find(o=>o.id===l.operationId);if(!o||o.kind!=='income'||typeof l.occurrenceId!=='string'||!p.occurrences.some(x=>x.id===l.occurrenceId)||!int(l.amount)||l.amount<=0)fail('PLANNING');if(actual(o)){used.set(o.id,addSafe(used.get(o.id)||0,l.amount));if(used.get(o.id)>o.amount)fail('PLAN_LINK');}}
}
export function saveIncome(d,input){const p=planning(d),r={id:input.id||uid(),name:input.name.trim(),amount:input.amount,start:input.start,repeat:input.repeat||'once',end:input.end||null,accountId:input.accountId||null,categoryId:input.categoryId||null,archived:!!input.archived,...(input.repeat==='salary-split'?{advanceAmount:input.advanceAmount,advanceDay:input.advanceDay}:{})};const old=p.incomes.findIndex(x=>x.id===r.id);if(old>=0&&p.incomes[old].repeat!==r.repeat&&p.occurrences.some(o=>o.incomeId===r.id))fail('PLAN_REPEAT');if(old<0)p.incomes.push(r);else p.incomes[old]=r;p.onboarding='done';validatePlanningShape(d);return r.id;}
const endMonth=date=>dueForMonth(date,0);
function monthlyDate(month,day){return month+'-'+String(Math.min(day,Number(endMonth(month+'-01').slice(8)))).padStart(2,'0');}
export function incomeOccurrences(d,from,to){
 const p=d.planning||defaultPlanning(),rows=new Map(p.occurrences.map(x=>[x.id,copy(x)]));
 for(const r of p.incomes.filter(r=>!r.deletedAt&&(!r.archived||r.recurringVersion===2))){
  if(r.recurringVersion===2){for(const row of recurringRows(r,from,to)){if(r.stoppedAt&&row.date>=r.stoppedAt)continue;if(!rows.has(row.id))rows.set(row.id,row);}continue;}
  const dates=[];
  if(r.repeat==='once')dates.push(r.start);
  else{let month=(r.start>from?r.start:from).slice(0,7);for(let i=0;i<60&&month<=to.slice(0,7);i++){dates.push(monthlyDate(month,Number(r.start.slice(8))));if(r.repeat==='salary-split')dates.push(monthlyDate(month,r.advanceDay)+'#advance');const [y,m]=month.split('-').map(Number);month=new Date(Date.UTC(y,m,1)).toISOString().slice(0,7);}}
  for(const raw of dates){const advance=raw.endsWith('#advance'),date=raw.split('#')[0];if(date<r.start||r.end&&date>r.end||r.pauses?.some(p=>date>=p.from&&(!p.to||date<p.to)))continue;const part=r.repeat==='salary-split'?(advance?'advance':'main'):null,id=r.id+':'+(r.repeat==='once'?'once':date.slice(0,7))+(part?':'+part:'');if(!rows.has(id))rows.set(id,{id,incomeId:r.id,date,amount:r.repeat==='salary-split'?(advance?r.advanceAmount:r.amount-r.advanceAmount):r.amount,status:'open'});}
 }
 return [...rows.values()].filter(x=>x.date>=from&&x.date<=to).map(x=>{const rule=p.incomes.find(r=>r.id===x.incomeId),received=p.links.filter(l=>l.occurrenceId===x.id&&actual(d.operations.find(o=>o.id===l.operationId))).reduce((n,l)=>addSafe(n,l.amount),0);return {...x,name:(rule?.name||'Планируемый доход')+(x.id.endsWith(':advance')?' (аванс)':x.id.endsWith(':main')?' (основная часть)':''),accountId:x.accountId??rule?.accountId,categoryId:x.categoryId??rule?.categoryId,received,remaining:x.status==='open'?Math.max(0,x.amount-received):0};}).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
}
export function occurrence(d,id){const p=planning(d),saved=p.occurrences.find(x=>x.id===id);if(saved)return saved;const r=p.incomes.find(r=>id.startsWith(r.id+':'));if(!r)fail('PLANNING');const date=r.recurringVersion===2?id.slice(r.id.length+1):id.endsWith(':once')?r.start:id.slice(r.id.length+1).split(':')[0]+'-01',row=incomeOccurrences(d,date,endMonth(date)).find(x=>x.id===id);if(!row)fail('PLANNING');const value={id:row.id,incomeId:row.incomeId,date:row.date,amount:row.amount,status:row.status,accountId:row.accountId,categoryId:row.categoryId};p.occurrences.push(value);return value;}
export function editOccurrence(d,id,{date,amount,status}){const o=occurrence(d,id);if(date!==undefined)o.date=date;if(amount!==undefined)o.amount=amount;if(status!==undefined)o.status=status;validatePlanningShape(d);}
export function linkIncome(d,id,operationId){const p=planning(d),row=occurrence(d,id),o=d.operations.find(x=>x.id===operationId);if(!actual(o)||row.status!=='open')fail('PLAN_LINK');const spent=p.links.filter(l=>l.operationId===o.id).reduce((n,l)=>addSafe(n,l.amount),0),received=p.links.filter(l=>l.occurrenceId===id&&actual(d.operations.find(x=>x.id===l.operationId))).reduce((n,l)=>addSafe(n,l.amount),0),amount=Math.min(o.amount-spent,Math.max(0,row.amount-received));if(amount<=0)fail('PLAN_LINK');p.links.push({id:uid(),operationId,occurrenceId:id,amount});validatePlanningShape(d);}
export function unlinkIncome(d, occurrenceId, linkId) {
  const p=d.planning;
  const index=p?.links.findIndex(link=>link.id===linkId&&link.occurrenceId===occurrenceId) ?? -1;
  if(index<0)return false;
  const row=p.occurrences.find(item=>item.id===occurrenceId);
  p.links.splice(index,1);
 if(row.status==='closed'&&!p.incomes.find(plan=>plan.id===row.incomeId)?.deletedAt)row.status='open';
  validatePlanningShape(d);
  return true;
}
function confirmIncomeUnsafe(d,id,input){const p=planning(d);if(input.id&&d.operations.some(o=>o.id===input.id)){if(p.links.some(l=>l.operationId===input.id&&l.occurrenceId===id))return false;fail('DUPLICATE');}occurrence(d,id);post(d,{...input,kind:'income'});linkIncome(d,id,d.operations.at(-1).id);return true;}
export function reconcileIncomeLinks(d,before=null){const p=d.planning;if(!p)return;const current=new Map(d.operations.map(o=>[o.id,o])),prior=new Map((before?.operations||[]).map(o=>[o.id,o])),budgets=new Map();for(const l of p.links){const o=current.get(l.operationId);if(!o)continue;const old=prior.get(l.operationId);if(actual(old)&&(!actual(o)||o.amount<old.amount)){const row=p.occurrences.find(x=>x.id===l.occurrenceId);if(row?.status==='closed'&&!p.incomes.find(plan=>plan.id===row.incomeId)?.deletedAt)row.status='open';}const budget=budgets.has(o.id)?budgets.get(o.id):o.amount;l.amount=Math.min(l.amount,budget);budgets.set(o.id,budget-l.amount);}p.links=p.links.filter(l=>l.amount>0);}

export function setMode(d,mode){if(!Object.hasOwn(MODES,mode))fail('PLANNING');planning(d).mode=mode;migratePlanningMode(d);}
export function forecast(d,today,mode=planningMode(d),{expenses=[],reserves=[]}={}){
 if(!Object.hasOwn(MODES,mode)||!validDate(today))fail('PLANNING');const all=mode==='all',n=Number(mode.slice(1))||1,end=all?null:dueForMonth(today,n-1),C=totals(d).total,obligations=[];
 const removed=new Set(d.accounts.filter(a=>a.deletedAt).map(a=>a.id));
 for(const [id,s]of creditLedger(d))if(!removed.has(id))for(const [i,l]of s.lots.entries())if(l.amount>0&&(all||l.due&&l.due<=end))obligations.push({id:'credit:'+id+':'+(l.operationId||i),date:l.due||today,amount:l.amount,real:true});
 for(const e of [...paymentExpenses(d,today,all?today:end),...debtExpenses(d,today,end),...expenses])if((!all||e.real)&&e.unpaid>0&&(all||e.date<=end))obligations.push({id:e.id,date:e.date,amount:e.unpaid,real:!!e.real,...(e.name?{name:e.name}:{})});
 if(new Set(obligations.map(x=>x.id)).size!==obligations.length)fail('DUPLICATE');
 const excluded=[...reserveForecast(d,today),...reserves].filter(r=>r.exclude!==false),reserved=excluded.reduce((n,r)=>addSafe(n,r.amount),0),cover=new Map();for(const r of excluded)if(r.obligationId)cover.set(r.obligationId,addSafe(cover.get(r.obligationId)||0,r.amount));
 if(new Set(excluded.filter(r=>r.id!==undefined).map(r=>r.id)).size!==excluded.filter(r=>r.id!==undefined).length)fail('DUPLICATE');
 const dues=obligations.map(o=>({...o,net:Math.max(0,o.amount-(cover.get(o.id)||0))})),income=all||mode==='month'?[]:[...incomeOccurrences(d,today,end),...dueIncomeOccurrences(d,today).filter(x=>x.date<today&&d.planning.incomes.find(r=>r.id===x.incomeId)?.recurringVersion===2)].filter(x=>x.remaining>0),expected=income.reduce((n,x)=>addSafe(n,x.remaining),0),unpaid=dues.reduce((n,x)=>addSafe(n,x.net),0),value=addSafe(addSafe(C,-reserved),addSafe(expected,-unpaid));
 let balance=C-reserved,min=balance,deficitDate=balance<0?today:null;const events=[...dues.map(o=>({date:o.date<today?today:o.date,amount:-o.net})),...income.map(o=>({date:o.date<today?today:o.date,amount:o.remaining}))].sort((a,b)=>a.date.localeCompare(b.date)||a.amount-b.amount);for(const e of events){balance=addSafe(balance,e.amount);if(balance<min){min=balance;deficitDate=e.date;}}
 return {mode,end,actual:C,value,expected,unpaid,reserved,obligations:dues,incomes:income,deficit:Math.min(0,min),deficitDate,limited:true,forecast:!all&&mode!=='month'};
}

export function confirmIncome(d,id,input){const n=copy(d);if(isCredit(n.accounts.find(a=>a.id===input.accountId)))fail('CREDIT_INCOME');const result=confirmIncomeUnsafe(n,id,input);validatePlanningShape(n);Object.assign(d,n);return result;}

export function saveRecurringIncome(d,input,today){const n=copy(d);planning(n);const old=n.planning.incomes.find(x=>x.id===input.id);if(old&&!old.recurringVersion){for(const row of incomeOccurrences(n,old.start,today).filter(x=>x.incomeId===old.id))occurrence(n,row.id);}const id=saveRecurring(n,input,today);validatePlanningShape(n);Object.assign(d,n);return id;}
export function closeIncomeOccurrence(d,id,comment=''){if(typeof comment!=='string'||comment.length>500)fail('PLANNING');const o=occurrence(d,id);o.status='skipped';o.comment=comment;validatePlanningShape(d);}
export function archiveIncome(d,id,today){const n=copy(d),r=n.planning.incomes.find(x=>x.id===id);if(!r)fail('PLANNING');for(const row of incomeOccurrences(n,r.start,today).filter(x=>x.incomeId===id))occurrence(n,row.id);stopRecurring(n,id,today);validatePlanningShape(n);Object.assign(d,n);}
export function dueIncomeOccurrences(d,today){const starts=(d.planning?.incomes||[]).map(x=>x.start),from=starts.sort()[0]||today;return incomeOccurrences(d,from,today).filter(x=>x.remaining>0);}
export function confirmPlannedIncome(d,id,input,{final=true}={}){const n=copy(d);if(input.date>input.today)fail('PLANNING');const {today,...fact}=input;const result=confirmIncome(n,id,fact);if(result&&final)editOccurrence(n,id,{status:'closed'});Object.assign(d,n);return result;}

// B1.2 lifecycle preserves financial operations and occurrence/link identities.
export function stopIncomePlan(d,id,today,{remove=false,closePending=false}={}){
 const n=copy(d);let r=n.planning?.incomes.find(x=>x.id===id);
 if(!r||r.deletedAt)return false;
 if(!r.archived){archiveIncome(n,id,today);r=n.planning.incomes.find(x=>x.id===id);}
 r.pauses??=[];if(!r.pauses.some(x=>!x.to))r.pauses.push({from:today,to:null});
 if(remove){
  r.deletedAt=today;
  for(const row of n.planning.occurrences.filter(x=>x.incomeId===id&&x.status==='open')){
   row.status='skipped';row.comment='Закрыто при удалении плана';
  }
 }else if(closePending){
  for(const row of dueIncomeOccurrences(n,today).filter(x=>x.incomeId===id))closeIncomeOccurrence(n,row.id,'Закрыто при архивировании плана');
 }
 validatePlanningShape(n);Object.assign(d,n);return true;
}
export function restoreIncomePlan(d,id,today){const n=copy(d),r=n.planning?.incomes.find(x=>x.id===id);if(!r||!r.archived||r.deletedAt)fail('PLANNING');for(const pause of r.pauses||[])if(!pause.to)pause.to=today;const s=r.schedules?.at(-1);if(s)saveRecurringIncome(n,{...r,...s,id:r.id,name:r.name},today);else r.archived=false;delete n.planning.incomes.find(x=>x.id===id).stoppedAt;validatePlanningShape(n);Object.assign(d,n);}
export function duplicateIncomePlan(d,id){const r=d.planning?.incomes.find(x=>x.id===id);if(!r||r.deletedAt)fail('PLANNING');const s=r.schedules?.at(-1)||{repeat:'monthly',day:Number(r.start.slice(8)),weekday:new Date(r.start+'T12:00:00Z').getUTCDay(),month:Number(r.start.slice(5,7))};return copy({name:r.name,amount:r.amount,accountId:r.accountId,categoryId:r.categoryId,repeat:s.repeat,day:s.day,weekday:s.weekday,month:s.month});}
