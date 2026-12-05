'use strict';
const guideSteps = [
  ['核对原帖','打开支持站点的一条帖子或笔记详情，再点「核对当前帖子」。先检查作者和正文；如果目标不对，不要继续。'],
  ['确认要交给模型的内容','在确认页检查文本、模型和接收方。只在需要时加入自己核对过的裁剪内容；阅读本指南不会发送请求。'],
  ['选择回复，保留草稿','比较三条英文建议和中文释义，选择要复制或插入的英文。准备插入不会发布；已有草稿不应被覆盖。'],
  ['决定是否保存','在「本机收藏与历史」里自行开启保存。只记录你主动收藏的候选；可筛选、导出或清空。']
];
function rmGuideState(n,action){
  if(action==='open')return 1;if(n===0||action==='exit')return 0;
  if(action==='privacy'&&n===4)return 5;
  if(action==='back')return n===5?4:Math.max(1,n-1);
  if(action==='next'&&n<=4)return n===4?0:n+1;
  return n;
}
function rmGuideAction(step){
 if(step===3)return {href:'demo.html',label:'打开本地练习（新标签页）'};
 if(step===5)return {href:'library.html#enable',label:'管理本机保存设置（新标签页）'};
 return null;
}
if(typeof document!=='undefined'){
 const el=k=>document.getElementById(k),dialog=el('guide'),open=el('guideOpen'),privacy=el('guidePrivacy'),back=el('guideBack'),next=el('guideNext');let state=0;
 function go(command){const old=state;state=rmGuideState(state,command);if(!state){if(dialog.open)dialog.close();open.focus();return}if(!dialog.open)dialog.showModal();const detail=state===5;
  el('guideProgress').textContent=detail?'第 4 步：隐私说明':`第 ${state} 步，共 4 步`;
  const [title,body]=detail?['本版如何处理数据','指南不读帖子、不截图，也不向模型发送内容。主动请求生成时，以确认页列出的接收方和内容为准。本机收藏默认关闭；关闭保存不会删除已有记录，需要删除时请到收藏与历史页操作。']:guideSteps[state-1];
  el('guideTitle').textContent=title;el('guideBody').textContent=body;back.disabled=state===1;back.textContent=detail?'返回第 4 步':'上一步';next.hidden=detail;next.textContent=state===4?'完成':'下一步';privacy.hidden=state!==4;
  const action=rmGuideAction(state),link=el('guideAction');el('guideActionRow').hidden=!action;
  if(action){link.setAttribute('href',action.href);link.textContent=action.label}else{link.removeAttribute('href');link.textContent=''}
  (old===5&&state===4?privacy:el('guideTitle')).focus();
 }
 open.onclick=()=>go('open');back.onclick=()=>go('back');next.onclick=()=>go('next');privacy.onclick=()=>go('privacy');el('guideExit').onclick=()=>go('exit');dialog.addEventListener('cancel',event=>{event.preventDefault();go('exit')});
}
