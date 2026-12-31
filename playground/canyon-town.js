import * as T from './vendor/three.module.min.js';
import {group,box,rod,bake} from './models.js?v=0.1611.0-dev';

import {lightingTrialOptions} from './lighting-trial.js';
import {parkAsset} from './park-assets.js?v=0.1611.0-dev';

import {dressShop} from './canyon-finishes.js';
// The boardwalk owns the shared cedar finish for the three new frames.
// Authored pivot at the hotel sill. live already carries the greybox X origin.
export function canyonTown(live,d){
  const {x,y,z,solids}=d.canyon.town;
  const wood=joinery(live,d);
  souvenirFront(live);
  let mounted=false;
  return parkAsset('CanyonBoardwalk',asset=>{
    asset.position.set(x,y,z);
    asset.traverse(o=>{
      if(!o.isMesh)return;
      if(o.material.name==='Cedar')for(const mesh of wood){
        mesh.material.dispose();mesh.material=o.material;
      }
      o.receiveShadow=o.castShadow=true;
    });
    // Detached frames retain the stock Cedar graph, including all source aliases.
    const cedar=asset.getObjectByProperty('type','Mesh');
    cedar.material=cedar.material.clone();
    const dress=()=>dressShop(T,asset,'Boardwalk');
    live.add(asset);mounted=true;
    // Bind after the detached joinery has inherited the original material.
    if(lightingTrialOptions?.porch)import('./porch-bake.js')
      .then(({applyPorch})=>applyPorch(asset))
      .catch(error=>console.warn('Keeping unbaked boardwalk',error)).finally(dress);
    else dress();
  },'b040eaad0062').then(()=>{
    // parkAsset resolves even on fetch/decode failure. Keep the v1545
    // dirt fan playable in that case, with no invisible shop walls.
    for(const b of solids)b.broken=!mounted;
  });
}

// Authored storefront and upper storey in the stand's own frame. Bandanas,
// toys, hats and both hinge groups stay live. Check everything first: a missing
// or misfitting file leaves the complete procedural shop and loft in place.
const SOUVENIRS_REVISION='818fc9f2978c';
function souvenirFront(live){
  const stand=live.getObjectByName('Canyon souvenirs'),loft=live.getObjectByName('Souvenirs loft');
  const fixed=stand?.getObjectByName('Souvenirs fixed shell');
  const hinges=['left','right'].map(side=>stand?.getObjectByName('Souvenirs hinge '+side));
  if(!loft||!fixed||hinges.some(o=>!o))return;
  return parkAsset('CanyonSouvenirs',asset=>{
    const shell=asset.getObjectByName('Shopfront');
    const leaves=['SwingLeft','SwingRight'].map(name=>asset.getObjectByName(name));
    if(!shell||leaves.some(o=>!o))throw Error('Souvenirs asset roots missing');
    let meshes=0,triangles=0;
    asset.traverse(o=>{
      if(!o.isMesh)return;
      if(!o.material?.isMeshStandardMaterial)throw Error('Souvenirs requires PBR material');
      meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
    });
    if(meshes>7||triangles>45000)throw Error('Souvenirs mesh budget');
    // Same envelope as shop.wall, fascia, loft and crown in greybox.js.
    const fit=new T.Box3().setFromObject(shell,true);
    if(fit.min.x<-5.94||fit.max.x>5.94||fit.min.y<-.1||fit.max.y>9.07||fit.min.z<-4.66||fit.max.z>1.48)
      throw Error('Souvenirs shell fit');
    for(const [i,leaf] of leaves.entries()){
      const s=i?1:-1,box=new T.Box3().setFromObject(leaf,true);
      if(Math.hypot(leaf.position.x-s*1.945,leaf.position.y,leaf.position.z-.18)>.001||
         box.min.y<.2||box.max.y>1.75||Math.min(s*box.min.x,s*box.max.x)<0||
         Math.max(s*box.min.x,s*box.max.x)>2.05)throw Error('Souvenirs leaf pivot or sweep fit');
    }
    asset.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
    dressShop(T,asset,'Souvenirs');
    // Commit in one step. Shared materials may already belong to the town.
    const retire=o=>{o.removeFromParent();o.traverse(m=>{if(m.isMesh)m.geometry.dispose()})};
    for(const [i,hinge] of hinges.entries()){
      for(const old of hinge.children.slice())retire(old);
      leaves[i].position.set(0,0,0);hinge.add(leaves[i]);
    }
    retire(fixed);retire(loft);stand.add(asset);
  },SOUVENIRS_REVISION);
}

