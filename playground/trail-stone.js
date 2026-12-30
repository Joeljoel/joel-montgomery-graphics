import {ROCK,rockPart,bakeStone} from './splash-sandstone.js?v=0.1513.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part} from './models.js?v=0.1570.0-dev';

// Layer the blank retaining face beyond the inlet footbridge. The route
// turns north at x190, well west of these shelves on the outer rim.
export function trailStone(parent,d){
  const rim=d.canopy.rim.find(r=>r.a[0]===216&&r.b[0]===198);
  if(!rim)return;
  const g=group(parent),rock=new T.DodecahedronGeometry(1),leaf=new T.OctahedronGeometry(1);
  const yaw=-Math.atan2(4,18);
  function tuft(geo,col,x,y,z,w,h,r){
    const partMesh=part(g,geo,col,x,y,z);
    if(geo===rock&&((col>>16)&255)>((col>>8)&255))rockPart(partMesh,ROCK.natural);
    partMesh.scale.set(w,h,r);
    return partMesh;
  }
  for(let i=0;i<6;i++){
    const x=199.4+2.85*i,z=-96+(x-198)*4/18+.42,top=rim.h-.4+.34*Math.sin(2*i);
    for(let j=0;j<3;j++){
      tuft(rock,[0x997659,0xb8855c,0xd89f6b][j],x+.26*Math.sin(j+i),top-5.25+2.16*j,z+.35-.15*j,
        2.28,1.72,1.43+.23*Math.cos(i)).rotation.set(0,yaw,.08*Math.sin(i+j),'YXZ');
    }
    tuft(rock,i%2?0x426b32:0x568431,x,top,z,2.2,.76,1.58).rotation.y=yaw;
    for(let k=0;k<9;k++){
      const a=k*2.4+i;
      tuft(leaf,[0x175f43,0x368342,0x75ac2c][k%3],x+.75*Math.cos(a),top+.59+k*.045,z+.69*Math.sin(a),
        1.04,.16,.34).rotation.set(0,-a,.18+k*.11,'YXZ');
    }
    for(let k=0;k<5+i%3*3;k++){
      const s=.53-.024*k;
      tuft(leaf,k%2?0x368342:0x81b92d,x+.19*Math.cos(k*3),top+.23-.33*k,z+1.49,s,s*1.6,s*.7).rotation.z=.5*Math.cos(k*3);
    }
  }
  bakeStone(g,'Canopy linked arch · rock shelves only').castShadow=false;
}
