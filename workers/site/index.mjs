import {dashboardPage} from './dashboard.mjs';
import {serveTrailer,trailerPaths} from './trailer.mjs';

const cookieName='__Host-jm-admin';
const sessionAge=30*24*60*60;
const production=new Set(['joelmontgomery.graphics','www.joelmontgomery.graphics']);
const previewHost=/^[a-z0-9-]+-joel-montgomery-graphics\.joelmontgomery11\.workers\.dev$/i;
const encode=new TextEncoder();
const headers={'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'};
const json=(value,status=200,extra={})=>Response.json(value,{status,headers:{...headers,...extra}});
function bindingState(value,valid){
  return value===undefined||value===null||value===''?'missing':valid(value)?'ok':'invalid';
}
function validAdminCode(value){return typeof value==='string'&&value.length>=12&&value.length<=256;}
function validSessionSecret(value){return typeof value==='string'&&value.length>=32;}
function diagnostics(env){
  return {
    ADMIN_CODE:bindingState(env.ADMIN_CODE,validAdminCode),
    ADMIN_SESSION_SECRET:bindingState(env.ADMIN_SESSION_SECRET,validSessionSecret),
    CF_ACCOUNT_ID:bindingState(env.CF_ACCOUNT_ID,value=>typeof value==='string'&&/^[a-f0-9]{32}$/i.test(value)),
    CF_ANALYTICS_TOKEN:bindingState(env.CF_ANALYTICS_TOKEN,value=>typeof value==='string'&&value.trim().length>0),
    ADMIN_LOGIN_LIMIT:typeof env.ADMIN_LOGIN_LIMIT?.limit==='function'?'ok':'missing'
  };
}
function config(request,env){
  const host=new URL(request.url).hostname;
  if(previewHost.test(host))return {preview:true,code:'dashboard-demo',secret:'public-preview-only-dashboard-session-key'};
  if(!production.has(host))return null;
  if(!validAdminCode(env.ADMIN_CODE)||!validSessionSecret(env.ADMIN_SESSION_SECRET))return null;
  return {preview:false,code:env.ADMIN_CODE,secret:env.ADMIN_SESSION_SECRET};
}
function b64(bytes){return btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');}
function unb64(value){return Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));}
async function signingKey(settings){
  const hash=await crypto.subtle.digest('SHA-256',encode.encode(JSON.stringify([settings.secret,settings.code])));
  return crypto.subtle.importKey('raw',hash,{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
async function validCode(input,expected){
  if(typeof input!=='string'||input.length>256)return false;
  const [a,b]=await Promise.all([input,expected].map(v=>crypto.subtle.digest('SHA-256',encode.encode(v))));
  const x=new Uint8Array(a),y=new Uint8Array(b);
  let mismatch=0;for(let i=0;i<x.length;i++)mismatch|=x[i]^y[i];return mismatch===0;
}
async function session(settings,now=Date.now()){
  const payload='v1.'+Math.floor(now/1000+sessionAge)+'.'+b64(crypto.getRandomValues(new Uint8Array(24)));
  const signature=await crypto.subtle.sign('HMAC',await signingKey(settings),encode.encode(payload));
  return payload+'.'+b64(signature);
}
export async function authenticated(request,settings,now=Date.now()){
  if(!settings)return false;
  const token=(request.headers.get('Cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  if(!token||!/^v1\.\d{10,12}\.[A-Za-z0-9_-]{32}\.[A-Za-z0-9_-]{43}$/.test(token))return false;
  const parts=token.split('.');
  const expiry=Number(parts[1]);const current=Math.floor(now/1000);
  if(expiry<=current||expiry>current+sessionAge)return false;
  try{return await crypto.subtle.verify('HMAC',await signingKey(settings),unb64(parts[3]),encode.encode(parts.slice(0,3).join('.')));}
  catch{return false;}
}
const setCookie=(value,age)=>cookieName+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+age;
async function readCode(request){
  if(!request.headers.get('Content-Type')?.startsWith('application/json')||Number(request.headers.get('Content-Length'))>4096)return null;
  const reader=request.body?.getReader();if(!reader)return null;
  let size=0,text='';const decoder=new TextDecoder();
  try{
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();return null;}text+=decoder.decode(value,{stream:true});}
    return JSON.parse(text+decoder.decode())?.code;
  }catch{return null;}finally{reader.releaseLock();}
}
const dayMs=86400000;
const dateKey=time=>new Date(time).toISOString().slice(0,10);
const number=value=>{if(typeof value!=='number'||!Number.isFinite(value)||value<0)throw Error('Invalid analytics result');return value;};
function rowStats(row){return {neurons:number(row?.sum?.totalNeurons),requests:number(row?.count)};}
export function usageWindow(now=Date.now()){
  const start=Date.parse(dateKey(now)+'T00:00:00Z');
  return {today:dateKey(start),first:dateKey(start-6*dayMs),resetAt:new Date(start+dayMs).toISOString(),days:Array.from({length:7},(_,i)=>dateKey(start-(6-i)*dayMs))};
}
export function normalizeUsage(account,now=Date.now()){
  if(!account||!Array.isArray(account.today)||!Array.isArray(account.models)||!Array.isArray(account.history))throw Error('Invalid analytics result');
  const window=usageWindow(now);
  const today=account.today.reduce((tot,row)=>{const s=rowStats(row);return {neurons:tot.neurons+s.neurons,requests:tot.requests+s.requests};},{neurons:0,requests:0});
  const models=account.models.map(row=>{if(typeof row.dimensions?.modelId!=='string')throw Error('Invalid model');return {model:row.dimensions.modelId,...rowStats(row)};}).sort((a,b)=>b.neurons-a.neurons);
  const days=new Map(window.days.map(date=>[date,{date,neurons:0,requests:0}]));
  for(const row of account.history){const date=row.dimensions?.date;if(!days.has(date))throw Error('Invalid date');const s=rowStats(row),d=days.get(date);d.neurons+=s.neurons;d.requests+=s.requests;}
  return {allowance:10000,used:today.neurons,requests:today.requests,remaining:Math.max(0,10000-today.neurons),models,history:[...days.values()],resetAt:window.resetAt,fetchedAt:new Date(now).toISOString()};
}
export async function fetchUsage(env,now=Date.now(),fetcher=fetch){
  if(!/^[a-f0-9]{32}$/i.test(env.CF_ACCOUNT_ID||'')||!env.CF_ANALYTICS_TOKEN)throw Error('Analytics not configured');
  const {today,first}=usageWindow(now);
  const q='query { viewer { accounts(filter:{accountTag:'+JSON.stringify(env.CF_ACCOUNT_ID)+'}) { today:aiInferenceAdaptiveGroups(limit:1,filter:{date:'+JSON.stringify(today)+'}) { count sum { totalNeurons } } models:aiInferenceAdaptiveGroups(limit:500,filter:{date:'+JSON.stringify(today)+'},orderBy:[sum_totalNeurons_DESC]) { count sum { totalNeurons } dimensions { modelId } } history:aiInferenceAdaptiveGroups(limit:7,filter:{date_geq:'+JSON.stringify(first)+',date_leq:'+JSON.stringify(today)+'}) { count sum { totalNeurons } dimensions { date } } } } }';
  const response=await fetcher('https://api.cloudflare.com/client/v4/graphql',{method:'POST',headers:{Authorization:'Bearer '+env.CF_ANALYTICS_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({query:q}),signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Analytics unavailable');
  const result=await response.json();
  if(result.errors?.length||result.data?.viewer?.accounts?.length!==1)throw Error('Analytics unavailable');
  return normalizeUsage(result.data.viewer.accounts[0],now);
}
function demoUsage(now=Date.now()){
  const window=usageWindow(now);
  const models=[{model:'@cf/black-forest-labs/flux-2-klein-9b',neurons:2728,requests:2},{model:'@cf/black-forest-labs/flux-2-klein-4b',neurons:832,requests:8},{model:'@cf/openai/gpt-oss-20b',neurons:625,requests:42},{model:'@cf/black-forest-labs/flux-1-schnell',neurons:290,requests:5}];
  const used=models.reduce((sum,m)=>sum+m.neurons,0),requests=models.reduce((sum,m)=>sum+m.requests,0);
  return {allowance:10000,used,remaining:10000-used,requests,models,history:window.days.map((date,i)=>({date,neurons:[1800,3500,2100,9200,6100,3100,used][i],requests:[20,45,31,70,65,39,requests][i]})),resetAt:window.resetAt,fetchedAt:new Date(now).toISOString(),preview:true};
}
export default {
  async fetch(request,env){
    const url=new URL(request.url),path=url.pathname;
    if(trailerPaths.includes(path)&&(request.method==='GET'||request.method==='HEAD')){
      return serveTrailer(request,env.ASSETS);
    }
    const api=path.startsWith('/api/admin/');
    const page=path==='/tools/admin'||path==='/tools/admin/';
    if(!api&&!page)return env.ASSETS.fetch(request);
    const settings=config(request,env);
    try{
      if(page){
        if(request.method!=='GET'&&request.method!=='HEAD')return json({error:'method'},405);
        if(!await authenticated(request,settings))return new Response(null,{status:303,headers:{...headers,Location:'/tools/?admin=unlock'}});
        return new Response(request.method==='HEAD'?null:dashboardPage(settings.preview),{headers:{...headers,'Content-Type':'text/html; charset=utf-8','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"}});
      }
      if(path==='/api/admin/status'&&request.method==='GET'){
        const result={authenticated:await authenticated(request,settings),configured:!!settings,preview:!!settings?.preview};
        if(url.searchParams.get('diagnostic')==='1'){
          // Preview requests must never reveal even the presence of real credentials.
          result.diagnosticVersion=1;
          result.environment=settings?.preview?'preview':production.has(url.hostname)?'production':'unsupported_host';
          if(result.environment==='production'&&(!settings||result.authenticated))result.bindings=diagnostics(env);
        }
        return json(result);
      }
      if(path==='/api/admin/login'&&request.method==='POST'){
        if(request.headers.get('Origin')!==url.origin)return json({error:'forbidden'},403);
        if(!settings)return json({error:'not_configured'},503);
        if(!settings.preview){
          const limit=await env.ADMIN_LOGIN_LIMIT.limit({key:request.headers.get('CF-Connecting-IP')||'unknown'});
          if(!limit.success)return json({error:'rate_limited'},429);
        }
        if(!await validCode(await readCode(request),settings.code))return json({error:'invalid_code'},401);
        return json({authenticated:true},200,{'Set-Cookie':setCookie(await session(settings),sessionAge)});
      }
      if(path==='/api/admin/logout'&&request.method==='POST'){
        if(request.headers.get('Origin')!==url.origin)return json({error:'forbidden'},403);
        return json({authenticated:false},200,{'Set-Cookie':setCookie('',0)});
      }
      if(path==='/api/admin/usage'&&request.method==='GET'){
        if(!await authenticated(request,settings))return json({error:'locked'},401);
        if(settings.preview)return json(demoUsage());
        if(!env.CF_ACCOUNT_ID||!env.CF_ANALYTICS_TOKEN)return json({error:'analytics_not_configured'},503);
        try{return json(await fetchUsage(env));}catch{return json({error:'analytics_unavailable'},502);}
      }
      return json({error:'not_found'},404);
    }catch{return json({error:'unavailable'},503);}
  }
};
