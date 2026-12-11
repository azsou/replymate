'use strict';
const {createHash}=require('node:crypto');
// Only accepts an existing database. Provisioning, identity verification and session issuance are separate.
module.exports=function openReader(filename,{now=Date.now}={}){
 const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync(filename,{readOnly:true});
 try{db.exec('PRAGMA query_only=ON');const session=db.prepare('SELECT account_id FROM rm_sessions WHERE token_hash=? AND revoked_at IS NULL AND expires_at>?');const account=db.prepare('SELECT id,status,plan,billing,can_generate,can_sync,quota_limit,quota_used,quota_period,quota_reset FROM rm_accounts WHERE id=?');
 return {resolveSession(token){if(typeof token!=='string'||!/^rm1_[a-f0-9]{64}$/.test(token)||token.length!==68)return null;const ms=now();if(!Number.isSafeInteger(ms)||ms<0)throw Error('clock unavailable');return session.get(createHash('sha256').update(token).digest('hex'),ms)?.account_id??null;},readAccount(id){const r=account.get(id);if(!r)return null;if(![0,1].includes(r.can_generate)||![0,1].includes(r.can_sync))throw Error('invalid capability');return {id:r.id,status:r.status,plan:r.plan,billing:r.billing,canGenerate:r.can_generate===1,canSync:r.can_sync===1,quota:{used:r.quota_used,limit:r.quota_limit,period:r.quota_period,resetAt:r.quota_reset}};},close(){db.close();}};
 }catch(e){db.close();throw e;}
};
