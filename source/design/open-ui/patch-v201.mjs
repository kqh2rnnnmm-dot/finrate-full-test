import assert from 'node:assert/strict';

// A single progress value drives the finger, the release and the reverse animation.
function install201(){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 document.addEventListener('click',e=>{
  const gear=e.target.closest('.gear197>summary');
  if(!gear)return;
  e.stopImmediatePropagation();e.preventDefault();
  const d=gear.parentElement,panel=d.querySelector('.prefs197');
  if(d.open)return;
  d.open=true;
  const modal=document.createElement('dialog');
  modal.className='modal200';modal.setAttribute('aria-label','Настройки и помощь');
  const handle=document.createElement('button');
  handle.type='button';handle.className='handle200';handle.setAttribute('aria-label','Свернуть настройки');
  panel.prepend(handle);d.append(modal);modal.append(panel);
  let progress=0,frame,closing=false,drag,block=false,height,width,size;
  const contents=[...panel.children].filter(c=>c!==handle);
  const draw=p=>{
   progress=p;
   const y=(height-size)*(1-p),x=(width-size)*(1-p);
   panel.style.clipPath='inset('+y+'px 0 0 '+x+'px round '+(26*p+size/2*(1-p))+'px)';
   modal.style.backgroundColor='rgba(0,0,0,'+.48*p+')';
   handle.style.transform='translate('+x/2+'px,'+y+'px)';
   handle.style.opacity=Math.min(1,p*3);
   for(const c of contents){
    c.style.opacity=Math.max(0,(p-.4)/.6);
    c.style.transform='translate('+x/2+'px,'+y+'px)';
   }
  };
  const rect=()=>{
   const parent=d.parentElement.getBoundingClientRect(),r=gear.getBoundingClientRect();
   size=r.width;height=Math.min(440,parent.height*.85);width=2*r.right-2*parent.left-parent.width;
   Object.assign(panel.style,{left:(r.right-width)+'px',top:(r.bottom-height)+'px',width:width+'px',height:height+'px',right:'auto',bottom:'auto'});
   draw(progress)
  };
  modal.showModal();rect();
  const ro=new ResizeObserver(rect);ro.observe(d.parentElement);
  const cleanup=new MutationObserver(()=>{if(!modal.isConnected)stop()});
  cleanup.observe(document.body,{childList:true,subtree:true});
  function stop(){cancelAnimationFrame(frame);cleanup.disconnect();ro.disconnect()}
  function finish(){
   stop();modal.close();d.open=false;handle.remove();panel.removeAttribute('style');
   for(const c of contents){c.style.removeProperty('opacity');c.style.removeProperty('transform')}
   modal.replaceWith(panel);if(gear.isConnected)gear.focus({preventScroll:true})
  }
  function settle(to){
   cancelAnimationFrame(frame);closing=!to;
   const from=progress,t0=performance.now(),duration=reduce.matches?0:(to?390:310)*Math.sqrt(Math.abs(to-from));
   function tick(now){
    const t=duration?Math.min(1,Math.max(0,(now-t0)/duration)):1;
    draw(from+(to-from)*(1-(1-t)**3));
    if(t<1)frame=requestAnimationFrame(tick);else if(!to)finish()
   }
   tick(t0)
  }
  settle(1);
  modal.oncancel=ev=>{ev.preventDefault();if(!closing)settle(0)};
  modal.addEventListener('click',ev=>{
   if(block||closing||ev.target===modal||ev.target.closest('.handle200')){
    ev.stopImmediatePropagation();ev.preventDefault();if(!block&&!closing)settle(0)
   }
  },true);
  modal.onpointerdown=ev=>{
   block=false;
   if(!ev.isPrimary||ev.button||closing||ev.target===modal||panel.querySelector('.fr-menu-children').scrollTop>0&&ev.target.closest('.fr-menu-children'))return;
   drag={id:ev.pointerId,y:ev.clientY,t:performance.now(),dy:0}
  };
  modal.onpointermove=ev=>{
   if(ev.pointerId!==drag?.id||closing)return;
   const y=Math.max(0,ev.clientY-drag.y);
   if(!block&&y<4)return;
   if(!block){cancelAnimationFrame(frame);drag.from=progress;block=true;modal.setPointerCapture(ev.pointerId)}
   drag.dy=y;
   draw(Math.max(0,drag.from-y/Math.max(1,height-size)))
  };
  modal.onpointerup=modal.onpointercancel=ev=>{
   if(ev.pointerId!==drag?.id)return;
   const {dy,t}=drag;drag=null;
   if(!block)return;
   settle(ev.type==='pointerup'&&(dy>60||dy>25&&dy/(performance.now()-t)>.45)?0:1)
  };
 },true)
}
export function refine201({js,css}){
 const sub=(a,b,n=1)=>{assert.equal(js.split(a).length-1,n,a);js=js.replaceAll(a,()=>b)};
 const i=js.indexOf('function install200(){'),j=js.indexOf('function elastic200(',i);
 assert.ok(i>0&&j>i);js=js.slice(0,i)+install201.toString()+'\n'+js.slice(j);
 sub('setup197(){install200();','setup197(){install201();');
 const arrow=js.match(/<button type="button" data-prefs-back.*?<\/button>/)[0];
 sub(arrow,'');
 sub(',["fader","Цвет ползунка и корпуса",[["match","Как в приложении"],["invert","Противоположный"],["light","Светлый"],["dark","Тёмный"]]]','');
 for(const m of ['!0','!1']){
  const toggle='${Yc('+m+')}';
  const nav='<nav id="fr-menu-panel" class="fr-menu-list" aria-label="Разделы FinRate">';
  const body='<div class="mode-items">${o.join("")}</div></nav>';
  sub(nav+toggle+' '+body,nav+body+toggle)
 }
 sub('.fr-menu-list,.gear197,.fr-persistent-menu','.fr-menu-list,.fr-mode,.gear197,.fr-persistent-menu',2);
 css=css.replace('#finrate .fr-app:has(.fr-route-host .gear197[open]) .fr-persistent-menu{visibility:hidden}','');
 css+=`
#finrate#finrate .prefs197 header{display:flex;justify-content:center;align-items:center}
#finrate#finrate .modal200 .handle200{position:relative;z-index:1}
#finrate#finrate .fr-screen>.fr-mode[data-swipe]{position:absolute;bottom:var(--fr-bottom-gap);left:var(--fr-side-gap);right:calc(var(--fr-side-gap) + var(--fr-nav-height) + 12px);height:var(--fr-nav-height);box-sizing:border-box;z-index:7;margin:0;border-radius:999px;padding:5px;box-shadow:0 4px 17px var(--palette-19);container-type:inline-size}
#finrate#finrate .fr-screen>.fr-mode[data-swipe]::before{inset:5px auto 5px 5px;width:calc(50% - 5px);border-radius:999px}
#finrate#finrate .fr-screen>.fr-mode[data-swipe]>button{min-width:0;padding:0 2px;letter-spacing:-.025em;font-size:clamp(10px,3.2vw,17px);font-size:clamp(10px,5.85cqw,17px);white-space:nowrap;border-radius:999px}
`;
 return {js,css}
}
