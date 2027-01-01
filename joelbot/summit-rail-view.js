// Hardware on the south face of the second terrace. The only moving
// foundation belongs to the traverse, never to the park collision list.
import * as T from './vendor/three.module.min.js';
import {group,box,rod,ring,bake,part} from './models.js?v=0.1731.0-dev';
import {createCannon} from './summit-cannon-art.js?v=0.1338.0-dev';

const ink=0x101f33,navy=0x253957,steel=0x48647d,alloy=0xb4cddc,
  teal=0x117887,ochre=0xc46e16,gold=0xffba23,cream=0xffefd8,copper=0xd7632a;
const pair=[-1,1],H=Math.PI/2;
// Rigid, solid-colour parts only. Keep r160 RoundedBoxGeometry's
// five-step grid indexed through bake. The bake discards UVs.
export function roundedStock(parent,color,x,y,z,w,h,d,r){
  const grid=new T.BoxGeometry(1,1,1,5,5,5),{position,normal}=grid.attributes;
  const n=new T.Vector3();
  r=Math.min(w/2,h/2,d/2,r);
  for(let i=0;i<position.count;i++){
    const a=position.getX(i),b=position.getY(i),c=position.getZ(i);
    const u=Math.sign(a),v=Math.sign(b),s=Math.sign(c);
    n.set(a-u*.1,b-v*.1,c-s*.1).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
    position.setXYZ(i,(w/2-r)*u+n.x*r,(h/2-r)*v+n.y*r,(d/2-r)*s+n.z*r);
  }
  const geo=new T.BufferGeometry().setIndex(grid.index);
  geo.setAttribute('position',position).setAttribute('normal',normal);
  return part(parent,geo,color,x,y,z);
}
function cast(g,corners){
  const m=bake(g,corners);
  m.castShadow=m.receiveShadow=true;
  return m;
}
function boss(parent,c,x,y,z,r,h){
  const disk=rod(parent,c,x,y,z,r,h);disk.rotation.x=H;return disk;
}
const lamp=color=>new T.MeshBasicMaterial({color});

