import {plazaGuests} from './plaza-guests.js?v=0.77.0-dev';
import {staffCrew} from './staff-crew.js?v=0.80.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,ring,ball,tube,bake,paint} from './models.js?v=0.10.0';
import {flume,supplyView,rocker} from './demo.js?v=0.33.0-dev';
import {palm} from './world.js?v=0.69.0-dev';



function label(parent,text,x,y,z,w,h,bg='#134375',color='#fff6d9'){
  const image=document.createElement('canvas');image.width=512;image.height=112;
  const ctx=image.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,112);
  ctx.fillStyle=color;ctx.font='900 italic 60px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(text,256,54,486);
  const map=new T.CanvasTexture(image);map.colorSpace=T.SRGBColorSpace;
  const panel=part(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}),x,y,z);
  panel.castShadow=false;return panel;
}

// Open steel grating: long bars along the length, dark cross-bearers. The raft chute's roller cover
// and the Filter Works drain both use it.
function grating(parent,length,width,steel){
  for(let i=0;i<=30;i++)box(parent,i%10?0xb7c4ca:steel,0,-.055,width*(i/30-.5),length,.075,i%10?.045:.095);
  for(let i=0;i<=10;i++)box(parent,i%5?0x738999:0x4a6074,length*(i/10-.5),-.04,0,i%5?.055:.12,.08,width);
}

