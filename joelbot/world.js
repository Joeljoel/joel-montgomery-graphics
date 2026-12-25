import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,ring,ball,bake,tube,paint} from './models.js?v=0.10.0';
import {flume,rocker,supplyView} from './demo.js?v=0.1120.0-dev-rail1163-power1228-accessors1235';

const navy=0x103866,blue=0x117ddb,mint=0x10d8bf,cream=0xfff3d8,amber=0xffbd22,
  tomato=0xff5625,clay=0xc65931,red=0x9e3222,wood=0x632e22,iron=0x292f46;
function label(parent,text,x,y,z,w,h,bg='#134375',color='#fff6d9'){
  const image=document.createElement('canvas');image.width=512;image.height=112;
  const ctx=image.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,112);
  ctx.fillStyle=color;ctx.font='900 italic 66px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(text,256,54,486);
  const map=new T.CanvasTexture(image);map.colorSpace=T.SRGBColorSpace;
  const panel=part(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);
  panel.castShadow=false;return panel;
}
// Shared Splash Heights raft hardware. The greybox operates the post
// extension independently of the floating cylinders.
export function pontoonFrame(g,b,extension){
  for(const x of [-1.72,1.72]){
    rod(g,amber,x,-.74-extension,0,.42,b.d-.3).rotation.x=Math.PI/2;
    if(extension)for(const z of [-1,1])rod(g,cream,x,-.65-extension/2,z,.18,extension+.3);
  }
}
export function pontoonTop(g,b,color){
  box(g,blue,0,-.52,0,b.w-.02,.7,b.d-.02);
  box(g,color,0,-.14,0,b.w,.28,b.d,.09);
}
export function deckMarks(g,b){
  for(const side of [-1,1]){
    if(b.car!==undefined)box(g,cream,0,.024,side*.5,1.22,.046,.25).rotation.y=-Math.PI/2-side*.5;
    else box(g,cream,side*.5,.024,0,1.22,.046,.25).rotation.y=-side*.5;
  }
  for(let i=-2;i<=2;i++)box(g,navy,i*.8,.016,b.d/2-.23,.36,.035,.4).rotation.y=.42;
}
export function palm(g,x,y,z,h){
  rod(g,0xa45d38,x,y+h/2,z,.16,h,.34);
  for(let j=0;j<7;j++){
    const a=j*2.4,r=1.33;
    const leaf=part(g,new T.SphereGeometry(1,7,4),[0x008c65,0x54c440,0x139b48][j%3],x+r*Math.cos(a),y+h+.28*Math.sin(j*5),z+r*Math.sin(a));
    leaf.scale.set(1.83,.2,.62);leaf.rotation.order='YXZ';leaf.rotation.y=-a;leaf.rotation.z=.37*Math.sin(j*5);
  }
  for(let i=-1;i<2;i++)ball(g,wood,x+i*.25,y+h-.33,z+.19,.22);
}
function beach(g,x,y,z,c){
  rod(g,cream,x,y+1.55,z,.07,3.1);
  for(let i=0;i<12;i++)part(g,new T.CylinderGeometry(.05,2.1,.88,2,1,true,i*Math.PI/6,Math.PI/6),i%2?cream:c,x,y+3.15,z);
  ball(g,cream,x,y+3.63,z,.14);
  for(const side of [-1,1]){
    const px=x+side;
    box(g,cream,px,y+.31,z+1,1.16,.27,3,.09);
    box(g,c,px,y+.48,z+1.56,.98,.15,1.78);
    box(g,c,px,y+.89,z+.18,.99,.18,1.36).rotation.x=.68;
  }
}
function resort(root,d){
  const g=group(root);
  box(g,0xe8ca83,-80,-4,-54,90,7,150);
  const names=['TOWELS','FLOAT CLUB','SUNDAES','LOCKERS','SPLASH SHOP','LEMONADE'];
  for(const side of [-1,1]){
    for(let i=0;i<10;i++){
      if(side>0&&i<2||side<0&&i>=2&&i<=8)continue;
      const z=3-i*12,top=[8,10,14,16,17,20,26,29,30,33][i];
      const x=-80+side*23,y=top-5,c=[tomato,blue,mint,amber][(i+(side>0?2:0))%4];
      const type=(side<0?'pwspgwpgsp':'sgwpwsppgw')[i];
      if(type!=='s'){
        const base=[0,0,7,7,8,12,19,19,22,22][i],soil=base+1.1;
        box(g,0xe2b279,x,soil/2-1,z,6,soil+2,12);
        if(type==='w'){
          box(g,cream,x,soil+2.7,z,6,5.4,12);
          box(g,c,x,soil+5.4,z,6.5,.35,12);
          for(let j=-4;j<=4;j+=2){
            box(g,c,x-side*3.06,soil+1.4,z+j,.16,3,1.99).rotation.x=.26;
            ring(g,cream,x-side*3.3,soil+3.3,z+j,.64,.14).rotation.y=Math.PI/2;
          }
        }else{
          box(g,0x55a84a,x,soil,z,6.2,.35,12);
          for(let j=0;j<6;j++){
            const h=1+(j*7+i)%5;
            part(g,new T.DodecahedronGeometry(1),j%2?0xcf9559:0xb97044,x+side*1.6,soil,z+j*2-5).scale.set(2.9,h+2,2.65);
            part(g,new T.IcosahedronGeometry(1,1),j%2?0x399b50:0x7bc944,x-side*2,soil+.56,z+j*2-5).scale.set(1.5,1+j%3*.5,1.75);
          }
          palm(g,x-side,soil,z-3,5+i%3);
          if(type==='p')palm(g,x-side*2,soil,z+3,7+i%4);
        }
        continue;
      }
      box(g,cream,x,top/2-1,z,6,top+2,12);
      box(g,c,x,top-.24,z,6.6,.58,11.98);
      box(g,navy,x-side*3.06,y-1,z,.18,6,10.8);
      for(let j=-4;j<=4;j+=2){
        box(g,0x42acca,x-side*3.16,y-.8,z+j,.07,4.8,1.85);
        box(g,cream,x-side*3.21,y-.2,z+j,.04,.115,1.85);
      }
      for(let j=0;j<12;j++)box(g,j%2?cream:c,x-side*3.9,y+1.8,z+j-5.5,2.3,.32,.99).rotation.z=side*.21;
      label(g,names[i%6],x-side*3.06,top-1.57,z,7.5,1.6).rotation.y=-side*Math.PI/2;
      for(const dz of [-5.5,5.5])rod(g,c,x-side*3.2,top/2,z+dz,.23,top);
    }
  }
  for(const b of d.seating)beach(g,b.x,b.y,b.z,b.c);
  // Pump-house tank and pressure pipes run up both retaining walls.
  rod(g,blue,-92,4,-10,5.1,8);
  rod(g,mint,-92,8.04,-10,4.82,.12);
  for(const y of [.4,3.7,7.9])rod(g,cream,-92,y,-10,5.24,.25);
  for(let i=0;i<8;i++)box(g,i<6?mint:cream,-92,1.3+i*.78,-4.8,1.6,.36,.15);
  label(g,'TANK 01',-92,6.62,-4.69,5.2,1.14);
  tube(g,blue,[[-88,2,-9],[-93,2,-9],[-93,7,-17],[-93,9,-24],[-93,9,-31]],.57);
  tube(g,amber,[[-83,.34,-8],[-83,.32,-14],[-84,7.4,-18],[-84,7.4,-28]],.16);
  tube(g,blue,[[-60,7,-29],[-60,7,-36],[-60,12,-49],[-60,12,-56]],.37);
  for(const [z,h,base,text] of [[-17.98,7,0,'01   POWER LIFT'],[-47.98,12,6,'02   PUMP DECK']]){
    for(const side of [-1,1]){
      const x=-80+side*3.35;
      box(g,navy,x,(base+h)/2,z+.05,.59,h-base,.29);
      for(let i=0;i<7;i++)box(g,amber,x,base+i+.36,z+.22,.59,.27,.08);
      for(let k=0;k<3;k++){
        const px=x+side*(2.5+4.5*k);
        box(g,blue,px,(base+h)/2,z,4.3,h-base-.5,.1);
        ring(g,cream,px,h-3,z+.1,1.1,.16);
        for(let j=0;j<5;j++)box(g,navy,px,h-3+j*.28-.56,z+.15,1.45,.12,.12);
      }
    }
    label(g,text,-80,h-1.15,z+.05,5.76,1.24);
  }
  for(let i=0;i<10;i++){
    const x=-98+i*4;
    box(g,i%2?blue:mint,x,3,-18.13,4,6,.23);
    box(g,i%2?blue:mint,x,6,-48.13,4,11,.23);
  }
  // Solid scenery hides the next land all the way to the crest.
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const x=-80+side*(8+i*4.4),h=8+Math.sin(i*4)*2;
    rod(g,i%2?clay:0xdc8345,x,22+h*.5,-115,2.6,h,4);
    rod(g,0xf3ae59,x,22+h-.25,-115,2.75,.6);
  }
  for(const x of [-84,-76]){
    box(g,wood,x,26,-114,1.36,8,2);
    for(const y of [22.7,27.2,29.2])box(g,iron,x,y,-114,1.54,.33,2.1);
    rod(g,amber,x,30.3,-114,.46,1.2);
  }
  box(g,wood,-80,29,-114,11.2,2.16,1.83);
  for(const side of [-1,1])label(g,'CANYON PASSAGE',-80,29,-114+side*.94,10.36,1.83,'#a33520').rotation.y=side<0?Math.PI:0;
  bake(g);
  const doors=[-1,1].map(side=>{
    const panel=group(root,-80+side*1.64,22,-114);
    for(let i=0;i<6;i++)box(panel,i%2?wood:0x914428,-1.37+i*.55,3,0,.535,6,.55);
    for(const y of [1,5])box(panel,iron,0,y,0,3.3,.24,.64);
    box(panel,amber,0,3,0,.22,5.65,.68).rotation.z=side*.55;bake(panel);return panel;
  });
  return dt=>doors.forEach((m,i)=>m.position.x+=(-80+(i?1:-1)*(d.opened?5.25:1.64)-m.position.x)*(1-Math.exp(-5*dt)));
}

