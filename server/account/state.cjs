'use strict';
const {utcBoundary}=require('./quota.cjs');
// Transport-neutral, read-only HTTP handler. No listener, credentials or fixture defaults.
// resolveSession must authenticate a ReplyMate session; readAccount must bind its read to that subject.
module.exports = function accountState({resolveSession, readAccount, now=Date.now}) {
  if(typeof resolveSession!=='function'||typeof readAccount!=='function') throw TypeError('account adapters required');
  return async function handle(req) {
    const respond=(status,body,extra={})=>({status, headers:{'cache-control':'private, no-store','content-type':'application/json',...extra},body});
    const error=(s,code,extra)=>respond(s,{error:code},extra);
    if(req.url!=='/v1/account/state')return error(404,'NOT_FOUND');
    if(req.method!=='GET')return error(405,'METHOD_NOT_ALLOWED',{allow:'GET'});
    try {
      const value=req.headers?.authorization;
      if(typeof value!=='string'||!/^Bearer [^\s,]+$/.test(value)||value.length>4096)return error(401,'AUTH_REQUIRED');
      const subject=await resolveSession(value.slice(7));
      if(typeof subject!=='string'||!subject)return error(401,'AUTH_INVALID');
      const a=await readAccount(subject);
      if(!a)return error(401,'AUTH_INVALID');
      if(a.id!==subject||!['active','suspended'].includes(a.status)||!['free','pro'].includes(a.plan)||!['none','active','past_due','canceled'].includes(a.billing)||typeof a.canGenerate!=='boolean'||typeof a.canSync!=='boolean')return error(503,'STATE_UNAVAILABLE');
      const {used,limit,period,resetAt}=a.quota??{};const end=utcBoundary(resetAt);
      if(!Number.isSafeInteger(used)||used<0||!Number.isSafeInteger(limit)||limit<0||!['day','month'].includes(period)||!Number.isFinite(end))return error(503,'STATE_UNAVAILABLE');
      const ms=now();
      if(!Number.isSafeInteger(ms)||ms<0)return error(503,'STATE_UNAVAILABLE');
      // Keep the stored counters visible; expired allowance is no longer spendable.
      const remaining=ms<end?Math.max(0,limit-used):0,active=a.status==='active';
      // Rights are supplied by the account data adapter, never by client claims or provider billing codes.
      return respond(200,{version:1,account:{id:subject,status:a.status},plan:a.plan,billing:a.billing,quota:{used,limit,remaining,period,resetAt},capabilities:{generate:active&&a.canGenerate&&remaining>0,syncEligible:active&&a.canSync}});
    } catch {return error(503,'STATE_UNAVAILABLE');}
  };
};
