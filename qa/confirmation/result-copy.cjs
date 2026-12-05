// Real copy buttons and native paste; source reads and provider are fixtures.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fixture}=require('./dispatch-contract.cjs'),{sample}=require('./response-contract.cjs');
const sites=['threads','instagram','xhs','weibo'];
async function exercise(ctx,root,site){
 const f={...fixture(site,'自然'),...sample('valid')},p=await ctx.newPage();let http=0;
 p.on('request',r=>{if(/^https?:/.test(r.url()))http++});
 try{
  await p.addInitScript(f=>{let i=0;globalThis.calls=0;globalThis.edited=false;
   globalThis.fetch=async()=>{globalThis.calls++;return {ok:true,status:200,json:async()=>f.body}};
   Object.defineProperty(chrome.permissions,'request',{value:async()=>true});
   Object.defineProperty(chrome.tabs,'get',{value:async()=>({url:f.url})});
   Object.defineProperty(chrome.scripting,'executeScript',{value:async()=>{const text=globalThis.edited?'同址更新后的不同原文':f.text,row={code:'CANDIDATE',text,body:text,title:f.title,counts:'META_TEXT_MATCH',cut:false,truncated:false};return [{result:f.site==='threads'?[{url:f.url,text:f.text},row,true][i++%3]:row}]}});
  },f);
  await p.goto(root+f.file+f.fragment);await p.bringToFront();const t=site==='threads',status=p.locator(t?'#msg':site==='instagram'?'#state':'#status');
  await p.locator(t?'#post':'#body').filter({hasText:f.text}).waitFor();await p.locator(t?'#perm':'#permit').click();await p.locator('#key').fill(f.key);await p.locator(t?'#ok':'#agree').check();await p.locator('#go').click();await status.filter({hasText:'PAIRS_OK'}).waitFor();
  await p.evaluate(()=>{const el=document.createElement('textarea');el.id='qa-native-paste';document.body.append(el)});const sink=p.locator('#qa-native-paste');
  async function paste(expected){await sink.fill('');await sink.focus();await p.keyboard.press('Control+v');assert.equal(await sink.inputValue(),expected)}
  const buttons=t?p.getByRole('button',{name:'复制英文',exact:true}):p.getByRole('button',{name:/^只复制第[123]条英文$/});assert.equal(await buttons.count(),3);
  async function clickCopy(index){const b=buttons.nth(index);await b.evaluate(btn=>{const original=btn.onclick;btn.onclick=function(e){const result=original.call(this,e);if(!result||typeof result.then!=='function')throw Error('missing async copy completion');globalThis.copyDone=result;return result};globalThis.copyDone=null});await b.click();await p.evaluate(async()=>{if(!globalThis.copyDone)throw Error('missing trusted copy');await globalThis.copyDone})}
  for(const n of [1,0,2]){await clickCopy(n);assert.match(await status.innerText(),/已复制/);await paste(f.pairs[n].en);console.log(`PASS copy ${site} ${n+1}`)}
  await p.evaluate(()=>{globalThis.edited=true});await clickCopy(0);assert.match(await status.innerText(),/未复制|失效|不可用|无法复核/);await paste(f.pairs[2].en);assert.equal(await p.evaluate(()=>globalThis.calls),1);assert.equal(http,0);console.log(`PASS copy ${site} stale`);
 }finally{await p.close()}
}
(async()=>{const ext=path.resolve(process.argv[2]);assert.equal(JSON.parse(fs.readFileSync(path.join(ext,'manifest.json'))).version,'0.1.105');const ctx=await require('playwright').chromium.launchPersistentContext('',{channel:'chromium',headless:true,offline:true,args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`]});try{const w=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker');let failures=0;for(const site of sites){try{await exercise(ctx,`chrome-extension://${new URL(w.url()).host}/`,site)}catch(e){failures++;console.error('FAIL copy',site,e.message)}}assert.equal(failures,0)}finally{await ctx.close()}})().catch(e=>{console.error(e);process.exitCode=1});
