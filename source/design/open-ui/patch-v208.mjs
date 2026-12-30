import assert from 'node:assert/strict';

function popup208(source,rail,title,entries){
 if(!source?.isConnected||document.querySelector('dialog[open]'))return;
 const host=source.closest('.fr-screen'),dialog=document.createElement('dialog');
 dialog.className='income205 quick208';dialog.setAttribute('aria-label',title);
 const label=document.createElement('strong');label.textContent=title;dialog.append(label);
 let closing=false,flight;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function close(run){
  if(closing)return;
  closing=true;
  function finish(){
   dialog.close();dialog.remove();source.setAttribute('aria-expanded','false');
   if(source.isConnected){source.focus({preventScroll:true});run?.()}
  }
  if(reduced||run?.focusInput)return finish();
  if(flight.playState==='running'){flight.reverse();flight.finished.then(finish,finish)}
  else dialog.animate(curve208(),{direction:'reverse',duration:150,fill:'forwards'}).finished.then(finish,finish)
 }
 for(const [name,run] of entries){
  const item=document.createElement('button');item.type='button';item.textContent=name;
  item.onclick=ev=>{ev.stopPropagation();close(run)};dialog.append(item)
 }
 dialog.addEventListener("touchstart",e=>e.stopPropagation(),{passive:true});
 host.append(dialog);
 const rect=rail.getBoundingClientRect(),b=source.getBoundingClientRect();
 dialog.style.bottom=innerHeight-rect.top+10+'px';
 dialog.style.maxHeight=Math.max(100,rect.top-32)+'px';
 dialog.showModal();source.setAttribute('aria-expanded','true');
 dialog.style.transformOrigin=(b.left+b.width/2-dialog.getBoundingClientRect().left)+'px bottom';
 if(!reduced)flight=dialog.animate(curve208(),{duration:200});
 dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.onpointerdown=e=>{
  e.stopPropagation();
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){e.preventDefault();close()}
 }
}
function install208(){
 document.addEventListener('click',e=>{
  const gear=e.target.closest('.gear197>summary');
  if(!gear)return;
  e.stopImmediatePropagation();e.preventDefault();
  const items=[...gear.parentElement.querySelectorAll('.fr-menu-children button')];
  popup208(gear,gear,'Настройки и помощь',items.map(item=>[item.textContent,()=>item.click()]))
 },true)
}
function shortcuts208(nav,select){
 for(const button of nav.querySelectorAll('[data-action="tab-plan"],[data-action="tab-operations"]')){
  const action=button.dataset.action,plan=action==='tab-plan';
  button.title=plan?'Удерживайте для быстрого доступа к плану':'Удерживайте для поиска и фильтров';
  button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');
  function open(){
   if(!button.isConnected||document.querySelector('dialog[open]'))return;
   const host=nav.closest('#finrate'),move=!button.hasAttribute('aria-current');
   if(move)select(action);
   const show=()=>{
    const anchor=host.querySelector('.fr-bottom-nav [data-action="'+action+'"][aria-current=page]');
    if(!anchor)return;
    const screen=anchor.closest('.fr-screen');
    const run=id=>()=>screen.querySelector('[data-action="'+id+'"]')?.click();
    popup208(anchor,anchor.closest('.fr-bottom-nav'),plan?'План':'Операции',plan?
     [['Платежи',run('payments')],['Доходы',run('income-plans')],['Распределение доходов',run('plan-distribution')],['Накопления',run('savings')]]:
     [['Поиск',Object.assign(()=>screen.querySelector('.fr-toolbar input')?.focus(),{focusInput:true})],['Фильтры',run('filter-open')]])
   };
   if(move&&!matchMedia('(prefers-reduced-motion:reduce)').matches)setTimeout(show,160);
   else show()
  }
  button.oncontextmenu=e=>e.preventDefault();
  button.onkeydown=e=>{if(['ArrowUp','ContextMenu'].includes(e.key)){e.preventDefault();open()}};
  button.open208=open
 }
}
export function refine208({js,css}){
 const sub=(a,b)=>{assert.equal(js.split(a).length,2,a);js=js.replace(a,()=>b)};
 const i=js.indexOf('function install201(){'),j=js.indexOf('function elastic200(',i);
 assert.ok(i>0&&j>i);
 const curve=js.match(/const curve=(frames198\(\).+?opacity:Math.min\(1,3\*x\)\}\)\));/)[1];
 sub('const curve='+curve+';','const curve=curve208();');
 js=js.slice(0,i)+'function curve208(){return '+curve+'}\n'+[popup208,install208,shortcuts208].join('\n')+'\n'+js.slice(j);
 sub('setup197(){install201();','setup197(){install208();');
 sub('<summary aria-label="Настройки и помощь">','<summary aria-haspopup="dialog" aria-expanded="false" aria-label="Настройки и помощь">');
 sub('let w=!1;function $(){clearTimeout(I?.hold)','shortcuts208(e,t);let w=!1;function $(){clearTimeout(I?.hold)');
 sub('from:F.find(U=>U.button===c)},c.contains(M.target)',`from:F.find(U=>U.button===c)};
 const pressed=M.target.closest('button');
 if(pressed?.open208)I.hold=setTimeout(()=>{R(M,false);w=true;pressed.open208()},340);
 c.contains(M.target)`);
 css+=`
 #finrate#finrate .fr-screen.fu-underlap>:is(.fr-trend-body,.fr-menu-list).fu-underlap-body{padding-top:var(--fu-overlap)}
 #finrate .quick208 strong{display:block;margin-bottom:12px}
 #finrate .quick208 button{min-height:48px;font-weight:550}
 #finrate .fr-bottom-nav button[aria-haspopup=dialog]{-webkit-touch-callout:none;user-select:none}
 `;
 return {js,css}
}
