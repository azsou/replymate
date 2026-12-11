function rmShowGroups(rows){
 const box=by('groupSelect'),list=by('groupRows'),active=box.dataset.next||box.value;delete box.dataset.next;
 const groups=new Map();for(const row of rows){if(!row.star||!Array.isArray(row.groups))continue;for(const g of row.groups){if(typeof g!=='string')continue;if(!groups.has(g))groups.set(g,[]);groups.get(g).push(row);}}
 box.replaceChildren(new Option('选择收藏夹',''));for(const [name,items] of groups)box.add(new Option(`${name}（${items.length} 条）`,name));box.value=groups.has(active)?active:'';
 function show(){list.replaceChildren();for(const row of groups.get(box.value)||[]){const li=document.createElement('li');li.textContent=row.en+' / '+row.zh;list.append(li);}}
 box.onchange=show;show();
 by('groupDissolve').onclick=async e=>{
  if(!e.isTrusted||!fav||box.disabled||!by('enable').checked||!box.value)return;
  const from=box.value,ids=rows.filter(r=>Array.isArray(r.groups)&&r.groups.includes(from)).map(r=>r.id);
  if(!ids.length||!confirm(`解散「${from}」？将移除全部 ${ids.length} 条记录上的这个夹名（含历史），不受当前筛选限制。保留每条记录、收藏状态和其他夹名。`))return;
  let result;try{result=await send('group-dissolve',{from,ids,confirmed:true});}catch{}if(result?.ok)offer(result.undo,'已解散收藏夹，记录仍保留');await refresh();by('groupMsg').textContent=result?.ok?'已解散收藏夹，保留 '+result.count+' 条记录。':'未确认解散。请刷新并核对成员及保存开关。';
 };
 by('groupRename').onclick=e=>manage(e,true);by('groupRemove').onclick=e=>manage(e,false);
 async function manage(e,rename){
  if(!e.isTrusted||!fav||box.disabled||!by('enable').checked)return;
  const from=box.value,name=by('groupName').value,ids=rename?rows.filter(r=>r.groups?.includes(from)).map(r=>r.id):[...picked];
  const report=t=>by('groupMsg').textContent=t;
  if(!from||!ids.length){report('请先选收藏夹；移出时还要勾选该夹内的收藏。');return;}
  if(rename&&!name.trim()){report('请先输入新夹名。');return;}
  if(!rename&&ids.some(id=>!(groups.get(from)||[]).some(r=>r.id===id))){report('所选项不全在此夹内，未修改。');return;}
  if(!confirm(rename?`将「${from}」改名为「${name}」？涉及 ${ids.length} 条记录（含历史中的归类），不会合并同名夹。`:`从「${from}」移出已选的 ${ids.length} 条？保留收藏、历史和其他归类。`))return;
  let r;try{r=await send(rename?'group-rename':'group-remove',{from,name,ids,confirmed:true})}catch{}
  if(r?.ok&&rename){box.dataset.next=r.name;by('groupName').value='';}await refresh();
  report(r?.ok?(rename?'已改名：':'已从此夹移出：')+r.count+' 条。':'未修改。请核对重名、夹名、保存开关或已变化的记录。');
 }
}
by('groupAdd').onclick=async e=>{if(!e.isTrusted||!fav||!picked.size)return;const name=by('groupName').value,ids=[...picked];by('groupAdd').disabled=true;
 let result;try{result=await send('group-add',{name,ids});}catch{}if(result?.ok){by('groupSelect').dataset.next=result.name;by('groupName').value='';}
 await refresh();by('groupMsg').textContent=result?.ok?(result.added?`已归入 ${result.added} 条。`:'所选记录已在这个收藏夹。'):'未确认归类。请检查本机保存开关、夹名与所选收藏后再试。';};
