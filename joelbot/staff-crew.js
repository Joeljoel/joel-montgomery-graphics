import {advanceWalk,plantSteps,reactRig,resetReactionRig} from './guest-walk.js?v=0.479.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part} from './models.js?v=0.10.0';
import {guest} from './plaza-guests.js?v=0.742.0-dev-style1161-hull1162';
import {detailed} from './crowd.js?v=0.742.0-dev-style1161-hull1162';

// v0.77 returning staff. Visual only: no platforms, triggers, dialogue or save state. Each crew member
// reuses the plaza guests' baked Joelbot-like robot with a costume, shows only when the zone's real
// completion flag is set. The detailed rig and far batch use the same role and route. Tiny idle turns or a short paced loop.
const red=0xe8332a,yellow=0xffd21a,white=0xfff6e8,teal=0x1f9e7a,orange=0xff7a1a,navy=0x2b4a7a,hivis=0xdde62a,silver=0xd0d6de;
export const dressers={
  // v0.98: a readable clipboard (the helper's), carried by some engineers on their rounds.
  clipboard({body,mould}){mould(body,0xb98a52,.2,.42,.26,.22,.28,.03,.02);mould(body,0xfff6e8,.2,.44,.28,.17,.2,.01,.005);mould(body,0x2b4a7a,.2,.5,.29,.12,.02,.005,.002)},
  // Lifeguard: red body, yellow sun hat, white cross, red rescue tube across the chest.
  lifeguard({head,body,mould,low=false}){
    part(head,new T.CylinderGeometry(.5,.5,.05,low?8:18),yellow,0,.215,-.016);part(head,new T.CylinderGeometry(.275,.331,.17,low?8:16),yellow,0,.314,-.016);
    mould(body,white,0,.58,.205,.2,.06,.02,.01);mould(body,white,0,.58,.205,.06,.2,.02,.01);
    const tube=mould(body,red,.02,.5,.24,.16,.62,.12,.06);tube.rotation.z=.85;
    mould(body,yellow,.02,.5,.305,.05,.5,.02,.01).rotation.z=.85;
  },
  // Ride helper: teal polo, orange vest panels, teal cap with a brim, a clipboard.
  helper({head,body,mould,low=false}){
    part(head,new T.SphereGeometry(.36,low?8:14,low?4:8,0,Math.PI*2,0,Math.PI/2),teal,0,.2,0);mould(head,teal,0,.21,.3,.5,.05,.26,.02);
    for(const s of [-1,1])mould(body,orange,s*.15,.53,.2,.09,.36,.03,.02);
    mould(body,0xb98a52,.2,.42,.26,.22,.28,.03,.02);mould(body,white,.2,.44,.28,.17,.2,.01,.005);
  },
  // Engineers: hi-vis yellow (not Joelbot's orange) with an orange hard hat, silver stripes and a tool.
  engineer({head,body,mould,low=false}){
    part(head,new T.SphereGeometry(.4,low?8:16,low?4:8,0,Math.PI*2,0,Math.PI/2),orange,0,.16,0);part(head,new T.CylinderGeometry(.46,.46,.04,low?8:18),orange,0,.17,0);
    for(const y of [.44,.6])mould(body,silver,0,y,.2,.42,.05,.02,.01);
    mould(body,0x8b98a8,.27,.3,.12,.05,.34,.05,.02).rotation.z=.25;
  },
  maintenance({head,body,mould,low=false}){
    part(head,new T.SphereGeometry(.4,low?8:16,low?4:8,0,Math.PI*2,0,Math.PI/2),white,0,.16,0);part(head,new T.CylinderGeometry(.46,.46,.04,low?8:18),white,0,.17,0);
    for(const s of [-1,1])mould(body,yellow,s*.13,.53,.2,.07,.38,.03,.02);
    mould(body,0x2c3442,-.24,.34,.16,.22,.3,.04,.03);mould(body,0x67fff0,-.24,.35,.185,.16,.2,.01,.01);
  }
};
const costume={lifeguard:red,helper:teal,engineer:hivis,maintenance:navy};

// Reuse the costume placements and exact pigments, at far-tier geometry cost.
// Clipboard is a separate optional piece on some roaming engineers.
export const farDress={engineer:1,maintenance:2,lifeguard:3,helper:4,clipboard:5};
export function farStaffPieces(add){
  for(const [role,id] of Object.entries(farDress)){
    const head=new T.Group(),body=new T.Group();
    const mould=(g,c,x,y,z,w,h,d)=>part(g,new T.BoxGeometry(w,h,d),c,x,y,z);
    dressers[role]({head,body,mould,low:true});
    for(const [group,region] of [[head,1],[body,0]])for(const o of group.children){
      o.updateMatrix();
      const geometry=o.geometry.toNonIndexed().applyMatrix4(o.matrix);
      // Original helmet socket = .96. Bias chest accents slightly forward
      // to sit proud of the far shell rather than z-fight the enamel.
      geometry.translate(0,region?.96:0,region?0:.013);
      add(geometry,region,id,o.material.color);
      o.geometry.dispose();
    }
  }
}

