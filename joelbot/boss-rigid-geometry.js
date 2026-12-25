import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
// Only the explicitly selected unmodified backup boss shell plates share
// geometry. Their transforms and materials remain owned by each rig.
const plates=new Map();
export function bossPlate(w,h,d,r){
  const k=[w,h,d,r].join(',');
  let g=plates.get(k);
  if(!g){g=new RoundedBoxGeometry(w,h,d,2,r);plates.set(k,g)}
  return g;
}
