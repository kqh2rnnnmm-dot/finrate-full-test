export function switchMode(lite){
 try{
  localStorage.setItem('finrate-view-v1',lite?'lite':'full');
  location.reload();
 }catch{alert('Не удалось сохранить режим на устройстве.')}
}
export function modeControl(lite){
 if(document.documentElement.hasAttribute('data-full-only'))return '';
 return '<div class="fr-mode" role="group" aria-label="Режим приложения">'+['Полный','Облегчённый'].map((name,i)=>
 '<button type="button" data-action="switch-mode" aria-pressed="'+(!!i===lite)+'" '+(!!i===lite?'disabled':'')+'>'+name+'</button>').join('')+'</div>';
}
export function showTip(dialog,trigger,place,fly){
 if(!dialog||dialog.open)return;
 dialog.classList.add('fu-help-dialog','fr-guidance','fr-tip');
 const position=()=>place(dialog,trigger);
 const close=()=>{if(!dialog.dataset.helpFlight&&!fly(dialog,trigger,false))dialog.close()};
 dialog.onclick=e=>{if(e.target===dialog||e.target.closest('[data-tip-ok]'))close()};
 dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.onclose=()=>{
  window.removeEventListener('resize',position);
  trigger.focus({preventScroll:true});
 };
 dialog.showModal();
 position();
 window.addEventListener('resize',position);
 fly(dialog,trigger,true);
}
