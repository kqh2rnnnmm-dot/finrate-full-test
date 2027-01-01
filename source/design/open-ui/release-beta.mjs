import assert from 'node:assert/strict';
export const beta = {
 release:'0.3.0-beta.5',build:218,
 changes:['В «Сводке» стали крупнее диаграммы и карточки. Изменились ввод названий и просмотр обновлений.'],
 details:['В «Подробностях месяца» долю крупнейшей категории видно в центре кольца. Листать экран можно прямо по диаграмме.',
 'В «Анализе месяца» у каждой категории своя карточка. Широкая полоса показывает потраченную часть плана, розовый участок — перерасход.',
 'В сравнении месяцев изменение в рублях и процентах показано на разных строках.',
 'При вводе названия категории или подкатегории поле остаётся на месте, пока открывается клавиатура.',
 'Перед установкой можно прочитать описание обновления. Если выбрали «Позже», вернитесь в «Настройки и помощь» и откройте «Обновление приложения».']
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
