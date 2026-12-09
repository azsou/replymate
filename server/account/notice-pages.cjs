'use strict';
const present=require('./notice-present.cjs');
// Bind one reader to one session. The owner must dispose on logout or account change.
module.exports=function pages(read){
 let generation=0,closed=false,busy=false,view={state:'idle',rows:[],next:null};
 const snapshot=()=>({...view,rows:view.rows.map(r=>({...r}))});
 async function load(append){
  if(closed||(append&&(busy||view.next===null)))return snapshot();
  const key=++generation,anchor=append?view.next:undefined,prior=append?view.rows:[];
  busy=true;if(!append)view={state:'loading',rows:[],next:null};
  let page;try{page=present(await read(anchor));}catch{page={state:'unavailable',rows:[],next:null};}
  if(closed||generation!==key)return snapshot();busy=false;
  if(append&&['ready','empty'].includes(page.state)){
   const seen=new Set(prior.map(r=>r.id));view=page.rows.some(r=>seen.has(r.id))?{state:'unavailable',rows:[],next:null}:{state:'ready',rows:prior.concat(page.rows),next:page.next};
  }else view=page;
  return snapshot();
 }
 return {snapshot,refresh:()=>load(false),more:()=>load(true),dispose(){closed=true;++generation;busy=false;view={state:'closed',rows:[],next:null};}};
};