export function greyboxView(scene,d,player,waterSurface){
  const O=d.origin,g=group(scene,O,0,0),live=group(scene,O,0,0);
  const white=0xfff5dc,blue=0x136480,navy=0x1d2b4f,amber=0xffac18,mint=0x2fd49c,tomato=0xf16d45;
  const palette={canopyFloor:0xc9b98d,canopyTower:0x8c6f4e,canopyDeck:0xb48a5a,canopyBridge:0xa57b4c,canopyRock:0x8f927a,canopyHedge:0x4f8f45,canopyPlank:0xb48a5a,canopyBasinFloor:0x4f7480,canopyWall:0xcfc6b0,canopyRim:0x7f9a62,pumpWall:0x587287,pumpDeck:0x587d89,pumpWalk:0x25778f,entry:0xf1ba76,hub:0xffdfa6,fountain:0x19bcbf,gap:0x487c90,bank:0xa8c979,wall:0xc79064,
    step:0xffc93c,mouth:0xffdfa6,shutter:navy,parapet:0xe8c38f,channel:0x9c7b5c,
    path:0xf3d29a,palm:0xe7c98e,hill:0x8fa86a,slidepad:0x3fa9f5,works:0xd9d2c3,runoutFloor:0x2f8fb0,
    trail:0xe9cf96,meadow:0x9cc07a,terrace:0xd8c08c,rock:0x8a9a6a,ledge:0xf0d6a0,chuteBed:0x3d6f7c,grate:0x56606e,reeds:0x5f8f3e,poolFloor:0x3b6a55,bermWall:0x8fb86a};
  const round=['hub','berm','runoutFloor','waveFloor','fountain','stone','kidsTower'];
  for(const b of d.platforms){
    // v0.78: skip only the Canopy terrace object (custom mesh below); Palm River's rectangular
    // 'terrace' platforms (upper dock, slide-top deck, overlook) use this generic loop again.
    if(b===d.canopy?.terrace||b===d.canopy?.exit.stub)continue;
    if(['recessWall','terraceWall','hubLift','hubBridge','bridgeRail','canopyFloat','returnGate','canopyIsland','canopyBasinFloor','canopyRim','canopyHedge','canopyRock','canopyRack','canopyGrate','canopyLog','canopyFloor','canopyPlank','canopyStairs','piston','press','intake','pressBase','pipeRun','crank','ram','motor','feedTube','cooler','tank','terminal','pumpGate','pumpGlass','gondola','float','flume','gate','shutter','lift','ceiling','raft','isle','housing','railing','fence','wireFence','stairGate','staffGate','stairs','guestSteps','rocker',...round].includes(b.kind)||b.topAt)continue;
    box(g,palette[b.kind]??white,b.x-O,b.h-b.thickness/2,b.z,b.w,b.thickness,b.d);
  }
  // The Palm River slope: flat at 8 by the path, a 4-unit climb, flat at 12 by the deck.
  {
    const r=d.palm.ramp,x=r.x-O,top=r.z-r.d/2,bottom=r.z+r.d/2;
    box(g,palette.path,x,4,(bottom+(-3))/2,r.w,8,bottom+3);
    box(g,palette.path,x,6,(top+(-15))/2,r.w,12,-15-top);
    const run=12,rise=4,tilt=Math.atan2(rise,run);
    box(g,palette.path,x,10-.5/Math.cos(tilt),-9,r.w,1,Math.hypot(run,rise)).rotation.x=tilt;
    box(g,0xc9a874,x,4,-9,r.w-.2,8,12);
  }
  // Lower Palm River ascent: switchback slope (flat at 8, climbs 4 over z -3..-17, flat at 12).
  const H=d.hillside;
  {
    const r=H.slope,x=r.x-O,top=r.z-r.d/2,bottom=r.z+r.d/2;
    box(g,palette.trail,x,4,(bottom+(-3))/2,r.w,8,bottom+3);
    box(g,palette.trail,x,6,(top+(-17))/2,r.w,12,-17-top);
    const run=14,rise=4,tilt=Math.atan2(rise,run);
    box(g,palette.trail,x,10-.5/Math.cos(tilt),-10,r.w,1,Math.hypot(run,rise)).rotation.x=tilt;
    box(g,0xc9a874,x,4,-10,r.w-.2,8,14);
    // Edge stones along the open side of the slope and trail.
    for(let z=-19;z<=3;z+=2.2)box(g,0xb89a6a,x-r.w/2+.3,H.slope.topAt(O,z)+.2,z,.5,.4,1.4);
  }
  // Trail markers, palms on the gully and the meadow, a cliff face under the terrace.
  // Signs face the walker: at the fork (looking north, west is right) and at the slope foot.
  label(g,'PALM RIVER TRAIL · LIFT →',-72,10.4,5,5.6,.9,'#2c6a3c').rotation.y=Math.PI;
  // v0.47: the guest steps lead to the slide stairs; the service chute is through the staff gate.
  for(const z of [-4.6,3.6])rod(g,navy,-107.8,11.2,z,.08,6.4);
  label(g,'PALM SLIDE STAIRS ↑',-107.75,14,-.5,5.6,.8,'#0b7a6e').rotation.y=Math.PI/2;
  label(g,'SERVICE CHUTE · STAFF ONLY ↑',-99.6,10.6,-5.95,5.2,.7,'#2c6a3c');
  for(const [x,z,y] of [[-92,-12,8],[-86,-34,8],[-102,-38,12],[-118,-62,22],[-104,-52,22],[-60,-60,12]]){
    rod(g,0x8a6a3e,x,y+2,z,.25,4);ball(g,0x4f9d49,x,y+4.4,z,1.6,.8,1.6);
  }
  for(const [x,z,w] of [[-118,-48.6,8],[-104,-48.6,6]])box(g,0x7d8c5e,x,17,z,w,10,.4);
  // Powered lift: a mast and rails on the terrace face, rising from the far bank.
  const L=H.lift,lx=L.x-O;
  for(const dx of [-2.2,2.2]){rod(g,navy,lx+dx,(L.high+4)/2,L.z+1.6,.22,L.high+4);rod(g,navy,lx+dx,(L.high+4)/2,L.z-1.6,.22,L.high+4);}
  box(g,navy,lx,L.high+4,L.z,4.8,.3,3.6);
  const liftDead=label(live,'LIFT · NEEDS POWER',lx,L.low+3.2,L.z+2.3,4.4,.8,'#7a2418');
  const liftOn=label(live,'LIFT · STAND TO RIDE',lx,L.low+3.2,L.z+2.3,4.4,.8,'#1f6b46');
  label(g,'LOWER TRAIL →',-102,23.4,-57,5,.8,'#2c6a3c').material.side=T.FrontSide;
  const car=group(live,lx,L.low,L.z);
  box(car,amber,0,-.3,0,L.w,.6,L.d);box(car,white,0,.02,0,L.w-.6,.04,L.d-.6);
  for(const [dx,dz] of [[-1.8,-1.8],[1.8,-1.8],[-1.8,1.8],[1.8,1.8]])rod(car,navy,dx,.6,dz,.08,1.2);
  // Service chute (v0.31): ride-maintenance infrastructure. Rafts climb an incline of big
  // metal rollers out of the west intake, float across the flat, deeper transfer section
  // (flow stripes), and slip out under the low outlet housing with its hazard stripes.
  const CH=H.chute,F=CH.feed,FL=CH.flat,OUT=CH.outlet,cz=(CH.z0+CH.z1)/2,cd=CH.z1-CH.z0;
  const steel=0x9aa4b0,hazard=0xffc21a,wall=0x6c7684;
  const chuteMat=new T.MeshPhongMaterial({color:0x27a9cf,transparent:true,opacity:.78,shininess:90});
  const fw=CH.x1-FL.x0;
  part(g,new T.BoxGeometry(fw,CH.surface-6.5,cd),chuteMat,(FL.x0+CH.x1)/2,(CH.surface+6.5)/2,cz).castShadow=false;
  // Intake pool at the foot of the incline, below bank level.
  part(g,new T.BoxGeometry(2.6,8.2-6.5,cd),chuteMat,F.x0+1.3,(8.2+6.5)/2,cz).castShadow=false;
  for(const z of [CH.z0,CH.z1])box(g,0xd9d2c3,(FL.x0+CH.x1)/2,CH.top-.1,z,fw,.2,.3);
  // Roller incline: a steel frame under a row of large rollers spanning the chute.
  const run=Math.hypot(F.x1-F.x0,F.high-F.low),mid=(F.x0+F.x1)/2,midY=(F.low+F.high)/2;
  box(g,0x4a5563,mid,midY-.55,cz,run,.3,cd-.2).rotation.z=CH.tilt;
  for(const z of [CH.z0+.25,CH.z1-.25]){
    // Industrial sidewalls from the frame up to bank level, with a beam along the top.
    box(g,wall,mid,(F.low+CH.top)/2-.6,z,F.x1-F.x0,CH.top-F.low+.8,.3);
    box(g,navy,mid,CH.top+.05,z,F.x1-F.x0,.18,.4);
  }
  // Open steel grating, with the long bars running downhill and dark
  // cross-bearers. The high end ties into the intake wall.
  const cover=group(g,mid,CH.coverAt(mid),cz);
  cover.rotation.z=Math.atan2(CH.coverAt(F.x1)-CH.coverAt(F.x0),F.x1-F.x0);
  const length=(F.x1-F.x0)/Math.cos(cover.rotation.z);
  grating(cover,length,cd,steel);
  const rollers=[];
  for(let s=.55;s<run-.2;s+=1.05){
    const x=F.x0+s*Math.cos(CH.tilt),y=F.low+s*Math.sin(CH.tilt)-.42;
    const roller=group(live,x,y,cz);
    rod(roller,steel,0,0,0,.42,cd-.7).rotation.x=Math.PI/2;
    for(const dz of [-CH.pitch,CH.pitch])box(roller,navy,0,.42,dz,.12,.1,.5);
    for(const dz of [-1,1])rod(roller,0x3b4250,0,0,dz*(cd/2-.3),.18,.3).rotation.x=Math.PI/2;
    rollers.push(roller);
  }
  label(g,'ROLLER INTAKE',mid,CH.top+3.15,CH.z1+.4,4.6,.8,'#7a2418');
  for(const dx of [-2,2])rod(g,navy,mid+dx,CH.top+1.45,CH.z1+.4,.08,2.9);
  // Flow stripes over the flat section only.
  const stripeMat=new T.MeshBasicMaterial({color:0xd8fbff,transparent:true,opacity:.7});
  const flows=CH.lanes.map(lane=>{
    const strip=group(live,0,0,0),marks=[];
    for(let i=0;i<8;i++)marks.push(part(strip,new T.BoxGeometry(1.4,.03,.18),stripeMat,0,CH.surface+.03,lane.z+(i%3-1)*.7));
    return {lane,marks};
  });
  // Outlet housing: a heavy lintel down to just above raft height over three narrow slots.
  const hz=H.housing,hb=hz.h-hz.thickness;
  box(g,0x2e3d55,OUT.x0+(OUT.x1-OUT.x0)/2,(hz.h+hb)/2,cz,OUT.x1-OUT.x0,hz.thickness,cd);
  for(const z of [CH.z0+.2,CH.z1-.2])box(g,hazard,OUT.x0-.05,(hz.h+hb)/2,z,.1,hz.thickness,.3);
  for(let i=0;i<18;i++)box(g,i%2?navy:hazard,OUT.x0-.03,hb+.3,CH.z0+(i+.5)*cd/18,.06,.6,cd/18);
  for(const L of CH.lanes)for(const dz of [-CH.pitch/2,CH.pitch/2]){
    // Pillars between the slots, down into the water.
    box(g,0x2e3d55,OUT.x0+.6,(hb+6.5)/2,L.z+dz,1.2,hb-6.5,.32);
  }
  for(const L of CH.lanes)box(g,0x10161f,OUT.x0+1.6,(hb+CH.surface)/2,L.z,.1,hb-CH.surface,2.6);
  label(g,'LOW CLEARANCE · RAFTS ONLY',OUT.x0-.08,hb+2.4,cz,7.4,1,'#7a2418').rotation.y=-Math.PI/2;
  // Bank railings beside the rollers and the outlet: yellow posts and a top rail.
  for(const r of [...H.railings,...CH.dividers]){
    const top=x=>r.topAt?r.topAt(r.x+x):r.h;
    const angle=Math.atan2(top(r.w/2)-top(-r.w/2),r.w),base=r.h-r.thickness;
    const rail=y=>box(g,hazard,r.x-O,y-.06,r.z,r.w/Math.cos(angle),.12,.16).rotation.z=angle;
    rail(top(0));
    if(r.extraRail)rail(top(0)-r.extraRail);
    const posts=Math.ceil(r.w/1.2);
    for(let j=0;j<=posts;j++){
      const x=(j/posts-.5)*(r.w-.14),h=top(x)-base;
      box(g,navy,r.x-O+x,base+h/2,r.z,.1,h,.1);
    }
  }
  // Shared inflatable hulls. The recessed riding surface sits just below the
  // padded rim, with four webbing straps and grab handles on each boat.
  const hulls=CH.lanes.map((lane,i)=>{
    const f=new T.Group(),c=[0xffc21a,0x1686ee,0xff7038][i];
    rod(f,navy,0,-.94,0,1.13,.92);
    rod(f,white,0,-.14,0,.91,.27);
    for(const [y,colour] of [[-.81,navy],[-.32,c]]){
      ring(f,colour,0,y,0,1.01,.38).rotation.x=Math.PI/2;
    }
    ring(f,white,0,-.48,0,1.34,.045).rotation.x=Math.PI/2;
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2,dx=Math.cos(a),dz=Math.sin(a);
      ring(f,navy,dx,-.31,dz,.39,.05).rotation.y=-a;
      box(f,white,dx,.145,dz,.11,.09,.43,.04).rotation.y=-a;
      for(const t of [-.18,.18])rod(f,navy,dx-t*dz,.09,dz+t*dx,.06,.14);
    }
    bake(f);return f;
  });
  const rafts=CH.rafts.map(r=>{
    const hull=hulls[CH.lanes.indexOf(r.lane)];
    const f=hull.clone();
    live.add(f);f.position.z=r.z;
    return [r,f];
  });
  // Keep the crossing and the chase camera clear. Mark the walkable span
  // along the bank, with the sign over the closed outlet railing.
  label(g,'← RAFT CROSSING',OUT.x0+2,CH.top+2.25,CH.z1+.4,3.8,.8,'#134375').material.side=T.FrontSide;
  for(const dx of [.3,3.7])rod(g,navy,OUT.x0+dx,CH.top+1,CH.z1+.4,.08,2);
  for(let x=FL.x0+.5;x<FL.x1;x+=1)box(g,white,x,CH.top+.025,CH.z1+.16,.65,.05,.23);
  // Cable reel and lift outlet: slide-park.js's supply view, set on the meadow's height.
  // d.bank stays the gap platform, so the view sees the reel as its bank.
  // The reel's view only ever shows the cable in hand; the gondola battery has its own.
  const supply=group(scene,0,0,0),cable=Object.create(d,{
    bank:{value:d.reel},carrying:{get:()=>d.carrying==='plug'&&!d.plugFrom?'plug':null},transfer:{get:()=>null}});
  const supplies=supplyView(supply,supply,cable,scene,player);
  // Reed pool: water that flashes when it zaps, round stones, the pedestal island, reeds.
  const R=H.reeds,rw=R.water;
  const reedMat=new T.MeshPhongMaterial({color:0x2a9fb8,transparent:true,opacity:.74,shininess:70,emissive:0x000000});
  part(live,new T.BoxGeometry(rw.w,rw.surface-rw.h,rw.d),reedMat,rw.x-O,(rw.surface+rw.h)/2,rw.z).castShadow=false;
  // Use a shared strip for every segment so the forks stay legible on small screens.
  const forks=9,segments=7,bolt=new T.Object3D();
  const flash=new T.InstancedMesh(new T.BoxGeometry(1,.035,.064),
    new T.MeshBasicMaterial({color:0xfffcaf}),forks*segments);
  live.add(flash);flash.frustumCulled=false;
  function electricity(){
    flash.visible=!!d.zap;
    if(!flash.visible)return;
    const {x,z,age}=d.toss;
    const phase=Math.floor(age*13);
    for(let i=0;i<forks;i++){
      const a=i*2*Math.PI/forks+.1*phase;
      let px=x-O,pz=z;
      for(let j=0;j<segments;j++){
        const r=(j+1)*.56*d.zap,offset=.34*Math.sin(i*37+j*91+phase*7);
        const nx=Math.max(rw.x-O-rw.w/2,Math.min(rw.x-O+rw.w/2,x-O+r*Math.cos(a+offset)));
        const nz=Math.max(rw.z-rw.d/2,Math.min(rw.z+rw.d/2,z+r*Math.sin(a+offset)));
        bolt.position.set((nx+px)/2,rw.surface+.055,(nz+pz)/2);
        bolt.rotation.y=-Math.atan2(nz-pz,nx-px);
        bolt.scale.x=Math.hypot(nx-px,nz-pz)+.035;bolt.updateMatrix();
        flash.setMatrixAt(i*segments+j,bolt.matrix);
        px=nx;pz=nz;
      }
    }
    flash.instanceMatrix.needsUpdate=true;
  }
  for(const s of R.route){
    const x=s.x-O,big=s.kind==='isle';
    part(g,new T.CylinderGeometry(s.radius,s.radius*1.05,s.thickness,24),paint(big?0xd5aa6e:0x958d87),x,s.h-s.thickness/2,s.z);
    rod(g,big?0xffde98:0xfff1c2,x,s.h-.035,s.z,s.radius,.10);
    if(big)ring(g,0x0e9988,x,s.h+.02,s.z,s.radius-.32,.055).rotation.x=Math.PI/2;
    // Leave the approach and takeoff edges clear.
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const height=.44+.2*i;
      box(g,i%2?0x8fc944:0x508c49,x+side*(s.radius+.14),rw.surface+.24,s.z+i*.21-.22,.11,height,.11).rotation.z=-side*.18;
    }
  }
  for(let i=0;i<rw.d;i++)for(const side of [-1,1]){
    const x=rw.x-O+side*(rw.w/2-.35),z=rw.z+rw.d/2-i-.5;
    const h=1.3+.5*Math.sin(i*7);
    rod(g,i%2?0x709a47:0x598038,x,rw.surface+h/2,z,.1,h);
    if(i%3===0)rod(g,0xa5642b,x,rw.surface+h,z,.14,.45);
  }
  // Service hatch in the end wall. Only the entrance point and timing belong
  // to the encounter, so another land can supply a different exterior.
  const {mouth}=R.encounter,chuteX=mouth.x-O;
  const hatch=group(g,chuteX,mouth.y,mouth.z);
  box(hatch,navy,0,.4,-.82,4.1,3.65,1.4,.2);
  box(hatch,0x101727,0,.43,-.08,3.2,2.66,.16);
  for(const side of [-1,1]){
    box(hatch,steel,side*1.65,.43,.1,.27,2.88,.55,.07);
    box(hatch,hazard,side*1.65,.43,.42,.13,2.2,.1);
    rod(hatch,navy,side*1.6,-1.5,-.65,.22,3);
  }
  box(hatch,steel,0,-.74,.26,3.63,.25,1.55,.06);
  for(let i=0;i<12;i++)box(hatch,i%2?navy:hazard,(i-5.5)*.29,-.74,1.05,.29,.22,.06);
  label(hatch,'SERVICE CHUTE',0,2.04,.28,3.65,.64).material.side=T.FrontSide;
  const door=group(live,chuteX,mouth.y+.46,mouth.z+.12);
  for(let i=0;i<7;i++)box(door,i%2?0x748ca0:steel,0,(i-3)*.34,0,3.05,.33,.14,.035);
  const beacon=ball(live,amber,chuteX,mouth.y+2.6,mouth.z,.23,.29,.23);
  bake(hatch);bake(door);
  function updateHatch(){
    const {age,released}=R.encounter;
    const open=released?Math.min(1,age/.5,Math.max(0,(2.4-age)/.55)):0;
    door.scale.y=1-.99*open;
    door.position.y=mouth.y+.46+1.19*open;
    beacon.material=paint(!released?navy:age<2.4?(Math.floor(age*6)%2?amber:tomato):mint);
  }
  ring(g,navy,R.pedestal.x-O,R.pedestal.y+.06,R.pedestal.z,.7,.08).rotation.x=Math.PI/2;
  label(g,'REED POOL · KEEP THE BATTERY DRY',-104,24.5,-64.6,7,.9,'#2c6a3c').material.side=T.FrontSide;
  // The gondola battery: slide-park.js's supply view again, seated at the station.
  const gondolaCell=Object.create(d.cell,{carrying:{get:()=>d.carrying==='battery'?'battery':null},transfer:{get:()=>d.transfer}});
  const cellView=supplyView(supply,supply,gondolaCell,scene,player);
  // v0.47 Palm River guest area and Staff Only route.
  const SF=d.staff,skyBlue=0x8fd3f4,steelWhite=0xf4f7fa,wire=new T.MeshPhongMaterial({color:0xc9d3db,transparent:true,opacity:.42,side:T.DoubleSide});
  // Staff-area walls: green hedging (the dividing wall stays under the gondola's path).
  for(const b of SF.walls){const lo=b.h>20?6:12;box(g,0x6f9f55,b.x-O,(b.h+lo)/2,b.z,b.w,b.h-lo,b.d);box(g,0x5c8a46,b.x-O,b.h-.15,b.z,b.w+.12,.3,b.d+.12)}
  label(g,'STAFF ONLY',-122,15.4,-5.95,3.6,.8,'#1d3f8f');
  // Guest steps up from the trail: treads over a solid flight.
  {
    const st=SF.steps,x0=-114,x1=-108,n=10;
    for(let i=0;i<n;i++){
      const xa=x0+i*(x1-x0)/n,xb=xa+(x1-x0)/n,top=st.topAt(O+(xa+xb)/2,0);
      box(g,0xf3d29a,(xa+xb)/2,(top+4)/2,st.z,xb-xa,top-4,st.d);
      box(g,white,xb-.06,top+.01,st.z,.12,.03,st.d-.4);
    }
    for(const z of [st.z-st.d/2+.15,st.z+st.d/2-.15]){
      const len=Math.hypot(6,4),rail=box(g,skyBlue,-111,11.05,z,len,.12,.12);rail.rotation.z=-Math.atan2(4,6);
      for(const x of [-113.6,-111,-108.4])rod(g,skyBlue,x,st.topAt(O+x,0)+.55,z,.06,1.1);
    }
  }
  // A wide guest path that bends across the meadow from the steps to the stair gate.
  {
    const curve=new T.QuadraticBezierCurve3(new T.Vector3(-114,12.03,-.5),new T.Vector3(-121,12.03,7.5),new T.Vector3(-127.4,12.03,-1));
    const pts=curve.getPoints(30);
    for(let i=0;i<pts.length-1;i++){
      const a=pts[i],b=pts[i+1],len=a.distanceTo(b);
      const seg=box(g,0xf6dcae,(a.x+b.x)/2,12.03,(a.z+b.z)/2,len+.3,.06,6.2);seg.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x);
      if(i%4===0){const edge=box(g,white,(a.x+b.x)/2,12.065,(a.z+b.z)/2,len*.8,.03,.14);edge.rotation.y=seg.rotation.y;edge.position.z+=0}
    }
    label(g,'PALM SLIDE STAIRS →',-117,13.6,-5.75,4.4,.7,'#0b7a6e');
  }
  // Stair tower (reference: open switchback flights, small landings, light-blue stringers and
  // guardrails, visible treads, white columns and cross-bracing), wire-fenced to the bottom gate.
  {
    const tower=group(g,0,0,0);
    for(const b of SF.stairs){
      const x=b.x-O;
      if(b.flight){
        const z0=b.z-b.d/2,z1=b.z+b.d/2,n=12;
        for(let i=0;i<n;i++){
          const zt=z0+(i+.5)/n*b.d,y=b.topAt(b.x,zt);
          box(tower,0xd9dee3,x,y-.08,zt,b.w-.3,.16,b.d/n-.06);
          box(tower,white,x,y+.005,zt-b.d/n/2+.08,b.w-.3,.03,.12);
        }
        for(const side of [-1,1]){
          const sx=x+side*(b.w/2-.08),ya=b.topAt(b.x,z0),yb=b.topAt(b.x,z1),len=Math.hypot(b.d,yb-ya),tilt=Math.atan2(yb-ya,b.d);
          const st=box(tower,skyBlue,sx,(ya+yb)/2-.25,b.z,.16,.42,len);st.rotation.x=-tilt;
          const rail=box(tower,skyBlue,sx,(ya+yb)/2+1.05,b.z,.1,.1,len);rail.rotation.x=-tilt;
          for(const zz of [z0+.3,b.z,z1-.3])rod(tower,skyBlue,sx,b.topAt(b.x,zz)+.55,zz,.05,1.1);
        }
      }else{
        box(tower,0xd9dee3,x,b.h-b.thickness/2,b.z,b.w,b.thickness,b.d);
        box(tower,skyBlue,x,b.h-.45,b.z,b.w+.06,.2,b.d+.06);
      }
    }
    for(const [x,z] of [[-133.8,-3],[-128.8,-3],[-133.8,12.2],[-128.8,12.2],[-128.8,1.2],[-133.8,5.2]])rod(tower,steelWhite,x,17,z,.16,10);
    for(const [ya,yb] of [[12.5,17.2],[17.2,12.5]]){
      const len=Math.hypot(11,yb-ya),br=box(tower,steelWhite,-128.7,(ya+yb)/2,6.7,.08,.08,len);br.rotation.x=-Math.atan2(yb-ya,11);
    }
    // Wire fencing up the sides: posts, top and bottom rails, see-through mesh panels.
    for(const b of SF.tower){
      const x=b.x-O,long=b.w>b.d,len=long?b.w:b.d,mid=(12+b.h)/2;
      part(tower,new T.BoxGeometry(long?len:.04,b.h-12.3,long?.04:len),wire,x,mid+.15,b.z).castShadow=false;
      for(const y of [12.3,b.h-.05])box(tower,skyBlue,x,y,b.z,long?len:.1,.1,long?.1:len);
      for(let u=-len/2;u<=len/2+1e-6;u+=2)rod(tower,skyBlue,long?x+u:x,mid,long?b.z:b.z+u,.06,b.h-12);
    }
    const sign=label(g,'PALM SLIDE ↑',-128.15,19.2,6.9,3.2,.7,'#1f6b46');sign.rotation.y=Math.PI/2;
    for(const z of [7,11.8])rod(tower,skyBlue,-128.9,25.5,z,.1,7);
    const banner=label(g,'PALM SLIDE',-128.75,28.2,9.4,4.8,1.3,'#0b7a6e');banner.rotation.y=Math.PI/2;
    const bannerBack=label(g,'PALM SLIDE',-129.05,28.2,9.4,4.8,1.3,'#0b7a6e');bannerBack.rotation.y=-Math.PI/2;
  }
  // The stair gate: wire-and-rail gate with a CLOSED sign; both go when the slide runs.
  const stairGate=group(live,0,0,0);
  {
    const b=SF.stairGate,x=b.x-O;
    part(stairGate,new T.BoxGeometry(.05,b.h-12.3,b.d),wire,x,(12+b.h)/2+.15,b.z).castShadow=false;
    for(const y of [12.4,15,b.h-.1])box(stairGate,skyBlue,x,y,b.z,.12,.12,b.d);
    for(const z of [b.z-b.d/2,b.z+b.d/2])rod(stairGate,navy,x,(12+b.h)/2,z,.1,b.h-12);
    const closed=label(stairGate,'CLOSED',x+.12,14.2,b.z,2.6,.8,'#7a2418');closed.rotation.y=Math.PI/2;
  }
  // Staff gate: blue bars between posts with a STAFF ONLY plate; it slides away into the
  // rock's west wall once opened.
  const staffGate=group(live,0,0,0);
  {
    const b=SF.gate,x=b.x-O;
    for(let u=-b.w/2+.4;u<b.w/2;u+=.6)rod(staffGate,0x1d5fbf,x+u,(8+b.h)/2,b.z,.07,b.h-7.6);
    for(const y of [9,12.5,15.8])box(staffGate,0x1d5fbf,x,y,b.z,b.w,.18,.18);
    const plate=label(staffGate,'STAFF ONLY',-102,12.6,b.z+.12,4.2,1,'#1d3f8f');
    const back=label(staffGate,'STAFF ONLY',-102,12.6,b.z-.12,4.2,1,'#1d3f8f');back.rotation.y=Math.PI;
  }
  for(const xx of [-111,-95])rod(g,navy,xx,12,-6.2,.22,8.2);
  // Service nook: the short cable's reel and socket (slide-park.js supply view again), the switch
  // panel with a status lamp, and a SERVICE sign at the mouth.
  const serviceCable=Object.create(d.service,{carrying:{get:()=>d.carrying==='plug'&&d.plugFrom==='staff'?'plug':null},transfer:{get:()=>null}});
  const serviceView=supplyView(supply,supply,serviceCable,scene,player);
  // The gate switch is demo.js's rocker (the slide-repair park's power switch), set on the nook floor.
  const swBase=group(scene,0,d.heights.plaza,0),gateRocker=rocker(swBase,SF.switch,false);
  label(g,'GATE SWITCH · SPIN',SF.switch.x-O,11.1,SF.switch.z-.2,2.6,.42,'#134375');
  label(g,'SERVICE',-90,13.2,-8.95,2.8,.6,'#134375');
  for(const xx of [-92.6,-87.4])rod(g,navy,xx,9.6,-6.75,.08,3.2);
  label(g,'STAFF ONLY · SERVICE NOOK',-90,10.85,-6.7,5.2,.6,'#1d3f8f');
  // Open sides and twin overhead cables leave the chute visible over the low deck edges.
  const ST=H.station,G=ST.car,gx=ST.startX-O,ex=ST.endX-O,gy=G.h;
  const docks=[[gx,ST.start-3],[ex,ST.end+3]];
  for(const sign of [-1,1]){
    const dx=sign*(G.w/2-.16);
    // Keep the running cable straight between the cabin stops. A spline
    // through the supports bows away from the moving hangers.
    tube(g,navy,[[gx+dx,gy+5,ST.start],[ex+dx,gy+5,ST.end]],.08);
    for(const [x,z] of docks){
      tube(g,navy,[[x+dx,gy+5,z],[x+dx,gy+5,x===gx?ST.start:ST.end]],.08);
      rod(g,steel,x+dx,gy+2.5,z,.14,5);
      box(g,amber,x+dx,gy+5,z,.55,.45,1);
    }
  }
  for(const [x,z] of docks){
    box(g,navy,x,gy+5,z,G.w+.4,.3,.38);
    box(g,amber,x,gy+.02,z,G.w,.04,.3);
  }
  for(const x of [ST.overlook.x-O-5.6,ST.overlook.x-O+5.6])rod(g,steel,x,16.5,ST.end+G.d/2+.4,.32,9);
  const grove=H.grove;
  for(let z=grove.z-grove.d/2+5;z<ST.end;z+=9){
    for(const x of [ST.overlook.x-O-6,-134,-112]){
      const h=3.2+Math.sin(z+x);
      rod(g,0x8a6a3e,x,grove.h+h/2,z,.24,h);
      ball(g,0x4f9d49,x,grove.h+h,z,2,1.25,2);
    }
  }
  const gondolaDead=label(live,'GONDOLA · NEEDS BATTERY',gx,gy+4.2,ST.start-3.2,5,.85,'#7a2418');
  const gondolaOn=label(live,'GONDOLA · STEP ON',gx,gy+4.2,ST.start-3.2,5,.85,'#1f6b46');
  gondolaDead.rotation.y=gondolaOn.rotation.y=Math.PI;
  label(g,'BATTERY SEAT',ST.seat.x-O,ST.seat.y+2.6,ST.seat.z+1,3,.7,'#134375').rotation.y=Math.PI;
  const cabin=group(live,gx,gy,0);
  box(cabin,navy,0,-.34,0,G.w,.32,G.d);
  box(cabin,amber,0,-.1,0,G.w,.2,G.d);
  box(cabin,blue,0,.01,0,G.w-.6,.02,G.d-.6);
  for(const sign of [-1,1]){
    const dx=sign*(G.w/2-.16);
    rod(cabin,steel,dx,2.5,0,.085,5);
    box(cabin,amber,dx,5,0,.45,.42,1.2);
    for(let j=-2;j<=2;j++)box(cabin,white,dx*.85,.03,j,.25,.04,.55);
  }
  label(g,'CABLE REEL · E',d.reel.x-O,CH.top+2.4,d.reel.z-1.2,3.4,.7,'#134375');
  // v0.58 Canopy Court: hub lift, bridge over the plaza, tower stairs, shade decks, timber bridges,
  // rock landforms over shallow water, the creek and basin, and Pump 2.
  const CN=d.canopy,timber=0xb48a5a,post=0x6e5134,shadeCloth=0x2fb79c,shallow=new T.MeshPhongMaterial({color:0x5fd6e0,transparent:true,opacity:.55,shininess:80,depthWrite:false});
  const liftPad=group(live,CN.lift.x-O,0,CN.lift.z);
  box(liftPad,navy,0,-.3,0,5,.6,5);box(liftPad,amber,0,.02,0,4.6,.06,4.6);
  // v0.73: the lift is tucked against the rim and only rises to the terrace; two guide posts on its
  // wall side, no frame overhead. Its signs face the plaza.
  const LX=CN.lift.x-O,LZ=CN.lift.z,toHub=Math.atan2(-LX,8-LZ),ux=Math.sin(toHub),uz=Math.cos(toHub);
  for(const side of [-1,1])rod(g,steel,LX-ux*2.7+uz*side*2.7,(8+21.2)/2,LZ-uz*2.7-ux*side*2.7,.16,13.2);
  const liftSign=(text,y,w,bg)=>{const l=label(live,text,LX+ux*2.62,y,LZ+uz*2.62,w,.8,bg);l.rotation.y=toHub;return l};
  const hubOn=liftSign('HUB LIFT · TO CANOPY COURT',10.4,5.6,'#1f6b46'),hubOff=liftSign('HUB LIFT · NO POWER',10.4,5,'#7a2418');
  // The Canopy terrace: slab (with the lift notch), lip rail, brackets under the lip, tall upper wall, end cap.
  {
    const TR=CN.terrace,cx=TR.cx,cz=TR.cz,deg=Math.PI/180;
    const arc=(r,a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const a=(a0+(a1-a0)*i/(n||1))*deg;return [cx+r*Math.cos(a),cz+r*Math.sin(a)]});
    const sectorMesh=(r0,r1,a0,a1,y0,y1,color,hole)=>{
      const shape=new T.Shape(),pts=[...arc(r1,a0,a1,48),...arc(r0,a1,a0,48)];
      shape.moveTo(pts[0][0],-pts[0][1]);for(const [x,z] of pts.slice(1))shape.lineTo(x,-z);shape.closePath();
      if(hole){const h=new T.Path(),[x0,z0,x1,z1]=hole;h.moveTo(x0,-z0);h.lineTo(x1,-z0);h.lineTo(x1,-z1);h.lineTo(x0,-z1);h.closePath();shape.holes.push(h)}
      const m=part(g,new T.ExtrudeGeometry(shape,{depth:y1-y0,bevelEnabled:false,curveSegments:1}),color,0,y0,0);m.rotation.x=-Math.PI/2;return m;
    };
    const L=CN.lift,LD=CN.landing;
    // v0.76: the lift shaft crosses the slab's inner (lip) edge and its end, so a square hole was an invalid
    // outline that triangulated solid over the shaft (the lift and rider rose through the slab). Trace one
    // simple outline instead: the outer arc, then an inner edge at max(lip, far side of the shaft) per angle.
    const inShaft=(x,z,m=0)=>Math.abs(x-L.x+O)<2.5+m&&Math.abs(z-L.z)<2.5+m;
    const innerAt=a=>{const c=Math.cos(a*deg),n=Math.sin(a*deg);let r=TR.r0;while(r<TR.r1-.05&&inShaft(cx+r*c,cz+r*n,.02))r+=.01;return r};
    {
      const shape=new T.Shape(),outer=[...arc(TR.r1,TR.a0,TR.backStart,64),...arc(TR.backRadius,TR.backStart,TR.a1,48)],inner=[];
      for(let a=TR.a1;a>=TR.a0-1e-9;a-=.2){const r=innerAt(a);inner.push([cx+r*Math.cos(a*deg),cz+r*Math.sin(a*deg)])}
      outer.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));for(const [x,z] of inner)shape.lineTo(x,-z);shape.closePath();
      const slab=part(g,new T.ExtrudeGeometry(shape,{depth:1.03,bevelEnabled:false,curveSegments:1}),0xe6dcc6,0,19,0);slab.rotation.x=-Math.PI/2;
    }
    // The amber lip edge stops where the shaft reaches the lip.
    let shaftA=TR.a0;while(shaftA<TR.a1&&innerAt(shaftA)<=TR.r0+.36)shaftA+=.1;
    // v0.74 round landing over the lift: its outline is marched out from the centre to the disc edge,
    // the terrace lip line or the lift shaft, whichever comes first.
    {
      const inside=(x,z)=>Math.hypot(x-LD.x,z-LD.z)<=LD.r&&Math.hypot(x-cx,z-cz)<=TR.r0+.02&&!(Math.abs(x-L.x+O)<2.5&&Math.abs(z-L.z)<2.5);
      const shape=new T.Shape();
      for(let i=0;i<360;i++){const a=i/360*Math.PI*2;let t=0;while(t<LD.r&&inside(LD.x+(t+.02)*Math.cos(a),LD.z+(t+.02)*Math.sin(a)))t+=.02;
        const x=LD.x+t*Math.cos(a),z=LD.z+t*Math.sin(a);i?shape.lineTo(x,-z):shape.moveTo(x,-z)}
      shape.closePath();
      const disc=part(g,new T.ExtrudeGeometry(shape,{depth:1.03,bevelEnabled:false,curveSegments:1}),0xe6dcc6,0,19,0);disc.rotation.x=-Math.PI/2;
      const edge=[];for(let i=0;i<=120;i++){const a=i/120*Math.PI*2,x=LD.x+(LD.r-.12)*Math.cos(a),z=LD.z+(LD.r-.12)*Math.sin(a);
        if(Math.hypot(x-cx,z-cz)<TR.r0+.1&&!(Math.abs(x-L.x+O)<2.8&&Math.abs(z-L.z)<2.8))edge.push([x,21.2,z]);else if(edge.length>1){tube(g,amber,edge.splice(0),.07)}else edge.length=0}
      if(edge.length>1)tube(g,amber,edge,.07);
      for(let i=0;i<120;i+=4){const a=i/120*Math.PI*2,x=LD.x+(LD.r-.12)*Math.cos(a),z=LD.z+(LD.r-.12)*Math.sin(a);if(Math.hypot(x-cx,z-cz)<TR.r0-.2)rod(g,amber,x,20.6,z,.05,1.2)}
      // The landing's amber rim, as arcs that skip the shaft (a full ring crossed it).
      {const pts=[];for(let i=0;i<=144;i++){const a=i/144*Math.PI*2,x=LD.x+(LD.r-.05)*Math.cos(a),z=LD.z+(LD.r-.05)*Math.sin(a);
        if(!inShaft(x,z,.25))pts.push([x,18.8,z]);else{if(pts.length>1)tube(g,amber,pts,.18);pts.length=0}}
        if(pts.length>1)tube(g,amber,pts,.18)}
    }
    sectorMesh(TR.r0,TR.r0+.35,TR.a0,Math.min(TR.a1,shaftA-.3),18.6,19,amber);
    for(const wall of CN.wallsAbove)sectorMesh(wall.r0,wall.r1,wall.a0,wall.a1,wall.base,wall.h,0xcfc6b0);
    const span=CN.span,rail=arc(TR.r1-.12,span.start,span.end,16);
    sectorMesh(TR.r1-.35,TR.r1,span.start,span.end,18.6,19,amber);
    for(const y of [20.55,21.2])tube(g,amber,rail.map(([x,z])=>[x,y,z]),.07);
    for(const [x,z] of rail)rod(g,amber,x,20.6,z,.06,1.2);
    const fit=group(g),liftArc=[60.2,66];
    const inLD=(x,z)=>Math.hypot(x-CN.landing.x,z-CN.landing.z)<=CN.landing.r;
    for(let a=TR.a0+1;a<liftArc[0];a+=2.4){const [[x,z]]=arc(TR.r0+.12,a,a,0);if(!inLD(x,z))rod(fit,amber,x,20.6,z,.05,1.2)}
    for(let a=TR.a0+2;a<TR.a1-1;a+=5.5){
      if(a>liftArc[0]-2&&a<liftArc[1])continue;
      const r=a*deg,c=Math.cos(r),n=Math.sin(r);
      if(a>=span.start&&a<=span.end){
        // Full-width crossbeams replace the wall brackets over the open water.
        const mid=(TR.r0+TR.r1)/2;
        box(fit,0xbfb39b,cx+mid*c,18.68,cz+mid*n,TR.r1-TR.r0,.68,.4).rotation.y=-r;
        continue;
      }
      box(fit,0xbfb39b,cx+46.3*c,18.55,cz+46.3*n,3.4,.5,.4).rotation.y=-r;
      const strut=box(fit,0xbfb39b,cx+46.9*c,17.55,cz+46.9*n,2.6,.3,.3);strut.rotation.order='YZX';strut.rotation.y=-r;strut.rotation.z=-.62; // braces back down to the wall face
    }
    bake(fit);
    tube(g,amber,arc(TR.r0+.12,TR.a0+.3,liftArc[0],70).filter(([x,z])=>!inLD(x,z)).map(([x,z])=>[x,21.2,z]),.07);
  }
  // Bridge decks and rails, drawn along each strip's own slope.
  function stripView(b,deckColor,railColor){
    const [ax,az]=b.a,[bx,bz]=b.b,len=b.L,yaw=Math.atan2(bx-ax,bz-az),tilt=Math.atan2(b.h0-b.h1,len);
    const grp=group(g,(ax+bx)/2,(b.h0+b.h1)/2,(az+bz)/2);grp.rotation.y=yaw;
    box(grp,deckColor,0,-.3,0,b.half*2,.6,Math.hypot(len,b.h0-b.h1)).rotation.x=tilt;
    for(const side of [-1,1]){const r=box(grp,railColor,side*(b.half+.12),1.2,0,.14,.14,len);r.rotation.x=tilt;
      for(let u=-len/2+1;u<len/2;u+=3)rod(grp,railColor,side*(b.half+.12),.6-u*Math.tan(tilt)*-1*0+(-(u)*(b.h0-b.h1)/len),u,.06,1.2)}
    return grp;
  }
  {
    const [landing,ramp]=CN.bridges,shape=new T.Shape();
    landing.outline.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));
    shape.closePath();
    const slab=part(g,new T.ExtrudeGeometry(shape,{depth:1.03,bevelEnabled:false}),0xe6dcc6,0,19,0);
    slab.rotation.x=-Math.PI/2;
    for(const [[x,z],[x1,z1]] of landing.guards){
      const dx=x1-x,dz=z1-z,len=Math.hypot(dx,dz),n=Math.ceil(len/2.1);
      for(const [y,h] of [[18.85,.34],[21.2,.14]]){
        box(g,amber,x+dx/2,y,z+dz/2,.15,h,len).rotation.y=Math.atan2(dx,dz);
      }
      for(let i=0;i<=n;i++)rod(g,amber,x+dx*i/n,20.6,z+dz*i/n,.065,1.2);
    }
    if(ramp)stripView(ramp,0xe6dcc6,amber);
  }
  // v0.86 Canopy Court rebuild: one grounded landform keyed to the hub fall lip (y 20). Terrain mesh from the
  // same height grid the game collides with, lazy-river water, fenced side spillway and rock flume to the fall,
  // arched footbridges and low boardwalks on posts, entry deck, island pavilion, planting, choked culvert.
  const GM=CN.geom,LVv=GM.levels,gAt=GM.groundAt;
  const cv0=new T.Color(),cBed=new T.Color(0x8a7a55),cWet=new T.Color(0x6b6f4e),cGrass=new T.Color(0x4f8a33),cLush=new T.Color(0x356f2a),cCut=new T.Color(0x77756c),cPath=new T.Color(0xe0b648),cWalk=new T.Color(0xcdb88a);
  // v0.87: route lines (A/B/C and the plaza link) are drawn into the ground as paths; they are real floor (the landform).
  const routeSegs=[...Object.values(CN.routes),CN.approach].flatMap(r=>r.slice(1).map((b,i)=>[r[i],b]));
  const nearRoute=(x,z,w)=>routeSegs.some(([a,b])=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<w});
  const dec=group(g);
  {
    // Terrain: 1-unit mesh over the plateau, vertex-coloured by zone (bed, wet shelf, lawn, knoll, spillway cut).
    const PG=GM.plateau,P={x0:Math.floor(PG.x0),x1:Math.ceil(PG.x1),z0:Math.floor(PG.z0),z1:Math.ceil(PG.z1),poly:PG.poly},nx=P.x1-P.x0+1,nz=P.z1-P.z0+1,pos=[],col=[],idx=[],id=new Int32Array(nx*nz).fill(-1);
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const x=P.x0+i,z=P.z0+j,h=gAt(x,z),ch=GM.channelAt(x,z);
      if(ch===4)cv0.copy(cCut);
      else if(h<LVv.bed+.2)cv0.copy(cBed);
      else if(h<LVv.ground-.15)cv0.copy(cBed).lerp(cWet,Math.min(1,(h-LVv.bed)/1.4)).lerp(cGrass,Math.max(0,(h-LVv.water)/(LVv.ground-LVv.water)));
      else cv0.copy(cGrass).lerp(cLush,Math.min(1,(h-LVv.ground)/2.4));
      if(!ch&&h>=19.99&&nearRoute(x,z,1.4))cv0.copy(cWalk);
      if(GM.pads.some(p=>p.id!=="entry"&&!p.outline&&x>=p.x0&&x<=p.x1&&z>=p.z0&&z<=p.z1))cv0.copy(cPath);
      const n=.04*Math.sin(x*1.7+z*.9)*Math.cos(z*1.3-x*.4);cv0.offsetHSL(0,0,n);
      id[j*nx+i]=pos.length/3;pos.push(x,h,z);col.push(cv0.r,cv0.g,cv0.b);
    }
    const inside=(i,j)=>GM.onPlateau(P.x0+i,P.z0+j);
    for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){
      if(inside(i,j)+inside(i+1,j)+inside(i,j+1)+inside(i+1,j+1)<3)continue;
      const a=id[j*nx+i],b=id[j*nx+i+1],c=id[(j+1)*nx+i],e=id[(j+1)*nx+i+1];idx.push(a,c,b,b,c,e);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();
    const land=new T.Mesh(geo,new T.MeshPhongMaterial({vertexColors:true,shininess:6}));land.receiveShadow=true;live.add(land);  // live: bake(g) would overwrite the vertex colours
    // Seal the narrow joint between the sampled terrain and the curved pool wall.
    for(const b of d.recess.walls){
      if(b.x-O<39||b.z>-18.5)continue;
      box(dec,0x84ad60,b.x-O,19.78,b.z-.65,2.55,.42,b.len+.3).rotation.y=b.angle;
    }
    // Cliff faces under the plateau edges (the rims stand on top).
    const cliff=0x9a8f74,PLY=P.poly;
    PLY.forEach((q,i)=>{const r=PLY[(i+1)%PLY.length];if(q[2]==='open'||q[2]==='lip')return;const len=Math.hypot(r[0]-q[0],r[1]-q[1]),top=Math.min(gAt(q[0],q[1]),gAt(r[0],r[1]))-.1;
      box(dec,cliff,(q[0]+r[0])/2,(top+2)/2,(q[1]+r[1])/2,.6,top-2,len+.6).rotation.y=Math.atan2(r[0]-q[0],r[1]-q[1])});
  }
  // Rims: rock below the bank, clipped planting above (the old flat green slabs are skipped in the box loop).
  // Edges: tall planted rims on the back edges; low railed hedges facing the hub and Works (follow the ground).
  for(const r of CN.rim){const [a,b]=[r.a,r.b],len=Math.hypot(b[0]-a[0],b[1]-a[1]),yaw=Math.atan2(b[0]-a[0],b[1]-a[1]),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,base=gAt(mx,mz);
    box(dec,0x8f8a6e,mx,base-.6,mz,.7,1.6,len+.4).rotation.y=yaw;box(dec,0x4f8f45,mx,(base+r.h)/2+.2,mz,1,r.h-base-.4,len+.8,.25).rotation.y=yaw}
  for(const r of CN.edgeRails){const [a,b]=[r.a,r.b],len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(len/2)),pts=[];
    for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n,y=gAt(x,z);rod(dec,0xd7a25a,x,y+.65,z,.06,1.3);pts.push([x,y+1.3,z]);
      if(i<n){const x1=a[0]+(b[0]-a[0])*(i+1)/n,z1=a[1]+(b[1]-a[1])*(i+1)/n;box(dec,0x4b8a42,(x+x1)/2,y+.4,(z+z1)/2,.9,.8,Math.hypot(x1-x,z1-z),.3).rotation.y=Math.atan2(x1-x,z1-z)}}
    tube(dec,0xd7a25a,pts,.06)}
  // Water: one flat sheet over every loop/source cell, raised with the river. Pre-clear it sits just over the flat
  // bed as a wet sheen; full it is the lazy river. A gentle scrolling texture sells the current.
  const flowCanvas=document.createElement('canvas');flowCanvas.width=64;flowCanvas.height=64;
  {const c2=flowCanvas.getContext('2d');c2.fillStyle='rgba(255,255,255,0)';c2.fillRect(0,0,64,64);for(let i=0;i<26;i++){c2.fillStyle='rgba(255,255,255,'+(.15+Math.random()*.25)+')';c2.fillRect(Math.random()*64,Math.random()*64,4+Math.random()*10,1.5)}}
  const flowTex=new T.CanvasTexture(flowCanvas);flowTex.wrapS=flowTex.wrapT=T.RepeatWrapping;flowTex.repeat.set(18,18);
  const riverMat=new T.MeshPhongMaterial({color:0x35c0dc,transparent:true,opacity:.66,shininess:90,depthWrite:false});
  const riverGlint=new T.MeshBasicMaterial({map:flowTex,transparent:true,opacity:.5,depthWrite:false});
  const riverWater=(()=>{
    const P=GM.plateau,pos=[],idx=[];let n=0;
    for(let z=P.z0;z<P.z1;z++)for(let x=P.x0;x<P.x1;x++){
      const c=[[x,z],[x+1,z],[x,z+1],[x+1,z+1]];
      if(!c.every(([a,b])=>GM.onPlateau(a,b)))continue;
      const ch=GM.channelAt(x+.5,z+.5);if(!ch||ch===3)continue;
      if(Math.min(...c.map(([a,b])=>gAt(a,b)))>=LVv.water-.01)continue;
      for(const [a,b] of c)pos.push(a,0,b);idx.push(n,n+2,n+1,n+1,n+2,n+3);n+=4;
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);
    const uv=new Float32Array(pos.length/3*2);for(let i=0;i<pos.length/3;i++){uv[i*2]=pos[i*3]/90;uv[i*2+1]=pos[i*3+2]/90}geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.computeVertexNormals();
    const w=group(live,0,CN.river.surface,0);const m=new T.Mesh(geo,riverMat);m.castShadow=false;w.add(m);const gl=new T.Mesh(geo,riverGlint);gl.position.y=.02;gl.castShadow=false;w.add(gl);return w;
  })();
  // v0.87 ring grate on the upstream side of the apron: low curved bars seated into both banks (openings smaller
  // than a ring), a top rail, and the water sheet carried across the apron to the fall lip (no flume, no trough).
  const spillTex=new T.CanvasTexture(flowCanvas);spillTex.wrapS=spillTex.wrapT=T.RepeatWrapping;spillTex.repeat.set(1,2);
  {
    const G=CN.grate,pts=G.pts,top=G.h;let acc=0;
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      for(let u=0;u<len;u+=G.bar){const x=a[0]+(b[0]-a[0])*u/len,z=a[1]+(b[1]-a[1])*u/len,base=gAt(x,z);rod(dec,0x2f6f7a,x,(base+top)/2,z,.07,top-base)}acc+=len}
    tube(dec,0x2f6f7a,pts.map(([x,z])=>[x,top,z]),.14);tube(dec,0x2f6f7a,pts.map(([x,z])=>[x,LVv.water-.1,z]),.09);
    for(const [x,z] of [pts[0],pts.at(-1)])box(dec,0x5a6470,x,(LVv.ground+top)/2,z,.6,top-LVv.ground+1.2,.6);
    for(const i of [0,pts.length-1]){
      const [x,z]=pts[i],[a,b]=d.pools.wave.waterfall.wall[i];
      box(dec,0x2f6f7a,(x+a)/2,top-1.15,(z+b)/2,.4,2.3,Math.hypot(x-a,z-b)).rotation.y=Math.atan2(a-x,b-z);
    }
  }
  const spillWater=(()=>{
    // A thin sheet from the grate line to the wall face, easing from the river level down to the lip.
    const pos=[],uv=[],idx=[];let n=0;const pts=CN.grate.pts;
    for(let i=0;i<pts.length;i++){const [x,z]=pts[i],[wx,wz]=d.pools.wave.waterfall.path[i];pos.push(x,LVv.water+.01,z,wx,d.pools.wave.waterfall.lip+.03,wz);uv.push(0,i,1,i);if(i)idx.push(n-2,n,n-1,n-1,n,n+1);n+=2}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
    const grp=group(live);const m=new T.Mesh(geo,new T.MeshPhongMaterial({color:0x3fc8e2,transparent:true,opacity:.8,shininess:90,depthWrite:false,side:T.DoubleSide}));m.castShadow=false;grp.add(m);
    const s2=new T.Mesh(geo,new T.MeshBasicMaterial({map:spillTex,transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide}));s2.castShadow=false;s2.position.y=.03;grp.add(s2);return grp;
  })();
  // Pre-clear: only a few separated puddles in low spots of the exposed bed (no sheet, no current).
  const puddles=group(live);
  for(const q of CN.puddles){const m=part(puddles,new T.CircleGeometry(q.r,18),0x5fb7c8,q.x,gAt(q.x,q.z)+.04,q.z);m.rotation.x=-Math.PI/2;m.scale.set(1,.65,1);m.material=m.material.clone();m.material.transparent=true;m.material.opacity=.7}
  // Walkways: planks follow the real collision profile; posts to the ground wherever the deck is over the
  // channel; arched spans get curved stringers and timber rails with taller newel posts (Japanese footbridge feel).
  const walkView=(sp,arched)=>{
    const wood=arched?0xb36a3c:timber,railC=arched?0xc9773d:0xd7a25a,half=sp.half;
    for(const s of sp.segs){const yaw=Math.atan2(s.ux,s.uz);
      for(let u=0;u<s.L;u+=.5){const x=s.a[0]+s.ux*(u+.25),z=s.a[1]+s.uz*(u+.25),y=s.profile(u+.25);
        box(dec,wood,x,y-.16,z,half*2,.32,.54).rotation.y=yaw;
        const gnd=Math.min(gAt(x-s.uz*half*.8,z+s.ux*half*.8),gAt(x+s.uz*half*.8,z-s.ux*half*.8));
        if(Math.round(u*2)%(arched?3:4)===0&&y-gnd>.5&&(!arched||u<2.2||u>s.L-2.7))for(const side of [-1,1])rod(dec,post,x-s.uz*side*(half-.25),(gnd+y-.3)/2,z+s.ux*side*(half-.25),.16,y-.3-gnd+.2)}
      if(arched)for(const side of [-1,1]){const pts=[];for(let u=0;u<=s.L;u+=s.L/14)pts.push([s.a[0]+s.ux*u-s.uz*side*(half-.1),s.profile(u)-.45,s.a[1]+s.uz*u+s.ux*side*(half-.1)]);tube(dec,0x8c5533,pts,.14)}
      for(const side of [-1,1]){const pts=[];
        if(s.r1-s.r0<.3)continue;
        for(let u=s.r0;u<=s.r1+1e-6;u+=Math.max(.4,(s.r1-s.r0)/Math.max(1,Math.ceil((s.r1-s.r0)/1.6)))){const x=s.a[0]+s.ux*u-s.uz*side*(half+.12),z=s.a[1]+s.uz*u+s.ux*side*(half+.12),y=s.profile(u);
          rod(dec,railC,x,y+.58,z,arched?.08:.06,1.16);pts.push([x,y+1.16,z])}
        if(pts.length>1)tube(dec,railC,pts,arched?.08:.06);
        if(arched){for(const u of [s.r0,s.r1]){const x=s.a[0]+s.ux*u-s.uz*side*(half+.12),z=s.a[1]+s.uz*u+s.ux*side*(half+.12),y=s.profile(u);rod(dec,0x8c5533,x,y+.75,z,.14,1.5);ball(dec,0x8c5533,x,y+1.55,z,.2)}}}
    }
    for(const p of sp.pts.slice(1,-1)){box(dec,wood,p[0],p[2]-.16,p[1],half*2+.3,.32,half*2+.3);rod(dec,post,p[0],(gAt(p[0],p[1])+p[2])/2,p[1],.18,p[2]-gAt(p[0],p[1]))}
  };
  for(const [k,sp] of Object.entries(CN.spans))walkView(sp,sp.bump>.3);
  // Exit approach: the low west walk (y 20) runs straight to the locked door; a short plank apron marks it.
  {const sp=CN.exit.trail;for(let u=0;u<sp.L;u+=.5){const x=sp.a[0]-u-.25;box(g,0x8c6f4e,x,sp.h0-.1+.02,sp.a[1],.56,.2,sp.half*2)}}
  // Entry deck (checkpoint, flush with the tower top) with a shade sail; island pavilion with two arched canopies (Pump 2).
  {
    // The west bridge terminates on the raised pier. Other pads are walkable timber decks baked into the landform (collision is the ground beneath).
    for(const p of [...GM.pads,{...CN.pier,x0:72,x1:91}]){if(p.id==='entry')continue;const cx=(p.x0+p.x1)/2,cz=(p.z0+p.z1)/2,w=p.x1-p.x0,dd=p.z1-p.z0;if(p.id==='pavilion')continue;
      if(p.outline){
        const edge=new T.Shape();
        p.outline.forEach(([x,z],i)=>i?edge.lineTo(x,-z):edge.moveTo(x,-z));
        edge.closePath();
        const slab=part(g,new T.ExtrudeGeometry(edge,{depth:p.id ? .25 : .44,bevelEnabled:false}),p.id?0xe3c46a:0xc78c51,0,p.h-(p.id ? .21 : .4),0);
        slab.rotation.x=-Math.PI/2;
        // Trim the plank seams to the same rounded outline as the deck.
        for(let x=p.x0;x<p.x1;x+=.8){
          const cuts=[];
          p.outline.forEach(([a,b],i)=>{
            const [u,v]=p.outline[(i+1)%p.outline.length];
            if((a>x)!==(u>x))cuts.push(b+(v-b)*(x-a)/(u-a));
          });
          cuts.sort((a,b)=>a-b);
          for(let j=1;j<cuts.length;j+=2)box(dec,0xb88a3a,x,p.h+.042,(cuts[j]+cuts[j-1])/2,.036,.008,cuts[j]-cuts[j-1]);
        }
        continue;
      }
      box(dec,p.id==='plaza'?0xe3c46a:0xd9a84a,cx,p.h-.1,cz,w,.24,dd);for(let x=p.x0+1;x<p.x1;x+=1.2)box(dec,0xb88a3a,x,p.h+.025,cz,.06,.01,dd-.2);
      for(const [px,pz] of [[p.x0+.4,p.z0+.4],[p.x1-.4,p.z0+.4],[p.x0+.4,p.z1-.4],[p.x1-.4,p.z1-.4]])rod(dec,post,px,p.h-.5,pz,.16,1)}
    const pier=CN.pier;
    for(const [i,[x,z]] of pier.outline.entries()){
      if(i%3)continue;
      const fx=x+(81-x)*.05,fz=z+(-25-z)*.05,floor=gAt(fx,fz);
      if(floor<pier.h-.35)rod(dec,post,fx,(floor+pier.h-.3)/2,fz,.23,pier.h-.3-floor);
    }
    for(const [x,z] of [[79,-26],[86,-21]]){
      for(const dx of [-2.5,2.5])for(const dz of [-3,3])rod(dec,post,x+dx,pier.h+1.65,z+dz,.1,3.3);
      const cloth=new T.PlaneGeometry(5.7,6.6,10,1),v=cloth.attributes.position;
      for(let i=0;i<v.count;i++)v.setZ(i,1.5*(1-(v.getX(i)/2.85)**2));
      cloth.computeVertexNormals();
      const roof=part(dec,cloth,0xffb448,x,pier.h+3.25,z);roof.rotation.x=-Math.PI/2;roof.material=roof.material.clone();roof.material.side=T.DoubleSide;
    }
    // Plaza (10) seating blocks and shade, and pad labels.
    {const P=GM.pads.find(p=>p.id==='plaza');for(const [x,z] of P.chairs){box(dec,0xc98b4a,x,P.h+.25,z,3,.5,1.2);rod(dec,post,x,P.h+1.6,z-1.4,.1,3.2)}
     label(g,'LAGOON PLAZA',(P.x0+P.x1)/2,P.h+3.5,-38.4,4.6,.8,'#0b7a6e')}
    {const J=CN.junction;label(g,'NORTH JUNCTION · CULVERT',J[0],LVv.ground+4,J[1]+4,6,.8,'#134375')}
    const PV=CN.pavilion,px=PV.x-O,pz=PV.z,py=PV.h;box(dec,timber,px,py-.12,pz,PV.w+.6,.24,PV.d+.6);
    for(const side of [-1,1]){const cx=px+side*2.6;
      for(const dz of [-3.2,3.2]){const pts=[];for(let i=0;i<=10;i++){const a=i/10*Math.PI;pts.push([cx-Math.cos(a)*2.4,py+3.2*Math.sin(a)+.1,pz+dz])}tube(dec,0xc9773d,pts,.12)}
      const cl=new T.Mesh(new T.PlaneGeometry(4.8,6.6,8,4),new T.MeshPhongMaterial({color:0xf2d7a1,side:T.DoubleSide,shininess:20}));
      {const p=cl.geometry.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i)/2.4;p.setZ(i,3.2*Math.sqrt(Math.max(0,1-a*a)))}cl.geometry.computeVertexNormals()}
      cl.rotation.x=-Math.PI/2;cl.position.set(cx,py+.15,pz);cl.castShadow=true;g.add(cl)}
    label(g,'PUMP 2 PAVILION',px,py+5.6,pz+3,4.6,.8,'#0b7a6e');
  }
  // Planting: trees, palms, flowering shrubs and bank boulders scattered on dry land, clear of walkways, pads,
  // the culvert boss clearance and the spillway banks. Deterministic so every host renders the same court.
  {
    const P=GM.plateau,spanPts=Object.values(CN.spans).flatMap(sp=>sp.segs.flatMap(s=>Array.from({length:Math.ceil(s.L/1.5)+1},(_,i)=>{const u=Math.min(s.L,i*1.5);return [s.a[0]+s.ux*u,s.a[1]+s.uz*u]})));
    const clear=(x,z,r)=>!(x>70&&x<94&&z>-39&&z<-12)&&spanPts.every(([a,b])=>Math.hypot(a-x,b-z)>r)&&!GM.pads.some(p=>x>p.x0-2&&x<p.x1+2&&z>p.z0-2&&z<p.z1+2)&&Math.hypot(x-(CN.boss.x-O),z-CN.boss.z)>CN.boss.r+1&&
      !nearRoute(x,z,r+1)&&!(x<62&&z>-56)&&!(x<80&&z>-22)&&CN.hedges.every(h=>Math.abs(x-h.x+O)>h.w/2+1.5||Math.abs(z-h.z)>h.d/2+1.5);
    let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    let trees=0;
    for(let k=0;k<900&&trees<70;k++){const x=P.x0+2+rnd()*(P.x1-P.x0-4),z=P.z0+2+rnd()*(P.z1-P.z0-4);if(!GM.onPlateau(x,z))continue;const h=gAt(x,z);
      if(h<LVv.ground+.05||!clear(x,z,2.8))continue;trees++;
      if(rnd()<.3){rod(dec,0x9c7a4c,x,h+3,z,.22,6,.3);for(let a=0;a<6;a++){const l=ball(dec,0x4fa046,x+Math.cos(a)*1.3,h+6,z+Math.sin(a)*1.3,1.9,.3,.7);l.rotation.y=-a}}
      else{const s=.8+rnd()*.7;rod(dec,0x8a6a3e,x,h+1.8*s,z,.28*s,3.6*s);ball(dec,rnd()<.5?0x4f9d49:0x3f8f43,x,h+4.6*s,z,2.4*s,1.6*s,2.4*s);ball(dec,0x5fae52,x+.6,h+5.5*s,z-.4,1.6*s,1.1*s,1.6*s);if(rnd()<.3)ball(dec,0xf26f8a,x+1.2,h+4.4*s,z+.6,.6,.45,.6)}}
    for(let k=0;k<700;k++){const x=P.x0+1+rnd()*(P.x1-P.x0-2),z=P.z0+1+rnd()*(P.z1-P.z0-2);if(!GM.onPlateau(x,z))continue;const h=gAt(x,z);
      if(h>LVv.water+.1&&h<LVv.ground-.05&&rnd()<.25&&clear(x,z,1.8)){const s=.5+rnd()*.7;ball(dec,0x8f927a,x,h,z,1.4*s,.8*s,1.1*s)}
      else if(h>=LVv.ground+.1&&rnd()<.12&&clear(x,z,1.6)){ball(dec,[0x58ad4c,0x4f9d49,0x6abf5a][k%3],x,h+.4,z,1.2,.7,1.2);if(k%4===0)for(let f=0;f<3;f++)ball(dec,[0xf26f8a,0xffb03a,0xe8414f][f],x+Math.cos(f*2)*.7,h+.9,z+Math.sin(f*2)*.7,.25)}}
  }
  // Hedge and rock screens (solid beds) drawn as planting / boulder piles.
  for(const h of CN.hedges){const x=h.x-O,base=h.ground-.3;if(h.kind==='canopyRock'){for(let i=0;i<4;i++)ball(dec,0x8f927a,x+(i-1.5)*h.w/4.5,base+1.2+(i%2)*.5,h.z+(i-1.5)*h.d/4.5,Math.max(h.w,h.d)/3,1.8+(i%2)*.6,Math.min(h.w,h.d)*.6)}
    else{box(dec,0x4b8a42,x,(base+h.h)/2,h.z,h.w,h.h-base,h.d,.6);for(let i=0;i<3;i++)ball(dec,0x5aa04d,x+(i-1)*h.w/3.5,h.h-.1,h.z+(i-1)*h.d/3.5,Math.max(1.2,h.w/2.6),.9,Math.max(1.2,h.d/2.6))}}
  bake(dec);
  // Culvert: concrete headwall in the north rim, one big pipe at bed level, log-and-foliage jam that bursts on the
  // clear, then a gush that keeps feeding the river.
  const CV=CN.culvert,cvx=CV.x-O,cvy=CV.y+CV.r;
  box(g,0xaaa79a,cvx,(LVv.bed+LVv.ground+7)/2,-127.4,14,LVv.ground+7-LVv.bed,1.2);
  part(g,new T.TorusGeometry(CV.r,.45,10,28),0xc3c0b3,cvx,cvy,-126.7);
  part(g,new T.CircleGeometry(CV.r-.1,28),0x1b2a2c,cvx,cvy,-126.75);
  for(const s of [-1,1])box(g,0xaaa79a,cvx+s*6.5,(LVv.bed+LVv.ground+1)/2,-124.5,1,LVv.ground+1-LVv.bed,5);
  const rvJam=group(live,cvx,cvy,-125.9),rvPuffs=[];
  const rvLogs=[[-1.8,-1.6,1.3],[1.7,-1.8,-.9],[0,-.7,.3],[-1.9,.5,-.4],[2,.9,.8],[-.6,1.6,-1.1],[.9,2.2,.5],[-1.5,2.4,1.4],[1.6,-2.5,.2],[0,0,1.57]].map(([x,y,r])=>{
    const lg=part(rvJam,new T.CylinderGeometry(.5,.5,6.2,10),0x7b5434,x,y,0);lg.rotation.z=r;lg.userData={x,y,r};return lg});
  const rvLeaves=[[-1.2,.4],[1.1,1.4],[-.3,2],[1.8,-.6],[-1.9,1.7],[.4,-1.4]].map(([x,y])=>{const b=ball(rvJam,0x4f9d49,x,y,.4,1.3,1.1,1);b.userData={x,y};return b});
  for(let i=0;i<9;i++){const pf=ball(live,0xffffff,cvx,cvy,-124,1,1,1);pf.material=pf.material.clone();pf.material.transparent=true;pf.visible=false;rvPuffs.push(pf)}
  const gushTex=new T.CanvasTexture(flowCanvas);gushTex.wrapS=gushTex.wrapT=T.RepeatWrapping;gushTex.repeat.set(1,3);
  const gush=group(live,cvx,0,-126.2);
  {const m=new T.Mesh(new T.CylinderGeometry(CV.r*.85,CV.r*1.2,6,20,1,true),new T.MeshBasicMaterial({map:gushTex,color:0xbdf3ff,transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide}));m.rotation.x=Math.PI/2;m.position.set(0,cvy-.5,2.6);m.scale.set(1,1,.6);gush.add(m)}
  const foam=ball(live,0xffffff,cvx,LVv.bed+.4,-122,3.4,.5,2.6);foam.material=foam.material.clone();foam.material.transparent=true;foam.material.opacity=.7;
  label(g,'PLACEHOLDER ENCOUNTER · CHOKED CULVERT',cvx,LVv.ground+8.4,-127.2,10,.9,'#7a2418');
  // Log jam in the dry bed (beat 2); washed out by the flood.
  const debrisLogs=CN.debris.map(b=>{const m=part(live,new T.CylinderGeometry(.55,.6,Math.max(b.w,b.d)+.4,10),0x7b5434,b.x-O,b.h-.55,b.z);m.rotation.z=b.w>b.d?Math.PI/2:0;m.rotation.x=b.w>b.d?0:Math.PI/2;return m});
  // A few rubber rings drift round the full river with the current.
  const ringCols=[0xff7aa8,0xffd84a,0x2fd49c,0xf16d45,0x3fa9f5,0xffd84a],rvRings=ringCols.map((c,i)=>{const r=ring(live,c,0,0,0,.75,.28);r.rotation.x=Math.PI/2;r.userData={u:i/ringCols.length};return r});
  // Locked exit door on the brown wall's east face and the dark doorway on its gap face. FUTURE EXIT: no route yet.
  const exitDoor=part(live,new T.BoxGeometry(.5,4,3),new T.MeshPhongMaterial({color:0x6e5134}),38.75,22,-44);
  const exitLock=part(live,new T.CylinderGeometry(.35,.35,.2,12),new T.MeshPhongMaterial({color:0xffac18}),38.45,22,-44);exitLock.rotation.z=Math.PI/2;
  const gate=CN.returnGate,exitShutter=box(live,0x624935,gate.x-O,gate.h-gate.thickness/2,gate.z,gate.w,gate.thickness,gate.d);
  const lockSign=label(g,'FUTURE EXIT · LOCKED',39.1,25.6,-44,4.6,.8,'#7a2418');lockSign.rotation.y=Math.PI/2;
  const stubGroup=group(live);
  {const st=CN.exit.stub;
   box(stubGroup,palette.canopyBridge,st.x-O,st.h-st.thickness/2,st.z,st.w,st.thickness,st.d);
   for(const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1]])rod(stubGroup,0x6e5134,st.x-O+dx*1.5,10,st.z+dz*1.4,.3,18);
   for(const side of [-1,1])box(stubGroup,amber,st.x-O,21.2,st.z+side*1.85,3.6,.1,.1);
   box(stubGroup,amber,29.5,21.2,st.z,.1,.1,3.4);
   bake(stubGroup)}
  label(g,'CANOPY COURT',48,24,-42,6,1.2,'#0b7a6e');
  label(g,'PUMP 2 IS DRY · CLEAR THE CULVERT JAM',48,LVv.deck+1.7,-42,7.6,.8,'#134375');
  label(g,'LIFT OUTLET',d.outlet.x-O,CH.top+2.4,d.outlet.z+1.2,3,.7,'#134375');
  // Round plaza paving: a circle cut by the seam chord, with the two pools as holes.
  const C=d.round;
  // Hub outline by angle round the plaza centre (the circle-plus-bay shape is star-shaped from there).
  const outline=[];
  for(let i=0;i<=360;i++){
    const a=i/360*Math.PI*2,c=Math.cos(a),sn=Math.sin(a);let r=C.r-6;
    while(r<C.r+12&&d.bay.sdf(C.x+(r+.02)*c,C.z+(r+.02)*sn)<0)r+=.02;
    outline.push([C.x+r*c,Math.max(C.seam,C.z+r*sn)]);
  }
  const P=d.heights.plaza,waterMat=new T.MeshPhongMaterial({color:0x2fb7d6,transparent:true,opacity:.72,shininess:80});
  {
    const shape=new T.Shape();
    // Outline of the hub: the circle, bent outward west by the bay (the shared greybox.js shape), with
    // the runout pool and its back wall as one notch open to the west.
    const RO=d.pools.runout,nz0=RO.cz-RO.d/2,nz1=RO.cz+RO.d/2,edgeX=z=>{let x=-40;while(d.bay.sdf(x-.05,z)<0)x-=.05;return x};
    const notch=[[edgeX(nz1),nz1],[RO.cx+RO.w/2,nz1],[RO.cx+RO.w/2,nz0],[edgeX(nz0),nz0]];
    // Start at the north shoulder so the setback can cross angle zero.
    d.recess.rim.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));
    let skipped=false;
    for(const [x,z] of outline){
      if(d.openings.wave(x,z))continue;
      if(x<C.x-30&&z>=nz0&&z<=nz1){
        if(!skipped){skipped=true;for(const [nx,nz] of notch)shape.lineTo(nx,-nz)}
        continue;
      }
      shape.lineTo(x,-z);
    }
    for(const o of Object.values(d.pools)){
      if(o===RO)continue;
      const h=new T.Path();
      if(o.poly){o.poly.forEach(([x,z],i)=>i?h.lineTo(x,-z):h.moveTo(x,-z));h.closePath()}
      else if(o.r)h.absarc(o.cx,-o.cz,o.r,0,Math.PI*2,true);
      else{
        const x=o.cx-o.w/2,y=-o.cz-o.d/2;
        h.moveTo(x,y);h.lineTo(x,y+o.d);h.lineTo(x+o.w,y+o.d);h.lineTo(x+o.w,y);h.closePath();
      }
      shape.holes.push(h);
    }
    const paving=part(g,new T.ExtrudeGeometry(shape,{depth:P,bevelEnabled:false,curveSegments:48}),palette.hub,0,0,0);
    paving.rotation.x=-Math.PI/2;
  }
  for(const radius of [12,13])ring(g,blue,C.x,P+.05,C.z,radius,.15).rotation.x=Math.PI/2;
  // The white inner rim line: the original circle, except across the bay, where it follows the bay
  // outline 1.2 inside (only over paving, so it skips the pool notch) instead of cutting the aprons.
  {
    const span=outline.map(([x,z],i)=>[i/360*Math.PI*2,Math.hypot(x-C.x,z-C.z)>C.r+.01]).filter(e=>e[1]).map(e=>e[0]);
    const a0=Math.min(...span)-.02,a1=Math.max(...span)+.02;
    // Leave the new basin clear of the old perimeter stripe.
    const angle=([x,z])=>Math.atan2(z-C.z,x-C.x),rim=d.recess.rim;
    for(const [from,to] of [[angle(rim.at(-1)),a0],[a1,Math.PI*2+angle(rim[0])]]){
      const geo=new T.TorusGeometry(C.r-1.2,.12,8,Math.ceil(26*(to-from)),to-from);
      geo.rotateZ(from);part(g,geo,white,C.x,P+.04,C.z).rotation.x=Math.PI/2;
    }
    const B=d.bay,inner=[];
    for(let a=a0;a<=a1+1e-9;a+=(a1-a0)/120){
      let r=C.r-6;const c=Math.cos(a),sn=Math.sin(a);while(B.sdf(C.x+(r+.02)*c,C.z+(r+.02)*sn)<0)r+=.02;
      const x=C.x+r*c,z=C.z+r*sn,e=.05,gx=B.sdf(x+e,z)-B.sdf(x-e,z),gz=B.sdf(x,z+e)-B.sdf(x,z-e),l=Math.hypot(gx,gz);
      inner.push([x-gx/l*1.2,z-gz/l*1.2]);
    }
    for(let i=0;i<inner.length-1;i++){
      const [x0,z0]=inner[i],[x1,z1]=inner[i+1],x=(x0+x1)/2,z=(z0+z1)/2;
      if(!(d.plaza.contains(x+O,z)||d.bayPaving.contains(x+O,z)))continue;
      box(g,white,x,P+.04,z,.24,.1,Math.hypot(x1-x0,z1-z0)+.05).rotation.y=Math.atan2(x1-x0,z1-z0);
    }
  }
  for(let x=-32;x<=32;x+=2)box(g,white,x,8.04,-21.8,1,.08,.4);
  // Berm: grassy ring with the arrival, Palm River and Filter Works openings.
  // Each segment sits outside the hub outline along the shape's normal, 4 thick, thinned at the bay's
  // back so it stays clear of the reserved flume corridor.
  {
    const B=d.bay,normal=(x,z)=>{const e=.05,gx=B.sdf(x+e,z)-B.sdf(x-e,z),gz=B.sdf(x,z+e)-B.sdf(x,z-e),l=Math.hypot(gx,gz);return [gx/l,gz/l]};
    const mids=outline.map(([x,z])=>{
      const [nx,nz]=normal(x,z);let t=4;if(x+nx*t<B.back)t=Math.max(.5,(x-B.back)/-nx);
      return [x+nx*t/2,z+nz*t/2,t];
    });
    for(let i=0;i<mids.length-1;i++){
      const [x0,z0,t0]=mids[i],[x1,z1,t1]=mids[i+1],x=(x0+x1)/2,z=(z0+z1)/2,len=Math.hypot(x1-x0,z1-z0);
      if(len<.01||!d.berm.contains(x+O,z)||B.inWall(x,z))continue;
      const seg=box(g,i%4<2?0x8fb86a:0x84ad60,x,P+6,z,(t0+t1)/2,12,len+.2);seg.rotation.y=Math.atan2(x1-x0,z1-z0);
    }
  }
  // Back wall behind the pool, with three flume mouths in its three lanes: the live teal slide in the
  // middle (tall opening, teal trim) and two lower, capped, dry stubs either side.
  {
    const RO=d.pools.runout,B=d.bay,green=0x84ad60,x0=B.wall-B.depth,x1=B.wall,cx=(x0+x1)/2,w=x1-x0,z0=RO.cz-RO.d/2,z1=RO.cz+RO.d/2;
    box(g,blue,cx,4,RO.cz,w,8,RO.d);
    const mouths=B.lanes.map((z,i)=>({z,half:i===1?1.65:1.3,top:i===1?15:11.5,live:i===1}));
    let z=z0;
    for(const m of mouths){
      if(m.z-m.half-z>.01)box(g,navy,cx,14,(z+m.z-m.half)/2,w,12,m.z-m.half-z);
      box(g,green,cx,(m.top+20)/2,m.z,w,20-m.top,2*m.half);
      box(g,m.live?0x009688:0xa9b0b5,x1+.05,m.top+.12,m.z,.2,.25,2*m.half+.2);
      z=m.z+m.half;
    }
    if(z1-z>.01)box(g,navy,cx,14,(z+z1)/2,w,12,z1-z);
    for(const m of mouths){
      if(m.live)continue;
      // Capped mouth: a navy gate across the dry stub, and a CLOSED plate above it.
      box(g,navy,x1-.35,9.75,m.z,.2,2,2*m.half-.1);
      for(const dz of [-.6,0,.6])box(g,white,x1-.23,9.75,m.z+dz,.05,1.7,.12);
      label(g,'CLOSED',x1+.08,12.6,m.z,2.2,.55,'#3a4656').rotation.y=Math.PI/2;
    }
    // Lane lines on the deep floor in front of the three mouths.
    for(const lz of [(B.lanes[0]+B.lanes[1])/2,(B.lanes[1]+B.lanes[2])/2])box(g,white,(x1+RO.lip)/2,RO.deep+.03,lz,RO.lip-x1,.04,.18);
  }
  // Basin Plaza fountain (v0.69, visual only). The collision is unchanged: the same 3.5 round,
  // walkable top at f0.h, so the direct route still steps over it. The basin wall keeps its old
  // silhouette; the tiers start above Joelbot's head, and the paving and planting are flush.
  let waveView=null,waterfallView=null;
  const f0=d.fountain,FX=f0.x-O,FY=f0.h,FZ=f0.z,FR=f0.radius,sand=0xf3dca6,tile=0x008986,spray=0xbff3ff;
  const flat=(parent,geo,c,y)=>{const m=part(parent,geo,c,0,y,0);m.rotation.x=-Math.PI/2;return m};
  const fountainView={ripples:[],jets:[]};
  {
    // Stone: basin wall, tile band, coping lip, pedestal, two playful bowls, nozzles. One baked mesh.
    const stone=group(g,FX,0,FZ);
    rod(stone,white,0,FY-.6,0,FR,1.2);rod(stone,tile,0,FY-.42,0,FR+.02,.2);rod(stone,amber,0,FY-.2,0,FR+.02,.06);
    ring(stone,sand,0,FY,0,FR-.14,.15).rotation.x=Math.PI/2;
    rod(stone,white,0,FY+1.05,0,.3,2.1,.42);
    part(stone,new T.CylinderGeometry(1.45,.55,.42,28),mint,0,FY+2.2,0);ring(stone,amber,0,FY+2.41,0,1.43,.07).rotation.x=Math.PI/2;
    rod(stone,white,0,FY+2.7,0,.18,.6);
    part(stone,new T.CylinderGeometry(.78,.3,.3,24),tomato,0,FY+3.1,0);ring(stone,white,0,FY+3.25,0,.76,.05).rotation.x=Math.PI/2;
    ball(stone,amber,0,FY+3.38,0,.2);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;ball(stone,amber,3.02*Math.cos(a),FY+.08,3.02*Math.sin(a),.13,.09,.13)}
    rod(stone,0x40d9ee,0,FY+.02,0,FR-.3,.06);rod(stone,0x40d9ee,0,FY+2.38,0,1.36,.04);rod(stone,0x40d9ee,0,FY+3.23,0,.7,.03);
    bake(stone);
    // Water: two falling sheets, a top spout, eight arcing rim jets in two alternating sets, ripples.
    const sheet=new T.MeshPhongMaterial({color:spray,transparent:true,opacity:.5,shininess:90,side:T.DoubleSide,depthWrite:false});
    const water=group(live,FX,0,FZ),wet=(geo,y)=>{const m=part(water,geo,sheet,0,y,0);m.castShadow=false;return m};
    fountainView.sheets=[wet(new T.CylinderGeometry(1.43,1.62,2.33,32,1,true),FY+1.215),wet(new T.CylinderGeometry(.76,.86,.87,24,1,true),FY+2.815)];
    fountainView.spout=wet(new T.CylinderGeometry(.05,.09,1,10),FY+3.88);
    fountainView.crown=wet(new T.SphereGeometry(.17,10,6),FY+4.38);
    for(let set=0;set<2;set++){
      const arcs=group(water,0,FY,0);
      for(let i=set;i<8;i+=2){
        const a=i*Math.PI/4,c=Math.cos(a),n=Math.sin(a);
        tube(arcs,spray,[[3,.1],[2.75,1.15],[2.35,1.6],[1.95,1.15],[1.7,.04]].map(([r,y])=>[r*c,y,r*n]),.06);
      }
      bake(arcs).castShadow=false;fountainView.jets.push(arcs);
    }
    for(let i=0;i<2;i++){
      const m=flat(water,new T.RingGeometry(.9,1.05,40),new T.MeshPhongMaterial({color:0xe6fbff,transparent:true,depthWrite:false}),FY+.06);
      m.castShadow=false;fountainView.ripples.push(m);
    }
    // Paving: a two-tone rosette with teal and cream borders, and four curved grass beds on the
    // diagonals that leave the north, south, east and west approaches open. Flush; one baked mesh.
    const pave=group(g,FX,P,FZ);
    for(let i=0;i<16;i++)flat(pave,new T.RingGeometry(FR+.3,6.4,6,1,i*Math.PI/8,Math.PI/8),i%2?sand:0xe9bf8f,.02);
    flat(pave,new T.RingGeometry(FR,FR+.3,48),tile,.022);flat(pave,new T.RingGeometry(6.4,6.65,64),white,.022);
    for(let b=0;b<4;b++){
      const mid=Math.PI/4+b*Math.PI/2;
      flat(pave,new T.RingGeometry(4.5,5.9,10,1,mid-.44,.88),0x5aa64a,.035);
      for(let k=0;k<9;k++){
        const a=mid-.36+.09*k,r=4.75+.9*((k*7)%5)/4,x=r*Math.cos(a),z=-r*Math.sin(a);
        for(let j=0;j<3;j++){const blade=part(pave,new T.CylinderGeometry(0,.055,.42+.12*((k+j)%3),4),[0x3f8f3a,0x6dbb4c,0x2f7d48][j],x+.08*(j-1),.24,z+.05*(j%2));blade.rotation.z=.3*(j-1);blade.rotation.x=.15*((k%3)-1)}
        if(k%4===1)ball(pave,k%8===1?tomato:amber,x,.5,z,.08);
      }
    }
    const paved=bake(pave);paved.castShadow=false;
  }
  // The reserved STALLS pocket (v0.70, visual only, no collision or interaction): two playful
  // water-park kiosks set back on the far side of the pocket, facing the plaza, with shaded tables
  // in front on a flush pad. Each kiosk and the pad set is one baked mesh; the two signs are labels.
  {
    const r=d.reserves.find(o=>o.kind==='stalls'),stalls=group(g,r.x,P,r.z),pink=0xff7aa8,cone=0xe9bf8f,sky=0x3fa9f5;
    const pad=group(stalls);
    flat(pad,new T.CircleGeometry(r.r-.35,48),sand,.02);flat(pad,new T.RingGeometry(r.r-.35,r.r-.1,56),tile,.022);
    const shade=(x,z,c,ch)=>{
      rod(pad,white,x,.71,z,.46,.06);rod(pad,navy,x,.36,z,.05,.7);
      for(let i=0;i<3;i++){const a=i*2.09+.5;rod(pad,ch[i%ch.length],x+.78*Math.cos(a),.22,z+.78*Math.sin(a),.2,.44)}
      rod(pad,white,x,1.18,z,.04,1.0);
      for(let i=0;i<10;i++)part(pad,new T.CylinderGeometry(.04,1.25,.45,2,1,true,i*Math.PI/5,Math.PI/5),i%2?white:c,x,1.92,z);
      ball(pad,white,x,2.17,z,.09);
    };
    shade(-1.9,2.7,tomato,[amber,mint]);shade(1.9,2.4,sky,[tomato,amber]);
    for(const x of [-4.1,4.1]){rod(pad,tile,x,.25,-2.2,.38,.5,.3);for(let j=0;j<5;j++){const b=part(pad,new T.CylinderGeometry(0,.06,.55+.1*(j%3),4),[0x3f8f3a,0x6dbb4c,0x2f7d48][j%3],x+.13*Math.cos(j*1.3),.75,-2.2+.13*Math.sin(j*1.3));b.rotation.z=.25*(j-2)}}
    bake(pad).castShadow=true;
    const kiosk=(x,z,turn,body,band,roof,text)=>{
      const k=group(stalls,x,0,z);k.rotation.y=turn;
      box(k,white,0,.1,0,2.7,.2,1.9,.06);box(k,body,0,.75,0,2.4,1.1,1.5,.12);box(k,band,0,1.08,.01,2.44,.18,1.52);
      box(k,sand,0,1.36,.08,2.62,.08,1.72,.03);
      for(const [px,pz] of [[-1.15,-.65],[1.15,-.65],[-1.15,.65],[1.15,.65]])rod(k,white,px,2,pz,.055,1.25);
      box(k,roof,0,2.68,0,2.84,.2,1.96,.08);
      // Striped awning over the counter, with a scalloped edge.
      for(let i=0;i<7;i++){const s=box(k,i%2?white:roof,-1.2+i*.4,2.4,1.35,.4,.05,.85);s.rotation.x=.42}
      for(let i=0;i<7;i++)ball(k,i%2?white:roof,-1.2+i*.4,2.2,1.76,.2,.09,.1);
      return k;
    };
    const floaties=kiosk(-2.5,-2.3,.28,mint,amber,tomato,'FLOATIES');
    ring(floaties,amber,0,3.6,0,.68,.27);for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;box(floaties,white,.68*Math.cos(a),3.6+.68*Math.sin(a),0,.2,.2,.58,.06).rotation.z=a}
    ball(floaties,0xffd84a,-1.05,3.02,.3,.26,.22,.3);ball(floaties,0xffd84a,-.86,3.28,.42,.15);ball(floaties,tomato,-.72,3.26,.5,.07,.04,.08);
    const snow=kiosk(2.5,-2.5,-.28,sky,white,pink,'SNO CONES');
    part(snow,new T.CylinderGeometry(.5,.04,1.15,16),cone,0,3.35,0);ball(snow,pink,0,4.05,0,.6,.48,.6);ball(snow,0x8fd8ff,.22,4.32,.25,.28);ball(snow,tomato,-.1,4.55,0,.13);
    for(const k of [floaties,snow])bake(k);
    for(const [k,text] of [[floaties,'FLOATIES'],[snow,'SNO CONES']])label(k,text,0,2.68,1.0,2.3,.46,'#134375').castShadow=false;
  }
  // The reserved scenery pocket: a small palm grove on a grass bed (shared world.js palms), baked.
  {
    const r=d.reserves.find(o=>o.kind==='scenery'),grove=group(g,r.x,P,r.z);
    flat(grove,new T.CircleGeometry(r.r-.3,40),0x5aa64a,.035);flat(grove,new T.RingGeometry(r.r-.3,r.r,48),sand,.03);
    palm(grove,-1.3,0,-.7,4.8);palm(grove,1.5,0,.4,3.9);palm(grove,-.1,0,1.9,5.4);
    for(let k=0;k<14;k++){const a=k*2.4,rr=1+2.3*((k*5)%7)/6,x=rr*Math.cos(a),z=rr*Math.sin(a);
      for(let j=0;j<3;j++){const blade=part(grove,new T.CylinderGeometry(0,.06,.5+.15*((k+j)%3),4),[0x3f8f3a,0x6dbb4c,0x2f7d48][j],x+.08*(j-1),.28,z);blade.rotation.z=.3*(j-1)}}
    bake(grove);
  }
  // Pools: Palm runout (west) and the walk-in wave pool (east) with its beach.
  const splashdown=waterSurface(group(live,-O,0,0),d.runout);
  {
    const o=d.pools.runout,w=d.runout;
    // The floor is drawn straight from greybox.js floorAt (the profile collision and wading use):
    // a side profile sampled every 0.25 and extruded across the pool's width.
    const west=o.cx-o.w/2,east=o.cx+o.w/2,F=o.profile,at=u=>o.floorAt(o.lip+u);
    const shape=new T.Shape();shape.moveTo(west,o.deep-1);
    for(let x=west;x<east;x+=.25)shape.lineTo(x,o.floorAt(x));
    shape.lineTo(east,P);shape.lineTo(east,o.deep-1);shape.closePath();
    const floor=part(g,new T.ExtrudeGeometry(shape,{depth:o.d,bevelEnabled:false,curveSegments:1}),palette.runoutFloor,0,0,o.cz-o.d/2);
    floor.receiveShadow=true;
    // Marks: the ramp foot, the shelf edge (where the ramp meets the waist-deep shelf) and the skim end.
    for(const [u,c] of [[F.basin,white],[F.ramp,0x57b9d0],[F.settle,amber]])box(g,c,o.lip+u,at(u)+.03,o.cz,.3,.05,o.d-.6);
    for(const side of [-1,1]){
      const edge=o.cz+side*o.d/2;
      box(g,white,o.cx,P+.02,edge+side*.25,o.w+.96,.06,.5);
      for(let i=0;i<Math.floor(o.w/2);i++)box(g,i%3?0x008986:amber,west+1+i*2,P+.06,edge+side*.26,1.7,.04,.25);
      box(g,white,o.cx+side*(o.w/2+.25),P+.02,o.cz,.5,.06,o.d);
    }
  }
  {
    // Trace the flared beach exactly. Each cross-section has one north and one
    // south bank. Include the floor slope changes so the sand meets the paving.
    const o=d.pools.wave,w=d.wave,pos=[],col=[],deep=new T.Color(palette.runoutFloor),sand=new T.Color(0xe6c98c),c=new T.Color();
    for(let i=1;i<o.sections.length;i++){
      const [u,a,b]=o.sections[i-1],[next,c0,c1]=o.sections[i];
      const q=[o.point(u,a),o.point(next,c0),o.point(next,c1),o.point(u,b)].map(([x,z])=>[x,o.depth(x,z),z]);
      for(const j of [0,2,1,0,3,2]){pos.push(...q[j]);c.copy(deep).lerp(sand,Math.min(1,Math.max(0,(q[j][1]-(w.surface-1.6))/1.8)));col.push(c.r,c.g,c.b)}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();
    const floor=part(g,geo,new T.MeshPhongMaterial({vertexColors:true,shininess:30}));floor.castShadow=false;
    const outlineShape=new T.Shape();o.poly.forEach(([x,z],i)=>i?outlineShape.lineTo(x,-z):outlineShape.moveTo(x,-z));outlineShape.closePath();
    const surface=part(g,new T.ShapeGeometry(outlineShape),waterMat,0,w.surface,0);surface.rotation.x=-Math.PI/2;surface.castShadow=false;
    label(g,'WAVE POOL',Math.max(...d.recess.rim.map(([x])=>x))-.65,15.2,-1.9,3.4,.7).rotation.y=-Math.PI/2;
    // v0.75 waves and rings, all instanced (crests, foam, rings and the shoreline foam: 4 draws), moved
    // each frame from the shared greybox wave model with preallocated matrices (no per-frame allocation).
    const W=o.waves;
    // v0.83 crest: one instanced rounded wave profile (long gentle back, steep curved face, pitched lip) with
    // 12 span segments whose height, lip and foam vary a little so crests are uneven, not rigid bars. Vertex
    // colours carry the water-to-foam gradient, so there is no extra transparent foam layer.
    const crestGeo=(()=>{
      // [x along flow (+ = back of the wave, - = toward the shore), y, foam 0..1]
      const prof=[[.5,0,0],[.3,.16,0],[.1,.48,.05],[-.04,.84,.35],[-.16,1,.9],[-.3,.93,1],[-.35,.76,.8],[-.24,.62,.35],[-.3,.36,.15],[-.42,.12,.1],[-.5,0,0]];
      const N=12,pos=[],col=[],idx=[],water=new T.Color(0x35bddb),foam=new T.Color(0xf4ffff),c=new T.Color();
      for(let k=0;k<=N;k++){
        const z=k/N-.5,wob=1+.16*Math.sin(k*2.1+.7)+.08*Math.sin(k*5.3),lip=1+.35*Math.sin(k*1.7+2),fz=.55+.45*Math.sin(k*3.1+1);
        prof.forEach(([x,y,f],i)=>{
          pos.push(x*(x<-.1?lip:1),y*wob,z);
          c.copy(water).lerp(foam,Math.min(1,f*fz*1.15+(i===10||i===0?0:0)));col.push(c.r,c.g,c.b);
        });
      }
      const m=prof.length;
      for(let k=0;k<N;k++)for(let i=0;i<m-1;i++){const a=k*m+i,b=a+1,d=a+m,e=d+1;idx.push(a,b,d,b,e,d)}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g})();
    const crests=new T.InstancedMesh(crestGeo,new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.92,shininess:90,side:T.DoubleSide}),W.count);
    // Shoreline wash: sheet, leading foam edge, and the residual swash line, tilted onto the real beach slope.
    const washGeo=new T.PlaneGeometry(1,1);washGeo.rotateX(-Math.PI/2);
    const wash=new T.InstancedMesh(washGeo,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),3);
    [0xa6eef7,0xffffff,0xdcf8fb].forEach((h,i)=>wash.setColorAt(i,new T.Color(h)));
    const rings=new T.InstancedMesh(new T.TorusGeometry(W.ringR-.16,.16,8,22),new T.MeshPhongMaterial({shininess:70}),W.rings.length);
    W.rings.forEach((r,i)=>rings.setColorAt(i,new T.Color(r.color)));
    // Culled as a whole against a sphere round the basin; exposed on the wave model for cost checks.
    for(const m of [crests,wash,rings]){m.castShadow=false;m.boundingSphere=new T.Sphere(new T.Vector3(o.cx,8,o.cz),Math.hypot(o.w,o.d)/2+1);live.add(m)} // live: the static group g is baked later
    W.meshes=[crests,wash,rings];
    const M=new T.Matrix4(),V=new T.Vector3(),S=new T.Vector3(),Q=new T.Quaternion(),E=new T.Euler();
    const heading=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),o.angle);
    const slope=(PL=>(PL-o.deepFloor)/(o.deepTo-o.shore))(P),tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-Math.atan(slope)),Qt=new T.Quaternion();
    const surface0=d.wave.surface,floorU=u=>o.deepFloor+(P-o.deepFloor)*Math.min(1,Math.max(0,(o.deepTo-u)/(o.deepTo-o.shore)));
    // Clip both ends of each band at both of its edges. Never project a strip across a rounded bank.
    function band(mesh,k,u,y,width,height,amount=1,tilted=false){
      const a=u-width/2,b=u+width/2;
      const lo=Math.max(o.edge(a,1),o.edge(b,1)),hi=Math.min(o.edge(a,2),o.edge(b,2));
      if(amount<=.01||hi<=lo||b>=o.head)M.makeScale(0,0,0);
      else{
        const [x,z]=o.point(u,(lo+hi)/2);
        M.compose(V.set(x,y,z),tilted?Qt.copy(heading).multiply(tilt):heading,S.set(width,height,(hi-lo)*amount));
      }
      mesh.setMatrixAt(k,M);
    }
    waveView=t=>{
      // v0.85: waves, wash and the waterfall only appear once the Canopy culvert jam has been cleared.
      const live2=W.on();crests.visible=wash.visible=live2;
      for(let k=0;k<W.count;k++){
        // Tall rounded faces at the back (to ~1.4 above the surface), flattening and lengthening toward the beach.
        const [u,str]=W.crest(k,t),A=W.amp(u),h=(.2+1.8*A)*str;
        band(crests,k,u,surface0-.05,2.4+2.6*A,h,str>.01?1:0);
      }
      // Wash: edge climbs the ramp then drains; sheet spans edge..waterline on the sloped sand.
      const e=W.edge(t),wu=o.waterU+.25,p=W.phase(t),peak=o.waterU-W.runUp,uc=(e+wu)/2;
      band(wash,0,uc,floorU(uc)+.04,wu-e,1,wu-e>.15?1:0,true);
      band(wash,1,e-.1,floorU(e-.1)+.06,.22+.18*(1-W.runFrac(p)),1,wu-e>.15?1:0,true);
      const sw=p>W.upShare?Math.min(1,(p-W.upShare)*4):0;
      band(wash,2,peak-.35+.6*(1-sw),floorU(peak-.2)+.05,.14,1,sw>.05&&W.runFrac(p)<.97?.8*sw:0,true);
      W.rings.forEach((r,i)=>{const a=W.ringAt(i,t);Q.setFromEuler(E.set(Math.PI/2,a.tilt,0)).premultiply(heading);M.compose(V.set(a.x,a.y,a.z),Q,S.set(1,1,1));rings.setMatrixAt(i,M)});
      for(const m of [crests,wash,rings])m.instanceMatrix.needsUpdate=true;
      fallTick?.(t);
    };
    // v0.83 waterfall: visual only. A spill trough on the top of the green rear wall (the clean connection
    // point for later), two scrolling streak sheets down the wall face into the deep end, and a pulsing base.
    let fallTick=null;
    {
      const F=o.waterfall,top=F.lip,base=surface0,hgt=top-base;
      const cv=document.createElement('canvas');cv.width=128;cv.height=256;const g2=cv.getContext('2d');
      g2.fillStyle='rgba(255,255,255,.18)';g2.fillRect(0,0,128,256);
      for(let i=0;i<90;i++){const x=Math.random()*128,w=1+Math.random()*4,y=Math.random()*256,l=40+Math.random()*160;
        g2.fillStyle='rgba(255,255,255,'+(.35+Math.random()*.5)+')';g2.fillRect(x,y,w,l);if(y+l>256)g2.fillRect(x,y-256,w,l)}
      // One uninterrupted ribbon per scrolling layer, including the bends.
      const layers=[];
      for(const k of [0,1]){
        const t2=new T.CanvasTexture(cv);t2.wrapS=t2.wrapT=T.RepeatWrapping;t2.repeat.set(F.w/(k?2:3),Math.round(hgt/6));
        const m=new T.MeshBasicMaterial({map:t2,color:k?0xdaf8ff:0x56c4dd,transparent:true,opacity:k?.52:.98,depthWrite:false,side:T.DoubleSide});
        const pos=[],uv=[],idx=[];
        F.path.forEach(([x,z],i)=>{
          const u=i/(F.path.length-1),j=i*2;
          pos.push(x-k*.09,top,z,x-.25-k*.09,base,z);uv.push(u,1,u,0);
          if(i)idx.push(j-2,j-1,j,j,j-1,j+1);
        });
        const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
        const mesh=new T.Mesh(geo,m);mesh.castShadow=false;live.add(mesh);layers.push({m,k,mesh});
      }
      F.wall.forEach(([x0,z0],i)=>{
        if(i===F.wall.length-1)return;
        const [x1,z1]=F.wall[i+1],L=Math.hypot(x1-x0,z1-z0);
        box(g,0x2d7f8f,(x0+x1)/2-.15,F.top+.2,(z0+z1)/2,1.2,.4,L+.5).rotation.y=Math.atan2(x1-x0,z1-z0);
      });
      const disc=op=>{const m=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:op,depthWrite:false}));m.rotation.x=-Math.PI/2;m.castShadow=false;live.add(m);return m};
      const bases=F.impact.map(([x,z])=>({core:disc(.65),mist:disc(.35),x,z,r:2.3}));
      fallTick=t=>{
        const on=W.on();bases.forEach(b=>b.core.visible=b.mist.visible=on);
        for(const {m,k,mesh} of layers){mesh.visible=on;}
        for(const {m,k} of layers)m.map.offset.y=-(t*(k?1.35:.9)+k*.37)%1;
        bases.forEach((b,i)=>{const a=1+.12*Math.sin(t*7.3+i),c=1+.2*Math.sin(t*4.1+1.3+i);
          b.core.position.set(b.x,base+.06,b.z);b.core.scale.set(1.8*a,b.r*.62*a,1);
          b.mist.position.set(b.x-.2,base+.05,b.z);b.mist.scale.set(3*c,b.r*.8*c,1)});
      };
      waterfallView={tick:fallTick};
    }
    // v0.84 poolside safety rails: posts every ~2 and two rails following each run's polyline (same amber as the bridge).
    for(const {pts} of o.rails){
      for(let i=0;i<pts.length;i++){const [x,z]=pts[i];if(i%2===0||i===pts.length-1)box(g,amber,x,P+.75,z,.14,1.5,.14)}
      for(let i=0;i<pts.length-1;i++){const [x0,z0]=pts[i],[x1,z1]=pts[i+1],L=Math.hypot(x1-x0,z1-z0);
        for(const y of [P+.6,P+1.4])box(g,amber,(x0+x1)/2,y,(z0+z1)/2,.1,.1,L).rotation.y=Math.atan2(x1-x0,z1-z0)}
    }
    waveView(0);
  }
  // Carry the planted rim around the new deep end.
  d.recess.walls.forEach((b,i)=>{
    box(g,i%2?0x8fb86a:0x84ad60,b.x-O,11,b.z,1.1,18,b.len+.35).rotation.y=b.angle;
  });
  const signX=d.pools.runout.cx+4,signZ=d.pools.runout.cz+6.2;
  for(const dx of [-2,2])rod(g,navy,signX+dx,P+.65,signZ,.07,1.3);
  label(g,'PALM RUNOUT',signX,P+1.6,signZ,4.6,.9).rotation.y=Math.PI;
  // Kids' corner: splash pad, low stepping stones, a tower and a tiny slide.
  const k=d.kids,kp=k.pad;
  rod(g,0x9fe6f2,kp.cx,P+.03,kp.cz,kp.r,.06);
  const jets=[];for(let i=0;i<5;i++){const a=i*Math.PI*2/5;jets.push(rod(live,0xbff3ff,kp.cx+Math.cos(a)*2.4,P+.6,kp.cz+Math.sin(a)*2.4,.12,1.2))}
  k.stones.forEach((s,i)=>rod(g,[amber,mint,tomato,mint,amber][i],s.x-O,s.h-s.thickness/2,s.z,s.radius,s.thickness));
  rod(g,navy,k.tower.x-O,k.tower.h-k.tower.thickness/2,k.tower.z,k.tower.radius,k.tower.thickness);
  {const s=k.slide,len=Math.hypot(s.w,1.6),tilt=Math.atan2(1.6,s.w),b=box(g,0x3fa9f5,s.x-O,8.8-.2/Math.cos(tilt),s.z,len,.4,s.d);b.rotation.z=-tilt;}
  label(g,'KIDS SPLASH',kp.cx,P+2.2,kp.cz+4.4,4,.8);
  // Reserved pockets (placeholders only), robot NPC loop, elevator foot and bridge line.
  const tint={stalls:0xf1ba76,ride:0xf16d45,scenery:0x4f9d49,elevator:0x1d2b4f};
  for(const r of d.reserves){
    if(r.kind==='scenery'||r.kind==='stalls')continue; // filled by the grove and kiosks above
    ring(g,tint[r.kind],r.x,P+.06,r.z,r.r,.12).rotation.x=Math.PI/2;
    if(r.kind==='elevator')continue;
    const text=r.label;
    label(g,text,r.x,P+1.4,r.z,Math.max(3.4,text.length*.42),.7,'#3d4a6b');
  }
  for(let i=0;i<d.bridge.length-1;i++){
    const [a,b]=[d.bridge[i],d.bridge[i+1]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2);
    for(let j=0;j<n;j+=2)box(g,0xc98a4b,a[0]+(b[0]-a[0])*j/n,P+.05,a[1]+(b[1]-a[1])*j/n,.6,.06,.6);
    if(i)rod(g,0xc98a4b,a[0],P+.4,a[1],.8,.8);
  }
  for(let i=0;i<72;i++){
    const a=i/72*Math.PI*2,x=C.x+d.npcLoop.r*Math.cos(a),z=C.z+d.npcLoop.r*Math.sin(a);
    if(z>C.seam+1&&!Object.values(d.pools).some(o=>o.poly?[[0,0],[.6,0],[-.6,0],[0,.6],[0,-.6]].some(([u,v])=>d.wave.contains(x+u+O,z+v)):o.r?Math.hypot(x-o.cx,z-o.cz)<o.r+.6:Math.abs(x-o.cx)<o.w/2+.6&&Math.abs(z-o.cz)<o.d/2+.6))box(g,0x7a8fb5,x,P+.04,z,.5,.05,.5);
  }
  // Signed mouths. Palm River is open; the Filter Works shutter belongs to the turbine.
  label(g,'PALM RIVER →',-47,13,1,8,1.6).rotation.y=Math.PI/2;
  // v0.72: the Filter Works signs sit over the relocated mouth, south-east of the wave pool.
  const fwSign=d.works.entrance,fwX=d.shutters[0].x-O-.65;
  label(g,'FILTER WORKS',fwX,15.6,fwSign.z,8,1.6).rotation.y=-Math.PI/2;
  const shutter=group(live,0,0,0);
  for(const s of d.shutters)for(let j=-4;j<=4;j+=2)box(shutter,j%4?amber:tomato,s.x-O,12,s.z+j,.4,8,.5);
  const dry=label(live,'TURBINE DRY · SHUT',fwX+.1,13.6,fwSign.z,6,1,'#7a2418'),open=label(live,'TURBINE ON · OPEN',fwX+.1,13.6,fwSign.z,6,1,'#1f6b46');
  dry.rotation.y=open.rotation.y=-Math.PI/2;
  const works=d.works,{dx,dz}=works.site,room=group(g,dx,0,dz);
  // Cables use world positions. Only the fixtures and moving assemblies use room coordinates.
  const updateGallery=pumpGalleryView(room,group(live,dx,0,dz),supply,d,player,scene);
  bake(room);
  const green=group(live);
  // v0.73: the elevator sign, beacon and power label sit on the rim wall behind the tucked lift.
  const LS=d.canopy.lift,lsX=LS.x-O,lsZ=LS.z,lsA=Math.atan2(-lsX,8-lsZ),lsU=[Math.sin(lsA),Math.cos(lsA)],onWall=(k)=>[lsX-lsU[0]*k,lsZ-lsU[1]*k];
  {const [x,z]=onWall(3.05);label(g,'HUB ELEVATOR',x,16.2,z,5,1).rotation.y=lsA}
  const liftBeacon=ball(live,tomato,...(([x,z])=>[x,14.6,z])(onWall(2.95)),.44);
  {const [x,z]=onWall(2.98);var status=label(green,'POWER ONLINE',x,13.6,z,4,.8,'#00835e');status.rotation.y=lsA}

  // Level gauge on the west gap wall: stage marks at each water height.
  box(g,white,-32.9,4.5,-36,.1,9,2);
  for(const [i,y] of d.levels.entries())if(i){
    box(g,i===1?amber:mint,-32.8,y,-36,.12,.25,2.4);
    label(g,i===1?'PUMP 1':'PUMP 2',-32.7,y+.6,-36,2.4,.55).rotation.y=Math.PI/2;
  }
  label(g,'BANK LIP',-32.7,d.heights.bank+.6,-36,2.4,.55,'#3b6b2a').rotation.y=Math.PI/2;
  // Pump 1 at Palm River, and pump 2's test valve on the plaza.
  const lamps=[];
  for(const v of d.valves){
    const x=v.x-O,y=v.y;
    if(v.n===1){
      box(g,navy,x+1.6,y+1.4,v.z,2.2,2.8,3.2);
      label(g,'PUMP 1 · SPIN',x-.35,y+3.4,v.z-1.62,3.6,.7).rotation.y=Math.PI;
    }else{
      // Pump 2 in Canopy Court: a housing on the island behind the wheel.
      box(g,navy,x,y+1.4,v.z-1.9,3.4,2.8,2.2);box(g,mint,x,y+2.9,v.z-1.9,3.6,.25,2.4);
      label(g,'PUMP 2 · SPIN',x,y+3.6,v.z-.75,3.6,.7);
    }
    rod(g,navy,x,y+.6,v.z,.45,1.2);
    const wheel=ring(live,amber,x,y+1.5,v.z+.1,.8,.12);
    lamps.push({wheel,lamp:ball(live,navy,x,y+3.2,v.z-(v.n===1?0:2.2),.35)});
  }
  // Palm River pool on the deck (visual), palms by the slope.
  box(g,0x40c9e0,-74,12.04,-31,9,.06,8);
  for(const [x,z] of [[-79,-36],[-62,-19],[-68,-35]]){rod(g,0x8a6a3e,x,14,z,.25,4);ball(g,0x4f9d49,x,16.4,z,1.6,.8,1.6);}
  // Pump 1's feed: over the hill and down the gap's west wall to a spout. Water pours while on.
  const f=d.feed.spout;
  tube(g,amber,[[d.valves[0].x-O+1.6,23,d.valves[0].z],[d.valves[0].x-O+1.6,25.6,d.valves[0].z],[-88,25.6,d.valves[0].z],[-82,25.6,-31.6],[-38,25.6,-31.6],[f.x,25.6,-31.6],[f.x,f.y+.6,-31.6],[f.x+.8,f.y,-31.6]],.45);
  const pour=part(live,new T.BoxGeometry(1.6,1,.5),new T.MeshPhongMaterial({color:0x8fe3f0,transparent:true,opacity:.8}),f.x+1.1,0,-31.6);
  pour.castShadow=false;
  // Turbine on the east gap wall, shafted up to the Filter Works shutter.
  const tb=d.turbine,turbine=group(live,tb.x,tb.y,tb.z);
  ring(turbine,amber,0,0,0,tb.r,.25).rotation.y=Math.PI/2;
  for(let i=0;i<8;i++){const paddle=box(turbine,white,0,0,0,.25,.3,tb.r*2);paddle.rotation.x=i*Math.PI/8;}
  for(let i=0;i<8;i++){const a=i*Math.PI/4;box(turbine,blue,0,Math.sin(a)*tb.r,Math.cos(a)*tb.r,.9,1,1);}
  rod(g,navy,32,tb.y,tb.z,.35,2.4).rotation.z=Math.PI/2;
  // Route the turbine conduit against the crossbeams, into the fixed gate jamb.
  const conduit=Array.from({length:13},(_,i)=>{
    const angle=(-24+3.2*i)*Math.PI/180;
    return [C.x+49*Math.cos(angle),18.54,C.z+49*Math.sin(angle)];
  });
  tube(g,navy,[[32.6,tb.y,tb.z],[32.6,16,tb.z],[39,18.4,-19.6],...conduit,[47.6,18.4,19.5],[47.6,14,19.5],[47,14,20.3]],.22);
  label(g,'TURBINE',32.8,9.6,tb.z,3,.7).rotation.y=-Math.PI/2;
  // The shared ride path is in world coordinates. Keep the static supports
  // local to the greybox, clear of the trail and its underpass.
  const chuteRoot=group(live,-O,0,0),animateSlide=flume(chuteRoot,d.slide);
  // Inactive flume-end stubs: the same mesh, dry (ready() is false), never animated.
  for(const stub of d.stubs)flume(group(g,-O,0,0),stub);
  for(const i of [30,55,103,132,155]){
    const p=d.slide.track[i];
    rod(g,navy,p.x-O,(p.y-.39)/2,p.z,.24,p.y-.39);
  }
  const cage=group(live,0,0,0),pad=d.palm.pad;
  for(let j=-2;j<=2;j++)box(cage,navy,pad.x-O+j,pad.h+1.75,pad.z-pad.d/2-.2,.2,3.5,.2);
  box(cage,navy,pad.x-O,pad.h+3.5,pad.z-pad.d/2-.2,4.6,.3,.3);
  const slideDry=label(live,'SLIDE DRY · PUMP 1',pad.x-O,pad.h+2.4,pad.z-pad.d/2-.5,4.4,.8,'#7a2418');
  const slideOn=label(live,'PALM SLIDE ↓',pad.x-O,pad.h+2.4,pad.z-pad.d/2-.5,4.4,.8,'#1f6b46');
  slideDry.rotation.y=slideOn.rotation.y=Math.PI;
  // Flume corridor (no ride yet): lit tunnel portal, underpass beyond Palm River's mouth,
  // and the alongside run in the entry channel.
  const t=d.flume.tunnel;
  box(g,0x6b5a49,t.x,t.y,t.z+.4,6.4,6.4,.8);
  box(g,0x0b1020,t.x,t.y,t.z+.85,4.2,4.2,.1);
  for(const s of [-1,1])for(const dy of [-1.6,1.6])ball(g,0xffe08a,t.x+s*2.8,t.y+dy,t.z+1,.3);
  tube(g,tomato,d.flume.under,d.flume.radius);
  tube(g,tomato,d.flume.alongside,d.flume.radius);
  const near=(x,z)=>d.flume.samples.under.reduce((a,s)=>Math.hypot(s[0]-x,s[2]-z)<Math.hypot(a[0]-x,a[2]-z)?s:a);
  for(const [x,z] of d.flume.posts){const y=near(x,z)[1]-d.flume.radius;rod(g,navy,x,y/2,z,.45,y);}
  for(const [x,y,z] of d.flume.alongside.slice(1,-1))rod(g,navy,x,(y+8)/2-.9,z,.35,y-8-1.6);
  label(g,'MAIN FLUME · LATER',-7,10.6,68,6,1).rotation.y=Math.PI/2;
  // Wheel silhouette on the far bank (no ride in this slice).
  const wy=d.heights.bank+12.5;
  ring(g,0xff702b,0,wy,-72,11,.55);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    box(g,white,0,wy,-72,.22,22,.2).rotation.z=a;
    box(g,i%2?blue:amber,11*Math.cos(a),wy+11*Math.sin(a),-71,3,1.8,2);
  }
  bake(g);
  // Moving parts: water body and floats.
  const water=part(live,new T.BoxGeometry(1,1,1),new T.MeshPhongMaterial({color:0x2fb7d6,transparent:true,opacity:.72,shininess:80}),
    d.water.x-O,0,d.water.z);
  water.scale.set(d.water.w-.04,1,d.water.d-.04);water.castShadow=false;
  const floats=d.floats.map(b=>{
    const f=group(live,b.x-O,0,b.z);
    box(f,0xf09e3a,0,-d.heights.float/2,0,b.w,d.heights.float,b.d);
    box(f,white,0,.02,0,b.w-.6,.04,b.d-.6);
    return f;
  });
  const guests=plazaGuests(live,P),crew=staffCrew(live,d);
  return (s,camera)=>{
    g.visible=live.visible=supply.visible=!!d.active;
    if(!d.active)return;
    guests(s.time,camera);crew(s.time,camera);
    const level=d.water.surface;
    water.visible=level>.05;water.scale.y=Math.max(.01,level);water.position.y=level/2;
    d.floats.forEach((b,i)=>floats[i].position.y=b.h);
    lamps.forEach(({wheel,lamp},i)=>{
      const on=d.pumps>i;
      lamp.material=paint(d.reject&&i===1&&!on?tomato:on?mint:navy);
      if(on)wheel.rotation.z+=.05;
    });
    updateGallery(s);green.visible=!!works.exit.broken;
    liftBeacon.material=paint(works.online?mint:tomato);
    const running=d.pumps>=1,opened=!!d.works.shutter.broken;
    splashdown(s,camera);
    animateSlide(s.time);slideOn.visible=running;cage.visible=slideDry.visible=!running;
    shutter.visible=dry.visible=!opened;open.visible=opened;
    turbine.rotation.x=-d.turbine.spin;
    const f=d.feed.spout,base=Math.max(level,0);
    jets.forEach((j,i)=>{j.scale.y=.4+.6*Math.abs(Math.sin((s?.time||0)*2+i))});
    waveView?.(s?.time||0);
    {
      const t=s?.time||0,F=fountainView;
      F.jets.forEach((j,i)=>{j.scale.y=.72+.3*Math.abs(Math.sin(t*1.6+i*Math.PI/2))});
      F.ripples.forEach((m,i)=>{const u=(t*.45+i*.5)%1;m.scale.setScalar(.7+2.1*u);m.material.opacity=.55*(1-u)});
      F.sheets.forEach((m,i)=>{const w=1+.025*Math.sin(t*9+i*2);m.scale.set(w,1,w)});
      const h=.8+.35*Math.abs(Math.sin(t*2.2));F.spout.scale.y=h;F.spout.position.y=f0.h+3.38+h/2;F.crown.position.y=f0.h+3.4+h;
    }
    pour.visible=running;pour.scale.y=Math.max(.1,f.y-base);pour.position.y=(f.y+base)/2;
    car.position.y=L.h;
    liftOn.visible=d.connected;liftDead.visible=!d.connected;
    supply.visible=true;supplies(1);cellView(1);
    liftPad.position.y=CN.lift.h;hubOn.visible=!!d.works.online;hubOff.visible=!d.works.online;
    // v0.86: the sheet is a wet sheen on the dry bed until the clear, then rises with the fill; the spill,
    // the pipe's gush and the drifting rings follow the restored flow.
    riverWater.position.y=CN.river.surface;riverWater.visible=CN.fill>0;puddles.visible=CN.fill<.15;riverMat.opacity=.3+.36*CN.fill;riverGlint.opacity=.15+.35*CN.fill;
    {const t=s?.time||0,full=CN.fill>=1,G=CN.geom,Lp=G.loop;
     flowTex.offset.set(-t*.012,t*.02);spillTex.offset.y=-t*.9;gushTex.offset.y=-t*1.6;
     spillWater.visible=full;gush.visible=CN.open&&CV.jam>=.5;foam.visible=gush.visible;foam.scale.set(3.4+.4*Math.sin(t*6),.5,2.6+.3*Math.sin(t*5));foam.position.y=CN.river.surface+.05;
     debrisLogs.forEach((m,i)=>m.visible=!CN.debris[i].broken);
     rvRings.forEach((r,i)=>{r.visible=CN.fill>.98;if(!r.visible)return;const u=((r.userData.u+t*.6/G.loopLen)%1+1)%1,k=u*Lp.length,i0=Math.floor(k)%Lp.length,i1=(i0+1)%Lp.length,f=k-Math.floor(k);
       r.position.set(Lp[i0][0]+(Lp[i1][0]-Lp[i0][0])*f+Math.sin(t*.4+i)*.8,CN.river.surface+.08,Lp[i0][1]+(Lp[i1][1]-Lp[i0][1])*f+Math.cos(t*.3+i)*.8)})}
    {const j=CV.jam,t=s?.time||0;rvJam.visible=j<1;
     rvLogs.forEach((lg,i)=>{const u=lg.userData,sg=i%2?1:-1;lg.position.set(u.x+sg*j*9,u.y+j*7-j*j*12+4*j*(i%3),j*(4+i%3*2));lg.rotation.z=u.r+j*sg*5;lg.rotation.x=j*3});
     rvLeaves.forEach((b,i)=>{const u=b.userData;b.position.set(u.x*(1+j*5),u.y+j*6,j*6);b.scale.setScalar(1-j*.9)});
     rvPuffs.forEach((pf,i)=>{const on=j>0&&j<1;pf.visible=on;if(on){const a=i/9*Math.PI*2;pf.position.set(cvx+Math.cos(a)*j*6,cvy+Math.sin(a)*j*4+1,-124+j*6);pf.scale.setScalar(.8+j*2.4);pf.material.opacity=.8*(1-j)}})}
    exitDoor.visible=exitLock.visible=!CN.open;
    exitShutter.visible=lockSign.visible=!gate.broken;
    stubGroup.visible=!CN.exit.stub.broken;
    serviceView(1);
    staffGate.visible=!d.staff.open;stairGate.visible=!d.staff.stairGate.broken;
    gateRocker(d.service.connected,d.staff.open,Math.min(.05,s?.elapsed||.016));
    updateHatch();electricity();
    reedMat.emissive.setRGB(.38*d.zap,.26*d.zap,.015*d.zap);
    gondolaOn.visible=d.cell.installed;gondolaDead.visible=!d.cell.installed;
    cabin.position.set(G.x-O,gy,G.z);
    for(const [r,f] of rafts){f.position.set(r.x-O,r.h,r.z);f.rotation.z=r.tilt;f.visible=r.x-O>F.x0-.4&&r.x-O<CH.x1-.2}
    const time=s?.time||0,fl=OUT.x0-FL.x0;
    for(const {lane,marks} of flows)marks.forEach((m,i)=>{
      const u=((i/marks.length*fl+lane.flow*time)%fl+fl)%fl;m.position.x=FL.x0+u;
    });
    for(const roller of rollers)roller.rotation.z=-1.7*time/.42;
  };
}

