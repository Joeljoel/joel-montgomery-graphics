// Physical plant above the rail. Positions, rail limits, pressure and broken
// glass are all read from the encounter. No view timers drive gameplay.
import {registerRaceStream} from './works-occlusion.js?v=0.1494.0-dev';
import * as T from './vendor/three.module.min.js';
import {box,group,rod,ring,ball,bake,part} from './models.js?v=0.1610.0-dev';

const navy=0x19364e,ink=0x10273a,steel=0x466c84,alloy=0xb4ced4,ivory=0xfff0ce,
  gold=0xffb51e,ochre=0xd77912,red=0xe94423,teal=0x087387,blue=0x199eb0;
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
  line(fix,teal,points,r);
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
  const tmp=new T.Object3D(),particles=[];
  function spawn(p,i,first){
    p.x=O+x0+.3+((i*7.1134+p.n*5.37)%(width-.6));p.n++;
    p.z=z0+1+(first?(i*1.3415)%(depth-2):0);p.age=first?1:0;
  }
  for(let i=0;i<count;i++){const p={n:0};spawn(p,i,true);particles.push(p)}
  return dt=>{
    for(const update of floating)update();
    reverse.offset.y=(reverse.offset.y-dt*1.42)%1;
    surface.offset.y=(surface.offset.y+dt*1.19)%1;
    for(let i=0;i<count;i++){
      const p=particles[i],v=w.current(p);p.age+=dt;p.x+=dt*v.x;p.z+=dt*v.z;
      if(p.z>z-.56)p.z=z-.56;
      const x=p.x-O;
      if(x>x1-.42||p.age>9||x>C.pier[0]&&x<C.pier[1]&&p.z>C.pier[2]&&p.z<C.pier[3])spawn(p,i,false);
      const r=(.016+.014*(i%4))*ease(p.age,0,.3)*(1-ease(p.age,7,9));
      tmp.position.set(p.x-O,y+.016,p.z);tmp.rotation.y=Math.atan2(v.x,v.z);
      tmp.scale.set(r,.014,r*(1+Math.hypot(v.x,v.z)*(.47+.29*(i%5))));
      tmp.updateMatrix();marks.setMatrixAt(i,tmp.matrix);
    }
    marks.instanceMatrix.needsUpdate=true;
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
function post(fix,c){
  const {x,y,z,riser:h}=c;
  rod(fix,navy,x,y+h*.5,z,1.06,h);
  for(const [v,r,C] of [[.08,1.19,steel],[.21,1.13,ochre],[h-.24,1.13,ivory],[h-.09,1.2,gold]])
    rod(fix,C,x,y+v,z,r,.15);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    rod(fix,teal,x+1.02*Math.sin(a),y+h/2,z+1.02*Math.cos(a),.101,h-.38);
  }
}
function wheel(root,plant,c,fx,O){
  const {glow,stream,span}=fx,V=c.valve,{y}=V,x=0,Z=0,z=.48;
  const base=group(root,V.x,0,V.z-.48),fix=group(base);
  base.rotation.y=V.yaw;
  // The main comes out of the apron, through the spindle chest, then
  // along the *open* side of the stair enclosure to the pump.
  const out=c.flight.x-O+c.flight.w/2+.66;
  const drain=run(root,plant,[[V.x,c.y+.01,V.z-.48],[out,c.y+.01,V.z-.48],[out,c.y+.01,c.z],[c.x,c.y+.01,c.z],[c.x,c.y+.67,c.z]],.26,glow);
  box(fix,navy,x,c.y+1.09,Z,2.12,2.2,1.03,.12);
  box(fix,teal,x,c.y+1.22,Z+.052,1.93,1.76,1.08,.15);
  box(fix,gold,x,c.y+2.15,Z,2.17,.18,1.14,.065);
  for(const k of sides){
    rod(fix,alloy,x+k*.92,y-.19,Z+.52,.079,1.72);
    box(fix,steel,x+k*.83,c.y+.16,Z,.45,.29,1.14);
  }
  const rot=group(base,x,y,z+.39);rot.name='Sluice spindle';
  rod(fix,ink,x,y,z+.12,.56,.37).rotation.x=Math.PI/2;
  ring(fix,alloy,x,y,z+.302,.5,.066);
  ring(rot,red,0,0,0,.88,.119);
  for(let k=0;k<6;k++){
    const a=k*Math.PI/3;
    between(rot,red,[0,0,0],[.88*Math.cos(a),.88*Math.sin(a),0],.076);
    rod(rot,ivory,.87*Math.cos(a),.87*Math.sin(a),.082,.081,.09).rotation.x=Math.PI/2;
  }
  rod(rot,ochre,0,0,0,.275,.28).rotation.x=Math.PI/2;
  rod(rot,ivory,0,0,.16,.15,.07).rotation.x=Math.PI/2;
  rod(rot,navy,.87,0,.24,.105,.42).rotation.x=Math.PI/2;
  ball(rot,gold,.87,0,.45,.13);
  cast(rot,'Six spoke shutoff');
  const needle=group(base,x,y+1.46,Z+.27);
  for(const [C,r,q] of [[navy,.49,0],[gold,.433,.135],[ivory,.393,.162]])
    rod(fix,C,x,y+1.46,Z+q,r,.32).rotation.x=Math.PI/2;
  for(let i=-3;i<=3;i++){
    const a=i*.44;
    box(fix,i>1?red:navy,x+.32*Math.sin(a),y+1.46+.32*Math.cos(a),Z+.33,.036,.088,.02).rotation.z=-a;
  }
  const gauge=box(needle,red,0,.121,.095,.055,.33,.046);
  gauge.name='Sluice gauge';ball(fix,ink,x,y+1.46,Z+.39,.069);
  cast(fix,'Valve body and pressure gauge');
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
  const move=race(root,low,w,fx),turn=wheel(root,low,sluice,fx,O);
  w.gantry.forEach((b,i)=>gallery(high,b,O,i));
  const bands=w.joints.map((j,i)=>{
    const g=group(root,swivel.x,swivel.y+.68+.59*i,swivel.z);
    rod(g,navy,0,0,0,1.16,.37);
    const band=rod(g,fx.glow(0x4ef5ff),0,0,0,1.18,.205);
    cast(g,'Pressure bank '+i);return band;
  });
  const feeds=w.joints.map(j=>jointView(root,high,swivel,j,fx,swivel.y,O));
  cast(low,'Sluice plant',105756);cast(high,'Pressure galleries',98220);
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
