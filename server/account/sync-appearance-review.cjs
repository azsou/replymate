'use strict';
const snapshot=require('./sync-appearance.cjs');
// One instance per authenticated account context. Dispose on account switch. No transport or credentials here.
module.exports=function review({read,save}) {
 let ticket=null,epoch=0,writing=false,closed=false;
 return {
  async prepare(value) {
   if(closed||writing)return {status:'unavailable'};
   const generation=++epoch;ticket=null;const local=snapshot(value);if(!local)return {status:'invalid'};
   try{const r=await read();if(closed||generation!==epoch)return {status:'stale'};if(r?.status!==200)return {status:'unavailable'};
    const b=r.body,remote=b?.value===null?null:snapshot(b?.value);
    if(!b||!(b.revision===null&&b.value===null||typeof b.revision==='string'&&b.revision.length===36&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(b.revision)&&remote))return {status:'unavailable'};
    ticket={generation,revision:b.revision,value:local};return {status:'review',generation,local:{...local},remote};
   }catch{return {status:'unavailable'};}
  },
  async confirm(generation){if(closed||writing||!ticket||ticket.generation!==generation)return {status:'stale'};
   const {revision,value}=ticket;ticket=null;writing=true;
   try{const r=await save({revision,value});if(closed)return {status:'stale'};return {status:r?.status===409?'conflict':r?.status===200?'saved':'unavailable'};}catch{return {status:'unavailable'};}finally{writing=false;}
  },
  cancel(){++epoch;ticket=null;},dispose(){closed=true;++epoch;ticket=null;}
 };
};
