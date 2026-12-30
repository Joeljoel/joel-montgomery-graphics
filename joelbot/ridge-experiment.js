// Loaded exclusively by the private Ridge replay button.
  function turnTargets(){
    const batch=(part,finish)=>(o,m)=>o.isInstancedMesh&&o.name===part+' '+finish&&
      m.isMeshStandardMaterial&&m.vertexColors&&o.geometry.attributes.parkMR&&
      !!m.envMap===(finish==='Alloy')&&m.customProgramCacheKey()==='park-mr-1';
    const chord=(o,m)=>!o.name&&m.isMeshPhongMaterial&&m.vertexColors&&m.transparent&&m.shininess===50;
    const foliage=[
      [3840,(o,m)=>o.name==='Rain_tree_|_folded_sprays'&&m.map&&m.customProgramCacheKey()==='pier-leaf'],
      [15720,(o,m)=>o.name==='Timber_planters'&&m.map?.isDataTexture],
    ];
    const plant=[5300,(o,m)=>o.name.startsWith('HallPlant ')&&o.geometry.index?.count===17964&&o.isInstancedMesh&&m.name==='BrushedSteel'&&m.envMap];
    return new Map([
      [12619,batch('FoldedBays','Alloy')],[15330,batch('FoldedBays','Coating')],
      [1944,(o,m)=>m.name==='Sandstone shelf 1'&&m.isMeshStandardMaterial&&m.map&&m.normalMap&&m.vertexColors],
      ...foliage,plant,[216,chord],
      [4,(o,m)=>o.name==='Pump cabin access floor'&&m.isMeshPhongMaterial&&m.map&&m.shininess===24],
      ['print',(o,m)=>m.name==='Offset print'&&m.isMeshStandardMaterial&&m.map&&m.emissiveMap===m.map],
      [6369,(o,m)=>o.geometry.type==='TubeGeometry'&&m.isMeshPhongMaterial&&m.transparent&&m.shininess===90]
    ]);
  }

