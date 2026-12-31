import {ROCK,rockPart,bakeStone} from './splash-sandstone.js?v=0.1513.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part,box} from './models.js?v=0.1588.0-dev';

// Recessed sandstone behind the elevator. Keep the podium's outer corner
// (62.6 degrees) clear and confine the trailing plants to the far margin.
export function beachStone(parent,d){
  const {x,z,r}=d.round,bank=group(parent,x,d.heights.plaza,z);
  const rock=new T.SphereGeometry(1,8,5),leaf=new T.IcosahedronGeometry(1);
  const buff=[0xc69570,0xd6af86,0xbf9068,0xd3a57e,0xb48663];
  const green=[0x176a4b,0x348943,0x80af38,0x9ac43e];
  for(let i=-2;i<5;i++){
    const a=(64.25+2.15*i)*Math.PI/180;
    const cell=group(bank,r*Math.cos(a),0,r*Math.sin(a));
    cell.rotation.y=-Math.PI/2-a;
    const edge=i===4;
    // The moving deck's far corner reaches radius 47.97 near 62.6°.
    // Keep that course flush. Step out only beyond the guide rail.
    const projection=i<0?0:i===0?.09:.22;
    const heights=[0,2.55+.31*Math.cos(2*i),5.8+.45*Math.sin(i),9+.4*Math.cos(i),11.68];
    function shape(geo,col,x,y,z,w,h,depth){
      const m=part(cell,geo,col,x,y,z);if(geo===rock)rockPart(m,ROCK.cut);
      m.scale.set(w,h,depth);
      return m;
    }
    for(let j=0;j<4;j++){
      const bottom=heights[j],h=heights[j+1]-bottom;
      const face=projection-.02*(1+Math.sin(i*3+j));
      rockPart(box(cell,buff[(i*3+j+10)%5],0,bottom+h*.5,face-.39,1.81,h-.025,.78,.09),ROCK.cut);
    }
    if(edge){
      const y=6;
      shape(rock,0xb2845c,0,y,.19,1.08,.32,.48);
      for(let k=0;k<6;k++)
        shape(leaf,green[k%4],(k-2.5)*.28,y+.34+.12*Math.sin(k*3),.36,.41,.37,.36);
      for(let k=0;k<8;k++)
        shape(leaf,green[k%3],.42+.08*Math.cos(3*k),y+.17-.2*k,.69-.04*k,.16,.25,.14).rotation.z=k%2?.5:-.5;
    }
    // Flatten the cells into the bank before merging their meshes.
    for(const mesh of [...cell.children])bank.attach(mesh);
    bank.remove(cell);
  }
  bakeStone(bank,'Elevator lip and beach stone').castShadow=false;
}
