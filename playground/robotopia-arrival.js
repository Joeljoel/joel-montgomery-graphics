import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,ring,bake} from './models.js?v=0.1614.0-dev';
import {finish} from './lighting.js';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';
import {C,mason,building} from './tutorial-italian.js?v=0.1438.0-dev';
import {flight} from './tutorial-village-view.js?v=0.1614.0-dev';
import {balustrade} from './tutorial-mill-view.js?mill=2&v=0.1614.0-dev';

// View only. +Z faces the street, the reader hinges are at z=0. During the
// ticket walk the set stands beyond the park's far clip and is drawn only in
// its own pass. Afterwards the same models close the east end of the ticket
// court, so the booth, car park, road and rival gate are there to look back at.
const navy=0x185370,mint=0x24b6ac,cream=0xfff1d2,gold=0xffb834,red=0xe35532;
const shade=0x11304a,sand=0xd7b88f,glass=0x4caabd;
const pi=Math.PI;
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
function sign(g,text,x,y,z,w,h){
  const c=document.createElement('canvas');
  c.width=text==='ROBOTOPIA'?1024:256;c.height=c.width/4;
  const ctx=c.getContext('2d');
  ctx.scale(c.width/1024,c.height/256);
  ctx.font='1000 164px "Avenir Next", system-ui, sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  ctx.translate(512,129);ctx.scale(934/ctx.measureText(text).width,1.28);
  for(const [ink,dy] of [['#092b43',10],['#fff2cd',0]]){
    ctx.fillStyle=ctx.strokeStyle=ink;ctx.lineWidth=6;
    ctx.strokeText(text,0,dy);ctx.fillText(text,0,dy);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const face=part(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,alphaTest:.45}),x,y,z);
  face.castShadow=face.receiveShadow=false;
}
// Low cut-stone wings turn back into taller courses behind the clock.
// Use the lesson's mineral finish only on masonry, away from the enamel.
// lobby: the approach shot's stand-in for the park behind the reader.
// screen: the south wing beside the gatehouse, an open railing from inside.
function forecourt(front,lobby,screen){
  const g=lobby,facing=group(front),near=group(screen);
  const stone=group(g),blocks=[sand,0xcfae84,0xdcc09a,0xc9a67b,0xd3b28a],joint=0x988166;
  // Reuse the piazza's tilework and rails at their court offsets from
  // the reader. Local +X faces out through the kiosks after the turn.
  const court=group(lobby),iron=group(court),out=mason(court,'Robotopia · distant piazza');
  court.rotation.y=-pi/2;
  const x=-READER-3-1.8;
  flight(out,{x,z:0,w:3.6,d:13.5,lo:0,count:6,run:.6,rise:.2},0);
  for(const z of [-4.75,4.75])balustrade(iron,{z,w:3.6,h:2.23},x);
  bake(iron);
  out.solid(-46,x-1.8,-7,7,0,1.2,C.travertine);
  out.solid(-46,-31,-7,7,1.2,2.85,C.deep);
  out.solid(-46,-31,-7,7,2.85,3.05,C.mint);
  building(out,{box:[-48,-46,-7,7],top:14,tone:C.straw,sides:{
    E:{levels:[3.05,6.9,10.5],rows:[{n:3,kind:'arcade',sill:0},
      {n:3,kind:'tall',sill:.65,tall:2},{n:3,kind:'loggia',rail:.8}]}
  }});
  out.finish();
  const shrub=new T.IcosahedronGeometry(.69,0);
  for(const [u,z,h] of [[-6,-29,4.5],[4.8,-40,4.9]]){
    rod(g,navy,u,h/2,z,2,h);
    rod(g,gold,u,h,z,2.04,.12);
    for(let j=-1;j<=1;j++)
      part(g,shrub,j?0x3d973e:0x8ecc35,u+j*.82,h+.52,z).scale.y=j?1:1.72;
  }
  for(const s of [-1,1]){
    // The first bays start behind the corner piers. South of the reader
    // they are a separate piece, up to the end of the ticket court.
    for(const [from,to] of s<0?[[7,13],[13,34]]:[[7,34]]){
      const cut=s<0&&from===7,wall=cut?near:facing,trim=cut?screen:front;
      const x=s*(from+to)/2,w=to-from;
      box(wall,joint,x,1.91,-1.6,w,3.82,2);
      for(let row=0;row<4;row++)for(let i=0;i<10;i++){
        const u=5.5+1.62*i+.81*(row%2);
        if(u>=from&&u<to)box(wall,blocks[(3*i+row)%5],s*u,1.55+.65*row,-.6,1.6,.63,.13);
      }
      box(trim,navy,x,.59,-1.6,w,1.18,2.16);
      box(trim,mint,x,1.25,-1.6,w,.15,2.23);
      box(wall,cream,x,3.8,-1.6,w,.22,2.35);
      box(trim,mint,x,4,-1.6,w,.21,2.48);
    }
    for(const [near,far,h] of [[1,7,4.3],[7,15,6.3],[15,26,8.6],[26,47,12]]){
      const z=-(near+far)/2,d=far-near;
      box(stone,sand,s*7.6,h/2,z,1.2,h,d);
      box(stone,0xe5cfac,s*7.6,h,z,1.42,.24,d);
      box(g,mint,s*7.6,h+.17,z,1.48,.12,d);
      for(let i=0;i<Math.floor((h-1.52)/1.22);i++)
        box(stone,blocks[(i+near)%5],s*7,2.13+i*1.22,z,.11+(i%3)*.06,1.19,d-.03);
    }
    box(g,navy,s*7,.61,-24,.34,1.22,46);
    box(g,mint,s*7,1.4,-24,.36,.24,46);
    box(g,mint,s*6.55,.008,-24,.18,.016,46);
    // Stepped corner piers with a recessed round ventilation grille.
    const x=s*6.63;
    box(facing,joint,x,2.59,-.91,1.88,5.18,2.15);
    for(let i=0;i<7;i++)
      box(facing,blocks[(i*3)%5],x,.37+.74*i,-.89,1.94,.725,2.26);
    box(front,navy,x,.41,-.9,2.1,.82,2.45);
    box(facing,cream,x,.89,-.9,2.13,.17,2.49);
    box(front,mint,x,3.68,-.9,2.01,.17,2.38);
    box(facing,cream,x,5.2,-.9,2.14,.21,2.5);
    box(front,navy,x,5.39,-.9,2.26,.2,2.6,.08);
    box(front,mint,x,5.55,-.9,2.16,.19,2.51,.09);
    rod(front,navy,x,4.45,.27,.52,.14).rotation.x=pi/2;
    rod(front,shade,x,4.45,.35,.406,.04).rotation.x=pi/2;
    ring(front,gold,x,4.45,.372,.428,.042);
    for(const i of [-1,0,1])box(front,cream,x,4.45+.17*i,.39,.72-.1*Math.abs(i),.052,.085);
  }
  for(const part of [stone,facing,near])stoneSkin(bake(part),ROCK.cut,'Robotopia gatehouse',null,0,true);
}

