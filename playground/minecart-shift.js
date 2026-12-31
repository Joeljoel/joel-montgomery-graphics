// Scenic shift only. No collision, state registrations or clocks of its
// own. Local +Z of the meshes points back toward the approaching rider.
import * as T from './vendor/three.module.min.js';
import {patrol} from './models.js?v=0.1630.0-dev';
import {batch,yards,tram,yardFrame,oreBox} from './minecart-geometry.js?v=0.1630.0-dev&crash=1&art=2&works=1';

const {sin,cos,PI,atan2,hypot}=Math;
const iron=0x344052,dark=0x472d32,steel=0xb8c8d6;
const P=(x,y,z)=>({x,y,z});
const child=parent=>{const g=new T.Group();parent.add(g);return g};
function carriage(parent,part){
  const car=child(parent);
  car.name='Ore shuttle';
  const bed=batch(),axle=batch();
  oreBox(bed,(x,y,z)=>P(x,y+.43,z),1.56,2.16,.85);
  bed.box(iron,P(0,.36,0),1.13,.17,1.94);
  for(const v of [-1,1]){
    bed.box(iron,P(0,1.24,v*1.06),1.62,.1,.12);
    bed.box(iron,P(v*.76,1.24,0),.12,.1,2.19);
    axle.wheel(P(v*.61,0,0),.26,.098,12);
  }
  axle.box(iron,P(0,0,0),1.19,.127,.127);
  part(car,bed);
  const front=part(car,axle),back=front.clone();
  car.add(back);
  front.position.set(0,.26,-.65);back.position.set(0,.26,.65);
  return {car,front,back};
}
function tackle(parent,part){
  const head=child(parent);
  head.name='Winding gear';
  const load=batch(),rope=batch(),wheel=batch();
  oreBox(load,P,1.34,1.44,.92);
  for(const x of [-.67,.67])for(const z of [-.72,.72])
    load.beam(iron,P(x,.92,z),P(0,1.82,0),.052);
  load.box(steel,P(0,1.82,0),.18,.19,.18);
  rope.beam(dark,P(0,0,0),P(0,1,0),.067);
  wheel.wheel(P(0,0,0),.72,.132,16);
  const skip=part(head,load),cable=part(head,rope);
  const first=child(head);
  part(first,wheel).rotation.y=-PI/2;
  const tail=first.clone(),drive=first.clone();head.add(tail,drive);
  first.position.set(.72,6.2,0);tail.position.set(4.9,6.2,0);
  drive.position.set(4.9,1.41,.91);
  return {head,skip,cable,first,tail,drive};
}
// Follow the two actual sloping chords of the old gorge tram. Span
// the shallow mitre with the wheelbase instead of snapping at the joint.
function tramFrame(line){
  const {s,x,v,y}=tram;
  const a=new T.Vector3().copy(line.point(s-8,v*x,y));
  const b=new T.Vector3().copy(line.point(s,v*x,y));
  const c=new T.Vector3().copy(line.point(s+8,v*x,y));
  const la=a.distanceTo(b),lc=b.distanceTo(c);
  const pt=(p,d)=>d<0?p.lerpVectors(b,a,-d/la):p.lerpVectors(b,c,d/lc);
  const back=new T.Vector3(),front=new T.Vector3(),span=new T.Vector3();
  return (root,d)=>{
    const scale=1/.61,axle=.65*scale;
    pt(back,d-axle);pt(front,d+axle);
    span.subVectors(front,back);
    root.position.lerpVectors(front,back,.5);
    root.rotation.set(atan2(span.y,hypot(span.x,span.z)),atan2(-span.x,-span.z),0,'YXZ');
    root.scale.setScalar(scale);
    root.translateY(.075);
  };
}
function machinery(parent,part,line){
  const incline=tramFrame(line);
  const root=child(parent),{car,front,back}=carriage(root,part);
  const {head,skip,cable,first,tail,drive}=tackle(root,part);
  function tick(site,t){
    if(site===tram){
      head.visible=false;
      const d=6.72*sin(t*1.04);
      incline(root,d);
      car.position.z=0;
      front.rotation.x=back.rotation.x=-d*.61/.26;
      return;
    }
    const {a,b,crane}=site;
    const phase=t*.69+site.s*.078;
    const distance=(a+b)/2+((b-a)/2-2.35)*sin(phase);
    car.position.z=-distance;
    front.rotation.x=back.rotation.x=-distance/.26;
    head.visible=crane!=null;
    if(!head.visible)return;
    head.position.z=-crane;
    const y=2.96+1.04*sin(phase*2+.6);
    skip.position.y=y;
    cable.position.y=y+1.82;
    cable.scale.y=6.2-cable.position.y;
    first.rotation.z=tail.rotation.z=drive.rotation.z=-y/.72;
  }
  return {root,tick};
}

