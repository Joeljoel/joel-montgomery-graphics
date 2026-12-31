import {stationaryRoot} from './stationary-root.js?v=0.1061.0-dev';
import {parkAsset} from './park-assets.js?v=0.1591.0-dev';

export const palmFoodVendors={
  PalmTerrace:[-88.85,-35.50,Math.PI/2],
  Burgers:[-80.00,-56.50,0],
  Treats:[-68.70,-56.50,0],
  Drinks:[-57.40,-56.50,0],
};

// Parent is court-local: greybox live group already supplies the origin.
export function palmTerraceVendors(parent,y,onReady,name,rev){
  return parkAsset(name,root=>{
    const items=Object.entries(palmFoodVendors).map(([name,v])=>[root.getObjectByName(name),v]);
    if(items.some(([n])=>!n))return;
    for(const [item,[x,z,yaw]] of items){
      item.position.set(x,0,z);
      item.rotation.y=yaw;
    }
    root.position.y=y;
    root.traverse(m=>{
      if(!m.isMesh)return;
      const translucent=!!m.material?.transparent;
      m.castShadow=!translucent&&!/^Warm /.test(m.name);
      m.receiveShadow=!translucent;
      if(translucent){m.material.depthWrite=false;m.material.forceSinglePass=true}
    });
    stationaryRoot(root);parent.add(root);
    onReady?.(root);
  },rev);
}