// Fold the blades along a raised spine and let the outer tier droop
// over the rim. All the planters share the same low-poly leaf.
function palmBlade(){
  const leaf=new T.SphereGeometry(1,6,6),p=leaf.attributes.position;
  for(let i=0;i<p.count;i++){
    const t=(p.getY(i)+1)*.5;
    p.setXYZ(i,.31*p.getX(i),2.35*t*(1-t)-.09*Math.abs(p.getX(i))-.05*p.getZ(i),1.42*t);
  }
  leaf.computeVertexNormals();
  return leaf;
}
function gate(g,root,street,lobby,screen,core){
  const wings=[],lamp=new T.MeshBasicMaterial({color:0xffae22});
  const blade=palmBlade();
  forecourt(street,lobby,screen);
  for(const s of [-1,1]){
    for(let j=0;j<4;j++)rod(street,0xffea9b,s*(.694+1.34*j),3.409,1.482,.113,.042);
    const x=3.3*s;
    // Curved return on each kiosk, inset service glass, sill, ticket
    // dispenser and the pair of cyan eyes behind the glass.
    box(core,navy,x,1.62,.02,3.36,3.24,2.07,.22);
    box(g,mint,x,.51,.047,3.41,.98,2.02,.13);
    box(g,navy,x,.12,.06,3.45,.19,2.06,.055);
    for(const d of [-1,1])for(let i=0;i<4;i++)
      box(g,0x147879,x+d*(.87+.12*i),.51,1.064,.05,.32,.022);
    box(g,cream,x,.96,.15,3.53,.13,2.39,.06);
    box(core,glass,x,1.81,1.058,2.97,1.45,.055);
    box(core,glass,s*1.61,1.81,0,.05,1.45,1.72);
    for(const d of [-1,1]){
      box(g,cream,x+d*.93,1.81,1.095,.078,1.51,.07);
      box(g,cream,s*1.57,1.81,d*.55,.07,1.51,.076);
    }
    box(g,navy,x,1.61,1.106,1.22,.86,.11,.055);
    box(g,shade,x,1.61,1.115,1.09,.74,.13,.065);
    for(const d of [-1,1])box(g,0x86ffff,x+d*.185,1.63,1.19,.095,.23,.025,.012);
    box(g,gold,x,1.09,1.24,.84,.13,.22,.05);
    box(g,shade,x,1.09,1.356,.5,.042,.02);
    // A printed stub peeking out from each counter slot.
    box(g,cream,x,1.057,1.5,.365,.013,.3).rotation.x=.22;
    box(g,red,x,1.04,1.609,.363,.014,.054).rotation.x=.22;
    for(let i=-2;i<=2;i++)box(g,navy,x+.057*i,1.061,1.536,.024,.014,.013);
    sign(g,'TICKETS',x,2.855,1.069,2.18,.51);
    // Striped canvas with a rolled lip, pitched off the kiosk roof.
    for(let j=-3;j<=3;j++){
      const tint=j%2?red:cream;
      box(g,tint,x+j*.51,3.23,1.31,.51,.1,1.02).rotation.x=.24;
      box(g,tint,x+j*.51,3.04,1.784,.51,.19,.093,.045);
    }
    box(g,sand,s*5.38,1.95,.15,.85,3.9,2.4,.09);
    box(g,navy,s*5.38,.32,.15,.92,.64,2.46);
    box(g,mint,s*5.38,.69,.15,.95,.1,2.5);
    for(let i=1;i<5;i++)box(g,0xb49271,s*5.38,.735+i*.55,1.354,.74,.018,.014);
    box(g,cream,s*5.38,3.6,.15,1.06,.35,2.55,.08);
    // Reader heads flank a clear 2 m lane. The two short paddles
    // rotate away from the visitor, then stay folded along the rails.
    const u=1.23*s;
    box(g,navy,u,.54,0,.46,1.08,1.47,.12);
    box(g,gold,u,1.055,0,.48,.16,1.48,.072);
    box(g,shade,u,1.14,.33,.32,.065,.49,.03);
    box(root,lamp,u,1.14,.58,.24,.065,.045);
    const flap=group(root,s*.997,.64,0);
    box(flap,mint,-s*.477,0,0,.946,.58,.102,.05);
    box(flap,cream,-s*.477,.255,0,.946,.079,.113,.035);
    rod(flap,gold,0,0,0,.075,.7);
    bake(flap);wings.push([s,flap]);
    // Small potted fan palms on the outside of the queue.
    for(const [a,b,size] of [[6.4,2.5,1],[8.6,1.8,1.32],[13,1.5,.95]]){
      const X=s*a;
      rod(street,0xad5636,X,.45,b,.86,.9,.63);
      rod(street,cream,X,.83,b,.9,.13);
      rod(street,0x783d32,X,.901,b,.8,.014);
      rod(street,0x87502f,X,1.68,b,.13,1.65,.21);
      for(let j=0;j<13;j++){
        const tier=j<6?0:j<10?1:2;
        const leaf=part(street,blade,[0x197654,0x389450,0x81b940][tier],X,2.45,b);
        leaf.scale.setScalar(size*(1.06-.11*tier));
        leaf.rotation.set(.16-.51*tier+.13*Math.sin(j*3),2.4*j+s*a,.1*Math.cos(j),'YXZ');
      }
    }
  }
  // Stepped enamel marquee, with a clock silhouette taken from
  // the older boardwalk gate. One large wordmark, no route instructions.
  box(g,navy,0,3.66,.36,12.16,.49,2.78,.17);
  box(g,gold,0,3.72,.37,12.21,.105,2.85,.048);
  box(g,mint,0,3.98,.3,11.97,.3,2.56,.13);
  box(g,cream,0,4.51,1.19,7.72,1.68,.72,.3);
  box(g,navy,0,4.51,1.52,7.45,1.47,.35,.16);
  sign(g,'ROBOTOPIA',0,4.49,1.71,7.16,1.4);
  for(const [r,z,c] of [[.86,1.06,navy],[.77,1.21,gold],[.64,1.36,cream]])
    rod(g,c,0,5.91,z,r,.17).rotation.x=pi/2;
  for(let j=0;j<12;j++){
    const a=j*pi/6;
    box(g,navy,.535*Math.sin(a),5.91+.535*Math.cos(a),1.455,.037,.093,.025).rotation.z=-a;
  }
  for(const [a,h] of [[-1.04,.32],[.85,.48]])
    box(g,shade,h*.5*Math.sin(a),5.91+h*.5*Math.cos(a),1.48,.064,h,.033).rotation.z=-a;
  rod(g,red,0,5.91,1.51,.091,.05).rotation.x=pi/2;
  return (scan=-1)=>{
    const open=ease((scan-.03)/.39);
    for(const [s,flap] of wings)flap.rotation.y=-s*1.52*open;
    lamp.color.setHex(scan>=0?0x62ffce:0xffae22);
  };
}

