from pathlib import Path
import json,zipfile,hashlib,sys
here=Path(__file__).resolve().parent;root=here.parents[1]/'extension';f={p.name:p.read_bytes() for p in root.iterdir() if p.is_file()};assert len(f)==20
m=json.loads(f['manifest.json']);m.update(name='ReplyMate · v16 OCR2 开发预览',version_name='0.1.105 v16 OCR2 dev',side_panel={'default_path':'panel.html'});assert 'sidePanel' not in m['permissions'];m['permissions'].append('sidePanel');f['manifest.json']=json.dumps(m,ensure_ascii=False,indent=2).encode();tag=b'<script src="popup.js"></script>';assert f['popup.html'].count(tag)==1;f['popup.html']=f['popup.html'].replace(tag,'<button id="workspace" disabled>打开开发侧栏</button>'.encode()+tag+b'<script src="entry.js"></script>');
for n in ['panel.html','workspace.js','entry.js']:f[n]=(here/n).read_bytes()
s=(here/'shell-contract.cjs').read_text();assert s.count('module.exports=')==1;f['contract.js']=('(()=>{'+s.replace('module.exports=','globalThis.RMNav=')+'})();').encode()
# This is a development overlay. Never modify the frozen extension/ tree.
f['current.html']=f['current.html'].replace(b'<script src="current.js">',b'<script src="contract.js"></script><script src="current.js">');assert f['current.html'].count(b'contract.js')==1
old="$('tone').value='自然';";new="let initialTone='自然';try{initialTone=RMNav.settings(JSON.parse(localStorage.getItem('replymate.dev.a1.preferences'))).value.tone}catch{}$('tone').value=initialTone;$('toneStatus').textContent=initialTone+'；本次可改，尚未发送。';";text=f['current.js'].decode();assert text.count(old)==1;f['current.js']=text.replace(old,new).encode()
f['panel.html']=f['panel.html'].replace('开发预览 · A1'.encode(),'开发预览 · OCR2'.encode());
f['privacy-summary.js']=(here/'privacy-summary.js').read_bytes()
f['library-worker.js']+=b"\nimportScripts('privacy-summary.js');\n"
# Development-only display overlay; frozen RC3 panel.js stays unchanged.
panel=f['panel.js'].decode()
def once(old,new):
 global panel
 assert panel.count(old)==1,old
 panel=panel.replace(old,new)
once('.rm-only .rm-zh,.rm-sentences{display:none}', '.rm-only .rm-zh,.rm-sentences,.rm-peek{display:none}.rm-only .rm-peek{display:inline-block}.rm-only .rm-card[data-peek=true]>.rm-zh{display:block}')
once("const toggle=mode=>{cards.className", "const toggle=mode=>{for(const c of cards.querySelectorAll('[data-peek]')){delete c.dataset.peek;const t=c.querySelector('.rm-peek');t.setAttribute('aria-expanded','false');t.textContent='查看本条中文'}cards.className")
once("node('p',zh,p).className='rm-zh';if(warning)", "const translation=node('p',zh,p);translation.className='rm-zh';translation.id='rm-translation-'+num;const peek=btn(p,'查看本条中文',()=>{const open=p.dataset.peek!=='true';p.dataset.peek=String(open);peek.setAttribute('aria-expanded',String(open));peek.textContent=open?'收起本条中文':'查看本条中文'});peek.className='rm-peek';peek.setAttribute('aria-controls',translation.id);peek.setAttribute('aria-expanded','false');if(warning)")
f['panel.js']=panel.encode()
# Change failure presentation only; leave provider transport and one-shot gates intact.
js=f['current.js'].decode()
for old,new in [("say('HTTP '+res.status+'；没有重试')", "say(rmRequestFailure('http',res.status))"), ("request:controller.signal.aborted?'等待响应超时或已中止；未重试。':'未取得服务响应；未重试。'", "request:rmRequestFailure(controller.signal.aborted?'timeout':navigator.onLine===false?'offline':'network')")]:
 assert js.count(old)==1
 js=js.replace(old,new)
old="const known=['OUTPUT_LIMIT','NO_COMPLETE_ANSWER','EMPTY','COUNT','FORMAT','PAIR','DUPLICATE'];"
assert js.count(old)==1
js=js.replace(old,'')
old="json:'HTTP 200；响应不是有效 JSON；未重试。',parse:'HTTP 200；'+(known.includes(e.message)?e.message:'候选格式未通过')+'；未重试。'"
assert js.count(old)==1
js=js.replace(old,"json:rmResponseFailure('BODY'),parse:rmResponseFailure(e.message)")
f['current.js']=(here/'request-failure.js').read_bytes()+b'\n'+js.encode()
def overlay(name,old,new):
 text=f[name].decode();assert text.count(old)==1,old;f[name]=text.replace(old,new).encode()
overlay('library-core.js',"if(admin&&op==='view')","if(admin&&(op==='bulk-unstar'||(op==='undo'&&s.undoGate?.op==='bulk-unstar')))return rmBulkFavorites(s,req);if(admin&&op==='view')")
f['library-core.js']+=b'\n'+(here/'bulk-favorites.js').read_bytes()
overlay('library.html','<span id="pickCount"','<button type="button" id="pickUnstar" disabled>移出已选收藏</button> <span id="pickCount"')
overlay('library.js',"function syncPicks(){", "function syncPicks(){by('pickUnstar').hidden=!fav;by('pickUnstar').disabled=!fav||!picked.size;")
f['library.js']+=b'\n'+(here/'bulk-button.js').read_bytes()
overlay('library-core.js',"if(admin&&op==='view')","if(admin&&['group-rename','group-remove'].includes(op))return rmManageGroup(s,req);if(admin&&op==='group-add')return rmGroupAdd(s,req);if(admin&&op==='view')")
f['library-core.js']+=b'\n'+(here/'favorite-groups.js').read_bytes()
overlay('library.html','</fieldset><p role="status" id="copyMsg">','</fieldset><details id="groupArea"><summary>命名收藏夹</summary><p>勾选收藏后输入夹名，可新建或加入同名夹。这里仅显示仍在收藏的条目，不改变列表或导出范围。</p><label>夹名（最多 32 字） <input id="groupName"></label><button type="button" id="groupAdd" disabled>将已选加入收藏夹</button><p id="groupMsg" role="status"></p><label>查看收藏夹 <select id="groupSelect"></select></label><button type="button" id="groupRename">用上方夹名改名</button> <button type="button" id="groupRemove">从此夹移出已选</button><ul id="groupRows"></ul></details><p role="status" id="copyMsg">')
overlay('library.js',"function syncPicks(){","function syncPicks(){by('groupArea').hidden=!fav;by('groupAdd').disabled=!fav||!picked.size||!by('enable').checked;")
overlay('library.js',"by('enable').checked=r.enabled;","by('enable').checked=r.enabled;rmShowGroups(r.rows);")
overlay('library.js',"const k=++seq;","const k=++seq;by('groupRows').replaceChildren();by('groupSelect').disabled=true;")
overlay('library.js',"rmShowGroups(r.rows);","rmShowGroups(r.rows);by('groupSelect').disabled=false;by('groupRename').disabled=by('groupRemove').disabled=!r.enabled;")
f['library.js']+=b'\n'+(here/'group-ui.js').read_bytes()
# Reuse the existing local Blob download path for the separate group action.
lib=f['library.js'].decode();start=lib.index('(filename,text)=>');end=lib.index(",s=>by('status').textContent=s)",start);callback=lib[start:end]
assert lib.count(callback)==1
lib=lib.replace(callback,'rmDownloadLocal');anchor='const exportList=makeLibraryExport';assert lib.count(anchor)==1
f['library.js']=lib.replace(anchor,'const rmDownloadLocal='+callback+';\n'+anchor).encode()
overlay('library.html','<ul id="groupRows">','<button type="button" id="groupExport" disabled>导出此收藏夹（JSON）</button><ul id="groupRows">')
overlay('library.js','function show(){list.replaceChildren();',"function show(){by('groupExport').disabled=!box.value;list.replaceChildren();")
overlay('library.js','box.onchange=show;show();',"const shownAt=seq;box.onchange=show;show();by('groupExport').onclick=e=>{const name=box.value;return rmExportGroup(e,name,rows,()=>fav&&seq===shownAt&&!box.disabled&&box.value===name)};")
f['library.js']+=b'\n'+(here/'group-export.js').read_bytes()
overlay('current.html','<output id="msg"','<button type="button" id="stopWait" hidden disabled>停止等待</button><output id="msg"')
f['current.js']=(here/'stop-wait.js').read_bytes()+b'\n'+f['current.js']
for old,new in [
 ("let dead=false,doc", "let waitGate;let dead=false,doc"),
 ("controller=new AbortController();const timer", "controller=new AbortController();waitGate=rmStopWait($('stopWait'),controller,say);const timer"),
 ("stage='request';say", "stage='request';waitGate.dispatch();say"),
 ("signal:controller.signal});if(!res.ok)", "signal:controller.signal});if(dead||waitGate.stopped)return;if(controller.signal.aborted)throw Error();if(!res.ok)"),
 ("await res.json();if(dead)return;", "await res.json();if(dead||waitGate.stopped)return;if(controller.signal.aborted){stage='request';throw Error();}"),
 ("stage='deliver';const out", "waitGate.close();stage='deliver';const out"),
 ("catch(e){const messages={preflight:", "catch(e){if(dead||waitGate.stopped)return;const messages={preflight:"),
 ("finally{clearTimeout(timer)}", "finally{clearTimeout(timer);waitGate.close()}"),
 ("dead=used=true;snap=doc=undefined", "dead=used=true;waitGate?.close();snap=doc=undefined")]:overlay('current.js',old,new)
