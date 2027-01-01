// Physical plant above the rail. Positions, rail limits, pressure and broken
// glass are all read from the encounter. No view timers drive gameplay.
import {registerRaceStream,registerExactInstanceFrustum} from './works-occlusion.js?v=0.1731.0-dev';
import * as T from './vendor/three.module.min.js';
import {finishBatch} from './enemy-finishes.js?v=0.386.0-dev';
import {box,group,rod,ring,ball,bake,part} from './models.js?v=0.1731.0-dev';

const navy=0x19364e,ink=0x10273a,steel=0x466c84,alloy=0xb4ced4,ivory=0xfff0ce,
  gold=0xffb51e,ochre=0xd77912,teal=0x087387,blue=0x199eb0;
const sides=[-1,1],up=new T.Vector3(0,1,0),ease=T.MathUtils.smoothstep;
function between(g,c,a,b,r){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a)),m=rod(g,c,...a,r,v.length());
  m.position.addScaledVector(v,.5);m.quaternion.setFromUnitVectors(up,v.normalize());return m;
}
function cast(g,name,corners){
  const m=bake(g,corners);m.name=name;m.castShadow=m.receiveShadow=true;return m;
}
function line(g,c,pts,r){
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i];
    between(g,c,a,b,r);
    if(i>1)ball(g,c,...a,r*1.06);
    const length=Math.hypot(...b.map((v,j)=>v-a[j]));
    for(let k=1,n=Math.ceil(length/2.6);k<n;k++){
      const at=u=>a.map((v,j)=>v+(b[j]-v)*u);
      between(g,navy,at(k/n-.13/length),at(k/n+.13/length),r*1.29);
      between(g,ivory,at(k/n-.045/length),at(k/n+.045/length),r*1.31);
    }
  }
}
// Water-filled sight strip in a recessed service pipe. The water retreats
// from a broken end towards the cannon, leaving the steel cradle intact.
function run(parent,fix,points,r,glow){
  if(fix)line(fix,teal,points,r);
  const skin=glow(0x52efff),spans=[];let length=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    const v=new T.Vector3(...b).sub(new T.Vector3(...a)),n=v.length();
    const h=Math.abs(v.y)>.01?[0,0,r*.92]:[0,r*.92,0];
    const p=new T.Vector3(...a).add(new T.Vector3(...h));
    const m=between(parent,skin,p.toArray(),p.clone().add(v).toArray(),r*.29);
    spans.push({m,p,v,n,start:length});length+=n;
  }
  return drain=>{
    for(const {m,p,v,n,start} of spans){
      const t=T.MathUtils.clamp((length*drain-start)/n,0,1);
      m.visible=t<1;m.scale.y=1-t;m.position.copy(p).addScaledVector(v,.5+t*.5);
    }
  };
}
function pontoonDeck(g,boards,b,count=11){
  const w=b.w/2,half=(count-1)/2;
  box(g,navy,0,-.3,0,b.w,.44,b.d,.11);
  box(g,ochre,0,-.125,0,b.w+.01,.2,b.d+.01,.07);
  box(g,steel,0,-.052,0,b.w-.33,.085,b.d-.27);
  for(let i=-half;i<=half;i++){
    const z=i*.397;
    box(boards,[0xffca82,0xf5ae62,0xf9b970,0xffcc8b][(i+half)%4],0,-.024,z,b.w-.86,.048,.369);
    for(const k of sides)rod(g,steel,k*(w-.63),.003,z,.044,.012);
  }
}
function pontoonEdging(g,b,k){
  box(g,gold,0,-.016,k*(b.d/2-.165),b.w-.1,.04,.31);
  box(g,gold,k*(b.w/2-.18),-.014,0,.33,.04,b.d-.42);
}
function pontoon(root,fix,b,O,y,level){
  const g=group(root),x=b.x-O,w=b.w/2,d=b.d/2,mid=(b.min+b.max)/2,len=b.max-b.min+b.d+1;
  g.name='Guided pontoon';
  pontoonDeck(g,g,b);
  for(const k of sides){
    pontoonEdging(g,b,k);
    const X=x+k*(w+.18),z0=mid-len/2,z1=mid+len/2;
    between(fix,navy,[X,y+.61,z0],[X,y+.61,z1],.12);
    between(fix,alloy,[X,y+.693,z0],[X,y+.693,z1],.064);
    for(const z of [z0,z1]){
      rod(fix,teal,X,y+.08,z,.22,1.63);rod(fix,gold,X,y+.91,z,.27,.19);
      rod(fix,ink,X,y+.61,z,.31,.28).rotation.x=Math.PI/2;
      rod(fix,ivory,X,y+.61,z,.18,.32).rotation.x=Math.PI/2;
    }
    // Buoyancy drums, corner struts, articulated guide shoes. Keep a
    // continuous swim lane under the raised service floor.
    const Y=y-level;
    rod(g,blue,k*(w-.72),Y+.11,0,.465,b.d-.06).rotation.x=Math.PI/2;
    for(const end of sides){
      const z=end*(d-.44),u=k*(w-.72);
      rod(g,navy,u,Y+.11,z,.504,.26).rotation.x=Math.PI/2;
      rod(g,gold,u,Y+.11,z+end*.43,.38,.17).rotation.x=Math.PI/2;
      box(g,teal,u,Y/2,z,.24,-Y-.6,.26);
      between(g,alloy,[u,Y+.38,z],[u,-.45,-z],.084);
      box(g,gold,k*(w-.14),-.12,z,.46,.24,.59,.04);
      box(g,ivory,k*(w-.16),.014,z,.27,.035,.38);
    }
  }
  cast(g,'Timber grid and twin hulls');
  const shoes=group(root);
  for(const k of sides)for(const j of sides){
    const a=k*(w+.18),z=j*(d-.44);
    box(shoes,steel,k*(w-.26),.1,z,1.16,.16,.21);
    for(const side of sides){
      rod(shoes,ink,a,side*.288,z,.19,.32).rotation.z=Math.PI/2;
      rod(shoes,gold,a,side*.288,z,.11,.37).rotation.z=Math.PI/2;
    }
    box(shoes,navy,k*(w+.43),0,z,.09,.72,.19);
    box(shoes,alloy,k*(w-.72),.07,z,.14,.85,.13);
  }
  cast(shoes,'Captured guide rollers');
  return ()=>{g.position.set(x,b.h,b.z);shoes.position.set(x,y+.61,b.z)};
}

