import assert from 'node:assert/strict';
function fit211(out){
 const size=()=>{const width=out.offsetWidth;if(width&&out.parentElement?.clientWidth)out.style.transform='scale('+Math.min(1,(out.parentElement.clientWidth-4)/width)+')'};
 size();
 if(fit211.out!==out){
  fit211.observer?.disconnect();fit211.out=out;
  fit211.observer=new ResizeObserver(size);fit211.observer.observe(out);fit211.observer.observe(out.parentElement)
 }
}
function first211(el,occurrences){
 const start=el.parentElement.querySelector('[name=start]');
 if(!start)return;
 const sync=()=>{
  const from=start.value;
  if(!/^\d{4}-\d\d-\d\d$/.test(from)){el.textContent='';return}
  const schedule={...JSON.parse(el.dataset.preview211),from};
  const end=new Date(from+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+367);
  const next=occurrences({schedules:[schedule]},from,end.toISOString().slice(0,10))[0];
  el.textContent=next?'Первое поступление — '+new Date(next.date+'T12:00:00Z').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):''
 };
 sync();if(!el.bound){el.bound=true;start.addEventListener('change',sync);start.addEventListener('input',sync)}
}
function caption211(field,values,escape){
 if(['checkbox','file','hidden'].includes(field.type))return '';
 const income=!!values.schedule;
 const labels=income?{amount:'Сумма дохода',categoryId:'Категория',schedule:'День поступления',start:'План действует с'}:{start:values.repeat==='once'?'Дата платежа':values.method?'Первый платёж':field.label};
 const label=labels[field.key]||field.label;
 return label?'<span class="label211">'+escape(label)+'</span>':''
}
function ring211(rows,key,escape,money,net){
 const colors=['#418ee8','#21ad99','#efa645','#a385eb','#ec7585','#6ab5d3','#97b653','#bb739d'];
 const total=rows.reduce((n,r)=>n+Math.max(0,r[key]),0);
 if(!total)return '';
 const title=total!==net?'По категориям':'Всего';
 let start=0;
 const parts=rows.map((r,i)=>{
  if(!(r[key]>0))return '';
  const share=r[key]/total,percent=share<.005?'<1%':Math.round(100*share)+'%',label=r.name+' · '+percent;
  const svg='<circle role="button" tabindex="0" aria-pressed="false" aria-label="'+escape(label+', '+money(r[key]))+'" data-label="'+escape(label)+'" data-value="'+escape(money(r[key]))+'" data-row="'+i+'" cx="80" cy="80" r="66" pathLength="100" stroke="'+colors[i%colors.length]+'" stroke-dasharray="'+(share*100)+' 100" stroke-dashoffset="'+(-start)+'" />';
  start+=share*100;return svg
 }).join('');
 return '<div class="ring211"><svg viewBox="0 0 160 160" fill="none" stroke-width="17">'+parts+'</svg><button type="button" aria-live="polite" aria-label="Показать итог"><small>'+title+'</small><strong>'+escape(money(total))+'</strong></button></div>'
}
function rings211(root){
 for(const box of root.querySelectorAll('.ring211')){
  if(box.ready211)continue;box.ready211=true;
  const rows=box.parentElement.querySelectorAll('.fr-summary-category'),center=box.querySelector('button'),sum=center.lastChild.textContent,title=center.firstChild.textContent;
  function pick(part){
   if(part?.getAttribute('aria-pressed')==='true')part=null;
   for(const c of box.querySelectorAll('circle')){
    const row=rows[c.dataset.row];row?.style.setProperty('--slice',c.getAttribute('stroke'));row?.classList.toggle('marked211',part===c);
    c.setAttribute('aria-pressed',String(part===c))
   }
   center.firstChild.textContent=part?.dataset.label||title;center.lastChild.textContent=part?.dataset.value||sum
  }
  pick(null);
  box.onclick=e=>{e.stopPropagation();pick(e.target.closest('circle'))};
  box.onkeydown=e=>{if(e.target.matches('circle')&&['Enter',' '].includes(e.key)){e.preventDefault();pick(e.target)}}
 }
}
export function refine211({js,css}){
 function last(a,b){const i=js.lastIndexOf(a);assert.ok(i>=0,a);js=js.slice(0,i)+b+js.slice(i+a.length)}
 last('function choose209(',[fit211,first211,caption211,ring211,rings211].join('\n')+'\nfunction choose209(');
 last("out.classList.toggle('frx-long',out.textContent.length>10);","fit211(out);");
 last('m<0?"Не хватает по плану":"После обязательных платежей"','m<0?"Не хватает по плану":"Доход по плану за вычетом обязательных платежей"');
 last('Wn(zu(s,n,f,A,Sc,xn,!0))','ko(Ei(new Date(n.month+"-15T12:00:00")))+Wn(zu(s,n,f,A,Sc,xn,!0).replace(/<h2>.*?<\\/h2>/,""))');
 last('${E||Et("В этом месяце расходов','${ring211(t.categories.filter(O=>!O.savings&&(O.spent>0||o&&O.bps>0)).sort((a,b)=>b.spent-a.spent),"spent",V,ft,t.expense)}${E||Et("В этом месяце расходов');
 last('${w||Et("В этом месяце доходов','${ring211(p,"total",V,ft,t.income)}${w||Et("В этом месяце доходов');
 last('function Tn(){if(quiet209','function Tn(){rings211(t);t.querySelectorAll("[data-preview211]").forEach(el=>first211(el,om));if(quiet209');
 last('${Ic(I,r[I.key])}</div>','${caption211(I,r,V)}${Ic(I,r[I.key])}${I.key==="start"&&r.schedule?`<small aria-live="polite" data-preview211="${V(JSON.stringify({repeat:r.repeat,month:r.schedule.month,days:r.schedule[r.repeat]}))}"></small>`:""}</div>');
 last('}),i=o.pop();return kt("Меню")','});return kt("Меню")');
 last('<button type="button" class="fr-section-nav" data-action="prefs209" aria-haspopup="dialog"><span class="fr-press-label">Настройки и помощь</span>${Qe("forward")}</button>','');
 last('<summary><span>${V(u)}</span>','<summary data-prefs211><span>${V(u)}</span>');
 last('p=m.filter(([,I])=>!t||I!=="demo-enter").map','p=m.map');
 last('class="fr-menu-item" data-action="${E}"><span class="fr-press-label">${V(I)}','class="fr-menu-item" data-action="${E}" ${E==="demo-enter"?\'aria-pressed="\'+!!t+\'"\':""}><span class="fr-press-label">${t&&E==="demo-enter"?"Выйти из деморежима":V(I)}');
 last('case"demo-enter":return c(!0);','case"demo-enter":return c(!Sn);');
 last("if(!el||matchMedia('(prefers-reduced-motion:reduce)').matches)return run();","if(!el)return run();");
 last('if(el.isConnected)run()},190)','if(el.isConnected)run()},500)');
 css+=`
#finrate .frx-amount{grid-template-columns:minmax(0,1fr);grid-template-rows:auto min(17.1cqw,12.54cqh);align-items:center}
#finrate .frx-amount output{grid-row:2;width:max-content;max-width:none;transition:transform .14s ease}
#finrate .chosen209 .tick209{background:none;color:currentColor;animation:none}
#finrate .tick209 path{animation-duration:.24s}
#finrate .income205 button.pick209{flex-wrap:wrap;gap:5px;padding-right:28px}
#finrate .income205 button.pick209>span:not(.tick209){flex:1 1 min-content;min-width:0;max-width:100%;overflow-wrap:break-word;word-break:normal}
#finrate .income205 button.pick209>b{margin-left:auto}
#finrate :is(button,summary,h1,h2,h3,label,p,.fr-press-label,button span){word-break:normal;hyphens:none;overflow-wrap:break-word;text-wrap:pretty}
#finrate .label211{display:block;font-size:14px;font-weight:550;color:var(--dim);margin:0 0 6px 12px}
#finrate .fr-form-field-wrap:has(>.label211){display:block}
#finrate#finrate#finrate .fr-app :is(.fu-field,.fu-money-field):has(input:not(:placeholder-shown):not([type=file])),#finrate#finrate#finrate input[type=search]:not(:placeholder-shown){background:#c7d1df!important;box-shadow:inset 0 3px 7px #17284430!important}
html[data-fader=dark] #finrate#finrate#finrate .fr-app :is(.fu-field,.fu-money-field):has(input:not(:placeholder-shown):not([type=file])),html[data-fader=dark] #finrate#finrate#finrate input[type=search]:not(:placeholder-shown){background:#444e61!important;box-shadow:inset 0 3px 7px #0004!important}
#finrate#finrate#finrate .fr-app :is(.fu-field,.fu-money-field)>input:not([type=file]){background:transparent!important;box-shadow:none!important}
#finrate#finrate#finrate .fr-app :is(.fu-field,.fu-money-field):focus-within{outline:2px solid #438fea!important;outline-offset:-2px}
#finrate .fr-menu-children [aria-pressed=true]{color:var(--palette-12);font-weight:650}
#finrate .ring211{width:min(185px,53vw);aspect-ratio:1;position:relative;margin:8px auto 16px}
#finrate .ring211 svg{width:100%;height:100%;transform:rotate(-90deg)}
#finrate .ring211 circle{cursor:pointer;pointer-events:visibleStroke;transition:stroke-width .2s}
#finrate .ring211 circle:is([aria-pressed=true],:focus-visible){stroke-width:25}
#finrate .ring211 button{position:absolute;inset:18%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;width:64%;height:64%;padding:0;border:0;border-radius:50%;background:none;box-shadow:none;color:inherit;line-height:1.15}
#finrate .ring211 small{font-size:12px;max-width:100%;overflow-wrap:anywhere;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
#finrate .ring211 strong{font-size:14px;max-width:100%;overflow-wrap:anywhere}
#finrate .fr-summary-category[style*="--slice"]{position:relative}
#finrate .fr-summary-category[style*="--slice"]>button:before{content:"";position:absolute;right:16px;top:20px;width:10px;height:10px;background:var(--slice);border-radius:50%}
#finrate .fr-summary-category[style*="--slice"]>button{padding-right:36px}
#finrate .fr-summary-category.marked211>button{box-shadow:inset 0 0 0 2px var(--slice)}
#finrate [data-preview211]{font-size:13px;display:block;color:var(--dim);margin:6px 12px 0}
#finrate .fr-form-field-wrap:has(.label211) input:not(:focus)::placeholder{color:transparent}
#finrate .fr-menu-accordion summary{cursor:pointer}
#finrate .fr-menu-accordion[open] .fr-menu-children{padding-bottom:12px}
#finrate#finrate .frx-picks button[data-step] span{overflow-wrap:break-word}
#finrate#finrate .frx-picks button.chosen209[data-step] span:not(.tick209){max-width:calc(100% - 34px)}
#finrate .chosen209:not([data-step]){padding-right:34px}
#finrate .chosen209 .tick209{color:var(--palette-12)}
@media(prefers-reduced-motion:reduce){#finrate .chosen209 .tick209 path{animation:none}#finrate .frx-amount output{transition:none}}
@media(prefers-reduced-motion:no-preference){#finrate .ring211{animation:enter211 .24s ease-out}@keyframes enter211{from{opacity:.4;transform:scale(.93)}}}
`;
 return {js,css}
}
