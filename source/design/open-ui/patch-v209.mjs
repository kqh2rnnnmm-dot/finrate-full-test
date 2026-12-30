import assert from 'node:assert/strict';
function hold209(el,open){
 if(el.bound209)return;el.bound209=true;
 let timer,x,y,held=false;
 const stop=()=>clearTimeout(timer);
 const allowed=()=>el.isConnected&&!el.disabled&&!el.hasAttribute('data-frx-cancel')&&!document.querySelector('dialog[open]');
 el.setAttribute('aria-haspopup','dialog');
 el.onpointerdown=e=>{
  stop();held=false;if(!allowed()||!e.isPrimary||e.button)return;
  x=e.clientX;y=e.clientY;
  timer=setTimeout(()=>{if(allowed()){held=true;open()}},340)
 };
 el.onpointermove=e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>=5)stop()};
 el.onpointerup=el.onpointercancel=el.onpointerleave=stop;
 el.addEventListener('click',e=>{if(held&&e.detail){held=false;e.stopImmediatePropagation();e.preventDefault()}},true);
 el.oncontextmenu=e=>{if(e.pointerType==='touch'||held)e.preventDefault();else if(allowed()){stop();e.preventDefault();open()}};
 el.onkeydown=e=>{if(allowed()&&(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'||e.key==='ArrowUp')){e.preventDefault();open()}}
}
function choose209(el,run){
 if(!el||matchMedia('(prefers-reduced-motion:reduce)').matches)return run();
 if(document.querySelector('.chosen209'))return;
 const mark=document.createElement('span');
 mark.className='tick209';mark.setAttribute('aria-hidden','true');
 mark.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></svg>';
 el.classList.add('chosen209');el.append(mark);
 setTimeout(()=>{mark.remove();el.classList.remove('chosen209');if(el.isConnected)run()},190)
}
function popup209(source,rail,title,entries,saved={},hint=''){
 const host=source?.closest('.fr-screen')||document.querySelector('#finrate .fr-screen');
 if(!host||!source?.isConnected||document.querySelector('dialog[open]'))return;
 const previous=source.getAttribute('aria-expanded'),dialog=document.createElement('dialog');
 dialog.className='income205 quick208';dialog.setAttribute('aria-label',title);
 const label=document.createElement('strong');label.textContent=title;dialog.append(label);
 const note=document.createElement('p');if(hint){note.textContent=hint;dialog.append(note)}
 let closing=false,flight,busy=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const rect=rail.getBoundingClientRect(),b=source.getBoundingClientRect(),top=rect.top<innerHeight-rect.bottom;
 const curve=curve208().map(f=>top?{...f,transform:f.transform.replace(/translateY\(([-.\d]+)/,(_,n)=>'translateY('+(-n))}:f);
 function close(run){
  if(closing)return;
  closing=true;
  const scroll=dialog.scrollTop;
  function finish(){
   dialog.close();dialog.remove();
   if(previous==null)source.removeAttribute('aria-expanded');else source.setAttribute('aria-expanded',previous);
   if(source.isConnected){source.focus({preventScroll:true});run?.({scroll})}
  }
  if(reduced)return finish();
  if(flight.playState==='running'){flight.reverse();flight.finished.then(finish,finish)}
  else dialog.animate(curve,{direction:'reverse',duration:150,fill:'forwards'}).finished.then(finish,finish)
 }
 for(const [name,run,opt={}] of entries){
  const item=document.createElement('button');item.type='button';
  const text=document.createElement('span');text.textContent=name;item.append(text);
  if(opt.pick)item.classList.add('pick209');
  if(opt.date){const date=document.createElement('small');date.textContent=opt.date;text.append(date)}
  if(opt.sum){const sum=document.createElement('b');sum.textContent=opt.sum;item.append(sum)}
  item.disabled=!!opt.disabled;
  if(opt.selected){item.setAttribute('aria-pressed','true');item.title='Выйти из демо';item.append('✓')}
  item.onclick=ev=>{
   ev.stopPropagation();if(busy||closing)return;
   if(opt.error){note.textContent=opt.error;dialog.scrollTop=0;return}
   busy=true;if(opt.pick)choose209(item,()=>close(run));else close(run)
  };dialog.append(item)
 }
 dialog.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
 host.append(dialog);
 dialog.style.bottom=top?'auto':innerHeight-rect.top+10+'px';
 dialog.style.top=top?rect.bottom+10+'px':'auto';
 dialog.style.maxHeight=Math.max(100,(top?innerHeight-rect.bottom:rect.top)-32)+'px';
 dialog.showModal();dialog.scrollTop=saved.scroll||0;
 source.setAttribute('aria-expanded','true');
 dialog.style.transformOrigin=(b.left+b.width/2-dialog.getBoundingClientRect().left)+'px '+(top?'top':'bottom');
 if(!reduced)flight=dialog.animate(curve,{duration:200});
 dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.onpointerdown=e=>{
  e.stopPropagation();
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){e.preventDefault();close()}
 }
}
function toast209(root,demo){
 try{
  const key='toast209',flag=sessionStorage.getItem(key);
  if((!flag&&!demo)||flag===(demo?'seen':'done'))return;
  sessionStorage.setItem(key,demo?'seen':'done')
 }catch{if(!demo)return}
 const box=document.createElement('div');box.className='toast209';box.setAttribute('role','status');
 box.textContent=demo?'Демо · Вымышленные данные':'Деморежим выключен';root.append(box);
 const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let timer,y,dy=0;
 const hide=()=>{clearTimeout(timer);if(reduce)return box.remove();
 box.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(-190%)'}],{duration:200,easing:'ease-in'}).finished.then(()=>box.remove())};
 function settle(){
  if(!reduce)box.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(5px)'},{transform:'translateY(-2px)'},{transform:'none'}],{duration:300,easing:'ease-out'});
  box.style.transform='';dy=0;timer=setTimeout(hide,1900)
 }
 dy=-160;settle();
 box.onpointerdown=e=>{clearTimeout(timer);box.setPointerCapture(e.pointerId);y=e.clientY};
 box.onpointermove=e=>{if(y!=null){dy=Math.min(0,e.clientY-y);box.style.transform='translateY('+dy+'px)'}};
 box.onpointerup=box.onpointercancel=()=>{y=null;dy<-18?hide():settle()}
}
export function refine209({js,css}){
 function sub(a,b){assert.equal(js.split(a).length,2,a);js=js.replace(a,()=>b)}
 function last(a,b){const i=js.lastIndexOf(a);assert.ok(i>=0,a);js=js.slice(0,i)+b+js.slice(i+a.length)}
 function span(a,b,s){const i=js.indexOf(a),j=js.indexOf(b,i);assert.ok(i>0&&j>i,a);js=js.slice(0,i)+s+js.slice(j)}
 span('function popup208(','function elastic200(',[hold209,choose209,popup209,toast209].join('\n')+'\n');
 sub('setup197(){install208();','setup197(){');
 sub('shortcuts208(e,t);','');
 span("const pressed=M.target.closest('button');",'c.contains(M.target)&&(O(I.from.center)','');
 span('const show=teaching=>{',"button.setAttribute('aria-haspopup','dialog');",`
 const show=(teaching,saved)=>{
  if(!screen.isConnected||!button.offsetWidth)return;
  const amount=state.value?Math.round(Number(state.value.replace(',','.'))*100):0;
  popup209(button,seg,income?'Запланированные доходы':'Обязательные платежи',
   [...rows].sort((a,b)=>a.date.localeCompare(b.date)).map(row=>[row.name,
    snap=>choose(row,amount||row.remaining,snap),{
     date:new Date(row.date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'}),
     sum:money(row.remaining),pick:true,
     error:state.value&&(!valid(state.value)||amount>row.remaining)?'Введите сумму от 0,01 ₽ до '+money(row.remaining)+'.':''
    }]),saved,teaching?'Удерживайте «Доход», чтобы открыть этот список.':income?'К получению в этом месяце':'Просроченные и на ближайшие 30 дней');
  if(income)seen()
 };
 button.restore209=saved=>show(false,saved);
 `);
 sub("(row,amount)=>{\n    state.value='';planned(type,row,amount)",`(row,amount,snap)=>{
    const value=state.value;state.value='';planned(type,row,amount,()=>{state.value=value;return ()=>document.querySelector('#finrate [data-kind='+type+']')?.restore209?.(snap)})`);
 sub('function Vt(g,row,amount){','function Vt(g,row,amount,resume){if(row&&$==="home")after209=back=>back?resume():null;');
 last('c.length?t():r()}function z','c.length?t():r(true)}function z');
 sub('exit:()=>{Ge(Bt),Oe()&&(Oe().scrollTop=an)}','exit:back=>{const resume=after209?.(back);after209=null;quiet209=!!resume;Ge(Bt);quiet209=false;if(Oe())Oe().scrollTop=an;resume?.()}');
 sub('rank:kind=>rd(doc,kind)','rank:kind=>rd(doc,kind).filter(x=>!x.deletedAt)');
 sub("display()\n }\n function slide(by,from=0){",`
 const showQuick=(id,saved)=>{
  const index=items.findIndex(it=>it.id===id);
  if(index<0||!valid(state.value))return;
  drag=null;blocked=performance.now()+300;
  const open=()=>{
   if(!picks.isConnected||pos!==index||!valid(state.value))return;
   const all=rank(state.kind),it=items[index],root=all.find(c=>c.id===it.parentId)||it;
   const act=(action,cat)=>snap=>dispatch('manage209',{action,cat,id,snap});
   const rows=all.filter(c=>c.parentId===root.id);
   const select=cat=>snap=>{dispatch('remember209',{id,snap});proceed('quick-category',cat.id)};
   popup209(picks.children[index],picks,root.name,[
    [rows.length?'Без подкатегории':'Выбрать категорию',select(root),{pick:true}],
    ...rows.map(c=>[c.name,select(c),{pick:true}]),
    ['Создать подкатегорию',act('subcategory-new',root)],
    ['Переименовать',act('category-rename',it)],
    ['Управление категорией',act('details',it)]
   ],saved)
  };
  if(index!==pos){slide(index-pos,0,150);if(!reduced.matches)return setTimeout(open,155)}
  open()
 };
 picks.restore209=showQuick;
 [...picks.children].forEach((b,i)=>hold209(b,()=>showQuick(items[i].id)));
 display()
 }
 function slide(by,from=0,duration=315){`);
 sub("duration:315,easing:'cubic-bezier(.22,.74,.23,1)'","duration,easing:'cubic-bezier(.22,.74,.23,1)'");
 sub("else if(valid(state.value))proceed('quick-category',items[pos].id)","else if(valid(state.value))choose209(b,()=>proceed('quick-category',items[pos].id))");
 sub('category:M.categoryId,quick:Cr()','category:quick209?.id||M.categoryId,quick:Cr()');
 sub('case"review":if(bn){let g=bn,b=()=>{br(),k=g.item',`case"review":if(quick209&&quick209.draft===M&&!k){W=M.amount;Ge("amount");restoreQuick209(quick209);quick209=null;return}if(bn){let g=bn,b=()=>{br(),k=g.item`);
 sub('function sn(g){M.categoryId=g,','function sn(g){if(quick209&&!quick209.draft)quick209.draft=M;else quick209=null;M.categoryId=g,');
 sub('function fa(g,b){if(!vt){',`function fa(g,b){if(!vt){
 if(g==='prefs209')return settings209(false);
 if(g==='remember209'){quick209=b;return}
 if(g==='manage209'){
  Bt=$;an=0;after209=()=>()=>restoreQuick209(b);
  const cat=b.cat;
  if(b.action==='details')return st.open('category',{id:cat.parentId||cat.id,childId:cat.parentId?cat.id:''});
  return st.action(b.action,cat.id)
 }
 `);
 sub('${Qe("forward")}</button>`).join("")}</section>`:`<details class="fr-menu-accordion"','${Qe("forward")}</button>`).join("")}<button type="button" class="fr-section-nav" data-action="prefs209" aria-haspopup="dialog"><span class="fr-press-label">Настройки и помощь</span>${Qe("forward")}</button></section>`:`<details class="fr-menu-accordion"');
 sub('</nav>${settings197(i)}','</nav>');
 sub('let ut=new Set(["summary","accounts"',`
 let after209,quick209,prefsBack209;
 function restoreQuick209(b){t.querySelector('.frx-picks')?.restore209?.(b.id,b.snap)}
 function settings209(fast,saved){
  const src=fast?r:t.querySelector('[data-action=prefs209]');
  const list=[...Qb[1][1]];
  if(Sn)list.push(['Показать подсказки заново','replay-guidance']);
  popup209(src,src,'Настройки и помощь',list.map(([label,id])=>[label,snap=>{
   if(id==='demo-enter')return c(!Sn);
   if(id==='app-update'){
    const tmp=document.createElement('button');tmp.dataset.action=id;tmp.hidden=true;e.append(tmp);tmp.click();tmp.remove();return
   }
   if(id==='replay-guidance')return fa(id);
   const screen=$,scroll=Oe()?.scrollTop||0,oldBt=Bt,oldAn=an;
   const resume=()=>{
    if(Oe())Oe().scrollTop=scroll;
    settings209(fast,snap)
   };
   if(id==='data-management'){
    const restore=st.suspendNavigation(),oldAfter=after209;
    Bt=screen;an=scroll;
    after209=()=>{restore();return ()=>{Bt=oldBt;an=oldAn;after209=oldAfter;resume()}};
    return st.open(id)
   }
   prefsBack209=()=>{prefsBack209=null;quiet209=true;Ge(screen);quiet209=false;resume()};fa(id)
  },{selected:Sn&&id==='demo-enter'}]))
 }
 hold209(r,()=>settings209(true));
 I(t,'input',ev=>{if($==='section'&&ev.target.matches('[data-section-search]'))bindCats209()});
 function backPrefs209(){if(prefsBack209)return prefsBack209();Ge('menu')}
 let ut=new Set(["summary","accounts"`);
 last('case"system-settings":return Ge("menu");','case"system-settings":return backPrefs209();');
 last('case"help":return Ge("menu");','case"help":return backPrefs209();');
 sub('vc("",!1,t.firstElementChild,()=>Ge("menu"),Dr)','vc("",!1,t.firstElementChild,backPrefs209,Dr)');
 span('Sn&&(Ya.classList.add("fr-demo-mode")',';var oh=document','Ya.toggleAttribute("data-demo209",Sn)');
 sub('function ih(e){let t=new URL','function ih(e){try{sessionStorage.setItem("toast209",e?"on":"off")}catch{}let t=new URL');
 sub('ah(Ya,e=>kc.requestExit(e))','ah(Ya,e=>kc.requestExit(e)),toast209(Ya,Sn)');
 last('if(_.category)return vn=_.category,sn(_.category);','if(_.category)return choose209(N,()=>{vn=_.category;sn(_.category)});');
 last('if(_.sectionAction)return st.action(_.sectionAction,_.id);if(_.action)return fa(_.action,_.id);',`if(_.sectionAction){
 const run=()=>st.action(_.sectionAction,_.id);
 return /^(category|(?:form-account|form-category|receipt-account)-select|(?:account-primary|category-parent|category-type|form-subcategory|income-direct|income-due|income-link-source|income-link-target|transfer)-pick)$/.test(_.sectionAction)?choose209(N,run):run()
 }if(_.action)return ['plan-payment','plan-income','open-card'].includes(_.action)?choose209(N,()=>fa(_.action,_.id)):fa(_.action,_.id);`);
 last('Pt().shortfall?Tt():Ft(H)','Pt().shortfall?Tt():choose209(N,()=>Ft(H))');
 span('function Cn(g){let b,x=!1,D=_=>_.target.closest("[data-category]")','function Qn(g)',`
 function Cn(g){
  for(const el of g.querySelectorAll('[data-category]'))hold209(el,el.open209=()=>{
   const cat=Ke().categories.find(x=>x.id===el.dataset.category);if(!cat)return;
   const step=action=>()=>{catBack209=cat.id;fn(el);t.querySelector('[data-category-step='+action+']')?.click()};
   popup209(el,el,cat.name,[['Переименовать',step('rename')],['Сделать подкатегорией',step('nest')]])
  })
 }`);
 sub('function Tn(){let g,b=!1;if($==="home"', 'function Tn(){if(quiet209||prefsBack209||quick209?.draft===M&&M||after209)return;let g,b=!1;if($==="home"');
 last('case"category-new":return re.name.trim()&&re.name!==re.initial?gn(()=>Ge("category")):Ge("category")','case"category-new":return re.name.trim()&&re.name!==re.initial?gn(backCat209):backCat209()');
 last('ne&&Ge("category"),Ln("category",b)','ne&&Ge("category"),Ln("category",b),!ne&&catBack209&&backCat209()');
 sub('function Ge(g){$==="category"',`let quiet209=false,catBack209;
 function backCat209(){const id=catBack209;catBack209=null;quiet209=!!id;Ge("category");quiet209=false;
 if(id)t.querySelector('[data-category="'+CSS.escape(id)+'"]')?.open209?.()}
 function Ge(g){$==="category"`);
 sub('st.restoreScroll(),$==="menu"',`st.restoreScroll(),$==="section"&&bindCats209(),$==="menu"`);
 sub('function fa(g,b){if(!vt){',`let pendingCat209;
 function bindCats209(){
  for(const el of t.querySelectorAll('[data-section-action=category]')){
   const id=el.dataset.id,cat=Ke().categories.find(x=>x.id===id);
   if(!cat)continue;
   const next=action=>snap=>{pendingCat209={id,snap};st.action(action,id)};
   const open=snap=>popup209(el,el,cat.name,[
    ...(!cat.parentId?[['Создать подкатегорию',next('subcategory-new')]]:[]),
    ['Переименовать',next('category-rename')]
   ],snap);
   hold209(el,()=>open());
   if(pendingCat209?.id===id){const snap=pendingCat209.snap;pendingCat209=null;open(snap)}
  }
 }
 function fa(g,b){if(!vt){`);
 // Associate returns with the exact child that was pushed, never with a route name.
 sub('function Zg(e,{redraw:t,exit:r,startOperation:o,openOperation:i,help:u}){',`function Zg(e,{redraw:t,exit:r,startOperation:o,openOperation:i,help:u}){
 const returns209=new WeakMap;
 function fromSheet209(owner,reopen){
  setTimeout(()=>{
   const index=c.indexOf(owner),child=c[index+1];
   if(index!==-1&&child)returns209.set(child,()=>{if(p()===owner&&!e.querySelector('dialog[open]'))reopen()})
  })
 }
 `);
 last('function P(){let n=c.pop();if(n?.download','function P(back=false){let n=c.pop();if(n?.download');
 last('c.length?t():r(true)}function z','if(c.length){t();if(back===true)returns209.get(n)?.()}else r(back===true)}function z');
 last('onConfirm:P}):P()}}function W(n,','onConfirm:()=>P(true)}):P(true)}}function W(n,');
 last('g&&(f.dataset.drillDown="true",f.close())',`g&&(()=>{
  const owner=p(),offset=f.scrollTop,inside=f.querySelector('.fu-sheet-inner').scrollTop;
  if(owner&&!A)fromSheet209(owner,()=>{
   const trigger=typeof a==='string'?a:a?.dataset?.sectionAction?E(a.dataset.sectionAction,a.dataset.id||''):null;
   Nt(n,{label:s,trigger,edge:y});
   const next=e.querySelector('dialog.fu-action-sheet[open]');
   if(next){next.scrollTop=offset;next.querySelector('.fu-sheet-inner').scrollTop=inside}
  });
  f.dataset.drillDown="true";f.close()
 })()`);
 span('function Zn(n,{id:s,trigger:a})','function la(n){if(!n.selected',`function Zn(n,{id:s,trigger:a},saved){
 const key=a.dataset.sectionAction,id=a.dataset.id||'';
 const act=name=>snap=>{
  fromSheet209(n,()=>{const el=E(key,id);if(el)Zn(n,{id:s,trigger:el},snap)});
  hn(name,s||'')
 };
 popup209(a,a,s?'Действия с платежом':'Выбранные платежи',s?
 [['Выбрать несколько',act('batch-start')]]:
 [['Оплатить выбранные',act('batch'),{disabled:!n.selected.length}],...(n.selected.length===1?[['Изменить выбранный платёж',act('batch-edit')]]:[])],saved)
 }`);
 last('trigger:a})},480)','trigger:a})},340)');
 last('hc(Ke(),M.kind,vn,ee,nn,"operation",Jn(),ur)),b.hasAttribute','hc(Ke(),M.kind,vn,ee,nn,"operation",Jn(),ur),Cn(t.firstElementChild)),b.hasAttribute');
 last('if(_.parent)return re.parentId=_.parent,Tt(),t.querySelector("[data-name]")?.focus({preventScroll:!0});','if(_.parent)return choose209(N,()=>{re.parentId=_.parent;Tt();t.querySelector("[data-name]")?.focus({preventScroll:!0})});');
 css=css.replace(/#finrate \.fr-screen:has\(\.income205\[open\]\)[^}]+}/,'');
 css+=`
 #finrate[data-demo209] .fr-persistent-menu:not([data-frx-cancel]){background:#125fac!important;color:white!important}
 #finrate .toast209{position:fixed;z-index:99999;inset:calc(env(safe-area-inset-top,0px) + 8px) 0 auto;margin:auto;width:max-content;max-width:90%;padding:12px 18px;background:#185ca6;color:white;font-size:15px;font-weight:600;border-radius:32px;touch-action:none;user-select:none;box-shadow:0 5px 20px #0002}
 #finrate .quick208 button[aria-pressed=true]{color:var(--palette-12);background:var(--palette-11);padding-inline:12px;border-radius:18px;border-color:transparent;font-weight:700}
 #finrate .quick208 button[aria-pressed=true]+button{border-top-color:transparent}
 #finrate .quick208 button:disabled{opacity:.55}
 #finrate [aria-haspopup=dialog]{-webkit-touch-callout:none;user-select:none}
 #finrate .chosen209{isolation:isolate;color:var(--palette-12)!important}
 #finrate .chosen209:not([data-step]){position:relative}
 #finrate .chosen209::after{content:'';inset:0;position:absolute;background:currentColor;opacity:.08;border-radius:inherit;pointer-events:none}
 #finrate .chosen209 .tick209{display:grid!important;place-items:center;position:absolute;right:6px;top:50%;transform:translateY(-50%);z-index:2;width:28px;height:28px;border-radius:50%;color:white;background:#1764c5;pointer-events:none;animation:grow209 .16s ease-out}
 #finrate .tick209 path{stroke-dasharray:1;animation:draw209 .15s ease-out}
 #finrate .income205 button.pick209{padding-right:36px}
 @keyframes draw209{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
 @keyframes grow209{from{transform:translateY(-50%) scale(.52);opacity:.3}80%{transform:translateY(-50%) scale(1.07)}}
 `;
 return {js,css}
}
