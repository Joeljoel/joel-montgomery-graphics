import {uploadGuestPrefix as uploadPackedPrefix} from './guest-upload.js?v=0.788.0-dev';
import * as T from './vendor/three.module.min.js';

// v0.611 Canopy Court distance tiers. Every tree changes detail on its own distance, never by bank. Through a
// ten-metre band both tiers draw with complementary grain, so the crown is always fully covered and nothing
// swaps in a single frame. At either end of the band the grain is empty or complete, which means moving a tree
// between batches is invisible and no dead zone is needed. Only trees in the band, or beside the lens, pay for
// the discard; the rest keep the plain opaque materials.
// v0.623: meshes that carry a `_far` landing point per vertex need no grain. Through the band each close leaf slides
// onto the distant blade that replaces it, so both tiers are the same shape when they are exchanged.
const eye={value:new T.Vector3()},actor={value:new T.Vector3()};
const LENS=15.5,PIVOT=3,SPLIT=138,FEW=5;

// Exact main-colour whole-row certificate. Known canopy hooks only:
// GLSL transforms either the original position or convex mix(position,_far),
// while the forest leafLight hook changes solely fragment colour.
const forestFragmentOnly="s=>{\n    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`\n      #if NUM_DIR_LIGHTS > 0\n        float through=max(0.,-dot(normal,directionalLights[0].direction));\n        outgoingLight+=diffuseColor.rgb*vec3(.45,.32,.085)*through*(1.-step(.5,vMapUv.x));\n      #endif\n      #include <opaque_fragment>`);\n  }";
const baseKnown=m=>m?.onBeforeCompile===T.Material.prototype.onBeforeCompile||
  (m?.isMeshLambertMaterial&&m.customProgramCacheKey()==='canopy-forest-406'&&
   Function.prototype.toString.call(m.onBeforeCompile)===forestFragmentOnly);
