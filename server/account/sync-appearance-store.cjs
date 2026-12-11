'use strict';
const preview=require('./sync-appearance.cjs');
const {createHash,randomUUID}=require('node:crypto');
// Provision explicitly on the same database as consent. No listener or transport.
const schema=`CREATE TABLE rm_sync_appearance(account_id TEXT PRIMARY KEY NOT NULL REFERENCES rm_sync_consent(account_id) ON DELETE CASCADE, revision TEXT NOT NULL, payload TEXT NOT NULL);
CREATE TRIGGER rm_clear_appearance AFTER DELETE ON rm_sync_consent BEGIN DELETE FROM rm_sync_appearance WHERE account_id=OLD.account_id; END;`;
function create(db,{now=Date.now}={}){
 const subject=db.prepare(`SELECT a.id FROM rm_sessions s JOIN rm_accounts a ON a.id=s.account_id JOIN rm_sync_consent c ON c.account_id=a.id WHERE s.token_hash=? AND s.revoked_at IS NULL AND s.expires_at>? AND a.status='active' AND a.can_sync=1`);
 const row=db.prepare('SELECT revision,payload FROM rm_sync_appearance WHERE account_id=?');
 const put=db.prepare('INSERT INTO rm_sync_appearance VALUES(?,?,?) ON CONFLICT(account_id) DO UPDATE SET revision=excluded.revision,payload=excluded.payload');
 function run(token,write,expected,input){if(typeof token!=='string'||token.length!==68||!/^rm1_[a-f0-9]{64}$/.test(token))return {status:'denied'};
 db.exec(write?'BEGIN IMMEDIATE':'BEGIN');try{const ms=now();const account=Number.isSafeInteger(ms)&&ms>=0&&subject.get(createHash('sha256').update(token).digest('hex'),ms);let result={status:'denied'};
 if(account){const r=row.get(account.id);if(!write){const value=r?preview(JSON.parse(r.payload)):null;if(r&&!value)throw Error('invalid stored appearance');result={status:'ok',revision:r?.revision??null,value};}
 else {const value=preview(input);if(!value)result={status:'invalid'};else if(expected!==(r?.revision??null))result={status:'conflict'};else{const revision=randomUUID();const payload=JSON.stringify(value);put.run(account.id,revision,payload);const saved=row.get(account.id);if(saved?.revision!==revision||saved.payload!==payload)throw Error('appearance save not confirmed');result={status:'ok',revision};}}}
 db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}
 return {get:token=>run(token,false),save:(token,expected,value)=>run(token,true,expected,value)};
}module.exports={schema,create};
