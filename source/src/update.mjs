const pendingKey = 'finrate-confirmed-update';
const title = build => build.release+' · '+build.id.slice(0,8);

function buildInfo(worker) {
  if(!worker)return Promise.resolve(null);
  return new Promise(resolve=>{
    const channel=new MessageChannel();
    const end=value=>{clearTimeout(timeout);channel.port1.close();channel.port2.close();resolve(value);};
    const timeout=setTimeout(()=>end(null),1200);
    channel.port1.onmessage=event=>end(event.data);
    try{worker.postMessage({type:'FINRATE_BUILD_INFO'},[channel.port2]);}
    catch{end(null);}
  });
}

function showUpdated(root,running) {
  const toast=root.querySelector('.fr-update-toast');
  toast.hidden=false;
  toast.textContent='Обновлено до '+title(running);
  let drag;
  const dismiss=()=>{
    clearTimeout(timer);
    if(toast.dataset.closing)return;
    toast.dataset.closing='true';
    toast.removeAttribute('data-dragging');
    toast.addEventListener('transitionend',()=>{toast.hidden=true;},{once:true});
    setTimeout(()=>{toast.hidden=true;},260);
  };
  let timer=setTimeout(dismiss,2400);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{toast.dataset.visible='true';}));
  toast.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0||toast.dataset.closing)return;
    clearTimeout(timer);
    drag={id:event.pointerId,y:event.clientY};
    toast.setPointerCapture(event.pointerId);
    toast.dataset.dragging='true';
  });
  toast.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    toast.style.setProperty('--toast-drag',Math.min(0,event.clientY-drag.y)+'px');
  });
  const finish=event=>{
    if(drag?.id!==event.pointerId)return;
    const close=event.type==='pointerup'&&drag.y-event.clientY>=24;
    drag=null;
    toast.removeAttribute('data-dragging');
    if(close)return dismiss();
    toast.style.removeProperty('--toast-drag');
    timer=setTimeout(dismiss,1000);
  };
  toast.addEventListener('pointerup',finish);
  toast.addEventListener('pointercancel',finish);
  toast.addEventListener('lostpointercapture',finish);
}

