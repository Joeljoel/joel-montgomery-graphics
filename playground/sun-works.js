import * as T from './vendor/three.module.min.js';
import {batch,finishes,tau,ink,teal,light,brass,oxide,iron,black} from './sun-fabrication.js?v=0.1731.0-dev';
import {spillway} from './sun-spill.js?v=0.1731.0-dev';
export {sunRide} from './sun-ride.js?v=0.1731.0-dev';

function retaining(root,H,floor,finish){
  const {x0,x1,z0,face,top}=H.house,{x,width}=H.turbine;
  const stone=batch(),{plate}=stone,mid=(x0+x1)/2,h=top-floor;
  const core=(l,r,b,f)=>plate(0x826450,(l+r)/2,(top+floor)/2,(b+f)/2,r-l,h,f-b);
  core(x0,x1,z0,face-.21);
  if(H.feeder)core(18.5,x0,z0,-111);
  // Staggered rusticated courses with a cooler wet strip behind the sheet.
  const rock=[0xc1926a,0xaa795a,0xd9ac7e,0xc08560],wet=[0x547471,0x486367,0x526566,0x3d545b];
  for(let j=0;j<13;j++){
    const y=floor+(j+.5)*h/13;
    for(let i=0,a=x0;a<x1;i++){
      let b=Math.min(x1,a+(!i&&j%2?1.18:2.6+.38*Math.sin(4*j+2*i)));
      if(x1-b<.65)b=x1;
      const X=(a+b)/2,k=(i+3*j)%4;
      plate((Math.abs(X-x)<width*.5&&j<10?wet:rock)[k],X,y,face-.21,b-a-.022,h/13-.024,.38+.03*k,.065);
      a=b;
    }
  }
  // Coping and transverse inspection covers are visible from the upper stairs.
  for(let i=0;i<5;i++)for(let j=0;j<4;j++)
    plate(rock[(i+3*j)%4],x0+1.3+i*2.6,top-.08,z0+(j+.5)*3.25,2.58,.19,3.23,.04);
  for(const X of [22.15,32.35]){
    plate(0x94664d,X,14.92,face+.28,1.15,10.94,.82,.09);
    for(let i=0;i<7;i++)plate(rock[(i+1)%4],X,10.26+i*1.55,face+.61,1.28,1.51,.49,.07);
    for(const y of [10,18.9,22.93])plate(0xf0cc95,X,y,face+.31,1.45,.55,1.35,.07);
  }
  plate(0xe6bd88,mid,22.98,face+.25,13,.59,1.73,.08);
  stone.build(root,'Sun race · keyed sandstone and wet ashlar',finish);
}

function header(b,H){
  const {x,width}=H.turbine,{face}=H.house;
  const {plate,beam}=b,L=width+.38,y=H.outlet.y;
  // Feed enters the east cheek at the original pipe centre. A recessed dark
  // throat in the covered distribution box leads to the rolled spill edge.
  plate(ink,27.68,y,face+.54,10.64,1.96,1.27,.14);
  plate(black,x,19.85,-104.58,L,.85,.1);
  plate(teal,27.5,21.58,-105.01,10.9,1.58,1.98,.12);
  plate(iron,27.5,22.51,-105.14,10.94,.33,2.28,.06);
  plate(brass,27.5,20.88,-104,10.91,.1,.11);
  plate(iron,x,19.38,-104.95,L,.18,1.55,.05);
  beam(light,[x-L/2,19.45,-104.17],[x+L/2,19.45,-104.17],.085);
  for(const s of [-1,1]){
    const X=x+s*(L/2+.08);
    plate(iron,X,20.02,-104.85,.22,1.55,1.57,.05);
    plate(ink,X,15.7,-105.04,.3,7.2,.36);
    plate(iron,X,12.22,-105.53,.47,.27,1.05);
    for(const Y of [13.3,15.8,18.4]){
      plate(light,X,Y,-104.81,.47,.31,.17);
      beam(ink,[X,Y,-104.74],[X,Y,-104.62],.085,0,6);
    }
    beam(iron,[X,17.52,-104.95],[X,19.35,-104.29],.22,.23);
  }
  for(let i=0;i<6;i++){
    const X=22.95+i*1.81;
    plate(ink,X,21.6,-103.974,1.68,1.09,.11,.048);
    plate(0x238588,X,21.6,-103.91,1.53,.95,.055);
    for(const s of [-1,1])for(const t of [-1,1])
      beam(light,[X+s*.62,21.6+t*.34,-103.89],[X+s*.62,21.6+t*.34,-103.81],.053,0,6);
    plate(iron,X,21.62,-103.86,.77,.085,.08);
    plate(ink,X,23.43,-106.65,1.73,.085,1.42);
    plate(iron,X,23.49,-106.65,1.58,.07,1.26);
    for(const z of [-106.88,-106.65,-106.42])plate(black,X,23.53,z,1.1,.03,.1);
  }
}

