import * as T from './vendor/three.module.min.js';
import {intercept,block,compose,orbit} from './canyon-crash-direction.js?v=terminal8';
import {direct,positionActor,opponent} from './canyon-crash-pose.js?v=terminal8';
import {brake,build} from './canyon-crash-set.js?v=terminal8';

// The tub is a baked mesh. Make a private index for the one lens
// outside the front boards. Keep the floor, sidewalls and both rails.
function openFront(source){
  const geo=source.clone(),p=geo.attributes.position,idx=geo.index.array,keep=[];
  const ends=new Set(),front=[];
  for(let i=0;i<idx.length;i+=3){
    const tri=[idx[i],idx[i+1],idx[i+2]];
    if(!tri.every(j=>p.getZ(j)<-.78&&p.getY(j)>.43)){
      keep.push(...tri);
      continue;
    }
    const x=tri.map(j=>p.getX(j)),lo=Math.min(...x),hi=Math.max(...x);
    // Identify the transverse boards and rim by their full width.
    if(hi-lo>.9){ends.add(lo);ends.add(hi)}
    else front.push({tri,lo,hi});
  }
  for(const {tri,lo,hi} of front){
    if(lo===hi&&ends.has(lo))continue;
    if(lo>-.6&&hi<.6)continue; // faceplate, studs and upright straps
    keep.push(...tri);
  }
  // Continue the inner faces past the lens, including their top lip.
  // The running gear stays at its real wheelbase.
  for(let j=0;j<p.count;j++){
    const y=p.getY(j),z=p.getZ(j),x=Math.abs(p.getX(j));
    // Overlap the courses like siding. A grazing ray can otherwise
    // see daylight in the 10 mm seams as the body rolls.
    const course=Math.round((y-.605)/.18);
    if(x>.54&&course>=0&&course<=2&&Math.abs(y-.605-course*.18)<1e-5)p.setY(j,y+.012);
    const plank=Math.round((-z-.85)/.0325);
    if((plank>=0&&plank<=3&&Math.abs(z+.85+.0325*plank)<1e-5&&y>.43&&x>.54)||
       (Math.abs(z+1.03)<1e-5&&y>1.12)||(Math.abs(z+.975)<1e-5&&y<.43))
      p.setZ(j,z-.73);
  }
  geo.setIndex(keep);
  geo.computeBoundingBox();geo.computeBoundingSphere();
  return geo;
}

