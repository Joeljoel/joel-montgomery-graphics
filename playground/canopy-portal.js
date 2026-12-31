import {stationaryRoot} from './stationary-root.js?v=0.1061.0-dev';
import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1614.0-dev';
import {bake,part} from './models.js?v=0.1614.0-dev';

// Planting on the dry arch. canopy-ridge-rock.js lays the stone beneath it.
export function canopyPortal(parent,r){
  const leaf=new T.OctahedronGeometry(1),tuft=new T.IcosahedronGeometry(1);
  const greens=[0x477f35,0x6b9b38,0x86af3f,0xacbd49];
  for(const sign of [-1,1]){
    const mouth=sign<0?r.x0:r.x1;
    const center=r.centre(mouth);
    // Swap only the west planting once the complete kit is available.
    const trim=sign<0?new T.Group():parent;
    if(sign<0)parent.add(trim);
    // Spill down the shoulders and stop above the crown of the usable
    // opening. The far ledge carries a longer cascade on its outer edge.
    const plants=sign<0?[[-3.45,26.88,7],[1.05,27.29,2],[3.66,26.84,10]]:
      [[-3.44,26.82,9],[-.78,27.29,2],[3.45,26.78,6]];
    for(const [v,y,length] of plants){
      const x=mouth+sign*.23,z=center+v;
      const bedParent=sign<0&&Math.abs(v)>3?trim:parent;
      const moss=part(bedParent,tuft,0x73883b,x,y,z);
      moss.scale.set(.37,.135,.51);
      for(let i=0;i<7;i++){
        const a=i*2.4;
        const frond=part(bedParent,leaf,greens[i%4],x+.25*Math.cos(a),y+.16,z+.33*Math.sin(a));
        frond.scale.set(.55,.09,.21);
        frond.rotation.set(.16,a,.38,'YXZ');
      }
      for(let strand=0;strand<3;strand++)for(let k=0;k<length-(strand===1?0:1);k++){
        const t=k/length,side=v<0?-1:1;
        const reach=.22+.30*Math.sin(t*Math.PI*.84);
        const trail=z+(strand-1)*.20+.14*Math.sin(7*t+strand)+side*t*.3;
        const offshoot=part(bedParent,leaf,greens[(k+strand)%4],x+sign*reach,y-k*.225,trail);
        offshoot.scale.set(.105,.245*(1-t*.42),.24*(1-t*.4));
        offshoot.rotation.x=(k%2?1:-1)*.48;
        offshoot.rotation.y=.19*Math.sin(k);
      }
    }
    if(sign<0){
      bake(trim);
      parkAsset('Shelves',model=>{
        const leaves=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:10,specular:0x151909});
        // The arch masonry now lays the kit's shoulder stones.
        const old=[];
        model.traverse(o=>{
          if(!o.isMesh||o.material.map)return;
          if(o.name.startsWith('Cascade'))o.material=leaves;else old.push(o);
        });
        for(const o of old){o.removeFromParent();o.geometry.dispose()}
        model.position.set(mouth,21.5,center);
        parent.add(model);
        parent.remove(trim);
        // Complete static arch planting: no animation or later additions.
        parent.name='Canopy arch planting stationary';stationaryRoot(parent);
      },'0.282.0-dev');
    }
  }
}
