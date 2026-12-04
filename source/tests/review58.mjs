import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import binary from '@sparticuz/chromium';

const url=process.argv[2];
const browser=await chromium.launch({executablePath:await binary.executablePath(),
  args:binary.args.filter(arg=>arg!=='--single-process')});
const center=async locator=>{
  const box=await locator.boundingBox();
  assert.ok(box,locator.toString());
  return {x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height/2)};
};
try{
  for(const [width,height,theme] of [[320,568,'light'],[390,844,'dark'],[693,320,'dark']]){
    const context=await browser.newContext({viewport:{width,height},colorScheme:theme,isMobile:true,hasTouch:true});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(6000);
    await page.clock.setFixedTime(new Date('2026-12-04T10:00:00Z'));
    const button=name=>page.getByRole('button',{name,exact:true});
    const action=name=>page.locator('[data-action="'+name+'"]');
    const section=name=>page.locator('[data-section-action="'+name+'"]');
    const drawer=page.locator('.fr-plan-drawer');
    const handle=drawer.locator('.fr-drawer-handle');
    const nav=page.getByRole('navigation',{name:'Основные разделы'});
    const current=nav.locator('[aria-current=page]');
    const grip=page.locator('.fr-entry-grip');
    const touchSession=await context.newCDPSession(page);
    const touch=(type,point)=>touchSession.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
    async function swipe(from,to){
      await touch('touchStart',from);
      await touch('touchMove',to);
      await touch('touchEnd');
    }
    await page.goto(url);
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    const gripImage=await grip.locator('.fr-entry-grip-face').evaluate(el=>getComputedStyle(el).backgroundImage);
    assert.match(gripImage,new RegExp('entry-grip-'+theme+'\\.webp'));
    assert.equal(await page.evaluate(async source=>{
      const image=new Image();
      image.src=source.slice(5,-2);
      await image.decode();
      return image.naturalWidth>0;
    },gripImage),true);

    await handle.click();
    await action('demo-enter').click();
    await page.waitForURL(/\?demo=1/);
    const start=await center(grip);
    const moved=offset=>({x:start.x,y:start.y+offset});
    await swipe(start,moved(-12));
    await page.waitForFunction(()=>Number(document.querySelector('.fr-entry-glow').style.opacity)===0);
    for(const [distance,direction,title] of [[-45,'expense','Расход'],[45,'income','Записать доход']]){
      await touch('touchStart',start);
      await touch('touchMove',moved(distance));
      await page.waitForFunction(direction=>{
        const control=document.querySelector('.fr-home-entry');
        return control.dataset.direction===direction&&Number(control.querySelector('.fr-entry-glow').style.opacity)>0;
      },direction);
      assert.equal(await current.textContent(),'Главная');
      await touch('touchEnd');
      await page.getByRole('heading',{name:title,exact:true}).waitFor();
      await button('Назад').click();
    }

    const closedHeight=(await nav.boundingBox()).height;
    const from=await center(action('tab-operations'));
    await swipe(from,{x:from.x,y:from.y-85});
    await page.waitForFunction(()=>document.querySelector('.fr-plan-drawer').dataset.drawerLevel==='open');
    await page.getByText('Последние операции',{exact:true}).click();
    assert.equal(await drawer.locator('details[open]').count(),1);
    const nonActive=await center(action('tab-operations'));
    const plan=await center(action('tab-plan'));
    await touch('touchStart',nonActive);
    await touch('touchMove',{x:nonActive.x+20,y:nonActive.y});
    await touch('touchMove',plan);
    await nav.locator('[data-action=tab-plan][data-drag-target]').waitFor();
    assert.equal(await current.textContent(),'Главная');
    await touch('touchEnd');
    assert.equal(await current.textContent(),'План');
    assert.equal((await nav.boundingBox()).height,closedHeight);
    assert.equal(await drawer.getAttribute('data-drawer-level'),'closed');
    await handle.click();
    await page.getByText('Управление планом',{exact:true}).click();
    assert.equal(await drawer.locator('details[open]').count(),1);
    await handle.click();
    await handle.click();
    assert.equal(await drawer.locator('details[open]').count(),0);
    await action('tab-home').click();
    await handle.click();
    assert.equal(await drawer.locator('details[open]').count(),0);

    await action('tab-summary').click();
    const past=section('trend-month').first(),latest=section('trend-month').last();
    await past.click();
    const pastId=await past.getAttribute('data-id');
    assert.ok(await section('trend-month').count()>=6);
    assert.equal(await past.getAttribute('aria-pressed'),'true',pastId);
    await past.click();
    assert.equal(await past.getAttribute('aria-pressed'),'false');
    assert.equal(await section('trend-summary').isDisabled(),true);
    await latest.click();
    await section('trend-summary').click();
    await page.getByRole('heading',{name:'Подробности месяца'}).waitFor();
    await button('Назад').click();
    assert.equal(await latest.getAttribute('aria-pressed'),'true');
    await page.getByRole('button',{name:'Выйти из демо',exact:true}).click();
    await page.waitForURL(target=>!target.searchParams.has('demo'));
    await handle.click();
    assert.equal(await page.locator('.fr-home-number').textContent(),'Пока нет операций');
    assert.deepEqual(errors,[]);
    await context.close();
    console.log('PASS review.58',width,height,theme,'hand, glow, touch tabs, drawer reset, month selection, demo isolation');
  }
}finally{
  await browser.close();
}
