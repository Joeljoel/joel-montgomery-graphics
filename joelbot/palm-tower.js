// Structural finish above the live Palm River queue. Local X/Z, world Y.
// The feeder will enter below the north eave. The three shallow beds are dry.
import * as T from './vendor/three.module.min.js';
import {box,group,bake,part} from './models.js?v=0.10.0';
export function palmTower(root,s,O,label){
  const g=group(root,0,0,0), y=s.stationDeck.h, steel=0x83b9d9, light=0xc4e6ef, blue=0x327296, gold=0xffbc38;
  const beam=(a,b,c,w=.13,h=w)=>{
    const [x,Y,z]=a,dx=b[0]-x,dy=b[1]-Y,dz=b[2]-z,r=Math.hypot(dx,dz);
    const m=box(g,c,x+dx/2,Y+dy/2,z+dz/2,w,h,Math.hypot(r,dy));
    m.rotation.set(-Math.atan2(dy,r),Math.atan2(dx,dz),0,'YXZ');
  };
  function fence(x,z,X,Z,H=y){
    for(const dh of [.12,1.15])beam([x,H+dh,z],[X,H+dh,Z],steel,.09);
    const n=Math.ceil(Math.hypot(X-x,Z-z)/.36);
    for(let i=0;i<=n;i++){
      const w=i%5 && i<n ? .042 : .1;
      box(g,light,x+(X-x)*i/n,H+.58,z+(Z-z)*i/n,w,1.14,w);
    }
  }
  const e=y+7.6, mid=6.9;
  for(const [x,z,base,top] of [[-145.8,1.2,12,e],[-145.8,12.55,12,e],[-134.2,12.55,12,e],[-134.2,1.2,22,e],
    [-128.8,9,12,e],[-128.8,1.2,22,e],[-128.8,6.65,12,y],[-145.8,6.9,12,y]]){
    box(g,steel,x,(base+top)/2,z,.29,top-base,.29);
    if(base===12)box(g,0xc8b498,x,12.32,z,.69,.64,.69);
    for(const h of [16.8,21.6,y-.38,e-.2])if(h>base&&h<=top)box(g,blue,x,h,z,.4,.26,.4);
  }
  // Brace the blind west edge and stair exterior. Keep the north gondola approach open.
  for(const [x,z,Z,levels] of [[-145.8,1.2,6.9,[12.6,16.8,21.6,y-.38]],[-145.8,6.9,12.55,[12.6,16.8,21.6,y-.38]],[-128.8,1.2,6.65,[22, y-.38]]]){
    for(let i=1;i<levels.length;i++)for(const dir of [0,1])
      beam([x,levels[i],dir?Z:z],[x,levels[i-1],dir?z:Z],light,.16);
  }
  fence(-145.85,1.1,-134.12,1.1);fence(-145.85,1.1,-145.85,12.68);
  fence(-134.1,12.68,-134.1,9.1);
  fence(-134.1,9.1,-128.72,9.1);fence(-128.72,9.1,-128.72,6.5);
  fence(-134.1,1.1,-134.1,6.6);fence(-134.1,6.6,-131.45,6.6);
  // Narrow rail-lined dock into the third turn and just two turn rails.
  fence(-138.88,.22,-138.88,8.88,22);fence(-138.88,8.88,-128.72,8.88,22);
  fence(-134.12,.22,-134.12,6.46,22);fence(-128.72,6.5,-128.72,8.88,22);
  for(const x of [-138.76,-134.24])box(g,steel,x,16.85,8.72,.28,9.7,.28);
  for(const [i,b] of s.trays.entries()){
    const x=b.x-O,c=[0x339aea,0x71e5c3,0x0ebab1][i];
    box(g,c,x,b.h+.012,b.z,3.88,.025,3.53);
    for(const side of [-1,1]){
      box(g,blue,x+side*1.91,y-.04,b.z,.15,.16,3.58);
      box(g,light,x+side*1.91,y+.05,b.z,.16,.04,3.58);
      box(g,light,x+side*1.45,b.h+.03,b.z,.08,.02,3.24);
    }
    box(g,gold,x,y+.013,9.02,3.65,.03,.14);
  }
  // Corrugated gable with a seven-unit clear service volume above the deck.
  for(const sign of [-1,1]){
    const z=mid+sign*7.25;
    beam([-137,e+2.55,mid],[-137,e,z],0x117d89,19,.2);
    for(let i=0;i<31;i++)beam([-146.4+i*.62,e+2.66,mid],[-146.4+i*.62,e+.11,z],0x2897a0,.08);
    beam([-146.5,e,z],[-127.5,e,z],gold,.23);
    for(const x of [-145.8,-134.2,-128.8,-127.46]){
      beam([x,e+2.55,mid],[x,e,z],gold,.21);
      for(let i=0;i<3;i++)beam([x,e,mid+sign*i*2],[x,e+2.55-(i+1)*.7,mid+sign*(i+1)*2],steel);
    }
  }
  for(const x of [-145.8,-134.2,-128.8,-127.46])beam([x,e,mid-7.25],[x,e,mid+7.25],steel,.24);
  box(g,gold,-127.33,e+.42,mid,.18,1.55,6.95);
  label(root,'PALM RIVER',-127.21,e+.42,mid,6.65,1.32,'#086451').rotation.y=Math.PI/2;
  bake(g).castShadow=false;
}

