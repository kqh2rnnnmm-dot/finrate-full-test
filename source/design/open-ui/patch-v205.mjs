import assert from 'node:assert/strict';

function planMenu207(kind,screen,seg,rows,state,choose,mode,valid,change){
 const income=kind==='income';
 const key='income-hold-205'+(mode.endsWith('-demo')?'-demo':'');
 const button=seg.querySelector('[data-kind='+kind+']');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let hold,auto,down,opened=false,suppress=false;
 const seen=()=>{try{localStorage.setItem(key,'seen')}catch{}};
 const money=n=>(n/100).toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽';
 let pending;
 const open=teaching=>{
  clearTimeout(pending);
  if(opened||!screen.isConnected||document.querySelector('dialog[open]'))return;
  const moving=state.kind!==kind;
  if(moving)change(kind);
  if(reduced.matches||!moving)return show(teaching);
  pending=setTimeout(()=>{if(state.kind===kind&&!state.opening)show(teaching)},160)
 };
 screen.addEventListener('pointerdown',()=>clearTimeout(pending),true);
 screen.addEventListener('keydown',()=>clearTimeout(pending),true);
 const show=teaching=>{
  if(opened||!screen.isConnected||document.querySelector('dialog[open]'))return;
  const b=button.getBoundingClientRect();if(!b.width)return;
  const dialog=document.createElement('dialog');
  dialog.className='income205';dialog.setAttribute('aria-label',income?'Запланированные доходы':'Обязательные платежи');
  const title=document.createElement('strong');title.textContent=income?'Запланированные доходы':'Обязательные платежи';
  const hint=document.createElement('p');hint.textContent=teaching?'Удерживайте «Доход», чтобы открыть этот список.':income?'К получению в этом месяце':'Просроченные и на ближайшие 30 дней';
  const list=document.createElement('div');dialog.append(title,hint,list);
  const amount=state.value?Math.round(Number(state.value.replace(',','.'))*100):0;
  const ordered=[...rows].sort((a,b)=>a.date.localeCompare(b.date));
  let closing=false,flight;
  const curve=frames198().map(({x,b})=>({transform:'translateY('+((1-b)*46)+'px) scale('+(.4+.6*x)+','+(.06+.94*b)+')',opacity:Math.min(1,3*x)}));
  function close(next){
   if(closing)return;closing=true;
   const finish=()=>{dialog.close();dialog.remove();opened=false;button.setAttribute('aria-expanded','false');if(screen.isConnected)next?.()};
   if(reduced.matches)return finish();
   if(flight?.playState==="running"){flight.reverse();flight.finished.then(finish,finish);return}
   dialog.animate(curve,{direction:'reverse',duration:150,fill:'forwards'}).finished.then(finish,finish)
  }
  for(const row of ordered){
   const item=document.createElement('button'),name=document.createElement('span'),date=document.createElement('small'),sum=document.createElement('b');
   item.type='button';name.textContent=row.name;
   date.textContent=new Date(row.date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
   name.append(date);sum.textContent=money(row.remaining);item.append(name,sum);
   item.onclick=()=>{
    if(state.value&&(!valid(state.value)||amount>row.remaining)){
     hint.textContent='Введите сумму от 0,01 ₽ до '+money(row.remaining)+'.';return
    }
    close(()=>choose(row,amount||row.remaining))
   };list.append(item)
  }
  screen.append(dialog);
  const rail=seg.getBoundingClientRect();
  dialog.style.bottom=innerHeight-rail.top+10+'px';
  dialog.style.maxHeight=Math.max(100,rail.top-32)+'px';
  dialog.showModal();opened=true;if(income)seen();button.setAttribute('aria-expanded','true');
  const box=dialog.getBoundingClientRect();dialog.style.transformOrigin=(b.left+b.width/2-box.left)+'px bottom';
  if(!reduced.matches)flight=dialog.animate(curve,{duration:200});
  dialog.oncancel=e=>{e.preventDefault();close()};

  dialog.onpointerdown=e=>{const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){e.preventDefault();close()}}
 };
 button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');
 button.title=income?'Удерживайте, чтобы открыть запланированные доходы':'Удерживайте, чтобы открыть обязательные платежи';
 button.oncontextmenu=e=>e.preventDefault();
 button.onkeydown=e=>{if(e.key==='ArrowUp'||e.key==='ContextMenu'){e.preventDefault();open(false)}};
 const cancel=()=>{clearTimeout(hold);down=null};
 seg.addEventListener('pointerdown',e=>{
  suppress=false;clearTimeout(auto);
  if(!e.isPrimary||e.button!==0||!button.contains(e.target))return;
  down={x:e.clientX,y:e.clientY};
  hold=setTimeout(()=>{cancel();suppress=true;seg.onpointercancel();open(false)},340)
 });
 seg.addEventListener('pointermove',e=>{if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>=5)cancel()});
 for(const event of ['pointerup','pointercancel','pointerleave','lostpointercapture'])seg.addEventListener(event,cancel);
 seg.addEventListener('click',e=>{if(suppress&&e.detail){e.preventDefault();e.stopImmediatePropagation();suppress=false}},true);
 if(!income)return;
 try{
  if(localStorage.getItem(key)!=='pending'||state.value)return;
  const stop=()=>{clearTimeout(auto);animation?.cancel()};
  let animation;
  screen.addEventListener('pointerdown',stop,{once:true,capture:true});
  auto=setTimeout(()=>{
   if(!screen.isConnected||state.value||document.querySelector('dialog[open]'))return;
   if(state.kind!==kind)change(kind);
   if(!reduced.matches)animation=button.animate([{transform:'none'},{transform:'scale(.92)',background:'var(--panel)'},{transform:'none'}],{duration:160});
   auto=setTimeout(()=>{if(!state.value)open(true)},reduced.matches?0:165)
  },550)
 }catch{}
}

