import assert from 'node:assert/strict';
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {resolve,extname} from 'node:path';import {chromium} from 'playwright';import binary from '@sparticuz/chromium';
const root=resolve(process.env.PAGES_CANDIDATE||'../../pages-candidate');const base='/finrate-full-test/',route=base+'experiment/design/open-ui/';
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.json':'application/json'};
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;if(!path.startsWith(base)){res.writeHead(404).end();return}let file=path.slice(base.length);if(!file||file.endsWith('/'))file+='index.html';const target=resolve(root,file);if(!target.startsWith(root+'/')){res.writeHead(404).end();return}try{const bytes=await readFile(target);res.writeHead(200,{'Content-Type':types[extname(target)]||'application/octet-stream'}).end(bytes)}catch{res.writeHead(404).end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
const intersects=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
try{browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(a=>a!=='--single-process')});
 for(const [width,height,theme] of [[320,568,'dark'],[390,844,'light'],[1100,800,'light']]){
  const ctx=await browser.newContext({viewport:{width,height},colorScheme:theme,isMobile:width<500,hasTouch:width<500,reducedMotion:'no-preference'});const p=await ctx.newPage();let errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port+route+'?demo=1');await p.waitForFunction(()=>document.querySelectorAll('.frx-pad').length===1);await p.locator('.frx-pad').waitFor();const menu=p.locator('.fr-persistent-menu');const original=await menu.boundingBox();assert.ok(original);
  assert.equal(await p.locator('.fr-demo-strip,.gear197').count(),0);
  if(width===390){
   const popup=p.locator('dialog.quick208[open]');
   await menu.click({delay:390});
   await popup.waitFor();
   assert.equal(await popup.locator('[aria-pressed=true]').count(),1);
   await popup.getByText('Настройки системы',{exact:true}).tap();
   await p.locator('[data-screen=system-settings]').waitFor();
   await p.getByRole('button',{name:'Назад',exact:true}).tap();
   await popup.waitFor();await p.keyboard.press('Escape');await popup.waitFor({state:'detached'});
   await p.locator('[data-number="4"]').tap();
   const pick=p.locator('.frx-picks [data-step="0"]');
   await pick.click({delay:390});await popup.waitFor();
   await popup.locator('button').first().tap();
   await p.locator('[data-action=save]').waitFor();
   await p.getByRole('button',{name:'Назад',exact:true}).tap();
   await popup.waitFor();assert.match(await p.locator('.frx-pad output').innerText(),/^4/);
   await p.keyboard.press('Escape');await popup.waitFor({state:'detached'});
   await p.locator('[data-number=backspace]').tap();
  }
  const pull=async locator=>{
   const box=await locator.boundingBox(),x=box.x+box.width/(locator===nav?6:4),y=box.y+box.height/2;
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-55,y,{steps:8});await p.waitForTimeout(190);
   const edge=await locator.evaluate(e=>[+e.style.getPropertyValue('--pull202'),+e.style.getPropertyValue('--lift202')]);
   assert.ok(edge[0]<-.45&&edge[1]>.8,JSON.stringify(edge));
   await p.mouse.up();await p.waitForFunction(()=>!document.querySelector('[data-glass202]'));
  };
  const nav=p.locator('.fr-bottom-nav');
  if(width===390)await pull(p.locator('.frx-switch'));
  for(const n of ['4','5','0'])await p.locator(`[data-number="${n}"]`).click();await p.waitForFunction(()=>document.querySelector('.fr-persistent-menu[data-frx-cancel]')?.getBoundingClientRect().width>=103);const moved=await menu.boundingBox();assert.ok(Math.abs(original.x+original.width-moved.x-moved.width)<2,'right edge remains fixed');assert.ok(Math.abs(original.y-moved.y)<2,'top edge remains fixed');
  await p.waitForFunction(()=>getComputedStyle(document.querySelector(".frx-menu-caption")).opacity==="1");assert.ok(await menu.evaluate(e=>{const c=e.querySelector(".frx-menu-caption");return c.clientWidth>=c.scrollWidth-1&&c.clientHeight>=c.scrollHeight&&getComputedStyle(e.querySelector(".fr-menu-bars")).opacity==="0"}),"caption fits without bars");
  assert.equal(await p.locator('.frx-cancel').count(),0,'no separate cancel overlay');await p.getByRole('button',{name:'Другие категории',exact:true}).click();await p.locator('[data-category-results]').waitFor();if(await p.getByRole('button',{name:'Понятно',exact:true}).isVisible())await p.getByRole('button',{name:'Понятно',exact:true}).click();assert.equal(await menu.getAttribute('data-frx-cancel'),null);await p.getByRole('button',{name:'Назад',exact:true}).click();await p.waitForFunction(()=>document.querySelectorAll('.frx-pad').length===1);await p.locator('.frx-pad').waitFor();
  assert.ok(await menu.evaluate(e=>e.hasAttribute('data-frx-cancel')&&!e.flow198?.some(a=>a.playState==='running')&&getComputedStyle(e.querySelector('.frx-menu-caption')).opacity==='1'),'ready on return');
 await p.addLocatorHandler(p.locator("dialog[data-help-tip][open]"),async tip=>{await tip.getByRole("button",{name:"Понятно",exact:true}).click()});
  await menu.click();await p.locator('dialog.frx-confirm').waitFor();let modal=await p.locator('dialog.frx-confirm').boundingBox();assert.ok(modal.width<=340&&modal.height<height,'compact dialog');await p.getByRole('button',{name:'Отменить ввод',exact:true}).click();await p.waitForFunction(()=>document.querySelectorAll('.frx-pad').length===1);await p.locator('.frx-pad').waitFor();assert.match(await p.locator('.frx-pad output').innerText(),/^0/);assert.equal(await menu.getAttribute('aria-label'),'Открыть меню');await p.getByRole('button',{name:'Открыть разделы'}).click();
  await p.locator('.frx-plus').waitFor();await p.locator('.flow198').waitFor({state:'detached'});
  if(width===390)await pull(nav);
  await p.locator('.frx-plus').click();
  await p.locator('.frx-pad').waitFor();await p.locator('.flow198').waitFor({state:'detached'});
  assert.equal(await p.locator('.frx-pad').count(),1);
  assert.equal(await menu.evaluate(b=>getComputedStyle(b).borderTopWidth),'0px');
  const starts=[];
  if(width===390){
   const waitDock=async()=>{await p.locator('.flow198').waitFor({state:'detached'})};
   for(const name of ['Сводка','План','Операции']){
    await p.locator('.frx-open').click();await waitDock();
    await p.locator('.fr-bottom-nav button').filter({hasText:name}).click();
    const first=p.locator({'Сводка':'.fr-trend-card','План':'.fr-month','Операции':'.fr-toolbar'}[name]).first();
    await first.waitFor();await p.waitForTimeout(400);starts.push((await first.boundingBox()).y);
    if(name!=='Сводка'){
     await nav.locator('button').filter({hasText:name}).click({delay:390});
     assert.equal(await p.locator("dialog.quick208[open]").count(),0);
    }
    await p.locator('.frx-plus').click();
    await waitDock();await p.locator('.frx-pad').waitFor();
   }
  }
  {
   await menu.click();const gear=p.locator('[data-action=prefs209]');
   await gear.waitFor();assert.equal(await p.locator(".fr-mode").count(),0);
   if(starts.length){
    await p.waitForTimeout(400);starts.push((await p.locator('.fr-menu-list .mode-items').boundingBox()).y);
    assert.ok(Math.max(...starts)-Math.min(...starts)<1,JSON.stringify(starts));
   }
   await gear.click();const modal=p.locator('dialog.quick208[open]');await modal.waitFor();
   assert.ok(await modal.evaluate(e=>e.matches(':modal')));
   assert.equal(await modal.locator('[data-prefs-back]').count(),0);
   assert.ok(await menu.isVisible());
   await p.waitForTimeout(220);await p.mouse.click(3,3);
   await modal.waitFor({state:'detached'});await gear.waitFor();
   await gear.click();await modal.waitFor();assert.equal(await modal.locator('.handle200').count(),0);await p.keyboard.press('Escape');
   await modal.waitFor({state:'detached'});await gear.waitFor();
  }
  assert.deepEqual(errors,[]);await ctx.close();console.log('Open UI layout',width,theme,'PASS');
 }
}finally{await browser?.close();server.close()}

