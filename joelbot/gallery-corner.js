import * as T from './vendor/three.module.min.js';

// Front-facing triangles in the finished shell, in local space. Check the
// actual draw indices, including the north face split across two cells.
// The north rectangles overlap by 2 m. Include the lower west box's
// top face, too. From above the deck it backs the joint at y=20 where
// the upper and lower west faces have different lengths.
// Entries are [cell x, cell index offset, whole index offset, vertices].
const faces=[
  [3,33,19437, [77,0,12, 159,0,12, 159,33,12]],
  [2,21,19434, [77,33,12, 77,0,12, 159,33,12]],
  [1,258,19470,[67,33,12, 67,0,12, 79,33,12, 67,0,12, 79,0,12, 79,33,12]],
  [1,270,19482,[69,20,38, 69,0,38, 69,20,12, 69,0,38, 69,0,12, 69,20,12]],
  [1,282,19494,[67,20,12, 67,20,38, 69,20,12, 67,20,38, 69,20,38, 69,20,12]],
  [1,306,19518,[69,32,32, 69,20,32, 69,32,12, 69,20,32, 69,20,12, 69,32,12]]
];
function matches(g,start,xyz){
  const p=g.attributes.position,ix=g.index;
  if(!p||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||!(p.array instanceof Float32Array)||
     !ix||ix.itemSize!==1||ix.normalized||ix.isInterleavedBufferAttribute||start+xyz.length/3>ix.count)return false;
  for(let j=0;j<xyz.length;j+=3){
    const k=ix.array[start+j/3]*3;
    if(p.array[k]!==xyz[j]||p.array[k+1]!==xyz[j+1]||p.array[k+2]!==xyz[j+2])return false;
  }
  return true;
}
const plain=T.Object3D.prototype.onBeforeRender;
const finishes=new WeakSet();
export function galleryRigidFinish(material){
  // Opt in only the two fragment-only lining tints, only in this room.
  finishes.add(material.onBeforeCompile);
}
function atOrigin(o,x){
  const a=o.matrixWorld.elements;
  for(let i=0;i<16;i++)if(a[i]!==(i===12?x:i%5===0?1:0))return false;
  return true;
}

// Called by the existing main-camera wall guard. A different bake, edit,
// transform, replacement, hidden face or unsupported view keeps the
// previous individual rectangle tests. No large buffer scan at entry.
export function galleryCorner(origin,shell,cells,returns,extension){
  const material=shell?.material,compile=material?.onBeforeCompile,parent=shell?.parent;
  const corner={west:origin+69,east:origin+158.8,material};
  let root,parts;
  return (scene,camera,renderer)=>{
    const eye=camera.position;
    if(!(eye.x>corner.west+2&&eye.x<corner.east&&eye.z>14&&eye.z<31.8&&eye.y>20.75&&eye.y<31.8)||
       !camera.isPerspectiveCamera||camera.parent||camera.isArrayCamera||camera.near<.05||camera.near>.1||
       camera.far>235||camera.aspect>3||camera.fov>100||camera.zoom!==1||scene.overrideMaterial||
       renderer.xr?.isPresenting||renderer.clippingPlanes?.length||renderer.capabilities?.precision!=='highp'||
       renderer.capabilities.logarithmicDepthBuffer||
       !extension||extension.broken||returns.length!==2||returns.some(b=>b.broken)||
       parent?.parent!==scene||!parent.visible||shell.parent!==parent)return null;
    const m=material;
    if(shell.material!==m||!m.isMeshPhongMaterial||!m.visible||m.transparent||m.alphaTest||m.alphaHash||
       m.opacity!==1||m.wireframe||m.displacementMap||m.clippingPlanes?.length||m.onBeforeCompile!==compile||
       m.side!==T.FrontSide||!m.depthTest||!m.depthWrite||!m.colorWrite||m.depthFunc!==T.LessEqualDepth||
       m.alphaToCoverage||m.blending!==T.NormalBlending||m.stencilWrite||m.polygonOffset||
       m.onBeforeRender!==T.Material.prototype.onBeforeRender)return null;
    const active=shell.visible?shell:cells();
    if(!active?.visible||active.parent!==parent)return null;
    if(root!==active){
      root=active;
      parts=root===shell?[shell]:[1,2,3].map(n=>root.children.find(o=>o.userData.spatialCell===n+',0'));
    }
    for(const o of parts){
      if(!o||!o.visible||o.parent!==(root===shell?parent:root)||o.material!==m||!o.layers.test(camera.layers)||
         o.constructor!==T.Mesh||o.onBeforeRender!==plain||!atOrigin(o,origin))return null;
      const g=o.geometry;
      if(g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||g.morphAttributes.position?.length)return null;
    }
    for(const [n,cell,whole,xyz] of faces){
      if(!matches(root===shell?shell.geometry:parts[n-1].geometry,root===shell?whole:cell,xyz))return null;
    }
    return corner;
  };
}

// Every ray to the box crosses x=west or z=12. The latest possible
// first crossing is bounded above by the smaller of the two latest
// plane hits (the nearest box coordinate along each axis). At that
// time even the extreme y, east and south coordinates must still be
// inside the open ends. At an earlier hit they are closer to the eye.
// At the closed ends the other plane cannot have been passed yet.
export function behindCorner(c,eye,b){
  const a=b.max;
  let t=1;
  if(a.x<c.west-1)t=(eye.x-c.west)/(eye.x-a.x);
  if(a.z<11)t=Math.min(t,(eye.z-12)/(eye.z-a.z));
  // Require a further 10% gap along the ray, even at grazing angles.
  return t>0&&t<.9&&eye.z+(a.z-eye.z)*t<31.8&&eye.x+(a.x-eye.x)*t<c.east&&
    eye.y+(a.y-eye.y)*t<31.8&&eye.y+(b.min.y-eye.y)*t>.2;
}
export function galleryExtra(o,m,c){
  // slide-flow stamps fixed 16-port batches once. The authored swap
  // replaces the geometry and invalidates the sphere. Jets are separate.
  if(o.isInstancedMesh)return o.name==='Pressure ports'&&o.count===16&&o.geometry.index?.count===1440&&
    o.instanceMatrix.version===0&&!o.morphTexture&&
    m.onBeforeCompile===T.Material.prototype.onBeforeCompile;
  return m===c.material||finishes.has(m.onBeforeCompile);
}
