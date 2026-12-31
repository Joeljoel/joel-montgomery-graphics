// Only concurrent requests for this one authored kit are deduplicated.
// Both installers modify their fitted geometry. Clone independent buffers
// and materials before either installs; never share fitted geometry or retain
// a source that a later request could accidentally refit.
import {parkAsset} from './park-assets.js?v=0.1625.0-dev';
let waiting=null;
function independent(model){
  const copy=model.clone(true),geometries=new Map(),materials=new Map();
  copy.traverse(o=>{if(o.isMesh){
    if(!geometries.has(o.geometry))geometries.set(o.geometry,o.geometry.clone());
    o.geometry=geometries.get(o.geometry);
    const material=m=>{if(!materials.has(m))materials.set(m,m.clone());return materials.get(m)};
    o.material=Array.isArray(o.material)?o.material.map(material):material(o.material);
  }});
  return copy;
}
function schedule(install,model){
  const trace=globalThis.__assetTrace;
  if(trace)trace.pending++;
  setTimeout(()=>{
    const start=performance.now();
    try{install(model)}
    catch(error){if(trace)trace.failures.push({name:'BreakerBox placement',error:String(error).slice(0,120)});console.warn('Keeping breaker fallback',error)}
    finally{if(trace){const end=performance.now();trace.events.push({name:'BreakerBox placement',phase:'install',start,end,ms:end-start});if(trace.events.length>600)trace.events.shift();trace.pending--}}
  },0);
}
export function loadBreakerBox(install){
  if(waiting){waiting.push(install);return}
  const batch=[install];waiting=batch;
  void parkAsset('BreakerBox',model=>{
    if(waiting===batch)waiting=null;
    const copies=batch.map((_,i)=>i===0?model:independent(model));
    for(let i=0;i<batch.length;i++)schedule(batch[i],copies[i]);
  },'0.552.0-dev').finally(()=>{if(waiting===batch)waiting=null});
}
