'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chromium',headless:true});
 try{
  const page=await browser.newPage({offline:true});await page.setContent('<main></main>');
  const names=['notice-binding','notice-dom','notice-panel','notice-host'];
  for(const name of names){const src=fs.readFileSync(require.resolve('../../server/account/'+name+'.cjs'),'utf8');
   await page.addScriptTag({content:`(()=>{const m=window.modules??={};const module={exports:{}};const require=p=>m[p];${src}\nm[${JSON.stringify('./'+name+'.cjs')}]=module.exports;})();`});}
  await page.evaluate(()=>{
   const mk=modules['./notice-panel.cjs'],mount=modules['./notice-host.cjs'],host=document.querySelector('main');window.calls=[];
   const client=name=>{let loaded=false;const snap=tab=>({tab,state:loaded?'ready':'idle',rows:loaded?[{id:1,title:name,createdMs:1,read:false,label:'未读'}]:[],message:loaded?'已加载':'尚未读取通知',action:null});return mk({noticeCenter:snap,noticePageAction:()=>null,noticeRefreshAction:tab=>({run:async()=>{calls.push(name+':read');loaded=true;return snap(tab);}}),noticeReadAction:()=>({id:1,run:()=>{calls.push(name+':mark');return new Promise(r=>window.finish=()=>r('confirmed'));}})});};
   window.one=client('账号甲');window.two=client('账号乙');window.show=p=>mount(host,{openNoticePanel:()=>p});window.off1=show(one);
  });
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  await click('刷新');await page.getByText('账号甲',{exact:true}).waitFor();
  await page.evaluate(()=>window.oldRefresh=document.querySelector('[data-control="refresh"]'));
  await click('标为已读');await page.getByText('正在标记',{exact:true}).waitFor();
  await page.evaluate(()=>{window.off2=show(two);off1();oldRefresh.click();finish();});
  await click('刷新');await page.getByText('账号乙',{exact:true}).waitFor();
  const text=()=>page.locator('main').innerText();assert.doesNotMatch(await text(),/账号甲|已确认标为已读/);
  await page.evaluate(()=>{window.last=document.querySelector('[data-control="mark:1"]');window.off3=show(null);off2();last.click();});
  assert.equal(await text(),'请先登录');assert.equal(await page.locator('main button').count(),0);
  await page.evaluate(()=>{off3();off3();});assert.equal(await text(),'');
  assert.deepEqual(await page.evaluate(()=>[calls,one.isClosed(),two.isClosed()]),[['账号甲:read','账号甲:mark','账号乙:read'],false,false]);
  console.log('PASS notice host replacement, late receipt, stale controls and disconnected cleanup');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
