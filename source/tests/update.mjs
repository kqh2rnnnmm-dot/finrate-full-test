import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {appendFile,copyFile,cp,mkdir,mkdtemp,readFile,rm,symlink} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import binary from '@sparticuz/chromium';
import {scope,serveFixture,fixture} from './fixture-server.mjs';

const oldReleases={legacy:'0097d580584a6456f9ec9453d613bb17a420bbd2',published:'8fd14ef2dd5951069b03022751cf076738da8819',previous:'0a0fd28c7db8f2e50361b34ff4776f5a2d210cc6',test14:'0487f7493bfa057d0923c0b457d551f0019f84cf',test16:'dd315103da45e441441d4a8a041962a862c84fff',test19:'4fa47a49c806fea774ab2673a0344004fb7f40a3',test20:'fcb60ffaa2779cc0cad501a5a3a367007c2ece6e',test21:'1ad1c50a15057526f0087034b740f867681e97ed',test22:'1410b6f3df276814d1f9df35fdb603caf801e8e4',test23:'52fc54f52ca874df2303111c3f6ec02d134466ea'};
oldReleases.test24=process.env.FINRATE_TEST24_COMMIT||'7dd23d21d27004a4b893dfc22b289d7b6bc010e1';
oldReleases.test26='d35e9c3263275552f1a42c7d1a8d7561ff20c43a';
oldReleases.test25='db3be085ad66f5dbbff4570df710877d77b059fe';
const work=await mkdtemp(join(tmpdir(),'finrate-update-'));
const results=process.env.FINRATE_UPDATE_SCREENSHOTS || 'verification/visual-patch';
const readBuild=async path=>JSON.parse((await readFile(join(path,'sw.js'),'utf8')).match(/const build = (.*);/)[1]);
const A=await readBuild('site');
await cp('src',join(work,'src'),{recursive:true});
for(const file of ['build.mjs','package.json'])await copyFile(file,join(work,file));
await symlink(resolve('node_modules'),join(work,'node_modules'),'dir');
await appendFile(join(work,'src/styles.css'),'\n/* Same release, second test build. */\n');
execFileSync(process.execPath,['build.mjs'],{cwd:work,env:{...process.env,FINRATE_BUILD_DIR:join(work,'site')}});
const B=await readBuild(join(work,'site'));
assert.equal(B.release,A.release);
assert.notEqual(B.id,A.id);

