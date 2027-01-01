import assert from 'node:assert/strict';
function zu(e,t,r,o,i){
 const m=t.month,p=new Date(m+'-15T12:00:00Z');
 p.setUTCMonth(p.getUTCMonth()-1);
 const prev=p.toISOString().slice(0,7),prior=kr(e,{from:prev+'-01',to:Kt(prev)});
 const group=(title,html)=>html?i.panel('<h3>'+title+'</h3>'+html):'';
 const pct=(v,d)=>d>0?(100*v/d).toLocaleString('ru',{maximumFractionDigits:1})+' %':'';
 const width=(v,d)=>d>0?Math.min(100,Math.max(0,v/d*100)):0;
 function bar(value,max,limit=max,color='#91c5ff'){
  const fill=width(Math.min(value,limit),max);
  return '<div class="track217" aria-hidden="true"><span style="background:'+color+';width:'+fill+'%"></span><span style="background:#f298ab;width:'+(width(value,max)-fill)+'%"></span></div>'
 }
 const row=(name,value,chart='',caption='')=>'<div class="item217"><div class="head217"><span>'+Y(name)+'</span><strong>'+Y(value)+'</strong></div>'+chart+(caption?'<small>'+Y(caption)+'</small>':'')+'</div>';
 function compare(key,name){
  const a=prior[key],b=r[key],delta=b-a,max=Math.max(Math.abs(a),Math.abs(b));
  const change=delta?(delta>0?'+':'−')+Ye(Math.abs(delta))+(a>0?' · '+(delta>0?'+':'−')+pct(Math.abs(delta),a):''):'Без изменений';
  return '<section class="compare217">'+row(name,change)+[[prev,a,'#909db1'],[m,b,'#619fef']].map(([date,value,color])=>row(og(date),Ye(value),bar(Math.abs(value),max,max,color))).join('')+'</section>'
 }
 const cats=r.categories.filter(c=>!c.savings),planned=cats.filter(c=>c.plan>0);
 const total=k=>planned.reduce((sum,c)=>pe(sum,c[k]),0);
 function planRow(name,spent,plan){
  const diff=spent-plan;
  return row(name,Ye(Math.abs(diff)),bar(spent,Math.max(plan,spent),plan),'План '+Ye(plan)+' · факт '+Ye(spent))
 }
 const byDiff=(a,b)=>Math.abs(b.spent-b.plan)-Math.abs(a.spent-a.plan);
 const section=sign=>planned.filter(c=>(c.spent-c.plan)*sign>0).sort(byDiff).map(c=>planRow(c.name,c.spent,c.plan)).join('');
 const goals=Jt(e).filter(c=>!c.closed);
 return '<div class="analysis"><h2>'+og(m)+'</h2>'+
 group('К прошлому месяцу',prior.income||prior.expense?compare('income','Доходы')+compare('expense','Расходы'):'')+
 group('Расходы с планом',planned.length?row('Потрачено',Ye(total('spent')),bar(total('spent'),Math.max(total('spent'),total('plan')),total('plan')),'План '+Ye(total('plan'))):'')+
 group('Сверх плана',section(1))+group('Не израсходовано',section(-1))+
 group('Без плана',cats.filter(c=>!c.plan&&c.spent).sort((a,b)=>b.spent-a.spent).map(c=>row(c.name,Ye(c.spent),'',r.expense>0&&c.spent>0?pct(c.spent,r.expense)+' расходов':'')).join(''))+
 group('Поступления по плану',o.map(c=>row(c.name||'Доход',Ye(c.received),c.amount>0?bar(c.received,c.amount,c.amount,'#43b69f'):'',c.date.split('-').reverse().join('.')+' · '+(c.amount>0?pct(c.received,c.amount)+' от '+Ye(c.amount)+' · ':'')+'осталось '+Ye(c.remaining))).join(''))+
 group('Отложено на действующие цели',gm(e,m).map(([name,value],idx)=>{
  if(!value)return '';
  const goal=goals[idx];
  return row(name,Ye(value),goal?.target>0?bar(goal.remaining,goal.target,goal.target,'#43b69f'):'',goal?.target>0?'Сейчас '+Ye(goal.remaining)+' из '+Ye(goal.target):'')
 }).join(''))+
 (r.hasFacts?'':i.empty('В этом месяце операций пока нет.'))+
 group('Доходы за месяц',o.length?i.pair('Получено по плану',r.receivedAgainstPlan)+i.pair('Осталось получить',r.remaining)+i.pair('Дополнительный доход',r.additional):'')+'</div>'
}
export function refine217(patch){
 const {js}=patch,start=js.indexOf('function zu('),end=js.indexOf('function Vu(',start);
 assert.ok(start>0&&end>start&&js.slice(start,end).includes('Поступления по плану'));
 patch.js=(js.slice(0,start)+zu.toString()+'\n'+js.slice(end))
 .replace("percent=share<.005?'<1%':Math.round(100*share)+'%'","percent=share<.0005?'<0,1%':(share*100).toLocaleString('ru',{maximumFractionDigits:1})+'%'");
 patch.css+=`
#finrate .item217{display:grid;gap:7px;min-width:0;margin:14px 0 0}
#finrate .head217{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 10px;align-items:baseline;font-size:16px}
#finrate .head217 strong{font-size:16px;max-width:100%;font-variant-numeric:tabular-nums}
#finrate .item217 small{font-size:14px;opacity:.8;line-height:1.4}
#finrate .track217{display:flex;height:9px;overflow:hidden;border-radius:99px;background:rgba(131,150,178,.27)}
#finrate .compare217+.compare217{border-top:1px solid rgba(134,147,167,.32);margin-top:17px;padding-top:2px}
#finrate .compare217 .item217+.item217{margin-top:9px}
#finrate .compare217 .item217+.item217 :is(.head217,strong){font-size:14px;font-weight:500}
`
}