export function bindUpdate(root, requestExit) {
  const running={id:root.dataset.build,release:root.dataset.release};
  const banner=root.querySelector('.fr-update-banner');
  const notice=banner.querySelector('[role=status]');
  const button=banner.querySelector('[data-update-apply]');
  const later=banner.querySelector('[data-update-later]');
  const changes=banner.querySelector('ul');
  let dismissed, manual=false;
  try{dismissed=localStorage.getItem('finrate-postponed-build');}catch{}
  const details=root.querySelector('.fr-version');
  const stage=root.querySelector('.fr-stage');
  const label=document.documentElement.dataset.finrateEnvironment;
  details.textContent=(label==='review'?'Тест · ':label==='experiment'?'Эксперимент · ':'')+'Версия '+title(running);
  let request=null;
  try{
    request=sessionStorage.getItem(pendingKey);
    sessionStorage.removeItem(pendingKey);
  }catch{}
  if(request===running.id)showUpdated(root,running);

  if(!('serviceWorker' in navigator)||location.protocol==='file:')return;
  const service=navigator.serviceWorker;
  let registration,candidate,requested,sequence=0,applyTimer,observedWorker,checking=false,paintedBuild;

  function observe() {
    const worker=registration?.installing;
    if(!worker||worker===observedWorker)return;
    observedWorker=worker;
    worker.addEventListener('statechange',refresh);
  }

  async function refresh() {
    if(!registration)return;
    observe();
    const attempt=++sequence;
    const controller=service.controller;
    const active=controller?.scriptURL===new URL('./sw.js',location.href).href?controller:null;
    const waiting=registration.waiting;
    const [activeBuild,waitingBuild]=await Promise.all([buildInfo(active),buildInfo(waiting)]);
    if(attempt!==sequence)return;
    if(requested&&activeBuild?.id===requested){
      clearTimeout(applyTimer);
      try{sessionStorage.setItem(pendingKey,requested);}catch{}
      location.reload();
      return;
    }
    // A legacy worker can fetch this shell from the network before the new
    // worker controls it. In that case this version is already on screen.
    if(!requested&&waitingBuild?.id===running.id && activeBuild?.id!==running.id){
      waiting.postMessage({type:'FINRATE_APPLY_UPDATE',id:running.id});
      return;
    }
    const match=worker=>candidate&&candidate.worker===worker ? candidate.build : null;
    const activeInfo=activeBuild||match(active);
    const waitingInfo=waitingBuild||match(waiting);
    candidate=activeInfo&&activeInfo.id!==running.id ? {worker:active,build:activeInfo}
      : waitingInfo&&waitingInfo.id!==running.id ? {worker:waiting,build:waitingInfo} : null;
    if(candidate&&(manual||candidate.build.id!==dismissed)){
      showCandidate();
    }else if(manual){
      if(!checking&&!registration.installing)showStatus('У вас установлена актуальная версия.');
    }else if(!button.hidden){
      banner.hidden=true;
      button.hidden=true;
      later.hidden=true;
      changes.hidden=true;
      paintedBuild=null;
    }
  }

  function showStatus(message){
    if(notice.textContent!==message)notice.textContent=message;
    paintedBuild=null;
    later.textContent='Закрыть';
    later.hidden=false;
    button.hidden=true;
    changes.hidden=true;
    banner.hidden=false;
  }

  function showCandidate(){
    if(!requested&&paintedBuild!==candidate.build.id){
      paintedBuild=candidate.build.id;
      notice.textContent='Доступна версия '+title(candidate.build);
      const items=Array.isArray(candidate.build.changes)?candidate.build.changes.filter(item=>typeof item==='string'):[];
      changes.replaceChildren(...items.map(item=>{
        const row=document.createElement('li');
        row.textContent=item;
        return row;
      }));
      changes.hidden=!items.length;
      later.textContent='Позже';
      later.hidden=false;
    }
    button.hidden=false;
    banner.hidden=false;
  }

  root.addEventListener('click',async event=>{
    if(!event.target.closest('[data-action=app-update]')||requested)return;
    manual=true;
    if(candidate)showCandidate();
    if(checking)return;
    if(!registration){
      if(!candidate)showStatus('Проверка пока недоступна.');
      return;
    }
    checking=true;
    try{
      await registration.update();
    }catch{
      if(manual&&!candidate){showStatus('Проверка пока недоступна.');return;}
    }finally{
      checking=false;
    }
    await refresh();
  });
  later.addEventListener('click',()=>{
    manual=false;
    dismissed=candidate?.build.id;
    if(dismissed)try{localStorage.setItem('finrate-postponed-build',dismissed);}catch{}
    banner.hidden=true;
  });
  button.addEventListener('click',()=>{
    if(!candidate||requested)return;
    const id=candidate.build.id;
    requestExit(()=>{
      if(!candidate||candidate.build.id!==id||requested)return;
      requested=id;
      button.disabled=true;later.disabled=true;
      stage.inert=true;
      notice.textContent='Обновляем до '+title(candidate.build)+'…';
      const failed=()=>{
        clearTimeout(applyTimer);
        requested=null;
        button.disabled=false;later.disabled=false;
        stage.inert=false;
        notice.textContent='Не удалось переключить версию. Повторите обновление.';
      };
      applyTimer=setTimeout(failed,12000);
      if(candidate.worker===service.controller)refresh();
      else try{candidate.worker.postMessage({type:'FINRATE_APPLY_UPDATE',id});}
      catch{failed();}
    });
  });

  service.addEventListener('controllerchange',refresh);
  service.register('./sw.js',{updateViaCache:'none'}).then(result=>{
    registration=result;
    registration.addEventListener('updatefound',refresh);
    refresh();
    const check=()=>{if(document.visibilityState==='visible')registration.update().catch(()=>{});};
    document.addEventListener('visibilitychange',check);
    window.addEventListener('online',check);
    setInterval(check,60000);
  }).catch(()=>{});
}