let served='A';
let incomplete=false;
const oldBytes=new Map();
const mime={html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',png:'image/png',webp:'image/webp',webmanifest:'application/manifest+json'};
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(serveFixture(path,res))return;
  const name=path.slice(scope.length)||'index.html';
  if(!path.startsWith(scope)||!/^[a-z0-9-]+\.(html|js|css|png|webp|webmanifest)$/.test(name))return res.writeHead(404).end();
  try{
    if(incomplete&&name==='styles-'+B.id+'.css')return res.writeHead(503).end();
    const revision=oldReleases[served],key=served+'/'+name;
    if(revision&&!oldBytes.has(key))oldBytes.set(key,execFileSync('git',['show',revision+':'+name],{stdio:['ignore','pipe','ignore']}));
    const data=revision?oldBytes.get(key):await readFile(join(served==='A'?'site':join(work,'site'),name));
    res.writeHead(200,{'Content-Type':mime[name.split('.').at(-1)],'Cache-Control':'no-store'}).end(data);
  }catch{res.writeHead(404).end();}
});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
const url='http://127.0.0.1:'+server.address().port+scope;
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(arg=>arg!=='--single-process')});
const options={viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'};
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const noOffer=async page=>assert.equal(await button(page,'Обновить').isVisible(),false);
const root=page=>page.locator('#finrate');
const ready=page=>page.waitForFunction(()=>!!navigator.serviceWorker.controller);
const update=page=>page.evaluate(async()=>{
  const r=await navigator.serviceWorker.ready;
  await r.update();
  if(r.installing)await new Promise(resolve=>{
    const worker=r.installing;
    worker.addEventListener('statechange',()=>{if(worker.state!=='installing')resolve();});
  });
});
const shot=(page,name)=>page.locator('.fr-app').screenshot({path:join(results,name+'.png'),animations:'disabled'});
async function coherent(page,info){
  assert.equal(await root(page).getAttribute('data-build'),info.id);
  assert.equal(await root(page).getAttribute('data-release'),info.release);
  assert.equal(await page.locator('script[src]').getAttribute('src'),'./app-'+info.id+'.js');
  assert.equal(await page.locator('link[rel=stylesheet]').getAttribute('href'),'./styles-'+info.id+'.css');
}
async function report(page,action){
  await button(page,'Сводка').click();
  const current=page.locator('[data-section-action=trend-month][aria-current]');
  if(await current.getAttribute('aria-pressed')!=='true')await current.click();
  await page.locator('[data-section-action=trend-summary]').click();
  await page.locator('.fr-drawer-handle').click();
  await page.locator('[data-section-action='+action+']').click();
}
async function record(page,n,category,account,{legacy=false}={}){
  const dismiss=async()=>{
    if(await button(page,'Понятно').isVisible())await button(page,'Понятно').click();
  };
  await page.locator('[data-entry=income]').click();
  if(!legacy){
    await dismiss();
    if(await button(page,'Другой доход').isVisible())await button(page,'Другой доход').click();
    await dismiss();
  }
  for(const digit of String(n))await button(page,digit).click();
  if(legacy){
    await button(page,'Далее').click();
    await button(page,category).click();
    await button(page,'Сегодня').click();
    await page.locator('[data-account]').filter({hasText:account}).click();
  }else{
    await page.locator('[data-action=quick-category]').filter({hasText:category}).click();
    await dismiss();
    await button(page,'Выбрать счёт операции').click();
    await page.locator('[data-account]').filter({hasText:account}).click();
  }
  await button(page,'Сохранить').click();
}
try{
  await mkdir(results,{recursive:true});
  const context=await browser.newContext(options);
  const page=await context.newPage();
  page.setDefaultTimeout(12000);
  await page.goto(url);
  await ready(page);await button(page,'Сводка').waitFor();await noOffer(page);
  await shot(page,'V12-clean-home');
  await button(page,'Сводка').click();
  await page.getByRole('heading',{name:'Доходы и расходы по месяцам'}).waitFor();
  await shot(page,'V12-clean-summary');
  const empty=await fixture(page,url);
  assert.deepEqual([empty.accounts,empty.operations,empty.events,empty.goals,empty.plans,empty.payments],[[],[],[],[],[],[]]);
  assert.equal(empty.categories.length,11);
  assert.equal(empty.total,0);

  await page.goto(url);
  await button(page,'Открыть меню').click();
  await page.getByText('Учёт',{exact:true}).click();
  await button(page,'Счета и кошельки').click();
  await page.locator('[data-section-action=account-new]').waitFor();
  await shot(page,'V12-clean-accounts');
  await page.locator('[data-section-action=account-new]').click();
  await page.locator('[data-section-action=account-type-set][data-id=bank]').click();
  await page.getByRole('textbox',{name:'Название'}).fill('Первый счёт');
  await button(page,'Сохранить').click();
  await page.getByRole('heading',{name:'Первый счёт',exact:true}).waitFor();
  await page.goto(url);
  await record(page,32,'Зарплата','Первый счёт');
  await button(page,'Сводка').waitFor();
  const stored=await fixture(page,url);
  assert.equal(stored.operations[0].amount,3200);
  assert.equal(stored.accounts.length,1);
  assert.equal(stored.categories.length,11);
  assert.equal(stored.datasetId,empty.datasetId);
  await page.goto(url);await coherent(page,A);await noOffer(page);
  await update(page);await noOffer(page);

  const other=await context.newPage();
  await other.goto(url);await coherent(other,A);
  await page.locator('[data-entry=income]').click();await button(page,'7').click();
  await other.locator('[data-entry=income]').click();await button(other,'8').click();

  served='B';incomplete=true;
  await update(page);
  await noOffer(page);await coherent(page,A);
  assert.equal(await page.evaluate(async()=>!!(await navigator.serviceWorker.ready).waiting),false);
  incomplete=false;
  await update(page);
  await page.getByText('Доступна версия '+B.release+' · '+B.id.slice(0,8),{exact:true}).waitFor();
  await coherent(page,A);
  await shot(page,'V11-update-waiting');
  const offlineTab=await context.newPage();
  await context.setOffline(true);
  await offlineTab.goto(url);
  await coherent(offlineTab,A);
  await button(offlineTab,'Сводка').waitFor();
  await context.setOffline(false);
  await offlineTab.close();

  await button(page,'Обновить').click();
  await page.getByRole('heading',{name:'Выйти без сохранения?'}).waitFor();
  await shot(page,'V11-update-draft');
  await button(page,'Вернуться к редактированию').click();
  assert.match(await page.locator('output').innerText(),/7/);
  await coherent(page,A);
  await button(page,'Обновить').click();
  await button(page,'Выйти без сохранения').click();
  await page.getByText('Обновлено до '+B.release+' · '+B.id.slice(0,8),{exact:true}).waitFor();
  await coherent(page,B);
  await shot(page,'V11-update-applied');
  const toast=page.locator('.fr-update-toast[data-visible=true]');
  await toast.waitFor();
  const toastBox=await toast.boundingBox();
  const toastX=toastBox.x+toastBox.width/2;
  const toastY=toastBox.y+toastBox.height/2;
  await page.mouse.move(toastX,toastY);
  await page.mouse.down();
  await page.mouse.move(toastX,toastY-40,{steps:4});
  await page.mouse.up();
  await toast.waitFor({state:'hidden',timeout:800});
  await button(page,'Открыть меню').click();
  assert.match(await page.locator('.fr-version').innerText(),new RegExp(B.id.slice(0,8)));
  await page.getByText('Настройки и помощь',{exact:true}).click();
  await button(page,'Обновление приложения').click();
  await page.getByText('У вас установлена актуальная версия.',{exact:true}).waitFor();
  const banner=page.locator('.fr-update-banner');
  assert.equal(await banner.getByRole('button',{name:'Позже',exact:true}).count(),0);
  await banner.getByRole('button',{name:'Закрыть',exact:true}).click();
  await banner.waitFor({state:'hidden'});
  await coherent(other,A);
  assert.match(await other.locator('output').innerText(),/8/);
  await button(other,'Обновить').click();
  await button(other,'Выйти без сохранения').click();
  await button(other,'Сводка').waitFor();
  await coherent(other,B);
  await context.setOffline(true);
  await page.reload();await button(page,'Сводка').waitFor();await coherent(page,B);await noOffer(page);
  await report(page,'received');
  assert.match(await page.locator('[data-operation]').innerText(),/32/);
  await context.setOffline(false);
  await page.goto(url);
  await record(page,5,'Зарплата','Первый счёт');
  await button(page,'Сводка').waitFor();
  await record(other,6,'Зарплата','Первый счёт');
  await other.getByRole('alert').filter({hasText:'Данные изменились в другой вкладке.'}).waitFor();
  const after=await fixture(page,url);
  assert.deepEqual(after.operations.map(o=>o.amount),[3200,500]);
  await context.close();
  console.log('PASS V11 and V12: empty vault, first account/category/operation, failed install, same release, two tabs, draft, restart, offline, stale write');

  served='published';
  const upgrade=await browser.newContext(options);
  const published=await upgrade.newPage();
  await fixture(published,url,'regression');
  await published.goto(url);
  await ready(published);
  await record(published,41,'Аванс','Копилка',{legacy:true});
  await button(published,'Сводка').waitFor();
  const existing=await fixture(published,url);
  await published.goto(url);
  served='A';
  await update(published);
  await published.getByText('Доступна версия '+A.release+' · '+A.id.slice(0,8),{exact:true}).waitFor();
  assert.equal(await root(published).getAttribute('data-release'),'0.2.0-test.2');
  await button(published,'Обновить').click();
  await published.getByText('Обновлено до '+A.release+' · '+A.id.slice(0,8),{exact:true}).waitFor();
  await coherent(published,A);
  assert.deepEqual(await fixture(published,url),existing);
  await upgrade.close();
  console.log('PASS published 8fd14ef: manual update preserves accounts, categories, and own operation');

  served='previous';
  const upgradeGoals=await browser.newContext(options);
  const goalsPage=await upgradeGoals.newPage();
  await goalsPage.clock.setFixedTime(new Date('2026-11-19T12:00:00Z'));
  await fixture(goalsPage,url,'visual');
  await goalsPage.goto(url);
  await ready(goalsPage);
  assert.equal(await root(goalsPage).getAttribute('data-release'),'0.2.0-test.3');
  const goalButton=name=>button(goalsPage,name);
  await goalButton('Сводка').click();
  await goalButton('Накопления').click();
  for(const id of ['holiday','notebook']){
    await goalsPage.locator(`[data-section-action=goal][data-id=${id}]`).click();
    await goalButton('Цель достигнута').click();
    await goalButton('Цель достигнута').click();
    await goalsPage.getByRole('heading',{name:'Накопления',exact:true}).waitFor();
  }
  const oldGoals=await fixture(goalsPage,url);
  assert.ok(oldGoals.goals.every(g=>g.closed && !('operationRefs' in g.closed)));
  await goalsPage.goto(url);
  served='A';
  await update(goalsPage);
  await goalsPage.getByText('Доступна версия '+A.release+' · '+A.id.slice(0,8),{exact:true}).waitFor();
  await goalButton('Обновить').click();
  await goalsPage.getByText('Обновлено до '+A.release+' · '+A.id.slice(0,8),{exact:true}).waitFor();
  await coherent(goalsPage,A);
  await goalButton('Открыть меню').click();
  await goalsPage.getByText('Планы и отчёты',{exact:true}).click();
  await goalButton('Накопления').click();
  await goalButton('Ещё').click();
  await goalsPage.locator('[data-section-action=goal-history]').click();
  for(const [id,status,amount] of [['holiday','Накоплено и потрачено','50 000'],['notebook','Накоплено','10 000']]){
    await goalsPage.locator(`[data-section-action=closed-goal][data-id=${id}]`).click();
    const total=goalsPage.locator('.fr-goal-total');
    assert.ok((await total.innerText()).replace(/\s/g,' ').includes(amount));
    const details=(await total.innerText()).replace(/\s+/g,' ');
    assert.ok(details.includes(status)&&details.includes('19 нояб. 2026'),details);
    assert.equal(await goalsPage.locator('[data-closed-expenses]').count(),0);
    await goalButton('Назад').click();
  }
  assert.deepEqual(await fixture(goalsPage,url),oldGoals);
  await upgradeGoals.close();
  console.log('PASS published 0a0fd28: closed goals from test.3 open after manual update, with original snapshots');

  served='test14';
  const upgradeCredit=await browser.newContext(options);
  const creditPage=await upgradeCredit.newPage();
  await creditPage.clock.setFixedTime(new Date('2026-11-25T12:00:00Z'));
  const priorCredit=await fixture(creditPage,url,'visual');
  await creditPage.goto(url);
  await ready(creditPage);
  assert.equal(await root(creditPage).getAttribute('data-release'),'0.2.0-test.14');
  served='A';
  await update(creditPage);
  await creditPage.getByText('Доступна версия '+A.release+' · '+A.id.slice(0,8),{exact:true}).waitFor();
  await button(creditPage,'Обновить').click();
  await creditPage.getByText('Обновлено до '+A.release+' · '+A.id.slice(0,8),{exact:true}).waitFor();
  await coherent(creditPage,A);
  assert.deepEqual(await fixture(creditPage,url),priorCredit);
  await creditPage.goto(url);
  await report(creditPage,'summary-more');
  await creditPage.locator('[data-section-action=summary-accounts]').click();
  for(const [id,amount] of [['sample-credit','100 000'],['sample-zero','50 000']]){
    const card=creditPage.locator(`[data-section-action=account][data-id=${id}]`);
    const shown=await card.locator('.np-money').innerText();
    assert.equal(shown.replace(/\s/g,' '),amount+' ₽');
    await card.click();
    assert.equal(await creditPage.locator('.fr-account-total .np-money').innerText(),shown);
    await button(creditPage,'Назад').click();
  }
  await upgradeCredit.close();
  console.log('PASS test.14 upgrade: balances, credit limits, debt and own funds are preserved');

  for(const previousVersion of (process.env.FINRATE_PREVIOUS_VERSION?[Number(process.env.FINRATE_PREVIOUS_VERSION)]:[16,19,20,21,22,23,24,25,26])){
    served='test'+previousVersion;
    const liveContext=await browser.newContext(options);
    const live=await liveContext.newPage();
    await live.clock.setFixedTime(new Date('2026-11-25T12:00:00Z'));
    await fixture(live,url,'visual');
    await live.goto(url);
    await ready(live);
    assert.equal(await root(live).getAttribute('data-release'),'0.2.0-test.'+previousVersion);
    const inspectMode=previousVersion>=23?'inspect-full':'inspect';
    const liveBefore=await fixture(live,url,inspectMode);
    await live.goto(url);
    served='A';
    await update(live);
    await live.getByText('Доступна версия '+A.release+' · '+A.id.slice(0,8),{exact:true}).waitFor();
    await button(live,'Обновить').click();
    await live.getByText('Обновлено до '+A.release+' · '+A.id.slice(0,8),{exact:true}).waitFor();
    await coherent(live,A);
    assert.deepEqual(await fixture(live,url,inspectMode),liveBefore);
    await live.goto(url);
    await ready(live);
    await liveContext.setOffline(true);
    await live.reload();
    await coherent(live,A);
    await button(live,'План').click();
    await live.getByRole('heading',{name:'План',exact:true}).waitFor();
    if(previousVersion>=23){
      await liveContext.setOffline(false);
      assert.deepEqual(await fixture(live,url,inspectMode),liveBefore);
    }
    await liveContext.close();
    console.log('PASS test.'+previousVersion+' upgrade: application data unchanged and new interface opens offline');
  }

  for(const ownData of [false,true]){
    served='legacy';
    const context=await browser.newContext(options);
    const page=await context.newPage();
    await page.goto(url);
    await button(page,'Сводка').waitFor();
    await ready(page);
    if(ownData){
      await record(page,77,'Аванс','Копилка',{legacy:true});
      await button(page,'Сводка').waitFor();
    }
    const before=await fixture(page,url);
    assert.deepEqual(before.accounts.map(a=>a.name),['Карта','Копилка','Запасная карта']);
    assert.equal(before.operations.length,Number(ownData));
    await page.goto(url);
    served='A';
    await update(page);
    assert.equal(await page.evaluate(async()=>!!(await navigator.serviceWorker.ready).waiting),true);
    assert.equal(await root(page).getAttribute('data-build'),null);
    await page.reload();
    await button(page,'Сводка').waitFor();
    await coherent(page,A);
    await page.waitForFunction(async()=>{
      const service=navigator.serviceWorker;
      const r=await service.ready;
      return !!service.controller && !r.waiting && !r.installing;
    });
    await noOffer(page);
    const after=await fixture(page,url);
    assert.deepEqual(after,before);
    await context.close();
    console.log('PASS legacy 0097d58:',ownData?'own operation preserved':'untouched samples preserved');
  }
}finally{
  await browser.close();
  await new Promise(resolve=>server.close(resolve));
  await rm(work,{recursive:true,force:true});
}