// The park side of the same two kiosks. Their solid core gives way to glazing
// on the same frame, so the car park and the road read through the windows. A
// plain clock face backs the one over the street. Open ironwork fills the
// court wall south of the corner pier, facing the crossing.
function courtSide(root){
  const g=group(root),panes=group(root),ink=0x123a55;
  for(const s of [-1,1]){
    const x=3.3*s;
    box(g,navy,x,.545,.02,3.36,1.09,2.07);
    box(g,navy,x,2.9,.02,3.36,.68,2.07,.06);
    for(const [u,z] of [[1.59,-.93],[1.59,.97],[-1.59,-.93],[-1.59,.97]])
      box(g,navy,x+u,1.82,z,.18,1.6,.18);
    box(g,cream,x,1.07,-1.09,3.42,.13,.2,.05);
    box(g,mint,x,.53,-1.025,3.04,.74,.05,.02);
    for(const d of [-1,0,1])box(g,navy,x+d*1.01,.53,-1.055,.93,.6,.03,.012);
    for(const d of [-1,0,1])box(g,mint,x+d*1.01,.53,-1.075,.79,.46,.02,.01);
    box(g,navy,x,.08,-1.06,3.44,.16,.1);
    for(const d of [-1,1])box(g,cream,x+d*.93,1.82,-1.0,.078,1.51,.07);
    box(g,gold,x,2.62,-1.045,3.3,.07,.06);
    // Inside the walls the gate wears the village's plaster and pale quoins.
    const pier=6.63*s;
    box(g,0xefbd8e,pier,2.95,-.9,1.985,4.0,2.305);
    box(g,mint,pier,3.68,-.9,2.03,.17,2.4);
    box(g,0xe2a374,pier,2.33,-2.062,1.02,2.1,.03);
    box(g,0xf6d3a6,pier,2.33,-2.082,.84,1.92,.03);
    for(const d of [-1,1])for(let i=0;i<9;i++)
      box(g,i%2?0xe9d8b8:cream,pier+d*(i%2?.86:.8),1.2+.44*i,-1.955,i%2?.29:.41,.41,.26);
    box(g,0xefbd8e,s*5.38,2.08,.15,.88,2.7,2.43);
    // Behind the glass: the clerk terminal, a stool and two rolls of stubs.
    box(g,shade,x,1.61,.98,1.18,.82,.13,.05);
    for(let i=-1;i<=1;i++)box(g,mint,x+i*.24,1.64,.905,.13,.4,.02);
    box(g,cream,x,1.07,.62,2.9,.06,.62);
    rod(g,gold,x+s*.55,.97,-.2,.05,.62);rod(g,red,x+s*.55,1.3,-.2,.27,.09);
    for(const [d,c] of [[-1.12,red],[1.14,gold]])rod(g,c,x+d,1.21,.6,.13,.2);
    rod(g,0xffeeb0,x,2.53,-.05,.34,.05);
    for(const [z,w] of [[.98,2.97],[-.95,2.97]])box(panes,0xffffff,x,1.82,z,w,1.46,.02);
    box(panes,0xffffff,s*1.63,1.82,.02,.02,1.46,1.72);
  }
  // Marquee and clock, finished on the back like the front.
  box(g,navy,0,4.51,.8,7.3,1.3,.08,.03);
  for(const y of [3.93,5.09])box(g,gold,0,y,.75,7.3,.07,.06);
  for(let i=-2;i<=2;i++){
    box(g,mint,i*1.44,4.51,.74,1.28,.9,.05,.02);
    rod(g,cream,i*1.44,4.51,.715,.3,.05).rotation.x=pi/2;
    rod(g,navy,i*1.44,4.51,.7,.2,.05).rotation.x=pi/2;
  }
  for(const [r,z,c] of [[.77,.95,gold],[.64,.93,cream]])rod(g,c,0,5.91,z,r,.05).rotation.x=pi/2;
  for(let j=0;j<12;j++){
    const a=j*pi/6;
    box(g,navy,.535*Math.sin(a),5.91+.535*Math.cos(a),.895,.037,.093,.02).rotation.z=-a;
  }
  // The hour matches the street face, so the hands lean the other way here.
  for(const [a,h] of [[1.04,.32],[-.85,.48]])
    box(g,shade,h*.5*Math.sin(a),5.91+h*.5*Math.cos(a),.885,.064,h,.02).rotation.z=-a;
  rod(g,red,0,5.91,.87,.08,.03).rotation.x=pi/2;
  // Threshold between the court's paving and the forecourt.
  box(g,0xe9cfa6,0,-.11,-1,18,.2,.9);
  box(g,0xfff0d4,0,-.004,-.92,3.1,.012,.62);
  box(g,cream,-9.29,.2,-1.05,3.5,.44,.34);
  box(g,mint,-9.29,.45,-1.05,3.5,.08,.4);
  for(const y of [.72,2.55])box(g,ink,-9.29,y,-1.05,3.4,.075,.075);
  for(let i=0;i<=15;i++){
    const x=-7.63-i*.22;
    rod(g,ink,x,1.68,-1.05,.026,2.4);
    part(g,new T.OctahedronGeometry(.075),gold,x,2.95,-1.05).scale.y=1.7;
    if(i%2)ring(g,ink,x+.11,2.33,-1.05,.09,.018);
  }
  for(const x of [-7.62,-10.96]){box(g,navy,x,1.55,-1.05,.2,3,.2);part(g,new T.IcosahedronGeometry(.15),gold,x,3.18,-1.05)}
  bake(g);
  const pane=bake(panes);
  pane.material=new T.MeshPhongMaterial({color:0x9fdce0,transparent:true,opacity:.2,depthWrite:false,shininess:90,specular:0x6fa3ad});
  pane.castShadow=pane.receiveShadow=false;
  return [g,panes];
}

