'use strict';
const sessionView=require('./notice-session-view.cjs');
// Transport is injected. No origin, listener, fetch, credential storage or background requests.
module.exports=function noticeClient(send){
 if(typeof send!=='function')throw TypeError('notice transport required');
 const view=sessionView(),unread=sessionView(),base='/v1/account/notices';
 let bindAll=null,writing=false,bindUnread=null,countRequest=null,epoch=0,sequence=0;
 function disconnect(){++epoch;writing=false;bindAll=null;countRequest=null;bindUnread=null;unread.disconnect();view.disconnect();}
 async function unreadCount(){
  if(!countRequest)return {state:'sign_in'};
  const current=epoch,seq=++sequence;let res;try{res=await countRequest();}catch{}
  if(epoch!==current||seq!==sequence)return {state:'discarded'};
  if(res?.status===401){disconnect();return {state:'sign_in'};}
  const body=res?.body;
  if(res?.status!==200||body?.version!==1||!Number.isSafeInteger(body.unread)||body.unread<0)return {state:'unavailable'};
  return {state:'ready',unread:body.unread};
 }
 function connect(token){
  disconnect();
  if(typeof token!=='string'||token.length!==68||!/^rm1_[a-f0-9]{64}$/.test(token)){return false;}
  const request=(method,url)=>send({method,url,headers:{authorization:'Bearer '+token}});
  countRequest=()=>request('GET',base+'/unread-count');
  const mark=id=>request('POST',base+'/'+id+'/read');
  bindUnread=()=>unread.connect(async after=>{
   const r=await request('GET',base+'?unread=1'+(after===undefined?'':'&after='+after));
   if(r?.status===200&&Array.isArray(r.body?.items)&&r.body.items.some(item=>item?.read!==false))return {status:502};return r;
  },mark,true);bindUnread();
  bindAll=()=>view.connect(after=>request('GET',after===undefined?base:base+'?after='+after),mark);return bindAll();
 }
 async function list(op,target=view){const e=epoch;const result=await target[op]();if(e===epoch&&countRequest&&result.state==='sign_in')disconnect();return e!==epoch&&result.state!=='sign_in'?{state:'discarded',rows:[],next:null}:result;}
 async function markFrom(target,id){
  if(writing)return 'not_sent';writing=true;const e=epoch;
  try{const result=await target.markVisible(id);if(e!==epoch)return 'discarded';
   if(result==='sign_in')disconnect();else if(result==='confirmed'||result==='unconfirmed'){++sequence;if(result==='confirmed'){const peer=target===unread?view:unread;if(!peer.applyConfirmed(id))(peer===view?bindAll:bindUnread)?.();}else{bindUnread?.();if(target===unread)bindAll?.();}}
   return result;
  }finally{if(epoch===e)writing=false;}
 }
 return {unreadSnapshot:unread.snapshot,refreshUnread:()=>list('refresh',unread),moreUnread:()=>list('more',unread),snapshot:view.snapshot,refresh:()=>list('refresh'),more:()=>list('more'),markVisible:id=>markFrom(view,id),markUnreadVisible:id=>markFrom(unread,id),connect,disconnect,unreadCount};
};
