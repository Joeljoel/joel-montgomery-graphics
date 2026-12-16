// Palm River roof transfer. Static rollers, transfer table and hangers share
// one batch. The caller owns all lane timing and all boats on the slides.
import * as T from './vendor/three.module.min.js';
import {box,part,group,bake} from './models.js?v=0.10.0';
const navy=0x183953, steel=0x93b5c5, amber=0xffb827, cream=0xffefc8;

// Shorter than the flat crossing rafts to fit the swept trough. Pivot is
// the course centreline, so held and riding copies share their handoff.
let template;
export function palmRaft(parent){
  if(template){const m=template.clone();parent.add(m);return m}
  const g=group(parent);
  part(g,new T.CylinderGeometry(.74,.65,.14,18),navy,0,.145,0);
  part(g,new T.CylinderGeometry(.61,.61,.05,18),cream,0,.22,0);
  for(const [y,c,r,t] of [[.29,navy,.73,.2],[.36,0xffc21a,.75,.23],[.31,cream,.97,.018]])
    part(g,new T.TorusGeometry(r,t,t<.03?4:8,24),c,0,y,0).rotation.x=Math.PI/2;
  for(const sign of [-1,1]){
    box(g,navy,sign*.75,.66,0,.09,.085,.43);
    for(const z of [-.17,.17])box(g,navy,sign*.75,.59,z,.09,.17,.085);
    box(g,cream,0,.58,sign*.75,.21,.045,.27);
  }
  const mesh=bake(g);
  mesh.castShadow=false;
  parent.add(mesh);parent.remove(g);template=mesh.clone();
  return mesh;
}

