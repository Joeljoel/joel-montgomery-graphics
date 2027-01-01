import * as T from './vendor/three.module.min.js';

// From the upper Wave approach the Palm intake and its electrical fittings
// project behind two east-facing retaining walls. Certify four triangles in
// the *drawn* Basin shell. Neither the collision layout nor a cell substitute
// is evidence that the solid faces are in the current colour pass.
const bounds=new WeakMap();
const first=[-94,22.5,-18, -94,-8,-18, -94,22.5,-45,
             -94,-8,-18, -94,-8,-45, -94,22.5,-45];
const second=[-83,-8,-7, -83,-8,-18, -83,20,-18, -83,-8,-7, -83,20,-18, -83,17,Math.fround(-9.04)];
const view=new T.Matrix4(),clip=new T.Matrix4(),point=new T.Vector4(),world=new T.Box3(),viewport=new T.Vector4();

function registerWaveWalls(mesh,origin){
  const material=mesh.material;
  return {mesh,origin,material,compile:material.onBeforeCompile,
    // The second pair forms a trapezoid. Stay inside its shorter edge.
    walls:[{x:origin-94,z0:-44.5,z1:-18.5,y0:-7.5,y1:22},
           {x:origin-83,z0:-17.5,z1:-9.55,y0:-7.5,y1:16.5}]};
}

function intact(o,m){
  return o.constructor===T.Mesh&&o.onBeforeRender===T.Object3D.prototype.onBeforeRender&&
    o.material===m&&m.onBeforeRender===T.Material.prototype.onBeforeRender&&!m.precision&&
    m.visible&&!m.transparent&&m.opacity===1&&!m.alphaTest&&!m.alphaHash&&!m.wireframe&&
    m.depthTest&&m.depthWrite&&m.depthFunc===T.LessEqualDepth&&m.colorWrite&&!m.stencilWrite&&
    m.blending===T.NormalBlending&&!m.alphaToCoverage&&
    !m.polygonOffset&&!m.displacementMap&&!m.clippingPlanes?.length;
}

function supported(renderer,camera,depthBits){
  const p=camera.projectionMatrix.elements;
  if(!renderer.capabilities.isWebGL2||renderer.capabilities.precision!=='highp'||
     renderer.capabilities.logarithmicDepthBuffer||renderer.xr.isPresenting||renderer.getRenderTarget()||
     renderer.clippingPlanes.length||p[1]||p[2]||p[3]||p[4]||p[6]||p[7]||p[12]||p[13]||p[11]!==-1||p[15]!==0||
     p[10]!== -(235+.06)/(235-.06)||p[14]!== -2*235*.06/(235-.06)||
     camera.scale.x!==1||camera.scale.y!==1||camera.scale.z!==1)return false;
  renderer.getViewport(viewport);
  const pr=renderer.getPixelRatio();
  // Keep the half-metre inset comfortably larger than raster rounding.
  if(!(viewport.z*pr*p[0]>=1100&&viewport.w*pr*p[5]>=1100))return false;
  const gl=renderer.getContext();
  return depthBits>=24&&gl.drawingBufferWidth>=640&&gl.drawingBufferHeight>=360;
}

