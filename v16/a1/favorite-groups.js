// Names live on saved rows. No second database, migration or synthetic empty folders.
function rmGroupAdd(s,req){
 const norm=x=>typeof x==='string'?x.normalize('NFKC').trim():'';
 const name=norm(req.name),ids=req.ids;
 if(!s.enabled||!name||[...name].length>32||/[-\u001f\u007f]/.test(name)||!Array.isArray(ids)||!ids.length||ids.length>500)return {ok:false};
 const wanted=new Set(ids),rows=s.rows.filter(r=>wanted.has(r.id));
 if(wanted.size!==ids.length||rows.length!==ids.length||rows.some(r=>r.star!==true||r.groups!==undefined&&(!Array.isArray(r.groups)||!r.groups.every(g=>typeof g==='string'))))return {ok:false};
 const add=rows.filter(r=>!r.groups?.includes(name));if(add.some(r=>(r.groups?.length||0)>=20))return {ok:false};
 for(const r of add)r.groups=[...(r.groups||[]),name];if(add.length)delete s.undoGate;
 return {ok:true,added:add.length,name};
}
