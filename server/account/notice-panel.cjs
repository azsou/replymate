'use strict';
// UI-independent controller. Selecting a tab only reads the existing local snapshot.
module.exports=function noticePanel(client){
 let tab='all',revision=0,closed=false;
 function dispose(){if(!closed){closed=true;revision++;client=null;}}
 const snapshot=()=>closed?{tab,state:'closed',rows:[],next:null,message:'收件箱已关闭',action:null}:client.noticeCenter(tab);
 function select(next){
  if(next!=='all'&&next!=='unread')throw TypeError('expected all or unread');
  if(closed)return snapshot();
  if(next!==tab){tab=next;revision++;}return snapshot();
 }
 function guard(op,row){
  if(!op)return null;const captured=revision;
  const discarded=()=>row?'discarded':{state:'discarded'};
  return Object.freeze({...op,async run(){
   if(revision!==captured)return discarded();const result=await op.run();
   return revision===captured?result:discarded();
  }});
 }
 return {isClosed:()=>closed,dispose,select,snapshot,refreshAction:()=>closed?null:guard(client.noticeRefreshAction(tab),false),pageAction:()=>closed?null:guard(client.noticePageAction(tab),false),readAction:id=>closed?null:guard(client.noticeReadAction(tab,id),true)};
};
