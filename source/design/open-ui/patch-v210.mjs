import assert from 'node:assert/strict';

// Resolve a manual theme before CSS, startup or the stored ledger can paint.
export function early210(html){
 const tag='<meta name="theme-color" content="#e9ecf2">';
 assert.ok(html.includes(tag));
 return html.replace(tag,tag+`
<script>
(()=>{
 const root=document.documentElement;
 let choice='system';
 try{choice=localStorage.getItem('finrate-env:experiment-open-ui:fr-look-theme')||choice}catch{}
 const dark=choice==='dark'||(choice==='system'&&matchMedia('(prefers-color-scheme:dark)').matches);
 const color=dark?'#17191f':'#e9ecf2';
 root.style.colorScheme=dark?'dark':'light';
 root.style.backgroundColor=color;
 document.querySelector('meta[name=theme-color]').content=color;
})();
</script>
<style>html.launching body{background:inherit!important}</style>`)
}

export function refine210({js,css}){
 function sub(a,b){assert.equal(js.split(a).length,2,a);js=js.replace(a,()=>b)}
 // Finish the outgoing frame before switching isolated databases. No snapshots of private records.
 sub(',location.assign(t)}Ya.toggleAttribute',`
 ;if(Ya.inert)return;
 const go=()=>location.assign(t);
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return go();
 Ya.inert=true;
 const exit=Ya.animate([{opacity:1},{opacity:0}],{duration:160,easing:'ease-in',fill:'forwards'});
 const reset=()=>{exit.cancel();Ya.inert=false};
 window.addEventListener('pageshow',reset,{once:true});
 window.addEventListener('pagehide',()=>clearTimeout(timer),{once:true});
 const timer=setTimeout(reset,3500);
 exit.finished.then(go,reset)
 }Ya.toggleAttribute`);
 sub('ah(Ya,e=>kc.requestExit(e)),toast209(Ya,Sn)',`ah(Ya,e=>kc.requestExit(e)),toast209(Ya,Sn);
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches&&!document.documentElement.classList.contains('refreshing'))
 Ya.animate([{opacity:0},{opacity:1}],{duration:180,easing:'ease-out',fill:'backwards'})`);
 sub("closing=true;\n  const scroll=dialog.scrollTop;", "closing=true;dialog.classList.add('leaving210');\n  const scroll=dialog.scrollTop;");
 sub('te=[{opacity:.18},{opacity:1}]','te=[{opacity:.72},{opacity:1}]');
 sub('St(-z*mt,.35)','St(-z*mt)');
 sub('St(z*mt,.35)','St(z*mt)');
 // Move adjacent tabs in lockstep, retaining the outgoing list until its replacement is on screen.
 sub('if(!(m==="review"&&["category","amount"].includes(re)&&!i)&&!F&&Je.length&&Te.length',`
 const tabs210=F&&R>0&&M>0&&R!==M;
 if(tabs210){z=Math.sign(M-R);K.duration=305}
 if((tabs210||(!(m==="review"&&["category","amount"].includes(re)&&!i)&&!F))&&Je.length&&Te.length`);
 css+=`
 @media(prefers-reduced-motion:no-preference){
 #finrate dialog.income205[open]::backdrop{animation:shade210 180ms ease-out both}
 #finrate dialog.income205[open].leaving210::backdrop{animation:clear210 145ms ease-in both}
 @keyframes shade210{from{opacity:0}to{opacity:1}}
 @keyframes clear210{from{opacity:1}to{opacity:0}}
 }`;
 return {js,css}
}
