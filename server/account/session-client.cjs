'use strict';
const {utcBoundary}=require('./quota.cjs');
const makeRestore=require('./sync-appearance-restore.cjs');
const snapshot=require('./sync-appearance.cjs');
const makeReview=require('./sync-appearance-review.cjs');
const makeLogout=require('./logout-client.cjs');
const describeNotice=require('./notice-view-status.cjs');
const describeUnreadPage=describeNotice.unreadPage;
const makePanel=require('./notice-panel.cjs');
const makeNotices=require('./notice-client.cjs');
// One owner of connection changes. Expose reads and explicit actions, not the child connect methods.
module.exports=function sessionClient(send,local=null,generationAdapters=null){
 if(typeof send!=='function')throw TypeError('transport required');
 if(local!==null&&(typeof local.readLocal!=='function'||(local.replaceIfCurrent!==undefined&&typeof local.replaceIfCurrent!=='function')))throw TypeError('local appearance adapter required');
 // In-process only; absent by default. No remote generation route or stored tokens.
 const generation=generationAdapters===null?null:require('./reviewed-generation.cjs').reviewSession(generationAdapters);
 const logout=makeLogout(send);let restore=null, review=null, epoch=0, read=null, sequence=0, consentRequest=null, consentBusy=false;
 const notices=makeNotices(async req=>{const id=epoch;const result=await send(req);if(id===epoch&&result?.status===401)disconnect('auth_required');return result;});
 let panel=null;
 function closePanel(reason){panel?.dispose(reason);panel=null;}
 function openNoticePanel(){
  if(!logout.connected())return null;
  if(!panel||panel.isClosed())panel=makePanel({noticeCenter,noticePageAction,noticeReadAction,noticeRefreshAction:tab=>noticePageAction(tab,true)});
  return panel;
 }
 function disconnect(reason){closePanel(reason);generation?.disconnect();epoch++;restore?.dispose();restore=null;review?.dispose();review=null;read=null;consentRequest=null;consentBusy=false;notices.disconnect();logout.disconnect();}
 function connect(token){disconnect();if(!logout.connect(token))return false;if(!notices.connect(token)){disconnect();return false;}
  generation?.connect(token);
  const id=epoch;
  const appearance=async(method,body)=>{const reply=await send({method,url:'/v1/account/sync-appearance',headers:{authorization:'Bearer '+token},...(body===undefined?{}:{body})});if(id===epoch&&reply?.status===401)disconnect('auth_required');return reply;};
  if(typeof local?.replaceIfCurrent==='function')restore=makeRestore({readRemote:()=>appearance('GET'),readLocal:()=>local.readLocal(),replaceIfCurrent:(old,next)=>local.replaceIfCurrent(old,next)});
  review=makeReview({read:()=>appearance('GET'),save:body=>appearance('PUT',body)});
  consentRequest=method=>send({method,url:'/v1/account/sync-consent',headers:{authorization:'Bearer '+token}});
  read=()=>send({method:'GET',url:'/v1/account/state',headers:{authorization:'Bearer '+token}});return true;}
 function signOut(){closePanel('local_sign_out');generation?.disconnect();epoch++;restore?.dispose();restore=null;review?.dispose();review=null;read=null;consentRequest=null;consentBusy=false;notices.disconnect();return logout.logout();}
 async function accountState(){
  if(!read)return {status:'sign_in'};
  const id=epoch, serial=++sequence;let response;
  try{response=await read();}catch{}
  if(id!==epoch)return {status:'discarded'};
  if(response?.status===401){disconnect('auth_required');return {status:'sign_in'};}
  if(serial!==sequence)return {status:'discarded'};
  const b=response?.body, q=b?.quota, c=b?.capabilities, ac=b?.account;
  const count=n=>Number.isSafeInteger(n)&&n>=0;
  if(response?.status!==200||b?.version!==1||typeof ac?.id!=='string'||!ac.id||!['active','suspended'].includes(ac.status)||
     !['free','pro'].includes(b.plan)||!['none','active','past_due','canceled'].includes(b.billing)||
     !count(q?.used)||!count(q.limit)||!count(q.remaining)||(q.remaining!==0&&q.remaining!==Math.max(0,q.limit-q.used))||
     !['day','month'].includes(q.period)||!Number.isFinite(utcBoundary(q.resetAt))||
     typeof c?.generate!=='boolean'||typeof c.syncEligible!=='boolean'||(c.generate&&!q.remaining)||
     (ac.status==='suspended'&&(c.generate||c.syncEligible)))return {status:'unavailable'};
  return {status:'ready',account:{id:ac.id,status:ac.status},plan:b.plan,billing:b.billing,
   quota:{used:q.used,limit:q.limit,remaining:q.remaining,period:q.period,resetAt:q.resetAt},capabilities:{generate:c.generate,syncEligible:c.syncEligible}};
 }
 // An ambiguous write is never replayed. Caller may explicitly read back the preference.
 async function consent(method){
  if(!consentRequest)return {status:'sign_in'};
  if(consentBusy)return {status:'busy'};
  if(method!=='GET')cancelAppearance();
  consentBusy=true;const id=epoch;let res;
  try{res=await consentRequest(method);}catch{}finally{if(id===epoch)consentBusy=false;}
  if(id!==epoch)return {status:'discarded'};
  if(res?.status===401){disconnect('auth_required');return {status:'sign_in'};}
  if(method==='PUT'&&res?.status===409&&res.body?.error==='PRIOR_COPY_REQUIRES_CLEANUP')return {status:'cleanup_required'};
  if(res?.status===403&&res.body?.error==='SYNC_INELIGIBLE')return {status:'ineligible'};
  const enabled=res?.body?.enabled;
  if(res?.status===200&&res.body?.version===1&&typeof enabled==='boolean'&&(method==='GET'||enabled===(method==='PUT')))return {status:'ready',enabled};
  return {status:method==='GET'||[400,403,404,405].includes(res?.status)?'unavailable':'unconfirmed'};
 }
 // The confirmation belongs to this exact preview and controller, never the next account.
 async function previewAppearance(value){
  const owner=review;if(!owner)return {status:'sign_in'};if(consentBusy)return {status:'busy'};
  restore?.cancel();const r=await owner.prepare(value);if(owner!==review)return {status:'stale'};
  if(r.status!=='review')return r;
  return {status:'review',local:r.local,remote:r.remote,confirm:()=>owner.confirm(r.generation)};
 }
 function cancelAppearance(){review?.cancel();restore?.cancel();}
 async function previewRestore(){
  if(!read)return {status:'sign_in'};const owner=restore;if(!owner)return {status:'unavailable'};if(consentBusy)return {status:'busy'};
  review.cancel();const r=await owner.prepare();if(owner!==restore)return {status:'stale'};
  if(r.status!=='review')return r;
  return {status:'review',local:r.local,remote:r.remote,confirm:()=>owner.confirm(r.generation)};
 }
 // Capture and recheck the approved local fields, not a caller-supplied or mutable preview.
 async function previewLocalSave(){
  const owner=review;if(!owner)return {status:'sign_in'};if(!local)return {status:'unavailable'};if(consentBusy)return {status:'busy'};
  cancelAppearance();const readSnapshot=()=>{try{return snapshot(local.readLocal());}catch{return null;}};
  const before=readSnapshot();if(!before)return {status:'invalid_local'};
  const r=await owner.prepare(before);if(owner!==review)return {status:'stale'};if(r.status!=='review')return r;
  let used=false;
  return {status:'review',local:r.local,remote:r.remote,confirm:async()=>{
   if(used||owner!==review)return {status:'stale'};used=true;
   const current=readSnapshot();if(!current)return {status:'invalid_local'};
   if(current.mode!==before.mode||current.density!==before.density||current.accent!==before.accent)return {status:'local_changed'};
   return owner.confirm(r.generation);
  }};
 }
 function previewGeneration(id,input){
  if(!logout.connected())return {status:'sign_in'};
  return generation?generation.preview(id,input):{status:'unavailable'};
 }
 function noticeCenter(tab){
  if(tab!=='all'&&tab!=='unread')throw TypeError('expected all or unread');
  const filtered=tab==='unread',snapshot=filtered?notices.unreadSnapshot():notices.snapshot();
  return {tab,...snapshot,...(filtered?describeUnreadPage:describeNotice)(snapshot)};
 }
 const pageOfferRevision={all:0,unread:0};
 function noticePageAction(tab,forceRefresh=false){
  const {action:offered,state,next}=noticeCenter(tab),session=epoch,offer=pageOfferRevision[tab];
  if(forceRefresh&&['loading','loading_more','refreshing','sign_in','closed'].includes(state))return null;
  const action=forceRefresh?'refresh':offered;
  if(!['refresh','more','retry_more'].includes(action))return null;
  let used=false;
  return Object.freeze({tab,action,async run(){
   if(used||session!==epoch)return {state:'discarded'};used=true;
   const current=noticeCenter(tab);
   if(offer!==pageOfferRevision[tab]||current.action!==offered||current.state!==state||current.next!==next)return {state:'discarded'};
   ++pageOfferRevision[tab];
   const op=tab==='all'?(action==='refresh'?notices.refresh:notices.more):(action==='refresh'?notices.refreshUnread:notices.moreUnread);
   const result=await op();if(result.state==='discarded'||session!==epoch)return {state:'discarded'};
   return noticeCenter(tab);
  }});
 }
 function noticeReadAction(tab,id){
  const visible=()=>{const v=noticeCenter(tab);return ['ready','more_unavailable'].includes(v.state)?v.rows.find(r=>r.id===id&&!r.read):null;};
  const row=visible(),session=epoch;if(!row)return null;
  let used=false;
  return Object.freeze({tab,id,action:'mark_read',async run(){
   if(used||session!==epoch)return 'discarded';used=true;
   const current=visible();if(!current||current.createdMs!==row.createdMs||current.title!==row.title)return 'discarded';
   return tab==='unread'?notices.markUnreadVisible(id):notices.markVisible(id);
  }});
 }
 return {hasLocalAppearance:()=>local!==null,canRestoreLocalAppearance:()=>restore!==null,noticeRefreshAction:tab=>noticePageAction(tab,true),openNoticePanel,noticeReadAction,noticePageAction,noticeCenter,previewGeneration,cancelGeneration:()=>generation?.cancel(),previewLocalSave,previewRestore,previewAppearance,cancelAppearance,readSyncConsent:()=>consent('GET'),optInToSync:()=>consent('PUT'),withdrawSyncConsent:()=>consent('DELETE'),accountState,connect,disconnect:()=>disconnect(),get logout(){const owner=epoch;return ()=>owner===epoch?signOut():Promise.resolve('discarded');},connected:logout.connected,unreadPageStatus:()=>describeUnreadPage(notices.unreadSnapshot()),unreadSnapshot:notices.unreadSnapshot,refreshUnread:notices.refreshUnread,moreUnread:notices.moreUnread,snapshot:notices.snapshot,refresh:notices.refresh,more:notices.more,markUnreadVisible:notices.markUnreadVisible,markVisible:notices.markVisible,unreadCount:notices.unreadCount};
};
