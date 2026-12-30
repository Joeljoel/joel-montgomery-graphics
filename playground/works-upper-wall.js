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
  function leaf(a,b,lo,hi,back,v,color,bevel=.06,face=[.91,.91,1,1]){
    const A=a+bevel,B=b-bevel,L=lo+bevel,H=hi-bevel;
    rect(A,B,L,H,v,color,face);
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
  // South counterweight run. Two jacketed risers in open chases, the west
  // one directly below the crossing jet feed (room x=176.1). Reuse the nine
  // plates' 333 quads so the lining still fits its exact static index job.
  function serviceBays(){
    const lo=44.5,hi=53.5;
    du=.21;dv=.65;
    for(const u of [-9,2.9]){
      // Only the exposed half of each pipe. Turn out the shoulders of the
      // two clamp bands and bury both ends in the header and sill sockets.
      // Height, radius, finish of the strip below, contact shade.
      const pipe=0x32869a,band=0x8da2b0,lip=0x385268;
      const rings=[[lo+.32,.29,pipe,.56],[46.86,.29,pipe,.82],
        [46.91,.38,lip,1],[47.15,.38,band,1],[47.2,.29,lip,1],
        [47.32,.29,pipe,1],[51.05,.29,pipe,.97],[51.18,.29,pipe,.46],
        [51.23,.38,lip,1],[51.47,.38,band,1],[51.52,.29,lip,1],[hi-.63,.29,pipe,.58]];
      const point=([y,r],i)=>[u-r*Math.cos(i*Math.PI/6),y,.01+r*Math.sin(i*Math.PI/6)];
      const sheen=[.26,.58,1.32,1.04,.77,.53,.28];
      for(let k=1;k<rings.length;k++){
        const a=rings[k-1],b=rings[k],low=a[3],high=b[3];
        for(let i=0;i<6;i++){
          const s=sheen[i],t=sheen[i+1];
          quad([point(a,i),point(a,i+1),point(b,i+1),point(b,i)],b[2],
            [s*low,t*low,t*high,s*high]);
        }
      }
      for(const y of [lo+.09,hi-.96])leaf(u-.54,u+.54,y,y+.44,.01,.44,0x426177,.09);
      rect(u-.44,u+.44,hi-.85,hi-.62,.452,0x5a788b,[.6,.6,1,1]);
    }
    // Keep the end returns behind both deck brackets (v=.115) and the
    // top rail flush with the old skin under the nozzle brace.
    for(const u of [-11.82,-6,0,5.82])
      leaf(u-.18,u+.18,lo,hi-.45,.01,(u===-6||u===0) ? .26 : .09,0x42627a,.075);
    bar(-12,6,lo,lo+.22,.075,0x324c63);
    bar(-12,6,hi-.42,hi-.03,.05,0x304a61);

    // Folded steel covers. Taper the vertex tint from the pressed edge into
    // the face, keeping the broad expanse behind the jumping lane quiet.
    const bays=[[-11.62,-9.55],[-8.45,-6.2],[-5.8,-.2],[.2,2.35],[3.45,5.62]];
    for(const [i,[a,b]] of bays.entries()){
      du=i*.37;dv=i*.61;
      const end=i===0||i===4,joint=i===2?46.3:47.94,depth=end ? .082 : .135;
      for(const [l,h] of [[lo+.25,joint-.03],[joint+.03,hi-.48]]){
        const c=PLATE[(i+(l>joint?1:0))%3];
        const rim=(d,z)=>[[a+d,l+d,z],[b-d,l+d,z],[b-d,h-d,z],[a+d,h-d,z]];
        const back=rim(0,.01),fold=rim(.085,depth),face=rim(.36,depth);
        const light=[.84,.84,1.08,1.08];
        for(let j=0;j<4;j++){
          const k=(j+1)%4;
          quad([back[j],back[k],fold[k],fold[j]],c);
          quad([fold[j],fold[k],face[k],face[j]],c,[.48,.48,light[k],light[j]]);
        }
        quad(face,c,light);
      }
      // Paired draw catches bridging the removable cover seam.
      for(const x of [a+.34,b-.34]){
        const L=x-.11,R=x+.11,y=joint+.10,v=depth+.03;
        rect(L,R,joint-.15,y,v,0x547082,[.45,.45,1,1]);
        quad([[L,y,v],[R,y,v],[R,y+.06,depth],[L,y+.06,depth]],0x93a5af);
      }
      if(end)continue;
      const mid=(a+b)/2,r=i===2?1.86:.86,base=i===2?50.7:50.88;
      leaf(mid-r,mid+r,base,base+1.28,.135,.24,0x6f889c,.075);
      const L=mid-r+.12,R=mid+r-.12;
      rect(L,R,base+.12,base+1.16,.254,INK);
      for(const y of [base+.21,base+.51,base+.81]){
        quad([[L,y,.34],[R,y,.34],[R,y+.17,.254],[L,y+.17,.254]],0x57768b,[1,1,.51,.51]);
        rect(L,R,y-.05,y,.34,0x345066);
      }
      rect(L,R,base+.07,base+.12,.254,0x90a7b3);
    }
  }
  const place=(x,z,turn)=>frame.makeRotationY(turn).setPosition(x,0,z);

  // Service plant on the north, east and upper west faces. Conduit trays feed
  // switchgear and vents through flat risers. Nothing stands more than .295 off
  // the wall: the carriage guide passes at .30 and the cradle at .35. Slate,
  // petrol and bronze only; yellow, orange, red, green and cyan belong to the
  // machines.
  const CASE=0x466177,SLATE=0x6b8394,PETROL=0x2f6478,BRONZE=0x84756a,LAMP=0xc2fbff;
  // Half-round conduit, seated .08 off the wall.
  function conduit(a,b,y,r,color){
    const sheen=[.42,.7,1.02,1.25,.85];
    const at=i=>[y-r*Math.cos(i*Math.PI/4),.08+r*Math.sin(i*Math.PI/4)];
    for(let i=0;i<4;i++){
      const [y0,v0]=at(i),[y1,v1]=at(i+1),s=sheen[i],t=sheen[i+1];
      quad([[a,y0,v0],[b,y0,v0],[b,y1,v1],[a,y1,v1]],color,[s,s,t,t]);
    }
  }
  // One letter per bay: 'o' shows the clamped conduits, 'c' is a bolted cover.
  // Below y=39 the room's ribs hide the bay joints; above, saddles do.
  function tray(half,lo,kinds,saddles=false){
    const hi=lo+1.68,ribs=[-half+.34,...[-12,-6,0,6,12].filter(u=>Math.abs(u)<half),half-.34];
    for(const [i,kind] of [...kinds].entries()){
      const a=ribs[i],b=ribs[i+1],clamp=(b-a)*.28;
      du=(i*.37+lo*.13)%1;dv=(i*.61)%1;
      for(const y of [lo,hi-.18])leaf(a,b,y,y+.18,.05,.16,CASE,.04);
      if(kind==='c'){
        leaf(a+.04,b-.04,lo+.2,hi-.2,.05,.28,PLATE[(i+1)%3],.07);
        for(const u of [a+.36,b-.36])for(const y of [lo+.42,hi-.42])disc(u,y,.055,.286,STEEL);
        continue;
      }
      rect(a,b,lo+.16,hi-.16,.066,INK,[.95,.95,.5,.5]);
      conduit(a,b,lo+.46,.13,PETROL);
      conduit(a,b,lo+.84,.18,SLATE);
      conduit(a,b,lo+1.24,.11,BRONZE);
      for(const u of [a+clamp,b-clamp])leaf(u-.08,u+.08,lo+.2,hi-.2,.07,.285,0x5f7687,.03);
    }
    if(saddles)for(const u of ribs.slice(1,-1))leaf(u-.2,u+.2,lo-.06,hi+.06,.05,.295,CASE,.06);
  }
  // Flat trunking. Thin enough to pass behind the pipe runs, which start at .10.
  function riser(u,lo,hi){
    leaf(u-.22,u+.22,lo,hi,.05,.092,CASE,.035);
    const n=Math.max(1,Math.floor((hi-lo)/2.4));
    for(let k=0;k<n;k++){
      const y=lo+(k+.5)*(hi-lo)/n;
      rect(u-.185,u+.185,y-.05,y+.05,.097,INK);
    }
  }
  // Hooded switchgear. A dim strip under the hood grazes the door tops.
  function cabinet(a,b,lo,hi,doors){
    du=(a*.173+2)%1;dv=(lo*.219)%1;
    rect(a-.06,b+.06,lo-.08,hi+.04,.066,INK);
    leaf(a,b,lo,hi,.05,.2,CASE);
    leaf(a-.05,b+.05,hi-.02,hi+.1,.05,.27,SLATE,.03);
    rect(a+.16,b-.16,hi-.15,hi-.08,.207,LAMP,[.78,.78,1,1]);
    const w=(b-a-.2)/doors,mid=(lo+hi)/2;
    for(let i=0;i<doors;i++){
      const L=a+.12+i*w,R=L+w-.04,grip=i%2?L+.14:R-.14,hinge=i%2?R-.05:L+.05;
      leaf(L,R,lo+.1,hi-.22,.2,.24,PLATE[(i+1)%3],.04,[.8,.8,1.22,1.22]);
      for(let k=0;k<3;k++)rect(L+.24,R-.24,lo+.28+k*.13,lo+.34+k*.13,.246,INK);
      rect(grip-.055,grip+.055,mid-.24,mid+.24,.246,INK);
      rect(grip-.025,grip+.025,mid-.17,mid+.17,.262,STEEL);
      for(const y of [lo+.42,hi-.5])rect(hinge-.03,hinge+.03,y-.09,y+.09,.247,SLATE);
    }
  }
  // Folded frame round a dark throat, with raked blades set inside it.
  function vent(a,b,lo,hi){
    du=(a*.137+3)%1;dv=(lo*.271)%1;
    rect(a-.06,b+.06,lo-.08,hi+.04,.066,INK);
    const rim=(d,z)=>[[a+d,lo+d,z],[b-d,lo+d,z],[b-d,hi-d,z],[a+d,hi-d,z]];
    const back=rim(0,.05),fold=rim(.05,.2),lip=rim(.17,.2),throat=rim(.17,.072);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      quad([back[j],back[k],fold[k],fold[j]],CASE);
      quad([fold[j],fold[k],lip[k],lip[j]],0x58738a);
      quad([lip[j],lip[k],throat[k],throat[j]],CASE,[.7,.7,.35,.35]);
    }
    const L=a+.17,R=b-.17,m=(a+b)/2;
    rect(L,R,lo+.17,hi-.17,.072,INK,[.9,.9,.45,.45]);
    for(let y=lo+.27;y+.15<hi-.17;y+=.27){
      quad([[L,y,.17],[R,y,.17],[R,y+.15,.076],[L,y+.15,.076]],0x57768b,[1,1,.5,.5]);
      rect(L,R,y-.035,y,.17,0x345066);
    }
    leaf(m-.05,m+.05,lo+.15,hi-.15,.072,.19,CASE,.02);
  }
  // Wall by wall. The faces directly behind each lane, the west hoists and the
  // hoist mast stay plain, and the south wall keeps its own service bays.
  function* plant(){
    // North, u=x-179. Either side of the hanging baffle, then over the crown.
    place(179,-6,0);
    tray(14,10.4,'cocooc');
    riser(.95,12.04,22.7);cabinet(.55,3.2,22.7,25.5,2);
    riser(6.9,12.04,22.7);cabinet(6.5,8.1,22.7,25.5,1);
    tray(14,53.82,'cocooc',true);
    vent(1.3,4.5,50.2,52.5);
    cabinet(6.9,10.3,50.2,52.5,2);riser(7.3,52.55,53.86);
    yield;
    // East, u=z-12. Trench and cradle, press line, then the gantry carriage.
    place(193,12,-Math.PI/2);
    tray(18,10.4,'coococ');
    riser(-8.1,12.04,19);cabinet(-8.5,-6.9,19,21.2,1);
    riser(-4.9,12.04,19);cabinet(-5.3,-1.7,19,21.2,2);
    vent(1.6,4.4,19,21.2);
    vent(-11.1,-8.3,31.65,33.85);vent(-3.5,-.5,31.65,33.85);
    cabinet(7,10.6,31.65,33.85,2);riser(7.4,33.9,36.8);
    // First press, z=14.5. Twin guides run behind the deck into the headstock.
    // Clear the inspection lamp at z=13.325 and stay behind the ram.
    leaf(1.42,3.58,24.6,36.8,.05,.12,INK,.09);
    for(const u of [1.8,3.2]){
      leaf(u-.27,u+.27,24.8,36.8,.12,.155,PETROL,.06);
      leaf(u-.13,u+.13,24.9,36.8,.155,.19,STEEL,.04);
      for(const y of [25.2,30.95,34.55]){
        leaf(u-.36,u+.36,y-.32,y+.32,.1,.21,CASE,.08);
        disc(u,y,.19,.22,INK);
        disc(u,y,.115,.23,SLATE);
      }
    }
    tray(18,53.82,'coococ',true);
    vent(-10.8,-7.8,50.2,52.5);vent(7.4,10.4,50.2,52.5);
    cabinet(-4.7,-1.1,50.2,52.5,2);riser(-4.3,52.55,53.86);
    // Tie the two carriage guides into the 6 m wall ribs. The outer
    // shoulders tuck under the rails, behind the travelling shoe (v=.30).
    for(const u of [-6,0,6]){
      leaf(u-.48,u+.48,45.48,47.95,.01,.14,CASE,.1);
      leaf(u-.34,u+.34,46.17,47.35,.14,.24,PETROL,.065);
      for(const y of [45.84,47.65]){
        disc(u,y,.16,.15,INK);
        disc(u,y,.10,.17,STEEL);
      }
    }
    yield;
    // West, u=12-z. Clear of both hoists, their pulleys and the shutter.
    place(165,12,Math.PI/2);
    tray(18,53.82,'ocoooc',true);
    cabinet(.4,3.1,44.7,48.8,2);riser(2.6,48.85,53.86);
    vent(-14.4,-11.4,46.1,48.2);vent(10.6,14.2,49.9,52.2);
  }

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
      if(z===30&&a>=-12&&b<=6&&(j===2||j===3)){
        if(a===-12&&j===2)serviceBays();
        // Keep wear offsets and plate choices identical outside the bays.
        seed+=(i+j)%2 ? 2 : 1;
        continue;
      }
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
  // Last, so every vertex and wear offset above keeps its place.
  yield;yield* plant();
  yield;const geo=new T.BufferGeometry();
  for(const [key,a,size] of [['position',xyz,3],['normal',normal,3],['uv',uv,2],['color',rgb,3]])
    geo.setAttribute(key,new T.Float32BufferAttribute(a,size));
  geo.computeBoundingBox();geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,new T.MeshPhongMaterial({map:(yield* wear()),vertexColors:true,shininess:22,specular:0x2b3238}));
  mesh.name='Filter Works · jump room wall lining';
  mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
  parent.add(mesh);return mesh;
}
