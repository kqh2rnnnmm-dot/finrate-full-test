(()=>{
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let grip,observer,frame;
function attach(g){
 observer?.disconnect();cancelAnimationFrame(frame);grip=g;
 const track=g.parentElement,home=track.closest('.fr-home-entry');
 if(!home)return;
 const ticks=[];
 for(let i=-8;i<=8;i++){
 const el=document.createElement('i');el.className='ou-mark';el.style.top=50+i*5.55+'%';track.append(el);ticks.push(el)
 }
 const paint=()=>{
 const v=parseFloat(getComputedStyle(g).getPropertyValue('--fr-entry-shift'))||0;
 const pos=v/Math.max(track.offsetHeight,1);
 ticks.forEach((el,j)=>{
 const d=Math.abs((j-8)*.0555-pos);
 const proximity=reduce.matches?0:Math.exp(-85*d*d);
 el.style.setProperty('--length',(j%4===0?10:5)+8*proximity+'%');
 el.style.opacity=.32+.65*proximity
 });
 home.style.setProperty('--strength',Math.min(1,Math.abs(pos)*3.52));
 };
 observer=new MutationObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(paint)});
 observer.observe(g,{attributes:true,attributeFilter:['style']});paint()
}
const seen=new WeakSet();
function refresh(){
 const g=document.querySelector('.fr-entry-grip');
 if(g&&g!==grip)attach(g);
 if(reduce.matches)return;
 document.querySelectorAll('.fr-quick-category-row button,.fr-menu-list .fr-menu-item,.plan-pair>button,.fr-bottom-nav [aria-current=page] svg,.fr-review-card,.fr-summary-card,.fr-amount-display output').forEach((el,i)=>{
 if(seen.has(el))return;seen.add(el);
 const nav=el.matches('svg');
 el.animate(nav?[{scale:'.87'},{scale:'1.1',offset:.62},{scale:'1'}]:[{opacity:.52,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:nav?290:210,delay:nav?0:Math.min(i,4)*22,easing:'cubic-bezier(.2,.7,.25,1)',fill:'backwards'})
 })
}
let queued=false;
new MutationObserver(()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;refresh()})}}).observe(document.body,{childList:true,subtree:true});
refresh()
})();
