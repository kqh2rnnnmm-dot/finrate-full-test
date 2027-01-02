import assert from 'node:assert/strict';
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {resolve,extname} from 'node:path';import {chromium} from 'playwright';import binary from '@sparticuz/chromium';
const root=resolve(process.env.PAGES_CANDIDATE||'../../pages-candidate');const base='/finrate-full-test/',route=base+'experiment/design/open-ui/';
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.json':'application/json'};
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;if(!path.startsWith(base)){res.writeHead(404).end();return}let file=path.slice(base.length);if(!file||file.endsWith('/'))file+='index.html';const target=resolve(root,file);if(!target.startsWith(root+'/')){res.writeHead(404).end();return}try{let bytes=await readFile(target);
if(target.endsWith('.js'))bytes=bytes.toString().replaceAll('u.map((w,$)=>`<button type="button" class="fr-period-choice"', 'u.map((v,j)=>({...v,income:[0,10000,12000,0,0,0][j],expense:[0,0,4000,-8000,0,16000][j]})).map((w,$)=>`<button type="button" class="fr-period-choice"').replaceAll('E=w=>Math.abs(w)/c*100+"%"','E=w=>Math.abs(w)/16000*100+"%"');
res.writeHead(200,{'Content-Type':types[extname(target)]||'application/octet-stream'}).end(bytes)}catch{res.writeHead(404).end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
const intersects=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
try{browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(a=>a!=='--single-process')});
 for(const [width,height,theme] of [[390,844,"dark"],[320,568,"light"]]){
  const ctx=await browser.newContext({viewport:{width,height},colorScheme:theme,isMobile:width<500,hasTouch:width<500,reducedMotion:'no-preference'});const p=await ctx.newPage();let errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port+route+'?demo=1');await p.waitForFunction(()=>document.querySelectorAll('.frx-pad').length===1);await p.locator('.frx-pad').waitFor();const menu=p.locator('.fr-persistent-menu');const original=await menu.boundingBox();assert.ok(original);
 p.setDefaultTimeout(4500);await p.addLocatorHandler(p.locator('dialog[data-help-tip][open]'),async tip=>{await tip.getByRole('button',{name:'Понятно',exact:true}).click()});
 p.on('pageerror',e=>console.log(e.message))
 const tap=async s=>{await p.locator(s).first().click();await p.waitForTimeout(460);};
await tap('.frx-open');await tap('[data-action=tab-summary]');
const bars=await p.locator('.fr-trend-bars').evaluateAll(els=>els.map(el=>[el.dataset.stack,...[...el.querySelectorAll('i')].filter(x=>x.offsetHeight).map(x=>getComputedStyle(x).borderRadius)]));
console.log(bars);
assert.deepEqual(bars,[['empty'],['income','6px'],['both','6px 6px 0px 0px','0px 0px 6px 6px'],['expense','6px'],['empty'],['expense','6px']]);
assert.deepEqual(errors,[]);
}
}finally{await browser.close();server.close()}