// The Gap pontoons use the Summit plant's timber treads and twin drums.
// The pile feet stay on the bed while the nested sections extend under the decks.
export function gapPontoonView(live,d){
  const root=group(live),O=d.origin;
  root.name='Canopy Gap guide pontoons';
  const finish=(roughness,metalness)=>new T.MeshStandardMaterial({vertexColors:true,roughness,metalness});
  const timber=finish(.77,0),frame=finish(.52,.29),enamel=finish(.43,.13);
  const updates=d.gapPontoons.map(({deck,guides,freeboard,dryLift,drumScale})=>{
    const berth=group(root,deck.x-O,0,deck.z);
    const hull=group(berth),footings=group(berth);
    const metal=group(hull),boards=group(hull),chassis=group(hull),braces=group(hull,0,-.49,0);
    const drums=group(chassis),bands=group(chassis);
    pontoonDeck(metal,boards,deck,Math.floor((deck.d-.40)/.397));
    const end=deck.d/2-.44,y=-freeboard-.11;
    const shafts=guides.map((pile,i)=>{
      const x=pile.x-deck.x;
      pontoonEdging(metal,deck,sides[i]);
      rod(footings,navy,x,pile.base+.055,0,pile.r+.07,.11);
      const shaft=group(berth,x,pile.base,0);
      for(const [bottom,top,r,c] of [[0,.38,1,navy],[.36,.73,.94,steel],[.71,1,.88,alloy]])
        rod(shaft,c,0,(bottom+top)/2,0,pile.r*r,top-bottom);
      cast(shaft,'Telescoping pile').material=frame;
      rod(drums,blue,x,0,0,.465,deck.d-.06).rotation.x=Math.PI/2;
      rod(bands,steel,x,.47*drumScale,0,.295,.17);
      // Recess the low deck's upper collar into the shallow skirt.
      rod(metal,alloy,x,freeboard>1?-.54:-.44,0,.285,freeboard>1?.24:.16);
      for(const side of sides){
        const z=side*end;
        rod(drums,navy,x,0,z,.504,.26).rotation.x=Math.PI/2;
        rod(drums,gold,x,0,z+side*.34,.38,.17).rotation.x=Math.PI/2;
        box(metal,steel,x,freeboard>1?-.49:-.445,z,.54,.15,.42,.045);
        if(freeboard>1){
          between(braces,teal,[x,y+.80,z],[x,.07,z],.14);
          between(braces,alloy,[x,y+.80,z],[x,-.05,0],.083);
        }
      }
      return shaft;
    });
    drums.scale.y=drumScale;
    cast(boards,'Pontoon treads').material=timber;
    cast(metal,'Pontoon frame and upper collars').material=frame;
    cast(footings,'Pontoon pile footings').material=frame;
    cast(bands,'Pontoon float collars').material=frame;
    if(freeboard>1)cast(braces,'Pontoon struts and braces').material=frame;
    cast(drums,'Pontoon float drums').material=enamel;
    return settleDrums=>{
      const lift=dryLift*settleDrums;
      hull.position.y=deck.h;
      chassis.position.y=y+lift;
      if(freeboard>1)braces.scale.y=1-lift/(-y-.80);
      for(const [i,pile] of guides.entries())shafts[i].scale.y=pile.thickness;
    };
  });
  const sync=()=>{
    // The drums rise out of their dry stops and settle to operating draft.
    const settleDrums=1-ease(d.water.surface,0,1.5);
    for(const update of updates)update(settleDrums);
  };
  sync();
  return sync;
}
function race(root,fix,w,{glow,flow,span,stream}){
  const O=w.d.origin,C=w.d.summitLayout.channel,{x0,x1,z0,z1,water:y,ladder:l}=C;
  const width=x1-x0,depth=z1-z0,mid=(x0+x1)/2;
  const surface=flow.clone();surface.needsUpdate=true;
  // Longitudinal ripples blend into a broad, aerated cross-stream
  // below the pier. Tracers follow the same vector field as a swimmer.
  const geo=new T.PlaneGeometry(width,depth,48,36),uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),v=uv.getY(i);
    uv.setXY(i,6.7*u+.045*Math.sin(29*v+u*5),v*depth/5.2+.17*Math.sin(33*u));
  }
  const sheet=new T.Mesh(geo,new T.MeshBasicMaterial({map:surface,color:0xcef3ff,side:T.DoubleSide}));
  sheet.name='Return water';sheet.rotation.x=-Math.PI/2;sheet.position.set(mid,y,(z0+z1)/2);root.add(sheet);
  const reverse=flow.clone();reverse.needsUpdate=true;
  const strip=new T.PlaneGeometry(width,6,12,6),tint=[],uv2=strip.attributes.uv;
  for(let i=0;i<uv2.count;i++){
    const u=uv2.getX(i),v=uv2.getY(i);
    uv2.setXY(i,v*1.15,u*width/5.2+.055*Math.cos(v*11));
    tint.push(.72,1,1.06,ease(1-v,0,.62)*(1-.76*ease(u,.8,1)));
  }
  strip.setAttribute('color',new T.Float32BufferAttribute(tint,4));
  const outflow=new T.Mesh(strip,new T.MeshBasicMaterial({map:reverse,transparent:true,depthWrite:false,vertexColors:true}));
  outflow.position.set(mid,y+.009,z1-3);outflow.rotation.x=-Math.PI/2;root.add(outflow);
  const slots=12,z=z1-.545;
  for(let i=0;i<slots;i++){
    const x=x0+(i+.5)*width/slots,W=width/slots-.08;
    if(i>=10){box(fix,teal,x,y+.83,z-.035,W,1.8,.12);continue}
    box(fix,ink,x,y+.42,z-.032,W,1.88,.14);
    box(fix,steel,x,y+1.42,z-.074,W,.2,.35);
    for(let k=-3;k<=3;k++)box(fix,k%3?steel:alloy,x+k*(W-.32)/6,y+.45,z-.12,.104,1.78,.22);
    box(fix,ochre,x,y+.52,z-.24,W,.09,.074);
  }
  box(fix,gold,mid,y+1.64,z-.08,width,.19,.41);
  // A recessed wall return with a protected discharge corner.
  const X=x1-.39;
  for(const k of sides){
    const Z=l.z+k*l.half;
    rod(fix,navy,X,(l.y1+l.y0)/2+.38,Z,.105,l.y1-l.y0+.76);
    rod(fix,gold,X,l.y1+.33,Z,.115,.89);
    between(fix,gold,[X,l.y1+.74,Z],[x1+.26,l.y1+.74,Z],.12);
    rod(fix,ochre,x1+.26,l.y1+.37,Z,.1,.74);
    for(let j=0;j<3;j++)box(fix,steel,x1-.18,l.y1-.25-j*1.3,Z,.52,.18,.14);
  }
  for(let i=0;i<11;i++)rod(fix,i%3?ivory:gold,X,l.y1-.13-.38*i,l.z,.074,l.half*2).rotation.x=Math.PI/2;
  // Only the two fixed spans at each outlet. Bleed and rupture jets move.
  function outlet(){
    const g=stream();
    for(const m of g.children)registerRaceStream(m);
    return g;
  }
  for(const b of w.floats){
    const x=b.x-O;
    for(const end of sides){
      const X=x+end*2.22;
      line(fix,teal,[[X,y+2.72,z0+.39],[X,y+4.26,z0+.39],[X,y+4.26,z0-.23]],.335);
      rod(fix,gold,X,y+3.38,z0+.39,.439,.17);
      rod(fix,alloy,X,y+3.6,z0+.39,.394,.14);
      rod(fix,navy,X,y+4.26,z0+.17,.61,.32).rotation.x=Math.PI/2;
    }
    box(fix,navy,x,y+1.27,z0+.2,6.9,3.11,.53,.09);
    box(fix,gold,x,y+2.89,z0+.29,7.22,.24,.76,.085);
    for(let k=-2;k<=2;k++){
      const a=x+1.24*k;
      rod(fix,steel,a,y+1.75,z0+.57,.68,.67).rotation.x=Math.PI/2;
      rod(fix,ink,a,y+1.75,z0+.89,.565,.11).rotation.x=Math.PI/2;
      ring(fix,ivory,a,y+1.75,z0+.94,.566,.065);
      span(outlet(),[a,y+1.75,z0+.81],[a,y+1.31,z0+1.88],.58);
      span(outlet(),[a,y+1.32,z0+1.86],[a,y-.28,z0+2.86],.55);
      ball(fix,0xbbefff,a,y+.03,z0+2.71,.59,.105,.79);
    }
  }
  // Rub rails, wet waterline and fenders on the masonry island. They
  // distinguish the fixed refuge from the two sliding timber grids.
  const [a,b,n,s,h]=C.pier;
  for(const dir of sides){
    const x=dir>0?b:a,Z=dir>0?s:n;
    box(fix,teal,x,(h+y)/2,(n+s)/2,.12,h-y-.32,s-n);
    box(fix,navy,x,h-.25,(n+s)/2,.16,.21,s-n);
    box(fix,steel,x,y+.16,(n+s)/2,.17,.11,s-n);
    for(let i=0;i<4;i++){
      const u=n+.47+i*3;
      box(fix,ink,x+dir*.12,y+1.22,u,.28,1.98,.44,.095);
      box(fix,gold,x+dir*.12,y+1.89,u,.296,.235,.455);
      box(fix,ivory,x+dir*.12,y+1.66,u,.296,.12,.455);
    }
    box(fix,navy,mid,h-.21,Z,b-a,.36,.18);
    box(fix,teal,mid,y+.42,Z,b-a,.54,.13);
    box(fix,ivory,mid,h-.045,Z,b-a,.12,.22);
    const bank=dir>0?x1:x0;
    box(fix,navy,bank,h-.29,(z0+z1)/2,.16,.4,depth);
    box(fix,teal,bank,y+.35,(z0+z1)/2,.16,.53,depth);
    const cap=dir>0?.3:-.3;
    for(let j=-2;j<=2;j++)
      box(fix,steel,mid+.86*j,(h+y)/2,Z+dir*.045,.18,h-y-.28,.075).rotation.z=cap;
  }
  const floating=w.floats.map(b=>pontoon(root,fix,b,O,y,w.cannons[1].y+.04));
  const count=260,marks=new T.InstancedMesh(new T.SphereGeometry(1,6,4),glow(0xd8ffff,.68),count);
  marks.name='Surface drift';marks.frustumCulled=false;marks.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(marks);
  const tmp=new T.Object3D(),particles=[],envelope=new T.Box3();
  const publishBounds=registerExactInstanceFrustum(marks);
  function spawn(p,i,first){
    p.x=O+x0+.3+((i*7.1134+p.n*5.37)%(width-.6));p.n++;
    p.z=z0+1+(first?(i*1.3415)%(depth-2):0);p.age=first?1:0;
  }
  for(let i=0;i<count;i++){const p={n:0};spawn(p,i,true);particles.push(p)}
  return dt=>{
    for(const update of floating)update();
    reverse.offset.y=(reverse.offset.y-dt*1.42)%1;
    surface.offset.y=(surface.offset.y+dt*1.19)%1;
    envelope.makeEmpty();let extent=0;
    for(let i=0;i<count;i++){
      const p=particles[i],v=w.current(p);p.age+=dt;p.x+=dt*v.x;p.z+=dt*v.z;
      if(p.z>z-.56)p.z=z-.56;
      const x=p.x-O;
      if(x>x1-.42||p.age>9||x>C.pier[0]&&x<C.pier[1]&&p.z>C.pier[2]&&p.z<C.pier[3])spawn(p,i,false);
      const r=(.016+.014*(i%4))*ease(p.age,0,.3)*(1-ease(p.age,7,9));
      tmp.position.set(p.x-O,y+.016,p.z);tmp.rotation.y=Math.atan2(v.x,v.z);
      tmp.scale.set(r,.014,r*(1+Math.hypot(v.x,v.z)*(.47+.29*(i%5))));
      tmp.updateMatrix();marks.setMatrixAt(i,tmp.matrix);
      envelope.expandByPoint(tmp.position);extent=Math.max(extent,Math.abs(tmp.scale.x),Math.abs(tmp.scale.y),Math.abs(tmp.scale.z));
    }
    marks.instanceMatrix.needsUpdate=true;publishBounds(envelope.expandByScalar(extent+.02));
  };
}

