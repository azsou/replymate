'use strict';
// Local labels only; this projection does not fetch or mark anything.
module.exports=function describe(snapshot){
 const out=(message,action=null)=>({message,action});
 switch(snapshot?.state){
  case 'sign_in':return out('请先登录');
  case 'closed':return out('收件箱已关闭');
  case 'idle':return out('尚未读取通知','refresh');
  case 'loading_more':return out('正在读取较早的通知，已保留 '+snapshot.rows.length+' 条');
  case 'refreshing':return out('正在刷新，暂时显示上次读取的通知');
  case 'notice_missing':return out('未找到这条通知，暂时显示上次读取的列表，请刷新','refresh');
  case 'cursor_expired':return out('翻页位置已失效，暂时显示上次读取的通知，请从首页刷新','refresh');
  case 'refresh_unavailable':return out('刷新失败，暂时显示上次读取的通知','refresh');
  case 'loading':return out('正在读取通知');
  case 'empty':return out('暂无账号通知','refresh');
  case 'ready':return out('已加载 '+snapshot.rows.length+' 条通知',snapshot.next===null?null:'more');
  case 'more_unavailable':return out('较早的通知暂时无法读取，已保留 '+snapshot.rows.length+' 条','retry_more');
  default:return out('通知暂时无法读取','refresh');
 }
};
// Dedicated server-filtered unread page, not the local filter of an all-notices snapshot.
module.exports.unreadPage=function unreadPage(snapshot){
 if(snapshot?.state==='empty')return {message:'暂无未读通知',action:'refresh'};
 if(snapshot?.state==='ready')return {message:'已加载 '+snapshot.rows.length+' 条未读通知'+(snapshot.next===null?'':'，还有更早的未读通知'),action:snapshot.next===null?null:'more'};
 return module.exports(snapshot);
};
