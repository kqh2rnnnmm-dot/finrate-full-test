import assert from 'node:assert/strict';

// The modal top layer owns the entire gesture, including touches outside the sheet.
function install200(){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 document.addEventListener('click',e=>{
  const gear=e.target.closest('.gear197>summary');
  if(!gear)return;
  e.stopImmediatePropagation();e.preventDefault();
  const d=gear.parentElement, panel=d.querySelector('.prefs197'),start=gear.getBoundingClientRect();
  if(d.open)return;
  d.open=true;
  const box=panel.getBoundingClientRect(),modal=document.createElement('dialog');
  modal.className='modal200';modal.setAttribute('aria-label','Настройки и помощь');
  const handle=document.createElement('button');
  handle.type='button';handle.className='handle200';handle.setAttribute('aria-label','Свернуть настройки');
  panel.prepend(handle);d.append(modal);modal.append(panel);
  Object.assign(panel.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px',right:'auto',bottom:'auto'});
  modal.showModal();
  const rect=()=>{const p=d.parentElement.getBoundingClientRect(),r=gear.getBoundingClientRect();
   const h=Math.min(440,p.height*.85);
   Object.assign(panel.style,{left:(2*p.left+p.width-r.right)+'px',top:(r.bottom-h)+'px',width:(2*r.right-2*p.left-p.width)+'px',height:h+'px'})};
  const ro=new ResizeObserver(rect);ro.observe(d.parentElement);
  const cleanup=new MutationObserver(()=>{if(!modal.isConnected){ro.disconnect();cleanup.disconnect()}});
  cleanup.observe(document.body,{childList:true,subtree:true});
  let closing=false,drag,block=false;
  const opts={duration:reduce.matches?0:390,easing:'cubic-bezier(.22,.78,.24,1)',fill:'both'};
  modal.animate([{backgroundColor:'rgba(0,0,0,0)'},{backgroundColor:'rgba(0,0,0,.48)'}],opts);
  function shape(r,g){return 'inset('+(r.height-g.height)+'px 0 0 '+(r.width-g.width)+'px round '+g.height/2+'px)'}
  const full='inset(0px 0px 0px 0px round 26px)';
  const reveal=panel.animate([{clipPath:shape(box,start)},{clipPath:full}],opts);
  const contents=[...panel.children].map(c=>c.animate([{opacity:0,transform:'translateY(14px)'},{offset:.45,opacity:0},{opacity:1,transform:'none'}],opts));
  function finish(){
   cleanup.disconnect();ro.disconnect();modal.close();d.open=false;handle.remove();panel.removeAttribute('style');
   contents.forEach(a=>a.cancel());panel.getAnimations().forEach(a=>a.cancel());
   modal.replaceWith(panel);if(gear.isConnected)gear.focus({preventScroll:true})
  }
  function close(){
   if(closing)return;closing=true;
   if(reduce.matches)return finish();
   const r=panel.getBoundingClientRect(),g=gear.getBoundingClientRect();
   const mask=getComputedStyle(panel).clipPath,move=getComputedStyle(panel).transform;
   reveal.cancel();
   for(const a of contents){const c=a.effect.target;const opacity=getComputedStyle(c).opacity;a.cancel();c.animate([{opacity},{opacity:0}],{duration:100,fill:'both'})}
   modal.animate([{backgroundColor:getComputedStyle(modal).backgroundColor},{backgroundColor:'transparent'}],{...opts,duration:300});
   const a=panel.animate([{clipPath:mask,transform:move},{clipPath:shape(r,g),transform:'none'}],{...opts,duration:300});
   a.finished.then(finish,finish)
  }
  modal.oncancel=ev=>{ev.preventDefault();close()};
  modal.addEventListener('click',ev=>{
   if(block||closing||ev.target===modal||ev.target.closest('[data-prefs-back],.handle200')){
    ev.stopImmediatePropagation();ev.preventDefault();if(!block)close()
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
   if(!block&&y<6)return;
   block=true;modal.setPointerCapture(ev.pointerId);drag.dy=y;
   panel.style.transform='translateY('+Math.min(112,y*.65)+'px)'
  };
  modal.onpointerup=modal.onpointercancel=ev=>{
   if(ev.pointerId!==drag?.id)return;
   const {dy,t}=drag;drag=null;
   if(!block)return;
   if(ev.type==='pointerup'&&(dy>60||dy>25&&dy/(performance.now()-t)>.45))return close();
   panel.animate([{transform:panel.style.transform},{transform:'none'}],{duration:reduce.matches?0:190});panel.style.transform=''
  };
 },true)
}
function elastic200(el,over){
 const dx=matchMedia('(prefers-reduced-motion: reduce)').matches?0:8*Math.tanh(over/48);
 if(dx)el.style.transformOrigin=dx<0?'right center':'left center';
 el.style.transform=dx?'scaleX('+(1+Math.abs(dx)/el.offsetWidth)+')':'';
 for(const b of el.querySelectorAll('button'))b.style.transform=dx?'scaleX('+(1/(1+Math.abs(dx)/el.offsetWidth))+')':''
}
export function refine200({js,css}){
 const sub=(a,b,n=1)=>{assert.equal(js.split(a).length-1,n,a);js=js.replaceAll(a,()=>b)};
 const i=js.indexOf('function setup197(){'),j=js.indexOf('// Scope touch feedback',i);
 assert.ok(i>=0&&j>i);
 js=js.slice(0,i)+install200.toString()+'\n'+elastic200.toString()+'\nfunction setup197(){install200();\n'+js.slice(j);
 // Never sample the transparent navigation hit area as the fill.
 sub('layer.style.color=getComputedStyle(opening?b:a).backgroundColor;',`const chip=document.createElement('i');chip.style.backgroundColor='var(--panel)';screen.append(chip);
 layer.style.color=getComputedStyle(chip).backgroundColor;chip.remove();`);
 sub("if(parked)parked();else dispatch('tab-home')","busy=false;if(parked)parked();else dispatch('tab-home')");
 sub("plus.onclick=record;",`plus.onclick=e=>{e.stopPropagation();record()};`);
 sub('const t=Math.min(1,(now-t0)/520)','const t=Math.max(0,Math.min(1,(now-t0)/520))');
 sub('function clear(){layer.remove();','function clear(){if(!layer.isConnected)return;layer.remove();');
 sub("document.body.append(layer);\n const path",`document.querySelector('.flow198')?.remove();
 document.body.append(layer);
 const path`);
 sub('function tick(now){\n  const t=', 'function tick(now){\n  if(!layer.isConnected)return;const t=');
 // Keep a single direction for all core screen changes. Don't move the dock with the body.
 sub('.fr-accounts-browser,.fr-home-experience,','.fr-accounts-browser,.ou-home,.fr-home-experience,');
 sub('else for(let St of Je)me(St,te,190)',`else for(let St of Je)F?me(St,[{translate:(M===0||m==="amount"?-1:R===0||re==="amount"?1:Math.sign(M-R)||1)*e.clientWidth+"px 0"},{translate:"0px 0"}],{duration:305,easing:"cubic-bezier(.22,.68,.26,1)"}):me(St,te,190)`);
 sub('return edge+6*Math.tanh((q-edge)/24)','elastic200(seg,(q-edge)*(r.width-10)/200);return edge');
 sub("seg.classList.remove('frx-moving');","seg.classList.remove('frx-moving');elastic200(seg,0);",2);
 sub('t.classList.remove("swiping"),t.style.removeProperty("--offset")','t.classList.remove("swiping"),elastic200(t,0),t.style.removeProperty("--offset")');
 sub('o.moved=!0,t.style.setProperty("--offset",','o.moved=!0,t.classList.add("swiping"),elastic200(t,o.active?Math.max(0,m)+Math.min(0,m+t.clientWidth/2):Math.min(0,m)+Math.max(0,m-t.clientWidth/2)),t.style.setProperty("--offset",');
 sub('let E=c.target.closest("button");E&&t.contains(E)', 'let E=r[Number(c.clientX>t.getBoundingClientRect().left+t.offsetWidth/2)];E&&t.contains(E)');
 sub('if(!o.moved&&Math.abs(m)<Math.abs(c.clientY-o.y))','if(!o.moved&&!t.matches(".fr-mode")&&Math.abs(m)<Math.abs(c.clientY-o.y))');
 css+=`
#finrate#finrate .gear197 dialog.modal200[open]{display:block;position:fixed;inset:0;box-sizing:border-box;width:100%;height:100%;max-width:none;max-height:none;padding:0;margin:0;border:0;box-shadow:none;overflow:hidden;overscroll-behavior:none;touch-action:none;color:var(--ink);background:#0008}
#finrate#finrate .modal200::backdrop{background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none}
#finrate#finrate .modal200 .prefs197{padding-top:0}
#finrate#finrate .modal200 .handle200{display:grid;place-items:center;width:100%;height:30px;min-height:30px;padding:0;touch-action:none;background:none;border:0;box-shadow:none}
#finrate#finrate .handle200:before{content:"";width:32px;height:4px;background:var(--palette-12);border-radius:9px}
#finrate#finrate .modal200 .fr-menu-children{overscroll-behavior:contain;touch-action:pan-y}
#finrate#finrate .fr-mode{touch-action:none}
#finrate#finrate :is(.frx-switch,[data-swipe]):not(.swiping,.frx-moving),#finrate#finrate :is(.frx-switch,[data-swipe]):not(.swiping,.frx-moving)>button{transition:transform .36s cubic-bezier(.23,.85,.29,1.32),color .2s}
#finrate#finrate :is(.frx-moving,.swiping),#finrate#finrate :is(.frx-moving,.swiping)>button{transition:none}
#finrate#finrate .fr-app .fr-screen[data-core] > :is(.fr-plan-drawer,.fr-bottom-nav){opacity:var(--dock199,1)}
#finrate#finrate .frx-plus{touch-action:manipulation;z-index:8}
#finrate#finrate .frx-plus svg{pointer-events:none}
`;
 return {js,css}
}
