import assert from 'node:assert/strict';
export function refine215(patch){
 let {js,css}=patch;
 function change(a,b){
  const n=js.lastIndexOf(a);assert.ok(n>=0,a);
  js=js.slice(0,n)+b+js.slice(n+a.length)
 }
 change("select(root),{pick:true}","select(root),{pick:true,neutral:!!rows.length}");
 change("if(opt.add213)item.classList","if(opt.neutral)item.classList.add('neutral215');if(opt.add213)item.classList");
 change('<div class="label213">Подкатегории</div>', '${rows.length?\'<div class="label213">Подкатегории</div>\':""}');
 // iOS requires focus during the gesture, before the animation promise resolves.
 change('if(reduced)return finish();','if(reduced||run&&dialog.classList.contains("sub213")&&dialog.querySelector(".add213")?.immediate215)return finish();');
 change('busy=true;if(opt.pick)', 'if(opt.add213)item.immediate215=true;busy=true;if(opt.pick)');
 change('()=>nn(s,n)))}function In(n,s)',`()=>nn(s,n)));
 const field=e.querySelector('input[name=name]');
 if(field&&!field.closest('[inert]'))field.focus({preventScroll:true})
 }function In(n,s)`);
 change('r&&u==="Настройки и помощь"?[...c,["Показать подсказки заново","replay-guidance"]]', 'u==="Настройки и помощь"?[...c.slice(0,-1),["Показать подсказки заново","replay-guidance"],c.at(-1)]');
 change('if(Sn)list.push(', 'list.splice(list.length-1,0,');
 change('function Tn(){rings211(t);','const visited215=new Set;function Tn(){rings211(t);');
 change('if(quiet209||prefsBack209||quick209?.draft===M&&M||after209)return;let g,b=!1;', 'const quiet215=quiet209||prefsBack209||quick209?.draft===M&&M||after209;let g,b=!1;');
 change('let D=(b||g==="categories")&&!Xr.has(g)&&Xr.size<2,N=qg(x,g);Dr(),D&&', 'let D=!quiet215&&!visited215.has(g)&&(b||g==="categories")&&!Xr.has(g)&&Xr.size<2;visited215.add(g);if(quiet215)return;let N=qg(x,g);Dr(),D&&');
 change('case"replay-guidance":Xr.clear()', 'case"replay-guidance":visited215.clear();Xr.clear()');
 change('return kt("Фильтры")+','const field215=(f,html)=>\'<div class="filter215"><span class="label211">\'+({kind:"Тип операции",from:"Начало периода",to:"Конец периода"}[f.key])+\'</span>\'+html+\'</div>\';return kt("Фильтры")+');
 change('ae=>Ic({...ae,required:!1},ze[ae.key])','ae=>field215(ae,Ic({...ae,required:!1},ze[ae.key]))');
 change('ae=>Ic(ae,ze[ae.key])','ae=>field215(ae,Ic(ae,ze[ae.key]))');
 change('<span>Категории</span><button class="fr-section-secondary"', '<span class="label211">Категории</span><button class="fr-section-secondary"');
 change('te=[{opacity:.72},{opacity:1}]','te=[{translate:"0 2px"},{translate:"0 0"}]');
 change('K={duration:355,easing:"cubic-bezier(.24,.64,.28,1)"}','K={duration:310,easing:"cubic-bezier(.22,.68,.26,1)"}');
 change('ot.append(w),e.after(ot)','w.querySelectorAll("dialog").forEach(d=>d.remove()),ot.append(w),e.after(ot)');
 css+=`
 #finrate .sub213 button.more213{color:var(--ink)}
 #finrate .sub213 button.neutral215:not(.chosen209){color:var(--dim)}
 #finrate .quick208 button.pick209.chosen209::after{border-radius:18px;inset:3px -8px;opacity:.13}
 #finrate .quick208 button.pick209.chosen209{padding-right:36px}
 #finrate .quick208 button.pick209{touch-action:manipulation}
 #finrate .fr-filters-body .label211{display:block;margin:0 12px 6px;font-size:14px;font-weight:550;color:var(--dim)}
 #finrate .fr-filters-body .filter215{margin-bottom:16px}
 #finrate .fr-filters-body .filter215{min-width:0;width:100%}
 #finrate .fr-filters-body .filter215>.fr-section-field{margin:0}
 #finrate .fr-filters-body .fr-section-field:has(>.label211){display:block}
 #finrate .fr-filters-body [data-action=filter-category]{width:100%;font-size:16px;text-align:left}
 `;
 Object.assign(patch,{js,css})
}
