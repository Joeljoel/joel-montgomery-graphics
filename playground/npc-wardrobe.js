import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {inks,near,far} from './npc-wardrobe-geo.js?v=0.559.0-dev';

// [head, top, leg, neck] slots are stable cast choices. Staff keep their
// own landmark uniforms and equipment and do not enter the civilian draw.
const catalog={
  splashAdult:[
    ['bucket','navyRash','stripe'],['cap','sunRash','trunks'],['','sport','sportBottom'],
    ['','retro','retroBottom'],['cap','bandeau','blueBottom'],['bucket','','trunks'],
    ['','','stripe'],['','navyRash','trunks'],['','sunRash','stripe'],[],[]
  ],
  splashJunior:[['cap','sunRash','trunks'],['bucket','navyRash','stripe'],['cap','onesie','juniorBlue'],
    ['','sunRash','stripe'],['','','trunks'],['','onesie','juniorBlue']],
  canyon:[
    ['cowboy','jacket','long','bandana'],['sandhat','vest','chaps'],
    ['','vest','olive','bandana'],['cowboy','','long'],['','','olive']
  ],
};
const ink=Object.fromEntries(Object.entries(inks).map(([k,v])=>[k,new T.Color('#'+v)]));
function hash(s){
  let h=0x811c9dc5;
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
  h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);return (h^h>>>16)>>>0;
}
export function visitorWardrobe(a,kid,slot){
  if(a.role!=='guest'||a.dress||a.clip)return null;
  let styles;
  if(a.zone==='canyon')styles=catalog.canyon[a.wardrobeSlot];
  else if(a.zone==='hub'||a.zone==='canopy'||a.zone==='palm'){
    const C=kid?catalog.splashJunior:catalog.splashAdult;
    styles=C[hash(a.zone+':'+slot+':npc-wardrobe-v1')%C.length];
  }
  return styles?.some(Boolean)?styles:null;
}
function tailoringNormals(g){
  // Non-indexed triangles retain their exported cloth inks. Weld only by
  // coincident positions to round the large cloth panels without blurring
  // hard lapel/brim breaks into the rest of the outfit.
  const pos=g.attributes.position,n=g.attributes.normal,src=n.array.slice();
  const heads=new Map(),next=new Int32Array(pos.count);
  // Prepend backwards to preserve the original summation order. A packed
  // base-200000 key fits exactly below 2^53 for local coordinates in range.
  for(let i=pos.count-1;i>=0;i--){
    const x=Math.round(pos.getX(i)*1e5),y=Math.round(pos.getY(i)*1e5),z=Math.round(pos.getZ(i)*1e5);
    const key=x>=-100000&&x<100000&&y>=-100000&&y<100000&&z>=-100000&&z<100000
      ?((x+100000)*200000+y+100000)*200000+z+100000:[x,y,z].join(':');
    next[i]=heads.get(key)??-1;
    heads.set(key,i);
  }
  // Read the original Float32 face normals even after earlier writes.
  for(const first of heads.values())for(let i=first;i>=0;i=next[i]){
    const a=src[3*i],b=src[3*i+1],c=src[3*i+2];
    let x=0,y=0,z=0;
    for(let j=first;j>=0;j=next[j]){
      const u=src[3*j],v=src[3*j+1],w=src[3*j+2];
      if(a*u+b*v+c*w>=.76){x+=u;y+=v;z+=w}
    }
    const len=Math.hypot(x,y,z)||1;n.setXYZ(i,x/len,y/len,z/len);
  }
}
function geometry([pos,palette],rough){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();tailoringNormals(g);
  const colors=new Float32Array(palette.length*9),tags=new Float32Array(palette.length*12);
  palette.forEach((c,i)=>{for(let j=0;j<3;j++){ink[c].toArray(colors,i*9+j*3);tags[i*12+j*4+1]=rough}});
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  g.setAttribute('finishSlot',new T.BufferAttribute(tags,4));
  return g;
}
// Exact immutable authored style pieces. Combined outfit layouts may share a style.
const stylePieces=new Map(),templates=new Map();
export function wardrobeParts(styles,kid){
  if(!styles)return null;
  const key=Number(kid)+':'+styles.join('/');
  if(templates.has(key))return templates.get(key);
  const bins={};
  for(const k of styles)if(k){
    let pieces=stylePieces.get(Number(kid)+':'+k);
    if(!pieces){
      pieces=[];
      for(const [j,part] of Object.entries(near[k])){
        const g=geometry(part,.78);
        if(kid){
          if(j==='head')g.scale(1.102,1.075,1.064).translate(0,.014,-.006);
          else if(j==='body')g.scale(.96,.90,1).translate(0,.035,0);
        }
        pieces.push([j,g]);
      }
      stylePieces.set(Number(kid)+':'+k,pieces);
    }
    for(const [j,g] of pieces)(bins[j]??=[]).push(g);
  }
  const parts=Object.fromEntries(Object.entries(bins).map(([k,v])=>[k,v.length===1?v[0]:mergeGeometries(v)]));
  templates.set(key,parts);return parts;
}
const ids=new Map(Object.keys(far).map((k,i)=>[k,i+1]));
export function farWardrobeSelections(styles){return [0,1,2,3].map(i=>ids.get(styles[i])||0)}
export function farWardrobeGeometry(){
  const pieces=[];
  for(const [k,parts] of Object.entries(far))for(const [joint,part] of Object.entries(parts)){
    const region={head:1,body:0,legL:-2,legR:2,armL:-3,armR:3}[joint];
    // Continuous briefs move with the hull but still select from the bottom slot.
    const bottom=joint.startsWith('leg')||k.endsWith('Bottom');
    const slot=k==='bandana'?3:joint==='head'?0:bottom?2:1;
    const x={legL:-.107,legR:.107,armL:-.25,armR:.25}[joint]||0;
    const y={head:.96,legL:.37,legR:.37,armL:.62,armR:.62}[joint]||0;
    const g=geometry(part,.78).translate(x,y,0),n=g.attributes.position.count;
    for(const [name,v] of [['region',region],['style',ids.get(k)],['slot',slot]])
      g.setAttribute(name,new T.BufferAttribute(new Float32Array(n).fill(v),1));
    pieces.push(g);
  }
  return mergeGeometries(pieces);
}
