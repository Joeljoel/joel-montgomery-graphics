import * as T from './vendor/three.module.min.js';
import {indexStaticStone,indexSmallFixed} from './exact-static-index.js?v=0.1295.0-dev-public';

// Arched double timber gate and its stone surround, between the training arena
// and the ticket lane. All sizes come from tutorialGate(), like the collision.
// One static mesh for the masonry, one mesh per leaf, and a little floor dust
// that only draws while the leaves move.
const WOOD=[0xb0713a,0xa5672f,0xba7b42,0xab6c35,0xc08348,0x9f632e],FRAME=0x8f5627,DEEP=0x5b3517;
const IRON=0x2f3234,RIVET=0x43474a,STONE=[0xd7b88f,0xcfae84,0xdcc09a,0xc9a67b,0xd3b28a];

// Collects coloured, flat or smooth triangles into one buffer.
function pile(){
  const P=[],N=[],C=[],tint=new T.Color(),a=new T.Vector3(),b=new T.Vector3(),m=new T.Matrix4();
  const tri=(p,q,r,n)=>{for(const v of [p,q,r]){P.push(...v);N.push(...n);C.push(tint.r,tint.g,tint.b)}};
  // A convex block from two matching rings of corners. Faces turn away from its middle.
  function block(near,far,color,shade=1){
    tint.setHex(color).multiplyScalar(shade);
    const all=[...near,...far],mid=[0,1,2].map(k=>all.reduce((s,p)=>s+p[k],0)/all.length);
    const face=ring=>{
      a.set(ring[1][0]-ring[0][0],ring[1][1]-ring[0][1],ring[1][2]-ring[0][2]);
      b.set(ring[2][0]-ring[0][0],ring[2][1]-ring[0][1],ring[2][2]-ring[0][2]);a.cross(b);
      if(a.lengthSq()<1e-12)return;a.normalize();
      const c=[0,1,2].map(k=>ring.reduce((s,p)=>s+p[k],0)/ring.length-mid[k]);
      const out=a.x*c[0]+a.y*c[1]+a.z*c[2]>0;if(!out)a.negate();
      for(let i=1;i+1<ring.length;i++)out?tri(ring[0],ring[i],ring[i+1],a.toArray()):tri(ring[0],ring[i+1],ring[i],a.toArray());
    };
    face(near);face(far);
    for(let i=0;i<near.length;i++){const j=(i+1)%near.length;face([near[i],near[j],far[j],far[i]])}
  }
  const slab=(x0,x1,y0,y1,z0,z1,color,shade)=>
    block([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],color,shade);
  // Rounded iron keeps its own normals.
  function round(geometry,x,y,z,color,turn){
    if(turn)geometry.applyMatrix4(m.makeRotationX(turn));
    const g=geometry.index?geometry.toNonIndexed():geometry,p=g.attributes.position,n=g.attributes.normal;
    tint.setHex(color);
    for(let i=0;i<p.count;i++){
      P.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(tint.r,tint.g,tint.b);
    }
  }
  function mesh(name,material){
    const g=new T.BufferGeometry();
    for(const [k,v] of [['position',P],['normal',N],['color',C]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));
    const o=new T.Mesh(g,material);o.name=name;o.castShadow=o.receiveShadow=true;return o;
  }
  return {block,slab,round,mesh};
}

