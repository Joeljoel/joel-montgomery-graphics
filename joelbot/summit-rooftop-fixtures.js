// Visual fittings for the wide rooftop. All motion samples the encounter
// clocks. No extra game events, attack windows, random draws or save state.
import * as T from './vendor/three.module.min.js';
import {group,box,rod,part,bake} from './models.js?v=0.1314.0-dev';

const ink=0x091e32,navy=0x163e5c,steel=0x88afbf,ivory=0xfff4ce,orange=0xff5a0d,gold=0xffb129;
const step=T.MathUtils.smoothstep,tau=2*Math.PI;
const lamp=color=>new T.MeshBasicMaterial({color});
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

// A rotary sprinkler in the little Thrower's plum rubber. The three
// nozzles sweep horizontally like the player's spinning hands.
export function roofBottles(root,w,hand,count,shadowMap){
  const b=w.boss,L=w.lob;
  const foot=new T.Group(),skin=new T.Group(),pads=new T.Group();
  // These fittings span only a few pixels in the ordinary roof view.
  const collar=(g,c,x,y,z,r,h,end=r)=>part(g,new T.CylinderGeometry(r,end,h,10),c,x,y,z);
  part(foot,new T.SphereGeometry(.87,16,10),0x84386c,0,-.24,0).scale.y=.76;
  collar(foot,ink,0,-.78,0,.55,.24,.42);
  collar(foot,gold,0,-.91,0,.43,.14,.36);
  collar(foot,steel,0,.46,0,.39,.65);
  collar(skin,ink,0,0,0,.67,.68,.78);
  collar(skin,ivory,0,.36,0,.49,.18,.7);
  collar(skin,ink,0,.48,0,.45,.12);
  const arms=3,span=1.24;
  for(let i=0;i<arms;i++){
    const a=tau*i/arms,x=Math.sin(a),z=Math.cos(a);
    box(skin,ink,x*.81,0,z*.81,.55,.43,.88).rotation.y=a;
    collar(pads,0xffffff,span*x,0,span*z,.42,.59,.46);
    for(const side of [-1,1])collar(skin,ink,span*x,side*.34,span*z,.48,.11);
    collar(skin,gold,span*x,.41,span*z,.24,.07);
    // Tangential outlets on the trailing face of each rubber bumper.
    for(const [d,r,h,c] of [[.44,.26,.22,ivory],[.56,.17,.06,ink]]){
      const port=collar(skin,c,span*x-d*z,0,span*z+d*x,r,h);
      port.rotation.set(0,a,Math.PI/2,'YXZ');
    }
  }
  const base=bake(foot),body=bake(skin),heads=bake(pads);
  base.castShadow=heads.castShadow=false; // One caster and the existing soft deck shadow.
  base.material.emissive.setHex(0x260718);
  body.material.emissive.setHex(0x0c1423);
  const cap=new T.SphereGeometry(.37,12,8);
  const aim=new T.Quaternion(),angles=new T.Euler();
  function flask(parent){
    const g=group(parent);g.name='Warden pressure bottle';
    const fuse=new T.Mesh(cap,lamp(gold)),rotor=group(g),tips=heads.clone();
    tips.material=heads.material.clone();
    const shell=base.clone();shell.material=base.material.clone();
    fuse.scale.y=.8;rotor.add(body.clone(),tips,fuse);g.add(shell);
    return {g,rotor,tips,fuse,shell};
  }
  const held=flask(hand);
  // The first contactor's bottle has three recessed lenses on its drive
  // drum. A white insert sweeps past with the spindle, like the contact
  // face on the earlier ram. Stay inside the rubber bumpers.
  const drum=new T.Group();
  // The tapered shoulders seat under the arms. Carry the same narrow
  // contact light out to each tip so it can peek past the helmet.
  collar(drum,0xc6610b,0,.245,0,.76,.21,1.11);
  collar(drum,0xffa411,0,-.22,0,1.11,.16,.77);
  for(let i=0;i<arms;i++){
    const a=i*tau/arms;
    const band=(start,arc,c)=>part(drum,new T.CylinderGeometry(1.06,1.06,.36,8,1,true,a+start,arc),c);
    band(0,.48,0xfffbe3);
    band(.48,tau/arms-.53,0xffb119);
    part(drum,new T.CylinderGeometry(.454,.47,.17,10,1,true),0xfff6c8,span*Math.sin(a),.64,span*Math.cos(a));
  }
  const lens=bake(drum);
  lens.material=new T.MeshBasicMaterial({vertexColors:true});
  lens.castShadow=lens.receiveShadow=false;
  lens.name='Bottle clutch';
  const throws=Array.from({length:count},()=>{
    const shade=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({
      map:shadowMap,color:ink,transparent:true,depthWrite:false
    }));
    shade.rotation.x=-Math.PI/2;root.add(shade);
    const bottle=flask(root),clutch=lens.clone();
    clutch.visible=false;clutch.position.y=-.64;bottle.rotor.add(clutch);
    return {...bottle,clutch,shade,lift:0,extension:0,bank:0,roll:0};
  });
  // Relief spray and the short wake are attached to the valve and to
  // recent positions on the actual parabola. Neither predicts a path.
  // Six valve beads in hand. A flying shot can have both jets and wake.
  const water=new T.InstancedMesh(new T.SphereGeometry(1,6,4),lamp(0xd6faff),6+(arms*6+9)*count);
  water.frustumCulled=false;water.name='Bottle bleed and wake';root.add(water);
  const bead=new T.Object3D(),v=new T.Vector3(),up=new T.Vector3(0,1,0);
  function foam(x,y,z,r,h,dx,dy,dz){
    bead.position.set(x,y,z);bead.scale.set(r,h,r);
    bead.quaternion.setFromUnitVectors(up,v.set(dx,dy,dz).normalize());
    bead.updateMatrix();water.setMatrixAt(water.count++,bead.matrix);
  }
  const tip=new T.Vector3(),dir=new T.Vector3();
  function pressure(o,t,hot,back,bleed,extension){
    const pulse=.5+.5*Math.sin(w.clock*17+12*t*t);
    // Carry the change of ownership on the whole bottle, including
    // the underside seen from the deck. Never light it on proximity.
    o.shell.material.emissive.setHex(back?0x009acf:0x260718);
    o.tips.material.color.setHex(back?0x08e4ff:hot?0xffdb4c:0xff4110);
    o.tips.material.emissive.setHex(back?0x00697a:hot?0x885509:0x710700);
    o.fuse.material.color.setHex(back?0x95ffff:pulse>.38?0xfff5ae:orange);
    o.fuse.position.y=back ? .57 : .65+.15*pulse-.1*t;
    const angle=reduced?.matches?0:5.5*w.clock+(back?5*t:0);
    const spread=back?1+.16*step(t,0,.1):1;
    o.rotor.scale.set(spread,1,spread);
    o.rotor.position.y=.28+.5*extension;
    o.rotor.rotation.y=angle;
    // Spray begins at the moving outlets as soon as a spin can reach
    // the shot, including on descent. Only contact reverses the wake.
    if(hot)for(let i=0;i<arms;i++)for(let j=0;j<6;j++){
      const u=(j+.7*((w.clock*16)%1))/6,r=L.r*span+.69*u,d=L.r*.59+.54*u;
      const a=angle+i*tau/arms-1.22*u,x=Math.sin(a),z=Math.cos(a);
      const size=.079*(1-.62*u),dr=.69-1.22*d,tangent=.54+1.22*r;
      tip.set(r*x-d*z,L.r*o.rotor.position.y+.66*u-.59*u*u,r*z+d*x)
        .applyQuaternion(o.g.quaternion).add(o.g.position);
      dir.set(dr*x-tangent*z,.66-1.18*u,dr*z+tangent*x).applyQuaternion(o.g.quaternion);
      foam(tip.x,tip.y,tip.z,size,2.45*size,dir.x,dir.y,dir.z);
    }
    if(!bleed)return;
    const p=o.fuse.getWorldPosition(tip);p.x-=w.d.origin;
    for(let i=0;i<6;i++){
      const u=(w.clock*3+.65*t*t+i*.31)%1,a=i*2.4+u,r=.053*(1-u);
      foam(p.x+.36*u*Math.sin(a),p.y+.1+u*(.64+.3*t)-.27*u*u,
        p.z+.36*u*Math.cos(a),r,r*2,.4*Math.sin(a),1-u,.4*Math.cos(a));
    }
  }
  return (armed,lobs,player)=>{
    // The two quench volleys use precisely the same spin return.
    const on=w.rooftop.arrived&&!w.cleared;
    water.count=0;
    held.g.visible=on&&!!w.mark;
    if(held.g.visible){
      armed.g.visible=false;
      const k=b.windup;
      held.g.scale.setScalar(L.r*Math.min(1,.51+1.6*k));
      // Counter-rotate the palm so the stopper stays above the water.
      held.g.quaternion.copy(hand.getWorldQuaternion(aim)).invert()
        .multiply(aim.setFromEuler(angles.set(0,0,-.28+.28*step(k,.74,1))));
      pressure(held,k,false,false,w.mark.set,0);
    }
    throws.forEach((o,i)=>{
      const q=w.grenades[i],g=o.g;
      o.clutch.visible=false;
      g.visible=on&&!!q;o.shade.visible=false;
      if(!g.visible)return;
      const src=lobs[i].g;src.visible=false;
      const back=!!q.panel,air=back?q.air:L.air,u=Math.min(1,q.t/air);
      const age=back?0:Math.max(0,q.t-air),burn=age/L.fuse;
      const near=!back&&player&&Math.hypot(player.x-w.d.origin-q.x,player.z-q.z)<L.reach&&Math.abs(player.y+.55-q.y)<L.tall;
      // Bank, level and raise the head on descent. Keep the pose of this
      // particular shot through contact, even partway through the bounce.
      if(!back){
        const spring=Math.min(1,age/.36);
        o.id=q.id;o.lift=reduced?.matches?0:.54*4*spring*(1-spring);
        o.extension=step(u,.54,.84);
        o.bank=reduced?.matches?0:.44*Math.sin(Math.PI*u)*(1-o.extension);
        o.roll=reduced?.matches?0:.12*Math.sin(38*age)*burn;
      }
      const relax=o.id!==q.id?0:back?1-step(q.t,0,.14):1;
      g.position.copy(src.position);g.position.y+=o.lift*relax;
      const bank=back&&!reduced?.matches ? .38*Math.sin(Math.PI*u) : 0;
      g.rotation.set(bank+o.bank*relax,0,o.roll*relax);
      g.scale.setScalar(q.r*(back?1+.12*step(q.t,0,.08):1));
      pressure(o,back?q.t:burn,near,back,q.down&&!back,o.extension*relax);
      o.clutch.visible=!!near&&q.receiver===b.panels[1]&&b.mode==='toss'&&!q.receiver.aimed&&
        q.receiver===w.returnTarget()&&q.t<L.air+L.fuse;
      if(!back){
        o.shade.visible=true;
        o.shade.position.set(g.position.x,b.y+.078,g.position.z);
        o.shade.material.opacity=.18+.55*step(u,.55,1);
      }
      if(u>=1)return;
      const arc=back?q.arc:L.arc,from=q.from,dx=q.x-from.x,dz=q.z-from.z;
      const dy=q.y-from.y-4*arc*u*(1-u);
      // Leave a gap behind the returning head in the head-on view.
      for(let j=0;j<9;j++){
        const lag=(.017*(j+1)+(back ? .035 : 0))/air;
        if(lag>=u)break;
        const f=lag/u,dyNow=dy/u+4*arc*(1-2*u+lag);
        const r=(back ? .079 : .086)*(1-j/10);
        foam(g.position.x-dx*f+.046*Math.sin(j*4),g.position.y-dyNow*lag,
          g.position.z-dz*f+.046*Math.cos(j*4),r,2.5*r,dx/u,dyNow,dz/u);
      }
    });
    water.visible=water.count>0;
    if(water.visible)water.instanceMatrix.needsUpdate=true;
  };
}

