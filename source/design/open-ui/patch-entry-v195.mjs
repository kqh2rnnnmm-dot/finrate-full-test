import assert from 'node:assert/strict';

function twice(text,before,after,label){assert.equal(text.split(before).length-1,2,'Expected two anchors: '+label);return text.split(before).join(after);}
function once(text,before,after,label){
 const first=text.indexOf(before);assert.notEqual(first,-1,'Missing v194 anchor: '+label);
 assert.equal(text.indexOf(before,first+before.length),-1,'Ambiguous v194 anchor: '+label);
 return text.slice(0,first)+after+text.slice(first+before.length);
}

// The original v194 remains byte-for-byte in v194/. This patch is applied only to the new active build.
export function patchEntry(js,css){
 const helper=`
// One compact confirmation, keeping the originating screen underneath. Never saves by itself.
window.frxConfirm=(screen,{title='Отменить ввод?',message='Введённые данные будут потеряны.',safe='Продолжить ввод',danger='Отменить ввод',onConfirm,hold=false})=>{
 if(!screen||screen.querySelector('dialog.frx-confirm[open]'))return;
 const opener=document.activeElement,d=document.createElement('dialog');d.className='frx-confirm';
 const id='frx-title-'+Math.random().toString(36).slice(2);d.setAttribute('aria-labelledby',id);
 const h=document.createElement('h2'),p=document.createElement('p'),keep=document.createElement('button'),discard=document.createElement('button');
 h.id=id;h.textContent=title;p.textContent=message;keep.type=discard.type='button';keep.textContent=safe;keep.autofocus=true;discard.textContent=danger;
 d.append(h,p,keep,discard);screen.append(d);let approved=false;
 d.onclose=()=>{d.remove();if(!approved&&opener?.isConnected)opener.focus({preventScroll:true})};
 let busy=false;d.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 keep.onclick=()=>{if(!busy)d.close()};discard.onclick=async()=>{if(busy)return;if(!hold){approved=true;d.close();d.remove();onConfirm?.();return}busy=true;keep.disabled=discard.disabled=true;d.setAttribute('aria-busy','true');try{await onConfirm?.();approved=true;if(d.isConnected){d.close();d.remove()}}catch(error){if(d.isConnected){p.textContent=error?.message||'Не удалось выполнить действие. Попробуйте ещё раз.';p.setAttribute('role','alert');keep.disabled=discard.disabled=false;d.removeAttribute('aria-busy')}}finally{busy=false}};
 d.showModal();keep.focus({preventScroll:true});
};
const menuBindings=new WeakMap();
function bindDraftMenu(screen,active,onCancel){
 const menu=document.getElementById('finrate')?.querySelector('.fr-persistent-menu');if(!menu)return;
 let binding=menuBindings.get(menu);
 if(!binding){
  const caption=document.createElement('span');caption.className='frx-menu-caption';caption.textContent='Отмена';caption.setAttribute('aria-hidden','true');menu.append(caption);
  binding={active:false,onCancel:null};menuBindings.set(menu,binding);
  menu.addEventListener('click',e=>{if(!binding.active)return;e.preventDefault();e.stopImmediatePropagation();binding.onCancel?.()},true);
 }
 binding.active=!!active;binding.onCancel=onCancel;screen.classList.toggle('frx-has-draft',!!active);
 menu.toggleAttribute('data-frx-cancel',!!active);
 if(active){menu.hidden=false;menu.inert=false;menu.setAttribute('aria-label','Отмена');menu.setAttribute('aria-expanded','false');}
 else menu.setAttribute('aria-label',menu.getAttribute('aria-expanded')==='true'?'Закрыть меню':'Открыть меню');
}
`;
 js=once(js,'window.mountFinHome=(screen,api)=>{',helper+'\nwindow.mountFinHome=(screen,api)=>{','shared modal/menu helper');
 js=once(js,' const {mode,ctx,nav:dispatch,detail,plan,edit,format,valid,rank,escape,begin,planned}=api;',' const {mode,ctx,draft,nav:dispatch,detail,plan,edit,format,valid,rank,escape,begin,planned}=api;','draft API');
 js=once(js,' if(!root){\n if(!nav)return;',' if(!root){\n bindDraftMenu(screen,!!draft,()=>window.frxConfirm(screen,{onConfirm:draft?.discard}));\n if(draft){const add=screen.querySelector(".fr-header .fr-category-new"),search=screen.querySelector(".fr-payment-actions-search");if(add&&search){search.classList.add("frx-search-actions");search.append(add)}}\n if(!nav)return;','apply cancel to category, date, account, review, note and receipt');
 const old=js.slice(js.indexOf(' const cancel=document.createElement(\'button\');'),js.indexOf(' let pos=0,items=[],drag=null,blocked=0,motion;'));
 assert.ok(old.includes('ctx.discard()'));js=once(js,old,` const cancelDraft=()=>window.frxConfirm(screen,{onConfirm:()=>{state.value='';state.parked=null;if(ctx)ctx.discard();else display()}});
`, 'single menu button');
 js=once(js,' const it=items[(pos+i+2*n)%n];\n return',' const it=items[pos+i];if(!it)return "";\n return','finite rail');
 js=once(js,' if(motion)motion.cancel();\n const w=picks.querySelector(\'button\')?.offsetWidth||0;\n const finish=()=>{pos=(pos+by+items.length)%items.length;motion=null;picks.style.removeProperty(\'--shift\');renderRail()};',' if(!items.length)return;if(motion)motion.cancel();\n const w=picks.querySelector(\'button\')?.offsetWidth||0;\n const target=Math.max(0,Math.min(items.length-1,pos+by));by=target-pos;\n const finish=()=>{pos=target;motion=null;picks.style.removeProperty(\'--shift\');renderRail()};','finite slide clamp');
 js=once(js,'if(items.length>1&&!motion&&e.isPrimary&&e.button===0)','if(valid(state.value)&&items.length>1&&!motion&&e.isPrimary&&e.button===0)','disable inactive rail drag');
 js=once(js,' drag.dx=Math.max(-w,Math.min(w,x));picks.style.setProperty(\'--shift\',drag.dx+\'px\')',' drag.dx=(pos===0&&x>0)||(pos===items.length-1&&x<0)?0:Math.max(-w,Math.min(w,x));picks.style.setProperty(\'--shift\',drag.dx+\'px\')','edge is a true endpoint');
 js=once(js,'if(!b||motion||(e.detail&&performance.now()<blocked))return;','if(!b||b.disabled||!valid(state.value)||motion||(e.detail&&performance.now()<blocked))return;','disable empty categories');
 js=once(js," cancel.disabled=!state.value&&!ctx;\n  const ok=valid(state.value);"," const active=!!state.value||!!ctx?.editing||!!ctx?.locked||!!ctx?.category;\n bindDraftMenu(screen,active,cancelDraft);\n const ok=valid(state.value);picks.toggleAttribute('data-inactive',!ok);",'menu-to-cancel state');
 js=once(js,' pad.querySelectorAll(\'[data-go],[data-step="0"]\').forEach(b=>b.disabled=!ok);',' pad.querySelectorAll(\'[data-go],[data-step]\').forEach(b=>b.disabled=!ok||b.hasAttribute("inert"));','disable inactive buttons');
 js=once(js," extra.hidden=!!ctx||expense||!mode.startsWith('full')||!incomes.length;\n extra.textContent='По плану';"," extra.hidden=!ctx?.editing&&(!!ctx||expense||!mode.startsWith('full')||!incomes.length);\n extra.textContent=ctx?.editing?'Не менять':'По плану';",'local amount edit exit');
 js=once(js," else if(b===extra){\n planned('income')\n }else if(b.dataset.go)"," else if(b===extra){\n if(ctx?.editing)window.frxConfirm(screen,{title:'Отменить изменение суммы?',message:'В карточке останется предыдущая сумма.',safe:'Продолжить',danger:'Не менять',onConfirm:()=>{state.value='';ctx.cancelEdit()}});else planned('income')\n }else if(b.dataset.go)",'cancel edit separately');
 // Integrate the current route's unsaved draft rather than reaching any saved operation's deletion handler.
 js=once(js,'function frxApi(doc,mode,begin,planned,nav,ctx,detail,demo){let today=Ut();return {mode:mode+(demo?"-demo":""),nav,ctx,detail,','function frxApi(doc,mode,begin,planned,nav,ctx,detail,demo,draft){let today=Ut();return {mode:mode+(demo?"-demo":""),nav,ctx,detail,draft,','shared API');
 js=once(js,'set:value=>{U=value},discard:()=>{Xn();Oe("home")},','set:value=>{U=value},discard:()=>or(),cancelEdit:()=>{U=R.amount;sn()},','full amount cancel');
 js=once(js,'set:value=>{W=value},discard:()=>{br();Ge("home")},','set:value=>{W=value},discard:()=>_n(),cancelEdit:()=>{W=M.amount;Xt()},','lite amount cancel');
 js=once(js,'}:null,w==="section"&&ut.page()==="summary",Sn))','}:null,w==="section"&&ut.page()==="summary",Sn,R&&(!M||F)&&["category","date","credit-date","account","review","receipt","note","category-new"].includes(w)?{discard:()=>or()}:null))','full recording route');
 js=once(js,'}:null,$==="section"&&st.page()==="summary",Sn))','}:null,$==="section"&&st.page()==="summary",Sn,M&&(!k||U)&&["category","date","credit-date","account","review","receipt","note","category-new"].includes($)?{discard:()=>_n()}:null))','lite recording route');
 // Section forms and monthly allocation use the same modal rather than pushing a discard route.
 js=twice(js,'z(p())?k("discard"):P()','z(p())?window.frxConfirm(e.querySelector(".fr-screen"),{title:"Выйти без сохранения?",message:"Изменения не будут сохранены.",safe:"Вернуться к редактированию",danger:"Выйти без сохранения",onConfirm:P}):P()','section form discard');
 js=twice(js,'z(a)?k("discard",{onDiscard:()=>ot(a,h)}):ot(a,h)','z(a)?window.frxConfirm(e.querySelector(".fr-screen"),{title:"Выйти без сохранения?",message:"Изменения не будут сохранены.",safe:"Вернуться к редактированию",danger:"Выйти без сохранения",onConfirm:()=>ot(a,h)}):ot(a,h)','distribution discard');
 // Preserve confirmation-specific stack semantics on success, but keep the real screen visible while confirming/saving.
 for(const errors of ['mg','Vg']){
  const before='let de=(n,s,a,y,A,f,{danger:h=!1,cancellable:g=!1}={})=>k("confirm",{title:n,message:s,submitLabel:a,action:y,fn:A,done:f,danger:h,cancellable:g}),re=';
  const at=js.indexOf(before);assert.notEqual(at,-1);
  const after='let de=(n,s,a,y,A,f,{danger:h=!1,cancellable:g=!1}={})=>n.startsWith("Отменить")?window.frxConfirm(e.querySelector(".fr-screen"),{title:n,message:s,safe:"Оставить без изменений",danger:a,hold:true,onConfirm:async()=>{if(m)return;m=!0;$();try{await Ra(y,A);m=!1;c.push({page:"confirm",scroll:0,error:""});(f||P)()}catch(err){m=!1;throw Error('+errors+'[err.code]||"Не удалось отменить. Попробуйте ещё раз.")}}}):k("confirm",{title:n,message:s,submitLabel:a,action:y,fn:A,done:f,danger:h,cancellable:g}),re=';
  js=js.slice(0,at)+after+js.slice(at+before.length);
 }
 // Existing unsaved-edit confirmation previously pushed a whole new screen; preserve its action and context.
 js=once(js,'function Ft(h){vt={from:w,onDiscard:h},Oe("unsaved")}','function Ft(h){return window.frxConfirm(t.firstElementChild,{title:"Выйти без сохранения?",message:"Изменения не будут сохранены.",safe:"Вернуться к редактированию",danger:"Выйти без сохранения",onConfirm:h})}','full unsaved overlay');
 js=once(js,'function gn(g){zt={from:$,onDiscard:g},Ge("unsaved")}','function gn(g){return window.frxConfirm(t.firstElementChild,{title:"Выйти без сохранения?",message:"Изменения не будут сохранены.",safe:"Вернуться к редактированию",danger:"Выйти без сохранения",onConfirm:g})}','lite unsaved overlay');
 js=once(js,'case"cancel":return et="",Oe("cancel");case"cancel-confirm":return void xr()','case"cancel":{if(!M)return;let remaining=An().balances[M.accountId]-M.amount,message=M.accountId===null?"Операция перестанет учитываться в сводке.":M.kind==="income"&&!M.pending&&remaining<0?"После отмены остаток станет отрицательным: "+Ye(remaining)+".":"Остаток на счёте изменится.";return window.frxConfirm(t.firstElementChild,{title:"Отменить операцию?",message,safe:"Оставить операцию",danger:"Отменить операцию",onConfirm:()=>xr()})}case"cancel-confirm":return void xr()','full already-saved cancel overlay');
 js=once(js,'case"cancel":return Ee="",Ge("cancel");case"cancel-confirm":return void Nt()','case"cancel":{if(!k)return;let remaining=An().balances[k.accountId]-k.amount,message=k.accountId===null?"Операция перестанет учитываться в сводке.":k.kind==="income"&&!k.pending&&remaining<0?"После отмены остаток станет отрицательным: "+ft(remaining)+".":"Остаток на счёте изменится.";return window.frxConfirm(t.firstElementChild,{title:"Отменить операцию?",message,safe:"Оставить операцию",danger:"Отменить операцию",onConfirm:()=>Nt()})}case"cancel-confirm":return void Nt()','lite already-saved cancel overlay');
 css+=`\n/* review.195 — finite category choice and shared Menu/Cancel. */
#finrate .fr-app .fr-persistent-menu{width:48px!important;max-width:112px;overflow:hidden;transition:width .28s cubic-bezier(.24,.64,.28,1),border-radius .28s ease;}
#finrate .fr-app .fr-persistent-menu .frx-menu-caption{position:absolute;white-space:nowrap;opacity:0;transform:translateX(7px);font-size:15px;font-weight:650;pointer-events:none;transition:opacity .14s ease,transform .24s ease;}
#finrate .fr-app .fr-persistent-menu[data-frx-cancel]{display:grid!important;width:104px!important;border-radius:32px;box-shadow:inset 0 0 0 1px var(--line),0 3px 12px var(--palette-19);}
#finrate .fr-app .fr-persistent-menu[data-frx-cancel] .fr-menu-bars{opacity:0;}
#finrate .fr-app .fr-persistent-menu[data-frx-cancel] .frx-menu-caption{opacity:1;transform:none;transition-delay:.10s;}
#finrate .fr-screen[data-screen=amount]>.fr-persistent-menu:not([hidden]){display:grid;}
#finrate .frx-has-draft:not([data-core=home])>.fr-header{padding-right:132px!important;}
#finrate .frx-has-draft:not([data-core=home])>.fr-header .fr-title{font-size:clamp(16px,4.5vw,21px);white-space:normal;}
#finrate .frx-search-actions{display:flex!important;align-items:center;gap:8px;}
#finrate .frx-search-actions input{min-width:0;flex:1;}
#finrate .frx-search-actions .fr-category-new{position:static!important;flex:0 0 44px;min-height:44px;}
#finrate .frx-picks{background:var(--soft);box-shadow:inset 0 0 0 1px var(--line);}
#finrate .frx-picks::before{background:var(--panel);box-shadow:inset 0 0 0 1px var(--line),0 2px 7px var(--palette-19);}
#finrate .frx-picks[data-inactive]{opacity:.6;}
#finrate .frx-picks[data-inactive] button{pointer-events:none;}
#finrate .frx-picks:not([data-inactive]) button[data-step="0"]{color:var(--palette-12);}
#finrate .frx-actions .frx-next:enabled{box-shadow:inset 0 0 0 1px var(--line),0 2px 7px var(--palette-19);}
#finrate .fr-category-tile-head{box-shadow:inset 0 0 0 1px var(--line);}
#finrate .fr-category-tile-head:has(.fr-tile-choice[aria-pressed=true]){box-shadow:inset 0 0 0 1px var(--palette-12);}
#finrate .frx-confirm{box-shadow:0 15px 45px #14233735;}
#finrate .frx-confirm button:last-child{background:var(--danger-bg,#f8e9ed);color:var(--danger,#a43e47);}
:root[data-theme-choice=dark] #finrate .frx-confirm button:last-child{background:#3c2931;color:#f3a7b1;}
@media(prefers-reduced-motion:reduce){#finrate .fr-app .fr-persistent-menu,#finrate .frx-menu-caption{transition:none!important}}
`;
 return {js,css};
}
