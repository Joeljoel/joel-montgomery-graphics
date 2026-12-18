// Optional Filter Works chase skin. All distances are in chase-pad coordinates.
// The station owns locomotion, warning geometry, impact and every timer.
import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';
import {bossFace} from './boss-face.js?v=0.337.0-dev';

const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const up=new T.Vector3(0,1,0);
// Fit the moving hook tips to the existing deck. Project two small,
// immutable jaw profiles and the hinge into the wrist frame, without
// querying the world or modifying the station's invisible hit volume.
const local=new T.Matrix4();
function fitHook(wrist,tips,side,rail){
  wrist.updateMatrix();
  let lo=0,outer=0;
  for(let i=-1;i<2;i++){
    const mesh=i<0?wrist:tips[i];
    if(i>=0){
      mesh.updateMatrix();
      local.multiplyMatrices(wrist.matrix,mesh.matrix);
    }else local.copy(wrist.matrix);
    const m=local.elements,p=mesh.geometry.attributes.position;
    for(let j=0;j<p.count;j++){
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
      lo=Math.min(lo,x*m[1]+y*m[5]+z*m[9]);
      outer=Math.max(outer,side*(x*m[0]+y*m[4]+z*m[8]));
    }
  }
  wrist.position.y=Math.max(wrist.position.y,.008-lo);
  wrist.position.x=side*Math.min(side*wrist.position.x,rail-outer);
}
export function loadCrawler(root,original,station,finish,ready){
  parkAsset('Crawler',library=>{
    const parts=Object.fromEntries(library.children.map(o=>[o.name,o]));
    const keys='Hull Glass Castings Boiler Pipework Lamps Knee Boot Boom Piston Cuff Elbow Wrist Hook Inner Hazard'.split(' ');
    if(!keys.every(k=>parts[k]?.isMesh&&parts[k].geometry.attributes.color))return;
    for(const m of new Set(keys.map(k=>parts[k].material))){
      if(m.name==='Rubber')continue;
      finish(m);
      m.envMapIntensity=m.name==='Alloy'?.92:.25;
    }
    const rig=new T.Group();rig.name='Crawler asset';
    const hull=new T.Group();rig.add(hull);
    for(const key of keys.slice(0,6))hull.add(parts[key]);
    parts.Lamps.material.emissive.setHex(0xea5705);
    const display=bossFace(parts.Glass,'chase',.375,.345);
    const copy=(key,parent=rig)=>{
      const o=parts[key].clone();parent.add(o);return o;
    };
    const feet=[-1,1].flatMap(side=>[-1,1].map(end=>({
      side,end,knee:copy('Knee'),boot:copy('Boot')
    })));
    function makeArm(s){
      const wrist=copy('Wrist');
      const tips=[-1,1].map(k=>{
        const jaw=copy(s<0?(k<0?'Hazard':'Inner'):'Hook',wrist);
        jaw.scale.x=k;return jaw;
      });
      return {s,tips,wrist,boom:copy('Boom'),cuff:copy('Cuff'),rod:copy('Piston'),
        elbow:copy('Elbow'),base:new T.Vector3(),pin:new T.Vector3(),prev:new T.Vector3()};
    }
    const arms=[makeArm(-1),makeArm(1)];
    rig.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
    const axis=new T.Vector3();
    // The Blender links point along local Y. The cuff rides the piston.
    function join(m,a,b){
      axis.subVectors(b,a);m.position.copy(a);
      m.scale.y=axis.length();m.quaternion.setFromUnitVectors(up,axis.normalize());
    }
    const B=station.boss,TIM=station.t,cycle=TIM.PULL+TIM.REST;
    let gen=-1,lastMode='',was=-1,previousZ=0,lastT=-1,startT=0;
    function update(t){
      const mode=B.mode,count=station.state==='countdown',drag=mode==='drag';
      const warning=mode==='tele',strike=mode==='swing',stun=mode==='stagger';
      const frac=B.gait%cycle,plant=B.planted===0||B.planted%2?1:-1,turn=Math.floor(B.gait/cycle);
      const pull=Math.min(1,frac/TIM.PULL),beat=Math.sin(pull*Math.PI);
      const cold=gen!==B.generation||lastT<0||t<lastT;
      if(cold){gen=B.generation;lastMode='';was=-1;previousZ=B.z}
      if(lastMode!==mode||cold){
        startT=t;for(const a of arms){
          a.prev.copy(a.wrist.position);a.prevPitch=a.wrist.rotation.x;
          a.prevOpen=a.tips[1].rotation.z;
        }
      }
      const age=t-startT,wake=count?ease(station.stateT/TIM.COUNT,.61,1):1;
      const wind=warning?ease(B.swingT/TIM.TELE,0,.91):strike?1:0;
      // Sweep low across the warning band at its exact midpoint.
      // Keep the hinge behind the tips so a jumping player clears the jaw.
      const hit=strike?ease(B.swingT/TIM.SWING,0,.49):0;
      const pass=strike?ease(B.swingT/TIM.SWING,.54,.99):0;
      const recovery=cold||strike||count||(drag&&B.gait<.3)
        ?1:ease(age,0,warning?.24:stun?.18:.25);
      const lean=drag?beat:0;
      const lift=.045*Math.sin(t*3.2)+.085*lean-.085*(1-wake);
      hull.position.y=lift;
      hull.rotation.set(.074*lean-.067*wind+.145*hit,-.054*plant*lean,.048*plant*lean+.055*B.side*(wind-hit));
      for(const f of feet){
        const stride=(B.gait*2+(f.side===f.end?0:.5))%1;
        const kick=drag?Math.max(0,Math.sin(stride*2*Math.PI)):0;
        const x=f.side*2.16,z=f.end*1.655;
        f.boot.position.set(x+.065*f.side*kick,.019+.21*kick,z+(drag?.29*Math.cos(stride*2*Math.PI):0));
        f.knee.position.set(x,.48*lift+.11*kick,z+.47*(f.boot.position.z-z));
        f.knee.rotation.x=-.23*(f.boot.position.z-z);
      }
      for(const a of arms){
        const {s,wrist,base,elbow}=a,on=s===plant;
        base.set(s*2.74,2.67,.52).applyQuaternion(hull.quaternion).add(hull.position);
        // Plant at a fixed deck coordinate for the pull, then lift and
        // recover. A sprint can outrun the reach of a single link.
        if(cold||was!==turn||!drag)a.contact=cold?B.z+4.47*(1-pull):previousZ+4.47;
        else if(lastMode==='swing'&&on)a.contact=previousZ+a.prev.z;
        const r=ease(frac/cycle,.03,.98),swing=Math.sin(Math.PI*r);
        let x=3.11,y=1.683,z=2.88,pitch=0,open=.068;
        if(cold||count||on||!drag)a.recoverZ=cold?.3:wrist.position.z;
        if(count){
          if(s>0){y+=2.32*(1-wake);pitch=-2.45*(1-wake);open+=.17*(1-wake);z=2.04+2.43*wake}
          else z=3.31-3.0*wake;
        }else if(drag){
          if(on)z=Math.max(-1.13,a.contact-B.z);
          else{z=a.recoverZ+(4.47-a.recoverZ)*r;y+=1.92*swing;pitch=-2.07*swing;open+=.18*swing}
        }else if((warning||strike)&&s===B.side){
          x=3.02-2.85*hit-1.41*pass;
          y+=2.57*wind*(1-hit)+.55*Math.sin(Math.PI*hit)-.94*hit;
          z=2.39-.51*wind+3.16*hit-.33*pass;
          pitch=-2.74*wind+(2.74-Math.PI/2)*hit;open+=.3*wind*(1-hit);
        }else if(stun){z=1.27;y+=.59;pitch=-.48;open=.22}
        else z=1.02;
        // Turn the knuckles along the flank when a hook passes the hip.
        const tuck=(1-ease(z,2.21,3.44))*(1-ease(y,2.01,3.38));
        x+=.31*tuck;
        wrist.position.set(s*x,y,z).lerp(a.prev,1-recovery);
        if(drag&&on)wrist.position.z=z;
        wrist.rotation.order='YXZ';
        wrist.rotation.y=s*1.42*(1-ease(wrist.position.z,2.21,3.44))*(1-ease(wrist.position.y,2.01,3.38));
        wrist.rotation.x=T.MathUtils.lerp(a.prevPitch,pitch,recovery);
        open=T.MathUtils.lerp(a.prevOpen,open,recovery);
        a.tips[0].rotation.z=-open;a.tips[1].rotation.z=open;
        // Curl inside the two existing start-line uprights as each
        // hand passes. The posts sit half a unit inside the pad edge.
        const post=Math.abs(B.z+wrist.position.z-station.startZ);
        const narrow=(1-ease(post,1.94,3.32))*(1-ease(wrist.position.y,3.43,3.81));
        fitHook(wrist,a.tips,s,station.pad.w/2-.26-.42*narrow);
        const w=wrist.position;
        elbow.position.lerpVectors(base,w,.49);
        const extension=ease(w.z,1,5.8);
        elbow.position.x=s*(3.76-.78*extension*hit);
        elbow.position.y+=1.57-.91*extension;
        elbow.position.z+=w.z<1?1.18*Math.min(1.35,1-w.z):0;
        join(a.boom,base,elbow.position);join(a.rod,elbow.position,w);
        a.cuff.position.copy(a.rod.position);a.cuff.quaternion.copy(a.rod.quaternion);a.cuff.scale.copy(a.rod.scale);
      }
      lastT=t;previousZ=B.z;lastMode=mode;was=turn;
    }
    ready({update,display});original.visible=false;root.add(rig);
  },'0.385.0-dev');
}
