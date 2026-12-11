'use strict';
const snapshot=require('./sync-appearance.cjs');
// Local restore coordinator. Scope to one session and dispose on switch. No storage/transport here.
// replaceIfCurrent must synchronously compare and replace the complete appearance as one operation.
module.exports=function restore({readRemote,readLocal,replaceIfCurrent}){
 let serial=0,pending=null,closed=false;
 return {
  async prepare(){if(closed)return {status:'stale'};const n=++serial;pending=null;
   try{const before=snapshot(readLocal());if(!before)return {status:'invalid_local'};
    const r=await readRemote();if(closed||n!==serial)return {status:'stale'};if(r?.status!==200)return {status:'unavailable'};
    if(r.body?.revision===null&&r.body.value===null)return {status:'empty'};
    const remote=snapshot(r.body?.value),rev=r.body?.revision;if(!remote||typeof rev!=='string'||rev.length!==36||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(rev))return {status:'unavailable'};
    pending={n,before,remote,rev};return {status:'review',generation:n,local:{...before},remote:{...remote}};
   }catch{return {status:closed||n!==serial?'stale':'unavailable'};}
  },
  async confirm(n){
   if(closed||!pending||pending.n!==n)return {status:'stale'};
   const {before,remote,rev}=pending;pending=null;
   let reply;try{reply=await readRemote();}catch{}
   if(closed||serial!==n)return {status:'stale'};
   if(reply?.status!==200)return {status:'unavailable'};
   const current=snapshot(reply.body?.value);
   if(reply.body?.revision!==rev||!current||current.mode!==remote.mode||current.density!==remote.density||current.accent!==remote.accent)return {status:'remote_changed'};
   try{const ok=replaceIfCurrent(before,{...remote});if(ok!==true)return {status:ok===false?'local_changed':'unconfirmed'};
    const observed=snapshot(readLocal());return {status:observed&&['mode','density','accent'].every(k=>observed[k]===remote[k])?'applied':'unconfirmed'};}catch{return {status:'unconfirmed'};}
  },
  cancel(){++serial;pending=null;}, dispose(){closed=true;++serial;pending=null;}
 };
};
