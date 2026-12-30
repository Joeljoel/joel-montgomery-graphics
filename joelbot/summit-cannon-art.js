// The three wide-terrace machines. Local +Z is down the bore, Y is up.
// Profiles, formed panels and plumbing are built once per rigid part. No
// asset load, individual fastener meshes or per-frame geometry work.
import * as T from './vendor/three.module.min.js';

const PI=Math.PI,TAU=2*PI,H=PI/2,sides=[-1,1];
// Enamel, alloy and pressure glass from the Summit Warden's vertex palette.
const ink=0x111c31,rubber=0x192337,navy=0x293956,slate=0x3d5172,
  teal=0x11576b,sea=0x127488,deep=0x083949,steel=0x809ab4,alloy=0xcadaed,
  gold=0xffbe11,edge=0xffdc58,ochre=0xe58b14,ivory=0xfff0d9,shade=0xc4ac94,
  white=0xfff6e5,red=0xf0381d,lip=0xff6332,wine=0x740f1b;
const coat=new T.MeshPhongMaterial({vertexColors:true,shininess:58,specular:0x48515b});
coat.name='Warden enamel and machined edges';
const at=(x=0,y=0,z=0,rx=0,ry=0,rz=0)=>new T.Matrix4()
  .makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z);
const upright=(x=0,y=0,z=0)=>at(x,y,z,-H);
const local=(frame,...args)=>frame.clone().multiply(at(...args));
const tint=new T.Color(),v=new T.Vector3(),n=new T.Vector3(),colors=new Map();
function rgb(hex){
  if(hex.isColor)return hex.toArray();
  if(!colors.has(hex))colors.set(hex,tint.setHex(hex).toArray());
  return colors.get(hex);
}