// Keep the shoot's lower set independent. The loft, like the other town
// fronts, stays in the park through the handoff to the follow camera.
function joinery(live,d){
  const wood=[],Y=d.orange.pad.h;
  const dark=0x48242a,cedar=0xae5732,light=0xda8542,cream=0xffdea0,
    teal=0x12646b,iron=0x33303a,brass=0xf9b335;
  function shopwork(site,turn,name){
    const root=group(live,site.x,Y,site.z);
    root.rotation.y=site.yaw+turn;root.name=name;
    const frame=group(root),detail=group(root);
    const beam=(...a)=>box(frame,...a),paint=(...a)=>box(detail,...a);
    function stud(x,y,z,r){
      rod(detail,brass,x,y,z,r,.07).rotation.x=Math.PI/2;
    }
    function finish(){
      for(const g of [frame,detail]){
        const mesh=bake(g),geo=mesh.geometry;
        mesh.material.dispose();
        mesh.material=new T.MeshStandardMaterial({vertexColors:true,roughness:g===frame ? .86 : .61});
        if(g!==frame)continue;
        // Box projection in joinery space. Keep the grain running the
        // full height of the planks and around the returns.
        const {position:p,normal:n}=geo.attributes,uv=new Float32Array(2*p.count);
        for(let i=0;i<p.count;i++){
          const side=Math.abs(n.getX(i))>.7,cap=Math.abs(n.getY(i))>.7;
          uv[i*2]=(side?p.getZ(i):p.getX(i))*.52;
          uv[i*2+1]=(cap?p.getZ(i):p.getY(i))*.23;
        }
        geo.setAttribute('uv',new T.BufferAttribute(uv,2));wood.push(mesh);
      }
    }
    return {beam,paint,stud,finish};
  }
  {
    const {beam,paint,stud,finish}=shopwork(d.canyon.souvenirs,Math.PI,'Souvenirs loft');
    beam(dark,0,5.21,-2.53,10.76,4.18,3.59);
    // Lapped rear and side boards, shadow rails and corner pilasters.
    for(let i=0;i<15;i++){
      const y=3.3+.266*i,col=[cedar,0xb96137,0xa14e30][i%3];
      beam(col,0,y,-4.34,10.86,.254,.09);
      beam(col,0,y,-.725,10.86,.254,.09);
      for(const s of [-1,1])beam(col,5.4*s,y,-2.54,.1,.254,3.61);
    }
    for(const s of [-1,1]){
      for(const z of [-4.25,-.77]){
        beam(dark,5.37*s,5.22,z,.34,4.18,.32);
        beam(light,5.37*s,5.27,z+.14,.18,3.94,.09);
      }
      for(const z of [-1.66,-2.53,-3.4]){
        paint(teal,s*5.47,5.54,z,.11,1.9,.72);
        for(let j=0;j<7;j++)beam(dark,s*5.54,4.88+j*.21,z,.1,.11,.58).rotation.z=s*.36;
      }
    }
    for(const y of [4.35,6.84,7.31]){
      beam(dark,0,y,-2.5,11.14,.2,3.92);
      paint(y===6.84?teal:light,0,y+.105,-2.48,11.26,.09,4.02);
    }
    for(const s of [-1,1])for(const x of [-3.84,-1.28,1.28,3.84]){
      const z=-2.53+s*1.87;
      beam(dark,x,5.62,z,1.84,2.03,.17);
      paint(teal,x,5.62,z+s*.08,1.68,1.9,.09);
      for(const j of [-1,1])for(const k of [-1,1])
        paint(k===1?0x285062:0x172738,x+.36*j,5.62+k*.415,z+s*.13,.65,.75,.04);
      for(const j of [-1,0,1])paint(cream,x+.72*j,5.62,z+s*.155,.062,1.7,.045);
      paint(cream,x,5.62,z+s*.158,1.5,.062,.046);
      for(const k of [-1,1])beam(light,x,5.62+k*.976,z+s*.125,1.99,.115,.29);
      if(s===1)for(const k of [-1,1])beam(dark,x+.67*k,6.97,-.49,.16,.43,.46).rotation.x=.46;
    }
    // Stepped false front with an enamel sunrise and a dentil course.
    for(const [w,y,h] of [[11.12,7.71,.52],[6.64,8.21,.52],[4.68,8.71,.52]]){
      paint(teal,0,y,-.72,w,h,.51);
      beam(dark,0,y+.24,-.72,w+.18,.12,.74);
      paint(cream,0,y+.3,-.72,w+.24,.064,.8);
    }
    for(let j=-9;j<=9;j++)beam(light,.556*j,7.13,-.46,.24,.22,.31);
    for(let j=-4;j<=4;j++){
      const a=j*.34;
      paint(brass,Math.sin(a)*1.24,7.55+Math.cos(a)*.95,-.316,.104,.48,.085).rotation.z=-a;
    }
    stud(0,7.69,-.248,.63);
    for(const s of [-1,1])for(let i=0;i<3;i++)paint(brass,s*(2.05+i*.39),7.87,-.41,.21,.21,.09).rotation.z=.785;
    finish();
  }
  for(const [i,site] of d.canyon.sideGates.entries()){
    const {beam,paint,stud,finish}=shopwork(site,0,'Canyon stockade '+i);
    const band=i?teal:0x96352b;
    beam(dark,0,3.56,-1.3,9.36,7.22,2.56);
    for(const s of [-1,1]){
      for(let j=0;j<9;j++){
        const x=s*(.22+.392*j);
        beam([cedar,0x98482c,0xb45d36,0x9f502c][j%4],x,3.03,.037,.38,6.12,.16);
      }
      for(const k of [-1,1]){
        beam(light,s*1.8,3.04+k*1.19,.18,3.83,.26,.15).rotation.z=s*k*.67;
        for(const y of [3.04+k*2.37,3.04+k*.26]){
          paint(iron,2.53*s,y,.278,2.14,.19,.112);
          for(const x of [1.63,2.52,3.37])stud(x*s,y,.35,.059);
        }
      }
      beam(dark,s*.14,3.08,.234,.28,6.16,.22);
      const x=s*4.1;
      beam(cedar,x,3.6,.12,1.11,7.3,.88);
      beam(light,x,3.51,.562,.73,6.8,.09);
      for(const y of [.56,1.06,5.36,5.81,6.96]){
        paint(iron,x,y,.125,1.25,.28,1.14);
        for(const k of [-1,1])stud(x+k*.37,y,.72,.079);
      }
      beam(dark,s*3.13,5.65,.443,2.03,.37,.34).rotation.z=s*.74;
    }
    // Dropped crossbar in paired iron keepers. The centre seam and
    // double straps separate the leaves even from the far boardwalk.
    beam(dark,0,2.15,.3,5.34,.41,.22);
    beam(light,0,2.18,.419,5.21,.23,.044);
    for(const s of [-1,1])for(const x of [.57,2.2]){
      paint(iron,s*x,2.07,.402,.225,.69,.19);
      stud(s*x,2.22,.508,.066);
      stud(s*x,1.88,.508,.066);
    }
    beam(dark,0,6.63,.14,9.51,1.26,.67);
    paint(band,0,6.65,.49,7.63,.91,.13);
    for(const y of [6.14,7.16])paint(cream,0,y,.5,7.8,.092,.22);
    for(let j=-5;j<=5;j++){
      if(i&&Math.abs(j)<2)continue;
      paint(dark,j*.64,6.65,.585,.442,.442,.08).rotation.z=.785;
      paint(j?light:brass,j*.64,6.65,.64,.266,.266,.062).rotation.z=.785;
    }
    if(i){
      // Spoked brass boss and pinstripes on the western pass.
      for(const s of [-1,1])for(const y of [6.36,6.94])
        paint(brass,s*.91,y,.579,.42,.054,.07);
      for(let k=0;k<4;k++)paint(cream,0,6.65,.613,.11,1.36,.076).rotation.z=k*Math.PI/4;
      stud(0,6.65,.71,.45);stud(0,6.65,.78,.31);
      paint(iron,0,6.65,.831,.27,.27,.089).rotation.z=Math.PI/4;
    }
    beam(light,0,7.36,-.92,9.83,.26,3.48);
    paint(iron,0,7.53,-.92,9.95,.14,3.64);
    finish();
  }
  return wood;
}
