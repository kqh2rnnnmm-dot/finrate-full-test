import assert from 'node:assert/strict';
function gestures219(box,center,sector,show,selected){
 let gesture;
 function end(){clearTimeout(gesture?.timer);gesture=null}
 box.addEventListener('touchstart',e=>{
  end();
  if(e.touches.length!==1||center.contains(e.target))return;
  const t=e.touches[0],part=sector(t);
  if(!part)return;
  const g=gesture={x:t.clientX,y:t.clientY,part};
  g.timer=setTimeout(()=>{
   if(!box.isConnected||!box.getClientRects().length)return end();
   g.held=true;show(part)
  },330)
 },{passive:true});
 box.addEventListener('touchmove',e=>{
  if(!gesture)return;
  if(e.touches.length!==1)return end();
  const t=e.touches[0];
  if(!gesture.held){
   if(Math.hypot(t.clientX-gesture.x,t.clientY-gesture.y)>7)end();
   return
  }
  if(e.cancelable)e.preventDefault();
  const part=sector(t);if(part&&selected()!==part)show(part)
 },{passive:false});
 box.addEventListener('touchend',e=>{
  if(!gesture)return;
  const {part,held}=gesture;end();
  if(e.cancelable)e.preventDefault();
  if(!held&&sector(e.changedTouches[0])===part)show(selected()===part?null:part)
 },{passive:false});
 box.addEventListener('touchcancel',end);
 box.addEventListener('contextmenu',e=>e.preventDefault())
}
function lift219(box,part){
 const svg=box.querySelector('svg');
 svg.querySelector('.lift219')?.remove();
 if(!part)return;
 const scale=Math.PI/50,b=+part.dataset.end*scale,a=b-Number(part.dataset.size)*Math.PI*2;
 const path=document.createElementNS(svg.namespaceURI,'path');
 // Rounded corners that shrink for narrow sectors without covering neighbours.
 const pt=(r,t)=>[80+r*Math.cos(t),80+r*Math.sin(t)].join(' ');
 const arc=(r,s,t)=>'A'+r+' '+r+' 0 '+(Math.abs(t-s)>Math.PI?1:0)+' '+(t>s?1:0)+' '+pt(r,t);
 const R=78,r=48,d=Math.min(5,(b-a)*r*.42),outer=d/R,inner=d/r;
 const curve=(x,y)=>'Q'+x+' '+y;
 const full=b-a>Math.PI*2-.000001;
 path.setAttribute('d',full?'M158 80A78 78 0 1 1 2 80A78 78 0 1 1 158 80ZM128 80A48 48 0 1 0 32 80A48 48 0 1 0 128 80Z':
 'M'+pt(R,a+outer)+arc(R,a+outer,b-outer)+curve(pt(R,b),pt(R-d,b))+'L'+pt(r+d,b)+curve(pt(r,b),pt(r,b-inner))+arc(r,b-inner,a+inner)+curve(pt(r,a),pt(r+d,a))+'L'+pt(R-d,a)+curve(pt(R,a),pt(R,a+outer))+'Z');
 path.setAttribute('fill',part.getAttribute('stroke'));path.setAttribute('aria-hidden','true');path.classList.add('lift219');svg.append(path);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)path.animate([{transform:'scale(.94)'},{transform:'scale(1)'}],{duration:155,easing:'ease-out'})
}
export function refine219(patch){
 let {js,css}=patch;
 function change(a,b){assert.equal(js.split(a).length,2,a);js=js.replace(a,()=>b)}
 // Keep the centering translate intact even while the title enters.
 change('me(Pe,te,220)','me(Pe,[{opacity:.35},{opacity:1}],180)');
 change('function rings211(root){',gestures219.toString()+'\n'+lift219.toString()+'\nfunction rings211(root){');
 change('show(null);\n  box.onpointerdown=e=>{',`show(null);
  gestures219(box,center,sector,show,()=>current);
  box.onpointerdown=e=>{
   if(e.pointerType==='touch')return;`);
 change('if(part===current)return;\n   const active=rows','if(part===current)return;lift219(box,part);\n   const active=rows');
 css+=`
#finrate .ring211 svg{overflow:visible;-webkit-touch-callout:none}
#finrate .ring211 circle[aria-pressed=true]{stroke-width:17!important}
#finrate .ring211 .lift219{transform-origin:80px 80px;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.29))}
`;
 Object.assign(patch,{js,css})
}
