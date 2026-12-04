import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import binary from '@sparticuz/chromium';

const appUrl=process.argv[2];
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(arg=>arg!=='--single-process')});
try {
  for(const colorScheme of ['light','dark']) {
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,colorScheme,reducedMotion:'no-preference'});
    await page.goto(appUrl);
    await page.getByRole('button',{name:'Сводка',exact:true}).click();
    await page.locator('[data-section-action=trend-summary]').click();
    const stack=await page.locator('.fr-screen').evaluate(screen=>({
      fade:getComputedStyle(screen,'::before').maskImage,
      layer:Number(getComputedStyle(screen,'::before').zIndex),
      header:Number(getComputedStyle(screen.querySelector('.fr-header')).zIndex)
    }));
    assert.match(stack.fade,/linear-gradient/);
    assert.ok(stack.layer<stack.header);
    const trigger=page.locator('[data-action=month-result-info]');
    const info=page.locator('.fr-info-dialog');
    for(let repeat=0;repeat<2;repeat++){
      await trigger.click();
      await info.waitFor();
      await page.waitForFunction(()=>document.querySelector('.fr-info-dialog').getAnimations().length>0);
      await page.waitForFunction(()=>getComputedStyle(document.querySelector('.fr-info-dialog')).opacity==='1');
      await page.mouse.click(4,4);
      await info.waitFor({state:'hidden'});
    }
    await page.close();
  }
  console.log('PASS modal reopening and fade layer below controls in both themes');
} finally {
  await browser.close();
}
