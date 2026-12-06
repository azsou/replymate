function rmBulkFavorites(s,req){
  const restoring=req.op==='undo'; const g=s.undoGate;
  if(restoring&&(!g||g.op!=='bulk-unstar'||g.token!==req.undo?.token||Date.now()>=g.until))return {ok:false};
  const ids=restoring?g.ids:req.ids;
  if(!restoring&&req.confirmed!==true)return {ok:false};
  if(!Array.isArray(ids)||!ids.length||ids.length>500||ids.some(id=>typeof id!=='string'||!id)||new Set(ids).size!==ids.length)return {ok:false};
  const wanted=new Set(ids),rows=s.rows.filter(r=>wanted.has(r.id));
  if(rows.length!==ids.length||rows.some(r=>r.star!==!restoring))return {ok:false};
  if(restoring){for(const r of rows)r.star=true;delete s.undoGate;return {ok:true};}
  const token=crypto.randomUUID(),until=Date.now()+6000;
  for(const r of rows)r.star=false;s.undoGate={op:'bulk-unstar',ids:[...ids],token,until};return {ok:true,undo:{token,until}};
}
