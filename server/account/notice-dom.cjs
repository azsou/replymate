'use strict';
// Synchronous DOM renderer for one provided host. No remote transport or global mount.
module.exports=function noticeDOM(host){
 const doc=host.ownerDocument;let priorTab=null,priorIds=new Set(),paging=false;
 return function render(s,k){
  const frag=doc.createDocumentFragment(),node=(parent,tag,text)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;parent.append(e);return e;};
  const focusKey=host.contains(doc.activeElement)?doc.activeElement.dataset?.control:null;
  const buttons=new Map();function button(parent,key,label,enabled,click){const e=node(parent,'button',label);e.type='button';e.dataset.control=key;e.disabled=!enabled;e.onclick=click;buttons.set(key,e);return e;}
  const open=s.state!=='closed'&&s.state!=='sign_in';const nav=node(frag,'div');
  for(const [tab,label] of [['all','全部'],['unread','未读']])button(nav,tab,label,open,()=>k.select(tab)).setAttribute('aria-pressed',String(s.tab===tab));
  const needsCheck=s.feedback?.status==='unconfirmed';
  button(nav,'refresh',needsCheck?'刷新核对':'刷新',s.canRefresh,()=>k.refresh());
  if(s.state==='loading_more'){const busy=button(nav,'more','正在加载更早通知',true,()=>{});busy.setAttribute('aria-disabled','true');}
  else if(s.pageAction==='more'||s.pageAction==='retry_more')button(nav,'more',s.pageAction==='more'?'加载更早通知':'重试加载',true,()=>k.page());
  node(frag,'p',s.message).setAttribute('role','status');const list=node(frag,'ul');list.setAttribute('aria-label',s.tab==='unread'?'未读账号通知':'全部账号通知');list.setAttribute('aria-busy',String(['loading','refreshing','loading_more'].includes(s.state)));
  let firstNew=null;const items=new Map();
  for(const r of s.rows){const li=node(list,'li');li.tabIndex=-1;li.dataset.control='row:'+r.id;items.set(li.dataset.control,li);if(!firstNew&&!priorIds.has(r.id))firstNew=li;node(li,'span',r.title);const uncertain=needsCheck&&s.feedback.id===r.id;const status=r.pending?'正在标记':uncertain?'待核对（上次读取：'+r.label+'）':r.label;node(li,'span',status);if(!r.read)button(li,'mark:'+r.id,'标为已读',r.canMarkRead&&!(needsCheck&&s.feedback.id===r.id),()=>k.mark(r.id)).setAttribute('aria-description',r.title+'，'+status);}
  if(s.feedback)node(frag,'p',s.feedback.message).setAttribute('role','status');host.replaceChildren(frag);
  if(focusKey&&open){const appended=focusKey==='more'&&priorTab===s.tab&&paging&&s.state==='ready'&&firstNew;const rowKey=focusKey.replace(/^mark:/,'row:');let neighbor=null;
   if(priorTab==='unread'&&s.tab==='unread'&&rowKey.startsWith('row:')&&!items.has(rowKey)){
    const before=Array.from(priorIds,id=>'row:'+id),i=before.indexOf(rowKey);
    if(i!==-1){const key=before.slice(i+1).find(x=>items.has(x))||before.slice(0,i).reverse().find(x=>items.has(x));neighbor=items.get(key)||(!items.size&&s.pageAction==='more'?buttons.get('more'):null);}
   }
   const recovery=focusKey==='more'&&priorTab===s.tab&&s.state==='cursor_expired'&&buttons.get('refresh');
   const same=appended||recovery||buttons.get(focusKey)||items.get(focusKey)||neighbor;(same&&!same.disabled?same:(focusKey.startsWith('mark:')&&items.get('row:'+focusKey.slice(5)))||buttons.get(s.tab))?.focus({preventScroll:!appended});}
  priorIds=new Set(s.rows.map(r=>r.id));priorTab=s.tab;paging=s.state==='loading_more';
 };
};
