export function bindHomeEntry(control,open) {
  if(!control)return;
  const grip=control.querySelector('.fr-entry-grip');
  const glow=control.querySelector('.fr-entry-glow');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let drag,pending=false;
  const reach=()=>Math.max(0,Math.round((grip.parentElement.clientHeight-grip.offsetHeight)/2-5));
  const clamp=value=>Math.max(-reach(),Math.min(reach(),value));
  const glowAt=offset=>Math.min(1,Math.abs(offset)/Math.max(1,reach()));
  const position=(offset,direction=offset<0?'expense':offset>0?'income':'')=>{
    grip.style.setProperty('--fr-entry-shift',offset+'px');
    control.dataset.direction=direction;
    glow.style.opacity=glowAt(offset);
  };
  function choose(kind,from=0) {
    if(pending||drag)return;
    pending=true;
    const end=kind==='expense'?-reach():reach();
    if(reducedMotion.matches)return open(kind);
    position(end,kind);
    const frame=offset=>({transform:'translate(-50%, calc(-50% + '+offset+'px))'});
    const timing={duration:from?90:180,easing:'cubic-bezier(.2,.8,.25,1)'};
    glow.animate([{opacity:glowAt(from)},{opacity:glowAt(end)}],timing);
    grip.animate([frame(from),frame(end)],timing)
      .onfinish=()=>{if(control.isConnected)open(kind);};
  }
  grip.addEventListener('pointerdown',event=>{
    if(pending||!event.isPrimary||event.button!==0)return;
    drag={id:event.pointerId,y:event.clientY};
    grip.setPointerCapture(event.pointerId);
  });
  grip.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    position(clamp(event.clientY-drag.y));
  });
  function finish(event,commit) {
    if(drag?.id!==event.pointerId)return;
    const distance=event.clientY-drag.y;
    drag=null;
    if(commit&&Math.abs(distance)>=28)return choose(distance<0?'expense':'income',clamp(distance));
    position(0);
  }
  grip.addEventListener('pointerup',event=>finish(event,true));
  grip.addEventListener('pointercancel',event=>finish(event,false));
  grip.addEventListener('lostpointercapture',event=>finish(event,false));
  return choose;
}
