import assert from 'node:assert/strict';
export function refine203({js,css}){
 function sub(a,b){assert.equal(js.split(a).length,2,a);js=js.replace(a,()=>b)}
 // Keep a solid surface beneath the fading bridge until the silhouette covers it.
 sub("setProperty('--dock199',1-cover)","setProperty('--dock199',cover>=1?0:1)");
 sub('const join=smooth(1-Math.abs(2*p-1))','const join=smooth(1-Math.abs(2*p-1)/.5)');
 // Measure the stationary screen, never the changing aperture.
 sub('e.measure=new ResizeObserver(E),e.measure.observe(e)',`e.measure=new ResizeObserver(()=>{E();o?.style.setProperty('--sheet-width',r.clientWidth+'px')}),o?.style.setProperty('--sheet-width',r.clientWidth+'px'),e.measure.observe(r),e.measure.observe(e)`);
 sub("el.style.setProperty('--glint202',(50+30*g.edge.x)+'%');","");
 sub('function setup197(){install201();',`function setup197(){install201();
 document.addEventListener('pointerdown',ev=>{
  const rail=ev.target.closest('.fr-category-carousel,.frx-picks');
  if(!rail||!ev.isPrimary||ev.button!==0)return;
  const begin=ev.clientX;
  elastic200(rail,0);
  const move=e=>{
   if(e.pointerId!==ev.pointerId)return;
   const dx=e.clientX-begin;
   const edge=rail.matches('.frx-picks')?!rail.querySelector('[data-step="'+(dx>0?-1:1)+'"]'):
    rail.getAttribute('aria-valuenow')===rail.getAttribute(dx>0?'aria-valuemin':'aria-valuemax');
   elastic200(rail,edge?dx:0);
  };
  const end=e=>{
   if(e.pointerId!==ev.pointerId)return;
   elastic200(rail,null);
   document.removeEventListener('pointermove',move,true);
   for(const type of ['pointerup','pointercancel'])document.removeEventListener(type,end,true);
  };
  document.addEventListener('pointermove',move,true);
  for(const type of ['pointerup','pointercancel'])document.addEventListener(type,end,true)
 },true);`);
 const start=css.indexOf('#finrate#finrate [data-glass202]');
 assert.ok(start>css.length-2200);css=css.slice(0,start)+`
 #finrate#finrate [data-glass202]{
  scale:calc(1 + .036 * var(--lift202));
  translate:calc(4px * var(--pull202)) 0;
  border-radius:999px;
 }
 #finrate#finrate .frx-switch[data-glass202] i,
 #finrate#finrate [data-swipe][data-glass202]::before,
 #finrate#finrate .fr-bottom-nav[data-glass202] .fr-tab-highlight{
  translate:calc(3px * var(--pull202)) 0;
 }
}
#finrate#finrate .fr-app :is(.fr-mode,.fr-section-tabs,.fr-account-tabs,.month-switch,.frx-picks,.fr-category-carousel,.fr-category-carousel-highlight,.frx-switch,.frx-switch i,.fr-tab-highlight,[data-swipe]),
#finrate#finrate .fr-app [data-swipe]::before,
#finrate#finrate .fr-app :is(.fr-account-tabs,.fr-section-tabs,.fr-mode,.month-switch)>button{border-radius:999px}
html[data-fader=dark] #finrate#finrate .fr-app .fr-section-field.fu-money-field:not(:has([aria-invalid=true],.is-invalid)){background:#303440!important;box-shadow:inset 0 3px 6px #0005!important}
#finrate#finrate .fr-find button[data-action=attachment-filter][aria-pressed=true]{background:var(--ink);color:var(--panel);box-shadow:none;border-color:transparent}
#finrate#finrate .fr-plan-drawer>.fr-drawer-body{box-sizing:border-box;align-self:flex-start;width:var(--sheet-width,100%);max-width:none;padding-inline:var(--fr-side-gap);transition:none}
#finrate#finrate .fr-plan-drawer .fr-drawer-title:not(.fr-visually-hidden){box-sizing:border-box;width:var(--sheet-width,100%);text-align:center;pointer-events:none}
#finrate#finrate .fu-underlap .fr-payment-actions-list{--picker-edge:linear-gradient(transparent,#000 12px)}
`;
 css=css.replace(':not([data-share-input]):not([aria-invalid=true]):not(.is-invalid){background:#303440',':not([data-share-input],.fu-money-field input,.fr-share-field input,.fu-field:has(.fu-field-caption) input):not([aria-invalid=true]):not(.is-invalid){background:#303440');
 css=css.replace('max(calc(var(--title-stop) + 42px),var(--fu-top-edge,80px))','max(var(--title-stop),var(--fu-top-edge,var(--title-stop)))');
 assert.ok(css.includes('var(--fu-top-edge,var(--title-stop))'));
 return {js,css}
}