function wallDraw({mesh:source,material:m,compile,origin},scene,camera){
  // In wide Summit mode the source is retained but hidden. Only the independently certified live cell carries all four faces.
  if(source.parent?.parent!==scene||source.material!==m)return null;
  const roots=source.parent.children.filter(root=>root.spatialSource===source&&root.visible);
  let o=source,starts=[16734,16737,17295,17334],count=312663;
  if(!source.visible){
    if(source.geometry.index?.count!==352503||roots.length!==1)return null;
    const cells=roots[0].children.filter(c=>c.name==='Basin sandstone cell -3,-1');
    if(cells.length!==1)return null;
    o=cells[0];starts=[135,138,690,729];count=140445;
    if(o.parent!==roots[0]||o.geometry.attributes.position!==source.geometry.attributes.position||o.material!==m)return null;
  }
  else if(roots.length)return null;
  const g=o.geometry,p=g.attributes.position,ix=g.index;
  if(!o.visible||!o.parent?.visible||!source.parent.visible||!scene.visible||scene.overrideMaterial||
     !camera.layers.test(o.layers)||!intact(o,m)||!m.isMeshPhongMaterial||m.side!==T.FrontSide||
     m.onBeforeCompile!==compile||o.boundingSphere||!g.boundingSphere||g.groups.length||g.morphAttributes.position||g.drawRange.start!==0||
     g.drawRange.count!==Infinity||ix?.count!==count||ix.version||!(ix.array instanceof Uint32Array)||
     !p||p.version!==1||p.itemSize!==3||p.normalized||!(p.array instanceof Float32Array)||p.isInterleavedBufferAttribute)return null;
  o.updateWorldMatrix(true,false);
  const e=o.matrixWorld.elements;
  for(let i=0;i<16;i++)if(e[i]!== (i===12?origin:i%5===0?1:0))return null;
  // summit-light's bore discard only applies at z=-65. Both complete
  // pairs lie at z>=-45. Check the actual post-compaction corners and
  // require both faces well within this unparented perspective camera.
  view.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
  clip.multiplyMatrices(camera.projectionMatrix,view);
  function face(start,n,xyz){
    for(let j=0;j<3;j++){
      const i=3*ix.array[start+j],k=n+3*j;
      if(p.array[i]!==xyz[k]||p.array[i+1]!==xyz[k+1]||p.array[i+2]!==xyz[k+2])return null;
      const v=point.set(xyz[k],xyz[k+1],xyz[k+2],1);
      if(!(g.boundingSphere.center.distanceToSquared(v)<g.boundingSphere.radius**2))return null;
      v.applyMatrix4(clip);
      if(!(v.w>90&&v.w<210&&Math.abs(v.x)<.94*v.w&&Math.abs(v.y)<.94*v.w))return null;
    }
    return true;
  }
  return face(starts[0],0,first)&&face(starts[1],9,first)&&face(starts[2],0,second)&&face(starts[3],9,second)?o:null;
}

// Only the small rigid meshes in the intake. Scan their immutable local
// positions once. Transform the full box with *this* draw's world matrix,
// including raft motion, tilt and any moving plug. No per-frame searches.
function hidden(o,g,m,eye,proof,within){
  const e=o.matrixWorld.elements,x=e[12]-proof.origin;
  if(x< -140||x> -85||e[14]< -49||e[14]> -5||o.geometry!==g||!intact(o,m)||
     !(m.isMeshStandardMaterial||m.isMeshPhongMaterial)||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||
     g.isInstancedBufferGeometry||g.morphAttributes.position||g.groups.length)return false;
  const p=g.attributes.position;
  if(!p||p.version||p.count>4400||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||
     !(p.array instanceof Float32Array)||p.usage!==T.StaticDrawUsage)return false;
  let local=bounds.get(p);
  if(!local){local=new T.Box3().setFromBufferAttribute(p);bounds.set(p,local)}
  world.copy(local).applyMatrix4(o.matrixWorld);
  // Depth separation in addition to the half-metre inset on all sides.
  for(const w of proof.walls)if(world.max.x<w.x-5&&within(w,eye,world))return true;
  return false;
}

