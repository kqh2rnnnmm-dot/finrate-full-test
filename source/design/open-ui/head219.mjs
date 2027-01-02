import assert from 'node:assert/strict';
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {resolve,extname} from 'node:path';import {chromium} from 'playwright';import binary from '@sparticuz/chromium';
const root=resolve(process.env.PAGES_CANDIDATE||'../../pages-candidate');const base='/finrate-full-test/',route=base+'experiment/design/open-ui/';
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.json':'application/json'};
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;if(!path.startsWith(base)){res.writeHead(404).end();return}let file=path.slice(base.length);if(!file||file.endsWith('/'))file+='index.html';const target=resolve(root,file);if(!target.startsWith(root+'/')){res.writeHead(404).end();return}try{const bytes=await readFile(target);res.writeHead(200,{'Content-Type':types[extname(target)]||'application/octet-stream'}).end(bytes)}catch{res.writeHead(404).end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
const intersects=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
try{browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(a=>a!=='--single-process')});
 for(const [width,height,theme] of [[320,568,"light"],[390,844,"dark"]]){
  const ctx=await browser.newContext({viewport:{width,height},colorScheme:theme,isMobile:width<500,hasTouch:width<500,reducedMotion:'no-preference'});const p=await ctx.newPage();let errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port+route+'?demo=1');await p.waitForFunction(()=>document.querySelectorAll('.frx-pad').length===1);await p.locator('.frx-pad').waitFor();const menu=p.locator('.fr-persistent-menu');const original=await menu.boundingBox();assert.ok(original);
 p.setDefaultTimeout(7500);await p.addLocatorHandler(p.locator('dialog[data-help-tip][open]'),async tip=>{await tip.getByRole('button',{name:'Понятно',exact:true}).click()});
 p.on('pageerror',e=>console.log(e.stack))
 const dlg=p.locator('dialog.quick208[open]');
await p.locator('[data-number="5"]').tap();
await p.locator('.frx-picks [data-step="0"]').click({delay:420});await dlg.waitFor();console.log(await dlg.innerText());
await p.waitForTimeout(350);
await p.evaluate(()=>{window.ys={};function tick(){let a=document.querySelector('.fr-screen:not(.old-frame) .fr-title');if(a){let b=a.getBoundingClientRect();(ys[a.innerText]??=[]).push(b.x+b.width/2)}requestAnimationFrame(tick)}tick()})
await dlg.locator('.more213').tap();await p.waitForTimeout(590);
await p.locator('.settings213 .fr-section-nav').first().tap();await p.waitForTimeout(520);
await p.locator('.fr-back').first().tap();await p.waitForTimeout(520);
const frames=await p.evaluate(()=>ys);for(const key of ["Настройки категории","Название"]){const v=frames[key];assert.ok(v?.length>2);assert.ok(Math.max(...v)-Math.min(...v)<1,key)}assert.deepEqual(errors,[]);
}
}finally{await browser.close();server.close()}