// Scope the cut to one render. Keep the chase camera and its crop intact.
// Only the playable room uses the shared camera for screenPoint / Use.
export function endingView(m,wagon,scene){
  const handle=brake(wagon),lens=new T.PerspectiveCamera();
  const fog=new T.Fog(0x151527,8,24),longFog=new T.Fog(0x24374e,69,139);
  const chase=new T.PerspectiveCamera(),target=new T.Vector3();
  let cutaway,set,owner,anchor,first,poseStart,lastS;
  const joints=r=>[r.pivot,r.body,r.head,...r.eyes,...r.limbs.flatMap(l=>[l.arm,l.elbow,l.leg,l.knee,l.ankle])];
  function approach(c,camera,aim,r){
    const t=globalThis.CanyonCrash.approach(c.R,r.s);
    const b={t:Math.max(-.5,t),over:0,raider:intercept(c.R,m,t)};
    set.update(b,camera,0);
    opponent(c.enemy,b,r);
    owner=r;anchor=null;lastS=r.s;
    chase.copy(camera,false);target.copy(aim);
    return rig=>{
      poseStart??=joints(rig).map(()=>new T.Object3D());
      joints(rig).forEach((o,i)=>{
        const a=poseStart[i];
        a.position.copy(o.position);a.quaternion.copy(o.quaternion);a.scale.copy(o.scale);
      });
    };
  }
  function push(cam,plan,b,q){
    if(owner!==m.run||b.t>=.82)return 1;
    if(anchor!==q){
      anchor=q;
      first={time:b.t,track:new T.Vector3().copy(b.track)};
    }
    // Match even when several physics ticks ran between draws. Advect
    // both endpoints by surveyed travel, then close the trailing offset.
    const k=globalThis.CanyonCrash.ease(first.time,.82,b.t);
    if(!k){cam.copy(chase,false);return 0}
    const delta=new T.Vector3().copy(b.track).sub(first.track);
    const eye=chase.position.clone().add(delta);
    const aim=target.clone().add(delta);
    // Blend equal-length sight lines so the long chase target does not
    // delay the tilt. Retain any residual gameplay roll until it eases out.
    cam.position.lerp(eye,1-k);
    const start=aim.sub(eye).normalize(),end=plan.aim.clone().sub(plan.eye).normalize();
    cam.lookAt(eye.copy(cam.position).add(start));
    const roll=cam.quaternion.clone().invert().multiply(chase.quaternion);
    cam.lookAt(eye.copy(cam.position).add(start.lerp(end,k)));
    cam.quaternion.multiply(roll.slerp(new T.Quaternion(),k));
    cam.fov=globalThis.CanyonCrash.mix(chase.fov,plan.fov,k);
    cam.zoom=globalThis.CanyonCrash.mix(chase.zoom,1,k);
    cam.updateProjectionMatrix();
    return k;
  }
  function prepare(s){
    if(s>globalThis.CanyonRail.approach-70)set??=build(scene,m);
    if(set){set.root.visible=s>globalThis.CanyonRail.approach-70;set.ledge.visible=false}
    handle(null);
  }
  function dispose(){
    handle.dispose();cutaway?.dispose();
    set?.dispose();
    const release=o=>{
      if(o.isInstancedMesh)o.dispose();
      o.material?.dispose();
    };
    set?.root.traverse(release);set?.ledge.traverse(release);
    for(const g of handle.nodes)g.traverse(release);
  }
  function draw(c,renderer,camera,model,pose,smooth,player,s,fov){
    const {R,train,disc,rim,sky,light,sweep,enemy}=c,q=m.run?.crash;
    const b=q?block(R,m,q,q.t):null,room=!b||b.after;
    const pov=b?.shot.name==='barrier';
    // Bias the existing eight-sector window forward during the long
    // sightline. Still retain the sector under the wheels and one behind.
    if(!room)c.stream(Math.min(R.end,b.motion.s+(pov?96:0)));
    c.place(scene);
    set??=build(scene,m);set.root.visible=true;
    const cam=b?lens:camera;
    const plan=b?compose(m,b,s.cameraDistance,fov):orbit(m,s,fov);
    // Preserve horizontal room for the recoil and pass on narrow displays.
    const width=b?({platform:1.2,intercept:.92,tussle:1.42,throw:1.5,alarm:1.15,
      brake:1.26,retry:1.74,strain:1.48,reaction:1.25,escape:1.2,closing:1,barrier:1}[b.shot.name]||0):0;
    if(camera.aspect<width){
      const half=Math.tan(plan.fov*Math.PI/360);
      plan.fov=Math.atan(half*width/camera.aspect)*360/Math.PI;
    }
    cam.aspect=camera.aspect;cam.position.copy(plan.eye);cam.lookAt(plan.aim);
    if(b)cam.zoom=1;
    cam.fov=plan.fov;cam.far=pov?330:150;cam.near=b&&(b.shot.name==='strain'||b.shot.name==='retry')?.021:camera.near;
    if(cam.view?.enabled)cam.clearViewOffset();
    cam.updateProjectionMatrix();
    const blend=b?push(cam,plan,b,q):1;
    c.grade?.(c,blend<1?lastS:null,1-blend);
    const old={fog:scene.fog,sky:sky.intensity,light:light.intensity,train:train.visible};
    const parent=model.parent,index=parent.children.indexOf(model);
    const undo=[];
    function remember(o){
      const p=o.position.clone(),r=o.rotation.clone(),k=o.scale.clone(),visible=o.visible;
      undo.push(()=>{o.position.copy(p);o.rotation.copy(r);o.scale.copy(k);o.visible=visible});
    }
    let rig;
    try{
      train.visible=!room;
      if(!room){
        longFog.color.setHex(0x24374e);
        longFog.near=69;longFog.far=139;
        // The sightline to the wall opens well before the first pull.
        if(pov){longFog.near=130;longFog.far=580}
        if(blend<1){
          longFog.color.copy(old.fog.color);
          longFog.near=old.fog.near+30*blend;longFog.far=old.fog.far+13*blend;
        }
      }
      scene.fog=room?fog:longFog;
      sky.intensity=room?.69:blend<1?old.sky:1.66;light.intensity=room?.89:blend<1?old.light:2.1;
      rim.intensity=room?11:24-2*blend;
      rim.position.copy(room?b?.actor.feet??player:b.body).add(new T.Vector3(1.32-.06*blend,2.65+.18*blend,0));
      if(pov){
        // Borrow the hidden rider's warm key for the pool beneath
        // the terminal lamps. The next cut resets both values above.
        rim.position.copy(m.room.at(-.7,3.52,3.05));
        rim.intensity=42;
      }
      disc.visible=room;
      const feet=b?.actor.feet??player;
      disc.position.set(feet.x,m.spawn.y+.019,feet.z);
      sweep.visible=enemy.root.visible=false;
      if(!room){
        const w=b.body;
        wagon.position.copy(w);wagon.rotation.set(w.pitch,w.yaw,w.bank,'YXZ');
        wagon.updateMatrixWorld(true);
        handle(b);opponent(enemy,b,m.run);
      }
      set.update(b,cam,s.time);
      const p=b?{...player,...b.actor.feet,face:b.actor.yaw,vx:0,vy:0,vz:0}:player;
      const state={...s,overheadWater:''};
      if(b)Object.assign(state,{resetId:q,shotBase:true,mineControl:true,rareAllowed:null,attack:0,extraTurns:0,corkscrew:false,
        approach:null,npcLean:0,crouch:false,airborne:false,rideLean:0,protection:0,mineGrip:0,
        minePose(r){
          rig=r;
          const nodes=joints(r);
          for(const o of nodes)remember(o);
          direct(r,b);
          if(blend<1&&poseStart&&b.t<.24){
            const weight=1-globalThis.CanyonCrash.ease(first.time,.24,b.t);
            nodes.forEach((o,i)=>{
              const a=poseStart[i];
              o.position.lerp(a.position,weight);if(!/Arm$/.test(o.name))o.scale.lerp(a.scale,weight);
              o.quaternion.slerp(a.quaternion,weight);
            });
          }
        }});
      if(b){
        remember(model);
        // Snapshot the bound GLB before the normal solver copies across.
        // The procedural fallback joints are covered by minePose above.
        const wrist=model.getObjectByName('LeftWrist');
        if(wrist){
          const flip=wrist.parent.parent.parent.parent;
          flip.traverse(node=>{
            if(node.userData.name||node===flip)remember(node);
          });
        }
      }
      pose(p,state,smooth);
      if(!b)remember(model);
      scene.add(model);model.visible=true;
      if(b)positionActor(model,wagon,rig,b);
      if(b?.shot.name==='strain'){
        const shell=wagon.children[0],original=shell.geometry;
        cutaway??=openFront(original);
        undo.push(()=>{shell.geometry=original});
        shell.geometry=cutaway;
      }
      if(pov){
        // Only the camera sees through the cab. Continue solving the
        // complete pose and suspension, including on the two cut frames.
        const visible=wagon.visible;
        undo.push(()=>{wagon.visible=visible});
        wagon.visible=model.visible=false;
      }
      renderer.render(scene,cam);
    }finally{
      for(const reset of undo.reverse())reset();
      if(model.parent!==parent){
        parent.add(model);parent.children.splice(index,0,parent.children.pop());
      }
      if(b)model.updateMatrixWorld(true);
      train.visible=old.train;scene.fog=old.fog;sky.intensity=old.sky;light.intensity=old.light;
    }
    return true;
  }
  return {approach,draw,prepare,dispose};
}
