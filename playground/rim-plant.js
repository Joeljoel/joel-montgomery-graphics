import {ROCK,rockPart,bakeStone} from './splash-sandstone.js?v=0.685.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part} from './models.js?v=0.10.0';

// Wrap the end of the berm beside Splash Sips, west of the channel.
export function rimPlant(parent,d){
  const g=group(parent,-16,d.heights.plaza,8-Math.sqrt(48*48-16*16));
  const rock=new T.CylinderGeometry(.87,1,1,9),leaf=new T.IcosahedronGeometry(1);
  const sand=[0xc18d66,0xd4a77e,0xb98460,0xe1b88c],greens=[0x166648,0x389346,0x86bd35];
  for(const [i,z] of [0,-2.1,-4.5,-7.1].entries()){
    const levels=[-.3,2.9,5.65,8.4,12.05-i*.76];
    for(let j=0;j<4;j++){
      const y=levels[j+1],h=y-levels[j];
      const m=rockPart(part(g,rock,sand[(i+j)%4],-1.05,(levels[j]+y)/2,z),ROCK.cut);
      // Recessed core. The fitted face in sips-rock.js now covers it.
      m.scale.set(.86,h+(j===3?-.1:.18),1.06);
      m.rotation.set(.06*Math.cos(i+j),i+j,.045);
      if(j===3||j===1||j===2&&i===0)
        for(let k=0;k<6;k++){
          const a=k*2.4;
          const l=part(g,leaf,greens[k%3],(i?-.02:-.45)+.26*Math.sin(a),y+.22-.12*k,z+.85*Math.cos(a));
          l.scale.set(.43,.44+.15*Math.sin(a),.59);
        }
    }
  }
  bakeStone(g,'East retaining rim beds').castShadow=false;
}