export function railCannon(root,c,w){
  const {rail:r,y:Y}=c,{wall,boards,base,scale}=r,O=w.d.origin;
  const X=wall.x-O,z=wall.z+wall.d/2,W=wall.w;
  const fixed=group(root,0,Y,z),car=group(root,c.x,Y+base,c.z);
  fixed.name='Traverse · anchored girder and power rails';car.name='Traverse · drive and sliding pickup';
  // Slotted catch tray and a bright nosing flush with the near edge of
  // the carriage envelope. The two receivers remain clear above it.
  const depth=r.travel.d;
  box(fixed,ink,X,.079,depth/2,W,.158,depth);
  box(fixed,navy,X,.18,depth-.11,W,.24,.22);
  box(fixed,gold,X,.296,depth-.11,W,.068,.22);
  for(let i=0;i<103;i++){
    const x=X+W*((i+.5)/103-.5);
    box(fixed,steel,x,.171,depth/2,.18,.04,depth-.4);
    if(i%4===0)box(fixed,navy,x,.278,depth-.11,.27,.131,.25);
  }
  // Back wall, flanged I section, ground rack, and cleats into the rock.
  box(fixed,navy,X,1.2,-.56,W,2.4,1.12);
  box(fixed,steel,X,1.14,-.04,W-.18,1.83,.17);
  box(fixed,ink,X,.18,.02,W,.34,.28);
  box(fixed,ink,X,2.98,-.22,W,1.35,.62);
  for(const y of [2.39,3.59]){
    box(fixed,navy,X,y,.16,W,.23,.62);
    box(fixed,alloy,X,y+.08,.42,W,.09,.14);
    box(fixed,gold,X,y-.04,.48,W,.085,.036);
  }
  for(let i=0;i<=16;i++){
    const x=X+(i-8)*(W-.8)/16;
    box(fixed,teal,x,1.22,.046,.29,2.1,.18);
    box(fixed,alloy,x,2.98,.12,.2,1,.1);
    box(fixed,navy,x,3.53,-.38,.34,1.64,1.42);
    box(fixed,steel,x,4.27,-.34,.42,.19,1.27);
    boss(fixed,alloy,x,4.01,.34,.073,.07);
    for(const y of [.45,2])boss(fixed,alloy,x,y,.16,.056,.05);
    for(let j=0;j<6&&i<16;j++)box(fixed,steel,x+j*.44,2.21,.2,.25,.16,.2);
  }
  for(const k of pair){
    const x=X+k*(W/2-.26);
    roundedStock(fixed,navy,x,3,.35,.51,1.7,.89,.06);
    roundedStock(fixed,gold,x,3,.79,.41,1.36,.1,.04);
    for(const y of [2.61,3.34])boss(fixed,ink,x,y,.86,.109,.09);
  }
  // Two separate insulated feeds run along the plinth and return up
  // the end posts. Each supplies its own collector on the carriage.
  const contacts=boards.map(q=>{
    const k=q.id?1:-1,end=X+k*(W/2-.76),yBus=q.id?3.17:2.82;
    const power=lamp(0x62fff2),run=group(root,0,Y,z);
    run.name='Traverse · feed '+(q.id+1);
    const dx=end-q.x,mid=(q.x+end)/2;
    for(const h of [.84,1.18]){
      box(fixed,ink,mid,h,.19,Math.abs(dx),.24,.26);
      box(fixed,h<1?copper:gold,mid,h,.324,Math.abs(dx),.17,.1);
      if(h<1)continue;
      box(fixed,ink,end,(1+yBus)*.5,.26,.23,yBus-.83,.25);
      box(fixed,gold,end,(h+yBus)*.5,.4,.16,yBus-h,.08);
      box(run,power,end,(h+yBus)*.5,.45,.075,yBus-h+.1,.04);
      box(run,power,mid,h,.39,Math.abs(dx),.07,.03);
    }
    for(let j=1;j<Math.abs(dx)-1;j+=2)box(fixed,navy,end-j*k,1,.33,.13,.75,.19);
    box(fixed,ink,X,yBus,.23,W-.65,.19,.18);
    box(fixed,copper,X,yBus,.28,W-.65,.13,.13);
    box(run,power,X,yBus,.35,W-.7,.064,.04);
    box(car,ochre,1.02*k,yBus-base,-.31,.42,.23,.28);
    box(car,power,1.02*k,yBus-base,-.12,.22,.1,.12);
    // Bolt-on porcelain face, live lens and orange bezel. Once flooded
    // the face shears open to reveal burnt contacts and a hanging lead.
    const g=group(root,q.x,q.y,q.z-.35),shell=group(g),face=group(g),wreck=group(g);
    g.name='Traverse · receiver '+(q.id+1);
    // Keep the receiver lens circular while the low profile casing
    // clears the underside of the running saddle at every position.
    shell.scale.y=(q.body.h-q.y)/1.125;
    roundedStock(shell,navy,0,-.1,-.31,2.28,2.38,.65,.12);
    roundedStock(shell,cream,0,0,.001,2.17,2.03,.2,.13);
    roundedStock(shell,teal,0,0,.089,1.91,1.81,.12,.08);
    roundedStock(shell,ink,0,0,.14,1.69,1.59,.09,.07);
    roundedStock(shell,gold,0,1.03,-.11,2.32,.19,.58,.07);
    for(const i of pair)for(const j of pair)boss(shell,steel,.964*i,.866*j,.113,.06,.039);
    for(let j=-3;j<=3;j++)box(shell,steel,j*.21,-1.1,.04,.095,.19,.065);
    cast(shell,5712);
    const lens=lamp(0x5cffff);
    boss(face,ochre,0,0,.19,.79,.13);
    boss(face,navy,0,0,.26,.646,.08);
    ring(face,gold,0,0,.29,.696,.078);
    ring(face,cream,0,0,.31,.377,.046);
    for(const k of pair){
      box(face,lens,0,k*.51,.314,.14,.16,.028);
      box(face,lens,k*.51,0,.314,.16,.14,.028);
    }
    boss(face,lens,0,0,.31,.306,.075);
    cast(face,4800);
    for(const k of pair){
      box(wreck,0x49333a,k*.46,-.02,.24,.32,1.13,.11).rotation.z=k*.23;
      for(const h of [-.29,.18,.4])boss(wreck,copper,k*.41,h,.32,.105,.19);
      box(wreck,steel,k*.53,-.61,.33,.81,.23,.27).rotation.z=k*.36;
    }
    box(wreck,0x322428,-.13,-.4,.36,.15,1.22,.13).rotation.z=-.21;
    box(wreck,copper,-.24,-1,.37,.075,.22,.08).rotation.z=-.21;
    cast(wreck);
    return {q,power,face,lens,wreck};
  });
  cast(fixed,28644);
  // Drive tyres bear on the bright lower race. Each wheel's angular
  // displacement follows actual translation, including the braking ramp.
  const wheel=pair.map(k=>{
    const g=group(car,k*1.1,.48,-.02);
    boss(g,ink,0,0,0,.435,.41);
    boss(g,alloy,0,0,.21,.36,.09);
    boss(g,teal,0,0,.27,.31,.05);
    for(let j=0;j<3;j++)box(g,gold,0,0,.31,.53,.077,.055).rotation.z=j*Math.PI/3;
    boss(g,navy,0,0,.37,.126,.15);boss(g,cream,0,0,.46,.074,.08);
    cast(g);return g;
  });
  const stop=lamp(gold),saddle=group(car);
  box(saddle,navy,0,-.117,-.05,2.9,.254,2.3,.09);
  box(saddle,gold,0,-.1,1.066,2.71,.145,.105);
  for(const k of pair){
    box(saddle,steel,k*1.03,.064,.08,.23,.14,1.71);
    box(saddle,stop,k*1.13,-.11,1.13,.34,.114,.055);
    box(saddle,navy,k*1.02,.49,-.36,.39,1.14,.23);
  }
  cast(saddle);
  // Undo the initial world offset exactly once, leaving all original
  // trunnion, beacon, nozzle and power-down animations intact.
  const mount=group(car,-c.x*scale,-Y*scale,-c.z*scale);
  mount.scale.setScalar(scale);
  const machine=createCannon(mount,c);
  return {update(dt,time,blink,flick){
    car.position.x=c.x;
    for(const g of wheel)g.rotation.z=(r.home-c.x)/.435;
    stop.color.setHex(c.off?ink:r.brake>.35?0xff5426:Math.abs(r.velocity)>3?0xfff2b0:gold);
    for(const {q,power,face,lens,wreck} of contacts){
      const flash=q.dead&&q.t<.56&&Math.sin(q.t*52)>0;
      power.color.setHex(q.dead?flash?0xffb737:0x403336:0x56f1f3);
      const target=w.kit.aim?.panel===q;
      lens.color.setHex(target?0x47ff9f:w.kit.held?.c===c?gold:0x78fcff);
      if(!q.dead&&!w.kit.held)lens.color.multiplyScalar(r.feedBrightness());
      face.visible=!q.dead;wreck.visible=q.dead;
      wreck.rotation.z=q.dead?.08*Math.sin(32*q.t)*Math.max(0,1-q.t):0;
    }
    machine.update(dt,time,blink,flick,false,null,O);
  }};
}

