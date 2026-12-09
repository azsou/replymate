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
   return {status:receipt?.accepted===true&&receipt.id===id&&receipt.digest===digest?'accepted':'unconfirmed'};
  }catch{return {status:'unconfirmed'};}
 };
};
