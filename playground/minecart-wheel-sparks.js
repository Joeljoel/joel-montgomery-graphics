import * as T from './vendor/three.module.min.js';
import {emberBatch,contactGlow} from './canyon-wheel-fx.js?v=embers1';
import {wagonWheel} from './minecart-geometry.js?v=0.1731.0-dev&crash=1&art=2&works=1&wheelSparks=1&hazards=1';

const capacity=768,gravity=29;
const seed=0x5fc178d3,railStart=-4;
const railMasks=new WeakMap();

// Use the same metre segments as the rail mesh. The lookup avoids allocating
// rail lists in the render loop and sees the abutments at the two axles separately.
function railMask(R){
  let mask=railMasks.get(R);
  if(!mask){
    mask=new Uint8Array(R.end-railStart);
    for(let s=railStart;s<R.end;s++)
      for(const lane of R.rails(s))mask[s-railStart]|=1<<lane;
    railMasks.set(R,mask);
  }
  return mask;
}

export function rideWheelSparks(root,R){
  const rails=railMask(R);
  const sparks=emberBatch(root,'Ride wheel sparks',capacity);
  const glow=contactGlow(root),rear=new T.Vector3(),steel=new T.Vector3();
  const pool=Array.from({length:capacity},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,
    birth:0,life:0,radius:0,heat:0,tail:0}));
  const contact=new T.Vector3(),velocity=new T.Vector3(),railRotation=new T.Quaternion();
  const railEuler=new T.Euler(0,0,0,'YXZ');

  let flashUntil=-1,flashSide=0,flashPower=0,grinding=0;
  let run,clock=-1,lastLand=0,boarded=false,faults=0,phase;
  let live=0,random=seed,scrapeAt=-1,leanSide=0,bankSide=0,wobbleSide=0,steer=0;
  function rand(){
    random^=random<<13;
    random^=random>>>17;
    random^=random<<5;
    return (random>>>0)/4294967296;
  }
  function reset(){
    run=phase=undefined;
    clock=scrapeAt=-1;
    lastLand=faults=live=leanSide=bankSide=wobbleSide=steer=0;
    boarded=false;
    random=seed;
    flashUntil=-1;grinding=0;
    glow.finish();
    sparks.finish();
  }

  function spray(r,wagon,rail,side,perWheel,power,history=0,lightOnly=false){
    if(!lightOnly){
      flashUntil=clock+.105;flashSide=side;flashPower=power;
    }
    const axialScale=Math.cos(rail.pitch),laneBit=1<<r.lane;
    railRotation.setFromEuler(railEuler.set(rail.pitch,rail.yaw,rail.bank,'YXZ'));
    rear.set(0,0,1).applyQuaternion(railRotation);
    for(let axle=-1;axle<=1;axle+=2){
      const z=axle*wagonWheel.axle;
      if(!(rails[Math.floor(r.s-z*axialScale)-railStart]&laneBit))continue;
      for(let wheel=-1;wheel<=1;wheel+=2){
        if(side&&wheel!==side)continue;
        // Wagon local +Z points toward the tail. The bottom of each tread
        // is at local y=0, with a small lift to clear the rail crown.
        // A tipped wheel bears on the outer shoulder of the rail head.
        contact.set(wheel*(side?R.contact:wagonWheel.side),.012,z).applyMatrix4(wagon);
        steel.set(wheel*wagonWheel.side,.013,z).applyQuaternion(railRotation).add(rail);
        const front=Math.floor(r.s-(z-.38)*axialScale)-railStart;
        const back=Math.floor(r.s-(z+1.43)*axialScale)-railStart;
        const continuous=rails[front]&rails[back]&laneBit;
        glow.patch(steel.x,steel.y,steel.z,wheel,power,railRotation,wagon,z,continuous);
        if(lightOnly)continue;
        for(let i=0;i<perWheel&&live<capacity;i++){
          const p=pool[live++];
          const a=rand(),b=rand(),c=rand();
          velocity.set(wheel*(1.4+9.6*a*a)*power,
            (1.9+8.8*b*b)*power,(4.3+c*12.4)*power)
            .applyQuaternion(railRotation);
          // Only bridge consecutive loaded frames on the same rail.
          const age=i===0?0:rand()*(history||.015);
          const distance=history?age*r.speed:0;
          const station=Math.floor(r.s-(z+distance)*axialScale);
          if(!(rails[station-railStart]&laneBit)){live--;continue}
          p.x=contact.x+rear.x*distance;
          p.y=contact.y+rear.y*distance;
          p.z=contact.z+rear.z*distance;
          p.vx=velocity.x;p.vy=velocity.y;p.vz=velocity.z;
          p.birth=clock-age;
          p.life=.066+.128*rand();
          p.radius=(.021+.028*rand()**2)*(.87+.13*power);
          p.heat=.66+.34*rand();
          p.tail=rand()<.44?.18+.26*rand():0;
        }
      }
    }
  }

  function draw(){
    for(let i=0;i<live;){
      const p=pool[i],age=clock-p.birth,u=age/p.life;
      if(u>=1){
        pool[i]=pool[--live];
        pool[live]=p;
        continue;
      }
      sparks.add(p.x,p.y,p.z,p.vx,p.vy,p.vz,age,p.life,p.radius,p.heat,p.tail,gravity);
      i++;
    }
    sparks.finish();
  }

  function update(r,wagon,rail,roll,slam){
    if(!r){reset();return}
    const retry=r.phase!=='fault'&&(phase==='fault'||r.faults!==faults);
    if(run!==r||r.elapsed<clock||retry)reset();
    if(r===run&&r.elapsed===clock)return;
    const dt=Math.min(.05,r.elapsed-clock);
    run=r;clock=r.elapsed;faults=r.faults;phase=r.phase;
    const arriving=r.board&&!r.faults&&!boarded&&r.elapsed>=r.board.contact;
    const landing=phase==='run'&&r.land>lastLand;
    const grounded=!r.air&&(phase==='run'||phase==='board');
    const loaded=-Math.sign(roll),tip=Math.abs(roll);
    const previous=grinding;
    grinding=0;
    let emitted=false;
    if(grounded&&(arriving||landing)){
      emitted=true;
      spray(r,wagon,rail,tip>=.055?loaded:0,landing?128:94,landing?1.1:1);
      scrapeAt=clock+.13;
      if(arriving)boarded=true;
    }
    if(grounded&&phase==='run'&&r.speed>=7){
      // Latch each load until it relaxes. A sustained bank or held input
      // gets a short scrape, with a fresh bite when the wagon starts to rock.
      const lean=Math.abs(r.lean)>(leanSide?.62:.81)?Math.sign(r.lean):0;
      const bank=Math.abs(rail.bank)>(bankSide?.15:.23)?Math.sign(rail.bank):0;
      const wobble=tip>(wobbleSide?.065:.12)?loaded:0;
      const reverse=steer&&r.steer===-steer&&Math.abs(r.lean)>.52;
      const recovery=slam>.055;
      if(clock>=scrapeAt&&(lean&&lean!==leanSide||bank&&bank!==bankSide||
         wobble&&wobble!==wobbleSide||reverse||recovery)){
        const side=tip>.017?loaded:bank||lean||steer;
        if(side){
          const power=(wobble||reverse||recovery)?.89:.72;
          spray(r,wagon,rail,side,78,power);
          emitted=true;
          scrapeAt=clock+.09;
        }
      }else if(!emitted&&tip>.2){
        // Two loaded wheels carry the whole car. Grind for as long as they do.
        const load=Math.min(1,tip/.5);
        const grains=Math.round((890+1020*load)*dt);
        spray(r,wagon,rail,loaded,grains,.69+.37*load,previous===loaded?dt:0);
        emitted=true;
      }
      if(tip>.2)grinding=loaded;
      leanSide=lean;bankSide=bank;wobbleSide=wobble;
    }
    if(grounded&&!emitted&&clock<flashUntil&&(!flashSide||flashSide===loaded)){
      const power=flashPower*(flashUntil-clock)/.105;
      spray(r,wagon,rail,tip>.055?loaded:flashSide,0,power,0,true);
    }
    glow.finish();
    steer=r.steer;
    lastLand=r.land;
    if(live)draw();
  }

  function dispose(){glow.dispose();sparks.dispose()}
  return {update,reset,dispose};
}
