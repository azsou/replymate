'use strict';
const gate=require('./generation-gate.cjs'),{createHash}=require('node:crypto');
// Internal text-only adapter. Trusted upstream owns the post binding and user confirmation.
// Copy strings, not a live request object. No endpoint, credentials, logging or provider client.
const models=new Map([['atria','Atria-Dawn'],['agnes','agnes-3.0-flash']]);
const exact=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const fingerprint=({postId,provider,body})=>createHash('sha256').update(JSON.stringify(['replymate:x:text:v1',postId,provider,body])).digest('hex');
module.exports=function reviewedGeneration({consume,dispatch}){
 if(typeof consume!=='function'||typeof dispatch!=='function')throw TypeError('generation adapters required');
 return async function submit(token,id,input){
  const snapshot=validated(input);if(!snapshot)return {status:'invalid'};
  const {postId,provider,body}=snapshot;
  const digest=fingerprint(snapshot);
  return gate({consume,dispatch:meta=>dispatch(Object.freeze({...meta,provider,body}))})(token,id,digest);
 };
};

function validated(input){
  if(!exact(input,['postId','provider','body']))return null;
  const {postId,provider,body}=input;
  if(typeof postId!=='string'||!/^[1-9][0-9]{0,19}$/.test(postId)||!models.has(provider)||typeof body!=='string'||body.length>65536||Buffer.byteLength(body)>65536)return null;
  let b;try{b=JSON.parse(body);}catch{return null;}
  if(!exact(b,['model','stream','max_tokens','messages'])||b.model!==models.get(provider)||b.stream!==false||b.max_tokens!==2048||!Array.isArray(b.messages)||b.messages.length!==2||!b.messages.every((m,i)=>exact(m,['role','content'])&&m.role===(i?'user':'system')&&typeof m.content==='string'&&m.content.trim().length>0))return null;
  return Object.freeze({postId,provider,body});
}
// One instance per review surface. The caller supplies the current selection again on click.
module.exports.reviewSession=function reviewSession(adapters){
 const submit=module.exports(adapters);let token=null,epoch=0,ticket=null;
 function cancel(){epoch++;ticket=null;}
 function disconnect(){cancel();token=null;}
 function connect(next){disconnect();if(typeof next==='string'&&next.length)token=next;}
 function preview(id,input){
  cancel();if(!token)return {status:'sign_in'};
  const seen=validated(input);if(!seen||typeof id!=='string'||!id.length)return {status:'invalid'};
  const key=Symbol(),turn=epoch;ticket=key;let inquire=false;
  return {status:'review',request:seen,async confirm(current){
   if(turn!==epoch||ticket!==key)return {status:'discarded'};
   ticket=null;const now=validated(current);
   if(!now||now.postId!==seen.postId||now.provider!==seen.provider||now.body!==seen.body)return {status:'changed'};
   const result=await submit(token,id,seen);if(turn!==epoch)return {status:'discarded'};
   inquire=['unconfirmed','already_accounted','invalid_result'].includes(result.status);return result;
  },async checkAccounting(){
   if(turn!==epoch)return {status:'discarded'};
   if(!inquire)return {status:'not_applicable'};
   if(typeof adapters.inspect!=='function')return {status:'unavailable'};
   let status;try{status=(await adapters.inspect(token,id,fingerprint(seen)))?.status;}catch{}
   if(turn!==epoch)return {status:'discarded'};
   return {status:['accounted','not_recorded','conflict','denied'].includes(status)?status:'unavailable'};
  }};
 }
 return {connect,disconnect,cancel,preview};
};