// Keep works-occlusion.js byte-identical. QA checks this containment
// function verbatim against that module and the certificate against the patch.
function within(w,eye,b){
  if(w.y!==undefined){
    if(eye.y<=w.y+.75||b.max.y>=w.y-.15)return false;
    const t0=(w.y-eye.y)/(b.min.y-eye.y),t1=(w.y-eye.y)/(b.max.y-eye.y);
    if(!(t0>0&&t0<1&&t1>0&&t1<1))return false;
    const tn=Math.min(t0,t1),tf=Math.max(t0,t1);
    const xmin=eye.x+(b.min.x-eye.x)*(b.min.x>=eye.x?tn:tf),xmax=eye.x+(b.max.x-eye.x)*(b.max.x>=eye.x?tf:tn);
    const zmin=eye.z+(b.min.z-eye.z)*(b.min.z>=eye.z?tn:tf),zmax=eye.z+(b.max.z-eye.z)*(b.max.z>=eye.z?tf:tn);
    return xmin>w.x0&&xmax<w.x1&&zmin>w.z0&&zmax<w.z1;
  }
  let t0,t1,lo,hi,origin,min,max;
  if(w.x!==undefined){
    const west=eye.x>w.x;
    if((west?eye.x-w.x:w.x-eye.x)<=.75||(west?b.max.x>=w.x-.15:b.min.x<=w.x+.15))return false;
    t0=(w.x-eye.x)/(b.min.x-eye.x);t1=(w.x-eye.x)/(b.max.x-eye.x);
    lo=w.z0;hi=w.z1;origin=eye.z;min=b.min.z;max=b.max.z;
  }else{
    const north=w.z<eye.z;
    if(north?b.max.z>=w.z-.15:b.min.z<=w.z+.15)return false;
    t0=(w.z-eye.z)/(b.min.z-eye.z);t1=(w.z-eye.z)/(b.max.z-eye.z);
    lo=w.x0;hi=w.x1;origin=eye.x;min=b.min.x;max=b.max.x;
  }
  if(!(t0>0&&t0<1&&t1>0&&t1<1))return false;
  const tn=Math.min(t0,t1),tf=Math.max(t0,t1);
  const amin=origin+(min-origin)*(min>=origin?tn:tf);
  const amax=origin+(max-origin)*(max>=origin?tf:tn);
  if(!(amin>lo&&amax<hi))return false;
  const ymin=eye.y+(b.min.y-eye.y)*(b.min.y>=eye.y?tn:tf);
  const ymax=eye.y+(b.max.y-eye.y)*(b.max.y>=eye.y?tf:tn);
  return ymin>w.y0&&ymax<w.y1;
}

// Bind once, after loading, only for the private run. Identify the actual
// spatial source and its installed sandstone + gap + summit crossing hook.
// Keep no registration on the scene, global switch or context listener.
export function bindOverlook(renderer,scene,origin){
  const mesh=scene.getObjectByName('Sandstone · Basin Plaza rock banking and wave toes');
  const key=T.Material.prototype.onBeforeCompile.toString()+'|splash-sandstone-2|gap-silt-1-summit-crossing';
  if(!mesh?.userData.fixedSun||!mesh.parent?.children.some(batch=>batch.spatialSource===mesh)||
     mesh.material?.customProgramCacheKey?.()!==key||
     Function.prototype.toString.call(mesh.material.onBeforeCompile).replace(/\s/g,'')!==
       'function(shader,renderer){compile.call(this,shader,renderer);apply(shader);}')
    throw Error('Expected fitted Basin shell and crossing shader');
  const proof=registerWaveWalls(mesh,origin),gl=renderer.getContext();
  const depthBits=gl.getParameter(gl.DEPTH_BITS);
  return (camera,enabled,render,row)=>{
    const eye=camera.position,x=eye.x-proof.origin;
    if(enabled!==true||!(x>50&&x<92&&eye.y>16&&eye.y<32&&eye.z> -22&&eye.z<12&&camera.matrixWorld.elements[8]>.92)||
       !camera.isPerspectiveCamera||camera.parent||camera.isArrayCamera||camera.near!==.06||camera.far!==235||
       renderer.getContext()!==gl||!supported(renderer,camera,depthBits))return render.call(renderer,scene,camera);
    const wall=wallDraw(proof,scene,camera);if(!wall)return render.call(renderer,scene,camera);
    let drawn=false;
    const draw=renderer.renderBufferDirect;
    renderer.renderBufferDirect=function(cam,s,g,m,o,group){
      if(cam===camera&&s===scene&&o===wall&&g===wall.geometry&&m===wall.material){const result=draw.call(this,cam,s,g,m,o,group);drawn=true;row.certified=true;return result}
      if(drawn&&cam===camera&&s===scene&&hidden(o,g,m,eye,proof,within)){row.omitted++;return}
      return draw.call(this,cam,s,g,m,o,group);
    };
    try{return render.call(renderer,scene,camera)}finally{renderer.renderBufferDirect=draw}
  };
}
