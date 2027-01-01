// v1720 Wave detail row 24175 only ("Canopy detail 94008": cell 2,0 bake, 23,808 vertices,
// 94,008 indices, 31,336 triangles). Main-colour draw only: one original-order drawRange
// window, computed from conservative per-128-triangle local boxes, applied for exactly the
// one renderBufferDirect call that follows this mesh's own onBeforeRender, and always put
// back in finally. No geometry/index/bounds/flag/pass changes. Every doubt keeps the full draw.
//
// Factory takes the project's three namespace so this file has no import and can be unit
// tested with any three build. In the project: createWaveCanopyPrefix(T).
export const WAVE_PREFIX=Object.freeze({
  tag:'Canopy detail 94008',key:'onBeforeCompile(){}|wave-leaf-1',
  vertices:23808,indices:94008,block:128,margin:.08,eyeClear:1,near:.06,far:235
});
const TRI=WAVE_PREFIX.block*3;
const ATTRS={position:['Float32Array',3,false],normal:['Float32Array',3,false],color:['Float32Array',3,false],leafRoughness:['Uint8Array',1,true]};
// The known leaf hook only adds a varying in begin_vertex and changes fragment colour. A
// hook whose source touches vertex position/projection/instancing is never this hook.
const vertexMotion=/transformed|project_vertex|mvPosition|gl_Position|instanceMatrix|displacement|morph|skin|\bposition\b/;