// Install above the existing replay trace and unwind before that trace stops.
// Program objects and raw keys never leave this closure.
export function experiment(R){
  const gl=R.getContext(),ext=gl.getExtension('KHR_parallel_shader_compile');
  if(!ext)return {begin(){},rendered(){},tick(){},restore(){},report:()=>({
    status:'Unsupported KHR',parallel:false,submitted:0,slices:[],links:[],issued:[],violations:[]
  })};
  const undo=[],links=new Map(),issued=new Map(),slices=[],violations=[];
  let bound=null,drawn=null,serial=0,order=0,linking=null,validating=null;
  let first=null,frames=0,main=0,frame=0,raf=0,last=0,next=0,scene,camera,stopped=false;
  const fail=reason=>{if(violations.length<10)violations.push(reason)};
  function hook(obj,key,wrap){
    const d=Object.getOwnPropertyDescriptor(obj,key),old=obj[key];
    if(typeof old!=='function')throw Error('Missing '+key);
    const fn=wrap(old);
    obj[key]=fn;
    if(obj[key]!==fn)throw Error('Cannot observe '+key);
    undo.push(()=>{
      if(obj[key]!==fn){fail('hook replaced');return}
      if(d)Object.defineProperty(obj,key,d);else delete obj[key];
    });
  }
  function restore(){
    stopped=true;
    while(undo.length)try{undo.pop()()}catch{fail('restore')}
  }
  try{
    hook(gl,'linkProgram',old=>function(handle){
      const result=old.apply(this,arguments);
      if(linking){if(linking.length<2)linking.push(handle);else fail('link limit')}
      return result;
    });
    hook(gl,'getProgramInfoLog',old=>function(handle){
      const r=links.get(handle)?.row;
      if(r){
        if(!r.ready||validating!==handle||r.log)fail('unexpected log');
        r.log=++order;r.logFrame=frame;
      }else if(linking)fail('log during compile');
      return old.apply(this,arguments);
    });
    hook(gl,'useProgram',old=>function(handle){
      const result=old.apply(this,arguments);bound=handle;return result;
    });
    for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
      const count=k.startsWith('drawElements')?1:2,instances=k.endsWith('Instanced');
      hook(gl,k,old=>function(){
        const result=old.apply(this,arguments);
        if(arguments[count]>0&&(!instances||arguments[arguments.length-1]>0)){serial++;drawn=bound}
        return result;
      });
    }
    hook(R,'renderBufferDirect',old=>function(cam,world,g,m,o){
      const before=serial,result=old.apply(this,arguments);
      if(frame===1&&world&&serial>before&&!R.getRenderTarget())main+=serial-before;
      if(world&&serial>before&&links.has(drawn)&&!R.getRenderTarget()){
        const {p,key,row:r}=links.get(drawn);
        if(!issued.has(r.id)&&g.attributes.position?.count===r.v&&(g.index?.count??0)===r.i){
          const selected=R.properties.get(m).currentProgram;
          issued.set(r.id,{id:r.id,v:r.v,i:r.i,frame,draw:++order,instanced:!!o.isInstancedMesh,
            exact:selected===p&&p.program===drawn&&typeof key==='string'&&p.cacheKey===key});
        }
      }
      return result;
    });
  }catch(error){restore();throw error}

  const wanted=turnTargets(),found=new Map(),pending=new Set(),stack=[];
  const indices=new Map([[12619,25704],[15330,26928],[1944,5106],[3840,11520],
    [15720,25080],[5300,17964],[216,0],[4,6],['print',6],[6369,36864]]);
  let retry=0,passes=0;
  function match(o){
    if(!o.isMesh||!o.material?.visible||!o.layers.test(camera.layers))return;
    const g=o.geometry,n=g.attributes.position?.count;
    const key=n===4&&o.material.name==='Offset print'?'print':n;
    if((g.index?.count??0)===indices.get(key)&&wanted.get(key)?.(o,o.material))return key;
  }
  function tick(step){
    const now=performance.now();
    if(stopped||violations.length||!scene||!last||raf<=last||raf-last>20||raf<next||now-raf>10||
       step>=1959||gl.isContextLost()||R.getRenderTarget())return;
    next=raf+32;
    for(const p of pending){
      if(!p.program){fail('disposed');return}
      if(gl.getProgramParameter(p.program,ext.COMPLETION_STATUS_KHR)!==true)continue;
      const r=links.get(p.program)?.row;
      if(r){r.ready=++order;r.readyFrame=frame}
      pending.delete(p);validating=p.program;
      try{p.getUniforms()}finally{validating=null}
      return;
    }
    if(pending.size||!wanted.size)return;
    if(!found.size){
      if(!stack.length){
        if(passes>=4||now<retry)return;
        stack.push(scene);passes++;
      }
      for(let n=0;stack.length&&n<1024;n++){
        const o=stack.pop(),key=match(o);
        if(key!==undefined)found.set(key,o);
        for(const child of o.children)stack.push(child);
        if(n%64===63&&performance.now()-now>=1)break;
      }
      if(!stack.length)retry=now+1200;
      return;
    }
    for(const key of wanted.keys()){
      const mesh=found.get(key);if(!mesh)continue;
      found.delete(key);
      let root=mesh;while(root.parent)root=root.parent;
      if(root!==scene||match(mesh)!==key)continue;
      const m=mesh.material,side=m.side,before=R.info.programs.length;
      const v=mesh.geometry.attributes.position.count,i=indices.get(key),handles=[];
      linking=handles;
      try{R.compile({traverseVisible(){},traverse(visit){visit(mesh)}},camera,scene)}
      finally{m.side=side;linking=null}
      const count=R.info.programs.length-before;
      slices.push({frame,v,i,links:handles.length,ms:performance.now()-now});
      if(count!==handles.length||count>(v===6369?2:1)){fail('link count');return}
      for(let j=before;j<R.info.programs.length;j++){
        const p=R.info.programs[j];
        if(!handles.includes(p.program)||links.has(p.program)){fail('link mismatch');return}
        links.set(p.program,{p,key:p.cacheKey,row:{id:p.id,v,i,frame,link:++order}});
        pending.add(p);
      }
      const current=R.properties.get(m).currentProgram;
      if(current)pending.add(current);
      wanted.delete(key);return;
    }
  }
  return {
    begin(time){frame++;last=raf;raf=time;scene=camera=null},
    rendered(world,cam){
      if(!R.getRenderTarget())frames++;
      if(frame===1&&!first&&!R.getRenderTarget())first={frame,firstMain:main,draws:serial,calls:R.info.render.calls,triangles:R.info.render.triangles};
      if(world?.isScene&&world.fog?.isFog&&world.fog.near===62&&world.fog.far===165&&!R.getRenderTarget()){
        scene=world;camera=cam;
      }
    },
    tick,restore,
    report(){return {status:violations.length?'Hold':'KHR available',parallel:true,first,frames,submitted:slices.length,
      slices,links:Array.from(links.values(),x=>x.row),issued:[...issued.values()],violations}}
  };
}