// A pair of louvred covers slides apart to reveal insulated contacts.
// The rail crosses this panel at a low camera angle, so the terminals
// occupy its full height. The strike stays at the original centre.
export function contactor(station,w){
  const b=w.boss,q=b.panels[1],cabinet=group(station,q.x,q.y+.22,q.z+.09);
  cabinet.name='Warden pump contactor';
  box(cabinet,ink,0,0,0,1.43,1.21,.21,.06);
  for(const side of [-1,1]){
    box(cabinet,steel,0,side*.562,.105,1.39,.088,.13);
    box(cabinet,orange,side*.63,0,.1,.094,1.12,.15);
    for(const y of [-.43,.43]){
      box(cabinet,navy,side*.37,y,.15,.32,.19,.19);
      box(cabinet,gold,side*.37,y,.24,.24,.095,.075);
      rod(cabinet,steel,side*.59,y,.19,.043,.064).rotation.x=Math.PI/2;
    }
  }
  const casing=bake(cabinet);
  const covers=[-1,1].map(side=>{
    const door=group(cabinet,0,0,.34);
    box(door,navy,0,0,0,.68,1.12,.105,.045);
    box(door,steel,-side*.3,0,.063,.05,.94,.056);
    for(let k=-2;k<=2;k++)box(door,ink,0,k*.16,.055,.42,.085,.04);
    bake(door);return door;
  });
  const live=lamp(gold);
  for(const side of [-1,1])box(cabinet,live,side*.37,0,.19,.21,.79,.15);
  const sparks=group(cabinet,0,0,.284);
  sparks.name='Contactor arc';
  const arc=lamp(ivory);
  for(let i=0;i<5;i++)box(sparks,arc,0,0,0,1,.07,.052);
  let opened=0,epoch=-1,last=0;
  return on=>{
    // Station owns visibility through the rupture. The louvres are
    // already bolted to it when the player comes up the last flight.
    const t=w.clock;
    if(epoch!==w.rooftop.epoch){opened=q.dead?1:0;epoch=w.rooftop.epoch;last=t}
    opened=on||q.dead?Math.min(1,opened+Math.max(0,t-last)*2.8):0;last=t;
    const burn=q.dead?step(q.t,0,.57):0;
    covers.forEach((door,i)=>{
      const dir=i?1:-1;
      door.position.x=dir*(.34+.625*step(opened,0,1));
      door.rotation.z=dir*.29*burn;door.position.y=-.19*burn;
    });
    const surge=q.dead&&q.t<.67&&Math.sin(q.t*39)>-.53;
    casing.material.color.setScalar(1-.77*burn);
    live.color.setHex(surge?0xe1ffff:q.dead||!on?0x291d1d:q.aimed?0xffffff:0xffac19);
    const loaded=(b.mode==='load'&&w.mark?.set)||b.mode==='toss';
    sparks.visible=surge||on&&opened>.55&&(loaded||q.aimed||t%1.14<.41);
    arc.color.setHex(surge?0x91ffff:0xfff6b3);
    if(sparks.visible){
      let y=0;
      for(let i=0;i<5;i++){
        const m=sparks.children[i],next=i===4?0:Math.sin(t*47+5*i)*(surge?.39:.2);
        m.scale.x=.038+Math.hypot(.154,next-y);
        m.position.set((i-2)*.154,(y+next)/2,0);m.rotation.z=Math.atan2(next-y,.154);y=next;
      }
    }
  };
}

