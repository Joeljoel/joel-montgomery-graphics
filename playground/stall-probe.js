// Explicit Gallery hitch-detail benchmark only. This observes existing CPU wall
// time; it never issues WebGL queries, sync calls, state changes or extra draws.
// Per-call timing can perturb Safari pacing, so don't compare instrumented FPS
// directly with an ordinary Gallery benchmark.
const operations=[
  'bufferData','bufferSubData','texImage2D','texSubImage2D','texImage3D','texSubImage3D',
  'texStorage2D','texStorage3D','compressedTexImage2D','compressedTexSubImage2D','generateMipmap',
  'compileShader','linkProgram','getProgramParameter','getShaderParameter','getProgramInfoLog','getShaderInfoLog',
  'drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements',
  'bindBuffer','bindTexture','bindVertexArray','vertexAttribPointer','vertexAttribIPointer',
  'useProgram','clear','blitFramebuffer','checkFramebufferStatus'
];
// Keep upload counts even below clock resolution. A burst of bufferData
// during projection can otherwise look just like routine bufferSubData.
const shaderOps=new Set(['compileShader','linkProgram','getProgramParameter','getShaderParameter','getProgramInfoLog','getShaderInfoLog']);
const drawOps=new Set(['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements']);
const uploadOps=new Set(operations.slice(0,11));
const opClass=k=>shaderOps.has(k)?'shader':drawOps.has(k)?'draw':uploadOps.has(k)?'upload':'state';
const types=new Set(('Mesh InstancedMesh SkinnedMesh BatchedMesh Line LineSegments Points Sprite '+
  'MeshBasicMaterial MeshPhongMaterial MeshLambertMaterial MeshStandardMaterial MeshPhysicalMaterial '+
  'MeshDepthMaterial MeshDistanceMaterial ShaderMaterial RawShaderMaterial SpriteMaterial PointsMaterial '+
  'LineBasicMaterial BufferGeometry InstancedBufferGeometry PlaneGeometry BoxGeometry SphereGeometry '+
  'CylinderGeometry CircleGeometry TorusGeometry').split(' '));
const regions=new Set(['ReedwaterPassage asset','Pond floor and growth','Pond island grass','Shoals_route',
  'Canopy_east','Canopy_west','Planting_east','Planting_west','Divide asset','Foliage',
  'Canopy Court terrain','WestOutcrop','Promenade asset','Substation','Gallery washroom',
  'Gallery lining','Pressure machinery','Filter Works plant','PumpKit asset',
  'Sandstone · Basin Plaza rock banking and wave toes','Hub splash pad','Joelbot asset']);
