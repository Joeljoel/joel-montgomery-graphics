import {ROCK,rockPart,bakeStone} from './splash-sandstone.js?v=0.1513.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part} from './models.js?v=0.1620.0-dev';

// North lookout: planting stays behind the timber rails and on the
// retaining face, leaving both the end of the spur and route C clear.
export function canopyDepth(parent,d){
  const c=d.canopy;
  if(!c?.outcrop)return;
  const bed=group(parent),stone=new T.DodecahedronGeometry(1),
    blade=new T.OctahedronGeometry(1),bud=new T.IcosahedronGeometry(1);
  const leaves=[0x175f43,0x368342,0x75ac2c,0x9bc93a];
  function shape(geo,col,x,y,z,w,h,r){
    const m=part(bed,geo,col,x,y,z);
    if(geo===stone&&((col>>16)&255)>((col>>8)&255))rockPart(m,ROCK.natural);m.scale.set(w,h,r);return m;
  }
  function spray(x,y,z,s,count){
    for(let i=0;i<9;i++){
      const a=i*2.4+x,r=s*(.55-.04*i);
      shape(blade,leaves[Math.floor(i/2.5)],x+r*Math.cos(a),y+s*(.1+i*.05),z+r*Math.sin(a),
        s*.72,s*.10,s*.21).rotation.set(0,-a,.18+i*.12,'YXZ');
    }
    for(let i=0;i<count;i++){
      const u=x+s*.21*(i-1),v=z+s*.14*Math.cos(i*3),h=y+s*(.67+.12*Math.sin(i*2));
      shape(bud,i===1?0xff9225:0xe94c3b,u,h,v,s*.17,s*.21,s*.17);
      shape(blade,0xffdc5b,u,h+.17*s,v,.1*s,.13*s,.1*s);
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const x=154+side*(2.48+.13*Math.sin(i)),z=-120.7+.79*i,
        y=c.geom.groundAt(x,z),s=.58+.16*Math.sin(i*2+side);
      shape(stone,i%2?0xb8855c:0xc89565,x,y-.07,z,.77,s,.78).rotation.y=i;
      shape(stone,i%2?0x426b32:0x568431,x,y+.37*s,z,.67,.55*s,.7);
      spray(x,y+.7*s,z,s*1.24,i%3===1?0:3);
    }
  }
  const rim=c.rim.find(r=>r.a[0]===176&&r.b[0]===162);
  if(rim){
    for(let i=0;i<5;i++){
      const x=163+2.85*i,z=-134+(x-162)*4/14,y=rim.h;
      for(let k=0;k<3;k++){
        shape(stone,[0xb67552,0xd88d55,0xe4a566][(i+k)%3],x,y-5.9+k*2.33,z,2.65,1.85,1.44+.19*Math.cos(i+k)).rotation.y=-.28;
      }
      shape(stone,0x508330,x,y-.09,z+.23,2.34,.71,1.52);
      spray(x,y+.34,z+.75,1.48,3);
      for(let j=0;j<8+i%3*3;j++){
        const r=.52-j*.02;
        shape(blade,leaves[j%4],x+.2*Math.cos(j*3),y+.18-.31*j,z+1.48,r,r*1.5,r*.64).rotation.z=.44*Math.cos(j*3);
      }
    }
  }
  bakeStone(bed,'Canopy spill backing and lagoon shelves').castShadow=false;
}
