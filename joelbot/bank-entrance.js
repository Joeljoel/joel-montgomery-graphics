// The shot owns its actors. A patrol rig here is never an enemy slot.
import * as T from './vendor/three.module.min.js';
import {group,part,box,patrol} from './models.js?v=0.380.0-dev';

const ease=(x,a,d)=>T.MathUtils.smoothstep((x-a)/d,0,1);
export function bankEntrance(parent,deck,d){
  const C=d.canopy,source=C.spans.source,tidal=C.outlets?.[1],O=d.origin;
  deck.name='Source footbridge';
  if(!tidal)return ()=>{};
  const fragments=group(parent),stage=group(parent),sparks=group(parent);
  stage.name='Lagoon extra';fragments.name='Broken span';sparks.name='Impact';
  const extra=group(stage),animate=patrol(extra,'basic');
  const bot={x:0,y:0,z:0,heading:0,travel:0,stun:0,generation:1};
  const span=source.segs[0],chips=[],rays=[];
  // Short boards fly as separate bodies. Long rails split at the posts.
  function splinters(){
    const count=24,centre=(span.a[0]+span.b[0])/2;
    for(let i=0;i<count;i++){
      const u=span.L*(i+.5)/count,sign=i%2?1:-1;
      const x=span.a[0]+span.ux*u,z=span.a[1]+span.uz*u,y=span.profile(u);
      for(const rail of [false,true]){
        const m=rail?box(fragments,i%3?0x88442a:0x225365,0,0,0,1.12+.44*Math.cos(i*2.3),.14,.16):
          box(fragments,[0xad5932,0xc37d42,0xe09955][i%3],0,0,0,.43+.16*Math.sin(i*2),.14,span.half*(1.18+.54*Math.cos(i*4.65)));
        m.castShadow=false;
        const side=rail?sign*span.half:0;
        chips.push({m,size:m.scale.clone(),x,y:y+(rail?1.04:0),z:z+side,
          vx:Math.sign(x-centre-3)*(.65+1.3*Math.cos(i*3.6)**2),
          vy:(rail?2.5:1.8)+3.52*Math.sin(5.17*i)**2,
          vz:sign*(.92+1.43*Math.sin(2.9*i)**2),spin:sign*(2.7+i%5)});
      }
    }
  }
  // A brief radial fan of bright chips at contact, rendered with depth.
  for(let i=0;i<13;i++){
    const m=part(sparks,new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:i%2?0xffc644:0xfff4bd}),0,0,0);
    m.castShadow=false;rays.push(m);
  }
  return (time,camera)=>{
    const cut=C.intro,broken=source.pieces[0].broken;
    deck.visible=!broken;
    const age=cut?cut.t-cut.hit:-1;
    fragments.visible=!!cut?.bridge&&age>=0&&age<1.25;
    if(fragments.visible){
      if(!chips.length)splinters();
      for(const p of chips){
        const t=age,m=p.m;
        m.position.set(p.x+p.vx*t,p.y+p.vy*t-10.4*t*t,p.z+p.vz*t);
        m.rotation.set(p.spin*t,t*p.vz*1.8,t*p.vx*2.5);
        const floor=Math.max(C.geom.groundAt(m.position.x,m.position.z),C.fill?C.river.surface:0);
        m.scale.copy(p.size).multiplyScalar((1-ease(t,.66,.5))*ease(m.position.y-floor,-.15,.65));
      }
    }
    sparks.visible=age>=0&&age<.32;
    if(sparks.visible){
      const r=cut.bridge?1.42:.79,u=age/.32;
      const point=cut.o.station.site.point(3,cut.bridge?8.4:3.2);
      sparks.position.set(point.x-O,cut.bridge?22.94:tidal.y+.48,point.z);
      sparks.rotation.y=cut.o.yaw;
      rays.forEach((m,i)=>{
        const a=2*Math.PI*i/rays.length,l=r*(.42+2.1*u)*(i%2?.8:1);
        m.position.set(Math.sin(a)*l,Math.cos(a)*l+.25,Math.sin(a*4)*l*.43);
        m.rotation.z=-a;m.scale.set(.11,.57,.11).multiplyScalar((1-u)*r);
      });
    }
    const b=tidal.station.boss,play=cut?.o===tidal;
    stage.visible=!!(tidal.station.active&&d.works.online&&(play||(!(C.intros&2)&&!b.released&&!b.hits))&&
      Math.hypot(camera.position.x-b.x,camera.position.z-b.z)<55);
    if(!stage.visible)return;
    const t=play?cut.t:0;
    // The world clock freezes for the shot. Let the extra continue
    // pacing for a beat, then ease it under the claw.
    const cycle=1.84*(time+t),pace=1-ease(t,.36,.78);
    const walk=Math.sin(cycle)*.81*pace;
    const press=ease(t,1.515,.11),sweep=ease(t,2.07,.39),fly=ease(t,2.32,.78);
    const x=3.06+walk+2.08*sweep+1.66*fly,z=3.2+.54*sweep+1.2*fly;
    const p=tidal.station.site.point(x,z);
    stage.position.set(p.x-O,C.geom.groundAt(p.x-O,p.z)+1.13*Math.sin(fly*Math.PI),p.z);
    stage.rotation.y=tidal.yaw;
    extra.scale.set(1+.32*press,1-.75*press,1+.23*press).multiplyScalar(1-ease(t,3,.36));
    extra.rotation.z=-fly*2*Math.PI;
    bot.travel=walk;bot.heading=.55+.99*Math.cos(cycle)*pace;
    animate(bot,time);
  };
}
