import * as T from './vendor/three.module.min.js';
import {group,part,box,bake} from './models.js?v=0.1612.0-dev';

// Fresh fruit between the drink displays, entirely within the counter.
export function terraceBloom(parent,d){
  const stall=d.canopy.market.find(s=>s.kind==='treats');
  if(!stall)return;
  const g=group(parent,stall.x,21.41,stall.z);
  g.rotation.y=stall.yaw;
  const fruit=new T.IcosahedronGeometry(1);
  function oval(x,y,z,c,w,h){
    const m=part(g,fruit,c,x,y,z);
    m.scale.set(w,h,w);
    return m;
  }
  for(const side of [-1,1]){
    const x=side*1.37;
    box(g,0x974421,x,.12,0,1.45,.24,.94);
    box(g,0xffc268,x,.23,0,1.52,.1,1);
    for(let i=0;i<6;i++)oval(x+(i%3-1)*.45,.42,i<3?.21:-.21,side<0?0xff8121:0x95cb35,.23,.22);
    for(const dx of [-.22,.22])oval(x+dx,.69,0,side<0?0xffab21:0xd6e63d,.24,.22);
  }
  box(g,0x167676,0,.19,-.06,1.12,.38,.94);
  box(g,0xffdf90,0,.37,-.06,1.18,.09,1);
  for(const x of [-.27,.27]){
    oval(x,.79,-.06,0xffb21f,.31,.43);
    for(let i=0;i<5;i++){
      const a=i*2.4;
      const leaf=oval(x+.12*Math.cos(a),1.27,-.06+.12*Math.sin(a),i%2?0x218650:0x70b72f,.094,.29);
      leaf.rotation.set(.58*Math.sin(a),0,-.58*Math.cos(a));
    }
  }
  bake(g).castShadow=false;
}
