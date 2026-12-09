export function bindScreenNavigation(host,canBack,goBack){
  let previous,copy,animations=[],gesture,suppress=false;
  const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  function clear(){
    animations.forEach(animation=>animation.cancel());
    animations=[];
    copy?.remove();
    copy=null;
  }
  function prepare(key){
    if(previous===key)return null;
    const existed=previous!==undefined;
    const oldKey=previous;
    previous=key;
    clear();
    const tabs=new Set(['home','operations','plan']);
    if(!existed||tabs.has(oldKey)&&tabs.has(key)||reduced()||!host.firstElementChild)return null;
    const snapshot=host.firstElementChild.cloneNode(true);
    snapshot.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
    snapshot.querySelectorAll('dialog').forEach(node=>node.remove());
    snapshot.inert=true;
    snapshot.setAttribute('aria-hidden','true');
    snapshot.classList.add('fr-navigation-copy');
    const scrolls=Array.from(host.firstElementChild.querySelectorAll('*')).map(node=>node.scrollTop);
    return {snapshot,scrolls};
  }
  function show(saved,back){
    if(!saved)return;
    const live=host.firstElementChild;
    copy=saved.snapshot;
    host.append(copy);
    copy.querySelectorAll('*').forEach((node,index)=>{node.scrollTop=saved.scrolls[index]||0;});
    const width=host.clientWidth;
    const options={duration:260,easing:'cubic-bezier(.22,.75,.2,1)'};
    animations=[
      live.animate([{transform:'translateX('+(back?-width*.22:width)+'px)'},{transform:'translateX(0)'}],options),
      copy.animate([{transform:'translateX(0)'},{transform:'translateX('+(back?width:-width*.22)+'px)'}],options)
    ];
    copy.style.zIndex=back?'40':'-1';
    const current=copy;
    Promise.allSettled(animations.map(animation=>animation.finished)).then(()=>{
      if(copy===current)clear();
    });
  }
  const excluded='input,textarea,select,[contenteditable],input[type=range],.fr-bottom-nav,.fr-plan-drawer,.fr-home-entry,[data-calendar-swipe],.fr-category-carousel,.fr-trend-chart';
  host.addEventListener('touchstart',event=>{
    gesture=null;
    if(event.touches.length!==1||!canBack()||event.target.closest(excluded)||document.querySelector('dialog[open]'))return;
    const touch=event.touches[0];
    gesture={x:touch.clientX,y:touch.clientY};
  },{passive:true});
  host.addEventListener('touchmove',event=>{
    if(!gesture)return;
    const touch=event.touches[0];
    if(event.touches.length!==1||Math.abs(touch.clientY-gesture.y)>24){gesture=null;return;}
    if(touch.clientX-gesture.x>16&&event.cancelable)event.preventDefault();
  },{passive:false});
  host.addEventListener('touchcancel',()=>{gesture=null;});
  host.addEventListener('touchend',event=>{
    if(!gesture)return;
    const touch=event.changedTouches[0],start=gesture;
    gesture=null;
    if(!touch||!canBack())return;
    const dx=touch.clientX-start.x,dy=Math.abs(touch.clientY-start.y);
    if(dx<70||dx<dy*1.8)return;
    event.preventDefault();
    suppress=true;
    setTimeout(()=>{suppress=false;},400);
    goBack();
  },{passive:false});
  host.addEventListener('click',event=>{
    if(suppress){event.preventDefault();event.stopImmediatePropagation();}
  },{capture:true});
  return {prepare,show};
}
