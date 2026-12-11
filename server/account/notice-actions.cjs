'use strict';
// Transport-neutral only. Credentials must arrive in the Authorization header.
module.exports=function actions(state){
 const base='/v1/account/notices/';
 return function handle(req){
  const reply=(status,body,extra={})=>({status,headers:{'cache-control':'private, no-store','content-type':'application/json',...extra},body});
  const url=req?.url,summary=url===base+'unread-count';
  const match=!summary&&typeof url==='string'&&url.length<64&&/^\/v1\/account\/notices\/([1-9][0-9]{0,15})\/read$/.exec(url);
  const id=match?Number(match[1]):0;
  if(!summary&&(!match||!Number.isSafeInteger(id)||url!==base+id+'/read'))return reply(404,{error:'NOT_FOUND'});
  const method=summary?'GET':'POST';if(req.method!==method)return reply(405,{error:'METHOD_NOT_ALLOWED'},{allow:method});
  const auth=req.headers?.authorization;if(typeof auth!=='string'||auth.length!==75||!/^Bearer rm1_[a-f0-9]{64}$/.test(auth))return reply(401,{error:'AUTH_REQUIRED'});
  if(req.body!=null&&req.body!=='')return reply(400,{error:'BODY_NOT_ALLOWED'});
  try{const token=auth.slice(7),r=summary?state.summary(token):state.markRead(token,id);
   if(r.status==='denied')return reply(401,{error:'AUTH_INVALID'});
   if(r.status==='not_found')return reply(404,{error:'NOT_FOUND'});
   if(summary&&r.status==='ok'&&Number.isSafeInteger(r.unread)&&r.unread>=0)return reply(200,{version:1,unread:r.unread});
   if(!summary&&['marked','unchanged'].includes(r.status))return reply(200,{version:1,id,read:true});
  }catch{}return reply(503,{error:'NOTICES_UNAVAILABLE'});
 };
};
