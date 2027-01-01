import * as T from './vendor/three.module.min.js';

// Planting in the corner between the canyon gate and the Palm raft return: three broadleaf clumps at the foot of
// the fitted ledges, the ledge beds beside them and the runners on that rock. Drawn by hand against the settled
// stone, in park space (local x, y, z). hub-flume-rock.js adds it to its own indexed mesh, so there is no extra
// mesh, material, texture or shadow caster. Scenery only: no collision.
// The two stages it replaces: the seeded greens inside splashPocket (sips-foliage.js), and the eighteen bare
// octahedra on this side of the gate (greybox-view.js), whose corners now draw four gateBlade a clump.
export const splashPocket=(x,y)=>x<-42&&y<16;

const V=(x,y,z)=>new T.Vector3(x,y,z),mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp,GOLD=2.39996,Y=V(0,1,0);
const FLOOR=8.03; // plaza paving is at 8
// Linear leaf pigments, shade to sun, from the Canopy Court shrubs.
const TONES=[[.028,.115,.03],[.05,.18,.032],[.1,.27,.034],[.2,.38,.036]],BARK=[.13,.085,.035],STALK=[.075,.15,.035];

// One upright blade of a gate clump: root at the origin, tip at +Y, face to -Z. Twelve triangles: four blades
// use the same 144 corners as the six octahedra they stand for, so the gate frame keeps its exact 11,700 corner bake.
export function gateBlade(lean,bow){
  const P=[],rows=[[.2,.68],[.5,1],[.8,.68]],at=(s,u,w)=>P.push(u*w+lean*s*s,s,-bow*(1.7*s-2.3*s*s*s)-Math.abs(u)*w*.34);
  at(0,0,0);for(const [s,w] of rows)for(const u of [-1,0,1])at(s,u,w*.2);at(1,0,0);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setIndex([0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,8,4,8,5,5,8,9,5,9,6,7,10,8,8,10,9]);
  g.computeVertexNormals();
  return g;
}
// Four blades behind each clump, in gate space: [across, turn from upright, length, width, towards the plaza, hex].
const FAN=[[-.42,.62,1.62,1.2,.06,0x457f37],[.42,-.66,1.56,1.2,.04,0x3f7939],
  [-.16,.2,2.3,1.35,-.04,0x4c8636],[.2,-.24,2.02,1.3,.06,0x5f9237]];
// Clump roots in the gate frame, at the foot of the stone: [x, z, front limit]. The limit is the old foremost tip,
// so nothing reaches further over the paving than before.
export const GATE_CLUMPS=[[-8.35,44.3,43.66],[-11.03,43.82,43.08],[-13.71,43.2,42.5]];
export function gateBlades(j,part,fixed){
  const [x,z]=GATE_CLUMPS[j],turn=j===1?-1:1;
  FAN.forEach(([u,roll,long,wide,out,color],k)=>{
    const wild=Math.sin(j*4.7+k*2.3),m=part(fixed,gateBlade(-.12*Math.sign(roll)*turn,.16+.04*wild),color,x+u*turn*.5,FLOOR-.02,z-out);
    m.rotation.z=(roll+.07*wild)*turn;m.scale.set(wide*(1+.08*wild),long*(1+.06*wild),1.1);
  });
}

