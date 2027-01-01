import assert from 'node:assert/strict';
function subPopup213(source,rail,root,rows,select,act,saved){
 popup209(source,rail,root.name,[
  [rows.length?'Без подкатегории':'Выбрать категорию',select(root),{pick:true}],
  ...rows.map(c=>[c.name,select(c),{pick:true}]),
  ['+ Добавить подкатегорию',act('subcategory-new',root),{add213:true}],
  ['•••',act('details',root),{more213:true}]
 ],saved)
}
function settings213(root,rows){
 const row=c=>`<button type="button" class="fr-section-nav" data-section-action="category-rename" data-id="${V(c.id)}"><span class="fr-press-label">${V(c.name)}</span>${Qe('forward')}</button>`;
 return bt('Настройки категории',`<div class="settings213">
 <div class="label213">Название категории</div>${row(root)}
 <div class="label213">Подкатегории</div>${rows.map(row).join('')}
 <button type="button" class="add213" data-section-action="subcategory-new" data-id="${Y(root.id)}">+ Добавить подкатегорию</button></div>`)
}
export function refine213({js,css}){
 function last(a,b){const i=js.lastIndexOf(a);assert.ok(i>=0,a);js=js.slice(0,i)+b+js.slice(i+a.length)}
 function span(a,b,s){const i=js.lastIndexOf(a),j=js.indexOf(b,i);assert.ok(i>=0&&j>i,a);js=js.slice(0,i)+s+js.slice(j)}
 last("function Xt(n,s){let a=Tr(n.id);",settings213+"\nfunction Xt(n,s){let a=Tr(n.id);");
 last('function popup209(',subPopup213+'\nfunction popup209(');
 last("if(opt.pick)item.classList.add('pick209');",`
  if(opt.pick)item.classList.add('pick209');
  if(opt.add213)item.classList.add('add213');
  if(opt.more213){
   dialog.classList.add('sub213');item.classList.add('more213');
   item.setAttribute('aria-label','Настройки категории')
  }`);
 last('const rows=all.filter(c=>c.parentId===root.id);','const rows=all.filter(c=>c.parentId===root.id).sort((a,b)=>a.name.localeCompare(b.name,"ru"));');
 span('popup209(picks.children[index]','  };',"subPopup213(picks.children[index],picks,root,rows,select,act,saved)\n");
 last("Bt=$;an=0;after209=()=>()=>restoreQuick209(b);",`Bt=$;an=0;after209=()=>()=>b.picker?restorePicker213(b):restoreQuick209(b);`);
 last("if(b.action==='details')return st.open('category',{id:cat.parentId||cat.id,childId:cat.parentId?cat.id:''});","if(b.action==='details')return st.open('category',{id:cat.id,settings213:true});");
 last('function Xt(n,s){let a=Tr(n.id);',`function Xt(n,s){let a=Tr(n.id);
 if(a&&n.settings213)return settings213(a,s.categories.filter(c=>c.parentId===a.id&&!c.archived&&!c.deletedAt&&!c.mergedInto).sort((x,y)=>x.name.localeCompare(y.name,'ru')));`);
 span('function Cn(g){','function Qn(g)',`
 function restorePicker213(b){
  const box=t.querySelector('[data-category-results]');
  if(!box)return;
  box.scrollTop=b.scroll;
  const find=id=>box.querySelector('[data-category="'+CSS.escape(id)+'"]');
  (find(b.id)||find(b.root))?.open209?.(b.snap)
 }
 function Cn(g){
  for(const el of g.querySelectorAll('[data-category]'))hold209(el,el.open209=saved=>{
   const all=Ke().categories.filter(c=>!c.archived&&!c.deletedAt&&!c.mergedInto);
   const cat=all.find(x=>x.id===el.dataset.category);if(!cat)return;
   const root=all.find(x=>x.id===cat.parentId)||cat;
   const rows=all.filter(c=>c.parentId===root.id).sort((a,b)=>a.name.localeCompare(b.name,"ru"));
   const state=snap=>({id:cat.id,root:root.id,picker:true,snap,scroll:t.querySelector('[data-category-results]').scrollTop});
   const act=(action,c)=>snap=>fa('manage209',{...state(snap),action,cat:c});
   const select=c=>snap=>{if(!U&&!k&&on())quick209=state(snap);vn=c.id;sn(c.id)};
   subPopup213(el,el,root,rows,select,act,saved)
  })
 }`);
 last('W=M.amount;Ge("amount");restoreQuick209(quick209);quick209=null;',`W=M.amount;if(quick209.picker){Ge('category');restorePicker213(quick209)}else{Ge("amount");restoreQuick209(quick209)}quick209=null;`);
 css+=`
 #finrate .sub213 strong{padding-right:46px;min-height:24px;overflow-wrap:break-word}
 #finrate .sub213 button.more213{position:absolute;right:10px;top:8px;width:48px;height:48px;border:0;justify-content:center;letter-spacing:2px;color:var(--palette-12)}
 #finrate .sub213 button.add213,#finrate .settings213 .add213{font-weight:600;color:var(--palette-12);margin-top:6px;min-height:48px}
 #finrate .settings213{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--fr-block-gap,12px);padding-bottom:32px}
 #finrate .settings213 .label213{color:var(--dim);font-size:14px;font-weight:600;margin:0 12px -5px}
 #finrate .settings213 .label213:not(:first-child){margin-top:10px}
 #finrate .settings213 .fr-section-nav{width:100%;display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0;min-height:58px;padding:14px 16px;border-radius:20px;background:var(--panel);color:var(--ink);text-align:left;font-size:17px;font-weight:550}
 #finrate .settings213 .fr-section-nav svg{margin-left:auto;flex:none;width:20px;height:20px;color:var(--dim)}
 #finrate .settings213 .fr-section-nav span{min-width:0;overflow-wrap:break-word}
 #finrate .settings213 .add213{border:0;background:none;box-shadow:none;text-align:left;padding:0 12px;font:inherit;font-size:16px}
 `;
 return {js,css}
}
