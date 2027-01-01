import * as T from './vendor/three.module.min.js';

// Procedural training amphitheatre: [colour, geometry] in park space.
// Shown until TutorialEntry.glb arrives, then kept only as the baked sun
// silhouette. Every surface comes from tutorialBowl(), like the collision.
export function bowlShell(bowl){
  const stone=[],navy=[],mint=[],floor=[],shade=[];
  const {x:cx,z:cz,rings,tops,lower,upper,back,pitch,half,east}=bowl;
  const u=new T.Vector3(),v=new T.Vector3();
  function quad(out,a,b,c,d,nx,ny,nz){
    u.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);v.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);u.cross(v);
    out.push(...(u.x*nx+u.y*ny+u.z*nz<0?[a,c,b,a,d,c]:[a,b,c,a,c,d]).flat());
  }
  const at=(r,a,y)=>[cx+r*Math.cos(a),y,cz+r*Math.sin(a)];
  // Upright band seen from the middle (inward) or from outside the drum.
  const wall=(out,r,a,b,y0,y1,inward=1)=>{
    const m=(a+b)/2;
    quad(out,at(r,a,y0),at(r,b,y0),at(r,b,y1),at(r,a,y1),-inward*Math.cos(m),0,-inward*Math.sin(m));
  };
  // The ends of both rings follow the walls they run into.
  function sweep(r0,r1,side,put,n=30){
    const [a0,a1]=bowl.ends(r0,side),[b0,b1]=bowl.ends(r1,side);
    for(let i=0;i<n;i++){
      const s=i/n,t=(i+1)/n;
      put(a0+(a1-a0)*s,a0+(a1-a0)*t,b0+(b1-b0)*s,b0+(b1-b0)*t);
    }
  }
  const level=(out,r0,r1,side,y)=>sweep(r0,r1,side,(a,b,c,d)=>quad(out,at(r0,a,y),at(r0,b,y),at(r1,d,y),at(r1,c,y),0,1,0));
  const face=(out,r,side,y0,y1,inward)=>sweep(r,r,side,(a,b)=>wall(out,r,a,b,y0,y1,inward));
  // One storey of arched openings. A through opening also has a far face.
  function storey(s,side,through){
    const [a0,a1]=bowl.ends(s.front,side),stops=[a0];
    const ks=[];for(const [lo,hi] of bowl.bays)for(let k=lo;k<=hi;k++)if(k*side>0)ks.push(k);
    for(const k of ks)stops.push(k*pitch-half,k*pitch+half);
    stops.push(a1);
    const solid=(a,b,y0)=>{wall(stone,s.front,a,b,y0,s.top);if(through)wall(stone,s.back,a,b,y0,s.top,-1)};
    for(let i=0;i+1<stops.length;i++){
      const a=stops[i],b=stops[i+1];
      if(i%2===0){
        const n=Math.max(1,Math.ceil((b-a)/.09));
        for(let j=0;j<n;j++)solid(a+(b-a)*j/n,a+(b-a)*(j+1)/n,s.sill);
        continue;
      }
      const m=(a+b)/2,arc=t=>[m-half*Math.cos(t),s.spring+bowl.rise*Math.sin(t)];
      for(const [e,dir] of [[a,1],[b,-1]])
        quad(stone,at(s.front,e,s.sill),at(s.back,e,s.sill),at(s.back,e,s.spring),at(s.front,e,s.spring),-dir*Math.sin(e),0,dir*Math.cos(e));
      for(let j=0;j<8;j++){
        const [p,py]=arc(Math.PI*j/8),[q,qy]=arc(Math.PI*(j+1)/8);
        for(const [r,inward] of through?[[s.front,1],[s.back,-1]]:[[s.front,1]]){
          const w=-inward*Math.cos(m),z=-inward*Math.sin(m);
          quad(stone,at(r,p,py),at(r,q,qy),at(r,q,s.top),at(r,p,s.top),w,0,z);
        }
        const h=(p+q)/2-m;
        quad(stone,at(s.front,p,py),at(s.front,q,qy),at(s.back,q,qy),at(s.back,p,py),h*20*Math.sin(m),-1,-h*20*Math.cos(m));
      }
      if(!through)wall(shade,s.back,a,b,s.sill,s.top);
    }
  }
  for(const side of [-1,1]){
    rings.forEach((r,i)=>{
      const base=i?tops[i-1]:9.2;
      if(!i){face(navy,r,side,7.9,8.93);face(mint,r,side,8.93,9.2)}
      face(stone,r,side,base,tops[i]);
      level(stone,r,rings[i+1]??lower.back,side,tops[i]);
    });
    storey(lower,side,false);storey(upper,side,true);
    level(stone,lower.front,back,side,lower.top);
    level(stone,upper.front,upper.back,side,upper.top);
    face(stone,back,side,-8,lower.top,-1);
  }
  const {at:stairs,half:wide,run,rise}=bowl.stairs;
  for(const k of stairs)for(let i=1;i<4;i++){
    const r=rings[i],q=r-run,a=k*pitch-wide,b=k*pitch+wide,y=tops[i-1],h=y+rise;
    wall(stone,q,a,b,y,h);
    quad(stone,at(q,a,h),at(q,b,h),at(r,b,h),at(r,a,h),0,1,0);
    for(const [e,d] of [[a,-1],[b,1]])quad(stone,at(q,e,y),at(r,e,y),at(r,e,h),at(q,e,h),-d*Math.sin(e),0,d*Math.cos(e));
  }
  // Round floor with its two straight thresholds.
  for(let i=0;i<56;i++){
    const a=i*Math.PI/28,b=(i+1)*Math.PI/28;
    floor.push(...at(0,0,7.96),...at(16.1,b,7.96),...at(16.1,a,7.96));
  }
  for(const [x0,x1,z0,z1] of [[72,74,102,113],[42,43,104,114]])
    quad(floor,[x0,7.95,z0],[x1,7.95,z0],[x1,7.95,z1],[x0,7.95,z1],0,1,0);
  // Arch over the end of the approach.
  const {x0,x1,z0,z1,spring,top}=east,mid=(z0+z1)/2,w=(z1-z0)/2;
  for(let i=0;i<14;i++){
    const p=t=>[mid-w*Math.cos(Math.PI*t/14),spring+east.rise*Math.sin(Math.PI*t/14)];
    const [a,ay]=p(i),[b,by]=p(i+1);
    quad(stone,[x0,ay,a],[x0,by,b],[x0,top,b],[x0,top,a],-1,0,0);
    quad(stone,[x1,ay,a],[x1,by,b],[x1,top,b],[x1,top,a],1,0,0);
    quad(stone,[x0,ay,a],[x0,by,b],[x1,by,b],[x1,ay,a],0,-1,(mid-(a+b)/2)*.2);
  }
  quad(stone,[x0,top,z0],[x1,top,z0],[x1,top,z1],[x0,top,z1],0,1,0);
  // Everything above is in the authored axes. Turn it to face the park entrance.
  const [ox,oz]=bowl.world(0,0),turn=new T.Matrix4().set(0,0,-1,ox, 0,1,0,0, 1,0,0,oz, 0,0,0,1);
  return [[0xd1b08a,stone],[0x185370,navy],[0x24b6ac,mint],[0xffe1ad,floor],[0x8d7152,shade]].map(([color,points])=>{
    const g=new T.BufferGeometry(),n=points.length/3;
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(n*2),2));
    g.applyMatrix4(turn);g.computeVertexNormals();
    return [color,g];
  });
}