function builder(){
  const P=[],N=[],K=[],I=[],v=V(),tan=V(),up=V(),side=V(),n=V();
  // points along the leaf, share of its half width
  const LONG=[[.18,.6],[.46,1],[.78,.74]],SHORT=[[.3,.95],[.7,.8]];
  function sheet(rows,point,across,half,fold,tone,sun,back){
    const first=P.length/3,m=rows.length;
    const put=(s,u,w)=>{
      point(s,v,tan);across(tan,side);up.crossVectors(side,tan).normalize();
      v.addScaledVector(side,u*w*half).addScaledVector(up,Math.abs(u)*w*half*fold);
      v.y=Math.max(v.y,FLOOR);
      n.copy(up).addScaledVector(side,-u*.45).normalize();
      P.push(v.x,v.y,v.z);N.push(n.x,n.y,n.z);
      // Shaded foot, a pale rib and a warmer tip.
      const q=clamp(tone+sun*(s-.35),0,2.999),a=Math.floor(q),light=mix(.5,1.1,Math.min(1,s*1.9))*(u?.94:1.2);
      for(let k=0;k<3;k++)K.push(mix(TONES[a][k],TONES[a+1][k],q-a)*light);
    };
    put(0,0,0);for(const [s,w] of rows)for(const u of [-1,0,1])put(s,u,w);put(1,0,0);
    const f=[0,2,1,0,3,2];
    for(let r=0;r<m-1;r++){const a=1+r*3;f.push(a,a+1,a+3,a+1,a+4,a+3,a+1,a+2,a+4,a+2,a+5,a+4)}
    const e=1+(m-1)*3;f.push(e,e+1,e+3,e+1,e+2,e+3);
    // The rib to foot pair is wound with the rest: front towards up.
    for(let i=0;i<f.length;i+=3)I.push(first+f[i],first+f[i+1],first+f[i+2]);
    if(back){
      const shift=P.length/3-first;
      for(let i=0;i<shift;i++){
        const o=(first+i)*3;
        P.push(P[o],P[o+1],P[o+2]);N.push(-N[o],-N[o+1],-N[o+2]);K.push(K[o]*.86,K[o+1]*.86,K[o+2]*.8);
      }
      for(let i=0;i<f.length;i+=3)I.push(first+shift+f[i],first+shift+f[i+2],first+shift+f[i+1]);
    }
  }
  // A leaf standing off a crown: leaves along dir, climbs, then nods. up1 and up2 are shares of its length.
  function arch(root,dir,long,half,out1,up1,out2,up2,tone,roll,back=true){
    const a=root.clone(),b=root.clone().addScaledVector(dir,long*out1).addScaledVector(Y,long*up1),
      c=root.clone().addScaledVector(dir,long*out2).addScaledVector(Y,long*up2),flat=V().crossVectors(dir,Y).normalize();
    const curve=new T.QuadraticBezierCurve3(a,b,c);
    sheet(LONG,(s,p,t)=>{curve.getPoint(s,p);curve.getTangent(s,t)},
      (t,o)=>{o.copy(flat).applyAxisAngle(t,roll)},half,.3,tone,1.1,back);
  }
  // A leaf lying on the rock.
  function pad(root,dir,face,long,half,tone,lift){
    const f=face.clone().addScaledVector(dir,-face.dot(dir)).normalize(),s0=V().crossVectors(dir,f).normalize();
    sheet(SHORT,(s,p,t)=>{
      p.copy(root).addScaledVector(dir,long*s).addScaledVector(f,long*(lift*s-lift*1.25*s*s)+.015);
      t.copy(dir).addScaledVector(f,lift*(1-2.5*s)).normalize();
    },(t,o)=>o.copy(s0),half,.26,tone,.9,false);
  }
  function stem(curve,r0,r1,face,color=BARK,rings=8){
    const first=P.length/3,q=V(),s1=V(),s2=V();
    for(let i=0;i<=rings;i++){
      const s=i/rings,r=mix(r0,r1,s);curve.getPoint(s,q);curve.getTangent(s,tan);
      s1.crossVectors(tan,face).normalize();s2.crossVectors(s1,tan);
      for(let j=0;j<3;j++){
        const a=j*Math.PI*2/3,c=Math.sin(a),e=Math.cos(a);
        n.set(0,0,0).addScaledVector(s1,c).addScaledVector(s2,e);
        P.push(q.x+n.x*r,q.y+n.y*r,q.z+n.z*r);N.push(n.x,n.y,n.z);K.push(...color);
        if(i){const b=first+i*3+j,d=first+i*3+(j+1)%3;I.push(b-3,b,d,b-3,d,d-3)}
      }
    }
  }
  return {P,N,K,I,arch,pad,stem};
}

