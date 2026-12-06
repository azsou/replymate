function rmShowGroups(rows){
 const box=by('groupSelect'),list=by('groupRows'),active=box.dataset.next||box.value;delete box.dataset.next;
 const groups=new Map();for(const row of rows){if(!row.star||!Array.isArray(row.groups))continue;for(const g of row.groups){if(typeof g!=='string')continue;if(!groups.has(g))groups.set(g,[]);groups.get(g).push(row);}}
 box.replaceChildren(new Option('选择收藏夹',''));for(const [name,items] of groups)box.add(new Option(`${name}（${items.length} 条）`,name));box.value=groups.has(active)?active:'';
 function show(){list.replaceChildren();for(const row of groups.get(box.value)||[]){const li=document.createElement('li');li.textContent=row.en+' / '+row.zh;list.append(li);}}
 box.onchange=show;show();
}
by('groupAdd').onclick=async e=>{if(!e.isTrusted||!fav||!picked.size)return;const name=by('groupName').value,ids=[...picked];by('groupAdd').disabled=true;
 let result;try{result=await send('group-add',{name,ids});}catch{}if(result?.ok){by('groupSelect').dataset.next=result.name;by('groupName').value='';}
 await refresh();by('groupMsg').textContent=result?.ok?(result.added?`已归入 ${result.added} 条。`:'所选记录已在这个收藏夹。'):'未确认归类。请检查本机保存开关、夹名与所选收藏后再试。';};
