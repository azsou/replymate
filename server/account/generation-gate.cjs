'use strict';
// In-process accounting boundary, not an HTTP route or provider integration.
// Upstream must bind the id and server-computed digest to the reviewed immutable request.
// Only the first committed debit permits dispatch. Never infer delivery or refund from a timeout.
module.exports=function generationGate({consume,dispatch}){
 if(typeof consume!=='function'||typeof dispatch!=='function')throw TypeError('generation adapters required');
 return async function submit(token,id,digest){
  let decision;try{decision=consume(token,id,digest)?.status;}catch{return {status:'unavailable'};}
  if(decision!=='counted')return {status:decision==='already_counted'?'already_accounted':['conflict','denied','invalid','exhausted','period_unavailable'].includes(decision)?decision:'unavailable'};
  try{const receipt=await dispatch(Object.freeze({id,digest}));
   if(receipt?.accepted!==true||receipt.id!==id||receipt.digest!==digest)return {status:'unconfirmed'};
   // A bare acknowledgement proves acceptance only. Never return raw provider metadata.
   if(!Object.hasOwn(receipt,'replies')&&!Object.hasOwn(receipt,'finishReason'))return {status:'accepted'};
   if(receipt.finishReason!=='stop'||!Array.isArray(receipt.replies)||receipt.replies.length!==3)return {status:'invalid_result'};
   const seen=new Set(),replies=[];
   for(const row of receipt.replies){
    if(typeof row?.en!=='string'||typeof row.zh!=='string')return {status:'invalid_result'};
    const en=row.en.trim(),zh=row.zh.trim();if(en.length>500||zh.length>500||!/[a-z]/i.test(en)||/\p{Script=Han}/u.test(en)||!/\p{Script=Han}/u.test(zh))return {status:'invalid_result'};
    const k=en.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{Default_Ignorable_Code_Point}]+/gu,'');if(seen.has(k))return {status:'invalid_result'};
    seen.add(k);replies.push(Object.freeze({en,zh}));
   }
   return {status:'ready',replies:Object.freeze(replies)};
  }catch{return {status:'unconfirmed'};}
 };
};
