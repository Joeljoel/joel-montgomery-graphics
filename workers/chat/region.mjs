// The same SQLite-backed Durable Object class handles per-IP hourly quotas
// and one separately named global Klein 9B quota across all Cloudflare locations.
export const HOUR = 60 * 60 * 1000;
export const KLEIN_9B_WINDOW = 10 * 60 * 1000;
export function reserveImage(timestamps, now, limit=4, window=HOUR) {
  const recent=timestamps.filter(value=>value>now-window).sort((a,b)=>a-b);
  if(recent.length>=limit)return {allowed:false,timestamps:recent,retryAfter:Math.max(1,Math.ceil((recent[0]+window-now)/1000))};
  return {allowed:true,timestamps:[...recent,now]};
}
export class OverseasImageQuota {
  constructor(state) { this.storage=state.storage; }
  async fetch(request) {
    if(request.method!=='POST')return new Response(null,{status:405});
    const path=new URL(request.url).pathname;
    if(path!=='/reserve'&&path!=='/reserve-klein-9b')return new Response(null,{status:404});
    const global=path==='/reserve-klein-9b';
    const storageKey=global?'klein-9b-timestamps':'timestamps';
    const result=await this.storage.transaction(async txn=>{
      const now=Date.now();
      const next=reserveImage(await txn.get(storageKey)||[],now,global?2:4,global?KLEIN_9B_WINDOW:HOUR);
      if(next.allowed)await txn.put(storageKey,next.timestamps);
      return next;
    });
    return Response.json({allowed:result.allowed,retryAfter:result.retryAfter});
  }
}
export function accessPolicy(request) {
  const overseas=request.cf?.country!=='AU';
  return {overseas,models:overseas?['schnell']:['klein-4b','klein-9b','schnell'],defaultModel:overseas?'schnell':'klein-4b'};
}
export async function reserveOverseasImage(request,env) {
  const ip=request.headers.get('CF-Connecting-IP')||'unknown';
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip));
  const key=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
  return reserveQuota(env,key,'/reserve');
}
export function reserveGlobalKlein9B(env) {
  // This name cannot collide with a SHA-256 hex IP key.
  return reserveQuota(env,'global:klein-9b','/reserve-klein-9b');
}
async function reserveQuota(env,key,path) {
  const stub=env.OVERSEAS_IMAGE_QUOTA.get(env.OVERSEAS_IMAGE_QUOTA.idFromName(key));
  const response=await stub.fetch('https://quota.internal'+path,{method:'POST'});
  if(!response.ok)throw Error('Quota unavailable');
  const result=await response.json();
  if(typeof result.allowed!=='boolean')throw Error('Invalid quota response');
  return result;
}
