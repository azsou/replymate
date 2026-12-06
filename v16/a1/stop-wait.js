'use strict';
function rmStopWait(button,signalController,report){
 let live=true,sent=false,stopped=false;
 function close(){live=false;button.hidden=true;button.disabled=true;button.onclick=null;}
 button.hidden=false;button.disabled=false;button.onclick=e=>{if(!e.isTrusted||!live)return;stopped=true;close();signalController.abort();report(sent?'已停止等待，不会回填本次候选。请求已发出，无法撤回，也不能确认是否计费。':'已取消，本次请求未发出。');};
 return {dispatch(){sent=true;},get stopped(){return stopped;},close};
}
