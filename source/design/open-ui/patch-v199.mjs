import assert from 'node:assert/strict';

// One mirrored silhouette. Exchange routes only when both controls are joined.
function morph(screen,opening,done){
 const a=screen.querySelector(opening?'.frx-switch':'.fr-bottom-nav'),b=screen.querySelector(opening?'.frx-open':'.frx-plus');
 if(!a||!b||matchMedia('(prefers-reduced-motion: reduce)').matches)return done();
 const l=a.getBoundingClientRect(),r=b.getBoundingClientRect(),w=r.right-l.left,h=r.height;
 if(!h||!w)return done();
 const layer=document.createElement('div');
 layer.className='flow198';
 layer.style.cssText='position:fixed;pointer-events:none;z-index:99999;left:'+l.left+'px;top:'+r.top+'px;width:'+w+'px;height:'+h+'px;filter:drop-shadow(0 3px 8px #10213720)';
 layer.innerHTML='<svg width="100%" height="100%"><path fill="currentColor"/></svg>';
 layer.style.color=getComputedStyle(opening?b:a).backgroundColor;
 document.body.append(layer);
 const path=layer.querySelector('path'),R=h/2,L=l.width-R,B=w-R;
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const t0=performance.now();
 let swapped=false;
 function tick(now){
  const t=Math.min(1,(now-t0)/520),p=opening?t:1-t;
  const join=smooth(1-Math.abs(2*p-1)),k=R*(1-.05*join);
  const angle=join*Math.PI/2,dx=k*Math.cos(angle),dy=k*Math.sin(angle);
  const x=L+dx,y=B-dx,c=(y-x)*.34,s=c*Math.sin(angle),v=Math.min(dy*.85,c*Math.cos(angle));
  path.setAttribute('d',[
   'M',R,R-k,'H',L,'A',k,k,0,0,1,x,R-dy,
   'C',x+s,R-dy+v,y-s,R-dy+v,y,R-dy,
   'A',k,k,0,0,1,B,R-k,'a',k,k,0,0,1,0,2*k,
   'A',k,k,0,0,1,y,R+dy,'C',y-s,R+dy-v,x+s,R+dy-v,x,R+dy,
   'A',k,k,0,0,1,L,R+k,'H',R,'a',k,k,0,0,1,0,-2*k,'Z'].join(' '));
  const cover=smooth(Math.min(t,1-t)*4);
  layer.style.opacity=cover;
  document.documentElement.style.setProperty('--dock199',1-cover);
  if(t>=.48&&!swapped){swapped=true;try{if(screen.isConnected)done()}catch(err){clear();throw err}}
  if(t<1)requestAnimationFrame(tick);else clear()
 }
 function clear(){layer.remove();document.documentElement.style.removeProperty('--dock199')}
 tick(t0)
}
export function refine199({js,css}){
 const sub=(a,b,n=1)=>{assert.equal(js.split(a).length-1,n,a);js=js.replaceAll(a,()=>b)};
 function replaceBetween(a,b,body){const i=js.indexOf(a),j=js.indexOf(b,i);assert.ok(i>=0&&j>i,a);js=js.slice(0,i)+body+'\n'+js.slice(j)}
 replaceBetween('function morph(screen,opening,done)','// One compact confirmation',morph.toString());
 sub("if(state.opening){screen.classList.add('frx-opening');state.opening=false}","if(state.opening){screen.classList.add('joined199');state.opening=false}");
 // Compare only real changes when the user backed out to a blank new entry.
 sub('ut.dirty()||R&&(Jn()||','ut.dirty()||R&&((Je==="amount"&&!U&&!M&&!F&&P==="home"&&k?JSON.stringify({...R,amount:JSON.parse(k).amount,categoryId:JSON.parse(k).categoryId})!==k:Jn())||');
 sub('st.dirty()||M&&(dn()||','st.dirty()||M&&((ot==="amount"&&!W&&!k&&!U&&z==="home"&&P?JSON.stringify({...M,amount:JSON.parse(P).amount,categoryId:JSON.parse(P).categoryId})!==P:dn())||');
 sub('"Сохранить","section-save-share")','"Сохранить","section-save-share",e.plan?"":"disabled")',2);
 sub("start==null||Math.abs(e.clientX-start)<5","start==null||(!seg.classList.contains('frx-moving')&&Math.abs(e.clientX-start)<5)");
 sub("Math.max(0,Math.min(100,200*(e.clientX-r.left)/r.width-50))","(()=>{const q=(state.kind==='income'?100:0)+(e.clientX-start)*200/(r.width-10),edge=Math.max(0,Math.min(100,q));return edge+6*Math.tanh((q-edge)/24)})()");
 sub("change(e.clientX>r.left+r.width/2?'income':'expense')","change(parseFloat(seg.style.getPropertyValue('--p'))>50?'income':'expense')");
 sub("animate(picks,[{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'none'}],175)","");
 sub('n>1?[-2,-1,0,1,2]:[0]','items.map((_,index)=>index-pos)');
 replaceBetween('const w=picks.querySelector','picks.onpointerdown=',`
 const w=picks.clientWidth*.62;
 const target=Math.max(0,Math.min(items.length-1,pos+by));by=target-pos;
 const buttons=[...picks.children];
 const before=buttons.map(b=>b.firstElementChild.getBoundingClientRect().left);
 picks.style.removeProperty('--shift');
 pos=target;
 buttons.forEach((b,i)=>{
   const j=i-pos;b.dataset.step=j;b.style.setProperty('--i',j);
   b.inert=Math.abs(j)>1;b.disabled=b.inert||!valid(state.value);
   if(b.inert)b.setAttribute('aria-hidden','true');else b.removeAttribute('aria-hidden');
   b.setAttribute('aria-label',(j?'Показать ':'')+items[i].name)
 });
 if(reduced.matches||!w)return;
 const offsets=buttons.map((b,i)=>before[i]-b.firstElementChild.getBoundingClientRect().left);
 const animations=buttons.map((b,i)=>b.firstElementChild.animate([{transform:'translateX('+offsets[i]+'px)'},{transform:'translateX(0)'}],{duration:315,easing:'cubic-bezier(.22,.74,.23,1)'}));
 const curr=motion={cancel:()=>animations.forEach(a=>a.cancel())};
 animations[0].onfinish=()=>{if(motion===curr)motion=null}
 }
 `);
 replaceBetween("const clip=n=>'inset('","a.finished.then(finish,finish);",`
   const opts={duration:440,direction:close?'reverse':'normal',easing:'linear',fill:'both'};
   const a=panel.animate(frames198().map(({x,b})=>{
    const t=Math.min(1,.24*x+.76*b);
    return {width:start.width+(box.width-start.width)*t+'px',height:start.height+(box.height-start.height)*t+'px',borderRadius:(start.height/2+(26-start.height/2)*t)+'px'}
   }),opts);
   const list=panel.querySelector('.fr-menu-children');
   list.style.width=box.width-32+'px';
   for(const child of panel.children)child.animate([{opacity:0,transform:'translateY(16px)'},{offset:.43,opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],opts).finished.then(()=>{if(!close)list.style.width=''},()=>{});
   a.onfinish=()=>{a.cancel();finish()};
   return;
   `);
 sub('a.finished.then(finish,finish);','');
 sub("if(!d.open||reduced.matches){finish();return}","if(!d.open||reduced.matches){finish();return}panel.getAnimations({subtree:true}).forEach(a=>a.cancel());");
 css+=`
#finrate#finrate .fr-app :is(.frx-dock,.frx-plus,.frx-root .fr-bottom-nav){opacity:var(--dock199,1)}
#finrate#finrate .joined199 .frx-plus{animation:frx-blue 360ms linear both}
#finrate#finrate .frx-switch:not(.frx-moving) i{transition:transform .42s cubic-bezier(.2,.82,.22,1.095)}
#finrate#finrate .frx-picks button[data-step]{font-weight:600;text-align:center;transition:color .22s}
#finrate#finrate .frx-picks button[data-step] span{white-space:normal;line-height:1.1;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
#finrate#finrate .gear197 .prefs197{inset:auto var(--fr-side-gap) var(--fr-bottom-gap) auto;width:calc(100% - 2 * var(--fr-side-gap));height:min(440px,85%);box-sizing:border-box;overflow:hidden;padding:8px 16px 16px;background:var(--panel);border-radius:26px;box-shadow:0 8px 28px #0003}
#finrate#finrate .gear197>summary{background:var(--panel)}
#finrate#finrate .prefs197 header{min-height:60px;flex-shrink:0}
#finrate#finrate .prefs197 header button{background:transparent;border:0;box-shadow:none}
#finrate#finrate .prefs197 .fr-menu-children{display:flex;flex-direction:column;gap:0;min-height:0}
#finrate#finrate .prefs197 .fr-menu-item{flex-shrink:0;background:none;border-radius:0;padding-inline:6px}
#finrate#finrate .prefs197 .fr-menu-item+.fr-menu-item{border-top:1px solid var(--line)}
html[data-fader=dark] #finrate#finrate .fr-app :is(input:not([type]),input[type=text],input[type=search],input[type=number],input[type=email],input[type=password],input[type=tel],textarea):not([data-share-input]):not([aria-invalid=true]):not(.is-invalid){background:#303440!important;color:var(--ink);border-color:transparent!important;box-shadow:inset 0 3px 6px #0005!important}
@media(prefers-reduced-motion:reduce){#finrate#finrate .frx-switch i,#finrate#finrate .joined199 .frx-plus{animation:none;transition:none}}
`;
 return {js,css}
}
