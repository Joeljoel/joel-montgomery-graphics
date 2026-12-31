import * as T from './vendor/three.module.min.js';
import {group,part,ball,box,rod,bake} from './models.js?v=0.1579.0-dev';
import {targetPose} from './canyon-gallery-view.js?v=0.1609.0-dev';
import {createCanyonCowboyProps} from './canyon-cowboy-props.js';

// Follow the picture's right-hand draw, palm bounce and return to the hip.
// Solve these on the existing rig before playerArt copies the joints.
export function posePopStar(rig,arm,v,smooth){
  const reach=v.source?smooth(v.held/.1):smooth(v.toy.kick*1.55);
  if(!reach)return;
  const snap=Math.sin(Math.PI*Math.min(1,(1-v.toy.kick)*3.6));
  function turn(joint,x,y,z){
    const r=joint.rotation;
    r.set(r.x+(x-r.x)*reach,r.y+(y-r.y)*reach,r.z+(z-r.z)*reach);
  }
  turn(arm.arm,-1.21-.22*snap,-.15,-.56);
  turn(arm.elbow,-.44-.09*snap,0,0);
  rig.body.rotation.y+=reach*.16;
  rig.body.rotation.z-=reach*(.08+.035*snap);
  rig.head.rotation.y-=reach*.13;
}

// The same cherry bell, cyan stem, gold bead and twelve-chip contact pop
// as the souvenir sequence. The flight and lodged pools share the cup mesh.
function effects(scene,lodgeCapacity){
  const cup=new T.Group(),pop=new T.Group(),mark=new T.Group();
  rod(cup,0xff2442,0,0,0,.153,.082,.04).rotation.x=Math.PI/2;
  part(cup,new T.TorusGeometry(.139,.022,8,24),0xff3d54,0,0,.047);
  rod(cup,0x00dfe9,0,0,-.155,.039,.245).rotation.x=Math.PI/2;
  ball(cup,0xffd532,0,0,-.285,.059);bake(cup);
  for(let j=0;j<12;j++){
    const a=Math.PI*j/6;
    box(pop,[0xffd12b,0xfff3bc,0x24edf5][j%3],.47*Math.sin(a),.47*Math.cos(a),0,.055,.22,.05).rotation.z=-a;
  }
  bake(pop);
  // A small enamel badge hung above each selected bot, depth tested.
  const path=new T.Shape();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,r=i%2?.058:.122;
    path[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);
  }
  const stamp=(geometry,color,z,parent=mark)=>parent.add(new T.Mesh(geometry,
    new T.MeshBasicMaterial({color,toneMapped:false})).translateZ(z));
  stamp(new T.CircleGeometry(.185,24),0x103564,0);
  stamp(new T.RingGeometry(.135,.165,24),0x56fcfb,.006);
  stamp(new T.ShapeGeometry(path),0xffdc46,.012);
  // A barred shield instead of the star and full lock ring. Keep the
  // silhouette and white bar readable even without the colour contrast.
  const guard=new T.Group(),shield=new T.Shape();
  shield.moveTo(0,.22);shield.lineTo(.2,.16);shield.lineTo(.18,-.04);
  shield.quadraticCurveTo(.16,-.16,0,-.245);
  shield.quadraticCurveTo(-.16,-.16,-.18,-.04);
  shield.lineTo(-.2,.16);shield.closePath();
  const plate=new T.ShapeGeometry(shield);
  stamp(plate,0x371738,0,guard);
  stamp(plate.clone().scale(.86,.86,1),0xffbc41,.006,guard);
  stamp(plate.clone().scale(.68,.68,1),0xa71c36,.012,guard);
  stamp(new T.PlaneGeometry(.2,.063),0xffffff,.018,guard);
  const pool=group(scene);pool.name='Pop Star effects';
  const slots=Array.from({length:6},()=>{
    const slot={cup:cup.clone(),pop:pop.clone(),mark:mark.clone(),guard:guard.clone()};
    pool.add(slot.cup,slot.pop,slot.mark,slot.guard);
    return slot;
  });
  const stuck=group(scene);stuck.name='Pop Star lodged cups';
  const lodged=Array.from({length:lodgeCapacity},()=>{
    const mesh=cup.clone();stuck.add(mesh);return mesh;
  });
  return {pool,slots,stuck,lodged};
}

