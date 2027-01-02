import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import { chromium } from 'playwright';
import binary from '@sparticuz/chromium';
import { buildOpenUi195 } from './build-v195.mjs';
const root=await mkdtemp(join(tmpdir(),'finrate-savings-'));
await buildOpenUi195(root,{verifyIndex:false});
const active=JSON.parse(await readFile(join(root,'version.json'),'utf8')).id;
let js=await readFile(join(root,'app-'+active+'.js'),'utf8');
// Test hook in ephemeral candidate only: real production archive and deployed files remain untouched.
js=js.replace('var ym=e=>','globalThis.frSavingsTest={balance221,anchor221,Ku,Ra:(...a)=>Ra(...a),Ut,save219:p=>qu(p),load219:(b,p)=>Fu(b,p),doc:()=>vo(),es,wi,ac,oc,Pn,kr,add:frSavingsAdd,goals:Jt,available:zi,month:gr,create:Vi,operation:Ar,cancel:Ja,funding:Nd,incomeLinks:Od,monthlyGoals:gm};var ym=e=>');
await writeFile(join(root,'app-'+active+'.js'),js);
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.json':'application/json'};
const server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname;const file=join(root,p==='/'?'index.html':p);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'}).end(await readFile(file))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try {
 browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(a=>a!=='--single-process')});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
 let page=await context.newPage();page.on('pageerror',e=>console.error('PAGEERROR',e.message));
 const url='http://127.0.0.1:'+server.address().port;
 await page.goto(url+'/');await page.locator('.frx-pad').waitFor({state:'visible'});
await page.evaluate(()=>{
 const t=frSavingsTest,now=t.Ut(),snap=()=>structuredClone(t.doc());
 const expect=(n,v)=>{if(n!==v)throw Error(JSON.stringify([n,v]))};
 let d=snap();expect(t.balance221(d),null);
 const put=(kind,amount,date=now)=>d.operations.push({id:String(d.operations.length),accountId:null,kind,date,amount,allocations:[{amount,categoryId:null}]});
 put('expense',250000);put('expense',85000);put('income',8000000);put('expense',1000000);
 const read=()=>t.balance221(d).total;
 d.balance221=t.anchor221(d,6000000,now,new Map());expect(read(),12665000);
 d.balance221=t.anchor221(d,12665000,null,null);expect(read(),12665000);
 put('expense',20000,'2024-01-01');expect(read(),12665000);put('expense',20000);expect(read(),12645000);
 d.operations.at(-1).cancelled=true;expect(read(),12665000);
 d=snap();d.balance221=t.anchor221(d,0,null,new Map());expect(read(),0);
 d.accounts=[{id:'card',opening:0,financeType:'credit',credit:{limit:1000000,grace:{mode:'days',days:40}}}];
 put('expense',300000);Object.assign(d.operations.at(-1),{accountId:'card',creditDueDate:'2030-01-01'});expect(read(),0);
 put('transfer',300000);Object.assign(d.operations.at(-1),{accountId:'cash',toAccountId:'card'});expect(read(),-300000);
});
page.setDefaultTimeout(5000)
await page.addLocatorHandler(page.locator('dialog[data-help-tip][open]'),async tip=>tip.getByText('Понятно',{exact:true}).click());
const tap=async s=>{await page.locator(s).first().click();await page.waitForTimeout(310)};
const txt=async s=>{await page.getByText(s,{exact:true}).first().click();await page.waitForTimeout(300)};

const check=async(...want)=>assert.deepEqual(await page.evaluate(()=>{let t=frSavingsTest,x=t.balance221(t.doc());return [x.total,x.reserved,x.free]}),want.map(x=>x*100));
await page.evaluate(()=>{const t=frSavingsTest;return t.Ra('savings.create',d=>t.create(d,{id:'goal-test',name:'Отпуск',target:8000000,due:'2030-01-01',today:t.Ut()}))});
await tap('.frx-open');await tap('[data-action=tab-summary]');await tap('.bal221');
await page.locator('[name=amount]').fill('100000');await tap('[type=submit]');await tap('[data-section-action=bal-save]');await check(100000,0,100000)
await page.reload(); await tap('.fr-persistent-menu'); await txt('Накопления');await txt('Отпуск');await txt('Пополнить накопление');await txt('Из имеющихся средств');await page.locator('[name=amount]').fill('20000');await tap('[type=submit]');await check(100000,20000,80000);
await txt('Потратить из накопления');
for(const n of '10000')await page.locator('[data-number="'+n+'"]').click();

await txt('Выбрать категорию');await txt('Продукты');
await page.getByText(/Из накопления «Отпуск»/).waitFor();await txt('Сохранить');await check(90000,10000,80000);
await page.evaluate(async()=>{const t=frSavingsTest;window.backup=await t.save219('balance test 221');await t.Ra('operation.cancel',d=>t.cancel(d,d.balance221.links[0].id))});
await check(100000,20000,80000);
await page.evaluate(()=>frSavingsTest.load219(backup,'balance test 221'));await page.reload();await page.locator('.frx-pad').waitFor();await check(90000,10000,80000);
console.log('purchase, cancellation, restore PASS')
}finally{await browser.close();server.close();await rm(root,{recursive:true,force:true})}
