(() => {const status=p=>/^\/[^/]+\/status\/(\d+)\/?$/.exec(p)?.[1]||null;
// Classify only links attached to an owned timestamp; never use arbitrary body or quote links to select an article.
function classifyTime(href){try{const u=new URL(href);if(u.origin!=='https://x.com')return {kind:'origin',id:null};const m=/^\/(?:[A-Za-z0-9_]+|i\/web)\/status\/(\d+)(\/history)?\/?$/.exec(u.pathname);return m?{kind:m[2]?'history':'status',id:m[1]}:{kind:'other',id:null};}catch{return {kind:'other',id:null};}}
// Only the timestamp's own native anchor may carry role=link. Do not exempt outer quote cards.
function owned(node,article,timeAnchor=null){
 if(!node||node.closest('article')!==article)return false;
 for(let e=node;e&&e!==article;e=e.parentElement){
  if(e.getAttribute('data-testid')==='quoteTweet')return false;
  if(e.getAttribute('role')==='link'&&!(e===timeAnchor&&e.tagName==='A'))return false;
 }
 return true;
}
function decide(posts,id){
 const hit=posts.filter(p=>p.ids.includes(id));
 const row=hit[0]; const n=row?.texts.length||0;
 const code=!id?'NOT_DETAIL':!posts.length?'NO_ARTICLE':!hit.length?'NO_TARGET_TIME':hit.length!==1?'MULTIPLE_ARTICLES':new Set(row.ids).size!==1?'MIXED_TIMES':n!==1?'BODY_COUNT':'OK';
 return {code,text:code==='OK'?row.texts[0].slice(0,3000):'',counts:`A${posts.length} T${posts.reduce((a,p)=>a+p.ids.length,0)} M${hit.length} B${n}`};
}
function pageGuard(url,read,onClose){let closed=false;const close=()=>{if(!closed){closed=true;onClose();}};const current=()=>{if(!closed&&read()!==url)close();return !closed;};return {current,close};}
const choose=(p,id)=>decide(p,id).text;
const canWrite=s=>s.confirmed&&s.samePage&&s.sameRoot&&s.connected&&s.editable&&s.empty&&!s.composing&&s.unique;
const samplePost="I built a tiny puzzle game with a one-button control. The first level teaches timing without a tutorial. What would you test first?";
function replies(source){return source.trim()?[["I’d watch a few first-time players with no instructions and note exactly where they pause or fail—that tells you if the timing clicks on its own.", "我会先观察几个初次玩家，不给任何说明，记录他们具体在哪里停顿或失败——这能看出时机感能否自然被理解。"], ["Check the input feel next: how tight the timing window is, whether the button press responds instantly, and if the visual or audio cue lines up with it.", "接下来检查输入手感：时机窗口有多严格、按键是否即时响应，以及视觉或声音提示是否与按键对齐。"], ["I’d also test the retry loop—how fast players can jump back in after a miss, and whether the failure feels like their mistake rather than the game being unfair.", "我还会测试重试循环：失误后玩家能多快重新开始，以及失败是否像是他们自己的失误，而不是游戏不公平。"]]:[];}
// Positional previews, not proof of semantic alignment. Keep ambiguous punctuation as a paragraph.
function sentenceRows(en,zh){if(typeof Intl.Segmenter!=='function'||typeof en!=='string'||typeof zh!=='string'||/https?:|www\.|\d\.\d|\b(?:mr|mrs|ms|dr|prof|jr|sr|etc|vs|st|fig|no)\.|\b[a-z]\.|\.\.|[\r\n]/i.test(en)||/[\r\n…]/.test(zh))return [];const split=(s,l)=>Array.from(new Intl.Segmenter(l,{granularity:'sentence'}).segment(s),r=>r.segment.trim());const a=split(en,'en'),b=split(zh,'zh');if(a.length<2||a.length!==b.length)return [];const end=s=>({'.':1,'。':1,'!':2,'！':2,'?':3,'？':3})[s.slice(-1)];if(a.some((x,i)=>!end(x)||end(x)!==end(b[i])||!/\p{Script=Han}/u.test(b[i])))return [];return a.map((x,i)=>[x,b[i]])}
function localLibrary(op,source,data={}){return chrome.runtime.sendMessage({type:"replymate-library",op,source,...data})}
globalThis.ReplyMateLocal=Object.freeze({localLibrary,sentenceRows,samplePost,pageGuard,classifyTime,owned,status,choose,decide,canWrite,replies});})();
