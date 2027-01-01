// Local vertex-lit scenery. One indexed draw per rigid assembly. No light
// slots, render targets, textures or shader variants added to the park.
import * as T from './vendor/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
export const ink=0x10132b,black=0x080b1a,iron=0x32395b,steel=0x69769a,pearl=0xf3e3cc,
  brass=0xe39a47,aqua=0x30f4ff,pink=0xff439e,gold=0xffbb44,ice=0xceffff,purple=0x9f77ff,navy=0x242349,
  tau=Math.PI*2,sides=[-1,1],clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
export function joint(parent,name,x=0,y=0,z=0){
  const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
}
const up=new T.Vector3(0,1,0);
export function span(obj,a,b){
  const delta=new T.Vector3().subVectors(b,a);
  obj.position.lerpVectors(a,b,.5);
  obj.scale.y=delta.length();obj.quaternion.setFromUnitVectors(up,delta.normalize());
}
const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false,toneMapped:false});
const add=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,
  blending:T.AdditiveBlending,opacity:.39,depthWrite:false,fog:false,toneMapped:false});
add.forceSinglePass=true;
const shapes=new Map();
function cached(key,make){
  if(!shapes.has(key))shapes.set(key,make());
  return shapes.get(key);
}
const bright=new Set([aqua,pink,gold,purple,ice]);
export function makeBatch(){
  const xyz=[],rgb=[],tri=[],c=new T.Color(),v=new T.Vector3(),n=new T.Vector3(),q=new T.Quaternion(),rot=new T.Euler();
  function mesh(parent,name,glow=false){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(tri);
    const m=new T.Mesh(g,glow?add:mat);m.name=name;parent.add(m);return m;
  }
  function quad(a,b,d,e,color,values=[1,1,1,1]){
    const i=xyz.length/3;c.set(color);
    xyz.push(...a,...b,...d,...e);
    for(const k of values)rgb.push(c.r*k,c.g*k,c.b*k);
    tri.push(i,i+1,i+2,i,i+2,i+3);
  }
  function put(g,color,x,y,z,w=1,h=1,d=1,orient){
    const i=xyz.length/3,P=g.attributes.position,N=g.attributes.normal;
    if(orient?.isQuaternion)q.copy(orient);
    else if(orient)q.setFromEuler(rot.set(...orient));else q.identity();
    c.set(color);const lit=bright.has(color);
    for(let j=0;j<P.count;j++){
      v.fromBufferAttribute(P,j);v.set(v.x*w,v.y*h,v.z*d).applyQuaternion(q);
      xyz.push(x+v.x,y+v.y,z+v.z);
      if(lit){rgb.push(c.r,c.g,c.b);continue}
      n.fromBufferAttribute(N,j);n.set(n.x/w,n.y/h,n.z/d).normalize().applyQuaternion(q);
      const a=n.x,b=n.y,t=n.z;
      // Soft bounced light, cyan and raspberry kickers, warm overhead key.
      const f=.35+.46*Math.max(0,t)+.64*b+.17*a*a;
      const side=Math.max(0,.56*b-.82*a),rim=Math.max(0,.76*a+.59*b-.22*t);
      const h1=Math.max(0,-.36*a+.77*b+.52*t)**14;
      const spec=.36*h1+.01*side**4;
      rgb.push(c.r*Math.max(.21,f+.25*rim)+.066*rim**5+spec,
        c.g*Math.max(.18,f+.26*side)+.04*side**4+spec,
        c.b*Math.max(.32,f+.38*rim+.45*side)+.09*rim**4+.075*side**5+spec);
    }
    if(g.index)for(const j of g.index.array)tri.push(j+i);
    else for(let j=0;j<P.count;j++)tri.push(j+i);
  }
  function box(c,x,y,z,w,h,d,r=0,o){
    if(r)put(cached(['round',w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,r>.14?2:1,r)),c,x,y,z,1,1,1,o);
    else put(cached('cube',()=>new T.BoxGeometry()),c,x,y,z,w,h,d,o);
  }
  function ball(c,x,y,z,w,h=w,d=w){
    put(cached('sphere',()=>new T.SphereGeometry(1,16,10)),c,x,y,z,w,h,d);
  }
  function drum(c,x,y,z,r,h,o,t=1,N=20){
    put(cached('drum'+N+':'+t,()=>new T.CylinderGeometry(t,1,1,N)),c,x,y,z,r,h,r,o);
  }
  function ring(c,x,y,z,r,t,o,sweep=tau,start=0){
    const g=cached(['ring',r,t,sweep].join(),()=>new T.TorusGeometry(r,t,6,32,sweep));
    put(g,c,x,y,z,1,1,1,o??[0,0,start]);
  }
  function rod(c,a,b,r,N=10){
    const u=new T.Vector3(...a),v=new T.Vector3(...b),mid=u.clone().lerp(v,.5);
    drum(c,mid.x,mid.y,mid.z,r,v.distanceTo(u),new T.Quaternion().setFromUnitVectors(up,v.sub(u).normalize()),1,N);
  }
  function pool(x,y,z,rx,ry,c,strength=1,axis='z'){
    const pt=(a,k)=>{
      const i=rx*k*Math.cos(a),j=ry*k*Math.sin(a);
      return axis==='z'?[x+i,y+j,z]:axis==='y'?[x+i,y,z+j]:[x,y+j,z+i];
    };
    for(let i=0;i<20;i++){
      const a=tau*i/20,b=a+tau/20;
      for(const [m,k,l,h] of [[0,.17,1,.67],[.17,.43,.67,.18],[.43,.68,.18,.028],[.68,1,.028,0]]){
        quad(pt(a,m),pt(a,k),pt(b,k),pt(b,m),c,[l,h,h,l].map(v=>v*strength));
      }
    }
  }
  return {mesh,quad,box,ball,drum,ring,rod,pool};
}
export const forward=[Math.PI/2,0,0],across=[0,0,-Math.PI/2];
// The same rolled gasket, anodised trim and recessed cone at three scales.
export function driver(g,x,y,z,r,trim=aqua){
  const disk=(color,w,d,t)=>g.drum(color,x,y,z+d*r,r*w,r*t,forward,1,28);
  disk(black,1,0,.12);disk(steel,.957,.055,.07);disk(ink,.88,.107,.06);
  g.ring(trim,x,y,z+.15*r,r*.796,r*.044);
  g.ring(black,x,y,z+.153*r,r*.68,r*.078);
  disk(0x2b2944,.64,.18,.035);g.ball(ink,x,y,z+.192*r,r*.335,r*.335,r*.168);
  if(r>.26)for(let j=0;j<8;j++){
    const a=tau*(j+.5)/8;
    g.drum(black,x+r*.918*Math.cos(a),y+r*.918*Math.sin(a),z+.105*r,.026*r,.035*r,forward,1,6);
  }
}