// A small relief plug in each shoulder casting. The cap lifts on loss
// of pressure, then bends back on its hinge when the bottle hits. The
// socket also supplies the moving endpoint for the return and its spray.
export function shoulderValves(station,w,rig,burst,spark){
  return w.boss.reliefs.map(q=>{
    const seat=group(station,q.x,q.y,q.z),lid=group(seat,0,.253,.038);
    seat.name='Shoulder relief '+q.id;
    const drum=(g,c,y,z,r,l)=>{const m=rod(g,c,0,y,z,r,l);m.rotation.x=Math.PI/2;return m};
    drum(seat,ink,0,-.09,.322,.21);
    drum(seat,steel,0,.014,.295,.056);
    drum(seat,ink,0,.044,.247,.035);
    for(const k of [-1,1])box(seat,navy,k*.158,.258,.067,.085,.09,.16);
    const rim=bake(seat);
    drum(lid,navy,-.253,.054,.265,.099);
    drum(lid,gold,-.253,.103,.219,.046);
    box(lid,steel,0,-.253,.139,.28,.068,.046);
    const cap=bake(lid),throat=lamp(ink);
    drum(seat,throat,0,.065,.177,.027);
    const pos=new T.Vector3();
    let attached=false,was=false,epoch=-1;
    function update(dt){
      if(!attached&&rig.ready){
        rig.root.getObjectByName(q.id?'Pauldron_L':'Pauldron_R').add(seat);
        seat.position.set(0,.178,.558);
        seat.rotation.x=-.22;attached=true;
      }
      const live=w.returnTarget()===q,spent=q.dead?step(q.t,0,.42):0;
      if(epoch!==w.rooftop.epoch){epoch=w.rooftop.epoch;was=q.dead}
      const lift=live&&w.boss.mode==='choke'?step(w.boss.t,.1,.68):+(live||q.dead);
      lid.rotation.x=-1.28*lift-1.32*spent;
      lid.rotation.y=spent*(q.id?.74:-.74);
      lid.rotation.z=spent*(q.id?-.57:.57);
      cap.material.color.setScalar(1-.85*spent);
      rim.material.color.setScalar(1-.65*spent);
      const open=live&&lift>.5;
      throat.color.setHex(open?q.aimed?0x99faff:gold:ink);
      // Match the primed rotary head, then the actual returning water.
      rim.material.emissive.setHex(open?q.aimed?0x008fbc:0xff730c:0);
      rim.material.emissiveIntensity=open&&!reduced?.matches ? .67+.27*Math.sin(w.clock*9) : .8;
      if(live||q.dead&&q.t<1.25){
        seat.getWorldPosition(pos);pos.x-=w.d.origin;
        const {x,y,z}=pos;
        if(q.dead&&!was){
          burst(x,y,z,42,5.3);
          for(let j=0;j<28;j++)spark(x,y,z);
        }else if(Math.random()<dt*(live?15*lift:24*(1-q.t/1.25)))burst(x,y,z,1,2.2);
      }
      was=q.dead;
    }
    return {seat,update};
  });
}

