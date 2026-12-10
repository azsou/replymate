'use strict';
// Bind an existing panel to a synchronous renderer; no transport, DOM or session ownership.
module.exports=function bind(panel,render){
 if(typeof render!=='function')throw TypeError('renderer required');
 let active=true,frame=0;
 function paint(state){
  if(!active)return;let painted=false;const id=++frame,live=()=>painted&&active&&id===frame&&!panel.isClosed();
  const rendered=new Map(state.rows.filter(r=>r.canMarkRead).map(r=>[r.id,{title:r.title,createdMs:r.createdMs}]));
  const refresh=state.canRefresh?panel.refreshAction():null,page=state.pageAction?panel.pageAction():null;
  const run=op=>live()&&op?op.run():Promise.resolve({state:'discarded'});
  const output=render(state,Object.freeze({refresh:()=>run(refresh),page:()=>run(page),select:tab=>live()?panel.select(tab):{state:'discarded'},mark:async key=>{
   if(!live())return 'discarded';const before=rendered.get(key);if(!before)return 'not_sent';
   const current=panel.snapshot().rows.find(r=>r.id===key);
   if(!current||current.read||current.title!==before.title||current.createdMs!==before.createdMs)return 'discarded';
   const op=panel.readAction(key);return op?op.run():'not_sent';
  }}));
  if(output!=null&&typeof output.then==='function'){
   // Async renderers are unsupported. Consume late rejections, never activate this frame.
   Promise.resolve(output).catch(()=>{});throw TypeError('notice renderer must be synchronous');
  }
  // Only a completed synchronous paint can enable its controls.
  painted=true;
 }
 const unsubscribe=panel.subscribe(paint);function detach(){if(active){active=false;unsubscribe();}}
 try{paint(panel.renderState());}catch(e){detach();throw e;}return detach;
};
