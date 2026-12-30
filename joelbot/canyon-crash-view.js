import * as T from './vendor/three.module.min.js';
import {block,compose,orbit} from './canyon-crash-direction.js?v=2';
import {direct,positionActor,opponent} from './canyon-crash-pose.js?v=2';
import {brake,build} from './canyon-crash-set.js?v=1';

// Scope the cut to one render. Keep the chase camera and its crop intact.
// Only the playable room uses the shared camera for screenPoint / Use.
export function endingView(m,wagon,scene){
  const handle=brake(wagon),lens=new T.PerspectiveCamera();
  const fog=new T.Fog(0x151527,8,24),longFog=new T.Fog(0x24374e,69,139);
  let set;
  function prepare(s){
    if(s>globalThis.CanyonRail.end-170)set??=build(scene,m);
    if(set){set.root.visible=s>globalThis.CanyonRail.end-170;set.ledge.visible=false}
    handle(null);
  }
  function dispose(){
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
    if(!room)c.stream(Math.min(R.end,b.motion.s));
    c.place(scene);
    set??=build(scene,m);set.root.visible=true;
    const cam=b?lens:camera;
    const plan=b?compose(m,b,s.cameraDistance,fov):orbit(m,s,fov);
    cam.aspect=camera.aspect;cam.position.copy(plan.eye);cam.lookAt(plan.aim);
    cam.fov=plan.fov;cam.far=150;cam.near=camera.near;
    if(cam.view?.enabled)cam.clearViewOffset();
    cam.updateProjectionMatrix();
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
      scene.fog=room?fog:longFog;
      sky.intensity=room?.69:1.66;light.intensity=room?.89:2.1;
      rim.intensity=room?11:22;
      rim.position.copy(room?b?.actor.feet??player:b.body).add(new T.Vector3(1.26,2.83,0));
      disc.visible=room;
      const feet=b?.actor.feet??player;
      disc.position.set(feet.x,m.spawn.y+.019,feet.z);
      sweep.visible=enemy.root.visible=false;
      if(!room){
        const w=b.body;
        wagon.position.copy(w);wagon.rotation.set(w.pitch,w.yaw,w.bank,'YXZ');
        wagon.updateMatrixWorld(true);
        handle(b);opponent(enemy,b,q);
      }
      set.update(b,cam,s.time);
      const p=b?{...player,...b.actor.feet,face:b.actor.yaw,vx:0,vy:0,vz:0}:player;
      const state={...s,overheadWater:''};
      if(b)Object.assign(state,{resetId:q,shotBase:true,mineControl:true,rareAllowed:null,attack:0,extraTurns:0,corkscrew:false,
        approach:null,npcLean:0,crouch:false,airborne:false,rideLean:0,protection:0,mineGrip:0,
        minePose(r){
          rig=r;
          for(const o of [r.pivot,r.body,r.head,...r.eyes,...r.limbs.flatMap(l=>[l.arm,l.elbow,l.leg,l.knee,l.ankle])])remember(o);
          direct(r,b);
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
      if(b)positionActor(model,wagon,rig,b,enemy);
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
  return {draw,prepare,dispose};
}