// Beds: crown x, y, z, way out from the wall, size, and how many leaves hang and stand.
const SEG1=[.788,-.615],SEG2=[.598,-.801],SEG3=[.332,-.943];
const BEDS=[
  // crest over the end of the fitted ledges
  [-43.2,13.84,28.95,SEG1,.95,7,5],[-43.78,13.72,28.1,SEG1,1.05,9,5],[-44.32,13.7,27.62,SEG2,.82,8,3],
  // the crack between that end and the round boulder; flowers stand in it
  [-43.98,12.2,27.55,SEG2,1.05,11,5],
  // the long free ledge
  [-45.95,11.74,26.6,SEG2,.8,8,3],[-46.72,11.88,26.42,SEG3,.95,9,4],[-47.45,11.84,26.2,SEG3,.76,8,3],
  // upper shelf beside the splashdown face, with flowers
  [-49.5,13.98,25.02,SEG3,1.05,11,5],[-48.75,14.06,25.28,SEG3,.72,7,3],
  // pockets between the footing stones
  [-44.6,8.3,27.86,SEG2,.95,10,6],[-47.74,8.14,26.17,SEG3,1.05,9,6]
];
// Runners, read off the settled stone from the plaza. Each hugs the rock, or hangs clear where a ledge overhangs.
const RUNNERS=[
  [SEG2,1,[[-44.05,12.3,27.42],[-44.13,11.87,27.44],[-44.3,11.42,27.4],[-44.42,11,27.58],[-44.47,10.55,27.82],[-44.45,10.06,27.93],[-44.54,9.6,27.84],[-44.6,9.15,27.78]]],
  [SEG2,.9,[[-44.02,12.3,27.2],[-44.36,11.87,27.06],[-44.7,11.45,27.14],[-44.92,11.1,27.28],[-45.18,10.65,27.38],[-45.2,10.2,27.42]]],
  [SEG2,.8,[[-43.9,12.35,27.6],[-43.5,11.93,27.48],[-43.55,11.43,27.44],[-43.53,10.98,27.52]]],
  [SEG2,.85,[[-45.95,11.8,26.5],[-45.62,11.5,26.38],[-45.58,11.07,26.4],[-45.62,10.66,26.38],[-45.68,10.35,26.42]]],
  [SEG3,.85,[[-47.5,11.88,26.1],[-47.41,11.48,25.68],[-47.42,10.93,25.7],[-47.52,10.42,25.74],[-47.5,10.08,25.78]]],
  [SEG3,.65,[[-46.75,11.9,26.3],[-46.35,11.44,25.98],[-46.3,10.99,26.06]]],
  [SEG3,.95,[[-49.55,13.98,24.95],[-49.62,13.6,24.86],[-49.72,13.2,24.88],[-49.98,12.75,25],[-50.02,12.3,25.02],[-50.02,11.95,25.04]]],
  [SEG3,.8,[[-48.7,14.08,25.24],[-48.3,13.61,25.38],[-48.28,13.09,25.46],[-48.6,12.7,25.5]]],
  [SEG2,.7,[[-44.3,13.72,27.5],[-44.52,13.3,27],[-44.56,12.95,26.96]]]
];
// Stalks for the nine flowers that stay where they were: bed, then the centre of each flower.
const BLOOMS=[[3,[-43.2,12.81,27.56],[-43.63,12.57,27.24],[-44.07,12.61,26.92]],
  [7,[-48.6,14.64,24.67],[-49.11,14.77,24.49],[-49.63,14.52,24.31]],
  [9,[-43.9,8.82,27.83],[-44.32,8.88,27.52],[-44.74,8.79,27.2]]];