const mixClaims=new WeakMap(),wholeClaims=new WeakMap();
const fullRange=g=>g.drawRange.start===0&&g.drawRange.count===Infinity;
const positions=a=>a?.itemSize===3&&!a.normalized&&!a.isInterleavedBufferAttribute&&a.array instanceof Float32Array&&a.version===0;
const ordinaryMaterial=m=>m&&!m.transparent&&m.opacity===1&&m.depthWrite&&m.depthTest&&m.colorWrite&&!m.alphaTest&&!m.alphaHash&&!m.alphaToCoverage&&!m.displacementMap&&!m.transmission&&!m.clippingPlanes?.length&&!m.stencilWrite&&!m.wireframe&&!m.polygonOffset&&m.depthFunc===T.LessEqualDepth&&m.onBeforeRender===T.Material.prototype.onBeforeRender;
const validBox=b=>!b.isEmpty()&&[b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].every(Number.isFinite);
const cullFrustum=new T.Frustum(),cullMatrix=new T.Matrix4(),lastProjection=new T.Matrix4(),lastView=new T.Matrix4(),lastWorld=new T.Matrix4();
let lastLens=null;
function instanceFrustum(camera,world){
  if(lastLens!==camera||!lastProjection.equals(camera.projectionMatrix)||!lastView.equals(camera.matrixWorldInverse)||!lastWorld.equals(world)){
    lastLens=camera;lastProjection.copy(camera.projectionMatrix);lastView.copy(camera.matrixWorldInverse);lastWorld.copy(world);
    cullMatrix.multiplyMatrices(lastProjection,lastView).multiply(lastWorld);
    cullFrustum.setFromProjectionMatrix(cullMatrix);
  }
  return cullFrustum;
}
export function canopyWholeOutside(boxes,n,f){
  if(!Number.isSafeInteger(n)||n<=0||n>boxes.length)return false;
  for(let i=0;i<n;i++)if(!validBox(boxes[i])||f.intersectsBox(boxes[i]))return false;
  return true;
}
// Preserve the exact original index/instance order. Only an offscreen
// trailing suffix can be trimmed in the original colour draw slot.
export function canopyVisiblePrefix(boxes,n,f){
  if(!Number.isSafeInteger(n)||n<=0||n>boxes.length)return n;
  for(let i=n-1;i>=0;i--)if(!validBox(boxes[i])||f.intersectsBox(boxes[i]))return i+1;
  return 0;
}
// The only mutation is the draw count during the exact original colour
// call. Any reentrant render/direct/shadow invocation gets the full count.
// If that invocation changes the source payload, stay full and preserve
// its new count instead of putting a stale prefix back. All method/count
// restoration is in finally, including thrown draw and nested calls.
function renderCanopyPrefix(R,mesh,prefix,draw,receiver,args){
  const render=R.render,depth=R.shadowMap?.render,direct=R.renderBufferDirect;
  if(typeof render!=='function'||typeof depth!=='function'||typeof direct!=='function')return draw.apply(receiver,args);
  let full=mesh.count,version=mesh.instanceMatrix.version,valid=true;
  const fullCall=(fn,ctx,a)=>{
    const keep=mesh.count;mesh.count=full;
    try{return fn.apply(ctx,a)}
    finally{
      if(mesh.count!==full||mesh.instanceMatrix.version!==version){full=mesh.count;version=mesh.instanceMatrix.version;valid=false}
      mesh.count=valid?keep:full;
    }
  };
  const nestedRender=function(){return fullCall(render,this,arguments)},
    nestedDepth=function(){return fullCall(depth,this,arguments)},
    nestedDirect=function(){return fullCall(direct,this,arguments)};
  try{
    R.render=nestedRender;R.shadowMap.render=nestedDepth;R.renderBufferDirect=nestedDirect;
    mesh.count=prefix;
    return draw.apply(receiver,args);
  }finally{
    mesh.count=full;
    if(R.render===nestedRender)R.render=render;
    if(R.shadowMap.render===nestedDepth)R.shadowMap.render=depth;
    if(R.renderBufferDirect===nestedDirect)R.renderBufferDirect=direct;
  }
}
function registerWholeRow(mesh){
  if(!/^(Understory (Broad|Tier|Shade|Rest Shade)|Forest Fig)( |$)/.test(mesh.name))return;
  const g=mesh.geometry,p=g.attributes.position,far=g.attributes._far,m=mesh.material,ix=g.index,
    mix=mixClaims.get(m),base=mix?.base??m;
  if(!baseKnown(base)||!ordinaryMaterial(base)||!ordinaryMaterial(m)||!mesh.isInstancedMesh||
     !positions(p)||far&&(!positions(far)||far.count!==p.count)||mix?.slides&&!far||
     Object.keys(g.morphAttributes).length||g.groups.length||!fullRange(g)||!ix||ix.version||
     ix.itemSize!==1||ix.normalized||ix.isInterleavedBufferAttribute||
     !(ix.array instanceof Uint16Array||ix.array instanceof Uint32Array)||
     mesh.onBeforeRender!==T.Object3D.prototype.onBeforeRender||mesh.onAfterRender!==T.Object3D.prototype.onAfterRender)return;
  const bounds=new T.Box3().setFromBufferAttribute(p);
  if(far)bounds.union(new T.Box3().setFromBufferAttribute(far));
  if(!validBox(bounds))return;
  const c={g,p,far,ix,m,base,mix,pArray:p.array,farArray:far?.array,ixArray:ix.array,
    matHook:m.onBeforeCompile,matKey:m.customProgramCacheKey,baseHook:base.onBeforeCompile,baseKey:base.customProgramCacheKey,
    instanceMatrix:mesh.instanceMatrix,count:-1,version:-1,bounds,boxes:[],matrix:new T.Matrix4(),pending:null};
  wholeClaims.set(mesh,c);
  function restore(){
    if(!c.pending)return;
    const {R,original,one}=c.pending;c.pending=null;
    if(R.renderBufferDirect===one)R.renderBufferDirect=original;
  }
  mesh.onBeforeRender=(R,scene,camera,geometry,material,group)=>{
    restore();
    // Warm compilation and all shadow / render-target routes are unchanged.
    if(globalThis.__canopyWholeRowCull===false||!mesh.frustumCulled||!camera?.isPerspectiveCamera||
       R.getRenderTarget()!==null||R.xr?.isPresenting||!scene?.isScene||scene.overrideMaterial||group||
       geometry!==g||mesh.geometry!==g||material!==m||mesh.material!==m||!fullRange(g)||g.groups.length||
       g.attributes.position!==p||p.array!==c.pArray||!positions(p)||g.attributes._far!==far||
       far&&(far.array!==c.farArray||!positions(far))||g.index!==ix||ix.array!==c.ixArray||ix.version||
       Object.keys(g.morphAttributes).length||!ordinaryMaterial(m)||!ordinaryMaterial(base)||
       m.onBeforeCompile!==c.matHook||m.customProgramCacheKey!==c.matKey||
       base.onBeforeCompile!==c.baseHook||base.customProgramCacheKey!==c.baseKey||
       mix&&(mix.hook!==c.matHook||mix.key!==c.matKey||mix.baseHook!==c.baseHook||mix.baseKey!==c.baseKey)||
       mesh.instanceMatrix!==c.instanceMatrix||mesh.instanceMatrix.version!==c.version||mesh.count!==c.count||
       mesh.morphTexture||mesh.customDepthMaterial||mesh.customDistanceMaterial||!Number.isSafeInteger(mesh.count)||mesh.count<=0)return;
    // The canopy rows use pure translated park-local world space. Refuse
    // other transforms rather than weaken the fixed .08 m outward margin.
    const a=mesh.matrixWorld.elements;
    for(let i=0;i<16;i++)if(i!==12&&i!==13&&i!==14&&a[i]!==Number(i%5===0))return;
    if(!a.every(Number.isFinite)||!camera.projectionMatrix.elements.every(Number.isFinite)||!camera.matrixWorldInverse.elements.every(Number.isFinite))return;
    const f=instanceFrustum(camera,mesh.matrixWorld);
    const prefix=canopyVisiblePrefix(c.boxes,c.count,f);if(prefix===c.count)return;
    // r160 calls onBeforeRender, then exactly one renderBufferDirect for
    // opaque material, then onAfterRender. Restore *before* either forwarding
    // or declining just this exact draw; leave no altered buffers or count.
    const original=R.renderBufferDirect;
    if(typeof original!=='function')return;
    const one=function(cam,world,geo,mat,o,part){
      restore();
      if(cam===camera&&world===scene&&geo===g&&mat===m&&o===mesh&&!part&&mesh.count===c.count&&mesh.instanceMatrix.version===c.version){
        if(!prefix)return;
        // r160 renderInstances reads only this count, using the exact
        // active source prefix already uploaded during projectObject.
        return renderCanopyPrefix(R,mesh,prefix,original,this,arguments);
      }
      return original.apply(this,arguments);
    };
    c.pending={R,original,one};R.renderBufferDirect=one;
  };
  mesh.onAfterRender=restore;
}
function beginWholeRow(mesh){
  const c=wholeClaims.get(mesh);if(c){c.count=-1;c.version=-1}return c;
}
function wholeInstance(c,mesh,n){
  if(!c)return;
  // Read the actual Float32 instance payload, not its pre-upload double.
  mesh.getMatrixAt(n,c.matrix);
  (c.boxes[n]??=new T.Box3()).copy(c.bounds).applyMatrix4(c.matrix).expandByScalar(.08);
}
function finishWholeRow(c,mesh){
  if(!c)return;c.count=mesh.count;c.version=mesh.instanceMatrix.version;
}

