import assert from 'node:assert/strict';
export function refine220(patch){
 const start='<span class="fr-trend-bars" aria-hidden="true">';
 assert.equal(patch.js.split(start).length-1,2);
 patch.js=patch.js.replaceAll(start,'<span class="fr-trend-bars" aria-hidden="true" data-stack="${!w.income?!w.expense?"empty":"expense":!w.expense?"income":"both"}">');
 patch.css+=`
#finrate .fr-trend-chart .fr-trend-bars:is([data-stack=income],[data-stack=expense]) i{border-radius:6px;box-shadow:none}
#finrate .fr-trend-chart .fr-trend-bars[data-stack=empty] i,
#finrate .fr-trend-chart .fr-trend-bars[data-stack=income] i+i,
#finrate .fr-trend-chart .fr-trend-bars[data-stack=expense] i:first-child{display:none}
`;
}