// Pump gallery. Fixed steelwork shares one bake with the park. Only the
// shafts, indicator lamps, water columns and moving gates update each frame.
function pumpGalleryView(g,live,supply,d,player,scene){
  const w=d.works,O=d.origin+w.site.dx,offsetZ=w.site.dz;
  const steel=0xa4b8c8,ink=0x193754,teal=0x2499af,yellow=0xffbc20,
    ice=0xc7fcff,orange=0xf56432,green=0x3bff9e;
  const transparent=new T.MeshPhongMaterial({color:0x8adbe1,transparent:true,opacity:.16,depthWrite:false});
  const gates=[];
  for(const b of d.platforms){
    const x=b.x-O,z=(b.z-offsetZ);
    if(b.kind==='pumpGlass'){
      part(live,new T.BoxGeometry(b.w,11,b.d),transparent,x,25.5,z);
      for(const y of [20.18,25.8,30.8])box(g,ink,x,y,z,b.w,.26,b.d);
      for(const a of [-.48,.48])box(g,steel,x+a*(b.w-1),25.5,z+a*(b.d-1),.25,11,.25);
    }
    if(b.kind==='pumpGate'){
      const gate=group(live,x,20,z);
      box(gate,ink,0,5.5,0,b.w,11,b.d);
      for(let i=0;i<10;i++)box(gate,i%3?steel:yellow,0,.45+i,0,b.w+.04,.62,b.d+.04);
      bake(gate);gates.push([gate,b]);
    }
  }
  const updateLine=pressureLineView(g,live,d);
  // Steel roof trusses above the maintenance aisles. Leave skylights between bays.
  for(let x=68;x<=152;x+=12){
    for(const y of [30,32])box(g,ink,x,y,4,.32,.32,52);
    for(let j=0;j<13;j++)box(g,steel,x,31,-20+4*j,.16,.2,4.47).rotation.x=(j%2?1:-1)*.464;
    for(const z of [-21.8,29.7])box(g,steel,x,26,z,.55,12,.55);
    for(const z of [-9,8,22])box(g,ice,x,29.7,z,.84,.18,6);
  }
  for(const z of [-21,3,28])box(g,ink,104,32,z,78,.35,.52);
  for(let x=83;x<135;x+=8){
    box(g,steel,x,14,-5.94,.35,12,.15);
    box(g,ink,x,19.7,-5.8,.52,.62,.4);
  }
  label(g,'FILTER WORKS',87,18,-5.76,13,2);

  label(g,'GUARD ROOM',74.6,26,-11,6,1.2).rotation.y=Math.PI/2;
  label(g,'CONTROL',61.75,26,-6.55,5.3,1.1).rotation.y=Math.PI;
  label(g,'PUMP HALL',64.5,15,9,8,1.3).rotation.y=-Math.PI/2;
  label(g,'RESTART COOLANT',70,24.4,-2,6.5,1);
  label(g,'COOLANT',80,25,-13.85,6,1.2);
  const doorSign=label(live,'PLAZA ↓',60.5,25,3.42,6,1.3,'#00835e');
  doorSign.rotation.y=Math.PI;
  const leverBase=group(live,70,20,-2);leverBase.scale.setScalar(1.48);
  const lever=rocker(leverBase,{x:0,z:0,get reject(){return w.switch.reject}},false);
  // Broad vessel and common header behind the six cooling modules.
  rod(g,teal,80,24,-17.5,3.55,8);
  for(const y of [20.4,23,27.7])rod(g,steel,80,y,-17.5,3.64,.36);
  rod(g,ink,80,28.25,-17.5,2.6,.5);
  rod(g,steel,103.5,26,-18,.48,47).rotation.z=Math.PI/2;
  for(const x of [82,98,114,126])rod(g,ink,x,26,-18,.66,.22).rotation.z=Math.PI/2;
  for(let x=77;x<144;x+=8){
    box(g,ink,x,18,29.7,.38,20,.45);
    box(g,steel,x,25.5,29.35,7.6,.4,.45);
  }
  for(const z of [7.5,12.5])box(g,yellow,104,8.018,z,77,.03,.12);
  const pumps=w.units.map(u=>{
    const x=u.x;
    const drawCable=supplyView(supply,supply,u,scene,player);
    // Skid, finned motor, coupling, impeller and bolted elbow.
    box(g,0x8997a0,x,8.28,0,4.6,.56,7);
    box(g,ink,x,8.68,0,3.5,.24,6.5);
    const axial=(color,z,r,len)=>{rod(g,color,x,9.72,z,r,len).rotation.x=Math.PI/2};
    axial(teal,1.66,1.04,2.8);axial(steel,3.09,.94,.17);axial(ink,3.2,.8,.1);
    axial(yellow,-.16,.45,.96);axial(teal,-1.57,1.26,1.98);
    for(let j=0;j<14;j++){
      const a=j*Math.PI/7;
      box(g,0x52bfd0,x+1.03*Math.cos(a),9.72+1.03*Math.sin(a),1.63,.18,.09,2.35).rotation.z=a;
    }
    const rotor=group(live,x,9.72,3.29);
    for(let i=0;i<3;i++)box(rotor,steel,0,0,0,.13,1.44,.08).rotation.z=i*Math.PI/3;
    ball(rotor,yellow,0,0,.05,.2);
    tube(g,steel,[[x,9.74,-1.7],[x,9.74,-3],[x,10.2,-3.5],[x,12,-3.5]],.69);
    for(const y of [11.4,12,17.6,19.8]){
      rod(g,steel,x,y,-3.5,1,.26);
      for(let j=0;j<6;j++)rod(g,ink,x+.84*Math.cos(j*Math.PI/3),y,-3.5+.84*Math.sin(j*Math.PI/3),.07,.39);
    }
    rod(g,steel,x,18.7,-3.5,.7,2.2);
    // Sight glass with a dark backing and a moving liquid front.
    part(live,new T.CylinderGeometry(.76,.76,5.5,16),transparent,x,14.8,-3.5);
    box(g,ink,x,14.8,-4.08,1,5.5,.22);
    for(const side of [-1,1])box(g,steel,x+side*.68,14.8,-3.5,.14,5.5,.22);
    const column=rod(live,0x19f7ff,x,14.8,-3.5,.6,1);
    tube(g,steel,[[x,19.8,-3.5],[x,20.3,-4],[x,20.3,-5.4],[x,19.5,-6.4]],.48);
    // Flush inspection strip follows the buried pipe beneath the walkway.
    box(g,ink,x,20.025,-10.6,.87,.05,8.8);
    const strip=box(live,ice,x,20.066,-10.6,.48,.05,8.8);
    box(g,teal,x,21.45,-18,5,2.9,6);
    rod(g,ink,x,23.44,-18,2,1.1);
    rod(g,steel,x,25,-18,.48,2);
    for(let i=0;i<6;i++)box(g,ink,x,20.55+i*.32,-14.98,3,.14,.09);
    label(g,'COOLANT  0'+u.id,x,23.32,-14.92,4.6,1);
    label(g,'0'+u.id,x,11.85,-1.5,2.6,1.28);
    label(g,'0'+u.id,x,8.08,16.65,2,1).rotation.x=-Math.PI/2;
    const lamp=ball(live,yellow,x,10.94,2,.3);
    const bolts=group(live,x,8,5.4);
    for(const s of [-1,1])tube(bolts,ice,[[0,1,0],[s*.9,2,-.6],[s*.44,2.2,-.6],[s*1.6,3,-1],[s*.7,3.1,-1],[s*2.1,4.5,-1.3]],.077);
    return t=>{
      drawCable();
      lamp.material=paint(u.running?green:w.tripped?orange:yellow);
      if(u.running)rotor.rotation.z=t*8;
      bolts.visible=w.fault>0;bolts.scale.y=.75+.23*Math.sin(28*t+u.id);
      strip.material=paint(w.fill?0x19f7ff:steel);
      column.visible=w.fill>0;column.scale.y=5.5*w.fill;column.position.y=17.55-2.75*w.fill;
    };
  });
  return s=>{
    updateLine();
    for(const [gate,b] of gates)gate.visible=!b.broken;
    doorSign.visible=w.exit.broken;
    lever(w.cleared,w.online,Math.min(.05,s.elapsed||.016));
    for(const update of pumps)update(s.time);
  };
}

