// Private r160 diagnostic. Never export names supplied by objects, custom shader
// text, defines or raw cache keys. Compare bounded keys locally at copy time.
const LIMIT=512, KEY_LIMIT=4096;
const classes=new Set(('Mesh InstancedMesh SkinnedMesh BatchedMesh Line LineSegments Points Sprite '+
  'MeshBasicMaterial MeshPhongMaterial MeshLambertMaterial MeshStandardMaterial MeshPhysicalMaterial '+
  'MeshDepthMaterial MeshDistanceMaterial ShaderMaterial RawShaderMaterial SpriteMaterial PointsMaterial '+
  'LineBasicMaterial BufferGeometry InstancedBufferGeometry PlaneGeometry BoxGeometry SphereGeometry '+
  'CylinderGeometry CircleGeometry TorusGeometry').split(' '));
const groups=new Set(['Substation','Souvenirs service bay','Stage rig','Gallery washroom','Park visitor hub',
  'Joelbot asset','GuestAdult Helmet','GuestKid Helmet','GuestAdult Hull','GuestKid Hull',
  'Hub splash pad','Splash pad water','Souvenirs rolling display','Filter Works opening beacon']);
function owner(o,m,g){
  let region=null;
  for(let n=o,i=0;n&&i<12;n=n.parent,i++)if(groups.has(n.name)){region=n.name;break}
  const tag=x=>[classes.has(x.type)?x.type:'other',Number.isSafeInteger(x.id)?x.id:null];
  return {object:tag(o),material:tag(m),geometry:tag(g),region,vertices:g.attributes.position?.count,
    mapped:!!m.map,vertexColors:!!m.vertexColors,instanced:!!(o.isInstancedMesh||g.isInstancedBufferGeometry)};
}

// WebGLPrograms.getProgramCacheKey appends parameters after shader ID(s)
// and variable defines. The custom suffix may itself contain many commas.
// Mask only scene lighting, shadow and fog fields. Keep material.useFog.
function describe(row,keys,families){
  const {raw,...out}=row;
  if(raw===null)return out;
  if(!keys.has(raw))keys.set(raw,row.id);
  out.key=keys.get(raw);
  const a=raw.split(','),p=a.findIndex(v=>/^(lowp|mediump|highp)$/.test(v));
  if(p<1||a.length<p+52||!['srgb','srgb-linear'].includes(a[p+1])||!['srgb','srgb-linear'].includes(a[p+50])||
     !['','true','false'].includes(a[p+28])||
     !a.slice(p+32,p+44).every(v=>/^\d+$/.test(v))||!/^\d+$/.test(a[p+49]))return out;
  const bits=+a[p+49];
  out.lights=a.slice(p+32,p+43).map(Number);
  out.shadow=!!(bits&512);out.shadowType=+a[p+43];
  out.fog=bits&1?(a[p+28]==='true'?'exp2':'linear'):'none';
  out.useFog=!!(bits&2);
  a[p+28]='';a.fill('',p+32,p+44);a[p+49]=bits&~513;
  const family=a.join(',');
  if(!families.has(family))families.set(family,row.id);
  out.family=families.get(family);
  return out;
}

