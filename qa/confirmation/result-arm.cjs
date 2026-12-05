// Real confirmation buttons; host binding and arm receiver are synthetic. No host editor or publishing.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fixture}=require('./dispatch-contract.cjs'),{sample}=require('./response-contract.cjs');
const sites=['threads','instagram','xhs','weibo'];
async function exercise(ctx,root,site,mode){
 const f={...fixture(site,'自然'),...sample('valid')},p=await ctx.newPage();let http=0;
 p.on('request',r=>{if(/^https?:/.test(r.url()))http++});
 try{
  await p.addInitScript(f=>{let i=0;globalThis.calls=0;globalThis.edited=false;globalThis.armTrace=[];globalThis.acceptArm=true;
   globalThis.fetch=async()=>{globalThis.calls++;return {ok:true,status:200,json:async()=>f.body}};
   Object.defineProperty(chrome.permissions,'request',{value:async()=>true});
   Object.defineProperty(chrome.tabs,'get',{value:async()=>({url:f.url})});
   Object.defineProperty(chrome.scripting,'executeScript',{value:async opt=>{if(opt.files){armTrace.push({target:opt.target,files:opt.files});return [{result:true}]}if(opt.args?.length>=4){armTrace.push({target:opt.target,args:opt.args});return [{result:globalThis.acceptArm}]}const text=globalThis.edited?'同址更新后的不同原文':f.text,row={code:'CANDIDATE',text,body:text,title:f.title,counts:'META_TEXT_MATCH',cut:false,truncated:false};return [{result:f.site==='threads'?[{url:f.url,text:f.text},row,true][i++%3]:row}]}});
  },f);
  await p.goto(root+f.file+f.fragment);await p.bringToFront();const t=site==='threads',status=p.locator(t?'#msg':site==='instagram'?'#state':'#status');
  await p.locator(t?'#post':'#body').filter({hasText:f.text}).waitFor();await p.locator(t?'#perm':'#permit').click();await p.locator('#key').fill(f.key);await p.locator(t?'#ok':'#agree').check();await p.locator('#go').click();await status.filter({hasText:'PAIRS_OK'}).waitFor();
  const pick=/^[123]$/.test(mode)?Number(mode)-1:1;
  const buttons=p.getByRole('button',{name:/^准备在原(帖|笔记|博)插入/});assert.equal(await buttons.count(),3);
  assert.deepEqual(await p.evaluate(()=>globalThis.armTrace),[]);
  await p.evaluate(mode=>{globalThis.edited=mode==='stale';globalThis.acceptArm=mode!=='reject'},mode);
  await buttons.nth(pick).click();const ok=mode!=='stale'&&mode!=='reject';await status.filter({hasText:ok?/已准备|已就绪/:/未准备插入/}).waitFor();
  const target=t?{tabId:777,documentIds:['doc']}:{tabId:777,frameIds:[0]};const prefix={instagram:'ig',xhs:'xhs',weibo:'wb'}[site];
  const files=t?['threads-read.js']:[prefix+'-read.js',prefix+'-insert.js'];const args=[...(t?['key',f.text]:site==='xhs'?[f.url,f.title,f.text]:[f.url,f.text]),f.pairs[pick].en,'live'];
  assert.deepEqual(await p.evaluate(()=>globalThis.armTrace),mode==='stale'?[]:[{target,files},{target,args}]);assert.equal(await p.evaluate(()=>globalThis.calls),1);assert.equal(http,0);console.log(`PASS arm ${site} ${mode}`);
 }finally{await p.close()}
}
(async()=>{const ext=path.resolve(process.argv[2]);assert.equal(JSON.parse(fs.readFileSync(path.join(ext,'manifest.json'))).version,'0.1.105');const ctx=await require('playwright').chromium.launchPersistentContext('',{channel:'chromium',headless:true,offline:true,args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`]});try{const w=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker');let failures=0;const site=process.argv[3];assert.ok(sites.includes(site));for(const mode of ['1','2','3','stale','reject']){try{await exercise(ctx,`chrome-extension://${new URL(w.url()).host}/`,site,mode)}catch(e){failures++;console.error('FAIL arm',site,mode,e.message)}}assert.equal(failures,0)}finally{await ctx.close()}})().catch(e=>{console.error(e);process.exitCode=1});
