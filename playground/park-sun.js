import * as T from './vendor/three.module.min.js';
import {summitRailOutside} from './summit-rail-wide.js?v=0.1731.0-dev';
import {isFixed} from './fixed-sun.js?v=0.1525.0-dev';
import {gateSceneryDepth,isSceneryDepth} from './scenery-shadows.js?v=0.1731.0-dev';

// Plane intercepts along (-10,17,6). The second coordinate points north.
// Each column spans the entire height interval. Tiles only control updates.
export const WIDTH=3840, HEIGHT=3456, STEP=.12, LEFT=-184, BOTTOM=-200;
const TOP=96,NEAR=.5,FAR=136,ALL=0xffff;
export function bakeLight(origin,direction){
  const light=new T.DirectionalLight(0xffffff,0),sh=light.shadow,c=sh.camera;
  light.position.set(origin,TOP,0);
  light.target.position.set(origin,0,0);
  light.updateMatrixWorld();light.target.updateMatrixWorld();
  c.up.set(0,0,-1);
  Object.assign(c,{left:LEFT,right:LEFT+WIDTH*STEP,bottom:BOTTOM,top:BOTTOM+HEIGHT*STEP,near:NEAR,far:FAR});
  c.updateProjectionMatrix();
  // Camera Z is world Y minus TOP. Shear before orthographic projection.
  const dx=-direction.x/direction.y,dy=direction.z/direction.y;
  c.projectionMatrix.multiply(new T.Matrix4().set(
    1,0,dx,TOP*dx, 0,1,dy,TOP*dy, 0,0,1,0, 0,0,0,1));
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  sh.mapSize.set(WIDTH,HEIGHT);
  sh.updateMatrices(light);
  return light;
}

export function tileMask(box){
  const lo=box.min,hi=box.max;
  if(hi.z<0||lo.z>1||box.isEmpty())return 0;
  let mask=0;
  // Round outward by one sample so coplanar / crossing edges get both bins.
  for(let y=0;y<4;y++)for(let x=0;x<4;x++)
    if(hi.x+1/WIDTH>=x/4&&lo.x-1/WIDTH<=(x+1)/4&&
       hi.y+1/HEIGHT>=y/4&&lo.y-1/HEIGHT<=(y+1)/4)mask|=1<<(4*y+x);
  return mask;
}

// r160 already transports each shadow's matrix, size, bias, normal bias and
// radius to all lit programs. A negative radius encodes -(ready tile bits+1)
// on the last, zero-energy carrier only. No per-material hooks or UV sets.
export function installParkFilter(compact){
  const chunks=T.ShaderChunk;
  if(chunks.shadowmap_pars_fragment.includes('float parkVisibility('))return;
  // Skip the additional black light's BRDF entirely. Keep the real sun,
  // existing bounce, and the HUD's USE_SHADOWMAP opt-out intact.
  const start=chunks.lights_fragment_begin.indexOf('directionalLight = directionalLights[ i ];');
  const end=chunks.lights_fragment_begin.indexOf('\n\t}\n\t#pragma unroll_loop_end',start);
  if(start>=0&&end>start){
    const s=chunks.lights_fragment_begin;
    chunks.lights_fragment_begin=s.slice(0,start)+
      '#if !defined(PARK_FIXED) || UNROLLED_LOOP_INDEX != PARK_FIXED\n'+
      s.slice(start,end)+'\n\t\t#endif'+s.slice(end);
  }
  // r160 leaves samplers at the GLSL ES default (lowp). Preserve D16.
  chunks.shadowmap_pars_fragment=chunks.shadowmap_pars_fragment.replace(
    "uniform sampler2D directionalShadowMap", "uniform highp sampler2D directionalShadowMap");
  chunks.shadowmap_pars_fragment+=`
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS == ${compact?2:3}
  #define PARK_FIXED ${compact?1:2}
  bool parkReady(ivec2 pixel, int mask){
    ivec2 tile=pixel / ivec2(${WIDTH/4},${HEIGHT/4});
    return (mask & (1 << (tile.x+4*tile.y))) != 0;
  }
  float parkVisibility(){
    DirectionalLightShadow fixedMap=directionalLightShadows[PARK_FIXED];
    vec3 uvz=vDirectionalShadowCoord[PARK_FIXED].xyz;
    if(fixedMap.shadowRadius>=-1.0 || uvz.z<=0.0 || uvz.z>=1.0)return 1.0;
    vec2 p=uvz.xy*fixedMap.shadowMapSize-0.5;
    ivec2 a=ivec2(floor(p)), b=a+ivec2(1);
    if(any(lessThan(a,ivec2(0))) || any(greaterThanEqual(b,ivec2(fixedMap.shadowMapSize))))return 1.0;
    int mask=int(-fixedMap.shadowRadius)-1;
    if(mask!=65535 && !(parkReady(a,mask)&&parkReady(b,mask)&&
        parkReady(ivec2(a.x,b.y),mask)&&parkReady(ivec2(b.x,a.y),mask)))return 1.0;
    // Depth compare before interpolation. Adjacent texels, even on four
    // different update tiles, are neighbours in the same continuous image.
    vec4 z=vec4(texelFetch(directionalShadowMap[PARK_FIXED],a,0).r,
                texelFetch(directionalShadowMap[PARK_FIXED],ivec2(b.x,a.y),0).r,
                texelFetch(directionalShadowMap[PARK_FIXED],ivec2(a.x,b.y),0).r,
                texelFetch(directionalShadowMap[PARK_FIXED],b,0).r);
    vec4 vis=step(vec4(uvz.z+fixedMap.shadowBias),z);
    vec2 w=fract(p);
    return mix(mix(vis.x,vis.y,w.x),mix(vis.z,vis.w,w.x),w.y);
  }
#endif
`;
}