function surround(gate){
  const {half:R,z:south,back:north,sill,spring}=gate,out=pile(),{block,slab}=out;
  const at=(r,a)=>[r*Math.cos(a),spring+r*Math.sin(a)];
  // Structural core: two jambs, then the masonry over the arch in vertical strips.
  for(const s of [-1,1])slab(Math.min(s*R,s*5),Math.max(s*R,s*5),sill-.1,30,north,south,0xbd9a70);
  const n=20;for(let i=0;i<n;i++){
    const [x0,y0]=at(R,Math.PI*(1-i/n)),[x1,y1]=at(R,Math.PI*(1-(i+1)/n));
    const ring=z=>[[x0,y0,z],[x1,y1,z],[x1,30,z],[x0,30,z]];
    block(ring(north),ring(south),0xbd9a70);
  }
  const box=(x0,x1,y0,y1,face,dir,depth,color,shade)=>slab(x0,x1,y0,y1,Math.min(face,face+dir*depth),Math.max(face,face+dir*depth),color,shade);
  const arc=(r0,r1,a0,a1,face,dir,depth,color,shade)=>{
    const ring=z=>[[...at(r0,a0),z],[...at(r1,a0),z],[...at(r1,a1),z],[...at(r0,a1),z]];
    block(ring(face-dir*.02),ring(face+dir*depth),color,shade);
  };
  // The arena face steps back from the opening, clear of the turning leaves.
  for(const [face,dir,inner,deep] of [[south,1,R+.25,.24],[north,-1,R+.05,.30]]){
    // Jamb quoins.
    let y=sill;for(let i=0;y<spring-.45;i++){
      const h=i?.86:1.15,top=Math.min(y+h,spring-.42),wide=i%2?.05:0;
      for(const s of [-1,1]){
        const a=s*inner,b=s*(4.98-wide*2);
        box(Math.min(a,b),Math.max(a,b),y+.02,top-.02,face,dir,i?deep-.06-wide:deep+.05,STONE[(i*2+(s>0?1:0))%5]);
      }
      y=top;
    }
    // Impost, moulded ring in two orders, keystone.
    for(const s of [-1,1])for(const [y0,y1,d] of [[spring-.42,spring-.26,deep],[spring-.26,spring-.02,deep+.09]])
      box(Math.min(s*inner,s*5),Math.max(s*inner,s*5),y0,y1,face,dir,d,0xe0c6a2);
    const count=17;for(let i=0;i<count;i++){
      const a=Math.PI*i/count,b=Math.PI*(i+1)/count,gap=.004;
      if(i===8)continue;
      arc(inner,inner+.52,a+gap,b-gap,face,dir,deep-.05,STONE[(i*3)%5]);
      arc(inner+.52,inner+.68,a,b,face,dir,deep+.07,0xe0c6a2);
    }
    arc(inner-.02,inner+.95,Math.PI*8/17-.02,Math.PI*9/17+.02,face,dir,deep+.14,0xe4cba8);
    // Ashlar above, left out where the ring stands.
    let row=0;for(let v=spring+.1;v<29.3;v+=1.02,row++){
      const top=Math.min(v+1.02,29.4);
      for(let k=-1;k<6;k++){
        const x0=Math.max(-5,-5+k*2+(row%2?1:0)),x1=Math.min(5,-3+k*2+(row%2?1:0));if(x1-x0<.3)continue;
        const nearX=Math.max(0,x0,-x1),reach=Math.hypot(nearX,Math.max(0,v-spring));
        if(reach<inner+.6&&Math.hypot(Math.max(Math.abs(x0),Math.abs(x1)),top-spring)<inner+1.5)continue;
        if(reach<inner)continue;
        box(x0+.025,x1-.025,v+.025,top-.025,face,dir,.05+.03*((row*7+k*3)%3)/2,STONE[(row*2+k+5)%5],.97);
      }
    }
    for(const [y0,y1,d] of [[21,21.22,.16],[21.22,21.5,.26],[29.4,29.7,.14],[29.7,30.04,.24]])box(-5,5,y0,y1,face,dir,d,0xe0c6a2);
  }
  // Worn threshold under the leaves, flush with the floor.
  slab(-R,R,sill-.1,sill+.012,north,south,0xc3a279);
  // Fixed halves of the hinges, let into each jamb.
  for(const s of [-1,1])for(const y of HINGES)
    slab(Math.min(s*(R+.06),s*(R+.6)),Math.max(s*(R+.06),s*(R+.6)),y-.13,y+.13,south,south+.05,IRON);
  return out.mesh('Tutorial gate · stone surround',new T.MeshLambertMaterial({vertexColors:true}));
}
const HINGES=[9.35,12.3,14.7];

