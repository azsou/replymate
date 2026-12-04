'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
// Only these synthetic records are seeded, through the normal extension worker.
// This test exercises export UI and real browser downloads, not the star gesture.
module.exports=async function exportDownload(page,extensionId){
  const rows=[{en:'First idea.\nTry again?',zh:'第一个主意。\n再试一次？',star:true},{en:'Another idea.',zh:'另一个主意。',star:false}];
  for(const row of rows){
    for(const value of row.star?[true]:[true,false]){
      const reply=await page.evaluate(async({row,value})=>chrome.runtime.sendMessage({type:'replymate-library',op:'star',source:'demo:practice',en:row.en,zh:row.zh,value}),{row,value});
      assert.equal(reply?.star,value);
    }
  }
  await page.goto(`chrome-extension://${extensionId}/library.html`);
  await page.getByText('收藏 · 1 条',{exact:true}).waitFor();
  const events=[];page.on('download',event=>events.push(event));
  async function choose(scope,accept,count){
    const dlg=page.waitForEvent('dialog');const click=page.locator('#exportList').click();
    const d=await dlg;const caption=d.message();const type=d.type();
    if(accept)await d.accept();else await d.dismiss();await click;
    assert.equal(type,'confirm');assert.ok(caption.includes(`${scope}列表（${count} 条）`));
  }
  const read=()=>page.evaluate(()=>chrome.runtime.sendMessage({type:'replymate-library',op:'view'}));
  await page.locator('#hist').click();await page.getByText('历史 · 2 条',{exact:true}).waitFor();
  const before=await read();await choose('历史',false,2);
  await page.getByText('已取消，没有生成下载。',{exact:true}).waitFor();assert.equal(events.length,0);assert.deepEqual(await read(),before);
  console.log('PASS 5: cancel populated history export leaves downloads and records unchanged');
  async function verify(scope,label,selected){
    const n=events.length;const [d]=await Promise.all([page.waitForEvent('download'),choose(label,true,selected.length)]);
    assert.equal(d.suggestedFilename(),`ReplyMate-${scope}.json`);assert.equal(await d.failure(),null);
    const result=JSON.parse(await fs.readFile(await d.path(),'utf8'));
    assert.deepEqual(result,{schemaVersion:1,scope,items:selected.map(({en,zh,star})=>({platform:'练习页',en,zh,star}))});
    await page.getByText(`已交给浏览器下载：${label} ${selected.length} 条。`,{exact:true}).waitFor();
    assert.equal(events.length,n+1);assert.deepEqual(await read(),before);
  }
  await verify('history','历史',rows);console.log('PASS 6: one real history download, exact two bilingual rows and approved fields');
  await page.locator('#fav').click();await page.getByText('收藏 · 1 条',{exact:true}).waitFor();
  await verify('favorites','收藏',[rows[0]]);assert.equal(events.length,2);
  console.log('PASS 7: one favorites download, unstarred record excluded; source records unchanged');
};
