by('pickUnstar').onclick=async e=>{
  if(!e.isTrusted||!fav||!picked.size)return;
  const ids=[...picked];if(!confirm(`将已选的 ${ids.length} 条移出收藏？记录仍保留在历史中，可在 6 秒内撤销。`))return;
  by('pickUnstar').disabled=true;
  try{const r=await send('bulk-unstar',{ids,confirmed:true});if(r?.ok){offer(r.undo,`已将 ${ids.length} 条移出收藏，历史仍保留`);await refresh();return;}}
  catch{}await refresh();by('status').textContent='未确认批量移出，请核对刷新后的列表。';
};