export function palmFeed(live,SF,O){
  const rack=group(live), trays=SF.trays;
  const X=trays.map(b=>b.x-O), left=X[0]-1.37,right=X[2]+1.37;
  // Extend the last tangent of the existing return to a cross-transfer
  // table. Its raised turn discs send boats to one of three sloped lanes.
  const y=34.2, cross=4.65, roller=new T.CylinderGeometry(.18,.18,2.38,8);
  function beam(x,Y,z,u,V,w,c,d,h=d){
    const a=u-x,b=V-Y,e=w-z;
    const m=box(rack,c,(x+u)/2,(Y+V)/2,(z+w)/2,d,h,Math.hypot(a,b,e));
    m.rotation.set(-Math.atan2(b,Math.hypot(a,e)),Math.atan2(a,e),0,'YXZ');
  }
  box(rack,navy,(left+right)/2,y-.26,cross,right-left,.42,2.9);
  for(const side of [-1,1]){
    const x=-138.5+side*1.05,z=2.9-side*1.04;
    beam(x,y-.08,z,x+1.3,y-.08,z+1.32,navy,.19,.38);
    beam(x,y+.14,z,x+1.3,y+.14,z+1.32,amber,.2,.1);
  }
  for(let j=1;j<=3;j++)
    part(rack,roller,steel,-138.5+j*.33,y,2.9+j*.335).rotation.y=-Math.PI/4;
  for(let x=left+.2;x<right;x+=.42)
    part(rack,roller,steel,x,y,cross).rotation.x=Math.PI/2;
  for(const end of [left,right]){
    box(rack,navy,end,y,cross,.15,.6,2.95);
    box(rack,amber,end,y+.3,cross,.16,.1,2.95);
  }
  for(const z of [cross,10.9]){
    box(rack,navy,-140,36.05,z,11.65,.25,.26);
    for(const x of [-145.8,-134.2])box(rack,steel,x,36.03,z,.38,.39,.37);
  }
  const hold=32.93;
  const boats=[],brackets=new T.Group();
  box(brackets,navy,0,.04,0,.18,.34,2.34);
  box(brackets,amber,0,.22,0,.2,.085,2.38);
  for(const dz of [-.68,.68])box(brackets,steel,-.33,-.022,dz,.66,.13,.24);
  const jaw=bake(brackets);
  const clamps=new T.InstancedMesh(jaw.geometry,jaw.material,6);
  const matrix=new T.Matrix4();
  live.add(clamps);
  const channels=trays.map((tray,i)=>{
    const x=X[i],z=tray.z,c=[0x339aea,0x71e5c3,0x0ebab1][i];
    const turn=new T.CylinderGeometry(1.2,1.2,.13,16);
    part(rack,turn,navy,x,y+.2,cross);
    part(rack,new T.CylinderGeometry(1.04,1.04,.05,16),steel,x,y+.27,cross);
    for(const side of [-1,1])
      beam(x+.52*side,y+.31,cross-.19,x,y+.31,cross+.38,navy,.14,.04);
    const start=cross+1.25,end=z-1.2;
    for(let j=0;j<10;j++){
      const t=(j+.5)/10;
      part(rack,roller,j%3?steel:0x597389,x,y+(hold-.12-y)*t,start+(end-start)*t).rotation.z=Math.PI/2;
    }
    for(const side of [-1,1]){
      const sx=x+side*1.32;
      beam(sx,y-.1,start,sx,hold-.2,end,navy,.18,.46);
      beam(sx,y+.16,start,sx,hold+.06,end,amber,.17,.085);
      for(const [Z,H] of [[cross,y],[z,hold]]){
        box(rack,steel,sx,(36+H)/2,Z,.14,36-H,.16);
        box(rack,navy,sx,H+.31,Z,.31,.55,.35);
        box(rack,amber,sx,H+.31,Z,.33,.18,.37);
      }
      box(rack,navy,sx,hold+.22,z,.2,.43,2.62);
      box(rack,c,sx,hold+.42,z,.22,.12,2.61);
    }
    box(rack,navy,x,hold+.24,z+1.2,2.65,.43,.16);
    box(rack,c,x,hold+.24,z+1.3,1.65,.18,.055);
    box(rack,navy,x,hold+.2,z-1.22,2.65,.26,.16);
    for(let k=-2;k<=2;k++)box(rack,amber,x+k*.38,hold+.2,z-1.32,.18,.21,.08).rotation.z=-.4;
    const boat=palmRaft(live);
    boats.push(boat);
    boat.position.set(x,hold,z);
    return {x,z,target:tray.h+.12,open:-1};
  });
  bake(rack).castShadow=false;
  function update(i,drop,visible){
    const lane=channels[i],boat=boats[i];
    boat.visible=visible;
    boat.position.y=hold+(lane.target-hold)*drop;
    // Slide the paired catch forks clear before the raft crosses their plane.
    const open=visible?Math.min(1,drop*34):1;
    if(lane.open===open)return;
    lane.open=open;
    for(let j=0;j<2;j++){
      const sign=j?1:-1;
      matrix.makeRotationY(j?0:Math.PI);
      matrix.setPosition(lane.x+sign*(.99+.62*open),hold,lane.z);
      clamps.setMatrixAt(i*2+j,matrix);
    }
    clamps.instanceMatrix.needsUpdate=true;
  }
  for(let i=0;i<3;i++)update(i,0,true);
  clamps.computeBoundingSphere();clamps.boundingSphere.radius+=.7;
  return update;
}

// Only stock the empty cradles. The shared transfer table moves one
// replacement at a time; the three catch forks can drop independently.
export function palmDispatch(){
  const lanes=Array.from({length:3},()=>({stock:true,held:true,drop:0,clear:0,deliveries:0}));
  let transfer=-1,progress=0;
  function tick(dt,running,occupied,depart){
    for(let i=0;i<3;i++){
      const l=lanes[i];
      if(!running){
        l.stock=l.held=true;l.clear=l.drop=l.deliveries=0;
        transfer=-1;progress=0;continue;
      }
      if(depart[i]&&l.stock){l.stock=false;l.clear=0}
      if(l.stock||!l.held)continue;
      if(occupied[i]){
        // If a player jumps beneath a releasing fork, arrest the drop
        // and take it back up rather than putting a second hull on them.
        l.clear=0;l.drop=Math.max(0,l.drop-dt*2.8);continue;
      }
      l.clear+=dt;
      if(l.clear<.24)continue;
      l.drop=Math.min(1,l.drop+dt/.72);
      if(l.drop===1){
        l.stock=true;l.held=false;l.clear=l.drop=0;l.deliveries++;
      }
    }
    if(transfer<0)transfer=lanes.findIndex(l=>!l.held);
    if(transfer>=0){
      progress+=dt/3;
      if(progress>=1){lanes[transfer].held=true;transfer=-1;progress=0}
    }
  }
  return {lanes,tick,get transfer(){return transfer},get progress(){return progress}};
}

