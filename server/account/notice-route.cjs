'use strict';
// Transport-neutral handler, not a listener. Pass the existing session-scoped inbox reader.
module.exports=function noticeRoute(read){
 if(typeof read!=='function')throw TypeError('notice reader required');
 return function handle(req){
  const reply=(status,body,extra={})=>({status,headers:{'cache-control':'private, no-store','content-type':'application/json',...extra},body});
  const fail=(status,error,extra)=>reply(status,{error},extra);
  const path='/v1/account/notices',url=req?.url;
  if(typeof url!=='string'||url.split('?',1)[0]!==path)return fail(404,'NOT_FOUND');
  if(req.method!=='GET')return fail(405,'METHOD_NOT_ALLOWED',{allow:'GET'});
  const auth=req.headers?.authorization;
  if(typeof auth!=='string'||auth.length!==75||!/^Bearer rm1_[a-f0-9]{64}$/.test(auth))return fail(401,'AUTH_REQUIRED');
  let after;if(url!==path){const q=url.slice(path.length);if(q.length>23||!/^\?after=[1-9][0-9]*$/.test(q))return fail(400,'INVALID_QUERY');after=Number(q.slice(7));if(!Number.isSafeInteger(after)||q!=='?after='+after)return fail(400,'INVALID_QUERY');}
  try{const r=read(auth.slice(7),after);if(r.status==='denied')return fail(401,'AUTH_INVALID');if(r.status==='invalid_cursor')return fail(400,'INVALID_CURSOR');if(r.status!=='ok')return fail(503,'NOTICES_UNAVAILABLE');
   return reply(200,{version:1,items:r.items,hasMore:r.hasMore});
  }catch{return fail(503,'NOTICES_UNAVAILABLE');}
 };
};