// Build indexed strips. Two adjacent sections may share a position but
// specify different tangents (turned shoulders, gasket lips, cut edges).
class Casting {
  constructor(){this.pos=[];this.norm=[];this.rgb=[];this.index=[]}
  vertex(p,q,c,light=1){
    this.pos.push(p.x,p.y,p.z);this.norm.push(q.x,q.y,q.z);
    const col=rgb(c);
    this.rgb.push(col[0]*light,col[1]*light,col[2]*light);
  }
  join(a,b,count,closed=true){
    for(let i=0;i<count-(closed?0:1);i++){
      const j=(i+1)%count;
      this.index.push(a+i,a+j,b+i,b+i,a+j,b+j);
    }
  }
  // Each station gives axial distance, radius and finish of the following
  // strip. Reverse down the inside of a profile to cut an actual bore.
  turn(frame,profile,count=24,start=0,sweep=TAU){
    const closed=sweep===TAU,N=closed?count:count+1,normal=new T.Matrix3().getNormalMatrix(frame);
    const ring=[];
    for(let j=0;j<N;j++){
      const a=start+sweep*j/count;ring.push([Math.cos(a),Math.sin(a)]);
    }
    for(let i=1;i<profile.length;i++){
      const [a,r,c,fade=c]=profile[i-1],[b,s]=profile[i],dz=b-a,dr=s-r;
      const begin=this.pos.length/3;
      for(let k=0;k<2;k++){
        const radius=k?s:r;
        for(const [x,y] of ring){
          v.set(x*radius,y*radius,k?b:a).applyMatrix4(frame);
          n.set(x*dz,y*dz,-dr).applyNormalMatrix(normal);
          this.vertex(v,n,k?fade:c);
          if(!radius)break;
        }
      }
      if(!r||!s){
        const first=begin+(r?0:1),pole=r?begin+N:begin;
        for(let j=0;j<count;j++){
          const u=first+j,w=first+(j+1)%N;
          this.index.push(pole,r?u:w,r?w:u);
        }
      }else this.join(begin,begin+N,N,closed);
    }
  }
  // Loft between scaled sections of a hand-drawn outline. The contour
  // is CCW as seen from +Z. Sections can move off axis and change aspect.
  loft(frame,outline,sections,back,front){
    const count=outline.length;
    const rows=sections.map(([z,w,h,c,dy=0,dx=0])=>
      outline.map(([x,y])=>new T.Vector3(x*w+dx,y*h+dy,z).applyMatrix4(frame)));
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i],first=this.pos.length/3;
      for(const row of [a,b])for(let j=0;j<count;j++){
        const p=row[j],dir=v.subVectors(b[j],a[j]);
        const left=n.subVectors(p,row[(j+count-1)%count]).normalize();
        left.add(new T.Vector3().subVectors(row[(j+1)%count],p).normalize());
        this.vertex(p,left.cross(dir).normalize(),sections[i-1][3]);
      }
      this.join(first,first+count,count);
    }
    for(const end of [0,1]){
      const color=end?front:back;if(color===undefined)continue;
      const row=end?rows.at(-1):rows[0],first=this.pos.length/3;
      n.set(0,0,end?1:-1).transformDirection(frame);
      for(const p of row)this.vertex(p,n,color);
      const tris=T.ShapeUtils.triangulateShape(outline.map(([x,y])=>new T.Vector2(x,y)),[]);
      for(const [a,b,c] of tris)this.index.push(first+a,first+(end?b:c),first+(end?c:b));
    }
  }
  // Formed plate with flat faces, rounded corners and a rolled bevel.
  plate(frame,points,thickness,bevel,c,rim=c,round=.035){
    const cx=points.reduce((a,b)=>a+b[0],0)/points.length;
    const cy=points.reduce((a,b)=>a+b[1],0)/points.length;
    const loop=[];
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i],prev=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length];
      const toward=([u,w])=>{
        const k=Math.min(.42,round/Math.hypot(u-x,w-y));
        return [(u-x)*k,(w-y)*k];
      };
      const a=toward(prev),b=toward(next);
      for(const t of [0,.5,1])loop.push([x-cx+a[0]*(1-t)**2+b[0]*t*t,y-cy+a[1]*(1-t)**2+b[1]*t*t]);
    }
    const w=Math.max(...loop.map(p=>Math.abs(p[0]))),h=Math.max(...loop.map(p=>Math.abs(p[1])));
    const u=1-bevel/w,q=1-bevel/h,d=thickness/2;
    this.loft(local(frame,cx,cy),loop,[[-d,u,q,rim],[-d+bevel,1,1,c],[d-bevel,1,1,rim],[d,u,q]],c,c);
  }
  // Parallel-transported section. Explicit bend stations keep hard pipe
  // runs straight up to their elbows, even close to a union.
  line(path,r,c,count=10,closed=false){
    const p=path.map(q=>new T.Vector3(...q)),len=p.length;
    let side;
    const first=this.pos.length/3,axis=new T.Vector3(),other=new T.Vector3();
    for(let i=0;i<len;i++){
      const prev=closed?p[(i+len-1)%len]:p[Math.max(0,i-1)];
      const next=closed?p[(i+1)%len]:p[Math.min(len-1,i+1)];
      axis.subVectors(p[i],prev).normalize().add(v.subVectors(next,p[i]).normalize()).normalize();
      if(!side)side=Math.abs(axis.x)<.8?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
      other.crossVectors(axis,side).normalize();side.crossVectors(other,axis);
      const begin=this.pos.length/3;
      for(let j=0;j<count;j++){
        const a=j*TAU/count;
        n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(other,Math.sin(a));
        this.vertex(v.copy(p[i]).addScaledVector(n,r),n,c);
      }
      if(i)this.join(begin-count,begin,count);
    }
    if(closed)this.join(this.pos.length/3-count,first,count);
  }
  geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    g.setIndex(this.index);g.computeBoundingBox();g.computeBoundingSphere();
    return g;
  }
}
const cache=new Map();
function fit(parent,name,build,material=coat){
  if(!cache.has(name)){
    const body=new Casting();build(body);cache.set(name,body.geometry());
  }
  const m=new T.Mesh(cache.get(name),material);m.name=name;
  m.castShadow=m.receiveShadow=material===coat;
  parent.add(m);return m;
}
function joint(parent,name,x=0,y=0,z=0){
  const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
}

