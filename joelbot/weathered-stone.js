import * as T from './vendor/three.module.min.js';
import {cuts} from './weathered-stone-geo.js?v=0.491.0-dev';

const prototypes={};
const min=new T.Vector3(),size=new T.Vector3(),center=new T.Vector3();
// Replaces named stone-tagged primitives, never a whole visual material.
// Their authored locations, orientation, measured bounds and playing geometry
// do not change. The desert entrance is not tagged in the first place.
export function replaceStoneForm(m,kind,sidesOnly,family){
  if(!m.isMesh||!kind||sidesOnly)return null;
  const g=m.geometry;
  const {type}=g;
  if(!['BoxGeometry','CylinderGeometry','DodecahedronGeometry','IcosahedronGeometry'].includes(type))return null;
  if(!g.boundingBox)g.computeBoundingBox();g.boundingBox.getSize(size);g.boundingBox.getCenter(center);
  min.copy(size).multiply(m.scale);
  const w=Math.abs(min.x),h=Math.abs(min.y),d=Math.abs(min.z),prior=g.index?g.index.count:g.attributes.position.count;
  if(!w||!d||h<.23||Math.max(w,h,d)<2.25)return null;
  // A thin closure against an existing trim, liner, coping or doorway
  // stays sealed and fixed-size. Rock placed in front uses a real rough profile.
  const role=['Old north/west Gap wall core','East cutback old retaining wall','Practice approach sandstone rock cores'].includes(m.userData.stoneFamily)&&type==='BoxGeometry'&&h>=6&&Math.max(w,d)>=12&&Math.min(w,d)*1.7<Math.max(w,d)?'Macro':
    type==='BoxGeometry'&&h>1.15&&Math.min(w,d)<2.10?'Seal':
    kind!==4&&Math.max(w,d)>4.45&&Math.max(w,d)/h>1.11?'Round':'Talus';
  const seed=Math.abs(Math.floor(97*m.position.x+179*m.position.y+227*m.position.z))%3;
  const name=role+(seed+1), template=prototypes[name]??=build(cuts[name]);
  const next=template.clone();
  if(role==='Macro'&&d>w)next.rotateY(Math.PI/2);
  next.scale(size.x,size.y,size.z).translate(center.x,center.y,center.z);
  m.geometry=next;
  return {bed:template.attributes.bedrock,indices:template.index,prior,next:template.index.count,role};
}
function build([p,n,c,i]){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  g.setAttribute('bedrock',new T.Float32BufferAttribute(c,1));
  g.setIndex(i);
  return g;
}