function gallery(fix,b,O,i){
  const x=b.x-O,z=b.z,w=b.w,d=b.d,h=b.thickness,y=b.h,Y=y-h;
  box(fix,navy,x,Y+h/2,z,w-.11,h-.06,d-.11,.08);
  box(fix,steel,x,y-.16,z,w,.25,d,.075);
  // Louvered plant behind the braced bays. The grate's rim and tread tops
  // meet the same corners as the full, solid equipment enclosure.
  for(let turn=0;turn<2;turn++)for(const k of sides){
    const a=(turn?w:d)/2*k,l=turn?d:w,n=Math.ceil(l/2.62);
    const pt=(u,v,o=0)=>turn?[x+a+o*k,Y+v,z+u]:[x+u,Y+v,z+a+o*k];
    const plank=(c,u,v,W,H,D,off=0)=>box(fix,c,...pt(u,v,off),turn?D:W,H,turn?W:D);
    plank(ink,0,h*.46,l-.24,h-.5,.06,-.04);
    plank(gold,0,h-.15,l,.17,.08);
    plank(steel,0,.11,l,.2,.1);
    for(let j=0;j<n;j++){
      const u=l*((j+.5)/n-.5),L=l/n;
      for(let r=1;r<4;r++)plank(teal,u,.21+r*(h-.58)/4,L-.14,.086,.065);
      plank(alloy,u-L*.5+.065,h*.48,.13,h-.24,.11);
      const sign=(j+i)%2?1:-1;
      if(h>1.4)between(fix,steel,pt(u-sign*(L/2-.14),.18),pt(u+sign*(L/2-.14),h-.26),.082);
      plank(ivory,u,h-.15,.38,.18,.09);
    }
  }
  for(let k=0,n=Math.ceil(d/.42);k<n;k++){
    const a=z+(k+.5-n/2)*d/n;
    box(fix,k%3?0x80a5af:0x7197a5,x,y-.04,a,w-.52,.08,d/n-.03);
    for(const s of sides)box(fix,navy,x+s*(w/2-.63),y+.002,a,.32,.01,.085);
  }
  for(const k of sides){
    box(fix,gold,x+k*(w/2-.12),y-.02,z,.24,.052,d);
    box(fix,ivory,x,y-.019,z+k*(d/2-.095),w-.52,.05,.19);
  }
}
// Turned cannon pedestal. Exactly the 4,080 corners of the former stacked rods,
// so both plant bakes keep their indexed corner counts, draws and casters.
function post(fix,c){
  const {x,y,z,riser:h}=c,tau=2*Math.PI,n=32;
  let P=[],N=[],I=[];
  const vertex=(px,py,pz,nx,ny,nz)=>{
    const l=Math.hypot(nx,ny,nz);P.push(px,py,pz);N.push(nx/l,ny/l,nz/l);
  };
  const mount=paint=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
    g.setIndex(I);part(fix,g,paint,x,y,z);P=[];N=[];I=[];
  };
  // Radius, height, paint of the band ending here, rolled edge. A rolled
  // edge borrows the normals of its two neighbours.
  const profile=[[1.19,0],[1.19,.085,steel],[1.165,.11,steel,1],[1.13,.11,steel],
    [1.13,.235,ochre],[1.108,.262,ochre,1],[1.055,.278,ochre],[1.055,h-.345,navy],
    [1.108,h-.325,ivory],[1.13,h-.298,ivory,1],[1.13,h-.185,ivory],[1.095,h-.165,ivory],
    [1.175,h-.165,gold],[1.2,h-.14,gold,1],[1.2,h-.055,gold],[1.172,h-.03,gold,1],
    [1.06,h,navy],[0,h,navy]];
  const face=j=>{
    const [r,v]=profile[j-1],[R,V]=profile[j];
    return [V-v,r-R].map(k=>k/Math.hypot(V-v,r-R));
  };
  for(let j=1;j<profile.length;j++){
    const [r,v]=profile[j-1],[R,V,paint,rolled]=profile[j],at=P.length/3;
    for(const [q,height,[out,rise]] of [[r,v,face(rolled?j-1:j)],[R,V,face(rolled?j+1:j)]])for(let i=0;i<n;i++){
      const a=i*tau/n,s=Math.sin(a),k=Math.cos(a);
      vertex(q*s,height,q*k,out*s,rise,out*k);
    }
    for(let i=0;i<n;i++){
      const o=(i+1)%n;
      I.push(at+i,at+o,at+n+i);
      if(R)I.push(at+n+i,at+o,at+n+o);
    }
    if(profile[j+1]?.[2]!==paint)mount(paint);
  }
  // Eight cast ribs, half round across and feathered into the barrel at both
  // ends. Their edges sit just below its facets.
  const foot=.27,head=h-.34,ramp=.2*(head-foot);
  for(let i=0;i<8;i++){
    const a=i*tau/8,at=P.length/3,S=Math.sin(a),K=Math.cos(a);
    vertex(1.043*S,foot,1.043*K,S,-.35,K);
    for(const v of [foot+ramp,head-ramp])for(let j=0;j<6;j++){
      const q=j/2.5-1,b=a+.105*q,r=1.043+.078*Math.cos(Math.PI*q/2);
      const lean=.078*Math.PI/.21*Math.sin(Math.PI*q/2)/r,s=Math.sin(b),k=Math.cos(b);
      vertex(r*s,v,r*k,s+lean*k,0,k-lean*s);
    }
    vertex(1.043*S,head,1.043*K,S,.35,K);
    for(let j=1;j<6;j++)I.push(at,at+j+1,at+j,at+j,at+j+1,at+j+6,
      at+j+6,at+j+1,at+j+7,at+j+6,at+j+7,at+13);
  }
  mount(teal);
  // Crowned hex heads retain the bearing collar, one between each pair of
  // ribs. Up here they clear the service main and both floor-level returns.
  for(let i=0;i<8;i++){
    const a=(i+.5)*tau/8,s=Math.sin(a),k=Math.cos(a);
    const bolt=(out,r,b,no,nr,nb=b)=>{
      const u=r*Math.cos(b),d=nr*Math.cos(nb);
      vertex(out*s+u*k,h-.2415+r*Math.sin(b),out*k-u*s,no*s+d*k,nr*Math.sin(nb),no*k-d*s);
    };
    for(let j=0;j<6;j++){
      const b=j*tau/6,e=b+tau/6,at=P.length/3;
      for(const out of [1.118,1.152])for(const q of [b,e])bolt(out,.046,q,0,1,b+tau/12);
      I.push(at,at+1,at+2,at+2,at+1,at+3);
    }
    const at=P.length/3;
    for(let j=0;j<6;j++)bolt(1.152,.046,j*tau/6,1,.35);
    bolt(1.162,0,0,1,0);
    for(let j=0;j<6;j++)I.push(at+j,at+(j+1)%6,at+6);
  }
  mount(steel);
}
// West-bank sluice. Four indexed batches share the park's coating shader and
// existing local reflection cards. All profiles are in metres, facing local +Z.
function sluiceCasting(fix,rot,needle,yaw,plant,main){
  const PI=Math.PI,tau=2*PI,half=PI/2;
  const finish=(hex,m,r)=>[new T.Color(hex),Math.round(255*m),Math.round(255*r)];
  const seal=finish(0x101e2b,0,.79),iron=finish(0x2c465d,.48,.52),
    body=finish(0x134863,.04,.44),sea=finish(0x107f91,.02,.36),lip=finish(0x2399a6,.03,.33),
    rim=finish(0xf33c20,.02,.29),oxide=finish(0xa5231c,.02,.41),
    cap=finish(0xffb124,.02,.33),bronze=finish(0xf5b450,.76,.31),
    steel=finish(0x93adbc,.78,.38),bright=finish(0xd6e3ea,.83,.25),
    face=finish(0xfff3d6,0,.54),mark=finish(0x10263a,0,.58);
  const material=finishBatch();
  material.name='Summit sluice · enamel and turned metal';
  const frame=(x=0,y=0,z=0,rx=0,ry=0,rz=0)=>new T.Matrix4()
    .makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z);
  const p=new T.Vector3(),normal=new T.Vector3();
  const P=[],N=[],C=[],MR=[],I=[];
  function vertex(f,x,y,z,a,b,c,[color,m,r]){
    p.set(x,y,z).applyMatrix4(f);normal.set(a,b,c).transformDirection(f);
    P.push(p.x,p.y,p.z);N.push(normal.x,normal.y,normal.z);
    C.push(color.r,color.g,color.b);MR.push(m,r);
  }
  function stitch(a,b,n){
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      I.push(a+i,a+j,b+i,b+i,a+j,b+j);
    }
  }
  function mount(parent,name){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
    g.setAttribute('color',new T.Float32BufferAttribute(C,3));
    g.setAttribute('parkMR',new T.Uint8BufferAttribute(MR,2,true));
    g.setIndex(I);g.computeBoundingSphere();
    const mesh=part(parent,g,material);mesh.name=name;
    P.length=N.length=C.length=MR.length=I.length=0;
  }
  // [depth, radius, finish of next band]. Return down the inner wall
  // for a hollow turned part. Flat-sided nuts need distinct facet normals.
  function lathe(f,profile,n=24){
    const ring=[];
    for(let i=0;i<n;i++)ring.push([Math.cos(i*tau/n),Math.sin(i*tau/n)]);
    for(let i=1;i<profile.length;i++){
      const [z,r,color]=profile[i-1],[Z,R]=profile[i],a=P.length/3;
      const dz=Z-z,dr=r-R;
      if(n===6&&dz){
        for(let j=0;j<n;j++){
          const u=ring[j],v=ring[(j+1)%n],k=P.length/3;
          for(const [d,s] of [[z,r],[Z,R]])for(const [x,y] of [u,v])
            vertex(f,x*s,y*s,d,(u[0]+v[0])*dz,(u[1]+v[1])*dz,2*dr,color);
          I.push(k,k+1,k+2,k+2,k+1,k+3);
        }
      }else if(!r||!R){
        vertex(f,0,0,r?Z:z,0,0,dr,color);
        for(const [x,y] of ring)vertex(f,x*(r||R),y*(r||R),r?z:Z,0,0,dr,color);
        for(let j=0;j<n;j++){
          const b=a+1+j,c=a+1+(j+1)%n;
          I.push(a,r?b:c,r?c:b);
        }
      }else{
        for(const [d,s] of [[z,r],[Z,R]])for(const [x,y] of ring)
          vertex(f,x*s,y*s,d,x*dz,y*dz,dr,color);
        stitch(a,a+n,n);
      }
    }
  }
  // Rolled corners around the perimeter and a second radius across the
  // plate thickness. A narrow waist can flare out to a wider foot.
  function plate(f,w,h,d,r,b,color,flare=0){
    const count=r<.12?1:3,n=4*(count+1);
    let previous;
    for(const [z,inset,angle] of [[-d/2,b,-half],[-d/2+b,0,0],[d/2-b,0,0],[d/2,b,half]]){
      const start=P.length/3;
      for(let k=0;k<4;k++)for(let i=0;i<=count;i++){
        const a=(k+i/count)*half,x=Math.cos(a),y=Math.sin(a);
        const Y=(k<2?1:-1)*(h/2-r)+y*(r-inset),s=1+flare*(.5-Y/h);
        const X=((k===0||k===3?1:-1)*(w/2-r)+x*(r-inset));
        vertex(f,X*s,Y,z,x*Math.cos(angle)/s,(y+flare*X*x/(h*s))*Math.cos(angle),Math.sin(angle),color);
      }
      if(previous!==undefined)stitch(previous,start,n);
      previous=start;
      if(inset){
        vertex(f,0,0,z,0,0,z,color);
        for(let i=0;i<n;i++){
          const a=start+i,c=start+(i+1)%n;
          I.push(start+n,z>0?a:c,z>0?c:a);
        }
      }
    }
  }
  function stud(f,r){
    lathe(f,[[-.25*r,r,steel],[.18*r,r,steel],[.18*r,.8*r]],10);
    lathe(f,[[0,.82*r,bright],[.54*r,.82*r,bright],[.68*r,.66*r,steel],[.68*r,0]],6);
  }
  // The broad bell carries the spindle load into two flared cast shoes.
  // The centre of the old feed is .01 above the paving in park space.
  plate(frame(0,.135,0),2.13,.27,1.12,.106,.042,iron);
  plate(frame(0,.294,0),2.04,.092,1.03,.043,.019,seal);
  plate(frame(0,1.117,-.064),1.79,1.684,.862,.26,.094,body,.105);
  plate(frame(0,1.206,.316),1.67,1.572,.226,.268,.06,sea,.108);
  for(const k of sides){
    const side=k*half;
    plate(frame(k*.863,1.088,-.04),.292,1.646,.975,.14,.054,sea,.42);
    plate(frame(k*.88,.339,-.005),.39,.24,1.074,.09,.042,lip);
    plate(frame(k*.895,1.17,.431),.142,1.36,.096,.067,.021,lip);
    for(const y of [.61,1.74])stud(frame(k*.895,y,.477),.063);
    // Inspection plugs seated between raised stiffening ribs.
    const plug=frame(k*1.01,1.25,-.04,0,side);
    lathe(plug,[[-.045,.31,body],[.053,.267,sea],[.074,.248,lip],[.074,.204,seal],[.058,.18,iron],[.058,0]],20);
    lathe(plug,[[.05,.147,bronze],[.108,.147,bright],[.124,.126,bronze],[.124,0]],6);
    for(const y of [.73,1.718])plate(frame(k*1.002,y,-.04,0,side),.72,.09,.12,.043,.019,lip);
  }
  const union=frame(0,.01,0,0,half-yaw);
  lathe(union,[[.18,.374,body],[.59,.374,iron],[.635,.353,steel],[.69,.353,seal],
    [.69,.311,seal],[.73,.311,bronze],[.73,.35,bronze],[.79,.35,bright],[.81,.333,steel],[.81,.255]]);
  // Stepped bonnet, dark packing line, gunmetal boss and rotating shaft.
  const shaft=frame(0,1.3);
  lathe(shaft,[[.38,.738,body],[.453,.738,seal],[.453,.704,seal],[.477,.704,sea],
    [.477,.72,sea],[.515,.72,lip],[.541,.694,sea],[.541,.542,body],
    [.558,.52,sea],[.616,.429,lip],[.626,.399,sea],[.626,.336,seal],
    [.645,.336,bright],[.661,.317,steel],[.661,.249,iron],[.682,.242,iron],
    [.682,.204,bronze],[.785,.204,bronze],[.785,0]],36);
  for(let j=0;j<8;j++){
    const a=(j+.5)*tau/8;
    stud(frame(.616*Math.cos(a),1.3+.616*Math.sin(a),.54),.063);
  }
  // Bolted rear access casting and the weather cap's dark drip reveal.
  plate(frame(0,1.155,-.497),1.45,1.426,.086,.185,.028,seal);
  plate(frame(0,1.155,-.539),1.366,1.35,.102,.163,.035,sea);
  for(const k of sides)for(const j of sides)stud(frame(k*.53,1.155+j*.51,-.59,0,PI),.068);
  // Crown the hood over the pressure tap. Sweep a rounded section along
  // X and tilt its normals to match the slope of each shoulder.
  function hood(height,w,h,d,r,paint){
    const f=frame(0,height,-.018,0,half),n=12;
    let last;
    for(let i=-7;i<=7;i++){
      const bevel=Math.abs(i)===7?.028:0;
      const x=bevel?Math.sign(i)*w/2:(w/2-.036)*i/6;
      const t=Math.max(0,Math.abs(x)-.25),drop=.292*t*t,start=P.length/3;
      const section=[];
      for(let k=0;k<4;k++)for(let j=0;j<3;j++){
        const a=(k+j/2)*half,u=Math.cos(a),v=Math.sin(a);
        const point=[(k===0||k===3?1:-1)*(d/2-r)+u*(r-bevel),
          (k<2?1:-1)*(h/2-r)+v*(r-bevel)-drop,x];
        vertex(f,...point,u,v,Math.sign(x)*(.584*t*v+(bevel?1:0)),paint);
        if(bevel)section.push(point);
      }
      if(last!==undefined)stitch(last,start,n);
      last=start;
      if(bevel){
        const end=P.length/3;
        for(const point of section)vertex(f,...point,0,0,x,paint);
        for(let j=1;j<n-1;j++)I.push(end,end+j+(i<0?1:0),end+j+(i>0?1:0));
      }
    }
  }
  hood(1.934,2.072,.272,1.052,.064,body);
  hood(2.046,2.118,.105,1.076,.052,seal);
  hood(2.158,2.17,.168,1.1,.077,cap);
  // Compression fitting under the instrument bezel.
  const socket=frame(0,2.229,.062,-half);
  lathe(socket,[[0,.243,iron],[.041,.243,bright],[.056,.222,steel],[.056,.124,bronze],[.172,.124]],20);
  lathe(socket,[[.054,.165,bronze],[.125,.165,bright],[.14,.14,bronze],[.14,0]],6);
  const dial=frame(0,2.76);
  lathe(dial,[[-.178,0,iron],[-.178,.378,body],[-.126,.45,body],[.103,.49,seal],
    [.133,.49,bronze],[.154,.49,cap],[.308,.49,bronze],[.346,.476,bright],
    [.354,.45,iron],[.354,.424,seal],[.316,.409,face],[.316,0]],40);
  // The needle sweeps from the red high end to the blue low end.
  // Flush printed sectors and ticks below the pointer's back plane.
  for(const [lo,hi,c] of [[-.215,.72,rim],[.72,2.418,body],[2.418,PI+.215,sea]]){
    const first=P.length/3,n=Math.ceil((hi-lo)*12);
    for(let i=0;i<=n;i++){
      const a=lo+i*(hi-lo)/n;
      for(const r of [.346,.385])vertex(dial,r*Math.cos(a),r*Math.sin(a),.319,0,0,1,c);
      const j=first+i*2;
      if(i)I.push(j-2,j-1,j,j,j-1,j+1);
    }
  }
  for(let i=-9;i<=9;i++){
    const a=i*.165,l=i%3===0?.078:.038,w=i%3===0?.031:.014,j=P.length/3;
    const f=frame(0,2.76,.322,0,0,-a);
    for(const [x,y] of [[-w/2,.34-l],[w/2,.34-l],[w/2,.34],[-w/2,.34]])
      vertex(f,x,y,0,0,0,1,i>=6?oxide:mark);
    I.push(j,j+1,j+2,j,j+2,j+3);
  }
  lathe(dial,[[.315,.064,iron],[.394,.064,bright],[.407,.05,iron],[.407,0]],16);
  mount(fix,'Valve body and pressure gauge');

  // Dished handwheel. Tapered oval spokes grow out into the rolled rim.
  const hub=frame();
  const rimStart=P.length/3,steps=48,section=10;
  for(let j=0;j<section;j++){
    const b=tau*j/section,r=.88+.119*Math.cos(b);
    for(let i=0;i<steps;i++){
      const a=tau*i/steps,x=Math.cos(a),y=Math.sin(a);
      vertex(hub,x*r,y*r,.119*Math.sin(b),x*Math.cos(b),y*Math.cos(b),Math.sin(b),rim);
    }
    stitch(rimStart+j*steps,rimStart+(j+1)%section*steps,steps);
  }
  for(let i=0;i<6;i++){
    const a=i*tau/6,f=frame(0,0,0,0,0,a);
    let last;
    for(const [x,w,d,z] of [[.202,.128,.087,-.045],[.35,.089,.066,-.033],[.65,.062,.054,-.014],[.781,.096,.069,0],[.875,.128,.09,0]]){
      const start=P.length/3;
      for(let j=0;j<10;j++){
        const t=tau*j/10,u=Math.cos(t),v=Math.sin(t);
        vertex(f,x,w*u,z+d*v,-.058*v/d,u/w,v/d,rim);
      }
      if(last!==undefined)stitch(last,start,10);
      last=start;
    }
    const lug=frame(.87*Math.cos(a),.87*Math.sin(a));
    lathe(lug,[[.055,.122,oxide],[.098,.122,rim],[.121,.101,bronze],[.121,0]],16);
    if(i)lathe(lug,[[.115,.077,bright],[.136,.077,bright],[.146,.061,steel],[.146,0]],6);
  }
  lathe(hub,[[-.16,0,iron],[-.16,.241,oxide],[-.117,.283,rim],[.049,.283,rim],
    [.092,.25,bronze],[.092,.218,bright],[.105,.204,steel],[.105,.166,iron],[.105,0]],24);
  lathe(hub,[[.094,.159,bronze],[.17,.159,bright],[.194,.131,bronze],[.194,0]],6);
  lathe(frame(.87,0),[[.118,.098,bright],[.18,.098,iron],[.18,.082,seal],[.326,.082,steel],
    [.35,.098,bronze],[.362,.098,cap],[.402,.122,cap],[.45,.13,cap],
    [.501,.12,cap],[.548,.087,cap],[.573,.043,cap],[.58,0]],18);
  mount(rot,'Six spoke shutoff');

  plate(frame(0,.121,.095),.055,.33,.046,.026,.01,rim);
  mount(needle,'Sluice gauge');

  serviceMain();

  function serviceMain(){
    // The T2 main is half buried. Sweep just past the paving, with the same
    // .26 barrel and fixing stations as the old line. The moving sight tubes
    // retain their square ends inside the broad backs of the two cast bends.
    const [[start,Y,south],[east],[,,north],[pump]]=main;
    const R=.38,stepsAround=16,stepsBend=12;
    const gasket=[[0,.296,0],[.059,.294,.12],[.107,.26,.71]];
    const barrel=finish(0x107688,.04,.34),socketPaint=finish(0x174f68,.14,.4);
    // Open sections run from the right spring line over the crown to the
    // left. Straight sockets are turned. The bend uses a rounded rectangular
    // section, with normals from the gradient of (x/w)^4 + (y/h)^4.
    function section(f,width,height,cast,paint,slope=0){
      const first=P.length/3;
      for(let i=-1;i<=stepsAround+1;i++){
        const a=PI*i/stepsAround,u=Math.cos(a),v=Math.sin(a);
        // Raise a narrow gasket around the original cyan sight tube. When
        // the circuit drains the empty dark channel remains legible.
        const offset=stepsAround/2-i;
        if(width===.26&&Math.abs(offset)<gasket.length){
          const k=Math.sign(offset),j=Math.abs(offset),[x,y,n]=gasket[j];
          vertex(f,k*x,y,0,k*n,1,slope,j===2?paint:seal);
          continue;
        }
        const t=cast?(u**4+v**4)**(-.25):1;
        const nx=(cast?u**3:u)/width,ny=(cast?v**3:v)/height;
        vertex(f,t*width*u,t*height*v,0,nx,ny,slope*Math.hypot(nx,ny),paint);
      }
      return first;
    }
    function join(a,b){
      for(let i=0;i<stepsAround+2;i++){
        I.push(a+i,a+i+1,b+i,b+i,a+i+1,b+i+1);
      }
    }
    function elbow(x,z,sign){
      let last;
      for(let j=0;j<=stepsBend;j++){
        const a=half*j/stepsBend;
        // Both bends are tangent to +X and -Z, traversed in opposite order.
        const yaw=sign>0?half+a:PI-a;
        const f=frame(x-sign*R*Math.cos(yaw),Y,z+sign*R*Math.sin(yaw),0,yaw);
        const row=section(f,.266,.338,true,sea);
        if(j)join(last,row);
        last=row;
      }
    }
    elbow(east-R,south-R,1);
    elbow(east+R,north+R,-1);

    function straight(x,z,yaw,length,from,to){
      const at=(d,side=0,h=0)=>frame(x+d*Math.sin(yaw)+side*Math.cos(yaw),Y+h,
        z+d*Math.cos(yaw)-side*Math.sin(yaw),0,yaw);
      function span(a,b){
        join(section(at(a),.26,.26,false,barrel),section(at(b),.26,.26,false,barrel));
      }
      // Taper from the casting into a rolled socket at each tangent.
      function socketEnd(d,k){
        const a=section(at(d),.266,.338,true,sea);
        const b=section(at(d+k*.067),.31,.328,false,socketPaint);
        const c=section(at(d+k*.10),.31,.328,false,steel);
        const e=section(at(d+k*.145),.26,.26,false,barrel,k);
        if(k>0){join(a,b);join(b,c);join(c,e)}
        else{join(b,a);join(c,b);join(e,c)}
      }
      if(from)socketEnd(R,1);
      if(to)socketEnd(length-R,-1);
      const stations=Math.ceil(length/2.6);
      let cursor=from?R+.145:0;
      for(let j=1;j<stations;j++){
        const s=j*length/stations;
        span(cursor,s-.13);
        // Recessed packing on either side of a chamfered, bronze-keyed
        // split clamp. The low lugs bed into the paving at the spring line.
        const profile=[[-.13,.26,seal],[-.12,.32,seal],[-.087,.32,steel],
          [-.066,.338,iron],[-.025,.338,bronze],[.025,.338,iron],
          [.066,.338,steel],[.087,.32,seal],[.12,.32,seal],[.13,.26]];
        for(let i=1;i<profile.length;i++){
          const [d,r,paint]=profile[i-1],[D,B]=profile[i],slope=(r-B)/(D-d);
          join(section(at(s+d),r,r,false,paint,slope),section(at(s+D),B,B,false,paint,slope));
        }
        for(const k of sides){
          plate(at(s,k*.29,.064),.10,.19,.173,.028,.013,iron);
          const lug=at(s).multiply(new T.Matrix4().makeRotationZ(-k*.82))
            .multiply(new T.Matrix4().makeRotationX(-half));
          lathe(lug,[[.321,.054,seal],[.346,.054,steel],[.346,.035]],10);
          lathe(lug,[[.342,.043,bright],[.366,.043,bright],[.375,.034,steel],[.375,0]],6);
        }
        cursor=s+.13;
      }
      span(cursor,length-(to?R+.145:0));
    }
    straight(start,south,half,east-start,false,true);
    straight(east,south,PI,south-north,true,true);
    // End inside the solid pedestal. The original final rise is fully enclosed.
    straight(east,north,half,pump-east,true,false);
    mount(plant,'Sluice service main');
  }
}

