// Opt-in developer diagnostic only. One actual frame for draw census, then
// independent ordinary render frames for GPU queries. No forced draws or waits.
import {gpuTimer} from './perf-bottleneck.js?v=0.1316.0-dev';
const lanes=['main','shadow','aux'];
const zero=()=>({calls:0,triangles:0,lines:0,points:0});
const keys=Object.keys(zero());
const add=(out,d)=>{for(const k of keys)out[k]+=d[k];};
const count=R=>Object.fromEntries(keys.map(k=>[k,R.info.render[k]]));
const delta=(a,b)=>Object.fromEntries(keys.map(k=>[k,b[k]-a[k]]));
const sortGroups=(g)=>[...g.values()].sort((a,b)=>b.calls-a.calls||b.triangles-a.triangles||a.group.localeCompare(b.group));
function groupOf(o,scene){
  const chain=[];for(let p=o;p&&p!==scene;p=p.parent)chain.push(p);
  chain.reverse();
  const named=chain.filter(p=>p.name);
  const top=chain[0],root=top?.name||named[0]?.name||'(unnamed root)';
  const inner=named.find(p=>p.name!==root&&!p.isMesh&&!p.isInstancedMesh);
  return {root,group:inner?root+' / '+inner.name:root};
}
function collect(R,sc,cam,render){
  const oldDirect=R.renderBufferDirect,oldShadow=R.shadowMap.render;
  const totals=Object.fromEntries(lanes.map(k=>[k,zero()]));
  const groups=Object.fromEntries(lanes.map(k=>[k,new Map()]));
  const roots=Object.fromEntries(lanes.map(k=>[k,new Map()]));
  let depth=0,rows=0,invalid=null;
  function record(mapping,name,d){let value=mapping.get(name);if(!value)mapping.set(name,value={group:name,...zero()});add(value,d)}
  R.shadowMap.render=function(...args){depth++;try{return oldShadow.apply(this,args)}finally{depth--}};
  R.renderBufferDirect=function(c,w,g,m,o,group){
    const a=count(R),ret=oldDirect.apply(this,arguments),d=delta(a,count(R));
    if(keys.some(k=>!Number.isSafeInteger(d[k])||d[k]<0))invalid='counter reset or invalid';
    else if(d.calls){
      if(++rows>6000)invalid='draw census bound exceeded';
      else{
        const lane=depth?'shadow':c===cam&&!R.getRenderTarget()?'main':'aux';
        const names=groupOf(o,sc);add(totals[lane],d);
        record(groups[lane],names.group,d);record(roots[lane],names.root,d);
      }
    }
    return ret;
  };
  const start=performance.now();let result;
  try{result=render()}finally{R.renderBufferDirect=oldDirect;R.shadowMap.render=oldShadow}
  const submit=performance.now()-start;
  const reported=count(R),nonshadow={...totals.main};add(nonshadow,totals.aux);
  if(keys.some(k=>nonshadow[k]!==reported[k]))invalid??='non-shadow submission totals did not reconcile';
  const trim=m=>{const a=sortGroups(m),remaining=a.slice(30),other=zero();for(const x of remaining)add(other,x);
    return {top:a.slice(0,30),other:{groups:remaining.length,...other},distinct:a.length}};
  return {result,census:{status:invalid||'available',rows,totals,renderer_nonshadow:reported,
    root_groups:Object.fromEntries(lanes.map(k=>[k,trim(roots[k])])),
    detail_groups:Object.fromEntries(lanes.map(k=>[k,trim(groups[k])])),
    cpu_instrumented_submit_ms:Math.round(submit*100)/100,
    eye:cam.position.toArray(),projection:cam.projectionMatrix.toArray()}};
}
export function createGroupCensus(R,firstFrame){
  let last=firstFrame,census=null,timer=null,gl=null,stopped=false;
  const raw=[],max=8;
  function validMain(sc,cam){return !R.getRenderTarget()&&cam?.isPerspectiveCamera&&sc?.children?.some(o=>o.isDirectionalLight&&o.castShadow)}
  function done(){return !!census&&!!timer&&(timer.info.status!=='ready'||timer.info.issued>=max&&timer.pending===0)}
  function render(sc,cam,frame,draw){
    if(stopped||frame===last||!validMain(sc,cam))return draw();
    last=frame;
    if(!census){
      const r=collect(R,sc,cam,draw);census=r.census;
      // Initialize only after the instrumented census draw.
      gl=R.getContext();timer=gpuTimer(gl,R.capabilities.isWebGL2);return r.result;
    }
    if(!timer||timer.info.status!=='ready')return draw();
    timer.poll(raw); // Never poll the frame issuing the query.
    if(timer.info.issued>=max||!timer.begin())return draw();
    try{return draw()}finally{timer.end()}
  }
  function finish(){
    stopped=true;
    let status=timer?.info.status??'no main render';
    if(status==='ready'){
      // A disjoint after the last retrieved query invalidates the entire stop.
      try{const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
        if(gl.isContextLost())status='context lost';
        else if(!ext||gl.getParameter(ext.GPU_DISJOINT_EXT)!==false)status='disjoint';
        else if(timer.pending)status='pending timeout';
        else if(raw.length<3)status='insufficient valid samples';
        else status='available';
      }catch{status='final GPU validation failed'}
    }
    const sorted=status==='available'?[...raw].sort((a,b)=>a-b):[];
    const median=sorted.length?sorted[Math.floor(sorted.length/2)]:null;
    return {census:census??{status:'no main render'},gpu:{status,median_ms:median===null?null:Math.round(median*100)/100,
      samples:sorted.length,issued:timer?.info.issued??0,received:timer?.info.received??0,peak_pending:timer?.info.peak_pending??0,
      scope:'full renderer.render including shadow and post passes; separate frames from instrumented census'}};
  }
  return {render,finish,dispose(){stopped=true;timer?.discard()},get done(){return done()}};
}

