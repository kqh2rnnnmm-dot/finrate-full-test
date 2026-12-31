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
 assert.equal(await p.locator('#finrate').getAttribute('data-release'),'0.2.0-review.210');
 const demoBefore=(await records(p,[labDemo]))[labDemo];
 // A hold selects the target even when starting on the opposite side.
 const expense=p.locator('.frx-switch [data-kind=expense]');
 await p.locator('.frx-switch [data-kind=income]').click();
 await expense.click({delay:410});
 const plans=p.getByRole('dialog',{name:'Обязательные платежи'});
 await plans.waitFor({timeout:5000});
 assert.equal(await expense.getAttribute('aria-pressed'),'true');
 assert.ok(await plans.getByRole('button').count()>0);
 await p.keyboard.press('Escape');await plans.waitFor({state:'detached'});
 assert.deepEqual((await records(p,[labDemo]))[labDemo],demoBefore);
 const menu=p.locator('.fr-persistent-menu');assert.equal(await menu.getAttribute('aria-label'),'Открыть меню');assert.equal(await p.locator('.frx-picks button:enabled').count(),0);
 assert.ok(await p.locator('.frx-picks').isHidden());assert.ok(await p.locator('.frx-next').isHidden());
 await digits(p,['4','5','0']);assert.equal(await menu.getAttribute('aria-label'),'Отменить');assert.equal(await p.locator('.frx-picks button[data-step="-1"]').count(),0,'First category has no left neighbor');
 const centers=[];for(let i=0;i<4;i++){centers.push(await p.locator('.frx-picks [data-step="0"]').innerText());const next=p.locator('.frx-picks [data-step="1"]');if(await next.count())await next.click();}
 assert.equal(new Set(centers).size,4);assert.equal(await p.locator('.frx-picks [data-step="1"]').count(),0,'Last category has no right neighbor');
 for(let i=0;i<3;i++)await p.locator('.frx-picks [data-step="-1"]').click();
 assert.equal(await p.locator('.frx-picks [data-step="0"]').innerText(),centers[0]);
 await p.getByRole('button',{name:'Продукты',exact:true}).click();await visible(p,'[data-action=save]');await dismissTip(p);
 assert.match(await p.getByRole('button',{name:'Изменить сумму'}).innerText(),/450/);
 assert.equal(await p.getByRole('button',{name:'Выбрать категорию'}).innerText(),'Продукты');
 assert.equal(await menu.getAttribute('data-frx-cancel'),null);
 await p.getByRole('button',{name:'Изменить сумму'}).click();await p.getByRole('button',{name:'Удалить цифру'}).click();await p.getByRole('button',{name:'1',exact:true}).click();await p.getByRole('button',{name:'Отменить',exact:true}).click();await p.locator('dialog').getByRole('button',{name:'Вернуть прежнюю сумму',exact:true}).click();
 assert.match(await p.getByRole('button',{name:'Изменить сумму'}).innerText(),/450/);assert.equal(await p.getByRole('button',{name:'Выбрать категорию'}).innerText(),'Продукты');
 assert.deepEqual((await records(p,[labDemo]))[labDemo].vault,demoBefore.vault,'Review must not write an operation before Save');
 await p.getByRole('button',{name:'Сохранить',exact:true}).click();
 await visible(p,'.frx-pad');
 const demoAfter=(await records(p,[labDemo]))[labDemo];
 const active=x=>x.vault.find(v=>v.id==='active');
 assert.equal(active(demoAfter).vault.revision,active(demoBefore).vault.revision+1,'Save changes ledger exactly once');
 await p.reload();await visible(p,'.frx-pad');
 assert.deepEqual((await records(p,[labDemo]))[labDemo],demoAfter,'Demo ledger survives reload');
 // Full-draft Cancel dialog: safe dismissal preserves amount; confirmation leaves data unchanged.
 await digits(p,['1','2']);await p.getByRole('button',{name:'Отменить',exact:true}).click();await p.getByRole('button',{name:'Продолжить ввод',exact:true}).click();assert.match(await p.locator('.frx-pad output').innerText(),/12/);
 await p.getByRole('button',{name:'Отменить',exact:true}).click();await p.getByRole('button',{name:'Отменить ввод',exact:true}).click();assert.match(await p.locator('.frx-pad output').innerText(),/0/);assert.equal(await menu.getAttribute('aria-label'),'Открыть меню');
 assert.deepEqual((await records(p,[labDemo]))[labDemo],demoAfter);
 await digits(p,['2','0']);await p.getByRole('button',{name:'Другие категории',exact:true}).click();await visible(p,'[data-category-results]');await dismissTip(p);assert.equal(await menu.getAttribute('data-frx-cancel'),null);
 await p.getByRole('button',{name:'Назад',exact:true}).click();await visible(p,'.frx-pad');
 assert.match(await p.locator(".frx-pad output").innerText(),/20/);
 await p.addLocatorHandler(p.locator("dialog[data-help-tip][open]"),async tip=>{await tip.getByRole("button",{name:"Понятно",exact:true}).click()});
 await menu.click();await p.getByRole('button',{name:'Отменить ввод',exact:true}).click();await visible(p,'.frx-pad');assert.equal(await menu.getAttribute('aria-label'),'Открыть меню');
 assert.deepEqual((await records(p,[labDemo]))[labDemo],demoAfter);
 // Income uses the same cancellation state, no unconfirmed transactions.
 await p.locator('.frx-switch').getByRole('button',{name:'Доход',exact:true}).click();await digits(p,['3','0']);assert.equal(await menu.getAttribute('aria-label'),'Отменить');await menu.click();await p.getByRole('button',{name:'Отменить ввод',exact:true}).click();assert.equal(await menu.getAttribute('aria-label'),'Открыть меню');assert.deepEqual((await records(p,[labDemo]))[labDemo],demoAfter);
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
 // Amount -> picker -> review -> picker -> erased draft must allow opening settings.
 await digits(p,['5','7']);await p.getByRole('button',{name:'Другие категории',exact:true}).click();await dismissTip(p);
 await p.getByRole('button',{name:'Продукты',exact:true}).first().click();await visible(p,'[data-action=save]');await dismissTip(p);
 await p.getByRole('button',{name:'Назад',exact:true}).click();await visible(p,'[data-category-results]');
 await p.getByRole('button',{name:'Назад',exact:true}).click();await visible(p,'.frx-pad');
 for(let i=0;i<2;i++)await p.getByRole('button',{name:'Удалить цифру'}).click();
 assert.equal(await menu.getAttribute('aria-label'),'Открыть меню');
 await p.locator(".fr-persistent-menu").click();assert.equal(await p.locator(".fr-mode").count(),0);assert.equal(await p.locator("#finrate").getAttribute("data-edition"),"lite");
 await p.locator('[data-action=prefs209]').click();await p.locator('dialog.quick208').waitFor();await p.keyboard.press('Escape');await p.locator('dialog.quick208').waitFor({state:'detached'});
 assert.deepEqual((await records(p,[labDemo]))[labDemo],demoAfter);
 // Saved-operation cancellation is different from discarding a draft: keep/confirm in-place and mutate once only after confirmation.
 if(await p.getByRole('button',{name:'Закрыть меню',exact:true}).isVisible())await p.getByRole('button',{name:'Закрыть меню',exact:true}).click();
 if(!await p.locator('.frx-pad').isVisible()){await p.getByRole('button',{name:'Назад',exact:true}).click();await visible(p,'.frx-pad');}
 await p.getByRole('button',{name:'Открыть разделы'}).click();await visible(p,'.fr-operation-list');
 await p.locator('[data-operation]').filter({hasText:'450'}).first().click();await dismissTip(p);await p.getByRole('button',{name:'Отменить операцию',exact:true}).click();
 await visible(p,'dialog.frx-confirm');assert.ok(await p.getByRole('button',{name:'Изменить сумму'}).isVisible());await p.getByRole('button',{name:'Оставить операцию',exact:true}).click();assert.deepEqual((await records(p,[labDemo]))[labDemo],demoAfter);
 await p.getByRole('button',{name:'Отменить операцию',exact:true}).click();await p.locator('dialog.frx-confirm').getByRole('button',{name:'Отменить операцию',exact:true}).click();await visible(p,'.fr-operation-list');
 const cancelled=(await records(p,[labDemo]))[labDemo];assert.equal(active(cancelled).vault.revision,active(demoAfter).vault.revision+1);
 // Only the demo ledger may be reset here; the test context is disposable.
 if(!await p.locator('[data-action=prefs209]').isVisible())await p.locator('.fr-persistent-menu').click();await p.locator('[data-action=prefs209]').click();
 await p.getByRole('button',{name:'Управление данными',exact:true}).click();
 await p.getByRole('button',{name:'Очистка данных',exact:true}).click();
 await p.getByRole('button',{name:'Полный сброс FinRate',exact:true}).click();
 await p.getByRole('button',{name:'Продолжить без копии',exact:true}).click();
 await Promise.all([p.waitForEvent('load',{timeout:25000}),p.getByRole('button',{name:'Удалить данные',exact:true}).click()]);await visible(p,'.frx-pad');
 const reset=(await records(p,[labDemo]))[labDemo];assert.notEqual(active(reset).vault.datasetId,active(demoAfter).vault.datasetId);
 assert.deepEqual((await records(normal,[labOrdinary]))[labOrdinary],normalBefore);
 assert.deepEqual(await records(normal,ordinaryNames),before);assert.deepEqual(errors,[]);
 console.log('Open UI v210: actual quick-entry save once, cancellation, demo/normal databases, main/review/legacy ledger isolation, scoped settings/caches/manifest, offline reload, Lite plans and demo reset PASS');
}finally{await browser?.close();server.close();}

