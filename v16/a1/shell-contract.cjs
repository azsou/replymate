'use strict';
const routes=new Set(['home','guide','settings','privacy','appearance','tone']);
const links={home:['guide','settings'],guide:['privacy'],settings:['privacy','appearance','tone'],privacy:[],appearance:[],tone:[]};
const defaults={version:1,tone:'自然',layout:'cards'}; const tones=['自然','赞同','提问','幽默','专业'];
function initial(){return [{route:'home',trigger:null}]}
function open(stack,route,trigger){const top=stack.at(-1);if(!routes.has(route)||!links[top.route].includes(route)||typeof trigger!=='string'||!trigger.trim())return stack;return [...stack,{route,trigger}];}
function back(stack,available=[]){if(stack.length===1)return {stack,focus:null};const trigger=stack.at(-1).trigger;return {stack:stack.slice(0,-1),focus:available.includes(trigger)?trigger:'page-heading'};}
function escape(stack,event={},available=[]){return !event.defaultPrevented&&!event.isComposing&&event.keyCode!==229&&event.key==='Escape'?back(stack,available):{stack,focus:null};}
const entries=[['privacy','隐私 数据 本机 收藏 清除'],['appearance','外观 布局 列表 卡片'],['tone','语气 回复 自然 专业']];function search(query){const norm=v=>String(v).normalize('NFKC').trim().toLowerCase();const tokens=norm(query).split(/\s+/).filter(Boolean);return entries.filter(([id,words])=>tokens.every(t=>norm(id+' '+words).includes(t))).map(e=>e[0]);}
function settings(old){if(old==null)return {value:{...defaults},write:false};if(typeof old!=='object'||Array.isArray(old))return {value:{...defaults},write:false};if(old.version!==0&&old.version!==1)return {value:{...defaults},write:false};const layout=old.version===0?old.view:old.layout;return {value:{version:1,layout:['cards','list'].includes(layout)?layout:'cards',tone:tones.includes(old.tone)?old.tone:'自然'},write:old.version===0};}
module.exports={initial,open,back,escape,search,settings};
