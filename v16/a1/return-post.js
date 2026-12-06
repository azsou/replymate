'use strict';
function rmOfferReturn(button,{allowed,verify,activate,report}){
 button.hidden=false;button.disabled=false;
 button.onclick=async event=>{if(!event.isTrusted||button.disabled||!allowed())return;button.disabled=true;
 try{if(!await verify()||!allowed())throw Error();await activate();button.hidden=true;}
 catch{button.hidden=true;if(allowed())report('无法确认原帖仍显示这次候选，没有重开帖子。请手动查看。');}};
}
