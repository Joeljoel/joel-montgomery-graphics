import * as T from './vendor/three.module.min.js';

// One shared face renderer for regular enemies (Basic, Bounce, Spike, Shield,
// Shield+Spike, Flyer, small Thrower). It follows the hero's fixed-eye approach
// in player-art.js: the visor material carries a lattice of whole square
// pixels in visor space, so an eye can open, squint or change shape in whole
// squares and never slides off the glass. The visor is zero-roughness black
// glass. Each model keeps its own eye colour, taken from its existing optic.
//
// One compiled program serves every enemy: per-model numbers are uniforms.

// Visor-space cell edge and eye footprint in whole cells. Positions of the
// eyes still come from each model's own optic geometry (or the procedural
// visor), so the layout follows the artwork. Cell edges are chosen so the
// world-space pixel size matches across models after their root scale.
export const FACES={
  patrol:{cell:.0055,hx:4,hy:7,round:2},
  thrower:{cell:.0085,hx:4,hy:7,round:2}
};

// The hero's studio reflection cards belong to the renderer, so view.js hands
// the shared finisher over once. Faces built earlier wait for it.
let gloss=null;
const waiting=new Set();
export function setFaceGloss(apply){
  gloss=apply;
  for(const m of waiting)apply(m);
  waiting.clear();
}

const vertex=`
varying vec2 faceXY;
`;
const fragment=`
varying vec2 faceXY;
uniform vec3 faceColor;
uniform vec4 faceGrid;  // cell edge, grid origin x, grid origin y, corner radius (cells)
uniform vec4 faceEye;   // eye centre x (cells, mirrored), eye centre y, half width, half height
uniform float faceOpen; // 1 open, toward 0 a one-row slit
`;
const body=`
  vec2 faceCoord=(faceXY-faceGrid.yz)/faceGrid.x;
  vec2 faceCell=floor(faceCoord)+.5;
  float rows=max(.5,faceEye.w*faceOpen);
  vec2 faceHalf=vec2(faceEye.z,rows);
  vec2 faceQ=abs(vec2(abs(faceCell.x)-faceEye.x,faceCell.y-faceEye.y))-faceHalf+faceGrid.w;
  float faceMask=step(length(max(faceQ,0.))+min(max(faceQ.x,faceQ.y),0.)-faceGrid.w,0.);
  vec2 faceFoot=max(fwidth(faceCoord),vec2(.001));
  vec2 faceCover=clamp((.395-abs(faceCoord-faceCell))/faceFoot+.5,0.,1.);
  float faceFade=smoothstep(.28,.95,max(faceFoot.x,faceFoot.y));
  float faceLit=faceMask*mix(faceCover.x*faceCover.y,.78,faceFade);
  outgoingLight=mix(outgoingLight,faceColor,faceLit);
`;

// Turn a visor material into the shared fixed-pixel display. `spec` carries the
// model's grid origin, eye centre (x in visor units, mirrored) and the family
// (FACES key). Returns the live uniforms: set `.faceOpen.value` for expression.
export function pixelVisor(material,{family,x,y,eyeX,eyeY=y,color}){
  const f=FACES[family];
  const {cell,hx,hy,round}=f;
  // Whole-cell edges: the eye spans integer cell boundaries.
  const ex=Math.round(eyeX/cell-hx)+hx;
  const ey=Math.round((eyeY-y)/cell-hy)+hy;
  const uniforms={
    faceColor:{value:new T.Color(color)},
    faceGrid:{value:new T.Vector4(cell,x,y,round)},
    faceEye:{value:new T.Vector4(ex,ey,hx,hy)},
    faceOpen:{value:1}
  };
  material.color.setRGB(.004,.006,.012);
  material.metalness=.1;material.roughness=0;
  material.customProgramCacheKey=()=>'enemy-face-1';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=vertex+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n faceXY=position.xy;');
    shader.fragmentShader=fragment+shader.fragmentShader.replace(
      '#include <opaque_fragment>',body+'#include <opaque_fragment>');
  };
  material.needsUpdate=true;
  if(gloss)gloss(material);else waiting.add(material);
  material.userData.face=uniforms;
  return uniforms;
}

// Procedural visor: the ink lens (fallback art) centred on (0,y), eyes at +-eyeX.
export function proceduralVisor(geometry,family,{y,eyeX,color}){
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0}));
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.userData.face=pixelVisor(mesh.material,{family,x:0,y,eyeX,color});
  return mesh;
}

// Fit a cloned glTF hull, reading the model's own visor and optic so the layout
// follows the artwork. Returns the uniforms, or null if the shell lacks the
// expected parts (the original eyes are then left alone).
export function glbFace(root,family){
  let visor,optic;
  root.traverse(o=>{
    if(!o.isMesh)return;
    const n=o.material.name;
    if(n==='Smoked optics'&&!visor)visor=o;
    else if(n==='Warm optic'&&!optic)optic=o;
  });
  if(!visor||!optic||!visor.material.isMeshStandardMaterial||!optic.material.isMeshStandardMaterial)return null;
  const glass=visor.geometry;
  glass.computeBoundingBox();
  const g=glass.boundingBox,p=optic.geometry.attributes.position;
  let near=Infinity,far=0,lo=Infinity,hi=-Infinity;
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)),y=p.getY(i);
    near=Math.min(near,x);far=Math.max(far,x);lo=Math.min(lo,y);hi=Math.max(hi,y);
  }
  // The optic's own colour: its emissive output plus the lit base it showed in the sun.
  const m=optic.material,color=m.emissive.clone().multiplyScalar(m.emissiveIntensity).add(m.color.clone().multiplyScalar(1.2));
  const uniforms=pixelVisor(visor.material,{
    family,x:0,y:(g.min.y+g.max.y)/2,eyeX:(near+far)/2,eyeY:(lo+hi)/2,color
  });
  optic.parent.remove(optic);
  return uniforms;
}