overlay('panel.js','let ticket=null;input.oninput=()=>{','let returned=null,ticket=null;input.oninput=()=>{returned=null;')
overlay('panel.js','ticket=crypto.randomUUID();','returned=null;ticket=crypto.randomUUID();')
overlay('panel.js','}},valid,deliver(',"}},valid,canReturn(k){return !!k&&returned===k&&guard.current()&&h.isConnected&&cards.querySelector('.rm-card')!==null},deliver(")
overlay('panel.js','else keepBatch(text,note,rows,label);return true','else {keepBatch(text,note,rows,label);returned=k;}return true')
overlay('panel.js',"btn(pane,'已核对目标，回放固定样本',()=>{", "btn(pane,'已核对目标，回放固定样本',()=>{returned=null;")
overlay('current.html','<output id="msg"','<button id="returnPost" type="button" hidden disabled>返回原帖查看候选</button><output id="msg"')
f['current.js']=(here/'return-post.js').read_bytes()+b'\n'+f['current.js']
overlay('current.js',"say(out.result?'HTTP 200", "if(out.result&&!dead)rmOfferReturn($('returnPost'),{allowed:()=>!dead&&snap?.ticket===ticket,verify:async()=>{const v=await inPost(k=>globalThis.RMCurrent?.canReturn(k)===true,[ticket]);return v?.documentId===doc&&v.result===true},activate:()=>chrome.tabs.update(tabId,{active:true}),report:say});say(out.result?'HTTP 200")
overlay('current.js','手动切回 X 查看。','可以返回原帖查看。')
overlay('current.js','dead=used=true;waitGate',"$('returnPost').hidden=$('returnPost').disabled=true;dead=used=true;waitGate")
overlay('workspace.js',"btn('library','打开本机记录管理'", "rmMountAccess();btn('library','打开本机记录管理'")
f['workspace.js']=(here/'provider-access.js').read_bytes()+b'\n'+f['workspace.js']
f['current.js']+=b"\nchrome.permissions.onRemoved?.addListener(change=>{if(!dead&&change.origins?.includes(new URL(R.url).origin+'/*'))invalidate();});\n"
overlay('panel.html','</header>', '<button type="button" id="quick-open" aria-haspopup="dialog">快速导航</button></header><dialog id="quick-dialog" aria-labelledby="quick-title"><h2 id="quick-title">快速导航</h2><label for="quick-query">搜索可打开的页面</label><input aria-describedby="quick-keys" id="quick-query" type="search" maxlength="100" autocomplete="off"><p id="quick-keys"><small>方向键选择；在结果中按 Home / End 到首项或末项。Enter 打开，Esc 返回。</small></p><p role="status" id="quick-status"></p><div class="items" id="quick-results"></div><button id="quick-close" type="button">关闭导航</button></dialog>')
overlay('panel.html','</style>','#quick-dialog{box-sizing:border-box;width:min(26rem,92vw);max-height:85vh;border:1px solid #cbc8da;border-radius:14px;color:inherit}#quick-dialog::backdrop{background:#17132866}#quick-close{margin-top:12px}</style>')
f['workspace.js']+=b'\n'+(here/'quick-nav.js').read_bytes()
overlay('panel.html','</style>',(here/'theme.css').read_text()+'</style>')
overlay('contract.js','外观 布局 列表 卡片','外观 布局 列表 卡片 主题 配色 浅色 深色 跟随系统 theme')
overlay('workspace.js',"else if(route==='appearance'){line(","else if(route==='appearance'){rmThemeControls();line(")
f['workspace.js']=(here/'theme.js').read_bytes()+b'\n'+f['workspace.js']
overlay('workspace.js',"if(route==='home'){line(","if(route==='home'){rmMountReview();line(")
f['workspace.js']=(here/'sidebar-review.js').read_bytes()+b'\n'+f['workspace.js']
overlay('current.js',"tabId=Number(location.hash.slice(1))", "sideRef=location.hash.startsWith('#tab=')?new URLSearchParams(location.hash.slice(1)):null,tabId=Number(sideRef?sideRef.get('tab'):location.hash.slice(1))")
overlay('current.js','const v=await inPost(()=>globalThis.RMCurrent?.open()||null);', "let v;if(sideRef){doc=sideRef.get('doc');const path=sideRef.get('path');if(!doc||!path||!/^\\/[A-Za-z0-9_]+\\/status\\/\\d+\\/?$/.test(path))throw Error();v=await inPost(p=>location.origin==='https://x.com'&&location.pathname===p?globalThis.RMCurrent?.open()||null:null,[path]);if(v?.documentId!==doc)throw Error();}else{v=await inPost(()=>globalThis.RMCurrent?.open()||null);}")
overlay('panel.js','}},valid,canReturn(k)',"}},valid,sideRows(){const b=batches[idx];if(!returned||!b||!guard.current()||!h.isConnected||input.value!==b.text||cards.querySelectorAll('.rm-card').length!==3)return null;return b.rows.map(r=>[r[0],r[1],r[2]||'']);},canReturn(k)")
f['workspace.js']=(here/'side-results.js').read_bytes()+b'\n'+f['workspace.js']
# C1: static advanced-capability explainer; adds a route only, never storage, network or account.
overlay('contract.js',"const routes=new Set(['home','guide','settings','privacy','appearance','tone']);","const routes=new Set(['home','guide','settings','privacy','appearance','tone','advanced']);")
overlay('contract.js',"home:['guide','settings'],","home:['guide','settings','advanced'],advanced:[],")
overlay('workspace.js',"tone:'回复语气'}","tone:'回复语气',advanced:'高级'}")
overlay('workspace.js',"for(const r of ['settings','guide'])","for(const r of ['settings','guide','advanced'])")
overlay('workspace.js',"else if(route==='guide'){renderGuide()}","else if(route==='advanced'){rmRenderAdvanced()}else if(route==='guide'){renderGuide()}")
f['workspace.js']=(here/'advanced.js').read_bytes()+b'\n'+f['workspace.js']
overlay('workspace.js',"['appearance','显示方式','appearance 布局 外观 卡片 列表']];","['appearance','显示方式','appearance 布局 外观 卡片 列表'],['advanced','高级','advanced 高级 能力 功能 截图 语音 改稿 同步 提醒']];")
overlay('panel.html','</style>','.adv-card{border:1px solid var(--rm-line);border-radius:12px;margin:8px 0;overflow:hidden}.adv-card h3{margin:0;font-size:1rem}.adv-card h3 button{width:100%;text-align:left;border:0;border-radius:0;padding:12px 14px}.adv-body{padding:0 14px 10px}.adv-body p{margin:6px 0;color:var(--rm-muted)}</style>')
# Local CSS only: preserve DOM order, consent state, and every handler.
import re
f['surfaces.css']=(here/'surfaces.css').read_bytes()
for scope in ('popup','current','library'):
 name=scope+'.html';text=f[name].decode();tag=re.findall(r'<body style="[^"]+">',text);assert len(tag)==1
 before='<link rel="stylesheet" href="surfaces.css">'
 if 'name="viewport"' not in text:before='<meta name="viewport" content="width=device-width,initial-scale=1">'+before
 overlay(name,tag[0],before+'<body class="'+scope+'">')
