'use strict';
const assert = require('node:assert/strict');
module.exports = async function popupEntry(page) {
  // Real extension document hosted in a tab, not an emulation of a toolbar user gesture.
  const original = new URL(page.url());
  assert.match(original.href, /^chrome-extension:\/\/[a-p]{32}\/demo\.html$/);
  const ctx = page.context(), start = new Set(ctx.pages());
  const popup = await ctx.newPage(); let library;
  try {
    await popup.bringToFront();
    await popup.goto(new URL('popup.html',original).href);
    const status = popup.locator('#frontStatus');
    await popup.getByText('请先打开支持站点的一条帖子或笔记详情。',{exact:true}).waitFor();
    assert.ok(await popup.locator('#primary').isDisabled());
    assert.ok(await popup.locator('#library').isEnabled());
    assert.equal(await popup.locator('#lab').evaluate(d=>d.open),false);
    console.log('PASS 24: unsupported active extension tab disables the primary action but keeps the library available');
    const summary=popup.locator('#lab > summary');
    assert.equal(await popup.locator('#demo').isVisible(),false);
    await summary.click();await popup.locator('#demo').waitFor({state:'visible'});
    await summary.click();await popup.locator('#demo').waitFor({state:'hidden'});
    assert.equal(await popup.locator('#lab').evaluate(d=>d.open),false);
    assert.ok(await popup.locator('#primary').isDisabled());
    assert.equal(ctx.pages().length,start.size+1);
    console.log('PASS 25: opening and closing tools reveals then hides practice without opening another tab');
    [library]=await Promise.all([ctx.waitForEvent('page',{timeout:10000}),popup.locator('#library').click()]);
    await library.waitForURL(new URL('library.html',original).href);await library.locator('#hist').waitFor();
    assert.ok(await library.locator('#hist').isEnabled());assert.equal(ctx.pages().length,start.size+2);
    assert.equal(await page.locator('[data-testid="tweetTextarea_0"]').innerText(),'What comes next?');
    console.log('PASS 26: library opens in the same extension, leaving the original practice draft unchanged');
  } finally {if(library)await library.close();await popup.close()}
  await require('./panel-modes.cjs')(page);
};