function chute(root,d){
  const body=group(root),g=group(body),water=flume(body,d),net=group(body),wire=[];
  for(const b of d.posts.slice(1+d.seating.length,-d.cablePosts.length))rod(g,navy,b.x,b.h/2,b.z,b.r,b.h);
  const position=(p,a)=>[p.x+1.93*Math.cos(a)*Math.cos(p.face),p.y+1.14+1.94*Math.sin(a)+.5*p.bank*Math.cos(a),p.z-1.93*Math.cos(a)*Math.sin(p.face)];
  for(let i=0;i<=200;i++){
    const p=d.track[i];
    if(i>140&&i<164)continue;
    if(i<7||i>184||i===164)continue;
    const prev=d.track[i-1];
    if(i%4===0)tube(net,iron,Array.from({length:13},(_,k)=>position(p,k*Math.PI/12)),.047);
    for(let k=0;k<23;k++){
      const a=k*Math.PI/22;
      wire.push(...position(prev,a),...position(p,a));
      if(k<22)for(let n=0;n<3;n++){
        const m={x:prev.x+(p.x-prev.x)*n/3,y:prev.y+(p.y-prev.y)*n/3,z:prev.z+(p.z-prev.z)*n/3,face:p.face,bank:p.bank};
        wire.push(...position(m,a),...position(m,a+Math.PI/22));
      }
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(wire,3));
  const lines=new T.LineSegments(geo,new T.LineBasicMaterial({color:navy,transparent:true,opacity:.47,depthWrite:false}));
  bake(net);net.add(lines);
  for(const side of [-1,1]){
    const x=d.lift.x+side*2.21;
    rod(g,navy,x,37,-92,.3,31);
    rod(g,amber,x,53,-92,.084,5);
    box(g,side>0?tomato:mint,x+side,54.4,-92,2,1.15,.07);
    for(let j=0;j<8;j++)rod(g,cream,x,23+4*j,-92,.35,.27);
  }
  bake(g);
  const coins=d.coins.map(c=>{
    const token=group(body,c.x,c.y,c.z);
    rod(token,amber,0,0,0,.34,.12).rotation.x=Math.PI/2;
    ring(token,c.high?mint:0xffed6b,0,0,0,.33,.048);
    box(token,cream,0,0,0,.116,.39,.137);
    bake(token);return token;
  });
  return (t,hideSlides)=>{
    body.visible=!hideSlides;
    water(t);lines.material.opacity=d.ride?.24:.47;
    coins.forEach((m,i)=>{
      const c=d.coins[i];m.visible=d.ready()&&(!c.taken||c.flash>0);
      m.position.y=c.y+(c.taken?1-c.flash/.27:.09*Math.sin(t*4+i));
      m.scale.setScalar(c.taken?c.flash/.27:c.high?1.6:1);m.rotation.y=t*3;
    });
  };
}
function canyon(root){
  const g=group(root);
  box(g,0x26a9bb,-80,20.8,-162,140,.3,130);
  for(let i=0;i<38;i++){
    const a=i*.166,x=-80+Math.cos(a)*(35+11*Math.abs(Math.sin(6*a))),z=-141+Math.sin(a)*39;
    if(z> -119)continue;
    const h=9+22*Math.sin(5*a)**2;
    const mesa=group(g,x,20,z);
    for(const [base,size,r,c] of [[0,.47,7,clay],[.47,.1,5.8,0xffb35f],[.57,.32,5.35,red],[.89,.11,4.8,0xf89044]])
      part(mesa,new T.CylinderGeometry(r*.86,r*1.17,size*h,7),c,0,h*(base+size*.5),0);
    bake(mesa);
  }
  for(let i=0;i<4;i++){
    const x=-103+i*6;
    box(g,i%2?wood:clay,x,25,-148,5.6,6,6);
    box(g,wood,x,28.5,-148,6.1,1.45,6.4);
    box(g,iron,x,23.4,-144.95,1.7,2.8,.15);
    label(g,['DEPOT','GOLD RUSH','TICKETS','OUTPOST'][i],x,27.2,-144.91,5,1.13,'#5c2b1e');
  }
  for(const z of [-142,-140.6])box(g,iron,-80,26,z,52,.18,.16);
  for(let x=-105;x<=-55;x+=2){
    box(g,wood,x,25.83,-141.3,.42,.3,2.4);
    if(x%4===-1)box(g,wood,x,23.9,-141.3,.43,3.8,.44);
  }
  const carts=[0,1,2].map(()=>{
    const c=group(root);
    box(c,wood,0,.94,0,2.5,1.25,1.72,.1);
    for(const y of [.56,1.4])box(c,amber,0,y,0,2.6,.1,1.82);
    for(const x of [-.84,.84])for(const z of [-.7,.7])rod(c,iron,x,.34,z,.34,.19).rotation.x=Math.PI/2;
    bake(c);return c;
  });
  const boats=[0,1].map(()=>{
    const boat=group(root);
    box(boat,red,0,0,0,9,1.14,4,.4);
    for(const y of [1,2.55]){
      box(boat,cream,0,y,0,6.7,1.42,3.5);
      for(let i=-2;i<=2;i++)box(boat,navy,i*1.18,y,1.78,.76,.84,.08);
      box(boat,red,0,y+.77,0,7.8,.2,4);
    }
    for(const x of [-1,1])rod(boat,iron,x,4.3,0,.36,2.55);
    bake(boat);return boat;
  });
  const spouts=[[-62,-146],[-99,-130],[-74,-151]].map(([x,z])=>{
    rod(g,clay,x,22.45,z,1.25,.86,2.3);
    const spray=group(root,x,22.7,z);
    for(let j=0;j<22;j++)ball(spray,j%2?cream:0x83faff,Math.cos(j)*.31,j*.36,Math.sin(j)*.31,.26+.21*Math.sin(j*.31)**2,.68,.42);
    bake(spray);return spray;
  });
  bake(g);
  return t=>{
    carts.forEach((c,i)=>c.position.set(-80+20*Math.sin(t*.48)+i*2.77,26.08,-141.3));
    boats.forEach((b,i)=>b.position.set(-80+19*Math.sin(t*.15+i*Math.PI),21.16+.16*Math.sin(t*2+i),-161-i*8));
    spouts.forEach((m,i)=>m.scale.y=.02+Math.max(0,Math.sin(t*1.02+i*2))**3);
  };
}

// The Sun Wheel's stand, rotor and name board (v0.97: shared with the greybox Canopy installation; ferris()
// builds exactly what it did before through this).
export function sunWheelFrame(root,{x,y,z,r,floor,showName=true}){
  const stand=group(root),rim=group(root,x,y,z-3.02);
  // The open wheel turns behind the platforms. All supports are stationary.
  for(const side of [-1,1]){
    tube(stand,navy,[[x+side*7,floor,z-3.1],[x,y,z-3.1]],.29);
    ring(rim,side===1?tomato:amber,0,0,side*.17,r,.155);
    ring(rim,cream,0,0,side*.17,r-.67,.068);
  }
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,dx=Math.sin(a),dy=Math.cos(a);
    if(i%4===0){
      for(const s of [-1,1]){
        const b=a+s*Math.PI/8;
        tube(rim,s===1?amber:cream,[[r*dx,r*dy,0],[1.5*Math.sin(b),1.5*Math.cos(b),0]],.09);
      }
      ball(rim,navy,r*dx,r*dy,.12,.4);
    }
    ball(rim,cream,(r-.31)*dx,(r-.31)*dy,.21,.16);
    if(i%2===0)box(rim,amber,2.46*dx,2.46*dy,0,.39,1.3,.22).rotation.z=-a;
  }
  rod(rim,tomato,0,0,.14,2.18,.51).rotation.x=Math.PI/2;
  ring(rim,amber,0,0,.45,1.97,.18);
  if(showName)label(stand,'SUN WHEEL',x,y,z-2.33,4.65,1.24);
  return {stand,rim};
}
function ferris(root,d){
  const {x,y,z,r,floor,low,rise,run,boarding,queue,exit,apron,service,terrace}=d.sun;
  const {stand,rim}=sunWheelFrame(root,d.sun);
  const lamps=[];
  // A painted circular forecourt around the shallow boarding slope.
  const centre=z+4.6;
  rod(stand,0x36bdd0,x,floor+.02,centre,7.45,.04);
  for(const radius of [5.4,6.95,7.36])ring(stand,cream,x,floor+.045,centre,radius,.055).rotation.x=Math.PI/2;
  for(let j=0;j<24;j++){
    const a=j*Math.PI/12;
    box(stand,j%2?amber:cream,x+6.16*Math.sin(a),floor+.054,centre+6.16*Math.cos(a),.45,.035,1.08).rotation.y=a;
  }
  const slope=group(stand,x,floor+rise/2,boarding.z+2.9-run/2);
  slope.rotation.x=Math.atan2(rise,run);
  const pitch=Math.hypot(rise,run)/12;
  for(let i=0;i<12;i++)box(slope,i%2?amber:cream,0,-.04,(i-5.5)*pitch,boarding.w,.13,pitch);
  bake(slope);
  box(stand,navy,x,floor+rise/2,z+2.8,boarding.w,rise,.8);
  box(stand,navy,x,floor+.39,z,apron.w,.78,apron.d);
  box(stand,amber,x,apron.h-.04,z,apron.w,.08,apron.d);
  for(let i=-3;i<=3;i++)box(stand,cream,x+i*.8,apron.h+.002,z,.36,.014,3.6);
  for(const b of queue){
    for(let i=-2;i<=2;i++)rod(stand,navy,b.x,b.h-.77,b.z+i*1.32,.108,1.52);
    for(const height of [b.h-.45,b.h-.05])box(stand,cream,b.x,height,b.z,.24,.12,b.d);
    lamps.push(ball(root,amber,b.x,b.h+.05,b.z+2.64,.21));
  }
  label(stand,'BOARD HERE',x,low+.04,z+2.8,4,.74).rotation.x=-Math.PI/2;
  // Frame the raised timber boardwalk with a row of shaded service bays.
  for(let i=0;i<8;i++){
    const bx=-97.5+5*i;
    box(stand,navy,bx,16.35,-63.98,4.56,8.64,.06);
    for(let j=0;j<8;j++)box(stand,0x175582,bx,13+j*.89,-63.93,4.38,.69,.08);
    box(stand,cream,bx,21,-63.94,4.7,.65,.16);
    box(stand,i%2?mint:amber,bx,20.6,-63.91,4.7,.19,.18);
  }
  label(stand,'CANOPY ↑',exit.x,exit.h-1,exit.z+exit.d/2+.04,5.16,1.04);
  for(let i=0;i<3;i++)for(const side of [-1,1]){
    box(stand,navy,exit.x+side*.43,exit.h+.04,exit.z-1.34*i,1.21,.04,.29).rotation.y=-side*.56;
  }
  for(const dz of [-2.2,2.2])lamps.push(ball(root,amber,exit.x-exit.w/2,exit.h+.06,z+dz,.21));
  // Only the temporary lift remains at the old station.
  const face=service.z-service.d/2+.25;
  for(const side of [-1,1])rod(stand,navy,service.x+side*3.15,17.3,face,.18,10.6);
  box(stand,navy,service.x,18.5,face,8.6,3.4,.26);
  label(stand,'SKYWALK',service.x,19.14,face+.16,7.4,1.58);
  label(stand,'SERVICE LIFT',service.x,17.75,face+.16,7.4,1.12);
  const ready=ball(root,tomato,service.x,terrace.h-1.38,face,.46);
  bake(rim);bake(stand);
  const contacts=d.contacts.map((b,i)=>{
    const pad=box(root,amber,b.x,b.h+.025,b.z,b.w-.42,.06,b.d-.42);
    label(root,String(i+1),b.x,b.h+.08,b.z,2,1.4).rotation.x=-Math.PI/2;
    return pad;
  });
  return t=>{
    const live=d.fuse&&d.pressure;
    ready.material=paint(live&&d.court?mint:tomato);
    lamps.forEach((m,i)=>{
      const aligned=d.cars.some(b=>i<2?b.h<low+.18:d.sun.aligned(b));
      m.material=paint(!live?tomato:aligned?mint:amber);
    });
    rim.rotation.z=d.angle;
    contacts.forEach((m,i)=>m.material=paint(i<d.circuit?mint:i===d.circuit&&Math.sin(t*6)>0?0xffef65:amber));
  };
}
export function landView(scene,d,p,blocksCamera,water){
  
  const root=group(scene),doors=resort(root,d),slide=chute(root,d),wheel=ferris(root,d);
  const station=group(root),supplies=supplyView(root,station,d,scene,p);
  for(const b of d.cablePosts){
    rod(station,navy,b.x,.82,b.z,b.r,1.64);
    for(const y of [.2,1.49])rod(station,amber,b.x,y,b.z,b.r+.04,.18);
    rod(station,mint,b.x,1.73,b.z,.84,.18);
  }
  for(const [b,text] of [[d.bank,'POWER BANK'],[d.outlet,'OUTLET']]){
    rod(station,navy,b.x,1.45,b.z-.62,.09,2.9);
    label(station,text,b.x,2.65,b.z-.54,3.1,.68);
  }
  bake(station);
  const arrival=arrivalView(root,d),approach=hillsideView(root,d,water);
  const loop=palmRun(root,d,p,water,blocksCamera);
  const updateBasin=basinView(root,d),updateWorks=filterView(root,d),updateSky=skywalkView(root,d),updateFlow=aqueductView(root,d);
  const moving=d.platforms.map(b=>{
    if(b===d.ramp||b===d.sun.boarding||b===d.sun.apron||d.sun.queue.includes(b))return null;
    if(b.arrival||b.riverPart)return null;
    if(b===d.wing.bank)return group(root);
    const g=group(root,b.x,b.h,b.z),pad=b.radius,raft=d.floats.includes(b)||d.steps.includes(b);
    const elevator=b===d.finale||b===d.lift||b===d.lower||b===d.sun.service||b.car!==undefined;
    if(pad){
      rod(g,navy,0,-.35,0,1.35,.28);
      rod(g,amber,0,-.24,0,1.28,.13);
      rod(g,tomato,0,-.12,0,1.14,.23);
      for(const side of [-1,1])box(g,cream,side*.32,0,0,.8,.034,.2).rotation.y=side*.54;
    }else{
      const h=raft||elevator?.7:Math.max(2,b.h+2);
      const sand=b===d.platforms.at(-1);
      const c=sand?0xf2ab60:b===d.steps[3]?amber:raft?mint:b.car!==undefined?[tomato,amber,blue][b.car%3]:elevator?amber:(d.baths.includes(b)||b===d.wing.river)?0x2cbecc:b.name==='Splash terrace'?0xe4a368:0xffe2ab;
      if(b.car!==undefined){
        // Back rail only. The front and both sides are open for transfers.
        box(g,navy,0,-.23,-2.66,1.05,.39,.86);
        for(const side of [-1,1])rod(g,navy,side*2.38,.4,-2.28,.106,.83);
        box(g,c,0,.52,-2.28,4.93,.46,.16,.07);
        box(g,cream,0,.8,-2.28,5.08,.1,.19);
      }
      if(raft)pontoonTop(g,b,c);
      else{
        box(g,d.wing.towers.includes(b)?[0x2db9ce,0x7651bf,0xe35838,0x159486][d.wing.towers.indexOf(b)]:elevator?navy:0x287fa9,0,-h/2-.17,0,b.w-.02,h,b.d-.02);
        box(g,c,0,-.14,0,b.w,.28,b.d,.09);
      }
      if(b===d.exitLane.kickWall){
        for(let j=0;j<6;j++)box(g,j%2?cream:amber,-b.w/2-.03,-.55-j,0,.06,.85,b.d-.12);
        label(g,'← KICK',0,-1.4,b.d/2+.05,1.55,.7);
      }
      if(b===d.exitLane.retry){
        box(g,amber,0,.015,0,b.w,.045,b.d);
        for(const side of [-1,1])box(g,navy,0,.06,side*.42,1.12,.05,.24).rotation.y=-side*.59;
      }
      if(d.bankSteps.includes(b)||b.name==='Rest stop'||b.name==='Island'){
        const c=d.bankSteps.includes(b)?amber:mint;
        box(g,c,0,-.12,0,b.w+.015,.19,b.d);
        const arrows=group(g);
        if(!d.bankSteps.includes(b))arrows.rotation.y=-Math.PI/2;
        for(const side of [-1,1])box(arrows,navy,side*.32,.018,0,.83,.03,.17).rotation.y=-side*.57;
        bake(arrows);
      }
      if(raft){
        const extension=d.floats.includes(b)?d.floats.indexOf(b)*1.4:d.steps.indexOf(b)*.7;
        pontoonFrame(g,b,extension);
      }
      if(elevator){
        for(const side of [-1,1]){
          for(let i=0;i<7;i++)box(g,navy,side*(b.w*.5-.27),.025,(i-3)*b.d/7,.47,.042,b.d/14).rotation.y=.33;
          rod(g,iron,side*(b.w*.5-.32),-.58,0,.26,.85);
        }
      }
      if(raft||elevator){
        deckMarks(g,b);
      }else if(b!==d.platforms.at(-1)){
        const wood=b.name==='Splash terrace';
        if(wood)for(let i=1;i<b.d;i++)box(g,0xb47045,0,.003,i-b.d/2,b.w,.012,.026);
        if(b.w>=10)for(const side of [-1,1]){
          box(g,cream,0,.012,side*(b.d/2-.34),b.w,.026,.62);
          box(g,mint,0,.013,side*(b.d/2-.74),b.w,.029,.18);
          box(g,cream,side*(b.w/2-1),.009,0,2,.02,b.d);
        }
      }
    }
    bake(g);return g;
  });
  const lift=moving[d.platforms.indexOf(d.lift)];
  const jets=[];
  for(const x of [-1.28,1.28])for(const z of [-1.28,1.28]){
    rod(lift,iron,x,-.81,z,.34,.42,.5);
    const jet=rod(lift,new T.MeshBasicMaterial({color:0x61faff}),x,-1,z,.42,1,.025);
    jets.push(jet);
  }
  const start=group(lift,-1.31,0,-1);start.scale.setScalar(.55);
  const ignition=rocker(start,{x:0,z:0},false);
  const switches=[0,3,4].map((i,j)=>{
    const b=d.controls[i],support=group(root,b.x,b.y,b.z);support.scale.setScalar(.88);
    const local={x:0,z:0,get reject(){return b.reject}};
    const update=rocker(support,local,i===4);
    const bounds={min:{x:b.x-.9,y:b.y,z:b.z-.7},max:{x:b.x+.9,y:b.y+2.8,z:b.z+.7}};
    label(support,['POWER','RELAY','GATE'][j],0,2.86,0,2.8,.67);
    return (dt,eye)=>{
      support.visible=Math.hypot(b.x-p.x,b.z-p.z)<1.1||!blocksCamera(bounds,eye);
      update(i!==3||d.circuit===3&&d.works.guard.dead,[d.power,d.fuse,d.opened][j],dt);
    };
  });
  // Waterline marks and a guide for the travelling pontoon.
  for(const x of [-98,-90,-82,-74,-66]){
    for(let i=0;i<7;i++)box(root,i%2?cream:amber,x,5+i*.29,-30.08,.8,.12,.13);
  }
  for(const z of [-46.3,-43.7]){
    rod(root,navy,-73.75,7,z,.1,7.2).rotation.z=Math.PI/2;
    for(const x of [-77.35,-70.15])rod(root,amber,x,4,z,.16,6.3);
  }
  const bathPools=d.baths.map(b=>water(root,b,null,true));
  const mechanism=group(root);
  const turbine=group(mechanism,-87.8,9.7,-28);
  ring(turbine,navy,0,0,0,2,.18);
  for(let i=0;i<6;i++)box(turbine,amber,0,0,0,3.95,.24,.33).rotation.z=i*Math.PI/6;
  ball(turbine,tomato,0,0,0,.48);bake(turbine);
  for(const x of [-89.2,-86.4])rod(mechanism,navy,x,8.39,-28.3,.19,2.78);
  const lamps=Array.from({length:14},(_,i)=>ball(root,navy,-80+(i%2?1:-1)*2.4,.12,-8-i*.58,.145));
  const stream=group(root,-94,7.13,-36);
  for(let i=-3;i<=3;i++)tube(stream,i%2?0x37dcf9:0x91ffff,[[0,0,i*.34],[.65,-.08,i*.34],[1.32,-1,i*.36]],.205);
  bake(stream);
  // The two lower terraces have shutters.
  const barriers=[['power',-18,7],['water',-48,12]].map(([key,z,y])=>{
    const gate=group(root,-80,y,z-.1);
    for(let i=-19;i<=19;i++)box(gate,i%2?amber:cream,i,2,0,.29,4,.34);
    for(const h of [.2,3.85])box(gate,navy,0,h,0,40,.3,.39);
    bake(gate);
    return dt=>{
      gate.position.y+=((d[key]?y-4.2:y)-gate.position.y)*(1-Math.exp(-9*dt));
      gate.visible=!d[key]||gate.position.y>y-4.04;
    };
  });
  let west;
  return (s,camera)=>{
    root.visible=d.active;if(!d.active)return;
    const t=s.time;
    if(!west&&(d.combined||p.z< -74&&p.x> -100))west=canyon(root);
    approach(s,camera);updateBasin(s);arrival(p);supplies(1,undefined,undefined,false,s);loop(s,camera);west?.(t);doors(s.elapsed);slide(t,s.hideSlides);
    barriers.forEach(update=>update(s.elapsed));
    switches.forEach(fn=>fn(s.elapsed,camera.position));
    ignition(d.ready(),!!d.ascent||d.lift.h===d.height,s.elapsed);
    wheel(t);
    moving.forEach((m,i)=>{
      const b=d.platforms[i];
      m?.position.set(b.x,b.h,b.z);
      if(b===d.sun.service||b===d.finale)m.position.y+=.05;
      if(d.steps.includes(b))m.visible=!b.broken;
      if(b.car!==undefined){
        // Stowed platforms cannot form a staircase before both repairs.
        m.scale.z=b.broken?.085:1;
        if(b.broken)m.position.z-=2.45;
      }
    });
    jets.forEach((m,i)=>{
      m.visible=d.lift.h>d.lift.dock+1.1;
      m.scale.y=Math.min(d.lift.h-d.lift.dock-1,d.ascent?3+.34*Math.sin(t*42+i):.4);
      m.position.y=-1-m.scale.y/2;
    });
    mechanism.visible=!blocksCamera({min:{x:-90.4,y:7,z:-28.6},max:{x:-85.5,y:12,z:-27.7}},camera.position);
    stream.visible=d.water;stream.scale.y=7.3-d.baths[0].surface+.06*Math.sin(t*8);
    for(const update of bathPools)update(s,camera);
    updateWorks();updateSky();updateFlow();
    if(d.water)turbine.rotation.z+=s.elapsed*4;
    lamps.forEach((m,i)=>m.material=paint(d.power&&((i-t*9)%14+14)%14<10?0xeaff67:navy));
  };
}
// Painted pool-wall graphics. Share one canvas between all three facades.
function poolMural(parent){
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=384;
  const ctx=sheet.getContext('2d');
  ctx.fillStyle='#ffb263';ctx.fillRect(0,0,1024,384);
  ctx.fillStyle='#ffdf73';ctx.beginPath();ctx.arc(703,173,121,0,Math.PI*2);ctx.fill();
  for(let i=0;i<12;i++){
    const a=i*.52;
    ctx.save();ctx.translate(703,173);ctx.rotate(a);
    ctx.fillRect(-5,134,10,26);ctx.restore();
  }
  for(const [i,color] of ['#fff4d9','#51d9d4','#0eaea8','#00768c','#0d4b76'].entries()){
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,384);
    for(let x=0;x<=1024;x+=4)ctx.lineTo(x,176+i*43+37*Math.sin(x*.014+i*.7)+20*Math.sin(x*.025));
    ctx.lineTo(1024,384);ctx.fill();
  }
  ctx.strokeStyle='#fff6d9';ctx.lineWidth=5;
  for(let i=0;i<18;i++){
    ctx.beginPath();ctx.arc(26+i*55,245+66*Math.sin(i*7.5),4+i%4*4,0,Math.PI*2);ctx.stroke();
  }
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
  const paint=new T.MeshBasicMaterial({map});
  for(const [x,z,yaw,width] of [[-44,-14.91,0,31],[-29.09,0,-Math.PI/2,30],[-45,14.91,Math.PI,29]]){
    const plane=part(parent,new T.PlaneGeometry(width,9),paint,x,8.4,z);
    plane.rotation.y=yaw;plane.castShadow=false;
  }
}

