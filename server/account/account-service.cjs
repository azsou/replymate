'use strict';
// In-process composition only. The caller owns the provisioned DB, reader and session lifecycle.
const stateRoute=require('./state.cjs'), noticesRoute=require('./notice-service.cjs'), logoutRoute=require('./logout-route.cjs');
module.exports=function accountService({db,reader,sessions,now=Date.now}){
 const state=stateRoute({resolveSession:reader.resolveSession,readAccount:reader.readAccount,now});
 const notices=noticesRoute(db,{now}), logout=logoutRoute(sessions);
 const error=(status,code)=>({status,headers:{'cache-control':'private, no-store'},body:{error:code}});
 return function handle(req){
  const url=req?.url;
  if(url==='/v1/account/logout')return logout(req);
  if(url==='/v1/account/state'){
   if(req.method==='GET' && req.body!=null && req.body!=='')return error(400,'BODY_NOT_ALLOWED');
   return state(req);
  }
  if(typeof url==='string'&&(url==='/v1/account/notices'||url.startsWith('/v1/account/notices?')||url.startsWith('/v1/account/notices/'))){
   if(req.method==='GET' && req.body!=null && req.body!=='')return error(400,'BODY_NOT_ALLOWED');
   return notices(req);
  }
  return error(404,'NOT_FOUND');
 };
};
