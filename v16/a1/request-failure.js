'use strict';
function rmRequestFailure(kind,status){
  const messages={401:'身份验证失败，请检查此接收方的临时 Key。',403:'接收方拒绝访问，请检查该 Key 的模型访问权限。',402:'接收方要求检查计费状态，请查看服务商账户。',429:'接收方限制了这次请求。请稍后再试，或查看服务商的额度限制。'};
  let why;
  if(kind==='http')why=`HTTP ${status}；`+(messages[status]||(status>=500&&status<=599?'接收方服务出错，请稍后查看服务状态。':'接收方未接受请求，请检查请求设置。'));
  else why=kind==='timeout'?'等待响应超时或已中止。':kind==='offline'?'浏览器报告当前离线，未取得响应。':'没有收到服务响应，请检查网络或接收方状态。';
  return why+' 本次没有可用候选，未重试或切换接收方。若要再次生成，请从原帖重新核对并授权。';
}
