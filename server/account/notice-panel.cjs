'use strict';
// UI-independent controller. Selecting a tab only reads the existing local snapshot.
module.exports=function noticePanel(client){
 let tab='all',revision=0;
 const snapshot=()=>client.noticeCenter(tab);
 function select(next){
  if(next!=='all'&&next!=='unread')throw TypeError('expected all or unread');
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
 return {select,snapshot,pageAction:()=>guard(client.noticePageAction(tab),false),readAction:id=>guard(client.noticeReadAction(tab,id),true)};
};