export function canBake(renderer){
  const c=renderer?.capabilities;
  if(T.REVISION!=='160'||!c?.isWebGL2||c.precision!=='highp'||c.maxTextures<16||
     c.maxTextureSize<WIDTH||!renderer.shadowMap.enabled||
     ![T.PCFSoftShadowMap,T.PCFShadowMap].includes(renderer.shadowMap.type))return false;
  const gl=renderer.getContext(),size=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  return size[0]>=WIDTH&&size[1]>=HEIGHT&&gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)>=WIDTH&&
    gl.getParameter(gl.MAX_VARYING_VECTORS)>=15;
}

// Positive ownership only. A mixed silhouette cell never qualifies through
// just one member. In particular the salvage sites, breakers, movable doors,
// temporary coverings and destructible summit assemblies stay in live depth.
const permanent=new Set([
  'Slide support beams','Palm stair tower treads','Palm stair tower landings',
  'Wave Pool bridge deck','Wave Pool bridge rails','Wave Pool bridge beams',
  'Upper Canopy terrace junction','Canopy boardwalk decks','Canopy timber platforms',
  'Fountain basin','Fountain pedestal','Fountain lower cup','Fountain stem','Fountain upper cup',
  'Hub gap deck','Canopy bridge posts','Canopy bridge rails','Canopy timber bridges',
  'Canopy pier awnings','Canopy rim trees','Splash Sips','Pond lift feed','Pond fixed equipment','Raft crossing planters',
  'Food Court picnic umbrellas','Food Court parasol poles','Food Court picnic seats','Food Court tables',
  'Canopy Lagoon benches','Lagoon lantern posts','Lagoon planter',
  'Splash sandstone','Monument lower cliffs','High Desert lower rock','Divide lower rock',
  'Reedwater tree crowns','Coolant cooler cabinet','HallPlant skid','Coolant pipework',
  'HallPlant reservoir','Pressure fixed machinery'
]);
const structures=new Set([
  'Mill · lower and upper terraces','Mill · gatehouse and galleries','Mill · gardens',
  'Mill · reservoir and wheel tower','Mill · village · ticket court','Mill · village · café square',
  'Mill · village · upper town','Mill · village · planting',
  'Sandstone · Canopy Court rocky outcrops, bluffs and seams','Sandstone · Sun Wheel plaza rock walls',
  'Sandstone · Shop crown backing','Food Court · paired continuous sandstone','Food Court · upper sandstone relief',
  'Sun Wheel · fitted west wall sandstone','Sun Wheel · fitted east wall sandstone',
  'Sun Wheel · fitted rear wall sandstone','Sun Wheel · rear wall planting','Sun Wheel · west wall planting',
  'Sun Wheel skyline foliage','Sun Wheel ridge flowers south','Sun Wheel ridge flowers north',
  'Canopy Court dry arch sandstone','Battery Pond · north bank sandstone','Pond entrance · sandstone divider',
  'GapWestStrata','RailEnd','Source footbridge','GapLadderAssembly','RunoutCheeks',
  'Summit climb · ridge sandstone','Summit climb · fixed parts','Summit climb planting',
  'Sluice plant','Sluice service main','Pressure galleries','Terrace magazine line','Traverse · anchored girder and power rails',
  'Filter Works entry lining','ThresholdSteel','ShaftSkin','Palm meadow turf','Palm nook roof standing seams',
  'Compressor bank','HallPlant upper coolant manifold','Turn_header','Canyon gate · continuous bedrock and plaza wing',
  'Palm Gap outlet casting','Canopy Gap outlet casting','Filter Works Gap outlet casting'
]);
const owners=new Set([
  'Tutorial bowl fallback','Tutorial lesson signs','CanyonBoardwalk asset','Shopfront',
  'Souvenirs fixed shell','Souvenirs loft','Booth','GateFixed','GateLogo',
  'Summit fitted static supports','Summit descent hoops','Summit · formed boarding stair and deck kit',
  'Splash Heights entrance sign authored','Grove kit','Promenade asset','CourtFronts asset',
  'SummitFlume asset','SummitFairing asset'
]);
function owner(o){
  for(;o;o=o.parent){
    if(/^Target_|^Souvenirs hinge/.test(o.name))return false;
    if(owners.has(o.name)||/^Canyon stockade \d+$/.test(o.name))return true;
  }
  return false;
}
// Unlabelled v1594 merged solids. Match both the exact packed vertex and
// index counts, after the sliced, lossless indexer has settled. Unknown
// revisions and still-expanded fallbacks retain the normal live path.
const packed=new Map([
  [16228,47760], // terrace market · planted Upgrades fascia
  [51717,85020],[11295,29976],[11477,34956],[6318,30756],[6571,33288], // Canopy rock cells
  // Same five fixed Canopy cells after the approved v1611 foliage rebuild.
  [48975,89208],[23728,94008],[10217,30384],[11534,37524],[12355,41316],
  [27573,59343], // swim store
  [13423,65604], // Works entry
  [11684,32436] // mill trim
]);
export function permanentCaster(o){
  const m=o.material,g=o.geometry;
  if(!o.isMesh||o.isSkinnedMesh||o.isBatchedMesh||!m||Array.isArray(m)||m.transparent||
     m.alphaTest||m.displacementMap||m.wireframe||g.morphAttributes.position||!g.attributes.position||
     o.userData.dynamicRafts)return false;
  // Only the two known fixed Works builders, after v1598 compaction.
  if(o.userData.parkSunRoom)return !o.isInstancedMesh&&!o.name&&m.isMeshPhongMaterial&&(
    g.attributes.position.count===33221&&g.index?.count===93372||
    g.attributes.position.count===69630&&g.index?.count===154812);
  // OreTram installs the cart on a separate, animated branch. The retired
  // Sandstone shell and the shop glazing never enter through this rule.
  if(o.parent?.name==='MineWorks')return !o.isInstancedMesh&&(
    o.name==='Bridge'&&m.name==='Cedar'&&g.index?.count===13560||
    o.name==='Bridge_1'&&m.name==='Folded tin'&&g.index?.count===36||
    o.name==='Bridge_2'&&m.name==='Foundry'&&g.index?.count===10140);
  const f=o.userData.casterFamilies;
  if(f)return isSceneryDepth(o)&&f.length>0&&f.every(k=>permanent.has(k));
  if(o.isInstancedMesh)return o.parent?.name==='Grove kit'||o.parent?.name==='Summit descent hoops';
  if(!o.name&&g.index&&packed.get(g.attributes.position.count)===g.index.count)return true;
  return isFixed(o)||structures.has(o.name)||owner(o.parent)||/^Summit arc cell /.test(o.name);
}

