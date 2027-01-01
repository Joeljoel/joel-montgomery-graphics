import * as T from './vendor/three.module.min.js';
import {batch,finishes,tau,ink,teal,light,brass,ivory,oxide,iron,black} from './sun-fabrication.js?v=0.1731.0-dev';

const at=(a,r,z)=>[r*Math.sin(a),-r*Math.cos(a),z];
function boltCircle(b,x,y,z,r,n,size,c=light){
  for(let i=0;i<n;i++){
    const [u,v]=at(i*tau/n,r,z);
    b.beam(c,[x+u,y+v,z-.04],[x+u,y+v,z+.055],size,0,6);
  }
}

function stand(W,floor){
  const b=batch(),{beam,plate,collar,line}=b,h=W.y;
  // Splayed tapered box legs, rounded shoulders, inset webs and edge returns.
  // The two shoe centres remain exactly on W.feet. The head clears the rotor.
  for(const s of [-1,1]){
    const X=s*7;
    plate(iron,X,floor+.38,-.08,1,.76,1,.08);
    plate(ink,X,floor+.79,-.08,1.04,.18,1.03,.05);
    plate(teal,X,floor+1.21,-.34,.72,.78,.79,.07);
    plate(brass,X,floor+1.55,-.52,.8,.13,.8);
    for(const dx of [-.42,.42])for(const dz of [-.415,.415])
      beam(light,[X+dx,floor+.79,dz-.08],[X+dx,floor+1,dz-.08],.081,0,6);
    const sections=[[7,1.2,.67,-.48],[7,1.65,.83,-.59],[6.68,2.7,.99,-.59],
      [4.32,7.55,.85,-.59],[2.04,12.32,1.02,-.59],[.8,14.65,1.46,-.59],[.15,15.63,1.3,-.59]];
    const edge=(i,k,z)=>{const [x,y,w,d]=sections[i];return [s*(x+k*w),floor+y,d+z]};
    const p=[],ix=[];
    for(let i=0;i<sections.length;i++){
      for(const [u,v] of [[-.48,.21],[-.38,.29],[.38,.29],[.48,.21],[.48,-.21],[.38,-.29],[-.38,-.29],[-.48,-.21]])
        p.push(...edge(i,u,v));
      if(i===0)continue;
      for(let j=0;j<8;j++){
        const a=(i-1)*8+j,d=(i-1)*8+(j+1)%8;
        ix.push(...(s>0?[a,d,d+8,a,d+8,a+8]:[a,a+8,d+8,a,d+8,d]));
      }
      if(i>=2){
        beam(ink,edge(i-1,0,.28),edge(i,0,.28),.38,.06);
        for(const side of [-.38,.38])beam(brass,edge(i-1,side,.26),edge(i,side,.26),.049,0,7);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
    b.add(g,teal,0,0,0);
    for(const i of [2,3,4]){
      const [x,y,z]=edge(i,0,0);
      plate(iron,x,y,z,sections[i][2]+.13,.24,.68,.034);
      for(const k of [-1,1])beam(light,[x+k*.29,y,z+.32],[x+k*.29,y,z+.425],.072,0,6);
    }
    beam(iron,[s*4.32,floor+7.55,-.62],[0,h-3.2,-.63],.139);
    beam(ink,[s*2.04,floor+12.32,-.57],[0,h-3.2,-.57],.17);
  }
  // Switchgear, protected vertical bus and the pinion motor saddle.
  plate(ink,0,floor+.7,-1.3,1.6,1.4,1.6,.1);
  plate(teal,0,floor+.76,-.495,1.32,1.04,.1,.045);
  for(let i=0;i<4;i++)plate(black,0,floor+.59+.13*i,-.435,.92,.052,.054);
  const Y=h-3.2;
  plate(iron,0,(floor+1.32+Y)/2,-1.3,.6,Y-floor-1.32,.39);
  for(const s of [-1,1])line(s>0?brass:teal,[[s*.18,floor+1.32,-1.06],[s*.18,16,-1.06],
    [s*.18,Y-.94,-1.06],[s*.18,Y-.63,-.89]],.1);
  for(let y=floor+2;y<Y-.6;y+=1.43)plate(light,0,y,-1.2,.73,.1,.54);
  plate(ink,0,Y,-.98,1.46,1.38,1.36,.18);
  collar(teal,0,Y,-.41,.65,.21,.35);
  collar(iron,0,h,-.64,1.26,.36,.69);
  collar(brass,0,h,-.295,1.04,.37,.17);
  // The rotating spokes sweep behind the gears. Carry the pinion on a
  // forward yoke off the fixed axle so its shaft never cuts a passing spoke.
  line(brass,[[0,Y,-1.46],[0,Y+1,-1.33],[0,h-.6,-1.11],[0,h,-.88]],.135);
  beam(iron,[0,h,-1.04],[0,h,1.09],.37,0,32);
  // Curved fork and bolted thrust cover. Both legs clear the rotating
  // tooth faces at z .755 and pick up the nose bearing on the drive.
  for(const side of [-1,1]){
    const path=[[.32,h-.36],[.68,h-1.08],[.73,h-1.8],[.46,Y+.45],[.14,Y+.12]];
    const points=path.map(([x,y])=>[side*x,y,1.035]);
    const rail=(c,pts,r,n)=>b.add(new T.TubeGeometry(
      new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),10,r,n),c,0,0,0);
    rail(ink,points,.147,8);
    rail(light,points.map(([x,y,z])=>[x,y,z+.116]),.041,5);
  }
  collar(brass,0,h,1.105,.57,.435,.11,false,28);
  boltCircle(b,0,h,1.16,.489,8,.052);

  collar(teal,0,Y,1.03,.295,.166,.32,false,18);
  b.turn(teal,0,h,0,[[0,.86],[.71,.86],[.71,1.04],[.61,1.105],[.39,1.105],[.36,1.19],[0,1.235]],36);
  return b;
}

// Equal circular pitch. The pinion sits below the bull gear and starts one
// half tooth out of phase. The machined lands have radial tip clearance.
function gear(b,n,r,z,c){
  b.turn(c,0,0,z,[[r-.39,-.115],[r-.102,-.115],[r-.102,.115],
    [r-.135,.134],[r-.39,.134],[r-.39,-.115]],n*2);
  for(let i=0;i<n;i++){
    const a=i*tau/n;
    b.beam(c,at(a,r-.16,z),at(a,r+.081,z),.14,.19);
  }
}

// A swaged radial member, with chamfered webs. Sections are given as
// radius, tangential offset, half breadth, half thickness and depth.
function forging(b,color,a,sections){
  const points=[],index=[];
  for(const [i,[r,dx,w,d,z]] of sections.entries()){
    const [x,y]=at(a,r,z);
    for(const [u,v] of [[-1,-.6],[-.75,-1],[.75,-1],[1,-.6],[1,.6],[.75,1],[-.75,1],[-1,.6]]){
      const t=dx+w*u;
      points.push(x+t*Math.cos(a),y+t*Math.sin(a),z+d*v);
    }
    if(i)for(let j=0;j<8;j++){
      const k=(i-1)*8+j,l=(i-1)*8+(j+1)%8;
      index.push(k,l,l+8,k,l+8,k+8);
    }
  }
  const n=points.length/3-8;
  for(let j=1;j<7;j++)index.push(0,j+1,j,n,n+j,n+j+1);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setIndex(index);g.computeVertexNormals();b.add(g,color,0,0,0);
}
function rotor(W){
  const b=batch(),{beam,collar,turn}=b,R=W.r,step=tau/W.cars;
  // Two flanged hoops enclose a triangulated lattice. The inner hoop
  // carries the tension rods, the outer hoop carries the journal blocks.
  turn(teal,0,0,0,[[R-.52,-.123],[R-.05,-.123],[R,-.05],[R,.245],
    [R-.065,.315],[R-.48,.315],[R-.54,.25],[R-.54,-.123],[R-.52,-.123]],120);
  turn(brass,0,0,0,[[R-.22,.297],[R-.055,.297],[R-.055,.35],[R-.22,.35]],120);
  turn(ivory,0,0,0,[[R-1.78,-.09],[R-1.47,-.09],[R-1.41,.2],
    [R-1.47,.277],[R-1.78,.277],[R-1.78,-.09]],120);
  turn(oxide,0,0,0,[[R-1.7,.263],[R-1.54,.263],[R-1.54,.305],[R-1.7,.305]],120);
  collar(teal,0,0,.065,4.64,4.14,.34,false,60);
  for(let i=0;i<W.cars;i++){
    const a=i*step,[x,y]=at(a,R,0);
    for(let j=0;j<4;j++){
      const f=a+j*step/4;
      for(const k of [0,1])beam(iron,at(f+k*step/4,R-.39,.088),at(f+step/8,R-1.52,.088),.148,.285);
      if(j)beam(ivory,at(f,R-.34,.297),at(f,R-.34,.378),.107,0,8);
    }
    // Load path from the hub drum through a cast sunray and a tension
    // pair to the next journal. Offset stays occupy separate depth planes.
    forging(b,oxide,a,[[1.92,0,.53,.21,.1],[2.5,0,.46,.17,.1],[3.9,0,.22,.14,.1],[4.4,0,.39,.14,.1]]);
    forging(b,brass,a,[[2.52,0,.145,.033,.27],[3.92,0,.068,.033,.24]]);
    forging(b,ink,a,[[4.02,0,.32,.2,.1],[4.4,0,.49,.2,.1],[4.83,0,.25,.18,.1]]);
    beam(brass,at(a,4.39,.274),at(a,4.39,.364),.223,0,12);
    beam(iron,at(a,4.39,.352),at(a,4.39,.421),.123,0,6);
    for(const side of [-1,1]){
      const z=.102+side*.121;
      const start=at(a,4.38,z),end=at(a+side*step*.49,R-1.55,z);
      const point=t=>start.map((v,k)=>v+(end[k]-v)*t);
      beam(ivory,start,end,.126,0,8);
      for(const [u,v] of [[0,.107],[.901,1]])beam(teal,point(u),point(v),.185,0,8);
      beam(brass,point(.097),point(.126),.204,0,8);
      beam(iron,at(a+side*.089,R-1.63,.09),at(a,R-.2,.09),.28,.31);
    }
    forging(b,teal,a+step/2,[[R-2.1,0,.18,.195,.105],[R-1.68,0,.5,.195,.105],[R-1.31,0,.36,.195,.105]]);
    beam(brass,at(a+step/2,R-1.66,.29),at(a+step/2,R-1.66,.38),.16,0,8);
    // Forked bearing block and axial pin inside the level gondola race.
    forging(b,oxide,a,[[R-1.8,0,.46,.19,.103],[R-1.48,0,.62,.19,.103],
      [R-.82,0,.32,.19,.103],[R-.19,0,.48,.19,.103]]);
    for(const s of [-1,1])beam(ivory,at(a+s*.024,R-1.57,.275),at(a+s*.024,R-1.57,.37),.098,0,6);
    turn(ink,x,y,.1,[[.17,-.225],[.408,-.225],[.449,-.176],[.449,.165],[.38,.225],[.17,.225]],16);
    turn(brass,x,y,.323,[[.315,-.025],[.315,.035],[.285,.057],[.17,.057]],16);
    beam(iron,[x,y,-.17],[x,y,.69],.176,0,12);
  }
  gear(b,48,2.4,.64,brass);
  turn(oxide,0,0,0,[[.41,-.16],[1.96,-.16],[2.12,-.06],[2.12,.56],
    [1.93,.59],[1.03,.65],[.7,.82],[.38,.85],[.38,-.16]],64);
  collar(ink,0,0,.6,1.78,1.43,.12,false,64);
  boltCircle(b,0,0,.67,1.61,16,.085,ivory);
  collar(brass,0,0,.72,1.08,.71,.22,false,48);
  return b;
}

// The bearing is directly behind the centre of the deck. The three open
// edges, the step-in height and the 5.4 x 4.8 swept footprint stay unchanged.

function patch(b,c,points,indices){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setIndex(indices);g.computeVertexNormals();b.add(g,c,0,0,0);
}

// Closed rounded contours. Vary the corner radius and centre as the skirt
// draws under the cabin. Separate strips keep the rolled edges crisp.
function hull(b,color){
  const levels=[
    [0,2.32,2.01,.44,0], [0,2.43,2.105,.46,0],
    [-.016,2.47,2.15,.47,0], [0,2.61,2.31,.52,0],
    [-.082,2.7,2.4,.58,0],[-.22,2.7,2.4,.58,0],
    [-.28,2.66,2.36,.56,0],[-.36,2.62,2.32,.58,0],
    [-.59,2.52,2.205,.69,0],[-.66,2.45,2.14,.72,0],
    [-.95,2.08,1.87,.86,-.04],[-1.06,1.82,1.56,.8,-.12],
    [-1.10,1.65,1.4,.76,-.13]
  ];
  const N=16;
  const outline=levels.map(([y,w,d,r,z])=>Array.from({length:N},(_,i)=>{
    const q=Math.floor(i/4),a=(q+(i%4)/3)*tau/4;
    return [(q===0||q===3?1:-1)*(w-r)+r*Math.cos(a),y,z+(q<2?1:-1)*(d-r)+r*Math.sin(a)];
  }));
  for(const [from,to,c] of [[0,1,light],[1,2,ink],[2,3,color],[3,5,color],[5,6,ink],
      [6,7,ivory],[7,8,color],[8,9,brass],[9,12,ink]]){
    const ix=[];
    for(let j=0;j<to-from;j++)for(let i=0;i<N;i++){
      const a=j*N+i,d=j*N+(i+1)%N;
      ix.push(a,d,a+N,d,d+N,a+N);
    }
    patch(b,c,outline.slice(from,to+1).flat(2),ix);
  }
  for(const [k,c] of [[0,0x35606a],[12,iron]]){
    const ix=[];
    for(let i=1;i<N-1;i++)ix.push(...(k?[0,i,i+1]:[0,i+1,i]));
    patch(b,c,outline[k].flat(),ix);
  }
}

// A continuous moulding turns up from the seat pan into a lumbar roll
// and a shallow headrest. Crosswise stations raise the side bolsters.
function seat(b,x){
  const stations=[-1,-.9,-.71,-.4,0,.4,.71,.9,1];
  const fold=[[.31,-2.21],[.31,-1.59],[.38,-1.435],[.49,-1.38],
    [.565,-1.44],[.55,-1.63],[.505,-1.84],[.58,-1.96],[.81,-1.925],
    [1.16,-2.025],[1.48,-2.065],[1.65,-2.04],[1.74,-2.125],
    [1.70,-2.23],[1.45,-2.275],[.85,-2.26],[.31,-2.21]];
  const profile=(u,k)=>{
    const [y,z]=fold[k],wing=Math.abs(u)**4,roll=Math.abs(u)**10;
    const upper=T.MathUtils.smoothstep(y,.67,1.74);
    return [x+.877*u*(1-.13*upper),y+.11*wing*(1-upper)-.23*upper*wing,
      z+.15*wing*upper-.05*roll];
  };
  for(const [lo,hi,c] of [[0,4,ink],[4,10,0x187782],[10,11,0x30979b],[11,13,ivory],[13,16,ink]]){
    const points=[],ix=[],stride=hi-lo+1;
    for(const [j,u] of stations.entries())for(let k=lo;k<=hi;k++){
      points.push(...profile(u,k));
      if(j&&k>lo){
        const a=j*stride+k-lo;
        ix.push(a-stride-1,a-1,a,a-stride-1,a,a-stride);
      }
    }
    patch(b,c,points,ix);
  }
  for(const u of [-1,1]){
    const points=fold.map((_,k)=>profile(u,k)).flat(),ix=[];
    // Triangulate the concave side as a seat pan and a separate back.
    for(const [from,to,pivot] of [[0,7,7],[7,15,15]]){
      for(let k=from;k<to-1;k++)ix.push(pivot,k,k+1);
    }
    ix.push(0,7,15);
    if(u===1)ix.reverse();
    patch(b,ink,points,ix);
  }
}

function cabin(color){
  const b=batch();
  hull(b,color);
  // A bowed enamel shroud ties both seats into the cast rear transom.
  // Its rolled cream lip curls around the cushions at either end.
  const sections=[[0,-2.38],[1,-2.49],[1,-2.285],[0,-2.235],[0,-2.38]];
  for(let j=0;j<4;j++){
    const points=[],ix=[];
    for(let i=0;i<=20;i++){
      const u=(i-10)/10,t=u*u,rise=1.89-.21*t-.79*t**5;
      for(const [v,z] of sections.slice(j,j+2))
        points.push(2.21*u*(1-.028*v),-.09+v*rise,z+.55*Math.max(0,(Math.abs(u)-.82)/.18)**2);
      if(i){const a=2*i;ix.push(a-2,a-1,a,a,a-1,a+1)}
    }
    patch(b,[color,ivory,color,ink][j],points,ix);
  }
  for(const sign of [-1,1]){
    const pts=sections.slice(0,4).flatMap(([v,z])=>[sign*2.21*(1-.028*v),-.09+.89*v,z+.55]);
    const cap=[0,1,2,0,2,3];
    patch(b,color,pts,sign>0?cap:cap.reverse());
  }
  b.plate(ink,0,.17,-1.87,3.75,.37,.78,.125);
  for(const s of [-1,1]){
    seat(b,.926*s);
    const x=2.015*s;
    b.plate(color,x,.395,-1.79,.34,.85,.8,.14);
    b.plate(ivory,x,.81,-1.73,.32,.135,.72,.065);
    // Deep longitudinal keel shoes spread the cantilever load under the pan.
    b.beam(iron,[s*.09,-.19,-2.49],[s*1.28,-.9,-1.32],.25,.27);
    b.beam(light,[s*1.28,-.9,-1.32],[s*1.28,-.88,1.42],.21,.28);
    b.beam(iron,[s*1.28,-.88,1.37],[s*1.9,-.43,2.13],.19,.2);
  }
  // Counter-rotating outer race on the live through-pin. The deck and
  // seat structure share this yoke, level under the existing pose solver.
  b.turn(iron,0,0,-2.495,[[.169,-.129],[.345,-.129],[.39,-.074],[.39,.129],[.169,.129]],16);
  b.beam(ink,[0,0,-2.52],[0,0,-2.21],.35,0,16);
  // Recessed inspection cover and twin rub strips on the underside.
  b.plate(color,0,-1.054,-.16,1.82,.102,1.15,.05);
  for(const side of [-1,1])b.plate(light,side*1.14,-1.069,-.12,.14,.086,2.31);
  return b.geometry();
}

function gondolas(wg,count,colors,material){
  const shapes=colors.map(c=>cabin(c));
  return Array.from({length:count},(_,i)=>{
    const c=new T.Group(),mesh=new T.Mesh(shapes[i%shapes.length],material);
    mesh.name='Sun Wheel gondola';mesh.castShadow=mesh.receiveShadow=true;
    c.add(mesh);wg.add(c);return c;
  });
}

import {geometry,planting,relief} from './wheel-west-rock.js?v=0.1513.0-dev';
import {crest} from './wheel-rear-rock.js?v=0.1513.0-dev';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';

// Apply the identical return cut to the bank core and the paving layer.
export function aroundBay(B,left,right,back,front,rect){
  const {x,z,edge,heel,rear,wing,end}=B;
  rect(left,right,back,z+rear);
  rect(left,x-heel,z+rear,z+wing);
  rect(x+heel,right,z+rear,z+wing);
  rect(left,x-edge,z+wing,z+end);
  rect(x+edge,right,z+wing,z+end);
  rect(left,right,z+end,front);
}

export function loadingBay(parent,B){
  const {x,z,grade,edge,flat,heel,rear,wing,lip,end}=B;
  const b=batch(),pave=.012;
  // Each strip shares its knots with the physics profile. Walls turn back
  // between the two foundations to leave both shoes on solid paving.
  function quad(tint,...points){
    patch(b,tint,points.map(([u,y,v])=>[x+u,y,z+v]).flat(),[0,1,2,0,2,3]);
  }
  const cuts=[-edge,-edge+1,-heel,-flat,-3.2,0,3.2,flat,heel,edge-1,edge];
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],c=cuts[i],back=B.back((a+c)/2),lo=B.bed(a),hi=B.bed(c);
    const ramp=Math.abs((a+c)/2)>flat;
    const floor=(s,t,color)=>quad(color,[a,lo,s],[a,lo,t],[c,hi,t],[c,hi,s]);
    floor(back,-2.36,0x244257);
    floor(-2.36,-2.25,0x799193);
    floor(-2.25,2.08,ramp?0x476775:0x344f61);
    floor(2.08,2.19,0x799193);
    floor(2.19,lip,0x203c51);
    const H=grade+pave,A=B.height(a,lip)+pave,C=B.height(c,lip)+pave;
    quad(0x265562,[a,lo,back],[c,hi,back],[c,H,back],[a,H,back]);
    quad(ink,[c,hi,lip],[a,lo,lip],[a,A,lip],[c,C,lip]);
    // Brushed tread with a brass nosing and pale enamel return. The outer
    // corners fade down to paving along the diagonal of each triangle.
    const strips=[[lip,brass],[lip+.105,ink],[lip+.16,teal],[lip+.29,0x18586a],
      [end-.15,ivory],[end-.09,teal],[end,0]];
    for(let k=1;k<strips.length;k++){
      const [s,col]=strips[k-1],[t]=strips[k];
      const at=(u,v)=>[u,B.height(u,v)+pave,v];
      quad(col,at(a,s),at(a,t),at(c,t),at(c,s));
    }
  }
  for(const side of [-1,1]){
    const u=side*heel,y=B.bed(u),top=grade+pave;
    const face=[[u,y,rear],[u,y,wing],[u,top,wing],[u,top,rear]];
    quad(ink,...(side>0?face:face.reverse()));
    // Cast edging around the recessed drive and anti-slip bars on each exit.
    b.plate(teal,x+side*3.175,grade+.015,z+rear-.043,6.35,.024,.086);
    for(let i=0;i<18;i++){
      const a=side*(flat+.19+i*.31),c=a+side*.054;
      const bar=[[a,B.bed(a)+.005,-2.12],[a,B.bed(a)+.005,1.96],
        [c,B.bed(c)+.005,1.96],[c,B.bed(c)+.005,-2.12]];
      quad(0x729095,...(side>0?bar:bar.reverse()));
    }
    for(let i=0;i<25;i++){
      const u=side*(.24+i*.44);
      b.beam(iron,[x+u,B.height(u,lip+.205)+pave-.01,z+lip+.205],
        [x+u,B.height(u,lip+.205)+pave+.006,z+lip+.205],.033,0,6);
    }
  }
  // Recessed steel stringers and curved service pipes sit below the rim.
  for(const s of [-1,1]){
    b.plate(iron,x+s*heel*.5,grade-.18,z+rear+.025,heel,.19,.05);
    b.line(brass,[[x,grade-.66,z+rear+.085],[x+s*4.8,grade-.66,z+rear+.085],
      [x+s*5.65,grade-.8,z+rear+.085],[x+s*5.93,grade-1.42,z+rear+.085],
      [x+s*5.93,grade-2.56,z+rear+.085]],.046);
    for(let j=0;j<6;j++){
      const u=s*(.48+j);
      b.plate(iron,x+u,grade-1.35,z+rear+.025,.086,2.54,.05);
      b.plate(light,x+u,grade-.66,z+rear+.079,.085,.16,.14,.018);
    }
  }
  const m=b.build(parent,'Sun Wheel · loading well',finishes().paint);
  m.userData.fixedSun=true;
}

