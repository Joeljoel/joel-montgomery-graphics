import * as T from './vendor/three.module.min.js';
import {indexStaticStone} from './exact-static-index.js?v=0.1731.0-dev';

// Machinery pit under the Filter Works east room. Room-local coordinates.
// Three tiers from perimeter.pit.bays: raised press and gear shelves on open
// steelwork, middle benches, and a deep channel winding between them.
// One static batch, one glow batch and three instanced machine types, plus
// four steam banks. No textures, lights, shadows or per-frame allocation.
const X0=165.03,X1=192.97,Z0=-5.97,Z1=29.97,TOP=8.62;
const STEEL=0x8fa6b5,DARK=0x1b2c3a,IRON=0x33495a,COPPER=0xb8673a,AMBER=0xffb51f,RED=0xc43a22;

function batch(){
  const xyz=[],normal=[],rgb=[],v=new T.Vector3(),n=new T.Vector3(),c=new T.Color(),hot=new T.Color(0xff5a14);
  return {
    add(source,color,matrix,heat){
      const geo=source.index?source.toNonIndexed():source,p=geo.attributes.position,q=geo.attributes.normal;
      const turn=new T.Matrix3().getNormalMatrix(matrix);
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(matrix);n.fromBufferAttribute(q,i).applyMatrix3(turn).normalize();
        c.set(color);if(heat!==undefined){
          // Depth reads as falling light: cooler metal above, dim and rusty below.
          const d=Math.max(0,Math.min(1,(-3-v.y)/8));
          c.r*=1-.34*d;c.g*=1-.5*d;c.b*=1-.54*d;
          c.lerp(hot,.11*Math.exp(-Math.max(0,v.y-heat)/1.5));
        }
        xyz.push(v.x,v.y,v.z);normal.push(n.x,n.y,n.z);rgb.push(c.r,c.g,c.b);
      }
    },
    build(){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      geo.computeBoundingBox();geo.computeBoundingSphere();
      return geo;
    }
  };
}
const at=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new T.Matrix4().compose(
  new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
const cube=new T.BoxGeometry(1,1,1),tube=new T.CylinderGeometry(1,1,1,12),cone=new T.ConeGeometry(1,1,6),pyramid=new T.ConeGeometry(1,1,4);

function gearGeometry(){
  const shape=new T.Shape(),teeth=14;
  for(let i=0;i<teeth;i++)for(const [f,r] of [[-.36,.82],[-.2,1],[.2,1],[.36,.82]]){
    const a=(i+f)/teeth*Math.PI*2,x=r*Math.cos(a),y=r*Math.sin(a);
    i||f>-.36?shape.lineTo(x,y):shape.moveTo(x,y);
  }
  shape.closePath();
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4,hole=new T.Path();
    hole.absarc(.5*Math.cos(a),.5*Math.sin(a),.185,0,Math.PI*2,true);shape.holes.push(hole);
  }
  const b=batch();
  b.add(new T.ExtrudeGeometry(shape,{depth:.5,bevelEnabled:false,curveSegments:8}),STEEL,at(0,0,-.25));
  b.add(tube,AMBER,at(0,0,.05,Math.PI/2,0,0,.22,.64,.22));
  b.add(cone,DARK,at(0,0,.66,Math.PI/2,0,0,.17,.62,.17));
  // Studs on every spoke. The flat gears are no resting place either.
  for(let i=0;i<5;i++){
    const a=(i+.5)*Math.PI*.4;
    b.add(pyramid,RED,at(.62*Math.cos(a),.62*Math.sin(a),.47,Math.PI/2,0,0,.085,.48,.085));
  }
  return b.build();
}
function rollerGeometry(){
  // Machined profile: smooth around the axis, crisp at each turned edge.
  // Fourteen flats seat every cutter square, including the half-stepped rows.
  const xyz=[],normal=[],rgb=[],index=[],tint=new T.Color();
  const put=(x,y,z,nx,ny,nz,color)=>{
    tint.set(color);xyz.push(x,y,z);normal.push(nx,ny,nz);rgb.push(tint.r,tint.g,tint.b);
  };
  const band=(x0,r0,c0,x1,r1,c1,steps)=>{
    const run=Math.hypot(x1-x0,r1-r0),nx=(r0-r1)/run,nr=(x1-x0)/run,start=xyz.length/3;
    for(let i=0;i<steps;i++){
      const a=(i+.5)/steps*Math.PI*2,y=Math.cos(a),z=Math.sin(a),p=start+i*2,q=start+(i+1)%steps*2;
      put(x0,r0*y,r0*z,nx,nr*y,nr*z,c0);put(x1,r1*y,r1*z,nx,nr*y,nr*z,c1);
      index.push(p,q,p+1,p+1,q,q+1);
    }
  };
  band(-1.8,.98,IRON,1.8,.98,IRON,14);
  for(const [x0,r0,c0,x1,r1,c1,steps] of [
    [1.8,.98,DARK,1.84,1.07,AMBER,14],      // rolled lip
    [1.84,1.07,AMBER,1.97,1.07,0xffc44a,14],// guard collar
    [1.97,1.07,0xb06924,2,.81,DARK,14],     // turned face
    [2,.81,IRON,2.36,.74,STEEL,14],         // tapered hub, worn edge
    [2.36,.74,STEEL,2.43,.22,DARK,14],      // shoulder, closed under the journal root
    [2.4,.33,DARK,2.5,.24,STEEL,10],        // journal root
    [2.5,.24,STEEL,3.16,.24,IRON,10]        // journal, .02 inside the pedestal face
  ]){
    band(x0,r0,c0,x1,r1,c1,steps);
    band(-x1,r1,c1,-x0,r0,c0,steps);
  }
  // Flat-ground chisel cutters: blackened root, bright edge along the 1.48 sweep.
  const flank=Math.hypot(.2,.54),end=Math.hypot(.15,.54);
  for(let i=0;i<6;i++)for(let j=0;j<7;j++){
    const x=-1.54+i*.616,a=(j+(i%2)*.5)/7*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
    const corner=(u,r,w,nu,nr,nw,color)=>put(x+u,r*c-w*s,r*s+w*c,nu,nr*c-nw*s,nr*s+nw*c,color);
    for(const k of [-1,1]){
      const f=xyz.length/3;
      corner(-.24*k,.94,.2*k,0,.2/flank,.54*k/flank,DARK);
      corner(.24*k,.94,.2*k,0,.2/flank,.54*k/flank,DARK);
      corner(.09*k,1.48,0,0,.2/flank,.54*k/flank,0xdbe5e8);
      corner(-.09*k,1.48,0,0,.2/flank,.54*k/flank,0xdbe5e8);
      corner(.24*k,.94,.2*k,.54*k/end,.15/end,0,DARK);
      corner(.24*k,.94,-.2*k,.54*k/end,.15/end,0,DARK);
      corner(.09*k,1.48,0,.54*k/end,.15/end,0,0xdbe5e8);
      index.push(f,f+1,f+2,f,f+2,f+3,f+4,f+5,f+6);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(index);
  geo.computeBoundingBox();geo.computeBoundingSphere();
  return geo;
}
function pistonGeometry(){
  const b=batch();
  b.add(cube,IRON,at(0,0,0,0,0,0,2.5,.66,2.5));
  b.add(cube,AMBER,at(0,-.17,0,0,0,0,2.56,.18,2.56));
  b.add(tube,STEEL,at(0,-2.4,0,0,0,0,.46,4.3,.46));
  for(const x of [-.82,0,.82])for(const z of [-.82,0,.82])b.add(pyramid,RED,at(x,.6,z,0,Math.PI/4,0,.52,.58,.52));
  return b.build();
}

export function worksPitView(live,w,vaporBank,player,originX){
  const pit=w.perimeter.pit,DEEP=pit.floor,root=new T.Group(),solid=batch(),glow=batch();
  let F=DEEP;
  root.name='Filter Works · machinery pit';live.add(root);
  const box=(c,x,y,z,sx,sy,sz)=>solid.add(cube,c,at(x,y,z,0,0,0,sx,sy,sz),F);
  const gears=[],rollers=[],pistons=[],banks=[];
  const gear=(x,y,z,rx,ry,r,rate,phase=0)=>gears.push({x,y,z,r,rate,phase,q:new T.Quaternion().setFromEuler(new T.Euler(rx,ry,0))});
  const piston=(x,y,z,dir,q,phase)=>pistons.push({x,y,z,dir,phase,q});
  const upright=new T.Quaternion(),up=new T.Vector3(0,1,0);

  box(DARK,179,F+.01,12,27.96,.06,35.96);
  // Every bay is occupied: meshing gears, spiked rolls, stamping heads or a hot manifold.
  for(const {i,j,kind,floor} of pit.bays){
    const x=168.5+7*i,z=-2.4+7.2*j,side=(i+j)%2?-1:1;
    F=floor;
    if(F>DEEP)box(DARK,x,F-.24,z,7,.54,7.2);
    if(kind==='G'){
      glow.add(tube,0xff5a16,at(x-.7*side,F+.1,z-.4,0,0,0,2.5,.1,2.5));
      gear(x-.7*side,F+1,z-.4,-Math.PI/2,0,2.9,.85*side);
      gear(x+2.15*side,F+1,z+2.45,-Math.PI/2,0,1.45,-1.7*side,.2);
      gear(x+2.6*side,F+.75,z-2,0,Math.PI/2,1.9,2.6);
    }else if(kind==='R'){
      glow.add(cube,0xff6a18,at(x,F+.1,z,0,0,0,6.1,.1,.75));
      for(const s of [-1,1]){
        rollers.push({x,y:F+1.2,z:z+1.62*s,rate:1.7*s,phase:s*.3});
        for(const e of [-3.3,3.3])box(DARK,x+e,F+.75,z+1.62*s,.32,1.5,1.5);
      }
    }else if(kind==='P'){
      for(const a of [-1.65,1.65])for(const b of [-1.7,1.7]){
        box(IRON,x+a,F+.14,z+b,2.9,.28,2.9);
        piston(x+a,F+.72,z+b,up,upright,i*1.7+j+(a>0?1.55:0)+(b>0?.75:0));
      }
    }else{
      for(const s of [-1,0,1]){
        solid.add(tube,s?COPPER:STEEL,at(x,F+.82,z+2.1*s,0,0,Math.PI/2,.72,6.6,.72),F);
        for(const e of [-2.6,0,2.6]){
          solid.add(tube,DARK,at(x+e,F+.82,z+2.1*s,0,0,Math.PI/2,.85,.3,.85),F);
          solid.add(cone,RED,at(x+e+.85,F+1.95,z+2.1*s,0,0,0,.27,.95,.27));
        }
      }
      for(const e of [-1.22,0,1.22]){
        solid.add(tube,DARK,at(x+e,F+1.65,z,0,0,0,.36,.5,.36));
        glow.add(tube,0xffa02a,at(x+e,F+1.92,z,0,0,0,.25,.06,.25));
      }
      const steam=vaporBank();
      steam.position.set(x,F+1.8,z);root.add(steam);
      steam.material.uniforms.warning.value=1;banks.push({steam,delay:(i*1.3+j*.9)%3.7});
    }
  }
  // Knife-topped girders close the seams between bays.
  const ridge=(x,z,length,turn)=>{
    solid.add(cube,DARK,at(x,F+.55,z,0,turn,0,.34,1.1,length),F);
    const count=Math.round(length/1.2);
    for(let i=0;i<count;i++){
      const u=((i+.5)/count-.5)*length;
      solid.add(pyramid,i%2?AMBER:STEEL,at(x+u*Math.sin(turn),F+1.42,z+u*Math.cos(turn),0,turn+Math.PI/4,0,.25,.66,.25));
    }
  };
  // Shelf edges. The deck overhangs a recessed face carried on columns, or on
  // hydraulic jacks under the presses, with its drive or mains running down it.
  const face=(x,z,turn,length,hi,lo,kind,n)=>{
    const frame=at(x,0,z,0,turn),H=hi-lo,deep=H>6;
    const put=(geo,c,m,out=solid)=>out.add(geo,c,frame.clone().multiply(m),out===solid?lo:undefined);
    const wheel=(u,y,r,rate,phase)=>{
      const p=new T.Vector3(u,0,.42).applyMatrix4(frame);
      gear(p.x,y,p.z,0,turn,r,rate,phase);
      put(tube,STEEL,at(u,y,-.3,Math.PI/2,0,0,.2,1.3,.2));
      put(cube,DARK,at(u,y,-.72,0,0,0,1.1,1.1,.5));
    };
    put(cube,0x2b4152,at(0,(hi+lo)/2-.2,-1,0,0,0,length,H,.1));
    put(cube,0xff6a18,at(0,lo+.1,-.62,0,0,0,length-.5,.12,.42),glow);
    put(cube,DARK,at(0,hi-.3,-.06,0,0,0,length,.74,.24));
    for(let i=0;i<5;i++)put(cube,AMBER,at((i-2)*1.4,hi-.3,.08,0,0,.55,.42,.56,.04));
    // Knife-topped kerb along the drop.
    put(cube,DARK,at(0,hi+.3,-.2,0,0,0,length,.6,.3));
    for(let i=0;i<6;i++)put(pyramid,i%2?AMBER:STEEL,at((i-2.5)*1.16,hi+.9,-.2,0,Math.PI/4,0,.23,.62,.23));
    for(const u of [-3.1,0,3.1]){
      put(cube,DARK,at(u,lo+.24,-.38,0,0,0,1,.48,.95));
      if(kind==='P'){
        put(tube,IRON,at(u,lo+H*.27,-.4,0,0,0,.44,H*.54,.44));
        put(tube,AMBER,at(u,lo+H*.54,-.4,0,0,0,.52,.22,.52));
        put(tube,STEEL,at(u,lo+H*.76,-.4,0,0,0,.25,H*.48,.25));
      }else{
        put(cube,IRON,at(u,(hi+lo)/2,-.4,0,0,0,.36,H,.5));
        for(const e of [-1,1])put(cube,STEEL,at(u,(hi+lo)/2,-.4+e*.25,0,0,0,.6,H,.07));
      }
    }
    for(const s of [-1,1]){
      const rise=H-1.5;
      put(cube,IRON,at(s*1.55,lo+.4+rise/2,-.62,0,0,s*Math.atan2(2.7,rise),.2,Math.hypot(2.7,rise),.2));
    }
    if(n%2){
      const r=deep?1.75:1.25,y=lo+H*(deep?.62:.55),k=.63;
      wheel(-1.35,y,r,1.05,0);
      wheel(-1.35+r*1.56,y+r*.42,r*k,-1.05/k,.2);
    }else{
      for(const [u,c,r] of [[-1.6,COPPER,.44],[-.55,RED,.22],[1.6,COPPER,.32]]){
        const top=hi-1.05,foot=lo+.55;
        put(tube,c,at(u,(top+foot)/2,.3,0,0,0,r,top-foot,r));
        put(tube,c,at(u,top-r*.1,-.35,Math.PI/2,0,0,r,1.3+r*2,r));
        put(cube,DARK,at(u,lo+.42,.24,0,0,0,r*2.7,.84,r*2.7));
        for(const v of deep?[.3,.62,.86]:[.7])put(tube,DARK,at(u,foot+(top-foot)*v,.3,0,0,0,r*1.26,.24,r*1.26));
      }
    }
  };
  // Lower lining where a bay sits below the wall machinery: a furnace mouth and
  // risers climbing to the hot mains.
  const hearth=(x,z,turn,lo)=>{
    const frame=at(x,0,z,0,turn),H=-1.6-lo,y=lo+H*.56,h=Math.min(2.6,H*.34);
    const put=(geo,c,m,out=solid)=>out.add(geo,c,frame.clone().multiply(m),out===solid?lo:undefined);
    put(cube,0xff6a1c,at(0,y,.14,0,0,0,2.9,h,.12),glow);
    for(const s of [-1,1]){
      put(cube,DARK,at(0,y+s*(h/2+.13),.34,0,0,0,3.4,.3,.68));
      put(tube,COPPER,at(s*2.35,(lo+.9)/2,.62,0,0,0,.34,.9-lo,.34));
      for(const v of [lo+.9,y,-1.3])put(tube,DARK,at(s*2.35,v,.62,0,0,0,.45,.26,.45));
    }
    for(let k=-2;k<=2;k++)put(cube,DARK,at(k*.62,y,.3,0,0,0,.18,h+.2,.18));
  };
  let faces=0;
  for(const b of pit.bays){
    const x=168.5+7*b.i,z=-2.4+7.2*b.j;
    // Each edge once per side: [neighbour, seam, outward turn, length].
    for(const [i,j,turn] of [[1,0,Math.PI/2],[-1,0,-Math.PI/2],[0,1,0],[0,-1,Math.PI]]){
      const n=pit.bay(b.i+i,b.j+j),sx=x+3.5*i,sz=z+3.6*j;
      if(!n){if(b.floor< -4)hearth(sx-.03*i,sz-.03*j,turn+Math.PI,b.floor);continue}
      if(n.floor<b.floor)face(sx,sz,turn,i?7.2:7,b.floor,n.floor,b.kind,faces++);
      else if(n.floor===b.floor&&i+j>0){F=b.floor;ridge(sx,sz,i?7.2:7,i?0:Math.PI/2)}
    }
  }
  // Braced drive shafts tie facing shelves together across the channel.
  F=DEEP;
  for(const [x,z,turn,span] of [[175.5,.7,0,7],[175.5,23.3,0,7],[186.7,12,Math.PI/2,7.2]]){
    const frame=at(x,-4.75,z,0,turn),put=(geo,c,m)=>solid.add(geo,c,frame.clone().multiply(m),F);
    put(tube,STEEL,at(0,0,0,0,0,Math.PI/2,.17,span+.8,.17));
    put(cube,IRON,at(0,-.95,0,0,0,0,span+.6,.22,.3));
    for(const u of [-2.4,0,2.4])put(tube,AMBER,at(u,0,0,0,0,Math.PI/2,.32,.36,.32));
    for(let i=0;i<4;i++)put(cube,IRON,at(-2.55+i*1.7,-.5,0,0,0,i%2?-.95:.95,.12,1.35,.12));
  }

  // Lower lining: plate, ribs, hot mains, furnace slots, side gears and side presses.
  for(const [x,z,turn,length] of [[179,Z0,0,28],[179,Z1,Math.PI,28],[X0,12,Math.PI/2,36],[X1,12,-Math.PI/2,36]]){
    const frame=at(x,0,z,0,turn),put=(geo,c,m,out=solid)=>out.add(geo,c,frame.clone().multiply(m),out===solid?F:undefined);
    const height=TOP-F;
    put(new T.PlaneGeometry(length,height,1,16),0x2b4152,at(0,(TOP+F)/2,.01));
    const bays=Math.round(length/7),width=length/bays;
    for(let i=0;i<=bays*2;i++){
      const u=-length/2+i*width/2;
      put(cube,i%2?IRON:DARK,at(u,(TOP+F)/2,.17,0,0,0,.38,height,.34));
      put(cube,STEEL,at(u,(TOP+F)/2,.36,0,0,0,.13,height,.05));
      for(const y of [.9,2.05])put(cube,DARK,at(u,y,.42,0,0,0,.62,.72,.8));
    }
    put(tube,COPPER,at(0,.9,.62,0,0,Math.PI/2,.4,length,.4));
    put(tube,RED,at(0,2.05,.52,0,0,Math.PI/2,.24,length,.24));
    put(cube,DARK,at(0,8,.24,0,0,0,length,.7,.48));
    for(let i=0;i<length/1.4;i++)put(cube,AMBER,at(-length/2+.7+i*1.4,8,.5,0,0,.55,.42,.58,.04));
    for(let i=0;i<bays;i++){
      const u=-length/2+(i+.5)*width,p=new T.Vector3(u,0,.5).applyMatrix4(frame);
      const kind=(i+(turn?1:0))%3;
      if(kind===0){
        put(cube,0xff6a1c,at(u,4.9,.12,0,0,0,2.7,1.5,.12),glow);
        put(cube,DARK,at(u,5.78,.3,0,0,0,3.1,.26,.6));put(cube,DARK,at(u,4.02,.3,0,0,0,3.1,.26,.6));
        for(let k=-2;k<=2;k++)put(cube,DARK,at(u+k*.6,4.9,.27,0,0,0,.17,1.7,.16));
      }else if(kind===1){
        gear(p.x,5.1,p.z,0,turn,1.75,1.1);
        const q=new T.Vector3(u+2.15,0,.5).applyMatrix4(frame);gear(q.x,3.35,q.z,0,turn,.95,-2.03,.22);
      }else{
        put(cube,DARK,at(u,4.7,.28,0,0,0,3.2,3.2,.56));
        const dir=new T.Vector3(Math.sin(turn),0,Math.cos(turn));
        piston(p.x,4.7,p.z,dir,new T.Quaternion().setFromUnitVectors(up,dir),i*2.1+turn);
      }
    }
  }
  const metal=new T.MeshLambertMaterial({vertexColors:true,emissive:0x14202a});
  const heat=new T.MeshBasicMaterial({vertexColors:true});
  const solids=new T.Mesh(solid.build(),metal);
  root.add(solids,new T.Mesh(glow.build(),heat));
  if(solids.geometry.attributes.position.count===101382)indexStaticStone(solids,110000);
  const bounds=new T.Sphere(new T.Vector3(179,-1.5,12),26);
  const machine=(geo,count)=>{
    const mesh=new T.InstancedMesh(geo,metal,count);mesh.boundingSphere=bounds.clone();
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);return mesh;
  };
  const gearMesh=machine(gearGeometry(),gears.length),rollMesh=machine(rollerGeometry(),rollers.length),headMesh=machine(pistonGeometry(),pistons.length);
  // Sunken machines share the solid batch's falling light.
  const shade=new T.Color();
  for(const [mesh,list] of [[gearMesh,gears],[rollMesh,rollers],[headMesh,pistons]])list.forEach((e,i)=>{
    const d=Math.max(0,Math.min(1,(-3-e.y)/8));
    mesh.setColorAt(i,shade.setRGB(1-.34*d,1-.5*d,1-.54*d));
  });
  const m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(1,1,1),q=new T.Quaternion(),spin=new T.Quaternion();
  const axisZ=new T.Vector3(0,0,1),axisX=new T.Vector3(1,0,0);
  return ()=>{
    // The room is closed off from everything west of the piston hall.
    root.visible=player.x-originX>120&&player.x-originX<200&&player.z<60+originZ(w);
    if(!root.visible)return;
    const t=w.clock||0;
    for(let i=0;i<gears.length;i++){
      const g=gears[i];
      q.copy(g.q).multiply(spin.setFromAxisAngle(axisZ,g.phase+t*g.rate));
      gearMesh.setMatrixAt(i,m.compose(p.set(g.x,g.y,g.z),q,s.set(g.r,g.r,1)));
    }
    s.set(1,1,1);
    for(let i=0;i<rollers.length;i++){
      const r=rollers[i];
      rollMesh.setMatrixAt(i,m.compose(p.set(r.x,r.y,r.z),spin.setFromAxisAngle(axisX,r.phase+t*r.rate),s));
    }
    for(let i=0;i<pistons.length;i++){
      // Slow draw back, hard stamp.
      const h=pistons[i],u=(t*.62+h.phase)%1,stroke=1.05*(u<.16?u/.16:u<.36?1:1-(u-.36)/.64);
      headMesh.setMatrixAt(i,m.compose(p.set(h.x,h.y,h.z).addScaledVector(h.dir,stroke),h.q,s));
    }
    gearMesh.instanceMatrix.needsUpdate=rollMesh.instanceMatrix.needsUpdate=headMesh.instanceMatrix.needsUpdate=true;
    heat.color.setScalar(.86+.14*Math.sin(t*3.1));
    for(const b of banks)b.steam.material.uniforms.clock.value=t+b.delay;
  };
}
function originZ(w){return w.site.dz}