function shown(node,scene){
  for(;node;node=node.parent){
    // Only the presentation group can report its own lens cull. Keep
    // walking through the actual park owner, even when the group is off.
    if(!node.visible&&(!node.parent||node.parkSunCullParent!==node.parent))return false;
    if(node===scene)return true;
  }
  return false;
}

function active(e,scene){
  const {mesh:o,tree,root}=e;
  if(!o.castShadow||!(o.layers.mask&1)||(!o.material.visible&&!isSceneryDepth(o)))return false;
  if(!o.geometry.attributes.position||o.geometry.drawRange.count<=0&&
      o.onBeforeShadow===T.Object3D.prototype.onBeforeShadow)return false;
  if(tree){
    const {parent,tiers}=tree;
    if(!shown(parent,scene)||!parent.parkSunTrees?.includes(tree.row))return false;
    let count=0;
    for(const t of tiers)if(t.parent===parent&&t.visible&&t.castShadow&&t.material.visible)count+=t.count;
    if(count!==o.count)return false;
    o.matrixWorld.copy(parent.matrixWorld);
    return true;
  }
  if(!o.visible)return false;
  if(!root)return shown(o.parent,scene);
  const src=root.spatialSource;
  return o.parent===root&&root.parent===src.parent&&shown(root.parent,scene)&&
    (root.visible||src.visible&&src.castShadow&&src.material.visible&&src.geometry.drawRange.start===0&&
      src.geometry.drawRange.count===Infinity&&src.material===o.material&&
      src.geometry.attributes.position===o.geometry.attributes.position&&src.matrixWorld.equals(root.matrixWorld));
}

