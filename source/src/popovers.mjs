import {accountFieldContents} from './screens.mjs';

const activeAnimations=new WeakMap();
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export function animatePopover(panel,closing=false,{stationary=false,edge}={}){
  if(!panel||reducedMotion())return Promise.resolve();
  const style=getComputedStyle(panel);
  const current={opacity:style.opacity,transform:style.transform};
  cancelPopoverAnimation(panel);
  const compact=edge?{opacity:1,transform:edge==='top'?'translateY(-100%)':'translateY(100%)'}:
    {opacity:0,transform:'translateY(5px) scale(.985)'};
  const full={opacity:1,transform:edge?'translateY(0)':'translateY(0) scale(1)'};
  const frames=stationary?(closing?[{opacity:current.opacity},{opacity:0}]:[{opacity:0},{opacity:1}]):
    (closing?[current,compact]:[compact,full]);
  const animation=panel.animate(frames,{
    duration:closing?145:220,easing:closing?'ease-in':'cubic-bezier(.17,.86,.29,1)',fill:closing?'forwards':'none'
  });
  activeAnimations.set(panel,animation);
  return animation.finished.catch(()=>{});
}
export function closeAnimatedDialog(dialog){
  if(!dialog.open||dialog.dataset.closing)return;
  dialog.dataset.closing='true';
  return animatePopover(dialog,true,{edge:dialog.dataset.edge}).then(()=>{
    dialog.close();
    delete dialog.dataset.closing;
  });
}
export function cancelPopoverAnimation(panel){
  activeAnimations.get(panel)?.cancel();
  activeAnimations.delete(panel);
}
export function markMissingField(control,missing){
  if(missing)control.setAttribute('aria-invalid','true');
  else if(control.hasAttribute('data-missing-required'))control.removeAttribute('aria-invalid');
  control.toggleAttribute('data-missing-required',missing);
}

export function openValidationSheet(trigger,message='Заполните все обязательные поля'){
  const screen=trigger.closest('.fr-screen');
  if(!screen||screen.querySelector('.fu-validation-sheet[open]'))return;
  const dialog=document.createElement('dialog');
  dialog.className='fu-action-sheet fu-validation-sheet';
  dialog.dataset.edge='top';
  dialog.setAttribute('aria-labelledby','fr-validation-title');
  dialog.innerHTML='<h2 id="fr-validation-title"></h2>'+
    '<button type="button" class="fr-section-secondary" data-dialog-primary data-sheet-close autofocus>Закрыть</button>';
  dialog.querySelector('h2').textContent=message;
  const parentSheet=trigger.closest('dialog[open]');
  const clearance=parentSheet||screen;
  function fit(){
    const space=dialog.offsetTop+dialog.offsetHeight+8;
    clearance.style.setProperty('--fr-validation-clearance',Math.max(0,space-(parentSheet?0:screen.getBoundingClientRect().top))+'px');
  }
  const observation=new ResizeObserver(fit);
  let swipe;
  dialog.addEventListener('pointerdown',event=>{
    swipe=event.isPrimary&&event.button===0&&event.target!==dialog?{id:event.pointerId,x:event.clientX,y:event.clientY}:null;
    if(swipe)event.target.setPointerCapture(event.pointerId);
  });
  dialog.addEventListener('pointercancel',()=>{swipe=null;});
  dialog.addEventListener('pointerup',event=>{
    if(swipe?.id!==event.pointerId)return;
    const dy=swipe.y-event.clientY;
    if(dy>=30&&dy>Math.abs(swipe.x-event.clientX))closeAnimatedDialog(dialog);
    swipe=null;
  });
  dialog.addEventListener('click',event=>{
    if(event.target===dialog||event.target.closest('[data-sheet-close]'))closeAnimatedDialog(dialog);
  });
  dialog.oncancel=event=>{event.preventDefault();closeAnimatedDialog(dialog);};
  dialog.addEventListener('close',()=>{
    observation.disconnect();
    clearance.style.removeProperty('--fr-validation-clearance');
    dialog.remove();
    if(trigger.isConnected)trigger.focus({preventScroll:true});
  },{once:true});
  screen.append(dialog);
  dialog.showModal();
  fit();
  observation.observe(dialog);
  animatePopover(dialog,false,{edge:'top'});
}

