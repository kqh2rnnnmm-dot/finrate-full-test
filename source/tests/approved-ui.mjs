import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import binary from '@sparticuz/chromium';

const mime={html:'text/html',js:'application/javascript',css:'text/css'};
const server=createServer(async (req,res)=>{
  const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
  try {
    if(!/^[a-z0-9-]+\.[a-z]+$/.test(file))throw new Error('Unknown file');
    const data=await readFile((process.env.FINRATE_BUILD_DIR||'site')+'/'+file);
    res.writeHead(200,{'Content-Type':mime[file.split('.').at(-1)]||'application/octet-stream'}).end(data);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser=await chromium.launch({executablePath:await binary.executablePath(),
    args:binary.args.filter(arg=>arg!=='--single-process')});
  for(const [width,height,colorScheme] of [[320,568,'light'],[390,844,'dark']]){
    const context=await browser.newContext({viewport:{width,height},colorScheme,hasTouch:true,
      isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'});
    const page=await context.newPage();
    page.setDefaultTimeout(4500);
    const cdp=await context.newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const button=name=>page.getByRole('button',{name,exact:true});
    const action=name=>page.locator('[data-action="'+name+'"]');
    const section=name=>page.locator('[data-section-action="'+name+'"]');
    let checked=0;
    async function checkTitle(name,{centered=false,withHelp=false}={}){
      const title=page.getByRole('heading',{name,exact:true});
      const geometry=await title.evaluate(el=>{
        const header=el.closest('.fr-header');
        const group=el.closest('.fu-title-group')||el;
        const help=group.querySelector('.fu-help-trigger');
        const helpBox=help?.getBoundingClientRect();
        const text=document.createRange();
        text.selectNodeContents(el);
        const textRight=Math.max(...Array.from(text.getClientRects(),rect=>rect.right));
        const box=group.getBoundingClientRect();
        const frame=header.getBoundingClientRect();
        const back=header.querySelector('.fr-back')?.getBoundingClientRect();
        return {
          offset:box.left+box.width/2-frame.left-frame.width/2,
          overlapsBack:back?.width>0&&box.left<back.right,
          helpGap:helpBox?helpBox.left-textRight:null,
          helpHit:helpBox&&document.elementFromPoint(helpBox.left-7,helpBox.top+helpBox.height/2)===help,
        };
      });
      assert.equal(geometry.overlapsBack,false,name);
      if(centered)assert.ok(Math.abs(geometry.offset)<1,JSON.stringify({name,...geometry}));
      if(withHelp){
        assert.ok(geometry.helpGap>=0&&geometry.helpGap<=10,JSON.stringify({name,...geometry}));
        assert.ok(geometry.helpHit,name);
      }
    }
    async function check(label,scope='button:not(:disabled):has(.fr-press-label)'){
      const collisions=await page.locator('.fr-centered-header').evaluateAll(headers=>headers.flatMap(header=>{
        const title=header.querySelector(':scope > :is(.fr-title,.fu-title-group)');
        const frame=header.getBoundingClientRect();
        const box=title.getBoundingClientRect();
        const css=getComputedStyle(header);
        const left=frame.left+parseFloat(css.getPropertyValue('--fr-title-left'));
        const right=frame.right-parseFloat(css.getPropertyValue('--fr-title-right'));
        return box.left<left-1||box.right>right+1?[title.textContent.trim()]:[];
      }));
      assert.deepEqual(collisions,[],label+' · заголовки');
      const selector=await page.locator(scope).evaluateAll(nodes=>{
        for(const node of document.querySelectorAll('[data-press-test]'))node.removeAttribute('data-press-test');
        const visible=nodes.filter(node=>node.getClientRects().length&&!node.closest('[inert], [hidden]'));
        visible.forEach(node=>node.setAttribute('data-press-test',''));
        return '[data-press-test]';
      });
      const {root}=await cdp.send('DOM.getDocument');
      const {nodeIds}=await cdp.send('DOM.querySelectorAll',{nodeId:root.nodeId,selector});
      for(const nodeId of nodeIds)await cdp.send('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:['active']});
      const squares=await page.locator(selector).evaluateAll(nodes=>nodes.flatMap(node=>{
        const css=getComputedStyle(node);
        if(css.backgroundColor==='rgba(0, 0, 0, 0)')return [];
        const radii=[css.borderTopLeftRadius,css.borderTopRightRadius,css.borderBottomLeftRadius,css.borderBottomRightRadius];
        return radii.every(radius=>parseFloat(radius)>0)?[]:[node.textContent.trim()];
      }));
      assert.deepEqual(squares,[],label);
      for(const nodeId of nodeIds)await cdp.send('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:[]});
      checked+=nodeIds.length;
    }
    await page.goto('http://127.0.0.1:'+server.address().port+'/?demo=1');
    await button('Операции').click();
    await check('Операции');
    await action('filter-open').click();
    await check('Фильтры операций');
    await button('Назад').click();
    await button('Сводка').click();
    await button('Подробности месяца').click();
    await button('Как считается итог').click();
    await page.getByRole('dialog',{name:'Результат месяца'}).waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('dialog',{name:'Результат месяца'}).waitFor({state:'hidden'});
    await page.getByText('Расходы по категориям',{exact:true}).click();
    await check('Категории в сводке');
    const island=await page.locator('.fr-bottom-nav').boundingBox();
    const category=await section('summary-category').first().boundingBox();
    assert.equal(category.x,island.x);
    assert.equal(category.width,island.width);
    await page.getByText('Доходы по категориям',{exact:true}).click();
    await section('summary-income-category').first().click();
    assert.ok(await page.locator('.fr-operation-row').count());
    await button('Назад').click();
    assert.equal(await page.locator('[data-month-categories=incomeOpen]').getAttribute('open'),'');
    await button('Назад').click();
    await button('Главная').click();
    await page.locator('.fr-drawer-handle').click();
    await check('Шторка главной');
    await action('accounts').click();
    await check('Счета и кошельки');
    await button('Назад').click();
    await button('План').click();
    await page.emulateMedia({reducedMotion:'no-preference'});
    const activeTab=button('План');
    const before=await activeTab.boundingBox();
    const grip=page.locator('.fr-drawer-grip');
    const gripClosed=await grip.boundingBox();
    const sameGrip=await grip.elementHandle();
    const islandInset=()=>page.locator('.fr-bottom-nav').evaluate(el=>getComputedStyle(el,'::before').top);
    assert.equal(await islandInset(),'0px');
    await page.locator('.fr-drawer-handle').click();
    await page.waitForFunction(()=>document.querySelector('.fr-bottom-nav[data-drawer-opening]'));
    assert.equal(await activeTab.evaluate(el=>getComputedStyle(el,'::before').animationName),'fr-drawer-tab-stretch');
    assert.deepEqual(await activeTab.boundingBox(),before);
    await page.locator('.fr-bottom-nav[data-drawer-opening]').waitFor({state:'detached'});
    assert.equal(await islandInset(),'10px');
    assert.ok((await grip.boundingBox()).y<gripClosed.y);
    assert.equal(await grip.evaluate((el,previous)=>el===previous,sameGrip),true);
    const management=page.locator('.fr-plan-management');
    await management.locator('summary').click();
    const drawer=page.locator('[data-plan-drawer]');
    const nav=page.locator('.fr-bottom-nav');
    const navSurface=()=>nav.evaluate(el=>{
      const style=getComputedStyle(el);
      return [style.backgroundColor,style.boxShadow,el.getBoundingClientRect().y];
    });
    const opened=await navSurface();
    // Close while the disclosure is expanded to catch a premature reset.
    await drawer.locator('.fr-drawer-handle').click();
    await page.locator('[data-drawer-closing]').waitFor();
    assert.equal(await management.getAttribute('open'),'');
    assert.deepEqual(await navSurface(),opened);
    await page.locator('[data-drawer-closing]').waitFor({state:'detached'});
    assert.equal(await management.getAttribute('open'),null);
    assert.deepEqual(await navSurface(),opened);
    assert.equal(await islandInset(),'0px');
    assert.deepEqual(await grip.boundingBox(),gripClosed);
    assert.equal(await grip.evaluate((el,previous)=>el===previous,sameGrip),true);
    await page.emulateMedia({reducedMotion:'reduce'});
    await drawer.locator('.fr-drawer-handle').click();
    await management.locator('summary').click();
    const links=page.locator('.fr-plan-links .fr-experience-link');
    const resting=await links.evaluateAll(nodes=>nodes.map(node=>({
      fill:getComputedStyle(node).backgroundColor,height:node.getBoundingClientRect().height
    })));
    assert.equal(new Set(resting.map(row=>row.height)).size,1);
    assert.ok(resting.every(row=>row.fill==='rgba(0, 0, 0, 0)'));
    await check('Шторка плана');
    await action('income-plans').click();
    await check('Планы доходов');
    await button('Назад').click();
    await action('savings').click();
    await check('Накопления');
    await button('Назад').click();
    await action('payments').click();
    await checkTitle('Платежи',{centered:true,withHelp:true});
    const islands=page.locator('.fr-payment-tab-island');
    assert.equal(await islands.evaluate(el=>{
      const style=getComputedStyle(el);
      const calendar=el.querySelector('.fr-calendar-toggle').getBoundingClientRect();
      const planned=el.querySelector('.fr-payment-tab-top .fr-section-tabs').getBoundingClientRect();
      const between=document.elementFromPoint((planned.right+calendar.left)/2,calendar.top+calendar.height/2);
      return style.boxShadow==='none'&&style.backgroundColor==='rgba(0, 0, 0, 0)'&&
        !!between?.closest('.np-body');
    }),true);
    const rows=page.locator('.fr-ledger-row');
    assert.ok(await rows.count()>1);
    await check('Платежи');
    const row=rows.nth(1);
    assert.equal(await row.evaluate(el=>getComputedStyle(el,'::before').height),'1px');
    await row.click({delay:620});
    await page.locator('.fr-ledger-row[aria-pressed=true]').waitFor();
    await check('Множественный выбор платежей','.fr-ledger-row[aria-pressed]');
    await section('batch-exit').click();
    await section('payment-calendar').click();
    await check('Календарь платежей');
    await checkTitle('Календарь платежей',{centered:true});
    const calendar=page.locator('.fr-payment-calendar');
    const month=calendar.locator('.fr-month-title');
    const initialMonth=await month.innerText();
    const grid=await calendar.locator('[data-calendar-swipe]').boundingBox();
    const y=grid.y+grid.height/2;
    await page.mouse.move(grid.x+grid.width*.75,y);
    await page.mouse.down();
    await page.mouse.move(grid.x+grid.width*.25,y,{steps:5});
    await page.mouse.up();
    assert.notEqual(await month.innerText(),initialMonth);
    await button('Предыдущий месяц').click();
    assert.equal(await month.innerText(),initialMonth);
    assert.equal(await rows.nth(1).evaluate(el=>getComputedStyle(el,'::before').height),'1px');
    await rows.first().click();
    await section('payment-edit').click();
    const amount=page.locator('.fu-money-field input[name=amount]');
    for(const value of ['1700','999999999,99']){
      await amount.fill(value);
      assert.equal(await amount.evaluate(input=>{
        const unit=input.nextElementSibling.getBoundingClientRect();
        return input.getBoundingClientRect().right<unit.left&&
          unit.right<input.parentElement.getBoundingClientRect().right;
      }),true,value);
    }
    await page.reload();
    await page.locator('[data-entry=expense]').tap();
    const hint=button('Понятно');
    if(await hint.isVisible())await hint.click();
    await button('7').click();
    await button('Назад').click();
    await checkTitle('Выйти без сохранения?',{centered:true});
    await button('Выйти без сохранения').click();
    const handle=page.locator('.fr-drawer-handle[aria-expanded=true]');
    if(await handle.count())await handle.click();
    await button('Открыть меню').click();
    await page.locator('[data-menu-group="Учёт"] > summary').click();
    await check('Главное меню');
    await action('categories').click();
    await check('Список категорий','.fr-category-tile-head');
    await button('Назад').click();
    await page.locator('[data-menu-group="Настройки и помощь"] > summary').click();
    await action('data-management').click();
    await checkTitle('Управление данными',{centered:true,withHelp:true});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await button('Назад').click();
    await page.waitForFunction(()=>document.querySelector('.fr-navigation-copy'));
    assert.equal(await page.locator('.fr-navigation-copy').evaluate(el=>el.inert),true);
    await page.locator('.fr-navigation-copy').waitFor({state:'detached'});
    await action('data-management').click();
    await page.locator('.fr-navigation-copy').waitFor({state:'detached'});
    await page.locator('.fr-route-host').evaluate(host=>{
      const fire=(type,x)=>host.dispatchEvent(new TouchEvent(type,{
        bubbles:true,cancelable:true,touches:type==='touchend'?[]:[new Touch({identifier:1,target:host,clientX:x,clientY:300})],
        changedTouches:[new Touch({identifier:1,target:host,clientX:x,clientY:300})]
      }));
      fire('touchstart',40);fire('touchmove',120);fire('touchend',160);
    });
    await page.getByRole('heading',{name:'Меню',exact:true}).waitFor();
    await page.locator('.fr-navigation-copy').waitFor({state:'detached'});

    assert.ok(checked>20);
    await context.close();
    console.log('PASS',width,colorScheme,checked,'surfaces');
  }
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