function wheel(root,plant,c,fx,O){
  const {glow,stream,span}=fx,V=c.valve,{y}=V,x=0,Z=0,z=.48;
  const base=group(root,V.x,0,V.z-.48),fix=group(base);
  base.rotation.y=V.yaw;
  // The main comes out of the apron, through the spindle chest, then
  // along the *open* side of the stair enclosure to the pump.
  const out=c.flight.x-O+c.flight.w/2+.66;
  const main=[[V.x,c.y+.01,V.z-.48],[out,c.y+.01,V.z-.48],[out,c.y+.01,c.z],[c.x,c.y+.01,c.z],[c.x,c.y+.67,c.z]];
  const drain=run(root,null,main,.26,glow);
  const rot=group(base,x,y,z+.39);rot.name='Sluice spindle';
  const needle=group(base,x,y+1.46,Z+.27);
  fix.position.y=c.y;
  sluiceCasting(fix,rot,needle,V.yaw,plant,main);
  const bleed=stream();
  return t=>{
    rot.rotation.z=-3*Math.PI*ease(V.turn,0,1);needle.rotation.z=-1.18+2.48*V.turn;
    drain(ease(V.flow,0,1));bleed.visible=false;
    const v=V.flow*(1-ease(V.t,.32,1.42));
    if(v>0)span(bleed,[c.x+1.03,c.y+.55,c.z],[c.x+1.75,c.y,c.z+Math.sin(t*17)*.21],.2*v);
  };
}
function jointView(root,fix,c,j,fx,Y,O){
  const {glow,stream,span,flow}=fx,{x,y,z,r,half,deck}=j,h=deck.h,k=j.id?1:-1;
  const ringAt=(C,Z,R,H)=>{rod(fix,C,x,y,Z,R,H).rotation.x=Math.PI/2};
  // The upstream union rises out of the terrace. The downstream elbow
  // enters a recessed line which runs back into the swivel pedestal.
  const Z=z+half+.24;
  for(const end of sides){
    const a=z+end*(half+.24);
    box(fix,navy,x,h+.41,a,1.34,.82,.47,.052);
    box(fix,gold,x,h+.085,a,1.46,.17,.51);
    rod(fix,teal,x,h+.47,a,.42,.94);
    ringAt(navy,a,.702,.46);ringAt(ochre,a,.719,.21);
    ringAt(gold,a-end*.174,.701,.128);
    ringAt(ink,a-end*.235,.62,.075);
    ringAt(steel,a+end*.243,.45,.07);
    for(let i=0;i<8;i++){
      const a0=i*Math.PI/4;
      rod(fix,alloy,x+.635*Math.sin(a0),y+.635*Math.cos(a0),a-end*.234,.041,.069).rotation.x=Math.PI/2;
    }
  }
  // A second return from under the deck disappears into the upstream collar.
  const intake=z-half-.24;
  const back=z-3.78;
  line(fix,teal,[[x,h-.21,back],[x,h,back],[x,h,intake],[x,y,intake]],.22);
  rod(fix,steel,x,h+.024,back,.395,.09);
  rod(fix,gold,x,h+.089,back,.31,.061);
  // Narrow recess exposes the connection across the edge of the bay.
  // Return the high line into the rear quarter of the same post so
  // the bend and its couplings clear the last jump bay's steel foot.
  const edge=deck.x-O-k*deck.w/2,returnZ=c.z-(j.id?.4:0);
  const drain=run(root,fix,[[x,h+.012,Z],[edge,h+.012,Z],[edge,Y+.02,Z],
    [edge,Y+.02,returnZ],[c.x+k*.78,Y+.02,returnZ],[c.x+k*.78,Y+.52,returnZ]],.181,glow);
  const glass=group(root,x,y,z);glass.name='Pressure glass '+(j.id+1);
  const skin=glow(0x82faff,.38);
  const shell=rod(glass,skin,0,0,0,r,2*half);shell.rotation.x=Math.PI/2;shell.name='Exposed feed '+j.id;
  const core=new T.MeshBasicMaterial({map:flow,color:0xaaf9ff});
  const fill=rod(glass,core,0,0,0,r*.861,2*half);fill.rotation.x=Math.PI/2;
  for(const i of sides){
    box(glass,0xc9faff,i*.315,.48,0,.046,.044,half*2-.12);
    box(glass,0x29b0c8,i*.54,-.16,0,.042,.046,half*2-.14);
  }
  cast(glass,'Glass highlights');
  // Light the collar inserts and the two top seams as one circuit. Use
  // the narrow seal cut so the fittings survive the broad foreground fade
  // but still clear the silhouette when looking straight along a tube.
  const trim=group(glass);
  for(const end of sides){
    const band=new T.CylinderGeometry(.73,.73,.19,28,1,true);
    part(trim,band,ivory,0,0,end*(half+.24)).rotation.x=Math.PI/2;
    part(trim,new T.CylinderGeometry(r+.025,r+.025,2*half,3,1,true,end*.57-.088,.176),
      ivory,0,0,0).rotation.x=-Math.PI/2;
  }
  const circuit=bake(trim);
  circuit.name='Pressure interlock '+j.id;
  circuit.castShadow=circuit.receiveShadow=false;
  circuit.material=glow(0x36ff82);
  circuit.material.defines={JB_SIGHT_SEAL:1};
  // The east sight glass has a longitudinal seal seated in its two
  // flanges. Give only this thin edge a tighter foreground cut.
  let seal;
  if(j.id===1){
    const strip=group(glass);
    for(const [a,width,color] of [[-.83,.08,0x087a97],[-.75,.135,0x77faff],[.62,.12,0x55eaff]]){
      part(strip,new T.CylinderGeometry(r+.008,r+.008,2*half,1,1,true,a,width),color,0,0,0).rotation.x=-Math.PI/2;
    }
    for(const end of sides){
      part(strip,new T.CylinderGeometry(r+.014,r+.014,.084,12,1,true,-1.19,2.38),
        0x49d7e9,0,0,end*(half-.05)).rotation.x=-Math.PI/2;
    }
    seal=bake(strip);
    seal.name='East sight glass seal';
    seal.castShadow=seal.receiveShadow=false;
    seal.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
    seal.material.defines={JB_SIGHT_SEAL:1};
  }
  const wreck=group(root,x,y,z),jets=[];
  for(const end of sides){
    for(let i=0;i<10;i++){
      const a=i*.62832,t=.1+.17*Math.sin(a*8+end)**2;
      const bit=partTooth(wreck,t);
      bit.rotation.set(-end*Math.PI/2,0,a);bit.position.set(.48*Math.sin(a),.48*Math.cos(a),end*(half-t*.38));
    }
    jets.push({end,g:stream()});
  }
  cast(wreck,'Sheared pipe lips');
  const spill=rod(root,glow(0x41dffc,.47),x,h+.034,z,1,.015);
  // The head can start to turn home while the last pulse is still
  // crossing the east gallery. Hold the fittings until impact or interception.
  let contact=false;
  return (dt,t,burst,inFlight)=>{
    const a=j.t;
    contact=!j.dead&&(c.aim?c.preview?.joint===j&&!c.preview.blocked:inFlight&&contact);
    glass.visible=!j.dead;wreck.visible=spill.visible=j.dead;
    circuit.visible=contact;
    if(contact){
      const tracking=c.mode==='tell';
      circuit.material.color.setHex(tracking?0x24ff82:0x83ff32);
      if(tracking)circuit.material.color.multiplyScalar(.75+.25*Math.sin(t*12));
    }
    if(seal)seal.material.color.setHex(contact?0xcaff99:0xffffff);
    // The gallery sightline cutaway installs a private material on first use.
    shell.material.color.setHex(contact?0xecffb6:0x82faff);
    shell.material.opacity=contact?(c.mode==='tell'?.64+.15*Math.sin(t*18):.8):.3;
    drain(ease(a,.08,.88));
    if(j.dead){
      const live=1-ease(a,.54,2.1);
      spill.scale.set(.92*ease(a,0,.85),1,1.96*ease(a,0,.42));
      if(a<.1&&j.hit&&dt>0)burst(j.hit.x,j.hit.y,j.hit.z,6,6.4);
      for(const {end,g} of jets){
        const extent=.51+live*(.93+.18*Math.sin(t*16+end));
        span(g,[x,y,z+end*half],[x+.12*Math.sin(t*9),h+.031,z+end*(half-extent)],.042+.31*live);
      }
    }else for(const {g} of jets)g.visible=false;
  };
}
const toothPaint=new T.MeshLambertMaterial({color:0xaffaff});
function partTooth(g,h){
  const m=new T.Mesh(new T.ConeGeometry(.123,h,3),toothPaint);
  g.add(m);return m;
}
export function upperWorks(root,w,fx){
  const O=w.d.origin,[,sluice,swivel]=w.cannons;
  const low=group(root),high=group(root);
  post(low,sluice);post(high,swivel);
  const move=race(root,low,w,fx);
  // Keep the service main under the same swimmer sightline cut as the plant.
  const plant=cast(low,'Sluice plant',95916),turn=wheel(root,plant,sluice,fx,O);
  w.gantry.forEach((b,i)=>gallery(high,b,O,i));
  const bands=w.joints.map((j,i)=>{
    const g=group(root,swivel.x,swivel.y+.68+.59*i,swivel.z);
    rod(g,navy,0,0,0,1.16,.37);
    const band=rod(g,fx.glow(0x4ef5ff),0,0,0,1.18,.205);
    cast(g,'Pressure bank '+i);return band;
  });
  const feeds=w.joints.map(j=>jointView(root,high,swivel,j,fx,swivel.y,O));
  cast(high,'Pressure galleries',98220);
  return (dt,t,burst)=>{
    move(dt);turn(t);
    const inFlight=w.shots.some(s=>s.c===swivel);
    for(let i=0;i<feeds.length;i++){
      const j=w.joints[i];
      bands[i].material.color.setHex(!j.dead?0x4ef5ff:j.t<.88&&Math.cos(j.t*25)>0?0xffbd3f:ink);
      feeds[i](dt,t,burst,inFlight);
    }
  };
}
