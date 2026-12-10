'use strict';
const pages=require('./notice-pages.cjs');
// The caller supplies session-bound functions, not a mutable global credential.
module.exports=function sessionView(){
 let active=null;
 const signedOut=()=>({state:'sign_in',rows:[],next:null});
 function disconnect(){const previous=active;active=null;previous?.dispose();}
 function connect(read,mark,unreadOnly=false){disconnect();if(typeof read!=='function'||typeof mark!=='function')return false;active=pages(read,mark,unreadOnly);return true;}
 async function list(op){const v=active;if(!v)return signedOut();const result=await v[op]();return active===v?result:{state:'discarded',rows:[],next:null};}
 return {connect,disconnect,applyConfirmed:id=>active?.applyConfirmed(id)===true,snapshot:()=>active?active.snapshot():signedOut(),refresh:()=>list('refresh'),more:()=>list('more'),async markVisible(id){const v=active;if(!v)return 'not_sent';const result=await v.markVisible(id);return active===v?result:'discarded';}};
};
