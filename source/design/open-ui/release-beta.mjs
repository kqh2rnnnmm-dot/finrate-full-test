import assert from 'node:assert/strict';
export const beta = {
 release:'0.3.0',build:220,
 changes:['В «Сводке» обновили диаграмму доходов и расходов.'],
 details:['Если за месяц записаны только расходы или только доходы, столбик теперь закруглён с обеих сторон. Когда есть и доходы, и расходы, между ними остаётся ровная граница.']
};
// Earlier clients only recognise review.N. Keep their discovery endpoint.
export function versionFiles(files,release){
 const put=(name,value)=>files.set(name,Buffer.from(JSON.stringify(value)+'\n'));
 put('release.json',release);
 put('version.json',{...release,version:release.release,release:'0.2.0-review.'+release.build});
}
export function updateClient(js){
 const original=String.raw`/^0\.2\.0-review\.\d+$/.test(Je.release)`;
 assert.ok(js.includes(original)&&js.includes('./version.json?check='));
 return js.replace(original,String.raw`/^\d+\.\d+\.\d+(?:-(?:beta|rc)\.\d+)?$/.test(Je.release)`)
 .replace('./version.json?check=','./release.json?check=')
 .replace('"Установлена версия "+r.release','"Установлена версия "+r.release+" · сборка "+e.dataset.buildNumber');
}
export function updateBoot(js){
 const from=String.raw`/^0\.2\.0-review\.\d+$/.test(previous.release)&&Number(previous.release.split('.').pop())<Number(root.dataset.release.split('.').pop())`;
 assert.ok(js.includes(from));
 return js.replace(from,String.raw`(/^(?:0\.2\.0-review\.\d+|\d+\.\d+\.\d+(?:-(?:beta|rc)\.\d+)?)$/.test(previous.release)&&previous.id===root.dataset.previous)`);
}
