'use strict';
const {randomBytes,createHash}=require('node:crypto');
// Internal adapter, not an HTTP login endpoint. verifyIdentity is a trusted server dependency.
module.exports=function sessions(existingDb,{verifyIdentity,now=Date.now,ttlMs}={}){
 if(typeof verifyIdentity!=='function'||typeof now!=='function'||!Number.isSafeInteger(ttlMs)||ttlMs<=0||ttlMs>86400000)throw TypeError('invalid session configuration');
 const insert=existingDb.prepare("INSERT INTO rm_sessions(token_hash,account_id,expires_at,revoked_at) SELECT ?,id,?,NULL FROM rm_accounts WHERE id=? AND status='active'");
 const revoke=existingDb.prepare('UPDATE rm_sessions SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL');
 const stillOpen=existingDb.prepare('SELECT 1 FROM rm_sessions WHERE token_hash=? AND revoked_at IS NULL');
 const hash=t=>createHash('sha256').update(t).digest('hex');
 const clock=()=>{const n=now();if(!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(n+ttlMs))throw Error('session clock unavailable');return n;};
 return {async issue(proof){const sub=await verifyIdentity(proof);if(typeof sub!=='string'||sub.length<1||sub.length>256) return null;const expiresAt=clock()+ttlMs,token='rm1_'+randomBytes(32).toString('hex');if(insert.run(hash(token),expiresAt,sub).changes!==1)return null;return {token,expiresAt};},logout(token){if(typeof token!=='string'||token.length!==68||!/^rm1_[a-f0-9]{64}$/.test(token))return;const key=hash(token);revoke.run(clock(),key);if(stillOpen.get(key))throw Error('session revocation unconfirmed');}};
};
