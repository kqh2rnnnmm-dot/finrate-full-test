export function bindSimple(host){
 const box=host.querySelector('[data-receipt-photo-viewport]');
 if(!box)return;
 const img=box.querySelector('img');
 let initial,scale=1;
 const span=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
 box.addEventListener('touchstart',e=>{if(e.touches.length===2)initial=span(e.touches)/scale;},{passive:true});
 box.addEventListener('touchmove',e=>{
 if(e.touches.length!==2||!initial)return;
 e.preventDefault();
 const old=scale;
 scale=Math.min(5,Math.max(1,span(e.touches)/initial));
 const rect=box.getBoundingClientRect();
 const x=(e.touches[0].clientX+e.touches[1].clientX)/2-rect.left;
 const y=(e.touches[0].clientY+e.touches[1].clientY)/2-rect.top;
 img.style.width=scale*100+'%';
 box.scrollLeft=(box.scrollLeft+x)*scale/old-x;
 box.scrollTop=(box.scrollTop+y)*scale/old-y;
 },{passive:false});
}
