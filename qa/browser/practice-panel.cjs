'use strict';
const assert=require('node:assert/strict');
module.exports=async function practicePanel(page,id){
  await page.goto(`chrome-extension://${id}/demo.html`);
  const host=page.locator('aside#rm-local-m1-panel');await host.waitFor({state:'attached'});
  const draft=page.locator('[data-testid="tweetTextarea_0"]');
  // DOM access for this extension-owned demo only. Read/scroll for selectors;
  // actual button activation is a trusted browser mouse input, not dispatchEvent.
  async function press(name,opts={}){const pt=await host.evaluate((h,{name,opts})=>{
    const r=chrome.dom.openOrClosedShadowRoot(h);const scope=opts.firstCard?r.querySelector('.rm-card'):r;
    const els=[...scope.querySelectorAll('button')].filter(b=>b.textContent.trim()===name&&b.getClientRects().length&&!b.disabled);
    if(els.length!==(opts.count??1))throw Error('unexpected visible button count: '+name+' '+els.length);
    const b=els[opts.index??0];b.scrollIntoView({block:'center',inline:'nearest'});const box=b.getBoundingClientRect();const x=box.left+box.width/2,y=box.top+box.height/2;
    if(!b.contains(r.elementFromPoint(x,y)))throw Error('button not hit-testable: '+name);return {x,y};
  },{name,opts});await page.mouse.click(pt.x,pt.y)}
  const state=()=>host.evaluate(h=>{const r=chrome.dom.openOrClosedShadowRoot(h);return {text:r.querySelector('section').innerText,rows:[...r.querySelectorAll('.rm-card')].map(c=>[c.querySelector('.rm-en').textContent,c.querySelector('.rm-zh').textContent])}});
  await press('两批练习（仅本地）');const first=await state();assert.equal(first.rows.length,3);assert.deepEqual(first.rows[0],['I would start with timing.','我会先测试时机。']);assert.match(first.text,/自然/);assert.match(first.text,/1\/2/);
  await press('下一批');const next=await state();assert.equal(next.rows.length,3);assert.deepEqual(next.rows[0],['Where did players hesitate?','玩家在哪里犹豫了？']);assert.match(next.text,/提问/);assert.match(next.text,/2\/2/);assert.equal(await draft.innerText(),'');
  console.log('PASS 16: next batch changes English, Chinese and tone with no draft write');
  await press('上一批');assert.deepEqual((await state()).rows,first.rows);assert.match((await state()).text,/自然/);assert.equal(await draft.innerText(),'');console.log('PASS 17: previous batch restores all three original bilingual pairs');
  await press('两句练习（仅本地）');await press('逐句');const second=()=>press('只插入这一句',{firstCard:true,count:2,index:1});await draft.click();await draft.fill('保留');await second();assert.equal(await draft.innerText(),'保留');assert.match((await state()).text,/未写入/);console.log('PASS 18: trusted sentence click preserves nonempty draft');
  await draft.fill('');await draft.click();await second();await page.waitForFunction(()=>chrome.dom.openOrClosedShadowRoot(document.querySelector('#rm-local-m1-panel')).querySelector('section').innerText.includes('文字读回一致'));assert.equal(await draft.innerText(),'What comes next?');await second();assert.equal(await draft.innerText(),'What comes next?');console.log('PASS 19: only the selected second sentence is inserted once');
  await require('./panel-search.cjs')(page,host,draft,press);
};