// The park already builds fitted rock behind the first Summit terrace.
// Bring those actual beds (including pigment and weathering) forward to
// meet the new skyline. Leave the closed ridge and race occluder intact.
export function* terraceRelief(parent,deck,floor){
  const source=parent.getObjectByName('Sun Wheel · fitted rear wall sandstone');
  const g=source.geometry,{position:p,color}=g.attributes;
  const [west,east,,front,top]=deck,H=top-floor;
  // East corner samples (height, reach) on the v1630 first terrace.
  // Taper the return into that profile, never into the feeder behind it.
  const line=[[31,0],[30.02,.378],[28.278,.695],[26.988,1.139],[26.279,.988],
    [25.681,.67],[24.103,.975],[23.174,.566],[21.958,.649],[20.38,.681],
    [19.219,.448],[18.046,1.064],[16.004,.526],[14.223,.544],[13.692,1.158],
    [12.179,1.372],[10.656,.766],[9.826,.338],[9.3,0]];
  function reach(y){
    for(let j=1;j<line.length;j++){
      const [a,u]=line[j-1],[b,v]=line[j];
      if(y>=b)return u+(v-u)*Math.max(0,(a-y)/(a-b));
    }
    return 0;
  }
  const F=[],P=[],I=[],C=[],smooth=T.MathUtils.smoothstep;
  for(let i=0;i<p.count;i++){
    const s=p.getX(i)+34.2,w=p.getZ(i)+119;
    const run=west+.52+s*.927,turn=Math.max(0,run-east+.72);
    const bend=Math.min(Math.PI/2,turn/.72),along=Math.max(0,turn-.72*Math.PI/2);
    const x=Math.min(run,east-.72)+.72*Math.sin(bend);
    const h=Math.min(H-.06,(p.getY(i)-floor)*(H+.16)/crest(s));
    // Pull shoulders back under the coping, into the original east return
    // and behind the cable trays. Roots enter the rock below paving.
    const rise=smooth(h,0,1.5),shoulder=smooth(H-h,0,1.15);
    const ends=(1-smooth(along,1.2,2.95))*smooth(x-west,.75,2.5);
    const socket=smooth(Math.abs(x-2.2),.8,3);
    const tray=smooth(Math.abs(h-4.8),3.1,5.2);
    const width=.12+.063*socket+rise*tray*.36;
    const depth=.213+width*(.61+w*.97);
    const pocket=smooth(Math.abs(h-4.8),2,3.9);
    const out=-.16+ends*shoulder*(depth+.16)-.17*(1-socket)*(1-pocket);
    // Roll the end into the east return before dying inside the original cliff.
    const offset=out+.085*smooth(turn,0,1.1)*ends*shoulder;
    const roll=reach(floor+h)*smooth(run,east-3,east)*ends;
    const X=Math.min(east+1.55,x+roll+Math.sin(bend)*offset),Z=front-.72+Math.cos(bend)*(.72+offset)-along;
    P.push(X,floor+h,Z);F.push(run-west,h,out);
    C.push(color.getX(i),color.getY(i),color.getZ(i));
  }
  // Drop the hidden rear skyline, backing sheets and buried end faces.
  for(let k=0;k<g.index.count;k+=3){
    const a=g.index.getX(k),b=g.index.getX(k+1),c=g.index.getX(k+2);
    if([a,b,c].every(i=>p.getZ(i)<-119.71))continue;
    if([a,b,c].some(i=>P[3*i]<west))continue;
    I.push(a,b,c);
  }
  // Compact after clipping, so unused skyline vertices never expand the bounds.
  const rock={P:[],C:[],I:[]},ids=new Map();
  for(const k of I){
    if(!ids.has(k)){
      ids.set(k,ids.size);
      rock.P.push(...P.slice(3*k,3*k+3));rock.C.push(...C.slice(3*k,3*k+3));
    }
    rock.I.push(ids.get(k));
  }
  const wall=geometry(rock);
  const m=new T.Mesh(wall,new T.MeshLambertMaterial({vertexColors:true,shadowSide:T.BackSide}));
  m.name='Sun terrace · fitted sandstone';
  stoneSkin(m,ROCK.natural,'Sun Wheel terrace · fitted ledges',undefined,.24,true);
  m.castShadow=m.receiveShadow=m.userData.fixedSun=true;
  parent.add(m);yield;
  const face=relief({F,I},east-west,H+.5);
  const greens=planting((s,y)=>Math.max(.1,face(s,y)),[
    [19,19,.87,3.5,4,0],[20.8,18,.63,1.9,3,0],[25,13,.61,1.9,3,0],
    [40,18.5,.72,2.4,3,0],[48.6,19.5,1,3.7,5,1],[50,18.2,.72,2.3,4,0]
  ],{place:(s,w)=>[west+s,front+w],top:H-1,above:H});
  const leaves=new T.Mesh(geometry(greens),parent.getObjectByName('Sun Wheel · rear wall planting').material);
  leaves.name='Sun terrace · rooted planting';
  leaves.castShadow=leaves.receiveShadow=leaves.userData.fixedSun=true;
  parent.add(leaves);
}

export function* sunRide(wg,W,floor,colors){
  const m=finishes();
  m.paint.roughness=.48;
  m.steel.metalness=.49;
  stand(W,floor).build(wg,'Sun Wheel · portal and bearing pedestal',m.steel);yield;
  const rim=rotor(W).build(wg,'Sun Wheel rim',m.steel);
  rim.position.y=W.y;yield;
  const p=batch();
  gear(p,16,.8,.64,iron);
  p.collar(teal,0,0,.63,.47,.17,.35);
  p.beam(brass,[0,0,.435],[0,0,1.235],.19,0,16);
  boltCircle(p,0,0,.8,.33,6,.066);
  const pinion=p.build(wg,'Sun Wheel · drive pinion',m.steel);
  pinion.position.y=W.y-3.2;yield;
  const cars=gondolas(wg,W.cars,colors,m.paint);
  const pose=angle=>{
    rim.rotation.z=angle;pinion.rotation.z=Math.PI/16-3*angle;
    for(let i=0;i<cars.length;i++){
      const a=angle+i*tau/W.cars;
      cars[i].position.set(W.r*Math.sin(a),W.y-W.r*Math.cos(a),3.02);
    }
  };
  pose(W.angle);
  return pose;
}
