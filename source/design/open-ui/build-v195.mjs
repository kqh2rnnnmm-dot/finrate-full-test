import {beta,updateBoot,updateClient,versionFiles} from './release-beta.mjs';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import {patchEntry} from './patch-entry-v195.mjs';

const dir=dirname(fileURLToPath(import.meta.url));
const raw=join(dir,'v194');
const prefix='finrate-env:experiment-open-ui:';
const activeId='70f10d57432fbb3a';
const scopePath='/finrate-full-test/experiment/design/open-ui/';
const namespacePrelude=`(()=>{\nconst __frLabKey=(key)=>${JSON.stringify(prefix)}+String(key);\nconst __frLabStorage=(get)=>Object.freeze({getItem:(key)=>get().getItem(__frLabKey(key)),setItem:(key,value)=>get().setItem(__frLabKey(key),value),removeItem:(key)=>get().removeItem(__frLabKey(key))});\nconst __frLabLocal=__frLabStorage(()=>globalThis.localStorage);\nconst __frLabSession=__frLabStorage(()=>globalThis.sessionStorage);\n`;
const stateNames=['finrate-motion-demo-v1','finrate-motion-review-v1','finrate-local-v1','__dbnames','x-storagemutated-1'];
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
function isolateScript(name,original){
 // Keep the archived Site bytes unchanged; adapt only deployed copies.
 let text=original;
 for(const key of stateNames)text=text.replaceAll('"'+key+'"','"'+prefix+key+'"').replaceAll("'"+key+"'","'"+prefix+key+"'");
 const pattern=/\b(localStorage|sessionStorage)\.(getItem|setItem|removeItem)\b/g;
 const remaining=text.replace(pattern,'');
 assert.ok(!/\b(?:localStorage|sessionStorage)\b/.test(remaining),'Unreviewed storage access: '+name);
 const scoped=text.replace(pattern,(_,storage,method)=>(storage==='localStorage'?'__frLabLocal':'__frLabSession')+'.'+method);
 return scoped===text?text:namespacePrelude+scoped+'\n})();\n';
}