const roundRect=[[-.73,-1],[.73,-1],[.86,-.96],[.96,-.86],[1,-.73],[1,.73],[.96,.86],[.86,.96],[.73,1],[-.73,1],[-.86,.96],[-.96,.86],[-1,.73],[-1,-.73],[-.96,-.86],[-.86,-.96]];
const barrelCase=[[-.64,-1],[.64,-1],[.78,-.96],[.96,-.67],[1,-.52],[1,.45],[.95,.63],[.74,.92],[.55,1],[-.55,1],[-.74,.92],[-.95,.63],[-1,.45],[-1,-.52],[-.96,-.67],[-.78,-.96]];
function stud(b,f,r){
  b.turn(f,[[0,r,steel],[r*.4,r,alloy],[r*.61,r*.82,alloy],[r*.61,0]],6);
}
function bolts(b,f,r,count,size){
  for(let i=0;i<count;i++){
    const a=(i+.5)*TAU/count;
    stud(b,local(f,r*Math.cos(a),r*Math.sin(a),-.002,0,0,a),size);
  }
}
function collar(b,f,r,h,c=gold){
  const d=Math.min(.017,h*.24,r*.16);
  b.turn(f,[[-h/2,r-d,c===gold?ochre:slate],[-h/2+d,r,c],[h/2-d,r,c===gold?edge:alloy],[h/2,r-d,c],[h/2,r*.65]],16);
}
function pipe(b,points,r,c=teal){
  const out=[points[0]];
  for(let i=1;i<points.length-1;i++){
    const p=new T.Vector3(...points[i]),a=new T.Vector3(...points[i-1]).sub(p),d=new T.Vector3(...points[i+1]).sub(p);
    const bend=Math.min(a.length()*.48,d.length()*.48,r*1.8);
    a.setLength(bend);d.setLength(bend);
    for(let j=0;j<=5;j++){
      const angle=j*H/5;
      out.push(v.copy(p).addScaledVector(a,1-Math.sin(angle)).addScaledVector(d,1-Math.cos(angle)).toArray());
    }
  }
  out.push(points.at(-1));b.line(out,r,c,12);
}
function wheel(b,f,r){
  const p=(x,y,z)=>new T.Vector3(x*r,y*r,z*r).applyMatrix4(f).toArray();
  const rim=[];
  for(let i=0;i<28;i++)rim.push(p(Math.cos(TAU*i/28),Math.sin(TAU*i/28),0));
  b.line(rim,r*.127,red,10,true);
  for(let i=0;i<4;i++){
    const a=i*H+.45;
    b.line([p(.2*Math.cos(a),.2*Math.sin(a),-.17),p(Math.cos(a),Math.sin(a),0)],r*.087,red,8);
  }
  b.turn(f,[[-r*.77,r*.26,steel],[-r*.36,r*.26,wine],[-r*.36,r*.35,red],[0,r*.35,lip],[r*.07,r*.28,red],[r*.07,0]],16);
  stud(b,local(f,0,0,r*.07),r*.17);
}