function tailrace(b,H,floor){
  const {x,y,z,width}=H.turbine,{plate,beam,collar,line}=b;
  // Recessed channel, dark return ports, heel-safe grate and a low crash rail.
  plate(black,27.9,floor-.77,-103.61,10.2,.86,4.42);
  for(const Z of [-102.22,-101.47])plate(iron,x,floor-.15,Z,9.18,.36,.14);
  plate(ink,x,floor-.77,-101.49,9.18,.9,.16);
  plate(ink,32.55,floor-.41,z,.86,.88,3.55);
  for(let i=0;i<=76;i++)plate(light,x-4.56+i*.12,floor-.023,-101.85,.046,.096,.7);
  for(let i=0;i<=6;i++){
    const X=x-4.56+1.52*i;
    plate(ink,X,floor-.09,-101.85,.12,.23,.78);
    plate(iron,X,floor+.03,-102.28,.31,.15,.33);
    beam(ink,[X,floor,-102.28],[X,floor+1.1,-102.28],.055);
  }
  for(const Y of [.51,1.1])beam(Y>1?brass:iron,[22.69,floor+Y,-102.28],[31.81,floor+Y,-102.28],.061);
  for(const s of [-1,1]){
    const X=x+s*(width/2+.42);
    plate(ink,X,10.12,z,.65,1.33,1.58,.1);
    plate(teal,X,10.76,z,.59,1.1,1.14,.16);
    plate(iron,X,9.68,z,.73,.31,2.22,.055);
    plate(ink,X,9.3,z,.69,.55,2.19);
    collar(iron,X,y,z,.57,.215,.63,true);
    collar(brass,X-s*.32,y,z,.42,.21,.095,true);
    for(const dz of [-.91,.91])beam(brass,[X,9.78,z+dz],[X,9.96,z+dz],.115,0,6);
    // Return slabs close the ends of the exposed bank cut.
    plate(iron,s<0?21.34:32.41,floor-.19,-101.82,s<0?2.68:1.18,.41,.84);
  }
  plate(ink,32.55,10.29,z,.86,1.66,3.55,.09);
  plate(iron,21.38,9.91,z,2.76,.84,3.56,.08);
  // Flanged alternator and finned end bell share the runner centreline.
  beam(teal,[21.18,y,z],[22.28,y,z],.765,0,32);
  for(let i=0;i<7;i++)collar(i===6?brass:iron,21.19+i*.17,y,z,.84,.74,.078,true);
  plate(ink,21.75,10.54,z,1.14,.59,1.14,.065);
  plate(ink,21.85,11.99,z,.84,.54,.94,.085);
  plate(oxide,21.85,12,-103.55,.68,.35,.08);
  if(!H.feeder)line(brass,[[21.85,12,-103.51],[21.11,12,-103.44],[20.86,11,-103.56],[20.86,9.96,-103.72]],.094);
  for(const dx of [-1,1])beam(light,[21.85+dx*.245,12,-103.56],[21.85+dx*.245,12,-103.47],.051,0,6);
}

function runner(H){
  const b=batch(),{width,r}=H.turbine,{beam,collar}=b;
  beam(iron,[-5.15,0,0],[5.15,0,0],.21,0,24);
  beam(ink,[-width/2,0,0],[width/2,0,0],1.01,0,40);
  // Swept bucket section. +X spin carries the forward quadrant down.
  const at=(a,x,h,v)=>[x,h*Math.cos(a)-v*Math.sin(a),h*Math.sin(a)+v*Math.cos(a)];
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    const profile=[[.84,-.11],[1.08,-.15],[1.29,-.09],[1.43,.025],[1.48,.16]];
    for(let j=1;j<profile.length;j++){
      const [u,v]=profile[j-1],[U,V]=profile[j];
      const g=new T.BoxGeometry(width,Math.hypot(U-u,V-v)+.02,.067);
      g.rotateX(a+Math.atan2(V-v,U-u));
      b.add(g,j===4?brass:j===1?ink:i%2?teal:0x259a96,...at(a,0,(u+U)/2,(v+V)/2));
    }
  }
  for(const X of [-width/2,-width/6,width/6,width/2]){
    collar(iron,X,0,0,r,.87,.13,true,40);
    collar(oxide,X,0,0,.39,.2,.32,true,24);
    for(let i=0;i<6;i++)beam(light,at(tau*i/6,X,.32,0),at(tau*i/6,X,1,0),.087,0,8);
  }
  return b;
}

