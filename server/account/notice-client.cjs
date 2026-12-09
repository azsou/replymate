'use strict';
const sessionView=require('./notice-session-view.cjs');
// Transport is injected. No origin, listener, fetch, credential storage or background requests.
module.exports=function noticeClient(send){
 if(typeof send!=='function')throw TypeError('notice transport required');
 const view=sessionView(),base='/v1/account/notices';
 function connect(token){
  if(typeof token!=='string'||token.length!==68||!/^rm1_[a-f0-9]{64}$/.test(token)){view.disconnect();return false;}
  const request=(method,url)=>send({method,url,headers:{authorization:'Bearer '+token}});
  return view.connect(after=>request('GET',after===undefined?base:base+'?after='+after),id=>request('POST',base+'/'+id+'/read'));
 }
 return {...view,connect};
};