function pressureLineView(g,live,d){
  const w=d.works,O=d.origin+w.site.dx,offsetZ=w.site.dz;
  const steel=0xa4bacb,ink=0x153650,teal=0x168298,safety=0xffc322;
  const heads=w.pistons.map((b,i)=>{
    const x=b.x-O;
    rod(g,ink,x,8.16,(b.z-offsetZ),2.64,.32);
    const shaft=rod(live,steel,x,8,(b.z-offsetZ),1.48,1);
    const guides=group(live,x,8,(b.z-offsetZ));
    for(const dx of [-2.48,2.48])for(const dz of [-2.48,2.48])
      rod(guides,ink,dx,.5,dz,.16,1);
    bake(guides);
    const cap=group(live,x,0,(b.z-offsetZ));
    box(cap,teal,0,-.55,0,b.w,.7,b.d);
    box(cap,safety,0,-.1,0,b.w+.02,.2,b.d+.02);
    for(const z of [-1,1])for(let j=-3;j<=3;j++)
      box(cap,ink,j*.73,-.47,z*2.81,.38,.67,.04).rotation.z=.4;
    const rim=ring(cap,safety,0,.035,0,2.15,.085);rim.rotation.x=Math.PI/2;
    bake(cap);
    const lamp=rod(cap,0x34ffbe,0,.02,0,1.94,.04);
    label(cap,String(i+1),0,.066,0,2,1.4).rotation.x=-Math.PI/2;
    return ()=>{
      const height=Math.max(.1,b.h-8.86);
      guides.scale.y=shaft.scale.y=height;shaft.position.y=8+height/2;
      cap.position.y=b.h;lamp.material=paint(b.warn?0xff4422:0x30d8ad);
    };
  });
  const presses=w.jaws.map(b=>{
    const ram=group(live,0,16.6,(b.z-offsetZ));
    box(ram,ink,0,0,0,6,4,3.8);
    box(ram,0xff642d,-b.side*2.69,0,0,.61,4.01,3.81);
    for(const z of [-1,1])for(let j=-2;j<=2;j++)
      box(ram,safety,j*.93,0,z*1.91,.46,3.74,.04).rotation.z=.26;
    rod(ram,steel,b.side*4.7,0,0,.82,3.4).rotation.z=Math.PI/2;
    bake(ram);
    box(g,teal,150+b.side*11,13.4,(b.z-offsetZ),3.9,10.8,4.8);
    const lamp=box(ram,safety,0,1.8,0,5.98,.39,3.92);
    return ()=>{ram.position.x=b.x-O;lamp.material=paint(w.warning?0xff3024:safety)};
  });
  for(const z of [11.65,16.35])box(g,safety,150,14.63,z,6,.055,.24);
  label(g,'WAIT FOR GREEN',150,14.65,18.5,5,1.2).rotation.x=-Math.PI/2;
  const signal=box(live,teal,150,14.65,17,5,.07,.38);
  // v0.56 transfer pipe: out of the east wall, past the short IN branch, up, across and down to the
  // OUT nozzle over the drain. Glass shell, a water core along the whole run with moving flow marks,
  // steel bands, then a falling stream through the drain grate.
  const pts=[[163.6,22.9,-2.5],[157.5,22.9,-2.5],[153,22.9,-2.5],[146,22.9,-2.5],[141.6,23.6,-2.5],[140.2,26.6,-2.5],
    [140,29.4,-3.8],[140,30,-7],[140,29.4,-10.4],[140,27.2,-12.6],[140,25.2,-13]];
  const curve=new T.CatmullRomCurve3(pts.map(([x,y,z])=>new T.Vector3(x,y,z)));
  const shell=new T.MeshPhongMaterial({color:0x7ae8fa,opacity:.24,transparent:true,depthWrite:false,side:T.DoubleSide,shininess:90});
  const water=new T.MeshPhongMaterial({color:0x1fc3e6,opacity:.62,transparent:true,depthWrite:false,emissive:0x0a3f52});
  part(live,new T.TubeGeometry(curve,160,1.3,24,false),shell).castShadow=false;
  part(live,new T.TubeGeometry(curve,160,1.12,18,false),water).castShadow=false;
  for(let i=1;i<14;i++){
    const u=i/14,at=curve.getPointAt(u),tan=curve.getTangentAt(u);
    const band=ring(g,steel,at.x,at.y,at.z,1.34,.1);band.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),tan);
  }
  // Wall flange where the trunk comes in, and the hangers under the straight run.
  ring(g,ink,163.1,22.9,-2.5,1.7,.32).rotation.y=Math.PI/2;
  for(const x of [161,151,145])rod(g,ink,x,22.9+1.3+3.6,-2.5,.09,7.2);
  // IN: a short top branch with a yellow rim, open to the water below.
  {
    const x=157.5,z=-2.5,top=26;
    part(live,new T.CylinderGeometry(1.6,1.45,top-23.4,28,1,true),shell,x,(top+23.4)/2,z).castShadow=false;
    for(const y of [23.9,top-.6])ring(g,steel,x,y,z,1.62,.12).rotation.x=Math.PI/2;
    ring(g,safety,x,top-.1,z,2.18,.2).rotation.x=Math.PI/2;
    part(g,new T.CylinderGeometry(2.18,1.62,.5,32,1,true),paint(teal),x,top-.3,z);
    const sign=label(g,'IN ↓',x,top+1.7,z+2.3,2.4,.9);
  }
  // OUT: a flared down-facing nozzle with an amber light.
  {
    const x=140,z=-13;
    part(g,new T.CylinderGeometry(1.32,1.9,1.1,28,1,true),paint(teal),x,24.7,z);
    ring(g,safety,x,24.15,z,1.9,.14).rotation.x=Math.PI/2;
    rod(g,0xffb020,x+1.6,25.6,z,.22,.3);
    label(g,'OUT',x,26.6,z+1.5,2,.8);
  }
  // Flow marks along the run, and the stream falling from OUT through the grate.
  const flowMat=new T.MeshBasicMaterial({color:0xd6fbff,transparent:true,opacity:.8});
  const marks=Array.from({length:46},()=>part(live,new T.SphereGeometry(.16,8,6),flowMat,0,0,0));
  const fall=part(live,new T.CylinderGeometry(.85,1.15,24.1-20.1,20,1,true),water,140,22.1,-13);fall.castShadow=false;
  const drops=Array.from({length:14},()=>part(live,new T.SphereGeometry(.12,6,5),flowMat,0,0,0));
  // The drain: a big grate flush in the gallery deck over a dark well, yellow-edged, water falling through.
  {
    const dr=d.works.drain,x=dr.x-O;
    box(g,0x0b1d2c,x,20.012,(dr.z-offsetZ),dr.w-.2,.02,dr.d-.2);
    const cover=group(g,x,20.11,(dr.z-offsetZ));grating(cover,dr.w-.3,dr.d-.3,steel);
    for(const [dx,dz,w2,d2] of [[0,-dr.d/2,dr.w,.22],[0,dr.d/2,dr.w,.22],[-dr.w/2,0,.22,dr.d],[dr.w/2,0,.22,dr.d]])box(g,safety,x+dx,20.06,(dr.z-offsetZ)+dz,w2,.08,d2);
    label(g,'DRAIN',x,20.14,(dr.z-offsetZ)+dr.d/2+.7,2.6,.7).rotation.x=-Math.PI/2;
  }
  // Grounded crank under piston 4: housings, a big flywheel in a recessed trench, orange
  // counterweight, steel pin and connecting rod up to the piston's crosshead, amber lights.
  const crank=d.works.crank,cx=crank.x-O,cz0=(crank.z-offsetZ),axleY=11;
  box(g,0x0b1d2c,cx,8.02,cz0,4.2,.04,7.4);
  for(const side of [-1,1]){box(g,ink,cx+side*1.6,11,cz0,.8,6,3.2);rod(g,0xffb020,cx+side*1.6,14.15,cz0+1.2,.2,.3)}
  const wheel=group(live,cx,axleY,cz0);
  rod(wheel,steel,0,0,0,2.5,.5).rotation.z=Math.PI/2;
  rod(wheel,ink,0,0,0,.45,3.4).rotation.z=Math.PI/2;
  box(wheel,0xff7a1a,0,-1.45,0,.7,1.4,2.6);
  const pin=rod(wheel,steel,.45,1.9,0,.2,.5);pin.rotation.z=Math.PI/2;
  const conrod=part(live,new T.BoxGeometry(.28,.28,1),paint(steel),0,0,0);
  const crossY=()=>d.works.pistons[3].h-1.2;
  label(g,'COOLANT ACCESS',136,21,-5.94,11,1.6);
  label(g,'↑  START',134,8.08,14,4,1.4).rotation.x=-Math.PI/2;
  // v0.57 back-wall inset: safety edge on the landing and ledge, amber lamps, the ladder, the rams.
  {
    const L=w.ledge,Ld=w.landing;
    for(const b of [L,Ld]){const x=b.x-O;box(g,safety,x-b.w/2+.12,b.h+.03,(b.z-offsetZ),.24,.06,b.d)}
    box(g,ink,L.x-O+.4,L.h+.6,(L.z-offsetZ),.15,.25,L.d);
    for(const z of [21,15,8,1])rod(g,0xffb020,163-.2,L.h+2.2,z,.2,.35);
    // The ladder up the face between the landing and the ledge.
    const lad=d.ladders[0],lx=lad.x-O;
    for(const dx of [-.72,.72])box(g,safety,lx+dx,(lad.y0+lad.y1)/2+.4,(lad.z-offsetZ)+.12,.14,lad.y1-lad.y0+.8,.14);
    for(let y=lad.y0+.35;y<lad.y1+.2;y+=.5)box(g,steel,lx,y,(lad.z-offsetZ)+.12,1.44,.09,.09);
    label(g,'LADDER ↑',lx,lad.y1+1.4,(lad.z-offsetZ)+.2,2.4,.6);
  }
  const rams=w.rams.map(b=>{
    const ram=group(live,b.x-O,0,(b.z-offsetZ));
    box(ram,ink,0,1,0,b.w,2,b.d);
    for(let j=-2;j<=2;j++)box(ram,safety,j*.66,.4,b.d/2+.02,.32,.8,.04).rotation.z=.4;
    box(ram,0xff642d,0,.05,0,b.w-.1,.1,b.d-.1);
    rod(ram,steel,0,4,0,.45,6);
    const lamp=rod(ram,0xffb020,0,2.2,b.d/2+.1,.24,.2);lamp.rotation.x=Math.PI/2;
    return ()=>{ram.position.y=b.h-b.thickness;lamp.material=paint(b.warn?0xff3024:0xffb020)};
  });
  const clockStart=performance.now();
  return ()=>{
    const time=(performance.now()-clockStart)/1000;
    marks.forEach((m,i)=>{const u=((i/marks.length)+time*.18)%1,at=curve.getPointAt(u),k=(i*7)%5;m.position.set(at.x+(k-2)*.28,at.y+((i*3)%5-2)*.22,at.z+((i*11)%5-2)*.22)});
    drops.forEach((m,i)=>{const u=((i/drops.length)+time*1.3)%1;m.position.set(140+Math.sin(i*2.3)*.6,24.1-4*u,-13+Math.cos(i*1.7)*.6)});
    fall.scale.x=fall.scale.z=1+.05*Math.sin(time*12);
    // The flywheel turns with piston 4's stroke; the rod links its pin to the crosshead.
    const q=d.works.pistons[3],phase=((d.works.clock||0)+5-q.delay)%5/5;
    wheel.rotation.x=-phase*Math.PI*2;
    const pinW=new T.Vector3(.45,1.9,0).applyEuler(wheel.rotation).add(wheel.position);
    const head=new T.Vector3(cx,crossY(),(q.z-offsetZ)+Math.sign(crank.z-q.z)*(q.d/2-.2));
    conrod.position.copy(pinW).add(head).multiplyScalar(.5);conrod.scale.z=pinW.distanceTo(head);conrod.lookAt(head.x+O,head.y,head.z+offsetZ);
    for(const update of heads)update();
    for(const update of presses)update();
    for(const update of rams)update();
    signal.material=paint(w.warning||w.jaws[1].x-O<155.9?0xff3024:0x39f596);
  };
}
