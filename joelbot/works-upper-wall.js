import * as T from './vendor/three.module.min.js';

// Wall lining for the Filter Works jump room, from the pit's hazard frieze up.
// Room-local coordinates. View only: one static opaque mesh and one map.
// Cast concrete runs below the service pipes, painted steel plate above, with
// every upright joint on the existing 6 m ribs or midway between them.
const FOOT=8.36,TOP=40,TILE=5;
const JOINT=0x1b3146,INK=0x18293f,TEAL=0x176078,STEEL=0x8297aa;
const CONCRETE=[0x60727f,0x657783,0x5b6d7b],PLATE=[0x58738a,0x5d7890,0x536e86];
// Joints clear the lamps and louvres. The one at 17.33 sits behind the pipes.
const COURSES=[FOOT,12.85,17.33,21.9,26.4,30.95,34.55,TOP];

// Neutral, seamless wear. All paint colour is in the geometry.
function* wear(){
  const N=1024,canvas=document.createElement('canvas');canvas.width=canvas.height=N;
  const ctx=canvas.getContext('2d'),data=ctx.createImageData(N,N);
  let seed=981;
  const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const lattice=n=>Float32Array.from({length:n*n},random);
  const layers=[[4,4,.42],[11,11,.27],[48,6,.19],[128,128,.12]].map(([nx,ny,k])=>({nx,ny,k,v:lattice(128)}));
  const ease=t=>t*t*(3-2*t);
  // Build each exact horizontal lattice row once, retaining Float64
  // intermediate values so the existing bilinear interpolation rounds
  // identically. The per-pixel random calls keep their original order.
  const prepared=[];for(const {nx,ny,k,v} of layers){
    yield;
    const row=new Float64Array(ny*N);
    for(let x=0;x<N;x++){
      if(x%64===0)yield;
      const a=x/N*nx,i=Math.floor(a),s=ease(a-i);
      for(let j=0;j<ny;j++)
        row[j*N+x]=v[j*128+i%nx]*(1-s)+v[j*128+(i+1)%nx]*s;
    }
    prepared.push({ny,k,row});
  }
  const y0=new Uint32Array(prepared.length),y1=new Uint32Array(prepared.length),t=new Float64Array(prepared.length);
  for(let y=0;y<N;y++){
    if(y%16===0)yield;
    for(let l=0;l<prepared.length;l++){
      const {ny}=prepared[l],b=y/N*ny,j=Math.floor(b);
      y0[l]=(j%ny)*N;y1[l]=((j+1)%ny)*N;t[l]=ease(b-j);
    }
    for(let x=0;x<N;x++){
      let sum=0;
      for(let l=0;l<prepared.length;l++){
        const {k,row}=prepared[l],w=t[l];
        sum+=k*(row[y0[l]+x]*(1-w)+row[y1[l]+x]*w);
      }
    const c=236+44*(sum-.5)+5*(random()-.5),o=(y*N+x)*4;
    data.data[o]=data.data[o+1]=data.data[o+2]=c;data.data[o+3]=255;
  }
  }
  yield;ctx.putImageData(data,0,0);
  const map=new T.CanvasTexture(canvas);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return map;
}

