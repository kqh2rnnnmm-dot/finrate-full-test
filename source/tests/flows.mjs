import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import binary from '@sparticuz/chromium';
import {budgetBar} from '../src/screens.mjs';
import {scope,serveFixture,fixture} from './fixture-server.mjs';

const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp'};
const server=createServer(async(req,res)=>{
  const location=new URL(req.url,'http://localhost').pathname;
  if(serveFixture(location,res))return;
  if(!location.startsWith(scope))return res.writeHead(404).end();
  const name=location.slice(scope.length)||'index.html';
  if(!/^[a-z0-9-]+\.(html|js|css|webmanifest|png|webp)$/.test(name))return res.writeHead(404).end();
  try{
    const bytes=await readFile('site/'+name);
    res.writeHead(200,{'Content-Type':mime[name.slice(name.lastIndexOf('.'))]}).end(bytes);
  }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+scope;
let browser;
try{
  browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(arg=>arg!=='--single-process')});
  for(const [width,height] of [[320,568],[390,844]])for(const mode of ['light','dark']){
    const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,colorScheme:mode,reducedMotion:'reduce'});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(6000);
    await fixture(page,url,'regression');
    await page.goto(url);
    const button=name=>page.getByRole('button',{name,exact:true});
    const title=name=>page.getByRole('heading',{name,exact:true}).waitFor();
    const back=()=>button('Назад').click();
    async function dismissHelp() {
      await button('Понятно').click();
      await page.locator('.fu-help-dialog[open]').waitFor({state:'hidden'});
    }
    const edge=async locator=>{const box=await locator.boundingBox();return box.y+box.height;};
    const center=async locator=>{const box=await locator.boundingBox();return box.y+box.height/2;};
    const headerLine=()=>Promise.all([center(page.locator('.fr-title')),center(button('Назад'))]);
    async function geometry() {
      const overflow=await page.locator('.fr-screen').evaluate(el=>({
        x:el.scrollWidth-el.clientWidth,
        outer:document.documentElement.scrollWidth-innerWidth
      }));
      assert.ok(overflow.x<=1&&overflow.outer<=1,JSON.stringify(overflow));
    }
    await button('Сводка').waitFor();
    await geometry();
    await page.screenshot({path:'/tmp/finrate-restart-home-'+width+'.png'});
    await button('Открыть меню').click();
    await page.getByText('Учёт',{exact:true}).click();
    await button('Категории').click();
    await title('Категории');
    await back();
    assert.equal(await page.locator('details[open]').getAttribute('data-menu-group'),'Учёт');
    await button('Закрыть меню').click();
    const islandBottom=await edge(page.locator('.fr-bottom-nav'));

    if(mode==='dark'){
      const knob=await page.locator('.fr-entry-grip').boundingBox();
      const x=knob.x+knob.width/2,y=knob.y+knob.height/2;
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-106,{steps:10});await page.mouse.up();
    }else await page.locator('[data-entry=expense]').tap();
    await title('Расход');
    await dismissHelp();
    const otherCategories=button('Другие категории');
    assert.equal(await otherCategories.isDisabled(),true);
    assert.ok(Math.abs(await edge(otherCategories)-islandBottom)<1);
    assert.ok((await otherCategories.boundingBox()).height>=54);
    const quickGroups=page.locator('.fr-quick-category-row');
    const quickFood=quickGroups.getByRole('button',{name:'Продукты',exact:true});
    const foodColor=()=>quickFood.evaluate(el=>getComputedStyle(el).backgroundColor);
    assert.equal(await foodColor(),mode==='dark'?'rgb(48, 54, 64)':'rgb(230, 233, 238)');
    assert.ok((await quickGroups.allTextContents()).some(row=>row.includes('Продукты')&&row.includes('Кофе')));
    const amountFrame=page.locator('[data-screen=amount]');
    const measureAmount=()=>amountFrame.evaluate(el=>({
      scroll:getComputedStyle(el).overflow,
      overflow:el.scrollHeight-el.clientHeight,
      more:el.querySelector('.fr-quick-more').getBoundingClientRect().bottom<=el.getBoundingClientRect().bottom,
      keys:[...el.querySelectorAll('.fr-key')].map(key=>key.offsetHeight),
    }));
    for(const size of [{width,height},{width:320,height:470}]){
      await page.setViewportSize(size);
      await page.waitForFunction(()=>{
        const screen=document.querySelector('[data-screen=amount]');
        const other=screen.querySelector('.fr-quick-more');
        return other.getBoundingClientRect().bottom<=screen.getBoundingClientRect().bottom;
      });
      const layout=await measureAmount();
      assert.equal(layout.scroll,'clip');
      assert.ok(layout.overflow<=1&&layout.more,JSON.stringify(layout));
      assert.equal(new Set(layout.keys).size,1);
    }
    await page.setViewportSize({width,height});
    for(const key of ['1','2','Запятая','5'])await button(key).click();
    assert.equal(await foodColor(),mode==='dark'?'rgb(65, 73, 87)':'rgb(255, 255, 255)');
    const amountHeader=await headerLine();
    const amountBeforeRotation=await page.locator('.fr-amount-display output').textContent();
    for(let cycle=0;cycle<2;cycle++){
      await page.setViewportSize({width:height,height:width});
      await page.getByRole('heading',{name:'Поверните телефон вертикально'}).waitFor();
      await page.setViewportSize({width,height});
      await page.locator('#fr-orientation-notice').waitFor({state:'hidden'});
      assert.deepEqual(await headerLine(),amountHeader);
      assert.equal(await page.locator('.fr-amount-display output').textContent(),amountBeforeRotation);
      assert.equal(await page.evaluate(()=>window.scrollY),0);
    }
    await button('Другие категории').click();
    await title('Категория');
    await dismissHelp();
    assert.deepEqual(await headerLine(),amountHeader);
    const categories=page.locator('[data-category-results]');
    await categories.evaluate(list=>{list.scrollTop=list.scrollHeight;});
    await page.getByRole('searchbox').fill('супермаркет');
    await button('Супермаркеты').click();
    await dismissHelp();
    assert.equal(await button('Выбрать категорию').innerText(),'Продукты → Супермаркеты');
    await button('Выбрать категорию').click();
    const selectedStore=page.locator('[data-category][aria-pressed=true]');
    assert.equal(await selectedStore.textContent(),'Супермаркеты');
    assert.equal(await selectedStore.evaluate(el=>document.activeElement===el),true);
    await selectedStore.click();
    await button('Изменить дату').click();
    await button('Сегодня').click();
    await page.locator('[data-action=date-next]').click();
    await button('Выбрать счёт операции').click();
    await title('Счёт');
    await page.locator('[data-account=card]').click();
    await title('Расход');
    await geometry();
    await page.screenshot({path:'/tmp/finrate-restart-review-'+width+'.png'});
    await button('Добавить заметку').click();
    await page.getByRole('textbox',{name:'Текст заметки'}).fill('Две строки\nПродолжение');
    await button('Готово').click();
    await button('Сохранить').click();
    await button('Сводка').waitFor();

    if(width===390){
      const knob=await page.locator('.fr-entry-grip').boundingBox();
      const x=knob.x+knob.width/2,y=knob.y+knob.height/2;
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+106,{steps:10});await page.mouse.up();
    }else await page.locator('[data-entry=income]').tap();
    await page.locator('[data-screen=amount]').or(button('Другой доход')).waitFor();
    if(await button('Другой доход').isVisible()){
      await dismissHelp();
      await button('Другой доход').click();
    }
    await title('Доход');
    await dismissHelp();
    await page.keyboard.type('500');
    await button('Аванс').click();
    await button('Выбрать счёт операции').click();
    await page.locator('[data-account=cash]').click();
    await button('Изменить сумму').click();
    await button('Удалить цифру').click();
    await button('Далее').click();
    await button('Сохранить').click();
    await button('Сводка').waitFor();

    const openMonth=async()=>{
      await button('Сводка').click();
      await page.locator('[data-section-action=trend-summary]').click();
    };
    const received=async()=>{
      await openMonth();
      await button('Отчёты за месяц').click();
      await page.locator('[data-section-action=received]').click();
    };
    await button('Результат месяца').click();
    assert.match(await page.locator('.fr-home-number').innerText(),/37,5/);
    await received();
    assert.equal(await page.locator('[data-operation]').count(),1);
    assert.match(await page.locator('[data-operation]').innerText(),/Аванс/);
    await page.locator('[data-operation]').click();
    await button('Изменить сумму').click();
    await button('1').click();
    await button('Далее').click();
    await back();
    await title('Выйти без сохранения?');
    await button('Выйти без сохранения').click();
    await title('Получено');
    assert.match(await page.locator('[data-operation]').innerText(),/50/);
    await back();
    await button('Отчёты за месяц').click();
    await back();await back();

    await button('Операции').click();
    await page.getByRole('searchbox').fill('Продолжение');
    assert.equal(await page.locator('[data-operation]').count(),1);
    await page.locator('[data-operation]').click();
    await button('Отменить операцию').click();
    await button('Отменить операцию').click();
    await title('Операции');
    assert.match(await page.locator('[data-operation]').innerText(),/отменена/);
    await page.getByRole('searchbox').fill('');
    await button('Фильтры').click();
    await button('Все категории').click();
    await button('Подкатегории: Продукты').click();
    await button('Продукты').click();
    const filterChild=button('Супермаркеты');
    assert.equal(await filterChild.getAttribute('aria-pressed'),'true');
    await filterChild.click();
    assert.equal(await button('Продукты').getAttribute('aria-pressed'),'mixed');
    await button('ОК').click();
    await button('Показать').click();
    await page.getByRole('button',{name:'Фильтры, выбрано 1',exact:true}).click();
    await button('Сбросить').click();
    await button('Показать').click();
    await button('Главная').click();
    await button('Результат месяца').click();
    assert.match(await page.locator('.fr-home-number').innerText(),/50/);

    const existing=await page.evaluate(async()=> (await indexedDB.databases()).map(db=>db.name).sort());
    assert.deepEqual(existing,['finrate-full-test-restart-v1']);
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    await context.setOffline(true);
    await page.reload();
    await received();
    assert.equal(await page.locator('[data-operation]').count(),1);
    assert.deepEqual(errors,[]);
    await back();
    await button('Отчёты за месяц').click();
    const meter=page.locator('[data-test-meter] .fr-category-meter');
    await page.locator('[data-section-scroll]').evaluate((el,markup)=>{
      el.insertAdjacentHTML('afterbegin', '<div data-test-meter>'+markup+'</div>');
    },budgetBar(10000,20000,10000));
    const marker=await meter.evaluate(el=>{
      const bar=el.getBoundingClientRect();
      const spent=el.lastElementChild.getBoundingClientRect();
      return {width:bar.width,height:bar.height,spentWidth:spent.width,
        left:spent.left-bar.left,color:getComputedStyle(el).backgroundColor};
    });
    assert.equal(marker.left,0);
    assert.equal(marker.height,20);
    assert.ok(Math.abs(marker.spentWidth-marker.width/2)<1);
    assert.equal(marker.color,mode==='dark'?'rgb(243, 167, 177)':'rgb(202, 129, 140)');
    await page.locator('[data-test-meter]').evaluate(el=>el.remove());
    await page.locator('[data-action=month-result-info]').click();
    await page.getByRole('dialog').waitFor();
    await page.touchscreen.tap(4,4);
    await page.getByRole('dialog').waitFor({state:'hidden'});
    await back();await back();
    await page.locator('[data-entry=expense]').tap();
    for(const key of ['1','0','0'])await button(key).tap();
    await button('Другие категории').click();
    await page.getByRole('searchbox').fill('супермаркет');
    await button('Супермаркеты').click();
    await button('Выбрать счёт операции').click();
    await page.locator('[data-account=spare]').tap();
    await title('Счёт');
    await button('Сделать перевод').click();
    await title('Откуда');
    await dismissHelp();
    await page.locator('[data-section-action=transfer-pick][data-id=card]').click();
    const destination=page.locator('[data-section-action=transfer-target]');
    assert.equal(await destination.isDisabled(),true);
    assert.match(await destination.innerText(),/Запасная карта/);
    await page.locator('[data-section-action=transfer-next]').click();
    await page.locator('[data-action=transfer-accept]').click();
    await button('Перевести').click();
    await title('Счёт');
    assert.equal(await page.locator('[data-account=spare]').getAttribute('aria-pressed'),'true');
    await page.locator('[data-account=spare]').click();
    await button('Сохранить').click();
    await button('Сводка').waitFor();

    await page.locator('[data-entry=expense]').tap();
    await page.keyboard.type('999999999,99');
    const output=page.locator('.fr-amount-display output');
    assert.match(await output.textContent(),/^999[ \s]999[ \s]999,99\s₽$/);
    assert.ok(await output.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await quickGroups.getByRole('button',{name:'Супермаркеты',exact:true}).click();
    assert.equal(await button('Выбрать категорию').innerText(),'Продукты → Супермаркеты');
    await back();
    const selectedQuick=quickGroups.locator('button[aria-pressed=true]');
    assert.equal(await selectedQuick.textContent(),'Супермаркеты');
    assert.equal(await selectedQuick.evaluate(el=>getComputedStyle(el).backgroundColor),
      mode==='dark'?'rgb(36, 62, 93)':'rgb(229, 239, 252)');
    await button('Другие категории').click();
    const parent=button('Подкатегории: Продукты');
    if(await parent.getAttribute('aria-expanded')==='false')await parent.click();
    await button('Без подкатегории').click();
    assert.equal(await button('Выбрать категорию').innerText(),'Продукты');

    assert.deepEqual(errors,[]);
    await context.close();
    console.log('PASS',width,height,mode,'оба ввода, редактирование, отмена, сводка, сохранение без сети');
  }
}finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
