'use strict';
// C1: read-only explainer for the 11 advanced capabilities. No storage, network, account or action.
const rmAdvancedGroups=[
 ['看懂帖子','',[['截图分析','Pro','对帖子配图做识别，帮你看懂内容。'],['语音输入中文想法','Pro','口述中文想法，转成文字后由你确认。']]],
 ['写得像你','',[['对话改稿','Pro','用中文说明想怎么改，对已有草稿逐步修改，每一步由你确认。'],['自定义语气','Pro，最多 5 个','保存自己的语气，加入回复语气选项。'],['多人设','免费 1 个','为不同场景保存不同的表达身份。'],['语气学习','实验','参考你自己改过的结果，调整之后建议的措辞。'],['一键引用转帖草稿','实验','为引用转帖生成草稿，仍由你检查后自己发布。']]],
 ['发前把关','',[['热帖雷达与回复时机','实验','提示值得回复的帖子和合适的时机，只提醒。'],['敏感话题提醒','实验','草稿涉及敏感话题时提醒你再检查。']]],
 ['跟进与同步','只提醒，不自动发布。',[['回复提醒与每日摘要','','提醒需要跟进的回复，是否回复由你决定。'],['云端同步','Pro','在多台设备之间同步设置和收藏。']]]
];
function rmRenderAdvanced(){
 el('p','只给草稿和提醒，由你检查后自己发布。');
 el('p','下面 11 项在当前开发预览中都未提供，没有账号和付费入口；此页只说明它们是什么。');
 const chips=el('nav','');chips.className='items';chips.setAttribute('aria-label','功能分组');
 rmAdvancedGroups.forEach(([name],g)=>btn('adv-chip-'+g,name,()=>{const h=document.getElementById('adv-group-'+g);h.focus();h.scrollIntoView?.({block:'start'});},chips));
 let open=null,n=0;
 const set=(i,on)=>{document.getElementById('adv-btn-'+i).setAttribute('aria-expanded',String(on));document.getElementById('adv-panel-'+i).hidden=!on;};
 rmAdvancedGroups.forEach(([name,note,items],g)=>{
  const sec=el('section','');const h=el('h2',name,sec);h.id='adv-group-'+g;h.tabIndex=-1;if(note)el('p',note,sec);
  for(const [title,tag,copy] of items){
   const i=n++,card=el('div','',sec);card.className='adv-card';
   const head=el('h3','',card),b=document.createElement('button');b.type='button';b.id='adv-btn-'+i;b.textContent=tag?`${title} · ${tag}`:title;b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','adv-panel-'+i);head.append(b);
   const panel=el('div','',card);panel.id='adv-panel-'+i;panel.className='adv-body';panel.hidden=true;panel.setAttribute('role','region');panel.setAttribute('aria-labelledby',b.id);el('p',copy,panel);el('p','当前版本：未提供，没有入口。',panel);
   b.onclick=()=>{const was=open===i;if(open!==null)set(open,false);open=was?null:i;if(!was)set(i,true);};
  }
 });
 el('h2','想要的功能没在这里？');
 el('p','版本信息页在开发预览中尚未提供；想要的功能请直接告诉维护者。');
 el('h2','不会做');
 el('p','不会做：自动发布、定时发帖、自动点赞或关注、自动私信。');
}