// Arrival scenery is baked once. The wall faces, retail counters, roof decks
// and ramp all use the same top heights as the movement controller.
function arrivalView(root,d){
  const g=group(root),jade=0x00867f,sand=0xffdea1,peach=0xf69762;
  const court=group(root);
  poolMural(court);
  for(const b of d.district.blocks){
    const {x,z,w,d:depth,h,base,kind}=b;
    if(kind==='ticket booth'||kind==='reader'||kind==='arch post'||kind==='lintel')continue;
    const m=x> -62?court:g;
    if(kind==='ramp'){
      const angle=Math.atan2(h,w),len=Math.hypot(w,h);
      const wedge=new T.Shape();
      wedge.moveTo(-w/2,0);wedge.lineTo(w/2,0);wedge.lineTo(w/2,h);wedge.closePath();
      part(m,new T.ExtrudeGeometry(wedge,{depth,bevelEnabled:false}),jade,x,0,z-depth/2);
      const ramp=box(m,peach,x,h/2,z,len,.035,depth+.02);
      ramp.rotation.z=angle;
      for(let i=-4;i<=4;i++){
        box(m,cream,x+i,b.topAt(x+i)+.014,z,.08,.03,depth).rotation.z=angle;
      }
      for(const side of [-1,1]){
        box(m,jade,x,h/2-.09,z+side*(depth/2-.08),len,.22,.17).rotation.z=angle;
      }
      continue;
    }
    const body=(color)=>box(m,color,x,(h+base)/2,z,w,h-base,depth);
    if(kind==='garden wall'){
      body(x> -62?0xffab75:0xf1c47b);
      box(m,cream,x,h+.06,z,w,.12,depth);
      const alongX=w>depth;
      for(let j=-Math.max(w,depth)/2+2;j<Math.max(w,depth)/2;j+=4){
        const px=alongX?x+j:x,pz=alongX?z:z+j;
        ball(m,j%3?0x55b646:jade,px,h+.45,pz,2.5,1.4,2.3);
        if(j%3!==0)palm(m,px,h,pz,4.5+Math.sin(j));
      }
      for(const y of [1,1.4,5])box(m,y===1?jade:cream,x,y,z,w+.04,.16,depth+.04);
    }else if(kind==='gatehouse'){
      body(jade);
      box(m,amber,x,h-.22,z,w+.2,.44,depth+.16);
      for(let i=-1;i<=1;i++)box(m,navy,x+1.45*i,4.5,z+depth/2+.03,1.26,3,.14);
      palm(m,x,h,z,4);
    }else if(kind==='towels'){
      body(0x009da5);
      box(m,cream,x,h-.26,z,w+.22,.5,depth+.22);
      for(const side of [-1,1]){
        const face=z+side*depth/2;
        box(m,navy,x,2.34,face,8.9,3,.16);
        box(m,sand,x,1.1,face,9,.32,.72);
        for(let i=0;i<12;i++){
          box(m,i%2?tomato:cream,x-4.4+i*.8,4.1,face+side*.62,.799,.24,1.48).rotation.x=side*.22;
          for(let j=0;j<3;j++){
            const color=[mint,cream,amber,0xff6476][(i+j)%4];
            box(m,color,x-3.96+i*.72,1.44+j*.37,face+side*.1,.69,.32,.47,.075);
          }
        }
      }
      for(const side of [-1,1]){
        const face=x+side*w/2;
        label(m,'TOWEL COURT',face+side*.06,4.93,z,6.3,1.42).rotation.y=side*Math.PI/2;
        box(m,navy,face,2.18,z,.18,2.9,5.6);
        for(let i=-2;i<=2;i++){
          box(m,[tomato,cream,amber,0x48dfed,cream][i+2],face+side*.15,2.39,z+i,.12,2,.86,.05);
          box(m,blue,face+side*.22,1.62,z+i,.04,.14,.86);
        }
      }
      for(let i=-1;i<=1;i++)ring(m,i?amber:tomato,x,h+1,z+i*2.18,1,.32).rotation.y=-1.36;
    }else if(kind==='crate'){
      body(0xcf713c);
      for(const y of [.12,h-.13])box(m,amber,x,y,z,w+.04,.2,depth+.04);
      for(const side of [-1,1]){
        box(m,cream,x+side*(w/2-.29),h/2,z,.22,h+.035,depth+.055);
        box(m,cream,x,h/2,z+side*(depth/2-.29),w+.055,h+.045,.22);
      }
      for(let i=-1;i<=1;i++)box(m,navy,x+i*.46,h/2,z+depth/2+.02,.24,.34,.04);
    }else if(kind==='cabana'){
      box(m,0x058297,x,(h-.38)/2,z,w,h-.38,depth);
      for(let j=0;j<8;j++){
        box(m,j%2?cream:0xff6857,x-w/2+(j+.5)*w/8,h-.19,z,w/8,.39,depth+.04);
      }
      for(const side of [-1,1]){
        box(m,navy,x,h/2,z+side*depth/2,w-.5,h-.94,.06);
        for(const dx of [-1,1])box(m,cream,x+dx*(w/2-.53),h/2,z+side*depth/2,.54,h-.76,.12);
      }
    }else if(kind==='planter'){
      body(cream);
      box(m,jade,x,h-.25,z,w+.04,.3,depth+.04);
      for(let i=-1;i<=1;i++)ball(m,i?0x2aa14f:0x81c73a,x+i*w*.29,h+.2,z,1,.65,1);
      palm(m,x,h,z,5);
    }else if(kind==='service shelf'){
      box(m,navy,x,(h-.7)/2,z,w,h-.7,depth);
      box(m,amber,x,h-.35,z,w+.04,.7,depth+.04);
      for(let i=-3;i<=3;i++)box(m,navy,x+i,h-.35,z+depth/2+.04,.42,.7,.055).rotation.z=-.28;
      rod(m,mint,x,h+.012,z,1.4,.024);
      ring(m,cream,x,h+.04,z,1.45,.06).rotation.x=Math.PI/2;
    }else{
      body(kind==='step'?0xffc269:sand);
      if(kind==='step'){
        box(m,tomato,x,h-.37,z+depth/2+.015,w,.66,.035);
        for(const side of [-1,1])box(m,cream,x+side*.45,h+.022,z+depth/2-1,1.1,.04,.27).rotation.y=-side*.54;
      }else{
        for(let i=2;i<w;i+=4)box(m,0xf0c083,x-w/2+i,.007,z,.033,.015,depth);
        for(let i=2;i<depth;i+=4)box(m,0xf0c083,x,.008,z-depth/2+i,w,.016,.033);
      }
    }
  }
  // A compass rose at the station forks into the shop and lift paths.
  for(const [r,c,y] of [[4.1,cream,.022],[3.75,jade,.029],[3.46,mint,.038],[2.8,navy,.045],[2,amber,.053]])
    rod(g,c,-80,y,1,r,.012);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    box(g,cream,-80+Math.sin(a)*3.17,.066,1+Math.cos(a)*3.17,.18,.02,.45).rotation.y=a;
  }
  for(let i=0;i<6;i++)for(const side of [-1,1])
    box(g,jade,-74+i*2.76,.048,1+side*.34,1,.03,.25).rotation.y=side*.69;
  for(let i=0;i<9;i++)for(const side of [-1,1])
    box(court,0xda7626,-39-i*3.45,.04,-12+side*.34,1,.035,.26).rotation.y=-side*.68;
  label(court,'←  POWER BANK',-53,2.8,-14.96,7.8,1.5);
  label(court,'SERVICE  •  01',-37,6,-14.96,7.2,1.46);
  // Slanted stripe motif continues from ticket readers down the promenade.
  for(const x of [-86,-74])for(let i=0;i<9;i++)
    box(g,i%2?cream:mint,x,.028,32+i*1.5,1.3,.04,1.5);
  bake(g);bake(court);
  return p=>{court.visible=p.x> -112&&p.z> -65};
}

