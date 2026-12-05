const t=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function view(){const c={};vm.runInNewContext(fs.readFileSync('ext/library-view.js','utf8'),c);return c;}
for(const [raw,expected] of [[null,'cards'],['list','list'],['cards','cards'],['unknown','cards']])t('read layout '+raw,()=>a.equal(view().rmReadLayout(()=>raw),expected));
t('read blocked',()=>a.equal(view().rmReadLayout(()=>{throw Error()}),'cards'));
t('only mode is persisted',()=>{let v=[];a.ok(view().rmSaveLayout((...args)=>v.push(args),'list'));a.deepEqual(v,[['replymate.library.layout.v1','list']]);a.equal(view().rmSaveLayout(()=>a.fail(),'other'),false)});
t('storage write blocked',()=>a.equal(view().rmSaveLayout(()=>{throw Error()},'cards'),false));
for(const [n,f,q,text] of [[1,true,'苹果',''],[0,true,' ','还没有收藏'],[0,false,'','还没有历史记录'],[0,true,'苹果','没有匹配']])t('empty view '+[n,f,q],()=>{const s=view().rmEmptyMessage(n,f,q);text?a.ok(s.startsWith(text)):a.equal(s,'')});
