'use strict';
const preview=require('./sync-appearance.cjs');
// Accept decoded JSON only; hosting, body size limits and transport are separate.
module.exports=function appearanceRoute(store){
 const reply=(status,body,extra={})=>({status,headers:{'cache-control':'private, no-store','content-type':'application/json',...extra},body});
 return req=>{
  if(req?.url!=='/v1/account/sync-appearance')return reply(404,{error:'NOT_FOUND'});
  if(!['GET','PUT'].includes(req.method))return reply(405,{error:'METHOD_NOT_ALLOWED'},{allow:'GET, PUT'});
  const auth=req.headers?.authorization;if(typeof auth!=='string'||auth.length!==75||!/^Bearer rm1_[0-9a-f]{64}$/.test(auth))return reply(401,{error:'AUTH_REQUIRED'});
  try{let r;if(req.method==='GET'){if(req.body!=null&&req.body!=='')return reply(400,{error:'BODY_NOT_ALLOWED'});r=store.get(auth.slice(7));}
   else{const b=req.body;if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).length!==2||!Object.hasOwn(b,'revision')||!Object.hasOwn(b,'value'))return reply(400,{error:'INVALID_INPUT'});
    const v=preview(b.value);if(!v||!(b.revision===null||(typeof b.revision==='string'&&b.revision.length===36&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(b.revision))))return reply(400,{error:'INVALID_INPUT'});r=store.save(auth.slice(7),b.revision,v);}
   if(r.status==='ok')return reply(200,req.method==='GET'?{revision:r.revision,value:r.value}:{revision:r.revision});
   if(r.status==='conflict')return reply(409,{error:'REVISION_CONFLICT'});if(r.status==='denied')return reply(403,{error:'SYNC_NOT_ALLOWED'});
  }catch{}return reply(503,{error:'SYNC_UNAVAILABLE'});
 };
};
