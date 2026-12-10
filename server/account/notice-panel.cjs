'use strict';
// UI-independent controller. Selecting a tab only reads the existing local snapshot.
module.exports=function noticePanel(client){
 let tab='all',revision=0,closed=false,pending=null,feedback=null;
 function dispose(){if(!closed){closed=true;revision++;pending=null;feedback=null;client=null;}}
 const snapshot=()=>closed?{tab,state:'closed',rows:[],next:null,message:'收件箱已关闭',action:null}:client.noticeCenter(tab);
 function select(next){
  if(next!=='all'&&next!=='unread')throw TypeError('expected all or unread');
  if(closed)return snapshot();
  if(next!==tab){tab=next;revision++;feedback=null;}return snapshot();
 }
 function guard(op,row){
  if(!op)return null;const captured=revision;
  const discarded=()=>row?'discarded':{state:'discarded'};
  return Object.freeze({...op,async run(){
   if(revision!==captured)return discarded();
   if(pending)return row?'not_sent':discarded();
   const ticket=row?{tab,id:op.id}:null;if(row){pending=ticket;feedback=null;}else{feedback=null;}
   try{const result=await op.run();if(revision!==captured)return discarded();
    if(row&&(result==='confirmed'||result==='unconfirmed'))feedback={...ticket,status:result,message:result==='confirmed'?'已确认标为已读':'未确认标记结果，请刷新核对'};
    return result;}
   finally{if(ticket&&pending===ticket)pending=null;}
  }});
 }
 function renderState(){
  const v=snapshot(),canMark=!pending&&['ready','more_unavailable'].includes(v.state);
  return {...v,rows:v.rows.map(r=>({...r,pending:pending?.id===r.id,canMarkRead:canMark&&!r.read})),
   canRefresh:!pending&&!closed&&!!client.noticeRefreshAction(tab),pageAction:pending?null:v.action,
   feedback:feedback?{...feedback}:null};
 }
 return {renderState,readFeedback:()=>feedback?{...feedback}:null,pendingRead:()=>pending?{...pending}:null,isClosed:()=>closed,dispose,select,snapshot,refreshAction:()=>closed||pending?null:guard(client.noticeRefreshAction(tab),false),pageAction:()=>closed||pending?null:guard(client.noticePageAction(tab),false),readAction:id=>closed||pending?null:guard(client.noticeReadAction(tab,id),true)};
};