// Layered banks keep the service yard and the next ride out of view.
function admission(root,d,p,blocksCamera){
  const gate=group(root),flaps=[],signs=[];
  const touch=globalThis.matchMedia?.('(pointer:coarse),(max-width:720px)').matches;
  function board(x,y,z,yaw,heading,keys,pad){
    const g=group(root,x,y,z);g.rotation.y=yaw;g.scale.setScalar(.85);
    for(const side of [-1,1])rod(g,navy,side*1.36,.97,0,.078,1.94);
    box(g,cream,0,2,0,4.44,2.13,.2,.1);
    label(g,heading,0,2.47,.112,4.19,.88,'#036760');
    label(g,touch?pad:keys,0,1.52,.114,4.19,.96,'#fff2ce','#08355e');
    bake(g);
    const w=Math.abs(Math.cos(yaw))*2.17+.1,h=Math.abs(Math.sin(yaw))*2.17+.1;
    signs.push({g,bounds:{min:{x:x-w,y,z:z-h},max:{x:x+w,y:y+3.1,z:z+h}}});
  }
  // Each ticket lane has its own reader, sliding fins and canopy.
  for(const {x,z,w,d:depth,h} of d.district.booths){
    box(gate,0x0caeaa,x,(h-.6)/2,z,w,h-.6,depth,.2);
    for(const face of [-1,1]){
      box(gate,navy,x,2.34,z+face*depth/2,6.8,2.16,.12);
      for(let j=-1;j<=1;j++)box(gate,0x81dcf0,x+j*2.18,2.4,z+face*(depth/2+.075),2.03,1.89,.06);
      box(gate,cream,x,1.36,z+face*(depth/2+.2),7,.18,.7);
      label(gate,'TICKETS',x,4,z+face*(depth/2+.08),5,1.04).rotation.y=face<0?Math.PI:0;
    }
    for(let k=0;k<10;k++)box(gate,k%2?tomato:cream,x-3.6+k*.8,4.94,229,.8,.52,5.5);
  }
  // Boardwalk clock and bulbs above the turnstiles.
  const beam=d.district.clockBeam;
  box(gate,navy,beam.x,beam.h-beam.thickness/2,beam.z,beam.w,beam.thickness,beam.d,.11);
  for(let i=-7;i<=7;i++)ball(gate,i%2?cream:amber,-80+i*.51,5,229.64,.145);
  rod(gate,amber,-80,5.64,229.96,1.27,.32).rotation.x=Math.PI/2;
  rod(gate,cream,-80,5.64,230.15,1.03,.1).rotation.x=Math.PI/2;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    box(gate,navy,-80+Math.sin(a)*.84,5.64+Math.cos(a)*.84,230.22,.07,.17,.035).rotation.z=-a;
  }
  for(const a of [-1.04,.89])box(gate,navy,-80+.29*Math.sin(a),5.64+.29*Math.cos(a),230.26,.09,.65,.06).rotation.z=-a;
  ball(gate,tomato,-80,5.64,230.31,.11);
  for(const {x,z,w,h,d:depth} of d.district.readers){
    box(gate,navy,x,h/2,z,w,h,depth,.12);
    box(gate,amber,x,h-.09,z,w+.05,.18,depth+.04,.07);
    box(gate,mint,x,.89,z+depth/2+.02,.34,.16,.035);
  }
  for(const side of [-1,1]){
    const flap=group(root,-80+side*1.45,.75,229);
    box(flap,mint,-side*.67,0,0,1.29,.64,.12,.055);
    box(flap,cream,-side*.67,.29,0,1.29,.065,.14);
    flaps.push(flap);
    for(const z of [230,227,225])box(gate,0x078c80,-80+side*.36,.038,z,.86,.04,.19).rotation.y=-side*.55;
  }
  bake(gate);
  board(-76.92,0,23.25,-.24,'STEPS','Space • Jump','Tap Jump');
  board(-85.8,0,6,.25,'SPIN ZONE','F • Spin attack','Tap Spin');
  board(-73,0,-3,-.4,'TOWEL COURT →','Find the battery','Find the battery');
  board(-38,3.65,-9.9,-1,'BATTERY','E • Pick up','Tap Use');
  board(-55,0,-3.7,-1,'SERVICE STEPS','Jump up crates','Jump up crates');
  board(-54,0,12.7,-1.5,'CABANA RUN','Jump the roofs','Jump the roofs');
  board(-189,34.5,-48,.34,'PUMP START','Jump then Ctrl','Jump then Dive');
  board(-124.5,7,-7,Math.PI,'RIVER RULES','Ctrl ↓   Space ↑','Dive ↓   Jump ↑');
  board(-212,7,-8,.15,'SPRAY BAY','Stand on jets','Stand on jets');
  board(-219.4,19,-36,.38,'WALL KICK','Jump off stripes','Jump off stripes');
  board(-81,7,-28,.18,'PONTOON HOP','Space twice','Jump twice');
  board(-83.7,19,-76,-.12,'FERRY CROSSING','Jump then Shift','Jump then Dash');
  return (dt,eye)=>{
    const open=p.z<233;
    flaps.forEach((g,i)=>g.rotation.y+=((open?(i?1:-1)*-1.47:0)-g.rotation.y)*(1-Math.exp(-13*dt)));
    for(const {g,bounds} of signs){
      const dx=eye.x-g.position.x,dz=eye.z-g.position.z;
      g.visible=dx*Math.sin(g.rotation.y)+dz*Math.cos(g.rotation.y)>0&&!blocksCamera(bounds,eye);
    }
  };
}

function palmRun(root,d,p,water,blocksCamera){
  const tickets=admission(root,d,p,blocksCamera);
  const w=d.wing;
  const entry=group(root),banks=group(root),fort=group(root),run=group(root);
  const jade=0x008b72,lime=0x8ed63c,coral=0xff4359;
  function grove(g,x,y,z,i){
    for(let k=-1;k<=1;k++){
      const shrub=part(g,new T.IcosahedronGeometry(1,1),[jade,0x2eaa54,lime][k+1],x+k*1.26,y+.54,z+Math.cos(i+k));
      shrub.scale.set(1.8,1.4+.68*Math.sin(k+i),1.72);
    }
    const h=5+2*Math.sin(i*13);
    if(i%3===0)palm(g,x,y,z,h+4);
    else{
      rod(g,wood,x,y+h*.5,z,.24,h);
      for(let k=-1;k<=1;k++){
        part(g,new T.DodecahedronGeometry(1),[0x157848,0x5ebd47,0x249447][k+1],x+k*1.35,y+h+(1-Math.abs(k))*1.7,z).scale.set(2.64,3.4,2.54);
      }
    }
  }
  function arch(g,x,z,y,width,text,turn=0){
    const frame=group(g,x,y,z);frame.rotation.y=turn;
    for(const side of [-1,1]){
      rod(frame,amber,side*width/2,3.1,0,.23,6.2);
      for(const h of [.4,4.7,6])rod(frame,navy,side*width/2,h,0,.3,.28);
      ball(frame,tomato,side*width/2,6.3,0,.34);
    }
    box(frame,navy,0,5.42,0,width+.58,1.62,.36,.16);
    box(frame,amber,0,4.64,0,width+.37,.12,.42);
    label(frame,text,0,5.45,.21,width-.4,1.34);
    bake(frame);
  }
  box(entry,0xce945b,-104,2,-35,8,6,10);

  arch(entry,-80,10,1.76,12,'SPLASH HEIGHTS');
  arch(entry,-100,-24,7,9,'PALM RIVER',Math.PI/2);
  const shutter=group(root,-100,7,-24);
  for(let i=0;i<9;i++)box(shutter,i%2?jade:mint,0,.27+i*.51,0,.38,.53,11.98);
  bake(shutter);
  for(let j=0;j<4;j++)box(entry,navy,-112.1,10,-15+j*4,.23,4,3);
  box(entry,0xe8b074,-119,10,-44,14,20,4);
  box(entry,jade,-119,20,-44,14,.6,4);

  for(let i=-7;i<=7;i++)box(entry,i%2?tomato:cream,-80+i,8,8,1,.3,4);
  box(entry,navy,-80,8.5,6,15,1,.45);


  label(entry,'RIVER  ➜',-125.3,11,-21,6,1.7).rotation.y=Math.PI/2;
  bake(entry);


  const animateRiver=riverView(banks,fort,d,grove);
  for(const x of [-190]){
    const z=12;
    box(banks,cream,x,10,z,8,6,4);
    for(const side of [-1,1]){
      box(banks,navy,x,9.64,z+side*2.04,6.7,3.4,.09);
      for(let i=-3;i<=3;i++)box(banks,i%2?tomato:cream,x+i,11.8,z+side*2.8,1,.21,2).rotation.x=side*.29;
    }
    part(banks,new T.CylinderGeometry(.1,6.4,3,4),jade,x,14,z).rotation.y=.785;
  }
  for(const [x,name] of [[-208,'SPRAY BAY'],[-122,'POWER STATION']]){
    label(banks,name,x+3,9,-5.35,5.2,1.1).rotation.y=Math.PI/3;
    for(let i=-3;i<=3;i++)box(banks,i%2?amber:cream,x+i,7.04,-5.58,.99,.095,.83);
    for(const side of [-1,1])tube(banks,amber,[[x+side*2.5,6,-4.5],[x+side*2.5,7.85,-5.2],[x+side*2.5,7,-6.5]],.105);
  }
  const rings=Array.from({length:12},(_,i)=>{
    const m=group(banks);
    ring(m,[coral,amber,mint,0xa861f2][i%4],0,0,0,.74,.225).rotation.x=Math.PI/2;
    for(const side of [-1,1])box(m,cream,side*.73,.23,0,.16,.12,.36,.05);
    if(!i)guest(m,0,.06,0,.68,amber);
    bake(m);return m;
  });
  bake(banks);
  const river=water(banks,{...w.river,w:122,d:42});
  const pool=water(banks,w.pool);
  const splashPad=water(banks,{x:-139,z:12,w:17,d:10,surface:7.108});

  // The shallow splash court is wrapped by rockwork and colourful shade towers.
  box(fort,0x3acbd3,-215,7.025,-31,33,.045,51);
  for(let i=0;i<17;i++){
    grove(fort,-238,7,8-i*4,i);
    if(i<10){
      grove(fort,-233+i*4,7,-61,i);
      
    }
    if(i<6)grove(fort,-189,7,-14-i*4,i);
    part(fort,new T.DodecahedronGeometry(1),0xbe8953,-240,6,8-i*4).scale.set(6,12+7*Math.sin(i)**2,5);
  }
  for(const {x,z} of w.shades){
    const y=7;
    for(const side of [-1,1])rod(fort,amber,x+side*2,y+4,z,.19,8);
    part(fort,new T.CylinderGeometry(.3,4.3,2.6,8),coral,x,y+8,z);
    ball(fort,amber,x,y+9.6,z,.43);

    for(let i=-3;i<=3;i++)rod(fort,cream,x+i*.62,y+3.7,z+2.35,.072,1.26);
    box(fort,amber,x,y+4.33,z+2.35,4.8,.15,.16);
  }
  for(const [i,b] of w.towers.entries()){
    for(const side of [-1,1]){
      box(fort,i%2?coral:amber,b.x,b.h-.32,b.z+side*b.d/2,b.w,.58,.13);
      for(let j=-1;j<=1;j++)rod(fort,amber,b.x+side*(b.w/2-.1),(7+b.h)/2,b.z+j*(b.d/2-.3),.19,b.h-7);
    }
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      ball(fort,i%2?amber:coral,b.x+.78*Math.sin(a),b.h-3+.78*Math.cos(a),b.z+b.d/2+.1,.44,.44,.2);
    }
    ball(fort,cream,b.x,b.h-3,b.z+b.d/2+.18,.49,.49,.24);
  }
  for(const [i,b] of w.walls.entries()){
    const x=b.x+(i?-1:1)*(b.w*.5+.04);
    for(let j=0;j<8;j++)box(fort,j%2?amber:navy,x,19.26+j*.52,-34,.1,.52,10.9);
  }
  arch(fort,-208,-7,7,9,'SPRAY BAY');
  arch(fort,-180,-46,34.5,7,'PALM PLUNGE',-Math.PI/2);
  // Concentric splash markings link the landing targets to the next geyser.
  for(const j of w.jets){
    for(const r of [1.9,2.28,2.9]){
      ring(fort,r===2.28?cream:mint,j.x,j.y+.087,j.z,r,.055).rotation.x=Math.PI/2;
    }
  }
  for(let k=0;k<7;k++){
    const x=-208+Math.sin(k*.8)*1.2,z=-6-k*.65;
    for(const side of [-1,1])box(fort,cream,x+side*.36,7.069,z,.92,.035,.21).rotation.y=-side*.54;
  }
  for(const x of [-202]){
    for(let k=0;k<3;k++){
      const z=-8-5*k;
      tube(fort,k%2?coral:amber,[[x-2.5,7,z],[x-2.5,10,z],[x,12.5,z],[x+2.5,10,z],[x+2.5,7,z]],.17);
      for(let n=-1;n<=1;n++)rod(fort,0x8ceaff,x+n,9.44,z,.038,4.7);
    }
  }
  for(const [i,b] of w.towers.entries()){
    const y=b.h;
    if(i===1||i===2||i===3)continue;
    for(const side of [-1,1]){
      if(side===-1)continue;
      const x=b.x+side*(b.w/2-.22);
      for(let k=-2;k<=2;k++)rod(fort,cream,x,y+.56,b.z+k*.77,.069,1.15);
      box(fort,tomato,x,y+1.16,b.z,.18,.18,3.35);
    }
    for(let n=0;n<3;n++){
      const y=b.h-1.55-n*1.55;
      if(y<7.6)continue;
      for(const side of [-1,1])box(fort,i%2?mint:blue,b.x+side*(b.w/2-.88),y,b.z+b.d/2+.04,1.15,1.49,.12);
    }
  }
  const sprays=[...w.jets,...w.pulses].map(j=>{
    rod(fort,navy,j.x,j.y+.076,j.z,1.55,.13);
    for(const r of [.6,1.25])ring(fort,amber,j.x,j.y+.16,j.z,r,.09).rotation.x=Math.PI/2;
    const fan=group(fort,j.x,j.y+.1,j.z);
    for(let k=0;k<10;k++){
      const a=k*Math.PI*.2,s=Math.sin(a),c=Math.cos(a);
      tube(fan,k%3?0x54dbff:0xd9ffff,[[s*.52,0,c*.52],[s*.34,1,c*.34],[s*.71,1.65+.4*Math.sin(k*8),c*.71]],.085);
      ball(fan,cream,s*.75,1.9+.44*Math.sin(k*8),c*.75,.092,.13,.092);
    }
    bake(fan);return fan;
  });
  bake(fort);
  const flumeBody=group(run),slide=flume(flumeBody,w),posts=group(flumeBody);
  // The ride curls around a water tower. A striped canopy follows the actual
  // bank angle rather than cutting a straight tunnel through the bend.
  rod(run,navy,-158,14,-43,3.25,28);
  rod(run,tomato,-158,30,-43,5,7);
  for(const y of [27,30,33])rod(run,cream,-158,y,-43,5.1,.36);
  rod(run,amber,-158,35,-43,.35,3,5.4);
  label(run,'PALM PLUNGE',-163.1,31,-43,7,1.4).rotation.y=-Math.PI/2;
  const canopy=group(flumeBody);
  for(let i=148;i<=170;i++){
    const a=w.track[i],b=w.track[i+1];
    const hood=group(canopy,a.x,a.y,a.z);
    hood.rotation.y=a.face;
    const length=Math.hypot(a.x-b.x,a.z-b.z);
    const color=i%4<2?tomato:0xffac33;
    for(let k=0;k<10;k++){
      const angle=(k+.5)*Math.PI/10;
      box(hood,color,2.19*Math.cos(angle),1+2.19*Math.sin(angle),length*.5,.74,.14,length+.14).rotation.z=angle+Math.PI/2;
    }
    for(const side of [-1,1])box(hood,color,side*2.15,.9,0,.16,1.1,length+.22);
    // Flatten the canopy into one draw call.
    hood.updateMatrix();
    for(const m of [...hood.children]){
      m.applyMatrix4(hood.matrix);canopy.add(m);
    }
    canopy.remove(hood);
  }
  bake(canopy);
  // Keep the distant skyline below the sightline to the final slide.
  for(let i=0;i<16;i++){
    const x=-12+5*Math.sin(i*4.3),z=-105+i*8,h=13+10*Math.cos(i*4)**2;
    box(run,i%2?0x669cc4:0x96c8dc,x,h/2,z,6,h,7);
    for(let k=0;k<4;k++)box(run,0xc6efff,x-3.04,h-2-2*k,z,.1,.68,5.5);
  }
  for(let i=12;i<192;i+=16){
    const q=w.track[i];
    if(q.z> -5&&q.z<40)continue;
    rod(posts,navy,q.x,q.y*.5-.27,q.z,.44,q.y-.34);
    rod(posts,amber,q.x,q.y-1,q.z,.68,.56);
    if(i<65){
      box(run,0xe2ae66,q.x,4,q.z,14,6,12);
      if(i<72)grove(run,q.x,7,q.z-9,i);
    }
  }
  // Continuous terrain below the flume, with two staggered ridgelines.
  box(run,0x4caa59,-162,-4,-45,128,9,104);
  for(let i=0;i<22;i++){
    const x=-208+5*i;if(x> -149)break;
    for(const z of [-82,-73]){
      const h=12+7*Math.sin(i*1.3+z)**2+(z===-82?10:0);
      part(run,new T.DodecahedronGeometry(1),i%2?0xb27951:0xd9a269,x,4,z).scale.set(8,h,7);
      part(run,new T.IcosahedronGeometry(1,1),i%2?jade:0x3d9442,x,4+h*.88,z).scale.set(6,3.6,6);
    }

  }
  bake(posts);bake(run);
  return (s,camera)=>{
    tickets(s.elapsed,camera.position);
    shutter.position.y+=((d.power?12:7)-shutter.position.y)*(1-Math.exp(-5*s.elapsed));
    banks.visible=p.x< -98;fort.visible=p.x< -155;run.visible=p.x< -60||p.y>20;
    if(banks.visible){
      animateRiver(s.time);river(s,camera);pool(s,camera);splashPad(s,camera);
      rings.forEach((m,i)=>{
        const q=w.course(i*w.lap/rings.length+s.time*3.6),offset=Math.sin(i*12.3)*3;
        m.position.set(q.x-q.dz*offset,6.74+.07*Math.sin(s.time*3+i),q.z+q.dx*offset);
      });
    }
    flumeBody.visible=!s.hideSlides;
    if(run.visible)slide(s.time);
    if(fort.visible)sprays.forEach((m,i)=>{
      const j=w.jets[i]||w.pulses[i-w.jets.length];
      m.scale.y=(i===2?.14+.24*w.pressure():.62)+.11*Math.sin(s.time*6+i)+3.7*Math.sin(Math.PI*j.pulse)**2;
      if(j.strength)m.scale.y=.08+1.15*j.strength()+2*j.pulse;
      m.rotation.y=s.time*2.1;
    });
  };
}

