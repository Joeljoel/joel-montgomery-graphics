// The Arabian set's second idle: one toy matchbox and one match. Costume prop only.
// Every mark comes from the performance clock, so a cancelled idle leaves nothing behind.
import * as T from './vendor/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {matchCue as cue} from './rare-idles.js?v=0.689.0-dev';
const cl=x=>Math.max(0,Math.min(1,x)),edge=(t,a,b)=>{const u=cl((t-a)/(b-a));return u*u*(3-2*u)};
const mix=(a,b,u)=>a+(b-a)*u,up=new T.Vector3(0,1,0);
const BUTT=-.024,TIP=.158,GRAVITY=6.2,LIFT=1.25,FLOOR=.010,OUT=cue.release+.30;

export function matchAct(root){
  const lit=(color,roughness=.6)=>new T.MeshStandardMaterial({color,roughness});
  const glow=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});
  const all=new T.Group();all.name='Rare • Arabian match';all.visible=false;root.add(all);
  function add(parent,geo,material,x=0,y=0,z=0){
    const m=new T.Mesh(geo,material);m.position.set(x,y,z);parent.add(m);return m;
  }
  // Matchbox, narrow striker edge upwards.
  const box=new T.Group(),orange=lit(0xffa025);all.add(box);
  add(box,new RoundedBoxGeometry(.135,.078,.042,2,.007),lit(0x1aa4aa,.5));
  add(box,new T.BoxGeometry(.139,.060,.030),lit(0xffe6aa));
  add(box,new T.BoxGeometry(.120,.004,.030),lit(0x4a2a38,.95),0,.039,0);
  const badge=new T.CircleGeometry(.023,4);
  add(box,badge,orange,0,0,.0218);
  add(box,badge,orange,0,0,-.0218).rotation.y=Math.PI;

  const stick=new T.Group();all.add(stick);
  const shaft=new T.BoxGeometry(.0135,1,.0135).translate(0,.5,0),bulb=new T.SphereGeometry(.0145,10,8);
  const soot=lit(0x2a2025,.95);
  const wood=add(stick,shaft,lit(0xf3cf8d)),char=add(stick,shaft,soot);
  const head=add(stick,bulb,lit(0xd23b2f)),ash=add(stick,bulb,soot);
  head.scale.y=1.35;ash.scale.set(.8,1.05,.8);head.position.y=ash.position.y=TIP;
  wood.position.y=BUTT;

  // Stylised teardrop: amber skin, pale core, a little blue at the root.
  const drop=(r,h)=>new T.LatheGeometry([[0,-.10],[.62,.02],[1,.24],[.80,.46],[.40,.72],[.12,.92],[0,1]]
    .map(([x,y])=>new T.Vector2(x*r,y*h)),12);
  const flame=new T.Group();all.add(flame);
  const layers=[[.027,.108,0xff8a1c,.86],[.017,.068,0xffe56a,.96],[.012,.026,0x63b8ff,.72]]
    .map(([r,h,color,opacity],i)=>{const m=add(flame,drop(r,h),glow(color,opacity));m.renderOrder=3+i;return m});

  const puff=new T.SphereGeometry(1,8,6),chip=new T.OctahedronGeometry(.0085),hot=glow(0xffc24a);
  const smoke=Array.from({length:6},()=>add(all,puff,glow(0xd9d3cf,0)));
  const sparks=Array.from({length:6},()=>add(all,chip,hot));
  const embers=Array.from({length:3},()=>add(all,chip,hot));

  const grip=new T.Vector3(),left=new T.Vector3(),mark=new T.Vector3(),dir=new T.Vector3(),burn=new T.Vector3();
  const rootQ=new T.Quaternion(),bodyQ=new T.Quaternion(),q=new T.Quaternion();
  const from=new T.Vector3(),origin=new T.Vector3(),speed=new T.Vector3(),axis=new T.Vector3();
  const fromQ=new T.Quaternion(),flatQ=new T.Quaternion();
  let last=-1,falling=false,land=0,sounding=false;
  const say=name=>{sounding=true;globalThis.joelAudio?.matchIdle?.(name)};

  // The pads of the closed fingers and thumb meet here.
  function pads(out,node,skin){
    node.localToWorld(out.set(0,skin?-.190:-.24,0));return root.worldToLocal(out);
  }
  // The released match belongs to the world, not to his turning body.
  function letGo(){
    falling=true;stick.position.copy(grip);
    from.copy(grip);land=(LIFT+Math.sqrt(LIFT*LIFT+2*GRAVITY*Math.max(.02,from.y-FLOOR)))/GRAVITY;
    root.localToWorld(from);root.getWorldQuaternion(q);
    speed.set(-.28,0,.34).applyQuaternion(q);
    fromQ.copy(q).multiply(stick.quaternion);
    axis.set(.62,0,.78).applyQuaternion(q);
    flatQ.setFromUnitVectors(up,dir.set(-.72,0,.69).applyQuaternion(q));
  }
  function fallAt(age,out){
    const air=Math.min(age,land),hop=Math.max(0,age-land);
    const start=root.worldToLocal(origin.copy(from)).y;
    root.worldToLocal(out.copy(from).addScaledVector(speed,air+.35*Math.min(hop,.26)));
    out.y=age<land?start+LIFT*age-.5*GRAVITY*age*age:FLOOR+Math.max(0,.80*hop-.5*GRAVITY*hop*hop);
    return out;
  }
  function wisp(i,at,rise,age,life,size){
    const m=smoke[i],u=age/life;
    if(u<=0||u>=1)return;
    m.visible=true;
    m.position.set(at.x+.022*Math.sin(age*5+i*2),at.y+rise+.20*age,at.z+.014*Math.cos(age*4+i));
    m.scale.setScalar(size*(.45+1.15*u));m.material.opacity=.52*cl(u/.15)*(1-u);
  }

  return {
    hide(){all.visible=false},
    stop(){
      if(sounding)globalThis.joelAudio?.matchIdle?.('stop');
      sounding=falling=false;last=-1;all.visible=false;
    },
    update(ep,body,right,leftHand,skin){
      const {t}=ep;
      if(!body||!right||!leftHand)return;
      if(t<last){falling=false;last=-1}
      const old=last;last=t;
      const crossed=at=>old<at&&t>=at&&t<at+.2;
      all.visible=t>=cue.draw;
      if(!all.visible)return;
      root.getWorldQuaternion(rootQ).invert();
      bodyQ.copy(rootQ).multiply(body.getWorldQuaternion(q));
      pads(grip,right,skin);pads(left,leftHand,skin);

      // Box: drawn from and returned to the sash inside the closed left hand.
      const shown=edge(t,cue.draw,.98)*(1-edge(t,2.42,cue.stow));
      box.visible=shown>.01;box.scale.setScalar(Math.max(.01,shown));
      box.quaternion.copy(bodyQ);
      box.position.copy(left).add(mark.set(-.045,.012,.004).applyQuaternion(bodyQ));

      if(t<cue.release){
        stick.position.copy(grip);
        // Out of the sash, down to the striker, then upright in actor space.
        dir.set(mix(-.1,.80,edge(t,1.0,1.45)),mix(.95,.20,edge(t,1.05,1.48)),mix(.30,.22,edge(t,1.0,1.45)))
          .normalize().applyQuaternion(bodyQ);
        const touch=edge(t,1.48,cue.strike)*(1-edge(t,cue.struck,cue.struck+.07));
        if(touch>0){
          const slide=mix(.050,-.052,cl((t-cue.strike)/(cue.struck-cue.strike)));
          mark.set(slide,.050,0).applyQuaternion(box.quaternion).add(box.position).sub(grip).normalize();
          dir.lerp(mark,touch).normalize();
        }
        dir.lerp(mark.set(.035*Math.sin(t*1.3),1,.05),edge(t,cue.struck+.02,2.32)).normalize();
        stick.quaternion.setFromUnitVectors(up,dir);
        stick.scale.setScalar(Math.max(.01,edge(t,cue.draw,.96)));
      }else{
        if(!falling)letGo();
        const age=t-cue.release;
        fallAt(age,stick.position);
        q.setFromAxisAngle(axis,9.5*Math.min(age,land)).multiply(fromQ).slerp(flatQ,edge(age,land-.05,land+.16));
        stick.quaternion.copy(rootQ).multiply(q);
        stick.scale.setScalar(Math.max(.01,1-edge(t,8.12,8.46)));
      }
      // The flame creeps down the wood, reaches the pads, and waits there.
      const burnt=mix(TIP,.010,cl((t-cue.light)/(cue.touch-cue.light))**.92);
      wood.scale.y=burnt-BUTT;
      char.visible=TIP-burnt>.002;char.position.y=burnt;char.scale.set(.76,Math.max(.001,TIP-burnt),.76);
      head.visible=t<cue.light;ash.visible=!head.visible;

      // Always burns upwards. The flare settles to a small steady teardrop.
      const alive=edge(t,cue.light,cue.light+.07)*(1-edge(t,OUT-.20,OUT));
      flame.visible=alive>.01;
      burn.set(0,burnt+.004,0).applyQuaternion(stick.quaternion).add(stick.position);
      if(flame.visible){
        const flare=1+.75*edge(t,cue.light,1.83)*(1-edge(t,1.88,2.25));
        const beat=.05*Math.sin(t*23)+.035*Math.sin(t*37+1);
        const wide=alive*flare*(1-beat*.6)*(1+.22*edge(t,cue.touch-.25,cue.touch+.1));
        flame.position.copy(burn);
        flame.rotation.set(.05*Math.sin(t*9),0,.07*Math.sin(t*7.3)+(falling?-.45:0));
        flame.scale.set(wide,alive*flare*(1+beat),wide);
        layers[1].scale.y=1-beat;
      }

      sparks.forEach((m,i)=>{
        const age=t-cue.light-.012*i,a=i*2.4;
        m.visible=age>0&&age<.26;
        if(!m.visible)return;
        m.position.copy(box.position)
          .add(mark.set(-.04+.42*Math.cos(a)*age,.05+(.55+.2*(i%2))*age-2.2*age*age,.40*Math.sin(a)*age));
        m.scale.setScalar(1-age/.27);
      });
      embers.forEach((m,i)=>{
        const age=t-OUT-.03*i;
        m.visible=falling&&age>-.05&&age<.36;
        if(!m.visible)return;
        fallAt(OUT-cue.release,m.position).add(mark.set((i-1)*.22*age,.30*age-1.5*age*age,.12*(i%2)*age));
        m.scale.setScalar(.85*(1-(age+.05)/.42));
      });
      for(const m of smoke)m.visible=false;
      if(!falling){
        // One breath from the freshly lit head.
        wisp(0,burn,.09,t-cue.light-.16,.8,.026);wisp(1,burn,.08,t-cue.light-.34,.8,.021);
      }else{
        // Snuffed in the air: a short trail, then one last thread from the ground.
        const age=t-cue.release;
        for(let i=0;i<4;i++){
          const at=OUT-cue.release+.07*i;
          wisp(i,fallAt(at,mark),0,age-at,.85,.030-.003*i);
        }
        fallAt(land+.4,mark);
        for(let i=0;i<2;i++)wisp(4+i,mark,.02,age-land-.16-.30*i,.8,.020);
      }

      if(crossed(cue.strike))say('strike');
      if(crossed(cue.yelp))say('yelp');
      if(crossed(OUT-.05))say('out');
      if(falling&&crossed(cue.release+land))say('tick');
    }
  };
}