// A single unparented stock Canyon Basic drives the local matrix palette.
// Keep the synchronous version of the rig so art can't swap halfway through
// a gesture and the shared chassis/costume never enter sector disposal.
function sentries(parent){
  const skeleton=new T.Group(),animate=patrol(skeleton,'basic',false,'canyon',false);
  const state={x:0,y:0,z:0,heading:0,travel:0,stun:0};
  animate(state,0);
  const actor=skeleton.children[0],parts=new Map(),group=child(parent);
  group.name='Canyon shift';
  actor.traverse(m=>{
    if(!m.isMesh)return;
    if(!parts.has(m.geometry))parts.set(m.geometry,[]);
    parts.get(m.geometry).push(m);
  });
  const streams=[];
  for(const [geo,nodes] of parts){
    const mesh=new T.InstancedMesh(geo,nodes[0].material,nodes.length*3);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false; // surveyed activation below, no stale world sphere
    streams.push({mesh,nodes});group.add(mesh);
  }
  function place(i,x,y,z,yaw,travel,t){
    const size=1.26;
    state.x=x;state.y=y-.005;state.z=z;state.heading=yaw;state.travel=travel/size;
    animate(state,t);
    actor.scale.setScalar(size);
    actor.updateMatrixWorld(true);
    for(const {mesh,nodes} of streams)
      for(let j=0;j<nodes.length;j++)mesh.setMatrixAt(i*nodes.length+j,nodes[j].matrixWorld);
  }
  function commit(n){
    for(const {mesh,nodes} of streams){
      mesh.count=nodes.length*n;mesh.instanceMatrix.needsUpdate=true;
    }
  }
  function dispose(){
    group.removeFromParent();
    for(const {mesh} of streams){
      mesh.dispose();
      if(mesh.material.userData.face)mesh.material.dispose();
    }
  }
  return {group,place,commit,dispose};
}