# UI2: Move focus without changing the exact page URL used by library authorization.
for title in ('全部记录','仍在收藏','仅在历史'):
 pair='<dt>'+title+'</dt><dd></dd>';overlay('library.html',pair,'<div>'+pair+'</div>')
overlay('library.html','<div role="tablist"','<button type="button" id="jump-results" class="rm-jump">跳到记录列表</button><div role="tablist"')
overlay('library.html','<main id="rows">','<h2 tabindex="-1" id="lib-result-title">记录列表</h2><button type="button" id="jump-filter" class="rm-jump">返回筛选</button><main id="rows">')
f['library.js']+=b"\nfor (const [from,to] of [['jump-results','lib-result-title'],['jump-filter','filter']]) document.getElementById(from).addEventListener('click',()=>document.getElementById(to).focus());\n"
overlay('panel.html','</style>','#side-bilingual[aria-pressed=true],#side-english[aria-pressed=true]{font-weight:700;text-decoration:underline}.rm-side-translation[hidden]{display:none!important}</style>')
overlay('contract.js',"'tone','advanced']);","'tone','advanced','version']);")
overlay('contract.js','advanced:[]',"advanced:['version'],version:[]")
overlay('contract.js',"settings:['privacy','appearance','tone']","settings:['privacy','appearance','tone','version']")
overlay('contract.js',"['tone','语气 回复 自然 专业']];","['tone','语气 回复 自然 专业'],['version','版本 信息 关于 构建 about build']];")
overlay('workspace.js',"advanced:'高级'}","advanced:'高级',version:'版本信息'}")
overlay('workspace.js',"el('p','版本信息页在开发预览中尚未提供；想要的功能请直接告诉维护者。');","btn('adv-version','查看版本信息',()=>visit('version','adv-version')); ")
overlay('workspace.js',"else if(route==='advanced'){rmRenderAdvanced()}","else if(route==='version'){const m=chrome.runtime.getManifest();line('以下信息来自当前安装的扩展。');for(const [label,value] of [['名称',m.name],['版本号',m.version],['构建标识',m.version_name||m.version]]){el('h2',label);el('p',value);}line('这是开发预览。这里不检查商店更新，也不提交反馈。');}else if(route==='advanced'){rmRenderAdvanced()}")
overlay('workspace.js',"['advanced','高级','advanced 高级 能力 功能 截图 语音 改稿 同步 提醒']];","['advanced','高级','advanced 高级 能力 功能 截图 语音 改稿 同步 提醒'],['version','版本信息','version 关于 about build 构建']];")
for n in ('crop.html','crop.js'):f[n]=(here/n).read_bytes()
overlay('popup.html','<button id="workspace"','<button type="button" id="local-crop">本地图片框选</button><button id="workspace"')
f['entry.js']+=b"\ndocument.getElementById('local-crop').onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL('crop.html')});"
overlay('contract.js',"'advanced','version']);","'advanced','version','data']);")
overlay('contract.js',"home:['guide','settings','advanced'],","home:['guide','settings','advanced','data'],data:[],")
overlay('workspace.js',"version:'版本信息'}","version:'版本信息',data:'数据'}")
overlay('workspace.js',"for(const r of ['settings','guide','advanced'])","for(const r of ['settings','guide','advanced','data'])")
overlay('workspace.js',"else if(route==='version'){","else if(route==='data'){rmRenderLocalData()}else if(route==='version'){")
f['workspace.js']+=b'\n'+(here/'data-panel.js').read_bytes()
overlay('contract.js',"'advanced','version','data']);","'advanced','version','data','notices']);")
overlay('contract.js',"'advanced','data'],data:[],","'advanced','data','notices'],notices:[],data:[],")
overlay('workspace.js',"version:'版本信息',data:'数据'}","version:'版本信息',data:'数据',notices:'通知中心'}")
overlay('workspace.js',"if(route==='home'){rmMountReview();","if(route==='home'){rmNoticeHome();rmMountReview();")
overlay('workspace.js',"else if(route==='data'){","else if(route==='notices'){rmNoticeCenter()}else if(route==='data'){")
f['workspace.js']+=b'\n'+(here/'notices.js').read_bytes()
overlay('contract.js',"notices:[],data:[]","notices:['data'],data:[]")
overlay('workspace.js',"const rmQuickItems=[['guide'","const rmQuickItems=[['data','数据','本机数据 记录条数 统计 data counts'],['notices','通知中心','通知 未读 功能说明 notices'],['guide'")
overlay('panel.html','<script src="workspace.js">','<script src="logic.js"></script><script src="workspace.js">')
# The content script remains the sender of a normal, source-checked local-library request.
overlay('panel.js','},canReturn(k){',"},async sideStar(url,prior,i){const rows=globalThis.RMCurrent?.sideRows?.();if(demo||location.href!==url||!rows||!Number.isInteger(i)||i<0||i>=3||rows[i][2]||JSON.stringify(rows)!==JSON.stringify(prior))return 'STALE';try{const [en,zh]=rows[i];const r=await L.localLibrary('star','x:'+targetId,{value:true,en,zh});return r?.star===true?'OK':r?.error==='DISABLED'?'DISABLED':'UNKNOWN';}catch{return 'UNKNOWN';}},canReturn(k){")
# B18: never treat stored source text as a URL. Only link an exact X post ID.
overlay('library.js',"item.append(label);for(const text", "item.append(label);const sourceMatch=typeof v.source==='string'&&/^x:([1-9][0-9]{0,19})$/.exec(v.source);if(sourceMatch&&sourceMatch[0]===v.source){const a=document.createElement('a');a.className='rm-source-link';a.href='https://x.com/i/web/status/'+sourceMatch[1];a.target='_blank';a.rel='noopener noreferrer';a.referrerPolicy='no-referrer';a.textContent='打开 X 原帖 '+sourceMatch[1]+'（新标签页）';item.append(a);}for(const text")
# B19: share the exact local source predicate between visible rows and list exports.
overlay('library-export.js',"(!q||norm(v.en).includes(q)||norm(v.zh).includes(q))", "(q.startsWith('x:')?(/^x:[1-9][0-9]{0,19}$/.test(q)&&v.source===q):(!q||norm(v.en).includes(q)||norm(v.zh).includes(q)))")
overlay('library.js',"item.append(a);}for(const text", "item.append(a);const focusSource=document.createElement('button');focusSource.type='button';focusSource.className='rm-same-post';focusSource.textContent='只看同帖';focusSource.onclick=e=>{if(!e.isTrusted)return;by('filter').value='x:'+sourceMatch[1];by('filter').oninput();by('filter').focus();};item.append(focusSource);}for(const text")
overlay('library.html','输入英文或中文','英文、中文或 x:帖子编号')
f['library.js']+=b'\n'+(here/'source-paste.js').read_bytes()
overlay('library.html','筛选只影响列表和导出，不删除记录。','可在空筛选框（或全选原筛选词）粘贴 X 原帖链接，仅按帖子编号查本机记录，不访问链接。筛选只影响列表和导出，不删除记录。')
overlay('library-core.js',"if(admin&&op==='view')","if(admin&&op==='group-dissolve')return rmDissolveGroup(s,req);if(admin&&op==='view')")
overlay('library.html','<ul id="groupRows">','<button type="button" id="groupDissolve" disabled>解散此夹（保留记录）</button><ul id="groupRows">')
overlay('library.js',"by('groupExport').disabled=!box.value;","by('groupDissolve').disabled=!box.value||!by('enable').checked;by('groupExport').disabled=!box.value;")
overlay('library-core.js',"if(admin&&op==='group-dissolve')", "if(admin&&op==='undo'&&s.undoGate?.op==='group-dissolve')return rmUndoDissolve(s,req);if(admin&&op==='group-dissolve')")
overlay('contract.js','跟随系统 theme','跟随系统 theme 密度 紧凑 标准 宽松 主题色 强调色 阅读字号 字体大小 动画 动效 减少动态')
overlay('workspace.js','appearance 布局 外观 卡片 列表','appearance 布局 外观 卡片 列表 密度 紧凑 标准 宽松 主题色 强调色 阅读字号 字体大小 动画 动效 减少动态')
overlay('contract.js',"['tone','语气 回复 自然 专业']","['tone','默认 回复 风格 语气 自然 赞同 提问 幽默 专业']")
overlay('workspace.js',"['tone','回复语气','tone 默认 回复 风格']","['tone','回复语气','tone 默认 回复 风格 语气 自然 赞同 提问 幽默 专业']")
overlay('contract.js',"['appearance','外观 布局 列表 卡片 主题 配色 浅色 深色 跟随系统 theme 密度 紧凑 标准 宽松 主题色 强调色 阅读字号 字体大小 动画 动效 减少动态']","['appearance','外观 显示方式 布局 卡片 列表 主题 配色 浅色 深色 跟随系统 theme 密度 紧凑 标准 宽松 主题色 强调色 阅读字号 字体大小 动画 动效 减少动态']")
overlay('workspace.js',"['appearance','显示方式','appearance 布局 外观 卡片 列表 密度 紧凑 标准 宽松 主题色 强调色 阅读字号 字体大小 动画 动效 减少动态']","['appearance','显示方式','appearance 外观 显示方式 布局 卡片 列表 主题 配色 浅色 深色 跟随系统 theme 密度 紧凑 标准 宽松 主题色 强调色 阅读字号 字体大小 动画 动效 减少动态']")
overlay('contract.js',"['privacy','隐私 数据 本机 收藏 清除']","['privacy','隐私 数据 本机 收藏 清除 权限 服务商 模型']")
overlay('workspace.js',"['privacy','隐私与本机数据','privacy 收藏 数据 权限 服务商 模型']","['privacy','隐私与本机数据','privacy 隐私 数据 本机 收藏 清除 权限 服务商 模型']")
overlay('contract.js',"notices:['data'],data:[]","notices:['data'],data:['privacy']")
overlay('contract.js','privacy:[],appearance:[]',"privacy:['data'],appearance:[]")
overlay('workspace.js',"rmMountAccess();btn('library'","btn('privacy-data','查看本机数据页',()=>stack.at(-2)?.route==='data'?pop():visit('data','privacy-data'));rmMountAccess();btn('library'")
overlay('workspace.js',"btn('data-library','管理本机记录'","btn('data-privacy','查看隐私与保存说明',()=>stack.at(-2)?.route==='privacy'?pop():visit('privacy','data-privacy'));btn('data-library','管理本机记录'")
overlay('panel.html','</style>','#notice-unread-badge{display:inline-block;margin-inline-start:.4em;padding:0 .5em;border-radius:999px;background:#9f1239;color:#fff;font-weight:700;font-variant-numeric:tabular-nums}@media(forced-colors:active){#notice-unread-badge{border:1px solid ButtonText}}</style>')
overlay('panel.html','</style>','.notice-unread-dot{display:inline-block;inline-size:.5em;block-size:.5em;border-radius:50%;background:#9f1239;margin-inline-start:.45em;vertical-align:middle}@media(forced-colors:active){.notice-unread-dot{border:1px solid CanvasText}}</style>')
overlay('workspace.js',"el('p','当前版本：未提供，没有入口。',panel);","if(i===0){el('p','AI 截图分析未提供。本地裁图只处理你选入的 PNG，不截图、不识别、不上传。',panel);btn('adv-local-crop','打开本地 PNG 裁图页',()=>chrome.tabs.create({url:chrome.runtime.getURL('crop.html')}),panel);}else el('p','当前版本：未提供，没有入口。',panel);")
overlay('workspace.js',"if(id==='data')btn('notice-data'","if(id==='crop')btn('notice-local-crop','打开本地 PNG 裁图页',()=>chrome.tabs.create({url:chrome.runtime.getURL('crop.html')}),card);if(id==='data')btn('notice-data'")
overlay('crop.html','</fieldset><button id="clear"','<button type="button" id="reset-selection" disabled>清除选区，保留原图</button></fieldset><button id="clear"')
overlay('crop.js',"['clear','fields','preview']","['clear','fields','preview','reset-selection']")
overlay('crop.js',"$('preview').disabled=!r;","$('reset-selection').disabled=!ids.some(k=>$(k).value!=='');$('preview').disabled=!r;")
overlay('crop.js',"$('clear').onclick=","$('reset-selection').onclick=()=>{if($('fields').disabled)return;drag=null;for(const k of ids)$(k).value='';update();$('status').textContent='选区与预览已清除，原图已保留。';$('x').focus();};$('clear').onclick=")
overlay('crop.html','<button type="button" id="reset-selection"','<button type="button" id="select-full">选取整张图</button><button type="button" id="reset-selection"')
overlay('crop.js',"$('reset-selection').onclick=","$('select-full').onclick=()=>{if($('fields').disabled||!src.width||!src.height)return;drag=null;[0,0,src.width,src.height].forEach((v,i)=>$(ids[i]).value=v);update();$('preview').focus();};$('reset-selection').onclick=")
overlay('crop.html','<div id="coords">','<p id="bounds" hidden></p><div id="coords">')
overlay('crop.html','id="x" type="number"','id="x" aria-describedby="bounds" type="number"')
overlay('crop.html','id="y" type="number"','id="y" aria-describedby="bounds" type="number"')
overlay('crop.html','id="w" type="number"','id="w" aria-describedby="bounds" type="number"')
overlay('crop.html','id="h" type="number"','id="h" aria-describedby="bounds" type="number"')
overlay('crop.js',"for(const k of ids)$(k).value='';for(const k of ['view'","for(const k of ids){$(k).value='';$(k).removeAttribute('aria-invalid');} $('bounds').hidden=true;$('bounds').textContent='';for(const k of ['view'")
overlay('crop.js',"$('view').hidden=false;$('fields')","$('bounds').textContent=`原图 ${w} × ${h} 像素。左、上从 0 开始；宽、高至少为 1，选区不能超出原图。`;$('bounds').hidden=false;$('view').hidden=false;$('fields')")
overlay('crop.js','const r=rect();out.width',"const r=rect();const [x,y,w,h]=ids.map(k=>$(k).valueAsNumber);for(const [i,ok] of [Number.isSafeInteger(x)&&x>=0&&x<src.width,Number.isSafeInteger(y)&&y>=0&&y<src.height,Number.isSafeInteger(w)&&w>0&&w<=src.width&&!(x>=0&&x<src.width&&x+w>src.width),Number.isSafeInteger(h)&&h>0&&h<=src.height&&!(y>=0&&y<src.height&&y+h>src.height)].entries()){const e=$(ids[i]);if(e.validity.badInput||(e.value!==''&&!ok))e.setAttribute('aria-invalid','true');else e.removeAttribute('aria-invalid');}out.width")
overlay('crop.html','<h2>选区预览</h2>','<h2>选区预览</h2><p id="preview-rect"></p>')
overlay('crop.html','aria-describedby="copy-note"','aria-describedby="preview-rect copy-note"')
overlay('crop.html','aria-describedby="save-note"','aria-describedby="preview-rect save-note"')
overlay('crop.js','function wipe(text){revision++;',"function wipe(text){$('preview-rect').textContent='';revision++;")
overlay('crop.js','function update(){revision++;',"function update(){$('preview-rect').textContent='';revision++;")
overlay('crop.js',"$('result').hidden=false;$('status').textContent='只预览","$('preview-rect').textContent=`预览范围：左 ${r[0]}、上 ${r[1]}；宽 ${r[2]} × 高 ${r[3]} 像素。`;$('result').hidden=false;$('status').textContent='只预览")
overlay('crop.js',"$('clear').onclick=()=>wipe('已清除。');document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.isComposing)wipe('已取消并清除。');});","function clearHere(text){wipe(text);if(!$('file').disabled)$('file').focus();}$('clear').onclick=()=>clearHere('已清除。');document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!e.repeat&&!e.isComposing&&e.keyCode!==229){e.preventDefault();clearHere('已取消并清除。');}});")
overlay('crop.html','切换标签页会清除原图、选区和预览。','切换标签页会清除原图、选区和预览。已载入图片时按 Esc 也会清除；只想重新框选，请用“清除选区，保留原图”。')
overlay('crop.html','最多 8 MiB、800 万像素','最多 8 MiB、800 万像素，单边不超过 8192 像素')
overlay('crop.js','if(!f||f.size>8388608)throw Error();',"if(!f)throw Error();if(f.size>8388608){wipe('无法读取：文件超过 8 MiB，请缩小后重新选择。');return;}")
overlay('crop.js','if(!w||!h||w*h>8000000||Math.max(w,h)>8192)throw Error();',"if(!w||!h)throw Error();if(Math.max(w,h)>8192||w*h>8000000){if(k===epoch)wipe('无法读取：单边最多 8192 像素，总计最多 800 万像素。请缩小后重新选择。');return;}")
overlay('crop.js','无法读取：请选择尺寸和大小符合要求的 PNG。','无法读取：请选择有效的 PNG 图片。')
overlay('crop.html','不会主动读取剪贴板。','不会主动读取剪贴板。在此框粘贴不支持的内容会清除当前图片和预览，避免误用旧图。')
overlay('crop.js',"$('status').textContent='未载入：请只粘贴一张 PNG 截图。';return;","wipe('未载入：请只粘贴一张 PNG 截图。当前图片和预览已清除。');return;")
overlay('crop.js','if(f)loadLocal(f);',"if(f)loadLocal(f);else wipe('未载入：无法读取粘贴的 PNG。当前图片和预览已清除。');")
overlay('crop.js','if(!confirm(`只下载预览中的 ${out.width} × ${out.height} 像素？文件会留在设备上。`))','const area=rect();if(!area||area[2]!==out.width||area[3]!==out.height)return;if(!confirm(`只下载已预览的选区：左 ${area[0]}、上 ${area[1]}，${area[2]} × ${area[3]} 像素？文件会留在设备上。`))')
overlay('crop.html','只下载当前预览；','下载前请核对确认框中的左、上坐标和宽高。只下载当前预览；')
overlay('crop.js',"a.download='ReplyMate-crop.png';",'const filename=`ReplyMate-crop-x${area[0]}-y${area[1]}-${area[2]}x${area[3]}.png`;a.download=filename;')
overlay('crop.js',"'已交给浏览器下载选区 PNG。'",'`已交给浏览器下载选区 PNG：${filename}。`')
overlay('crop.html','只下载当前预览；','建议文件名使用选区坐标和尺寸，不含原图名称。只下载当前预览；')
overlay('crop.js','let epoch=0,drag=null,revision=0;','let epoch=0,drag=null,revision=0,previewArea=null;')
overlay('crop.js','function wipe(text){','function wipe(text){previewArea=null;')
overlay('crop.js','function update(){','function update(){previewArea=null;')
overlay('crop.js','revision++;save.disabled=copy.disabled=false;','previewArea=r.slice();revision++;save.disabled=copy.disabled=false;')
overlay('crop.js','copy.onclick=async e=>',"function exportArea(){const now=rect();if(previewArea&&now&&now.every((v,i)=>v===previewArea[i])&&out.width===now[2]&&out.height===now[3])return previewArea.slice();update();$('status').textContent='选区与预览不一致，请重新预览。';return null;}copy.onclick=async e=>")
overlay('crop.js','copy.disabled=true;\n try{const blob','copy.disabled=true;if(!exportArea())return;\n try{const blob')
overlay('crop.js','const area=rect();if(!area||area[2]!==out.width||area[3]!==out.height)return;','const area=exportArea();if(!area)return;')
overlay('crop.html','只复制上方预览。','只复制上方预览；坐标不一致时须重新预览。')
overlay('crop.js','await navigator.clipboard.write([new ClipboardItem','if(!exportArea())return;await navigator.clipboard.write([new ClipboardItem')
overlay('crop.js','const url=URL.createObjectURL(blob),a=','if(!exportArea())return;const url=URL.createObjectURL(blob),a=')
overlay('crop.html','坐标不一致时须重新预览。','坐标不一致时须重新预览；生成 PNG 期间若选区变化，本次导出也会停止。')
overlay('crop.js','copy.disabled=true;if(!exportArea())return;',"save.disabled=copy.disabled=true;if(!exportArea())return;$('status').textContent='正在准备复制选区 PNG…';")
overlay('crop.js','if(live())copy.disabled=false;','if(live())save.disabled=copy.disabled=false;')
overlay('crop.js',';save.disabled=true;\n try{const area=exportArea()',';copy.disabled=save.disabled=true;\n try{const area=exportArea()')
overlay('crop.js',"$('status').textContent='已取消下载。';return;}\n const blob=","$('status').textContent='已取消下载。';return;}if(!live())return;$('status').textContent='正在准备下载选区 PNG…';\n const blob=")
overlay('crop.js','if(live())save.disabled=false;','if(live())copy.disabled=save.disabled=false;')
overlay('crop.html','只下载当前预览；','同一预览正在导出时，复制和下载按钮暂不可用。只下载当前预览；')
overlay('crop.html','<label>选择 PNG','<section><h2>截取标签页</h2><p>点击后由浏览器询问，手动选择要截取的 X 标签页。画面可能包含用户名或私密信息；只在本机取一帧，不录音、不识别、不发给模型。请先核对画面，关闭或切离本页会清除。浏览器不支持时仍可导入 PNG。</p><button disabled type="button" id="tab-shot">选择标签页并截取一帧</button></section><label>选择 PNG')
overlay('crop.js','function wipe(text){','let stopShot=null;function wipe(text){stopShot?.();')
overlay('crop.js',"$('file').onchange=","// Local one-frame tab capture. A chosen tab is not a verified X post.\nconst shot=$('tab-shot');let pendingShot=false;\nshot.disabled=typeof navigator.mediaDevices?.getDisplayMedia!=='function'||typeof ImageCapture!=='function';\nshot.onclick=async e=>{\n if(!e.isTrusted||pendingShot||shot.disabled||!own||document.hidden||!document.hasFocus())return;\n wipe('请在浏览器中选择要截取的标签页。');const k=epoch;pendingShot=true;shot.disabled=true;\n let stream,bitmap,timer,expired=false;\n const stop=()=>{for(const t of stream?.getTracks()||[])t.stop();};stopShot=stop;\n try{\n  const options={audio:false,video:{displaySurface:'browser'},selfBrowserSurface:'exclude',monitorTypeSurfaces:'exclude',surfaceSwitching:'exclude'};\n  if(typeof CaptureController==='function'){const ctl=new CaptureController();ctl.setFocusBehavior('no-focus-change');options.controller=ctl;}\n  stream=await navigator.mediaDevices.getDisplayMedia(options);\n  const tracks=stream.getVideoTracks();if(k!==epoch)return;\n  if(tracks.length!==1||stream.getTracks().length!==1||tracks[0].getSettings().displaySurface!=='browser'){wipe('未截图：只接受单个浏览器标签页，不接受窗口或整屏。');return;}\n  if(!await stillActive(k)||k!==epoch)return;\n  const frame=new ImageCapture(tracks[0]).grabFrame().then(b=>{if(expired||k!==epoch){b.close();throw Error();}return b;});\n  bitmap=await Promise.race([frame,new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;stop();reject(Error());},3000);})]);\n  stop();clearTimeout(timer);if(k!==epoch||!await stillActive(k)||k!==epoch)return;\n  const w=bitmap.width,h=bitmap.height;if(!w||!h||Math.max(w,h)>8192||w*h>8000000){wipe('未载入截图：画面尺寸超出本地裁图上限。');return;}\n  src.width=w;src.height=h;src.getContext('2d').drawImage(bitmap,0,0);\n  $('bounds').textContent=`原图 ${w} × ${h} 像素。左、上从 0 开始；宽、高至少为 1，选区不能超出原图。`;$('bounds').hidden=false;$('view').hidden=false;$('fields').disabled=$('clear').disabled=false;$('status').textContent='已截取一帧并停止共享。请核对画面后框选；未发送。';\n }catch(err){if(k===epoch)wipe(err?.name==='NotAllowedError'?'未截图：选择已取消或权限未允许。':'未能读取标签页画面，未重试。');}\n finally{expired=true;clearTimeout(timer);stop();bitmap?.close();if(stopShot===stop)stopShot=null;pendingShot=false;shot.disabled=false;}\n};\n$('file').onchange=")
overlay('workspace.js','本地裁图只处理你选入的 PNG，不截图、不识别、不上传。','本地裁图支持导入 PNG 或经你选择截取一个标签页，不识别、不上传。')
overlay('crop.html','<p id="save-note">','<section aria-label="选区文字识别"><button type="button" id="ocr-run" disabled>识别预览中的文字</button><p role="status" id="ocr-status"></p><label id="ocr-edit" hidden>核对识别文字（不发送）<textarea id="ocr-review" maxlength="12000" autocomplete="off" spellcheck="false"></textarea></label></section><p id="save-note">')
overlay('crop.js','function wipe(text){','function wipe(text){resetOcr();')
overlay('crop.js','function update(){','function update(){resetOcr();')
overlay('crop.js',"$('result').hidden=false;$('status').textContent='只预览","$('result').hidden=false;resetOcr(true);$('status').textContent='只预览")
overlay('crop.js',"$('select-full').onclick=","const scan=$('ocr-run'),review=$('ocr-review'),ocrStatus=$('ocr-status');let ocrTicket=0;\nfunction resetOcr(ready=false){ocrTicket++;review.value='';$('ocr-edit').hidden=true;scan.disabled=!ready||typeof window.TextDetector!=='function';ocrStatus.textContent=ready?(scan.disabled?'此浏览器未提供文字识别；图片不会上传。':'可以识别当前预览。请核对结果，不会发送。'):'';}\nscan.onclick=async e=>{if(!e.isTrusted||scan.disabled||$('result').hidden||!exportArea())return;const ticket=++ocrTicket,rev=revision;const current=()=>ticket===ocrTicket&&rev===revision&&!document.hidden&&!$('result').hidden;scan.disabled=true;review.value='';$('ocr-edit').hidden=true;ocrStatus.textContent='正在识别预览选区…';let timeout;try{const detector=new TextDetector();const rows=await Promise.race([detector.detect(out),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error()),10000);})]);if(!current()||!exportArea())return;const text=(Array.isArray(rows)?rows:[]).map(x=>typeof x?.rawValue==='string'?x.rawValue.trim():'').filter(Boolean).join('\\n').slice(0,12000);if(!text){ocrStatus.textContent='没有可核对的识别文字。未发送。';return;}review.value=text;$('ocr-edit').hidden=false;ocrStatus.textContent='请对照图片修改识别文字。只在本页暂存，未发送。';}catch{if(current())ocrStatus.textContent='当前设备未能识别；未上传，也未自动重试。';}finally{clearTimeout(timeout);if(current())scan.disabled=typeof window.TextDetector!=='function';}};\n$('select-full').onclick=")
overlay('crop.html','不录音、不识别、不发给模型','不录音、不自动识别、不发给模型')
overlay('workspace.js','不识别、不上传。','不会自动识别或上传；本机文字识别需要另点按钮，且取决于浏览器支持。')
overlay('crop.html','<p role="status" id="ocr-status">','<button type="button" id="ocr-manual">对照选区手工录入</button><p role="status" id="ocr-status">')
overlay('crop.html','</textarea></label></section>','</textarea></label><button type="button" id="ocr-copy" hidden disabled>复制核对后的文字</button><small>复制会把核对框中文字放入系统剪贴板，离开页面不会撤销复制。不含图片，不自动发给模型。</small></section>')
overlay('crop.js','function resetOcr(ready=false){ocrTicket++;','function resetOcr(ready=false){ocrTicket++;copySeq++;copyText.hidden=copyText.disabled=true;')
overlay('crop.js',"scan.disabled=true;review.value='';","copySeq++;copyText.hidden=copyText.disabled=true;scan.disabled=true;review.value='';")
overlay('crop.js',"review.value=text;$('ocr-edit').hidden=false;","review.value=text;$('ocr-edit').hidden=false;refreshTextCopy();")
overlay('crop.js',"$('select-full').onclick=","const manual=$('ocr-manual'),copyText=$('ocr-copy');let copySeq=0;\nfunction refreshTextCopy(){copyText.disabled=$('ocr-edit').hidden||!review.value.trim();copyText.hidden=$('ocr-edit').hidden;}\nreview.oninput=()=>{copySeq++;refreshTextCopy();};manual.onclick=e=>{if(!e.isTrusted||$('result').hidden||!exportArea())return;ocrTicket++;copySeq++;scan.disabled=typeof window.TextDetector!=='function';$('ocr-edit').hidden=false;ocrStatus.textContent='请对照当前选区录入或修改文字；不会发送。';refreshTextCopy();review.focus();};\ncopyText.onclick=async e=>{if(!e.isTrusted||copyText.disabled||$('ocr-edit').hidden||!document.hasFocus()||!exportArea())return;const text=review.value;if(!text.trim()||text.length>12000)return;const seq=++copySeq,ticket=ocrTicket,rev=revision;const live=()=>seq===copySeq&&ticket===ocrTicket&&rev===revision&&!document.hidden&&!$('ocr-edit').hidden&&review.value===text;copyText.disabled=true;try{await navigator.clipboard.writeText(text);if(live())ocrStatus.textContent='已复制当前核对框中的文字，未发送。';}catch{if(live())ocrStatus.textContent='无法确认复制。可手动选择文字；不会重试或发送。';}finally{if(live())refreshTextCopy();}};\n$('select-full').onclick=")
# OCR3: pin distribution bytes and apply only the OCR2 -> OCR3 source changes.
assert hashlib.sha256(f['crop.html']).hexdigest()=='ec4f494c48dd8f10276b69f86b900bc31b94288ba91a37073cd686e812e39fcc'
overlay('crop.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; connect-src \'none\'; form-action \'none\'; base-uri \'none\'"><title>本地图片框选 · ReplyMate</title><link rel="stylesheet" href="surfaces.css"><style>#view{position:relative;display:inline-block;max-width:100%;line-height:0}canvas{max-width:100%;height:auto}#src{touch-action:none;cursor:crosshair}#box{position:absolute;pointer-events:none;box-shadow:inset 0 0 0 2px #257bdc;background:#56a8ff33}#coords{display:flex;flex-wrap:wrap;gap:.5rem}#coords input{width:5em;display:block}</style><body><h1>本地图片框选</h1><p>选择 PNG 文件，或将焦点移到粘贴框并按 Ctrl+V 粘贴一张 PNG 截图，再拖出选区或输入像素坐标。图片不上传，不会发给模型，也不会自动保存。切换标签页会清除原图、选区和预览。已载入图片时按 Esc 也会清除；只想重新框选，请用“清除选区，保留原图”。</p><section><h2>截取标签页</h2><p>点击后由浏览器询问，手动选择要截取的 X 标签页。画面可能包含用户名或私密信息；只在本机取一帧，不录音、不自动识别、不发给模型。请先核对画面，关闭或切离本页会清除。浏览器不支持时仍可导入 PNG。</p><button disabled type="button" id="tab-shot">选择标签页并截取一帧</button></section><label>选择 PNG（最多 8 MiB、800 万像素，单边不超过 8192 像素） <input type="file" id="file" accept="image/png"></label><p><label>粘贴截图 <input type="text" disabled id="paste" autocomplete="off" spellcheck="false" aria-describedby="paste-help" placeholder="点此，再按 Ctrl+V"></label></p><p id="paste-help">只接收单张 PNG，不接收文字或网址。不会主动读取剪贴板。在此框粘贴不支持的内容会清除当前图片和预览，避免误用旧图。</p><p id="status" role="status">尚未选择图片。</p><div id="view" hidden><canvas id="src" aria-label="原图，可拖动框选"></canvas><span id="box" hidden></span></div><fieldset disabled id="fields"><legend>选区（像素）</legend><p id="bounds" hidden></p><div id="coords"><label>左 <input id="x" aria-describedby="bounds" type="number" min="0"></label><label>上 <input id="y" aria-describedby="bounds" type="number" min="0"></label><label>宽 <input id="w" aria-describedby="bounds" type="number" min="1"></label><label>高 <input id="h" aria-describedby="bounds" type="number" min="1"></label></div><button id="preview" disabled>预览所选区域</button><button type="button" id="select-full">选取整张图</button><button type="button" id="reset-selection" disabled>清除选区，保留原图</button></fieldset><button id="clear" disabled>清除图片和选区</button><section id="result" hidden><h2>选区预览</h2><p id="preview-rect"></p><canvas id="out" aria-label="仅选区像素"></canvas><p id="copy-note">只复制上方预览；坐标不一致时须重新预览；生成 PNG 期间若选区变化，本次导出也会停止。系统剪贴板会保留副本，切页清除不会撤销已复制的内容。</p><button type="button" id="copy-piece" aria-describedby="preview-rect copy-note" disabled>复制选区 PNG</button><button id="save-piece" type="button" aria-describedby="preview-rect save-note" disabled>下载选区 PNG</button><section aria-label="选区文字识别"><button type="button" id="ocr-run" disabled>识别预览中的文字</button><button type="button" id="ocr-manual">对照选区手工录入</button><p role="status" id="ocr-status"></p><label id="ocr-edit" hidden>核对识别文字（不发送）<textarea id="ocr-review" maxlength="12000" autocomplete="off" spellcheck="false"></textarea></label><button type="button" id="ocr-copy" hidden disabled>复制核对后的文字</button><small>复制会把核对框中文字放入系统剪贴板，离开页面不会撤销复制。不含图片，不自动发给模型。</small></section><p id="save-note">下载前请核对确认框中的左、上坐标和宽高。建议文件名使用选区坐标和尺寸，不含原图名称。同一预览正在导出时，复制和下载按钮暂不可用。只下载当前预览；切换标签或清除本页不会删除你已下载的文件。</p></section><script src="crop.js"></script></body></html>\n','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\' \'wasm-unsafe-eval\'; worker-src \'self\'; style-src \'self\' \'unsafe-inline\'; connect-src \'none\'; form-action \'none\'; base-uri \'none\'"><title>本地图片框选 · ReplyMate</title><link rel="stylesheet" href="surfaces.css"><style>#view{position:relative;display:inline-block;max-width:100%;line-height:0}canvas{max-width:100%;height:auto}#src{touch-action:none;cursor:crosshair}#box{position:absolute;pointer-events:none;box-shadow:inset 0 0 0 2px #257bdc;background:#56a8ff33}#coords{display:flex;flex-wrap:wrap;gap:.5rem}#coords input{width:5em;display:block}</style><body><h1>本地图片框选</h1><p>选择 PNG 文件，或将焦点移到粘贴框并按 Ctrl+V 粘贴一张 PNG 截图，再拖出选区或输入像素坐标。图片不上传，不会发给模型，也不会自动保存。切换标签页会清除原图、选区和预览。已载入图片时按 Esc 也会清除；只想重新框选，请用“清除选区，保留原图”。</p><section><h2>截取标签页</h2><p>点击后由浏览器询问，手动选择要截取的 X 标签页。画面可能包含用户名或私密信息；只在本机取一帧，不录音、不自动识别、不发给模型。请先核对画面，关闭或切离本页会清除。浏览器不支持时仍可导入 PNG。</p><button disabled type="button" id="tab-shot">选择标签页并截取一帧</button></section><label>选择 PNG（最多 8 MiB、800 万像素，单边不超过 8192 像素） <input type="file" id="file" accept="image/png"></label><p><label>粘贴截图 <input type="text" disabled id="paste" autocomplete="off" spellcheck="false" aria-describedby="paste-help" placeholder="点此，再按 Ctrl+V"></label></p><p id="paste-help">只接收单张 PNG，不接收文字或网址。不会主动读取剪贴板。在此框粘贴不支持的内容会清除当前图片和预览，避免误用旧图。</p><p id="status" role="status">尚未选择图片。</p><div id="view" hidden><canvas id="src" aria-label="原图，可拖动框选"></canvas><span id="box" hidden></span></div><fieldset disabled id="fields"><legend>选区（像素）</legend><p id="bounds" hidden></p><div id="coords"><label>左 <input id="x" aria-describedby="bounds" type="number" min="0"></label><label>上 <input id="y" aria-describedby="bounds" type="number" min="0"></label><label>宽 <input id="w" aria-describedby="bounds" type="number" min="1"></label><label>高 <input id="h" aria-describedby="bounds" type="number" min="1"></label></div><button id="preview" disabled>预览所选区域</button><button type="button" id="select-full">选取整张图</button><button type="button" id="reset-selection" disabled>清除选区，保留原图</button></fieldset><button id="clear" disabled>清除图片和选区</button><section id="result" hidden><h2>选区预览</h2><p id="preview-rect"></p><canvas id="out" aria-label="仅选区像素"></canvas><p id="copy-note">只复制上方预览；坐标不一致时须重新预览；生成 PNG 期间若选区变化，本次导出也会停止。系统剪贴板会保留副本，切页清除不会撤销已复制的内容。</p><button type="button" id="copy-piece" aria-describedby="preview-rect copy-note" disabled>复制选区 PNG</button><button id="save-piece" type="button" aria-describedby="preview-rect save-note" disabled>下载选区 PNG</button><section aria-label="选区文字识别"><button type="button" id="ocr-run" disabled>使用内置中英 OCR 识别选区</button><button type="button" id="ocr-manual">对照选区手工录入</button><p role="status" id="ocr-status"></p><label id="ocr-edit" hidden>核对识别文字（不发送）<textarea id="ocr-review" maxlength="12000" autocomplete="off" spellcheck="false"></textarea></label><button type="button" id="ocr-copy" hidden disabled>复制核对后的文字</button><small>复制会把核对框中文字放入系统剪贴板，离开页面不会撤销复制。不含图片，不自动发给模型。</small></section><p id="save-note">下载前请核对确认框中的左、上坐标和宽高。建议文件名使用选区坐标和尺寸，不含原图名称。同一预览正在导出时，复制和下载按钮暂不可用。只下载当前预览；切换标签或清除本页不会删除你已下载的文件。</p></section><script src="crop.js"></script></body></html>\n')
assert hashlib.sha256(f['crop.js']).hexdigest()=='da018aac2f7f47a65fe726b9880d9891781d8f71bb943a451fef1d076327567e'
overlay('crop.js',"const scan=$('ocr-run'),review=$('ocr-review'),ocrStatus=$('ocr-status');let ocrTicket=0;\nfunction resetOcr(ready=false){ocrTicket++;copySeq++;copyText.hidden=copyText.disabled=true;review.value='';$('ocr-edit').hidden=true;scan.disabled=!ready||typeof window.TextDetector!=='function';ocrStatus.textContent=ready?(scan.disabled?'此浏览器未提供文字识别；图片不会上传。':'可以识别当前预览。请核对结果，不会发送。'):'';}\nscan.onclick=async e=>{if(!e.isTrusted||scan.disabled||$('result').hidden||!exportArea())return;const ticket=++ocrTicket,rev=revision;const current=()=>ticket===ocrTicket&&rev===revision&&!document.hidden&&!$('result').hidden;copySeq++;copyText.hidden=copyText.disabled=true;scan.disabled=true;review.value='';$('ocr-edit').hidden=true;ocrStatus.textContent='正在识别预览选区…';let timeout;try{const detector=new TextDetector();const rows=await Promise.race([detector.detect(out),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error()),10000);})]);if(!current()||!exportArea())return;const text=(Array.isArray(rows)?rows:[]).map(x=>typeof x?.rawValue==='string'?x.rawValue.trim():'').filter(Boolean).join('\\n').slice(0,12000);if(!text){ocrStatus.textContent='没有可核对的识别文字。未发送。';return;}review.value=text;$('ocr-edit').hidden=false;refreshTextCopy();ocrStatus.textContent='请对照图片修改识别文字。只在本页暂存，未发送。';}catch{if(current())ocrStatus.textContent='当前设备未能识别；未上传，也未自动重试。';}finally{clearTimeout(timeout);if(current())scan.disabled=typeof window.TextDetector!=='function';}};\n","const scan=$('ocr-run'),review=$('ocr-review'),ocrStatus=$('ocr-status');let ocrTicket=0,abortLocal=null;function stopLocal(){const f=abortLocal;abortLocal=null;if(f)f();}\nfunction resetOcr(ready=false){ocrTicket++;stopLocal();copySeq++;copyText.hidden=copyText.disabled=true;review.value='';$('ocr-edit').hidden=true;scan.disabled=!ready;ocrStatus.textContent=ready?'可用内置中英 OCR 识别当前预览；文字请自行核对，不会发送。':'';}\nscan.onclick=async e=>{if(!e.isTrusted||scan.disabled||$('result').hidden||!exportArea())return;const ticket=++ocrTicket,rev=revision;const current=()=>ticket===ocrTicket&&rev===revision&&!document.hidden&&!$('result').hidden;copySeq++;copyText.hidden=copyText.disabled=true;scan.disabled=true;review.value='';$('ocr-edit').hidden=true;ocrStatus.textContent='正在使用内置中英 OCR 识别选区…';let timeout;try{const val=await new Promise((resolve,reject)=>{const w=new Worker(chrome.runtime.getURL('ocr/local.js'));let done=false;const end=(fn,v)=>{if(done)return;done=true;clearTimeout(timer);w.terminate();if(abortLocal===cancel)abortLocal=null;fn(v)};const cancel=()=>end(reject,Error('cancel'));const timer=setTimeout(cancel,60000);abortLocal=cancel;w.onmessage=e=>typeof e.data?.text==='string'?end(resolve,e.data.text):cancel();w.onerror=cancel;out.toBlob(async blob=>{try{if(!blob||done||!current()||!exportArea())return cancel();const bytes=await blob.arrayBuffer();if(done||!current()||!exportArea())return cancel();w.postMessage(bytes,[bytes])}catch{cancel()}},'image/png')});const rows=[{rawValue:val}];if(!current()||!exportArea())return;const text=(Array.isArray(rows)?rows:[]).map(x=>typeof x?.rawValue==='string'?x.rawValue.trim():'').filter(Boolean).join('\\n').slice(0,12000);if(!text){ocrStatus.textContent='没有可核对的识别文字。未发送。';return;}review.value=text;$('ocr-edit').hidden=false;refreshTextCopy();ocrStatus.textContent='请对照图片修改识别文字。只在本页暂存，未发送。';}catch{if(current())ocrStatus.textContent='本地识别未完成，可手工录入；未上传，也未重试。';}finally{clearTimeout(timeout);if(current())scan.disabled=false;}};\n")
overlay('crop.js',"review.oninput=()=>{copySeq++;refreshTextCopy();};manual.onclick=e=>{if(!e.isTrusted||$('result').hidden||!exportArea())return;ocrTicket++;copySeq++;scan.disabled=typeof window.TextDetector!=='function';$('ocr-edit').hidden=false;ocrStatus.textContent='请对照当前选区录入或修改文字；不会发送。';refreshTextCopy();review.focus();};\n","review.oninput=()=>{copySeq++;refreshTextCopy();};manual.onclick=e=>{if(!e.isTrusted||$('result').hidden||!exportArea())return;ocrTicket++;stopLocal();copySeq++;scan.disabled=false;$('ocr-edit').hidden=false;ocrStatus.textContent='请对照当前选区录入或修改文字；不会发送。';refreshTextCopy();review.focus();};\n")
assert hashlib.sha256(f['manifest.json']).hexdigest()=='ea6c316e0e9f704687fc95a02077aff4b78d14d0e3acba6321bf3a10b620f77a'
overlay('manifest.json','  "name": "ReplyMate · v16 OCR2 开发预览",\n','  "name": "ReplyMate · v16 OCR3 开发预览",\n')
overlay('manifest.json','    "extension_pages": "script-src \'self\'; object-src \'none\'; connect-src https://discovery-api.intern-ai.org.cn https://apihub.agnes-ai.com"\n','    "extension_pages": "script-src \'self\' \'wasm-unsafe-eval\'; object-src \'none\'; connect-src https://discovery-api.intern-ai.org.cn https://apihub.agnes-ai.com"\n')
overlay('manifest.json','  "version_name": "0.1.105 v16 OCR2 dev",\n','  "version_name": "0.1.105 v16 OCR3 dev",\n')
assert hashlib.sha256(f['workspace.js']).hexdigest()=='974a8ddfc628f2e8de4b228a46fdd8964337700ce8ca3ddf4d92318f492d8bc0'
overlay('workspace.js',"   const panel=el('div','',card);panel.id='adv-panel-'+i;panel.className='adv-body';panel.hidden=true;panel.setAttribute('role','region');panel.setAttribute('aria-labelledby',b.id);el('p',copy,panel);if(i===0){el('p','AI 截图分析未提供。本地裁图支持导入 PNG 或经你选择截取一个标签页，不会自动识别或上传；本机文字识别需要另点按钮，且取决于浏览器支持。',panel);btn('adv-local-crop','打开本地 PNG 裁图页',()=>chrome.tabs.create({url:chrome.runtime.getURL('crop.html')}),panel);}else el('p','当前版本：未提供，没有入口。',panel);\n","   const panel=el('div','',card);panel.id='adv-panel-'+i;panel.className='adv-body';panel.hidden=true;panel.setAttribute('role','region');panel.setAttribute('aria-labelledby',b.id);el('p',copy,panel);if(i===0){el('p','AI 截图分析未提供。本地裁图支持导入 PNG 或经你选择截取一个标签页，不会自动识别或上传；内置中英文字识别需要另点按钮，不依赖浏览器原生识字。',panel);btn('adv-local-crop','打开本地 PNG 裁图页',()=>chrome.tabs.create({url:chrome.runtime.getURL('crop.html')}),panel);}else el('p','当前版本：未提供，没有入口。',panel);\n")
vendor=here/'ocr3-vendor.zip'
assert hashlib.sha256(vendor.read_bytes()).hexdigest()=='de61b8f9e4ed939a3f6b1329bc83fa05a9810c770cc2e2bc4e044dccc601c1a7'
with zipfile.ZipFile(vendor) as assets:
 assert sorted(assets.namelist())==['ocr/APACHE-2.0', 'ocr/CORE-LICENSE', 'ocr/DATA-LICENSE', 'ocr/core.js', 'ocr/languages.js']
 for name in assets.namelist(): f[name]=assets.read(name)
