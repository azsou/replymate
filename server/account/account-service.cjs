'use strict';
// In-process composition only. The caller owns the provisioned DB, reader and session lifecycle.
const stateRoute=require('./state.cjs'), noticesRoute=require('./notice-service.cjs'), logoutRoute=require('./logout-route.cjs');
const consentStore=require('./sync-consent.cjs'), consentRoute=require('./sync-consent-route.cjs');
const appearanceStore=require('./sync-appearance-store.cjs'), appearanceRoute=require('./sync-appearance-route.cjs');
module.exports=function accountService({db,reader,sessions,now=Date.now,enableSyncRoutes=false}){
 const state=stateRoute({resolveSession:reader.resolveSession,readAccount:reader.readAccount,now});
 const notices=noticesRoute(db,{now}), logout=logoutRoute(sessions);
 // Mount only on an explicitly provisioned service. This does not grant user consent.
 const consent=enableSyncRoutes===true && consentRoute(consentStore.create(db,{now}));
 const appearance=enableSyncRoutes===true && appearanceRoute(appearanceStore.create(db,{now}));
 const error=(status,code)=>({status,headers:{'cache-control':'private, no-store'},body:{error:code}});
 return function handle(req){
  const url=req?.url;
  if(consent && url==='/v1/account/sync-consent')return consent(req);
  if(appearance && url==='/v1/account/sync-appearance')return appearance(req);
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