export function startProgramTrace(R,slowCall,createUploads){
  const programs=R.info.programs,direct=R.renderBufferDirect,gl=R.getContext();
  if(!Array.isArray(programs)||!Object.isExtensible(programs)||Object.hasOwn(programs,'push')||
     !Object.getOwnPropertyDescriptor(R,'renderBufferDirect')?.writable||
     typeof direct!=='function'||!R.properties?.get)return null;
  const rows=[],frames=[],undo=[],missing=[];
  const uploads=createUploads?.(R,owner);
  let frame=null,seq=0,added=0,outside=0,overflow=0,droppedFrames=0,changed=false;
  const rejectUploadKey=Symbol.for('joelbot.occludedUploadTrace');
  const rejectUpload=(g,o)=>{if(frame)uploads?.reject(g,o)};
  Object.defineProperty(rejectUpload,rejectUploadKey,{value:true});
  let rejectUploadObserved=false;
  if(uploads?.reject&&!Object.hasOwn(R,rejectUploadKey)){
    try{
      Object.defineProperty(R,rejectUploadKey,{value:rejectUpload,configurable:true});
      rejectUploadObserved=Object.getOwnPropertyDescriptor(R,rejectUploadKey)?.value===rejectUpload;
      if(rejectUploadObserved)undo.push(()=>{if(Object.getOwnPropertyDescriptor(R,rejectUploadKey)?.value===rejectUpload)delete R[rejectUploadKey]});
    }catch{}
  }
  // The upload trace can also see first use of programs linked under cover.
  // Only join an existing log call to its exact selected WebGLProgram.
  const uses=[],useLimit=24;
  let shaderCalls,logHandle,childCalls=0,observedLogs=0,unmatchedLogs=0,setupLogs=0;
  function retainUse(g,m,o,scene,elapsed,calls){
    const log=shaderCalls.getProgramInfoLog;
    observedLogs+=log.calls;
    const p=R.properties.get(m).currentProgram;
    if(log.calls!==1||!logHandle||p?.program!==logHandle||changed||programs!==R.info.programs){
      unmatchedLogs+=log.calls;return;
    }
    if(uses.length===useLimit&&log.ms<=uses.at(-1).ms)return;
    const pass=scene===null?'shadow':R.getRenderTarget()?'target':'main';
    uses.push({frame,ms:log.ms,id:p.id,drawMs:elapsed,calls,issued:calls>0,pass,...owner(o,m,g),
      indices:g.index?.count??null,transparent:!!m.transparent,normalMap:!!m.normalMap});
    uses.sort((a,b)=>b.ms-a.ms);
    if(uses.length>useLimit)uses.pop();
  }
  function useReport(){
    // r160 getParameters has already cached this extension (including null)
    // before the first allocation. Never request it on an empty/replaced cache.
    const stable=!changed&&programs===R.info.programs&&programs.length>0;
    return {parallel:stable?(R.extensions?.has?.('KHR_parallel_shader_compile')??null):null,
      idle:typeof requestIdleCallback==='function'&&typeof cancelIdleCallback==='function',
      observedLogs,unmatchedLogs,setupLogs,omitted:observedLogs-unmatchedLogs-uses.length,limit:useLimit,
      draws:uses.map(({frame:f,...r})=>({...r,seq:f.seq,xyz:f.xyz,camera:f.camera,
        submitMs:f.submitMs,nextGapMs:f.nextGapMs,added:f.added,pending:f.pending})),
      note:'Largest CPU getProgramInfoLog calls inside direct submissions. Join id to rows for allocation seq. calls=0 means preparation without a draw. setupLogs counts frame logs outside direct calls. No GPU timing or proof of savings.'};
  }
  const initial=programs.length;
  function record(program,pass){
    if(rows.length===LIMIT){overflow++;return}
    const key=program.cacheKey;
    rows.push({id:program.id,seq:frame?.seq??null,pass,
      raw:typeof key==='string'&&key.length<=KEY_LIMIT?key:null});
  }
  for(const program of programs)record(program,'initial');

  // r160 acquireProgram pushes once per allocation. Release can swap/pop
  // within a frame, so a net length delta isn't an allocation count.
  const push=programs.push;
  function acquire(program){
    const result=push.apply(this,arguments);
    if(frame){frame.added++;added++}else outside++;
    record(program,frame?'unassigned':'outside');
    return result;
  }
  Object.defineProperty(programs,'push',{value:acquire,configurable:true,writable:true});

  // Installed inside the game's temporary culling wrappers. The program-only
  // path allocates nothing on a hit. Check actual selected program after submission
  // so e.g. nested draws or startup compile cannot borrow another draw's owner.
  function draw(cam,scene,g,m,o,group){
    if(!frame||(!uploads&&rows.length===LIMIT))return direct.call(this,cam,scene,g,m,o,group);
    const mark=uploads?.mark();
    const first=rows.length,calls=R.info.render.calls,outer=shaderCalls,t=performance.now();
    const previousLog=logHandle,previousCalls=childCalls;
    shaderCalls=null;logHandle=null;childCalls=0;
    try{
      const result=direct.call(this,cam,scene,g,m,o,group);
      if(rows.length!==first){
        const dt=performance.now()-t,id=R.properties.get(m).currentProgram?.id;
        for(let i=first;i<rows.length;i++){
          const row=rows[i];
          if(row.pass!=='unassigned'||row.id!==id)continue;
          row.pass=scene===null?'shadow':R.getRenderTarget()?'target':'main';
          row.drawMs=dt;row.calls=R.info.render.calls-calls;row.shaderCalls=shaderCalls;
          Object.assign(row,owner(o,m,g));
        }
      }
      if(uploads&&shaderCalls?.getProgramInfoLog)retainUse(g,m,o,scene,performance.now()-t,R.info.render.calls-calls-childCalls);
      uploads?.draw(mark,scene,g,m,o);
      return result;
    }finally{
      if(uploads&&outer!==undefined)childCalls=previousCalls+R.info.render.calls-calls;
      shaderCalls=outer;logHandle=previousLog;
    }
  }
  R.renderBufferDirect=draw;

  // Time only calls Three already makes. Reuse the hitch report's slow
  // call sink, including its threshold. Count uploads before direct draws too.
  function count(stats,name,ms){
    const stat=stats[name]??={calls:0,ms:0};
    stat.calls++;stat.ms+=ms;
  }
  const shaderOps=['compileShader','linkProgram','getProgramParameter','getShaderParameter','getProgramInfoLog','getShaderInfoLog'];
  for(const name of ['bufferData','bufferSubData','texImage2D','texSubImage2D','generateMipmap',...shaderOps]){
    const shader=shaderOps.includes(name);
    const fn=gl[name],descriptor=Object.getOwnPropertyDescriptor(gl,name);
    if(typeof fn!=='function'){missing.push(name);continue}
    function timed(){
      const t=performance.now();
      try{return fn.apply(this,arguments)}finally{
        const ms=performance.now()-t;
        if(frame){
          count(frame.gl,name,ms);
          if(uploads&&!shader&&name!=='generateMipmap')uploads.call(name,arguments,ms);
          if(uploads&&name==='getProgramInfoLog'){
            if(shaderCalls===undefined)setupLogs++;else logHandle=arguments[0];
          }
          if(shader&&shaderCalls!==undefined)count(shaderCalls??={},name,ms);
        }
        if(ms>=2)slowCall?.(name,ms);
      }
    }
    try{gl[name]=timed}catch{}
    if(gl[name]!==timed){missing.push(name);continue}
    undo.push(()=>{
      if(gl[name]!==timed)return;
      if(descriptor)Object.defineProperty(gl,name,descriptor);else delete gl[name];
    });
  }
  return {
    begin(){
      uploads?.begin(seq+1);
      if(R.info.programs!==programs)changed=true;
      const {memory}=R.info;
      frame={seq:++seq,added:0,gl:{},programsBefore:programs.length,
        geometriesBefore:memory.geometries,texturesBefore:memory.textures};
    },
    end(submitMs,club){
      const current=frame;frame=null;
      current.submitMs=submitMs;
      if(current.added||uploads){
        const {memory,render}=R.info;
        current.programs=programs.length;
        current.geometries=memory.geometries;current.textures=memory.textures;
        current.calls=render.calls;current.triangles=render.triangles;
      }
      uploads?.end(current);
      if(current.added){
        if(club?.inside)current.lift={height:club.car.h,buried:club.buried,ride:club.ride};
        if(frames.length<LIMIT)frames.push(current);else droppedFrames++;
      }
      return current;
    },
    stop(){
      uploads?.clear();
      if(R.renderBufferDirect===draw)R.renderBufferDirect=direct;
      if(programs.push===acquire)delete programs.push;
      for(const restore of undo)restore();
    },
    report(){
      const keys=new Map(),families=new Map();
      const unassigned=rows.filter(r=>r.pass==='unassigned').length;
      return {limit:LIMIT,observedFrames:seq,initial,added,outside,overflow,droppedFrames,unassigned,missing,
        ...(uploads&&{uploads:uploads.report(),occlusionUploadsObserved:rejectUploadObserved,programLogs:useReport()}),
        cacheChanged:changed||R.info.programs!==programs,
        rows:rows.map(r=>describe(r,keys,families)),frames:frames.slice(),
        lightsOrder:'directional,point,spot,spotMaps,hemi,rect,directionalShadow,pointShadow,spotShadow,spotShadowMaps,probes',
        note:'seq joins submitting frame. Frames list only allocations. Counts include repeated keys. Overflow counts omitted rows including initial/outside. key and family are first retained IDs for exact and scene-normalized r160 keys. Missing flags mean unknown. CPU ms overlap. drawMs includes program selection through direct return, calls=0 means no draw issued. GL totals cover observed calls in the frame, including pre-draw uploads.'};
    }
  };
}
