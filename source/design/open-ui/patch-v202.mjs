import assert from 'node:assert/strict';

// Motion Lab island (unit mass, k=310, c=29) with the bundled Liquid Glass integrator.
function elastic200(el,over){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let g=el.glass202;
 if(!g){
  if(over==null||reduce)return;
  g=el.glass202={lift:{x:0,v:0},edge:{x:0,v:0},frame:0};
  el.setAttribute('data-glass202','');
 }
 g.held=over!=null&&!reduce;
 if(g.held){g.edge.x=Math.tanh(over/46);g.edge.v=0}
 const run=now=>{
  const dt=Math.min(.04,(now-g.time)/1000);g.time=now;
  const spring={omega:Math.sqrt(310),zeta:29/(2*Math.sqrt(310))};
  const a=stepSpring(g.lift,+g.held,spring,dt);
  const b=!g.held&&stepSpring(g.edge,0,spring,dt);
  if(!el.isConnected||reduce||(!a&&!b&&!g.held)){
   el.removeAttribute('data-glass202');
   for(const key of ['--pull202','--lift202','--glint202'])el.style.removeProperty(key);
   delete el.glass202;return
  }
  el.style.setProperty('--pull202',g.edge.x+'');
  el.style.setProperty('--lift202',g.lift.x+'');
  el.style.setProperty('--glint202',(50+30*g.edge.x)+'%');
  g.frame=a||b?requestAnimationFrame(run):0;
 };
 if(!g.frame){g.time=performance.now();run(g.time)}
}
export function refine202({js,css}){
 const sub=(a,b,n=1)=>{assert.equal(js.split(a).length-1,n,a);js=js.replaceAll(a,()=>b)};
 sub('stretch198(menu,!!active);',`if(binding.screen===screen&&onCancel&&binding.wasEntry)stretch198(menu,!!active);
 else{
  menu.flow198?.forEach(a=>a.cancel());menu.flow198=null;
  menu.toggleAttribute('data-frx-cancel',!!active);
 }
 binding.screen=screen;binding.wasEntry=!!onCancel;`);
 const lo=js.indexOf('function elastic200('),hi=js.indexOf('function setup197()',lo);
 assert.ok(lo>0&&hi>lo);js=js.slice(0,lo)+elastic200.toString()+'\n'+js.slice(hi);
 sub('function setup197(){install201();',`function setup197(){install201();
 document.addEventListener('pointerdown',ev=>{
  if(!ev.isPrimary||ev.button!==0)return;
  const track=ev.target.closest('button[aria-pressed=true]')?.parentElement;
  if(!track?.matches('.frx-switch,.fr-mode,.month-switch,.fr-section-tabs'))return;
  elastic200(track,0);
  const release=end=>{
   if(end.pointerId!==ev.pointerId)return;
   elastic200(track,null);
   for(const type of ['pointerup','pointercancel'])document.removeEventListener(type,release,true);
  };
  for(const type of ['pointerup','pointercancel'])document.addEventListener(type,release,true);
 },true);`);
 sub('elastic200(seg,0)','elastic200(seg,null)',2);
 sub('elastic200(t,0)','elastic200(t,null)');
 sub('Math.abs(c.clientX-p)>=22){let E=c.clientX>p?1:0;', 'Math.abs(c.clientX-p)>=t.clientWidth/4){let E=c.clientX>p?1:0;');
 sub('return m.style.width=W.box.width','elastic200(e,M-U);return m.style.width=W.box.width');
 sub('I.arrival?.cancel(),I=null','I.arrival?.cancel(),elastic200(e,null),I=null');
 sub('let z=O(M.clientX);e.setAttribute("data-tab-drag","");let F=I.from.center-z;', 'I.delta=c.contains(M.target)||I.target===c?I.from.center-I.x:0;let z=O(M.clientX+I.delta);e.setAttribute("data-tab-drag","");let F=I.delta?0:I.from.center-z;');
 sub('O(M.clientX)}});function R','O(M.clientX+I.delta)}});function R');
 sub('k&&F&&z&&O(M.clientX);','k&&F&&z&&O(M.clientX+I.delta);');
 css+=`
@media (prefers-reduced-motion:no-preference){
 #finrate#finrate [data-glass202]{
  overflow:visible!important;translate:calc(3px * var(--pull202)) 0;
 }
 #finrate#finrate .frx-switch[data-glass202] i,
 #finrate#finrate [data-swipe][data-glass202]::before,
 #finrate#finrate .fr-bottom-nav[data-glass202] .fr-tab-highlight{
  translate:calc(4px * var(--pull202)) 0;
  scale:calc(1 + .04 * var(--lift202)) calc(1 + .26 * var(--lift202));
  background-image:radial-gradient(ellipse at var(--glint202) 0%,rgba(255,255,255,calc(.24 * var(--lift202))),transparent 62%);
  -webkit-backdrop-filter:blur(9px) saturate(145%);backdrop-filter:blur(9px) saturate(145%);
  box-shadow:inset 0 1px 1px rgba(255,255,255,calc(.32 * var(--lift202))),0 3px 9px rgba(10,20,40,calc(.14 * var(--lift202)));
 }
 #finrate#finrate :is(.frx-switch,[data-swipe])[data-glass202] > i,
 #finrate#finrate [data-swipe][data-glass202]::before{background-color:color-mix(in srgb,var(--panel) calc(100% - 24% * var(--lift202)),transparent)}
 #finrate#finrate .fr-bottom-nav[data-glass202] .fr-tab-highlight{background-color:color-mix(in srgb,var(--palette-11) calc(100% - 20% * var(--lift202)),transparent)}
}
`;
 return {js,css}
}