// Wide anchor flange, recessed lamp belt, stationary outer bearing race.
function foundation(b){
  const f=upright();
  b.turn(f,[[0,.84,ink],[.043,.84,slate],[.063,.82,shade],[.065,.808,ivory],
    [.161,.778,white],[.186,.749,ivory],[.186,.67,navy],[.2,.67,slate],
    [.35,.627,navy],[.384,.592,ink],[.384,0]],36);
  bolts(b,upright(0,.186),.711,10,.034);
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    b.turn(f,[[.226,.666,rubber],[.315,.641,ink],[.323,.624]],4,a-.217,.434);
  }
  b.turn(f,[[.355,.616,rubber],[.417,.616,steel],[.436,.59,alloy],[.436,.48]],32);
}
function belt(b){
  for(let i=0;i<8;i++)b.turn(upright(),[[.242,.666,0xffffff],[.299,.65]],4,i*PI/4-.178,.356);
}
function bearing(b,low=false){
  const f=upright();
  if(low){
    b.turn(f,[[.22,.544,ochre],[.24,.603,gold],[.287,.603,edge],[.3,.56,rubber],[.335,.54,navy],[.335,0]],32);
    return;
  }
  b.turn(f,[[.42,.51,ink],[.456,.53,ochre],[.467,.559,gold],[.535,.559,edge],
    [.558,.535,gold],[.558,.476,navy],[.65,.445,slate],[.674,.425,rubber],
    [.684,.411,ink],[.72,.411,teal],[.737,.455,sea],[.813,.455,teal],
    [.856,.41,deep],[.856,0]],32);
  // Two staggered ribs in the flexible boot underneath the gun.
  for(const y of [.865,.927])
    b.turn(f,[[y-.025,.305,ink],[y,.352,slate],[y+.026,.352,navy],[y+.05,.31,ink],[y+.05,0]],24);
}
function waterColumn(b,x,z,y,h,r){
  // Opaque coloured water core with a darker air pocket, white meniscus
  // and reflected strips. Keeps both tanks legible through the spray.
  const f=upright(x,y,z);
  const water=new T.Color(.013,1.72,2.95),glint=new T.Color(.58,2.23,3.63);
  b.turn(f,[[0,r,deep,water],[h*.13,r,water,0x14a6d9],[h*.49,r,0x14a6d9,water],
    [h*.784,r,water,glint],[h*.821,r,glint],[h*.854,r,0x0097ca,deep],[h,r]],28);
  for(const side of sides){
    const a=side*.67;
    b.turn(f,[[h*.16,r+.003,glint],[h*.76,r+.003]],2,a,.134);
  }
  if(r>.15){
    for(let j=0;j<3;j++){
      const yy=y+h*(.27+.13*j);
      b.turn(upright(x,yy,z),[[0,r+.004,0xc6ffff],[.018,r+.004]],2,-1.77,j===2?.44:.27);
    }
    for(let j=0;j<8;j++){
      const a=j*2.4,dy=h*(.18+(.403*j)%.56),s=.014+.007*(j%3);
      b.turn(at(x+r*Math.sin(a),y+dy,z+r*Math.cos(a),0,a),[[-.004,s,0x7cedff],[.006,s*.75,0xd8ffff],[.008,s*.3]],8);
    }
  }
}
function yoke(b,triple){
  bearing(b);
  const width=triple?.803:.453;
  for(const k of sides){
    const f=at(k*width,0,0,0,k*H);
    // Forged fork with a navy insert and a long slot behind the slide pin.
    b.plate(f,[[-.313,.52],[.324,.52],[.291,.88],[.203,1.476],[.095,1.564],
      [-.095,1.564],[-.209,1.459],[-.265,.88]],.143,.027,gold,edge,.083);
    b.plate(local(f,0,0,.073),[[-.232,.593],[.232,.593],[.155,1.397],
      [.055,1.48],[-.055,1.48],[-.155,1.397]],.046,.011,navy,ochre,.044);
    b.plate(local(f,0,0,.099),[[-.086,.653],[.086,.653],[.095,1.37],[-.095,1.37]],
      .017,.006,ink,slate,.076);
    stud(b,local(f,0,.71,.107),.053);
  }
  if(triple){
    // The low, splayed crosshead reaches both cheeks of the wide cradle.
    b.loft(at(),[[-.82,-1],[.82,-1],[1,-.28],[1,.54],[.92,1],[-.92,1],[-1,.54],[-1,-.28]],
      [[-.32,.75,.139,navy,.66],[-.27,.83,.174,teal,.66],[.28,.83,.174,sea,.66],[.326,.775,.135,teal,.66]],teal,teal);
    for(const k of sides){
      const x=k*.435,z=-.515;
      // The two accumulators feed a common cross pipe, not the moving tubes.
      pipe(b,[[k*.09,.67,.025],[x,.67,.025],[x,.67,z],[x,1.85,z]],.117);
      collar(b,upright(x,.875,z),.155,.114);
      collar(b,upright(x,1.623,z),.182,.125,navy);
      b.turn(upright(x,1.675,z),[[0,.184,deep],[.043,.267,navy],[.119,.267,slate],[.143,.232,ink],[.143,.207]],24);
      collar(b,upright(x,1.768,z),.271,.047);
      waterColumn(b,x,z,1.801,.681,.219);
      const f=upright(x,2.438,z);
      b.turn(f,[[0,.222,ink],[.016,.253,navy],[.061,.253,ochre],[.061,.277,gold],
        [.171,.267,edge],[.203,.225,gold],[.212,.16,ochre],[.212,.114,navy],[.226,.107,slate],[.226,0]],24);
      for(let j=0;j<8;j++)
        b.turn(f,[[.08,.28,ochre],[.161,.274]],1,j*PI/4,.085);
      pipe(b,[[x,1.746,z],[k*.761,1.746,z],[k*.761,1.047,z],[k*.761,1.047,-.097]],.073,navy);
      collar(b,upright(k*.761,1.506,z),.09,.074);
    }
    const cross=at(0,1.734,-.515,0,H);
    b.turn(cross,[[-.405,.091,teal],[.405,.091]],14);
    collar(b,cross,.118,.158);
  }else{
    // The valve and supply turn with the bearing. The feed rises from
    // inside the pedestal, passes the sight glass, and elbows into the pin.
    const x=.606,z=-.31;
    pipe(b,[[.18,.49,z],[x,.49,z],[x,.692,z]],.091);
    collar(b,upright(x,.657,z),.119,.098);
    waterColumn(b,x,z,.698,.267,.094);
    collar(b,upright(x,.975,z),.119,.08);
    pipe(b,[[x,1,z],[x,1.35,z],[x,1.35,0],[.34,1.35,0]],.091);
    collar(b,upright(x,1.106,z),.109,.051,slate);
    pipe(b,[[-.26,.584,-.14],[-.57,.584,-.14],[-.57,.584,-.479],[-.57,1.188,-.479],
      [-.237,1.188,-.479],[-.237,1.188,-.26]],.088,teal);
    collar(b,upright(-.57,.747,-.479),.119,.087);
    collar(b,upright(-.57,1.012,-.479),.106,.052,slate);
  }
  // The scalloped station badge on the front of the manifold.
  const f=at(0,.718,.472);
  b.plate(f,[[-.168,-.116],[.168,-.116],[.251,.095],[.222,.143],[-.222,.143],[-.251,.095]],.067,.017,gold,edge);
  b.plate(local(f,0,.01,.037),[[-.148,-.093],[.148,-.093],[.209,.108],[-.209,.108]],.025,.008,teal,deep);
  for(const k of sides){
    const pts=[];
    for(let i=0;i<15;i++)pts.push([-.116+i*.0166,.732+k*.032+.017*Math.sin(i*PI/3.5),f.elements[14]+.053]);
    b.line(pts,.015,white,6);
  }
}

