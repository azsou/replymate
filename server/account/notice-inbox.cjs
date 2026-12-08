'use strict';
const {createHash}=require('node:crypto');
// Read only. Provisioning and creation of notices are separate trusted operations.
const schema=`CREATE TABLE rm_notices(account_id TEXT NOT NULL,id INTEGER NOT NULL CHECK(id>0),kind TEXT NOT NULL,created_ms INTEGER NOT NULL CHECK(created_ms>=0),PRIMARY KEY(account_id,id));CREATE INDEX rm_notice_order ON rm_notices(account_id,created_ms DESC,id DESC)`;
function create(db,{now=Date.now}={}){
 const select=db.prepare(`SELECT n.id,n.kind,n.created_ms FROM rm_sessions s JOIN rm_accounts a ON a.id=s.account_id AND a.status='active' LEFT JOIN rm_notices n ON n.account_id=a.id WHERE s.token_hash=? AND s.revoked_at IS NULL AND s.expires_at>? ORDER BY n.created_ms DESC,n.id DESC LIMIT 21`);
 return function inbox(token){
  if(typeof token!=='string'||token.length!==68||!/^rm1_[0-9a-f]{64}$/.test(token))return {status:'denied'};
  const ms=now();if(!Number.isSafeInteger(ms)||ms<0)return {status:'unavailable'};
  const rows=select.all(createHash('sha256').update(token).digest('hex'),ms);if(!rows.length)return {status:'denied'};
  const items=[];for(const r of rows.slice(0,20)){if(r.id===null)continue;
   if(!Number.isSafeInteger(r.id)||r.id<1||!Number.isSafeInteger(r.created_ms)||r.created_ms<0||!['quota_period_updated','account_updated'].includes(r.kind))return {status:'unavailable'};
   items.push({id:r.id,kind:r.kind,createdMs:r.created_ms});
  }return {status:'ok',items,hasMore:rows.length>20};
 };
}module.exports={schema,create};
