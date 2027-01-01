import assert from 'node:assert/strict';
function rings211(root){
 for(const box of root.querySelectorAll('.ring211')){
  if(box.ready211)continue;
  box.ready211=true;
  const list=box.parentElement,rows=[...list.querySelectorAll('.fr-summary-category')],parts=[...box.querySelectorAll('circle')],center=box.querySelector('button');
  const largest=parts.reduce((a,b)=>+a.dataset.size>=+b.dataset.size?a:b);
  let current=null,id=null,initial=null,moved=false;
  function show(part){
   const data=(part||largest).dataset;
   center.firstChild.textContent=part?data.name:'Больше всего';
   center.children[1].textContent=part?data.value:data.percent;
   center.lastChild.textContent=part?data.percent:data.name;
   center.setAttribute('aria-label',center.innerText+(part?' · Снять выделение':''));
   if(part===current)return;
   const active=rows[part?.dataset.row],old=rows[current?.dataset.row];
   current=part;
   const tops=rows.map(r=>r.getBoundingClientRect().top);
   for(const c of parts){
    c.setAttribute('aria-pressed',String(part===c));
    c.style.opacity=!part||part===c?'1':'.68';
    rows[c.dataset.row]?.style.setProperty('--slice',c.getAttribute('stroke'))
   }
   const order=active?[active,...rows.filter(r=>r!==active)]:rows;
   let anchor=box;
   for(const r of order){
    r.slide216?.cancel();
    r.classList.toggle('marked211',r===active);
    r.style.position='relative';
    r.style.zIndex=r===active?3:r===old?1:2;
    if(anchor.nextElementSibling!==r)anchor.after(r);
    anchor=r
   }
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   rows.forEach((r,i)=>{
    const delta=tops[i]-r.getBoundingClientRect().top;
    if(Math.abs(delta)<1||!r.animate)return;
    const frame=y=>({transform:'translateY('+y+'px)'});
    r.slide216=r.animate(r===active?[frame(delta),{...frame(-4),offset:.8},frame(0)]:[frame(delta),frame(0)],
      {duration:r===active?360:r===old?215:275,easing:'cubic-bezier(.22,.61,.36,1)'})
   })
  }
  function sector(e){
   const rect=box.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width-.5,y=(e.clientY-rect.top)/rect.height-.5;
   if(Math.hypot(x,y)<.27||Math.hypot(x,y)>.51)return null;
   const angle=(Math.atan2(x,-y)*50/Math.PI+100)%100;
   return parts.find(c=>angle<+c.dataset.end)||parts.at(-1)
  }
  show(null);
  box.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||center.contains(e.target))return;
   const part=sector(e);if(!part)return;
   id=e.pointerId;initial=current;moved=false;box.setPointerCapture(id);show(part)
  };
  box.onpointermove=e=>{
   if(id!==e.pointerId)return;
   const part=sector(e);
   if(part&&part!==current){moved=true;show(part)}
  };
  box.onpointerup=e=>{
   if(e.pointerId!==id)return;
   id=null;if(!moved&&initial===current&&sector(e)===current)show(null)
  };
  box.onpointercancel=()=>{id=null};
  box.onclick=e=>{
   e.stopPropagation();
   if(center.contains(e.target))show(null);
   else if(e.detail===0&&parts.includes(e.target))show(current===e.target?null:e.target)
  };
  box.onkeydown=e=>{if(parts.includes(e.target)&&['Enter',' '].includes(e.key)){e.preventDefault();show(current===e.target?null:e.target)}}
 }
}
export function refine216(patch){
 let {js,css}=patch;
 const start=js.lastIndexOf('function ring211('),end=js.lastIndexOf('function choose209(');
 assert.ok(start>0&&end>start);
 const ring=js.slice(start,js.lastIndexOf('function rings211('))
 .replace('r="66"','r="61"')
 .replace('data-label=',`data-name="'+escape(r.name)+'" data-size="'+share+'" data-end="'+(start+share*100)+'" data-percent="'+escape(percent.replace('%',' %'))+'" data-label=`)
 .replace('</strong></button>','</strong><small></small></button>');
 js=js.slice(0,start)+ring+rings211.toString()+'\n'+js.slice(end);
 const title='kt("Подробности месяца","",$)+ko(Ei(new Date(e+"-15T12:00:00")))';
 assert.ok(js.includes(title));
 js=js.replace(title,'kt("Подробности месяца","",$)+Ga(e)');
 css+=`
#finrate [data-month-list]{isolation:isolate}
#finrate .ring211{width:min(254px,75vw);touch-action:none;user-select:none;-webkit-user-select:none}
#finrate .ring211 circle{transition:stroke-width .16s,opacity .16s}
#finrate .ring211 button{inset:23%;width:54%;height:54%;gap:5px;text-align:center}
#finrate .ring211 small{font-size:13px;color:inherit}
#finrate .ring211 strong{font-size:clamp(15px,4.7vw,19px);font-variant-numeric:tabular-nums}
@media(prefers-reduced-motion:reduce){#finrate .ring211 circle{transition:none}}
`;
 Object.assign(patch,{js,css})
}
