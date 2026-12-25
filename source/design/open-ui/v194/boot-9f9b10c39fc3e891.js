(()=>{
 try{
   if(sessionStorage.getItem('finrate-confirmed-update')){
     const theme=localStorage.getItem('fr-look-theme')||'system';
     document.documentElement.classList.toggle('refresh-dark',theme==='dark'||(theme==='system'&&matchMedia('(prefers-color-scheme:dark)').matches));
     document.documentElement.classList.add('refreshing');
   }
 }catch{}
 const root=document.getElementById('finrate');
 const id=root.dataset.build;
 // When a host blocks service workers, the previous published bundles
 // remain available for the user's explicit choice on a cold start.
 if(!navigator.serviceWorker?.controller){
   let previous;
   try{previous=JSON.parse(localStorage.getItem('fr-web-selected'))}catch{}
   if(previous&&previous.id!==id&&/^[a-f0-9]{16}$/.test(previous.id)&&
      /^0\.2\.0-review\.\d+$/.test(previous.release)&&Number(previous.release.split('.').pop())<Number(root.dataset.release.split('.').pop())){
     const current=root.dataset.release;
     const script=document.createElement('script');
     script.src='./boot-'+previous.id+'.js';
     script.onerror=()=>{
       root.dataset.build=id;root.dataset.release=current;
       try{localStorage.removeItem('fr-web-selected')}catch{}
       const retry=document.createElement('script');
       retry.src='./boot-'+id+'.js';document.head.append(retry);
     };
     root.dataset.build=previous.id;root.dataset.release=previous.release;
     document.documentElement.classList.remove('launching');
     document.head.append(script);return;
   }
   try{localStorage.setItem('fr-web-selected',JSON.stringify({id,release:root.dataset.release}))}catch{}
 }else{
   try{localStorage.removeItem('fr-web-selected')}catch{}
 }

 let lite=false;
 try{lite=!document.documentElement.hasAttribute('data-full-only')&&localStorage.getItem('finrate-review-view-v1')==='lite'}catch{}
 root.dataset.initialMode=lite?'lite':'full';
 const style=document.createElement('link');
 style.rel='stylesheet';
 style.href='./styles-'+id+'.css';
 style.onload=()=>{
  const doc=document.documentElement;
  const system=matchMedia('(prefers-color-scheme: dark)');
  const media=[...style.sheet.cssRules].filter(r=>r.media?.mediaText.includes('prefers-color-scheme')).map(r=>[r,r.media.mediaText.includes('dark')?'dark':'light']);
  function apply(){
    const theme=doc.dataset.themeChoice==='system'?(system.matches?'dark':'light'):doc.dataset.themeChoice;
    const fader=doc.dataset.faderChoice;
    doc.dataset.fader=fader==='match'?theme:fader==='invert'?(theme==='light'?'dark':'light'):fader;
    doc.style.colorScheme=theme;
    doc.style.backgroundColor=theme==='dark'?'#17191f':'#e9ecf2';
    for(const [rule,mode] of media)rule.media.mediaText=theme===mode?'all':'not all';
    window.dispatchEvent(new Event('fr-look'));
  }
  for(const [key,value] of [['theme','system'],['fader','match']]){
    doc.dataset[key+'Choice']=value;
    try{doc.dataset[key+'Choice']=localStorage.getItem('fr-look-'+key)||value}catch{}
  }
  apply();
  system.addEventListener('change',apply);
  document.addEventListener('change',e=>{
    const key=e.target.dataset.look;
    if(!key)return;
    doc.dataset[key+'Choice']=e.target.value;
    try{localStorage.setItem('fr-look-'+key,e.target.value)}catch{}
    apply();
  });
  const script=document.createElement('script');
  script.src='./app-'+id+'.js';
  document.head.append(script);
 };
 document.head.append(style);
})();
