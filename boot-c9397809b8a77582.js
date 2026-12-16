(()=>{
 const id=document.getElementById('finrate').dataset.build;
 let lite=false;
 try{lite=!document.documentElement.hasAttribute('data-full-only')&&localStorage.getItem('finrate-view-v1')==='lite'}catch{}
 const style=document.createElement('link');
 style.rel='stylesheet';
 style.href='./'+(lite?'lite-':'')+'styles-'+id+'.css';
 style.onload=()=>{
  const script=document.createElement('script');
  script.src='./'+(lite?'lite-':'')+'app-'+id+'.js';
  document.head.append(script);
 };
 document.head.append(style);
})();