// Cold glass and bright coachwork. The cabin, tyres and trim are common
// to every paint scheme. Local +Z is the nose, -Z the charging socket.
function motorPool(root,street){
  const proto=new T.Group(),trim=group(proto),parkedWheels=group(proto),rubber=0x182339;
  parkedWheels.name='Parked tyres';
  const shell=box(proto,red,0,.56,0,1.34,.72,2.16,.26);
  shell.name='Coachwork';
  const cabin=box(proto,new T.MeshPhongMaterial(),0,1.015,-.055,1.235,1,1.81,.35);
  finish(cabin.material,'glass');
  box(trim,cream,0,1.403,-.065,1.11,.26,1.56,.128);
  box(trim,cream,0,.818,-.055,1.31,.145,1.89,.072);
  box(trim,rubber,0,.29,0,1.24,.21,2.09,.1);
  box(trim,cream,0,.47,1.065,.87,.073,.044);
  box(trim,navy,0,.55,-1.086,.29,.21,.04);
  const wheel=[[.611,.299,rubber,.204],[.714,.197,cream],[.727,.119,navy],[.737,.087,0x56eee8]]
    .map(([x,r,c,w=.016])=>[x,new T.CylinderGeometry(r,r,w,16),c]);
  // Keep a non-symmetric lug detail on the cream rim, so rotation is
  // visible even on these small, softly rounded robot-sized EVs.
  function dressWheel(g,s,x,y,z){
    for(const [u,geo,c] of wheel)part(g,geo,c,x+s*(u-.611),y,z).rotation.z=pi/2;
    for(let i=0;i<4;i++){
      const a=i*pi/2;
      box(g,navy,x+s*.118,y+.154*Math.cos(a),z+.154*Math.sin(a),.01,.045,.016).rotation.x=a;
    }
  }
  const rollingWheels=[-1,1].map(s=>{
    const g=new T.Group();g.name='Rolling tyre';
    dressWheel(g,s,0,0,0);bake(g);return g;
  });
  for(const s of [-1,1]){
    box(trim,cream,s*.618,1.114,-.18,.049,.63,.077);
    box(trim,rubber,s*.67,.709,-.072,.03,.049,.19);
    box(trim,0xff4025,s*.448,.605,-1.071,.207,.085,.033);
    for(const d of [-1,1]){
      box(trim,cream,s*.556,1.095,d*.69-.055,.075,.634,.105).rotation.x=-d*.25;
      dressWheel(parkedWheels,s,s*.611,.299,d*.663);
    }
  }
  bake(trim);bake(parkedWheels);
  const paints=new Map();
  function car(x,y,z,yaw,tint,rolling=false){
    const ev=proto.clone();
    root.add(ev);ev.name='Micro EV';
    ev.position.set(x,y,z);ev.rotation.y=yaw;
    if(!paints.has(tint)){
      const paint=shell.material.clone();paint.color.setHex(tint);
      finish(paint,'lacquer');paints.set(tint,paint);
    }
    ev.getObjectByName(shell.name).material=paints.get(tint);
    // Parked cars retain one static tyre batch; moving cars use shared
    // pre-baked wheel geometry and only four local rotation updates.
    if(rolling){
      ev.remove(ev.getObjectByName('Parked tyres'));
      for(const s of [-1,1])for(const d of [-1,1]){
        const tyre=rollingWheels[(s+1)/2].clone();
        ev.add(tyre);tyre.position.set(s*.611,.299,d*.663);
      }
    }
    return ev;
  }

  // A short run of perpendicular bays. Leave one empty to expose the
  // wheel stop, bay paint and the matching unplugged pedestal.
  box(street,0x535e71,10.3,.012,7.67,14,.024,4.76);
  box(street,cream,3.31,.076,7.67,.17,.152,4.76,.07);
  box(street,cream,10.3,.076,5.33,14,.152,.17,.07);
  const orange=0xff7025;
  for(const [i,c] of [orange,mint,null,0x9a80ec,gold,cream].entries()){
    const x=4.48+i*2.28,z=7.82;
    box(street,cream,x+1.14,.03,7.7,.067,.012,4.43);
    box(street,0x27374d,x,.106,6.75,1.25,.16,.16);
    const u=x+.26;
    box(street,cream,u,.589,9.42,.39,1.13,.314,.115);
    box(street,navy,u,.829,9.42,.399,.387,.323,.105);
    box(street,0x62fff9,u,.89,9.42,.409,.124,.336,.051);
    box(street,mint,u,.114,9.42,.453,.18,.4);
    if(c){
      car(x,.024,z,pi,c);
      part(street,curveTube([[x,.574,8.90],[x,.574,9.07],[u-.18,.31,9.17],[u,.57,9.32]],.038,14),rubber);
    }
  }
  // Opposing streams pass the crossing at different points in the reverse.
  const traffic=[[3,12.23,-4.6,mint],[-10,12.23,-4.6,gold],[-14,16.2,4.1,orange],
    [-2,16.2,4.1,0xa887ff]].map(([x,z,v,c])=>{
      const ev=car(x,-.14,z,Math.sign(v)*pi/2,c,true);
      return {ev,x,v,wheels:ev.children.filter(o=>o.name==='Rolling tyre')};
    });
  return (t,loop)=>{
    for(const {ev,x,v,wheels} of traffic){
      ev.visible=t>=3;
      ev.position.x=x+v*(t-3);
      // From the court the road runs on. Wrap well outside either opening.
      if(loop)ev.position.x-=96*Math.round(ev.position.x/96);
      // All cars advance along their local +Z, including the opposite
      // lane. Roll around local +X using travelled distance / tyre radius.
      if(ev.visible)for(const tyre of wheels)tyre.rotation.x=Math.abs(v)*(t-3)/.299;
    }
  };
}

function curveTube(points,r,n){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return new T.TubeGeometry(path,n,r,6);
}

