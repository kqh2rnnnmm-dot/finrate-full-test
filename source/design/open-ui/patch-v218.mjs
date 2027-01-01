import assert from 'node:assert/strict';
function reports218(e,t,r,o,i){
 const m=t.month,p=new Date(m+'-15T12:00:00Z');
 p.setUTCMonth(p.getUTCMonth()-1);
 const prev=p.toISOString().slice(0,7),prior=kr(e,{from:prev+'-01',to:Kt(prev)});
 const group=(title,body)=>body?'<h3>'+Y(title)+'</h3>'+body:'';
 const pct=(n,d)=>d>0?(n*100/d).toLocaleString('ru',{maximumFractionDigits:1})+' %':'';
 const card=html=>'<article>'+html+'</article>';
 const pair=(a,b='',small=false)=>'<div class="'+(small?'sub218':'pair218')+'"><span>'+Y(a)+'</span><strong>'+Y(b)+'</strong></div>';
 const sub=(a,b)=>pair(a,b,true);
 function bar(value,plan,color='blue',max=Math.max(value,plan)){
  if(!(max>0))return '';
  const fill=Math.max(0,Math.min(value,plan))/max*100;
  return '<div aria-hidden="true" class="bar218 '+color+'"><span style="width:'+fill+'%"></span><span style="width:'+Math.max(0,100*value/max-fill)+'%"></span></div>'
 }
 function compare(k,name){
  const a=prior[k],b=r[k],delta=b-a,max=Math.max(Math.abs(a),Math.abs(b)),sign=delta>0?'+':'−';
  const month=date=>og(date).split(' ')[0];
  return card(pair(name,delta?sign+Ye(Math.abs(delta)):'Без изменений')+
   (delta&&a>0?sub(delta>0?'Рост':'Снижение',pct(Math.abs(delta),a)):'')+
   sub(month(prev),Ye(a))+bar(Math.abs(a),max,'gray',max)+sub(month(m),Ye(b))+bar(Math.abs(b),max,'blue',max))
 }
 const cats=r.categories.filter(c=>!c.savings),planned=cats.filter(c=>c.plan>0);
 const total=k=>planned.reduce((sum,c)=>pe(sum,c[k]),0);
 const section=sign=>planned.filter(c=>(c.spent-c.plan)*sign>0).sort((a,b)=>Math.abs(b.spent-b.plan)-Math.abs(a.spent-a.plan)).map(c=>card(
 pair(c.name,sign>0?'+'+Ye(c.spent-c.plan):Ye(c.plan-c.spent)+' осталось')+
 bar(c.spent,c.plan,sign>0?'gray':'blue')+sub('Потрачено '+Ye(c.spent),'План '+Ye(c.plan)))).join('');
 const goals=Jt(e).filter(c=>!c.closed);
 return '<div class="analysis report218"><h2>'+og(m)+'</h2>'+
 group('Поступления по плану',o.map(c=>card(pair(c.name||'Доход',pct(c.received,c.amount))+
 sub('Получено '+Ye(c.received),'из '+Ye(c.amount))+bar(c.received,c.amount,'mint',c.amount)+
 sub(c.date.split('-').reverse().join('.'))+pair('Осталось получить',Ye(c.remaining)))).join(''))+
 group('Сверх плана',section(1))+group('Не израсходовано',section(-1))+
 group('Без плана',cats.filter(c=>!c.plan&&c.spent).sort((a,b)=>b.spent-a.spent).map(c=>card(pair(c.name,Ye(c.spent))+(r.expense>0&&c.spent>0?sub(pct(c.spent,r.expense)+' всех расходов за месяц'):''))).join(''))+
 group('В сравнении с '+['январём','февралём','мартом','апрелем','маем','июнем','июлем','августом','сентябрём','октябрём','ноябрём','декабрём'][p.getUTCMonth()],prior.income||prior.expense?compare('income','Доходы')+compare('expense','Расходы'):'')+
 group('Накопления',gm(e,m).map(([name,value],idx)=>{
  if(!value)return '';
  const g=goals[idx];
  return card(pair(name,pct(g.remaining,g.target))+sub('За месяц',Ye(value))+(g.target>0?bar(g.remaining,g.target,'mint',g.target)+sub('Сейчас '+Ye(g.remaining),'Цель '+Ye(g.target)):''))
 }).join(''))+
 group('Расходы с планом',planned.length?card(pair('Потрачено',Ye(total('spent')))+bar(total('spent'),total('plan'))+sub('План',Ye(total('plan')))):'')+
 group('Доходы за месяц',o.length?card(pair('Получено по плану',Ye(r.receivedAgainstPlan))+pair('Осталось получить',Ye(r.remaining))+pair('Дополнительный доход',Ye(r.additional))):'')+
 (r.hasFacts?'':i.empty('В этом месяце операций пока нет.'))+'</div>'
}
function notes218(list,build){
 const notes=Array.isArray(build.details)?build.details.filter(x=>typeof x==='string'):[];
 if(!notes.length)return;
 const item=document.createElement('li'),button=document.createElement('button'),body=document.createElement('div');
 item.className='notes218';button.type='button';body.hidden=true;
 button.textContent='Подробнее';button.setAttribute('aria-expanded','false');
 for(const note of notes){const line=document.createElement('p');line.textContent=note;body.append(line)}
 button.onclick=()=>{
  body.hidden=!body.hidden;button.textContent=body.hidden?'Подробнее':'Свернуть';
  button.setAttribute('aria-expanded',String(!body.hidden));list.scrollTop=0
 };
 item.append(button,body);list.append(item);list.scrollTop=0
}
export function refine218(patch){
 let {js,css}=patch;
 function edit(a,b){assert.ok(js.includes(a),a);js=js.replaceAll(a,()=>b)}
 const start=js.indexOf('function zu('),end=js.indexOf('function Vu(',start);
 assert.ok(start>0&&end>start);
 js=js.slice(0,start)+reports218.toString().replace('reports218','zu')+'\n'+js.slice(end);
 edit('function ah(e,t){',notes218.toString()+'\nfunction ah(e,t){');
 edit('m.hidden=!xe.length,c.textContent="Позже"','notes218(m,F.build),m.hidden=!m.children.length,c.textContent="Позже"');
 edit('I&&!F&&me("Обновлений нет.")','I&&!F&&(me("Последняя версия уже установлена."),m.replaceChildren(),notes218(m,Je),m.hidden=!m.children.length)');
 // Keep data values intact. Only replace separators in static UI templates.
 edit(' · ',' — ');
 edit('Доля в процентах ·','Доля в процентах');
 edit('mt(D.amount,n.plan)+" — "+','"("+mt(D.amount,n.plan)+") "+');
 edit('const field=e.querySelector(\'input[name=name]\');','const field=e.querySelector(\'[data-section-form] input[name=name]\');');
 edit("if(field&&!field.closest('[inert]'))","if(field&&field!==document.activeElement&&!field.closest('[inert]'))");
 edit('input[name="name"]\')?.focus()', 'input[name="name"]\')?.focus({preventScroll:true})');
 // Do not translate a form while iOS positions its keyboard and caret.
 edit('function me(St,mt,it=K){St&&Ue.push(St.animate(mt,it))}',`const stationary218=[ue,w].some(el=>el?.querySelector('.fr-section-form input,[data-name],textarea'));
 function me(St,mt,it=K){
 if(!St)return;
 if(stationary218){
  Ue.push(St.animate(w.contains(St)?[{opacity:1},{opacity:0}]:[{opacity:0},{opacity:1}],{duration:165,easing:'ease-out'}));return
 }
 Ue.push(St.animate(mt,it))}`);
 edit('const data=(part||largest).dataset;',`const data=(part||largest).dataset;box.classList.toggle('chosen218',!!part);`);
 edit('let current=null,id=null,initial=null,moved=false;', 'let current=null,id=null,initial=null,moved=false,down218=null;');
 edit('initial=current;moved=false;box.setPointerCapture(id);show(part)','initial=current;moved=false;down218={x:e.clientX,y:e.clientY,part};box.setPointerCapture(id)');
 edit('if(part&&part!==current){moved=true;show(part)}',`if(!moved){
 const dx=Math.abs(e.clientX-down218.x),dy=Math.abs(e.clientY-down218.y);
 if(Math.max(dx,dy)<7)return;
 if(dy>dx&&e.pointerType==='touch'){id=null;return}
 moved=true
 }
 if(part&&part!==current)show(part)`);
 edit('id=null;if(!moved&&initial===current&&sector(e)===current)show(null)','id=null;if(!moved&&sector(e)===down218.part)show(initial===down218.part?null:down218.part)');
 css+=`
#finrate .report218{display:flex;flex-direction:column;gap:12px;min-width:0}
#finrate .report218>h3{font-size:21px;line-height:1.25;margin:12px 3px 0}
#finrate .report218>h3:first-child{margin-top:0}
#finrate .report218 article{border-radius:22px;padding:18px 16px;background:var(--panel);display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}
#finrate .report218 :is(.pair218,.sub218){display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:6px 10px;line-height:1.3;font-size:18px;font-weight:600;overflow-wrap:break-word}
#finrate .report218 strong{font:inherit;font-variant-numeric:tabular-nums}
#finrate .report218 .sub218{font-size:16px;font-weight:500;opacity:.86}
#finrate .bar218{display:flex;overflow:hidden;border-radius:99px;background:rgba(136,156,186,.32);height:16px}
#finrate .bar218 span{background:#78b2f3;border-radius:99px}
#finrate .bar218.mint span{background:#44bda3}
#finrate .bar218.gray span{background:#9caabd}
#finrate .report218 .bar218 span+span{background:#f092a6;border-radius:0 99px 99px 0}
#finrate .bar218.gray span:first-child:not([style="width:100%"]){border-top-right-radius:0;border-bottom-right-radius:0}
#finrate .ring211,#finrate .ring211 *{touch-action:pan-y pinch-zoom!important}
#finrate .ring211 button{gap:4px}
#finrate .ring211 small{font-size:15px;line-height:1.15}
#finrate .ring211:not(.chosen218) strong{font-size:clamp(29px,8.5vw,36px);letter-spacing:-1px}
#finrate .ring211.chosen218 strong{font-size:20px}
#finrate .ring211.chosen218 small:last-child{font-size:18px;font-weight:600}
#finrate .fr-update-banner{max-height:calc(var(--fr-viewport-height) - var(--fr-viewport-top) - var(--fr-viewport-bottom,0px) - 36px);grid-template-rows:auto auto auto minmax(0,1fr) auto}
#finrate .fr-update-banner ul{overflow-y:auto;overscroll-behavior:contain;list-style:none;padding:0;font-size:16px;line-height:1.4}
#finrate .fr-update-banner .notes218 button{background:none;padding:0;color:var(--palette-12)}
#finrate .fr-update-banner small{font-size:14px}
#finrate .fr-update-banner ul{padding-bottom:6px}
#finrate .report218 .bar218.gray span:last-child:not([style="width:0%"]){background:#f092a6}
#finrate .notes218 p+p{margin-top:12px}
#finrate .fr-update-banner .fr-update-actions{align-self:end}
`;
 Object.assign(patch,{js,css})
}
