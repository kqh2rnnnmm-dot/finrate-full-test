import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium } from 'playwright';
import binary from '@sparticuz/chromium';

// Run against the same Pages candidate as the existing three-environment test.
// No real account, remote pages or financial data are used.
const root=resolve(process.env.PAGES_CANDIDATE||'../../pages-candidate');
const base='/finrate-full-test/';
const lab=base+'experiment/design/open-ui/';
const routes=[base,base+'review/',base+'experiment/'];
const ordinaryNames=['finrate-full-test-restart-v1','finrate-env:review:finrate-full-test-restart-v1','finrate-env:experiment:finrate-full-test-restart-v1'];
const prefix='finrate-env:experiment-open-ui:';
const labOrdinary=prefix+'finrate-motion-review-v1',labDemo=prefix+'finrate-motion-demo-v1';
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.json':'application/json'};
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(!path.startsWith(base)){res.writeHead(404).end();return;}
 let file=path.slice(base.length);if(!file||file.endsWith('/'))file+='index.html';
 const target=resolve(root,file);if(!target.startsWith(root+'/')){res.writeHead(404).end();return;}
 try{res.writeHead(200,{'Content-Type':types[extname(target)]||'application/octet-stream'}).end(await readFile(target));}catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
const visible=(p,selector)=>p.locator(selector).first().waitFor({state:'visible',timeout:25000});
async function controller(p,route){await p.waitForFunction(u=>navigator.serviceWorker.controller?.scriptURL===u,origin+route+'sw.js',{timeout:25000});}
async function records(p,names){return p.evaluate(async names=>Object.fromEntries(await Promise.all(names.map(name=>new Promise((resolve,reject)=>{
 const request=indexedDB.open(name);request.onerror=()=>reject(request.error);request.onupgradeneeded=()=>{request.transaction.abort();reject(Error('Expected existing database '+name));};request.onsuccess=()=>{const db=request.result;const tx=db.transaction(['vault','safety'],'readonly');const v=tx.objectStore('vault').getAll(),s=tx.objectStore('safety').getAll();tx.oncomplete=()=>{db.close();resolve([name,{vault:v.result,safety:s.result}]);};tx.onerror=()=>reject(tx.error);};
})))),names);}
async function dismissTip(p){const button=p.getByRole('button',{name:'Понятно',exact:true});if(await button.isVisible())await button.click();}
async function digits(p,ns){for(const n of ns)await p.locator(`[data-number="${n}"]`).click();}
try{
 browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(a=>a!=='--single-process')});
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const errors=[];const pages=[];
 for(const route of routes){const p=await ctx.newPage();p.on('pageerror',e=>errors.push(route+' '+e.message));await p.goto(origin+route);await visible(p,'[data-entry=expense]');await controller(p,route);pages.push(p);}
 const before=await records(pages[0],ordinaryNames);
 const originalStorage=await pages[0].evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push('lab '+e.message));
 await p.goto(origin+lab+'?demo=1');await visible(p,'.frx-pad');await controller(p,lab);
 assert.equal(await p.locator('#finrate').getAttribute('data-release'),'0.2.0-review.194');
 const demoBefore=(await records(p,[labDemo]))[labDemo];
 await digits(p,['4','5','0']);await p.getByRole('button',{name:'Продукты',exact:true}).click();await visible(p,'[data-action=save]');await dismissTip(p);
 assert.match(await p.getByRole('button',{name:'Изменить сумму'}).innerText(),/450/);
 assert.equal(await p.getByRole('button',{name:'Выбрать категорию'}).innerText(),'Продукты');
 assert.deepEqual((await records(p,[labDemo]))[labDemo].vault,demoBefore.vault,'Review must not write an operation before Save');
 await p.getByRole('button',{name:'Сохранить',exact:true}).click();
 await visible(p,'.frx-pad');
 const demoAfter=(await records(p,[labDemo]))[labDemo];
 const active=x=>x.vault.find(v=>v.id==='active');
 assert.equal(active(demoAfter).vault.revision,active(demoBefore).vault.revision+1,'Save changes ledger exactly once');
 await p.reload();await visible(p,'.frx-pad');
 assert.deepEqual((await records(p,[labDemo]))[labDemo],demoAfter,'Demo ledger survives reload');
 // Full-draft Cancel dialog: safe dismissal preserves amount; confirmation leaves data unchanged.
 await digits(p,['1','2']);await p.getByRole('button',{name:'Отмена',exact:true}).click();await p.getByRole('button',{name:'Продолжить ввод',exact:true}).click();assert.match(await p.locator('.frx-pad output').innerText(),/12/);
 await p.getByRole('button',{name:'Отмена',exact:true}).click();await p.getByRole('button',{name:'Отменить ввод',exact:true}).click();assert.match(await p.locator('.frx-pad output').innerText(),/0/);
 assert.deepEqual((await records(p,[labDemo]))[labDemo],demoAfter);
 const normal=await ctx.newPage();normal.on('pageerror',e=>errors.push('lab normal '+e.message));await normal.goto(origin+lab);await visible(normal,'.frx-pad');await controller(normal,lab);
 const normalBefore=(await records(normal,[labOrdinary]))[labOrdinary];assert.notEqual(active(normalBefore).vault.datasetId,active(demoAfter).vault.datasetId);
 assert.deepEqual(await records(normal,ordinaryNames),before,'Lab usage must not touch any other environment ledger');
 const storage=await normal.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
 for(const [key,value] of Object.entries(originalStorage))assert.equal(storage[key],value,'Other environment setting '+key);
 for(const key of Object.keys(storage))if(!(key in originalStorage))assert.ok(key.startsWith(prefix),'Unscoped lab key '+key);
 const manifestIds=[];for(const route of [...routes,lab])manifestIds.push(JSON.parse(await readFile(resolve(root,route.slice(base.length),'manifest.webmanifest'),'utf8')).id);
 assert.equal(new Set(manifestIds).size,4);
 const scopeList=await normal.evaluate(async()=> (await navigator.serviceWorker.getRegistrations()).map(r=>r.scope));for(const route of [...routes,lab])assert.ok(scopeList.includes(origin+route),'scope '+route);
 const cachesList=await normal.evaluate(()=>caches.keys());for(const route of [...routes,lab])assert.ok(cachesList.some(n=>n.startsWith('finrate-full-restart:'+origin+route+':')),'cache '+route);
 await ctx.setOffline(true);for(const q of pages){await q.reload();await visible(q,'[data-entry=expense]');}for(const q of [p,normal]){await q.reload();await visible(q,'.frx-pad');}
 assert.deepEqual(await records(normal,ordinaryNames),before);assert.deepEqual((await records(p,[labDemo]))[labDemo],demoAfter);
 await ctx.setOffline(false);
 // The two modes inside the lab share its dataset, not a sibling environment's settings.
 await p.locator('.fr-persistent-menu').click();await p.getByRole('button',{name:'Облегчённый',exact:true}).click();
 await p.waitForFunction(k=>localStorage.getItem(k)==='lite',prefix+'finrate-review-view-v1');
 assert.deepEqual((await records(p,[labDemo]))[labDemo],demoAfter);
 if(!await p.getByRole('button',{name:'Полный',exact:true}).isVisible())await p.locator('.fr-persistent-menu').click();await p.getByRole('button',{name:'Полный',exact:true}).click();
 await p.waitForFunction(k=>localStorage.getItem(k)==='full',prefix+'finrate-review-view-v1');
 assert.deepEqual((await records(p,[labDemo]))[labDemo],demoAfter);
 // Only the demo ledger may be reset here; the test context is disposable.
 if(!await p.getByText('Настройки и помощь',{exact:true}).isVisible())await p.locator('.fr-persistent-menu').click();await p.getByText('Настройки и помощь',{exact:true}).click();
 await p.getByRole('button',{name:'Управление данными',exact:true}).click();
 await p.getByRole('button',{name:'Очистка данных',exact:true}).click();
 await p.getByRole('button',{name:'Полный сброс FinRate',exact:true}).click();
 await p.getByRole('button',{name:'Продолжить без копии',exact:true}).click();
 await Promise.all([p.waitForEvent('load',{timeout:25000}),p.getByRole('button',{name:'Удалить данные',exact:true}).click()]);await visible(p,'.frx-pad');
 const reset=(await records(p,[labDemo]))[labDemo];assert.notEqual(active(reset).vault.datasetId,active(demoAfter).vault.datasetId);
 assert.deepEqual((await records(normal,[labOrdinary]))[labOrdinary],normalBefore);
 assert.deepEqual(await records(normal,ordinaryNames),before);assert.deepEqual(errors,[]);
 console.log('Open UI v194: actual quick-entry save once, cancellation, demo/normal databases, main/review/legacy ledger isolation, scoped settings/caches/manifest, offline reload, Full/Lite and demo reset PASS');
}finally{await browser?.close();server.close();}
