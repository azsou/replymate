const start=document.querySelector('#start'),statusLine=document.querySelector('#status');
const matches=u=>/^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+\/?(?:[?#].*)?$/.test(u||'');
const active=async()=>(await chrome.tabs.query({active:true,currentWindow:true}))[0]; let bound;
const same=t=>!!t&&!!bound&&t.id===bound.id&&t.url===bound.url&&matches(t.url);
(async()=>{try{bound=await active();start.disabled=!matches(bound?.url);statusLine.textContent=start.disabled?'首版仅支持 X 单帖详情页。':'已识别 X 单帖网址，尚未读取正文。'}catch{statusLine.textContent='未取得当前标签页。'}})();
start.onclick=async e=>{if(!e.isTrusted||start.disabled)return;start.disabled=true;try{if(!same(await active()))throw Error();await chrome.scripting.executeScript({target:{tabId:bound.id,frameIds:[0]},files:['logic.js','panel.js']});if(!same(await active()))throw Error();await chrome.tabs.create({url:chrome.runtime.getURL('current.html')+'#'+bound.id});window.close()}catch{statusLine.textContent='页面不可用或已变化。请回到 X 单帖并重新打开。'}};
document.querySelector('#library').onclick=e=>{if(e.isTrusted)chrome.tabs.create({url:chrome.runtime.getURL('library.html')})};
