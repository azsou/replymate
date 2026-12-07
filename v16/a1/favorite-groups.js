// Names live on saved rows. No second database, migration or synthetic empty folders.
function rmGroupAdd(s,req){
 const name=rmGroupName(req.name),ids=req.ids;
 if(!s.enabled||!name||!Array.isArray(ids)||!ids.length||ids.length>500)return {ok:false};
 const wanted=new Set(req.ids),rows=s.rows.filter(r=>wanted.has(r.id));
 if(wanted.size!==ids.length||rows.length!==ids.length||rows.some(r=>r.star!==true||r.groups!==undefined&&(!Array.isArray(r.groups)||!r.groups.every(g=>typeof g==='string'))))return {ok:false};
 const add=rows.filter(r=>!r.groups?.includes(name));if(add.some(r=>(r.groups?.length||0)>=20))return {ok:false};
 for(const r of add)r.groups=[...(r.groups||[]),name];if(add.length)delete s.undoGate;
 return {ok:true,added:add.length,name};
}

function rmGroupName(input){
 if(typeof input!=='string'||Array.from(input).some(c=>c.codePointAt(0)<32||c.codePointAt(0)===127))return '';
 const n=input.normalize('NFKC').trim();return n&&Array.from(n).length<=32?n:'';
}
function rmManageGroup(s,q){
 if(!s.enabled||q.confirmed!==true||!['group-rename','group-remove'].includes(q.op)||typeof q.from!=='string'||!q.from||!Array.isArray(q.ids)||!q.ids.length||q.ids.length>500)return {ok:false};
 const rename=q.op==='group-rename',ids=new Set(q.ids),rows=s.rows.filter(r=>ids.has(r.id)),has=r=>Array.isArray(r.groups)&&r.groups.includes(q.from);
 if(ids.size!==q.ids.length||rows.length!==ids.size||rows.some(r=>!has(r)||(!rename&&!r.star)))return {ok:false};
 const name=rename?rmGroupName(q.name):'';
 if(rename&&(!name||name===q.from||s.rows.some(r=>Array.isArray(r.groups)&&r.groups.includes(name))||s.rows.filter(has).length!==rows.length))return {ok:false};
 for(const r of rows){const groups=rename?r.groups.map(g=>g===q.from?name:g):r.groups.filter(g=>g!==q.from);if(groups.length)r.groups=groups;else delete r.groups;}
 delete s.undoGate;return {ok:true,count:rows.length,name};
}

// Remove one named membership only; never delete records or change their star state.
function rmDissolveGroup(s,q){
 if(s.enabled!==true||q.confirmed!==true||!q.from||rmGroupName(q.from)!==q.from||!Array.isArray(q.ids)||!q.ids.length||q.ids.length>500)return {ok:false};
 const ids=new Set(q.ids);if(ids.size!==q.ids.length||q.ids.some(id=>typeof id!=='string'||!id))return {ok:false};
 if(s.rows.some(r=>r.groups!==undefined&&(!Array.isArray(r.groups)||!r.groups.every(g=>typeof g==='string'))))return {ok:false};
 const members=s.rows.filter(r=>r.groups?.includes(q.from));if(members.length!==ids.size||new Set(members.map(r=>r.id)).size!==members.length||members.some(r=>!ids.has(r.id)))return {ok:false};
 const token=crypto.randomUUID(),until=Date.now()+6000,prior=members.map(r=>({id:r.id,star:r.star,groups:[...r.groups]}));
 for(const row of members){const rest=row.groups.filter(g=>g!==q.from);if(rest.length)row.groups=rest;else delete row.groups;}
 s.undoGate={op:'group-dissolve',from:q.from,prior,token,until};return {ok:true,count:members.length,undo:{token,until}};
}

function rmUndoDissolve(s,q){
 const g=s.undoGate;if(!g||g.op!=='group-dissolve'||!g.token||q.undo?.token!==g.token)return {ok:false};
 delete s.undoGate;
 if(s.enabled!==true||!Number.isFinite(g.until)||Date.now()>=g.until||!Array.isArray(g.prior)||!g.prior.length||g.prior.length>500||!g.from||rmGroupName(g.from)!==g.from)return {ok:false};
 if(s.rows.some(r=>r.groups!==undefined&&(!Array.isArray(r.groups)||r.groups.includes(g.from))))return {ok:false};
 const lookup=new Map(s.rows.map(r=>[r.id,r]));if(lookup.size!==s.rows.length||new Set(g.prior.map(x=>x.id)).size!==g.prior.length)return {ok:false};
 for(const x of g.prior){const r=lookup.get(x.id);if(!r||r.star!==x.star||!Array.isArray(x.groups)||!x.groups.includes(g.from)||!x.groups.every(v=>typeof v==='string')||JSON.stringify(r.groups||[])!==JSON.stringify(x.groups.filter(v=>v!==g.from)))return {ok:false};}
 for(const x of g.prior)lookup.get(x.id).groups=[...x.groups];return {ok:true};
}
