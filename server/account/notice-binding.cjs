'use strict';
// Bind an existing panel to a synchronous renderer; no transport, DOM or session ownership.
module.exports=function bind(panel,render){
 if(typeof render!=='function')throw TypeError('renderer required');
 let active=true,frame=0;
 function paint(state){
  if(!active)return;const id=++frame,live=()=>active&&id===frame&&!panel.isClosed();
  const rowIds=new Set(state.rows.filter(r=>r.canMarkRead).map(r=>r.id));
  const refresh=state.canRefresh?panel.refreshAction():null,page=state.pageAction?panel.pageAction():null;
  const run=op=>live()&&op?op.run():Promise.resolve({state:'discarded'});
  render(state,Object.freeze({refresh:()=>run(refresh),page:()=>run(page),select:tab=>live()?panel.select(tab):{state:'discarded'},mark:async key=>{
   if(!live())return 'discarded';if(!rowIds.has(key))return 'not_sent';const op=panel.readAction(key);return op?op.run():'not_sent';
  }}));
 }
 const unsubscribe=panel.subscribe(paint);function detach(){if(active){active=false;unsubscribe();}}
 try{paint(panel.renderState());}catch(e){detach();throw e;}return detach;
};
