export function refine({js,css}){
 function replace(a,b,n=1){
  if(js.split(a).length!==n+1)throw Error('Unexpected count '+a);
  js=js.replaceAll(a,()=>b)
 }
 replace('bindDraftMenu(screen,!!draft,()=>window.frxConfirm(screen,{onConfirm:draft?.discard}));','bindDraftMenu(screen,false,null);')
 replace("caption.textContent='Отмена'","caption.textContent='Отменить'")
 replace("menu.setAttribute('aria-label','Отмена')","menu.setAttribute('aria-label','Отменить')")
 replace('!!state.value||!!ctx?.editing||!!ctx?.locked||!!ctx?.category','!!state.value||!!ctx?.editing||!!ctx?.locked')
 replace("picks.toggleAttribute('data-inactive',!ok);",`picks.toggleAttribute('data-inactive',!ok);
 pad.classList.toggle('frx-wait',!ok);picks.inert=!ok;`)
 replace('back.replaceWith(logo)','back.remove()')
 replace('Ещё не потратили из запланированного','Осталось по плану',2)
 replace('oe=a.deletedAt?"":`<button type="button" class="fr-category-new" data-section-action="${ne}"','oe=a.deletedAt||(f&&N)?"":`<button type="button" class="fr-category-new" data-section-action="${ne}"',2)
 replace('+(z?$(O("Записать оплату","pay")):"")','+((z||R.paid>0)?$((z?O("Записать оплату","pay"):"")+(R.paid>0?O("Отменить операцию","undo-paid",false,{danger:true}):"")):"")')
 for(const doc of ['Re','Fe']){
 const anchor='case"payment-actions":return Nt(_n(a,!0),{edge:"top",trigger:y});case"income-actions":{let f='+doc+'()'
 replace(anchor,`case"undo-paid":{let rows=ci(${doc}()).filter(row=>row.occurrence.id===a.id&&!row.operation.cancelled);if(rows.length!==1)return k("paid-history",{id:a.id,month:a.month});let id=rows[0].operation.id;return de("Отменить операцию?","Сумма оплаты и остатки будут пересчитаны.","Отменить операцию","payment.cancel",d=>Ja(d,id),()=>{c.pop();t()})}`+anchor)
 }
 replace('Отменить запись оплаты','Отменить операцию',6)
 replace('class="fr-savings-history"','class="fr-savings-history fr196-history"')
 for(const fn of ['Me','De']){
  replace(fn+'(label,"goal-fund-"+source)',fn+'(label,"goal-fund-"+source).replace("<button ","<button aria-label=\\""+label+"\\" ").replace(">"+label+"</button>","><span><strong>"+label+"</strong><small>"+({existing:"Отложить без нового дохода",fresh:"Записать доход и отложить его",prior:"Начальный остаток до этого месяца",only:"Без дохода и изменения счетов"})[source]+"</small></span></button>")')
 }
 css+=`
#finrate .frx-picks{background:#c7cfdd;box-shadow:none;scroll-snap-type:none}
html[data-fader=dark] #finrate .frx-picks{background:#464d5c}
#finrate .frx-picks:before{inset-block:5px;box-shadow:0 2px 5px #1525431a}
#finrate .frx-actions .frx-next:enabled{background:var(--panel);color:var(--palette-12);box-shadow:0 4px 14px var(--palette-19)}
#finrate .frx-pad.frx-wait .frx-picks,#finrate .frx-pad.frx-wait .frx-next,#finrate .frx-pad.frx-wait:not(.frx-editing) .frx-extra[hidden]{visibility:hidden;opacity:0;pointer-events:none}
#finrate .frx-picks [data-step="0"] span{white-space:normal;line-height:1.1;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
#finrate .fr-app .fu-date-calendar .fr-days{grid-template-rows:repeat(6,var(--day-height))}
#finrate .fr-app .fr-payment-calendar.fu-date-calendar{--day-height:clamp(30px,5.3dvh,44px)}
html[data-fader=dark] #finrate .fr-app input[type=search]{background:#303440!important;box-shadow:inset 0 2px 5px #0006,inset 0 0 0 1px #697185!important;color:#fff}
html[data-fader=dark] #finrate input[type=search]::placeholder{color:#ccd1df;opacity:1}
#finrate .fr196-history .fr-savings-history-row{display:flex;gap:10px;align-items:baseline;padding:14px 0;border-bottom:1px solid var(--line);font-variant-numeric:tabular-nums}
#finrate .fr196-history .fr-savings-history-row:last-child{border:none}
#finrate .fr196-history small{font-size:14px;color:var(--dim);opacity:1}
#finrate .fr196-history .fr-savings-history-row>strong{margin-left:auto;color:var(--ink)}
#finrate [data-section-action=goal-fund]{background:var(--palette-12);color:var(--panel);font-weight:650}
#finrate [data-section-action=goal-release]{background:var(--panel);color:var(--palette-12)}
#finrate [data-section-action^=goal-fund-]{text-align:left;display:flex;align-items:center;justify-content:space-between;min-height:48px;gap:10px}
#finrate [data-section-action^=goal-fund-]::after{content:"";width:8px;height:8px;border-right:2px solid;border-top:2px solid;transform:rotate(45deg);flex:none}
#finrate [data-section-action^=goal-fund-] span{display:grid;gap:3px;min-width:0}
#finrate [data-section-action^=goal-fund-] small{font-weight:400;font-size:14px;color:var(--dim);white-space:normal;line-height:1.25}
#finrate [data-section-action^=goal-fund-]{background:transparent;box-shadow:none;border:none;border-radius:0;padding:12px 10px;height:auto}
#finrate [data-section-action^=goal-fund-]+[data-section-action^=goal-fund-]{border-top:1px solid var(--line)}
@media(prefers-reduced-motion:no-preference){
#finrate .frx-picks,#finrate .frx-next{transition:opacity .18s ease}
#finrate .fr-app .fr-payment-calendar{transition:height .23s ease}
}
`
 return {js,css}
}
