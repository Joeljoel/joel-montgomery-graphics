import * as T from './vendor/three.module.min.js';

// Pilot: one cached depth tile for permanent scenery in the ordinary sun map.
// The live map moves in whole texels, so a tile on that same grid can be
// copied straight into it before moving casters draw. The depth test then
// keeps the nearest blocker: one sun term, one filter, no second shadow.
// Outside the tile, or after any fixed caster changes, the original full
// pass runs. No material, light count, resolution or filter changes.
export const TILE=2048;
const UPSTREAM=84,NEAR=.5,FAR=130,SETTLE=20;
// Complete list of silhouettes that never move, break or get rebuilt. A
// cell holding any other family (breakers, food court, umbrellas) stays live.
const permanent=new Set(['Slide support beams','Palm stair tower treads','Palm stair tower landings',
  'Wave Pool bridge deck','Wave Pool bridge rails','Wave Pool bridge beams','Upper Canopy terrace junction',
  'Canopy boardwalk decks','Canopy timber platforms','Fountain basin','Fountain pedestal',
  'Fountain lower cup','Fountain stem','Fountain upper cup','Hub gap deck','Raft crossing planters','Raft crossing conduit depth']);
export function isFixed(o){
  if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o.isBatchedMesh||Array.isArray(o.material))return false;
  const f=o.userData.casterFamilies;
  return f?f.every(k=>permanent.has(k)):o.userData.fixedSun===true;
}
const same=(a,b)=>{for(let i=0;i<16;i++)if(a[i]!==b[i])return false;return true};
const stamp=o=>{
  const g=o.geometry,m=o.material;
  // Silhouette draw ranges are toggled by their own depth hook.
  const own=!!o.userData.casterFamilies;
  return {geometry:g,position:g.attributes.position.version,index:g.index?.version,material:m,side:m.side,
    shadowSide:m.shadowSide,shows:m.visible,depth:o.customDepthMaterial,start:own||g.drawRange.start,count:own||g.drawRange.count};
};
// Runs per caster per frame: no allocation.
function unchanged(o,s){
  const g=o.geometry,m=o.material;
  return g===s.geometry&&g.attributes.position.version===s.position&&g.index?.version===s.index&&
    m===s.material&&m.side===s.side&&m.shadowSide===s.shadowSide&&m.visible===s.shows&&o.customDepthMaterial===s.depth&&
    (s.start===true||g.drawRange.start===s.start&&g.drawRange.count===s.count);
}
// Intact batches and their spatial sections are the same triangles.
const identity=o=>o.parent?.spatialSource??o;

// Pure light-space arithmetic, shared with the offline check.
export function tileMapping(c,centre,axes,unit,size,near,far,upstream){
  const pad=(TILE-size)/2,along=(v,a)=>v.dot(a)-centre.dot(a);
  const x=Math.round(along(c,axes.right)/unit),y=Math.round(along(c,axes.up)/unit),d=along(c,axes.direction);
  return {x:x+pad,y:y+pad,
    covered:Math.abs(x)<=pad&&Math.abs(y)<=pad&&Math.abs(d)<=UPSTREAM-upstream,
    scale:(FAR-NEAR)/(far-near),offset:(NEAR-UPSTREAM+upstream+d-near)/(far-near)};
}