export function staffCrew(parent,d){
  const {dx,dz}=d.works.site,crew=[];
  // [role, local x, floor y, z, facing, pace (units, along facing's side), shown when]
  const palmOn=()=>d.pumps>=1,worksOn=()=>!!d.works.online;
  const spots=[
    // Just in front of the lintel uprights, behind the lateral queue path.
    ...[0,1].map(i=>['lifeguard',-142+i*4,d.palm.queue.top,8.64,Math.PI,0,palmOn]),
    ['helper',-127,12,-15,Math.PI*.8,1.4,palmOn],       // staff meadow by the raft reel, off the service path
    ['engineer',123+dx,20,dz-16.3,0,0,worksOn],              // mouth of a cooler nook, beside the coolant catwalk
    ['maintenance',99+dx,20,dz-16.3,0,1.6,worksOn]           // another nook mouth west, a short paced check
  ];
  for(const [role,x,y,z,face,pace,shown] of spots){
    const spot=group(parent,x,y,z),bot=guest(spot,costume[role],false,dressers[role],role==='lifeguard');
    bot.root.rotation.y=face;crew.push({near:false,lane:crew.length,role,spot,bot,face,pace,shown,seed:crew.length*1.9,home:[x,y,z]});
  }
  // v0.412 reopening: on a fresh Pump 1 both Palm lifeguards run the real stairs and landings from the foot to their posts.
  // Same stair path and run pace as the queue crowd; null once at the post (or on any restore, which never replays it).
  // v0.416: both start already partway up the real stairs (never on the deck), so the first tops out in about
  // 2.0 s and the second about 2.5 s, then they walk to their posts.
  const climb=crew.filter(c=>c.role==='lifeguard').map((c,i)=>{const run=d.palm.queue.guardRoute(c.home[0],c.home[2]);return Object.assign(c,{run,start:-(run.top-(2+.5*i))})});
  function climbing(c,lag=0){
    if(c.entry?.contact?.trip)return c.entry.pose();
    const age=d.palm.queue.stageAge;
    if(!c.run||age==null)return null;
    const t=age-c.start-lag;
    if(t<0)return {hidden:true};
    if(t>=c.run.T+.6)return null;
    return Object.assign(c.run.pose(t),{t,arriving:t>=c.run.T});
  }
  // Read-only handle for cost checks (not saved, not enumerable).
  if(!('crewSpots' in d))Object.defineProperty(d,'crewSpots',{value:crew.map(c=>c.spot)});
  // Both detail levels follow the same short inspection route. The staff
  // member turns while stopped, facing the actual tangent on both legs.
  function patrol(c,time){
    const t=((time+c.seed)*1.12)%12,u=t%6,dir=t<6?1:-1;
    const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
    const off=dir*(ease((u-.5)/4)-.5)*c.pace;
    c.x=Math.cos(c.face)*off;c.z=-Math.sin(c.face)*off;
    c.heading=c.face+dir*Math.PI/2*(ease(u*2)-ease((u-4.5)/.7));
  }
  const step=(time,camera)=>{
    for(const c of crew){
      const dx=camera.position.x-parent.position.x-c.spot.position.x,dz=camera.position.z-c.spot.position.z,dy=camera.position.y-c.spot.position.y;
      const delayed=c.run&&c.entry?.contact?.react?c.entry.pose(time):null;
      const run=delayed?.climb||climbing(c);
      c.spot.visible=c.near=c.shown()&&!run?.hidden&&detailed(Math.hypot(dx,dy-.6,dz),c.near);
      if(!run&&c.climbed){c.climbed=false;c.spot.position.set(...c.home);c.bot.root.position.y=0;c.bot.root.rotation.set(0,c.face,0);c.weight=0;plantSteps(c.bot,c)}
      if(!c.spot.visible)continue;
      const t=time+c.seed,b=c.bot;
      // NPC follow-up: contact: while reacting, the detailed rig follows the shared overlay pose (same as the far tier).
      const hit=delayed||(c.entry?.contact?.react?c.entry.pose(time):null);
      if(!hit?.react?.motion)resetReactionRig(b);
      if(hit?.react&&!(run?.seat!==undefined&&hit.react.kind==="brace")){c.reacting=true;b.root.rotation.set(0,hit.h,0);c.spot.position.set(hit.x,hit.y,hit.z);b.root.position.set(0,0,0);reactRig(b,hit,hit.h);continue}
      if(c.reacting){c.reacting=false;c.spot.position.set(...c.home);b.root.position.set(0,0,0);b.root.rotation.set(0,c.face,0);b.body.position.y=0;
        for(const leg of b.legs)leg.rotation.set(0,0,0);for(const arm of b.arms)arm.rotation.set(0,0,0)}
      if(run){
        if(run.seat!==undefined){
          c.climbed=true;c.spot.position.set(run.x,run.y,run.z);
          const seat=run.seat,stroke=run.stroke||0;
          b.root.rotation.set(.38*stroke-.14*seat,run.h,-.48*(run.bank||0)+(hit?.react?.tilt||0),'YXZ');
          b.root.position.y=-.36*seat;
          for(let i=0;i<2;i++){
            const dir=i?1:-1;
            b.legs[i].rotation.set(-1.32*seat+.28*dir*stroke*Math.sin(t*9),0,0);
            b.arms[i].rotation.set(-1.2*seat-2*stroke+dir*.58*stroke*Math.sin(t*6),0,dir*(seat*.85+stroke*.62));
          }
          const brace=hit?.react?.stagger||0;
          b.head.rotation.set(-.2*stroke-.28*brace,0,0);
          for(const arm of b.arms)arm.rotation.x-=brace*1.3;
          continue;
        }
        if(c.climbed){b.root.position.y=0;b.root.rotation.x=b.root.rotation.z=0}
        // Detailed tier: same run pose as the far tier; legs follow the distance covered.
        c.climbed=true;c.spot.position.set(run.x,run.y,run.z);
        // Turn to the post's heading over the last moments rather than snapping.
        const want=run.arriving?c.face:run.h,turn=((want-b.root.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI;
        b.root.rotation.y+=turn*(run.arriving?.2:1);b.root.rotation.z=0;
        advanceWalk(c,run.x,run.z,time,false);plantSteps(b,c);
        if(!run.leap&&!run.swim&&!run.splash&&run.bank===undefined&&c.weight>.14)
          globalThis.joelAudio?.parkStep(c,c.cycle*2,time,parent.position.x+run.x,run.y,run.z,'npc_adult_walk');
        for(let i=0;i<2;i++){const arm=b.arms[i];arm.rotation.x=(i?1:-1)*.9*Math.sin(run.s*3.1);arm.rotation.z=(i?1:-1)*.1}
        b.head.rotation.y=0;b.head.rotation.x=-.05;
        continue;
      }
      if(c.role==='lifeguard'){
        // Facing -Z, local +X points to the lower numbered lane. Both
        // inside hands agree on Seafoam. No collision or input ownership.
        const q=d.palm.queue,blend=1-Math.exp(-12*Math.max(0,time-(c.last??time-1)));
        c.last=time;
        for(let i=0;i<2;i++){
          const arm=b.arms[i],stop=!q.signal(c.lane+1-i);
          arm.rotation.x+=((stop?-2.04:-.16)-arm.rotation.x)*blend;
          arm.rotation.z+=((i?1:-1)*(stop?.88:.1)-arm.rotation.z)*blend;
        }
      }
      if(c.pace){
        patrol(c,time);
        b.root.position.x=c.x;b.root.position.z=c.z;
        b.root.rotation.y=c.heading;
        advanceWalk(c,c.x,c.z,time,false);
        plantSteps(b,c);
        if(c.weight>.14&&!hit?.react)globalThis.joelAudio?.parkStep(c,c.cycle*2,time,
          parent.position.x+c.home[0]+c.x,c.home[1],c.home[2]+c.z,'npc_adult_walk');
      }
      b.head.rotation.y=.42*Math.sin(t*.45);
      b.head.rotation.x=-.05+.05*Math.sin(t*.9);
    }
  };
  // v0.98 far-tier entries (same offsets and headings as the detailed patrols).
  step.far=crew.map(c=>(c.entry={role:c.role,bot:c.bot,hasDetail:()=>c.spot.visible,accent:costume[c.role],shown:()=>c.shown()&&!climbing(c)?.hidden,zone:c.role==='engineer'||c.role==='maintenance'?'works':'palm',
    pose:(time,lag)=>{
      const run=climbing(c,lag);
      if(run&&!run.hidden)return {x:run.x,y:run.y,z:run.z,h:run.arriving?c.face:run.h,v:1,s:run.s,climb:run};
      if(c.pace)patrol(c,time);
      return {x:c.home[0]+(c.x||0),y:c.home[1],z:c.home[2]+(c.z||0),h:c.heading??c.face,v:0,s:0,look:.42*Math.sin((time+c.seed)*.45)};
    }}));
  return step;
}
