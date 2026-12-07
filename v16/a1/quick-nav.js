'use strict';
const rmQuickItems=[['guide','使用引导','guide 教程 入门'],['settings','设置','settings 搜索'],['privacy','隐私与本机数据','privacy 收藏 数据 权限 服务商 模型'],['tone','回复语气','tone 默认 回复 风格'],['appearance','显示方式','appearance 布局 外观 卡片 列表']];
function rmQuickFind(q){const norm=x=>String(x).normalize('NFKC').toLowerCase().trim(),tokens=norm(q).split(/\s+/).filter(Boolean);return rmQuickItems.filter(row=>tokens.every(t=>norm(row.join(' ')).includes(t)));}
function rmMountQuick(){const opener=document.getElementById('quick-open'),dlg=document.getElementById('quick-dialog'),input=document.getElementById('quick-query'),results=document.getElementById('quick-results'),status=document.getElementById('quick-status');let prior;
 function close(){dlg.close();(prior?.isConnected?prior:opener).focus();}
 function choose(id){if(!dlg.open||!rmQuickItems.some(row=>row[0]===id))return;close();if(stack.at(-1).route===id){document.getElementById('page-heading').focus();return;}if(id==='guide')guideIndex=0;stack=[...stack,{route:id,trigger:'quick-open'}];render('page-heading');}
 function list(){results.replaceChildren();const hits=rmQuickFind(input.value);status.textContent=hits.length?`${hits.length} 个可打开的页面`:'没有匹配页面。';for(const [id,title] of hits){const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=()=>choose(id);results.append(b);}}
 function open(){if(dlg.open)return;prior=document.activeElement;input.value='';list();dlg.showModal();input.focus();}opener.onclick=open;document.getElementById('quick-close').onclick=close;input.oninput=list;
 dlg.addEventListener('cancel',e=>{e.preventDefault();close()});window.addEventListener('keydown',e=>{if(!dlg.open){if(!e.isComposing&&e.keyCode!==229&&!e.altKey&&!e.shiftKey&&(e.ctrlKey!==e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open();}return;}
 if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();if(!e.isComposing&&e.keyCode!==229)close();return;}if(e.isComposing||e.keyCode===229||e.ctrlKey||e.metaKey||e.altKey)return;
 const buttons=[...results.querySelectorAll('button')],t=document.activeElement,i=buttons.indexOf(t);if(t!==input&&i<0)return;
 if(i>=0&&!e.shiftKey&&(e.key==='Home'||e.key==='End')){e.preventDefault();buttons[e.key==='Home'?0:buttons.length-1].focus();return;}if((e.key==='ArrowDown'||e.key==='ArrowUp')&&buttons.length){e.preventDefault();buttons[i===-1?(e.key==='ArrowDown'?0:buttons.length-1):(i+buttons.length+(e.key==='ArrowDown'?1:-1))%buttons.length].focus();}else if(e.key==='Enter'&&t===input){e.preventDefault();buttons[0]?.click();}},true);
}rmMountQuick();
