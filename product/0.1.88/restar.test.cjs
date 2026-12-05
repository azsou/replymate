const t=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),c={crypto:require('node:crypto').webcrypto};vm.runInNewContext(fs.readFileSync('ext/library-core.js','utf8'),c);function state(){return {enabled:true,rows:[{id:'a',source:'demo:practice',en:'First.',zh:'苹果',star:false},{id:'b',source:'demo:practice',en:'Other.',zh:'梨',star:true}]}}function act(s,id='a',admin=true){return c.rmLibraryApply(s,{op:'restar',id},null,admin)}
t('restore exact existing row without reordering',()=>{const s=state(),want=structuredClone(s);want.rows[0].star=true;a.equal(act(s).ok,true);a.deepEqual(s,want)});
t('second action never duplicates',()=>{const s=state();act(s);a.equal(act(s).ok,false);a.equal(s.rows.length,2)});
t('unknown row cannot be created',()=>{const s=state(),old=structuredClone(s);a.equal(act(s,'gone').ok,false);a.deepEqual(s,old)});
t('disabled save cannot restore',()=>{const s=state();s.enabled=false;const old=structuredClone(s);a.equal(act(s).ok,false);a.deepEqual(s,old)});
t('non-manager cannot restore',()=>{const s=state();a.throws(()=>act(s,'a',false));a.equal(s.rows[0].star,false)});
t('full library permits changing existing marker',()=>{const s=state();while(s.rows.length<500)s.rows.push({id:String(s.rows.length),star:true});a.equal(act(s).ok,true);a.equal(s.rows.length,500)});
t('successful change invalidates previous undo',()=>{const s=state();s.undoGate={token:'old'};act(s);a.equal(s.undoGate,undefined)});
t('no-op retains prior undo',()=>{const s=state();s.undoGate={token:'old'};a.equal(act(s,'b').ok,false);a.equal(s.undoGate.token,'old')});
