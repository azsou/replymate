'use strict';
// Presentation only: accept a single list response; never fetch, mark as read, or render server-provided text.
const titles=new Map([['quota_period_updated','额度周期已更新'],['account_updated','账号信息已更新']]);
const older=(row,anchor)=>row.createdMs<anchor.createdMs||(row.createdMs===anchor.createdMs&&row.id<anchor.id);
module.exports=function present(response){
 const unavailable=()=>({state:'unavailable',rows:[],next:null});
 if(response?.status===401)return {state:'sign_in',rows:[],next:null};
 const b=response?.body;if(response?.status!==200||b?.version!==1||!Array.isArray(b.items)||b.items.length>20||typeof b.hasMore!=='boolean'||(b.hasMore&&b.items.length!==20))return unavailable();
 const seen=new Set(),rows=[];for(const r of b.items){if(!r||!Number.isSafeInteger(r.id)||r.id<=0||seen.has(r.id)||typeof r.read!=='boolean'||!titles.has(r.kind)||!Number.isSafeInteger(r.createdMs)||r.createdMs<0)return unavailable();
 if(rows.length&&!older(r,rows.at(-1)))return unavailable();
 seen.add(r.id);rows.push({id:r.id,title:titles.get(r.kind),read:r.read,label:r.read?'已读':'未读',createdMs:r.createdMs});}
 return {state:rows.length?'ready':'empty',rows,next:b.hasMore?rows.at(-1).id:null};
};
module.exports.older=older;