export function palmStationView(live,d,player){
  const {staff,palm,origin:O}=d,showFork=palmFeed(live,staff,O);
  const flow=palmDispatch(),stock=staff.trays.map(()=>palmRaft(live));
  // Transient presentation state, never part of the saved pump flags.
  palm.dispatch=flow;
  const supply=palmRaft(live),hero=palmRaft(live),guest=palmRaft(live);
  const occupied=[false,false,false],depart=[false,false,false];
  const visitors=d.crowd.agents.filter(a=>a.zone==='palm');
  const loop=d.canopy.slideLoop,start=loop.period-loop.poolT-loop.rideT;
  let clock=null,lastRide=null,lastGuest=null,heroLoaded=false,guestLoaded=false;
  const ease=t=>t*t*(3-2*t);
  const follow=(m,x,y,z,heading,f)=>{
    m.visible=true;
    // Submerge at the pool lip; the rider carries on into the skim.
    m.position.set(x,y-.08-1.3*Math.max(0,(f-.965)/.035)**2,z);
    m.rotation.y=heading;
  };
  return time=>{
    const dt=clock===null?0:Math.min(.1,Math.max(0,time-clock));clock=time;
    const running=d.slide.ready(),ride=running&&d.sliding?.course?d.sliding:null;
    const lane=ride?(ride.course===d.slide?2:palm.leads.indexOf(ride.course)):-1;
    const cycle=time-start,k=Math.floor(cycle/loop.dispatch),age=cycle-k*loop.dispatch;
    // The same dispatch clock and pose as the crowd, independent of its LOD.
    const visitor=running&&age<loop.rideT?visitors[((-k%loop.n)+loop.n)%loop.n]:null;
    const pose=visitor?.pose(time);
    hero.visible=guest.visible=false;
    for(let i=0;i<3;i++){
      const t=staff.trays[i];
      occupied[i]=Math.abs(player.x-t.x)<1.65&&Math.abs(player.z-t.z)<2.1&&Math.abs(player.y-t.h)<4;
      depart[i]=false;
    }
    // A guest stepping into the launch is already underneath the forks.
    if(running&&age>loop.dispatch-2.2)occupied[2]=true;
    if(ride&&ride!==lastRide){
      heroLoaded=flow.lanes[lane].stock;depart[lane]=true;
    }
    lastRide=ride;
    if(pose){
      if(lastGuest!==k){
        guestLoaded=flow.lanes[2].stock&&!depart[2];depart[2]=true;lastGuest=k;
      }
      if(pose.z<13.2&&pose.y>27)occupied[2]=true;
      if(guestLoaded)follow(guest,pose.x,pose.y-.12,pose.z,pose.h,age/loop.rideT);
    }else lastGuest=null;
    if(ride&&heroLoaded){
      follow(hero,player.x-O,player.y,player.z,player.face,ride.course.ride);
    }
    flow.tick(dt,running,occupied,depart);
    for(let i=0;i<3;i++){
      const l=flow.lanes[i],t=staff.trays[i];
      stock[i].visible=l.stock;
      stock[i].position.set(t.x-O,t.h+.12,t.z);
      showFork(i,l.drop*l.drop,l.held);
    }
    supply.visible=flow.transfer>=0;
    if(supply.visible){
      const x=staff.trays[flow.transfer].x-O,u=flow.progress;
      if(u<.2){
        const t=u/.2;
        supply.position.set(-138.5+1.5*t,34.48,2.9+1.75*t);
      }else if(u<.56){
        supply.position.set(-137+(x+137)*ease((u-.2)/.36),34.48,4.65);
      }else{
        const t=ease((u-.56)/.44);
        supply.position.set(x,34.48-1.55*t,4.65+6.35*t);
      }
    }
  };
}