function pins(b,triple){
  for(const k of sides){
    const f=at(k*(triple?.74:.385),0,0,0,k*H);
    if(triple)f.scale(new T.Vector3(1,1,.81));
    b.turn(f,[[0,.146,ink],[.14,.146,slate],[.155,.188,navy],[.191,.188,steel],
      [.212,.167,navy],[.212,.129,teal],[.24,.125,sea],[.24,0]],20);
    if(!triple&&k<0)wheel(b,local(f,0,0,.327),.217);
    else{
      b.turn(f,[[.236,.099,ochre],[.253,.099,gold],[.274,.077,edge],[.274,0]],12);
      stud(b,local(f,0,0,.275),.05);
    }
  }
}

// Female receiver, gland, tapered pressure tube. All three pipes of the
// battery have their own seats and their own bored ends.
const pitchCentres=[-.535,0,.535];
function pipeSeat(b,x,r,base){
  const f=at(x);
  b.turn(f,[[base-.043,1.12*r,ink],[base+.035,1.12*r,navy],[base+.063,r,slate],
    [base+.063,.86*r,ochre],[base+.081,.91*r,gold],[base+.152,.91*r,edge],
    [base+.17,.823*r,gold],[base+.17,.721*r,deep],[base+.19,.698*r,teal],
    [.636,.609*r,sea],[.655,.669*r,deep],[.745,.669*r]],24);
}
function singleBody(b){
  pins(b,false);
  b.loft(at(),barrelCase,[[-.535,.275,.232,navy],[-.504,.327,.279,slate],
    [-.433,.363,.315,deep],[-.401,.363,.315,shade],[-.346,.39,.346,ivory],
    [.145,.368,.329,white],[.23,.326,.29,ivory],[.254,.296,.26]],navy,ivory);
  // Back access cover and horizontal grille.
  b.loft(at(0,0,-.53,0,PI),barrelCase,[[0,.261,.212,teal],[.034,.224,.174]],undefined,teal);
  for(const y of [-.069,.018,.105])
    b.loft(at(0,y,-.57,0,PI),roundRect,[[-.01,.161,.024,steel],[.015,.145,.023]],undefined,ink);
  // Gold spine over the folded cream casing, gunmetal inlay and beacon.
  b.loft(at(),roundRect,[[-.466,.154,.058,ochre,.286],[-.36,.193,.068,gold,.312],
    [.078,.156,.069,edge,.31],[.18,.099,.027,gold,.299]],gold,gold);
  b.loft(at(),roundRect,[[-.372,.097,.033,navy,.358],[-.047,.084,.037,slate,.361],
    [.029,.056,.024,navy,.352]],slate,navy);
  pipeSeat(b,0,.26,.248);
  const post=upright(0,.366,-.207);
  b.turn(post,[[0,.102,navy],[.071,.102,steel],[.084,.073,slate],[.159,.073]],16);
  const f=at(0,.539,-.185);
  b.turn(f,[[-.175,0,navy],[-.175,.116,slate],[-.119,.175,navy],[.053,.175,ink],
    [.074,.166,ochre],[.087,.178,gold],[.123,.178,edge],[.137,.165,red],
    [.137,.149,wine],[.124,.135,ink],[.105,.135]],24);
  for(const k of sides){
    const f=at(k*.173,.54,-.195,0,k*H);
    b.turn(f,[[-.021,.064,slate],[.01,.056,gold],[.01,0]],12);
    stud(b,local(f,0,0,.01),.028);
  }
}
function signalLens(b){
  const f=at(0,.539,-.185);
  b.turn(f,[[.098,.137,0x782115],[.125,.128,0xb42718],[.133,.108,0xfb4b26],[.139,0]],24);
  // Fresnel centre with a ring of six brighter emitters.
  const hot=new T.Color(1,3.8,2.3);
  b.turn(f,[[.139,.046,hot],[.143,0]],16);
  for(let j=0;j<6;j++){
    const a=j*PI/3;
    b.turn(local(f,.082*Math.cos(a),.082*Math.sin(a),.136),[[0,.024,hot],[.007,0]],8);
  }
}
function tripleBody(b){
  pins(b,true);
  const shell=[[-.86,-1],[.86,-1],[1,-.59],[1,.39],[.93,.76],[.77,1],[-.77,1],[-.93,.76],[-1,.39],[-1,-.59]];
  b.loft(at(),shell,[[-.297,.669,.214,deep],[-.254,.754,.269,teal],[-.18,.775,.294,navy],
    [.082,.776,.294,slate],[.143,.739,.271,navy]],teal,navy);
  for(const x of pitchCentres){
    const f=at(x);
    b.loft(f,barrelCase,[[-.204,.201,.236,shade],[-.127,.258,.315,ivory],
      [.149,.253,.304,white],[.225,.225,.26,ivory]],ivory,ivory);
    pipeSeat(b,x,.198,.221);
    b.turn(f,[[.465,.135,steel],[.478,.156,alloy],[.533,.156,steel],[.551,.138]],18);
  }
  const f=at(0,0,.027);
  b.plate(f,[[-.8,.235],[.8,.235],[.734,.362],[.38,.381],[.291,.491],[-.291,.491],[-.38,.381],[-.734,.362]],
    .344,.029,gold,edge,.049);
  b.plate(local(f,0,.379,.193),[[-.349,-.096],[.349,-.096],[.283,.083],[-.283,.083]],
    .099,.021,navy,slate);
  b.plate(local(f,0,.377,.244),[[-.307,-.068],[.307,-.068],[.263,.062],[-.263,.062]],
    .02,.006,wine,rubber);
  for(const k of sides)stud(b,local(f,k*.606,.312,.172),.036);
}
function tripleSignals(b){
  for(const x of [.182,0,-.182]){
    b.loft(at(x,.404,.276),roundRect,[[0,.078,.049,0x9a4834],[.017,.074,.043,white],[.022,.064,.035]],undefined,new T.Color(1,2.6,1.7));
  }
}

