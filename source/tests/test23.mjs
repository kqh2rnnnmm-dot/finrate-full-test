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
    if(width===390)await page.addInitScript(()=>{
      Object.defineProperty(navigator,'standalone',{value:true});
      window.testAngle=0;
      Object.defineProperty(window,'orientation',{get:()=>window.testAngle});
    });
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(6000);
    const button=name=>page.getByRole('button',{name,exact:true});
    const section=(name,id)=>page.locator('[data-section-action="'+name+'"]'+(id?'[data-id="'+id+'"]':''));
    const field=name=>page.locator('input[name="'+name+'"]');
    const back=()=>button('Назад').click();
    const sheet=page.locator('dialog[open]');
    const chooseMode=async label=>{
      await button('Беспроцентный период').click();
      await sheet.getByRole('button',{name:label,exact:true}).click();
      await sheet.waitFor({state:'hidden'});
    };
    const formPlaceholdersFit=async()=>{
      const overflow=await page.locator('.fr-section-form input[placeholder]:visible').evaluateAll(inputs=>{
        const ctx=document.createElement('canvas').getContext('2d');
        return inputs.filter(input=>!input.value).map(input=>{
          const placeholder=getComputedStyle(input,'::placeholder');
          const control=getComputedStyle(input);
          ctx.font=placeholder.fontWeight+' '+placeholder.fontSize+' '+placeholder.fontFamily;
          const textWidth=ctx.measureText(input.placeholder).width;
          return [input.placeholder,textWidth-(input.clientWidth-parseFloat(control.paddingLeft)-parseFloat(control.paddingRight))];
        }).filter(([,delta])=>delta>1);
      });
      assert.deepEqual(overflow,[]);
    };
    const checkOverlay=async()=>{
      const filter=await page.locator('.fr-screen').evaluate(el=>getComputedStyle(el,'::before').backdropFilter);
      // Account cards may have no header mask, while scrolling sections do.
      assert.equal(filter,'none');
    };

    await fixture(page,url,'regression');
    await page.goto(url);
    const nav=page.locator('.fr-bottom-nav');
    await nav.waitFor();
    const home=await nav.boundingBox();
    const angle=value=>page.evaluate(value=>{
      window.testAngle=value;
      window.dispatchEvent(new Event('orientationchange'));
    },value);
    if(width===390)await angle(90);
    await page.setViewportSize({width:height,height:width});
    await page.locator('#fr-orientation-notice').waitFor();
    if(width===390){
      await angle(0);
      await page.setViewportSize({width,height:height-220});
      await page.locator('#fr-orientation-notice').waitFor({state:'hidden',timeout:400});
      assert.deepEqual(await nav.boundingBox(),home);
      assert.equal(await page.locator('.fr-app').evaluate(app=>app.offsetHeight),height);
    }
    await page.setViewportSize({width,height});
    await page.locator('#fr-orientation-notice').waitFor({state:'hidden'});
    assert.deepEqual(await nav.boundingBox(),home);
    assert.equal(await page.locator('#finrate').evaluate(el=>el.inert),false);

    await button('Открыть меню').click();
    await page.getByText('Учёт',{exact:true}).click();
    await button('Счета и кошельки').click();
    await section('account','card').click();
    await section('account-panel-info').click();
    await page.getByRole('dialog',{name:'О сумме'}).waitFor();
    await checkOverlay();
    const shade=await page.locator('.fr-popup-shade').evaluate(el=>({
      filter:getComputedStyle(el).backdropFilter,
      coversTop:el.getBoundingClientRect().top<=el.closest('.fr-app').getBoundingClientRect().top
    }));
    assert.deepEqual(shade,{filter:'none',coversTop:true});
    await page.mouse.click(4,4);
    await back();

    await section('account-new').click();
    assert.deepEqual(await section('account-type-set').evaluateAll(buttons=>buttons.map(button=>button.getAttribute('aria-pressed'))),['false','false','false']);
    await section('account-type-set','bank').click();
    await formPlaceholdersFit();
    await field('opening').fill('1234,56');
    assert.match(await field('opening').inputValue(),/1\s234,56/);
    assert.equal(await page.locator('.fu-money-field:has(input[name=opening]) > span:not([hidden])').textContent(),'₽');
    await back();
    const discard=button('Выйти без сохранения');
    if(await discard.isVisible())await discard.click();
    await section('account-type-set','credit').click();
    await formPlaceholdersFit();
    const duration=field('days');
    assert.equal(await duration.getAttribute('inputmode'),'numeric');
    assert.equal(await duration.getAttribute('aria-label'),'Количество месяцев');
    assert.equal(await duration.evaluate(el=>el.closest('label').textContent.includes('₽')),false);
    await field('name').fill('Проверочная кредитка');
    await field('limit').fill('25000');
    await duration.fill('1,5');
    assert.equal(await duration.evaluate(el=>el.validity.patternMismatch),true);
    await chooseMode('Дней после покупки');
    assert.equal(await duration.getAttribute('aria-label'),'Количество дней');
    await formPlaceholdersFit();
    await chooseMode('По выписке');
    assert.equal(await duration.count(),0);
    await chooseMode('До конца месяца');
    await duration.fill('13');
    await page.locator('button[type=submit]').click();
    await page.getByRole('alert').filter({hasText:'Проверьте лимит и правила погашения.'}).waitFor();
    await duration.fill('2');
    await page.locator('button[type=submit]').click();
    await page.getByRole('heading',{name:'Проверочная кредитка'}).waitFor();
    await section('account-panel-actions').click();
    await sheet.waitFor();
    await checkOverlay();
    await section('credit-settings').click();
    assert.equal(await duration.inputValue(),'2');
    await chooseMode('Дней после покупки');
    await duration.fill('55');
    await page.locator('button[type=submit]').click();
    await page.getByRole('heading',{name:'Проверочная кредитка'}).waitFor();
    const saved=await fixture(page,url);
    assert.deepEqual(saved.accounts.find(account=>account.name==='Проверочная кредитка').credit.grace,{mode:'days',days:55});
    assert.deepEqual(errors,[]);
    await context.close();
    console.log('PASS test.23',width,height,colorScheme,'rotation, overlay, account type, placeholders, whole credit duration');
  }
}finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