export function worksUpperWall(parent){
  const work=worksUpperWallSteps(parent);
  for(;;){const r=work.next();if(r.done)return r.value;}
}
export function* worksUpperWallSteps(parent){
  const xyz=[],normal=[],uv=[],rgb=[],tint=new T.Color();
  const p=new T.Vector3(),n=new T.Vector3(),e=new T.Vector3(),f=new T.Vector3();
  let frame=new T.Matrix4(),du=0,dv=0;
  // Four [u,y,v] corners, anticlockwise from the room. Shade is per corner.
  function quad(c,color,shade=[1,1,1,1]){
    e.fromArray(c[1]).sub(f.fromArray(c[0]));
    n.fromArray(c[3]).sub(f);n.crossVectors(e,n).normalize();
    const flat=Math.abs(n.z)>.5,side=Math.abs(n.x)>.5;
    n.transformDirection(frame);tint.set(color);
    for(const i of [0,1,2,0,2,3]){
      p.fromArray(c[i]).applyMatrix4(frame);
      xyz.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z);
      const [a,b,d]=c[i];
      uv.push((flat||!side?a:d)/TILE+du,(flat||side?b:d)/TILE+dv);
      rgb.push(tint.r*shade[i],tint.g*shade[i],tint.b*shade[i]);
    }
  }
  const rect=(a,b,lo,hi,v,color,shade)=>quad([[a,lo,v],[b,lo,v],[b,hi,v],[a,hi,v]],color,shade);
  // Raised leaf with a real chamfer, so its joint catches the room light.
  function leaf(a,b,lo,hi,back,v,color,bevel=.06){
    const A=a+bevel,B=b-bevel,L=lo+bevel,H=hi-bevel;
    rect(A,B,L,H,v,color,[.91,.91,1,1]);
    quad([[a,lo,back],[b,lo,back],[B,L,v],[A,L,v]],color,[.8,.8,.8,.8]);
    quad([[A,H,v],[B,H,v],[b,hi,back],[a,hi,back]],color,[1.12,1.12,1.12,1.12]);
    quad([[a,lo,back],[A,L,v],[A,H,v],[a,hi,back]],color);
    quad([[B,L,v],[b,lo,back],[b,hi,back],[B,H,v]],color);
  }
  function disc(u,y,r,v,color){
    for(let i=0;i<8;i+=2){
      const at=k=>[u+r*Math.cos(k*Math.PI/4),y+r*Math.sin(k*Math.PI/4),v];
      quad([[u,y,v],at(i),at(i+1),at(i+2)],color);
    }
  }
  // A wall-mounted bar: front and four returns.
  function bar(a,b,lo,hi,v,color){
    rect(a,b,lo,hi,v,color);
    quad([[a,lo,0],[a,lo,v],[a,hi,v],[a,hi,0]],color);
    quad([[b,lo,v],[b,lo,0],[b,hi,0],[b,hi,v]],color);
    quad([[a,hi,v],[b,hi,v],[b,hi,0],[a,hi,0]],color);
    quad([[a,lo,0],[b,lo,0],[b,lo,v],[a,lo,v]],color);
  }
  function panel(a,b,lo,hi,seed,concrete,back,v){
    // A different part of the map on every leaf avoids a visible repeat.
    du=(seed*.6180339)%1;dv=(seed*.4142135)%1;
    leaf(a+.03,b-.03,lo+.03,hi-.03,back,v,(concrete?CONCRETE:PLATE)[(seed*5+(seed>>2))%3]);
    if(b-a<1.2)return;
    for(const u of [a+.42,b-.42])for(const y of [lo+.42,hi-.42]){
      if(concrete)disc(u,y,.075,v+.004,0x3a4c5b);
      else{disc(u,y,.07,v+.004,0x39536a);disc(u,y,.045,v+.01,STEEL)}
    }
  }
  const place=(x,z,turn)=>frame.makeRotationY(turn).setPosition(x,0,z);

  let seed=1;
  for(const [x,z,turn,half] of [[179,30,Math.PI,14],[193,12,-Math.PI/2,18],[179,-6,0,14]]){
    yield;
    place(x,z,turn);
    rect(-half,half,FOOT,TOP,.01,JOINT);
    const ribs=[-half,...[-12,-6,0,6,12].filter(u=>Math.abs(u)<half),half];
    for(let j=1;j<COURSES.length;j++)for(let i=1;i<ribs.length;i++){
      const a=ribs[i-1],b=ribs[i],lo=COURSES[j-1],hi=COURSES[j],concrete=j<3;
      // Full-width plates alternate with split ones; the narrow ends stay whole.
      const split=b-a>3&&(concrete||(i+j)%2===0);
      if(split){panel(a,(a+b)/2,lo,hi,seed++,concrete,.01,.05);panel((a+b)/2,b,lo,hi,seed++,concrete,.01,.05)}
      else panel(a,b,lo,hi,seed++,concrete,.01,.05);
    }
    // Capping course and folded corner posts close the open wall joins.
    bar(-half,half,39.45,TOP,.2,INK);
    for(const s of [-1,1]){
      const a=s<0?-half:half-.34,b=s<0?-half+.34:half;
      bar(a,b,FOOT,TOP,.34,INK);
      rect(a+.08,b-.08,FOOT,TOP,.352,TEAL);
      for(let j=1;j<COURSES.length-1;j++){
        const y=COURSES[j];
        rect(a+.02,b-.02,y-.3,y+.3,.358,INK);
        for(const d of [-.15,.15])disc((a+b)/2,y+d,.05,.364,STEEL);
      }
    }
  }
  // Upper storey: painted plate all round, over the old capping course.
  const STOREY=[TOP,44.5,49,53.5,58,62];
  for(const [x,z,turn,half] of [[179,30,Math.PI,14],[193,12,-Math.PI/2,18],[179,-6,0,14],[165,12,Math.PI/2,18]]){
    yield;
    place(x,z,turn);
    rect(-half,half,TOP,62,.01,JOINT);
    const ribs=[-half,...[-12,-6,0,6,12].filter(u=>Math.abs(u)<half),half];
    for(let j=1;j<STOREY.length;j++)for(let i=1;i<ribs.length;i++){
      const a=ribs[i-1],b=ribs[i],lo=STOREY[j-1],hi=STOREY[j];
      if(b-a>3&&(i+j)%2){panel(a,(a+b)/2,lo,hi,seed++,false,.01,.05);panel((a+b)/2,b,lo,hi,seed++,false,.01,.05)}
      else panel(a,b,lo,hi,seed++,false,.01,.05);
    }
    bar(-half,half,TOP,40.5,.24,TEAL);bar(-half,half,61.4,62,.2,INK);
    for(const s of [-1,1]){
      const a=s<0?-half:half-.34,b=s<0?-half+.34:half;
      bar(a,b,TOP,62,.34,INK);rect(a+.08,b-.08,TOP,62,.352,TEAL);
    }
  }
  // The two switchback end stops carry the same plate on their exposed faces.
  // Their shallow leaves stay behind the edges of the adjoining decks.
  for(const [z,lo,hi] of [[-.25,FOOT,25.7],[24.14,20.45,32]]){
    const cuts=COURSES.filter(y=>y>lo+1.2&&y<hi-1.2);
    const ys=[lo,...cuts,hi];
    for(const [x,zz,turn,half] of [[190.35,z+.325,0,2.3],[190.35,z-.325,Math.PI,2.3],[188.05,z,-Math.PI/2,.325]]){
      place(x,zz,turn);
      rect(-half,half,lo,hi,.003,JOINT);
      for(let j=1;j<ys.length;j++)panel(-half,half,ys[j-1],ys[j],seed++,ys[j]<17.4,.003,.012);
    }
  }
  yield;const geo=new T.BufferGeometry();
  for(const [key,a,size] of [['position',xyz,3],['normal',normal,3],['uv',uv,2],['color',rgb,3]])
    geo.setAttribute(key,new T.Float32BufferAttribute(a,size));
  geo.computeBoundingBox();geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,new T.MeshPhongMaterial({map:(yield* wear()),vertexColors:true,shininess:22,specular:0x2b3238}));
  mesh.name='Filter Works · jump room wall lining';
  mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
  parent.add(mesh);return mesh;
}
