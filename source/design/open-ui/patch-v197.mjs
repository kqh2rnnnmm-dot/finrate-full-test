import assert from 'node:assert/strict';

// Keep the existing Full/Lite command handlers, including demo-only items.
function settings197(html){
 const gear='<svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><path d="M10 2h4l.65 2.6 2 .95 2.45-1.15 2.1 3.5-2 1.9.2 2.2-.2 2.2 2 1.9-2.1 3.5-2.45-1.15-2 .95L14 22h-4l-.65-2.6-2-.95-2.45 1.15-2.1-3.5 2-1.9L4.6 12l.2-2.2-2-1.9 2.1-3.5 2.45 1.15 2-.95Z"/><circle cx="12" cy="12" r="3.6"/></svg>';
 return html.replace('fr-menu-accordion','gear197').replace(/<summary>.*?<\/summary>/,
 '<summary aria-label="Настройки и помощь">'+gear+'</summary><section class="prefs197" aria-label="Настройки и помощь"><header><button type="button" data-prefs-back aria-label="Назад"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button><h1>Настройки и помощь</h1></header></section>').replace('</section>','').replace('</details>','</section></details>');
}
function setup197(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const sync=d=>{
  const host=d.parentElement;
  if(!host||!host.closest('.fr-route-host'))return;
  for(const el of host.children)if(el.matches('.fr-header,.fr-menu-list'))el.inert=d.open;
  if(d.open)d.querySelector('[data-prefs-back]').focus({preventScroll:true});
 };
 document.addEventListener('toggle',e=>{if(e.target.matches?.('.gear197'))sync(e.target)},true);
 function change(d,close){
  const gear=d.querySelector('summary'),panel=d.querySelector('.prefs197');
  if(d.busy){if(close)d.pending=true;return}
  const finish=()=>{d.busy=false;if(d.pending&&!close){d.pending=false;change(d,true);return}if(close&&d.isConnected){
    d.skip=true;gear.click();d.skip=false;gear.focus({preventScroll:true});
  }};
  if(close)d.pending=false;const start=gear.getBoundingClientRect();
  d.busy=true;
  requestAnimationFrame(()=>{
   if(!d.open||reduced.matches){finish();return}
   const box=panel.getBoundingClientRect(),x=start.left+start.width/2-box.left,y=start.top+start.height/2-box.top;
   const at='px at '+x+'px '+y+'px)';
   const a=panel.animate([{clipPath:'circle('+start.width/2+at},{clipPath:'circle('+Math.ceil(Math.hypot(box.width,box.height))+at}],
    {duration:390,direction:close?'reverse':'normal',easing:'cubic-bezier(.35,0,.22,1)'});
   a.finished.then(finish,finish);
  });
 }
 document.addEventListener('click',e=>{
  const d=e.target.closest('.gear197');if(!d||d.skip)return;
  if(e.target.closest('[data-prefs-back]')){e.stopPropagation();e.preventDefault();change(d,true)}
  else if(e.target.closest('summary')&&!d.open)change(d,false);
 },true);
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;
  const d=document.querySelector('.fr-route-host .gear197[open]');
  if(d){e.preventDefault();e.stopPropagation();change(d,true)}
 },true);
 // Scope touch feedback to the physical target, even on a re-render.
 let pressed;
 function release(){pressed?.removeAttribute('data-pressed197');pressed=null}
 document.addEventListener('pointerdown',e=>{release();pressed=e.target.closest('.fr-month button');pressed?.setAttribute('data-pressed197','')},true);
 for(const type of ['pointerup','pointercancel','scroll'])document.addEventListener(type,release,true);
}
let lastMonth197=-Infinity;
function slide197(title,old,dir){
 if(!title)return;
 const now=performance.now(),fast=now-lastMonth197<235;lastMonth197=now;
 const value=title.querySelector('[data-new197]')?.textContent||title.textContent;
 title.textContent=value;
 if(fast||old===value||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const a=document.createElement('span'),b=document.createElement('span');
 a.textContent=old;a.setAttribute('aria-hidden','true');b.textContent=value;b.dataset.new197='';
 title.replaceChildren(a,b);
 const opts={duration:210,easing:'cubic-bezier(.25,.65,.3,1)',fill:'both'};
 const pos=n=>({transform:'translateX('+n*100+'%)'});
 a.animate([pos(0),pos(-dir)],opts);
 const anim=b.animate([pos(dir),pos(0)],opts);
 const finish=()=>{if(b.parentNode===title)title.textContent=value};
 anim.finished.then(finish,finish);
}
export function refine197({js,css}){
 function sub(a,b,n=1){assert.equal(js.split(a).length,n+1,a);js=js.replaceAll(a,()=>b)}
 sub(".fr-menu-list,.fr-persistent-menu,.fr-back,.fr-update-banner",".fr-menu-list,.gear197,.fr-persistent-menu,.fr-back,.fr-update-banner",2);
 sub('==="menu"&&!h.target.closest(".fr-mode")','==="menu"&&!h.target.closest(".fr-mode,.gear197")');
 sub('==="menu"&&!g.target.closest(".fr-mode")','==="menu"&&!g.target.closest(".fr-mode,.gear197")');
 sub('</div>${i}</nav>','</div></nav>${settings197(i)}',2);
 sub('for(let St of xe.children)me(St,te,230)','if(!xe.matches(".fr-persistent-menu"))for(let St of xe.children)me(St,te,230)');
 sub('z=P?-1:1,F=c.fromIsland','z=m==="category"&&["home","amount"].includes(t?.route)?1:t?.route==="category"&&["home","amount"].includes(m)?-1:P?-1:1,F=c.fromIsland');
 sub("const paint=dark?'#292c33':'#fff';","const paint=getComputedStyle(screen.querySelector(opening?'.frx-open':'.fr-bottom-nav')).backgroundColor;");
 sub('I=i.dataset.period;requestAnimationFrame','I=i.dataset.period,old197=(i.querySelector("[data-new197]")||i.querySelector(".fr-month-title"))?.textContent;requestAnimationFrame');
 sub('E.querySelector(".fr-month-title").animate([{opacity:.25,transform:"translateX("+u*18+"px)"},{opacity:1,transform:"none"}],{duration:220})','slide197(E.querySelector(".fr-month-title"),old197,u)');
 sub("items.length?'Другие категории':'Выбрать категорию';","items.length?'Другие категории':'Выбрать категорию';q('.frx-next').toggleAttribute('data-forward197',!ctx?.editing);");
 js+='\n;'+[settings197,slide197,setup197].map(fn=>fn.toString()).join('\n')+'\nlet lastMonth197=-Infinity;setup197();';
 css=css.replace('--fr-side-gap:24px','--fr-side-gap:12px').replace(/@keyframes frx-blue[^\n]+/,s=>s.replaceAll('#fff','var(--panel)'));
 // Only the horizontal argument of legacy outer boxes. Preserve vertical rhythms.
 css=css.replace(/((?:padding|margin|inset):(?:[0-9]+(?:px)?|var\(--category-search-top\)|max\(16px,var\(--fr-viewport-top\)\)) )24px(?=[ ;}])/g,'$1var(--fr-side-gap)')
  .replaceAll('left:24px;right:24px','left:var(--fr-side-gap);right:var(--fr-side-gap)')
  .replace('width:calc(100% - 48px);min-height:54px','width:auto;min-height:54px');
 css+=`
#finrate .fr-app .fr-persistent-menu,#finrate .fr-app .fr-header .fr-category-new{right:var(--fr-side-gap)!important}
#finrate .fr-app .fr-persistent-menu{padding:0;transition:width .39s cubic-bezier(.35,0,.22,1),border-radius .39s ease}
#finrate .fr-app .fr-persistent-menu .frx-menu-caption{inset:0;width:auto;height:auto;background:transparent;display:grid;place-items:center;line-height:1.2;transform:none;transition:opacity .085s linear}
#finrate .fr-app .fr-persistent-menu[data-frx-cancel] .frx-menu-caption{transition:opacity .145s ease .135s}
#finrate .fr-app .fr-persistent-menu .fr-menu-bars{transition:opacity .12s ease .105s}
#finrate .fr-app .fr-persistent-menu[data-frx-cancel] .fr-menu-bars{transition-delay:0s}
#finrate .fr-app .frx-next[data-forward197]{position:relative;padding-inline:26px}
#finrate .frx-next[data-forward197]::after{content:'';position:absolute;right:18px;top:50%;width:8px;height:8px;border:solid currentColor;border-width:2px 2px 0 0;transform:translateY(-50%) rotate(45deg)}
#finrate .fr-app .fr-month .fr-month-title{position:relative;overflow:hidden;isolation:isolate}
#finrate .fr-month-title>span{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none}
#finrate .fr-app .fr-screen .fr-month:not(.choosing) button:not([data-pressed197]){box-shadow:none!important;background:transparent!important;transform:none}
#finrate .fr-app .fr-screen .fr-month:not(.choosing) button[data-pressed197]{background:var(--soft)}
#finrate .fr-screen:has(>.gear197){--fr-nav-height:78px}
#finrate .fr-screen:has(>.gear197)>.fr-menu-list{padding-bottom:calc(100px + var(--fr-bottom-gap))}
#finrate .gear197>summary{position:absolute;right:var(--fr-side-gap);bottom:var(--fr-bottom-gap);width:var(--fr-nav-height,78px);height:var(--fr-nav-height,78px);border-radius:50%;display:grid;place-items:center;background:var(--panel);color:var(--ink);box-shadow:0 4px 16px var(--palette-19),inset 0 0 0 1px var(--line);z-index:7;cursor:pointer;list-style:none}
#finrate .gear197>summary::-webkit-details-marker{display:none}
#finrate .gear197[open]>summary{visibility:hidden}
#finrate .gear197 .prefs197{position:absolute;inset:0;background:var(--bg);z-index:12;display:flex;flex-direction:column;color:var(--ink);padding:var(--fr-header-inset,0px) var(--fr-side-gap) var(--fr-bottom-gap)}
#finrate .prefs197 header{display:grid;grid-template-columns:48px 1fr 48px;align-items:center;min-height:80px}
#finrate .prefs197 h1{text-align:center;font-size:clamp(18px,5vw,22px);margin:0}
#finrate .prefs197 header button{height:48px;color:inherit;display:grid;place-items:center}
#finrate .prefs197 .fr-menu-children{overflow:auto;padding:0;display:grid;gap:10px}
#finrate .prefs197 .fr-menu-item{min-height:54px;width:100%;padding:12px 16px;border-radius:var(--fr-radius);background:var(--panel)}
#finrate .fr-app:has(.fr-route-host .gear197[open]) .fr-persistent-menu{visibility:hidden}
#finrate .fr-app .frx-closing .frx-plus{animation:none;transition:background .12s,color .1s}
@media(prefers-reduced-motion:reduce){#finrate .fr-app .fr-persistent-menu,#finrate .fr-app .fr-persistent-menu *{transition:none!important}#finrate .frx-opening .frx-plus{animation:none}}
`;
 return {js,css};
}
