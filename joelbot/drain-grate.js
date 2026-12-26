import * as T from './vendor/three.module.min.js';

// Receiving grate under the coolant outlet, in the drain's own pivot space.
// It stays inside the authored panel's envelope (3.5885 half width, .013 to
// .137 high) and is visual only: the deck beneath keeps the collision.
const LOW=.013,FACE=.113,HEAD=.137,TAU=2*Math.PI;
const finishes={
  steel:[[.573,.659,.745],.82,.29],gunmetal:[[.139,.255,.32],.68,.36],
  marine:[[.0055,.0892,.18],.06,.45],safety:[[1,.5174,.0046],.035,.4]
};
export function drainGrate(){
  const store=Object.fromEntries(Object.keys(finishes).map(k=>[k,{p:[],n:[]}]));
  const a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3();
  // Flat triangle wound to face `toward`.
  const tri=(finish,p,q,r,toward)=>{
    a.fromArray(q).sub(n.fromArray(p));b.fromArray(r).sub(n);n.crossVectors(a,b).normalize();
    const flip=n.x*toward[0]+n.y*toward[1]+n.z*toward[2]<0;if(flip)n.negate();
    const s=store[finish];s.p.push(...p,...(flip?r:q),...(flip?q:r));
    for(let i=0;i<3;i++)s.n.push(n.x,n.y,n.z);
  };
  const quad=(finish,p,q,r,s,toward)=>{tri(finish,p,q,r,toward);tri(finish,p,r,s,toward)};
  const at=([x,z],y)=>[x,y,z],up=[0,1,0];
  // A plate swept through [inner, outer] point pairs. Its edges take a separate
  // finish: dark webs keep the slots legible from the player's low angle.
  const plate=(pairs,top,face,edge,closed=false)=>{
    const wall=(p,q,inside)=>{
      const mx=(p[0]+q[0])/2-inside[0],mz=(p[1]+q[1])/2-inside[1];
      quad(edge,at(p,LOW),at(q,LOW),at(q,top),at(p,top),[mx,0,mz]);
    };
    for(let i=1;i<pairs.length;i++){
      const [p,q]=pairs[i-1],[s,r]=pairs[i],mid=[(p[0]+q[0]+r[0]+s[0])/4,(p[1]+q[1]+r[1]+s[1])/4];
      quad(face,at(p,top),at(q,top),at(r,top),at(s,top),up);
      wall(p,s,mid);wall(q,r,mid);
      if(!closed&&i===1)wall(p,q,mid);
      if(!closed&&i===pairs.length-1)wall(s,r,mid);
    }
  };
  const polar=(r,t)=>[r*Math.cos(t),r*Math.sin(t)];
  const band=(r0,r1,from,to,steps,top,face,edge)=>plate(Array.from({length:steps+1},(_,i)=>{
    const t=from+(to-from)*i/steps;return [polar(r0,t),polar(r1,t)];
  }),top,face,edge,to-from>TAU-.001);
  const bolt=(x,z,seat,r=.085)=>{
    for(let i=0;i<6;i++){
      const p=polar(r,i*TAU/6),q=polar(r,(i+1)*TAU/6),P=[x+p[0],z+p[1]],Q=[x+q[0],z+q[1]];
      tri('steel',[x,HEAD,z],at(P,HEAD),at(Q,HEAD),up);
      quad('gunmetal',at(P,seat),at(Q,seat),at(Q,HEAD),at(P,HEAD),[p[0]+q[0],0,p[1]+q[1]]);
    }
  };
  // Round grate: tapered radial bars tied by a hub, a mid ring and an outer ring.
  band(.04,.5,0,TAU,16,.118,'gunmetal','marine');bolt(0,0,.118,.17);
  band(1.42,1.58,0,TAU,32,.118,'steel','marine');
  band(2.56,2.72,0,TAU,40,.118,'steel','marine');
  const bars=(count,r0,r1,w0,w1)=>{
    for(let i=0;i<count;i++){
      const t=(i+.5)*TAU/count,c=Math.cos(t),s=Math.sin(t),side=(r,w)=>[r*c-w*s,r*s+w*c];
      plate([[side(r0,-w0),side(r0,w0)],[side(r1,-w1),side(r1,w1)]],.108,'steel','marine',true);
    }
  };
  bars(12,.46,1.45,.055,.1);bars(28,1.55,2.59,.07,.1);
  // Yellow seat ring in four lengths, butted at the plate joints.
  for(let k=0;k<4;k++){
    const start=k*TAU/4,turn=(x,z)=>[[x,z],[-z,x],[-x,-z],[z,-x]][k];
    band(2.8,2.98,start+.018,start+TAU/4-.018,10,FACE,'safety','marine');
    // Corner plates close the round opening out to the square frame.
    plate(Array.from({length:11},(_,i)=>{
      const t=start+.018+(TAU/4-.036)*i/10;
      return [polar(3.04,t),polar(3.32/Math.max(Math.abs(Math.cos(t)),Math.abs(Math.sin(t))),t)];
    }),.106,'gunmetal','marine');
    for(const [x,z] of [[3.02,3.02],[3.13,1.22],[1.22,3.13]])bolt(...turn(x,z),.106);
    // Lifting slot across each corner plate.
    const [x,z]=turn(2.58,2.58),t=start+TAU/8,c=Math.cos(t),s=Math.sin(t);
    const p=(u,v)=>[x+u*c-v*s,.116,z+u*s+v*c];
    quad('marine',p(-.075,-.36),p(.075,-.36),p(.075,.36),p(-.075,.36),up);
    // Mitred outer frame with a rolled outside edge, and a bolted corner strap.
    const line=(r,y,s)=>{const [x,z]=turn(r,s*r);return [x,y,z]},[ox,oz]=turn(1,0);
    quad('safety',line(3.385,FACE,-1),line(3.545,FACE,-1),line(3.545,FACE,1),line(3.385,FACE,1),up);
    quad('safety',line(3.545,FACE,-1),line(3.5885,.07,-1),line(3.5885,.07,1),line(3.545,FACE,1),[ox,1,oz]);
    quad('safety',line(3.5885,.07,-1),line(3.5885,LOW,-1),line(3.5885,LOW,1),line(3.5885,.07,1),[ox,0,oz]);
    quad('marine',line(3.385,FACE,-1),line(3.385,LOW,-1),line(3.385,LOW,1),line(3.385,FACE,1),[-ox,0,-oz]);
    plate([[turn(3.375,2.85),turn(3.55,2.85)],[turn(3.375,3.375),turn(3.55,3.55)],[turn(2.85,3.375),turn(2.85,3.55)]],.121,'gunmetal','gunmetal');
    bolt(...turn(3.46,3.05),.121,.06);bolt(...turn(3.05,3.46),.121,.06);
  }
  const root=new T.Group();root.name='Drain';
  for(const [name,[rgb,metalness,roughness]] of Object.entries(finishes)){
    const {p,n:normal}=store[name],geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
    root.add(new T.Mesh(geo,new T.MeshStandardMaterial({name,color:new T.Color().setRGB(...rgb),metalness,roughness})));
  }
  return root;
}
