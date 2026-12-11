'use strict';
const bind=require('./notice-binding.cjs');
const renderDOM=require('./notice-dom.cjs');
// A host owns its display, not the session or panel. Even a disconnected replacement clears it.
const owners=new WeakMap();
module.exports=function mountNoticeHost(host,session){
 owners.get(host)?.();
 let detach=null;
 function unmount(){
  if(owners.get(host)!==unmount)return;
  owners.delete(host);detach?.();host.replaceChildren();
 }
 owners.set(host,unmount);
 try{
  host.replaceChildren();const panel=session.openNoticePanel();
  if(panel){
   const view=host.ownerDocument.createElement('div');host.append(view);
   const signOut=session.logout, paint=renderDOM(view);
   const exit=host.ownerDocument.createElement('button');exit.type='button';exit.dataset.control='logout';exit.textContent='退出当前账号';
   exit.onclick=async()=>{
    if(owners.get(host)!==unmount||panel.isClosed()||exit.disabled)return;
    const hadFocus=host.ownerDocument.activeElement===exit;
    const note=host.ownerDocument.createElement('p');note.setAttribute('role','status');note.tabIndex=-1;
    note.textContent='正在等待服务端确认退出';host.append(note);if(hadFocus)note.focus();
    exit.disabled=true;let receipt;try{receipt=await signOut();}catch{receipt='unconfirmed';}
    if(owners.get(host)!==unmount||!panel.isClosed()||(receipt!=='confirmed'&&receipt!=='unconfirmed')){note.remove();return;}
    note.textContent=receipt==='confirmed'?'服务端已确认退出当前会话':'未收到服务端退出确认';
   };
   if(typeof signOut==='function')host.append(exit);
   detach=bind(panel,(state,controls)=>{paint(state,controls);if(panel.isClosed())exit.remove();});
  }
  else host.textContent='请先登录';
 }catch(e){unmount();throw e;}
 return unmount;
};