function feeder(b,H,floor){
  const {plate,beam,line}=b,[gx,gz]=H.wheel.gear;
  if(!H.feeder){
    // The outfit bench omits the Summit wall. Use its guarded low route.
    const a=new T.Vector3(21.85,floor+.45,H.turbine.z),end=new T.Vector3(gx,floor+.45,gz);
    const side=end.clone().sub(a).normalize().applyAxisAngle(new T.Vector3(0,1,0),Math.PI/2);
    for(const s of [-.14,.14])beam(s<0?ink:brass,a.clone().addScaledVector(side,s).toArray(),end.clone().addScaledVector(side,s).toArray(),.116);
    for(let i=1;i<12;i++){
      const p=a.clone().lerp(end,i/12);
      plate(iron,p.x,floor+.19,p.z,.42,.37,.42);
      plate(ink,p.x,floor+.43,p.z,.52,.45,.52);
    }
    return;
  }
  const {x,z,corner}=H.feeder,y=14.3;
  // Twin jacketed feeds, pulled through cast boxes at both changes of direction.
  // Bolt cantilevers into the irregular east face and the flush plaza face.
  for(const s of [-1,1]){
    const Y=y+s*.147,c=s>0?brass:0x169fa0;
    line(c,[[x+s*.15,12.14,z],[x+s*.15,13.6,z],[x+s*.13,Y-.16,z+.12],
      [x,Y,z+.52],[x,Y,z+1.1]],.103);
    beam(c,[x,Y,z+1.08],[x,Y,corner],.104);
    beam(c,[x,Y,corner],[gx,Y,corner],.104);
    line(c,[[gx,Y,corner],[gx+s*.15,13.89,corner+.27],[gx+s*.15,13.51,gz],[gx+s*.15,11.74,gz],[gx+s*.15,10.82,gz]],.103);
  }
  for(const X of [x,gx]){
    plate(ink,X,y,corner,.87,.93,.82,.09);
    plate(teal,X,y,corner+.415,.7,.74,.065);
    for(const j of [-1,0,1])plate(light,X,y+j*.136,corner+.46,.47,.058,.05);
  }
  // The corner box sits beyond both faces. Its diagonal knee returns
  // north of the stone corner, independent of the two straight trays.
  beam(iron,[19.9,y-.38,-91.58],[x,y-.38,corner],.17,.19);
  beam(ink,[19.9,y-1.28,-91.58],[x,y-.38,corner],.12,.14);
  for(let i=1;i<=5;i++){
    const Z=corner-i*2.41;
    plate(iron,20.95,y-.32,Z,2.22,.16,.19);
    beam(ink,[19.9,y-1.25,Z],[21.7,y-.32,Z],.12,.14);
    plate(ink,x,y,Z,.39,.77,.14);
  }
  for(let i=0;i<=8;i++){
    const X=gx+i*2.16;
    plate(iron,X,y-.31,-90.98,.19,.17,1.04);
    plate(ink,X,y,corner,.14,.76,.36);
    beam(ink,[X,y-.87,-91.42],[X,y-.31,corner],.09);
  }
  plate(ink,gx,12.13,gz-.23,.5,2.95,.29);
  for(const h of [11.42,12.38,13.31])plate(light,gx,h,gz,.64,.12,.37);
}

export function* sunWorks(parent,H,floor){
  const root=new T.Group(),{turbine:t}=H,m=finishes(),fixed=batch();
  root.name='Sun race · generating station';parent.add(root);
  retaining(root,H,floor,m.stone);yield;
  header(fixed,H);yield;
  tailrace(fixed,H,floor);yield;
  feeder(fixed,H,floor);
  fixed.build(root,'Sun race · covered header, return and power line',m.steel);yield;
  const rotor=runner(H).build(root,'Sun race · bucket runner',m.steel);
  rotor.position.set(t.x,t.y,t.z);
  const flow=spillway(root,H,floor);
  return time=>{rotor.rotation.x=t.spin;flow(time,H.q,t.spin)};
}
