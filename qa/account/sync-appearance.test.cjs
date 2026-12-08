'use strict';
const test=require('node:test'),a=require('node:assert/strict'),preview=require('../../server/account/sync-appearance.cjs');
const base={version:1,mode:'system',density:'standard',accent:'violet'};
test('appearance: every supported combination gives an independent canonical preview',()=>{for(const mode of ['system','light','dark'])for(const density of ['compact','standard','relaxed'])for(const accent of ['violet','teal','blue','amber','rose']){const input=Object.freeze({accent,version:1,density,mode}),out=preview(input);a.equal(JSON.stringify(out),JSON.stringify({version:1,mode,density,accent}));a.notEqual(out,input);}});
test('appearance: extra fields reject the entire preview, not just the extra value',()=>{for(const k of ['history','favorites','draft','apiKey','accountId','image','__proto__'])a.equal(preview({...base,[k]:'synthetic'}),null);});
test('appearance: partial, future, nested and invalid JSON values produce no preview',()=>{for(const x of [null,[],false,'dark',{...base,version:2},{...base,accent:'custom'},{...base,mode:{value:'dark'}},{...base,density:null}, {mode:'dark',density:'standard',accent:'teal'}])a.equal(preview(x),null);});
