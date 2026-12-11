'use strict';
// Internal producer only. A trusted caller supplies a stable event number per account
// and the original event timestamp, including on retries. Not an HTTP or push endpoint.
module.exports=function recorder(db){
 const active=db.prepare("SELECT 1 FROM rm_accounts WHERE id=? AND status='active'");
 const get=db.prepare('SELECT kind,created_ms FROM rm_notices WHERE account_id=? AND id=?');
 const put=db.prepare('INSERT INTO rm_notices(account_id,id,kind,created_ms) VALUES(?,?,?,?)');
 return function record(account,id,kind,createdMs){
  if(typeof account!=='string'||!account.length||account.length>256||!Number.isSafeInteger(id)||id<=0||!['quota_period_updated','account_updated'].includes(kind)||!Number.isSafeInteger(createdMs)||createdMs<0)return {status:'invalid'};
  db.exec('BEGIN IMMEDIATE');try{
   let status='denied';if(active.get(account)){const old=get.get(account,id);
    if(old)status=old.kind===kind&&old.created_ms===createdMs?'already_recorded':'conflict';
    else{put.run(account,id,kind,createdMs);const stored=get.get(account,id);
     if(!stored||stored.kind!==kind||stored.created_ms!==createdMs)throw Error('notice not recorded as supplied');
     status='recorded';}}
   db.exec('COMMIT');return {status};
  }catch(e){db.exec('ROLLBACK');throw e;}
 };
};
