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
  if(panel)detach=bind(panel,renderDOM(host));
  else host.textContent='请先登录';
 }catch(e){unmount();throw e;}
 return unmount;
};
