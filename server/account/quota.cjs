'use strict';
// Internal accounting primitive only. Caller supplies authenticated server subject, verified
// generation id and a server-computed digest of immutable request inputs. No provider I/O.
const schema=`CREATE TABLE rm_quota_events(account_id TEXT NOT NULL, generation_id TEXT NOT NULL, request_sha TEXT NOT NULL, reset_at TEXT NOT NULL, PRIMARY KEY(account_id,generation_id))`;
function utcBoundary(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(s))return NaN;
   const ms=Date.parse(s);return Number.isFinite(ms)&&new Date(ms).toISOString()===s.replace(/(\d{2})Z$/,(m,ss)=>s.includes('.')?m:ss+'.000Z')?ms:NaN;}
function factory(db,now,sessionBound){
 const lookup=sessionBound?db.prepare('SELECT account_id FROM rm_sessions WHERE token_hash=? AND revoked_at IS NULL AND expires_at>?'):null;
 const account=db.prepare('SELECT status,can_generate,quota_used,quota_limit,quota_reset FROM rm_accounts WHERE id=?');
 const get=db.prepare('SELECT request_sha,reset_at FROM rm_quota_events WHERE account_id=? AND generation_id=?');
 const charge=db.prepare('UPDATE rm_accounts SET quota_used=quota_used+1 WHERE id=? AND quota_used<quota_limit');
 const log=db.prepare('INSERT INTO rm_quota_events VALUES(?,?,?,?)');
 return function consume(subject,id,digest){
 if(typeof subject!=='string'||!subject.length||subject.length>256||typeof id!=='string'||!id.length||id.length>96||/[^A-Za-z0-9_-]/.test(id)||typeof digest!=='string'||digest.length!==64||/[^0-9a-f]/.test(digest))return {status:'invalid'};
 db.exec('BEGIN IMMEDIATE');try{const finish=status=>{db.exec('COMMIT');return {status};};const ms=now();if(!Number.isSafeInteger(ms)||ms<0)return finish('period_unavailable');
 if(sessionBound){if(subject.length!==68||!/^rm1_[a-f0-9]{64}$/.test(subject))return finish('denied');subject=lookup.get(require('node:crypto').createHash('sha256').update(subject).digest('hex'),ms)?.account_id;if(!subject)return finish('denied');}
 const r=account.get(subject);if(!r||r.status!=='active'||r.can_generate!==1)return finish('denied');const e=get.get(subject,id);if(e)return finish(e.request_sha===digest?'already_counted':'conflict');
 const end=utcBoundary(r.quota_reset);if(!Number.isSafeInteger(ms)||!Number.isFinite(end)||ms>=end||![r.quota_limit,r.quota_used].every(n=>Number.isSafeInteger(n)&&n>=0))return finish('period_unavailable');if(!charge.run(subject).changes)return finish('exhausted');if(log.run(subject,id,digest,r.quota_reset).changes!==1)throw Error('quota event not inserted');return finish('counted');
 }catch(err){db.exec('ROLLBACK');throw err;}};
}
function create(db,{now=Date.now}={}){return factory(db,now,false);}
// Internal use only. Account comes exclusively from the live session row, never request fields.
function forSession(db,{now=Date.now}={}){return factory(db,now,true);}
// Trusted maintenance adapter, never an HTTP endpoint. Caller supplies both UTC boundaries;
// this module does not select plans, schedule resets, change limits, or remove deduplication history.
function periodAdvance(db,options){return makeAdvance(db,options,false);}
// Opt-in internal producer; eventId is allocated by the trusted caller per account.
function periodAdvanceWithNotice(db,options){return makeAdvance(db,options,true);}
function makeAdvance(db,{now=Date.now}={},withNotice){
 const notify=withNotice?db.prepare("INSERT INTO rm_notices(account_id,id,kind,created_ms) VALUES(?,?,'quota_period_updated',?)"):null;
 const change=db.prepare(`UPDATE rm_accounts SET quota_used=0,quota_reset=?
   WHERE id=? AND status='active' AND quota_reset=?`);
 return function advance(subject,expected,next,eventId){
   if(withNotice&&(!Number.isSafeInteger(eventId)||eventId<=0))return {status:'invalid'};
   const start=utcBoundary(expected),end=utcBoundary(next);
   if(typeof subject!=='string'||!subject.length||subject.length>256||!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return {status:'invalid'};
   db.exec('BEGIN IMMEDIATE');try{const ms=now();let status='outside_window';
     if(Number.isSafeInteger(ms)&&ms>=0&&start<=ms&&ms<end)status=change.run(next,subject,expected).changes===1?'advanced':'unchanged';
     if(status==='advanced'&&notify&&notify.run(subject,eventId,ms).changes!==1)throw Error('period notice not inserted');
     db.exec('COMMIT');return {status};
   }catch(e){db.exec('ROLLBACK');throw e;}
 };
}
// Read-only reconciliation of an accounting event; not evidence of provider delivery.
function inspectForSession(db,{now=Date.now}={}){
 const lookup=db.prepare(`SELECT e.request_sha FROM rm_sessions s JOIN rm_accounts a ON a.id=s.account_id
  LEFT JOIN rm_quota_events e ON e.account_id=s.account_id AND e.generation_id=?
  WHERE s.token_hash=? AND s.revoked_at IS NULL AND s.expires_at>? AND a.status='active'`);
 return (token,id,digest)=>{
  if(typeof token!=='string'||token.length!==68||!/^rm1_[a-f0-9]{64}$/.test(token))return {status:'denied'};
  if(typeof id!=='string'||!id.length||id.length>96||/[^A-Za-z0-9_-]/.test(id)||typeof digest!=='string'||digest.length!==64||/[^0-9a-f]/.test(digest))return {status:'invalid'};
  try{const ms=now();if(!Number.isSafeInteger(ms)||ms<0)return {status:'unavailable'};
   const row=lookup.get(id,require('node:crypto').createHash('sha256').update(token).digest('hex'),ms);
   return {status:!row?'denied':row.request_sha===null?'not_recorded':row.request_sha===digest?'accounted':'conflict'};
  }catch{return {status:'unavailable'};}
 };
}
module.exports={utcBoundary,schema,create,forSession,inspectForSession,periodAdvance,periodAdvanceWithNotice};