export function splashPlanting(gateToPark){
  const B=builder(),dir=V(),out=V(),face=V(),root=V(),v=V(),t=V();
  // Three broadleaf clumps. Low leaves arch out and touch down, a second tier stands over them, spears rise behind.
  const back=gateToPark.clone().invert();
  GATE_CLUMPS.forEach(([gx,gz,limit],j)=>{
    const base=V(gx,FLOOR,gz).applyMatrix4(gateToPark),ahead=V(0,0,-1).transformDirection(gateToPark),across=V(1,0,0).transformDirection(gateToPark);
    const tier=(count,half,phase,make)=>{for(let k=0;k<count;k++){
      const f=count<2?0:k/(count-1)*2-1,wild=Math.sin(k*3.9+j*5.3+phase),a=f*half+.13*wild;
      dir.copy(ahead).multiplyScalar(Math.cos(a)).addScaledVector(across,Math.sin(a)).normalize();
      // Shorten a leaf rather than let it pass the old front line.
      const room=(gz-limit-.13)/Math.max(.001,Math.cos(a));
      make(k,wild,room,Math.abs(f));
    }};
    tier(9,1.42,0,(k,w,room,edge)=>{
      const long=Math.min((1.12+.12*w)*mix(.86,1.12,edge),room/.94);
      B.arch(root.copy(base).addScaledVector(dir,.06).setY(FLOOR+.05),dir,long,.27+.02*w,.42,.62,.94,.06+.1*w,.75+.45*w,.16*w,false);
    });
    tier(8,1.3,2,(k,w,room,edge)=>{
      const long=Math.min((1.36+.12*w)*mix(.94,1.1,edge),room/.62);
      B.arch(root.copy(base).setY(FLOOR+.12),dir,long,.28+.02*w,.24,.86,.72,.52+.1*w,1.25+.4*w,.2*w);
    });
    // Tall leaves fan along the foot of the stone and close the back of the clump.
    tier(7,1.5,6,(k,w,room,edge)=>{
      const long=(1.95+.16*w)*mix(1.08,.92,edge);
      B.arch(root.copy(base).addScaledVector(ahead,-.05).setY(FLOOR+.1),dir,Math.min(long,room/mix(.46,.86,edge)),.29+.02*w,.3,.6,mix(.4,.82,edge),mix(1.05,.5,edge),.75+.4*w,.3*w,false);
    });
    tier(5,.95,4,(k,w,room)=>{
      const long=Math.min(1.85+.16*w,room/.42);
      B.arch(root.copy(base).setY(FLOOR+.16),dir,long,.2,.1,.78,.4,.98+.08*w,1.9+.4*w,.25*w);
    });
  });

  BEDS.forEach(([x,y,z,[ox,oz],size,hang,stand],b)=>{
    out.set(ox,0,oz);const across=V(oz,0,-ox);
    const place=(count,half,phase,make)=>{for(let k=0;k<count;k++){
      const f=k/(count-1)*2-1,w=Math.sin(k*4.3+b*2.9+phase),a=f*half+.16*w;
      dir.copy(out).multiplyScalar(Math.cos(a)).addScaledVector(across,Math.sin(a)).normalize();
      // Roots spread along the ledge, not from one point.
      root.set(x,y,z).addScaledVector(across,f*.26*size).addScaledVector(dir,.05);
      make(w);
    }};
    place(hang,1.5,0,w=>B.arch(root,dir,(.86+.1*w)*size,.25*size,.5,.42,.86,-.34+.14*w,.75+.5*w,.2*w,false));
    place(stand,1.15,2,w=>B.arch(root,dir,(.94+.12*w)*size,.2*size,.2,.72,.58,.72+.14*w,2+.5*w,.25*w));
  });

  for(const [b,...heads] of BLOOMS){
    const [x,y,z,[ox,oz]]=BEDS[b];face.set(ox,0,oz);
    for(const head of heads){
      const h=V(...head).addScaledVector(face,-.06),a=V(x,y,z).lerp(h,.12).setY(y);
      B.stem(new T.QuadraticBezierCurve3(a,a.clone().lerp(h,.4).setY(h.y+.04),h),.022,.014,face,STALK,4);
    }
  }

  RUNNERS.forEach(([[ox,oz],size,points],r)=>{
    face.set(ox,.12,oz).normalize();const across=V(oz,0,-ox);
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p).addScaledVector(face,.05)),false,'centripetal');
    const length=curve.getLength(),count=Math.max(5,Math.round(length/.135));
    B.stem(curve,.034*size,.01,face,BARK,Math.max(4,Math.round(length/.3)));
    for(let k=0;k<=count;k++){
      const s=k/count,w=Math.sin(k*2.7+r*3.1),q=Math.sin(k*1.3+r*1.9),hand=k%2?1:-1,last=k===count;
      curve.getPointAt(s,v);curve.getTangentAt(s,t);
      // Broad and overlapping where it leaves the bed, small and open at the tip.
      const long=mix(.5,.29,s**.8)*(1+.16*w)*size;
      dir.copy(t).multiplyScalar(last?1:.62+.2*q).addScaledVector(across,last?0:hand*(.8+.15*w)).addScaledVector(face,.16).normalize();
      B.pad(root.copy(v).addScaledVector(face,.02+.03*(1+q)*.5),dir,face,long,long*(.33+.03*q),clamp(.55+1.3*s+.5*w,0,2.6),.3);
    }
  });
  return {P:B.P,N:B.N,K:B.K,I:B.I};
}