export function createWaveCanopyPrefix(T,ordinary=null){
  const rigid=Symbol.for('joelbot.occlusionRigid');
  const fresh=()=>({sig:new Float64Array(48).fill(NaN),frustum:new T.Frustum(),pv:new T.Matrix4()});

  // Local-space conservative boxes over the ACTUAL ordered index positions.
  function* boxSteps(p,ix){
    const P=p.array,I=ix.array,n=I.length,N=p.count,m=WAVE_PREFIX.margin,boxes=[];
    if(n%3)return null;
    for(let s=0;s<n;s+=TRI){
      const e=Math.min(n,s+TRI);
      let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
      for(let i=s;i<e;i++){
        const id=I[i];if(!(id<N))return null;
        const j=id*3,x=P[j],y=P[j+1],z=P[j+2];
        if(!Number.isFinite(x+y+z))return null;
        if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;
      }
      if(![x0,y0,z0,x1,y1,z1].every(Number.isFinite))return null;
      boxes.push(new T.Box3(new T.Vector3(x0-m,y0-m,z0-m),new T.Vector3(x1+m,y1+m,z1+m)));yield;
    }
    return boxes.length?boxes:null;
  }
  // Source tests can use the synchronous helper; production admission never does.
  function buildBoxes(p,ix){const run=boxSteps(p,ix);for(;;){const n=run.next();if(n.done)return n.value}}
  const GROUP=8, pause=()=>new Promise(r=>setTimeout(r,0));
  function groupedBoxes(boxes){const groups=[];for(let lo=0;lo<boxes.length;lo+=GROUP){const hi=Math.min(boxes.length,lo+GROUP),box=boxes[lo].clone();for(let i=lo+1;i<hi;i++)box.union(boxes[i]);groups.push({lo,hi,box});}return groups;}
  // 31 coarse boxes prune most of the 245 fine tests at the actual Wave pose.
  function groupedSpan(boxes,groups,f){let first=-1,last=-1;for(const q of groups){if(!f.intersectsBox(q.box))continue;for(let i=q.lo;i<q.hi;i++)if(f.intersectsBox(boxes[i])){first=i;break}if(first>=0)break;}if(first<0)return null;for(let j=groups.length-1;j>=0;j--){const q=groups[j];if(q.hi<=first||!f.intersectsBox(q.box))continue;for(let i=q.hi-1;i>=Math.max(q.lo,first);i--)if(f.intersectsBox(boxes[i])){last=i;break}if(last>=0)break;}return last>=first?[first,last]:null;}

  // First and last block that can touch the frustum. Touching a plane counts as visible.
  // null: nothing visible, or anything invalid -> caller keeps the full draw.
  function visibleSpan(boxes,f){
    const n=boxes.length;let a=-1,b=-1;
    for(let i=0;i<n;i++)if(f.intersectsBox(boxes[i])){a=i;break}
    if(a<0)return null;
    for(let i=n-1;i>=a;i--)if(f.intersectsBox(boxes[i])){b=i;break}
    return [a,b];
  }

  function standardCamera(camera){
    const e=camera.projectionMatrix.elements,w=camera.matrixWorld.elements,v=camera.matrixWorldInverse.elements;
    if(!camera.isPerspectiveCamera||camera.isArrayCamera||camera.near!==WAVE_PREFIX.near||camera.far!==WAVE_PREFIX.far||
       camera.zoom!==1||camera.view?.enabled||!(camera.fov>0&&camera.fov<=100)||!(camera.aspect>0&&camera.aspect<=3))return false;
    for(let i=0;i<16;i++)if(!Number.isFinite(e[i])||!Number.isFinite(w[i])||!Number.isFinite(v[i]))return false;
    if(e[2]||e[3]||e[6]||e[7]||e[11]!==-1||e[15]||Math.abs(e[8])>1||Math.abs(e[9])>1||
       e[10]!==-(WAVE_PREFIX.far+WAVE_PREFIX.near)/(WAVE_PREFIX.far-WAVE_PREFIX.near)||
       e[14]!==-2*WAVE_PREFIX.far*WAVE_PREFIX.near/(WAVE_PREFIX.far-WAVE_PREFIX.near))return false;
    // The inverse the renderer will actually use must be this camera's world matrix's inverse.
    for(let r=0;r<4;r++)for(let c=0;c<4;c++){
      let s=0;for(let k=0;k<4;k++)s+=w[r+4*k]*v[k+4*c];
      if(Math.abs(s-(r===c?1:0))>1e-6)return false;
    }
    return true;
  }
  function pureTranslation(a){
    for(let i=0;i<16;i++){if(!Number.isFinite(a[i]))return false;if(i<12||i===15){if(a[i]!==(i%5===0?1:0))return false}}
    return true;
  }
  // Frustum of projection * view * model, rebuilt only when one of the three changes.
  function frustumFor(c,camera,mesh){
    const s=c.view.sig,P=camera.projectionMatrix.elements,V=camera.matrixWorldInverse.elements,M=mesh.matrixWorld.elements;
    let same=true;
    for(let i=0;i<16;i++)if(s[i]!==P[i]||s[16+i]!==V[i]||s[32+i]!==M[i]){same=false;break}
    if(!same){
      for(let i=0;i<16;i++){s[i]=P[i];s[16+i]=V[i];s[32+i]=M[i]}
      c.view.pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
      c.view.frustum.setFromProjectionMatrix(c.view.pv);
    }
    return c.view.frustum;
  }

  function ordinaryMaterial(m){
    return !!m&&!Array.isArray(m)&&m.isMeshPhongMaterial&&m.visible&&m.side===T.FrontSide&&!m.transparent&&m.opacity===1&&
      m.depthWrite&&m.depthTest&&m.colorWrite&&!m.alphaTest&&!m.alphaHash&&!m.alphaToCoverage&&!m.displacementMap&&
      !m.transmission&&!m.clippingPlanes?.length&&!m.stencilWrite&&!m.wireframe&&!m.polygonOffset&&!m.precision&&
      m.depthFunc===T.LessEqualDepth&&m.blending===T.NormalBlending&&m.onBeforeRender===T.Material.prototype.onBeforeRender;
  }
  function attrOk(a,name,count){
    const [type,size,norm]=ATTRS[name];
    return !!a&&a.constructor===T.BufferAttribute&&!a.isInterleavedBufferAttribute&&!a.isInstancedBufferAttribute&&
      a.array?.constructor?.name===type&&a.itemSize===size&&a.normalized===norm&&a.count===count&&a.version===0;
  }

  // Everything that must still be exactly as admitted. Any difference: full draw.
  function live(c,R,scene,camera,group){
    const {mesh,g,m}=c;
    if(globalThis.__waveCanopyPrefix===false||c.dead)return false;
    if(ordinary){try{if(ordinary()!==true)return false}catch{return false}}
    if(c.R&&R!==c.R)return false;
    if(!R||typeof R.render!=='function'||typeof R.renderBufferDirect!=='function'||typeof R.shadowMap?.render!=='function'||
       typeof R.getRenderTarget!=='function'||R.getRenderTarget()!==null||R.xr?.isPresenting)return false;
    if(!scene?.isScene||scene.overrideMaterial||group||!camera)return false;
    let up=mesh;while(up&&up!==scene)up=up.parent;if(!up)return false;
    if(mesh.geometry!==g||mesh.material!==m||mesh.constructor!==T.Mesh||mesh.isInstancedMesh||mesh.isSkinnedMesh||mesh.isBatchedMesh||
       !mesh.castShadow||!mesh.receiveShadow||mesh.customDepthMaterial||mesh.customDistanceMaterial||
       mesh.onBeforeShadow!==T.Object3D.prototype.onBeforeShadow||mesh.onAfterShadow!==T.Object3D.prototype.onAfterShadow||
       mesh.onBeforeRender!==c.hook||mesh.onAfterRender!==c.after)return false;
    const r=g.drawRange;
    if(g.groups.length||r.start!==0||r.count!==Infinity||Object.keys(g.morphAttributes).length||g.isInstancedBufferGeometry)return false;
    const names=Object.keys(g.attributes);
    if(names.length!==4||names.some(k=>!(k in ATTRS)||g.attributes[k]!==c.attrs[k]||c.attrs[k].array!==c.arrays[k])||
       !attrOk(c.attrs.position,'position',WAVE_PREFIX.vertices)||!attrOk(c.attrs.normal,'normal',WAVE_PREFIX.vertices)||
       !attrOk(c.attrs.color,'color',WAVE_PREFIX.vertices)||!attrOk(c.attrs.leafRoughness,'leafRoughness',WAVE_PREFIX.vertices))return false;
    const ix=g.index;
    if(ix!==c.ix||ix.array!==c.ixArray||ix.version!==0||ix.count!==WAVE_PREFIX.indices)return false;
    if(!ordinaryMaterial(m)||m.onBeforeCompile!==c.compile||m.customProgramCacheKey!==c.keyFn||m.customProgramCacheKey()!==WAVE_PREFIX.key||
       m.onBeforeCompile[rigid]!==true)return false;
    if(!pureTranslation(mesh.matrixWorld.elements)||!standardCamera(camera))return false;
    // Near / inside the row: keep everything.
    const e=camera.matrixWorld.elements,t=mesh.matrixWorld.elements,k=WAVE_PREFIX.eyeClear,w=c.whole;
    if(e[12]>w.min.x+t[12]-k&&e[12]<w.max.x+t[12]+k&&e[13]>w.min.y+t[13]-k&&e[13]<w.max.y+t[13]+k&&
       e[14]>w.min.z+t[14]-k&&e[14]<w.max.z+t[14]+k)return false;
    return true;
  }

  // Only the window while this one draw is in flight. Nested render / shadow / direct calls see
  // the original range. Any range they leave behind is theirs to keep. Restored in finally.
  function drawWindow(R,g,start,count,draw,receiver,args){
    const render=R.render,depth=R.shadowMap.render,direct=R.renderBufferDirect;
    let full={start:0,count:Infinity},windowed=true;
    const fullCall=(fn,ctx,a)=>{
      const keep={start:g.drawRange.start,count:g.drawRange.count};
      g.setDrawRange(full.start,full.count);
      try{return fn.apply(ctx,a)}
      finally{
        const {start:s,count:n}=g.drawRange;
        if(s!==full.start||n!==full.count){full={start:s,count:n};windowed=false}
        if(windowed)g.setDrawRange(keep.start,keep.count);
      }
    };
    const nestedRender=function(){return fullCall(render,this,arguments)},
      nestedDepth=function(){return fullCall(depth,this,arguments)},
      nestedDirect=function(){return fullCall(direct,this,arguments)};
    try{
      R.render=nestedRender;R.shadowMap.render=nestedDepth;R.renderBufferDirect=nestedDirect;
      g.setDrawRange(start,count);
      return draw.apply(receiver,args);
    }finally{
      g.setDrawRange(full.start,full.count);
      if(R.render===nestedRender)R.render=render;
      if(R.shadowMap.render===nestedDepth)R.shadowMap.render=depth;
      if(R.renderBufferDirect===nestedDirect)R.renderBufferDirect=direct;
    }
  }

  // Returns {ok:true,claim} or {ok:false,reason}. Call only after index packing has committed.
  function register(mesh,prepared=null){
    const no=reason=>({ok:false,reason});
    if(!mesh?.isMesh||mesh.constructor!==T.Mesh||mesh.isInstancedMesh||mesh.isSkinnedMesh||!mesh.parent)return no('mesh');
    if(mesh.userData.exactTightFixture!==WAVE_PREFIX.tag)return no('tag');
    if(mesh.onBeforeRender!==T.Object3D.prototype.onBeforeRender||mesh.onAfterRender!==T.Object3D.prototype.onAfterRender)return no('render hook present');
    const g=mesh.geometry,m=mesh.material,ix=g?.index;
    if(!g||g.constructor!==T.BufferGeometry||!ix||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
       Object.keys(g.morphAttributes).length||g.isInstancedBufferGeometry)return no('geometry');
    const names=Object.keys(g.attributes);
    if(names.length!==4||names.some(k=>!(k in ATTRS)))return no('attributes');
    if(!attrOk(g.attributes.position,'position',WAVE_PREFIX.vertices)||!attrOk(g.attributes.normal,'normal',WAVE_PREFIX.vertices)||
       !attrOk(g.attributes.color,'color',WAVE_PREFIX.vertices)||!attrOk(g.attributes.leafRoughness,'leafRoughness',WAVE_PREFIX.vertices))return no('attribute layout');
    if(ix.constructor!==T.BufferAttribute||ix.isInterleavedBufferAttribute||ix.itemSize!==1||ix.normalized||ix.version!==0||
       !(ix.array instanceof Uint16Array)||ix.count!==WAVE_PREFIX.indices)return no('index');
    if(!mesh.castShadow||!mesh.receiveShadow||mesh.customDepthMaterial||mesh.customDistanceMaterial)return no('flags');
    if(!ordinaryMaterial(m)||m.customProgramCacheKey()!==WAVE_PREFIX.key||m.onBeforeCompile[rigid]!==true)return no('material');
    const compileSource=Function.prototype.toString.call(m.onBeforeCompile);
    if(!compileSource.includes('vLeafR')||vertexMotion.test(compileSource))return no('material hook');
    if(prepared&&(prepared.g!==g||prepared.p!==g.attributes.position||prepared.ix!==ix||prepared.pa!==g.attributes.position.array||prepared.ia!==ix.array||prepared.pv!==g.attributes.position.version||prepared.iv!==ix.version))return no('preparation changed');
    const boxes=prepared?prepared.boxes:buildBoxes(g.attributes.position,ix);
    if(!boxes||boxes.length!==Math.ceil(WAVE_PREFIX.indices/TRI))return no('boxes');
    const whole=boxes[0].clone();for(const b of boxes)whole.union(b);
    const attrs={...g.attributes},arrays={};for(const k of names)arrays[k]=attrs[k].array;
    const c={mesh,g,m,ix,ixArray:ix.array,attrs,arrays,compile:m.onBeforeCompile,compileSource,keyFn:m.customProgramCacheKey,
      boxes,groups:groupedBoxes(boxes),whole,view:fresh(),R:null,pending:null,dead:false,hook:null,after:null};
    function restore(){
      if(!c.pending)return;
      const {R,original,one}=c.pending;c.pending=null;
      if(R.renderBufferDirect===one)R.renderBufferDirect=original;
    }
    c.hook=(R,scene,camera,geometry,material,group)=>{
      restore();
      if(geometry!==g||material!==m)return;
      if(!live(c,R,scene,camera,group))return;
      c.R??=R; // first renderer that passes the gate; any other renderer stays full
      const f=frustumFor(c,camera,mesh),span=groupedSpan(c.boxes,c.groups,f);
      if(!span||span[0]===0&&span[1]===c.boxes.length-1)return;
      const start=span[0]*TRI,count=Math.min(WAVE_PREFIX.indices,(span[1]+1)*TRI)-start;
      const original=R.renderBufferDirect;if(typeof original!=='function')return;
      const sig=Float64Array.from(c.view.sig);let spent=false;
      const one=function(cam,world,geo,mat,o,part){
        restore();
        if(!spent&&cam===camera&&world===scene&&geo===g&&mat===m&&o===mesh&&!part&&live(c,R,scene,camera,null)){
          spent=true;
          const P=camera.projectionMatrix.elements,V=camera.matrixWorldInverse.elements,M=mesh.matrixWorld.elements;
          for(let i=0;i<16;i++)if(sig[i]!==P[i]||sig[16+i]!==V[i]||sig[32+i]!==M[i])return original.apply(this,arguments);
          return drawWindow(R,g,start,count,original,this,arguments);
        }
        spent=true;
        return original.apply(this,arguments);
      };
      c.pending={R,original,one};R.renderBufferDirect=one;
    };
    c.after=restore;
    mesh.onBeforeRender=c.hook;mesh.onAfterRender=c.after;
    return {ok:true,claim:c};
  }
  // indexStaticStone returns a promise that resolves after its synchronous geometry commit
  // (or undefined if it declined). Admit only if the committed geometry matches exactly.
  async function admitAfterPack(mesh,packed){
    try{await packed;const g=mesh?.geometry,p=g?.attributes.position,ix=g?.index,owner=mesh?.parent;
      if(!owner||!g||!p||!ix||p.count!==WAVE_PREFIX.vertices||ix.count!==WAVE_PREFIX.indices||p.version||ix.version||mesh.userData.exactTightFixture!==WAVE_PREFIX.tag)return {ok:false,reason:'pack'};
      const pa=p.array,ia=ix.array,pv=p.version,iv=ix.version,run=boxSteps(p,ix);let blocks=0,slices=0;
      const valid=()=>mesh.parent===owner&&mesh.geometry===g&&g.attributes.position===p&&g.index===ix&&p.array===pa&&ix.array===ia&&p.version===pv&&ix.version===iv;
      // No readiness/cache hold: the stock draw remains active throughout preparation.
      // At most eight 128-triangle blocks (3,072 index visits) before each task yield.
      for(;;){if(!valid())return {ok:false,reason:'preparation changed'};const n=run.next();
        if(n.done){if(!n.value)return {ok:false,reason:'boxes'};const r=register(mesh,{g,p,ix,pa,ia,pv,iv,boxes:n.value});if(r.ok)r.preparation={blocks,slices,uintIndexVisits:ix.count,maxIndexVisits:GROUP*TRI};return r;}
        if(++blocks%GROUP===0){slices++;await pause()}
      }
    }catch{return {ok:false,reason:'pack'}}
  }
  return {register,admitAfterPack,buildBoxes,visibleSpan,groupedSpan,groupedBoxes,standardCamera,WAVE_PREFIX};
}
