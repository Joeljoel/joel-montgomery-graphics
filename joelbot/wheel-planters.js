import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.1593.0-dev';
import {ROCK,rockPart} from './splash-sandstone.js?v=0.1513.0-dev';

// The two shaded planting beds on the Sun Wheel plaza. One module, placed
// twice. Every solid part joins the plaza's existing one-draw bake; planting
// joins the park nursery. Visual only: the 5.56 × 2.56 m bed in greybox.js
// remains the collision, and nothing solid here reaches outside it.
const FLOOR=9.5,TOP=10.41;

// Stack rounded rectangles [y, half x, half z, corner radius]. Each band has
// its own normals: chamfers stay crisp and corners stay round.
function loft(rings,steps=1,cap=true){
  const pos=[],nor=[],idx=[],loops=rings.map(([y,hx,hz,r])=>{
    const loop=[];
    for(let q=0;q<4;q++)for(let i=0;i<=steps;i++){
      const a=(q+i/steps)*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
      const sx=q===0||q===3?1:-1,sz=q<2?1:-1;
      loop.push([sx*(hx-r)+c*r,y,sz*(hz-r)+s*r,c,s]);
    }
    return loop;
  });
  const n=loops[0].length;
  for(let j=1;j<loops.length;j++){
    const lo=loops[j-1],hi=loops[j],rise=rings[j][0]-rings[j-1][0],run=rings[j-1][1]-rings[j][1];
    const l=Math.hypot(rise,run)||1,base=pos.length/3;
    for(const loop of [lo,hi])for(const [x,y,z,c,s] of loop){pos.push(x,y,z);nor.push(c*rise/l,run/l,s*rise/l)}
    for(let i=0;i<n;i++){
      const k=(i+1)%n;
      idx.push(base+i,base+n+i,base+n+k,base+i,base+n+k,base+k);
    }
  }
  if(cap){
    const base=pos.length/3;
    for(const [x,y,z] of loops.at(-1)){pos.push(x,y,z);nor.push(0,1,0)}
    for(let i=1;i<n-1;i++)idx.push(base,base+i+1,base+i);
  }
  return solid(pos,idx,nor);
}
function solid(pos,idx,nor){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setIndex(idx);
  if(nor)g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));else g.computeVertexNormals();
  return g;
}
const block=(w,h,d,b)=>loft([[0,w/2-b*.6,d/2-b*.6,b],[b*.6,w/2,d/2,b],[h-b,w/2,d/2,b],[h-b*.3,w/2-b*.3,d/2-b*.3,b],[h,w/2-b,d/2-b,b*.6]]);

// Curved shade cloth over the same span and heights as the old folded roof.
const SPAN=2.88,REACH=1.56;
const cloth=(x,z)=>{
  const u=Math.abs(x)/SPAN,v=z/REACH;
  return 14.24-.6*Math.pow(u*u+.012,.62)-.1*v*v-.035*(1-v*v)*Math.sin(Math.PI*Math.min(1,u*1.44))**2;
};
function canopy(lift,flip){
  const nx=16,nz=6,pos=[],idx=[];
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
    const x=SPAN*(2*i/nx-1),z=REACH*(2*j/nz-1);
    pos.push(x,cloth(x,z)+lift,z);
  }
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const a=i*(nz+1)+j,b=a+1,c=a+nz+1,d=c+1;
    if(flip)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c);
  }
  return solid(pos,idx);
}
function hem(){
  const path=[];
  for(let i=0;i<16;i++)path.push([SPAN*(2*i/16-1),-REACH]);
  for(let j=0;j<6;j++)path.push([SPAN,REACH*(2*j/6-1)]);
  for(let i=0;i<16;i++)path.push([SPAN*(1-2*i/16),REACH]);
  for(let j=0;j<6;j++)path.push([-SPAN,REACH*(1-2*j/6)]);
  const curve=new T.CurvePath();
  const points=path.map(([x,z])=>new T.Vector3(x,cloth(x,z)-.01,z));
  for(let i=0;i<points.length;i++)curve.add(new T.LineCurve3(points[i],points[(i+1)%points.length]));
  // A rolled gold hem, four-sided and closed, following the sewn edge.
  const pos=[],idx=[],n=points.length;
  points.forEach(({x,y,z})=>{
    const ox=Math.abs(x)>SPAN-.01?Math.sign(x)*.045:0,oz=Math.abs(z)>REACH-.01?Math.sign(z)*.045:0;
    pos.push(x+ox,y+.05,z+oz, x+ox*1.3,y-.075,z+oz*1.3, x-ox,y-.075,z-oz, x-ox,y+.05,z-oz);
  });
  for(let i=0;i<n;i++)for(let k=0;k<4;k++){
    const a=4*i+k,b=4*i+(k+1)%4,c=4*((i+1)%n)+k,d=4*((i+1)%n)+(k+1)%4;
    idx.push(a,c,b,b,c,d);
  }
  return solid(pos,idx);
}
function mound(){
  const pos=[],idx=[],rings=7,n=32,hx=2.4,hz=.9;
  for(let j=0;j<=rings;j++)for(let i=0;i<n;i++){
    const t=1-j/rings,a=i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
    // Superellipse: tucks under every coping slab without open corners.
    const x=hx*t*Math.sign(c)*Math.abs(c)**.3,z=hz*t*Math.sign(s)*Math.abs(s)**.3;
    const y=TOP-.13+.17*(1-t*t)+(j&&j<rings?.022*Math.sin(x*7.3+z*5.1)+.016*Math.sin(x*13.7-z*11):0);
    pos.push(x,y,z);
  }
  for(let j=0;j<rings;j++)for(let i=0;i<n;i++){
    const k=(i+1)%n,a=j*n+i,b=j*n+k,c=a+n,d=b+n;
    idx.push(a,c,b,b,c,d);
  }
  return solid(pos,idx);
}