function guest(g,x,y,z,r,c){
  ball(g,c,x,y+.48*r,z,.44*r,.54*r,.4*r);
  box(g,cream,x,y+1.1*r,z,1.04*r,.85*r,.8*r,.22*r);
  box(g,navy,x,y+1.09*r,z+.33*r,.9*r,.56*r,.22*r,.11*r);
  for(const side of [-1,1]){
    ball(g,mint,x+side*.18*r,y+1.1*r,z+.45*r,.065*r,.14*r,.04*r);
    ball(g,cream,x+side*.49*r,y+.51*r,z+.1*r,.16*r);
  }
  ball(g,c,x,y+1.49*r,z,.52*r,.18*r,.52*r);
}

// Clip each sand triangle at the same signed shoreline used by waterAt.
// Extrude the cuts down to the channel floor, including the fork in the inlet.
function riverBeach(g,w){
  const pos=[];
  function tri(a,b,c){
    const face=[],cut=[];
    for(const [u,v] of [[a,b],[b,c],[c,a]]){
      if(u.h>=0)face.push(u.p);
      if((u.h>=0)===(v.h>=0))continue;
      const t=u.h/(u.h-v.h),p=u.p.map((x,i)=>x+(v.p[i]-x)*t);
      face.push(p);cut.push(p);
    }
    for(let i=2;i<face.length;i++)pos.push(...face[0],...face[i-1],...face[i]);
    if(cut.length){
      const [l,r]=cut,L=[l[0],1,l[2]],R=[r[0],1,r[2]];
      pos.push(...l,...L,...r,...r,...L,...R);
    }
  }
  let row;
  for(let z=-13;z<=36;z++){
    const prev=row;row=[];
    for(let x=-229;x<=-102;x++){
      const i=row.length;
      row.push({p:[x,7,z],h:w.shore(x,z)});
      if(!i||!prev||z<=-5&&(x<=-198||x> -126))continue;
      tri(prev[i-1],row[i-1],row[i]);tri(prev[i-1],row[i],prev[i]);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
  part(group(g),geo,new T.MeshPhongMaterial({color:0xffd599,side:T.DoubleSide}));
}

function riverView(g,fort,d,grove){
  const w=d.wing,sea=0x21c6de,pink=0xff427f,green=0x168f69;
  riverBeach(g,w);
  const drums=[];
  for(const b of w.parts){
    const {kind,x,h,z,w:width,d:depth,thickness:t}=b;
    if(kind==='shop'||kind==='housing')continue;
    if(kind==='shade'){box(fort,navy,x,h-t/2,z,width,t,depth);continue}
    if(['stage','prize','stair','catch'].includes(kind)){
      const c=kind==='prize'?pink:kind==='stair'?amber:kind==='catch'?mint:blue;
      box(fort,c,x,h-(t+.12)/2,z,width,t-.12,depth);
      box(fort,cream,x,h-.06,z,width-.1,.12,depth-.1);
      for(const s of [-1,1]){
        box(fort,c,x,h+.01,z+s*(depth/2-.24),width-.3,.02,.23);
        if(kind==='stage'||kind==='prize')rod(fort,navy,x+s*(width/2-.5),(7+h-t)/2,z-depth/2+.5,.23,h-t-7);
        if(kind==='stair')box(fort,navy,x,h-1.05,z+s*(depth/2-.45),width,.85,.22);
      }
      continue;
    }
    if(kind==='drum'){
      const m=group(g,x,h,z);
      rod(m,blue,0,-.36,0,1.34,.6);
      rod(m,amber,0,-.09,0,1.38,.18);
      ring(m,cream,0,.01,0,.81,.05).rotation.x=Math.PI/2;
      bake(m);drums.push({m,b});continue;
    }
    if(kind==='chute'){
      for(const side of [-1,0,1])
        box(g,side?pink:sea,x,side?8.18:7.91,z+side*1.32,4.46,side?.55:.18,side?.24:2.7,.08).rotation.z=Math.atan(.5);
      continue;
    }
    const color=({garden:0xdb9757,step:blue,stone:green,foam:pink,partition:sea,board:mint,walk:blue,bridge:wood,pool:sea})[kind]||0xf3c886;
    box(g,color,x,h-t/2,z,width,t,depth);
    if(kind==='support'){
      for(const s of [-1,1])box(g,navy,x+s*1.6,h-t*.5,z-.51,.29,t,.09);
    }else if(kind==='garden'){
      box(g,green,x,h-.32,z,width+.22,.68,depth+.22);
      const count=Math.floor(Math.max(width,depth)/5);
      for(let i=0;i<count;i++){
        const off=(i-(count-1)/2)*5;
        const tx=x+(width>depth?off:0),tz=z+(width>depth?0:off);
        if(h<26&&!w.track.some(q=>Math.hypot(q.x-tx,q.z-tz)<6.3))
          grove(g,tx,h,tz,i);
      }
    }else if(kind==='bridge'||kind==='walk'||kind==='board'){
      const along=kind==='walk';
      for(let i=0;i<(along?width:depth);i++)
        box(g,i%2?cream:amber,along?x-width/2+i+.5:x,h+.02,along?z:z-depth/2+i+.5,along?.93:width,.04,along?depth:.93);
      if(kind==='bridge')for(const s of [-1,1])for(const v of [-1,1])
        rod(g,wood,x+s*1.76,5.1,z+v*8,.16,8.9);
    }else if(kind!=='sand'&&kind!=='pool'){
      box(g,cream,x,h-.055,z,width+.03,.11,depth+.03);
    }
  }
  for(const x of [-220,-215,-210,-205])
    grove(g,x,7,33.3,Math.abs(x));
  for(const x of [-145,-132])palm(g,x,7,-11.5,9);
  for(const x of [-130,-128,-125])grove(g,x,7,15,3);
  for(let i=0;i<6;i++)grove(g,-116+1.7*i,7,25,i);
  label(g,'HIGH DIVE',-184,14.6,56.8,11,2).rotation.y=Math.PI;
  label(g,'KIDS COVE',-139,13.25,17,8,1.7,'#d62368').rotation.y=Math.PI;
  for(const x of [-143,-135])rod(g,amber,x,10.12,17,.13,6.25);
  box(g,sea,-139,7.025,12,17,.05,10);
  for(const s of [-1,1]){
    box(g,amber,-139,7.05,12+s*5,17,.1,.16);
    box(g,cream,-139+s*8.5,7.05,12,.16,.1,10);
  }
  label(g,'SPIN  3  FLOWERS',-139,14.62,17,6,1,'#16375b').rotation.y=Math.PI;
  const vane=group(g,-145,6.68,-1);
  box(vane,amber,0,0,0,3,.11,.25);
  for(const s of [-1,1])box(vane,cream,-1.12,0,s*.34,1.2,.12,.26).rotation.y=-s*.63;
  bake(vane);
  for(const [x,z,r,c] of [[-146,9,.64,pink],[-138,15,.52,amber],[-145,16,1.13,blue],[-132,16,1,mint]])
    guest(g,x,7.05,z,r,c);
  for(const b of w.pads){
    rod(g,pink,b.x,7.09,b.z,1.15,.12);
    ring(g,amber,b.x,7.16,b.z,.84,.09).rotation.x=Math.PI/2;
  }
  for(const x of [-146,-140]){
    tube(g,x===-146?amber:pink,[[x-2,7,10],[x-1.8,10,10],[x,11,10],[x+1.8,10,10],[x+2,7,10]],.155);
    for(let i=-1;i<=1;i++)rod(g,0xacffff,x+i,8.85,10,.04,3.6);
  }
  const targets=w.targets.map(b=>{
    const m=group(g,b.x,7,b.z),fan=group(g,b.x,7,b.z);
    rod(m,blue,0,.5,0,.16,1);
    for(let i=0;i<6;i++)ball(m,i%2?pink:amber,.55*Math.cos(i*Math.PI/3),1.2+.55*Math.sin(i*Math.PI/3),0,.33);
    ball(m,cream,0,1.2,0,.45);
    for(let i=-1;i<=1;i++)tube(fan,i?sea:cream,[[0,0,0],[i*.35,2,0],[i,2.8,.2],[i*1.6,2,.55]],.09);
    bake(m);bake(fan);return {m,fan,b};
  });
  const valves=w.valves.map(({x,z,y,key},i)=>{
    const m=group(g,x,y+1.22,z);
    rod(g,navy,x,y+.6,z,.23,1.2);
    ring(m,tomato,0,0,0,.91,.15);
    for(let k=0;k<3;k++)box(m,amber,0,0,0,.14,1.7,.14).rotation.z=k*Math.PI/3;
    ball(m,cream,0,0,0,.34);
    const light=ball(group(g),mint,x,y+1.22,z,.41);
    const sign=label(g,['SPIN • INLET','SPIN • 01','SPIN • 02'][i],x,y+2.86,z,4,.88);
    if(i===1){m.rotation.y=Math.PI/2;sign.rotation.y=Math.PI/2}
    box(g,navy,x,y+.16,z,i===1?.52:2.1,.32,i===1?2.1:.52,.08);
    bake(m);return {m,key,light};
  });
  label(fort,'PULSE JETS',-204.6,31,-41.9,5,1).rotation.y=Math.PI/2;
  for(const z of [-43.7,-40.1])rod(fort,navy,-204.6,29.75,z,.079,2.5);
  rod(fort,navy,-207,30.5,-53,.09,2);
  label(fort,'STEPS',-207,31.6,-53,4,.88).rotation.y=Math.PI/2;
  label(fort,'PALM PLUNGE  ➜',-199,37,-63.6,9,1.65);
  for(const x of [-203,-195])rod(fort,navy,x,35.6,-63.6,.1,2.4);
  for(const x of [-219,-207,-195]){
    rod(fort,navy,x,20,-63,.45,28);
    rod(fort,amber,x,33,-63,.7,1);
  }
  const spring=d.sentries.find(e=>e.respawn);
  const beacon=ring(group(fort),mint,spring.home.x+spring.dx,spring.home.h+.05,spring.home.z+spring.lane,.82,.081);
  beacon.rotation.x=Math.PI/2;
  for(const [x,z,dir] of [[-201,-51,-1],[-211,-51,-1],[-222,-61,1],[-196,-61,1]]){
    const b=w.parts.find(b=>b.kind!=='garden'&&Math.abs(b.x-x)<=b.w/2&&Math.abs(b.z-z)<b.d/2);
    for(const s of [-1,1])box(fort,blue,x,b.h+.04,z+s*.35,1.18,.045,.26).rotation.y=dir*s*.68;
  }
  const sweep=group(fort,w.sweep.x,w.lookout.h+.23,w.sweep.z);
  rod(sweep,amber,0,.1,0,.33,.55);
  for(const side of [-1,1])tube(sweep,sea,[[0,.15,0],[side*1.8,.36,0],[side*w.sweep.r,0,0]],.13);
  bake(sweep);
  const rotor=group(fort,-224,13.38,-20);
  for(const s of [-1,1])tube(rotor,sea,[[0,0,0],[s,1,0],[s*2.5,0,0]],.14);
  bake(rotor);
  tube(fort,mint,[[-229.5,13,-20],[-228,12,-18],[-222,12,-17.8],[-221.3,12,-14],[-219,12,-13.7],[-211,12,-13.7],[-210.6,12,-18],[-210.5,12,-27],[-209,13,-27.7],[-209,22,-27.7],[-209,22.6,-32],[-209,22.6,-37]],.19);
  const lights=[0,1].map(i=>{
    const x=-209+(i-.5)*1.3;
    box(fort,navy,x,23.6,-39,1.27,.96,.35);
    return box(group(fort),mint,x,23.6,-38.8,1,.7,.12);
  });
  return time=>{
    beacon.visible=!!spring.dead||spring.safeUntil>time;
    beacon.scale.setScalar(.88+.19*Math.sin(time*14));
    sweep.rotation.y=-w.sweep.angle;
    vane.rotation.y=w.open*1.08;
    rotor.visible=!d.catwalk;rotor.rotation.y=-d.clock*1.7;
    for(const {m,b} of drums)m.position.z=b.z;
    for(const {m,key,light} of valves){
      light.visible=d[key];m.rotation.z+=(Number(d[key])*4-m.rotation.z)*.12;
    }
    lights.forEach((l,i)=>l.visible=w.pressure()>i);
    targets.forEach(({m,b,fan},i)=>{
      m.rotation.y=b.lit?time*4:0;
      fan.scale.y=w.show>0?1.3+.72*Math.sin(time*6+i*2):b.lit?.6:.03;
    });
  };
}

// Central Basin. The gate and extending deck use the live collision dimensions.
function basinView(root,d){
  const fixed=group(root),r=d.ramp;
  const start=r.x-r.w/2,low=r.topAt(start),rise=r.h-low;
  const profile=new T.Shape();
  profile.moveTo(0,1);profile.lineTo(r.w,1);profile.lineTo(r.w,r.h);
  profile.lineTo(r.run,r.h);profile.lineTo(0,low);profile.closePath();
  part(fixed,new T.ExtrudeGeometry(profile,{depth:r.d,bevelEnabled:false}),blue,start,0,r.z-r.d/2);
  const ramp=group(fixed,start+r.run/2,low+rise/2,r.z);
  ramp.rotation.z=Math.atan2(rise,r.run);
  const plank=Math.hypot(r.run,rise)/11;
  for(let i=-5;i<=5;i++)box(ramp,i%2?cream:mint,i*plank,.012,0,plank-.022,.024,r.d-.16);
  bake(ramp);
  for(const side of [-1,1])rod(fixed,amber,start+.15,6.68,r.z+side*1.88,.12,1.7);
  label(fixed,'POOL EXIT  ➜',r.x,10.3,r.z-1.97,4.6,.89);
  for(const x of [-93,-89])rod(fixed,navy,x,8.65,r.z-2,.08,3.3);
  const buoys=group(root);
  for(let i=0;i<12;i++){
    for(const side of [-1,1])ball(buoys,i%2?amber:cream,-92+i*2,.02,-36+side*1.05,.14);
  }
  bake(buoys);
  const frame=group(root,d.staff.x,d.staff.y,d.staff.z);
  const lever=rocker(frame,{x:0,z:0},true);
  for(const side of [-1,1]){
    const sign=label(frame,'SPIN • STAFF',0,2.95,side*.1,3.6,.72);
    if(side<0)sign.rotation.y=Math.PI;
  }
  const gate=group(root,d.shutter.x,12,d.shutter.z);
  for(let i=0;i<8;i++)box(gate,i%2?blue:mint,0,.275+.55*i,0,d.shutter.w,.54,.44);
  for(const side of [-1,1]){
    rod(fixed,amber,d.bridge.x+side*1.7,14.45,d.shutter.z,.14,4.9);
    const sign=label(fixed,'POWER PLAZA',d.bridge.x,16.9,d.shutter.z+side*.15,4,.88);
    if(side<0)sign.rotation.y=Math.PI;
  }
  const span=group(root,d.bridge.x,12,-48);
  box(span,blue,0,-.32,.5,d.bridge.w,.56,1);
  for(let i=0;i<33;i++){
    box(span,i%2?amber:cream,0,-.05,(i+.5)/33,d.bridge.w,.1,.029);
    if(i%4===2)for(const side of [-1,1])
      box(span,navy,side*.32,.012,(i+.5)/33,.83,.025,.006);
  }
  bake(span);bake(gate);bake(fixed);
  return s=>{
    buoys.position.y=d.baths[0].surface;
    lever(d.water,d.staffOpen,s.elapsed);
    gate.visible=!d.shutter.broken;gate.position.y=d.shutter.base;
    span.visible=!d.bridge.broken;span.scale.z=d.bridge.d;
  };
}

function filterView(root,d){
  const f=d.works,g=group(root),door=group(root),tile=group(root),rotor=group(root);
  for(const b of f.blocks){
    const {name,x,z,w,h,base}=b;
    if(name==='Contact')continue;
    if(name==='Rail'){
      box(g,blue,x,6,z,w,12,b.d);
      const glass=box(root,0x75dbff,x,20.5,z,w,17,.14);
      glass.material=new T.MeshPhongMaterial({color:0x91faff,transparent:true,opacity:.19,depthWrite:false});
      for(let u=-140;u<=-100;u+=5)box(g,navy,u,20.5,z,.18,17,.3);
      for(const y of [12.9,17,23,29])box(g,cream,x,y,z,w,.18,.25);
      continue;
    }
    const target=b===f.hatch?tile:b===f.door?door:b===f.rotor?rotor:g;
    const u=target===rotor?0:x,v=target===rotor?0:z;
    const c=name==='Wall'?blue:name==='Kick'?mint:name==='Floor'?0x8abee4:navy;
    box(target,c,u,(base+h)/2-.09,v,w,h-base-.18,b.d);
    box(target,name==='Wall'?navy:name==='Hatch'?tomato:name==='Floor'?0x94c8de:cream,u,h-.09,v,w,.18,b.d);
    if(['Landing','Step','Pump','Rotor','Foot','Kick'].includes(name)){
      for(let i=-2;i<=2;i++)box(target,i%2?navy:amber,u+i*w/5,h+.012,v+b.d*.5-.27,w/5,.03,.53);
    }
  }
  for(let j=0;j<6;j++)box(door,amber,-120.5,12.6+j,-88.5,1.05,.5,4.98);
  const exit=label(root,'EXIT',-121.06,18.7,-88.5,3,.86,'#00835e');
  exit.rotation.y=-Math.PI/2;
  const pumpLight=ring(root,amber,-109,18.05,-89,1.62,.105);
  pumpLight.rotation.x=Math.PI/2;
  for(const z of [-91,-86])box(g,mint,-121,15.5,z,.3,7,.18);
  box(g,mint,-121,19,-88.5,.3,.3,5);
  for(let i=0;i<6;i++){
    box(g,blue,-137,14.27,-80+i*.77,4.96,.05,.26);
    box(g,navy,-135+i*2.2,12.04,-75.1,1.72,.08,.22);
  }
  for(const s of [-1,1]){
    tube(tile,navy,[[-125.5,19.56,-80.5],[-125.5+s*.85,19.56,-81],[-125.5+s*.64,19.56,-81.6],[-125.5+s*2,19.56,-82.7]],.08);
    tube(tile,navy,[[-125.5,19.56,-80.5],[-125.5+s*.37,19.56,-79.6],[-125.5+s*2,19.56,-78.3]],.073);
  }
  tube(g,amber,[[-125,19.56,-70],[-125,19.56,-75],[-125.5,19.56,-78]],.09);
  label(g,'DIVE',-125.5,19.55,-76.5,3,1).rotation.x=-Math.PI/2;
  label(g,'01   RELAY',-130,15,-65.96,5.6,1.12);
  label(g,'02   PRESSURE',-109,17,-85.96,5.4,1.1);
  label(g,'FILTER WORKS',-99.84,18,-56,8,1.64).rotation.y=Math.PI/2;
  for(const z of [-60.1,-51.9])box(g,navy,-100.18,18,z,.38,2.25,.32);
  box(g,blue,-100.27,18.98,-56,.73,.29,8.8);
  label(g,'STAFF EXIT ➜',-100.36,17.4,-56,7.8,1.45).rotation.y=-Math.PI/2;
  label(g,'RIDE  ➜',-110,12.04,-63,4,1.3).rotation.x=-Math.PI/2;
  for(const x of [-138,-134,-130,-126,-122,-118,-114,-110,-106,-102]){
    box(g,navy,x,21,-94.92,.26,18,.26);
    for(const y of [15,23,27])ring(g,cream,x,y,-94.85,1.22,.12);
  }
  for(const y of [15,21,27])for(const side of [-139.94,-101.06])
    rod(g,mint,side,y,-79.5,.25,30).rotation.x=Math.PI/2;
  // The sweep radius is marked on the floor and leaves two clear shoulders.
  const fan=group(root,-115,12,-56);
  ring(g,cream,-115,12.025,-56,4.8,.065).rotation.x=Math.PI/2;
  box(fan,tomato,0,.45,0,9.5,.55,.54,.12);
  for(const s of [-1,1])for(let i=1;i<5;i++)box(fan,cream,i*s,.45,0,.27,.58,.56);
  rod(fan,navy,0,.45,0,.79,.94);
  rod(fan,amber,0,.98,0,.53,.14);
  ring(g,blue,-110,12.05,-71,4,.085).rotation.x=Math.PI/2;
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    box(g,amber,-110+4*Math.sin(a),12.1,-71+4*Math.cos(a),.6,.08,.26).rotation.y=a;
  }
  rod(rotor,blue,0,12.7,0,.77,1.4);
  const lights=[];
  for(const [i,text] of ['POWER','PRESSURE'].entries()){
    const z=-58+i*4;
    const sign=label(g,text,-100,16.2,z,3.96,1.07);
    sign.rotation.y=Math.PI/2;
    box(g,navy,-100.14,16.2,z,.22,1.49,4);
    lights.push(ball(root,amber,-99.92,15.27,z,.35));
    tube(g,navy,[[-100,12.04,z],[-94,12.04,z],[-90,12.04,-59+i],[-82,12.04,-59+i]],.075);
    for(let j=0;j<9;j++)lights.push(ball(root,amber,-90+j,12.11,-59+i,.126));
  }
  for(const part of [tile,door,rotor,fan,g])bake(part);
  return ()=>{
    exit.visible=f.door.broken;
    pumpLight.material=paint(d.pressure?mint:d.controls[2].reject?tomato:f.crossed?cream:amber);
    door.visible=!f.door.broken;tile.visible=!f.hatch.broken;
    fan.rotation.y=f.fan;rotor.position.set(f.rotor.x,0,f.rotor.z);
    lights.forEach((m,i)=>m.material=paint((i<10?d.fuse:d.pressure)?mint:amber));
  };
}

// Timber promenade, striped fabric and orange recovery nets. Animated sections
// use the same dimensions and travel as the corresponding playable surfaces.
function skywalkView(root,d){
  const s=d.sky,fixed=group(root),stairs=group(root),returnWay=group(root),nets=group(root);
  const fabric=[tomato,amber,mint],pink=0xf35b97,timber=0xf1ab58;
  const moving=[];
  const lamps=s.pads.map((b,i)=>{
    label(fixed,String(i+1),b.x,b.h+.05,b.z-1.65,2,1.15).rotation.x=-Math.PI/2;
    return [-1,1].map(side=>ball(root,amber,b.x+side*4.4,b.h+.05,b.z+3.5,.28));
  });
  for(const b of s.blocks){
    const {kind,x,z,w,d:depth,h}=b;
    const dynamic=kind==='shade'||kind==='lift';
    const parent=dynamic?group(root):kind==='stairs'?stairs:
      b===s.net||kind==='retry'&&x===-161?nets:
      b===s.finish||b===s.drop||kind==='bridge'&&z===-96?returnWay:fixed;
    const u=dynamic?0:x,v=dynamic?0:z,y=dynamic?0:h;
    const wide=w>depth;
    if(kind==='slope'){
      // Follow the quadratic bank with narrow ruled strips.
      for(let i=0;i<10;i++){
        const a=x-5+i,A=s.slope.topAt(a,2),B=s.slope.topAt(a+1,2);
        const face=new T.BufferGeometry();
        face.setAttribute('position',new T.Float32BufferAttribute([
          a,A,2,a+1,B,2,a+1,B-6,-24,a,A-6,-24
        ],3));
        face.setIndex([0,1,2,0,2,3]);face.computeVertexNormals();
        part(fixed,face,i===0||i===9?amber:i%2?0x169bc9:0x20b4d0);
      }
      const grade=group(fixed,x,47,z);
      grade.rotation.x=-Math.atan2(6,26);
      box(grade,navy,0,-.34,0,10,.65,Math.hypot(6,26));
      for(let j=-10;j<=10;j+=5)for(const side of [-1,1]){
        box(grade,cream,side*.52,.03,j,1.35,.05,.29).rotation.y=-side*.57;
        box(grade,amber,side*4.94,.04,j,.17,.57,5);
      }
      bake(grade);continue;
    }
    if(kind==='catch'){
      box(parent,0xb86037,u,y-.28,v,w,.49,depth);
      for(let i=0;i<=w;i++)box(parent,amber,u-w/2+i,y-.01,v,.082,.055,depth);
      for(let j=0;j<=depth;j++)box(parent,0xffcf64,u,y,v-depth/2+j,w,.047,.082);
      continue;
    }
    if(kind==='shade'||kind==='circuit'){
      const c=kind==='shade'?fabric[s.shades.indexOf(b)]:pink;
      box(parent,navy,u,y-.24,v,w,.38,depth);
      for(let j=0;j<7;j++){
        const dx=(j-3)*w/7;
        box(parent,j%2?cream:c,u+dx,y-.05,v,w/7,.105,depth);
        ball(parent,j%2?cream:c,u+dx,y-.23,v+depth/2,w/14,.32,.1);
      }
      box(parent,blue,u,y-.04,v-depth/2+.34,w+.05,.13,.68);
      if(dynamic)rod(fixed,navy,x,h-.3,-76.87,.34,w+.36).rotation.z=Math.PI/2;
    }else{
      const c=kind==='dash'?mint:kind==='retry'||kind==='lift'?amber:kind==='stairs'?blue:timber;
      box(parent,navy,u,y-.38,v,w,.48,depth);
      box(parent,c,u,y-.09,v,w,.18,depth);
      if(kind==='walk'||kind==='bridge'||kind==='court'){
        const span=wide?w:depth;
        for(let i=1;i<span;i++)box(parent,0xb46b38,u+(wide?i-span/2:0),y+.002,v+(wide?0:i-span/2),wide?.028:w,.012,wide?depth:.028);
      }
      for(const side of [-1,1]){
        box(parent,cream,u+side*(w/2-.16),y+.013,v,.27,.036,depth);
        if(kind==='dash'||kind==='lift')box(parent,navy,u+side*.55,y+.035,v,1.48,.04,.32).rotation.y=kind==='lift'?side*.61:-side*.61;
      }
      if(kind==='retry'||kind==='stairs'||kind==='dash')box(parent,cream,u,y+.018,v+depth/2-.2,w,.044,.32);
      if(kind==='bridge'){
        for(const side of [-1,1]){
          const span=wide?w:depth;
          const px=u+(wide?0:side*(w/2-.19)),pz=v+(wide?side*(depth/2-.19):0);
          box(parent,blue,px,h+.84,pz,wide?w:.15,.15,wide?.15:depth);
          for(let i=1;i<span;i+=4)rod(parent,navy,px+(wide?i-span/2:0),h+.37,pz+(wide?0:i-span/2),.095,.94);
        }
      }
    }
    if(dynamic){bake(parent);moving.push({b,parent,depth})}
  }
  // Suspension pylons straddle the upper paths. Keep the river and flumes open.
  for(const z of [-61,-9])for(const side of [-1,1]){
    const x=-140+side*4.32;
    rod(fixed,cream,x,47,z,.31,18);
    ball(fixed,tomato,x,56,z,.54);
    for(const shift of [-5,5,13])tube(fixed,navy,[[x,55.4,z],[x,49.5,z+shift]],.082);
  }
  for(const side of [-1,1]){
    tube(fixed,blue,[[-140+side*4.32,55.5,-61],[-140+side*4.32,51,-34],[-140+side*4.32,55.5,-9]],.14);
    rod(fixed,navy,-84+side*3.2,36,-76.8,.18,28);
  }
  // Stepped shade sails, round picnic tables and matching benches.
  for(const x of [-153,-143,-133]){
    for(const z of [8,18])rod(fixed,navy,x,52.6,z,.095,5.3);
    for(let j=0;j<8;j++){
      const c=j%2?cream:x===-153?tomato:x===-143?mint:amber;
      box(fixed,c,x+(j-3.5)*1.12,55.32-Math.abs(j-3.5)*.18,13,1.14,.12,11).rotation.z=j<4?.16:-.16;
    }
    for(const z of [11,16]){
      rod(fixed,navy,x,50.39,z,.15,.78);
      rod(fixed,cream,x,50.82,z,1.22,.14);
      for(const side of [-1,1]){
        box(fixed,mint,x+side*1.54,50.48,z,.54,.18,1.83);
        for(const k of [-.59,.59])rod(fixed,navy,x+side*1.54,50.23,z+k,.078,.46);
      }
    }
  }
  for(const x of [-174,-162,-157,-131])palm(fixed,x,50,17,5);
  // A distant stepped skyline beyond the lookout.
  for(let i=0;i<19;i++){
    const h=22+24*Math.sin(i*3.72)**2;
    box(fixed,i%2?0x579bb7:0x7497c1,-254+7*i,h/2,100+6*Math.sin(i),6,h,8);
    for(let j=0;j<4;j++)box(fixed,0xabefef,-254+7*i,h-2-3*j,95.96+6*Math.sin(i),5,.82,.15);
  }
  function board(g,text,x,y,z,yaw=0){
    const sign=group(g,x,y,z);sign.rotation.y=yaw;
    for(const side of [-1,1])rod(sign,navy,side*2.3,1.35,0,.095,2.7);
    label(sign,text,0,2.48,.11,5.8,1.24);
    bake(sign);
  }
  board(fixed,'SKYWALK',-84,22.6,-76.9);
  board(fixed,'BLUE EDGE',-98.6,50,-71,Math.PI/2);
  board(fixed,'SKY CIRCUIT',-94,50,-68,Math.PI);
  board(fixed,'CANOPY COURT',-134,50,1,Math.PI);
  board(stairs,'RIVER  ↓',-129,50,12,-Math.PI/2);
  board(fixed,'POUND + SLIDE',-161,50,2);
  board(fixed,'JUMP + DASH',-173,44,-34);
  board(fixed,'EAST  ➜',-171,44,-98);
  board(returnWay,'LAGOON  ↓',-80,44,-80,Math.PI);
  for(const g of [fixed,stairs,nets,returnWay])bake(g);
  return ()=>{
    lamps.forEach((pair,i)=>{
      const lens=paint(i<s.cleared?mint:i===s.cleared?amber:navy);
      for(const bulb of pair)bulb.material=lens;
    });
    stairs.visible=!s.stairs[0].broken;nets.visible=!s.net.broken;returnWay.visible=!s.finish.broken;
    for(const {b,parent,depth} of moving){
      parent.position.set(b.x,b.h,b.z);parent.scale.z=b.d/depth;
    }
  };
}

function aqueductView(root,d){
  const fixed=group(root);
  const outlet=d.spillSwitch;
  const pad=group(root,outlet.x,outlet.y,outlet.z);
  rod(pad,navy,0,.04,0,2,.08);
  ring(pad,mint,0,.13,0,1.65,.11).rotation.x=Math.PI/2;
  label(pad,'SPIN · PLAZA',0,.15,0,3,.86).rotation.x=-Math.PI/2;
  for(const side of [-1,1]){
    rod(pad,side<0?blue:amber,0,1.7,side*2,.12,3.4);
    label(pad,'PLAZA SPILLWAY',side*.02,3.7,0,5,1).rotation.y=side*Math.PI/2;
  }
  bake(pad);
  const routes=[
    [[-88.65,19.7,-81],[-88.65,18.9,-84],[-87,18.88,-88.6],[-80,18.88,-88.6],[-80,18.7,-86]],
    [[-73.7,20.7,-86],[-73.7,19,-89.45],[-70,18.9,-89.45],[-66,18.9,-89.45],[-66,18.7,-87]]
  ];
  // Match the blue and gold branches on the map, pipes and valve wheels.
  const sign=group(fixed,-89.6,22.6,-77.5);
  box(sign,navy,0,1.62,0,5.4,2.28,.17);
  for(const side of [-1,1])rod(sign,cream,side*2.4,.44,0,.09,.88);
  const branches=d.sluices.map((v,i)=>{
    const c=i?amber:0x188cff,b=v.deck,x=b.x-1.65,z=b.z;
    const u=i?1.28:-1.28;
    box(sign,c,u,1.22,.13,2.52,.16,.08);
    label(sign,i?'2   LIFT':'1   FERRY',u,2.14,.14,2.4,.68);
    ring(sign,c,u,1.21,.23,.38,.09);
    tube(fixed,c,routes[i],.21);
    const pipe=new T.CatmullRomCurve3(routes[i].map(a=>new T.Vector3(...a)));
    const lights=Array.from({length:7},(_,j)=>{
      const q=pipe.getPointAt((j+1)/8);
      return ball(root,navy,q.x,q.y+.18,q.z,.14);
    });
    rod(fixed,c,x,b.h+.62,z,.16,1.26);
    const wheel=group(root,x,b.h+1.27,z+.21);
    ring(wheel,c,0,0,0,.76,.128);
    for(let j=0;j<3;j++)box(wheel,cream,0,0,0,.09,1.46,.1).rotation.z=j*Math.PI/3;
    label(fixed,String(i+1),x,b.h+1.27,z+.35,.56,.56);
    bake(wheel);
    return ()=>{
      wheel.rotation.z=-v.fill*Math.PI*2+(v.reject?.45*Math.sin(v.reject*Math.PI/.44):0);
      lights.forEach((m,j)=>m.material=paint(v.fill*7>j?mint:navy));
    };
  });
  bake(fixed);bake(sign);
  return ()=>{pad.visible=d.ready()&&d.pierOpen;branches.forEach(update=>update())};
}

// South approach greybox. All park geometry is procedural.
function hillsideView(root,d,water){
  const e=d.entry,g=group(root),stone=0xd6a271,sand=0xf9d799,jade=0x008779;
  const pools=[e.dive,e.wave,e.canopyPool].map(b=>water(root,b));
  // The same sign reads from the entrance and from the spillway pool.
  const pad=d.finale;
  const tower=group(g,pad.x,0,pad.z-3.7);
  for(const side of [-1,1]){
    rod(tower,navy,side*3.6,4,0,.24,8);
    for(let i=0;i<5;i++)rod(tower,i%2?cream:amber,side*3.6,1.4+i,0,.27,.5);
  }
  box(tower,navy,0,6.6,0,8.3,3.3,.45);
  label(tower,'FINALE LIFT',0,7.28,.25,7.7,1.42);
  label(tower,'FINALE LIFT',0,7.28,-.25,7.7,1.42).rotation.y=Math.PI;
  const poolSign=group(tower,-3.6,3.8,1.95);
  poolSign.rotation.y=-Math.PI/2;
  box(poolSign,navy,0,0,0,4.4,1.72,.23);
  label(poolSign,'SPIN HERE',0,0,.14,4.18,1.4);
  const beacon=ball(root,amber,pad.x,8.65,pad.z-3.7,.58);
  let previous=null,status;
  const halo=ring(root,amber,pad.x,.14,pad.z,2.27,.12);
  halo.rotation.x=Math.PI/2;
  for(let j=0;j<3;j++)for(const side of [-1,1])
    box(g,navy,pad.x-5.5+j*.82,.04,pad.z+side*.32,.94,.07,.23).rotation.y=side*.7;
  const shutters=[],lamps=[];
  const lock=label(root,'NEEDS CANOPY',-51.18,3.2,90,7,1.48,'#992823');
  lock.rotation.y=-Math.PI/2;
  for(const b of e.blocks){
    const {x,z,w,d:depth,h,base,kind}=b;
    if(kind==='gate'||kind==='shutter'||kind==='flap')continue;
    if(kind==='spillway'){
      const angle=Math.atan(.5),len=Math.hypot(depth,depth*.5);
      for(let j=0;j<12;j++){
        const top=b.topAt(x,z-5.5+j);
        box(g,stone,x,top/2-.24,z-5.5+j,w,top,1);
      }
      box(g,0x31ceef,x,h-3-.12,z,w,.28,len).rotation.x=angle;
      for(const side of [-1,1])box(g,cream,x+side*2.4,h-3+.14,z,.28,.52,len).rotation.x=angle;
      continue;
    }
    if(kind==='returnSpan'){
      const high=b.topAt(x-w/2),low=b.topAt(x+w/2);
      const len=Math.hypot(b.run,high-low),theta=Math.atan2(high-low,b.run);
      box(g,wood,x,(low+high)/2-.19,z,len,.38,depth).rotation.z=-theta;
      for(const side of [-1,1]){
        const px=x+side*(w/2-.25);
        box(g,wood,px,b.topAt(px)-.19,z,.56,.38,depth);
        box(g,amber,x,(low+high)/2+.04,z+side*2.32,len,.1,.26).rotation.z=-theta;
        for(const dx of [-4,0,4]){
          const top=b.topAt(x+dx);
          rod(g,wood,x+dx,(top+base)/2-.12,z+side*2,.22,top-base);
        }
      }
      continue;
    }
    if(kind==='wheelBank'){
      const len=Math.hypot(b.run,h),angle=Math.atan2(h,b.run);
      box(g,stone,x,h/2-2,z,len,4,depth).rotation.z=angle;
      box(g,sand,x,h/2-.09,z,len,.18,depth).rotation.z=angle;
      for(const side of [-1,1]){
        box(g,amber,x,h/2+.09,z+side*(depth/2-.24),len,.22,.3).rotation.z=angle;
        box(g,sand,x+side*(w/2-.25),side>0?h-.1:-.1,z,.55,.2,depth);
      }
      continue;
    }
    if(kind==='ramp'){
      // Long trail ramp onto the relay court: flat top at the west end, then a steady fall east.
      const run=28,rise=h,theta=Math.atan2(rise,run);
      box(g,sand,x-(w/2-1),h-.2,z,2,.4,depth);
      box(g,sand,x+1,h/2-.2,z,Math.hypot(run,rise),.42,depth).rotation.z=-theta;
      for(const side of [-1,1])box(g,amber,x+1,h/2+.24,z+side*(depth/2-.15),Math.hypot(run,rise),.3,.3).rotation.z=-theta;
      const at=px=>12*Math.max(0,Math.min(1,(-30-px)/28));
      for(let i=0;i<=4;i++)if(at(-58+i*7)>1)rod(g,stone,-58+i*7,at(-58+i*7)/2-.2,z,.9,at(-58+i*7));
      for(let i=0;i<9;i++)box(g,i%2?amber:cream,-58+i*3.4,at(-58+i*3.4)+.04,z-depth/2+.5,.9,.05,.5);
      continue;
    }
    if(kind==='gateRamp'){
      const theta=Math.atan2(7,11.5);
      box(g,sand,x,3.28,z,w,.42,Math.hypot(7,11.5)).rotation.x=theta;
      for(const side of [-1,1])box(g,amber,x+side*5.2,3.68,z,.3,.38,13.52).rotation.x=theta;
      continue;
    }
    if(kind==='mesh'){
      box(g,jade,x,12.5,z,w,9,.6);
      for(let i=-16;i<=16;i++)box(g,navy,x+i*.5,6.05,z,.047,4,.1);
      for(let i=0;i<9;i++)box(g,i?navy:amber,x,4.08+i*.5,z,w,i?.05:.22,.11);
      for(const side of [-1,1])box(g,cream,x+side*.63,5.37,z+.28,1.78,.31,.1).rotation.z=side*.58;
      label(g,'DIVE UNDER',x,7.28,z+.32,6,1.14);
      for(let i=0;i<3;i++)for(const side of [-1,1])
        box(g,0xaffff7,x+side*.61,1.36,z+3-3*i,1.67,.09,.3).rotation.y=-side*.58;
      for(const side of [-1,1])tube(g,amber,[[x+side*4,1,z+3],[x+side*4,1,z-5],[x+side*4,3,z-11]],.1);
      continue;
    }
    if(kind==='deck'){
      // Timber deck on posts standing in the pool.
      box(g,wood,x,h-.2,z,w,.4,depth);
      for(const sx of [-1,1])for(const sz of [-1,1])rod(g,0x7a5230,x+sx*(w/2-.3),(h+base)/2,z+sz*(depth/2-.3),.22,h-base);
      continue;
    }
    const hill=kind==='ridge';
    box(g,hill?stone:kind==='panel'?navy:kind==='roof'?jade:kind==='pool'?0x20adbd:0xd88d50,x,(h+base)/2-.08,z,w,h-base-.16,depth);
    box(g,hill?0x449655:kind==='panel'?amber:kind==='roof'?tomato:kind==='pool'?mint:sand,x,h-.08,z,w,.16,depth);
    if(hill){
      const wide=w>depth,L=Math.max(w,depth);
      for(let i=0;i<L;i+=5){
        const a=x+(wide?i-L/2+2:0),c=z+(wide?0:i-L/2+2);
        const r=Math.min(2.65,Math.min(w,depth)*.48);
        part(g,new T.DodecahedronGeometry(1),i%2?0xc18a58:0xe8b57c,a,h-1,c).scale.set(r+1,3+(i%3),r+1);
        part(g,new T.IcosahedronGeometry(1,1),i%2?0x269866:0x6baf3f,a,h+1.55,c).scale.set(r+1,1.9,r+1);
        if(i%15===0)palm(g,a,h+1,c,4+i%4);
      }
      for(const y of [1,5.5,9.6])if(y<h-.3)box(g,y===5.5?jade:cream,x,y,z,w+.045,.18,depth+.045);
    }
    if(kind==='path'){
      box(g,cream,x,h+.014,z+depth/2-.28,w,.04,.51);
      if(z>105)for(const side of [-1,1])box(g,jade,x+side*(w/2-.34),h+.032,z,.23,.04,depth-.2);
    }
  }
  function sign(x,y,z,text,yaw=0){
    const frame=group(g,x,y,z);frame.rotation.y=yaw;
    for(const s of [-1,1])rod(frame,navy,s*2.41,1.25,0,.095,2.5);
    box(frame,cream,0,2.25,0,5.8,1.55,.26);
    label(frame,text,0,2.25,.15,5.52,1.27,'#006864');
    bake(frame);
    return frame;
  }
  sign(-75,0,221,'JUMP ↑');sign(-86,2,204,'SPIN • ATTACK');
  sign(-59,2,200,'JUMP TWICE',-Math.PI/2);
  sign(-42,4.65,171,'JUMP + DIVE');sign(-42,4.65,141,'EXIT ←');
  sign(-86,4.65,128,'JUMP + DASH');
  sign(-75,4.65,128,'OR SPIN IN AIR');
  sign(-80,3.25,109,'PLAZA →');
  label(g,'BASIN PLAZA',-64,9,116.05,10,1.9);
  label(g,'POWER PLAZA',-75,6.6,45,9,1.6);
  for(const zz of [183,174,114,108])for(const side of [-1,1]){
    const a=zz>120?-37:-64;
    rod(g,amber,a+side*(zz>120?7.65:5.72),6,zz,.23,11);
  }
  for(const [x,y,z,width] of [[-80,4.65,124,20],[-37,4.65,144,16],[-80,3.25,116.4,20]]){
    for(let i=0;i<width;i++)box(g,i%2?amber:cream,x-width/2+i+.5,y-.06,z,1,.18,.46);
  }
  // Park directory, live branch indicators and glazed feeder lines.
  label(g,'BASIN CONTROL',-68,6.04,71.08,10.4,1.18);
  ring(g,amber,-68,3.28,71.18,1,.2);
  const hub=ball(root,navy,-68,3.28,71.2,.77,.77,.19);
  for(const [i,b] of e.gates.entries()){
    const east=i>1;
    const arch=group(g,b.x,0,b.z);arch.rotation.y=east?-Math.PI/2:0;
    for(const s of [-1,1]){
      box(arch,stone,s*5.1,5,0,1.33,10,2.25);
      box(arch,cream,s*5.1,8.23,0,1.6,.48,2.5);
    }
    box(arch,navy,0,10,0,11.6,3,2.3);
    label(arch,['1  PALM RIVER','2  FILTER WORKS','3  CANOPY','4  AQUEDUCT'][i],0,10,1.19,10.6,1.92);
    const gate=group(root,b.x,0,b.z);gate.rotation.y=arch.rotation.y;
    for(let j=-5;j<=5;j++)box(gate,j%2?amber:tomato,j*.89,4.36,0,.65,8.72,1.06);
    for(const y of [1,7.7])box(gate,navy,0,y,0,10,.4,1.24);
    bake(gate);bake(arch);shutters.push(gate);
    const x=-68+(i<2?-3.7:3.7),y=i%2?1.7:4.46;
    tube(g,amber,[[x,y,71.14],[(x-68)/2,y,71.14],[-68,3.28,71.14]],.105);
    const faces=['•','→','✓'].map((mark,j)=>label(root,(i+1)+' '+mark,x,y,71.38,2.68,1.25,['#475674','#bc5a05','#008565'][j]));
    const beacon=ball(root,navy,b.x,12,b.z,.85);
    lamps.push({faces,beacon});
  }
  for(const side of [-1,1]){
    const x=-68+side*4;
    box(g,navy,x,.04,80,1.44,.08,18);
    tube(g,side<0?tomato:blue,[[x,.1,89],[x,.1,77],[x,.1,72],[x,.8,71]],.27);
    for(let i=0;i<8;i++)box(g,cream,x,.12,72+i*2,1.52,.06,.09);
  }
  for(const x of [-115,-106,-85,-56])for(const z of [62,95]){
    if(x===-85&&z===62)continue;
    rod(g,stone,x,.48,z,1.82,.96);palm(g,x,.9,z,5.4);
    for(let j=0;j<6;j++)ball(g,j%2?jade:0x72ad3e,x+1.3*Math.sin(j),1,z+1.3*Math.cos(j),.83);
  }
  for(const x of [-115,-108,-99]){
    rod(g,cream,x,1.85,92,.12,3.7);rod(g,x===-108?amber:tomato,x,3.9,92,.3,.93,2.68);
    box(g,wood,x,.63,92,4,.52,1.6);
  }
  for(const x of [-101,-98,-95,-92,-89]){
    tube(g,0x75ecff,[[x,1.2,74],[x,1.85,75.2],[x,-.1,77]],.18);
  }
  // Interior flume alignment study. Only the crossing is exposed here.
  const curve=[[-120,21,61],[-100,18,57],[-89,16,60],[-75,15,58],[-58,14,62],[-43,13,72]];
  tube(g,tomato,curve,1.75);
  for(const [x,y,z] of curve.slice(1,-1)){
    rod(g,navy,x,y/2,z,.4,y-1);rod(g,amber,x,y-2,z,.85,.52);
  }
  // Gate 4 intake. Keep the blue feed visible around both turns.
  const pipe=[[-48,1,86],[-31,1,86],[-31,1,104],[-29.5,1,104],[-10.5,7,104],[3,7,104]];
  tube(g,blue,pipe,.35);
  for(const [x,y,z] of pipe)ball(g,amber,x,y,z,.46);
  label(g,'AQUEDUCT →',-30.1,3,90,7,1.5).rotation.y=-Math.PI/2;
  label(g,'← WATER PORTAL',-35,3,112.92,8,1.5).rotation.y=Math.PI;
  label(g,'SKYWALK EXPRESS',3.6,11.8,108,8,1.24).rotation.y=-Math.PI/2;
  for(let i=-9;i<=9;i++)rod(g,i%3?0x31cce8:0xb3faff,2.9,8.46,108+i*.52,.3,5);
  for(let i=0;i<3;i++)ring(g,i===1?cream:blue,2-i*.6,7.1,108,3.55,.2).rotation.y=Math.PI/2;
  for(let i=0;i<3;i++)for(const side of [-1,1])
    box(g,blue,-7+i*2,6.04,108+side*.5,1.6,.05,.3).rotation.y=side*.68;
  // Gate 3 cues, Canopy Court shade and the one-way ledge.
  sign(-28,0,70,'SUN WHEEL →',-Math.PI/2);
  sign(-32,0,84,'WHEEL ←',Math.PI);
  sign(d.sun.x+6,d.sun.floor,d.sun.z+11,'BOARD ←',-Math.PI/2);
  label(g,'CANOPY ↓',e.overlook.x,e.overlook.h-1,51.94,4.4,1.2).rotation.y=Math.PI;
  label(g,'CANOPY COURT ↓',e.overlook.x,13.4,36.08,9.4,1.9);
  label(g,'← PLAZA',e.courtDeck.x,e.courtDeck.h+2.1,36.08,6.2,1.45);
  sign(e.ledge.x,e.ledge.h,49.8,'PLAZA ↓',Math.PI/2);
  sign(-35,0,46,'PLAZA ←',Math.PI/2);
  label(g,'PLAZA →',-35.93,2.6,60,4.8,1.18).rotation.y=Math.PI/2;
  {
    const b=e.courtDeck;
    for(const sx of [-1,1])for(const sz of [-1,1])rod(g,cream,b.x+sx*(b.w/2-.5),b.h+2.1,b.z+sz*(b.d/2-.5),.14,4.2);
    box(g,tomato,b.x,b.h+4.3,b.z,b.w+.6,.18,b.d+.6);
  }
  // Gate 2 trail cues, staff gate and one-way flap.
  sign(-57,0,40,'FILTER WORKS ↑');sign(-57,0,22,'FILTER WORKS →');
  label(g,'← SKYWALK LIFT',-55,14.5,-55.9,8,1.6);
  sign(-16,0,24,'FILTER WORKS ↑',-Math.PI/2);sign(e.trunk,0,-54.6,'FILTER WORKS ←');
  // The way back is the staff bridge, signed once it opens.
  const exitSign=sign(-67,12,-52.5,'STAFF EXIT ↓',-Math.PI/2);
  // Floor chevrons lead from the wave pool toward Gate 2 until Filter Works is done.
  const chevrons=[];
  for(let i=0;i<7;i++){
    const t=i/6,x=-80+22*t,z=78-26*t,c=group(root,x,.06,z);
    c.rotation.y=Math.atan2(22,-26);
    for(const side of [-1,1])box(c,i%2?amber:tomato,side*1.15,0,-.8,3.4,.1,.8).rotation.y=side*.7;
    bake(c);chevrons.push(c);
  }
  bake(g);
  return (s,cam)=>{
    exitSign.visible=d.staffOpen;
    const guide=d.wing.returned&&!(d.fuse&&d.pressure);
    chevrons.forEach((c,i)=>c.visible=guide&&Math.sin(s.time*5-i*.9)>-.3);
    for(const update of pools)update(s,cam);
    lock.visible=!d.court;
    const missing=d.liftLock();
    if(previous!==missing){
      previous=missing;
      if(status){root.remove(status);status.material.map.dispose();status.material.dispose();status.geometry.dispose()}
      status=label(root,missing?'LOCKED · '+missing:'READY · SPIN',pad.x,5.82,pad.z-3.42,7.65,1.21,missing?'#952b25':'#007455');
      beacon.material=hub.material=halo.material=paint(missing?amber:mint);
    }
    poolSign.visible=!missing;
    halo.position.y=pad.h+.14;
    beacon.scale.setScalar(missing ? .46 : .65+.1*Math.sin(s.time*6));
    for(const [i,m] of shutters.entries()){
      m.position.y=9*e.open[i];m.visible=e.open[i]<1;
      const state=[d.wing.returned,d.fuse&&d.pressure,d.court,d.ready()][i]?2:e.open[i]>0?1:0;
      lamps[i].faces.forEach((face,j)=>face.visible=j===state);
      lamps[i].beacon.material=paint([navy,amber,mint][state]);
    }
  };
}
