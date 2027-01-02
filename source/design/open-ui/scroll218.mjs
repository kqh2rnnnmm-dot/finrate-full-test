import assert from 'node:assert/strict';
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {resolve,extname} from 'node:path';import {chromium} from 'playwright';import binary from '@sparticuz/chromium';
const root=resolve(process.env.PAGES_CANDIDATE||'../../pages-candidate');const base='/finrate-full-test/',route=base+'experiment/design/open-ui/';
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.json':'application/json'};
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;if(!path.startsWith(base)){res.writeHead(404).end();return}let file=path.slice(base.length);if(!file||file.endsWith('/'))file+='index.html';const target=resolve(root,file);if(!target.startsWith(root+'/')){res.writeHead(404).end();return}try{const bytes=await readFile(target);res.writeHead(200,{'Content-Type':types[extname(target)]||'application/octet-stream'}).end(bytes)}catch{res.writeHead(404).end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
const intersects=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
try{browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(a=>a!=='--single-process')});
 for(const [width,height,theme] of [[390,844,"dark"]]){
  const ctx=await browser.newContext({viewport:{width,height},colorScheme:theme,isMobile:width<500,hasTouch:width<500,reducedMotion:'no-preference'});const p=await ctx.newPage();let errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port+route+'?demo=1');await p.waitForFunction(()=>document.querySelectorAll('.frx-pad').length===1);await p.locator('.frx-pad').waitFor();const menu=p.locator('.fr-persistent-menu');const original=await menu.boundingBox();assert.ok(original);
 p.setDefaultTimeout(4500);await p.addLocatorHandler(p.locator('dialog[data-help-tip][open]'),async tip=>{await tip.getByRole('button',{name:'Понятно',exact:true}).click()});
 p.on('pageerror',e=>console.log(e.message))
 const tap=async s=>{await p.locator(s).first().click();await p.waitForTimeout(460);};
await tap('.frx-open');await tap('[data-action=tab-summary]');await tap('[data-section-action=trend-summary]');const chart=p.locator('.ring211:visible');const month=p.locator('.fr-month-title:visible'),start=await month.innerText();
await tap('.fr-month [data-id="-1"]');assert.notEqual(await month.innerText(),start);
await tap('.fr-month [data-id="1"]');assert.equal(await month.innerText(),start);
const {x,y,width:w}=await chart.boundingBox(),first=p.locator('[data-month-list]:visible .fr-summary-category').first(),label=await first.innerText();

const sess=await p.context().newCDPSession(p);
const touch=(type,a,b)=>sess.send('Input.dispatchTouchEvent',{type,touchPoints:a?[{x:x+w*a,y:y+w*b}]:[]});
for(const dx of [.5,.12]){
await chart.evaluate(el=>el.closest('.np-body').scrollTop=0);
await p.waitForTimeout(350);
await touch('touchStart',dx,.6);
for(let j=1;j<=8;j++){await touch('touchMove',dx,.6-j*.06);await p.waitForTimeout(28)}
await touch('touchEnd');await p.waitForTimeout(350);
const scroll=await chart.evaluate(el=>el.closest('.np-body').scrollTop);console.log(scroll);assert.ok(scroll>20);
assert.equal(await first.innerText(),label)
}
await chart.evaluate(el=>el.closest('.np-body').scrollTop=0);
await p.waitForTimeout(300);
await touch('touchStart',.12,.5);await p.waitForTimeout(440);
assert.equal(await chart.locator('.lift219').count(),1);
const picked=await chart.innerText();
for(let j=1;j<=8;j++)await touch('touchMove',.12+j*.02,.50-j*.04);
await touch('touchEnd');await p.waitForTimeout(400);
assert.notEqual(await chart.innerText(),picked);
assert.notEqual(await first.innerText(),label);
assert.equal(await chart.evaluate(el=>el.closest('.np-body').scrollTop),0);
const held=await chart.innerText();
await touch('touchStart',.88,.5);await touch('touchMove',.88,.25);await touch('touchMove',.88,.1);await touch('touchEnd');await p.waitForTimeout(450);
assert.ok(await chart.evaluate(el=>el.closest('.np-body').scrollTop)>0);
assert.equal(await chart.innerText(),held);
await chart.locator('button').tap();await p.waitForTimeout(360);
await chart.evaluate(el=>el.closest('.np-body').scrollTop=0);
await touch('touchStart',.12,.5);await touch('touchEnd');await p.waitForTimeout(420);
assert.equal(await chart.locator('.lift219').count(),1);
assert.deepEqual(errors,[]);
}
}finally{await browser.close();server.close()}
