const id=x=>document.getElementById(x);
for(const [k,file] of [['demo','demo.html'],['crop','crop.html']]) id(k).onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL(file)});
id('x').onclick=async()=>{try{const [t]=await chrome.tabs.query({active:true,currentWindow:true});const u=new URL(t.url);if(u.origin!=='https://x.com'||!/^\/[^/]+\/status\/\d+\/?$/.test(u.pathname))throw Error();await chrome.scripting.executeScript({target:{tabId:t.id},files:['logic.js','panel.js']});window.close();}catch{id('msg').textContent='请打开 x.com 上单条帖子的详情页，再点检查。';}};

id('visionTest').onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL('vision.html')});

id('replyTest').onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL('reply.html')});

id('liveText').onclick=async(e)=>{if(!e.isTrusted)return;id('liveText').disabled=true;try{const [t]=await chrome.tabs.query({active:true,currentWindow:true});const u=new URL(t.url);if(u.origin!=='https://x.com'||!/^\/[^/]+\/status\/\d+\/?$/.test(u.pathname))throw Error();await chrome.scripting.executeScript({target:{tabId:t.id},files:['logic.js','panel.js']});await chrome.tabs.create({url:chrome.runtime.getURL('current.html')+'#'+t.id});window.close()}catch{id('msg').textContent='请先打开一条 X 详情帖；若预览为空，请在面板核对并手动补全。';id('liveText').disabled=false}};
id('dryText').onclick=async(e)=>{if(!e.isTrusted)return;id('dryText').disabled=true;try{const [t]=await chrome.tabs.query({active:true,currentWindow:true});const u=new URL(t.url);if(u.origin!=='https://x.com'||!/^\/[^/]+\/status\/\d+\/?$/.test(u.pathname))throw Error();await chrome.scripting.executeScript({target:{tabId:t.id},files:['logic.js','panel.js']});await chrome.tabs.create({url:chrome.runtime.getURL('dry.html')+'#'+t.id});window.close()}catch{id('msg').textContent='请先打开一条 X 详情帖；若预览为空，请在面板核对并手动补全。';id('dryText').disabled=false}};
id('openOcr').onclick=e=>{if(e.isTrusted)location.assign(chrome.runtime.getURL('ocr.html'));};

id('threads').onclick=e=>{if(e.isTrusted)location.assign(chrome.runtime.getURL('threads.html'));};
id('ig').onclick=e=>{if(e.isTrusted)location.assign(chrome.runtime.getURL('ig.html'))};
id('xhs').onclick=e=>{if(e.isTrusted)location.assign(chrome.runtime.getURL('xhs.html'))};
id('wb').onclick=e=>{if(e.isTrusted)location.assign(chrome.runtime.getURL('wb.html'))};

id('library').onclick=e=>{if(e.isTrusted)chrome.tabs.create({url:chrome.runtime.getURL('library.html')})};
