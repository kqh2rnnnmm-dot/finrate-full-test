import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import binary from '@sparticuz/chromium';
import {scope,serveFixture,fixture} from './fixture-server.mjs';
let site=process.env.PREV_SITE||'site';
const server=createServer(async(req,res)=>{
 const path=req.url.split('?')[0];
 if(serveFixture(path,res))return;
 const file=path.slice(scope.length)||'index.html';
 try{
 if(!/^[\w-]+\.\w+$/.test(file))throw Error();
 res.setHeader('Content-Type',({js:'text/javascript',css:'text/css',html:'text/html'})[file.split('.').pop()]||'application/octet-stream');
 res.end(await readFile(site+'/'+file));
 }catch{res.writeHead(404).end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+scope;
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(a=>a!=='--single-process')});
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844}});
 async function upgrade(dir){
  site=dir;
  await p.evaluate(async()=>{
   const r=await navigator.serviceWorker.ready;
   await r.update();
   const w=r.installing||r.waiting;
   if(!w)throw Error('worker missing');
   if(w.state==='installing')await new Promise(resolve=>w.addEventListener('statechange',resolve,{once:true}));
   if(w.state!=='installed')throw Error(w.state);
  });
  await p.close();p=await ctx.newPage();p.setDefaultTimeout(6000);
  await p.goto(url);await ready();
 }
 let p=await ctx.newPage();
 p.setDefaultTimeout(3600);
 p.on('pageerror',e=>console.error(e));
 const click=s=>p.locator(s).first().click();
 const before=await fixture(p,url,'visual');
 await p.evaluate(()=>localStorage.setItem('finrate-guidance-v1',JSON.stringify(['operations','plan','operation-history','review-operation','expense-amount','income-amount','payments','credit'])));
 const ready=()=>p.locator('[data-entry=expense]').first().waitFor();
 await p.goto(url);await ready();
 await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 async function change(){
 await click('.fr-persistent-menu');
 await Promise.all([p.waitForEvent('load'),click('.fr-mode button:enabled')]);await ready();
 }
 if(process.env.PREV_SITE){
  await upgrade('site');
  assert.equal(await p.locator('#finrate').getAttribute('data-release'),'0.2.0-test.29');
  console.log('upgrade OK');
 }
 await change();
 assert.equal(await p.evaluate(()=>localStorage.getItem('finrate-view-v1')),'lite');
 assert.deepEqual(await fixture(p,url),before);
 await p.goto(url);await ready();
 for(const s of ['[data-entry=expense]','[data-key="5"]','[data-action=quick-category]','[data-action=save]'])await click(s);
 await ready();
 const after=await fixture(p,url);
 assert.equal(after.operations.length,before.operations.length+1);
 assert.equal(after.operations.at(-1).accountId,null);
 assert.deepEqual(after.balances,before.balances);
 assert.deepEqual(after.operations.slice(0,-1),before.operations);
 await p.goto(url);await change();
 assert.deepEqual(await fixture(p,url),after);
 console.log('modes OK');
 await p.goto(url);await ready();
 await click('[data-action=tab-summary]');await p.getByText('Подробности месяца',{exact:true}).first().click();
 await click('.fr-month-info');await p.locator('dialog[open][data-help-tip]').waitFor();
 await p.evaluate(async()=>{const c=await caches.open((await caches.keys())[0]);await c.delete(new URL('index.html',location.href));});
 await p.reload();await ready();
 await p.context().setOffline(true);await p.reload();await ready();
 await p.evaluate(async()=>{const c=await caches.open((await caches.keys())[0]);await c.delete(new URL('index.html',location.href));});
 await p.reload();await p.getByText('Повторить загрузку').waitFor();
 await p.context().setOffline(false);await click('a');await ready();
 assert.deepEqual(await fixture(p,url),after);
 console.log('recovery OK');
 if(process.env.ROLLBACK_SITE){
  await p.goto(url);await ready();await change();
  await upgrade(process.env.ROLLBACK_SITE);
  assert.equal(await p.locator('html[data-full-only]').count(),1);
  assert.deepEqual(await fixture(p,url),after);
  console.log('rollback OK');
 }
}finally{await browser.close();server.close()}
