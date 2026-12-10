'use strict';
// Injected, correlated transport envelope. No URL, credential, retry, or provider client.
module.exports=function completionDispatch(exchange){
 if(typeof exchange!=='function')throw TypeError('exchange required');
 return async request=>{
  const {id,digest,provider}=request;
  const result=await exchange(request);
  if(!result||result.id!==id||result.digest!==digest||result.provider!==provider||result.status!==200)return null;
  const invalid={id,digest,accepted:true,finishReason:'invalid'};
  const choices=result.response?.choices;if(!Array.isArray(choices)||choices.length!==1)return invalid;
  const c=choices[0];if(c?.finish_reason!=='stop')return invalid;
  const msg=c.message;
  if(!msg||(Object.hasOwn(msg,'role')&&msg.role!=='assistant')||
     (msg.refusal!=null&&msg.refusal!=='')||msg.function_call!=null||
     (msg.tool_calls!=null&&(!Array.isArray(msg.tool_calls)||msg.tool_calls.length!==0)))return invalid;
  const content=msg.content;let text='';
  if(typeof content==='string'){if(content.length>24000)return invalid;text=content;}
  else if(Array.isArray(content)&&content.length<=128){for(const part of content){if(part?.type!=='text'||typeof part.text!=='string'||part.text.length>24000-text.length)return invalid;text+=part.text;}}
  else return invalid;
  let parsed;try{parsed=JSON.parse(text);}catch{return invalid;}
  // The existing generation gate projects and validates the three pairs.
  return {id,digest,accepted:true,finishReason:'stop',replies:parsed?.replies};
 };
};