const crossing=-4.61;
function avenue(g,lobby){
  box(lobby,0xe8c99e,0,-.19,-25.25,108,.38,49.3);
  box(g,0xc1a381,0,-.20,4.75,108,.38,10.7);
  const pavers=[0xedc69e,0xf8d5af,0xeec2a2,0xf4cca2,0xe9bf9c];
  for(let row=0;row<9;row++){
    const z=-.6+(row+.5)*1.12;
    for(let i=-9;i<=9;i++){
      const x=1.68*(i+(row%2)*.5);
      box(g,pavers[(i*i+row*3+Math.abs(i))%5],x,-.025,z,1.663,.05,1.104);
    }
  }
  for(let j=0;j<2;j++)
    box(g,j?0xe1b482:0xc88861,0,-.022,9.635+j*.31,108,.044,.295);
  box(g,0x434e64,0,-.34,14.25,108,.4,8.3);
  box(g,0xd1b8a7,0,-.19,39.2,108,.38,41.6);
  for(let i=-9;i<=9;i++)if(i)box(g,0xffdda0,crossing+i*5,-.132,14.25,2.48,.016,.115);
  for(const s of [-1,1]){
    const z=14.25+s*4.05;
    for(const d of [-1,1]){
      const x=crossing+d*2.37;
      box(g,cream,x+d*24,-.075,z,48,.15,.21);
      rod(g,navy,x,.435,z+s*.46,.128,.87);
      rod(g,0x76fffa,x,.705,z+s*.46,.133,.118);
    }
    box(g,0x788394,0,-.136,z-s*.26,108,.008,.29);
    box(g,cream,crossing+s*2.87,-.129,14.25-s*1.96,.25,.02,3.26);
  }
  for(let j=-4;j<=4;j++)box(g,0xf7eed7,crossing,-.13,14.25+j*.84,3.8,.02,.41);
  for(const x of [-17,-12,3.6,13]){
    rod(g,0x254253,x,2.18,19.06,.064,4.36,.12);
    rod(g,navy,x,4.39,19.06,.28,.203,.58);
    rod(g,cream,x,4.264,19.06,.51,.064);
    rod(g,gold,x,4.48,19.06,.28,.052);
  }
}

// Plant in layers, with warm flowers just above the dark outer leaves.
// Crown and understory share one folded blade and a single baked bed.
function gardens(g){
  const blade=palmBlade(),bud=new T.IcosahedronGeometry(1,0);
  const bed=new T.Group();
  rod(bed,0xd69360,0,.164,0,1.12,.328,1.04);
  rod(bed,cream,0,.32,0,1.16,.137);
  rod(bed,0x40532f,0,.385,0,1.04,.02);
  for(let i=0;i<26;i++){
    const a=i*2.4,h=(i%5)*.11;
    const m=part(bed,blade,[0x288039,0x8fbe28,0x519829][i%3],.49*Math.sin(a),.38,.49*Math.cos(a));
    m.scale.set(.74,.59+h,.48);m.rotation.set(.19-h*1.65,a,.13,'YXZ');
    if(i%4)continue;
    const x=.81*Math.sin(a),z=.81*Math.cos(a);
    for(let j=0;j<5;j++){
      const b=j*2*pi/5;
      const petal=part(bed,bud,i%3?0xff5335:gold,x+.092*Math.sin(b),.835,z+.092*Math.cos(b));
      petal.scale.set(.092,.076,.13);petal.rotation.set(-.57,b,0,'YXZ');
    }
    part(bed,bud,0xffbe19,x,.901,z).scale.setScalar(.057);
  }
  bake(bed);
  for(const [x,z,size,h] of [[-4.74,7.24,1.18,0],[-9.43,7.81,1.48,5.3],[4.11,4.07,.93,0],[-7.85,4.3,1.4,4.55],
    [10.61,3.59,1.46,5.37],[-9.59,20.95,1.18,0],[.59,20.95,1.18,0],
    [-15,21.37,1.47,4.17],[7,21.37,1.47,4.6]]){
    const b=bed.clone();g.add(b);b.scale.setScalar(size);b.position.set(x,0,z);b.rotation.y=x;
    if(!h)continue;
    rod(g,0x9e592f,x,h/2,z,.144,h,.278);
    for(let j=1;j<9;j++)
      rod(g,0xb5713c,x,h*j/9,z,.272-j*.014,.1,.289-j*.014);
    for(let j=0;j<15;j++){
      const tier=Math.floor(j/6);
      const leaf=part(g,blade,[0x257d35,0x6ab729,0xaad936][tier],x,h,z);
      leaf.scale.set(1.36,1.72,1.72-.32*tier);
      leaf.rotation.set(.43-.48*tier+.1*Math.sin(j*3),2.4*j+x,.16,'YXZ');
    }
  }
  // Timber seat on the shady side, brass queue ropes by the ticket windows.
  for(const z of [4.08,5.79])box(g,cream,-4.99,.365,z,.81,.73,.177,.073);
  for(let j=0;j<3;j++){
    box(g,0xd47b36,-4.73-.21*j,.445,4.94,.201,.11,1.98);
    box(g,0xed993b,-5.24-.034*j,.59+.15*j,4.94,.094,.132,1.98);
  }
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const x=s*(1.81+1.47*j);
      rod(g,gold,x,.405,2.77,.033,.81);
      rod(g,gold,x,.045,2.77,.096,.09,.16);
      part(g,bud,gold,x,.82,2.77).scale.setScalar(.08);
      if(j)part(g,curveTube([[x,.76,2.77],[x-s*.735,.57,2.77],[x-s*1.47,.76,2.77]],.028,9),shade);
    }
    const x=s*5.45;
    rod(g,gold,x,1.83,1.62,.047,3.66);
    part(g,bud,gold,x,3.76,1.62).scale.setScalar(.142);
    box(g,navy,x+s*.42,2.41,1.62,.75,2.28,.065);
    box(g,mint,x+s*.42,2.46,1.66,.68,2.12,.018);
    box(g,gold,x+s*.42,1.58,1.68,.68,.15,.024).rotation.z=s*.34;
    ring(g,cream,x+s*.42,2.85,1.68,.235,.024);
    for(let i=0;i<4;i++)box(g,cream,x+s*.42,2.85,1.68,.025,.46,.03).rotation.z=i*pi/4;
  }
}

