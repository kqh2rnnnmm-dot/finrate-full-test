import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import binary from '@sparticuz/chromium';
const root=resolve(process.env.PAGES_CANDIDATE||'../pages-candidate');
const base='/finrate-full-test/';
const envs=['main','review','experiment'];
const routes=Object.fromEntries(envs.map(e=>[e,base+(e==='main'?'':e+'/')]));
const bundles=new Map();
for(const e of envs){
 const {outputFiles:[file]}=await build({entryPoints:['tests/environment-fixture.mjs'],bundle:true,format:'esm',write:false,define:{__FINRATE_ENV__:JSON.stringify(e)},inject:e==='main'?[]:['./src/environment-storage.mjs']});
 bundles.set(e,file.contents);
}
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp'};
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 const env=envs.find(e=>path===routes[e]+'__test_environment.js');
 if(env){res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'}).end(bundles.get(env));return;}
 if(!path.startsWith(base)){res.writeHead(404).end();return;}
 let file=path.slice(base.length);
 if(!file||file.endsWith('/'))file+='index.html';
 const target=resolve(root,file);
 if(!target.startsWith(root+'/')){res.writeHead(404).end();return;}
 try{res.writeHead(200,{'Content-Type':types[extname(target)]||'application/octet-stream'}).end(await readFile(target));}catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(a=>a!=='--single-process')});
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const pages={},errors=[];
 async function ready(p){await p.locator('[data-entry=expense]').first().waitFor({timeout:25000});}
 async function call(p,e,method,arg){return p.evaluate(async({url,method,arg})=>{const f=await import(url+'?fresh='+Math.random());return f[method](arg);},{url:routes[e]+'__test_environment.js',method,arg});}
 async function open(e,demo=false){const p=await ctx.newPage();p.on('pageerror',x=>errors.push(e+': '+x.message));await p.goto(origin+routes[e]+(demo?'?demo=1':''));await ready(p);await p.waitForFunction(url=>navigator.serviceWorker.controller?.scriptURL===url,origin+routes[e]+'sw.js',{timeout:25000});return p;}
 for(const e of envs)pages[e]=await open(e);
 const before={};
 for(let i=0;i<envs.length;i++){const e=envs[i];before[e]=await call(pages[e],e,'record',11100+i*11100);await pages[e].reload();await ready(pages[e]);}
 assert.equal(new Set(envs.map(e=>before[e].datasetId)).size,3,'independent datasets');
 for(let i=0;i<envs.length;i++){const e=envs[i];assert.deepEqual(await call(pages[e],e,'snapshot'),before[e]);assert.equal(before[e].operations.length,1);assert.equal(before[e].operations[0].amount,11100+i*11100);}
 for(const e of envs){const demo=await open(e,true);const d=await call(demo,e,'snapshot');assert.notEqual(d.datasetId,before[e].datasetId);await demo.close();}
 const dbNames=await pages.main.evaluate(async()=> (await indexedDB.databases()).map(d=>d.name));
 for(const env of envs)for(const suffix of ['finrate-full-test-restart-v1','finrate-full-demo-v1'])assert.ok(dbNames.includes(env==='main'?suffix:'finrate-env:'+env+':'+suffix),'database '+env+' '+suffix);
 const manifests=await Promise.all(envs.map(e=>readFile(resolve(root,e==='main'?'manifest.webmanifest':e+'/manifest.webmanifest'),'utf8').then(JSON.parse)));
 assert.equal(new Set(manifests.map(m=>m.id)).size,3);
 for(const e of ['review','experiment']){
  const p=pages[e];await p.locator('.fr-persistent-menu').click();
  await Promise.all([p.waitForEvent('load'),p.locator('.fr-mode button:enabled').click()]);await ready(p);
  assert.deepEqual(await call(p,e,'snapshot'),before[e]);
  const key='finrate-env:'+e+':finrate-view-v1';
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'lite');
  assert.equal(await pages.main.evaluate(()=>localStorage.getItem('finrate-view-v1')),null);
 }
 for(const e of envs){
  const p=pages[e];const other=envs.filter(x=>x!==e);
  const snapshot=Object.fromEntries(await Promise.all(other.map(async x=>[x,await call(pages[x],x,'snapshot')])));
  // Test the real ledger reset handler, which reloads this tab.
  const nav=p.waitForEvent('load',{timeout:25000});
  await call(p,e,'reset').catch(err=>{if(!/Execution context was destroyed|navigation/i.test(err.message))throw err;});
  await nav;await ready(p);
  const after=await call(p,e,'snapshot');
  assert.equal(after.operations.length,0);assert.notEqual(after.datasetId,before[e].datasetId);
  for(const x of other)assert.deepEqual(await call(pages[x],x,'snapshot'),snapshot[x]);
 }
 const scopes=await pages.main.evaluate(async()=> (await navigator.serviceWorker.getRegistrations()).map(r=>r.scope));
 for(const e of envs)assert.ok(scopes.includes(origin+routes[e]),'scope '+e);
 const cachesList=await pages.main.evaluate(()=>caches.keys());
 for(const e of envs)assert.ok(cachesList.some(n=>n.startsWith('finrate-full-restart:'+origin+routes[e]+':')),'cache '+e);
 await ctx.setOffline(true);
 for(const p of Object.values(pages)){await p.reload();await ready(p);}
 assert.deepEqual(errors,[]);
 console.log('three environments: distinct datasets, demo databases, modes, reset isolation, manifest ids, scopes, caches and offline reload PASS');
}finally{await browser?.close();server.close();}
