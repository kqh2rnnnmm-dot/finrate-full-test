import assert from 'node:assert/strict';
export const beta = {
 release:'0.3.0-rc.1',build:219,
 changes:['В «Подробностях месяца» стало удобнее выбирать категории на диаграмме. Заголовки экранов больше не сдвигаются в конце перехода.'],
 details:['Проведите вверх или вниз по диаграмме, чтобы прокрутить страницу.',
 'Удерживайте цветной сектор и ведите пальцем по кольцу. Выбранная часть станет крупнее, а её карточка поднимется вверх. После отпускания выбор сохранится.',
 'По-прежнему можно выбрать категорию коротким касанием. Нажмите в центр кольца, чтобы снять выделение.']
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
