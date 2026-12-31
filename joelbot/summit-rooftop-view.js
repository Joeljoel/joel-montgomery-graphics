// Private Warden stage. No clocks, hit tests, audio or gameplay writes here.
import * as T from './vendor/three.module.min.js';
import {box,bake} from './models.js?v=0.1618.0-dev';

// Palm dispatch uses a 4 m bay: eight linked .331 m vanes, amber latch,
// ivory hood face and recessed red stop lamp. Keep those datums and the
// PalmShutter paint slots, with lighter geometry for the long perimeter.
const navy=0x0e3654,blue=0x0a809e,steel=0x96b7c7,ivory=0xfff1cb,amber=0xffaf1e,rubber=0x092031;
const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>(t=clamp(t),t*t*(3-2*t));
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
// Sample once per object from the same simulation clock. No integrated
// offsets to accumulate on pause, checkpoint restore or dropped frames.
export function roomImpulse(w,group,baseY=0,camera=null){
  const r=w.rooftop,c=w.cinematic;
  const blast=c.active&&c.exploded;
  const t=blast?c.t-c.blastAt:w.clock-r.impact;
  const k=!reduced?.matches&&t>=0&&t<.48?
    (blast?1:r.strength)*Math.exp(-6.8*t)*(1-ease((t-.31)/.17)):0;
  const thump=k?Math.sin(43*t)*k:0,twist=k?Math.sin(29*t)*k:0;
  if(group)group.position.set(.079*twist,baseY+.016*thump,.052*thump);
  if(camera&&k){
    camera.rotateX(-.026*thump);
    camera.rotateZ(.013*twist);
    camera.rotateY(.009*twist);
  }
}
export function summitRooftopView(root,w){
  const r=w.rooftop,{panels,head}=r,O=w.d.origin,Y=w.boss.y;
  const stage=new T.Group();stage.position.y=Y;stage.name='Summit • dispatch shutters';root.add(stage);
  const batches=[],pitch=.331,links=23;
  function batch(label,n,detail){
    const g=new T.Group();detail(g);
    const m=bake(g),a=new T.InstancedMesh(m.geometry,m.material,n*panels.length);
    a.name=label;a.count=0;a.instanceMatrix.setUsage(T.DynamicDrawUsage);a.receiveShadow=true;
    a.boundingSphere=new T.Sphere(new T.Vector3(w.boss.x,3,w.boss.z+9),29);
    stage.add(a);batches.push(a);return a;
  }
  const guides=batch('Powder coated guide rails',1,g=>{
    for(const k of [-1,1]){
      const x=k*1.9;
      box(g,navy,x,1.85,.075,.155,3.7,.30);
      box(g,steel,x,1.81,-.085,.085,3.44,.045);
      box(g,amber,x,3.26,-.12,.145,.47,.05);
      box(g,amber,x,.32,-.12,.145,.32,.05);
    }
  });
  const hood=batch('Dispatch drum',1,g=>{
    box(g,rubber,0,-.28,0,3.76,.165,.4);
    box(g,navy,0,0,0,3.81,.65,.37);
    box(g,blue,0,.315,0,3.78,.095,.44);
    for(const k of [-1,1]){
      box(g,ivory,0,.05,k*.19,3.58,.39,.04);
      box(g,blue,0,.05,k*.22,3.44,.28,.035);
      box(g,steel,0,-.21,k*.196,3.54,.05,.04);
      for(const s of [-1,1])for(let i=0;i<3;i++)
        box(g,ivory,s*(1.5-.23*i),.05,k*.249,.105,.255,.024).rotation.z=s*.48;
    }
    box(g,rubber,0,-.24,0,1.09,.17,.45);
    box(g,0xff4527,0,-.24,0,.96,.111,.475);
  });
  const vane=batch('Linked pool blue vanes',links+3,g=>{
    box(g,blue,0,0,0,3.76,.326,.106);
    box(g,navy,0,-.119,0,3.76,.065,.147);
    box(g,steel,0,.112,0,3.73,.047,.14);
    box(g,ivory,0,.039,0,3.64,.032,.169);
  });
  const latch=batch('Rubber shoes and amber latch',2,g=>{
    box(g,rubber,0,-.065,0,3.8,.24,.25);
    box(g,amber,0,.043,0,3.79,.26,.28);
    box(g,navy,0,.058,0,.52,.39,.314);
    box(g,ivory,0,.058,0,.36,.26,.343);
    for(const k of [-1,1])for(let j=0;j<3;j++)
      box(g,navy,k*(1.55-.29*j),.05,0,.13,.25,.291).rotation.z=k*.45;
  });
  const pins=batch('Sheared pins',6,g=>{
    box(g,steel,0,0,0,.067,.075,.19);box(g,amber,0,0,-.075,.12,.12,.07);
  });
  const [west,east,north,south]=w.d.summitLayout.combatDeck;
  const walls={west:1,exit:1,north:2,east:4,south:8,entry:8};
  let hidden=0;
  function cutaway(eye,p,follow){
    if(!follow||!r.arrived||p.y<Y-1.3)return 0; // high follow orbits still need the camera-side shutter cut away
    const x=eye.x-O,z=eye.z,dx=eye.x-p.x,dz=z-p.z;
    // Pre-empt the near plane on the way out. Restore farther inside,
    // with both sides suppressed through a corner.
    // A rail-side strafe can put both the lens and player on the same
    // parallel line. Keep that side clear until the lens swings inboard.
    const out=(bit,gap,dir)=>gap<(hidden&bit?1.48:.84)&&dir>-(hidden&bit?.76:.37)?bit:0;
    return out(1,x-west,-dx)|out(2,z-north,-dz)|
      out(4,east-x,dx)|out(8,south-z,dz);
  }
  // Build in panel coordinates. +Z points out over the edge. The guides
  // kick out from the bottom hinge, then the torn vanes tumble independently.
  const basis=new T.Matrix4(),joint=new T.Matrix4(),local=new T.Matrix4(),mx=new T.Matrix4();
  const v=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),rot=new T.Euler();
  function pose(m,x,y,z,pitch,yaw,roll,sx,sy,sz){
    return m.compose(v.set(x,y,z),q.setFromEuler(rot.set(pitch,yaw,roll,'YXZ')),s.set(sx,sy,sz));
  }
  function put(a,parent,x,y,z,sx=1,sy=1,sz=1,pitch=0,yaw=0,roll=0){
    a.setMatrixAt(a.count++,mx.multiplyMatrices(parent,pose(local,x,y,z,pitch,yaw,roll,sx,sy,sz)));
  }
  function draw(p){
    if(p.side==='entry'&&r.ruptured())return;
    const {id,x,z,yaw,span,bottom}=p,t=w.clock-p.fallAt,k=span/4;
    basis.makeRotationY(yaw).setPosition(x,0,z);
    // A broken entrance keeps three bent bottom links over the top
    // stair. The other sections leave the park's existing edge rail.
    if(p.side==='entry'&&t>=.12){
      for(let j=0;j<3;j++)put(vane,basis,0,.18+j*pitch,-.03,k,1,1,.07*(j-1));
      put(latch,basis,0,.95,-.02,k,.74,1);
    }
    if(t>=r.fallDuration)return;
    const tail=w.clock-r.shock;
    const kick=!reduced?.matches&&tail<.5?r.force*Math.exp(-7*tail)*Math.sin(49*tail+id)*.014:0;
    const loose=!reduced?.matches&&t>-.095&&t<.18?.031*Math.sin(t*63):0;
    const dir=id%2?1:-1,deck=walls[p.side]===1;
    const fall=clamp(t/.56),free=Math.max(0,t-.29),scatter=free*free;
    // The blast throws the shoes out past the fixed fence and parts
    // the leaves along the rail. Keep the south cap clear for the palm.
    const open=p.split*w.mouth.open,skid=deck?1-(1-fall)**2:0;
    const fold=1-ease((t-.83)/.4),lean=deck?1.56*skid:1.77*fall*fall;
    pose(joint,open*2.85,deck?.22*skid+.34*Math.sin(fall*Math.PI):-10.5*scatter,
      deck?1.46*skid:1.95*free,lean+loose+kick,deck?.16*open:dir*.29*fall,kick*.4,
      k*fold,fold*(deck?1-.6*ease(fall):1),fold);
    joint.premultiply(basis);
    put(hood,joint,0,head-.16+(!deck?scatter:0),0);
    if(bottom>=head-.46)return;
    put(guides,joint,0,bottom,0,1,(head-bottom)/3.7,1);
    put(latch,joint,0,bottom+.185,0);
    for(let j=0;j<links;j++){
      const h=bottom+.522+j*pitch;
      if(h>head-.26)break;
      const spin=deck?0:free*(j%2?1:-1),drift=spin*.63;
      put(vane,joint,drift,h+Math.abs(drift)*j*.08,.016+spin*.22,1,1,1,spin*(1+j*.27),spin*.31,spin*.19);
    }
    if(t>0&&t<.84)for(let j=0;j<6;j++){
      const a=(id*3+j)*2.4,k=j%2?1:-1;
      const of=k*(span*.42+.53*Math.sin(a)*t)+(k===-p.split?p.split*3.58*t:0);
      const y=(j<3?head-.36:1.2)+(1.2+2*Math.cos(a))*t-11*t*t;
      if(y>0)put(pins,basis,of,y,.14+t*(1.1+Math.sin(a)),1,1,1,a+14*t,a+6*t,8*t);
    }
  }
  let lastEpoch=-1,lastTick=-Infinity,lastBurst=false;
  return (eye,player,follow)=>{
    roomImpulse(w,stage,Y);
    if(lastEpoch!==r.epoch)hidden=0;
    const cut=cutaway(eye,player,follow);
    const burst=r.ruptured();
    if(lastEpoch===r.epoch&&hidden===cut&&lastBurst===burst&&
       (lastTick===w.clock||lastTick>=r.movingUntil))return cut;
    lastBurst=burst;
    lastEpoch=r.epoch;hidden=cut;lastTick=w.clock;
    for(const a of batches)a.count=0;
    for(const p of panels)if(!(walls[p.side]&cut))draw(p);
    for(const a of batches){a.visible=!!a.count;if(a.visible)a.instanceMatrix.needsUpdate=true}
    return cut;
  };
}