export function fixedSun(renderer,scene,sun,at,{axes,unit,near,far,upstream}){
  const size=sun.shadow.mapSize.x;
  if(!renderer.capabilities.isWebGL2||renderer.capabilities.maxTextureSize<TILE||!renderer.shadowMap.enabled)return;
  const centre=at.clone();
  for(const a of [axes.right,axes.up]){const d=centre.dot(a);centre.addScaledVector(a,Math.round(d/unit)*unit-d)}
  // This light is never added to the scene, so no program sees another light.
  const tile=new T.DirectionalLight(0xffffff,0),sh=tile.shadow,span=TILE*unit/2;
  tile.name='Fixed scenery depth';
  tile.target.position.copy(centre);tile.position.copy(centre).addScaledVector(axes.direction,UPSTREAM);
  tile.updateMatrixWorld();tile.target.updateMatrixWorld();
  Object.assign(sh.camera,{left:-span,right:span,top:span,bottom:-span,near:NEAR,far:FAR});
  sh.camera.updateProjectionMatrix();sh.mapSize.set(TILE,TILE);

  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const copy=new T.ShaderMaterial({
    uniforms:{tile:{value:null},shift:{value:new T.Vector2()},scale:{value:1},offset:{value:0}},
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`#include <packing>
      uniform highp sampler2D tile;uniform vec2 shift;uniform float scale,offset;
      void main(){
        vec4 texel=texelFetch(tile,ivec2(floor(gl_FragCoord.xy)+shift+.25),0);
        if(all(equal(texel,vec4(1.))))discard; // the map is already clear
        float z=unpackRGBAToDepth(texel)*scale+offset;
        if(z>=1.)discard;
        z=max(z,0.);
        gl_FragDepth=z;gl_FragColor=packDepthToRGBA(z);
      }`
  });
  const seed=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}));
  seed.name='Fixed scenery depth copy';seed.customDepthMaterial=copy;
  seed.castShadow=true;seed.frustumCulled=false;seed.visible=false;
  scene.add(seed);

  const draw=renderer.shadowMap.render.bind(renderer.shadowMap),moved=new WeakSet();
  const state=sun.userData.fixedSun={enabled:true,active:false,bakes:0,casters:0,bakeCalls:0,bakeTriangles:0,centre,tile:TILE};
  let baked=null,added=false,calm=0,wait=SETTLE,filtering=false;
  const frustum=sun.shadow.getFrustum(),inside=frustum.intersectsObject.bind(frustum);
  frustum.intersectsObject=o=>{
    if(!filtering)return inside(o);
    if(baked.has(identity(o)))return false;
    if(!inside(o))return false;
    // A late asset still draws live until the next bake includes it.
    if(isFixed(o)&&!moved.has(identity(o)))added=true;
    return true;
  };
  function shown(o){
    for(;o;o=o.parent){if(!o.visible)return false;if(o===scene)return true}
    return false;
  }
  function valid(){
    for(const [o,e] of baked){
      if(!same(o.matrixWorld.elements,e.matrix)){moved.add(o);return false}
      if(!o.castShadow||!(e.root?e.root.parent&&(o.visible||e.root.visible)&&shown(o.parent):shown(o)))return false;
      if(!unchanged(o,e.stamp))return false;
    }
    return true;
  }
  function bake(camera){
    const roots=new Map(),muted=[],next=new Map();
    scene.traverse(o=>{if(o.spatialSource)roots.set(o.spatialSource,o)});
    sh.updateMatrices(tile);
    const volume=sh.getFrustum();
    scene.traverse(o=>{
      if(!o.castShadow)return;
      const key=identity(o);
      if(!isFixed(o)||moved.has(key)){muted.push(o);return}
      if(!shown(o)||!volume.intersectsObject(key))return;
      if(!next.has(key))next.set(key,{matrix:[...key.matrixWorld.elements],stamp:stamp(key),root:roots.get(key)});
    });
    const info=renderer.info.render,calls=info.calls,triangles=info.triangles;
    for(const o of muted)o.castShadow=false;
    try{draw([tile],scene,camera)}finally{for(const o of muted)o.castShadow=true}
    copy.uniforms.tile.value=sh.map.texture;
    baked=next;added=false;calm=0;state.bakes++;state.casters=next.size;
    state.bakeCalls=info.calls-calls;state.bakeTriangles=info.triangles-triangles;
  }
  function ready(camera){
    if(baked){
      if(!valid()){baked=null;calm=0;wait=Math.min(320,wait*2);return false}
      if(!added||++calm<wait)return true;
    }else if(++calm<wait)return false;
    if(added)wait=Math.min(320,wait*2); // back off while assets stream in
    bake(camera);
    return true;
  }
  renderer.domElement.addEventListener('webglcontextrestored',()=>{baked=null;calm=0});
  renderer.shadowMap.render=(lights,world,camera)=>{
    state.active=false;
    if(world!==scene||!state.enabled||!lights.includes(sun))return draw(lights,world,camera);
    const m=tileMapping(sun.target.position,centre,axes,unit,size,near,far,upstream);
    if(!m.covered||!ready(camera))return draw(lights,world,camera);
    copy.uniforms.shift.value.set(m.x,m.y);copy.uniforms.scale.value=m.scale;copy.uniforms.offset.value=m.offset;
    copy.uniformsNeedUpdate=true;
    seed.visible=filtering=state.active=true;
    try{draw([sun],scene,camera)}finally{seed.visible=filtering=false}
    if(lights.length>1)draw(lights.filter(l=>l!==sun),scene,camera);
  };
}
