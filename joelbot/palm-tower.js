import {ROCK,rockPart,bakeStone} from './splash-sandstone.js?v=0.1513.0-dev';
// Structural finish above the live Palm River queue. Local X/Z, world Y.
// The feeder will enter below the north eave. The three shallow beds are dry.
import * as T from './vendor/three.module.min.js';
import {box,group,bake,part} from './models.js?v=0.1731.0-dev';
import {finishShader} from './park-finishes.js?v=0.1731.0-dev';

// Launch-level guard. Each run ends inside a structural column or sweeps
// down into a deck socket. Leave a break for each outer shutter guide.
// Keep the swept profiles inside the seven existing guard skins.
function launchGuard(parent,y,finishAsset){
  // Fixed layout. Fill the final buffers directly, including the end shoes.
  const size=3054,p=new Float32Array(3*size),n=new Float32Array(3*size);
  const rgb=new Float32Array(3*size),mr=new Uint8Array(2*size),ix=new Uint16Array(10776);
  let vertex=0,index=0;
  const circle=[];
  for(const sides of [5,6,10])circle[sides]=Array.from({length:sides},(_,j)=>{
    const a=j*2*Math.PI/sides;
    return [Math.cos(a),Math.sin(a)];
  });
  const coat=(hex,m,r)=>[...new T.Color(hex).toArray(),Math.round(255*m),Math.round(255*r)];
  const lagoon=coat(0x16b5af,0,.32),keel=coat(0x134767,0,.48);
  const pearl=coat(0xfff5dc,0,.4),brass=coat(0xffb638,.54,.31),socket=coat(0x446781,.64,.39);
  const V=(x,h,z)=>new T.Vector3(x,h,z),up=V(0,1,0),east=V(1,0,0);
  const b=new T.Vector3(),normal=new T.Vector3();
  // Share the ring across each smooth turn. Duplicate only finish seams.
  function ring(at,tangent,axis,r,sides,finish,prev,slope=0){
    const start=vertex,table=circle[sides];
    b.crossVectors(tangent,axis);
    for(let j=0;j<sides;j++){
      normal.copy(axis).multiplyScalar(table[j][0]).addScaledVector(b,table[j][1]);
      const t=3*vertex;
      p[t]=at.x+r*normal.x;p[t+1]=y+at.y+r*normal.y;p[t+2]=at.z+r*normal.z;
      if(slope)normal.addScaledVector(up,slope).normalize();
      normal.toArray(n,t);
      rgb[t]=finish[0];rgb[t+1]=finish[1];rgb[t+2]=finish[2];
      mr[2*vertex]=finish[3];mr[2*vertex+1]=finish[4];vertex++;
      if(prev!==undefined){
        const k=(j+1)%sides;
        ix[index++]=prev+j;ix[index++]=prev+k;ix[index++]=start+j;
        ix[index++]=start+j;ix[index++]=prev+k;ix[index++]=start+k;
      }
    }
    return start;
  }
  function stem(at,main,compact=false){
    const point=at;
    const row=(h,r,finish,last,slope)=>ring(point.setY(h),up,east,r,main?6:5,finish,last,slope);
    if(!main){
      row(1.14,compact?.018:.021,pearl,row(.14,compact?.018:.021,pearl));
      return;
    }
    // Turned foot, enamel shaft and a warm ferrule just under the grip.
    const base=row(.068,compact?.056:.069,socket,row(-.004,compact?.06:.074,socket),.3);
    row(.108,.042,socket,base,.675);
    row(1.014,.042,keel,row(.108,.042,keel));
    row(1.072,.046,brass,row(1.014,.042,brass));
    row(1.14,.042,keel,row(1.072,.046,keel));
  }
  function shoe(q,axis,compact=false){
    const point=q.clone();
    const row=(h,r,finish,last,slope)=>ring(point.setY(h),up,axis,r,10,finish,last,slope);
    const base=row(.085,compact?.058:.078,keel,row(-.004,compact?.06:.082,keel));
    row(.195,compact?.055:.069,keel,base);
    row(.236,.055,brass,row(.195,compact?.055:.069,brass,undefined,.34),.34);
  }
  // A single quarter-circle in plan at the inside corner of the landing.
  // The upper and lower tubes follow the same radius. The top rail turns
  // into the floor at free ends, leaving no open cut tubes by the stairs.
  function run(points,dropStart,dropEnd,outboard=false){
    const path=points.map(([x,z])=>V(x,0,z)),last=path.length-1,R=.18,offset=R*(1-Math.SQRT1_2);
    const dirs=path.slice(1).map((q,i)=>q.clone().sub(path[i]).normalize());
    for(let i=0;i<last;i++){
      const len=path[i].distanceTo(path[i+1]),count=Math.ceil(len/.36);
      for(let j=1;j<count;j++)stem(path[i].clone().lerp(path[i+1],j/count),j%5===0&&count-j>=2,outboard);
      if(i)stem(path[i].clone().addScaledVector(dirs[i-1],-offset).addScaledVector(dirs[i],offset),true,true);
    }
    for(const top of [false,true]){
      const h=top?1.14:.14,r=top ? .055:outboard?.018:.038,sides=top?10:6;
      let prev;
      const add=(at,dir,axis=up)=>{prev=ring(at,dir,axis,r,sides,top?lagoon:keel,prev)};
      for(let i=0;i<=last;i++){
        const q=path[i].clone().setY(h),enter=dirs[i-1],exit=dirs[i];
        const drop=top&&(!i&&dropStart||i===last&&dropEnd);
        if(!drop&&(!i||i===last)){add(q,exit||enter);continue}
        const from=enter||up,to=exit||V(0,-1,0);
        const center=q.clone().addScaledVector(from,-R).addScaledVector(to,R);
        if(!i){
          const axis=exit.clone().negate();
          shoe(q,axis,outboard);add(q.clone().setY(.236),from,axis);
        }
        for(let k=0;k<=4;k++){
          const angle=k*Math.PI/8,c=Math.cos(angle),s=Math.sin(angle);
          const radial=from.clone().multiplyScalar(s).addScaledVector(to,-c);
          const dir=from.clone().multiplyScalar(c).addScaledVector(to,s);
          add(center.clone().addScaledVector(radial,R),dir,drop?radial:up);
        }
        if(i===last){
          add(q.clone().setY(.236),to,enter);shoe(q,enter,outboard);
        }
      }
    }
  }
  run([[-145.85,9.08],[-145.85,1.2]],true,false);
  run([[-145.8,1.12],[-134.2,1.12]],false,false);
  run([[-134.12,1.2],[-134.12,6.6],[-131.48,6.6]],false,true);
  run([[-134.12,9.07],[-128.8,9.07]],true,false);
  run([[-128.72,9],[-128.72,6.65]],false,true);
  // The fitted launch shell has an extended side wall. Keep these
  // lower tubes and pickets just outside that wall, still within the
  // existing invisible rail skin.
  for(const x of [-145.997,-134])run([[x,9.68],[x,12.55]],true,false,true);
  // The fitted launch skins end before the outer posts. A narrow steel
  // edge girder seats the feet all the way to the rear column, instead
  // of leaving them hanging over the tray. The top is flush with the
  // deck; the chamfered lower section stays under the walking envelope.
  function saddle(x){
    const w=.10,h=.20,b=.015,z0=9.04,z1=12.55;
    const section=[[-w+b,0],[w-b,0],[w,-b],[w,-h+b],[w-b,-h],[-w+b,-h],[-w,-h+b],[-w,-b]];
    const at=(i,z)=>V(x+section[i][0],section[i][1]-.002,z);
    function face(q,finish){
      const a=vertex,N=T.Triangle.getNormal(q[0],q[1],q[2],new T.Vector3());
      for(const v of q){const t=3*vertex;v.toArray(p,t);p[t+1]+=y;N.toArray(n,t);rgb.set(finish.slice(0,3),t);mr[2*vertex]=finish[3];mr[2*vertex+1]=finish[4];vertex++;}
      for(let i=1;i<q.length-1;i++){ix[index++]=a;ix[index++]=a+i;ix[index++]=a+i+1;}
    }
    for(let i=0;i<8;i++){const j=(i+1)%8;face([at(i,z0),at(i,z1),at(j,z1),at(j,z0)],i===0?socket:keel);}
    face(section.map((_,i)=>at(i,z0)),keel);
    face(section.map((_,i)=>at(7-i,z1)),keel);
  }
  saddle(-145.997);saddle(-134);
  // The outside rail has a real terminal socket at both heights.
  // Each shaft terminates inside the existing structural post.
  function terminal(x,side){
    const dir=V(side,0,0);
    for(const [h,r,sides] of [[.14,.04,6],[1.14,.055,10]]){
      const z=12.55,outer=x-side*.025,first=ring(V(outer,h,z),dir,up,r*.91,sides,socket);
      const collar=ring(V(x,h,z),dir,up,r,sides,socket,first);
      ring(V(x+side*.13,h,z),dir,up,r,sides,keel,collar);
      // The exposed curved end closes without a coincident seam.
      const start=vertex;
      for(let j=0;j<sides;j++){const from=3*(first+j),to=3*vertex;p.set(p.subarray(from,from+3),to);n.set([-side,0,0],to);rgb.set(socket.slice(0,3),to);mr[2*vertex]=socket[3];mr[2*vertex+1]=socket[4];vertex++;}
      for(let j=1;j<sides-1;j++){ix[index++]=start;ix[index++]=start+j+1;ix[index++]=start+j;}
    }
  }
  terminal(-145.997,1);terminal(-134,-1);
  if(vertex!==size||index!==ix.length)throw Error('Palm guard profile changed');
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(p,3));
  g.setAttribute('normal',new T.BufferAttribute(n,3));
  g.setAttribute('color',new T.BufferAttribute(rgb,3));
  g.setAttribute('parkMR',new T.BufferAttribute(mr,2,true));
  g.setIndex(new T.BufferAttribute(ix,1));
  const m=new T.MeshStandardMaterial({vertexColors:true,envMap:finishAsset?.existingProbe?.()??null,envMapIntensity:.7});
  m.onBeforeCompile=finishShader;m.customProgramCacheKey=()=>'park-mr-1';
  const guard=new T.Mesh(g,m);
  guard.name='Palm River launch guard';guard.receiveShadow=true;
  parent.add(guard);
}

export function palmTower(root,s,O,label,finishAsset){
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
  // Narrow rail-lined dock into the third turn and just two turn rails.
  fence(-138.88,.22,-138.88,8.88,22);fence(-138.88,8.88,-128.72,8.88,22);
  fence(-134.12,.22,-134.12,6.46,22);fence(-128.72,6.5,-128.72,8.88,22);
  for(const x of [-138.76,-134.24])box(g,steel,x,16.85,8.72,.28,9.7,.28);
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
  g.name="Palm station rail and roof";
  // Roof, braces and dock are unchanged. Preserve their indices at bake time.
  bake(g,9000).castShadow=false;
  launchGuard(g,y,finishAsset);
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
    // Courses stop at the centre line. The crossing side (v below 0) is raft-rock.js.
    const put=(u,v,h,w,d,H,c)=>{
      const depth=v+d/2,mid=depth/2;
      rockPart(box(g,c,b.x-O+(along?u:-mid),h,b.z+(along?mid:u),along?w:depth,H,along?depth:w),ROCK.cut);
    };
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
  bakeStone(g,'Palm River flume retaining walls').castShadow=false;
}