export function popStarView(scene){
  const forward=new T.Vector3(0,0,1),direction=new T.Vector3(),tip=new T.Vector3(),rotation=new T.Quaternion();
  const up=new T.Vector3(0,1,0),hinge=new T.Euler(0,0,0,'YXZ');
  let fx,toy,wrist,hand;
  function drawLodged(m,mesh){
    mesh.visible=!!m.until;
    if(!mesh.visible)return;
    const e=m.target;
    if(e?.booth){
      // Use the plate's authored front and the same hinge pose as the booth.
      // This contact stays on the prop as it falls, hops or spins.
      const {site:{yaw},FALL,RAISE}=e.booth;
      const q=targetPose(e.id,e.dead,e.age,FALL,RAISE);
      hinge.set(q.x,q.y,q.z);
      mesh.position.set(m.ox,m.oy,m.oz).applyAxisAngle(up,-yaw);
      mesh.position.z=e.bulb[2];
      mesh.position.applyEuler(hinge).applyAxisAngle(up,yaw);
      mesh.position.x+=e.x;mesh.position.y+=m.pivotY+q.dy;mesh.position.z+=e.z;
      direction.set(0,0,-1).applyEuler(hinge).applyAxisAngle(up,yaw);
    }else{
      mesh.position.set(m.x,m.y,m.z);
      direction.set(m.dx,m.dy,m.dz);
    }
    // Local +Z faces into the surface. Put the outer rim just outside it.
    mesh.position.addScaledVector(direction,-.075*m.scale);
    mesh.quaternion.setFromUnitVectors(forward,direction);
    mesh.scale.setScalar(m.scale);
  }
  return (rig,p,s,camera)=>{
    const v=s.pulse,t=v?.toy;
    if(fx)fx.pool.visible=fx.stuck.visible=false;
    if(toy)toy.visible=false;
    if(!t||!s.health||s.free||s.fitAmount||s.canyonCut||s.finale)return;
    if(t.lodged.some(m=>m.until)){
      fx??=effects(scene,t.lodged.length);fx.stuck.visible=true;
      for(let i=0;i<fx.lodged.length;i++)drawLodged(t.lodged[i],fx.lodged[i]);
    }
    if((!v.source&&!t.active)||s.attack)return;
    fx??=effects(scene,t.lodged.length);fx.pool.visible=true;
    if(!toy){
      const asset=rig.root.getObjectByName('Joelbot asset');
      if(asset){
        toy=createCanyonCowboyProps(T).attachJoelbot(asset,'lagoon');
        wrist=toy.parent;
        hand=['Thumb','FingerFront','FingerBack'].map(n=>asset.getObjectByName('Right'+n));
      }
    }
    tip.set(p.x-.46*Math.cos(p.face),p.y+.86,p.z+.46*Math.sin(p.face));
    if(toy&&(v.source||t.kick)){
      const weight=v.source?Math.min(1,.35+v.held*8):Math.min(1,t.kick*2);
      toy.visible=true;toy.scale.setScalar(weight);
      wrist.rotation.y*=1-weight;
      for(const [i,joint] of hand.entries())joint.rotation.z+=((i?.22:-.22)-joint.rotation.z)*weight;
      // Aim from the moving glove in world space. Leave the wrist bind
      // transform intact for the next animation or picture frame.
      const e=t.aimAt;
      wrist.getWorldQuaternion(rotation).invert();
      if(e)direction.copy(e).sub(wrist.getWorldPosition(tip)).normalize();
      else direction.set(Math.sin(p.face),0,Math.cos(p.face));
      const yaw=Math.atan2(direction.x,direction.z);
      toy.rotation.set(-Math.asin(T.MathUtils.clamp(direction.y,-1,1)),yaw,.11*t.kick,'YXZ');
      toy.quaternion.premultiply(rotation);
      toy.localToWorld(tip.set(0,.151,.37));
    }
    for(let i=0;i<6;i++){
      const {cup,pop,mark,guard}=fx.slots[i],e=t.marks[i],c=t.cups[i];
      mark.visible=guard.visible=false;
      cup.visible=!!c&&(!!c.rebound||!c.lodged&&c.pop<.065);
      pop.visible=!!c?.pop&&c.pop<.16;
      if(e&&!e.dead&&!e.entering&&!e.cleared){
        const badge=t.blocked(e)?guard:mark;
        badge.visible=true;
        badge.position.set(e.x,e.y+(e.height||.9)+.48,e.z);
        badge.quaternion.copy(camera.quaternion);
        badge.scale.setScalar(1+.055*Math.sin(s.time*8+i*.32));
      }
      if(!c)continue;
      if(cup.visible){
        cup.position.set(c.x,c.y,c.z);
        direction.set(c.dx,c.dy,c.dz).normalize();
        // Keep the stem clear of the glove on the release frame, then
        // converge on the swept simulation path over the first few frames.
        if(c.age<.065&&!c.pop){
          const blend=(1-c.age/.065)**2;
          cup.position.lerp(tip,blend).addScaledVector(direction,(.29+24*c.age)*blend);
        }
        cup.quaternion.setFromUnitVectors(forward,direction);
        if(c.rebound)cup.rotateX(c.pop*23);
        cup.scale.set(1,1,c.pop&&!c.rebound ? .48 : 1);
      }
      if(pop.visible){
        const u=c.pop/.16;
        pop.position.copy(c.rebound||c);pop.quaternion.copy(camera.quaternion);
        pop.scale.setScalar(.94*Math.sin(Math.PI*Math.sqrt(u)));
      }
    }
  };
}
