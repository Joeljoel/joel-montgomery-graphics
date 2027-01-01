// Summit Warden pose driver, ported from the approved review rig. Parent the loaded scene to its station before
// binding. No clock, gameplay events or dependencies on the pilot. One rig per GLB instance.
// Differences from references/model/rig.js: the heat disc is bound by name, a wrist may be a quaternion,
// and the two hoses carry a bound that covers their whole travel so they cull with everything else.
import * as T from './vendor/three.module.min.js'
const v=(...a)=>new T.Vector3(...a),rad=Math.PI/180,unit=a=>a.clone().normalize(),rot=(a,b)=>new T.Quaternion().setFromUnitVectors(unit(a),unit(b))
const clamp=T.MathUtils.clamp
export function rig(root){
  const get=name=>{const o=root.getObjectByName(name);if(!o)throw Error(name);return o}
  const local=(o,parent)=>parent.worldToLocal(o.getWorldPosition(v()))
  const torso=get('Torso'),yaw=get('Yaw'),rest=torso.position.clone()
  const bell=get('Bellows'),core=get('Core_Heat'),spineTop=get('SpineTop')
  const neck=get('Neck'),head=get('Head')
  const tankLug=v(0,-.38,.48)
  core.material=core.material.clone()
  const stroke=local(spineTop,yaw).sub(bell.position).length()
  const links=['R','L'].map((l,i)=>{
    const g=n=>get(n+'_'+l),s=i*2-1,bore=g('Ram'),rod=g('Chrome'),pin=g('Socket'),start=g('Flex'),end=g('FeedEnd')
    const axis=local(pin,yaw).sub(bore.position),h=local(end,start),mesh=start.children[0]
    mesh.geometry=mesh.geometry.clone()
    mesh.geometry.boundingSphere=new T.Sphere(v(0,.6,.1),1.9)
    const a=mesh.geometry.attributes.position,orig=a.array.slice(),w=new Float32Array(a.count)
    // Ease motion out of both ferrules, retaining the outlet tangent.
    for(let k=0;k<a.count;k++)w[k]=T.MathUtils.smoothstep(a.getY(k)-s*a.getX(k)*.56,.086,h.y-s*h.x*.56-.124)
    const arm=g('UpperArm'),elbow=g('Elbow'),hand=g('Wrist'),pad=g('Pauldron'),tank=g('Tank')

    const brow=g('Brow'),pixels=g('Pixels'),shoulder=g('Shoulder')
    const digits=Array.from({length:4},(_,j)=>get('Digit_'+l+j))
    const tips=Array.from({length:4},(_,j)=>get('Tip_'+l+j))
    return {l,s,bore,rod,pin,axis,start,end,h,mesh,w,orig,arm,elbow,hand,pad,tank,seat:tank.position.clone(),brow,pixels,shoulder,digits,tips}
  })
  function pose(o={}){
    const t=clamp(o.throw??0,0,1),b=clamp(o.brow??t,-1,1),heat=clamp(o.exposed??0,0,1)
    yaw.rotation.y=clamp(o.yaw??10*t,-(o.turn??26),o.turn??26)*rad // only the arm sweep asks for a wider turn
    // Extra actuator travel belongs only to a confirmed core strike.
    // Solve the bellows, rods and hoses against the displaced torso.
    torso.position.copy(rest);torso.position.y+=clamp(o.lift??.063*t,-.11,.15)+(o.ramLift??0)
    torso.rotation.set(rad*clamp(o.lean??17*t,-10,20),0,rad*clamp(o.bank??10*t,-12,12))
    neck.rotation.y=rad*clamp(o.look??-19*t,-38,38)
    head.rotation.set(rad*clamp(o.nod??-11*t,-14,13),0,-.09*t)
    const apex=local(spineTop,yaw).sub(bell.position)
    bell.quaternion.copy(rot(v(0,1,0),apex));bell.scale.y=apex.length()/stroke
    core.material.emissive.setRGB(.84+heat*.95,.019+heat*.23,.001)
    for(const {l,s,bore,rod,pin,axis,start,end,h,mesh,w,orig,arm,elbow,hand,pad,tank,seat,brow,pixels,shoulder,digits,tips} of links){
      // Keep each lower mounting lug fixed as the bottle tips and settles.
      if(o.tankLag||tank.rotation.x){
        tank.rotation.x=o.tankLag??0
        tank.position.copy(tankLug).negate().applyQuaternion(tank.quaternion).add(tankLug).add(seat)
      }
      const aim=local(pin,yaw).sub(bore.position)
      bore.quaternion.copy(rot(axis,aim))
      // Floating telescopic end, constant gasket dimensions.
      const back=local(bore,torso).sub(pin.position)
      rod.quaternion.copy(rot(v(0,-1,0),back));rod.scale.y=back.length()-.68
      const shift=local(end,start).sub(h),attr=mesh.geometry.attributes.position
      for(let k=0;k<w.length;k++)attr.setXYZ(k,orig[3*k]+shift.x*w[k],orig[3*k+1]+shift.y*w[k],orig[3*k+2]+shift.z*w[k])
      attr.needsUpdate=true
      const side=o[l]||{},out=s<0
      brow.rotation.z=s*b*.103;pixels.rotation.z=s*b*.105
      shoulder.rotation.y=-s*rad*(side.sweep??(out?7:2)*t)
      const q=rot(elbow.position,side.upper?v(...side.upper):out?v(-.81,.45,.61):v(.73,-.52,-.16))
      arm.quaternion.identity().slerp(q,side.upper?1:t)
      pad.rotation.z=s*(side.pad??(out?.68:.14)*t)
      const distal=side.fore?v(...side.fore):out?v(-.37,.26,.95):v(.24,.21,1)
      const e=rot(hand.position,distal.applyQuaternion(arm.quaternion.clone().invert()))
      elbow.quaternion.identity().slerp(e,side.fore?1:t)
      // Palm faces forward on release. The other hand curls against the thumb.
      const wristQ=side.wrist?.isQuaternion?side.wrist:new T.Quaternion().setFromEuler(new T.Euler(...(side.wrist??(out?[-.62,-.43,-1.97]:[-1.38,-1.07,.24]))))
      hand.quaternion.identity().slerp(arm.quaternion.clone().multiply(elbow.quaternion).invert().multiply(wristQ),side.wrist?1:t)
      const grip=clamp(side.grip??(out?0:t),0,1),spread=side.spread??(out?t:0)
      for(let j=0;j<4;j++){
        const thumb=j===3
        digits[j].rotation.set(thumb?-.44*grip:-.83*grip+.54*spread,thumb?s*grip*.7:0,thumb?s*.22*spread:s*(j-1)*(.17*spread-.26*grip))
        tips[j].rotation.set(thumb?-.41*grip:-1.09*grip+.12*spread,0,thumb?s*.85*grip:-s*(j-1)*.12*grip)
      }
    }
    root.updateMatrixWorld(true)
  }
  pose();return pose
}