// Tubular sight glass details share the baked bed and end fittings.
export function tieRods(still,q){
  for(const side of [-1,1]){
    const x=side*(q.w/2+.08);
    rod(still,steel,x,.102,q.far,.044,q.l+.25).rotation.x=Math.PI/2;
    for(const end of [-1,1]){
      const z=q.far+end*(q.l/2+.08);
      rod(still,ink,x,.108,z,.13,.075);
      rod(still,steel,x,.158,z,.078,.058);
    }
  }
}

export function lockingDogs(shoe,time){
  const jaws=group(shoe);jaws.name='Ram locking dogs';
  // Same .43 x .14 drum, split into enamel and pale inserts like the
  // return bottle. They turn with the dogs behind the fixed countdown.
  const rotor=group(shoe),quarter=tau/4;
  for(let i=0;i<4;i++){
    const a=i*quarter;
    const x=.52*Math.sin(a),y=.52*Math.cos(a);
    box(jaws,ink,x,y,0,.21,.28,.24).rotation.z=-a;
    box(jaws,ivory,x,y,.13,.14,.18,.04).rotation.z=-a;
    for(const [start,width,c] of [[-.21,.42,ivory],[.21,quarter-.42,orange]]){
      const sleeve=new T.CylinderGeometry(.43,.43,.14,8,1,false,a+start,width);
      part(rotor,sleeve,c,0,0,0).rotation.x=Math.PI/2;
    }
  }
  const dogs=bake(jaws);
  const drum=bake(rotor);
  drum.name='Ram drive drum';
  drum.material=new T.MeshBasicMaterial({vertexColors:true});
  return (b,contact,extension)=>{
    if(!extension)return;
    const live=b.mode==='dazed',t=b.t;
    jaws.scale.setScalar(b.mode==='stuck'?1.28-.28*step(t,.32,time.stuck):1);
    // Coast down with the remaining pressure. Hold the last orientation
    // while the shaft retracts, with no spin during the preceding slam.
    if(live||b.mode==='stuck'){
      const brake=Math.max(0,t-time.dazed+.8);
      jaws.rotation.z=rotor.rotation.z=live&&!reduced?.matches?4*(t-brake*brake/1.6):0;
    }
    const pulse=reduced?.matches ? .5 : .5+.5*Math.cos(7*t);
    drum.material.color.setScalar(live?contact?1:.78+.22*pulse:.32);
    dogs.material.emissive.setHex(!live?0:contact?0xfffbdc:0xff7509);
    dogs.material.emissiveIntensity=contact?1:.50+.36*pulse;
  };
}