function changed(e){
  const o=e.mesh,g=o.geometry,p=g.attributes.position,m=o.material,i=g.index;
  return e.g!==g||e.p!==p||e.pv!==(p.data??p).version||e.i!==i||e.iv!==i?.version||
    e.start!==g.drawRange.start||e.count!==g.drawRange.count||e.m!==m||e.side!==m.side||
    e.shadowSide!==m.shadowSide||e.depth!==o.customDepthMaterial||e.hook!==o.onBeforeShadow||
    m.transparent||m.alphaTest||m.displacementMap||m.wireframe||
    e.instances!==o.instanceMatrix?.version||e.n!==o.count||!e.world.equals(o.matrixWorld);
}
function capture(e,matrix){
  const o=e.mesh,g=o.geometry,p=g.attributes.position,m=o.material,i=g.index;
  Object.assign(e,{g,p,pv:(p.data??p).version,i,iv:i?.version,start:g.drawRange.start,count:g.drawRange.count,
    m,side:m.side,shadowSide:m.shadowSide,depth:o.customDepthMaterial,hook:o.onBeforeShadow,
    instances:o.instanceMatrix?.version,n:o.count,world:o.matrixWorld.clone()});
  // Use existing immutable cell bounds on first admission. After edits,
  // bound the actual indices (cells share the entire vertex buffer).
  const box=new T.Box3(),v=new T.Vector3();
  if(o.isInstancedMesh){
    const local=new T.Box3().setFromBufferAttribute(p),pose=new T.Matrix4();
    for(let k=0;k<o.count;k++){o.getMatrixAt(k,pose);box.union(local.clone().applyMatrix4(pose))}
  }else if(!e.footprint&&g.boundingBox&&!e.pv&&!e.iv){
    box.copy(g.boundingBox);
  }else if(i){
    for(let k=0;k<i.count;k++)box.expandByPoint(v.fromBufferAttribute(p,i.getX(k)));
  }else box.setFromBufferAttribute(p);
  return tileMask(box.applyMatrix4(o.matrixWorld).applyMatrix4(matrix));
}

