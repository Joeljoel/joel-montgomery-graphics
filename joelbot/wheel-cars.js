// Sun Wheel gondola: one formed car, built once per paint colour and shared by
// every carriage. A tapered tub hangs under the original 5.4 x 4.8 deck, with a
// sunrise-shell seat back on the wheel side. Local frame: deck top y 0, wheel -z.
// Visual only. The front and both sides stay open for boarding and dismounting.
import * as T from './vendor/three.module.min.js';
import {part,box,rod,bake} from './models.js?v=0.10.0';
import {deckMarks} from './world.js?v=0.1120.0-worldA-rail1163-power1228-accessors1235';

const navy=0x103866,cream=0xfff3d8,amber=0xffbd22;

// Smooth surface patch. `out` is a point the faces must point away from.
function patch(at,nu,nv,out){
  const p=[],index=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)p.push(...at(i/nu,j/nv));
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
    const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;index.push(a,b,d,a,d,c);
  }
  const v=k=>new T.Vector3().fromArray(p,k*3);
  let facing=0;
  for(let k=0;k<index.length;k+=3){
    const [a,b,c]=[v(index[k]),v(index[k+1]),v(index[k+2])];
    facing+=b.clone().sub(a).cross(c.sub(a)).dot(a.sub(out));
  }
  if(facing<0)for(let k=0;k<index.length;k+=3)[index[k+1],index[k+2]]=[index[k+2],index[k+1]];
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(index);g.computeVertexNormals();
  return g;
}
// Rounded-rectangle outline, u 0..1 around the car. Each corner takes 4 steps.
const CORNER=4,AROUND=4*(CORNER+1);
function outline(u,w,d,r){
  const k=Math.round(u*AROUND)%AROUND,q=Math.floor(k/(CORNER+1)),a=(q+(k%(CORNER+1))/CORNER)*Math.PI/2;
  const sx=q===0||q===3?1:-1,sz=q<2?1:-1;
  return [sx*(w-r)+r*Math.cos(a),sz*(d-r)+r*Math.sin(a)];
}
function tub(g,color,rings){
  const mid=new T.Vector3(0,(rings[0][0]+rings.at(-1)[0])/2,0);
  part(g,patch((u,v)=>{
    const [y,w,d,r]=rings[Math.round(v*(rings.length-1))],[x,z]=outline(u,w,d,r);return [x,y,z];
  },AROUND,rings.length-1,mid),color);
}
function plate(g,color,y,w,d,r,up){
  part(g,patch((u,v)=>{const [x,z]=outline(u,w,d,r);return [x*v,y,z*v]},AROUND,1,new T.Vector3(0,y-up,0)),color);
}

// The seat back wraps gently forward toward its ends and leans back a little.
const HALF=2.42,FOOT=.34,RISE=1.52;
const backZ=(x,y)=>-2.3+.46*(x/HALF)**2-.07*y;
function seatBack(g,color){
  const rays=9;
  for(let i=0;i<rays;i++){
    const a0=Math.PI*i/rays,da=Math.PI/rays;
    for(const face of [1,-1])part(g,patch((u,v)=>{
      const a=a0+da*u,s=.16+.84*v,x=HALF*s*Math.cos(a),y=FOOT+RISE*s*Math.sin(a);
      return [x,y,backZ(x,y)+face*(.03+.075*s*Math.sin(Math.PI*u))];
    },4,2,new T.Vector3(0,1,-2.2-face*9)),i%2?cream:color);
  }
  // Piping caps the shell edge and runs down into the deck at both ends.
  const edge=[[HALF,-.02]];
  for(let i=0;i<=14;i++){const a=Math.PI*i/14;edge.push([HALF*Math.cos(a),FOOT+RISE*Math.sin(a)])}
  edge.push([-HALF,-.02]);
  const path=new T.CatmullRomCurve3(edge.map(([x,y])=>new T.Vector3(x,y,backZ(x,y))));
  part(g,new T.TubeGeometry(path,36,.075,7,false),amber);
  // Closed foot below the rays, and the half-sun they spread from.
  for(const face of [1,-1])part(g,patch((u,v)=>{
    const x=HALF*(2*u-1),y=.42*v-.01;return [x,y,backZ(x,y)+face*.06];
  },10,1,new T.Vector3(0,.2,-2.2-face*9)),navy);
  part(g,patch((u,v)=>{const x=HALF*(2*u-1),y=.41;return [x,y,backZ(x,y)-.06+.12*v]},10,1,new T.Vector3(0,-9,-2.2)),navy);
  part(g,new T.SphereGeometry(1,16,8),amber,0,FOOT+.06,-2.32).scale.set(.52,.5,.17);
  // Narrow perch, tight to the shell so the standing deck stays clear.
  part(g,patch((u,v)=>{
    const x=1.72*(2*u-1),a=Math.PI*(1-v)*1.0,z=backZ(x,.5)+.26;
    return [x,.47+.085*Math.sin(a),z+.24*Math.cos(a)];
  },8,5,new T.Vector3(0,-3,-2)),navy);
  part(g,patch((u,v)=>{const x=1.72*(2*u-1);return [x,.47,backZ(x,.5)+.02+.48*v]},8,1,new T.Vector3(0,9,-2)),navy);
  for(const x of [-1.2,1.2])box(g,amber,x,.22,backZ(x,.3)+.24,.1,.46,.1);
}