// Shallow relief only on the two guest-facing walls. Keep reel and staff gate clear.
export function gardenWall(root,s,O){
  const g=group(root,0,0,0);
  const leaf=new T.OctahedronGeometry(1);
  // The two short west fence colliders overlap at the paving seam.
  // Dress their union once so there is no doubled face at the join.
  const west=s.walls[2],outlet=s.walls[5];
  const near=west.z+west.d/2,far=outlet.z-outlet.d/2;
  const cheek={...west,d:near-far,z:(near+far)/2};
  for(const b of [s.walls[0],s.walls[1],cheek]){
    const along=b.w>b.d,returning=b===cheek,len=Math.max(b.w,b.d);
    const n=returning?6:along?9:4,course=(b.h-12)/4;
    const put=(u,v,h,w,d,H,c)=>box(g,c,b.x-O+(along?u:-v),h,b.z+(along?v:u),along?w:d,H,along?d:w);
    put(0,0,(12+b.h)/2,len,.4,b.h-12,0xaf6849);
    for(let j=0;j<4;j++){
      const stagger=returning && j%2 ? .5 : 0;
      for(let i=0;i<n+stagger;i++){
        const k=i*7+j*11,w=len/n;
        const left=Math.max(0,i-stagger),right=Math.min(n,i+1-stagger);
        put((left+right)*w/2-len/2,returning ? -.035 : .012,b.h-(j+.5)*course,(right-left)*w-.024,
          .42+.025*(k%4),course-.03,[0xd99059,0xe8a569,0xe39b5f,0xd68a54,0xeaa86e][k%5]);
      }
    }
    put(0,0,b.h-.08,len+.06,.58,.19,0xefbc79);
    for(let i=0;i<n;i++){
      const u=(i+.5)*len/n-len/2;
      for(const side of [-1,1])for(let j=-2;j<=2;j++){
        const count=2+Math.floor((3-Math.abs(j))*(1+.53*Math.sin(i*14+j)));
        if(returning&&side===1)continue; // keep vines on the crossing face
        if(returning&&j===0&&i%2===0){
          for(const sign of [-1,1])
            part(g,leaf,sign<0?0xff7435:0xffbf31,b.x-O+.52,b.h-.22,b.z+u+.16*sign).scale.set(.16,.19,.19);
        }
        for(let k=0;k<count;k++){
          const U=u+j*.29+.07*Math.sin(k*3+i),V=side*(k ? .32 : .17),h=b.h+.06-k*.39;
          const l=part(g,leaf,[0x608d23,0x3a742d,0x91b52c,0x759f28][(i+j+k+4)%4],
            b.x-O+(along?U:-V),h,b.z+(along?V:U));
          l.scale.set(.29,k ? .37 : .27,.28);
          l.rotation.z=.4*Math.sin(k+j);
        }
      }
    }
  }
  bake(g).castShadow=false;
}
