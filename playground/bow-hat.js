import {uploadGuestPrefix} from './guest-upload.js?v=0.788.0-dev';
import {loadShopkeepers} from './shared-shopkeepers.js?v=0.1616.0-dev';
import * as T from './vendor/three.module.min.js';

// The straw bow hat is a rare find: five named regulars, one identity each
// ('zone:slot', the fixed cast slots of crowd.js). All are grown-up walkers
// without other headwear, away from the water rides and the opening doubles.
const regulars=new Set(['hub:2','hub:16','hub:47','canyon:4','canopy:23']);
export function wearsBowHat(a,kid,slot,wardrobe){
  return regulars.has(a.zone+':'+slot)&&a.role==='guest'&&!kid&&!a.dress&&!a.clip&&!wardrobe?.[0];
}

// One modelled hat (PipHat in the shared Shopkeepers asset) serves both tiers:
// a child of the near rig's head, or one instanced draw on the distant robots.
// The geometry and finish are identical, so crossing the boundary is invisible.
export function bowHats(parent,capacity){
  if(!capacity)return null;
  const local=new T.Matrix4(),yaw=new T.Matrix4();
  let requested=false,model=null,far=null,count=0;
  function install(asset){
    const hat=asset.getObjectByName('PipHat');
    if(!hat?.isMesh||!hat.geometry.attributes.color)return;
    far=new T.InstancedMesh(hat.geometry,hat.material.clone(),capacity);
    far.name='Crowd far bow hats';far.receiveShadow=true;far.frustumCulled=false;far.count=0;far.userData.emptyPrimed=false;far.onAfterRender=()=>{far.userData.emptyPrimed=true};
    far.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parent.add(far);model=hat;
  }
  return {
    request(){
      if(requested)return;
      requested=true;loadShopkeepers(install);
    },
    begin(){count=0},
    near(bot){
      if(!model||bot.bowHat)return;
      const hat=new T.Mesh(model.geometry,model.material);
      hat.name='Bow hat';hat.receiveShadow=true;hat.castShadow=bot.casting;
      // A group keeps the hat clear of the asynchronous helmet installer.
      bot.bowHat=new T.Group();bot.bowHat.add(hat);bot.head.add(bot.bowHat);
    },
    // Matches the adult head region of posedMaterial() in crowd.js.
    far(body,seat,turn){
      if(!far)return;
      const squash=1-.28*seat;
      local.makeScale(1,1/squash,1).setPosition(0,(.96-.307*seat)/squash,0).multiply(yaw.makeRotationY(turn));
      far.setMatrixAt(count++,local.premultiply(body));
    },
    flush(){
      if(!far)return;
      far.count=count;far.visible=count>0||!far.userData.emptyPrimed;
      if(count)uploadGuestPrefix(far.instanceMatrix,count);
    }
  };
}
