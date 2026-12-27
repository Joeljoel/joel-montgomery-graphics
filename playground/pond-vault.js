// The gondola cell's case. The latch folds clear before the visor moves. The model's front is +Z. Its transparent visor turns on
// the side pivots, inside its own cylinder, and parks over the fixed rear canopy.
const TURN=122*Math.PI/180,LATCH=150*Math.PI/180;
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(t*(6*t-15)+10)};
export const vaultPose=open=>({latch:LATCH*ease(open/.18),visor:-TURN*ease((open-.18)/.82)});
export function pondVault(asset,reflect){
  const node=n=>asset.getObjectByName(n),visor=node('Visor'),latch=node('Latch');
  const lamps=[0,1,2].map(i=>node('Lamp'+i)),ready=node('Ready_light');
  if(![visor,latch,ready,...lamps].every(Boolean))throw Error('Pond vault incomplete');
  asset.traverse(o=>{
    if(!o.isMesh)return;
    const glass=o.material.name==='Vault glazing';
    o.castShadow=!glass;o.receiveShadow=!glass;
    // Panes never hide the frame, the cell or one another as the visor turns.
    if(glass)o.material.depthWrite=false;
    // The shared park reflection probe, as on the enemy visors.
    reflect?.(o.material);
  });
  return {lamps,update(open){
    const p=vaultPose(open);
    latch.rotation.x=p.latch;visor.rotation.x=p.visor;
    ready.material.emissiveIntensity=.18+1.1*open;
  }};
}
