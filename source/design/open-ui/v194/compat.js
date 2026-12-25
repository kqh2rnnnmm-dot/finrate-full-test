if(document.getElementById('finrate').dataset.build==='61cd4fe9e86689d9'){
if(document.getElementById('finrate').dataset.build==='f3654266dad3ded0'){
(()=>{
let mode='pair';
try{if(localStorage.getItem('ou-home')==='digits')mode='digits'}catch{}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
window.mountFinHome=(host,start)=>{
 if(!host)return;
 host.innerHTML=`<div class="ou-pair">
 <button type="button" class="ou-spend" data-kind="expense"><span aria-hidden="true">−</span>Расход</button>
 <button type="button" class="ou-earn" data-kind="income"><span aria-hidden="true">+</span>Доход</button></div>
 <div class="ou-digits"><div class="ou-title">Расход</div>
 <div class="ou-grid">${['1','2','3','4','5','6','7','8','9',',','0'].map(n=>'<button type="button" data-digit="'+n+'">'+n+'</button>').join('')}<button type="button" class="ou-income" data-kind="income">+ Доход</button></div></div>
 <div class="ou-modes" role="group" aria-label="Вид главной"><button type="button" data-mode="pair">Кнопки</button><button type="button" data-mode="digits">Клавиатура</button></div>`;
 const show=()=>{
 host.dataset.layout=mode;
 host.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
 };
 show();
 host.addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b)return;
 ev.stopPropagation();
 if(b.dataset.mode){
 mode=b.dataset.mode;show();try{localStorage.setItem('ou-home',mode)}catch{}
 }else start(b.dataset.kind||'expense',b.dataset.digit||'')
 });
 return kind=>start(kind,'')
};
document.addEventListener('click',e=>{
 const fold=e.target.closest('.fr-category-tile-fold,details>summary');
 if(!fold||reduced.matches)return;
 requestAnimationFrame(()=>{
 const list=fold.closest('.fr-category-tile')?.querySelector('.fr-category-tile-children:not([hidden])')||fold.closest('details[open]');
 if(!list)return;
 [...list.children].filter(x=>x.tagName!=='SUMMARY').slice(0,8).forEach((x,i)=>x.animate([{opacity:.3,translate:'0 -4px'},{opacity:1,translate:'0 0'}],{duration:160,delay:i*15,fill:'backwards',easing:'ease-out'}))
 })
},true);
})();

}else{
(()=>{
const states=new Map(), reduced=matchMedia('(prefers-reduced-motion: reduce)');
const icon=(d)=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const grid=icon('<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>');
const rub=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(n/100)+' ₽';
const date=(s,weekday=false)=>new Date(s+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:weekday?'long':'short',...(weekday?{weekday:'long'}:{})});
window.mountFinHome=(root,api)=>{
 if(!root)return;
 const screen=root.closest('.fr-screen'),nav=screen.querySelector('.fr-bottom-nav');
 const {mode,plan,today,stats,edit,valid,format,rank,escape,begin,planned}=api;
 if(!states.has(mode))states.set(mode,{open:false,kind:'expense',value:''});
 const state=states.get(mode);
 const due=plan.due.filter(x=>x.remaining>0),incomes=plan.incomes.filter(x=>x.remaining>0);
 const events=[...due.map(x=>({...x,sign:'−'})),...incomes.map(x=>({...x,sign:'+'}))].sort((a,b)=>a.date.localeCompare(b.date));
 const unpaid=due.reduce((sum,x)=>sum+x.remaining,0);
 root.innerHTML=`<div class="frx-pad">
 <div class="frx-amount"><span class="frx-caption"></span><output aria-live="polite" aria-label="Сумма"></output></div>
 <div class="frx-keys" role="group" aria-label="Ввод суммы">${['1','2','3','4','5','6','7','8','9',',','0','backspace'].map(k=>'<button type="button" data-number="'+k+'" aria-label="'+(k==='backspace'?'Удалить цифру':k===','?'Запятая':k)+'">'+(k==='backspace'?icon('<path d="M3 12l6-8h11q2 0 2 2v12q0 2-2 2H9Z M12 9l6 6m0-6-6 6"/>'):k)+'</button>').join('')}</div>
 <div class="frx-picks"></div>
 <div class="frx-actions"><button class="frx-extra"></button><button class="frx-next" data-go="next">Далее</button></div>
 </div>
 <div class="frx-today">
 <div class="frx-date">${date(today,true)}</div>
 <div class="frx-total"><span>Расходы сегодня</span><strong>${rub(stats.expense)}</strong></div>
 <div class="frx-line"><span>Доходы сегодня</span><b>${rub(stats.income)}</b></div>
 <div class="frx-line"><span>К оплате до конца месяца</span><b>${rub(unpaid)}</b></div>
 <section class="frx-events"><h2>Ближайшие события</h2>${events.slice(0,3).map(x=>'<div class="frx-event"><div><b>'+escape(x.name)+'</b><small>'+(x.date<today?(x.sign==='−'?'Просрочено · ':'Ожидалось · '):x.date===today?'Сегодня · ':'')+date(x.date)+'</small></div><span>'+x.sign+' '+rub(x.remaining)+'</span></div>').join('')||'<p>До конца месяца нет запланированных платежей и поступлений.</p>'}</section>
 <button class="frx-write">＋ Записать</button></div>`;
 const dock=document.createElement('div');dock.className='frx-dock';
 dock.innerHTML=`<div class="frx-switch" role="group" aria-label="Тип операции"><i></i><button data-kind="expense">Расход</button><button data-kind="income">Доход</button></div><button class="frx-open" aria-label="Открыть обзор и разделы" aria-expanded="false">${grid}</button>`;
 screen.append(dock);
 const q=s=>screen.querySelector(s),pad=q('.frx-pad'),summary=q('.frx-today'),seg=q('.frx-switch'),out=pad.querySelector('output'),picks=q('.frx-picks'),extra=q('.frx-extra'),write=q('.frx-write'),opener=q('.frx-open');
 const animate=(el,frames,time=270)=>!reduced.matches&&el.animate(frames,{duration:time,easing:'cubic-bezier(.2,.8,.2,1)'});
 function display(){
 const ok=valid(state.value);
 out.textContent=state.value?format(state.value)+' ₽':'0 ₽';
 out.classList.toggle('frx-long',out.textContent.length>10);
 out.classList.toggle('frx-empty',!state.value);
 pad.querySelectorAll('[data-go]').forEach(b=>b.disabled=!ok);
 }
 function change(kind){
 state.kind=kind;
 const expense=kind==='expense';
 seg.style.setProperty('--p',expense?'0%':'100%');
 seg.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===kind));
 q('.frx-caption').textContent=expense?'Расход':'Доход';
 extra.hidden=!expense&&!(mode==='full'&&incomes.length);
 extra.textContent=expense?'Фото чека':incomes.length&&mode==='full'?'По плану':'Все категории';
 picks.innerHTML=rank(kind).slice(0,4).map(x=>'<button data-go="quick-category" data-ref="'+escape(x.id)+'">'+escape(x.name)+'</button>').join('');
 picks.scrollLeft=0;display();
 const fade=()=>{picks.classList.toggle('more-left',picks.scrollLeft>2);picks.classList.toggle('more-right',picks.scrollWidth-picks.clientWidth-picks.scrollLeft>2)};
 picks.onscroll=fade;requestAnimationFrame(fade);
 animate(picks,[{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'none'}],175)
 }
 function view(open,move=false){
 state.open=open;
 screen.dataset.record=open?'overview':'entry';
 pad.hidden=open;summary.hidden=!open;nav.inert=!open;dock.inert=open;
 opener.setAttribute('aria-expanded',String(open));
 if(!open)requestAnimationFrame(()=>picks.onscroll?.());
 if(!move)return;
 const shape='inset(0 0 0 calc(100% - '+nav.offsetHeight+'px) round 99px)',full='inset(0 0 0 0 round 99px)';
 nav.getAnimations().forEach(a=>a.cancel());
 animate(nav,open?[{clipPath:shape,opacity:.5},{clipPath:full,opacity:1}]:[{clipPath:full,visibility:'visible',opacity:1},{clipPath:shape,visibility:'visible',opacity:0}]);
 animate(open?summary:pad,[{opacity:0,transform:'translateY('+(open?-14:18)+'px)'},{opacity:1,transform:'none'}]);
 if(!open)animate(dock,[{opacity:0},{opacity:0,offset:.45},{opacity:1}],310);
 (open?write:opener).focus({preventScroll:true})
 }
 function proceed(action,id){
 if(action!=='receipt-start'&&!valid(state.value))return;
 const value=state.value;state.value='';
 begin(state.kind,value,action,id)
 }
 pad.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;e.stopPropagation();
 if(b.dataset.number){state.value=edit(state.value,b.dataset.number);display()}
 else if(b===extra){
 if(state.kind==='expense')proceed('receipt-start');
 else if(mode==='full'&&incomes.length){planned('income')}
 else if(valid(state.value))proceed('next');else begin('income','','amount')
 }else if(b.dataset.go)proceed(b.dataset.go,b.dataset.ref)
 });
 let start,ignore=0;
 seg.onpointerdown=e=>{if(e.isPrimary&&e.button===0){ignore=0;start=e.clientX}};
 seg.onpointermove=e=>{
 if(start==null||Math.abs(e.clientX-start)<5)return;
 seg.setPointerCapture(e.pointerId);
 const r=seg.getBoundingClientRect();seg.classList.add('frx-moving');
 seg.style.setProperty('--p',Math.max(0,Math.min(100,200*(e.clientX-r.left)/r.width-50))+'%')
 };
 seg.onpointerup=e=>{
 if(start!=null&&seg.classList.contains('frx-moving')){
 const r=seg.getBoundingClientRect();seg.classList.remove('frx-moving');ignore=performance.now()+300;
 change(e.clientX>r.left+r.width/2?'income':'expense')
 }start=null
 };
 seg.onpointercancel=()=>{start=null;seg.classList.remove('frx-moving');change(state.kind)};
 seg.onclick=e=>{if(e.target.dataset.kind&&(!e.detail||performance.now()>ignore))change(e.target.dataset.kind)};
 opener.onclick=()=>view(true,true);write.onclick=()=>view(false,true);
 let gesture;
 summary.onpointerdown=e=>{if(!e.target.closest('button')&&e.isPrimary){gesture=[e.clientX,e.clientY];summary.setPointerCapture(e.pointerId)}};
 summary.onpointercancel=()=>gesture=null;
 summary.onpointerup=e=>{if(gesture&&e.clientY-gesture[1]>70&&Math.abs(e.clientX-gesture[0])<45)view(false,true);gesture=null};
 change(state.kind);view(state.open);
 return kind=>{if(!state.open)change(kind)}
};
})();

}
}