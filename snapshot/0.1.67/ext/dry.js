'use strict';
const $=id=>document.getElementById(id),tabId=Number(location.hash.slice(1));let doc,snap,phase=0;
async function run(func,args=[]){const target=doc?{tabId,documentIds:[doc]}:{tabId,frameIds:[0]};const [v]=await chrome.scripting.executeScript({target,func,args});return v}
function state(n,msg){phase=n;$('check').disabled=n!==1;$('finish').disabled=n!==2;$('msg').textContent=msg}
(async()=>{try{if(!Number.isSafeInteger(tabId)||tabId<1)throw Error();const v=await run(()=>globalThis.RMCurrent?.open()||null);if(!v?.documentId||!v.result?.text||!v.result.ticket)throw Error();doc=v.documentId;snap=v.result;$('text').textContent=snap.text;state(1,'已绑定，尚未检查。')}catch{state(0,'未绑定，请先核对原帖面板非空，再重新开始。')}})();
$('check').onclick=async e=>{if(!e.isTrusted||phase!==1)return;state(0,'检查中');try{const v=await run((k,s)=>!!globalThis.RMCurrent?.valid(k,s),[snap.ticket,snap.text]);if(!v.result)return state(0,'旧确认失效，未发起请求。');state(2,'确认仍有效；本地模拟等待中。')}catch{state(0,'无法访问原文档，已停止；未请求。')}};
$('finish').onclick=async e=>{if(!e.isTrusted||phase!==2)return;state(0,'检查中');try{const v=await run((k,s)=>!!globalThis.RMCurrent?.deliver(k,s,[['Local check only.','仅用于本地检查。']],true),[snap.ticket,snap.text]);state(0,v.result?'本地样本已返回原面板（未切帖时的正常对照）。':'旧结果已丢弃，未回填。')}catch{state(0,'原文档不可访问，未确认回填；请目视检查新帖。')}};