// Distant park visitors. Rounded shells, face seal, cyan eyes, contrast
// cuffs and boots. Feet carry a separate pivot for the recoil above them.
function visitor(parent,part,accent,size){
  const root=child(parent),pivot=child(root);
  root.scale.setScalar(size);
  const shell=0xfff1d4,ink=0x142238;
  const body=batch(),feet=batch();
  function oval(b,c,x,y,z,w,h,d,n=8){
    const at=(i,j)=>P(x+w*cos(i*2*PI/n)*sin(j*PI/4),y+h*cos(j*PI/4),z+d*sin(i*2*PI/n)*sin(j*PI/4));
    for(let i=0;i<n;i++)for(let j=0;j<4;j++){
      const top=at(i,0),bottom=at(i,4);
      if(!j)b.quad(c,at(i,1),at(i+1,1),top,top,false,{kind:3});
      else if(j===3)b.quad(c,at(i+1,3),at(i,3),bottom,bottom,false,{kind:3});
      else b.quad(c,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),false,{kind:3});
    }
  }
  oval(body,accent,0,.61,0,.322,.347,.265);
  oval(body,0xe44832,0,.828,0,.313,.119,.29);
  oval(body,shell,0,1.216,0,.505,.413,.42,12);
  oval(body,ink,0,1.222,.258,.43,.292,.221,12);
  for(const d of [-1,1]){
    oval(feet,accent,.179*d,.116,.052,.155,.116,.22);
    feet.beam(iron,P(.179*d,.136,0),P(.154*d,.471,0),.157);
    oval(body,accent,.463*d,1.203,0,.098,.174,.173);
    body.beam(0x65fffb,P(.151*d,1.141,.471),P(.133*d,1.322,.471),.075,.036,true);
    body.beam(accent,P(.258*d,.733,0),P(.495*d,.937,.147),.168);
    body.beam(ink,P(.495*d,.937,.147),P(.596*d,1.284,.263),.136);
    oval(body,shell,.605*d,1.395,.292,.142,.182,.135);
    oval(body,shell,.514*d,1.37,.386,.081,.089,.07,6);
  }
  part(root,feet);
  const upper=part(pivot,body);
  pivot.position.y=.39;upper.position.y=-.39;
  return {root,pivot};
}
function rescue(parent,part){
  const root=child(parent);
  root.name='Freight apron';
  const guests=[visitor(root,part,0x38cebf,1.17),visitor(root,part,0xf0b33c,.89)];
  return {root,guests};
}
// World yaw of a model facing local (dx,dz), for both handed surveys.
function heading(site,dx,dz){return atan2(site.v*dx,-dz)}
export function shift(R,line,train,materials,mount){
  const root=child(train);
  root.name='Lower workings';
  const stations=[...yards,tram].map(site=>{
    const p=yardFrame(R,line,site);
    return {site,point:p(),yaw:PI/2-R.gauge(site.s).heading};
  });
  const part=(g,b)=>mount(g,materials,b);
  let machine,crew,crowd;
  function update(r){
    const s=r?.s,t=r?.elapsed;
    if(machine)machine.root.visible=false;
    if(crew)crew.group.visible=false;
    if(crowd)crowd.root.visible=false;
    root.visible=s!=null&&s>=22&&s<R.end-240;
    if(!root.visible)return;
    for(const {site,point,yaw} of stations){
      const lead=site.s-s;
      if(lead>130||lead< -26)continue;
      if(site.kind!=='refuge'){
        machine??=machinery(root,part,line);
        const frame=machine.root;
        frame.visible=true;frame.position.copy(point);
        frame.rotation.set(0,yaw,0);frame.scale.set(site.v,1,1);
        machine.tick(site,t);
      }
      if(!site.watch&&site.kind!=='refuge')continue;
      crew??=sentries(root);
      const team=crew.group;
      team.visible=true;team.position.copy(point);team.rotation.y=yaw;
      if(site.watch){
        // Inspect the loading end and walk back to the stop lever.
        const a=t*1.06+site.s,z=3.9*sin(a);
        const facing=atan2(-.09,-cos(a));
        crew.place(0,2.28,0,-z,facing,z,t);crew.commit(1);
      }else{
        crowd??=rescue(root,part);
        crowd.root.visible=true;crowd.root.position.copy(point);crowd.root.rotation.y=yaw;
        // Trigger on the approach, even on a retry or a slow crossing.
        // The enclosing arc stays open on the rider-facing side.
        const progress=R.ease((55-lead)/51);
        for(let i=0;i<3;i++){
          const x=i===0?1.04:i===1?3.83:3.98;
          const start=i===2?-7.1:7.16-i*.6;
          const z=R.mix(start,i===0?1.48:i===1?2.44:-2.96,progress);
          const facing=heading(site,(3-x)*progress,-z);
          crew.place(i,-x,0,-z,facing,Math.abs(z-start),t);
        }
        crew.commit(3);
        for(let j=0;j<2;j++){
          const {root:g,pivot}=crowd.guests[j],a=sin(t*22+3*j);
          g.position.set(j?-3.83:-2.54,0,j?.48:-.31);
          g.rotation.y=.53+(j?.43:-.39)+.2*sin(t*6+j);
          pivot.rotation.x=-.11-.19*progress+.066*a;
          pivot.rotation.z=.085*sin(19*t+j)+.075*(2*j-1);
          pivot.scale.y=1-.16*progress+.035*a;
        }
      }
    }
  }
  function dispose(){
    crew?.dispose();
    root.removeFromParent();
    const unique=new Set();
    root.traverse(o=>{if(o.geometry)unique.add(o.geometry)});
    for(const g of unique)g.dispose();
  }
  return {update,dispose};
}