function gondola(g,color){
  // Painted gunwale, cream line, then the navy tub drawn in to a flat keel.
  plate(g,color,0,2.65,2.35,.34,1);
  tub(g,color,[[0,2.65,2.35,.34],[-.05,2.7,2.4,.38],[-.27,2.7,2.4,.38],[-.33,2.63,2.33,.36]]);
  tub(g,cream,[[-.33,2.61,2.31,.36],[-.42,2.59,2.29,.36]]);
  tub(g,navy,[[-.42,2.6,2.3,.38],[-.62,2.5,2.2,.46],[-.84,2.24,1.96,.6],[-1.02,1.84,1.58,.7],[-1.1,1.46,1.22,.7]]);
  plate(g,navy,-1.1,1.46,1.22,.7,-1);
  plate(g,color,-1.115,1.16,.92,.56,-1);
  // Wheel pin and its bracket under the seat, with two braces into the tub.
  box(g,navy,0,-.23,-2.66,1.05,.39,.86);
  rod(g,amber,0,-.02,-2.86,.2,.74).rotation.x=Math.PI/2;
  for(const side of [-1,1]){
    const brace=box(g,navy,side*1.02,-.37,-2.52,1.3,.16,.2);brace.rotation.z=-side*.2;brace.rotation.y=side*.16;
  }
  seatBack(g,color);
  deckMarks(g,{car:0,d:4.8});
}

// Index this immutable prototype before creating the shared colour variants.
function indexWheelShape(g,expected){
  const N=g?.attributes.position?.count,attrs=Object.entries(g?.attributes??{});
  if(N!==expected||g.index||N%3||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
     Object.keys(g.morphAttributes).length||attrs.some(([,a])=>a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute||a.count!==N||a.array.BYTES_PER_ELEMENT!==4))return g;
  const A=attrs.map(([key,a])=>({key,a,raw:new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length),stride:a.itemSize}));
  let size=1;while(size<N*1.5)size<<=1;
  const table=new Int32Array(size),rep=new Uint32Array(N),ids=new Uint16Array(N);let n=0;
  for(let v=0;v<N;v++){
    let h=2166136261;
    for(const {raw,stride} of A)for(let k=0;k<stride;k++)h=Math.imul(h^raw[v*stride+k],16777619);
    let slot=h&(size-1);
    for(;;){
      const hit=table[slot];
      if(!hit){table[slot]=n+1;rep[n]=v;ids[v]=n++;break}
      const u=rep[hit-1];let same=true;
      for(const {raw,stride} of A){for(let k=0;k<stride;k++)if(raw[v*stride+k]!==raw[u*stride+k]){same=false;break}if(!same)break}
      if(same){ids[v]=hit-1;break}slot=(slot+1)&(size-1);
    }
  }
  if((N-n)*A.reduce((sum,{stride})=>sum+stride*4,0)<=ids.byteLength)return g;
  if(!g.boundingBox)g.computeBoundingBox();if(!g.boundingSphere)g.computeBoundingSphere();
  for(const {key,a,raw,stride} of A){
    const copy=new a.array.constructor(n*stride),dst=new Uint32Array(copy.buffer);
    for(let i=0;i<n;i++)for(let k=0;k<stride;k++)dst[i*stride+k]=raw[rep[i]*stride+k];
    const next=new T.BufferAttribute(copy,stride,a.normalized);next.name=a.name;next.usage=a.usage;next.gpuType=a.gpuType;g.setAttribute(key,next);
  }
  g.setIndex(new T.BufferAttribute(ids,1));return g;
}

// The paint mask is a colour unique to the authored tub and seat rays.
export function sunWheelCars(parent,count,colors){
  const make=()=>{const g=new T.Group();parent.add(g);return g};
  const shape=make(),marker=0x010203;gondola(shape,marker);const mesh=bake(shape);parent.remove(shape);
  const base=indexWheelShape(mesh.geometry,5508),c=base.attributes.color,mark=new T.Color(marker),mr=Math.fround(mark.r),mg=Math.fround(mark.g),mb=Math.fround(mark.b),mask=[];
  for(let i=0;i<c.count;i++)if(Object.is(c.getX(i),mr)&&Object.is(c.getY(i),mg)&&Object.is(c.getZ(i),mb))mask.push(i);
  const material=mesh.material;material.shininess=48;material.specular.setHex(0x474747);
  const looks=colors.map(color=>{
    const geometry=new T.BufferGeometry();for(const [k,a] of Object.entries(base.attributes))if(k!=='color')geometry.setAttribute(k,a);
    if(base.index)geometry.setIndex(base.index);
    const tint=new T.Color(color),paint=c.clone();
    for(const i of mask)paint.setXYZ(i,tint.r,tint.g,tint.b);
    geometry.setAttribute('color',paint);
    const m=new T.Mesh(geometry,material);m.receiveShadow=mesh.receiveShadow;m.castShadow=mesh.castShadow;m.name='Sun Wheel gondola';return m;
  });
  return Array.from({length:count},(_,i)=>{const car=make();car.add(looks[i%looks.length].clone());return car});
}
