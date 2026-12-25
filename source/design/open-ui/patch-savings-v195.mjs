// v195 manual savings: ledger-backed assignments; no parallel balance store.
export function patchSavings(jsText, cssText) {
  let js = jsText;
  function one(from,to) {
    const count=js.split(from).length-1;
    if(count!==1) throw new Error("Savings patch anchor expected once, "+count+": "+from.slice(0,120));
    js=js.replace(from,()=>to);
  }
  function both(from,to) {
    const count=js.split(from).length-1;
    if(count!==2) throw new Error("Savings patch anchor expected twice, "+count+": "+from.slice(0,120));
    js=js.split(from).join(to);
  }
  one('function Nd(e,t,r){let o=Ca(e).assignments.filter(u=>u.categoryId===t.categoryId),i=r.filter(u=>u.date>=t.start).map(({date:u,amount:c})=>({date:u,amount:Number(BigInt(c)*BigInt(cr(e,t.categoryId,u.slice(0,7)))/10000n)}));return[...o,...i]}', `function Nd(e,t,r){
    let o=Ca(e).assignments.filter(u=>u.categoryId===t.categoryId).map(u=>{
      if(u.source==="fresh"){
        let op=e.operations.find(c=>c.id===u.operationId&&c.kind==="income"&&!c.cancelled&&!c.pending);
        return {...u,date:op?.date||u.date,amount:op?Math.min(u.amount,op.amount):0,untracked:!frSavingsAccounts(e).some(a=>a.id===op?.accountId)};
      }
      if(u.source==="release")return {...u,amount:-u.amount};
      return u;
    }),i=r.filter(u=>u.date>=t.start&&!Ca(e).assignments.some(c=>c.source==="fresh"&&c.operationId===u.operationId)).map(({date:u,amount:c})=>({date:u,amount:Number(BigInt(c)*BigInt(cr(e,t.categoryId,u.slice(0,7)))/10000n),source:"automatic"}));
    return [...o,...i];
  }`);
  one('({date:t.get(r.operationId),amount:r.amount})','({date:t.get(r.operationId),amount:r.amount,operationId:r.operationId})');
  one('Nd(e,o,r).filter(i=>i.date?.startsWith(t))','Nd(e,o,r).filter(i=>i.source!=="prior"&&i.date?.startsWith(t))');
  one('r=Od(e),o=new Map,i=new Map(t.filter(u=>!u.closed)', 'r=Od(e),o=new Map,trackedSpent=new Map,i=new Map(t.filter(u=>!u.closed)');
  one('i.has(m)&&u.date>=i.get(m)&&o.set(m,pe(o.get(m)||0,u.kind==="refund"?-c.amount:c.amount))','if(i.has(m)&&u.date>=i.get(m)){let delta=u.kind==="refund"?-c.amount:c.amount;o.set(m,pe(o.get(m)||0,delta));if(u.accountId)trackedSpent.set(m,pe(trackedSpent.get(m)||0,delta))}');
  one('let m=Za(Nd(e,u,r).map(I=>I.amount)),p=Math.max(0,o.get(u.categoryId)||0);return{...u,name:c,accumulated:m,spent:p,remaining:Math.max(0,m-p)}',
    'let funding=Nd(e,u,r),m=Math.max(0,Za(funding.map(I=>I.amount))),p=Math.max(0,o.get(u.categoryId)||0),remaining=Math.max(0,m-p),tracked=Za(funding.map(I=>I.source==="release"?-(I.trackedAmount||0):I.untracked?0:I.amount));return{...u,name:c,accumulated:m,spent:p,remaining,trackedRemaining:Math.min(remaining,Math.max(0,tracked-Math.max(0,trackedSpent.get(u.categoryId)||0)))}');
  one('Jt(e).filter(u=>!u.closed).map(u=>u.remaining)','Jt(e).filter(u=>!u.closed).map(u=>u.trackedRemaining??u.remaining)');
  one('Nd(e,F,m).filter(W=>W.date>=r&&W.date<=o).map(W=>W.amount)','Nd(e,F,m).filter(W=>W.date>=r&&W.date<=o).map(frSavingsMonthImpact)');
  one('r.assignments.push(t)}var ym=', `r.assignments.push(t)}
  const frSavingsSources=[["existing","Из имеющихся средств"],["fresh","Новое поступление"],["prior","Ранее накопленные"],["only","Только в копилку"]];
  function frSavingsAccounts(e){return e.accounts.filter(a=>!a.archived&&!a.deletedAt&&!we(a))}
  function frSavingsMonthImpact(row){
    if(row.source==="prior"||row.source==="only"||row.untracked&&row.source==="existing")return 0;
    if(row.source==="release")return -(row.monthAmount??row.trackedAmount??0);
    return row.amount;
  }
  function frSavingsAdd(e,input){
    const {id,categoryId,source,date,amount}=input;
    const note=String(input.note||"").trim().slice(0,500);
    const goal=Ca(e).goals.find(g=>g.categoryId===categoryId);
    if(!goal||goal.closed||date<goal.start||!mu(date)||!Dd(amount)||!["prior","existing","fresh","only","release"].includes(source)) C("MONTH_AVAILABLE");
    if(Ca(e).assignments.some(x=>x.id===id))return false;
    let entry={id,categoryId,date,amount,source,note};
    let accounts=frSavingsAccounts(e);
    if(source==="fresh"){
      const account=accounts.find(a=>a.id===input.accountId);
      if(input.accountId&&!account)C("MONTH_AVAILABLE");
      entry.operationId=id+"-income";entry.untracked=!account;
      Ar(e,{id:entry.operationId,kind:"income",date,amount,accountId:account?.id||null,note:note||"Пополнение накопления",allocations:[{categoryId:null,amount}]});
    } else if(source==="only"){
      entry.untracked=true;
    } else if(source==="release"){
      const current=Jt(e).find(g=>g.categoryId===categoryId);
      if(amount>current.remaining) C("MONTH_AVAILABLE");
      entry.trackedAmount=Math.min(amount,current.trackedRemaining);
      let monthNet=Za(Nd(e,current,Od(e)).filter(row=>row.date?.startsWith(date.slice(0,7))).map(frSavingsMonthImpact));
      entry.monthAmount=Math.min(amount,Math.max(0,monthNet));
    } else {
      entry.untracked=!accounts.length||input.basis==="outside";
      if(!entry.untracked){
        const {actual,reserved}=zi(e);
        if(amount>actual-reserved) C("MONTH_AVAILABLE");
      }
    }
    pi(e).assignments.push(entry);
  }
  function frSavingsHistory(e,id,escape,format){
    const goal=Ca(e).goals.find(g=>g.categoryId===id);
    const labels={existing:"Из имеющихся средств",fresh:"Новое поступление",prior:"Ранее накопленные",only:"Только в копилку",automatic:"По плану доходов",release:"Возврат из накопления"};
    const rows=Nd(e,goal,Od(e)).filter(r=>r.amount!==0).sort((a,b)=>b.date.localeCompare(a.date)).map(r=>{
      const title=labels[r.source]||"Ручное пополнение";
      const detail=r.date.split("-").reverse().join(".")+(r.untracked?" · Вне счетов":"");
      return '<div class="fr-savings-history-row"><div><strong>'+escape(title)+'</strong><small>'+escape(detail)+'</small>'+(r.note?'<small>'+escape(r.note)+'</small>':'')+'</div><strong>'+(r.amount<0?"−":"+")+format(Math.abs(r.amount))+'</strong></div>';
    });
    return '<section class="fr-savings-history"><h2 class="fr-section-title">История накопления</h2>'+(rows.join("")||'<p>Пополнений пока нет.</p>')+'</section>';
  }
  var ym=`);
  one('var Qb=[["Учёт",[["Категории","categories"],["Кредитные карты","credit-intro"]]]','var Qb=[["Учёт",[["Категории","categories"],["Кредитные карты","credit-intro"],["Накопления","savings"]]]');
  both('...$n(s)?[["savings","Накопительная"]]:[]','["savings","Накопительная"]');
  both('Долю для цели можно задать в разделе «Планы доходов».":"Добавьте план дохода, чтобы откладывать долю от полученных по нему денег.',
    'Долю для цели можно задать в разделе «Планы доходов».":"Пополняйте цель вручную. План доходов не обязателен.');
  for(const cfg of [
    {doc:'Re',money:'oa',parse:'Wr',today:'He',note:'rt',select:'Yr',accounts:'sl',wrap:'un',button:'Me',escape:'Y',format:'Ye',name:'us',date:'ba',amount:'aa'},
    {doc:'Fe',money:'sa',parse:'zr',today:'je',note:'at',select:'va',accounts:'lv',wrap:'ln',button:'De',escape:'V',format:'ft',name:'Mi',date:'wa',amount:'ia'}
  ]){
    const {doc,money,parse,today,note,select,accounts,wrap,button,escape,format,name,date,amount}=cfg;
    const anchor='case"goal-edit":return _r(Jt('+doc+'()).find(f=>f.categoryId===a.id));';
    one(anchor,`case"goal-fund":return Nt(frSavingsSources.map(([source,label])=>${button}(label,"goal-fund-"+source)).join(""),{edge:"top",trigger:y});case"goal-fund-existing":case"goal-fund-prior":case"goal-fund-fresh":case"goal-fund-only":{let id=$e(),goal=a.id,source=n.slice("goal-fund-".length),fresh=source==="fresh",prior=source==="prior",only=source==="only",known=frSavingsAccounts(${doc}()).length>0;return W(frSavingsSources.find(x=>x[0]===source)[1],[${money}("amount","Сумма"),...fresh?[${select}("accountId","Счёт нового поступления",[["","Без счёта"],...${accounts}(f=>!we(f)&&!f.deletedAt).slice(1)],!1)]:known&&!only?[${select}("basis","Где находятся деньги",[["tracked","Учтены на счетах"],["outside","Отдельная копилка"]])]:[],{key:"note",label:"Заметка",required:!1}],{basis:prior?"outside":"tracked",accountId:""},f=>ee("savings.fund",d=>frSavingsAdd(d,{id,categoryId:goal,source,basis:f.basis,amount:${parse}(f.amount),accountId:f.accountId,date:${today}(),note:f.note})),{insideBefore:${note}(fresh?"Запишем доход один раз и отложим его в цель. Без счёта остаток учтённых счетов не изменится.":only?"Учтём деньги только в цели, без записи дохода, расхода и без изменения остатков на счетах.":prior?"Ранее накопленное не считается доходом или накоплением текущего месяца.":known?"Отложим часть имеющихся средств, не меняя остаток счёта и не записывая новый доход.":"Счета не настроены: сумма учитывается только в цель, без изменения остатков и дохода.")})}case"goal-release":{let id=$e(),goal=a.id;let current=Jt(${doc}()).find(g=>g.categoryId===goal);return W("Вернуть из накопления",[${money}("amount","Сумма"),{key:"note",label:"Заметка",required:!1}],{},f=>ee("savings.release",d=>frSavingsAdd(d,{id,categoryId:goal,source:"release",amount:${parse}(f.amount),date:${today}(),note:f.note})),{insideBefore:${note}("Не создаёт доход или расход и не меняет остаток счёта."+(current.trackedRemaining>0&&current.trackedRemaining<current.remaining?" Сначала освобождаются средства, учтённые на счетах, затем отдельная копилка.":""))})}`+anchor);
    one(`+(y?'<div class="record-line"><span>Доля от плана доходов за '+${escape}(ue(${doc==='Re'?'rr':'ar'}()).toLowerCase())+"</span><strong>"+(y/100).toLocaleString("ru-RU")+" %</strong></div>":"")+"</div>"),mn("goal-manage"))}`,
        `+(y?'<div class="record-line"><span>Доля от плана доходов за '+${escape}(ue(${doc==='Re'?'rr':'ar'}()).toLowerCase())+"</span><strong>"+(y/100).toLocaleString("ru-RU")+" %</strong></div>":"")+(a.trackedRemaining<a.remaining?'<div class="record-line"><span>Вне учтённых счетов</span><strong>'+${format}(a.remaining-a.trackedRemaining)+"</strong></div>":"")+"</div>")+${wrap}(${button}("Пополнить накопление","goal-fund")+(a.remaining>0?${button}("Вернуть из накопления","goal-release"):""))+${wrap}(frSavingsHistory(s,a.categoryId,${escape},${format})),mn("goal-manage"))}`);
    one(`[${name}("name","Название"),${money}("target",n?"Сумма цели":"Целевая сумма"),${date}("due","Срок",!1)],{name:n?.name,target:${amount}(n?.target),due:n?.due},a=>ee("savings.goal",y=>Vi(y,{id:s,name:a.name,target:${parse}(a.target),due:a.due,today:${today}()}),()=>nn("savings"))`,
        `[${name}("name","Название"),${money}("target",n?"Сумма цели":"Целевая сумма"),${date}("due","Срок",!1),...n?[]:[${money}("initial","Уже накоплено",!1),...frSavingsAccounts(${doc}()).length?[${select}("initialBasis","Где накоплены деньги",[["outside","Отдельная копилка"],["tracked","Учтены на счетах"]],!1)]:[]]],{name:n?.name,target:${amount}(n?.target),due:n?.due,initialBasis:"outside"},a=>ee("savings.goal",y=>{Vi(y,{id:s,name:a.name,target:${parse}(a.target),due:a.due,today:${today}()});if(!n&&a.initial&&${parse}(a.initial)>0)frSavingsAdd(y,{id:s+"-initial",categoryId:s,source:"prior",basis:a.initialBasis||"outside",amount:${parse}(a.initial),date:${today}()})},()=>nn("savings"))`);
  }
  const css=cssText+'\n.fr-savings-history{width:100%;padding:4px 0 8px}.fr-savings-history-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid color-mix(in srgb,currentColor 12%,transparent)}.fr-savings-history-row>div{min-width:0;display:grid;gap:4px}.fr-savings-history-row small{opacity:.78;overflow-wrap:anywhere}.fr-savings-history-row>strong{white-space:nowrap}.fr-savings-history p{opacity:.8}\n';
  return {js,css};
}