// Only classify the existing thresholds. Away from their boundaries the
// squared distance is equivalent; use the original hypot near every
// boundary and for unexpected/non-finite bands or coordinates.
export function canopyTierThresholds(near,far){
  const a=LENS*LENS,b=(near-1)**2,c=(far+1)**2;
  return near-1>LENS&&far+1>near-1&&Number.isFinite(c)?{a,b,c,e:Math.max(1,c)*1e-9,near,far}:null;
}
export function canopyTierState(x,y,z,near,far,limits){
  if(limits){
    const s=x*x+y*y+z*z,{a,b,c,e}=limits;
    if(s>c+e)return 3;
    if(s<a-e)return 1;
    if(s>a+e&&s<b-e)return 0;
    if(s>b+e&&s<c-e)return 2;
  }
  const d=Math.hypot(x,y,z);
  return d<LENS?1:d<near-1?0:d>far+1?3:2;
}
// Call once a frame, before the tiers update.
export function canopyView(position,player){eye.value.copy(position);actor.value.copy(player||position);if(player)actor.value.y+=.85}

const grain='fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))';
// The broad crown fade closes before the player. Carry just the projected
// boot-to-helmet capsule (as in sightlineClip) through the last trunk and
// the low leaves. Use the same grain on every layer, including instanced
// trees. Interpolate the signed offsets after the LOD and instance transforms.
function playerWindow(s,wave=false){
  const varying='varying vec3 vCanopySight;\n';
  s.vertexShader=varying+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    // The follow target leads a moving player. End the cut at the upright
    // plane through the player parallel to screen right, even while turning.
    // Photo Flight sets the actor to the eye. Allow the small follow
    // kick, but skip a different shot staged after canopyView().
    vec2 right=vec2(viewMatrix[0].x,viewMatrix[2].x);
    vec2 forward=vec2(right.y,-right.x);
    vec3 path=canopyActor-cameraPosition;
    float span=dot(path.xz,forward);
    vCanopySight=vec3(0.);
    if(${wave?'waveFollow && wavePlant>.5 && ':''}span>.1 && span<${LENS} && distance(cameraPosition,canopyEye)<.6){
      vec3 rel=mvPosition.xyz*mat3(viewMatrix);
      float t=dot(rel.xz,forward)/span;
      vec3 delta=rel-path*t;
      // Convert the crown target (.85) to sightlineClip's centre (.77).
      vCanopySight=vec3(dot(delta.xz,right),delta.y+.08*t,t);
    }`);
  s.fragmentShader=varying+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    if(vCanopySight.z>0. && vCanopySight.z<1.){
      float t=vCanopySight.z;
      vec2 d=vec2(vCanopySight.x,max(0.,abs(vCanopySight.y)-.49*t));
      if(${grain}>=smoothstep(.43*t,.63*t,length(d)))discard;
    }`);
}
// Static Wave foliage has neither a sliding bed nor a crown fade. Apply
// only the player window, after the cell's original stone finish.
export function waveBed(base,follow){
  const m=base.clone(),key=base.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+' wave sight';
  m.onBeforeCompile=(s,renderer)=>{
    base.onBeforeCompile(s,renderer);
    Object.assign(s.uniforms,{canopyEye:eye,canopyActor:actor,waveFollow:follow});
    s.vertexShader='attribute float wavePlant;uniform bool waveFollow;uniform vec3 canopyEye,canopyActor;\n'+s.vertexShader;
    playerWindow(s,true);
  };
  const rigid=Symbol.for('joelbot.occlusionRigid');
  if(base.onBeforeCompile===T.Material.prototype.onBeforeCompile||base.onBeforeCompile[rigid])m.onBeforeCompile[rigid]=true;
  return m;
}
// near: keeps the grain above the blend, and opens a soft window from the lens to the player so a crown beside
// the path never hides the robot. far: exactly the complement.
function mixed(base,band,tier,slides=false){
  const m=base.clone(),before=base.onBeforeCompile,key=base.customProgramCacheKey();
  m.name=base.name+' '+tier+(slides?' slide':'')+' blend';
  m.customProgramCacheKey=()=>key+' canopy-lod-623 '+tier+(slides?' slide':'')+(tier==='near'?' sight':'');
  m.onBeforeCompile=(s,renderer)=>{
    before.call(base,s,renderer);
    Object.assign(s.uniforms,{canopyEye:eye,canopyActor:actor,canopyBand:{value:new T.Vector2(...band)}});
    s.vertexShader='uniform vec3 canopyEye,canopyActor;uniform vec2 canopyBand;varying float vTier;varying vec3 vLens,vActor;\n'+
      (slides?'attribute vec3 _far;\n':'')+
      s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        #ifdef USE_INSTANCING
          vTier=smoothstep(canopyBand.x,canopyBand.y,distance((modelMatrix*instanceMatrix*vec4(0.,${PIVOT}.,0.,1.)).xyz,canopyEye));
        #else
          vTier=0.;
        #endif
        ${slides?'transformed=mix(transformed,_far,vTier);':''}`).replace('#include <project_vertex>',`#include <project_vertex>
        vLens=mvPosition.xyz;vActor=(viewMatrix*vec4(canopyActor,1.)).xyz;`);
    s.fragmentShader='varying float vTier;varying vec3 vLens,vActor;\n'+
      s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
        float canopyGrain=${grain};
        ${tier==='far'?'if(canopyGrain>=vTier)discard;':`${slides?'':'if(canopyGrain<vTier)discard;'}
        float reach=clamp(dot(vLens,vActor)/max(dot(vActor,vActor),.01),0.,1.);
        if(canopyGrain>=smoothstep(.95,2.1,distance(vLens,vActor*reach)+2.1*smoothstep(.84,1.,reach)))discard;`}`);
    if(tier==='near')playerWindow(s);
  };
  if(baseKnown(base))mixClaims.set(m,{base,baseHook:before,baseKey:base.customProgramCacheKey,slides,hook:m.onBeforeCompile,key:m.customProgramCacheKey});
  return m;
}
// Shared per material, so every species uses the same two extra programs.
export function blendPair(base,band){return {near:mixed(base,band,'near'),far:mixed(base,band,'far')}}
// Sliding trees: the close mesh carries the whole band alone, so there is no far blend and no double draw.
export function slidingTree(base,band){return {near:mixed(base,band,'near',true)}}

