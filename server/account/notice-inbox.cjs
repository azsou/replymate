'use strict';
const {createHash}=require('node:crypto');
// Read only. Provisioning and creation of notices are separate trusted operations.
const schema=`CREATE TABLE rm_notices(account_id TEXT NOT NULL,id INTEGER NOT NULL CHECK(id>0),kind TEXT NOT NULL,created_ms INTEGER NOT NULL CHECK(created_ms>=0),PRIMARY KEY(account_id,id));CREATE INDEX rm_notice_order ON rm_notices(account_id,created_ms DESC,id DESC)`;
function create(db,{now=Date.now,includeReadState=false,unreadOnly=false}={}){
 // The cursor is the last displayed notice id, resolved within the authenticated account.
 const base=`FROM rm_sessions s JOIN rm_accounts a ON a.id=s.account_id AND a.status='active'`;
 const tail=` WHERE s.token_hash=? AND s.revoked_at IS NULL AND s.expires_at>? ORDER BY n.created_ms DESC,n.id DESC LIMIT 21`;
 const readColumn=includeReadState===true?`,EXISTS(SELECT 1 FROM rm_notice_reads rr WHERE rr.account_id=n.account_id AND rr.id=n.id) AS is_read`:'';
 const filter=unreadOnly?' AND NOT EXISTS(SELECT 1 FROM rm_notice_reads r WHERE r.account_id=n.account_id AND r.id=n.id)':'';
 const first=db.prepare(`SELECT n.id,n.kind,n.created_ms${readColumn} ${base} LEFT JOIN rm_notices n ON n.account_id=a.id${filter} ${tail}`);
 const after=db.prepare(`SELECT anchor.id AS anchor_id,n.id,n.kind,n.created_ms${readColumn} ${base}
   LEFT JOIN rm_notices anchor ON anchor.account_id=a.id AND anchor.id=?
   LEFT JOIN rm_notices n ON n.account_id=a.id AND (n.created_ms,n.id)<(anchor.created_ms,anchor.id)${filter} ${tail}`);
 return function inbox(token,afterId=undefined){
  if(typeof token!=='string'||token.length!==68||!/^rm1_[0-9a-f]{64}$/.test(token))return {status:'denied'};
  const ms=now();if(!Number.isSafeInteger(ms)||ms<0)return {status:'unavailable'};
  if(afterId!==undefined&&(!Number.isSafeInteger(afterId)||afterId<1))return {status:'invalid_cursor'};
  const hash=createHash('sha256').update(token).digest('hex');
  const rows=afterId===undefined?first.all(hash,ms):after.all(afterId,hash,ms);
  if(!rows.length)return {status:'denied'};
  if(afterId!==undefined&&rows[0].anchor_id===null)return {status:'invalid_cursor'};
  const items=[];for(const r of rows.slice(0,20)){if(r.id===null)continue;
   if(!Number.isSafeInteger(r.id)||r.id<1||!Number.isSafeInteger(r.created_ms)||r.created_ms<0||!['quota_period_updated','account_updated'].includes(r.kind))return {status:'unavailable'};
   items.push({id:r.id,kind:r.kind,createdMs:r.created_ms,...(includeReadState===true?{read:r.is_read===1}:{})});
  }return {status:'ok',items,hasMore:rows.length>20};
 };
}module.exports={schema,create};
