'use strict';
const bind=require('./notice-binding.cjs');
const renderDOM=require('./notice-dom.cjs');
// A host owns its display, not the session or panel. Even a disconnected replacement clears it.
const owners=new WeakMap();
module.exports=function mountNoticeHost(host,session){
 owners.get(host)?.();
 let detach=null;
 function unmount(){
  if(owners.get(host)!==unmount)return;
  owners.delete(host);detach?.();host.replaceChildren();
 }
 owners.set(host,unmount);
 try{
  host.replaceChildren();const panel=session.openNoticePanel();
  if(panel){
   const view=host.ownerDocument.createElement('div');host.append(view);
   const signOut=session.logout, paint=renderDOM(view);
   const exit=host.ownerDocument.createElement('button');exit.type='button';exit.dataset.control='logout';exit.textContent='退出当前账号';
   exit.onclick=async()=>{
    if(owners.get(host)!==unmount||panel.isClosed()||exit.disabled)return;
    const hadFocus=host.ownerDocument.activeElement===exit;
    const note=host.ownerDocument.createElement('p');note.setAttribute('role','status');note.tabIndex=-1;
    note.textContent='正在等待服务端确认退出';host.append(note);if(hadFocus)note.focus();
    exit.disabled=true;let receipt;try{receipt=await signOut();}catch{receipt='unconfirmed';}
    if(owners.get(host)!==unmount||!panel.isClosed()||(receipt!=='confirmed'&&receipt!=='unconfirmed')){note.remove();return;}
    note.textContent=receipt==='confirmed'?'服务端已确认退出当前会话':'未收到服务端退出确认';
   };
   if(typeof signOut==='function')host.append(exit);
   const info=host.ownerDocument.createElement('div');
   if(typeof session.accountState==='function'){
    const show=host.ownerDocument.createElement('button'),summary=host.ownerDocument.createElement('p');
    show.type='button';show.textContent='查看账号概览';summary.setAttribute('role','status');const rights=host.ownerDocument.createElement('p');info.append(show,summary,rights);host.append(info);
    show.onclick=async()=>{
     if(owners.get(host)!==unmount||panel.isClosed()||show.disabled)return;
     show.disabled=true;rights.textContent='';summary.textContent='正在读取账号概览';let result;try{result=await session.accountState();}catch{}
     if(owners.get(host)!==unmount||panel.isClosed())return;
     show.disabled=false;summary.textContent=result?.status==='ready'?(result.plan==='pro'?'专业版':'免费版')+' · '+(result.quota.period==='month'?'本月':'今日')+'剩余 '+result.quota.remaining+' / '+result.quota.limit:'账号概览暂不可用';
     if(result?.status==='ready')rights.textContent=result.account.status==='suspended'?'账号已暂停，无法生成':result.quota.remaining===0?'当前没有可用额度':result.capabilities.generate?'账号允许生成':'当前账号未开放生成权限';
    };
   }
   if(typeof session.readSyncConsent==='function'){
    if(!info.parentNode)host.append(info);
    const check=host.ownerDocument.createElement('button'),status=host.ownerDocument.createElement('p');
    check.type='button';check.textContent='查看外观同步状态';status.setAttribute('role','status');info.append(check,status);
    const choices=host.ownerDocument.createElement('div'),cleanupNote=host.ownerDocument.createElement('p');cleanupNote.setAttribute('role','status');info.append(cleanupNote,choices);
    const active=()=>owners.get(host)===unmount&&!panel.isClosed();
    const button=(label,handler)=>{const el=host.ownerDocument.createElement('button');el.type='button';el.textContent=label;choices.append(el);el.onclick=()=>{if(active()&&choices.contains(el)&&!check.disabled)handler();};return el;};
    const stateLabel=enabled=>enabled?'当前已启用外观同步':'当前未启用外观同步';
    function cancelControl(label,action){
     const el=button(label,action);el.focus();choices.onkeydown=e=>{if(e.key==='Escape'&&active()&&choices.contains(el)&&!check.disabled){e.preventDefault();el.click();}};
    }
    function offer(enabled,focusLabel=null){
     choices.onkeydown=null;
     choices.replaceChildren();
     const open=(label,fn)=>{const el=button(label,fn);if(focusLabel===label)el.focus();};
     const addChoice=(withdraw,label)=>{const method=withdraw?'withdrawSyncConsent':'optInToSync';if(typeof session[method]!=='function')return;
     open(label,()=>{
      choices.replaceChildren();status.textContent=withdraw?'撤回会删除当前账号在服务端保存的外观副本，不更改本机设置':'仅开启当前账号的外观同步授权，本次不会上传设置';
      cancelControl('取消授权操作',()=>{status.textContent=stateLabel(enabled);offer(enabled,label);});
      button(withdraw?'确认撤回授权':'确认启用授权',async()=>{
       choices.replaceChildren();check.disabled=true;status.textContent='正在提交授权操作';let result;try{result=await session[method]();}catch{}
       if(!active())return;check.disabled=false;
       if(result?.status==='ready'&&result.enabled===!withdraw){if(withdraw)cleanupNote.textContent='';status.textContent=stateLabel(!withdraw);offer(!withdraw);}
       else if(!withdraw&&result?.status==='cleanup_required'){status.textContent='账号仍保留旧外观副本，清理后才能重新启用同步';offer(false,'清除可能保留的外观授权和副本');return;}
       else {status.textContent=result?.status==='ineligible'?'当前账号不支持外观同步':'未确认授权结果，请重新查询';if(withdraw)cleanupNote.textContent='上次撤回未获确认；同步未启用不代表服务端副本已删除';}check.focus();
      });
     });
     };
      const labels={system:'跟随系统',light:'浅色',dark:'深色',compact:'紧凑',standard:'标准',relaxed:'宽松',violet:'紫色',teal:'青色',blue:'蓝色',amber:'琥珀色',rose:'玫瑰色'};
      const describe=v=>[v.mode,v.density,v.accent].map(key=>labels[key]).join('、');
     function listChanges(before,after){
      const list=host.ownerDocument.createElement('ul');list.setAttribute('aria-label','本次外观变更');
      for(const [key,name] of [['mode','主题'],['density','密度'],['accent','强调色']]){
       if(before&&before[key]===after[key])continue;
       const row=host.ownerDocument.createElement('li');row.textContent=name+'：'+(before?labels[before[key]]:'未设置')+' → '+labels[after[key]];list.append(row);
      }choices.append(list);
     }
     const alreadyMatches=r=>{if(!r.remote||!['mode','density','accent'].every(k=>r.local[k]===r.remote[k]))return false;session.cancelAppearance();status.textContent='本机外观与账号副本一致，无需更改';offer(true);return true;};
     const canUseLocal=enabled&&session.hasLocalAppearance?.()===true;
     if(enabled&&!canUseLocal){const reason=host.ownerDocument.createElement('p');reason.textContent='当前面板未接入本机外观，无法保存或恢复';choices.append(reason);}
     if(canUseLocal&&typeof session.previewLocalSave==='function')open('预览保存本机外观',async()=>{
      choices.replaceChildren();check.disabled=true;status.textContent='正在读取外观副本';let r;try{r=await session.previewLocalSave();}catch{}
      if(!active())return;check.disabled=false;
      if(r?.status!=='review'){if(r?.status==='invalid_local'){status.textContent='本机外观格式无效，无法预览';offer(true,'预览保存本机外观');}else status.textContent='无法预览外观，请重新查询';return;}
      if(alreadyMatches(r))return;
      status.textContent='将保存：'+describe(r.local)+'；服务端：'+(r.remote?describe(r.remote):'暂无副本');
      listChanges(r.remote,r.local);
      cancelControl('取消保存',()=>{session.cancelAppearance();status.textContent=stateLabel(true);offer(true,'预览保存本机外观');});
      button('确认保存外观',async()=>{choices.replaceChildren();check.disabled=true;status.textContent='正在保存外观';let result;try{result=await r.confirm();}catch{}if(!active())return;check.disabled=false;if(result?.status==='unavailable'){status.textContent='服务端未接受保存，请重新查询外观同步状态';check.focus();return;}status.textContent=result?.status==='saved'?'已保存外观副本':result?.status==='invalid_local'?'本机外观格式无效，未保存':result?.status==='local_changed'?'本机外观已变更，请重新预览':result?.status==='conflict'?'服务端副本已变更，请重新预览':'未确认保存结果，请重新预览';offer(true);});
     });
     const canRestore=canUseLocal&&session.canRestoreLocalAppearance?.()===true;
     if(canUseLocal&&!canRestore){const reason=host.ownerDocument.createElement('p');reason.textContent='当前面板只能读取本机外观，不能恢复到本机';choices.append(reason);}
     if(canRestore&&typeof session.previewRestore==='function')open('预览恢复账号外观',async()=>{
      choices.replaceChildren();check.disabled=true;status.textContent='正在读取外观副本';let r;try{r=await session.previewRestore();}catch{}
      if(!active())return;check.disabled=false;if(r?.status!=='review'){status.textContent=r?.status==='empty'?'暂无可恢复的外观副本':r?.status==='invalid_local'?'本机外观格式无效，无法预览':'无法预览恢复，请重新查询';offer(true);return;}
      if(alreadyMatches(r))return;
      status.textContent='本机：'+describe(r.local)+'；将恢复为：'+describe(r.remote);
      listChanges(r.local,r.remote);
      cancelControl('取消恢复',()=>{session.cancelAppearance();status.textContent=stateLabel(true);offer(true,'预览恢复账号外观');});
      button('确认恢复到本机',async()=>{choices.replaceChildren();check.disabled=true;status.textContent='正在核对外观副本';let result;try{result=await r.confirm();}catch{}if(!active())return;check.disabled=false;status.textContent=result?.status==='applied'?'已恢复本机外观':result?.status==='unavailable'?'未能核对账号副本，本机外观未更改':result?.status==='local_changed'?'本机外观已变更，请重新预览':result?.status==='remote_changed'?'服务端副本已变更，请重新预览':'未确认恢复结果，请重新预览';offer(true);});
     });
     if(!enabled)addChoice(false,'启用外观同步授权');
     addChoice(true,enabled?'撤回外观同步授权':'清除可能保留的外观授权和副本');
    }
    check.onclick=async()=>{
     if(owners.get(host)!==unmount||panel.isClosed()||check.disabled)return;
     choices.replaceChildren();check.disabled=true;status.textContent='正在查询外观同步状态';let receipt;try{receipt=await session.readSyncConsent();}catch{}
     if(owners.get(host)!==unmount||panel.isClosed())return;
     check.disabled=false;status.textContent=receipt?.status==='ready'&&typeof receipt.enabled==='boolean'?(receipt.enabled?'当前已启用外观同步':'当前未启用外观同步'):'暂时无法查询外观同步状态';
     if(receipt?.status==='ready'&&typeof receipt.enabled==='boolean')offer(receipt.enabled);
    };
   }
   detach=bind(panel,(state,controls)=>{paint(state,controls);if(panel.isClosed()){exit.remove();info.remove();}});
  }
  else host.textContent='请先登录';
 }catch(e){unmount();throw e;}
 return unmount;
};
