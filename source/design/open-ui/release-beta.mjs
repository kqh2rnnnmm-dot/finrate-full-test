import assert from 'node:assert/strict';
export const beta = {
 release:'0.4.0-beta.1',build:221,
 changes:['В «Сводке» появился общий остаток. Из накоплений можно оплатить покупку.'],
 details:['Укажите, сколько денег у вас сейчас, или выберите дату начала учёта. Уже записанные операции сохранятся.','Отметьте, сколько денег из каждой цели входит в общую сумму. В «Сводке» вы увидите, сколько можно потратить.','Если сумма не сходится, запишите пропущенную операцию или исправьте остаток без изменения отчётов.']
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