// The lip is z=0 in the outlet frame. The light is a narrow tell on
// the outside of the barrel. The open throat stays dark even at full power.
function nozzle(b,x,r){
  const f=at(x);
  b.turn(f,[[-.275,.672*r,deep],[-.262,.776*r,slate],[-.23,.776*r,navy],
    [-.219,.706*r,teal],[-.163,.706*r,ink],[-.154,.878*r,ochre],
    [-.124,r,gold],[-.036,r,edge],[-.01,.918*r,gold],[-.01,.73*r,ochre],
    [-.021,.697*r,rubber],[-.021,.677*r,alloy],[0,.633*r,steel],
    [0,.571*r,ink],[-.043,.548*r,0x081320],[-.246,.495*r,0x030816],
    [-.246,0]],28);
  bolts(b,local(f,0,0,-.009),.815*r,6,.069*r);
}
function nozzleTell(b,x,r){
  b.turn(at(x),[[-.211,.722*r,0xff9a64],[-.169,.722*r]],24);
  b.turn(at(x),[[-.034,.55*r,0xffb884],[-.059,.537*r]],28);
}

// Low deck clearance. A double volute wraps forward into the
// trunnions of one large sweeping outlet, beneath a striped rotary cap.
function rotaryPump(b){
  bearing(b,true);
  const f=upright();
  b.turn(f,[[.29,.487,deep],[.369,.562,teal],[.59,.546,sea],[.738,.469,navy],
    [.766,.441,slate],[.766,.39,ink],[.814,.39,navy],[.845,.366,teal],[.858,0]],28);
  for(const k of sides){
    // Fairings curve tightly over the return pipes. The leading ends
    // lift apart and leave a channel for the tilting nozzle.
    pipe(b,[[k*.15,.49,-.345],[k*.15,.49,-.683],[k*.57,.49,-.683],
      [k*.57,.49,.427],[k*.19,.49,.427]],.116,teal);
    for(const z of [-.324,.239])collar(b,at(k*.57,.49,z),.145,.089);
    collar(b,at(k*.36,.49,-.683,0,H),.142,.084,slate);

    const plate=at(k*.512,.661,-.05,0,k*H);
    // Each plate is drawn looking out along its own side.
    const points=[[-.48,-.147],[.408,-.147],[.546,-.032],[.444,.113],
      [.15,.217],[-.165,.21],[-.391,.143],[-.531,.036]];
    const cheek=k===1?points:points.map(([x,y])=>[-x,y]).reverse();
    b.plate(plate,cheek,.289,.043,ivory,white,.074);
    const accent=[[-.464,-.04],[.409,-.04],[.455,.01],[.375,.076],[.117,.164],[-.166,.159],[-.391,.083]];
    b.plate(local(plate,0,.019,.12),k===1?accent:accent.map(([x,y])=>[-x,y]).reverse(),.134,.028,gold,edge,.054);
    for(const z of [-.274,-.127,.02]){
      const vent=at(k*.698,.724,z-.043,0,k*H,k*-.38);
      b.loft(vent,roundRect,[[-.01,.036,.059,ochre],[.019,.025,.049]],undefined,navy);
    }
    const axle=at(k*.315,.55,.464,0,k*H);
    b.turn(axle,[[-.104,.131,ink],[.227,.131,navy],[.264,.171,slate],
      [.293,.171,alloy],[.31,.145,navy],[.31,.105,teal],[.336,.094,sea],[.336,0]],18);
    stud(b,local(axle,0,0,.34),.062);
  }
  waterColumn(b,0,-.059,.762,.119,.37);
  const cap=upright(0,0,-.059);
  b.turn(cap,[[.786,.341,ink],[.861,.353,ochre],[.881,.387,gold],
    [.919,.387,edge],[.949,.355,gold],[.949,.269,ochre],[.922,.242,navy],
    [.922,.175,ink],[.936,.16,navy],[.936,0]],28);
  bolts(b,upright(0,.949,-.059),.308,6,.034);
  for(const k of sides){
    const rail=at(k*.252,.754,-.606,0,k*-.29);
    b.plate(rail,[[-.079,-.217],[.079,-.217],[.069,.141],[-.059,.141]],.09,.021,gold,edge);
    stud(b,local(rail,0,.044,.046),.043);
  }
  pipe(b,[[-.252,.703,-.613],[-.252,.909,-.613],[.252,.909,-.613],[.252,.703,-.613]],.047,navy);
  collar(b,at(0,.909,-.613,0,H),.066,.291,teal);
}
function rotarySignals(b){
  const f=upright(0,0,-.059);
  b.turn(f,[[.936,.156,0xc84029],[.972,.136,white],[.991,.081,new T.Color(1,3.8,2.3)],[.995,0]],24);
  for(let i=0;i<3;i++)b.turn(f,[[.929,.231,0xffffff],[.929,.18]],8,.16+i*TAU/3,1.71);
}
function rotarySpout(b){
  b.loft(at(),barrelCase,[[-.205,.245,.174,navy],[-.077,.304,.214,slate],
    [.061,.308,.211,navy],[.137,.257,.196,deep]],navy,deep);
  b.turn(at(),[[.072,.211,ochre],[.096,.244,gold],[.145,.244,edge],[.164,.213,navy],
    [.164,.189,teal],[.314,.171]],24);
  // Raised sight on the top face so the spray bearing reads from above.
  b.loft(at(),roundRect,[[-.157,.099,.044,ivory,.193],[.066,.067,.039,white,.218],
    [.164,.036,.023,ivory,.223]],ivory,white);
}