// Built shut, about its own pin at the origin. side 1 hangs on the east jamb.
function leaf(gate,side,material){
  const {half:R,thick,spring}=gate,out=pile(),low=gate.sill+.035,L=R-.004,front=0,rear=-thick;
  const top=u=>spring+Math.sqrt(Math.max(0,R*R-(R-u)**2))-.03;
  const X=u=>-side*u;
  // Upright board between two stations, its head cut to the arch.
  const board=(u0,u1,y0,q0,q1,color,shade,drop=0,cap=Infinity)=>{
    const n=u0<.6?3:1;
    for(let i=0;i<n;i++){
      const a=u0+(u1-u0)*i/n,b=u0+(u1-u0)*(i+1)/n,ya=Math.min(cap,top(a)-drop),yb=Math.min(cap,top(b)-drop);
      const ring=q=>[[X(a),y0,q],[X(b),y0,q],[X(b),yb,q],[X(a),ya,q]];
      out.block(ring(q0),ring(q1),color,shade);
    }
  };
  const bar=(u0,u1,y0,y1,q0,q1,color,shade)=>out.slab(Math.min(X(u0),X(u1)),Math.max(X(u0),X(u1)),y0,y1,q0,q1,color,shade);
  // Dark core shows in the joints. Aged boards stand just proud of it on both faces.
  board(.02,R*.5,low,rear+.09,front-.09,DEEP,1,.05);board(R*.5,L-.02,low,rear+.09,front-.09,DEEP,1,.05);
  const boards=11,step=L/boards;
  for(let i=0;i<boards;i++)board(i*step+.011,(i+1)*step-.011,low,rear+.055+.008*(i%3),front-.055-.008*((i+1)%3),WOOD[(i*5+(side>0?0:2))%6],.94+.03*((i*7)%4));
  // Stiles, thick on the hinge side and paired at the middle.
  board(0,.52,low,rear,front,FRAME);board(L-.44,L,low,rear,front,FRAME,1.08);
  // Curved head rail.
  const segs=14,ring=(k,r)=>{const a=Math.PI/2*k/segs;return [X(R-r*Math.cos(a)),spring+r*Math.sin(a)]};
  for(let k=0;k<segs;k++){
    const pts=[ring(k,R-.03),ring(k+1,R-.03),ring(k+1,R-.47),ring(k,R-.47)].map(([x,y])=>[side>0?Math.min(x,X(.0)):Math.max(x,X(.0)),y]);
    // Stop at the meeting edge.
    out.block(pts.map(([x,y])=>[side>0?Math.max(x,X(L)):Math.min(x,X(L)),y,rear+.012]),pts.map(([x,y])=>[side>0?Math.max(x,X(L)):Math.min(x,X(L)),y,front-.012]),FRAME,1.04);
  }
  for(const [y0,y1] of [[low,8.62],[11.02,11.42]])bar(.5,L-.42,y0,y1,rear+.006,front-.006,FRAME);
  // Two recessed lower panels, moulded frame and raised field on both faces.
  const a0=.52,a1=L-.44,mid=(a0+a1)/2;
  bar(mid-.12,mid+.12,8.62,11.02,rear+.006,front-.006,FRAME);
  for(const [u0,u1] of [[a0,mid-.12],[mid+.12,a1]])for(const [q,d] of [[front,-1],[rear,1]]){
    const plate=(l,r,b,t,e0,e1,c,s)=>bar(l,r,b,t,Math.min(q+d*e0,q+d*e1),Math.max(q+d*e0,q+d*e1),c,s);
    for(const [l,r,b,t] of [[u0,u1,8.62,8.75],[u0,u1,10.89,11.02],[u0,u0+.13,8.75,10.89],[u1-.13,u1,8.75,10.89]])plate(l,r,b,t,.03,.075,DEEP,1.25);
    plate(u0,u1,8.62,11.02,.05,.08,DEEP,1.7);
    plate(u0+.24,u1-.24,8.90,10.74,.035,.075,WOOD[4],1.02);
  }
  // The west leaf carries the cover strip over the meeting joint.
  if(side<0)bar(L-.05,L+.06,low,18.62,front-.01,front+.05,DEEP,1.35);
  // Riveted iron. A strap runs between the frame's own edges at its height.
  const dome=(u,y,r)=>{for(const [q,turn] of [[front+.03,Math.PI/2],[rear-.03,-Math.PI/2]])
    out.round(new T.SphereGeometry(r,7,2,0,Math.PI*2,0,Math.PI/2),X(u),y,q,RIVET,turn)};
  const strap=(y,h)=>{
    const rise=Math.max(0,y+h/2-spring),u0=rise?R-Math.sqrt(R*R-rise*rise)+.08:.03,u1=L-.02;
    bar(u0,u1,y-h/2,y+h/2,rear-.035,front+.035,IRON);
    const n=Math.round((u1-u0-.24)/.37);for(let i=0;i<=n;i++)dome(u0+.12+(u1-u0-.24)*i/n,y,.075);
  };
  for(const y of HINGES)strap(y,.30);
  strap(11.22,.24);strap(16.5,.26);strap(17.7,.22);
  for(let y=8.42;y<18.6;y+=.41)if(![...HINGES,11.22,16.5,17.7].some(v=>Math.abs(v-y)<.24))dome(L-.22,y,.06);
  for(let y=8.42;y<14.9;y+=.41)if(![...HINGES,11.22].some(v=>Math.abs(v-y)<.24))dome(.26,y,.06);
  // Hinge knuckles turn on the pin itself.
  for(const y of HINGES)out.round(new T.CylinderGeometry(.115,.115,.62,10),0,y,.02,IRON);
  // Ring pulls.
  for(const [q,d] of [[front,1],[rear,-1]]){
    out.round(new T.CylinderGeometry(.16,.16,.05,10),X(L-.62),11.95,q+d*.02,IRON,Math.PI/2);
    out.round(new T.TorusGeometry(.19,.032,6,14),X(L-.62),11.76,q+d*.075,RIVET);
  }
  return out.mesh('Tutorial gate · '+(side>0?'east':'west')+' leaf',material);
}

