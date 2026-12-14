import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,ring,ball,tube,bake,paint} from './models.js?v=0.10.0';

function label(parent,text,x,y,z,w,h,bg='#134375',color='#fff6d9'){
  const image=document.createElement('canvas');image.width=512;image.height=112;
  const ctx=image.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,112);
  ctx.fillStyle=color;ctx.font='900 italic 60px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(text,256,54,486);
  const map=new T.CanvasTexture(image);map.colorSpace=T.SRGBColorSpace;
  const panel=part(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}),x,y,z);
  panel.castShadow=false;return panel;
}

export function greyboxView(scene,d){
  const O=d.origin,g=group(scene,O,0,0),live=group(scene,O,0,0);
  const white=0xfff5dc,blue=0x136480,navy=0x1d2b4f,amber=0xffac18,mint=0x2fd49c,tomato=0xf16d45;
  const palette={entry:0xf1ba76,hub:0xffdfa6,fountain:0x19bcbf,gap:0x487c90,bank:0xa8c979,wall:0xc79064,
    step:0xffc93c,mouth:0xffdfa6,shutter:navy,parapet:0xe8c38f,channel:0x9c7b5c};
  for(const b of d.platforms){
    if(b.kind==='float'||b.kind==='flume')continue;
    box(g,palette[b.kind]??white,b.x-O,b.h-b.thickness/2,b.z,b.w,b.thickness,b.d);
  }
  // Fountain and plaza paving cues.
  rod(g,white,0,9.1,0,3.5,.25);rod(g,0x40d9ee,0,9.25,0,3,.15);rod(g,blue,0,10,0,.32,1.8);
  for(const radius of [10,11])ring(g,blue,0,8.05,0,radius,.15).rotation.x=Math.PI/2;
  for(let x=-32;x<=32;x+=2)box(g,white,x,8.04,-21.8,1,.08,.4);
  // Placeholder outlines: Palm runout pool west, wave pool east, elevator foot (later slices).
  box(g,0x7fd3e0,-20,8.03,8,12,.06,8);box(g,0x7fd3e0,20,8.03,-6,14,.06,10);
  box(g,navy,13,8.6,19,4,1.2,4);label(g,'ELEVATOR · NEXT',13,10.4,16.9,4.6,1);
  // Closed mouths, signed.
  label(g,'PALM RIVER',-33.4,15,1,8,1.6).rotation.y=Math.PI/2;
  label(g,'FILTER WORKS',33.4,15,9,8,1.6).rotation.y=-Math.PI/2;
  for(const s of d.shutters)for(let j=-4;j<=4;j+=2)box(g,j%4?amber:tomato,s.x-O,12,s.z+j,.4,8,.5);
  // Level gauge on the west gap wall: stage marks at each water height.
  box(g,white,-32.9,4.5,-36,.1,9,2);
  for(const [i,y] of d.levels.entries())if(i){
    box(g,i===1?amber:mint,-32.8,y,-36,.12,.25,2.4);
    label(g,i===1?'PUMP 1':'PUMP 2',-32.7,y+.6,-36,2.4,.55).rotation.y=Math.PI/2;
  }
  label(g,'BANK LIP',-32.7,d.heights.bank+.6,-36,2.4,.55,'#3b6b2a').rotation.y=Math.PI/2;
  // Control diagram and the two stand-in valves.
  box(g,navy,-20,10.5,-19.4,12,5,.3);
  label(g,'BASIN FILL · TEST VALVES',-20,12.4,-19.2,11,1.1);
  const lamps=[];
  for(const v of d.valves){
    const x=v.x-O;
    rod(g,navy,x,8.6,v.z,.45,1.2);
    const wheel=ring(live,amber,x,9.5,v.z+.1,.8,.12);
    lamps.push({wheel,lamp:ball(live,navy,x,11.2,v.z-2.2,.35)});
    label(g,v.n===1?'1 PALM RIVER':'2 CANOPY',x,10.2,v.z-2.18,3.6,.7);
    tube(g,v.n===1?amber:mint,[[x,8.2,v.z],[x,8.2,-21.6],[x,6,-22.4],[x,1,-22.6]],.18);
  }
  // Flume corridor (no ride yet): lit tunnel portal, underpass beyond Palm River's mouth,
  // and the alongside run in the entry channel.
  const t=d.flume.tunnel;
  box(g,0x6b5a49,t.x,t.y,t.z-3,9,9,4);
  box(g,0x0b1020,t.x,t.y,t.z-1,4.4,4.4,.3);
  for(const s of [-1,1])for(const dy of [-1.6,1.6])ball(g,0xffe08a,t.x+s*2.8,t.y+dy,t.z-.8,.3);
  tube(g,tomato,d.flume.under,d.flume.radius);
  tube(g,tomato,d.flume.alongside,d.flume.radius);
  for(const [x,y,z] of d.flume.under.slice(1))rod(g,navy,x,y/2,z,.45,y-1.8);
  for(const [x,y,z] of d.flume.alongside.slice(1,-1))rod(g,navy,x,(y+8)/2-.9,z,.35,y-8-1.6);
  label(g,'MAIN FLUME · LATER',-15.2,10.6,30,6,1).rotation.y=-Math.PI/2;
  // Wheel silhouette on the far bank (no ride in this slice).
  const wy=d.heights.bank+12.5;
  ring(g,0xff702b,0,wy,-72,11,.55);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    box(g,white,0,wy,-72,.22,22,.2).rotation.z=a;
    box(g,i%2?blue:amber,11*Math.cos(a),wy+11*Math.sin(a),-71,3,1.8,2);
  }
  bake(g);
  // Moving parts: water body and floats.
  const water=part(live,new T.BoxGeometry(1,1,1),new T.MeshPhongMaterial({color:0x2fb7d6,transparent:true,opacity:.72,shininess:80}),
    d.water.x-O,0,d.water.z);
  water.scale.set(d.water.w-.04,1,d.water.d-.04);water.castShadow=false;
  const floats=d.floats.map(b=>{
    const f=group(live,b.x-O,0,b.z);
    box(f,0xf09e3a,0,-d.heights.float/2,0,b.w,d.heights.float,b.d);
    box(f,white,0,.02,0,b.w-.6,.04,b.d-.6);
    return f;
  });
  return (s)=>{
    g.visible=live.visible=!!d.active;
    if(!d.active)return;
    const level=d.water.surface;
    water.visible=level>.05;water.scale.y=Math.max(.01,level);water.position.y=level/2;
    d.floats.forEach((b,i)=>floats[i].position.y=b.h);
    lamps.forEach(({wheel,lamp},i)=>{
      const on=d.pumps>i;
      lamp.material=paint(d.reject&&i===1&&!on?tomato:on?mint:navy);
      if(on)wheel.rotation.z+=.05;
    });
  };
}
