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