f['ocr/local.js']=(here/'ocr3-worker.js').read_bytes()
overlay('crop.html','<p id="save-note">','<section aria-label="AI 看图授权预检"><h3>AI 看图 · 本地授权演练</h3><p>本版不会调用模型。请先预览选区；演练不会保存授权。</p><label>拟接收方 <select id="vision-provider"><option value="atria">Atria-Dawn</option><option value="agnes">Agnes</option></select></label><button id="vision-prepare" type="button">核对拟发送选区</button><div id="vision-detail" hidden><canvas style="max-width:100%;height:auto" id="vision-proof" aria-label="拟发送 PNG 像素"></canvas><p id="vision-scope"></p><button type="button" id="vision-confirm" disabled>模拟确认一次（不发送）</button><button type="button" id="vision-cancel">取消</button></div><p id="vision-state" role="status"></p></section><p id="save-note">')
overlay('crop.js','let stopShot=null;',"const vs=$('vision-provider'),vp=$('vision-proof'),vc=$('vision-confirm'),vx=$('vision-cancel'),vm=$('vision-state'),vd=$('vision-detail');let vsn=0,pending=null;\nconst receivers=Object.freeze({atria:'Atria-Dawn · discovery-api.intern-ai.org.cn',agnes:'Agnes · apihub.agnes-ai.com'});\nfunction dropVision(message=''){vsn++;pending=null;vp.width=vp.height=0;vd.hidden=true;vc.disabled=true;vm.textContent=message;}\nvs.onchange=()=>dropVision('接收方已改变，请重新核对。');vx.onclick=()=>dropVision('已取消，未发送。');\n$('vision-prepare').onclick=async e=>{if(!e.isTrusted)return;dropVision();const r=exportArea();if(!r||$('result').hidden||!document.hasFocus()||!Object.hasOwn(receivers,vs.value))return;const ticket=vsn,rev=revision,ep=epoch,id=vs.value,area=r.slice();let img;try{const blob=await new Promise(ok=>out.toBlob(ok,'image/png'));if(!blob)throw Error();img=await createImageBitmap(blob);if(ticket!==vsn||rev!==revision||ep!==epoch||vs.value!==id||document.hidden||!exportArea())return;vp.width=img.width;vp.height=img.height;vp.getContext('2d').drawImage(img,0,0);pending={id,area,blob,rev,ep};$('vision-scope').textContent=`接收方：${receivers[id]}。仅此 PNG：左 ${area[0]}、上 ${area[1]}，${area[2]} × ${area[3]} 像素，${blob.size} 字节。无原图、OCR 文字、帖子或网址。`;vd.hidden=false;vc.disabled=false;vm.textContent='模拟授权待确认，尚未发送。';}catch{if(ticket===vsn)dropVision('无法准备选区，未发送。请重新预览。');}finally{img?.close();}};\nvc.onclick=e=>{if(!e.isTrusted||!pending)return;const t=pending,r=rect();if(document.hidden||!document.hasFocus()||$('result').hidden||revision!==t.rev||epoch!==t.ep||vs.value!==t.id||!r||!r.every((v,i)=>v===t.area[i])){dropVision('选区或接收方变化，需重新核对。');return;}dropVision(`已核对一次（本地演练），未发送给 ${receivers[t.id]}。再次操作须重新核对。`);};\nlet stopShot=null;")
overlay('crop.js','function wipe(text){resetOcr();','function wipe(text){dropVision();resetOcr();')
overlay('crop.js','function update(){resetOcr();','function update(){dropVision();resetOcr();')
overlay('crop.js','previewArea=r.slice();revision++;','dropVision();previewArea=r.slice();revision++;')
f['manifest.json']=json.dumps(dict(json.loads(f['manifest.json']),version_name='0.1.105 v16 OCR3 dev VISION1'),ensure_ascii=False,indent=2).encode()
with zipfile.ZipFile(sys.argv[1],'w') as z:
 for n,b in sorted(f.items()):z.writestr(zipfile.ZipInfo(n,(2026,1,1,0,0,0)),b,compress_type=zipfile.ZIP_DEFLATED)
h=hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest();print(h)
assert h=='447bf083ed200f950d6b114d303b68e435e0d3a42d6bf148f864c64c5983d54e'
