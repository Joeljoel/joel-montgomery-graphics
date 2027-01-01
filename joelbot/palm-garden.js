import {cliffGarden} from './cliff-garden.js?v=0.1731.0-dev';
import {indexStaticStone} from './exact-static-index.js?v=0.1731.0-dev';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';
// Local Palm River scenery. Sweep each rock face as one sectioned surface.
// Coordinates are local to the park; the ledges have no collision of their own.
import {palmBank,wallLedges,wallRecess} from './palm-bank.js?v=0.809.0-dev';
import {palmShoulder,shoulderRecess} from './palm-shoulder.js?v=0.951.0-palmterrace';
import {staffRock} from './staff-rock.js?v=0.909.0-staffrock1';
import * as T from './vendor/three.module.min.js';

import {parkAsset} from './park-assets.js?v=0.1731.0-dev';

// Synchronous callers retain the same ordered result. The async park builder
// can resume each bounded section without publishing an incomplete park.
export function palmGarden(...args){const build=palmGardenBuild(...args);for(;;){const next=build.next();if(next.done)return next.value}}
export function* palmGardenBuild(root,tufts=[],gate=null){
  const plants=cliffGarden(root,gate?.ordinaryPrefix);
  let seed=7831;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const positions=[],colors=[],isRock=[],paint=new T.Color(),v=T.Vector3;
  let mineral=0;
  const worn=[]; // [first vertex, smooth normals] of the fitted ledges in the open batch
  let staffFace=null; // the bay-side sheet: its section and its span in the open batch
  function tri(a,b,c,color,light=1){
    paint.setHex(color).multiplyScalar(light);
    for(const p of [a,b,c]){
      positions.push(p.x,p.y,p.z);
      colors.push(paint.r,paint.g,paint.b);isRock.push(mineral);
    }
  }
  function quad(a,b,c,d,col,k=1){tri(a,b,c,col,k);tri(a,c,d,col,k)}
  const greens=[0x15643d,0x337c36,0x6ba731,0x9dc934,0x258953,0x4c9728];
  // Broad blades curl over the ledge. Keep the distant trailing leaves cheap.
  function leaf(o,a,r,rise,fall,w,c){
    const dx=Math.cos(a),dz=Math.sin(a),bend=w*.65*Math.sin(a*5+o.x);
    const n=w<.21?3:5;
    let left=o,right=o;
    for(let i=1;i<=n;i++){
      const t=i/n,half=w*1.19*Math.pow(Math.sin(Math.PI*t),.54);
      const point=side=>{
        const q=bend*t*t+side*half;
        return new v(o.x+r*t*dx-q*dz,o.y+fall*t+(rise-.5*fall)*4*t*(1-t)+side*half*(t-.4)*.6,
          o.z+r*t*dz+q*dx);
      };
      const l=point(-1),b=point(1),tone=.79+.26*t;
      if(i>1)tri(left,right,l,c,tone);
      if(i<n)tri(l,right,b,c,tone);
      left=l;right=b;
    }
  }
  function bush(o,s,flowers){
    // The last two Palm slide hoops roll the low lip towards the meadow.
    // Shorten just the crowns under that lip, keeping the same seed and roots.
    if(o.y>12&&o.y<12.2&&o.z>15&&o.x>-123&&o.x<-113){
      const edge=Math.max(0,Math.abs(o.x+118)-3.3);
      s=Math.min(s,.38+.57*edge);
    }
    for(let j=0;j<11;j++){
      const r=s*(.6+rand()*.64),high=j>=7;
      leaf(o,j*2.4+rand()*.55,high?r*.62:r,r*(high?.66:.36),r*(high?.95:rand()*.4-.3),r*.22,greens[(j+Math.floor(rand()*3))%6]);
    }
    if(flowers){
      const p=o.clone();p.y+=.81*s;
      for(let j=0;j<5;j++)leaf(p,j*1.257,.42*s,.14*s,.18*s,.16*s,j%2?0xff5342:0xff9135);
    }
  }
  function lay(bank){
    const normals=[],from=positions.length/3;
    for(const [a,b,c,r,g,k,...n] of bank.triangles){
      positions.push(a,b,c);colors.push(r,g,k);isRock.push(ROCK.natural);normals.push(...n);
    }
    worn.push([from,normals]);
    return bank;
  }
  // A few weathered projections break long strata and wrap exposed corners.
  function spur(x,y,z,rx,ry,rz){
    const bank=palmBank(x,y,z,rx,ry,rz);
    if(bank){
      // Spend the old lump's 89 draws so every later rock and plant is unchanged.
      for(let i=0;i<89;i++)rand();
      return lay(bank);
    }
    mineral=ROCK.natural;let prev;
    const phase=rand()*5;
    for(const [h,r,c] of [[-1,.26,0x975332],[-.66,.84,0xbb7448],[.22,1,0xd68c52],[.7,.86,0xe2a365],[.96,.58,0xf1b878],[1,0,0xf5c888]]){
      const row=[];
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+phase+.13*h,k=r*(.86+.2*rand());
        row.push(new v(x+rx*(k*Math.cos(a)+h*.08),y+ry*(h+k*.18*Math.sin(a+phase)),z+rz*k*Math.sin(a)));
      }
      if(prev)for(let i=0;i<8;i++){
        const j=(i+1)%8;
        quad(prev[j],prev[i],row[i],row[j],c,.95+rand()*.09);
      }
      prev=row;
    }
    mineral=0;
  }
  // Food Court, between the picnic umbrella and the gate. Carry the rounded
  // beds of the east wall past z=-30, widening towards the planted return.
  // [north Z, south Z, bed, lip, reach, change in reach] in metres.
  // A null lip follows the planted crown. Two slanted beds carry the
  // existing pairs of low and high plants without moving their roots.
  function* courtLedges(crown){
    const beds=[
      [-30.56,-23.3,7.87,9.62,.14],[-23.3,-15.2,7.87,9.38,.11],[-15.2,-8,7.87,9.58,.13],
      [-30.41,-26.7,9.48,10.79,.24],[-26.7,-23.3,9.48,10.82,.35],
      [-23.3,-15.2,9.38,10.82,.41,-.14],[-30.85,-26.7,10.79,12.92,.32],
      [-26.7,-19.7,10.82,12.92,.43],[-19.7,-15.2,10.82,12.12,.33],[-15.2,-8,9.58,12.12,.29],
      [-19.7,-8,12.12,13.63,.18],
      [-30.82,-24.6,12.92,14.8,.42],[-24.6,-19.7,12.92,13.63,.29],
      [-21.8,-12.1,13.63,16.1,.4],[-30.2,-21.8,14.8,16.9,.43,.25],
      [-24.6,-21.8,13.63,14.8,.38],[-12.1,-8,13.63,16.1,.27],
      [-21.8,-8,16.1,18.3,.39],[-30.81,-21.8,16.9,18.3,.31],
      [-30.3,-17.2,18.3,null,.47],[-17.2,-8,18.3,null,.43]
    ];
    const pigment=[0xc48d66,0xbd865f,0xcb956d,0xc08a65,0xc79069,0xb98260];
    // Height, projection, normal slope and light from undercut to rolled lip.
    const section=[[0,0,-3,.28],[.17,.84,-.83,.56],[.47,1,0,1.02],[.85,.9,.32,1.21],[1,0,2,.88]];
    const rise=(z,y)=>.21*Math.sin(.64*z+.52*y)+.1*Math.sin(1.12*z-.56*y);
    const {lerp,smoothstep}=T.MathUtils;
    function crownAt(z){
      const j=Math.max(1,crown.findIndex(p=>p.z>=z)),a=crown[j-1],b=crown[j];
      return lerp(a.y,b.y,(z-a.z)/(b.z-a.z))+.6;
    }
    const normals=[];
    worn.push([positions.length/3,normals]);
    for(const [i,[a,b,lo,hi,d,turn=0]] of beds.entries()){
      yield;
      const phase=i*2.39,span=b-a,tint=paint.setHex(pigment[i%pigment.length]);
      const across=span<4?[-1,-.83,0,.83,1]:[-1,-.87,-.48,0,.48,.87,1],m=across.length;
      const grid=[];
      for(const [t,f,slope,k] of section)for(const u of across){
        const side=Math.abs(u)**6;
        const z=Math.min(-8,(a+b)/2+u*(span/2+.22)+.22*(t-.5)*Math.sin(phase)-u*(1-f)*.1);
        // Increase the overlap where the ends turn into the perimeter.
        const lap=.13+.14*smoothstep(-z,28,30),tuck=smoothstep(-z,30.04,31.02);
        const low=lo<8?lo:lo+rise(z,lo)-lap+side*.08;
        const top=hi===null?crownAt(z):hi+rise(z,hi)+lap-side*.1;
        // Keep the first roll above head height. At the paving the toe
        // stands at most 12 cm off the unchanged x=-49.8 backing.
        const y=Math.max(lo>8&&t===.17?9.55:0,lerp(low,top,t));
        const reach=(d+turn*u)*(1+.08*Math.sin(phase+u*3+t)+.085*u);
        const limit=.12+.44*smoothstep(y,9.55,9.96);
        const w=lerp(-.035,Math.min(reach,limit),(1-Math.abs(u)**14)*f);
        const n=new v(-1,slope+.09*Math.sin(phase+u*5),.94*side*Math.sign(u)-tuck).normalize();
        grid.push({x:-49.8-lerp(w,-.18,tuck),y,z,n,light:k*(1-.5*side)});
      }
      function put(j){
        const {x,y,z,n,light}=grid[j];
        positions.push(x,y,z);colors.push(tint.r*light,tint.g*light,tint.b*light);
        isRock.push(ROCK.natural);normals.push(n.x,n.y,n.z);
      }
      for(let j=0;j<grid.length-m;j++)if(j%m!==m-1){
        put(j);put(j+1);put(j+m);put(j+m);put(j+1);put(j+m+1);
      }
    }
  }
  function* cliff(x,z,X,Z,base,top,depth,beds,green=1,permanent=true,recess=null){
    const len=Math.hypot(X-x,Z-z),u=(X-x)/len,w=(Z-z)/len,phase=rand()*7;
    const point=(t,y,d)=>new v(x+u*t-w*d,y,z+w*t+u*d);
    const run=Math.ceil(len/1.04),rows=[];
    // Each bedding plane is shared with its neighbours. Recess the joint,
    // then roll the next shelf forward. No vertical masonry courses.
    for(let i=0;i<=run;i++){yield;
      const t=len*(i===0||i===run?i:i+rand()*.5-.25)/run;
      const col=[],wave=Math.sin(t*.68+phase),lip=.22*wave+.1*Math.cos(t*1.57);
      let low=base;
      col.push(point(t,base,-.08));
      for(let j=0;j<beds;j++){
        const last=j===beds-1;
        const y=last?top+.19+lip*.62:base+(top-base)*(j+1+.21*Math.sin(j*4+phase+t*.5)+.17*wave)/beds;
        const h=y-low,reach=depth*(.71+lip+.25*Math.sin(j*2.4+t*.86)+rand()*.21);
        const edge=Math.min(1,t*.9,(len-t)*.9);
        // Clear the return conveyor pier near the western wall.
        const pier=x===-150&&X===-150?Math.min(1,.1+Math.abs(z-t+14)*.55):1;
        const out=Math.max(.08,reach)*(.53+.47*edge)*pier;
        col.push(point(t,low+h*.18,out*.92),point(t,low+h*(.56+.22*rand()),out),
          point(t,y-h*.07,out*.78),point(t,y,last?-.18:out*.32));
        low=y;
      }
      rows.push(col);
    }
    mineral=base<8?ROCK.wet:ROCK.natural;
    const stone=[0xbd7148,0xd78b55,0xe7a569,0xf1b778];
    // Plants keep the original section for their roots.
    const staff=x===-88&&z===-7&&X===-83,rockFrom=positions.length;
    const face=recess?rows.map(col=>col.map(p=>recess(p.clone()))):rows;
    // Replace five bands and their end caps with 21 ledges (960 triangles
    // either way). Keep consuming the tint sequence for later planting.
    const first=x===-49.8&&X===x&&z===-30&&Z===-8&&beds===6?5*4:0;
    if(first)yield* courtLedges(rows.map(col=>col[first]));
    for(let i=1;i<=run;i++){yield;
      const a=face[i-1],b=face[i];
      for(let j=0;j<a.length-1;j++){
        const layer=Math.floor(j/4),band=j%4;
        const k=(.95+.06*Math.sin(phase+layer*2+i*.66)+rand()*.055);
        if(j<first)continue;
        quad(a[j],b[j],b[j+1],a[j+1],stone[band],recess?.dim?k*recess.dim(b[j]):k);
      }
    }
    const capFace=recess?.dim?face:rows;
    for(const col of [capFace[0],capFace[run]]){
      const rear=col===capFace[0]?0:len;
      for(let j=first+1;j<col.length;j++)quad(col[j-1],col[j],point(rear,col[j].y,-.13),point(rear,col[j-1].y,-.13),0xc47d51);
    }
    mineral=0;
    if(staff)staffFace={rows,from:rockFrom,to:positions.length};
    const beforePlants=positions.length,normal=Math.atan2(-w,u);
    // The east cheek is recessed after tessellation. Its roots use the same
    // section as the cut rock, never the old position inside the slide.
    const cheek=x===-88&&(z===-18||z===-7)||x===-83&&z===-7&&X===-83&&Z===-18;
    const plantPoint=p=>cheek&&gate?.relief?new v(p.x,p.y,cutZ(p)):p;
    let section=1;
    function rootAt(t){
      while(section<run&&rows[section][0].distanceTo(rows[0][0])<t)section++;
      const a=rows[section-1],b=rows[section];
      const f=(t-a[0].distanceTo(rows[0][0]))/a[0].distanceTo(b[0]);
      const lip=col=>col.at(-1).clone().lerp(col.at(-2),.53);
      return lip(a).lerp(lip(b),f);
    }
    function spill(t,y,reach,count){
      const off=rand()*6;
      for(let j=0;j<count;j++){
        const a=off+j*.57,s=(1-j/count*.65)*(.85+rand()*.32);
        const p=point(t+.17*Math.sin(a),y-j*.195,reach+.09*Math.cos(a));
        leaf(p,Math.atan2(u,-w)+(j%2?1:-1)*(1+rand()*.62),.46*s,.06,-.48*s,.21*s,greens[2+Math.floor(rand()*4)]);
      }
    }
    for(let t=.4;t<len;t+=.56+rand()*.54){yield;
      const s=green*(.87+rand()*.83),pos=point(t,top+.11,depth*.18);
      const flower=rand()<.46;
      bush(pos,s,flower);
      let drop=0;
      if(rand()<.83){
        const count=6+Math.floor(rand()*Math.min(16,(top-base)*2.6));
        drop=count*.195;
        for(let j=-1;j<=1;j++)spill(t+.28*j,top+.19,depth*.78+.1,count-Math.abs(j)*3);
      }
      if(permanent)plants.bank(plantPoint(rootAt(t)),normal,s,depth,flower,drop,false);
    }
    // Plant a few deep pockets on the intermediate shelves.
    if(top-base>5&&len>4)for(let i=2;i<run;i+=3+Math.floor(rand()*4)){
      const j=1+Math.floor(rand()*(beds-1)),p=rows[i][4*j-1];
      if(p.y<6||p.x>-93&&p.x< -88&&p.y<18||p.x>-122&&p.x< -116&&p.y<16.8)continue;
      const size=green*(.55+rand()*.53);
      bush(p,size,true);
      if(permanent)plants.bank(plantPoint(p),normal,size,.22,true,1.2,true);
      spill(len*i/run,p.y,depth*.9,6);
    }
    if(permanent)plants.hide(beforePlants,positions.length);
  }
  // Cull the rear meadow separately from the entrance.
  function* finish(){
    yield;const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    yield;geo.computeVertexNormals();
    for(const [from,normals] of worn.splice(0))geo.attributes.normal.array.set(normals,from*3);
    const mesh=new T.Mesh(geo,material);
    mesh.receiveShadow=true;root.add(mesh);const pendingReplacement=plants.finish(mesh);
    yield;stoneSkin(mesh,isRock,'Palm planted cliffs and garden retaining ledges',undefined,.70,true);
    yield;if(!pendingReplacement&&[65892,44982,14988].includes(geo.attributes.position.count))indexStaticStone(mesh);
    positions.length=colors.length=isRock.length=0;return mesh;
  }
  const material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:3});
  // Guest side of the divider and the two meadow returns behind the tower.
  yield* cliff(-150,-21,-130.2,-21,11.96,18,1.28,3,1,true,wallRecess);
  yield;lay(wallLedges());
  yield* cliff(-150,-6,-150,-21,11.96,18,1.12,3);
  yield* finish();
  yield* cliff(-130,-13.36,-111,-13.36,11.97,19,.79,3);
  // The near bank panels (raft-panels.js) stand in front of this sheet. It stays as their planting bed.
  const sheet=positions.length;
  yield* cliff(-130,-13.6,-130,-21,11.98,18,.82,3);
  for(let i=sheet;i<positions.length;i+=3)if(isRock[i/3])positions[i]=Math.min(positions[i],-130.24);
  // The gate shoulder's ledges (staff-gate-rock.js) replace the next two sheets and two of the lumps
  // below. Their rock folds into the core, and their planting stays rooted where it was.
  const fold=(from,to,axis,limit,all)=>{
    for(let i=from;i<to;i+=3)if(all||isRock[i/3])positions[i+axis]=axis?Math.min(positions[i+axis],limit):Math.max(positions[i+axis],limit);
  };
  const gateBack=positions.length;
  yield* cliff(-111.24,-13.6,-111.24,-6.22,12,19,.48,3,.79);
  fold(gateBack,positions.length,0,-111.35);
  const gateFront=positions.length;
  yield* cliff(-111,-6,-108,-6,8,19,.64,4,.9);
  fold(gateFront,positions.length,2,-6.45);
  // Meadow lip, viewed from the plaza and the public stair.
  // Tuck the last cross-section and its flat cap into the stair return.
  // Keep the original section for the trailing plants and ground below.
  const stairEnd=positions.length;
  yield* cliff(-110,17,-110,5,-8,12,1.24,6,1.14);
  for(let i=stairEnd;i<positions.length;i+=3){
    if(!isRock[i/3]||positions[i+2]!==5)continue;
    const rise=Math.min(1,Math.max(0,(positions[i+1]-7)/.85));
    positions[i+2]+=.56*rise;
    positions[i]-=.16*rise;
    positions[i+1]-=.38*Math.max(0,positions[i+1]-11.2);
  }
  yield* cliff(-137,17,-110,17,-8,12,1.42,6,1.1);
  // Service recess. Keep the front clear below the teal fascia.
  yield* cliff(-99,-18,-88,-18,13.89,22.5,.65,3,1.14);
  yield* cliff(-99,-6,-99,-18,13.94,20,.57,3,.88);
  function cutZ(p){
    const section=gate.relief;
    const i=section.findIndex(row=>row[0]>=p.y),[y,r]=section[i<0?section.length-1:i];
    const [lo,k]=section[Math.max(0,i-1)];
    const cut=i<=0?r:k+(r-k)*(p.y-lo)/(y-lo);
    return p.z-cut*T.MathUtils.clamp((p.z+12)/4,0,1);
  }
  const cheekStart=positions.length;
  yield* cliff(-88,-18,-88,-7,13.94,20,.61,3,.9);
  yield* cliff(-88,-7,-83,-7,8,20,.85,4,1.03);
  // Cut the skin, both end returns and hanging foliage as a unit.
  // Split broad faces at the section changes so long edges cannot chord
  // across the throat. Leave the random sequence for every other bed intact.
  yield;if(gate?.relief){
    const section=gate.relief,src=positions.splice(cheekStart),rgb=colors.splice(cheekStart);
    const remap=plants.cut(cheekStart),{from:rockFrom,to:rockTo}=staffFace;
    function emit(p){positions.push(p.x,p.y,cutZ(p))}
    for(let i=0;i<src.length;i+=9){
      remap(cheekStart+i,positions.length);
      if(cheekStart+i===rockFrom)staffFace.from=positions.length;
      if(cheekStart+i===rockTo)staffFace.to=positions.length;
      const points=[0,3,6].map(j=>new v().fromArray(src,i+j));
      const polygon=ps=>{
        for(let j=2;j<ps.length;j++)for(const p of [ps[0],ps[j-1],ps[j]]){
          emit(p);colors.push(rgb[i],rgb[i+1],rgb[i+2]);
        }
      };
      let rest=points;
      for(const [y] of section){
        if(!rest.some(p=>p.y<y)||!rest.some(p=>p.y>y))continue;
        const lower=[],upper=[];
        for(let j=0;j<rest.length;j++){
          const a=rest[j],b=rest[(j+1)%rest.length];
          if(a.y<=y)lower.push(a);
          if(a.y>=y)upper.push(a);
          if((a.y-y)*(b.y-y)<0){
            const seam=a.clone().lerp(b,(y-a.y)/(b.y-a.y));
            lower.push(seam);upper.push(seam);
          }
        }
        polygon(lower);rest=upper;
      }
      polygon(rest);
    }
    remap(cheekStart+src.length,positions.length);
  }
  // Form the bay-side rock inside the same batch. It takes over the vertices of
  // the old sheet and its lump, and adds the rest at the end, so every other span stays put.
  let staffLump=null;
  function formStaffRock(){
    const rock=staffRock(staffFace.rows,gate?.relief?cutZ:p=>p.z);
    while(isRock.length<positions.length/3)isRock.push(0);
    let used=0;
    for(const [from,to] of [[staffFace.from,staffFace.to],staffLump,[positions.length,Infinity]]){
      const n=Math.min(to-from,rock.position.length-used);
      for(let i=0;i<n;i++){
        positions[from+i]=rock.position[used+i];colors[from+i]=rock.color[used+i];
        if(i%3===0)isRock[(from+i)/3]=ROCK.natural;
      }
      worn.push([from/3,rock.normal.slice(used,used+n)]);used+=n;
    }
  }
  // Keep the thin crown beneath the belt and concentrate volume on the
  // lower shelves. Coordinates here are decorative, never added to terrain.
  for(const [x,y,z,rx,ry,rz] of [
    [-110,8.55,16.95,1.65,3.12,1.62],[-110,3.32,16.88,1.84,3.64,1.75],
    [-110.1,9.38,9.4,1.29,1.73,3.18],[-114.9,8.5,17,3.7,1.95,1.47],
    [-110.14,14.13,-5.98,.94,1.72,.75],[-109.84,17.35,-6,1.16,1.49,.86],
    [-126,13.31,-13.04,3.4,1.62,1],[-114,14,-13.28,2.35,1.96,.87],
    [-145,13.22,-20.95,4.4,1.88,1.82],[-134.6,15.24,-20.94,2.87,1.83,1.16],
    [-149.89,14.62,-20.8,2.22,2.63,2.52],[-149.9,13.18,-9.31,1.08,1.62,2.7],
    [-96.2,17.78,-17.91,2.68,1.19,.89],[-84.67,12.36,-6.98,1.81,1.62,1.05]
  ]){
    yield;const lump=positions.length,bank=spur(x,y,z,rx,ry,rz);
    // Two lumps back onto the raft crossing's near bank panels. Their beds keep clear of the far side.
    const backed=z===-13.04||z===-13.28;
    const seat=p=>{const q=bank?bank.seat(p):p;if(backed)q.z=Math.max(q.z,-12.55);return q};
    if(x===-84.67)staffLump=[lump,positions.length];
    if(z===-5.98||z===-6)fold(lump,positions.length,2,-6.45,true);
    const o=seat(new v(x,y+ry*.87,z));
    const from=positions.length;
    bush(o,1.3,true);plants.bed(o,1.28,true);
    for(let j=0;j<3;j++){
      const a=rand()*6.28;
      const q=seat(new v(x+rx*.48*Math.cos(a),y+ry*.79,z+rz*.5*Math.sin(a))),s=.81+rand()*.54;
      bush(q,s,j===1);
      plants.bed(q,s,j===1);
    }
    plants.hide(from,positions.length);
  }
  // Preserve the procedural beds for slow or missing kit loads. Keep
  // the generator's random consumption and the adjacent relief intact.
  const nursery=gate?.nursery,oldPos=[],oldCol=[];
  function gardenBed(o,s,flowers){
    bush(o,s,flowers);
    nursery?.meadow(o.x,o.y,o.z,s,flowers);
  }
  function retain(from){
    if(!nursery)return;
    const prior=oldPos.length;
    oldPos.push(...positions.splice(from));
    oldCol.push(...colors.splice(from));
    isRock.length-=(oldPos.length-prior)/3;
  }
  const strip=positions.length;
  yield;for(let i=0;i<18;i++){
    const x=-149+i*1.04;
    gardenBed(new v(x,12.07,-19.65+rand()*.6),1.2+rand()*.96,i%3===0);
  }
  for(let i=0;i<9;i++)gardenBed(new v(-148.48,12.14,-18+i*1.29),1.48+rand()*.5,i%2===0);
  for(let i=0;i<8;i++)gardenBed(new v(-114-i*1.8,12.14,-10.18+rand()),1.43+rand()*.73,i%3===0);
  retain(strip);
  yield;for(const [x,y,z,r,k,trail=0] of tufts){
    yield;if(!trail&&x<=-110&&y>=12){
      const start=positions.length;
      gardenBed(new v(x,y,z),r,k%3===0);
      retain(start);
      continue;
    }
    const from=positions.length;
    bush(new v(x,y,z),r,k%3===0);
    const pos=new v(x,y-.08,z);
    if(trail)plants.bank(pos,0,r,.28,k%3===0,trail*.21,true);
    else plants.bed(pos,r,k%3===0);
    for(let j=0;j<trail;j++)leaf(new v(x,y-.21*j,z),j%2?.44:2.72,.32,.02,-.39,.2,greens[2+j%2]);
    plants.hide(from,positions.length);
  }

  // Only the small island inside the guest path gets this leaning date palm.
  function pathPalm(){
    const stem=t=>new v(-120+.65*t*t,12+5.05*t,-4.6-.38*Math.sin(t*Math.PI*.72));
    let prev;
    for(let i=0;i<=16;i++){
      const t=i/16,base=stem(t);
      for(const k of [1,.86]){
        const ring=[];
        for(let j=0;j<9;j++){
          const a=j*2*Math.PI/9,r=(.36-.16*t+.12*t**12)*k;
          ring.push(new v(base.x+Math.cos(a)*r,base.y+(1-k)*.46,base.z+Math.sin(a)*r));
        }
        if(prev)for(let j=0;j<9;j++){
          const h=(j+1)%9;
          quad(prev[j],prev[h],ring[h],ring[j],k===1?0xaf7140:0x815332,.95+.05*Math.sin(i*3));
        }
        prev=ring;
      }
    }
    const crown=stem(1);
    for(let i=0;i<17;i++){
      const a=i*2.4,tier=Math.floor(i/6),dx=Math.cos(a),dz=Math.sin(a);
      const length=3.38-.46*tier+rand()*.54,drop=-1.52+tier*1.12+rand()*.52;
      const col=[0x167347,0x399630,0x88bf2a][tier];
      function frond(t,side){
        const w=.54*Math.sin(Math.PI*t)**.68*side;
        return new v(crown.x+t*length*dx-w*dz,crown.y+t*drop+3.9*t*(1-t)-Math.abs(w)*.64,
          crown.z+t*length*dz+w*dx);
      }
      for(let j=0;j<14;j++){
        const t=j/14,u=(j+1)/14;
        for(const side of [-1,1]){
          // Sweep the outer edges forward, tapering the offset back to zero at the tip.
          const sweep=q=>q+.12*Math.sin(Math.PI*q);
          const gap=j>2&&j<13?.012:0;
          quad(frond(t,0),frond(u,0),frond(sweep(u),side),
            frond(sweep(t+gap),side),col,(side<0?.85:1.09)*(.81+.31*t));
        }
      }
    }
  }
  const date=positions.length;
  yield;pathPalm();
  retain(date);
  if(nursery){
    nursery.datePalm();
    const leaves=new T.BufferGeometry();
    leaves.setAttribute('position',new T.Float32BufferAttribute(oldPos,3));
    leaves.setAttribute('color',new T.Float32BufferAttribute(oldCol,3));
    leaves.computeVertexNormals();
    const spare=new T.Mesh(leaves,material);
    spare.receiveShadow=true;
    root.add(spare);
    nursery.retire(spare);
  }
  yield;formStaffRock();
  yield* finish();
  // Preserve the planted face behind the shops and finish the newly
  // exposed returns. The intake panel grid on the puzzle side stays intact.
  if(gate){
    yield* cliff(-49,-8.05,-49,-30,8,24,.8,6,.9);
    yield* cliff(-49.8,-30,-49.8,-8,8,24,.48,6,.87);
    yield* cliff(-49.8,-8,-49,-8,8,24,.35,6,.75);
    yield* cliff(-49,-30,-49.8,-30,8,24,.35,6,.75);
    yield* cliff(-94,-20,-94,-45,8,22.5,.55,6,.86,true,shoulderRecess.west);
    // Its far end used to break through the raft landing's wall as a thin post.
    const end=positions.length;
    yield* cliff(-94,-45,-97,-45,8,22.5,.45,6,.8);
    for(let i=end;i<positions.length;i+=3)if(isRock[i/3])positions[i]=Math.max(positions[i],-96.55);
    yield* cliff(-83,-20,-94,-20,8,22.5,.5,6,.9,true,shoulderRecess.north);
    yield* cliff(-83,-18,-83,-20,8,22.5,.44,6,.9,true,shoulderRecess.east);
    // The later east shoulder return was authored after the original
    // nook cut, leaving its flat end cap inside the teal flume. Apply the
    // same existing height profile to this one return, including its cap
    // and fallback foliage. Split at each profile breakpoint; preserve
    // original tint/material mask and the preceding authored batches.
    const cheekReturn=positions.length;
    yield* cliff(-83,-7,-83,-18,8,20,.46,5,.85,true,shoulderRecess.east);
    yield;if(gate?.relief){
      const src=positions.splice(cheekReturn),rgb=colors.splice(cheekReturn),
        masks=isRock.splice(cheekReturn/3),remap=plants.cut(cheekReturn);
      const emit=(p,col,mask)=>{positions.push(p.x,p.y,cutZ(p));colors.push(...col);isRock.push(mask)};
      for(let i=0;i<src.length;i+=9){
        remap(cheekReturn+i,positions.length);
        const points=[0,3,6].map(j=>new v().fromArray(src,i+j));
        const col=rgb.slice(i,i+3),mask=masks[i/3];
        const polygon=ps=>{for(let j=2;j<ps.length;j++)for(const p of [ps[0],ps[j-1],ps[j]])emit(p,col,mask)};
        let rest=points;
        for(const [y] of gate.relief){
          if(!rest.some(p=>p.y<y)||!rest.some(p=>p.y>y))continue;
          const lower=[],upper=[];
          for(let j=0;j<rest.length;j++){
            const a=rest[j],b=rest[(j+1)%rest.length];
            if(a.y<=y)lower.push(a);if(a.y>=y)upper.push(a);
            if((a.y-y)*(b.y-y)<0){const seam=a.clone().lerp(b,(y-a.y)/(b.y-a.y));lower.push(seam);upper.push(seam)}
          }
          polygon(lower);rest=upper;
        }
        polygon(rest);
      }
      remap(cheekReturn+src.length,positions.length);
    }
    yield;lay(palmShoulder());
    yield* finish();
    // Separate the old jamb from the hill so the imported return can replace it.
    for(const [a,b,top] of gate.jamb)yield* cliff(a[0],a[1],b[0],b[1],8,top,.62,4,.95,false);
    const oldReturn=yield* finish();
    parkAsset('PalmReturn',legacy=>{
      parkAsset('SwimReturn',asset=>{
        const rock=asset.getObjectByName('SwimReturn');
        if(!rock?.geometry?.attributes.color||!rock.geometry.attributes.normal||
           !asset.getObjectByName('Joinery')||!asset.getObjectByName('Leaves'))return;
        stoneSkin(rock,ROCK.natural,'Swim Supplies fitted arch return',undefined,0,true);
        root.add(asset);
        legacy.removeFromParent();gate.shopLiner.visible=false;
      },'join-a');
      const model=legacy;
      model.position.set(-46.7,8,-5.92);model.rotation.y=Math.PI/2;
      // Local bedding projection wraps onto the side return. Leave the shared
      // foliage material and original vertex-painted fallback intact.
      const stone=model.children.find(m=>m.isMesh&&m.name.includes('Honey'));
      if(stone){
        const loader=new T.TextureLoader();
        Promise.all(['HoneyWash','HoneyGrain','HoneyRelief'].map(name=>
          loader.loadAsync(new URL('./assets/'+name+'.png?v=0.278.0-dev',import.meta.url).href)
        )).then(([map,roughnessMap,normalMap])=>{
          for(const t of [map,roughnessMap,normalMap])t.wrapS=t.wrapT=T.RepeatWrapping;
          const pos=stone.geometry.attributes.position;
          const uv=new T.BufferAttribute(new Float32Array(pos.count*2),2);
          for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)+.38*pos.getZ(i))/4.8,pos.getY(i)/4.8);
          stone.geometry.setAttribute('uv',uv);
          stone.material=stone.material.clone();
          stone.material.setValues({map,normalMap,roughnessMap,roughness:1});
          stoneSkin(stone,ROCK.cut,'Palm entrance · honey sandstone return',undefined,.35);
        }).catch(error=>console.warn('Keeping painted sandstone',error));
      }
      root.add(model);gate.fallback.removeFromParent();oldReturn.removeFromParent();oldReturn.geometry.dispose();
    });
    // Planted sandstone footings under each edge post of the gateway beam.
    for(const [x,z] of gate.piers){yield;
      spur(x,8.55,z,1.15,.95,.95);
      bush(new v(x,9.3,z),1.1,true);
      for(let j=0;j<3;j++)bush(new v(x+(rand()-.5)*1.3,8.7,z+(rand()-.5)*1.2),.75+rand()*.4,j===1);
    }
    const piers=yield* finish();
    if(gate.piersGroup)gate.piersGroup.add(piers);
  }
  return plants.install();
}
