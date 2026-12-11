'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),{DatabaseSync}=require('node:sqlite'),{chromium}=require('playwright');
const account=n=>require('../../server/account/'+n+'.cjs');
(async()=>{
 const db=new DatabaseSync(':memory:');let browser,clock=10;
 try{
  db.exec(`PRAGMA foreign_keys=ON;CREATE TABLE rm_accounts(id TEXT PRIMARY KEY,status TEXT);CREATE TABLE rm_sessions(token_hash TEXT PRIMARY KEY,account_id TEXT,expires_at INTEGER,revoked_at INTEGER);INSERT INTO rm_accounts VALUES('A','active'),('B','active');`+account('notice-inbox').schema+';'+account('notice-read-state').schema);
  const proofA=Symbol(),proofB=Symbol(),now=()=>clock;
  const sessions=account('session-lifecycle')(db,{verifyIdentity:p=>p===proofA?'A':p===proofB?'B':null,ttlMs:10,now});
  const ta=(await sessions.issue(proofA)).token,tb=(await sessions.issue(proofB)).token;
  const logoutRoute=account('logout-route')(sessions),service=account('notice-service')(db,{now}),counts=account('notice-read-state').create(db,{now}),put=db.prepare('INSERT INTO rm_notices VALUES(?,?,?,?)');
  for(let n=1;n<=21;n++)put.run('A',n,'account_updated',n);put.run('B',1,'quota_period_updated',1);
  browser=await chromium.launch({channel:'chromium',headless:true});const page=await browser.newPage({offline:true});await page.setContent('<main></main>');
  let holdRead=false,releaseRead,signalRead;const readStarted=new Promise(r=>signalRead=r);let holdLoss=false,signalLoss,releaseLoss;const lostStarted=new Promise(r=>signalLoss=r);let loseNextMark=false,refuseNext=null;const calls=[];await page.exposeFunction('fixtureTransport',async req=>{const refused=refuseNext===req.method;if(refused)refuseNext=null;const r=refused?{status:503}:req.url==='/v1/account/logout'?await logoutRoute(req):service(req);calls.push([req.method,req.url,r.status]);if(holdRead&&req.method==='GET'){holdRead=false;signalRead();await new Promise(r=>releaseRead=r);}if(loseNextMark&&req.method==='POST'){loseNextMark=false;if(holdLoss){holdLoss=false;signalLoss();await new Promise(r=>releaseLoss=r);}throw Error('fixture lost receipt');}return r;});
  // Actual client modules; only the local transport and identity verifier are injected.
  for(const n of ['quota','sync-appearance','sync-appearance-review','sync-appearance-restore','logout-client','notice-present','notice-pages','notice-session-view','notice-client','notice-view-status','notice-panel','notice-binding','notice-dom','notice-host','session-client']){
   const src=fs.readFileSync(require.resolve('../../server/account/'+n+'.cjs'),'utf8');await page.addScriptTag({content:`(()=>{const m=window.modules??={};const module={exports:{}};const require=k=>{if(!Object.hasOwn(m,k))throw Error('unavailable module '+k);return m[k];};${src}\nm[${JSON.stringify('./'+n+'.cjs')}]=module.exports;})();`});
  }
  await page.evaluate(t=>{window.client=modules['./session-client.cjs'](fixtureTransport);window.show=token=>{if(!client.connect(token))throw Error('fixture session rejected');modules['./notice-host.cjs'](document.querySelector('main'),client);};show(t);},ta);
  const click=name=>page.getByRole('button',{name,exact:true}).click(),wait=t=>page.getByText(t,{exact:true}).waitFor(),rows=page.locator('li');a.deepEqual(calls,[]);
  await click('刷新');await wait('已加载 20 条通知');a.equal(await rows.count(),20);await page.getByRole('button',{name:'加载更早通知',exact:true}).focus();await page.keyboard.press('Enter');await wait('已加载 21 条通知');
  a.equal(await rows.last().evaluate(el=>el===document.activeElement),true);a.equal(calls.length,2);a.equal(counts.summary(ta).unread,21);
  await page.keyboard.press('Tab');a.equal(await rows.last().getByRole('button').evaluate(el=>el===document.activeElement),true);a.equal(calls.length,2);
  console.log('PASS keyboard paging focuses first appended notice without marking it');
  await page.keyboard.press('Enter');await wait('已确认标为已读');a.equal(await rows.last().evaluate(el=>el===document.activeElement),true);a.equal(calls.length,3);console.log('PASS keyboard mark keeps reading position on the confirmed notice');a.equal(counts.summary(ta).unread,20);a.equal(counts.summary(tb).unread,1);
  await click('未读');await click('刷新');await wait('已加载 20 条未读通知');a.equal(await rows.count(),20);
  await page.evaluate(t=>show(t),tb);a.equal(await rows.count(),0);await click('刷新');await wait('额度周期已更新');a.equal(await rows.count(),1);a.equal(await rows.getByRole('button',{name:'标为已读'}).isEnabled(),true);
  clock=20;await click('刷新');await wait('登录已失效，请重新登录');a.equal(await rows.count(),0);a.equal(await page.locator('button:enabled').count(),0);
  const base='/v1/account/notices';a.deepEqual(calls,[['GET',base,200],['GET',base+'?after=2',200],['POST',base+'/1/read',200],['GET',base+'?unread=1',200],['GET',base,200],['GET',base,401]]);
  const fresh=(await sessions.issue(proofA)).token;await page.evaluate(t=>show(t),fresh);
  await wait('尚未读取通知');a.equal(await rows.count(),0);a.equal(calls.length,6);
  await click('刷新');await wait('已加载 20 条通知');a.equal(await rows.count(),20);
  a.deepEqual(calls.slice(6),[['GET',base,200]]);a.equal(counts.summary(fresh).unread,20);
  await page.evaluate(()=>{window.beforeMark=client.openNoticePanel().readAction(21);window.beforeOther=client.openNoticePanel().readAction(20);});
  // Lose the response after SQLite has committed. A read, not a second write, settles the UI.
  loseNextMark=true;await rows.first().getByRole('button',{name:'标为已读'}).click();await wait('未确认标记结果，请刷新核对');
  a.equal(await rows.first().getByRole('button',{name:'标为已读'}).isDisabled(),true);a.equal(counts.summary(fresh).unread,19);
  a.equal(await rows.first().getByText('待核对（上次读取：未读）',{exact:true}).count(),1);a.equal(await rows.first().getByText('未读',{exact:true}).count(),0);a.equal(await rows.nth(1).getByText('未读',{exact:true}).count(),1);a.equal(calls.length,8);
  const blocked=await page.evaluate(async()=>{const panel=client.openNoticePanel();return [panel.readAction(21)===null,panel.renderState().rows.find(r=>r.id===21).canMarkRead,await beforeMark.run(),panel.readFeedback()?.status];});
  a.deepEqual(blocked,[true,false,'not_sent','unconfirmed']);a.equal(calls.length,8);
  console.log('PASS unresolved mark cannot be reissued by a saved or fresh panel control');
  a.equal(await rows.nth(1).getByRole('button',{name:'标为已读'}).isDisabled(),true);
  a.deepEqual(await page.evaluate(async()=>{const p=client.openNoticePanel();return [p.readAction(20)===null,await beforeOther.run(),p.readFeedback()?.id];}),[true,'not_sent',21]);a.equal(calls.length,8);
  console.log('PASS another mark cannot displace the unresolved notice or send a second write');
  await click('未读');a.equal(calls.length,8);await click('全部');a.equal(calls.length,8);
  a.equal(await rows.first().getByRole('button',{name:'标为已读'}).isDisabled(),true);
  a.equal(await page.evaluate(()=>client.openNoticePanel().readAction(21)===null),true);
  a.equal(await page.getByRole('button',{name:'刷新核对',exact:true}).isEnabled(),true);
  console.log('PASS tab round-trip preserves unresolved mark and sends no request');
  await click('刷新核对');await rows.first().getByText('已读',{exact:true}).waitFor();a.equal(await rows.first().getByRole('button').count(),0);
  a.deepEqual(calls.slice(7),[['POST',base+'/21/read',200],['GET',base,200]]);a.equal(counts.summary(fresh).unread,19);
  console.log('PASS lost committed mark reconciled by one explicit browser read and no repeated write');
  // This write never reaches the database. A failed readback must not silently clear its warning.
  const row=rows.nth(1),mark=row.getByRole('button',{name:'标为已读'});
  refuseNext='POST';await mark.click();await wait('未确认标记结果，请刷新核对');a.equal(counts.summary(fresh).unread,19);
  refuseNext='GET';await click('刷新核对');await wait('刷新失败，暂时显示上次读取的通知');
  a.equal(await page.getByText('未确认标记结果，请刷新核对',{exact:true}).count(),1);a.equal(await mark.isDisabled(),true);a.equal(await row.getByText('待核对（上次读取：未读）',{exact:true}).count(),1);
  a.equal(await page.getByRole('button',{name:'刷新核对',exact:true}).isEnabled(),true);
  await click('刷新核对');await wait('已加载 20 条通知');a.equal(await page.getByText('未确认标记结果，请刷新核对',{exact:true}).count(),0);
  a.equal(await row.getByText('未读',{exact:true}).count(),1);a.equal(await mark.isEnabled(),true);a.equal(counts.summary(fresh).unread,19);
  a.deepEqual(calls.slice(9),[['POST',base+'/20/read',503],['GET',base,503],['GET',base,200]]);
  await mark.click();await wait('已确认标为已读');a.equal(counts.summary(fresh).unread,18);a.deepEqual(calls.slice(12),[['POST',base+'/20/read',200]]);
  a.equal(await rows.getByText('待核对（上次读取：未读）',{exact:true}).count(),0);console.log('PASS uncertain row labels last known state until authoritative readback');
  console.log('PASS unsuccessful mark and failed readback keep warning until explicit successful recheck');
  // A new arrival moves the affected row from the end of page one onto page two.
  loseNextMark=true;holdLoss=true;await rows.last().getByRole('button',{name:'标为已读'}).click();await wait('正在标记');await lostStarted;
  await click('未读');a.equal(calls.length,14);releaseLoss();await page.waitForFunction(()=>client.openNoticePanel().pendingRead()===null);
  a.equal(await page.getByText('未确认标记结果，请刷新核对',{exact:true}).count(),1);
  await click('全部');await wait('未确认标记结果，请刷新核对');a.equal(calls.length,14);
  console.log('PASS lost in-flight mark survives tab change without an automatic request');
  put.run('A',22,'account_updated',22);await click('刷新核对');await wait('已加载 20 条通知');
  a.equal(await page.getByText('本页未找到这条通知，可加载更早通知继续核对',{exact:true}).count(),1);
  a.deepEqual(calls.slice(13),[['POST',base+'/2/read',200],['GET',base,200]]);
  await click('加载更早通知');await wait('已加载 22 条通知');await rows.nth(20).getByText('已读',{exact:true}).waitFor();
  a.equal(await page.getByText('本页未找到这条通知，可加载更早通知继续核对',{exact:true}).count(),0);
  a.deepEqual(calls.slice(15),[['GET',base+'?after=3',200]]);a.equal(counts.summary(fresh).unread,18);
  console.log('PASS pushed-out all-notices row needs explicit older-page readback, no second write');
  // Absence in a filtered page proves neither that the write committed nor that it failed.
  for(const id of [23,24])put.run('A',id,'account_updated',id);
  await click('未读');await click('刷新');await wait('已加载 20 条未读通知');
  refuseNext='POST';await rows.last().getByRole('button').click();await wait('未确认标记结果，请刷新核对');put.run('A',25,'account_updated',25);
  await click('刷新核对');await wait('已加载 20 条未读通知，还有更早的未读通知');
  const olderHint='本页未找到这条通知，可加载更早通知继续核对';a.equal(await page.getByText(olderHint,{exact:true}).count(),1);
  await click('加载更早通知');await wait('已加载 21 条未读通知');a.equal(await page.getByText(olderHint,{exact:true}).count(),0);
  a.equal(await rows.last().getByRole('button').isEnabled(),true);a.equal(counts.summary(fresh).unread,21);
  loseNextMark=true;await rows.last().getByRole('button').click();await wait('未确认标记结果，请刷新核对');await click('刷新核对');
  await wait('未读列表中未找到这条通知，请到全部通知核对');a.equal(await rows.count(),20);a.equal(counts.summary(fresh).unread,20);
  a.deepEqual(calls.slice(16),[['GET',base+'?unread=1',200],['POST',base+'/3/read',503],['GET',base+'?unread=1',200],['GET',base+'?unread=1&after=4',200],['POST',base+'/3/read',200],['GET',base+'?unread=1',200]]);
  console.log('PASS unread readback distinguishes a displaced unread row from absence after a lost receipt');
  await click('全部');a.equal(calls.length,22);
  const carried='已切到全部通知，请刷新核对原通知';a.equal(await page.getByText(carried,{exact:true}).count(),1);
  await click('刷新核对');await wait(olderHint);await click('加载更早通知');await wait('已加载 25 条通知');
  await rows.nth(22).getByText('已读',{exact:true}).waitFor();a.equal(await page.getByText(olderHint,{exact:true}).count(),0);
  a.deepEqual(calls.slice(22),[['GET',base,200],['GET',base+'?after=6',200]]);
  console.log('PASS unread-to-all handoff carries target without a request; explicit reads find its committed state');
  await page.evaluate(()=>client.openNoticePanel().dispose());await wait('收件箱已关闭');
  a.equal(await rows.count(),0);a.equal(await page.locator('button:enabled').count(),0);a.equal(await page.evaluate(()=>client.connected()),true);a.equal(calls.length,24);
  console.log('PASS explicit reauthentication restores only on refresh; manual close is not expiry');
  const tokenB=(await sessions.issue(proofB)).token;for(let id=2;id<=4;id++)put.run('B',id,'account_updated',id);
  await page.evaluate(t=>show(t),tokenB);await click('未读');await click('刷新');await wait('已加载 4 条未读通知');
  const offset=calls.length;for(const [id,target,remaining] of [[3,'row:2',3],[1,'row:2',2],[2,'row:4',1],[4,'unread',0]]){
   const control=page.locator('[data-control="mark:'+id+'"]');await control.focus();await page.keyboard.press('Enter');await control.waitFor({state:'detached'});
   a.equal(await page.evaluate(()=>document.activeElement.dataset.control),target);a.equal(await rows.count(),remaining);a.equal(counts.summary(tokenB).unread,remaining);
  }
  a.deepEqual(calls.slice(offset),[3,1,2,4].map(id=>['POST',base+'/'+id+'/read',200]));console.log('PASS unread keyboard mark focuses next row, previous row, or unread tab when empty');
  for(let id=5;id<=25;id++)put.run('B',id,'account_updated',id);
  await click('刷新');await wait('已加载 20 条未读通知，还有更早的未读通知');const startDrain=calls.length;
  for(let id=25;id>=6;id--){const mark=page.locator('[data-control="mark:'+id+'"]');await mark.focus();await page.keyboard.press('Enter');await mark.waitFor({state:'detached'});}
  a.equal(await rows.count(),0);a.equal(counts.summary(tokenB).unread,1);a.deepEqual(calls.slice(startDrain),Array.from({length:20},(_,i)=>['POST',base+'/'+(25-i)+'/read',200]));
  a.equal(await page.evaluate(()=>document.activeElement.dataset.control),'more');await page.keyboard.press('Enter');await wait('已加载 1 条未读通知');
  a.equal(await page.evaluate(()=>document.activeElement.dataset.control),'row:5');a.deepEqual(calls.slice(startDrain+20),[['GET',base+'?unread=1&after=6',200]]);a.equal(counts.summary(tokenB).unread,1);
  console.log('PASS draining visible unread notices focuses pagination without fetching until Enter');
  for(let id=26;id<=46;id++)put.run('B',id,'account_updated',id);
  await click('刷新');await wait('已加载 20 条未读通知，还有更早的未读通知');const retryStart=calls.length;
  refuseNext='GET';await page.getByRole('button',{name:'加载更早通知'}).focus();await page.keyboard.press('Enter');await page.getByRole('button',{name:'重试加载'}).waitFor();
  a.equal(await page.evaluate(()=>document.activeElement.dataset.control),'more');a.equal(calls.length,retryStart+1);
  db.prepare('DELETE FROM rm_notices WHERE account_id=? AND id=?').run('B',27);await page.keyboard.press('Enter');await wait('翻页位置已失效，暂时显示上次读取的通知，请从首页刷新');
  a.equal(await page.evaluate(()=>document.activeElement.dataset.control),'refresh');a.equal(await rows.count(),20);a.equal(calls.length,retryStart+2);
  await page.keyboard.press('Enter');await wait('已加载 20 条未读通知，还有更早的未读通知');a.equal(await page.locator('[data-control="row:27"]').count(),0);a.equal(await page.locator('[data-control="row:26"]').count(),1);
  a.deepEqual(calls.slice(retryStart),[['GET',base+'?unread=1&after=27',503],['GET',base+'?unread=1&after=27',400],['GET',base+'?unread=1',200]]);
  console.log('PASS keyboard paging recovers from temporary failure then expired cursor only on explicit input');
  const off=calls.length;holdRead=true;await page.getByRole('button',{name:'加载更早通知'}).focus();await page.keyboard.press('Enter');await readStarted;
  const list=page.getByRole('list',{name:'未读账号通知',exact:true});a.equal(await list.count(),1);a.equal(await list.getAttribute('aria-busy'),'true');await page.getByRole('button',{name:'未读',exact:true}).focus();releaseRead();await wait('已加载 21 条未读通知');
  a.equal(await list.getAttribute('aria-busy'),'false');a.equal(await page.evaluate(()=>document.activeElement.dataset.control),'unread');a.equal(await rows.count(),21);a.deepEqual(calls.slice(off),[['GET',base+'?unread=1&after=26',200]]);
  await click('全部');a.equal(await page.getByRole('list',{name:'全部账号通知',exact:true}).count(),1);a.equal(calls.length,off+1);console.log('PASS named notice list exposes paging busy state and preserves manually moved focus');
  const logoutStart=calls.length;const localMessage='本机已退出账号';refuseNext='POST';
  a.equal(await page.evaluate(()=>client.logout()),'unconfirmed');a.equal(await page.getByText(localMessage,{exact:true}).count(),1);a.equal(await rows.count(),0);a.equal(await page.locator('button:enabled').count(),0);a.equal(await page.evaluate(()=>client.connected()),false);
  a.equal(await page.evaluate(()=>client.logout()),'not_sent');a.equal(service({method:'GET',url:base,headers:{authorization:'Bearer '+tokenB}}).status,200);
  const nextB=(await sessions.issue(proofB)).token;await page.evaluate(t=>show(t),nextB);a.equal(await page.evaluate(()=>client.logout()),'confirmed');await wait(localMessage);
  a.equal(service({method:'GET',url:base,headers:{authorization:'Bearer '+nextB}}).status,401);a.deepEqual(calls.slice(logoutStart),[['POST','/v1/account/logout',503],['POST','/v1/account/logout',204]]);
  console.log('PASS local sign-out clears notices without claiming revocation on an unconfirmed logout');
  console.log('PASS notice browser session with SQLite pagination, scoped mark and expiry');
 }finally{if(browser)await browser.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
