'use strict';
// Recognize a single public HTTPS X post URL. Never visit or store the pasted URL.
function rmExactPastedSource(text){
 if(typeof text!=='string'||text.length>4096)return null;
 const raw=text.trim();if(/[\s\\]/.test(raw))return null;
 const m=/^https:\/\/x\.com\/(?:[A-Za-z0-9_]{1,15}\/status|i\/web\/status)\/([1-9][0-9]{0,19})\/?(?:[?#][^\s\\]*)?$/.exec(raw);
 return m?'x:'+m[1]:null;
}
if(typeof document!=='undefined'){
 const field=document.getElementById('filter');field.addEventListener('paste',e=>{
  if(!e.isTrusted||document.activeElement!==field||field.selectionStart!==0||field.selectionEnd!==field.value.length)return;
  const key=rmExactPastedSource(e.clipboardData?.getData('text/plain'));if(!key)return;
  e.preventDefault();field.value=key;field.dispatchEvent(new Event('input',{bubbles:true}));
 });
}
