// Two read-only placements of the same authored cliff foliage kit.
// Keep the original geometry pristine and material identities separate.
import {parkAsset} from './park-assets.js?v=0.1616.0-dev';
let model=null,requested=false;
const waiters=[];
function schedule(install){
  const trace=globalThis.__assetTrace;
  if(trace)trace.pending++;
  setTimeout(()=>{
    const start=performance.now();
    try{
      const copy=model.clone(true),materials=new Map();
      copy.traverse(o=>{if(o.isMesh){
        const independent=m=>{if(!materials.has(m))materials.set(m,m.clone());return materials.get(m)};
        o.material=Array.isArray(o.material)?o.material.map(independent):independent(o.material);
      }});
      install(copy);
    }catch(error){if(trace)trace.failures.push({name:'CliffGarden placement',error:String(error).slice(0,120)});console.warn('Keeping cliff planting fallback',error)}
    finally{if(trace){const end=performance.now();trace.events.push({name:'CliffGarden placement',phase:'install',start,end,ms:end-start});if(trace.events.length>600)trace.events.shift();trace.pending--}}
  },0);
}
export function loadCliffGarden(install){
  if(model){schedule(install);return}
  waiters.push(install);
  if(requested)return;
  requested=true;
  parkAsset('CliffGarden',asset=>{
    model=asset;
    for(const apply of waiters.splice(0))schedule(apply);
  },'0.541.0-dev');
}
