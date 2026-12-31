import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1624.0-dev';

// Reuse this world's actual installer. Only the manual Hub benchmark
// calls prepare, and it never changes the proximity/visibility test.
const controls=new WeakMap();
export function prepareStoreDoors(world){return controls.get(world)?.()}

// Sliding glass front of Rivet's upper-terrace store (source/store-doors.py). Pose only:
// park-enemies.js owns the siege, greybox.js owns the colliders and the slide amount.
export function storeDoors(parent,d){
  const S=d.shop.terrace,g=new T.Group();
  g.name='Upper store glass doors';g.position.set(S.room.x,20,S.room.z);g.rotation.y=S.room.yaw;parent.add(g);
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.12});
  const glass=new T.MeshPhysicalMaterial({color:0xb9f3ef,roughness:.06,metalness:0,transparent:true,opacity:.24,
    clearcoat:1,clearcoatRoughness:.05,depthWrite:false,side:T.DoubleSide});
  const leaves=[-1,1].map(side=>{const p=new T.Group();p.position.z=-1.2;p.scale.x=side;g.add(p);return p});
  const fixed=new T.Group();fixed.position.z=-1.2;g.add(fixed);
  // Shown until the model arrives, so the closed front never looks open.
  const plain=[];
  const slab=(to,w,h,x,y,m,z=.06)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,z),m);o.position.set(x,y,0);to.add(o);plain.push(o)};
  const ink=new T.MeshStandardMaterial({color:0x104558,roughness:.5});
  for(const p of leaves){slab(p,2.8,4.16,1.4,2.08,glass,.03);slab(p,.18,4.16,.09,2.08,ink);slab(p,2.8,.5,1.4,.25,ink)}
  slab(fixed,5.62,.2,0,4.27,ink,.3);
  let requested=false,installed=false;
  function request(){
    if(requested)return;
    requested=true;
    parkAsset('StoreDoors',install,'doors-1');
  }
  if(globalThis.__assetTrace)controls.set(d,()=>{
    const before=installed?'installed':requested?'requested':'unrequested';
    request();
    return {before,get installed(){return installed}};
  });
  function install(kit){
    const part=n=>kit.getObjectByName(n);
    if(!['Leaf','LeafGlass','Transom','TransomGlass','Track'].every(n=>part(n)?.isMesh))return;
    for(const o of plain){o.removeFromParent();o.geometry.dispose()}
    const add=(to,n,m)=>{const o=new T.Mesh(part(n).geometry,m);o.castShadow=m===paint;o.receiveShadow=true;if(m===glass)o.renderOrder=2;to.add(o)};
    for(const p of leaves){add(p,'Leaf',paint);add(p,'LeafGlass',glass)}
    add(fixed,'Transom',paint);add(fixed,'TransomGlass',glass);add(fixed,'Track',paint);
    installed=true;
  }
  return (s,camera)=>{
    const near=Math.hypot(camera.position.x-d.origin-S.room.x,camera.position.z-S.room.z)<72&&camera.position.y>12;
    g.visible=near;if(!near)return;
    if(!requested)request();
    const hit=Math.max(0,1-(s.time-S.hitAt)/.42),rattle=S.slide?0:hit*hit*Math.sin((s.time-S.hitAt)*62);
    leaves.forEach((p,i)=>{
      const side=i?1:-1;
      p.position.x=side*(2.62*S.slide+Math.max(0,rattle)*.035);
      p.position.z=-1.2-Math.abs(rattle)*(side===S.hitSide?.055:.02);
    });
  };
}
