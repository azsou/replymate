'use strict';
// Separate read-only message. Never grant panel.html the library admin role.
chrome.runtime.onMessage.addListener((req,sender,reply)=>{
  if(req?.type!=='replymate-dev-privacy-summary'||Object.keys(req).length!==1||sender.id!==chrome.runtime.id||sender.url!==chrome.runtime.getURL('panel.html')||sender.tab?.incognito||chrome.extension.inIncognitoContext||(sender.frameId!=null&&sender.frameId!==0))return false;
  (async()=>{const database=await db();return new Promise((resolve,reject)=>{
    const tx=database.transaction('library','readonly'),q=tx.objectStore('library').get(1);let result;
    q.onsuccess=()=>{const s=q.result===undefined?{enabled:false,rows:[]}:q.result;
      if(typeof s?.enabled!=='boolean'||!Array.isArray(s.rows)||!s.rows.every(r=>typeof r?.star==='boolean'))return;
      const saved=s.rows.filter(r=>r.star).length;result={enabled:s.enabled,saved,historyOnly:s.rows.length-saved};};
    tx.oncomplete=()=>result?resolve(result):reject(Error());tx.onabort=tx.onerror=()=>reject(Error());
  });})().then(reply,()=>reply({error:'UNAVAILABLE'}));return true;
});
