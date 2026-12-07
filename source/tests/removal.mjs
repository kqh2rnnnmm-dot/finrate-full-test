import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import binary from '@sparticuz/chromium';
import {scope,serveFixture,fixture} from './fixture-server.mjs';

const mime={html:'text/html',js:'application/javascript',css:'text/css',png:'image/png',webp:'image/webp',webmanifest:'application/manifest+json'};
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(serveFixture(path,res))return;
  const name=path.slice(scope.length)||'index.html';
  if(!path.startsWith(scope)||!/^[a-z0-9-]+\.(html|js|css|png|webp|webmanifest)$/.test(name))return res.writeHead(404).end();
  try{
    const data=await readFile('site/'+name);
    res.writeHead(200,{'Content-Type':mime[name.split('.').at(-1)]}).end(data);
  }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+scope;
let browser;
try{
  browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(arg=>arg!=='--single-process')});
  for(const [width,height,colorScheme] of [[320,568,'light'],[390,844,'dark']]){
    const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,colorScheme,reducedMotion:'reduce'});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(6000);
    await page.clock.setFixedTime(new Date('2026-11-25T12:00:00Z'));
    const before=await fixture(page,url,'removal');
    await page.goto(url);
    const button=name=>page.getByRole('button',{name,exact:true});
    const title=name=>page.getByRole('heading',{name,exact:true}).waitFor();
    const section=(name,id)=>page.locator('[data-section-action="'+name+'"]'+(id?'[data-id="'+id+'"]':''));
    const row=id=>page.locator('[data-operation="'+id+'"]');
    const back=()=>button('Назад').click();
    const surface=control=>control.evaluate(el=>{
      const style=getComputedStyle(el);
      return {fill:style.backgroundColor,shadow:style.boxShadow};
    });
    const menuSurface=await surface(button('Открыть меню'));
    assert.deepEqual(menuSurface,{fill:colorScheme==='dark'?'rgb(41, 44, 51)':'rgb(255, 255, 255)',shadow:'none'});
    const palette=colorScheme==='dark'?['rgb(243, 167, 177)','rgb(60, 41, 49)']:['rgb(164, 62, 71)','rgb(248, 233, 237)'];
    const colors=control=>control.evaluate(el=>{
      const style=getComputedStyle(el);
      return [style.color,style.backgroundColor];
    });
    const expectDeleteColors=async control=>assert.deepEqual(await colors(control),palette);
    async function expectDeleteConfirmation(){
      await expectDeleteColors(section('confirm'));
      assert.notDeepEqual(await colors(button('Отмена')),palette);
    }
    async function menu(group,label){
      const home=page.locator('[data-screen=home]');
      const drawer=page.locator('[data-screen=menu]');
      if(await button('Главная').isVisible()&&!await home.isVisible()&&!await drawer.isVisible())await button('Главная').click();
      await home.or(drawer).waitFor();
      if(await home.isVisible())await button('Открыть меню').click();
      const details=page.locator('[data-menu-group="'+group+'"]');
      if(await details.getAttribute('open')===null)await details.locator('summary').click();
      await button(label).click();
    }
    async function deleteFromAccount(id,expected){
      await section('account',id).click();
      assert.deepEqual(await surface(section('account-panel-actions')),menuSurface);
      assert.equal((await surface(section('account-panel-more'))).fill,
        colorScheme==='dark'?'rgb(65, 78, 97)':'rgb(217, 225, 236)');
      await section('account-panel-actions').click();
      await expectDeleteColors(section('account-delete'));
      await section('account-delete').click();
      await page.getByText(/Все его операции останутся в истории/).waitFor();
      await expectDeleteConfirmation();
      if(expected)await page.getByText(expected).waitFor();
    }

    await menu('Учёт','Счета и кошельки');
    await deleteFromAccount('card');
    await button('Отмена').click();
    await section('account-delete').waitFor();
    await section('account-delete').click();
    await section('confirm').click();
    await title('Счета и кошельки');
    assert.equal(await section('account','card').count(),0);
    await deleteFromAccount('sample-credit',/Долг перед банком сохранится/);
    await section('confirm').click();
    await title('Счета и кошельки');
    assert.equal(await section('account','sample-credit').count(),0);
    await section('account','spare').click();
    await section('account-panel-actions').click();
    assert.notDeepEqual(await colors(section('account-archive')),palette);
    await section('account-archive').click();
    await section('confirm').click();
    await title('Запасная карта');
    const closeSheet=page.locator('dialog[open] [data-sheet-close]');
    if(await closeSheet.isVisible())await closeSheet.click();
    await back();
    await section('accounts-more').click();
    await section('accounts-archive').click();
    await deleteFromAccount('spare');
    await section('confirm').click();
    await title('Архив счетов');
    await page.getByText('Архив пуст.',{exact:true}).waitFor();
    await back();
    await back();

    await menu('Планы и отчёты','Платежи');
    await section('tab','planned').click();
    await section('payment-plan','utilities').click();
    await button('Возобновить').waitFor();
    assert.notDeepEqual(await colors(button('Возобновить')),palette);
    await expectDeleteColors(section('payment-delete','utilities'));
    await section('payment-delete','utilities').click();
    await page.getByText(/Вся серия исчезнет из списка и календаря/).waitFor();
    await expectDeleteConfirmation();
    await section('confirm').click();
    await title('Платежи');
    assert.equal(await section('payment-plan','utilities').count(),0);
    await section('payment-template','Проверочный шаблон').click();
    const hint=page.locator('dialog[data-help-tip][open]');
    if(await hint.isVisible())await hint.getByRole('button',{name:'Понятно',exact:true}).click();
    await expectDeleteColors(section('payment-template-delete','Проверочный шаблон'));
    await section('payment-template-delete','Проверочный шаблон').click();
    await expectDeleteConfirmation();
    await section('confirm').click();
    await title('Платежи');
    assert.equal(await section('payment-template','Проверочный шаблон').count(),0);
    await section('tab','paid').click();
    await section('payment-detail','phone:2026-11-18').click();
    await expectDeleteColors(section('payment-delete','phone'));
    await section('payment-delete','phone').click();
    await expectDeleteConfirmation();
    await section('confirm').click();
    await title('Платежи');
    assert.equal(await section('payment-detail','phone:2026-11-18').count(),0);
    await back();
    if(await page.locator('[data-screen=menu]').isVisible())await back();
    await button('Операции').click();
    await row('phone-paid').click();
    await title('Запись оплаты');
    await page.getByText('Карта',{exact:true}).waitFor();
    await back();

    await menu('Учёт','Категории');
    await section('category','home').click();
    assert.deepEqual(await surface(section('category-detail-more')),menuSurface);
    await section('category-view','home-0').click();
    await section('category-detail-more').click();
    await expectDeleteColors(section('category-delete','home-0'));
    await section('category-delete','home-0').click();
    await expectDeleteConfirmation();
    await section('confirm').click();
    await title('Дом и коммунальные услуги');
    assert.equal(await section('category-view','home-0').count(),0);
    await section('category-detail-more').click();
    await expectDeleteColors(section('category-delete','home'));
    await section('category-delete','home').click();
    await expectDeleteConfirmation();
    await section('confirm').click();
    await title('Категории');
    assert.equal(await section('category','home').count(),0);
    await back();

    await menu('Планы и отчёты','Планы доходов');
    await section('income-source','salary-plan').click();
    await expectDeleteColors(section('income-delete'));
    await section('income-delete').click();
    await expectDeleteConfirmation();
    await section('confirm').click();
    await title('Планы доходов');
    assert.equal(await section('income-source','salary-plan').count(),0);
    await back();

    await menu('Настройки и помощь','Управление данными');
    await section('reset-options').click();
    await section('reset-all').click();
    await section('reset-final').click();
    await expectDeleteColors(section('reset-apply'));
    await button('Отмена').click();

    const after=await fixture(page,url);
    assert.deepEqual(after.operations,before.operations);
    assert.equal(after.balances.cash,before.balances.cash);
    assert.deepEqual(after.accounts.filter(a=>a.deletedAt).map(a=>a.id),['card','spare','sample-credit']);
    assert.deepEqual(after.payments.filter(p=>p.deletedAt).map(p=>p.id),['utilities','phone']);
    assert.deepEqual(after.categories.filter(c=>c.deletedAt).map(c=>c.id),['home','home-0','home-1']);
    assert.deepEqual(after.plans.filter(p=>p.deletedAt).map(p=>p.id),['salary-plan']);
    assert.deepEqual(errors,[]);
    await context.close();
    console.log('PASS',width,colorScheme,'active and archived accounts, credit, payment history, categories and income plans');
  }
}finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
