import * as T from './vendor/three.module.min.js';
import {wagonWheel} from './minecart-geometry.js?v=0.1620.0-dev&crash=1&art=2&works=1&wheelSparks=1&hazards=1';

const capacity=80,gravity=29;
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
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({toneMapped:false}),capacity);
  mesh.name='Ride wheel sparks';
  mesh.frustumCulled=false;
  mesh.count=0;
  mesh.visible=false;
  mesh.setColorAt(0,new T.Color());
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.instanceColor.setUsage(T.DynamicDrawUsage);
  root.add(mesh);

  // Match the unlit steel streaks and flame colors of the terminal brake.
  const hot=[0xfff9df,0xffad31,0xff7815,0xfff8a1].map(hex=>new T.Color(hex));
  const ember=new T.Color(0xff6811),cool=new T.Color(0xff4608),color=new T.Color();
  const pool=Array.from({length:capacity},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,
    birth:0,life:0,width:0,length:0,heat:0,ember:false}));
  const streak=new T.Object3D(),axis=new T.Vector3(0,0,1),dir=new T.Vector3();
  const contact=new T.Vector3(),velocity=new T.Vector3(),railRotation=new T.Quaternion();
  const railEuler=new T.Euler(0,0,0,'YXZ');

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
    mesh.count=0;
    mesh.visible=false;
  }

  function spray(r,wagon,rail,side,perWheel,power){
    const axialScale=Math.cos(rail.pitch),laneBit=1<<r.lane;
    railRotation.setFromEuler(railEuler.set(rail.pitch,rail.yaw,rail.bank,'YXZ'));
    for(let axle=-1;axle<=1;axle+=2){
      const z=axle*wagonWheel.axle;
      if(!(rails[Math.floor(r.s-z*axialScale)-railStart]&laneBit))continue;
      for(let wheel=-1;wheel<=1;wheel+=2){
        if(side&&wheel!==side)continue;
        // Wagon local +Z points toward the tail. The bottom of each tread
        // is at local y=0, with a small lift to clear the rail crown.
        // A tipped wheel bears on the outer shoulder of the rail head.
        contact.set(wheel*(side?R.contact:wagonWheel.side),.012,z).applyMatrix4(wagon);
        for(let i=0;i<perWheel&&live<capacity;i++){
          const p=pool[live++],small=i%4===3;
          const a=rand(),b=rand(),c=rand();
          velocity.set(wheel*(.8+a*3.3)*power,
            (1.65+b*3.3)*power,(2.4+c*4.7)*power)
            .applyQuaternion(railRotation);
          p.x=contact.x;p.y=contact.y;p.z=contact.z;
          p.vx=velocity.x;p.vy=velocity.y;p.vz=velocity.z;
          p.birth=clock;
          p.life=small?.15+c*.16:.08+b*.105;
          p.width=(small?.009+a*.007:.012+a*.012)*power;
          p.length=(small?.038+c*.068:.14+c*.28)*power;
          p.heat=i%hot.length;p.ember=small;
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
      const fade=1-u*u,width=p.width*fade,length=p.length*fade;
      dir.set(p.vx,p.vy-gravity*age,p.vz).normalize();
      streak.position.set(p.x+p.vx*age,p.y+(p.vy-.5*gravity*age)*age,p.z+p.vz*age)
        .addScaledVector(dir,.5*length);
      streak.quaternion.setFromUnitVectors(axis,dir);
      streak.scale.set(width,width,length);
      streak.updateMatrix();
      mesh.setMatrixAt(i,streak.matrix);
      color.copy(p.ember?ember:hot[p.heat]).lerp(cool,u*u).multiplyScalar(fade);
      mesh.setColorAt(i++,color);
    }
    mesh.count=live;
    mesh.visible=live>0;
    if(live)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  }

  function update(r,wagon,rail,roll,slam){
    if(!r){reset();return}
    const retry=r.phase!=='fault'&&(phase==='fault'||r.faults!==faults);
    if(run!==r||r.elapsed<clock||retry)reset();
    if(r===run&&r.elapsed===clock)return;
    run=r;clock=r.elapsed;faults=r.faults;phase=r.phase;
    const arriving=r.board&&!r.faults&&!boarded&&(r.board.landed||phase==='run');
    const landing=phase==='run'&&r.land>lastLand;
    const grounded=!r.air&&(phase==='run'||phase==='board');
    const loaded=-Math.sign(roll),tip=Math.abs(roll);
    if(grounded&&(arriving||landing)){
      spray(r,wagon,rail,tip>=.055?loaded:0,landing?12:10,landing?1.1:1);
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
          spray(r,wagon,rail,side,5,power);
          scrapeAt=clock+.09;
        }
      }else if(clock>=scrapeAt&&tip>.2){
        // Two loaded wheels carry the whole car. Grind for as long as they do.
        spray(r,wagon,rail,loaded,2,.5+.5*Math.min(1,tip/.5));
        scrapeAt=clock+.042;
      }
      leanSide=lean;bankSide=bank;wobbleSide=wobble;
    }
    steer=r.steer;
    lastLand=r.land;
    if(live)draw();
  }

  function dispose(){
    mesh.removeFromParent();
    mesh.dispose();
    mesh.material.dispose();
    mesh.geometry.dispose();
  }
  return {update,reset,dispose};
}
