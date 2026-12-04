const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function bindMenuGlyph(button) {
  const glyph = button.querySelector('.fr-menu-bars');
  let progress=0, target=0, frame=0, stamp;
  function paint(){
    const easing = x => x*x*(3-2*x);
    const first=easing(Math.min(progress*2,1)), second=easing(Math.max(progress*2-1,0));
    for (const [key,value] of Object.entries({width:20-18*first,upperLeft:18*first,height:2+8*second,lowerTop:8-8*second})) {
      glyph.style.setProperty('--'+key,value+'px');
    }
  }
  function tick(now){
    frame=0;
    progress+=Math.sign(target-progress)*Math.min(Math.abs(target-progress),(now-stamp)/480);
    stamp=now;
    paint();
    if(progress!==target)frame=requestAnimationFrame(tick);
  }
  return (route,hasTabs)=>{
    const open=route==='menu';
    button.hidden=!hasTabs&&!open;
    button.setAttribute('aria-expanded',String(open));
    button.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
    target=Number(open);
    if(reduced.matches){cancelAnimationFrame(frame);frame=0;progress=target;paint();}
    else if(!frame&&target!==progress){stamp=performance.now();frame=requestAnimationFrame(tick);}
  };
}