export function showCategoryActions(host,open){
  const overlay=host.querySelector('.fr-category-create-overlay');
  if(!overlay)return;
  const trigger=host.querySelector('.fr-category-new');
  const panel=overlay.querySelector('.fr-operation-create-menu');
  trigger.setAttribute('aria-expanded',String(open));
  if(open){
    const screen=overlay.closest('.fr-screen').getBoundingClientRect();
    const anchor=trigger.getBoundingClientRect();
    panel.style.top=(anchor.bottom-screen.top+6)+'px';
    panel.style.right=(screen.right-anchor.right)+'px';
    overlay.hidden=false;
    panel.querySelector('button')?.focus({preventScroll:true});
    return animatePopover(panel);
  }
  trigger.focus({preventScroll:true});
  return animatePopover(panel,true).then(()=>{
    if(trigger.getAttribute('aria-expanded')==='false')overlay.hidden=true;
  });
}
export function anchorPopover(panel,trigger){
  const at=trigger.getBoundingClientRect(), frame=trigger.closest('.fr-screen').getBoundingClientRect();
  const pad=12, width=Math.min(frame.width-2*pad,Math.max(at.width,panel.offsetWidth));
  const left=Math.max(frame.left+pad,Math.min(at.right-width,frame.right-width-pad));
  panel.style.width=width+'px';
  panel.style.maxHeight=Math.max(90,Math.min(frame.bottom,innerHeight)-Math.max(frame.top,0)-2*pad)+'px';
  const bottom=Math.min(frame.bottom,innerHeight)-pad;
  const top=Math.max(frame.top+pad,Math.min(at.bottom+5,bottom-panel.offsetHeight));
  panel.style.left=left+'px';
  panel.style.top=top+'px';
  panel.style.transformOrigin=Math.max(0,Math.min(width,at.x+at.width/2-left))+'px '+Math.max(0,Math.min(panel.offsetHeight,at.bottom-top))+'px';
}
export function focusVisibleChoice(control){
  if(!control||control.disabled||!control.getClientRects().length)return;
  control.focus({preventScroll:true});
  for(let scroller=control.parentElement;scroller&&scroller!==document.body;scroller=scroller.parentElement){
    const style=getComputedStyle(scroller);
    if(!/auto|scroll/.test(style.overflowY)||scroller.scrollHeight<=scroller.clientHeight)continue;
    const frame=scroller.getBoundingClientRect(),item=control.getBoundingClientRect();
    const top=frame.top+(parseFloat(style.scrollPaddingTop)||0);
    const bottom=frame.bottom-(parseFloat(style.scrollPaddingBottom)||0);
    if(item.top<top)scroller.scrollTop+=item.top-top;
    else if(item.bottom>bottom)scroller.scrollTop+=item.bottom-bottom;
    break;
  }
}

export function bindSelectPopovers(host){
  host.addEventListener('invalid',event=>{
    event.target.closest('.fr-select-field')?.querySelector('[data-select-trigger]')?.focus();
  },true);
  host.addEventListener('input',event=>{
    const field=event.target.closest('.fr-select-field');
    if(field&&event.target.matches('select')){
      const option=event.target.selectedOptions[0];
      const label=option?.textContent;
      const display=label&&label!=='Выбрать'?label:event.target.dataset.emptyLabel||'Выбрать';
      if(field.hasAttribute('data-account-field')){
        field.querySelector('.fr-account-field-copy').outerHTML=accountFieldContents(display,option?.dataset.accountType);
      }else field.querySelector('[data-select-caption]').textContent=display;
    }
  });
  host.addEventListener('click',event=>{
    const trigger=event.target.closest('[data-select-trigger]');
    if(!trigger)return;
    const field=trigger.closest('.fr-select-field'), select=field.querySelector('select');
    if(select.disabled||field.querySelector('dialog'))return;
    const panel=document.createElement('dialog');
    panel.className='fr-select-popover';
    panel.tabIndex=-1;
    panel.setAttribute('aria-label',select.getAttribute('aria-label'));
    const options=[...select.options].filter(option=>!option.disabled&&(!select.required||option.value));
    if(!options.length)return;
    const close=async option=>{
      if(panel.dataset.closing)return;
      panel.dataset.closing='true';
      await animatePopover(panel,true);
      if(!panel.isConnected)return;
      panel.close();panel.remove();trigger.setAttribute('aria-expanded','false');
      if(option&&select.value!==option.value){
        select.value=option.value;
        select.dispatchEvent(new Event('input',{bubbles:true}));
        if(select.isConnected)select.dispatchEvent(new Event('change',{bubbles:true}));
      }
      if(trigger.isConnected)trigger.focus({preventScroll:true});
    };
    for(const option of options){
      const button=document.createElement('button');
      button.type='button';
      if(field.hasAttribute('data-account-field')){
        button.innerHTML=accountFieldContents(option.textContent,option.dataset.accountType,true);
        button.setAttribute('aria-label',option.textContent);
        const type=button.querySelector('.fr-type-mark')?.textContent;
        if(type)button.setAttribute('aria-description',type);
      }else{
        const label=document.createElement('span');
        label.textContent=option.textContent;
        label.title=option.textContent;
        label.className='fr-press-label';
        button.append(label);
      }
      button.setAttribute('aria-pressed',String(option.selected));
      button.onclick=()=>close(option);
      panel.append(button);
    }
    panel.onclick=event=>{if(event.target===panel)close();};
    panel.oncancel=event=>{event.preventDefault();close();};
    field.append(panel);trigger.setAttribute('aria-expanded','true');
    panel.showModal();
    anchorPopover(panel,trigger);
    focusVisibleChoice(panel.querySelector('[aria-pressed=true]')||panel);
    animatePopover(panel);
  });
}