// Guests have planted feet. Turn the visor towards a friend or the reader,
// and wave from the shoulder without translating an unarticulated figure.
function guests(root){
  const round=new T.SphereGeometry(1,8,6),faces=[];
  const joint=0x132d48;
  for(const [x,z,yaw,color,size,wave] of [
    [-3.66,3.67,.77,gold,.89,true],[-2.58,3.93,-1.3,0xef5360,1],
    [2.22,5.1,-.51,0xb078ee,1.02,true],[3.21,2.01,pi,mint,.87],
    [-4.78,19.76,2.4,0x42dbde,.96],[-3.6,20.08,-2.11,gold,1.04,true],
    [-.73,19.19,-1.9,0xf977ae,1]
  ]){
    const bot=group(root,x,0,z),body=group(bot),head=group(bot,0,.942,0);
    bot.name='Park guest';bot.rotation.y=yaw;bot.scale.setScalar(size);
    const arm=wave?group(bot,.231,.536,0):null;
    box(head,color,0,0,0,.666,.568,.591,.231);
    box(head,cream,0,0,.186,.617,.444,.289,.139);
    box(head,0x091e32,0,0,.226,.55,.389,.26,.129);
    part(body,round,color,0,.494,0).scale.set(.245,.196,.211);
    rod(body,joint,0,.337,0,.15,.106);
    rod(body,cream,0,.391,0,.209,.044);
    for(const s of [-1,1]){
      box(head,0x79fff5,s*.11,0,.358,.057,.151,.026);
      rod(head,joint,s*.33,0,0,.111,.05).rotation.z=pi/2;
      rod(head,cream,s*.36,0,0,.078,.025).rotation.z=pi/2;
      rod(body,joint,s*.114,.229,0,.072,.271);
      rod(body,color,s*.114,.188,0,.095,.084);
      box(body,joint,s*.117,.097,.038,.223,.194,.324,.076);
      const hand=s===1&&arm?arm:body,u=hand===arm?0:s*.244,y=hand===arm?0:.536;
      rod(hand,joint,u,y-.103,0,.055,.23);
      part(hand,round,color,u,y,0).scale.setScalar(.084);
      rod(hand,color,u,y-.18,0,.081,.066);
      part(hand,round,cream,u,y-.267,.027).scale.set(.09,.102,.099);
    }
    bake(body);bake(head);if(arm)bake(arm);
    faces.push({head,arm,phase:x+z});
  }
  return t=>{
    for(const {head,arm,phase} of faces){
      head.rotation.y=.253*Math.sin(phase+2.3*t);
      head.rotation.z=.073*Math.cos(phase+3*t);
      if(arm)arm.rotation.z=2.18+.38*Math.sin(phase+7*t);
    }
  };
}

// Pair a tubular spine with a contrasting upper rail. Placing the
// supports on the spline keeps the track grounded through both crests.
function coaster(g,points,spine,rail,support){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  part(g,new T.TubeGeometry(path,72,.205,7),spine);
  part(g,new T.TubeGeometry(path,72,.092,6),rail,0,.34,0);
  for(let i=0;i<=36;i++){
    const {x,y,z}=path.getPoint(i/36);
    box(g,support,x,y+.21,z,.099,.4,.133);
    if(i%3===0)rod(g,support,x,y/2,z,.128,y,.18);
  }
}

// Warm skyline behind the gatehouse. The wheel and flume tower bracket
// the clock, with open sky between their silhouettes.
function boardwalk(g){
  // Return behind the west wing, clear of the sightline to the stair rail.
  coaster(g,[[-30,3,-21],[-22,7,-20],[-16,5,-16],[-11.86,12.59,-13],[-6,4,-11],[-8,2,-18]],
    0xff792a,cream,cream);
  const x=12.97,y=7.49,z=-10.2;
  const rotor=group(g,x,y,z),seats=[];
  rotor.name='Robotopia wheel';
  for(const s of [-1,1]){
    box(g,cream,x+s*1.74,y/2,z+.48,.31,7.82,.36).rotation.z=s*.46;
    ring(rotor,cream,0,0,s*.39,4.15,.106);
  }
  for(let i=0;i<14;i++){
    const a=i*pi/7,u=Math.sin(a),v=Math.cos(a);
    box(rotor,cream,u*2.07,v*2.07,0,.082,4.15,.091).rotation.z=-a;
    seats.push(new T.Vector3(u*4.15,v*4.15,0));
  }
  bake(rotor);
  const seat=new T.Group();
  rod(seat,0xf28b22,0,-.32,0,.48,.45,.36);
  rod(seat,navy,0,0,0,.37,.26);
  rod(seat,gold,0,.186,0,.32,.15,.49);
  const shell=bake(seat),gondolas=new T.InstancedMesh(shell.geometry,shell.material,seats.length);
  gondolas.name='Wheel gondolas';gondolas.castShadow=gondolas.receiveShadow=true;
  // Includes a full revolution and all counter-rotated cabin corners.
  gondolas.boundingSphere=new T.Sphere(new T.Vector3(),5.3);
  gondolas.instanceMatrix.setUsage(T.DynamicDrawUsage);rotor.add(gondolas);
  const matrix=new T.Matrix4(),axis=new T.Vector3(0,0,1),q=new T.Quaternion(),one=new T.Vector3(1,1,1);
  const turn=t=>{
    rotor.rotation.z=t*.16;q.setFromAxisAngle(axis,-rotor.rotation.z);
    seats.forEach((p,i)=>gondolas.setMatrixAt(i,matrix.compose(p,q,one)));
    gondolas.instanceMatrix.needsUpdate=true;
  };
  turn(0);
  rod(g,gold,x,y,z,.578,1.66).rotation.x=pi/2;
  rod(g,red,x,y,z+.88,.418,.13).rotation.x=pi/2;
  const u=-6.54;
  rod(g,cream,u,4.81,-13,1.58,9.62);
  rod(g,glass,u,9.5,-13,1.65,1.42);
  for(let j=0;j<8;j++)
    rod(g,cream,u+1.68*Math.sin(j*pi/4),9.5,-13+1.68*Math.cos(j*pi/4),.076,1.42);
  rod(g,red,u,10.32,-13,2.01,.29);
  rod(g,mint,u,10.95,-13,.26,1.04,2);
  rod(g,gold,u,12,-13,.055,1.35);
  box(g,gold,u+.56,12.32,-13,1.09,.52,.06);
  for(let i=0;i<2;i++){
    const path=[];
    for(let j=0;j<=18;j++){
      const a=j*.35;
      path.push([u+3.39*Math.cos(a),9.13-2.36*i-j*.13,-13+3.39*Math.sin(a)]);
    }
    part(g,curveTube(path,.402,45),i?gold:0xff8634);
  }
  // A real slow wheel, on a fixed axle; the hanging gondolas always
  // remain vertical despite following the rim around its circumference.
  return turn;
}

