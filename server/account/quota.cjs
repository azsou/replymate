'use strict';
// Internal accounting primitive only. Caller supplies authenticated server subject, verified
// generation id and a server-computed digest of immutable request inputs. No provider I/O.
const schema=`CREATE TABLE rm_quota_events(account_id TEXT NOT NULL, generation_id TEXT NOT NULL, request_sha TEXT NOT NULL, reset_at TEXT NOT NULL, PRIMARY KEY(account_id,generation_id))`;
function create(db,{now=Date.now}={}){
 const account=db.prepare('SELECT status,can_generate,quota_used,quota_limit,quota_reset FROM rm_accounts WHERE id=?');
 const get=db.prepare('SELECT request_sha,reset_at FROM rm_quota_events WHERE account_id=? AND generation_id=?');
 const charge=db.prepare('UPDATE rm_accounts SET quota_used=quota_used+1 WHERE id=? AND quota_used<quota_limit');
 const log=db.prepare('INSERT INTO rm_quota_events VALUES(?,?,?,?)');
 return function consume(subject,id,digest){
 if(typeof subject!=='string'||!subject.length||subject.length>256||typeof id!=='string'||!id.length||id.length>96||/[^A-Za-z0-9_-]/.test(id)||typeof digest!=='string'||digest.length!==64||/[^0-9a-f]/.test(digest))return {status:'invalid'};
 db.exec('BEGIN IMMEDIATE');try{const finish=status=>{db.exec('COMMIT');return {status};};const r=account.get(subject);if(!r||r.status!=='active'||r.can_generate!==1)return finish('denied');const e=get.get(subject,id);if(e)return finish(e.request_sha===digest?'already_counted':'conflict');
 const ms=now(),end=Date.parse(r.quota_reset);if(!Number.isSafeInteger(ms)||!Number.isFinite(end)||ms>=end||![r.quota_limit,r.quota_used].every(n=>Number.isSafeInteger(n)&&n>=0))return finish('period_unavailable');if(!charge.run(subject).changes)return finish('exhausted');log.run(subject,id,digest,r.quota_reset);return finish('counted');
 }catch(err){db.exec('ROLLBACK');throw err;}};
}module.exports={schema,create};
