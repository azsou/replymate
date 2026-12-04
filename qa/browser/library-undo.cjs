'use strict';
const assert=require('node:assert/strict');
// Continue with the two synthetic records from the export fixture, inside its temporary profile.
module.exports=async function libraryUndo(p){
  const view=()=>p.evaluate(()=>chrome.runtime.sendMessage({type:'replymate-library',op:'view'}));
  const before=await view();assert.equal(before.rows.length,2);
  const starred=before.rows.filter(r=>r.star);assert.equal(starred.length,1);const target=starred[0];
  const shown=s=>p.getByText(s,{exact:true}).waitFor();
  await p.locator('#fav').click();await shown('收藏 · 1 条');
  await p.getByRole('button',{name:'移出收藏（保留历史）',exact:true}).click();await shown('收藏 · 0 条');
  assert.equal(await p.locator('#rows article').count(),0);
  assert.deepEqual((await view()).rows,before.rows.map(r=>r.id===target.id?{...r,star:false}:r));
  console.log('PASS 8: unstar hides the favorite and preserves both history records');
  async function undo(label){await p.locator('#undoBtn').click();await shown('已撤销。');await shown(label);assert.deepEqual(await view(),before);assert.equal(await p.locator('#undoBtn').isHidden(),true)}
  await undo('收藏 · 1 条');console.log('PASS 9: timely undo restores original favorite without duplication');
  await p.locator('#hist').click();await shown('历史 · 2 条');
  const card=p.locator('#rows article').filter({has:p.getByText(target.en,{exact:true})});
  async function del(accept){const dlg=p.waitForEvent('dialog'),click=card.getByRole('button',{name:'删除历史记录',exact:true}).click();const d=await dlg;const kind=d.type(),msg=d.message();if(accept)await d.accept();else await d.dismiss();await click;assert.equal(kind,'confirm');assert.ok(msg.includes('删除这条历史及其收藏'))}
  await del(false);assert.deepEqual(await view(),before);assert.equal(await card.count(),1);assert.equal(await p.locator('#undoBtn').isHidden(),true);
  console.log('PASS 10: dismiss delete confirmation leaves history and favorites unchanged');
  await del(true);await shown('历史 · 1 条');assert.equal(await card.count(),0);assert.deepEqual((await view()).rows,before.rows.filter(r=>r.id!==target.id));
  await undo('历史 · 2 条');assert.equal(await card.count(),1);console.log('PASS 11: undo after confirmed single deletion restores original ID, text, order and star');
};