const ink=0x342b58,iris=0x7451b5,melon=0xff4189,ice=0xe0eaff,cyan=0x55f6ff;
function futureRides(g,root){
  // Local X runs leftwards in the reverse. A low, curved monorail
  // passes in front of a glass dome, clear of the crest at centre.
  const track=new T.CatmullRomCurve3([[36,6.7,27],[21,8.76,29],[14,8.13,32],
    [10,6,39],[12,4,49]].map(p=>new T.Vector3(...p)));
  for(const [r,y,c] of [[.45,0,ink],[.47,.12,cyan],[.46,.24,ice]])
    part(g,new T.TubeGeometry(track,42,r,8),c,0,y,0);
  for(let i=0;i<=8;i++){
    const {x,y,z}=track.getPoint(i/8);
    rod(g,ice,x,y/2,z,.303,y,.18);
    rod(g,ice,x,y-.683,z,.79,1.36,.303);
  }
  const pod=group(root);
  pod.name='Sky train';
  box(pod,ice,0,1.38,0,3.56,1.46,1.63,.57);
  box(pod,ink,0,1.55,0,3.59,.786,1.694,.372);
  box(pod,melon,0,1.097,0,3.554,.17,1.68,.081);
  for(const s of [-1,1])box(pod,ice,s*.55,1.56,0,.097,.809,1.72);
  bake(pod);
  const cars=[pod,pod.clone(),pod.clone()];
  root.add(cars[1],cars[2]);
  const dome=new T.SphereGeometry(1,18,9);
  for(const [x,z,h,r] of [[18,37,3.91,5.8],[-18.6,32,4.62,5.33],[-3.8,36,2.87,3.86]]){
    rod(g,iris,x,h/2,z,r*.61,h);
    part(g,dome,0x579cd9,x,h,z).scale.set(r*.89,r*.62,r*.89);
    for(let j=0;j<5;j++){
      const rib=part(g,new T.TorusGeometry(r*.9,.058,5,24,pi),ice,x,h,z);
      rib.scale.y=.706;rib.rotation.y=j*pi/5;
    }
    rod(g,ice,x,h,z,r,.4,r*1.087);
    rod(g,melon,x,h-.267,z,r*1.074,.134);
    rod(g,ink,x,h-.58,z,r*1.081,.49,r*.788);
    rod(g,cyan,x,h-.86,z,r*.797,.121);
  }
  coaster(g,[[-37,3,39],[-27,8,33],[-21,13.21,32],[-16,8.51,34],[-11,3.6,37],
    [-7,7,44],[-4,4,48]],iris,melon,ice);
  // Canted satellite carousel. Rotate the complete rigid ride about its
  // inclined axle, including spokes, lens-shaped capsules and light rail.
  const x=-11.86,y=9.37,z=29.16;
  rod(g,ink,x,y/2,z,.31,y,.78);
  rod(g,melon,x,y-1.24,z,1.14,.24);
  const axle=group(root,x,y,z),rotor=group(axle);
  axle.rotation.z=.21;rotor.name='Orbiter';
  ring(rotor,cyan,0,0,0,3.56,.082).rotation.x=pi/2;
  rod(rotor,iris,0,0,0,.45,1.97,.77);
  part(rotor,dome,melon,0,.88,0).scale.set(.858,.55,.858);
  for(let i=0;i<8;i++){
    const a=i*pi/4,u=3.56*Math.sin(a),v=3.56*Math.cos(a);
    box(rotor,ice,u/2,0,v/2,.113,.113,3.56).rotation.y=a;
    part(rotor,dome,ice,u,0,v).scale.set(.651,.583,.651);
    rod(rotor,ink,u,.079,v,.659,.32);
    rod(rotor,melon,u,-.152,v,.662,.142);
  }
  bake(rotor);
  const axis=new T.Vector3(1,0,0),tangent=new T.Vector3();
  const spacing=3.74/track.getLength();
  return (t,loop)=>{
    rotor.rotation.y=t*.71;
    cars.forEach((pod,i)=>{
      let u=.543+.054*(t-3)-spacing*i;
      if(loop){u-=2.2*Math.floor(u/2.2);pod.visible=u<1;if(!pod.visible)return}
      track.getPointAt(u,pod.position);
      pod.quaternion.setFromUnitVectors(axis,track.getTangentAt(u,tangent).negate());
    });
  };
}

function opposite(root){
  const park=group(root,-5.36,0,0),g=group(park),move=futureRides(g,park);
  const z=23,lights=group(park);
  const crown=new T.IcosahedronGeometry(1,0);
  for(let i=-6;i<=6;i++){
    const x=i*4.4,z=41+Math.sin(i*4)*3;
    part(g,crown,0x237566,x,1,z).scale.set(5.6,3.1+Math.cos(i),4.2);
    part(g,crown,0x63a84f,x,1,z-4).scale.set(3.4,1.6,2.1);
  }
  for(const s of [-1,1]){
    box(g,ink,s*23,1.43,z+1,36,2.86,1.4);
    box(g,iris,s*23,2.88,z+1,36,.18,1.51);
    box(lights,melon,s*23,2.57,z+.258,36,.126,.129);
    for(let i=0;i<5;i++){
      const x=s*(8+i*6);
      box(g,ice,x,1.51,z+.664,.576,3.16,1.65).rotation.x=.18;
      box(g,iris,x,1.01,z-.25,4.76,1.68,.475);
      box(lights,cyan,x,1.84,z-.25,4.8,.113,.51);
    }
    // Paired, outward-swept fins, stepped forward from the wall.
    for(const [u,h,a,depth,c] of [[5.09,5.97,.46,z,melon],[3.81,8.1,.277,z-.59,cyan]]){
      const x=s*u;
      box(g,ink,x,h/2,depth,1.75,h,1.99,.224).rotation.z=-s*a;
      box(g,ice,x,h/2,depth-1,1.378,h,.36,.16).rotation.z=-s*a;
      box(lights,c,x+.314*s,h/2,depth-1.197,.192,h*.854,.077).rotation.z=-s*a;
      box(g,iris,x-.823*s,h/2,depth-1,.194,h,.141).rotation.z=-s*a;
    }
    box(g,iris,s*4,.338,z-.575,3.41,.676,2.7,.173);
    for(const u of [1.02,2.13]){
      box(g,iris,s*u,.588,z-.36,.536,1.176,1.068,.127);
      box(lights,cyan,s*u,1.16,z-.36,.544,.206,1.076,.09);
    }
  }
  const span=[[-3.9,4.15,z],[-2,4.73,z],[0,4.95,z],[2,4.73,z],[3.9,4.15,z]];
  part(g,curveTube(span,.68,24),iris);
  part(lights,curveTube(span,.124,24),melon,0,-.259,-.603);
  ring(lights,melon,0,6.39,21.92,1.764,.174);
  part(g,new T.SphereGeometry(1.168,24,14),ice,0,6.39,21.68);
  // Full 3D orbit, passing in front of the globe and behind its far limb.
  for(const [r,c] of [[2.41,iris],[2.59,melon]])
    ring(c===melon?lights:g,c,0,6.39,21.68,r,.117).rotation.set(1.34,0,-.281,'ZXY');
  // The gate faces away from the existing sun. Keep the inset strips
  // legible in its own shade without adding lights to the renderer.
  const strips=bake(lights);
  strips.material=new T.MeshBasicMaterial({vertexColors:true});
  strips.castShadow=strips.receiveShadow=false;
  bake(g);
  return (t,loop)=>{park.visible=t>=3;if(park.visible)move(t,loop)};
}

