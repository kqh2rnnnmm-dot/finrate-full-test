import {fitEntryMoney} from '../amount-pad.mjs';

export function bindPlanDrawer(drawer,state) {
  if(!drawer)return;
  const screen=drawer.parentElement;
  const app=drawer.closest('.fr-app');
  const handle=drawer.querySelector('.fr-drawer-handle');
  const title=drawer.querySelector('.fr-drawer-title');
  const body=drawer.querySelector('.fr-drawer-body');
  const events=drawer.querySelector('.fr-drawer-events');
  const background=[...screen.children].filter(element=>element!==drawer&&!element.matches('.fr-bottom-nav'));
  background.push(...app.querySelectorAll('.fr-demo-strip'));
  const nav=screen.querySelector('.fr-bottom-nav');
  nav?.addEventListener('animationend',event=>{
    if(event.animationName==='fr-drawer-tab-stretch')nav.removeAttribute('data-drawer-opening');
  });
  const disclosures=[...body.querySelectorAll('details')];
  if(state?.level&&state.level!=='closed'){
    disclosures.forEach((panel,index)=>{panel.open=!!state.disclosures?.[index];});
  }

  let level='closed',drag,bodyTouch,closing,suppressClick=false;
  const isOpen=()=>level!=='closed';
  function dimensions() {
    const css=getComputedStyle(drawer);
    const nav=parseFloat(css.getPropertyValue('--fr-nav-height'));
    const bottom=parseFloat(css.bottom);
    const safeTop=parseFloat(getComputedStyle(app).getPropertyValue('--fr-safe-top'))||0;
    const closed=nav;
    const natural=nav+handle.offsetHeight+title.offsetHeight+events.offsetHeight;
    const available=screen.getBoundingClientRect().bottom-app.getBoundingClientRect().top-bottom-safeTop-6;
    const full=Math.max(closed,available);
    const fits=natural<=full;
    const middle=fits?natural:Math.max(closed,Math.min(full,nav+Math.min(window.innerHeight*.54,390)));
    return {closed,middle,full,canExpand:natural>middle+2&&full>middle+2};
  }
  function sizeDrawer(box) {
    drawer.style.setProperty('--fr-drawer-middle',box.middle+'px');
    drawer.style.setProperty('--fr-drawer-full',box.full+'px');
  }
  function setLevel(next,box=dimensions()) {
    if(next==='full'&&!box.canExpand)next='open';
    if(next==='closed'&&isOpen()){
      const transition={};
      closing=transition;
      drawer.dataset.drawerClosing=level;
      // Read the transitions after the gesture has released its inline sizing.
      queueMicrotask(async()=>{
        drawer.getBoundingClientRect();
        await Promise.allSettled(drawer.getAnimations().map(animation=>animation.finished));
        if(closing!==transition)return;
        closing=null;
        delete drawer.dataset.drawerClosing;
        disclosures.forEach(panel=>{panel.open=false;});
        body.scrollTop=0;
        background.forEach(element=>{element.inert=false;});
      });
    }else if(next!=='closed'){
      closing=null;
      delete drawer.dataset.drawerClosing;
      if(next!==level&&next!=='full')body.scrollTop=0;
    }
    const opening=!isOpen()&&next!=='closed'&&!drawer.classList.contains('is-restoring');
    if(opening&&nav){
      nav.removeAttribute('data-drawer-opening');
      void nav.offsetWidth;
      nav.setAttribute('data-drawer-opening','');
    }else if(next==='closed')nav?.removeAttribute('data-drawer-opening');
    level=next;
    drawer.dataset.planDrawer=isOpen()?'open':'closed';
    drawer.dataset.drawerLevel=level;
    handle.setAttribute('aria-expanded',String(isOpen()));
    body.inert=!isOpen();
    title.setAttribute('aria-hidden',String(!isOpen()));
    background.forEach(element=>{element.inert=isOpen()||!!closing;});
    body.setAttribute('aria-hidden',String(!isOpen()));
    sizeDrawer(box);
  }
  function update() {
    drawer.querySelectorAll('[data-drawer-money]').forEach(fitEntryMoney);
    const box=dimensions();
    if(level==='full'&&!box.canExpand)setLevel('open',box);
    else sizeDrawer(box);
  }

  update();
  if(state?.level&&state.level!=='closed'){
    drawer.classList.add('is-restoring');
    setLevel(state.level);
    body.scrollTop=state.scroll;
    drawer.getBoundingClientRect();
    drawer.classList.remove('is-restoring');
  }
  const observation=new ResizeObserver(update);
  observation.observe(screen);
  observation.observe(events);
  events.addEventListener('toggle',update,true);
  screen.addEventListener('click',event=>{
    if(!suppressClick||event.detail===0)return;
    suppressClick=false;
    event.preventDefault();
    event.stopPropagation();
  },true);
  handle.addEventListener('click',()=>setLevel(isOpen()?'closed':'open'));

  function startDrag(id,x,y,scrollable) {
    return {id,x,y,scrollable,level,height:drawer.getBoundingClientRect().height,box:dimensions()};
  }
  function dragDistance(gesture,x,y) {
    const distance=gesture.y-y;
    if(!gesture.active){
      if(Math.abs(x-gesture.x)>=6&&Math.abs(x-gesture.x)>=Math.abs(distance)||
        (gesture.scrollable&&distance>0)){
        gesture.cancelled=true;
      }
      if(gesture.cancelled||Math.abs(distance)<6)return null;
    }
    return distance;
  }
  function paintDrag(gesture,distance) {
    gesture.active=true;
    suppressClick=true;
    const {closed,middle,full,canExpand}=gesture.box;
    const limit=gesture.level==='closed'||!canExpand?middle:full;
    const height=Math.min(Math.max(gesture.height+distance,closed),limit);
    const progress=Math.max(0,Math.min(1,(height-closed)/Math.max(1,middle-closed)));
    drawer.classList.add('is-dragging');
    drawer.style.setProperty('--fr-drag-height',height+'px');
    drawer.style.setProperty('--fr-drag-progress',String(progress));
    nav?.style.setProperty('--fr-island-drag',String(progress));
  }
  function finish(gesture,y,commit) {
    if(!gesture.active)return;
    const distance=gesture.y-y;
    if(commit&&Math.abs(distance)>=28){
      if(distance>0)setLevel(gesture.level==='closed'?'open':'full',gesture.box);
      else setLevel(gesture.level==='full'?'open':'closed',gesture.box);
    }
    drawer.classList.remove('is-dragging');
    drawer.style.removeProperty('--fr-drag-height');
    drawer.style.removeProperty('--fr-drag-progress');
    nav?.style.removeProperty('--fr-island-drag');
  }

  screen.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    suppressClick=false;
    if(!drawer.contains(event.target)&&(isOpen()||!nav?.contains(event.target)))return;
    const scrollable=level==='full'&&body.contains(event.target);
    if(scrollable&&(event.pointerType==='touch'||body.scrollTop>1))return;
    drag=startDrag(event.pointerId,event.clientX,event.clientY,scrollable);
    if(handle.contains(event.target)){
      drag.capture=handle;
      handle.setPointerCapture(event.pointerId);
    }
  });
  screen.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    const distance=dragDistance(drag,event.clientX,event.clientY);
    if(distance===null)return;
    if(!drag.capture){
      drag.capture=drawer;
      drawer.setPointerCapture(event.pointerId);
    }
    paintDrag(drag,distance);
  });
  const endPointer=(event,commit)=>{
    if(drag?.id!==event.pointerId)return;
    finish(drag,event.clientY,commit);
    drag=null;
  };
  screen.addEventListener('pointerup',event=>endPointer(event,true));
  screen.addEventListener('pointercancel',event=>endPointer(event,false));
  screen.addEventListener('lostpointercapture',event=>{
    if(event.target===drag?.capture)endPointer(event,false);
  });
  screen.addEventListener('pointerleave',event=>{
    if(!drawer.hasPointerCapture(event.pointerId)&&!handle.hasPointerCapture(event.pointerId))endPointer(event,false);
  });

  // A fully open sheet scrolls natively. A downward pull at its top belongs to the sheet.
  body.addEventListener('touchstart',event=>{
    if(level!=='full'||body.scrollTop>1||event.touches.length!==1)return;
    const touch=event.touches[0];
    bodyTouch=startDrag(touch.identifier,touch.clientX,touch.clientY,true);
  },{passive:true});
  body.addEventListener('touchmove',event=>{
    if(!bodyTouch)return;
    if(event.touches.length!==1||!event.cancelable){
      finish(bodyTouch,bodyTouch.y,false);
      bodyTouch=null;
      return;
    }
    const touch=event.touches[0];
    const distance=dragDistance(bodyTouch,touch.clientX,touch.clientY);
    if(distance===null)return;
    event.preventDefault();
    paintDrag(bodyTouch,distance);
  },{passive:false});
  for(const name of ['touchend','touchcancel']){
    body.addEventListener(name,event=>{
      if(!bodyTouch)return;
      const touch=[...event.changedTouches].find(touch=>touch.identifier===bodyTouch.id);
      if(!touch)return;
      finish(bodyTouch,touch.clientY,name==='touchend');
      bodyTouch=null;
    },{passive:true});
  }
  return {
    open(){setLevel("open");handle.focus({preventScroll:true});},
    snapshot:()=>({level,scroll:body.scrollTop,disclosures:disclosures.map(panel=>panel.open)}),
    dispose(){
      closing=null;
      observation.disconnect();
    },
    close(focus=true){
      if(!isOpen())return false;
      setLevel('closed');
      if(focus)handle.focus({preventScroll:true});
      return true;
    }
  };
}
