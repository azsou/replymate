'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
(async () => {
  const dir = require('node:fs').realpathSync(path.resolve(process.argv[2]));
  const ctx = await require('playwright').chromium.launchPersistentContext('', {channel:'chromium', offline:true, args:[`--disable-extensions-except=${dir}`, `--load-extension=${dir}`]});
  try {
    const manifest = JSON.parse(require('node:fs').readFileSync(path.join(dir,'manifest.json'),'utf8'));
    assert.ok(!manifest.key,'expected keyless unpacked extension');
    const id = require('node:crypto').createHash('sha256').update(dir).digest('hex').slice(0,32).replace(/[0-9a-f]/g,c=>String.fromCharCode(97+parseInt(c,16)));
    const page = await ctx.newPage(); const requests = [];
    ctx.on('request', r => {if (/^https?:/.test(r.url())) requests.push(r.url());});
    await page.goto(`chrome-extension://${id}/panel.html`);
    assert.equal(await page.evaluate(()=>chrome.runtime.id),id);
    const click = id => page.locator('#'+id).click();
    const focus = () => page.evaluate(() => document.activeElement.id);
    const storage = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
    const prior = await storage(); const pages = ctx.pages().map(p => p.url());
    const step = async (n,title) => {assert.equal(await page.locator('#guide-step').innerText(),title); assert.equal(await page.locator('#guide-count').innerText(),`第 ${n} 步，共 4 步`);};
    await click('go-guide'); await step(1,'核对 X 原帖'); assert.ok(await page.locator('#guide-prev').isDisabled());
    await click('guide-next'); await step(2,'确认发给模型的内容'); assert.equal(await focus(),'guide-step');
    await click('guide-privacy'); await page.keyboard.press('Escape'); await step(2,'确认发给模型的内容'); assert.equal(await focus(),'guide-privacy');
    await click('guide-prev'); await step(1,'核对 X 原帖'); await click('guide-next'); await click('guide-next'); await step(3,'只插入草稿');
    await click('guide-skip'); assert.equal(await focus(),'go-guide'); await click('go-guide'); await step(1,'核对 X 原帖');
    for(let i=0;i<3;i++) await click('guide-next'); await step(4,'决定是否收藏'); assert.equal(await page.locator('#guide-next').count(),0);
    await page.locator('#guide-finish').focus(); await page.keyboard.press('Enter'); assert.equal(await focus(),'go-guide');
    await click('go-guide'); await step(1,'核对 X 原帖'); await page.keyboard.press('Escape'); assert.equal(await focus(),'go-guide');
    assert.equal(await storage(),prior); assert.deepEqual(ctx.pages().map(p=>p.url()),pages); assert.deepEqual(requests,[]);
    console.log('PASS A3 guide steps, detour, focus, skip, finish, replay and isolation');
  } finally {await ctx.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
