import * as T from './vendor/three.module.min.js';

// Fitted ReedwaterPassage only. Two existing east cells have long clipped
// ends of their own when the spatial chooser suppresses the whole draw.
const counts=new Map([
  ['Canopy_feed_rim',75144],['Canopy_west',48564],['Canopy_east',86400],
  ['Canopy_east cells 7,-4',28458],['Canopy_east cells 8,-3',9525],
  ['Scalloped_banks',45060],['Gate_steel',15432],['Link_body',17400],['Shaft_stanchions',20316]
]);
// 104 triangles keeps the rim's separate runs tight at the ridge without
// subdividing any draw or walking individual triangles at render time.
const step=104*3,point=new T.Vector3(),mv=new T.Matrix4(),clip=new T.Matrix4(),frustum=new T.Frustum();
// Diagonal boxes fit these banks. From (x-z,y,x+z) back to local xyz.
const local=new T.Matrix4().set(.5,0,.5,0, 0,1,0,0, -.5,0,.5,0, 0,0,0,1);
const rigid=Symbol.for('joelbot.occlusionRigid');
const boundedView=(v,i)=>Math.abs(v)<=(i<12?2:1024);
const boundedProjection=v=>Math.abs(v)<=8;

function* reedwaterRangeSteps(o){
  const count=counts.get(o.name),g=o.geometry,m=o.material;
  if(!count||o.constructor!==T.Mesh||o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||
     o.onAfterRender!==T.Object3D.prototype.onAfterRender||g?.index?.count!==count||
     m?.constructor!==T.MeshStandardMaterial)return;
  const p=g.attributes.position,ix=g.index,xyz=p?.array,ids=ix.array,compile=m.onBeforeCompile,version=m.version;
  if(!(xyz instanceof Float32Array)||!(ids instanceof Uint16Array)||
     (compile!==T.Material.prototype.onBeforeCompile&&compile[rigid]!==true))return;
  function valid(){
    return !o.matrixAutoUpdate&&!o.castShadow&&!o.customDepthMaterial&&!o.customDistanceMaterial&&
      o.geometry===g&&!g.isInstancedBufferGeometry&&!g.groups.length&&!g.morphAttributes.position?.length&&
      g.drawRange.start===0&&g.drawRange.count===Infinity&&g.attributes.position===p&&g.index===ix&&
      p.array===xyz&&p.version===0&&p.itemSize===3&&xyz.length===3*p.count&&!p.normalized&&!p.isInterleavedBufferAttribute&&
      ix.array===ids&&ix.version===0&&ix.itemSize===1&&!ix.normalized&&ix.count===count&&ids.length===count&&
      o.material===m&&m.version===version&&m.onBeforeCompile===compile&&m.onBeforeRender===T.Material.prototype.onBeforeRender&&
      !m.precision&&!m.transparent&&m.opacity===1&&!m.alphaTest&&!m.alphaHash&&!m.wireframe&&
      m.depthTest&&m.depthWrite&&m.colorWrite&&!m.displacementMap&&!m.clippingPlanes?.length;
  }
  if(!valid())return;
  const boxes=[];
  for(let i=0;i<count;i+=step){
    const box=new T.Box3(),end=Math.min(i+step,count);
    for(let k=i;k<end;k++){
      const j=3*ids[k],x=xyz[j],y=xyz[j+1],z=xyz[j+2];
      if(!(Math.abs(x)<=128&&Math.abs(y)<=128&&Math.abs(z)<=128))return;
      box.expandByPoint(point.set(x-z,y,x+z));
    }
    boxes.push(box);
    if((boxes.length&7)===0)yield;
  }
  // The whole mesh remains visible until the exact range is ready.
  if(!valid()||o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||
     o.onAfterRender!==T.Object3D.prototype.onAfterRender)return;

  // Three r160 calls the object hook before computing modelViewMatrix.
  // Use this draw's exact matrices, including any menu crop. Test only
  // w +/- x, w +/- y and w, with a 0.25 clip-unit highp rounding margin.
  // Ignoring depth avoids sensitivity to the far-plane subtraction.
  let trimmed=false;
  o.onBeforeRender=function(renderer,scene,camera,geometry,material,group){
    if(trimmed)restore(); // Recover if an earlier render aborted before the after hook.
    if(this!==o||o.onAfterRender!==restore||geometry!==g||material!==m||group||scene.overrideMaterial||
       !camera.isPerspectiveCamera||camera.isArrayCamera||renderer.xr.isPresenting||
       !renderer.capabilities.isWebGL2||renderer.capabilities.precision!=='highp'||!valid())return;
    mv.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
    const projection=camera.projectionMatrix;
    if(!mv.elements.every(boundedView)||!projection.elements.every(boundedProjection))return;
    const e=clip.multiplyMatrices(projection,mv).multiply(local).elements;
    e[2]=e[6]=e[10]=e[14]=0;e[15]+=.25;
    frustum.setFromProjectionMatrix(clip);
    let lo=0,hi=boxes.length;
    while(lo<hi&&!frustum.intersectsBox(boxes[lo]))lo++;
    while(hi>lo&&!frustum.intersectsBox(boxes[hi-1]))hi--;
    if(lo===0&&hi===boxes.length)return;
    // Negative count is r160's no-draw path, as in scenery-shadows.js.
    if(lo===hi)g.setDrawRange(0,-1);
    else g.setDrawRange(lo*step,Math.min(count,hi*step)-lo*step);
    trimmed=true;
  };
  function restore(){
    if(trimmed){g.setDrawRange(0,Infinity);trimmed=false}
  }
  o.onAfterRender=restore;
}

// Identical bound construction and hook order; the sliced installer does
// not expose any partial bounds to the renderer.
export function reedwaterRanges(o){for(const _ of reedwaterRangeSteps(o)){} }
export async function reedwaterRangesSliced(o,slice){
  for(const _ of reedwaterRangeSteps(o))if(slice.needed())await slice("range bounds");
}
