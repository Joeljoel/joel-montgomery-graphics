// Private finale overlay on the normal running rig. All weights are
// sampled from the simulation, including on a paused or skipped frame.
import * as T from './vendor/three.module.min.js';

const ease=T.MathUtils.smoothstep,lerp=T.MathUtils.lerp;
export function summitVault(w){
  const {cinematic:c,finaleStaging:stage,mouth,d}=w;
  const target=new T.Vector3(d.origin+mouth.x+.07,mouth.cap+.084,0);
  const down=new T.Vector3(0,-1,0),axis=new T.Vector3(),pole=new T.Vector3();
  const upper=new T.Vector3(),lower=new T.Vector3(),shoulder=new T.Vector3();
  const palm=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,-Math.PI/2,0,'YXZ'));
  const rotation=new T.Quaternion(),parent=new T.Quaternion(),rest=new T.Quaternion();
  let wrist,weight=0,root,diving=false;

  function pose(rig){
    // bindPlayer curls the wrist in yaw. Restore its original local
    // axes before the next frame, even if a restart interrupts the vault.
    if(wrist){wrist.quaternion.copy(rest);wrist=null}
    weight=0;
    const ride=d.sliding?.escape;
    if(c.active)diving=c.t>=c.jumpAt;
    else if(!diving||!ride||ride.age>=.18){diving=false;return}
    const v=c.t-c.vaultAt,h=stage.vaultHalf,j=c.t-c.jumpAt;
    const vault=ease(v,-h,-h+.14)*(1-ease(v,h-.12,h));
    const dive=ease(j,0,.13)*(1-ease(ride?.age??0,0,.18));
    const k=Math.max(vault,dive);
    // Gather over the planted foot. Let the run solver keep the boots
    // grounded until launch, and take them back on the landing stride.
    const windup=(v<0?ease(v,-h-.12,-h):ease(j,-.16,0))*(1-k);
    if(windup&&c.active){
      rig.body.rotation.x+=.23*windup;
      rig.head.rotation.x-=.17*windup;
    }
    if(!k)return;
    root=rig.root;
    const {pivot,body,head,limbs}=rig;
    const mix=(a,b)=>lerp(a,b,k);
    const rotate=(o,x,y,z)=>o.rotation.set(mix(o.rotation.x,x),mix(o.rotation.y,y),mix(o.rotation.z,z));
    // Keep the same links and boot proportions in both arcs.
    root.scale.lerp(axis.set(1,1,1),k);
    pivot.scale.lerp(axis,k);
    for(const {arm,leg,knee,ankle} of limbs){
      arm.scale.y=mix(arm.scale.y,1.2);arm.scale.z=mix(arm.scale.z,.82);
      leg.position.z*=1-k;
      knee.position.y=mix(knee.position.y,-.153);ankle.position.y=mix(ankle.position.y,-.153);
    }
    if(vault){
      const bank=ease(v,-.34,-.045)*(1-ease(v,.045,.315));
      const tuck=ease(v,-.29,-.07)*(1-ease(v,.025,.17));
      const extend=ease(v,-.04,.145)*(1-ease(v,.18,.35));
      const plant=ease(v,-.18,-.064)*(1-ease(v,.064,.18));
      const reach=ease(v,-.35,-.10),release=ease(v,.025,.24);
      // Approach the cap from above. Lift the palm before letting the
      // arm fall back into the stride on the far side.
      const lift=ease(Math.abs(v),.064,.175);
      target.x=lerp(d.origin+mouth.x+.07,root.position.x,.68*lift);
      target.y=mouth.cap+.084+.060*lift;
      target.z=lerp(c.route.lane+.10,root.position.z+.10,.68*lift);
      weight=ease(v,-.272,-.123)*(1-ease(v,.123,.272));
      const delta=c.route.railFace-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*bank;
      // Drop the loaded shoulder only once the trailing boot has cleared.
      pivot.position.y=mix(pivot.position.y,.65-.105*bank-.06*(1-ease(Math.abs(v),.064,.136)));
      pivot.position.z=mix(pivot.position.z,plant*(.55*(root.position.x-d.origin-mouth.x)-.07)-.133*bank);
      rotate(pivot,.27*(1-reach)+.16*release,0,-1.02*bank);
      body.position.y=mix(body.position.y,-.215);
      rotate(body,.15,-.44*bank,0);
      rotate(head,-.18,.81*bank,.35*bank);
      for(const {side,arm,elbow,leg,knee,ankle} of limbs){
        if(side>0){
          rotate(arm,-1.22+.94*reach+1.18*release,0,.32+.66*bank);
          rotate(elbow,-.32,0,0);
        }else{
          rotate(arm,1.25+.59*bank-1.35*release,.14,-.84-.77*bank);
          rotate(elbow,-.54+.47*bank,0,0);
        }
        leg.position.y=mix(leg.position.y,-.207);
        rotate(leg,-.42-1.10*tuck-1.04*extend+side*.12*(1-bank),.64*bank,-.17*bank);
        rotate(knee,.72+.36*tuck-.53*extend,0,0);
        rotate(ankle,.23+.56*extend,0,.10*bank);
      }
    }else{
      // Lead with the visor and both hands. Swing the feet through
      // under the centre of mass to meet the stock sitting animation.
      const u=j/stage.jumpLength,fly=ease(u,-.02,.41),seat=ease(u,.53,1);
      const kick=Math.sin(Math.PI*ease(u,.14,.79));
      pivot.position.y=mix(pivot.position.y,.65-.16*seat);
      rotate(pivot,(.32+1.03*fly)*(1-seat),0,.15*kick);
      body.position.y=mix(body.position.y,-.215-.06*seat);
      rotate(body,.08-.45*seat,0,0);
      rotate(head,-.23-.42*fly+.71*seat,0,-.08*kick);
      for(const {side,arm,elbow,leg,knee,ankle} of limbs){
        rotate(arm,lerp(-1.23-1.77*fly,-.72,seat),0,side*lerp(.26-.90*fly,.98,seat));
        rotate(elbow,-.49+.37*fly,0,0);
        leg.position.y=mix(leg.position.y,-.207+.03*seat);
        rotate(leg,lerp(-.52+.68*fly+side*.28*(1-fly),-1.52,seat),0,side*.06);
        rotate(knee,lerp(.98-.72*fly+.15*kick,.22,seat),0,0);
        rotate(ankle,.33+.47*seat,0,0);
      }
    }
  }

  // Fit the loaded glove after the normal skin binding. Solve the two
  // rigid links in world space with the elbow behind the moving shoulder.
  function plant(){
    if(!weight)return;
    const asset=root.getObjectByName('Joelbot asset');
    if(!asset)return;
    const arm=asset.getObjectByName('LeftArm'),elbow=asset.getObjectByName('LeftElbow');
    wrist=asset.getObjectByName('LeftWrist');
    rest.copy(wrist.quaternion);
    arm.getWorldPosition(shoulder);
    axis.subVectors(target,shoulder);
    const a=elbow.position.length(),b=wrist.position.length(),dist=T.MathUtils.clamp(axis.length(),.01,a+b);
    axis.normalize();
    pole.set(1,0,.42).addScaledVector(axis,-pole.dot(axis)).normalize();
    const along=(a*a-b*b+dist*dist)/(2*dist);
    upper.copy(axis).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
    lower.copy(axis).multiplyScalar(dist).sub(upper);
    function point(joint,direction){
      joint.parent.getWorldQuaternion(parent).invert();
      rotation.setFromUnitVectors(down,direction.normalize()).premultiply(parent);
      joint.quaternion.slerp(rotation,weight);
    }
    point(arm,upper);point(elbow,lower);
    elbow.getWorldQuaternion(parent).invert();
    wrist.quaternion.slerp(parent.multiply(palm),weight);
  }
  return {pose,plant};
}