export function refine205({js,css}){
 const sub=(a,b,n=1)=>{assert.equal(js.split(a).length-1,n,a);js=js.replaceAll(a,()=>b)};
 sub(`extra.hidden=!!ctx||expense||!mode.startsWith('full')||!incomes.length;
 extra.textContent='По плану';`,'');
 sub('<button class="frx-extra"></button>','');
 sub("extra=q('.frx-extra'),",'');
 sub("else if(b===extra){\n if(!ctx)planned('income')\n }else if(b.dataset.go)","else if(b.dataset.go)");
 sub("change(state.kind);\n return kind=>change(kind)",`change(state.kind);
 if(!ctx&&mode.startsWith('lite')){
  const payments=api.payments();
  for(const [type,rows] of [['income',incomes],['expense',payments]]){
   if(rows.length)planMenu207(type,screen,seg,rows,state,(row,amount)=>{
    state.value='';planned(type,row,amount)
   },mode,valid,change);
  }
 }
 return kind=>change(kind)`);
 sub('function _e(h){if(w!=="home")return;let g=Ut()', 'function _e(h,row,amount){if(w!=="home")return;if(row)return st("income-choice",{pick205:row,amount});let g=Ut()');
 sub('open(n,s={}){if(n==="transfer"&&R()&&O("transfer"))return En();n==="transfer"&&(n="transfer-intro");let a=s.month??rr()', 'open(n,s={}){if(n==="income-choice"&&s.pick205)return vt(s.pick205,s.amount);if(n==="transfer"&&R()&&O("transfer"))return En();n==="transfer"&&(n="transfer-intro");let a=s.month??rr()');
 sub('function vt(n){!n||!n.remaining||k("income-direct-review",{row:n,operationId:$e(),values:{amount:aa(n.remaining)', 'function vt(n,amount205){!n||!n.remaining||k("income-direct-review",{row:n,operationId:$e(),values:{amount:aa(amount205??n.remaining)');
 sub('n?He():f.start),()=>{if(c.pop()',`n?He():f.start),()=>{if(!n)try{const key='income-hold-205'+(Sn?'-demo':'');if(!localStorage.getItem(key))localStorage.setItem(key,'pending')}catch{}if(c.pop()`);
 sub('!$n.has(h),D=Nm','!$n.has(h)&&$n.size<2,D=Nm');
 sub('!Xr.has(g),N=qg','!Xr.has(g)&&Xr.size<2,N=qg');
 // Reuse standard review rows, keeping the plan-specific actions and validation.
 sub('function As(e,t,r,o,i="",u=!1){','function planRow206(id,label,value,icon,style,action){return As(id,label,value,icon,style).replace(`data-edit="${id}"`,`data-section-action="${action}" data-id="${id}"`)}function As(e,t,r,o,i="",u=!1){');
 sub('Mn("Сумма","income-direct-edit","amount",Zt(y))+Mn("Дата","income-direct-edit","date",rt(a.date===He()?"Сегодня":Ct(a.date)))+(A?Mn("Счёт","income-direct-account","",rt(oo(a.accountId)))',
 'planRow206("amount","Изменить сумму, "+Ye(y),Ye(y),"pencil","fr-review-money","income-direct-edit")+planRow206("date","Изменить дату, "+Y(a.date===He()?"Сегодня":Ct(a.date)),Y(a.date===He()?"Сегодня":Ct(a.date)),"calendar","","income-direct-edit")+(A?planRow206("","Выбрать счёт, "+Y(oo(a.accountId)),Y(oo(a.accountId)),"account","fr-account","income-direct-account")');
 // Use the same scheduled occurrences as the payment calendar, including overdue items.
 sub('plan:ao(doc,today),stats:kr(doc,','plan:ao(doc,today),payments:()=>{const end=new Date(today+"T12:00:00Z");end.setUTCDate(end.getUTCDate()+29);const until=end.toISOString().slice(0,10);return Uo(doc,until.slice(0,7),today).filter(row=>row.date<=until)},stats:kr(doc,');
 sub('inside:yt("Запланировано на платёж",n.amount)','inside:yt(amount207!=null?n.name:"Запланировано на платёж",n.amount)');
 // Lite routes use the existing payment and income handlers. No new ledger writes.
 sub('${Yc(!0)}${settings197(i)}','${settings197(i)}');
 sub('function Vt(g){if($==="home")return _e(g)}','function Vt(g,row,amount){if($==="home")return row?xn("quick-plan",{kind:g,row,amount}):_e(g)}');
 sub('let a=s.month??ar();if(n==="distribution")','if(n==="quick-plan")return s.kind==="income"?vt(s.row,s.amount):st(mr(Fe(),s.row.id),null,s.amount);let a=s.month??ar();if(n==="distribution")');
 sub('function vt(n){!n||!n.remaining||k("income-direct-review",{row:n,operationId:$e(),values:{amount:ia(n.remaining)','function vt(n,amount207){!n||!n.remaining||k("income-direct-review",{row:n,operationId:$e(),values:{amount:ia(amount207??n.remaining)');
 sub('function st(n,s=null){let a=s?.id||$e(),y=s&&Ea(Fe(),s.id)','function st(n,s=null,amount207){let a=s?.id||$e(),y=s&&Ea(Fe(),s.id)');
 sub('c.splice(-_),t()});W(s?"Изменить оплату":"Записать оплату",Yg(),{amount:ia(s?.amount??n.remaining)','c.splice(-_),c.length?t():r()});W(s?"Изменить оплату":"Записать оплату",Yg(),{amount:ia(s?.amount??amount207??n.remaining)');
 sub('n?je():f.start),()=>{if(c.pop()',`n?je():f.start),()=>{if(!n)try{const key='income-hold-205'+(Sn?'-demo':'');if(!localStorage.getItem(key))localStorage.setItem(key,'pending')}catch{}if(c.pop()`);
 sub('function pc(e,t,r,o,i="",u=!1){','function liteRow207(id,label,value,icon,style=""){return pc(id,label,value,icon,style).replace(`data-edit="${id}"`,`data-section-action="income-direct-edit" data-id="${id}"`)}function pc(e,t,r,o,i="",u=!1){');
 sub('Dn("Сумма","income-direct-edit","amount",en(y))+Dn("Дата","income-direct-edit","date",at(a.date===je()?"Сегодня":qt(a.date)))','liteRow207("amount","Изменить сумму, "+ft(y),ft(y),"pencil","fr-review-money")+liteRow207("date","Изменить дату, "+V(a.date===je()?"Сегодня":qt(a.date)),V(a.date===je()?"Сегодня":qt(a.date)),"calendar")');
 js+='\n'+planMenu207.toString()+'\n';
 css+=`
 @media(prefers-reduced-motion:no-preference){#finrate#finrate .frx-switch:not(.frx-moving) i{transition:transform 160ms cubic-bezier(.2,.82,.22,1)}}
 #finrate .fr-screen:has(.income205[open]) :is(.frx-picks,.frx-actions){visibility:hidden}
 #finrate#finrate .frx-next{grid-column:1/-1}
 #finrate .frx-switch button{-webkit-touch-callout:none;user-select:none}
 #finrate dialog.income205[open]{position:fixed;inset:auto 0 0;margin:0 auto;box-sizing:border-box;width:min(420px,calc(100% - 24px));padding:20px 18px 10px;background:var(--panel);color:var(--ink);border:0;border-radius:26px;box-shadow:0 10px 34px #0003;overflow:auto;overscroll-behavior:contain;display:block}
 #finrate .income205::backdrop{background:#0005}
 #finrate .income205 strong{font-size:18px}
 #finrate .income205 p,#finrate .income205 small{display:block;font-size:14px;opacity:.78;margin:5px 0 10px}
 #finrate .income205 button{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:12px 0;background:none;color:inherit;box-shadow:none;border:0;border-radius:0;border-top:1px solid var(--line);text-align:left;font-size:16px}
 #finrate .income205 button span{overflow-wrap:anywhere}
 #finrate .income205 small{margin:3px 0 0}
 #finrate .income205 b{white-space:nowrap}
 #finrate .income205 button:active{color:var(--palette-12)}
 `;
 return {js,css}
}
