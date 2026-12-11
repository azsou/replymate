'use strict';
// UI-independent controller. Selecting a tab only reads the existing local snapshot.
module.exports=function noticePanel(client){
 let tab='all',revision=0,closed=false,closedMessage='收件箱已关闭',pending=null,feedback=null;
 const observers=new Set();
 function subscribe(fn){if(typeof fn!=='function')throw TypeError('observer required');if(!closed)observers.add(fn);return ()=>observers.delete(fn);}
 function publish(){for(const fn of [...observers])if(observers.has(fn)){try{fn(renderState());}catch{/* Observer failure must not alter the operation. */}}}
 function dispose(reason){if(!closed){if(reason==='auth_required')closedMessage='登录已失效，请重新登录';else if(reason==='local_sign_out')closedMessage='本机已退出账号';closed=true;revision++;pending=null;feedback=null;client=null;publish();observers.clear();}}
 const snapshot=()=>closed?{tab,state:'closed',rows:[],next:null,message:closedMessage,action:null}:client.noticeCenter(tab);
 function select(next){
  if(next!=='all'&&next!=='unread')throw TypeError('expected all or unread');
  if(closed)return snapshot();
  if(next!==tab){const carry=tab==='unread'&&next==='all'&&feedback?.checkAll===true;tab=next;revision++;feedback=feedback?.status==='unconfirmed'?{tab,id:feedback.id,status:'unconfirmed',message:carry?'已切到全部通知，请刷新核对原通知':'未确认标记结果，请刷新核对'}:null;publish();}return snapshot();
 }
 // The panel has one reconciliation slot. Allow reads, but do not replace its target with another write.
 const needsCheck=()=>feedback?.status==='unconfirmed';
 function guard(op,row){
  if(!op)return null;const captured=revision;
  const discarded=()=>row?'discarded':{state:'discarded'};
  return Object.freeze({...op,async run(){
   if(revision!==captured)return discarded();
   if(pending||(row&&needsCheck()))return row?'not_sent':discarded();
   const ticket=row?{tab,id:op.id}:null;
   const checking=!row&&feedback?.status==='unconfirmed'?feedback:null;
   // An older-page result includes retained rows. Only a newly fetched row proves its current flag.
   const freshCandidate=checking&&(op.action==='refresh'||!snapshot().rows.some(r=>r.id===checking.id));
   if(ticket)pending=ticket;if(!checking)feedback=null;
   try{const work=op.run();publish();const result=await work;if(revision!==captured){
     // Do not apply the old tab's receipt to its replacement. Keep only the need for a fresh read.
     if(!closed&&ticket&&pending===ticket&&result==='unconfirmed')feedback={tab,id:ticket.id,status:'unconfirmed',message:'未确认标记结果，请刷新核对'};
     return discarded();
    }
    if(checking&&feedback===checking&&['ready','empty'].includes(result?.state)){
     if(freshCandidate&&result.rows.some(r=>r.id===checking.id))feedback=null;
     else if(!result.rows.some(r=>r.id===checking.id))feedback={...checking,checkAll:tab==='unread'&&result.next===null,message:result.next!==null?'本页未找到这条通知，可加载更早通知继续核对':tab==='unread'?'未读列表中未找到这条通知，请到全部通知核对':'当前列表未找到这条通知，无法确认标记结果'};
    }
    if(row&&(result==='confirmed'||result==='unconfirmed'))feedback={...ticket,status:result,message:result==='confirmed'?'已确认标为已读':'未确认标记结果，请刷新核对'};
    return result;}
   finally{if(ticket&&pending===ticket)pending=null;if(!closed&&(ticket||revision===captured))publish();}
  }});
 }
 function renderState(){
  const v=snapshot(),canMark=!pending&&['ready','more_unavailable'].includes(v.state);
  return {...v,rows:v.rows.map(r=>({...r,pending:pending?.id===r.id,canMarkRead:canMark&&!r.read&&!needsCheck()})),
   canRefresh:!pending&&!closed&&!!client.noticeRefreshAction(tab),pageAction:pending?null:v.action,
   feedback:feedback?{...feedback}:null};
 }
 return {subscribe,renderState,readFeedback:()=>feedback?{...feedback}:null,pendingRead:()=>pending?{...pending}:null,isClosed:()=>closed,dispose,select,snapshot,refreshAction:()=>closed||pending?null:guard(client.noticeRefreshAction(tab),false),pageAction:()=>closed||pending?null:guard(client.noticePageAction(tab),false),readAction:id=>closed||pending||needsCheck()?null:guard(client.noticeReadAction(tab,id),true)};
};