// Full-height, two-sided pressure baffles. The gold rim and ribs
// stay within the shield's collision footprint.
export function baffle(g,b,x){
  const {w,d,h:y,thickness:h,z}=b;
  roundedStock(g,navy,x,y-h/2-.06,z,w,h-.12,d,.11);
  roundedStock(g,0x64416a,x,y-h*.48,z,w-.22,h-.51,d+.024,.09);
  // The two stout skids keep the grill up off the paving.
  for(const i of pair){
    const X=x+(w*.5-.37)*i;
    roundedStock(g,steel,X,y-h+.135,z,.72,.27,d+.13,.058);
    roundedStock(g,0x482a50,X,y-h*.5,z,.56,h-.35,d+.07,.09);
    box(g,ink,X,y-.042,z,.18,.11,d-.42);
  }
  for(const k of pair){
    const p=z+k*d*.5;
    roundedStock(g,ink,x,y-h*.49,p,w-1,h-.96,.079,.039);
    for(let j=0;j<4;j++)box(g,steel,x,y-.68-j*(h-1.33)/3,p+k*.055,w-1.2,.115,.16).rotation.x=-k*.28;
    for(const i of pair){
      box(g,alloy,x+(w*.5-.39)*i,y-h*.49,p,.17,h-.39,.11);
      for(const H of [.3,h-.34])boss(g,navy,x+(w*.5-.39)*i,y-H,p+k*.07,.056,.064);
    }
  }
  roundedStock(g,gold,x,y-.11,z,w,.22,d,.072);
  for(const i of pair)roundedStock(g,cream,x+i*(w/2-.46),y-.108,z,.38,.236,d+.02,.056);
}
