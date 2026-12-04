import { reserveOverseasImage, reserveGlobalKlein9B } from './region.mjs';
export const IMAGE_MODEL = '@cf/black-forest-labs/flux-2-klein-4b';
export const IMAGE_MODELS = Object.freeze({'klein-4b':IMAGE_MODEL,'klein-9b':'@cf/black-forest-labs/flux-2-klein-9b',schnell:'@cf/black-forest-labs/flux-1-schnell'});
const sizes = new Set(['1024x1024','1536x1024','1024x1536','1024x576','576x1024']);
const MAX_BODY = 1800000;
const MAX_REFERENCE = 1100000;
const MAX_OUTPUT = 9000000;
function decodeBase64(value,max) {
  if (typeof value !== 'string' || !value.length || value.length > Math.ceil(max/3)*4 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(value) || value.length % 4 !== 0) return null;
  try { const decoded=atob(value); if(decoded.length>max)return null; return Uint8Array.from(decoded,c=>c.charCodeAt(0)); }
  catch{return null;}
}
function pngDimensions(bytes) {
  if(!bytes || bytes.length<33 || ![137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v) ||
      bytes[12]!==73||bytes[13]!==72||bytes[14]!==68||bytes[15]!==82)return null;
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  return [v.getUint32(16),v.getUint32(20)];
}
function imageMime(bytes) {
  if(pngDimensions(bytes))return 'image/png';
  if(bytes?.length>3 && bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
  if(bytes?.length>12 && String.fromCharCode(...bytes.slice(0,4))==='RIFF' && String.fromCharCode(...bytes.slice(8,12))==='WEBP')return 'image/webp';
  return null;
}
export function imageInput(body) {
  if(typeof body?.prompt!=='string'||!body.prompt.trim()||body.prompt.length>2000||!sizes.has(body.size))return null;
  const model = body.model ?? 'klein-4b';
  if (!Object.hasOwn(IMAGE_MODELS,model) || (model === 'klein-9b' && body.confirmed !== true)) return null;
  if (model === 'schnell' && body.reference != null) return null;
  let reference;
  if(body.reference!==undefined && body.reference!==null){
    reference=decodeBase64(body.reference,MAX_REFERENCE);
    const dimensions=pngDimensions(reference);
    if(!dimensions||dimensions.some(n=>n<1||n>512))return null;
  }
  const [width,height]=body.size.split('x');
  return {prompt:body.prompt.trim(),width,height,reference,model};
}
async function readBody(request) {
  const declared=Number(request.headers.get('Content-Length'));
  if(declared>MAX_BODY)throw new RangeError('body too large');
  const reader=request.body?.getReader();
  if(!reader)throw Error('missing body');
  let total=0;const decoder=new TextDecoder();let text='';
  try{
    while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;
      if(total>MAX_BODY){await reader.cancel();throw new RangeError('body too large');}
      text+=decoder.decode(value,{stream:true});}
    return JSON.parse(text+decoder.decode());
  }finally{reader.releaseLock();}
}
export async function handleImage(request,env,headers,isQuota,overseas=false) {
  const json=(body,status)=>Response.json(body,{status,headers});
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'invalid_image_request'},415);
  let input;
  try{
    const body=await readBody(request);
    if(overseas && ((body?.model!=null && body.model!=='schnell') || body?.reference!=null))return json({error:'overseas_image_model'},403);
    input=imageInput(overseas&&body&&typeof body==='object'?{...body,model:'schnell'}:body);
  }
  catch(error){return json({error:'invalid_image_request'},error instanceof RangeError?413:400);}
  if(!input)return json({error:'invalid_image_request'},400);
  try {
    if(overseas){
      const quota=await reserveOverseasImage(request,env);
      if(!quota.allowed)return Response.json({error:'overseas_image_limit'},{status:429,headers:{...headers,'Retry-After':String(quota.retryAfter||3600)}});
    }else{
      const limit=await env.IMAGE_LIMIT.limit({key:request.headers.get('CF-Connecting-IP')||'unknown'});
      if(!limit.success)return json({error:'image_rate_limit'},429);
    }
    if(input.model==='klein-9b'){
      const quota=await reserveGlobalKlein9B(env);
      if(!quota.allowed)return Response.json({error:'klein_9b_limit'},{status:429,headers:{...headers,'Retry-After':String(quota.retryAfter||600)}});
    }
    let result;
    if (input.model === 'schnell') {
      result = await env.AI.run(IMAGE_MODELS.schnell,{prompt:input.prompt,steps:4});
    } else {
    const form=new FormData();
    form.append('prompt',input.prompt);
    form.append('width',input.width);
    form.append('height',input.height);
    if(input.reference)form.append('input_image_0',new Blob([input.reference],{type:'image/png'}),'reference.png');
    const serialized=new Response(form);
    result=await env.AI.run(IMAGE_MODELS[input.model],{multipart:{body:serialized.body,contentType:serialized.headers.get('Content-Type')}});
    }
    const image=result?.image;
    const mime=imageMime(decodeBase64(image,MAX_OUTPUT));
    if(!mime)return json({error:'image_not_generated'},502);
    return json({image,mime},200);
  }catch(error){
    if(isQuota(error))return json({error:'daily_ai_limit'},429);
    // Keep provider safeguards in place; never retry a rejected request.
    if(/moderation|safety|content policy|content filter|unsafe|blocked|rejected/i.test(String(error?.message||'')))
      return json({error:'image_rejected'},422);
    return json({error:'image_unavailable'},503);
  }
}
