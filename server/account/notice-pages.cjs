'use strict';
const present=require('./notice-present.cjs');
// Bind one reader to one session. The owner must dispose on logout or account change.
module.exports=function pages(read,mark,unreadOnly=false){
 let boundary=null,marking=false,generation=0,closed=false,busy=false,view={state:'idle',rows:[],next:null};
 const snapshot=()=>({...view,rows:view.rows.map(r=>({...r}))});
 async function load(append){
  // Keep the pending write and its receipt bound to the current list generation.
  if(closed||marking||(append&&(busy||view.next===null)))return snapshot();
  const key=++generation,anchor=append?view.next:undefined,prior=view.rows,edge=boundary;
  marking=false;busy=true;view=append?{state:'loading_more',rows:prior,next:anchor}:prior.length?{state:'refreshing',rows:prior,next:null}:{state:'loading',rows:[],next:null};
  let response,temporary=false;try{response=await read(anchor);temporary=response?.status===503;}catch{temporary=true;}
  const page=present(response);
  if(closed||generation!==key)return snapshot();busy=false;
  if(!append&&temporary&&prior.length){view={state:'refresh_unavailable',rows:prior,next:null};return snapshot();}
  if(append&&response?.status===400&&response.body?.error==='INVALID_CURSOR'){view={state:'cursor_expired',rows:prior,next:null};return snapshot();}
  if(append&&temporary){view={state:'more_unavailable',rows:prior,next:anchor};return snapshot();}
  if(append&&['ready','empty'].includes(page.state)){
   const seen=new Set(prior.map(r=>r.id));view=(page.rows.some(r=>seen.has(r.id))||(page.rows.length&&(!edge||!present.older(page.rows[0],edge))))?{state:'unavailable',rows:[],next:null}:{state:prior.length||page.rows.length?'ready':'empty',rows:prior.concat(page.rows),next:page.next};
  }else view=page;
  boundary=view.next===null?null:page.rows.at(-1);
  return snapshot();
 }
 async function markVisible(id){
  if(closed||busy||marking||typeof mark!=='function'||!['ready','more_unavailable'].includes(view.state)||!view.rows.some(r=>r.id===id&&!r.read))return 'not_sent';
  marking=true;const key=generation;let response;try{response=await mark(id);}catch{}finally{if(key===generation)marking=false;}
  if(closed||key!==generation)return 'discarded';
  if(response?.status===401){view={state:'sign_in',rows:[],next:null};return 'sign_in';}
  if(response?.status===404&&response.body?.error==='NOT_FOUND'){view={state:'notice_missing',rows:view.rows,next:null};return 'unconfirmed';}
  if(response?.status!==200||response.body?.version!==1||response.body?.id!==id||response.body?.read!==true)return 'unconfirmed';
  applyConfirmed(id);return 'confirmed';
 }
 function applyConfirmed(id){
  if(closed||busy||marking||!['ready','empty','more_unavailable'].includes(view.state))return false;
  if(!view.rows.some(r=>r.id===id&&!r.read))return true;
  if(unreadOnly){const rows=view.rows.filter(r=>r.id!==id);view=rows.length||view.next!==null?{...view,rows}:{state:'empty',rows:[],next:null};return true;}
  view={...view,rows:view.rows.map(r=>r.id===id?{...r,read:true,label:'已读'}:r)};return true;
 }
 return {snapshot,applyConfirmed,markVisible,refresh:()=>load(false),more:()=>load(true),dispose(){closed=true;boundary=null;++generation;busy=false;view={state:'closed',rows:[],next:null};}};
};