export function createCannon(parent,c){
  const rotor=c.kind==='rotor',triple=c.kind==='triple',key='Summit '+c.kind;
  const reach=rotor?1:.95,level=rotor?c.beat.level:1.35,pivot=rotor?.464:0;
  const foot=joint(parent,key+' cannon',c.x,c.y,c.z),turn=joint(foot,'Swivel');
  const gun=joint(turn,'Trunnion',0,level,pivot);
  const outlet=joint(gun,'Muzzle',0,0,reach-pivot);
  const light=new T.MeshBasicMaterial({color:0xff3017,vertexColors:true});
  const band=new T.MeshBasicMaterial({color:0xff3416,vertexColors:true});
  const base=fit(foot,'Summit foundation',foundation);
  const lamps=fit(foot,'Summit running lights',belt,band);
  if(rotor)base.scale.y=lamps.scale.y=.54;
  fit(turn,key+' swivel',rotor?rotaryPump:b=>yoke(b,triple));
  fit(gun,key+' receiver',rotor?rotarySpout:triple?tripleBody:singleBody);
  const beacon=fit(rotor?turn:gun,key+' beacon',rotor?rotarySignals:triple?tripleSignals:signalLens,light);
  // Each round discharges one bar. Only the small display owns a draw range.
  if(triple)beacon.geometry=beacon.geometry.clone();
  const centres=triple?pitchCentres:[0],r=triple?.225:rotor?.298:.262;
  fit(outlet,key+' flanges',b=>{for(const x of centres)nozzle(b,x,r)});
  fit(outlet,key+' pressure bands',b=>{for(const x of centres)nozzleTell(b,x,r)},light);
  turn.rotation.y=c.face;
  // The rules use aimAt (high, .95 m) even for the rotor's exceptional
  // bypass jet. Only that jet opens the telescoping emergency riser.
  const riser=rotor?fit(foot,'Summit emergency riser',b=>{
    b.turn(upright(),[[0,.41,navy],[.13,.41,steel],[.16,.344,alloy],
      [.79,.344,slate],[.81,.393,gold],[.9,.393,navy],[.9,0]],24);
  }):null;
  if(riser){riser.position.y=.206;riser.visible=false}
  let snapTime=0,snapYaw=0,snapPitch=0,drop=0,elevation=0;
  function update(dt,time,blink,flick,bypass,viewer,origin){
    const t=c.off?c.offT:0,dead=t>1.2;
    const shake=t>.4&&!dead?Math.sin(time*60)*.12:0;
    if(bypass){
      snapTime=.3;
      snapYaw=Math.atan2(c.muzzle.x-c.x,c.muzzle.z-c.z);
      snapPitch=c.pitch;
    }
    snapTime=c.off||c.mode!=='rest'?0:Math.max(0,snapTime-dt);
    const snap=snapTime>0;
    if(rotor){
      const lift=snap?1:T.MathUtils.damp(turn.position.y/(1.35-level),0,20,dt);
      turn.position.y=lift<.002?0:lift*(1.35-level);
      riser.visible=turn.position.y>0;riser.scale.y=lift;
    }
    // Take up slack while resting. Once a trajectory exists its aim
    // already includes the game's smoothing and final lock sample.
    const idle=viewer&&!rotor&&(c.mode==='rest'||c.mode==='tell'&&!c.aim)&&!c.act.done;
    let yaw=c.yaw,pitch=c.pitch;
    if(idle&&(c.t>0||c.mode==='tell')){
      const dx=viewer.x-origin-c.x,dz=viewer.z-c.z;
      yaw=Math.atan2(dx,dz);
      pitch=Math.atan2(c.y+level-viewer.y-.55,Math.max(.6,Math.hypot(dx,dz)-reach));
    }
    if(snap){yaw=snapYaw;pitch=snapPitch}
    const live=c.aim||rotor&&!c.off||snap;
    const delta=yaw-turn.rotation.y;
    turn.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(live?1:1-Math.exp(-12*dt))+shake;
    drop=T.MathUtils.damp(drop,dead?1:0,dead?5:15,dt);
    if(live&&!c.off)drop=0;
    if(rotor&&!snap)pitch=0;
    // Elevation is carried by the slotted cheeks. Counter-translate
    // about the exit plane, so changing pitch cannot lower or shorten
    // a shot. Beyond the travel of the yoke the nozzle swivels in its
    // own socket. On power loss the pin settles and the gun tips freely.
    const distance=(snap?.95:reach)-pivot;
    outlet.position.z=distance;
    const tilt=T.MathUtils.clamp(pitch,-.19,.19);
    elevation=live?tilt:T.MathUtils.damp(elevation,tilt,12,dt);
    gun.rotation.x=elevation+((rotor?.41:.57)-elevation)*drop;
    gun.position.y=level+distance*Math.sin(elevation)*(1-drop);
    // The dead carriage runs to the forward stop, clearing the badge
    // and base lip as the nose drops. No travel along a live trajectory.
    gun.position.z=pivot+distance*(1-Math.cos(elevation))*(1-drop)+(rotor?.035:.07)*drop;
    outlet.rotation.x=(pitch-tilt)*(1-drop);
    const armed=c.mode==='lock'||c.mode==='fire'||c.mode==='sweep'||snap;
    // Match the gallery sight even while the servo is catching up.
    const swivel=c.kind==='swivel',tracking=c.mode==='tell'&&(!swivel||c.aim&&!c.preview?.blocked);
    const tellColor=blink&&!swivel?0xffffff:0xff9017;
    const color=dead?0x24333d:flick||armed?0xffffff:tracking?tellColor:0xff571a;
    light.color.setHex(color);
    band.color.setHex(dead||flick?0x1c2638:armed?0xffb222:tracking?color:0xff3315);
    if(c.roof&&!c.off){
      light.color.multiplyScalar(.06+.94*c.pressure);
      band.color.multiplyScalar(.09+.91*c.pressure);
    }
    if(triple){
      const bars=c.mode==='fire'?Math.min(3,c.left+(c.t<.075?1:0)):3;
      beacon.geometry.setDrawRange(0,beacon.geometry.index.count/3*bars);
    }
  }
  return {update};
}
