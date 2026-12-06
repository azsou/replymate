'use strict';
function rmGroupSnapshot(rows,name){
 if(!name||!Array.isArray(rows))return null;
 const sel=rows.filter(r=>r.star===true&&Array.isArray(r.groups)&&r.groups.includes(name));
 if(!sel.length||sel.some(r=>typeof r.id!=='string'||typeof r.en!=='string'||typeof r.zh!=='string'))return null;
 return {signature:JSON.stringify(sel.map(r=>[r.id,r.en,r.zh])),items:sel.map(({en,zh})=>({en,zh}))};
}
let rmGroupExportBusy=false;
async function rmExportGroup(e,name,visibleRows,stillCurrent){
 if(!e.isTrusted||rmGroupExportBusy||!name)return;
 const report=t=>by('groupMsg').textContent=t, expected=rmGroupSnapshot(visibleRows,name);
 if(!expected)return;rmGroupExportBusy=true;
 const read=async()=>rmGroupSnapshot((await send('view'))?.rows,name);
 try{
  if(!stillCurrent()||(await read())?.signature!==expected.signature||!stillCurrent()){report('收藏夹已变化，请刷新后重新核对。未下载。');return;}
  if(!confirm(`导出「${name}」中仍在收藏的全部 ${expected.items.length} 条？不按主列表筛选。文件只含英文和中文，不含夹名、来源标识或其他归类。`)){report('已取消，未下载。');return;}
  const fresh=await read();if(!stillCurrent()||fresh?.signature!==expected.signature){report('收藏夹已变化，请刷新后重新核对。未下载。');return;}
  rmDownloadLocal('ReplyMate-group.json',JSON.stringify({schemaVersion:1,scope:'group',items:fresh.items},null,2));report(`已交给浏览器下载：${fresh.items.length} 条。`);
 }catch{report('未确认导出，请检查本机记录与浏览器下载设置。');}finally{rmGroupExportBusy=false;}
}