// Reconcile installs without throwing away unrelated tiles. Cost per ordinary
// frame is proportional to registered static batches, not park triangles.
export function registry(scene,matrix){
  const entries=new Map(),moving=new WeakSet();
  let dirty=ALL;
  function discover(resolve=true){
    const cells=new Map(),seen=new Set();
    scene.traverse(o=>{if(o.spatialSource&&o.spatialSource.parent===o.parent)cells.set(o.spatialSource,o)});
    function add(mesh,root,tree){
      seen.add(mesh);
      if(!entries.has(mesh))entries.set(mesh,{mesh,root,tree,bits:0});
    }
    scene.traverse(o=>{
      if(o.parkSunTrees)for(const row of o.parkSunTrees)add(row.trees,null,{parent:o,row,tiers:row.tiers});
      if(!o.isMesh||cells.has(o))return;
      const root=o.parent?.spatialSource?o.parent:null;
      if(!permanentCaster(root?.spatialSource??o))return;
      // A stationary kit can have cached its world transform before sliced
      // cells attached. Resolve the new subtree once, even when the intact
      // source misses every live frustum. Keep the source equality guard.
      if(resolve&&root&&o===root.children[0]&&!entries.has(o))root.updateWorldMatrix(false,true);
      add(o,root);
    });
    for(const [o,e] of entries)if(!seen.has(o)){dirty|=e.bits;entries.delete(o)}
  }
  function refresh(){
    let count=0;
    for(const e of entries.values()){
      const o=e.mesh;
      if(moving.has(o))continue;
      const live=active(e,scene);
      if(!live){dirty|=e.bits;e.bits=0;continue}
      if(e.world&&!e.world.equals(o.matrixWorld)){
        // A supposedly rigid part moved. Immediately remove its old depth
        // and keep it live, rather than chasing a moving part with rebakes.
        dirty|=e.bits;e.bits=0;moving.add(o);continue;
      }
      if(!e.world||changed(e)){
        dirty|=e.bits;
        if(!e.tree&&!permanentCaster(e.root?.spatialSource??o)){e.bits=0;e.world=null;continue}
        e.bits=e.footprint=capture(e,matrix);
        dirty|=e.footprint;
      }
      if(!e.bits&&e.footprint){e.bits=e.footprint;dirty|=e.bits}
      if(e.bits)count++;
    }
    const result={dirty,count};dirty=0;
    return result;
  }
  return {entries,discover,refresh};
}

// Diagnostic access only. Keep renderer and scene references out of userData.
const audits=new WeakMap();
export function parkAudit(state,renderer,scene){
  return audits.get(state)?.(renderer,scene);
}

