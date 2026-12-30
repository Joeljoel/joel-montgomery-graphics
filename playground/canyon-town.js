import {parkAsset} from './park-assets.js?v=0.1562.0-dev';

// One static mesh: the enlarged row and the three fronts around the street.
// Authored pivot at the hotel sill. live already carries the greybox X origin.
export function canyonTown(live,d){
  const {x,y,z,solids}=d.canyon.town;
  let mounted=false;
  return parkAsset('CanyonBoardwalk',asset=>{
    asset.position.set(x,y,z);
    asset.traverse(o=>{
      if(!o.isMesh)return;
      o.receiveShadow=o.castShadow=true;
    });
    live.add(asset);mounted=true;
  },'8f4c1549b3b4').then(()=>{
    // parkAsset resolves even on fetch/decode failure. Keep the v1545
    // dirt fan playable in that case, with no invisible shop walls.
    for(const b of solids)b.broken=!mounted;
  });
}