// Five cupped petals, each folded along its midrib. Both faces are modelled
// because the plaza bake is single sided.
function blossom(){
  const pos=[],idx=[],R=.17;
  for(let k=0;k<5;k++){
    const a=k*Math.PI*.4,b=pos.length/3;
    for(const [r,w,y] of [[.02,0,0],[.6,-.44,.36],[.62,0,.24],[.6,.44,.36],[1,-.2,.45],[1.04,.16,.42]])
      pos.push(R*(r*Math.cos(a)-w*Math.sin(a)),R*y,R*(r*Math.sin(a)+w*Math.cos(a)));
    for(const [i,j,l] of [[0,2,1],[0,3,2],[1,2,4],[2,5,4],[2,3,5]])idx.push(b+i,b+j,b+l);
  }
  const n=pos.length/3;
  for(let i=0,end=idx.length;i<end;i+=3)idx.push(idx[i]+n,idx[i+2]+n,idx[i+1]+n);
  // Thin petals glow through: light both faces from the open side of the cup.
  const nor=[];
  for(let i=0;i<2*n;i++){const x=pos[3*(i%n)]/R,z=pos[3*(i%n)+2]/R,l=Math.hypot(x*.35,1,z*.35);nor.push(x*.35/l,1/l,z*.35/l)}
  return solid([...pos,...pos],idx,nor);
}

let kit;
function modules(){
  if(kit)return kit;
  const bar=(points,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),8,r,7,false);
  const arm=k=>bar([[2*k,13.05,0],[2*k,13.34,.3],[2*k,cloth(2,1)-.09,1.02]],.038);
  const pebble=new T.IcosahedronGeometry(1,0);
  // Smooth the shared-corner normals so river pebbles do not read as gems.
  pebble.setAttribute('normal',pebble.attributes.position.clone());
  return kit={
    plinth:loft([[0,2.74,1.24,.1],[.1,2.74,1.24,.1],[.14,2.7,1.2,.08],[.14,2.57,1.07,.05],[.7,2.57,1.07,.05]],3,false),
    long:block(1.052,.5,.36,.045),end:block(.86,.5,.34,.045),
    cope:block(1.38,.2,.45,.05),copeEnd:block(.45,.2,1.655,.05),
    soil:mound(),pebble,
    roof:canopy(.03,false),soffit:canopy(-.03,true),hem:hem(),
    post:new T.CylinderGeometry(.07,.095,3.42,12),
    foot:loft([[0,.21,.21,.05],[.07,.21,.21,.05],[.1,.17,.17,.05]],2),
    collar:new T.CylinderGeometry(.12,.13,.13,12),
    ridge:bar([[-2.6,cloth(2.6,0)-.1,0],[-1.3,cloth(1.3,0)-.1,0],[0,cloth(0,0)-.1,0],[1.3,cloth(1.3,0)-.1,0],[2.6,cloth(2.6,0)-.1,0]],.05),
    arms:[arm(-1),arm(1)],
    // Lifted pigment keeps the petals legible in the cloth's own shade. The
    // bake reads only these colours; no extra material is drawn.
    petals:[0xff4326,0xffae1c].map(c=>{const m=new T.MeshLambertMaterial({color:c});m.color.multiplyScalar(2.1);return m}),
    blossom:blossom(),stamen:new T.ConeGeometry(.026,.13,6),stem:new T.CylinderGeometry(.013,.018,1,5,1,true),
    weep:new T.CylinderGeometry(.075,.075,.05,12),bore:new T.CylinderGeometry(.047,.047,.056,10)
  };
}

