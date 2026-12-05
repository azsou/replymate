'use strict';
const assert=require('node:assert/strict');
module.exports=async function panelSearch(page,host,draft,press){
  // Existing suite has enabled local storage and emptied its synthetic library.
  // Use only the extension-owned fixture and its single known draft.
  assert.match(page.url(),/^chrome-extension:\/\/[a-p]{32}\/demo\.html$/);assert.equal(await draft.innerText(),'What comes next?');
  const section=await host.evaluateHandle(h=>chrome.dom.openOrClosedShadowRoot(h).querySelector('section'));
  const first=await section.evaluate(s=>{const p=s.querySelector('.rm-en');return [p.textContent,p.parentElement.querySelector('.rm-zh').textContent]});assert.match(first[1],/主意/);
  async function wait(fn,arg){await page.waitForFunction(fn,{s:section,...arg},{timeout:7000})}
  await wait(({s})=>s.querySelector('.rm-en').parentElement.querySelector('button[aria-pressed="false"]'));
  await press('☆ 收藏',{firstCard:true});await wait(({s})=>s.querySelector('.rm-en').parentElement.querySelector('button[aria-pressed="true"]'));
  await press('★ 已收藏',{firstCard:true});await wait(({s})=>s.querySelector('[role="status"]').textContent.includes('历史仍保留'));
  async function click(sel){const pt=await section.evaluate((s,sel)=>{const r=s.getRootNode(),el=s.querySelector(sel);el.scrollIntoView({block:'center'});const b=el.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;if(!el.contains(r.elementFromPoint(x,y)))throw Error('fixture control not hit-testable');return {x,y}},sel);await page.mouse.click(pt.x,pt.y)}
  const q='input[type=search]',checkbox='input[type=checkbox]';await click(q);await page.keyboard.insertText('主意');await page.keyboard.press('Enter');
  const found=({s,first})=>{const row=s.querySelector('input[type=search]').parentElement.querySelector('.rm-card');return row?.querySelector('small')?.textContent==='历史'&&JSON.stringify([...row.querySelectorAll('p')].map(x=>x.textContent))===JSON.stringify(first)};
  await wait(found,{first});console.log('PASS 20: Chinese search finds the same bilingual practice card after unstar');
  await click(checkbox);await wait(({s})=>{const area=s.querySelector('input[type=search]').parentElement;return area.querySelector('input[type=checkbox]').checked&&area.innerText.includes('无匹配记录。')&&!area.querySelector('.rm-card')});console.log('PASS 21: favorites filter hides the unstarred history match');
  await page.keyboard.press('Escape');await wait(({s})=>{const q=s.querySelector('input[type=search]');return q.value==='主意'&&s.getRootNode().activeElement===q&&q.parentElement.querySelector('input[type=checkbox]').checked&&!q.parentElement.innerText.includes('无匹配记录。')});console.log('PASS 22: Escape from the checkbox preserves the query and returns focus');
  await page.keyboard.press('Enter');await wait(found,{first});assert.equal(await section.evaluate(s=>s.querySelector('input[type=checkbox]').checked),false);assert.equal(await draft.innerText(),'What comes next?');console.log('PASS 23: Enter restores all-history result without editing the draft');
  await require('./popup-entry.cjs')(page);
};