// Two banks of hot fins behind the grille. A return douses one bank,
// but only the released strike piston can come through the front.
export function reliefValve(core,w){
  const housing=group(core,0,0,.13),ram=group(housing);
  housing.name='Warden relief valve';ram.name='Released chest piston';
  const contact=lamp(gold);
  rod(ram,steel,0,0,-.37,.21,.49).rotation.x=Math.PI/2;
  for(const [z,r,h,c] of [[-.1,.38,.31,ink],[.065,.43,.1,gold],[.13,.35,.08,orange],[.18,.27,.04,ivory]])
    rod(ram,c,0,0,z,r,h).rotation.x=Math.PI/2;
  bake(ram);
  rod(ram,contact,0,0,.209,.22,.025).rotation.x=Math.PI/2;
  const gates=[1,-1].map(side=>{
    const g=group(housing),heat=lamp(0xff4014);
    box(g,ink,0,side*.204,.02,.91,.41,.17,.065);
    box(g,steel,0,side*.38,.115,.75,.06,.06);
    for(const k of [-1,1])box(g,navy,k*.44,side*.2,.07,.116,.36,.24,.03);
    bake(g);
    for(const h of [.104,.252])box(g,heat,0,side*h,.115,.68,.074,.03);
    return {g,side,heat};
  });
  let stroke=0,epoch=-1,last=0;
  return near=>{
    const b=w.boss,F=b.finale,open=w.open();
    if(epoch!==w.rooftop.epoch){epoch=w.rooftop.epoch;stroke=0}
    stroke=b.mode==='exposed'?step(b.t,.08,.42):Math.max(0,stroke-(w.clock-last)*5);
    last=w.clock;
    // A stowed piston sits behind the health dial. The grille slides
    // forward on overload, then splits to clear the final contact.
    const grill=F.on?(b.mode==='overload'?step(b.t,0,.65):1):0;
    housing.visible=w.rooftop.arrived&&!w.cleared;
    gates.forEach(({g,side,heat},i)=>{
      g.visible=grill>0;g.position.z=-.52*(1-grill);
      g.position.y=side*.51*stroke;g.rotation.x=side*stroke*.42;
      heat.color.setHex(i<F.quench?0x273644:0xff4014);
    });
    ram.visible=stroke>0;
    ram.position.z=.74*stroke-.34;
    ram.scale.setScalar(.52+.48*stroke);
    contact.color.setHex(!open?ink:near?0xfffbdc:gold);
  };
}