const round=x=>Math.round(x*10)/10;
const numeric=x=>Number.isSafeInteger(x)?x:null;
const tag=x=>[types.has(x?.type)?x.type:'other',numeric(x?.id)];
function identity(g,m,o) {
  let region=null;
  for(let x=o,i=0;x&&i<12;x=x.parent,i++)if(regions.has(x.name)){region=x.name;break}
  return {object:tag(o),material:tag(m),geometry:tag(g),region,
    vertices:numeric(g?.attributes?.position?.count),indices:numeric(g?.index?.count),
    instances:o?.isInstancedMesh?numeric(o.count):null};
}
// Bounded by constant limits regardless of the number of frames or submissions.
function top(list,row,limit) {
  if(list.length===limit&&row.ms<=list[list.length-1].ms)return;
  list.push(row);list.sort((a,b)=>b.ms-a.ms);
  if(list.length>limit)list.pop();
}
function stats(table,key,ms) {
  const s=table[key]??={calls:0,ms:0,max:0};
  s.calls++;s.ms+=ms;s.max=Math.max(ms,s.max);
}
function rounded(table) {
  return Object.fromEntries(Object.entries(table).map(([key,s])=>[key,{calls:s.calls,ms:round(s.ms),max:round(s.max)}]));
}
export function installStallProbe(R,clock=()=>performance.now()) {
  const gl=R.getContext(),undo=[],missing=[];
  let frame=null,scope='setup',drawId=null;
  // Restore a property exactly, including inherited methods. On failure to
  // install an optional hook, report it; do not leave a half-installed hook.
  function wrap(target,key,body) {
    const original=target?.[key],descriptor=target&&Object.getOwnPropertyDescriptor(target,key);
    if(typeof original!=='function'){missing.push(key);return false}
    function replacement(){return body.call(this,original,arguments)}
    try{target[key]=replacement}catch{}
    if(target[key]!==replacement){missing.push(key);return false}
    undo.push(()=>{if(target[key]!==replacement)return;
      if(descriptor)Object.defineProperty(target,key,descriptor);else delete target[key]});
    return true;
  }
  for(const name of operations)wrap(gl,name,function(fn,args){
    const f=frame;if(!f)return fn.apply(this,args);
    const t=clock();
    try{return fn.apply(this,args)}finally{
      const ms=clock()-t;
      stats(f.gl,name,ms);stats(f.glGroup,opClass(name),ms);stats(f.glScope,scope,ms);
      if(ms>=2)top(f.slowGL,{op:name,scope,draw:drawId,ms},8);
    }
  });
  wrap(R.shadowMap,'render',function(fn,args){
    const f=frame;if(!f)return fn.apply(this,args);
    const prev=scope,t=clock();scope='shadow.setup';
    try{return fn.apply(this,args)}finally{f.shadowMs+=clock()-t;scope=prev}
  });
  // Three's temporary occlusion wrappers are installed inside this hook and
  // restore it; a culled object never calls the hook. A direct call's CPU time
  // contains its own GL events, so they must not be added together.
  wrap(R,'renderBufferDirect',function(fn,args){
    const f=frame;if(!f)return fn.apply(this,args);
    const scene=args[1],g=args[2],m=args[3],o=args[4],prev=scope,lastId=drawId;
    scope=scene===null||prev.startsWith('shadow.')?'shadow.draw':R.getRenderTarget?.()?'target.draw':'main.draw';
    drawId=++f.draws;
    const t=clock(),programs=R.info.programs?.length;
    try{return fn.apply(this,args)}finally{
      const ms=clock()-t;
      stats(f.direct,scope,ms);
      if(ms>=8)top(f.slowDraw,{scope,draw:drawId,ms,programsBefore:programs??null,
        programsAfter:R.info.programs?.length??null,...identity(g,m,o)},6);
      scope=prev;drawId=lastId;
    }
  });
  const programs=R.info.programs;
  // r160 acquires programs by push, but net count can be unchanged on release.
  const hasAcquisitionHook=Array.isArray(programs)&&!Object.hasOwn(programs,'push')&&wrap(programs,'push',function(fn,args){
    if(frame)frame.programAcquisitions+=args.length;
    return fn.apply(this,args);
  });
  return {
    begin(){
      frame={gl:{},glGroup:{},glScope:{},direct:{},slowGL:[],slowDraw:[],draws:0,shadowMs:0,
        geometriesBefore:R.info.memory?.geometries??null,texturesBefore:R.info.memory?.textures??null,
        programAcquisitions:0,programsBefore:R.info.programs?.length??null};
      scope='setup';drawId=null;
    },
    end(){
      const f=frame;frame=null;scope='setup';drawId=null;
      if(!f)return null;
      // Retain the raw bounded frame briefly; compact/round only after a
      // measured window, so per-frame JSON churn itself doesn't create stalls.
      f.programsAfter=R.info.programs?.length??null;
      if(!hasAcquisitionHook||programs!==R.info.programs)f.programAcquisitions=null;
      return f;
    },
    summarize(f){
      if(!f)return null;
      return {shadow_cpu_ms:round(f.shadowMs),programs_before:f.programsBefore,programs_after:f.programsAfter,
        program_acquisitions:f.programAcquisitions,geometries_before:f.geometriesBefore,textures_before:f.texturesBefore,
        gl_groups:rounded(f.glGroup),gl_ops:rounded(Object.fromEntries(Object.entries(f.gl).filter(([k,v])=>uploadOps.has(k)||v.ms>=2))),
        gl_scope:rounded(f.glScope),direct:rounded(f.direct),
        slow_gl:f.slowGL.map(x=>({...x,ms:round(x.ms)})),
        slow_draws:f.slowDraw.map(x=>({...x,ms:round(x.ms)}))};
    },
    stop(){
      frame=null;for(const restore of undo.reverse())restore();undo.length=0;
    },
    metadata(){
      return {missing,acquisitions_supported:!!hasAcquisitionHook,
        settling:'First draw, highest submit and longest following draw gap before measurement, deduplicated. Times from resume. Last gap can end at the first measured draw. No gap across stops. First observed here does not imply cold GPU resources.',
        note:'CPU wall time only, includes browser/driver waits inside observed calls. GL and direct totals overlap; direct calls also overlap shadow render. Scope setup includes projection-stage uploads and render work outside direct draws. gl_ops keeps all observed uploads and other totals >=2ms. Individual thresholds are 2ms GL and 8ms direct. Instrumentation is opt-in and may perturb pacing. No GPU elapsed-time claim; unknown unwrapped WebGL calls or CPU work remain possible.'};
    }
  };
}