export function parkSun(renderer,scene,sun,wide,origin,direction){
  const baker=bakeLight(origin,direction),sh=baker.shadow;
  // Only this read-only handle participates in WebGLLights. Never allow
  // WebGLShadowMap to clear or redraw it as part of the live pass.
  const carrier=new T.DirectionalLight(0xffffff,0),fixed=carrier.shadow;
  carrier.name='Park cached depth';carrier.castShadow=true;
  carrier.position.copy(direction);
  fixed.autoUpdate=false;fixed.map={texture:null,dispose(){}};
  fixed.mapSize.copy(sh.mapSize);fixed.matrix.copy(sh.matrix);
  fixed.radius=-1;fixed.normalBias=.048;fixed.bias=-.024/(FAR-NEAR);
  scene.add(carrier);
  const cache=registry(scene,sh.matrix);
  const state=sun.userData.parkSun={width:WIDTH,height:HEIGHT,ready:0,casters:0,
    passes:0,calls:0,triangles:0,scans:0,reason:'waiting',resets:0};
  const batch=new T.Group(),camera=new T.Camera();
  let target=null,lastDone=-1,quiet=0,tick=0,failed=false,lost=false,previous;
  const pending=()=>globalThis.__parkBuildGate||globalThis.joelParkAssets?.pending||globalThis.__assetTrace?.pending;
  let frame=-1,wideView=null;
  const has=mesh=>!!cache.entries.get(mesh)?.bits;
  audits.set(state,(r,s)=>{
    if(r!==renderer||s!==scene||lastDone!==globalThis.joelParkAssets?.done||
       frame!==r.info.render.frame||!quiet||lost||failed||!target||carrier.parent!==scene||!carrier.visible||
       !carrier.castShadow||fixed.radius!==-(ALL+1)||!target.depthTexture||
       fixed.map.texture!==target.depthTexture)return;
    return {frame,texture:target.depthTexture,has};
  });
  function publish(bits){
    fixed.radius=-(bits+1);state.ready=bits;
    fixed.map.texture=bits?target.depthTexture:null;
  }
  function release(){
    publish(0);target?.dispose();sh.map=target=null;
  }
  function allocate(){
    const gl=renderer.getContext();
    const depth=new T.DepthTexture(WIDTH,HEIGHT,T.UnsignedShortType);
    target=sh.map=new T.WebGLRenderTarget(WIDTH,HEIGHT,{
      format:T.RedFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter,
      depthTexture:depth,stencilBuffer:false,generateMipmaps:false
    });
    renderer.setRenderTarget(target);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE||gl.isContextLost())
      throw Error('Incomplete park depth framebuffer');
  }
  // Use the exact r160 depth path (side, socket discard and proxy hooks).
  // The flat list is private, with no reparenting, visible or cast flag edits.
  function bake(draw,bits){
    const old=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel();
    const info=renderer.info.render,calls=info.calls,tris=info.triangles;
    try{
      if(!target)allocate();
      target.scissorTest=bits!==ALL;
      if(target.scissorTest){
        const k=31-Math.clz32(bits);
        target.scissor.set((k%4)*WIDTH/4,(k>>2)*HEIGHT/4,WIDTH/4,HEIGHT/4);
      }
      // The shadow renderer must bind the target itself to apply the scissor.
      renderer.setRenderTarget(old,face,level);
      for(const e of cache.entries.values())if(e.bits&bits){
        const o=e.mesh;
        // Do not visit children of an approved mesh. They can be animated.
        batch.children.push(o.children.length?Object.create(o,{children:{value:[]}}):o);
      }
      renderer.state.buffers.depth.setMask(true);
      draw([baker],batch,camera);
      if(renderer.getContext().isContextLost()||batch.children.length&&info.calls===calls)
        throw Error('Park depth was not submitted');
      state.calls+=info.calls-calls;state.triangles+=info.triangles-tris;state.passes++;
      publish(state.ready|bits);
    }finally{
      for(const o of batch.children)if(o.onBeforeShadow!==T.Object3D.prototype.onBeforeShadow){
        const e=cache.entries.get(o)??cache.entries.get(Object.getPrototypeOf(o));
        o.geometry.setDrawRange(e.start,e.count);
      }
      batch.children.length=0;
      renderer.setRenderTarget(old,face,level);
    }
  }
  // Tile membership is computed from the complete projected bounds, never a
  // main-camera visibility sample or a potentially stale bounding sphere.
  sh.getFrustum().intersectsObject=()=>true;
  function update(draw){
    frame=renderer.info.render.frame;
    const done=globalThis.joelParkAssets?.done??0,busy=pending();
    const covered=globalThis.joelTitle?.settling||globalThis.document?.getElementById('loading')?.hidden===false;
    if(done!==lastDone||busy)quiet=0;
    if(!busy)quiet++;
    if(quiet===1||++tick%90===0){
      cache.discover();state.scans++;
    }
    lastDone=done;
    const {dirty,count}=cache.refresh();
    state.casters=count;
    publish(state.ready&~dirty);
    if(!count||!quiet){state.reason='waiting';return}
    if(state.ready!==ALL&&(covered||quiet>=3)){
      const todo=ALL^state.ready;
      // One full submit behind the loading card. Late installs and context
      // recovery repair at most one scissored tile per ordinary park frame.
      bake(draw,covered&&todo===ALL?ALL:todo&-todo);
    }
    state.reason=state.ready===ALL?'ready':'repair';
  }
  function install(){
    gateSceneryDepth(renderer);
    const map=renderer.shadowMap,draw=map.render.bind(map);
    map.render=(lights,world,view)=>{
      if(world!==scene||!lights.includes(carrier)||!map.enabled)return draw(lights,world,view);
      if(!failed&&!lost&&map.autoUpdate){
        try{update(draw)}catch(error){
          failed=true;state.reason='fallback';release();
          console.warn('Keeping live park shadows',error);
        }
      }else publish(0);
      // Do not reuse a stale large moving or destructible silhouette. Keep
      // desktop's intermediate range; only permanent batches can be skipped.
      if(wide)wide.shadow.needsUpdate=true;
      const prior=wideView;wideView=view;
      try{return draw(lights,world,view)}finally{wideView=prior}
    };
  }
  if(wide){
    const volume=wide.shadow.getFrustum();previous=volume.intersectsObject.bind(volume);
    volume.intersectsObject=o=>!(state.ready===ALL&&cache.entries.get(o)?.bits)&&previous(o)&&!(state.ready===ALL&&summitRailOutside(o,renderer,scene,wideView,wide));
  }
  install();
  renderer.domElement.addEventListener('webglcontextlost',()=>{
    lost=true;state.reason='lost';release();
  });
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
    // r160 replaces WebGLShadowMap (including any gate installed on it).
    lost=false;failed=!canBake(renderer);lastDone=-1;quiet=0;state.resets++;
    state.reason=failed?'fallback':'waiting';
    if(wide)wide.shadow.needsUpdate=true;
    install();
  });
}