// The barrel catches the rail cap. A hydraulic leg buckles down onto
// the deck and the two halves of its enclosing sleeve peel apart.
export function seizedCoupling(root,rig,w,shadowMap){
  const b=w.boss,j=w.coupling,zone=group(root,j.x,j.y,j.z);
  zone.name='Seized hydraulic assembly';zone.rotation.y=w.last.jam;zone.visible=false;
  const stop=group(zone),piston=group(zone),base=group(piston),head=group(piston);
  piston.name='Exposed hydraulic spindle';
  const height=b.y-j.y,reach=Math.hypot(j.x-b.x,j.z-b.z);
  const rail=-Math.hypot(j.hook.x-j.x,j.hook.z-j.z);
  // A bent pair of hooks grips both sides of the existing gold handrail.
  box(stop,ink,0,0,0,1.12,.57,.78,.09);
  box(stop,0x147e94,0,.22,0,.85,.28,.84,.06);
  for(const k of [-1,1]){
    box(stop,steel,k*.47,0,0,.14,.64,.86,.04);
    box(stop,navy,k*.43,-.38,-.29,.18,.4,.19);
    box(stop,gold,k*.43,-.34,.29,.2,.26,.21,.03);
  }
  bake(stop);
  // Dark circular feet and a shoulder on either end of the live shaft.
  for(const k of [-1,1]){
    const g=k<0?base:head;
    rod(g,ink,0,k*.57,0,.64,.19);
    rod(g,steel,0,k*.68,0,.59,.085);
    rod(g,navy,0,k*.79,0,.52,.14);
    rod(g,gold,0,k*.44,0,.51,.09);
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      box(g,steel,.61*Math.sin(a),k*.57,.61*Math.cos(a),.115,.12,.088).rotation.y=a;
    }
  }
  rod(base,ink,0,-.92,0,.59,.15,.69);
  rod(head,0x147e94,0,.87,0,.39,.19,.5);
  bake(base);bake(head);
  // An upper bearing repeats the contact light above helmet level.
  // Broken teeth rotate with the shaft and slow before it locks shut.
  const glow=lamp(gold),shaft=rod(piston,glow,0,0,0,.41,.94);
  const rim=rod(head,glow,0,.7,0,.625,.15);
  const rotor=group(head);
  for(let i=0;i<4;i++){
    const a=i*tau/4;
    box(rotor,ink,.61*Math.sin(a),.702,.61*Math.cos(a),.29,.19,.095).rotation.y=a;
    box(rotor,steel,.658*Math.sin(a),.702,.658*Math.cos(a),.14,.12,.052).rotation.y=a;
  }
  bake(rotor);
  shaft.name='Hydraulic contact';
  const ribs=group(piston);
  for(const y of [-.29,0,.29])rod(ribs,orange,0,y,0,.452,.086);
  bake(ribs).material.emissive.setHex(0x942300);
  // Broken castings pivot at the lower ferrule. The jagged bright metal
  // along each torn edge is readable from the front and both flanks.
  const tear=[[0,.02],[.12,.32],[-.055,.45],[.125,.69],[.04,1.02]];
  const halves=[-1,1].map(side=>{
    const g=group(piston),skin=group(g);
    const arc=(y,r,h,c)=>part(skin,new T.CylinderGeometry(r,r,h,16,1,true,.025,Math.PI-.05),c,0,y,0);
    arc(.52,.57,1,0x108295);
    // Mirror winding without moving the inner wall across the spindle.
    arc(.52,.53,1,ink).scale.z=-1;
    for(const y of [.12,.91])arc(y,.59,.11,steel);
    for(const k of [-1,1]){
      for(let i=1;i<tear.length;i++){
        const [x,y]=tear[i-1],[u,v]=tear[i];
        box(skin,ivory,(x+u)/2,(y+v)/2,k*.555,.087,.04+Math.hypot(u-x,v-y),.105).rotation.z=-Math.atan2(u-x,v-y);
      }
      box(skin,ink,.38,.55,k*.42,.23,.34,.11,.04).rotation.y=k*.72;
      box(skin,gold,.412,.55,k*.46,.15,.18,.065).rotation.y=k*.72;
    }
    bake(skin);
    skin.rotation.y=side<0?Math.PI:0;
    return {g,side};
  });
  const shadow=new T.Mesh(new T.PlaneGeometry(2.8,2.2),new T.MeshBasicMaterial({
    color:ink,map:shadowMap,transparent:true,depthWrite:false,opacity:.68
  }));
  zone.add(shadow);shadow.rotation.x=-Math.PI/2;shadow.position.y=height+.045;
  // Barrel to rail, rail to pressure head. Track the authored nozzle
  // socket even at the limit of the Warden's torso swivel.
  const barrel=rod(zone,navy,0,0,0,.345,1,.29),band=rod(zone,steel,0,0,0,.36,.13);
  const neck=rod(zone,ink,0,0,0,.28,1,.34),cap=rod(zone,gold,0,0,0,.34,.12);
  const from=new T.Vector3(),to=new T.Vector3(),up=new T.Vector3(0,1,0),axis=new T.Vector3();
  function link(pipe,ring,a,b,scale){
    axis.subVectors(b,a);
    pipe.scale.set(scale,axis.length()+.05,scale);
    pipe.position.lerpVectors(a,b,.5);
    pipe.quaternion.setFromUnitVectors(up,axis.normalize());
    ring.scale.setScalar(scale);ring.position.lerpVectors(a,b,.72);
    ring.quaternion.copy(pipe.quaternion);
  }
  return near=>{
    // Pressure drives the jacket out of the moving muzzle in the last
    // few degrees of the return. The hooks catch as the jet cuts out.
    const sweeping=b.mode==='sweep'&&b.finale.on&&b.arm.step===2;
    const t=sweeping?0:b.t,fall=b.mode==='sever',f=fall?t:0;
    zone.visible=b.mode==='jam'||fall&&f<.75||sweeping&&b.arm.a<w.last.jam+.3;
    if(!zone.visible)return;
    const shut=fall?0:step(t,j.close,j.close+.18);
    const spent=step(t,j.close-.82,j.close);
    const latch=sweeping?1-step(b.arm.a-w.last.jam,0,.3):1-step(t,j.close+.31,j.close+j.withdraw);
    const drop=fall?1:step(t,.06,.33)*(1-step(t,j.close+.12,j.close+.44));
    const open=fall?1:step(t,.29,j.open)*(1-shut);
    const kick=fall?0:Math.sin(28*t)*Math.exp(-7*t);
    const split=fall?0:Math.sin(22*(t-j.open))*Math.exp(-7*Math.max(0,t-j.open))*open;
    if(!fall){
      if(rig.nozzle)zone.worldToLocal(rig.nozzle.getWorldPosition(from));
      else from.set(b.arm.h.x,b.arm.h.y,b.arm.h.z).applyAxisAngle(up,-w.last.jam).add(to.set(0,height,-reach));
    }
    stop.scale.setScalar(latch);
    stop.position.set(.28*kick-.9*f,j.hook.y-j.y+.12*kick+2*f-9*f*f,rail-1.7*f);
    stop.rotation.set(-4*f,0,.6*kick+5*f);
    if(!fall)stop.position.lerp(from,1-latch);
    piston.position.copy(stop.position);
    piston.position.z+=.4*latch;
    piston.position.multiplyScalar(1-drop);
    piston.rotation.x=-1.15*(1-drop);
    piston.scale.setScalar(.4*latch+.6*drop);
    shadow.visible=!fall;shadow.scale.setScalar(drop);
    if(!fall){
      link(barrel,band,from,stop.position,latch);
      to.set(0,.8,0).applyQuaternion(piston.quaternion).multiplyScalar(piston.scale.x).add(piston.position);
      link(neck,cap,stop.position,to,drop);
    }
    barrel.visible=band.visible=!fall&&latch>0;
    neck.visible=cap.visible=!fall&&drop>0;
    shaft.visible=ribs.visible=rim.visible=!fall;
    const spin=Math.min(t,j.close);
    rotor.rotation.y=5*(spin-Math.max(0,spin-j.close+.82)**2/1.64);
    const lit=w.jointOpen();
    glow.color.setHex(!lit?ink:near?0xfffbdc:0xffb129);
    if(lit&&!near)glow.color.g+=.27*(.5+.5*Math.sin(7*t))*(1-spent);
    for(const {g,side} of halves){
      g.position.set(side*(.12*open+3.1*f),-.51+6*f-12*f*f,-4*f);
      g.rotation.set(-6*f,side*f*4,-side*(open*(.88+.08*side)+.24*split+f*8));
    }
    head.position.set(.65*f,6*f-11*f*f,-5.4*f);head.rotation.set(5*f,0,-4*f);
    base.position.set(-1.4*f,5*f-11*f*f,-4*f);base.rotation.set(-4*f,0,4*f);
  };
}

// A narrow race fans into the sight glass and converges at the far
// ferrule. Entrained air comes in packets. Draw it in the existing batch,
// just underneath the outer pane, following the longitudinal flow.
export const bubblesPerPane=18;
export function sightBubbles(v,travel,put){
  const {q,glass}=v,s=Math.sin(q.a),c=Math.cos(q.a);
  for(let j=0;j<bubblesPerPane;j++){
    const lane=j%3,k=Math.floor(j/3);
    const t=(travel/q.l+lane/3+.032*k+.017*Math.sin(k*15+lane*4))%1;
    const x=(lane-1)*.36+.13*Math.sin(k*3.6+lane+t*6);
    const z=q.l*(.5-t),r=(.034+.036*(.5+.5*Math.sin(j*37)))*step(t,0,.09)*(1-step(t,.91,1));
    const y=.055+.159*Math.sqrt(1-(2*x/q.w)**2)+glass.position.y;
    put(q.x+x*c+z*s,y,q.z+z*c-x*s,r);
  }
}
