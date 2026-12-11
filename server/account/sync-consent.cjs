'use strict';
const {createHash}=require('node:crypto');
// Internal preference only. It never accepts or transfers sync payloads.
const schema='CREATE TABLE rm_sync_consent(account_id TEXT PRIMARY KEY NOT NULL REFERENCES rm_accounts(id) ON DELETE CASCADE); CREATE TRIGGER rm_sync_consent_delete AFTER DELETE ON rm_accounts BEGIN DELETE FROM rm_sync_consent WHERE account_id=OLD.id; END';
function create(db,{now=Date.now}={}){
 const subject=db.prepare(`SELECT a.id,a.status,a.can_sync,EXISTS(SELECT 1 FROM rm_sync_consent c WHERE c.account_id=a.id) AS opted FROM rm_sessions s JOIN rm_accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.revoked_at IS NULL AND s.expires_at>?`);
 const enable=db.prepare('INSERT INTO rm_sync_consent(account_id) VALUES(?) ON CONFLICT(account_id) DO NOTHING'), disable=db.prepare('DELETE FROM rm_sync_consent WHERE account_id=?');
 const stored=db.prepare('SELECT 1 FROM rm_sync_consent WHERE account_id=?');
 // The appearance store may be provisioned after this consent store.
 const appearanceTable=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='rm_sync_appearance'");
 const hasCopy=id=>appearanceTable.get()&&db.prepare('SELECT 1 FROM rm_sync_appearance WHERE account_id=?').get(id);
 function run(token,action){if(typeof token!=='string'||token.length!==68||!/^rm1_[0-9a-f]{64}$/.test(token))return {status:'denied'};
  db.exec(action==='read'?'BEGIN':'BEGIN IMMEDIATE');try{const ms=now();let result={status:'unavailable'};if(Number.isSafeInteger(ms)&&ms>=0){const a=subject.get(createHash('sha256').update(token).digest('hex'),ms);if(!a)result={status:'denied'};else if(action==='disable'){if(!a.opted&&hasCopy(a.id))db.prepare('DELETE FROM rm_sync_appearance WHERE account_id=?').run(a.id);disable.run(a.id);if(stored.get(a.id)||hasCopy(a.id))throw Error('withdrawal not confirmed');result={status:'ok',enabled:false};}else if(a.status!=='active'||a.can_sync!==1){result=action==='read'?{status:'ok',enabled:false}:{status:'ineligible'};}else if(action==='enable'&&!a.opted&&hasCopy(a.id)){result={status:'cleanup_required'};}else{if(action==='enable'){enable.run(a.id);if(!stored.get(a.id))throw Error('opt-in not confirmed');}result={status:'ok',enabled:action==='enable'||a.opted===1};}}db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}
 return {get:token=>run(token,'read'),optIn:token=>run(token,'enable'),withdraw:token=>run(token,'disable')};
}module.exports={schema,create};
