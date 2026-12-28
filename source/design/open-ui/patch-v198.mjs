import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {frames198} from './liquid-motion.mjs';

// Same physical button through an interrupted change. The right edge stays anchored.
function stretch198(menu,active){
 const was=menu.hasAttribute('data-frx-cancel');
 if(was===active)return;
 const label=menu.querySelector('.frx-menu-caption'),bars=menu.querySelector('.fr-menu-bars');
 const before=menu.getBoundingClientRect().width;
 const start=Number(getComputedStyle(label).opacity),icon=Number(getComputedStyle(bars).opacity);
 menu.flow198?.forEach(a=>a.cancel());
 menu.toggleAttribute('data-frx-cancel',active);
 if(!before||!menu.offsetWidth||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const end=active?104:48;
 const opts={duration:active?410:350,easing:'linear'};
 const clamp=n=>Math.min(1,Math.max(0,n));
 const curve=frames198();
 menu.flow198=[
 menu.animate(curve.map(({x,y,b})=>{
   const w=before+(end-before)*(.62*x+.38*b);
   return {width:w+'px',borderRadius:(24-6*(x-y))+'px',scale:'1 '+(1-.19*(x-y))}
 }),opts),
 label.animate(curve.map(({x,b})=>({opacity:active?start+(1-start)*clamp((b-.65)*3):start*clamp(1-3*x)})),opts),
 bars.animate(curve.map(({x,b})=>({opacity:active?icon*clamp(1-3*x):icon+(1-icon)*clamp((b-.56)*2.4)})),opts)
 ];
}

// Connect the two real surface positions, then release them in the opposite state.
function morph(screen,opening,done){
 const from=screen.querySelector(opening?'.frx-switch':'.fr-bottom-nav');
 const dot=screen.querySelector(opening?'.frx-open':'.frx-plus');
 if(!from||!dot||matchMedia('(prefers-reduced-motion: reduce)').matches){done();return}
 const l=from.getBoundingClientRect(),r=dot.getBoundingClientRect(),h=r.height,w=r.right-l.left;
 if(!h||!w){done();return}
 const layer=document.createElement('div');
 layer.className='flow198';

 const paint=getComputedStyle(screen.querySelector(opening?'.frx-open':'.fr-bottom-nav')).backgroundColor;
 const face=paint==='rgba(0, 0, 0, 0)'?getComputedStyle(screen).backgroundColor:paint;
 layer.style.cssText='position:fixed;pointer-events:none;z-index:99999;left:'+l.left+'px;top:'+r.top+'px;width:'+w+'px;height:'+h+'px;filter:drop-shadow(0 3px 8px #10213720)';
 layer.innerHTML='<div></div><div></div>';
 const [bar,bud]=layer.children;
 for(const el of layer.children)el.style.cssText='position:absolute;top:0;bottom:0;border-radius:999px;background:'+face;
 bar.style.left='0';bud.style.right='0';bud.style.width=h+'px';
 document.body.append(layer);
 const curve=frames198(),opts={duration:480,fill:'both',direction:opening?'normal':'reverse'};
 const frames=curve.map(({b},i)=>{
   const t=i/36,join=Math.sin(Math.PI*(.66*t+.34*Math.min(1,b)))**2;
   return {width:(l.width+(w-l.width)*join)+'px',transform:'scaleY('+(1-.12*join)+')',opacity:Math.min(1,t*6,(1-t)*6)}
 });
 bar.animate(frames,opts);
 bud.animate(frames.map(({opacity},i)=>({opacity,transform:'scale('+(1-.16*Math.sin(i*Math.PI/36)**2)+')'})),opts);
 if(opening)done();else screen.classList.add('frx-closing');
 // The destination is mounted under the joined shape, before the two lobes separate.
 const bridge=document.createElement('div');
 bridge.style.cssText='position:absolute;top:0;bottom:0;left:'+(l.width-h/2)+'px;right:'+h/2+'px;background:'+face+';border-radius:45%';
 layer.prepend(bridge);
 bridge.animate([0,.16,.32,.58,.76,.88,1].map((t,i)=>({offset:t,transform:'scaleY('+[0,.35,.91,.96,.65,.19,0][i]+')',opacity:i===0||i===6?0:1})),opts);
 const clock=layer.animate([{opacity:1},{opacity:1}],{duration:480});
 let switched=opening;
 function swap(){if(!switched){switched=true;if(screen.isConnected)done()}}
 function tick(){if(!layer.isConnected)return;if(clock.currentTime>=215)swap();else requestAnimationFrame(tick)}
 if(!opening)requestAnimationFrame(tick);
 const finish=()=>{swap();layer.remove()};
 clock.finished.then(finish,finish);
}
export function refine198({js,css}){
 const sub=(a,b,n=1)=>{assert.equal(js.split(a).length-1,n,a);js=js.replaceAll(a,()=>b)};
 const src=readFileSync(new URL('./liquid-motion.mjs',import.meta.url),'utf8').replaceAll('export function','function');
 js+='\n'+src+'\n'+stretch198.toString()+'\n';
 const from=js.indexOf('function morph(screen,opening,done)'),to=js.indexOf('// One compact confirmation',from);
 assert.ok(from>0&&to>from);js=js.slice(0,from)+morph.toString()+'\n'+js.slice(to);
 sub("menu.toggleAttribute('data-frx-cancel',!!active);","stretch198(menu,!!active);");
 sub('chooseParentInside:c==="quick"','chooseParentInside:c==="quick"&&u!=="operation"',2);
 sub("const cancelDraft=()=>window.frxConfirm(screen,",`const cancelDraft=()=>ctx?.editing?window.frxConfirm(screen,{title:'Отменить изменение суммы?',message:'В карточке останется прежняя сумма.',safe:'Продолжить ввод',danger:'Вернуть прежнюю сумму',onConfirm:()=>{state.value='';ctx.cancelEdit()}}):window.frxConfirm(screen,`);
 sub("extra.hidden=!ctx?.editing&&(!!ctx||expense||!mode.startsWith('full')||!incomes.length);","extra.hidden=!!ctx||expense||!mode.startsWith('full')||!incomes.length;");
 sub("extra.textContent=ctx?.editing?'Не менять':'По плану';","extra.textContent='По плану';");
 sub("ctx?.editing?'К карточке'","ctx?.editing?'Готово'");
 sub("items=ctx&&!ctx.quick?[]:list.slice(0,4)","items=ctx&&(ctx.editing||!ctx.quick)?[]:list.slice(0,4)");
 sub("if(ctx?.editing)window.frxConfirm(screen,{title:'Отменить изменение суммы?',message:'В карточке останется предыдущая сумма.',safe:'Продолжить',danger:'Не менять',onConfirm:()=>{state.value='';ctx.cancelEdit()}});else planned('income')","if(!ctx)planned('income')");
 sub("q('.frx-caption').textContent=expense?'Расход':'Доход';","q('.frx-caption').textContent=ctx?.editing?'Изменение суммы':expense?'Расход':'Доход';");
 // A rounded rectangle travels out of the gear. The contents retain their type size.
 sub("const at='px at '+x+'px '+y+'px)';",`const clip=n=>'inset('+[(y-start.height/2)*n,(box.width-x-start.width/2)*n,(box.height-y-start.height/2)*n,(x-start.width/2)*n].map(v=>v+'px').join(' ')+' round '+start.height/2*n+'px)';`);
 sub("[{clipPath:'circle('+start.width/2+at},{clipPath:'circle('+Math.ceil(Math.hypot(box.width,box.height))+at}]","frames198().map(({x,b})=>({clipPath:clip(Math.max(0,1-.35*x-.65*b))}))");
 sub("duration:390,direction:close?'reverse':'normal',easing:'cubic-bezier(.35,0,.22,1)'","duration:430,direction:close?'reverse':'normal',easing:'linear'");
 css=css.replace('width:48px!important;max-width:112px','width:48px;max-width:112px').replace('width:104px!important;border-radius:32px','width:104px;border-radius:32px');
 css+=`
#finrate#finrate .fr-app .fr-persistent-menu,#finrate#finrate .gear197>summary,#finrate#finrate .fr-header .fr-category-new,#finrate#finrate .fr-filter-button{border:none;box-shadow:0 4px 15px var(--palette-19)}
#finrate#finrate .fr-app .fr-persistent-menu,#finrate#finrate .fr-app .fr-persistent-menu :is(.fr-menu-bars,.frx-menu-caption){transition:none;transform:none}
#finrate#finrate .fr-app .fr-persistent-menu{transform-origin:right center;overflow:hidden}
#finrate#finrate .fr-category-tile,#finrate#finrate .fr-category-tile-head,#finrate#finrate .fr-category-tile .fr-tile-choice,#finrate#finrate .fr-account-choice,#finrate#finrate .fu-no-account,#finrate#finrate .fr-menu-item,#finrate#finrate .frx-actions button,#finrate#finrate .fr-month{border:none;box-shadow:none}
#finrate#finrate .fr-category-tile-children .fr-tile-choice:not([aria-pressed=true]):not(:active){background:transparent}
#finrate#finrate .fr-category-tile-children .fr-tile-choice,#finrate#finrate .fu-no-account,#finrate#finrate .fr-account-choice{padding-inline:16px 44px;min-height:48px;box-sizing:border-box;text-align:left}
#finrate#finrate .fr-category-tile-head:has(.fr-tile-choice[aria-pressed=true]),#finrate#finrate :is(.fr-category-tile-children .fr-tile-choice,.fu-no-account,.fr-account-choice)[aria-pressed=true]{background:var(--palette-11);color:var(--palette-12)}
#finrate#finrate .fr-category-tile-head .fr-tile-choice[aria-pressed]{padding-inline:16px 42px}
#finrate#finrate .fr-category-tile-head .fr-tile-choice{flex:1;min-width:0}
#finrate#finrate .fr-category-tile-fold:not(.fr-category-group-trigger){width:48px;align-self:stretch}
#finrate#finrate .frx-closing .fr-bottom-nav{opacity:0;transition:opacity .19s ease}
#finrate#finrate .frx-closing .frx-plus{transition:background .18s,color .13s}
@supports (backdrop-filter:blur(10px)) or (-webkit-backdrop-filter:blur(10px)){
 #finrate#finrate .gear197>summary,#finrate#finrate .fr-app .fr-persistent-menu{background:color-mix(in srgb,var(--panel) 88%,transparent);-webkit-backdrop-filter:blur(14px) saturate(125%);backdrop-filter:blur(14px) saturate(125%)}
}
@media(prefers-reduced-transparency:reduce),(prefers-contrast:more){#finrate#finrate .gear197>summary,#finrate#finrate .fr-app .fr-persistent-menu{background:var(--panel);backdrop-filter:none;-webkit-backdrop-filter:none}}
`;
 return {js,css};
}