// A single ordinary render outside the CPU-detail windows. No GPU query, no
// forced rendering, wait or framebuffer readback. GL calls are observed only
// inside this synchronous draw; if they cannot be reconciled, fail closed.
export function compactShadowWitness(R,sc,cam,render,atlasBefore,atlasAfter){
  const gl=R.getContext(),oldDirect=R.renderBufferDirect,oldShadow=R.shadowMap.render;
  const live=sc.children.filter(o=>o.isDirectionalLight&&o.castShadow);
  const near=live.find(o=>o.shadow.mapSize.x===1536&&o.shadow.mapSize.y===1536);
  const wide=live.find(o=>o.name==='Scenery depth');
  const carrier=live.find(o=>o.name==='Park cached depth');
  const media={coarse:globalThis.matchMedia?.('(pointer:coarse)').matches??null,narrow:globalThis.matchMedia?.('(max-width:720px)').matches??null};
  const targets=['main','near','wide','atlas','other_shadow','aux'],totals=Object.fromEntries(targets.map(k=>[k,zero()]));
  const rows=[],active=[],restores=[];let depth=0,invalid=null,unowned=0,shadowReported=zero();
  const fail=s=>{invalid??=s};
  const finite=n=>n===Infinity?'Infinity':n;
  const vec=o=>o?.toArray?.()??null;
  const light=o=>o?{id:o.id,name:o.name,size:vec(o.shadow.mapSize),camera:{projection:vec(o.shadow.camera.projectionMatrix),world:vec(o.shadow.camera.matrixWorld)},bias:o.shadow.bias,normal_bias:o.shadow.normalBias,auto_update:o.shadow.autoUpdate}:null;
  function path(o){const a=[];for(let p=o;p&&p!==sc;p=p.parent)a.push([p.name||p.type,p.parent?.children.indexOf(p)??-1]);return a.reverse()}
  function wrapGL(name){
    const fn=gl[name],own=Object.getOwnPropertyDescriptor(gl,name);
    if(typeof fn!=='function')return false;
    const wrapper=function(...a){if(active.length)active.at(-1).push([name,...a]);else unowned++;return fn.apply(this,a)};
    try{gl[name]=wrapper;if(gl[name]!==wrapper)return false;
      restores.push(()=>{if(own)Object.defineProperty(gl,name,own);else delete gl[name]});return true;
    }catch{return false}
  }
  // Three r160's WebGLBufferRenderer and WebGLIndexedBufferRenderer call
  // these exact four WebGL2 entry points. Extension/other calls are not
  // presumed captured: calls must independently match renderer.info deltas.
  for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'])if(!wrapGL(name))fail('GL attribution unsupported: '+name);
  if(invalid){for(const restore of restores.reverse())restore();return {result:render(),witness:{status:invalid,media,gpu:'not measured'}}}
  R.shadowMap.render=function(...a){const outer=depth===0,before=outer?count(R):null;depth++;try{return oldShadow.apply(this,a)}finally{depth--;if(outer)add(shadowReported,delta(before,count(R)))}};
  R.renderBufferDirect=function(c,w,g,m,o,group){
    const calls=[],before=count(R),range=[g.drawRange.start,finite(g.drawRange.count)],instances=o.isInstancedMesh?o.count:null;
    const lane=depth?(c===near?.shadow.camera?'near':c===wide?.shadow.camera?'wide':'other_shadow'):c===cam&&!R.getRenderTarget()?'main':'aux';
    active.push(calls);let result;
    try{result=oldDirect.apply(this,arguments)}finally{active.pop()}
    const d=delta(before,count(R));
    if(keys.some(k=>!Number.isSafeInteger(d[k])||d[k]<0))fail('counter reset or invalid');
    if(d.calls!==calls.length)fail('actual GL draw and renderer row mismatch');
    if(d.calls){
      if(rows.length>=6000)fail('draw census bound exceeded');
      else{
        const original=o.material,geo=g.attributes.position,ix=g.index;
        add(totals[lane],d);rows.push({lane,...d,owner:path(o),object:o.id,name:o.name,type:o.type,geometry:g.id,
          position:[geo?.count??null,geo?.version??null],index:ix?[ix.count,ix.version,ix.array?.BYTES_PER_ELEMENT??null]:null,
          observed_range:range,group:group?[group.start,group.count,group.materialIndex]:null,instances,
          material:m.type,material_id:m.id,source_material:Array.isArray(original)?original.map(x=>x.id):original?.id??null,
          commands:calls,cast:!!o.castShadow,receive:!!o.receiveShadow});
      }
    }
    return result;
  };
  let result;
  try{result=render()}finally{
    R.renderBufferDirect=oldDirect;R.shadowMap.render=oldShadow;
    for(const restore of restores.reverse())restore();
  }
  const reported=count(R),nonshadow={...totals.main};add(nonshadow,totals.aux);
  if(keys.some(k=>nonshadow[k]!==reported[k]))fail('non-shadow submission totals did not reconcile');
  const shadows=zero();for(const lane of ['near','wide','atlas','other_shadow'])add(shadows,totals[lane]);
  if(keys.some(k=>shadows[k]!==shadowReported[k]))fail('per-light totals did not reconcile with shadowMap.render');
  if(unowned)fail('unowned GL draws');
  const atlas=atlasAfter();
  // A ready atlas is sampled, not submitted. If a repair occurred during
  // this frame or the atlas state changed, this is NOT a settled witness.
  if(carrier&&(!atlasBefore||!atlas?.ready||atlasBefore.texture!==atlas.texture||atlasBefore.passes!==atlas.passes||atlasBefore.calls!==atlas.calls||atlasBefore.triangles!==atlas.triangles))fail('atlas changed or not fully proven');
  if(totals.other_shadow.calls||!near||!totals.near.calls||!totals.main.calls)fail('unclassified shadow/main or missing near draw');
  const compact=!!near&&near.shadow.camera.right===16.5&&!wide;
  if(!compact)fail('not compact near-only path');
  const sorted=lane=>rows.filter(x=>x.lane===lane).sort((a,b)=>b.triangles-a.triangles||b.calls-a.calls||a.object-b.object);
  // Keep the full actual command record for independent reconciliation; the
  // bounded report hashes its ordered JSON after all CPU windows have ended.
  return {result,witness:{status:invalid??'available',gpu:'not measured (GL command counts only; timer-query extension not required)',media,compact,
    lights:{near:light(near),wide:light(wide),atlas:light(carrier)},atlas_ready:!!atlas?.ready,atlas_submissions:!carrier||atlas?.ready?0:null,
    camera:{eye:vec(cam.position),quaternion:vec(cam.quaternion),projection:vec(cam.projectionMatrix),world:vec(cam.matrixWorld)},
    renderer_nonshadow:reported,renderer_shadow:shadowReported,totals,unowned,rows:rows.length,top_near:sorted('near').slice(0,24),top_main:sorted('main').slice(0,24),ordered_rows:rows}};
}
