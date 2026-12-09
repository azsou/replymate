'use strict';
const makeLogout=require('./logout-client.cjs');
const makeNotices=require('./notice-client.cjs');
// One owner of connection changes. Expose reads and explicit actions, not the child connect methods.
module.exports=function sessionClient(send){
 if(typeof send!=='function')throw TypeError('transport required');
 const logout=makeLogout(send);let epoch=0, read=null, sequence=0;
 const notices=makeNotices(async req=>{const id=epoch;const result=await send(req);if(id===epoch&&result?.status===401)disconnect();return result;});
 function disconnect(){epoch++;read=null;notices.disconnect();logout.disconnect();}
 function connect(token){disconnect();if(!logout.connect(token))return false;if(!notices.connect(token)){disconnect();return false;}
  read=()=>send({method:'GET',url:'/v1/account/state',headers:{authorization:'Bearer '+token}});return true;}
 function signOut(){epoch++;read=null;notices.disconnect();return logout.logout();}
 async function accountState(){
  if(!read)return {status:'sign_in'};
  const id=epoch, serial=++sequence;let response;
  try{response=await read();}catch{}
  if(id!==epoch)return {status:'discarded'};
  if(response?.status===401){disconnect();return {status:'sign_in'};}
  if(serial!==sequence)return {status:'discarded'};
  const b=response?.body, q=b?.quota, c=b?.capabilities, ac=b?.account;
  const count=n=>Number.isSafeInteger(n)&&n>=0;
  if(response?.status!==200||b?.version!==1||typeof ac?.id!=='string'||!ac.id||!['active','suspended'].includes(ac.status)||
     !['free','pro'].includes(b.plan)||!['none','active','past_due','canceled'].includes(b.billing)||
     !count(q?.used)||!count(q.limit)||!count(q.remaining)||q.remaining>Math.max(0,q.limit-q.used)||
     !['day','month'].includes(q.period)||typeof q.resetAt!=='string'||!Number.isFinite(Date.parse(q.resetAt))||
     typeof c?.generate!=='boolean'||typeof c.syncEligible!=='boolean'||(c.generate&&!q.remaining)||
     (ac.status==='suspended'&&(c.generate||c.syncEligible)))return {status:'unavailable'};
  return {status:'ready',account:{id:ac.id,status:ac.status},plan:b.plan,billing:b.billing,
   quota:{used:q.used,limit:q.limit,remaining:q.remaining,period:q.period,resetAt:q.resetAt},capabilities:{generate:c.generate,syncEligible:c.syncEligible}};
 }
 return {accountState,connect,disconnect,logout:signOut,connected:logout.connected,snapshot:notices.snapshot,refresh:notices.refresh,more:notices.more,markVisible:notices.markVisible,unreadCount:notices.unreadCount};
};