export function tutorialGateView(root,gate){
  root.name='Tutorial arena gate';
  const masonry=surround(gate);root.add(masonry);indexSmallFixed(masonry);
  const material=new T.MeshPhongMaterial({vertexColors:true,shininess:14,specular:0x2a2119});
  const leaves=[-1,1].map(side=>{
    const pin=new T.Group();pin.position.set(side*gate.half,0,gate.z);
    const panel=leaf(gate,side,material);pin.add(panel);root.add(pin);
    // Only the rigid leaf's local vertices are compacted; the hinge and
    // animation remain untouched. Changed artwork keeps the original mesh.
    if([15504,15468].includes(panel.geometry.attributes.position.count))indexStaticStone(panel);
    return {side,pin};
  });
  // Grit dragged along the floor by each bottom edge.
  const COUNT=14,puffs=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),
    new T.MeshBasicMaterial({color:0xe2cda6,transparent:true,opacity:.2,depthWrite:false}),COUNT);
  puffs.name='Tutorial gate · dust';puffs.frustumCulled=false;puffs.castShadow=puffs.receiveShadow=false;puffs.visible=false;
  root.add(puffs);
  const M=new T.Matrix4(),at=new T.Vector3(),turn=new T.Quaternion(),size=new T.Vector3();
  let shown=NaN;
  return ()=>{
    if(gate.angle!==shown){
      shown=gate.angle;
      for(const {side,pin} of leaves){pin.rotation.y=side*shown;pin.updateMatrix();pin.updateMatrixWorld(true)}
    }
    const drive=gate.moving?Math.min(1,gate.speed/.35):0;
    puffs.visible=drive>.02;if(!puffs.visible)return;
    puffs.material.opacity=.2*drive;
    for(let i=0;i<COUNT;i++){
      const side=i%2?1:-1,u=gate.half*(.3+.7*((i*.37)%1)),life=(gate.age*1.1+i*.29)%1,a=gate.angle-.16*life;
      at.set(side*(gate.half-u*Math.cos(a)),gate.sill+.06+.30*life,gate.z+u*Math.sin(a));
      size.setScalar((.10+.26*life)*(1-life*life));
      puffs.setMatrixAt(i,M.compose(at,turn,size));
    }
    puffs.instanceMatrix.needsUpdate=true;
  };
}
