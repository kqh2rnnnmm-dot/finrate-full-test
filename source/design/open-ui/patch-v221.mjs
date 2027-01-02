import assert from 'node:assert/strict';

// The snapshot and goal links live in the same encrypted document as operations.
function balance221(d,b=d.balance221,today=Ut()){
 if(!b)return null;
 const point=b.points.at(-1),skip=new Set(point.seen),credit=Pn(d);
 let income=0,expense=0,other=0;
 for(const op of d.operations){
  if(op.pending||op.cancelled||skip.has(op.id)||op.date<point.date||op.date>today)continue;
  let net=0;
  for(const [id,amount] of gi(op)){
   const part=credit.get(id)?.operations.get(op.id);
   net+=amount+(part?.borrowed||0)-(part?.repaid||0);
  }
  if(op.accountId==null&&op.kind!=='transfer')net=['expense','loan-out','repayment-out'].includes(op.kind)?-op.amount:op.amount;
  if(op.kind==='income')income+=net;
  else if(op.kind==='expense'||op.kind==='refund')expense-=net;
  else other+=net;
 }
 const goals=Jt(d).filter(g=>!g.closed).map(g=>{
  const outside=b.outside.find(r=>r.id===g.categoryId)?.amount||0;
  return {...g,inside:Math.max(0,g.remaining-outside),outside:Math.min(g.remaining,outside)};
 });
 const reserved=Za(goals.map(g=>g.inside)),total=Za([point.amount,income,-expense,other]);
 return {total,income,expense,other,reserved,free:total-reserved,goals};
}
function anchor221(d,amount,date,parts,note='',now=Ut()){
 const old=balance221(d,d.balance221,now);
 if(!Number.isSafeInteger(amount)||amount<0||!mu(date||now)||date>now)C('AMOUNT');
 const point={date:date||now,at:new Date().toISOString(),amount,note:note.trim().slice(0,500),before:old?.total??null,
  seen:date?[]:d.operations.filter(x=>!x.pending&&x.date<=now).map(x=>x.id)};
 const b=old?qe(d.balance221):{points:[],links:[],outside:[]};
 if(!old)for(const g of Jt(d).filter(g=>!g.closed&&g.remaining)){
  const part=parts.get(g.categoryId);
  if(!Number.isSafeInteger(part)||part<0||part>g.remaining)C('AMOUNT');
  b.outside.push({id:g.categoryId,amount:g.remaining-part});
 }
 if(b.points.length)delete b.points.at(-1).seen;
 b.points.push(point);
 return b;
}
function outside221(b,id,amount){
 let row=b.outside.find(x=>x.id===id);
 if(!row)b.outside.push(row={id,amount:0});
 row.amount=Math.max(0,row.amount+amount);
}
function validate221(b){
 if(b===undefined)return;
 if(!b||!Array.isArray(b.points)||!b.points.length||!Array.isArray(b.outside)||!Array.isArray(b.links))C('SCHEMA');
 for(const p of b.points)if(!mu(p.date)||!Number.isSafeInteger(p.amount)||p.amount<0||typeof p.note!=='string'||(p.before!==null&&!Number.isSafeInteger(p.before)))C('SCHEMA');
 if(!Array.isArray(b.points.at(-1).seen)||b.points.at(-1).seen.some(id=>typeof id!=='string'))C('SCHEMA');
 for(const x of b.outside)if(typeof x.id!=='string'||!Number.isSafeInteger(x.amount)||x.amount<0)C('SCHEMA');
 for(const x of b.links)if(typeof x.id!=='string'||typeof x.goal!=='string')C('SCHEMA');
}
function card221(d){
 const x=balance221(d);
 if(!x&&!d.operations.length&&!d.revision){
  const key='bal221.dismiss.'+d.datasetId;
  let seen=false;try{seen=__frLabLocal.getItem(key)==='1'}catch{}
  if(!seen)return '<div class="fr-trend-card bal221 welcome221"><strong>Сколько у вас сейчас денег?</strong>'+at('Сложите наличные и свои деньги на картах. Кредитный лимит не учитывайте.')+De('Начать учёт','bal-open')+De('Пропустить','bal-skip')+'</div>';
 }
 return '<button type="button" class="fr-trend-card bal221" data-section-action="bal-open">'+(x?
 '<span>Доступно сейчас</span><strong>'+ft(x.free)+'</strong><div><span>Всего денег <b>'+ft(x.total)+'</b></span><span>В накоплениях <b>'+ft(x.reserved)+'</b></span></div>':
 '<span>Указать остаток</span>')+Qe('forward')+'</button>';
}
function render221(n,s){
 const x=balance221(s,n.data||s.balance221);
 const row=(label,amount)=>'<div class="line221"><span>'+V(label)+'</span><strong>'+ft(amount)+'</strong></div>';
 const group=html=>ln('<div class="box221">'+html+'</div>');
 const breakdown=group(row('Всего денег',x.total)+row('В накоплениях',x.reserved)+row('Доступно сейчас',x.free)+(x.free<0?at('Не хватает '+ft(-x.free)+'. Проверьте сумму и накопления.'):''));
 const goals=x.goals.filter(g=>g.remaining).map(g=>row(g.name,g.inside)+(g.outside?row('Вне остатка',g.outside):'')).join('');
 if(n.data){
  const q=n.data.points.at(-1),delta=q.amount-q.before,correct=q.before!==null;
  return bt(correct?'Сверка':'Проверка остатка',
   (correct?group(row('По данным FinRate',q.before)+row('Фактически',q.amount)+row('Расхождение',delta)+(q.note?at(q.note):'')):
   n.from?group(row('На '+qt(q.date),q.amount)+row('Доходы',x.income)+row('Расходы с учётом возвратов',x.expense)+(x.other?row('Другие движения',x.other):'')):group(at('Уже записанные операции учтены.')))+
   breakdown+(goals?group(goals):'')+(n.error?Et(n.error):'')+
   (correct&&!delta?at('Суммы совпадают. Изменения не нужны.')+De('Готово','bal-done'):
   (correct?De('Записать операцию','bal-op'):'')+
   Rt(Mt(correct?'Скорректировать без изменения статистики':'Начать учёт','bal-save'))));
 }
 return bt('Остаток',breakdown+ln(De('Скорректировать остаток','bal-correct'))+(goals?group(goals):'')+
 group('<strong>История</strong>'+s.balance221.points.slice().reverse().map(q=>'<section>'+at(qt(q.date))+row(q.before===null?'Начальный остаток':'Корректировка',q.before===null?q.amount:q.amount-q.before)+(q.before===null?'':row('Было',q.before)+row('Стало',q.amount))+(q.note?at(q.note):'')+'</section>').join('')));
}
function actions221(){
 switch(n){
 case 'bal-skip':try{__frLabLocal.setItem('bal221.dismiss.'+Fe().datasetId,'1')}catch{}return t();
 case 'bal-open':if(Fe().balance221)return k('bal-details');
 case 'bal-date':case 'bal-correct':{
  const d=Fe(),from=n==='bal-date',current=balance221(d),goals=Jt(d).filter(g=>!g.closed&&g.remaining);
  const inputs=[sa('amount',current?'Фактически':from?'На начало дня':'Всего денег')];
  if(from)inputs.push({...wa('date','Дата начала учёта'),max:je()});
  if(current)inputs.push({key:'note',label:'Заметка',required:false});
  else goals.forEach((g,i)=>inputs.push(sa('part'+i,'Из «'+g.name+'» в общей сумме (до '+ft(g.remaining)+')')));
  const initial=from?{date:d.operations.filter(o=>!o.cancelled&&!o.pending).reduce((v,o)=>o.date<v?o.date:v,je())}:{};
  return W(current?'Сверка остатка':'Начальный остаток',inputs,initial,f=>{
   if(Fe()!==d){p().error='Данные изменились. Откройте сверку заново.';t();return}
   const data=anchor221(d,Dt(f.amount),from?f.date:null,current?null:new Map(goals.map((g,i)=>[g.categoryId,Dt(f['part'+i])])),f.note);
   k('bal-preview',{data,from,revision:d.revision,day:je()})
  },{submitLabel:'Проверить',insideBefore:current?at('По данным FinRate — '+ft(current.total)+'. Укажите всю сумму, включая деньги в накоплениях.'):
   at((from?'Добавим операции с выбранного дня по сегодня.':'Сложите наличные и свои деньги на картах. Кредитный лимит не учитывайте. Уже записанные операции учтены.')+(goals.length?' Для каждой цели укажите, сколько из неё входит в общий остаток сейчас. Если ничего, введите 0.':'')),inside:!current&&!from?De('На начало учёта','bal-date'):''})
 }
 case 'bal-op':{
  const q=a.data.points.at(-1),diff=q.amount-q.before;
  return o(diff>0?'income':'expense',{value:ia(Math.abs(diff)).replace('.',','),action:'next',reconcile221:true,onSaved:()=>{c.pop();P()}})
 }
 case 'bal-done':c.pop();return P();
 case 'bal-save':return ee('balance.confirm',d=>{
  if(d.revision!==a.revision||je()!==a.day)C('STALE');
  d.balance221=a.data
 },()=>{c.pop();c.pop();if(a.from&&p()?.page==='form')c.pop();t()});
 case 'bal-spend':return o('expense',{goal221:a.id});
 }
}
export function refine221(patch){
 let {js,css}=patch;
 function last(a,b){const i=js.lastIndexOf(a);assert.ok(i>=0,a);js=js.slice(0,i)+b+js.slice(i+a.length)}
 last('var ym=e=>',[balance221,anchor221,validate221,outside221,card221].join('\n')+'\nvar ym=e=>');
 last('function Fn(e){','function Fn(e){validate221(e?.balance221);');
 last('case"backup-ready":','case"bal-details":case"bal-preview":return ('+render221.toString()+')(n,s);case"backup-ready":');
 last('case"intro-later":',actions221.toString().split('switch(n){')[1].split('\n }\n}')[0]+'case"intro-later":');
 last('class="np-body fr-trend-body" data-section-scroll>','class="np-body fr-trend-body" data-section-scroll>${card221(e)}');
 last('pi(e).assignments.push(entry);',`
    if(e.balance221){
      if(source==="existing"&&input.basis!=="outside"&&amount>balance221(e).free)C("INSUFFICIENT221");
      if(source==="prior"||source==="only" ||source==="existing"&&input.basis==="outside")outside221(e.balance221,categoryId,amount);
      if(source==="release"){
        const g=balance221(e).goals.find(x=>x.categoryId===categoryId);
        if(amount>(input.external?g.outside:g.inside))C("MONTH_AVAILABLE");
        if(input.external)outside221(e.balance221,categoryId,-amount)
      }
    }
    pi(e).assignments.push(entry);`);
 last('let accounts=frSavingsAccounts(e);','let accounts=e.balance221?[]:frSavingsAccounts(e);');
 last('known=frSavingsAccounts(Fe()).length>0','known=!Fe().balance221&&frSavingsAccounts(Fe()).length>0');
 last('...fresh?[va("accountId"','...fresh&&!Fe().balance221?[va("accountId"');
 last('insideBefore:at(fresh?',`insideBefore:at(Fe().balance221?(fresh?"Запишем доход и сразу отложим его в цель.":prior||only?"Эти деньги останутся вне общего остатка.":"Доступно "+ft(balance221(Fe()).free)+". Перенесём деньги в накопления без расхода."):fresh?`);
 last('basis:f.basis,amount:zr','basis:d.balance221&&source==="existing"?"tracked":f.basis,amount:zr');
 last('a.trackedRemaining<a.remaining?', 's.balance221?Sl([["В общем остатке",balance221(s).goals.find(g=>g.categoryId===a.categoryId)?.inside||0],["Вне остатка",balance221(s).goals.find(g=>g.categoryId===a.categoryId)?.outside||0]]):a.trackedRemaining<a.remaining?');
 last('(a.remaining>0?De("Вернуть из накопления","goal-release"):"")',`(s.balance221?((g)=>(g?.inside?De("Потратить из накопления","bal-spend")+De("Вернуть в доступные деньги","goal-release"):"")+(g?.outside?De("Забрать из отдельной копилки","bal-out"):""))(balance221(s).goals.find(g=>g.categoryId===a.categoryId)):a.remaining>0?De("Вернуть из накопления","goal-release"):"")`);
 last('case"goal-release":{let id=',`case"bal-out":case"goal-release":{if(Fe().balance221){
 const id=$e(),external=n==="bal-out",g=balance221(Fe()).goals.find(g=>g.categoryId===a.id);
 return W(external?"Отдельная копилка":"Вернуть в доступные деньги",[sa("amount","Сумма"),{key:"note",label:"Заметка",required:false}],{},f=>ee("savings.release",d=>frSavingsAdd(d,{id,categoryId:a.id,source:"release",amount:zr(f.amount),external,date:je(),note:f.note})),{insideBefore:at("До "+ft(external?g.outside:g.inside)+". "+(external?"Деньги останутся вне общего остатка.":"Общая сумма не изменится. Это не доход."))})}let id=`);
 last('De("Добавить расход","goal-expense")+De','(Fe().balance221?"":De("Добавить расход","goal-expense"))+De');
 last('return t.map(u=>{let c=e.categories.find(I=>I.id===u.categoryId)',`if(e.balance221?.links.length){
 const links=new Map(e.balance221.links.map(l=>[l.id,l.goal]));
 for(const op of e.operations){
 if(op.pending||op.cancelled)continue;
 const id=links.get(op.kind==="refund"?op.referenceId:op.id);
 if(id&&i.has(id))o.set(id,pe(o.get(id)||0,op.kind==="refund"?-op.amount:op.amount));
 }}
 return t.map(u=>{let c=e.categories.find(I=>I.id===u.categoryId)`);
 last('M={id:$e(),kind:g,amount:"",categoryId:b.categoryId','M={id:$e(),goal221:b.goal221,kind:g,amount:"",categoryId:b.categoryId');
 last('return e.receipt!==t?.receipt&&Qm(r,e.id,e.receipt),Ar(r,',`const link=r.balance221?.links.find(l=>l.id===e.id),goal=link?.goal||e.goal221;
 if(goal){
  const x=balance221(r),g=x?.goals.find(g=>g.categoryId===goal);
  if(!g||e.kind!=="expense"||m||e.date<g.start||e.date>Ut()||e.date<r.balance221.points.at(-1).date||c>g.inside+(t?.amount||0)||x.goals.some(a=>a.categoryId===Gn(r,e.categoryId)))C("RESERVE221");
  if(!link)r.balance221.links.push({id:e.id,goal});
 }
 return e.receipt!==t?.receipt&&Qm(r,e.id,e.receipt),Ar(r,`);
 last('if(Ee={RECEIPT_SPACE:', 'if(Ee={RESERVE221:"Проверьте остаток цели, дату и категорию покупки. Выберите обычную статью расходов.",RECEIPT_SPACE:');
 last('return{hint:_,duplicate:N',`if(g.balance221){
 const x=balance221(g),id=M.goal221||g.balance221.links.find(l=>l.id===M.id)?.goal,goal=x.goals.find(a=>a.categoryId===id);
 if(goal)_="Из накопления «"+goal.name+"» · "+ft(goal.inside)+" в резерве";
 else if(!k&&!b&&M.date<g.balance221.points.at(-1).date)_="Дата раньше сверки. Остаток не изменится.";
 else if(!k&&!b&&M.date>Ut())_="Остаток изменится в день операции.";
 else if(!k&&!b&&M.date>=g.balance221.points.at(-1).date&&M.date<=Ut()){
 const free=x.free+(M.kind==="expense"?-1:1)*Dt(M.amount);
 _=free<0?"Не хватает "+ft(-free):"Будет доступно "+ft(free)
 }
 }
 return{hint:_,duplicate:N`);
 last('U||on()?Xt():qn()', 'U||on()||M.goal221||M.reconcile221?Xt():qn()');
 last('M={id:$e(),goal221:b.goal221','M={id:$e(),reconcile221:b.reconcile221,goal221:b.goal221');
 
 last('<div class="fr-review-card">\n${pc("amount"', '<div class="fr-review-card">\n${e.balance221&&!k&&E?\x27<div class="fr-payment-actions-parent balHint221">\x27+V(E)+\x27</div>\x27:""}\n${pc("amount"');
 last('if(await Ku(M,k),!Se)return _n();','if(await Ku(M,k),M.reconcile221){const done=Se;_n();return done()}if(!Se)return _n();');
 last('Vg={NAME_EXISTS:', 'Vg={INSUFFICIENT221:"Доступных денег не хватает. Уменьшите сумму или проверьте остаток.",STALE:"Данные изменились. Откройте приложение заново и проверьте остаток.",NAME_EXISTS:');
 last('r.untracked?" — Вне счетов":""','e.balance221?"":r.untracked?" — Вне счетов":""');
 css+=`
#finrate .fr-screen .fr-trend-body{overflow-y:auto}
#finrate .fr-trend-body>.fr-trend-card{flex:none}
#finrate .fr-trend-body>.bal221+.fr-trend-card{display:flex;flex-direction:column;flex:1 0 165px}
#finrate .fr-trend-body button.bal221{display:block;position:relative;text-align:left;width:100%;color:inherit;font:inherit;padding:12px 16px;min-height:48px;flex:none!important;height:auto!important;max-height:none!important;border:none;outline-offset:-3px}
#finrate .bal221:focus:not(:focus-visible){outline:none}
#finrate .balHint221{padding:8px 12px}
#finrate .fr-trend-body .bal221>span{display:block;padding-right:26px}
#finrate .fr-trend-body .bal221>strong{padding-right:18px}
#finrate .fr-trend-body .bal221 b{overflow-wrap:anywhere}
#finrate .fr-trend-body .fr-trend-card.welcome221{display:grid;gap:10px;flex:none;padding:16px}
#finrate .fr-trend-body .welcome221>strong{font-size:18px}
#finrate .bal221>svg{position:absolute;right:14px;top:14px;width:20px;height:20px}
#finrate .bal221>strong{display:block;font-size:1.45em;overflow-wrap:anywhere}
#finrate .bal221>div,#finrate .line221{display:flex;flex-wrap:wrap;gap:4px 10px;justify-content:space-between;margin-top:6px}
#finrate .bal221>div{font-size:14px}
#finrate .bal221 b{display:block;font-size:16px}
#finrate .box221{display:grid;gap:8px;overflow-wrap:anywhere}
#finrate .box221 section{border-top:1px solid var(--line);padding-top:8px}
#finrate [data-section-action=bal-save]{min-height:54px;height:auto;white-space:normal;line-height:1.18;padding:9px 14px}
`;
 Object.assign(patch,{js,css});
}
