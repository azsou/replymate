'use strict';
const assert=require('node:assert/strict');
module.exports=async function libraryExpiryClear(p,extensionId){
  assert.equal(p.url(),`chrome-extension://${extensionId}/library.html`);
  const read=()=>p.evaluate(()=>chrome.runtime.sendMessage({type:'replymate-library',op:'view'}));
  const initial=await read();assert.equal(initial.enabled,true);assert.deepEqual(initial.rows.map(({source,en,zh,star})=>({source,en,zh,star})),[
    {source:'demo:practice',en:'First idea.\nTry again?',zh:'第一个主意。\n再试一次？',star:true},
    {source:'demo:practice',en:'Another idea.',zh:'另一个主意。',star:false}
  ]);
  const status=s=>p.getByText(s,{exact:true}).waitFor();const undo=p.locator('#undoBtn');
  const choose=async(selector,accept,expected)=>{const dlg=p.waitForEvent('dialog');const click=selector.click();const d=await dlg;const correct=d.type()==='confirm'&&d.message().includes(expected);if(correct&&accept)await d.accept();else await d.dismiss();await click;assert.ok(correct,'unexpected confirmation');};
  await choose(p.locator('#erase'),false,'清空本机全部历史及收藏？此操作不能撤销。');assert.deepEqual(await read(),initial);console.log('PASS 12: cancel clear-all preserves both fixture rows and their star state');
  await p.locator('#fav').click();await status('收藏 · 1 条');const started=performance.now();await p.getByRole('button',{name:'移出收藏（保留历史）',exact:true}).click();await undo.waitFor({state:'visible'});await status('收藏 · 0 条');await undo.waitFor({state:'hidden',timeout:15000});assert.ok(performance.now()-started>=5900,'undo vanished too early');const unstarred=initial.rows.map(r=>({...r,star:false}));assert.deepEqual((await read()).rows,unstarred);console.log('PASS 13: undo control expires after the real-time window; original history remains unstarred');
  await p.locator('#hist').click();await status('历史 · 2 条');const target=p.locator('#rows article').filter({has:p.getByText('Another idea.',{exact:true})});await choose(target.getByRole('button',{name:'删除历史记录',exact:true}),true,'删除这条历史及其收藏');await status('历史 · 1 条');await undo.waitFor({state:'visible'});
  await choose(p.locator('#erase'),true,'清空本机全部历史及收藏？此操作不能撤销。');await status('历史 · 0 条');assert.equal(await undo.isHidden(),true);assert.deepEqual(await read(),{enabled:true,rows:[]});console.log('PASS 14: confirm clear-all removes remaining fixture and dismisses pending undo');
  await p.reload();await status('收藏 · 0 条');assert.equal(await undo.isHidden(),true);await p.locator('#hist').click();await status('历史 · 0 条');assert.deepEqual(await read(),{enabled:true,rows:[]});console.log('PASS 15: history and favorites remain empty after reload; opt-in is unchanged');
};