export function wheelPlanters(g,sites,origin,nursery){
  const k=modules(),steel=0x456f89,gold=0xffb52d,teal=0x097888;
  const stones=[0xdba574,0xe5b484,0xd39a68,0xe0ad7b],copes=[0xf4cf9c,0xeec48f,0xf7d6a6];
  const pebbles=[0xd8c3a2,0xb99b7c,0xe9d9bd,0xa58a74];
  for(const [site,bed] of sites.entries()){
    const X=bed.x-origin,Z=bed.z,turn=site?-1:1;
    const at=(geo,c,x,y,z,yaw=0)=>{const m=part(g,geo,c,X+x,y,Z+z);m.rotation.y=yaw;return m};
    const cut=(...a)=>rockPart(at(...a),ROCK.cut);
    cut(k.plinth,0xb98459,0,FLOOR,0);
    // One bonded course of dressed blocks between the plinth and coping.
    for(const s of [-1,1]){
      for(let i=0;i<5;i++)cut(k.long,stones[(i*3+s+1+site)%4],(i-2)*1.068,FLOOR+.15,s*1.04);
      for(const e of [-1,1])cut(k.end,stones[(s+e+3+site)%4],s*2.49,FLOOR+.15,e*.434,Math.PI/2);
      for(let i=0;i<4;i++)cut(k.cope,copes[(i+s+1+site)%3],(i-1.5)*1.39,TOP-.2,s*1.055);
      cut(k.copeEnd,copes[(s+2+site)%3],s*2.555,TOP-.2,0);
      for(const e of [-1,1]){
        at(k.weep,steel,e*1.602,FLOOR+.25,s*1.225).rotation.x=Math.PI/2;
        at(k.bore,0x20272c,e*1.602,FLOOR+.25,s*1.228).rotation.x=Math.PI/2;
      }
    }
    at(k.soil,0x583926,0,0,0);
    // Washed gravel drains the edge, leaving the root zone as dark loam.
    for(let i=0;i<46;i++){
      const t=i/46*6.12,side=t<2.22?0:t<3.06?1:t<5.28?2:3,j=.035*Math.sin(i*4.7);
      const u=side===0?-2.22+2*t:side===2?2.22-2*(t-3.06):0,v=side===1?-.74+(t-2.22)*1.76:side===3?.74-(t-5.28)*1.76:0;
      const s=.072+.024*Math.sin(i*2.9);
      const m=at(k.pebble,pebbles[(i*7)%4],side%2?(side===1?2.24:-2.24)+j:u,TOP-.085,side%2?v:(side?.74:-.74)+j,i*1.9);
      m.scale.set(s*1.25,s*.62,s);
    }
    for(const s of [-1,1]){
      at(k.foot,steel,2*s,TOP-.06,0);
      at(k.post,steel,2*s,TOP+1.68,0);
      at(k.collar,gold,2*s,TOP+2.6,0);
      for(const yaw of [0,Math.PI])at(k.arms[(s*(yaw?-1:1)+1)/2],steel,0,0,0,yaw);
    }
    at(k.ridge,steel,0,0,0);
    at(k.roof,teal,0,0,0);at(k.soffit,0x0d8a97,0,0,0);at(k.hem,gold,0,0,0);

    // Folded-leaf nursery plants: a flowering heart, upright flax at the
    // posts and low mixed edging, all rooted inside the coping.
    const plant=(key,x,z,a,w,h=w,b=w,y=TOP-.02)=>nursery.wheelBed(key,X+turn*x,y,Z+turn*z,a+(site?Math.PI:0),w,h,b);
    plant('Coral',-.08,.02,.5,.8,.98,.74);
    plant('Honey',-1.2,-.05,2.2,.63,.74,.6);
    plant('Honey',1.16,.06,4.1,.66,.8,.6);
    plant('Flax',-1.78,.26,.4,1.05,1.5,1.05);plant('Flax',1.72,-.3,2.7,1.1,1.6,1.1);
    plant('Flax',.62,-.44,1.3,.95,1.35,.95);plant('Flax',-.66,.46,5.2,.9,1.2,.9);
    plant('Torch',-2.08,-.36,1,.85,.95,.85);plant('Torch',2.1,.36,3.6,.85,1,.85);
    plant('Torch',.55,.5,5,.8,.85,.8);plant('Torch',-.62,-.5,2,.8,.9,.8);
    // Hibiscus accents just clear of the leaves, in the park's coral and gold.
    for(const [i,[x,z,height]] of [[-1.5,.22,.72],[-1.12,-.3,.9],[-.86,.34,.66],[-.34,.36,.84],[-.1,-.2,1.06],[.22,.3,.78],[.4,-.32,.88],[.9,.3,.72],[1.2,-.14,.94],[1.48,.3,.7]].entries()){
      const u=turn*x,v=turn*z,a=i*2.4,h=.88*height,c=k.petals[i%3===1?1:0];
      at(k.stem,0x3d8d37,u,TOP+h/2,v).scale.y=h;
      const f=at(k.blossom,c,u,TOP+h,v),m=at(k.stamen,i%3===1?0xf15d2f:0xffd76a,u,TOP+h+.06,v);
      f.rotation.set(.42*Math.sin(a),a,.42*Math.cos(a));f.scale.setScalar(1.12+.18*Math.sin(i*1.7));m.rotation.set(.42*Math.sin(a),0,.42*Math.cos(a));
    }
    plant('Spear',-1.62,-.42,.2,.36,.42,.36);plant('Spear',1.66,.44,1.1,.36,.42,.36);
  }
}
