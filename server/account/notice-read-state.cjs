'use strict';
const {createHash}=require('node:crypto');
const schema=`CREATE TABLE rm_notice_reads(account_id TEXT NOT NULL,id INTEGER NOT NULL,PRIMARY KEY(account_id,id),FOREIGN KEY(account_id,id) REFERENCES rm_notices(account_id,id) ON DELETE CASCADE)`;
function create(db,{now=Date.now}={}){
 const owner=db.prepare(`SELECT a.id FROM rm_sessions s JOIN rm_accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.revoked_at IS NULL AND s.expires_at>? AND a.status='active'`);
 const unread=db.prepare(`SELECT COUNT(*) AS n FROM rm_notices n WHERE account_id=? AND NOT EXISTS(SELECT 1 FROM rm_notice_reads r WHERE r.account_id=n.account_id AND r.id=n.id)`);
 const exists=db.prepare('SELECT 1 FROM rm_notices WHERE account_id=? AND id=?');
 const recorded=db.prepare('SELECT 1 FROM rm_notice_reads WHERE account_id=? AND id=?');
 const mark=db.prepare('INSERT INTO rm_notice_reads(account_id,id) VALUES(?,?) ON CONFLICT(account_id,id) DO NOTHING');
 function run(token,id,write){if(typeof token!=='string'||token.length!==68||!/^rm1_[a-f0-9]{64}$/.test(token))return {status:'denied'};if(write&&(!Number.isSafeInteger(id)||id<1))return {status:'invalid_id'};
  db.exec(write?'BEGIN IMMEDIATE':'BEGIN');try{const ms=now();let result={status:'unavailable'};if(Number.isSafeInteger(ms)&&ms>=0){const a=owner.get(createHash('sha256').update(token).digest('hex'),ms);if(!a)result={status:'denied'};else if(!write)result={status:'ok',unread:unread.get(a.id).n};else if(!exists.get(a.id,id))result={status:'not_found'};else {const changed=mark.run(a.id,id).changes;if(!recorded.get(a.id,id))throw Error('notice read marker missing');result={status:changed?'marked':'unchanged'};}}db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}
 return {summary:token=>run(token,null,false),markRead:(token,id)=>run(token,id,true)};
}module.exports={schema,create};
