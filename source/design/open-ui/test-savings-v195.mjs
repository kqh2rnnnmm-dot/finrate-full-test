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
js=js.replace('var ym=e=>','globalThis.frSavingsTest={add:frSavingsAdd,goals:Jt,available:zi,month:gr,create:Vi,operation:Ar,cancel:Ja,funding:Nd,incomeLinks:Od,monthlyGoals:gm};var ym=e=>');
// Start the old Full fixture only in this temporary test bundle, then reopen its ledger in default Lite.
js=js.replace('jf(Ya.dataset.initialMode==="lite",!1)','jf(!location.search.includes("legacyFull=1")&&Ya.dataset.initialMode==="lite",!1)');
let hooks=0;
js=js.replaceAll('case"goal-fund":return Nt(',()=>{const doc=hooks++===0?'Re':'Fe';return 'case"goal-fund":globalThis.frSavingsTest.snapshot=()=>structuredClone('+doc+'());return Nt('});
assert.equal(hooks,2);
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
 await page.goto(url+'/?demo=1&legacyFull=1');await page.locator('.frx-pad').waitFor({state:'visible'});
 async function openGoal(){
   await page.locator('.fr-persistent-menu').click();
   await page.getByText('Планы и отчёты',{exact:true}).click();
   await page.getByText('Накопления',{exact:true}).first().click();
   await page.getByText('На поездку',{exact:true}).click();
 }
 async function fund(source){
   await page.getByRole('button',{name:'Пополнить накопление',exact:true}).click();
   await page.getByRole('button',{name:source,exact:true}).click();
 }
 async function snapshot(name='На поездку'){return page.evaluate(name=>{let t=frSavingsTest,d=t.snapshot(),goal=t.goals(d).find(g=>g.name===name),v=t.available(d),month=new Date().toISOString().slice(0,7),m=t.month(d,month),monthlyGoals=t.monthlyGoals(d,month);return{d,goal,v,m,monthlyGoals}},name);}
 async function submit(amount,note){
   await page.locator('input[name=amount]').fill(String(amount));await page.locator('input[name=note]').fill(note);
   await page.getByRole('button',{name:'Сохранить',exact:true}).click();
   await page.getByRole('button',{name:'Пополнить накопление',exact:true}).waitFor({state:'visible',timeout:5000});
 }
 await openGoal();await fund('Из имеющихся средств');
 const initial=await snapshot();
 await submit(100,'test existing');const existing=await snapshot();
 assert.equal(existing.goal.accumulated,initial.goal.accumulated+10000);
 assert.equal(existing.v.actual,initial.v.actual);assert.equal(existing.v.reserved,initial.v.reserved+10000);
 assert.equal(existing.m.income,initial.m.income);assert.equal(existing.d.operations.length,initial.d.operations.length);
 await fund('Ранее накопленные');await submit(200,'test prior');const prior=await snapshot();
 assert.equal(prior.goal.accumulated,existing.goal.accumulated+20000);
 assert.equal(prior.v.actual,existing.v.actual);assert.equal(prior.v.reserved,existing.v.reserved);
 assert.equal(prior.m.income,existing.m.income);assert.equal(prior.m.reservedForMonth,existing.m.reservedForMonth);
 await fund('Новое поступление');
 await page.getByRole('button',{name:'Счёт нового поступления'}).click();await page.locator('.fr-press-label[title="Основная карта"]').click();
 await submit(300,'test fresh tracked');const fresh=await snapshot();
 assert.equal(fresh.goal.accumulated,prior.goal.accumulated+30000);assert.equal(fresh.v.actual,prior.v.actual+30000);assert.equal(fresh.v.reserved,prior.v.reserved+30000);
 assert.equal(fresh.m.income,prior.m.income+30000);assert.equal(fresh.d.operations.length,prior.d.operations.length+1);
 await fund('Новое поступление');await submit(400,'test fresh accountless');const accountless=await snapshot();
 assert.equal(accountless.goal.accumulated,fresh.goal.accumulated+40000);assert.equal(accountless.v.actual,fresh.v.actual);assert.equal(accountless.v.reserved,fresh.v.reserved);
 assert.equal(accountless.m.income,fresh.m.income+40000);assert.equal(accountless.d.operations.length,fresh.d.operations.length+1);
 await fund('Только в копилку');await submit(500,'test only savings');const only=await snapshot();
 assert.equal(only.goal.accumulated,accountless.goal.accumulated+50000);assert.equal(only.v.actual,accountless.v.actual);assert.equal(only.v.reserved,accountless.v.reserved);assert.equal(only.m.income,accountless.m.income);assert.equal(only.m.result,accountless.m.result);
 assert.equal(only.d.operations.length,accountless.d.operations.length);assert.equal(only.monthlyGoals.find(x=>x[0]==='На поездку')[1],accountless.monthlyGoals.find(x=>x[0]==='На поездку')[1]+50000);
 // Real ledger API edits and cancels the linked income in a cloned demo fixture; no phantom reserve.
 const editResult=await page.evaluate(()=>{
  const t=frSavingsTest,d=t.snapshot(),goal=t.goals(d).find(g=>g.name==='На поездку'),entry=d.monthBudget.assignments.find(a=>a.note==='test fresh tracked'),op=d.operations.find(o=>o.id===entry.operationId);
  const baseline=goal.accumulated,auto=t.funding(d,goal,t.incomeLinks(d)).filter(a=>a.source==='automatic').reduce((s,a)=>s+a.amount,0);
  const linkedProjection=t.funding(d,goal,[...t.incomeLinks(d),{date:op.date,amount:op.amount,operationId:op.id}]).filter(a=>a.source==='automatic').reduce((s,a)=>s+a.amount,0);
  t.operation(d,{...op,amount:15000,allocations:[{categoryId:null,amount:15000}]},{editId:op.id,editBase:JSON.stringify(op)});
  const edited=t.goals(d).find(g=>g.name==='На поездку').accumulated;
  const editIncome=t.month(d,op.date.slice(0,7)).income;
  t.cancel(d,op.id);const cancelled=t.goals(d).find(g=>g.name==='На поездку').accumulated;
  const cancelIncome=t.month(d,op.date.slice(0,7)).income;
  const autoAfter=t.funding(d,goal,t.incomeLinks(d)).filter(a=>a.source==='automatic').reduce((s,a)=>s+a.amount,0);
  return {baseline,edited,cancelled,editIncome,cancelIncome,auto,autoAfter,linkedProjection}
 });
 assert.equal(editResult.edited,editResult.baseline-15000);assert.equal(editResult.cancelled,editResult.baseline-30000);assert.equal(editResult.editIncome-editResult.cancelIncome,15000);assert.equal(editResult.auto,editResult.autoAfter);assert.equal(editResult.auto,editResult.linkedProjection);
 await page.getByRole('button',{name:'Вернуть из накопления',exact:true}).click();await submit(50,'test release');const released=await snapshot();
 assert.equal(released.goal.accumulated,only.goal.accumulated-5000);assert.equal(released.v.actual,accountless.v.actual);assert.equal(released.v.reserved,accountless.v.reserved-5000);assert.equal(released.m.income,accountless.m.income);
 assert.equal(released.d.operations.length,accountless.d.operations.length);assert.equal(await page.getByText('test release',{exact:true}).count(),1);
 await fund('Из имеющихся средств');
 await page.locator('input[name=amount]').fill('999999999');await page.getByRole('button',{name:'Сохранить',exact:true}).click();await page.getByText('Для назначения не хватает доступных средств.',{exact:true}).waitFor({state:'visible'});assert.deepEqual((await snapshot()).d,released.d);
 // Reload and verify persisted goal history, then switch shared ledger into Lite mode.
 await page.reload();await page.locator('.frx-pad').waitFor({state:'visible'});await openGoal();
 assert.equal(await page.getByText('test release',{exact:true}).count(),1);
 await page.goto(url+'/?demo=1');await page.locator('.frx-pad').waitFor({state:'visible'});
 assert.equal(await page.locator('#finrate').getAttribute('data-edition'),'lite');
 await page.locator('.fr-persistent-menu').click();assert.equal(await page.locator('.fr-mode').count(),0);
 await page.getByText('Накопления',{exact:true}).first().click();await page.getByText('На поездку',{exact:true}).click();
 await fund('Из имеющихся средств');assert.deepEqual((await snapshot()).d,released.d);
 await submit(25,'test Lite');const lite=await snapshot();assert.equal(lite.goal.accumulated,released.goal.accumulated+2500);
 page=await context.newPage();await page.goto(url);await page.locator('.frx-pad').waitFor({state:'visible'});
 await page.locator('.fr-persistent-menu').click();await page.getByText('Накопления',{exact:true}).first().click();await page.getByRole('button',{name:'Создать цель',exact:true}).click();
 await page.locator('input[name=name]').fill('Отдельная цель');await page.locator('input[name=target]').fill('10000');await page.locator('input[name=initial]').fill('1000');
 await page.getByRole('button',{name:'Сохранить',exact:true}).click();await page.getByText('Отдельная цель',{exact:true}).click();
 await fund('Только в копилку');const emptyPrior=await snapshot('Отдельная цель');assert.equal(emptyPrior.d.accounts.length,0);assert.equal(emptyPrior.goal.accumulated,100000);assert.equal(emptyPrior.v.actual,0);assert.equal(emptyPrior.v.reserved,0);assert.equal(emptyPrior.m.income,0);assert.equal(emptyPrior.m.reservedForMonth,0);
 await submit(750,'test empty only');const emptyOnly=await snapshot('Отдельная цель');assert.equal(emptyOnly.goal.accumulated,175000);assert.equal(emptyOnly.m.income,0);assert.equal(emptyOnly.v.actual,0);assert.equal(emptyOnly.d.operations.length,0);assert.equal(emptyOnly.monthlyGoals.find(x=>x[0]==='Отдельная цель')[1],75000);
 await fund('Новое поступление');await submit(250,'test empty fresh');const emptyFresh=await snapshot('Отдельная цель');assert.equal(emptyFresh.goal.accumulated,200000);assert.equal(emptyFresh.m.income,25000);assert.equal(emptyFresh.v.actual,0);assert.equal(emptyFresh.v.reserved,0);assert.equal(emptyFresh.d.operations.length,1);
 console.log('Savings v195 combined UI: existing / prior / tracked and accountless receipts / only savings / release / overdraw / income edit and cancel / automatic allocation / reload / Full-Lite / accountless initial goal all PASS');
}finally{await browser?.close();server.close();await rm(root,{recursive:true,force:true});}