// rows: {name, near, far (geometries), material, blend, items:[{matrix,color?}], casts, closeDetail?}
export function canopyTiers(parent,band){
  const rows=[],last=new T.Vector3(Infinity,0,0);
  let warm=3;
  const limits=canopyTierThresholds(band[0],band[1]);
  return {
    rows,
    add({name,near,far,material,blend,items,casts,closeDetail}){
      const make=(geometry,mat,tier,cast,capacity=items.length)=>{
        const m=new T.InstancedMesh(geometry,mat,capacity);
        m.name=name+' '+tier;m.castShadow=cast;m.receiveShadow=true;
        if(items[0]?.color)m.setColorAt(0,items[0].color);
        m.count=0;
        // Compile every program behind the first frames, not at the first crossing.
        m.frustumCulled=false;parent.add(m);registerWholeRow(m);
        return m;
      };
      const list=items.map(({matrix,color})=>{
        const e=matrix.elements;
        return {matrix,color,x:e[12]+PIVOT*e[4],y:e[13]+PIVOT*e[5],z:e[14]+PIVOT*e[6],state:-1};
      });
      // Only the far batch spans the court, so split it for culling.
      const split=list.some(t=>t.x<SPLIT)&&list.some(t=>t.x>=SPLIT);
      // A handful of plain close trees is cheaper in the blend batch, where they draw identically.
      // A unique close geometry can share the row's selection, fade and
      // permanent far caster. Both near materials still use their original rules.
      const close=(mat,tier,wants)=>{
        const shared=make(near,mat,tier,casts);
        if(!closeDetail)return [[shared,wants]];
        const {item,geometry}=closeDetail;
        return [
          [shared,(t,few)=>t.matrix!==item.matrix&&wants(t,few)],
          [make(geometry,mat,'boardwalk '+tier,casts,1),(t,few)=>t.matrix===item.matrix&&wants(t,few)]
        ];
      };
      const meshes=[
        ...close(material,'close',(t,few)=>!t.state&&!few),
        ...close(blend.near,'close blend',(t,few)=>t.state===1||t.state===2||!t.state&&few),
        // The near blend keeps the full shadow. Its far twin would only repeat it.
        blend.far&&[make(far,blend.far,'far blend',false),t=>t.state===2],
        [make(far,material,'far',casts),t=>t.state===3&&!(split&&t.x>=SPLIT)],
        split&&[make(far,material,'east far',casts),t=>t.state===3&&t.x>=SPLIT]
      ].filter(Boolean);
      // The five display batches trade instances with the camera. Keep the
      // authored placements for the fixed pass, independent of that partition.
      if(casts&&new URLSearchParams(globalThis.location?.search).get('shadows')==='baked'){
        const trees=new T.InstancedMesh(far,material,items.length);
        trees.name=name+' permanent crowns';
        items.forEach(({matrix},i)=>trees.setMatrixAt(i,matrix));
        trees.castShadow=true;
        (parent.parkSunTrees??=[]).push({trees,tiers:meshes.map(([mesh])=>mesh)});
      }
      rows.push({items:list,meshes});
      last.set(Infinity,0,0);
    },
    // 0 close · 1 close beside the lens · 2 in the band · 3 far
    update(from,origin){
      if(warm&&!--warm)for(const {meshes} of rows)for(const [m] of meshes){m.frustumCulled=true;m.visible=m.count>0}
      if(last.distanceToSquared(from)<.36)return;
      last.copy(from);
      const ex=from.x-origin.x,ey=from.y-origin.y,ez=from.z-origin.z,[near,far]=band;
      const fastLimits=limits?.near===near&&limits.far===far?limits:null;
      for(const {items,meshes} of rows){
        let changed=false,plain=0;
        for(const it of items){
          // One metre of margin covers the eye's travel between these checks.
          const state=canopyTierState(ex-it.x,ey-it.y,ez-it.z,near,far,fastLimits);
          if(state!==it.state){it.state=state;changed=true}
          if(!state)plain++;
        }
        if(!changed)continue;
        const few=plain<=FEW;
        for(const [m,wants] of meshes){
          let n=0;const whole=beginWholeRow(m);
          for(const it of items){
            if(!wants(it,few))continue;
            m.setMatrixAt(n,it.matrix);if(it.color)m.setColorAt(n,it.color);wholeInstance(whole,m,n);n++;
          }
          m.count=n;m.visible=n>0||warm>0;
          if(n){
            uploadPackedPrefix(m.instanceMatrix,n);if(m.instanceColor)uploadPackedPrefix(m.instanceColor,n);
            m.computeBoundingSphere();
          }
          finishWholeRow(whole,m);
        }
      }
    }
  };
}

// v0.623 low planting. The old ramp sank every plant 2.8 m into the turf between 50 and 64 m, which emptied the beds.
// Each leaf slides onto a distant blade (`_far`) on its own distance.
// Only cells in reach of the follow camera need the fragment cutaway.
export function slidingBed(base,[from,to],sight=false){
  const m=base.clone();
  m.name=base.name+' bed slide';
  m.customProgramCacheKey=()=>sight?'canopy-bed-623 sight':'canopy-bed-623';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{canopyEye:eye,canopyBed:{value:new T.Vector2(from,to)}});
    s.vertexShader='attribute vec3 _far;uniform vec3 canopyEye;uniform vec2 canopyBed;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed=mix(transformed,_far,smoothstep(canopyBed.x,canopyBed.y,distance((modelMatrix*vec4(position,1.)).xz,canopyEye.xz)));`);
    if(sight){
      s.uniforms.canopyActor=actor;
      s.vertexShader='uniform vec3 canopyActor;\n'+s.vertexShader;
      playerWindow(s);
    }
  };
  return m;
}
