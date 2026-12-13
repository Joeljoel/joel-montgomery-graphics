import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,ring,ball,bake,tube,paint} from './models.js?v=0.10.0';
import {flume,rocker,supplyView} from './demo.js?v=0.10.0';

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
function palm(g,x,y,z,h){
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
      if(side<0&&(i===2||i===3))continue;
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
  tube(g,blue,[[-88,2,-9],[-86,2,-9],[-86,7,-17],[-86,10,-24],[-86,10,-31]],.57);
  tube(g,amber,[[-83,.34,-8],[-83,.32,-14],[-84,7.4,-18],[-84,7.4,-28]],.16);
  tube(g,blue,[[-63,7,-29],[-63,7,-36],[-63,12,-49],[-67,12,-56]],.37);
  for(const [z,h,base,text] of [[-17.98,7,0,'01   POWER LIFT'],[-47.98,12,6,'02   PUMP DECK'],[-63.98,19,12,'03   SUN WHEEL']]){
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
  const g=group(root),water=flume(root,d),net=group(root),wire=[];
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
    const token=group(root,c.x,c.y,c.z);
    rod(token,amber,0,0,0,.34,.12).rotation.x=Math.PI/2;
    ring(token,c.high?mint:0xffed6b,0,0,0,.33,.048);
    box(token,cream,0,0,0,.116,.39,.137);
    bake(token);return token;
  });
  return t=>{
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

function ferris(root,d){
  const stand=group(root),rim=group(root,-80,18,-63);
  for(const side of [-1,1]){
    tube(stand,navy,[[-80+side*4.6,12,-63.6],[-80,18,-63.6]],.38);
    ring(rim,side===1?tomato:amber,0,0,side*.23,6,.17);
  }
  ring(rim,cream,0,0,0,5.45,.09);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    box(rim,j%2?amber:cream,0,0,0,.11,12,.11).rotation.z=a;
    ball(rim,cream,6*Math.sin(a),6*Math.cos(a),.25,.19);
  }
  rod(rim,navy,0,0,.3,1.57,.68).rotation.x=Math.PI/2;
  ring(rim,amber,0,0,.66,1.37,.12);
  label(stand,'SUN WHEEL',-80,18,-62.21,3.4,.88);
  bake(rim);bake(stand);
  const spray=group(root,d.nozzle.x,12,d.nozzle.z);
  rod(root,navy,d.nozzle.x,12.06,d.nozzle.z,1.32,.12);
  ring(root,mint,d.nozzle.x,12.14,d.nozzle.z,1.16,.1).rotation.x=Math.PI/2;
  for(let i=0;i<9;i++){
    const a=i*2.4;
    tube(spray,i%3?0x32dcff:0xc7ffff,[[.75*Math.sin(a),0,.75*Math.cos(a)],[.34*Math.sin(a)+.25,1.5,.34*Math.cos(a)-.2],[.85*Math.sin(a)+1.15,3.8+i%4*.54,.85*Math.cos(a)-.94]],.12);
  }
  bake(spray);
  const terminal=group(root,-74.35,20,-63.64);
  ring(terminal,navy,0,0,0,1.04,.2);
  const lamp=rod(terminal,amber,0,0,0,.86,.19);
  lamp.rotation.x=Math.PI/2;
  box(terminal,cream,0,.27,.13,.24,.79,.075).rotation.z=-.48;
  box(terminal,cream,0,-.27,.13,.24,.79,.075).rotation.z=-.48;
  const contacts=d.contacts.map((b,i)=>{
    const pad=box(root,amber,b.x,b.h+.025,b.z,b.w-.42,.06,b.d-.42);
    label(root,String(i+1),b.x,b.h+.08,b.z,2,1.4).rotation.x=-Math.PI/2;
    return pad;
  });
  return t=>{
    lamp.material=paint(d.combined?mint:d.pressure&&Math.sin(t*6)>0?0xfff777:amber);
    rim.rotation.z=d.angle;
    spray.visible=d.fuse;spray.scale.y=.94+.1*Math.sin(t*9);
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
  const loop=palmRun(root,d,p,water,blocksCamera);
  const moving=d.platforms.map(b=>{
    if(b===d.wing.bank)return group(root);
    const g=group(root,b.x,b.h,b.z),pad=b.radius,raft=d.floats.includes(b)||d.steps.includes(b);
    const elevator=b===d.lift||b===d.lower||b.car!==undefined;
    if(pad){
      rod(g,navy,0,-.35,0,1.35,.28);
      rod(g,amber,0,-.24,0,1.28,.13);
      rod(g,tomato,0,-.12,0,1.14,.23);
      for(const side of [-1,1])box(g,cream,side*.32,0,0,.8,.034,.2).rotation.y=side*.54;
    }else{
      const h=raft||elevator?.7:Math.max(2,b.h+2);
      const sand=b===d.platforms.at(-1);
      const c=sand?0xf2ab60:raft?mint:b.car!==undefined?[tomato,amber,blue][b.car%3]:elevator?amber:(d.baths.includes(b)||b===d.wing.river)?0x2cbecc:b.name==='Splash terrace'?0xe4a368:0xffe2ab;
      if(b.car!==undefined){
        box(g,navy,0,-.32,-2.12,1,.35,1.2);
        for(const side of [-1,1]){
          box(g,c,side*1.82,.27,0,.16,.64,3.54,.07);
          box(g,cream,side*1.82,.61,0,.18,.12,3.55);
        }
      }
      box(g,d.wing.towers.includes(b)?[0x2db9ce,0x7651bf,0xe35838,0x159486][d.wing.towers.indexOf(b)]:raft?blue:elevator?navy:0x287fa9,0,-h/2-.17,0,b.w-.02,h,b.d-.02);
      box(g,c,0,-.14,0,b.w,.28,b.d,.09);
      if(raft){
        const extension=d.floats.includes(b)?d.floats.indexOf(b)*1.4:d.steps.indexOf(b)*.7;
        for(const x of [-1.72,1.72]){
          rod(g,amber,x,-.74-extension,0,.42,b.d-.3).rotation.x=Math.PI/2;
          if(extension)for(const z of [-1,1])rod(g,cream,x,-.65-extension/2,z,.18,extension+.3);
        }
      }
      if(elevator){
        for(const side of [-1,1]){
          for(let i=0;i<7;i++)box(g,navy,side*(b.w*.5-.27),.025,(i-3)*b.d/7,.47,.042,b.d/14).rotation.y=.33;
          rod(g,iron,side*(b.w*.5-.32),-.58,0,.26,.85);
        }
      }
      if(raft||elevator){
        for(const side of [-1,1])box(g,cream,side*.5,.02,0,1.22,.046,.25).rotation.y=-side*.5;
        for(let i=-2;i<=2;i++)box(g,navy,i*.8,.016,b.d/2-.23,.36,.035,.4).rotation.y=.42;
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
      update(i!==3||d.circuit===3,[d.power,d.fuse,d.opened][j],dt);
    };
  });
  const pools=d.baths.map(b=>water(root,b));
  const mechanism=group(root);
  const turbine=group(mechanism,-87.8,9.7,-28);
  ring(turbine,navy,0,0,0,2,.18);
  for(let i=0;i<6;i++)box(turbine,amber,0,0,0,3.95,.24,.33).rotation.z=i*Math.PI/6;
  ball(turbine,tomato,0,0,0,.48);bake(turbine);
  for(const x of [-89.2,-86.4])rod(mechanism,navy,x,8.39,-28.3,.19,2.78);
  const lamps=Array.from({length:14},(_,i)=>ball(root,navy,-80+(i%2?1:-1)*2.4,.12,-8-i*.58,.145));
  const routeLights=Array.from({length:13},(_,i)=>ball(root,navy,-85+i*.4,12.12,-56-i*.22,.125));
  const supply=tube(root,0x04baf6,[[-68,18.23,-60],[-68,18.3,-63],[-71,18.28,-63],[-74,18.26,-63]],.23);
  const stream=group(root,-94,7.13,-36);
  for(let i=-3;i<=3;i++)tube(stream,i%2?0x37dcf9:0x91ffff,[[0,0,i*.34],[.65,-.08,i*.34],[1.32,-1,i*.36]],.205);
  bake(stream);
  // Slatted shutters follow the three locked terrace edges.
  const barriers=[['power',-18,7],['water',-48,12],['combined',-64,19]].map(([key,z,y])=>{
    const gate=group(root,-80,y,z-.1);
    for(let i=-19;i<=19;i++)box(gate,i%2?amber:cream,i,2,0,.29,4,.34);
    for(const h of [.2,3.85])box(gate,navy,0,h,0,40,.3,.39);
    bake(gate);
    return dt=>gate.position.y+=((d[key]?y-4.2:y)-gate.position.y)*(1-Math.exp(-9*dt));
  });
  let west;
  return (s,camera)=>{
    root.visible=d.active;if(!d.active)return;
    const t=s.time;
    if(!west&&(d.combined||p.z< -74))west=canyon(root);
    supplies();loop(s,camera);west?.(t);doors(s.elapsed);slide(t);
    barriers.forEach(update=>update(s.elapsed));
    switches.forEach(fn=>fn(s.elapsed,camera.position));
    ignition(d.combined,!!d.ascent||d.lift.h===d.height,s.elapsed);
    wheel(t);
    moving.forEach((m,i)=>{
      const b=d.platforms[i];
      m.position.set(b.x,b.h,b.z);
    });
    jets.forEach((m,i)=>{
      m.visible=d.lift.h>23.1;
      m.scale.y=Math.min(d.lift.h-23,d.ascent?3+.34*Math.sin(t*42+i):.4);
      m.position.y=-1-m.scale.y/2;
    });
    mechanism.visible=!blocksCamera({min:{x:-90.4,y:7,z:-28.6},max:{x:-85.5,y:12,z:-27.7}},camera.position);
    stream.visible=d.water;stream.scale.y=7.3-d.baths[0].surface+.06*Math.sin(t*8);
    supply.visible=d.pressure;
    routeLights.forEach((m,i)=>m.material=paint(d.fuse&&((i-t*9)%13+13)%13<10?0xfff35e:navy));
    pools.forEach(draw=>draw(s,camera));
    if(d.water)turbine.rotation.z+=s.elapsed*4;
    lamps.forEach((m,i)=>m.material=paint(d.power&&((i-t*9)%14+14)%14<10?0xeaff67:navy));
  };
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
  for(const side of [-1,1]){
    const x=-80+side*8;
    box(gate,0x0caeaa,x,2.3,29,8,4.6,4,.2);
    for(const face of [-1,1]){
      box(gate,navy,x,2.34,29+face*2,6.8,2.16,.12);
      for(let j=-1;j<=1;j++)box(gate,0x81dcf0,x+j*2.18,2.4,29+face*2.075,2.03,1.89,.06);
      box(gate,cream,x,1.36,29+face*2.2,7,.18,.7);
      label(gate,'TICKETS',x,4,29+face*2.08,5,1.04).rotation.y=face<0?Math.PI:0;
    }
    for(let k=0;k<10;k++)box(gate,k%2?tomato:cream,x-3.6+k*.8,4.94,29,.8,.52,5.5);
  }
  for(const x of [-84,-81.45,-78.55,-76]){
    box(gate,navy,x,.62,29,.53,1.24,1.8,.12);
    box(gate,amber,x,1.21,29,.58,.18,1.84,.07);
    box(gate,mint,x,.89,29.92,.34,.16,.035);
  }
  for(const side of [-1,1]){
    const flap=group(root,-80+side*1.45,.75,29);
    box(flap,mint,-side*.67,0,0,1.29,.64,.12,.055);
    box(flap,cream,-side*.67,.29,0,1.29,.065,.14);
    flaps.push(flap);
    for(const z of [30,27,25])box(gate,0x078c80,-80+side*.36,.038,z,.86,.04,.19).rotation.y=-side*.55;
  }
  bake(gate);
  board(-76.92,0,23.25,-.24,'STEPS','Space • Jump','Tap Jump');
  board(-84.6,0,4,.25,'SPIN ZONE','F • Spin attack','Tap Spin');
  board(-72,0,-5,-.36,'BATTERIES','E • Pick up','Tap Use');
  board(-201,28.5,-48,.34,'PUMP START','Jump then Ctrl','Jump then Dive');
  board(-124.5,7,-7,Math.PI,'RIVER RULES','Ctrl ↓   Space ↑','Dive ↓   Jump ↑');
  board(-212,7,-8,.15,'SPRAY BAY','Stand on jets','Stand on jets');
  board(-219.4,19,-36,.38,'WALL KICK','Jump off stripes','Jump off stripes');
  board(-89,7,-28,.18,'PONTOON HOP','Space twice','Jump twice');
  board(-83.7,19,-76,-.12,'FERRY CROSSING','Jump then Shift','Jump then Dash');
  return (dt,eye)=>{
    const open=p.z<33;
    flaps.forEach((g,i)=>g.rotation.y+=((open?(i?1:-1)*-1.47:0)-g.rotation.y)*(1-Math.exp(-13*dt)));
    for(const {g,bounds} of signs)g.visible=!blocksCamera(bounds,eye);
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

  box(entry,cream,-80,4,51,44,12,7);
  arch(entry,-80,10,1.76,12,'SPLASH HEIGHTS');
  for(const side of [-1,1]){
    box(entry,0xf9af60,-80+side*15,3,28,6,8,40);
    for(let i=0;i<9;i++)grove(entry,-80+side*14,6.7,10+i*4.4,i);
    for(const [z,h] of [[22,.88],[16,1.76]]){
      box(entry,tomato,-80+side*6,h-.51,z+.03,11.99,.78,.08);
      box(entry,cream,-80+side*.45,h+.035,z-1,1.1,.04,.27).rotation.y=-side*.54;
    }
  }
  arch(entry,-100,-24,7,9,'PALM RIVER',Math.PI/2);
  const shutter=group(root,-100,7,-24);
  for(let i=0;i<9;i++)box(shutter,i%2?jade:mint,0,.27+i*.51,0,.38,.53,11.98);
  bake(shutter);
  box(entry,0xffc96a,-106,9,-8,12,16,20);
  box(entry,tomato,-106,17,-8,13,.7,21);
  for(let j=0;j<4;j++)box(entry,navy,-112.1,10,-15+j*4,.23,4,3);
  box(entry,0xe8b074,-113,10,-46,26,20,8);
  box(entry,jade,-113,20,-46,26,.6,8);
  box(entry,cream,-128,10,-18,4,20,13);
  // A shaded entrance frames the first reveal of the wheel.
  for(const side of [-1,1]){
    const x=-80+side*9;
    box(entry,jade,x,4,10,5,7,6);
    box(entry,amber,x,7.8,10,5.5,.55,6.5);
    for(let i=0;i<3;i++)box(entry,navy,x+1.42*(i-1),4.3,13.03,1.22,3,.14);
    palm(entry,x,8,10,4);
  }
  for(let i=-7;i<=7;i++)box(entry,i%2?tomato:cream,-80+i,8,8,1,.3,4);
  box(entry,navy,-80,8.5,6,15,1,.45);
  for(let i=0;i<4;i++)grove(entry,-127,7,-21+i*4,i);

  label(entry,'RIVER  ➜',-125.3,11,-21,6,1.7).rotation.y=Math.PI/2;
  bake(entry);


  for(const side of [-1,1]){
    const points=[],indices=[],rim=[];
    for(const [i,q] of w.loop.entries()){
      const nx=-side*q.dz,nz=side*q.dx;
      const edge=side<0&&q.x>=-208&&q.x<=-122?Math.min(12,Math.abs(q.z-12)/Math.max(.01,Math.abs(nz))):12;
      for(const [r,y] of [[4.98,1],[4.98,7],[5.3,7],[5.3,6.96],[8,6.96],[8,7.05],[12,7.05]])
        points.push(q.x+nx*Math.min(r,edge),y,q.z+nz*Math.min(r,edge));
      if(i)for(let k=1;k<7;k++){
        const n=i*7+k;
        indices.push(n-8,n-7,n,n-8,n,n-1);
      }
      rim.push([q.x+nx*5.07,7,q.z+nz*5.07]);
      // Mark the walkable edge and leave both boarding areas open.
      const rx=q.x+nx*8,rz=q.z+nz*8;
      if(rz> -4||rx< -126&&rx> -198){
        if(i%3===0)rod(banks,navy,rx,7.52,rz,.073,1.1);
        if(i){
          const prev=w.loop[i-1];
          const dx=rx-prev.x+side*prev.dz*8,dz=rz-prev.z-side*prev.dx*8;
          box(banks,amber,rx-dx/2,8,rz-dz/2,.15,.15,Math.hypot(dx,dz)+.05).rotation.y=Math.atan2(dx,dz);
        }
      }
      if(i%5||i===256)continue;
      const x=q.x+nx*10.7,z=q.z+nz*10.7;
      // The inside of a tight bend can approach the opposite channel.
      if((z<0&&(x< -195||x> -130))||w.nearest(x,z).dist<9.8)continue;
      grove(banks,x,7,z,i);
      if(side===-1&&z>14&&w.nearest(x,z).dist>10.2)part(banks,new T.DodecahedronGeometry(1),0xa97752,x,6,z).scale.set(2.7,7+i%4,2.7);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(indices);geo.computeVertexNormals();
    part(root,geo,new T.MeshPhongMaterial({color:0xf6cb8a,side:T.DoubleSide}));
    tube(banks,cream,rim,.115);
  }
  box(banks,0x59ac59,-165,4,12,86,6,3);
  for(const x of [-140,-190]){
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
    bake(m);return m;
  });
  bake(banks);
  const river=water(banks,w.river,w.loop);

  // The shallow splash court is wrapped by rockwork and colourful shade towers.
  box(fort,0x3acbd3,-215,7.025,-31,33,.045,51);
  for(let i=0;i<17;i++){
    grove(fort,-236,7,8-i*4,i);
    if(i<10){
      grove(fort,-233+i*4,7,-61,i);
      
    }
    if(i<11)grove(fort,-189,7,-14-i*4,i);
    part(fort,new T.DodecahedronGeometry(1),0xbe8953,-240,6,8-i*4).scale.set(6,12+7*Math.sin(i)**2,5);
  }
  for(const [x,z,y] of [[-230,-14,7],[-230,-44,7],[-204,-54,7]]){
    for(const side of [-1,1])rod(fort,amber,x+side*2,y+4,z,.19,8);
    part(fort,new T.CylinderGeometry(.3,4.3,2.6,8),coral,x,y+8,z);
    ball(fort,amber,x,y+9.6,z,.43);
    box(fort,navy,x,y+3,z,5,.33,5);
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
  arch(fort,-192,-46,28.5,7,'PALM PLUNGE',-Math.PI/2);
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
  for(const x of [-224,-202]){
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
  const sprays=w.jets.map(j=>{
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
  const slide=flume(run,w);
  for(let i=12;i<192;i+=16){
    const q=w.track[i];
    rod(run,navy,q.x,q.y*.5-.27,q.z,.44,q.y-.34);
    rod(run,amber,q.x,q.y-1,q.z,.68,.56);
    if(i<160){
      box(run,0xe2ae66,q.x,4,q.z,14,6,12);
      if(i<118)grove(run,q.x,7,q.z-9,i);
    }
  }
  // Continuous terrain below the flume, with two staggered ridgelines.
  box(run,0x4caa59,-162,-4,-45,128,9,104);
  for(let i=0;i<22;i++){
    const x=-208+5*i;
    for(const z of [-71,-57]){
      const h=12+7*Math.sin(i*1.3+z)**2+(z===-71?10:0);
      part(run,new T.DodecahedronGeometry(1),i%2?0xb27951:0xd9a269,x,4,z).scale.set(8,h,7);
      part(run,new T.IcosahedronGeometry(1,1),i%2?jade:0x3d9442,x,4+h*.88,z).scale.set(6,3.6,6);
    }
    if(i>3&&i<14)grove(run,x,6,-20,i);
  }
  bake(run);
  return (s,camera)=>{
    tickets(s.elapsed,camera.position);
    shutter.position.y+=((d.power?12:7)-shutter.position.y)*(1-Math.exp(-5*s.elapsed));
    banks.visible=p.x< -98;fort.visible=p.x< -155;run.visible=p.x< -84||p.y>20;
    if(banks.visible){
      river(s,camera);
      rings.forEach((m,i)=>{
        const q=w.course(i*w.lap/rings.length+s.time*3.6),offset=Math.sin(i*12.3)*3;
        m.position.set(q.x-q.dz*offset,6.74+.07*Math.sin(s.time*3+i),q.z+q.dx*offset);
      });
    }
    if(run.visible)slide(s.time);
    if(fort.visible)sprays.forEach((m,i)=>{
      const j=w.jets[i];
      m.scale.y=.62+.17*Math.sin(s.time*6+i)+3.7*Math.sin(Math.PI*j.pulse)**2;
      m.rotation.y=s.time*2.1;
    });
  };
}
