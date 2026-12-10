'use strict';
const describe=require('./notice-view-status.cjs');
// Filter the current session snapshot only. No transport, writes or inferred server-wide count.
module.exports=function unreadView(snapshot){
 const status=describe(snapshot);
 if(!['ready','more_unavailable','loading_more','refreshing','refresh_unavailable','cursor_expired','notice_missing'].includes(snapshot?.state))return {...status,rows:[]};
 const rows=snapshot.rows.filter(r=>r.read===false).map(r=>({...r}));
 const message=rows.length?'已加载的通知中有 '+rows.length+' 条未读':'已加载的通知中没有未读项';
 return {rows,action:status.action,message:message+(['refreshing','refresh_unavailable','cursor_expired','notice_missing'].includes(snapshot.state)?'；'+status.message:snapshot.state==='loading_more'?'；正在读取较早的通知':snapshot.state==='more_unavailable'?'；较早的通知暂时无法读取':snapshot.next!==null?'；还有较早的通知未加载':'')};
};
