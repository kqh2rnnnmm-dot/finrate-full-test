import {creditLedger,creditSummary,isCredit} from '../engine/credit.mjs';
import {paymentHistory,paymentOccurrences} from '../engine/scheduled-payments.mjs';
import {incomeOccurrences} from '../engine/planning.mjs';
import {monthEnd} from '../engine/month-budget.mjs';
const sum=(rows,key)=>rows.reduce((n,r)=>n+r[key],0);
export function cardRows(d,month,carry=false){
 const rows=[];
 const ledger=creditLedger(d);
 for(const [id,state] of ledger){
  if(state.account.archived)continue;
  const name=state.account.name;
  const groups=new Map();
  const statement=state.account.credit.statement;
  let lots=state.lots;
  if(statement){
   const required=creditSummary(d,id,statement.dueDate,ledger).due;
   let rest=required;
   lots=[...lots].sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')).map(l=>{
    const used=Math.min(rest,l.amount);
    rest-=used;
    return {...l,amount:l.amount-used,due:l.due?.slice(0,7)<=statement.dueDate.slice(0,7)?null:l.due};
   });
   lots.push({amount:required,due:statement.dueDate});
  }
  for(const lot of lots){
   if(!lot.amount||!lot.due)continue;
   const period=lot.due.slice(0,7);
   if(period!==month&&!(carry&&period<month))continue;
   groups.set(lot.due,(groups.get(lot.due)||0)+lot.amount);
  }
  for(const [date,amount] of groups)rows.push({card:true,id,name,date,remaining:amount,amount,paid:0});
 }
 for(const o of d.operations){
  if(o.cancelled||o.pending||o.kind!=='transfer'||!o.date.startsWith(month))continue;
  const a=d.accounts.find(a=>a.id===o.toAccountId&&isCredit(a));
  if(a)rows.push({card:true,id:a.id,operation:o.id,name:a.name,date:o.date,amount:o.amount,paid:o.amount,remaining:0});
 }
 return rows.sort((a,b)=>a.date.localeCompare(b.date));
}
// A scheduled purchase funded by credit belongs to the cash plan at repayment.
export function cashBills(d,month){
 const funded=new Map();
 for(const {operation:o,occurrence:r} of paymentHistory(d)){
  if(!o.cancelled&&o.creditFunding==='purchase')funded.set(r.id,(funded.get(r.id)||0)+o.amount);
 }
 return paymentOccurrences(d,month+'-01',monthEnd(month)).filter(r=>!r.skipped).map(r=>{
  const n=funded.get(r.id)||0;
  return n?{...r,amount:Math.max(r.remaining,r.amount-n),paid:Math.max(0,r.paid-n)}:r;
 });
}
export function debtView(d,month){
 const cards=[...creditLedger(d).values()].filter(s=>!s.account.archived);
 if(!cards.length)return null;
 const debt=sum(cards,'debt'),rows=cardRows(d,month,true);
 const due=sum(rows,'remaining'),paid=sum(rows,'paid');
 const income=sum(incomeOccurrences(d,month+'-01',monthEnd(month)).filter(r=>r.status!=='skipped'||r.received),'amount');
 const bills=sum(cashBills(d,month),'amount');
 const base=income-bills-paid;
 return {income,bills,debt,due,paid,afterDue:base-due,afterAll:base-debt};
}
