'use strict';
const snapshot=require('./sync-appearance.cjs');
// Adapts a supplied Storage reader. Called explicitly; never enumerate or write the store.
const slots=[['theme','mode','mode','system'],['density','size','density','standard'],['accent','color','accent','violet']];
module.exports=function readLocalAppearance(store){
 const result={version:1};
 try{for(const [suffix,field,out,fallback] of slots){const raw=store.getItem('replymate.dev.sidebar.'+suffix);
  if(raw===null){result[out]=fallback;continue;}
  if(typeof raw!=='string'||raw.length>512)return null;
  const v=JSON.parse(raw);if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==2||!Object.hasOwn(v,field)||v.version!==1)return null;
  result[out]=v[field];
 }return snapshot(result);}catch{return null;}
};
