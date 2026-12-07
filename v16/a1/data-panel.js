'use strict';
function rmRenderLocalData(){
  el('p','以下是本机记录，不是 X 互动统计。不会上传。');
  const status=el('p','尚未读取本机记录。');status.id='data-status';status.setAttribute('role','status');
  const list=el('dl','');list.id='data-counts';list.hidden=true;
  const refresh=btn('data-refresh','读取或刷新本机条数',async()=>{
    refresh.disabled=true;hide.hidden=true;list.hidden=true;list.replaceChildren();status.textContent='正在读取…';
    try{const r=await chrome.runtime.sendMessage({type:'replymate-dev-privacy-summary'});
      if(typeof r?.enabled!=='boolean'||![r.saved,r.historyOnly,r.saved+r.historyOnly].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error();
      for(const [label,n] of [['全部记录',r.saved+r.historyOnly],['已收藏',r.saved],['仅在历史',r.historyOnly]]){el('dt',label,list);el('dd',String(n),list);}
      list.hidden=false;hide.hidden=false;status.textContent=(r.saved+r.historyOnly?'已读取本机记录。':'还没有本机记录。')+(r.enabled?'本机保存已开启。':'本机保存已关闭。');
    }catch{status.textContent='暂时无法读取，不能判断记录数。';}finally{refresh.disabled=false;}
  });
  const hide=btn('data-hide','隐藏本机条数',()=>{list.replaceChildren();list.hidden=true;hide.hidden=true;status.textContent='已隐藏本机条数，记录未删除。';refresh.focus();});hide.hidden=true;hide.setAttribute('aria-controls','data-counts');
  el('h2','使用统计');el('p','插入数、采纳率和估算省时：尚未采集，不显示数字。');
  btn('data-library','管理本机记录',()=>chrome.tabs.create({url:chrome.runtime.getURL('library.html')}));
}