// Where the reader stands once the walk is over: in the end wall of the
// ticket court, 13.2 behind the spawn mark and clear of the resting boom.
// Must match the notch in tutorialTerrain().
export const READER=13.2;
const portal=new T.Box3(),view=new T.Frustum(),lens=new T.Matrix4();
// Cheap, conservative gate. The street shows through the court's east end and
// the rival's rides show over the roofs beside it, so test that whole side.
// Photo Flight can rise over the walls, so it tests the whole set instead.
export function streetInView(d,camera,player,free){
  const at=d?.active&&d.tutorial?.spawn,eye=camera.position;
  // The gatehouse screens the walking route. Flight can look straight
  // down the road from north of it, regardless of the frozen player.
  if(!at||!free&&player.z<93&&eye.z<93)return false;
  if(free&&(Math.abs(eye.x-at.x-40)>150||Math.abs(eye.z-at.z)>150))return false;
  portal.min.set(at.x+READER-2.4,at.y-.6,free?at.z-54:126);
  portal.max.set(at.x+READER+(free?60:1),at.y+24,free?at.z+54:192);
  camera.updateMatrixWorld();
  return view.setFromProjectionMatrix(lens.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)).intersectsBox(portal);
}

// Only the booth travels between the reverse and the corridor shot.
export function arrivalSet(scene,spawn){
  const root=group(scene,spawn.x,spawn.y,spawn.z+360),fixed=group(root),lobby=group(root),screen=group(root);
  root.name='Robotopia · street';root.rotation.y=-pi/2;root.visible=false;
  const booth=group(scene),kiosks=group(booth),core=group(booth);
  booth.name='Robotopia · admission';booth.visible=false;
  const admit=gate(kiosks,booth,fixed,lobby,screen,core),showRival=opposite(root);
  const inner=courtSide(booth);
  const drive=motorPool(root,fixed),greet=guests(root);
  const skyline=group(root);
  const turnWheel=boardwalk(skyline);bake(skyline);
  gardens(fixed);
  bake(kiosks);bake(core);
  avenue(fixed,lobby);bake(fixed);bake(lobby);bake(screen);
  // Hidden scenery costs nothing in the world-matrix walk.
  for(const g of [root,booth])g.updateMatrixWorld=function(force){if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force)};
  const {x:X,y:Y,z:Z}=root.position;
  const floor={x:X,h:Y,z:Z,w:24,d:12,kind:'tutorialFloor'};
  let inPark=null;
  function stand(park){
    if(park===inPark)return;
    inPark=park;
    root.position.set(park?X+READER:X,Y,park?spawn.z:Z);
    root.rotation.y=park?pi/2:-pi/2;
    lobby.visible=screen.visible=!park;
  }
  // The approach and the walk through it keep the kiosks' solid cores.
  function glaze(open){core.visible=!open;for(const g of inner)g.visible=open}
  stand(false);glaze(false);
  return {root,booth,floor,hide(){root.visible=booth.visible=false},
  // Ordinary play. One set of models, now closing the court. The paddles
  // have swung shut again and the road, rides and guests carry on.
  court(time){
    stand(true);glaze(true);
    root.visible=booth.visible=true;skyline.visible=false;
    booth.position.copy(root.position);booth.rotation.y=root.rotation.y;
    const t=3+time;
    admit();showRival(t,true);drive(t,true);greet(t);
  },frame(a,camera,model){
    stand(false);glaze(false);
    booth.position.copy(root.position);booth.rotation.y=root.rotation.y;
    booth.visible=true;
    const t=a.age,z=a.streetZ;
    // Traffic and monorail are staged from second three of the street
    // animation. Keep their opening marks when the reverse cut moves.
    const road=3+(t-a.reverseAt);
    admit(a.scan);showRival(road);drive(road);greet(t);
    skyline.visible=t<a.reverseAt;
    if(skyline.visible)turnWheel(t);
    // The walk solver still faces west. Rotate only its presentation
    // to face into the sunlit side of this off-map street.
    model.position.set(X-z,Y,Z);model.rotation.y+=pi;
    const shot=(x,y,back,aimX,aimY,aimZ,half,width)=>{
      camera.position.set(X-z-back,Y+y,Z+x);
      camera.lookAt(X-aimZ,Y+aimY,Z+aimX);
      camera.fov=360/pi*Math.atan(Math.max(half,width/camera.aspect));
    };
    if(camera.view?.enabled)camera.clearViewOffset();
    if(skyline.visible){
      // Track in from the parked cars, rising toward the waving guest.
      // Keep the near boot and clock in the same shot.
      const u=a.reduced?.65:ease(t/a.reverseAt);
      shot(2.38-1.82*u,1.03+.46*u,4.64-.26*u,.98-.73*u,2.27+.14*u,0,.50+.11*u,.65);
    }else{
      // Back through the open centre of the kiosks. The orbit over
      // the crossing stays above Joelbot as his visor turns to the reader.
      const u=a.reduced?.5:ease((t-a.reverseAt)/(a.insideAt-a.reverseAt));
      shot(.56-.40*u,1.92-.34*u,-3.94+.44*u,-.64+.20*u,1.58-.14*u,z,.53,.61);
    }
    camera.updateProjectionMatrix();
  },enter(camera,player,a){
    // West along the real spawn slab. The gate is now fixed in the
    // corridor and leaves the frame before the boom begins pulling back.
    // At 1.95 s past the reader the lens has cleared even the back
    // piers. Finish the pull while the last step is still settling.
    const pullAt=a.readerAt+1.95;
    const u=ease((a.age-pullAt)/(a.stopAt-.06-pullAt));
    if(a.age<pullAt){
      glaze(false);
      booth.position.set(player.x-a.streetZ,player.y,player.z);
      booth.rotation.y=pi/2;booth.visible=true;admit(a.scan);
    }
    if(u>=1)return;
    const shoulder=a.reduced?0:1-ease((a.age-a.insideAt)/2.08);
    const eye=camera.position.clone(),rot=camera.quaternion.clone();
    camera.position.set(player.x+2.42+.72*shoulder,player.y+1.09+.25*shoulder,player.z-.54*shoulder);
    camera.lookAt(player.x,player.y+.88+.26*shoulder,player.z-.24*shoulder);
    camera.position.lerp(eye,u);camera.quaternion.slerp(rot,u);
    const fov=360/pi*Math.atan(Math.max(.50,.41/camera.aspect));
    camera.fov=fov+(camera.fov-fov)*u;
    if(camera.view?.enabled)camera.view.offsetY*=u;
    camera.updateProjectionMatrix();
  }};
}
