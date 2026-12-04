// One SQLite-backed Durable Object per IP gives a strict rolling hour across
// all Cloudflare locations. Store only the last four reservation timestamps.
export const HOUR = 60 * 60 * 1000;
export function reserveImage(timestamps, now) {
  const recent=timestamps.filter(value=>value>now-HOUR).sort((a,b)=>a-b);
  if(recent.length>=4)return {allowed:false,timestamps:recent,retryAfter:Math.max(1,Math.ceil((recent[0]+HOUR-now)/1000))};
  return {allowed:true,timestamps:[...recent,now]};
}
export class OverseasImageQuota {
  constructor(state) { this.storage=state.storage; }
  async fetch(request) {
    if(request.method!=='POST')return new Response(null,{status:405});
    const result=await this.storage.transaction(async txn=>{
      const now=Date.now();
      const next=reserveImage(await txn.get('timestamps')||[],now);
      if(next.allowed)await txn.put('timestamps',next.timestamps);
      return next;
    });
    return Response.json({allowed:result.allowed,retryAfter:result.retryAfter});
  }
}
export function accessPolicy(request) {
  const overseas=request.cf?.country!=='AU';
  return {overseas,models:overseas?['schnell']:['klein-4b','klein-9b','schnell'],defaultModel:overseas?'schnell':'klein-4b',chatPerMinute:overseas?5:20,imageLimit:overseas?4:3,imageWindowSeconds:overseas?3600:60};
}
export async function reserveOverseasImage(request,env) {
  const ip=request.headers.get('CF-Connecting-IP')||'unknown';
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip));
  const key=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
  const stub=env.OVERSEAS_IMAGE_QUOTA.get(env.OVERSEAS_IMAGE_QUOTA.idFromName(key));
  const response=await stub.fetch('https://quota.internal/reserve',{method:'POST'});
  if(!response.ok)throw Error('Quota unavailable');
  const result=await response.json();
  if(typeof result.allowed!=='boolean')throw Error('Invalid quota response');
  return result;
}
