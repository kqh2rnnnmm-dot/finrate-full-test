import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve,join,extname} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import binary from '@sparticuz/chromium';
import {buildOpenUi194} from './build-v194.mjs';
import {buildOpenUi195} from './build-v195.mjs';
for(const source of [194,213,214,215,216,217,218,219,220]){
const tmp=await mkdtemp(join(tmpdir(),'fr-v195-update-'));
const old=join(tmp,'old'),next=join(tmp,'next');if(source===194)await buildOpenUi194(old,{verifyIndex:false});else await buildOpenUi195(old,{baseline:source===213,previous220:source===220,previous219:source===219,previous218:source===218,previous217:source===217,previous216:source===216,previous215:source===215,previousBeta:source===214,verifyIndex:false});await buildOpenUi195(next);
let served=old;const route='/finrate-full-test/experiment/design/open-ui/';
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.json':'application/json'};
const server=createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(!p.startsWith(route)){res.writeHead(404).end();return}const name=p.slice(route.length)||'index.html',file=resolve(served,name);if(!file.startsWith(served+'/')){res.writeHead(404).end();return}try{const bytes=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(bytes)}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+route;
let browser;
const revision=p=>p.evaluate(()=>new Promise((resolve,reject)=>{let req=indexedDB.open('finrate-env:experiment-open-ui:finrate-motion-demo-v1');req.onerror=()=>reject(req.error);req.onsuccess=()=>{let db=req.result,r=db.transaction('vault','readonly').objectStore('vault').get('active');r.onsuccess=()=>{db.close();resolve(r.result)};r.onerror=()=>reject(r.error)}}));
const boot=async(p,ver)=>{await p.locator('.frx-pad').waitFor({timeout:25000});assert.equal(await p.locator('#finrate').getAttribute('data-release'),ver===220?'0.3.0':ver===219?'0.3.0-rc.1':ver===218?'0.3.0-beta.5':ver===217?'0.3.0-beta.4':ver===216?'0.3.0-beta.3':ver===215?'0.3.0-beta.2':ver===214?'0.3.0-beta.1':ver==='beta'?'0.4.0-beta.1':'0.2.0-review.'+ver)};
try{
 browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(a=>a!=='--single-process')});const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'?demo=1');await boot(p,source);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await p.addLocatorHandler(p.locator("dialog[data-help-tip][open]"),async tip=>tip.getByText("Понятно",{exact:true}).click());
 for(const n of ['4','5'])await p.locator('[data-number="'+n+'"]').click();await p.getByRole('button',{name:'Продукты',exact:true}).click();await p.getByRole('button',{name:'Сохранить',exact:true}).click();await boot(p,source);const before=await revision(p);
 served=next;await p.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();if(r.installing)await new Promise(resolve=>{let w=r.installing;w.addEventListener('statechange',()=>{if(w.state!=='installing')resolve()})})});
 await p.getByRole('button',{name:'Обновить',exact:true}).waitFor({timeout:25000});await boot(p,source);
 await p.getByRole('button',{name:'Позже',exact:true}).click();await boot(p,source);assert.deepEqual(await revision(p),before);
 // Reopen the deferred update via the actual settings step.
 await p.getByRole('button',{name:'Открыть меню',exact:true}).click();await p.getByText('Настройки и помощь',{exact:true}).click();await p.getByRole('button',{name:'Обновление приложения',exact:true}).click();await p.getByRole('button',{name:'Обновить',exact:true}).waitFor({timeout:25000});await p.getByRole('button',{name:'Обновить',exact:true}).click();
 await p.waitForFunction(()=>document.getElementById('finrate')?.dataset.release==='0.4.0-beta.1',{},{timeout:25000});await boot(p,'beta');assert.deepEqual(await revision(p),before);await ctx.setOffline(true);await p.reload();await boot(p,'beta');assert.deepEqual(await revision(p),before);assert.deepEqual(errors,[]);
 console.log('v'+source+' -> 0.4.0-beta.1 explicit update: postponement retains old version; accept opens new; demo ledger unchanged, offline reopens PASS');
}finally{await browser?.close();server.close();await rm(tmp,{recursive:true,force:true})}


}