async function baseline213(files,motion210){
 let patch=patchEntry(files.get('app-'+activeId+'.js').toString(),files.get('styles-'+activeId+'.css').toString());
 const {patchSavings}=await import('./patch-savings-v195.mjs');patch=patchSavings(patch.js,patch.css);
 patch=(await import("./patch-v196.mjs")).refine(patch);
 patch=(await import("./patch-v197.mjs")).refine197(patch);
 patch=(await import("./patch-v198.mjs")).refine198(patch);
 patch=(await import("./patch-v199.mjs")).refine199(patch);
 patch=(await import("./patch-v200.mjs")).refine200(patch);
 patch=(await import("./patch-v201.mjs")).refine201(patch);
 patch=(await import("./patch-v202.mjs")).refine202(patch);
 patch=(await import("./patch-v203.mjs")).refine203(patch);
 patch=(await import("./patch-v205.mjs")).refine205(patch);
 patch=(await import("./patch-v208.mjs")).refine208(patch);
 patch=(await import("./patch-v209.mjs")).refine209(patch);
 patch=motion210.refine210(patch);
 patch=(await import("./patch-v211.mjs")).refine211(patch);
 patch=(await import("./patch-v212.mjs")).refine212(patch);
 patch=(await import("./patch-v213.mjs")).refine213(patch);
 return patch;
}
export async function buildOpenUi195(outdir,{baseline=false,previous220=false,previous219=false,previous218=false,previous217=false,previous216=false,previous215=false,previousBeta=false,writeIndex=false,verifyIndex=true}={}){
 const files=new Map();
 for(const entry of await readdir(raw,{withFileTypes:true})){
  assert.ok(entry.isFile(),'Unexpected directory in published source');
  files.set(entry.name,await readFile(join(raw,entry.name)));
 }
 const originalRelease=JSON.parse(files.get('version.json'));
 assert.equal(originalRelease.release,'0.2.0-review.194');assert.equal(originalRelease.id,activeId);
 assert.equal(files.size,48,'Expected the complete 48-file static source');
 const motion210=await import("./patch-v210.mjs");
 const patch=await baseline213(files,motion210);
 const prior=sha256(Buffer.from(patch.js+'\n'+patch.css)).slice(0,16);
 assert.equal(prior,'a3bacca5f7fc43dc','Unexpected change to frozen 213');
 const bootKey="boot-"+activeId+".js";
 let bootText=files.get(bootKey).toString().replace("const fader=doc.dataset.faderChoice;","const fader='match';").replace("root.dataset.initialMode=lite?'lite':'full';","root.dataset.initialMode='lite';");
 assert.ok(bootText.includes("const fader='match';"));assert.ok(bootText.includes("root.dataset.initialMode='lite'"));
 const oldBeta={
 release:'0.3.0-beta.1',build:214,
 changes:['FinRate 0.3.0 Beta 1 · сборка 214','Облегчённый интерфейс и единый выбор подкатегорий. Данные остаются на устройстве.']
};
 const beta215={
 release:'0.3.0-beta.2',build:215,
 changes:['FinRate 0.3.0 Beta 2 · сборка 215','Категории, фильтры и подсказки.']
};
 const beta216={
 release:'0.3.0-beta.3',build:216,
 changes:['FinRate 0.3.0 Beta 3 · сборка 216','Выбор месяца и интерактивные диаграммы.']
};
 const beta217={
 release:'0.3.0-beta.4',build:217,
 changes:['FinRate 0.3.0 Beta 4 · сборка 217','Анализ месяца, выбор периода и диаграммы.']
};
 const beta218={
 release:'0.3.0-beta.5',build:218,
 changes:['В «Сводке» стали крупнее диаграммы и карточки. Изменились ввод названий и просмотр обновлений.'],
 details:['В «Подробностях месяца» долю крупнейшей категории видно в центре кольца. Листать экран можно прямо по диаграмме.',
 'В «Анализе месяца» у каждой категории своя карточка. Широкая полоса показывает потраченную часть плана, розовый участок — перерасход.',
 'В сравнении месяцев изменение в рублях и процентах показано на разных строках.',
 'При вводе названия категории или подкатегории поле остаётся на месте, пока открывается клавиатура.',
 'Перед установкой можно прочитать описание обновления. Если выбрали «Позже», вернитесь в «Настройки и помощь» и откройте «Обновление приложения».']
};
 const rc219={
 release:'0.3.0-rc.1',build:219,
 changes:['В «Подробностях месяца» стало удобнее выбирать категории на диаграмме. Заголовки экранов больше не сдвигаются в конце перехода.'],
 details:['Проведите вверх или вниз по диаграмме, чтобы прокрутить страницу.',
 'Удерживайте цветной сектор и ведите пальцем по кольцу. Выбранная часть станет крупнее, а её карточка поднимется вверх. После отпускания выбор сохранится.',
 'По-прежнему можно выбрать категорию коротким касанием. Нажмите в центр кольца, чтобы снять выделение.']
};
 const stable220={
 release:'0.3.0',build:220,
 changes:['В «Сводке» обновили диаграмму доходов и расходов.'],
 details:['Если за месяц записаны только расходы или только доходы, столбик теперь закруглён с обеих сторон. Когда есть и доходы, и расходы, между ними остаётся ровная граница.']
};
 const version=previous220?stable220:previous219?rc219:previous218?beta218:previous217?beta217:previousBeta?oldBeta:previous215?beta215:previous216?beta216:beta;
 const idFor=v=>sha256(Buffer.from(JSON.stringify(v)+'\n'+bootText+'\n'+patch.js+'\n'+patch.css)).slice(0,16);
 let previous=prior;
 if(!baseline){
  for(const [name,bytes] of [...files])if(name.includes(activeId))
   files.set(name.replace(activeId,prior),name.startsWith('app-')?Buffer.from(patch.js):name.startsWith('styles-')?Buffer.from(patch.css):name===bootKey?Buffer.from(bootText):bytes);
  patch.js=updateClient(patch.js);
  bootText=updateBoot(bootText);
  if(!previousBeta){
   previous=idFor(oldBeta);
   assert.equal(previous,'fb2cb935daca32b3');
   for(const [name,bytes] of [...files])if(name.includes(activeId))
    files.set(name.replace(activeId,previous),name.startsWith('app-')?Buffer.from(patch.js):name.startsWith('styles-')?Buffer.from(patch.css):name===bootKey?Buffer.from(bootText):bytes);
   (await import("./patch-v215.mjs")).refine215(patch);
   if(!previous215){
   previous=idFor(beta215);
   assert.equal(previous,'6b74b9a2977901a0');
   for(const [name,bytes] of [...files])if(name.includes(activeId))
    files.set(name.replace(activeId,previous),name.startsWith('app-')?Buffer.from(patch.js):name.startsWith('styles-')?Buffer.from(patch.css):name===bootKey?Buffer.from(bootText):bytes);
   (await import("./patch-v216.mjs")).refine216(patch);
   if(!previous216){
   previous=idFor(beta216);
   assert.equal(previous,'d4a50a9e7fc58e7b');
   for(const [name,bytes] of [...files])if(name.includes(activeId))
    files.set(name.replace(activeId,previous),name.startsWith('app-')?Buffer.from(patch.js):name.startsWith('styles-')?Buffer.from(patch.css):name===bootKey?Buffer.from(bootText):bytes);
   (await import("./patch-v217.mjs")).refine217(patch);
   if(!previous217){
   previous=idFor(beta217);
   assert.equal(previous,'be53a9efc743f9dd');
   for(const [name,bytes] of [...files])if(name.includes(activeId))
    files.set(name.replace(activeId,previous),name.startsWith('app-')?Buffer.from(patch.js):name.startsWith('styles-')?Buffer.from(patch.css):name===bootKey?Buffer.from(bootText):bytes);
   (await import("./patch-v218.mjs")).refine218(patch);
   if(!previous218){
   previous=idFor(beta218);
   assert.equal(previous,'7e0824868e917fb2');
   for(const [name,bytes] of [...files])if(name.includes(activeId))
    files.set(name.replace(activeId,previous),name.startsWith('app-')?Buffer.from(patch.js):name.startsWith('styles-')?Buffer.from(patch.css):name===bootKey?Buffer.from(bootText):bytes);
   (await import("./patch-v219.mjs")).refine219(patch);
   if(!previous219){
   previous=idFor(rc219);
   assert.equal(previous,'851e266c6948a303');
   for(const [name,bytes] of [...files])if(name.includes(activeId))
    files.set(name.replace(activeId,previous),name.startsWith('app-')?Buffer.from(patch.js):name.startsWith('styles-')?Buffer.from(patch.css):name===bootKey?Buffer.from(bootText):bytes);
   (await import("./patch-v220.mjs")).refine220(patch);
   if(!previous220){
   previous=idFor(stable220);
   assert.equal(previous,'660c8e1a289ccdb1');
   for(const [name,bytes] of [...files])if(name.includes(activeId))
    files.set(name.replace(activeId,previous),name.startsWith('app-')?Buffer.from(patch.js):name.startsWith('styles-')?Buffer.from(patch.css):name===bootKey?Buffer.from(bootText):bytes);
   (await import("./patch-v221.mjs")).refine221(patch);
   }
   }
   }
   }
   }
   }
  }
 }
 const release=baseline?{release:'0.2.0-review.213',id:prior,changes:['Единый выбор подкатегорий и настройки категорий']}:
 {...version,id:idFor(version)};
 const rename=key=>key.replace(activeId,release.id);
 for(const [name,bytes] of [...files])if(name.includes(activeId))files.set(rename(name),name.startsWith('app-')?Buffer.from(patch.js):name.startsWith('styles-')?Buffer.from(patch.css):name===bootKey?Buffer.from(bootText):bytes);
 if(!baseline)versionFiles(files,release);else files.set('version.json',Buffer.from(JSON.stringify(release)+'\n'));

 for(const [name,bytes] of files){
  if(name.endsWith('.js')&&name!=='sw.js')files.set(name,Buffer.from(isolateScript(name,bytes.toString('utf8'))));
 }
 const manifest=JSON.parse(files.get('manifest.webmanifest'));
 manifest.id=scopePath;manifest.name='FinRate · Open UI Experiment';manifest.short_name='FinRate Open UI';
 files.set('manifest.webmanifest',Buffer.from(JSON.stringify(manifest,null,2)+'\n'));
 const html=motion210.early210(files.get('index.html').toString().replaceAll(activeId,release.id).replace('data-previous="70e4222abf589239"','data-previous="'+(baseline?activeId:previous)+'"').replace('0.2.0-review.194',release.release).replace('id="finrate"',baseline?'id="finrate"':'id="finrate" data-build-number="'+release.build+'"').replace('<html ','<html data-finrate-environment="experiment-open-ui" ').replace('<head>','<head>\n<meta name="robots" content="noindex,nofollow">').replace('<title>FinRate Full</title>','<title>FinRate · Open UI Experiment</title>'));
 assert.ok(html.includes('data-build="'+release.id+'"'));
 files.set('index.html',Buffer.from(html));
 // Existing Pages workflows copy this checked-in index after running the build.
 const indexPath=join(dir,'index.html');
 if(writeIndex)await writeFile(indexPath,html);
 else if(verifyIndex)assert.equal(await readFile(indexPath,'utf8'),html,'The checked-in Pages index must match generated v195');
 let worker=files.get('sw.js').toString().replace(/const build = \{[^\n]+\};/,'const build = '+JSON.stringify(release)+';');
 // The legacy boot-170 bridge is JS source embedded in the worker; it also uses the scoped key.
 worker=worker.replace("sessionStorage.getItem('finrate-confirmed-update')",`sessionStorage.getItem('${prefix}finrate-confirmed-update')`);
 assert.ok(worker.includes("const prefix = 'finrate-full-restart:'+scope+':'"),'Worker must retain scoped cache prefix');
 worker=worker.replace(/const assets = new Map\(Object\.entries\((\{[^\n]+\})\)\.map/,(_,rawDigest)=>{
  const digests={};
  for(const old of Object.keys(JSON.parse(rawDigest))){const name=rename(old);assert.ok(files.has(name),'Missing cached asset '+name);digests[name]=sha256(files.get(name));}
  return 'const assets = new Map(Object.entries('+JSON.stringify(digests)+').map';
 });
 assert.ok(worker.includes(sha256(files.get('index.html'))),'Recomputed worker digests');
 files.set('sw.js',Buffer.from(worker));
 await mkdir(outdir,{recursive:true});
 for(const [name,bytes] of files)await writeFile(join(outdir,name),bytes);
 console.log('FinRate Open UI',release.release,release.id,'isolated source files:',files.size);
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const out=process.argv[2];if(!out)throw Error('Output directory required');
 await buildOpenUi195(out,{writeIndex:process.argv.includes('--write-index')});
}

