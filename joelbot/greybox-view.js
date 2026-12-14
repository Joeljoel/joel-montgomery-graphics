import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,ring,ball,tube,bake,paint} from './models.js?v=0.10.0';
import {supplyView} from './demo.js?v=0.29.0-dev';

function label(parent,text,x,y,z,w,h,bg='#134375',color='#fff6d9'){
  const image=document.createElement('canvas');image.width=512;image.height=112;
  const ctx=image.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,112);
  ctx.fillStyle=color;ctx.font='900 italic 60px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(text,256,54,486);
  const map=new T.CanvasTexture(image);map.colorSpace=T.SRGBColorSpace;
  const panel=part(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}),x,y,z);
  panel.castShadow=false;return panel;
}

export function greyboxView(scene,d,player){
  const O=d.origin,g=group(scene,O,0,0),live=group(scene,O,0,0);
  const white=0xfff5dc,blue=0x136480,navy=0x1d2b4f,amber=0xffac18,mint=0x2fd49c,tomato=0xf16d45;
  const palette={entry:0xf1ba76,hub:0xffdfa6,fountain:0x19bcbf,gap:0x487c90,bank:0xa8c979,wall:0xc79064,
    step:0xffc93c,mouth:0xffdfa6,shutter:navy,parapet:0xe8c38f,channel:0x9c7b5c,
    path:0xf3d29a,palm:0xe7c98e,hill:0x8fa86a,slidepad:0x3fa9f5,works:0xd9d2c3,runoutFloor:0x2f8fb0,
    trail:0xe9cf96,meadow:0x9cc07a,terrace:0xd8c08c,rock:0x8a9a6a,ledge:0xf0d6a0,chuteBed:0x3d6f7c,grate:0x56606e,reeds:0x5f8f3e,poolFloor:0x3b6a55};
  const round=['hub','berm','runoutFloor','waveFloor','fountain','stone','kidsTower'];
  for(const b of d.platforms){
    if(['float','flume','gate','shutter','lift','ceiling','raft','isle','housing','railing',...round].includes(b.kind)||b.topAt)continue;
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
  label(g,'SERVICE CHUTE →',-108.4,10.4,1,4.6,.8,'#2c6a3c').rotation.y=Math.PI/2;
  for(const [x,z,y] of [[-92,-12,8],[-86,-34,8],[-121,-24,12],[-102,-38,12],[-118,-62,22],[-104,-52,22],[-60,-60,12]]){
    rod(g,0x8a6a3e,x,y+2,z,.25,4);ball(g,0x4f9d49,x,y+4.4,z,1.6,.8,1.6);
  }
  for(const [x,z,w] of [[-118,-48.6,8],[-104,-48.6,6]])box(g,0x7d8c5e,x,17,z,w,10,.4);
  // Powered lift: a mast and rails on the terrace face, rising from the far bank.
  const L=H.lift,lx=L.x-O;
  for(const dx of [-2.2,2.2]){rod(g,navy,lx+dx,(L.high+4)/2,L.z+1.6,.22,L.high+4);rod(g,navy,lx+dx,(L.high+4)/2,L.z-1.6,.22,L.high+4);}
  box(g,navy,lx,L.high+4,L.z,4.8,.3,3.6);
  const liftDead=label(live,'LIFT · NEEDS POWER',lx,L.low+3.2,L.z+2.3,4.4,.8,'#7a2418');
  const liftOn=label(live,'LIFT · STAND TO RIDE',lx,L.low+3.2,L.z+2.3,4.4,.8,'#1f6b46');
  label(g,'DROP DOWN TO PUMP 1 →',-102,23.4,-57,5,.8,'#2c6a3c');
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
  const rollers=[];
  for(let s=.55;s<run-.2;s+=1.05){
    const x=F.x0+s*Math.cos(CH.tilt),y=F.low+s*Math.sin(CH.tilt)-.42;
    const roller=group(live,x,y,cz);
    rod(roller,steel,0,0,0,.42,cd-.7).rotation.x=Math.PI/2;
    for(const dz of [-1.5,1.5])box(roller,navy,0,.42,dz*2,.12,.1,.5);
    for(const dz of [-1,1])rod(roller,0x3b4250,0,0,dz*(cd/2-.3),.18,.3).rotation.x=Math.PI/2;
    rollers.push(roller);
  }
  label(g,'ROLLERS · RAFTS ONLY',mid,CH.top+2.6,CH.z1+.4,4.6,.8,'#7a2418');
  for(const dx of [-2,2])rod(g,navy,mid+dx,CH.top+1.1,CH.z1+.4,.08,2.4);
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
  for(const L of CH.lanes)for(const dz of [-1.5,1.5]){
    // Pillars between the slots, down into the water.
    box(g,0x2e3d55,OUT.x0+.6,(hb+6.5)/2,L.z+dz,1.2,hb-6.5,.32);
  }
  for(const L of CH.lanes)box(g,0x10161f,OUT.x0+1.6,(hb+CH.surface)/2,L.z,.1,hb-CH.surface,2.6);
  label(g,'LOW CLEARANCE · RAFTS ONLY',OUT.x0-.08,hb+2.4,cz,7.4,1,'#7a2418').rotation.y=-Math.PI/2;
  // Bank railings beside the rollers and the outlet: yellow posts and a top rail.
  for(const r of H.railings){
    box(g,hazard,r.x-O,r.h-.06,r.z,r.w,.12,.16);
    for(let x=-r.w/2+.15;x<=r.w/2;x+=1.2)box(g,navy,r.x-O+x,r.h-.5,r.z,.1,1,.1);
  }
  const rafts=CH.rafts.map(r=>{
    const f=group(live,0,CH.top,r.z),c=r.lane===CH.lanes[1]?0x2f7fe0:0xffc21a;
    box(f,c,0,-r.thickness/2,0,r.w,r.thickness,r.d);
    box(f,white,0,.02,0,r.w-.5,.04,r.d-.5);
    for(const s of [-1,1])box(f,navy,s*(r.w/2-.1),.12,0,.12,.24,r.d);
    return [r,f];
  });
  // Faces the meadow: walkers look south (-z) across the chute.
  const fx=(FL.x0+FL.x1)/2;
  label(g,'RAFT CROSSING · FLAT SECTION',fx,CH.top+3.2,CH.z1+.4,6.4,.9,'#134375');
  for(const dx of [-3.1,3.1])rod(g,navy,fx+dx,CH.top+1.4,CH.z1+.4,.1,3.2);
  // Cable reel and lift outlet: slide-park.js's supply view, set on the meadow's height.
  // d.bank stays the gap platform, so the view sees the reel as its bank.
  // The reel's view only ever shows the cable in hand; the gondola battery has its own.
  const supply=group(scene,0,0,0),cable=Object.create(d,{
    bank:{value:d.reel},carrying:{get:()=>d.carrying==='plug'?'plug':null},transfer:{get:()=>null}});
  const supplies=supplyView(supply,supply,cable,scene,player);
  // Reed pool: water that flashes when it zaps, round stones, the pedestal island, reeds.
  const R=H.reeds,rw=R.water;
  const reedMat=new T.MeshPhongMaterial({color:0x2a9fb8,transparent:true,opacity:.74,shininess:70,emissive:0x000000});
  part(g,new T.BoxGeometry(rw.w,rw.surface-rw.h,rw.d),reedMat,rw.x-O,(rw.surface+rw.h)/2,rw.z).castShadow=false;
  for(const s of [...R.stones,R.isle]){
    part(g,new T.CylinderGeometry(s.radius,s.radius*1.08,s.thickness,24),paint(s===R.isle?0xc9b27e:0xb9a888),s.x-O,s.h-s.thickness/2,s.z);
    for(let i=0;i<5;i++){const a=i*1.3+s.z;box(g,0x6f9a48,s.x-O+(s.radius+.25)*Math.cos(a),s.h+.2,s.z+(s.radius+.25)*Math.sin(a),.12,1.4,.12)}
  }
  for(let i=0;i<40;i++){const x=-123.3+(i%2)*22.6,z=-66+i*.5;box(g,0x7aa84e,x,29,z,.18,2.2+(i%3)*.5,.18)}
  ring(g,navy,R.pedestal.x-O,R.pedestal.y+.06,R.pedestal.z,.7,.08).rotation.x=Math.PI/2;
  label(g,'REED POOL · KEEP THE BATTERY DRY',-112,25,-64.6,7,.9,'#2c6a3c');
  // The gondola battery: slide-park.js's supply view again, seated at the station.
  const gondolaCell=Object.create(d.cell,{carrying:{get:()=>d.carrying==='battery'?'battery':null},transfer:{get:()=>d.transfer}});
  const cellView=supplyView(supply,supply,gondolaCell,scene,player);
  // Gondola: haul cable on towers, the station frame and a cabin that carries Joelbot.
  const ST=H.station,line=ST.points.map(([x,y,z])=>[x-O,y+2.6,z]);
  tube(g,navy,line,.07);
  for(const [x,y,z] of line.slice(1,-1))rod(g,navy,x,(y+.4)/2,z,.25,y+.4);
  const gpad=ST.pad;box(g,0x3fa9f5,gpad.x-O,gpad.h+.02,gpad.z,gpad.w,.04,gpad.d);
  for(const [dx,dz] of [[-2,-2],[2,-2],[-2,2],[2,2]])rod(g,navy,gpad.x-O+dx,gpad.h+2,gpad.z+dz,.14,4);
  box(g,navy,gpad.x-O,gpad.h+4.1,gpad.z,4.4,.25,4.4);
  const gondolaDead=label(live,'GONDOLA · NEEDS BATTERY',gpad.x-O,gpad.h+3.2,gpad.z-2.3,4.8,.8,'#7a2418');
  const gondolaOn=label(live,'GONDOLA · STEP ON ↓',gpad.x-O,gpad.h+3.2,gpad.z-2.3,4.8,.8,'#1f6b46');
  gondolaDead.rotation.y=gondolaOn.rotation.y=Math.PI;
  label(g,'BATTERY SEAT',ST.seat.x-O,ST.seat.y+2.6,ST.seat.z-1,3,.7,'#134375').rotation.y=Math.PI;
  const cabin=group(live,0,0,0);
  box(cabin,amber,0,-.15,0,2.2,.3,2.2);box(cabin,amber,0,2.45,0,2.4,.2,2.4);
  for(const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1]])rod(cabin,navy,dx,1.15,dz,.06,2.4);
  rod(cabin,navy,0,2.55+.0,0,.08,.3);
  label(g,'CABLE REEL · E',d.reel.x-O,CH.top+2.4,d.reel.z-1.2,3.4,.7,'#134375').rotation.y=Math.PI;
  label(g,'LIFT OUTLET',d.outlet.x-O,CH.top+2.4,d.outlet.z+1.2,3,.7,'#134375');
  // Round plaza paving: a circle cut by the seam chord, with the two pools as holes.
  const C=d.round,P=d.heights.plaza,waterMat=new T.MeshPhongMaterial({color:0x2fb7d6,transparent:true,opacity:.72,shininess:80});
  {
    const shape=new T.Shape();
    for(let i=0;i<=128;i++){
      const a=i/128*Math.PI*2,x=C.x+C.r*Math.cos(a),z=Math.max(C.seam,C.z+C.r*Math.sin(a));
      i?shape.lineTo(x,-z):shape.moveTo(x,-z);
    }
    for(const o of Object.values(d.pools)){const h=new T.Path();h.absarc(o.cx,-o.cz,o.r,0,Math.PI*2,true);shape.holes.push(h)}
    const paving=part(g,new T.ExtrudeGeometry(shape,{depth:P,bevelEnabled:false,curveSegments:48}),palette.hub,0,0,0);
    paving.rotation.x=-Math.PI/2;
  }
  for(const radius of [12,13])ring(g,blue,C.x,P+.05,C.z,radius,.15).rotation.x=Math.PI/2;
  ring(g,white,C.x,P+.04,C.z,C.r-1.2,.12).rotation.x=Math.PI/2;
  for(let x=-32;x<=32;x+=2)box(g,white,x,8.04,-21.8,1,.08,.4);
  // Berm: grassy ring with the arrival, Palm River and Filter Works openings.
  for(let i=0;i<90;i++){
    const a=(i+.5)/90*Math.PI*2,x=C.x+(C.r+2)*Math.cos(a),z=C.z+(C.r+2)*Math.sin(a);
    if(!d.berm.contains(x+O,z))continue;
    const seg=box(g,i%2?0x8fb86a:0x84ad60,x,P+6,z,4,12,(C.r+2)*Math.PI*2/90+.15);seg.rotation.y=-a;
  }
  // Open central fountain (low rim you step over).
  const f0=d.fountain;
  rod(g,white,f0.x-O,f0.h-.6,f0.z,f0.radius,1.2);rod(g,0x40d9ee,f0.x-O,f0.h+.02,f0.z,f0.radius-.5,.06);rod(g,blue,f0.x-O,f0.h+.9,f0.z,.32,1.8);
  // Pools: Palm runout (west) and the walk-in wave pool (east) with its beach.
  for(const [o,w] of [[d.pools.runout,d.runout],[d.pools.wave,d.wave]]){
    rod(g,palette.runoutFloor,o.cx,w.h-.5,o.cz,o.r,1);
    const water=part(g,new T.CylinderGeometry(o.r-.02,o.r-.02,w.surface-w.h,48),waterMat,o.cx,(w.surface+w.h)/2,o.cz);water.castShadow=false;
  }
  {
    const o=d.pools.wave,[bx,bz]=o.beach,beach=group(g,o.cx+bx*6,0,o.cz+bz*6);
    beach.rotation.y=Math.atan2(bx,bz);
    const tilt=Math.atan2(4,8),slab=box(beach,0xf3dca6,0,6-.5/Math.cos(tilt),0,14,1,Math.hypot(8,4));slab.rotation.x=-tilt;
    box(g,navy,o.cx+7,P+1.2,o.cz-7.4,3,2.4,2);label(g,'WAVE POOL',o.cx+7,P+3,o.cz-6.3,4,.8);
  }
  label(g,'PALM RUNOUT',d.pools.runout.cx+4,P+1.6,d.pools.runout.cz+8.6,4.6,.9);
  // Kids' corner: splash pad, low stepping stones, a tower and a tiny slide.
  const k=d.kids,kp=k.pad;
  rod(g,0x9fe6f2,kp.cx,P+.03,kp.cz,kp.r,.06);
  const jets=[];for(let i=0;i<5;i++){const a=i*Math.PI*2/5;jets.push(rod(live,0xbff3ff,kp.cx+Math.cos(a)*2.4,P+.6,kp.cz+Math.sin(a)*2.4,.12,1.2))}
  k.stones.forEach((s,i)=>rod(g,[amber,mint,tomato,mint,amber][i],s.x-O,s.h-s.thickness/2,s.z,s.radius,s.thickness));
  rod(g,navy,k.tower.x-O,k.tower.h-k.tower.thickness/2,k.tower.z,k.tower.radius,k.tower.thickness);
  {const s=k.slide,len=Math.hypot(s.w,1.6),tilt=Math.atan2(1.6,s.w),b=box(g,0x3fa9f5,s.x-O,8.8-.2/Math.cos(tilt),s.z,len,.4,s.d);b.rotation.z=-tilt;}
  label(g,'KIDS SPLASH',kp.cx,P+2.2,kp.cz+4.4,4,.8);
  // Reserved pockets (placeholders only), robot NPC loop, elevator foot and bridge line.
  const tint={stalls:0xf1ba76,fountains:0x40d9ee,ride:0xf16d45,scenery:0x4f9d49,elevator:0x1d2b4f};
  for(const r of d.reserves){
    ring(g,tint[r.kind],r.x,P+.06,r.z,r.r,.12).rotation.x=Math.PI/2;
    if(r.kind==='elevator')box(g,navy,r.x,P+.6,r.z,3,1.2,3);
    const text=r.label+(r.kind==='elevator'?' · RESERVED':'');
    label(g,text,r.x,P+1.4,r.z,Math.max(3.4,text.length*.42),.7,'#3d4a6b');
  }
  for(let i=0;i<d.bridge.length-1;i++){
    const [a,b]=[d.bridge[i],d.bridge[i+1]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2);
    for(let j=0;j<n;j+=2)box(g,0xc98a4b,a[0]+(b[0]-a[0])*j/n,P+.05,a[1]+(b[1]-a[1])*j/n,.6,.06,.6);
    if(i)rod(g,0xc98a4b,a[0],P+.4,a[1],.8,.8);
  }
  for(let i=0;i<72;i++){
    const a=i/72*Math.PI*2,x=C.x+d.npcLoop.r*Math.cos(a),z=C.z+d.npcLoop.r*Math.sin(a);
    if(z>C.seam+1&&!Object.values(d.pools).some(o=>Math.hypot(x-o.cx,z-o.cz)<o.r+.6))box(g,0x7a8fb5,x,P+.04,z,.5,.05,.5);
  }
  // Signed mouths. Palm River is open; the Filter Works shutter belongs to the turbine.
  label(g,'PALM RIVER →',-47,13,1,8,1.6).rotation.y=Math.PI/2;
  label(g,'FILTER WORKS',47.4,15.6,9,8,1.6).rotation.y=-Math.PI/2;
  const shutter=group(live,0,0,0);
  for(const s of d.shutters)for(let j=-4;j<=4;j+=2)box(shutter,j%4?amber:tomato,s.x-O,12,s.z+j,.4,8,.5);
  const dry=label(live,'TURBINE DRY · SHUT',47.3,13.6,9,6,1,'#7a2418'),open=label(live,'TURBINE ON · OPEN',47.3,13.6,9,6,1,'#1f6b46');
  dry.rotation.y=open.rotation.y=-Math.PI/2;
  label(g,'FILTER WORKS · NEXT SLICE',64.9,11,9,8,1.2).rotation.y=-Math.PI/2;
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
      label(g,'PUMP 1 · SPIN',x+1.6,y+3.4,v.z+1.62,3.6,.7);
    }else{
      box(g,navy,x,10.5,-19.4,6,5,.3);
      label(g,'PUMP 2 · TEST VALVE',x,12.4,-19.2,5.6,.8);
      label(g,'CANOPY LATER',x,11.4,-19.2,4,.6,'#3d4a6b');
    }
    rod(g,navy,x,y+.6,v.z,.45,1.2);
    const wheel=ring(live,amber,x,y+1.5,v.z+.1,.8,.12);
    lamps.push({wheel,lamp:ball(live,navy,x,y+3.2,v.z-(v.n===1?0:2.2),.35)});
    if(v.n===2)tube(g,mint,[[x,8.2,v.z],[x,8.2,-21.6],[x,6,-22.4],[x,1,-22.6]],.18);
  }
  // Palm River pool on the deck (visual), palms by the slope.
  box(g,0x40c9e0,-74,12.04,-31,9,.06,8);
  for(const [x,z] of [[-79,-36],[-62,-19],[-68,-35]]){rod(g,0x8a6a3e,x,14,z,.25,4);ball(g,0x4f9d49,x,16.4,z,1.6,.8,1.6);}
  // Pump 1's feed: over the hill and down the gap's west wall to a spout. Water pours while on.
  const f=d.feed.spout;
  tube(g,amber,[[-62.4,13,-31.6],[-62.4,25.6,-31.6],[-38,25.6,-31.6],[f.x,25.6,-31.6],[f.x,f.y+.6,-31.6],[f.x+.8,f.y,-31.6]],.45);
  const pour=part(live,new T.BoxGeometry(1.6,1,.5),new T.MeshPhongMaterial({color:0x8fe3f0,transparent:true,opacity:.8}),f.x+1.1,0,-31.6);
  pour.castShadow=false;
  // Turbine on the east gap wall, shafted up to the Filter Works shutter.
  const tb=d.turbine,turbine=group(live,tb.x,tb.y,tb.z);
  ring(turbine,amber,0,0,0,tb.r,.25).rotation.y=Math.PI/2;
  for(let i=0;i<8;i++){const paddle=box(turbine,white,0,0,0,.25,.3,tb.r*2);paddle.rotation.x=i*Math.PI/8;}
  for(let i=0;i<8;i++){const a=i*Math.PI/4;box(turbine,blue,0,Math.sin(a)*tb.r,Math.cos(a)*tb.r,.9,1,1);}
  rod(g,navy,32,tb.y,tb.z,.35,2.4).rotation.z=Math.PI/2;
  tube(g,navy,[[32.6,tb.y,tb.z],[32.6,12,tb.z],[44,12,-14],[50,12,4]],.22);
  label(g,'TURBINE',32.8,9.6,tb.z,3,.7).rotation.y=-Math.PI/2;
  // Short Palm River return slide (blue), on posts; water shows inside once pump 1 runs.
  const sp=d.slide.points;
  tube(g,0x2f7fd8,sp,.95);
  const flow=group(live,0,0,0);tube(flow,0xbff3ff,sp.map(([x,y,z])=>[x,y+.8,z]),.32);
  for(const [x,y,z] of sp.slice(1,-2))rod(g,navy,x,(y-.9)/2,z,.25,y-.9);
  const cage=group(live,0,0,0),pad=d.palm.pad;
  for(let j=-2;j<=2;j++)box(cage,navy,pad.x-O+j,15,pad.z-pad.d/2-.2,.2,6,.2);
  box(cage,navy,pad.x-O,18,pad.z-pad.d/2-.2,4.6,.3,.3);
  const slideDry=label(live,'SLIDE DRY · PUMP 1',pad.x-O,14.4,pad.z-pad.d/2-.5,4.4,.8,'#7a2418');
  const slideOn=label(live,'PALM SLIDE ↓',pad.x-O,14.4,pad.z-pad.d/2-.5,4.4,.8,'#1f6b46');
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
  return (s)=>{
    g.visible=live.visible=supply.visible=!!d.active;
    if(!d.active)return;
    const level=d.water.surface;
    water.visible=level>.05;water.scale.y=Math.max(.01,level);water.position.y=level/2;
    d.floats.forEach((b,i)=>floats[i].position.y=b.h);
    lamps.forEach(({wheel,lamp},i)=>{
      const on=d.pumps>i;
      lamp.material=paint(d.reject&&i===1&&!on?tomato:on?mint:navy);
      if(on)wheel.rotation.z+=.05;
    });
    const running=d.pumps>=1,opened=!!d.works.shutter.broken;
    flow.visible=slideOn.visible=running;cage.visible=slideDry.visible=!running;
    shutter.visible=dry.visible=!opened;open.visible=opened;
    turbine.rotation.x=-d.turbine.spin;
    const f=d.feed.spout,base=Math.max(level,0);
    jets.forEach((j,i)=>{j.scale.y=.4+.6*Math.abs(Math.sin((s?.time||0)*2+i))});
    pour.visible=running;pour.scale.y=Math.max(.1,f.y-base);pour.position.y=(f.y+base)/2;
    car.position.y=L.h;
    liftOn.visible=d.connected;liftDead.visible=!d.connected;
    supply.visible=true;supplies(1);cellView(1);
    reedMat.color.setHex(d.zap>0?0xffef6a:0x2a9fb8);reedMat.emissive.setHex(d.zap>0?0x665500:0);
    gondolaOn.visible=d.cell.installed;gondolaDead.visible=!d.cell.installed;
    const at=d.riding?ST.at(d.riding.s):{x:ST.points[0][0],y:ST.points[0][1],z:ST.points[0][2],face:0};
    cabin.position.set(at.x-O,at.y-.25,at.z);cabin.rotation.y=at.face;
    for(const [r,f] of rafts){f.position.set(r.x-O,r.top,r.z);f.rotation.z=r.tilt;f.visible=r.x-O>F.x0-.4&&r.x-O<CH.x1-.2}
    const time=s?.time||0,fl=OUT.x0-FL.x0;
    for(const {lane,marks} of flows)marks.forEach((m,i)=>{
      const u=((i/marks.length*fl+lane.flow*time)%fl+fl)%fl;m.position.x=FL.x0+u;
    });
    for(const roller of rollers)roller.rotation.z=-1.7*time/.42;
  };
}
