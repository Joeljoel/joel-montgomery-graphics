import * as T from './vendor/three.module.min.js';
import {group,box,rod,bake} from './models.js?v=0.1731.0-dev';

import {lightingTrialOptions} from './lighting-trial.js';
import {parkAsset} from './park-assets.js?v=0.1731.0-dev';

import {dressShop,dressStock,surfaceID} from './canyon-finishes.js';
// The boardwalk owns the shared cedar finish for the three new frames.
// Authored pivot at the hotel sill. live already carries the greybox X origin.
export function canyonTown(live,d,preview){
  const {x,y,z,solids}=d.canyon.town;
  const wood=joinery(live,d);
  const court=southCourt(live,d,preview);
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
    court(cedar.material);
    cedar.material=cedar.material.clone();
    const dress=()=>dressShop(T,asset,'Boardwalk');
    live.add(asset);mounted=true;
    // A rapid approach may have already linked the mine shaders.
    live.parent?.dispatchEvent({type:'canyon-cedar',material:cedar.material});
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

// South court. Distances from the building line are positive into the street.
// One indexed batch per frontage. The same geometry and PBR finish table
// also work without the optional Boardwalk texture set.
function southCourt(live,d,preview){
  const batches=[],grade=d.orange.pad.h;
  const dark=0x47282a,oak=0xb57140,honey=0xe1a25e,cream=0xffe3a6,
    blue=0x28616a,oxblood=0x9d3829,iron=0x433d46,gold=0xe3a340;
  const {sin,cos,PI}=Math;
  function workshop(name,x,z,yaw,level=grade,parent=live){
    const pos=[],uv=[],rgb=[],index=[],ids=[],color=new T.Color();
    // Each loop follows the visible face. Orient grain along the first edge.
    function face(c,loop,finish='cedar',gain=1,coords){
      const start=ids.length,[a,b]=loop;
      const axis=b.map((v,i)=>v-a[i]),len=Math.hypot(...axis);
      const id=surfaceID(finish);
      color.setHex(c).multiplyScalar(gain);
      for(const [X,Y,Z] of loop){
        const u=X-a[0],v=Y-a[1],w=Z-a[2],run=(u*axis[0]+v*axis[1]+w*axis[2])/len;
        pos.push(X,Y,Z);ids.push(id);
        rgb.push(color.r,color.g,color.b);
        if(coords)uv.push(...coords[ids.length-start-1]);
        else uv.push(Math.sqrt(Math.max(0,u*u+v*v+w*w-run*run))*.58+a[0]*.37,run*.24+a[1]*.41);
      }
      for(let i=2;i<loop.length;i++)index.push(start,start+i-1,start+i);
    }
    // Share ring vertices so the batch computes smooth normals for orchard stock.
    function smoothTurn(x,y,z,profile,c,finish,segments,phase=0){
      const id=surfaceID(finish);
      color.setHex(c).multiplyScalar(.91);
      const rings=profile.map(([radius,height,lobes=0])=>{
        const ring=[];
        const count=radius===0?1:segments;
        for(let j=0;j<count;j++){
          const a=2*PI*j/segments,r=radius*(1+lobes*cos(3*a));
          const X=x+r*cos(a+phase),Y=y+height,Z=z+r*sin(a+phase);
          ring.push(ids.length);
          pos.push(X,Y,Z);ids.push(id);
          rgb.push(color.r,color.g,color.b);
          // Continuous cork-grain projection across the ring join.
          uv.push(X*.37+Z*.58,Y*.41+Z*.24);
        }
        return ring;
      });
      for(let k=1;k<rings.length;k++){
        const low=rings[k-1],high=rings[k];
        for(let j=0;j<segments;j++){
          const next=(j+1)%segments;
          if(low.length===1)index.push(low[0],high[j],high[next]);
          else if(high.length===1)index.push(low[j],high[0],low[next]);
          else index.push(low[j],high[j],high[next],low[j],high[next],low[next]);
        }
      }
    }
    // Loft a folded section along a run. Shared vertices round the fold.
    // Travel crossed with the section order gives the outward side.
    function loft(c,rings,finish,gain=1){
      const id=surfaceID(finish),start=ids.length,n=rings[0].length;
      color.setHex(c).multiplyScalar(gain);
      for(const ring of rings)for(const [X,Y,Z] of ring){
        pos.push(X,Y,Z);ids.push(id);
        rgb.push(color.r,color.g,color.b);
        uv.push(X*.37+Z*.58,Y*.41+Z*.24);
      }
      for(let k=1;k<rings.length;k++)for(let j=1;j<n;j++){
        const b=start+k*n+j,a=b-n;
        index.push(a-1,b-1,b,a-1,b,a);
      }
    }
    // Mill a rectangular section along a sloping line, including end grain.
    function rail(c,x,y,X,Y,w,z,t,finish){
      const k=w/(2*Math.hypot(X-x,Y-y)),u=(y-Y)*k,v=(X-x)*k;
      const rim=[[x-u,y-v,z],[X-u,Y-v,z],[X+u,Y+v,z],[x+u,y+v,z]];
      face(c,rim,finish);
      const back=rim.map(([x,y])=>[x,y,z-t]);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        face(c,[rim[j],rim[i],back[i],back[j]],finish,i===2?1.06:.71);
      }
      face(c,back.reverse(),finish,.68);
    }
    function hoop(x,y,z,r,w,t,c,finish){
      const n=48,at=(a,r,z)=>[x+r*cos(a),y+r*sin(a),z];
      for(let j=0;j<n;j++){
        const a=2*PI*j/n,b=2*PI*(j+1)/n;
        face(c,[at(a,r,z),at(b,r,z),at(b,r-w,z),at(a,r-w,z)],finish);
        for(const R of [r,r-w]){
          const strip=[at(b,R,z),at(a,R,z),at(a,R,z-t),at(b,R,z-t)];
          face(c,R===r?strip:strip.reverse(),finish,.78);
        }
      }
    }
    function wheel(x,y,z,r){
      for(let j=0;j<7;j++){
        const a=j*PI/7+.11,u=r*cos(a),v=r*sin(a);
        rail(honey,x-u,y-v,x+u,y+v,r*.079,z,.077);
      }
      hoop(x,y,z+.03,r,.108*r,.14,oak,'cedar');
      hoop(x,y,z+.047,r*1.031,.048*r,.173,iron,'iron');
      hoop(x,y,z+.105,r*.211,r*.19,.18,gold,'brass');
      hoop(x,y,z+.11,r*.094,r*.085,.19,iron,'iron');
    }
    function finish(shadow=true){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(index);g.computeVertexNormals();
      const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.86});
      dressStock(T,g,m,ids);
      const mesh=new T.Mesh(g,m);
      mesh.position.set(x,level,z);mesh.rotation.y=yaw;mesh.name=name;
      mesh.castShadow=shadow;mesh.receiveShadow=true;parent.add(mesh);batches.push(mesh);
    }
    return {face,rail,wheel,finish,pos,smoothTurn,loft};
  }

  // Gatekeeper's throw. Seat the fixed gear in the same cinematic group
  // as the old rocker. Match its pivot, lever excursion and hand contact.
  {
    const sw=d.canyon.switch;
    const {rail,finish}=workshop('Passage • winch',sw.x-d.origin,sw.z,sw.yaw,sw.y,preview);
    const bar=(c,x,y,w,h,z,t,f)=>rail(c,x-w/2,y,x+w/2,y,h,z,t,f);
    bar(iron,0,.114,2.34,.32,.71,1.42,'iron');
    bar(dark,0,1.421,2.08,2.41,.324,.93);
    for(let i=-3;i<=3;i++)bar(i%2?oak:0xb26232,i*.287,1.44,.272,2.38,-.614,.086);
    for(const s of [-1,1]){
      const x=s*.976;
      rail(oak,x,.21,x,2.67,.335,.49,1.165);
      rail(honey,x,.31,x,2.63,.189,.534,.12);
      for(const v of [.41,1.464,2.465]){
        bar(iron,x,v,.372,.226,.56,1.274,'iron');
        bar(gold,x,v,.108,.111,.608,.074,'brass');
      }
      bar(gold,s*.727,1.464,.109,2.05,.545,.186,'brass');
      bar(iron,s*.826,1.464,.19,.234,.91,.421,'iron');
      bar(gold,s*.82,1.464,.107,.11,.948,.046,'brass');
    }
    bar(0x24222b,0,1.44,1.49,2.22,.341,.171,'iron');
    bar(dark,0,2.657,2.34,.176,.694,1.43);
    bar(0x536169,0,2.774,2.396,.066,.752,1.532,'iron');
    for(const h of [.321,2.527])bar(gold,0,h,1.57,.08,.579,.108,'brass');
    finish();
    const pivot=group(preview,sw.x-d.origin,sw.y,sw.z);
    pivot.rotation.y=sw.yaw;
    const lever=group(pivot,0,1.24*1.18,.74*1.18);
    const lens=new T.MeshStandardMaterial({roughness:.36,metalness:.14});
    const paddle=box(lever,lens,0,0,0,1.286,2.046,.46,.101);
    paddle.name='Gate lever';
    // Inset ivory power marks keep both states distinct without colour.
    const ivory=new T.MeshBasicMaterial({color:0xffecc2});
    box(lever,ivory,0,.544,.241,.102,.483,.042);
    const ring=new T.Mesh(new T.TorusGeometry(.24,.048,6,24),ivory);
    ring.position.set(0,-.5,.24);lever.add(ring);
    let value=0;
    preview.userData.gateLever=(on,dt)=>{
      value+=((on?1:0)-value)*(1-Math.exp(-16*dt));
      lever.rotation.x=.29-.58*value;
      lens.color.set(on?0x00d682:0xff3a18);
      lens.emissive.copy(lens.color).multiplyScalar(.38);
    };
    preview.userData.gateLever(d.canyon.open,0);
  }

  // Two counters on unequal grades. A continuous dark carcass closes
  // the slope under the lapped boards, even on the downhill return.
  for(const {x,z,y,yaw,r,side,roof} of d.canyon.stalls){
    const market=side<0,trim=market?oxblood:blue,R=r+.28;
    const {rail,face,finish,smoothTurn,loft}=workshop(market?'Passage • orchard':'Passage • assay',x,z,yaw,y);
    const plank=(c,x,y,w,h,z,d,f)=>rail(c,x-w/2,y,x+w/2,y,h,z,d,f);
    const post=(c,x,a,b,w,z,t,f)=>rail(c,x,a,x,b,w,z,t,f);
    const timber=[0xaa6039,oak,0xc27a45,0xb16942,0x95502f];
    plank(dark,0,.18,2*r,1.54,.94,1.88);
    for(let i=0;i<12;i++){
      const a=(i-5.5)*r/6;
      post(timber[i%5],a,-.61,.94,r/6-.012,.991,.07);
      post(timber[(i+1)%5],a,-.61,2.71,r/6-.009,-.91,.1);
    }
    for(const s of [-1,1]){
      for(let i=0;i<7;i++)plank(timber[(i+2)%5],s*r,-.49+i*.225,.081,.216,.97,1.92);
      for(const v of [-.87,.86]){
        const a=s*(r-.105);
        post(dark,a,-.64,roof(a,v)-.09,.206,v+.11,.22);
        post(honey,a,.06,2.71,.108,v+.124,.045);
        for(const h of [.22,2.53])plank(iron,a,h,.25,.12,v+.135,.27,'iron');
        rail(oak,a,2.12,a-s*.55,2.7,.134,v+.117,.184);
      }
      plank(oak,s*(r-.092),2.76,.17,.19,1.39,2.78);
    }
    plank(trim,0,.18,2*r,.2,1.01,.088,'paint');
    plank(cream,0,.78,2*r,.056,1.017,.069,'paint');
    plank(dark,0,.98,2*r+.16,.13,1.1,2.18);
    plank(honey,0,1.058,2*r+.19,.048,1.115,2.21);
    plank(trim,0,2.73,2*r+.14,.28,1.03,2.04,'paint');
    for(const h of [2.61,2.845])plank(cream,0,h,2*r+.19,.047,1.062,.082,'paint');
    for(const h of [1.56,2.11]){
      plank(oak,0,h,2*r-.23,.09,-.48,.45);
      plank(honey,0,h+.055,2*r-.23,.057,-.46,.04);
      for(const s of [-1,1])plank(dark,s*(r-.52),h-.11,.12,.15,-.54,.38);
    }
    // Wrap each strip over the roof and back under its visible eaves.
    function sheet(a,b,c,f,lip=1.43){
      const at=(x,z,h=0)=>[x,roof(x,z)+h,z];
      const lid=[at(a,lip),at(b,lip),at(b,-1.43),at(a,-1.43)];
      const low=[at(a,1.43,-.098),at(b,1.43,-.098),at(b,-1.43,-.098),at(a,-1.43,-.098)];
      face(c,lid,f);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        if(i%2&&!(i===1&&b===R||i===3&&a===-R))continue;
        face(c,[lid[j],lid[i],low[i],low[j]],f,.81);
      }
      face(c,low.reverse(),f,.62);
    }
    if(market){
      // Faded ticking with a scalloped, bound drop and deep returns.
      // The cloth rolls over its front pole, from [height, z] to the drop.
      const tape=0x7c2b2c,lap=0xe9ca95;
      const roll=[[roof(0,1.37),1.37],[3.138,1.405],[3.119,1.429],[3.088,1.439]];
      for(let j=0;j<11;j++){
        const a=R*(2*j/11-1),b=R*(2*(j+1)/11-1),c=j%2?cream:0xb43b29;
        sheet(a,b,c,'canvas',1.37);
        loft(c,roll.map(([y,z])=>[[a,y,z],[b,y,z]]),'canvas');
        const edge=[[a,roof(a,1.43)-.044,1.436]];
        for(let i=0;i<=8;i++)edge.push([(a+b)/2-(b-a)*.5*cos(i*PI/8),2.949-.155*sin(i*PI/8),1.449]);
        edge.push([b,roof(b,1.43)-.044,1.436]);
        face(c,edge,'canvas');face(c,[...edge].reverse(),'canvas',.78);
        // Fold bias tape around the cut edge, inside each scallop.
        const hem=[];
        for(let i=0;i<=8;i++){
          const [x,y]=edge[i+1],p=.155*cos(i*PI/8),q=(b-a)*.5*sin(i*PI/8),l=Math.hypot(p,q);
          hem.push([[.037,1.449],[.004,1.434],[-.009,1.448],[.004,1.463],[.03,1.463],[.037,1.448]]
            .map(([t,z])=>[x+t*p/l,y+t*q/l,z]));
        }
        // The outside corners have no neighbouring lap, so bind them higher.
        if(!j)hem.unshift(hem[0].map(([x,,z])=>[x,3.05,z-.009]));
        if(j===10)hem.push(hem[8].map(([x,,z])=>[x,3.05,z-.009]));
        loft(tape,hem,'canvas');
        if(!j)continue;
        // One low felled lap covers each join, over the pole to the notch.
        const seam=[[roof(0,-1.43),-1.43,.977,.215],[roof(0,1.35),1.35,.977,.215],
          [3.138,1.405,.88,.47],[3.119,1.429,.6,.8],[3.088,1.44,.1,.995],[2.952,1.451,0,1]];
        const fold=seam.map(([y,z,v,w],i)=>{
          const h=i===5?.016:.011;
          return [[-.029,-.003],[-.018,h],[.018,h],[.029,-.003]].map(([u,t])=>[a+u,y+t*v,z+t*w]);
        });
        loft(lap,fold,'canvas');face(lap,fold[0],'canvas',.8);
      }
      // The same tape closes both raw sides, front to back.
      for(const s of [-1,1]){
        const ends=[[-1.44,0],[1.36,0],[1.425,-.012],[1.458,-.035]].map(([z,drop])=>[[-.047,-.004],[-.012,.012],[.013,-.006],[.02,-.049],
          [.013,-.092],[-.012,-.11],[-.047,-.094]].map(([o,h])=>[s*(R+o),roof(0,Math.min(z,1.43))+h+drop,z]));
        if(s<0)for(const ring of ends)ring.reverse();
        loft(tape,ends,'canvas');
        face(tape,[...ends[3]].reverse(),'canvas');face(tape,ends[0],'canvas',.8);
      }
      for(const s of [-1,1]){
        const a=s*(r-.106);
        rail(oak,a,roof(a,1.32)-.17,a,roof(a,1.32)-.06,.144,1.33,.12);
        post(iron,a,2.8,3.66,.103,-.83,.105,'iron');
        const panel=[[a,2.84,-1.32],[a,2.84,1.32],[a,roof(a,1.32)-.09,1.32],[a,roof(a,-1.32)-.09,-1.32]];
        face(oak,s<0?panel:panel.reverse());
      }
      plank(dark,0,3.58,2*r+.28,.13,-1.19,.16);
      plank(oak,0,2.984,2*r+.32,.151,1.37,.16);
      // Radius in fruit widths, height in stall units. Recessed poles
      // form the stem wells and the small dimple on the citrus.
      const fruitProfiles=[
        [[0,0],[.58,.022],[.87,.061],[1,.121],[.94,.179,.045],
          [.74,.213,.065],[.42,.217,.09],[.18,.204],[0,.201]],
        [[0,0],[.51,.019],[.84,.057],[1,.114],[.92,.173],
          [.66,.215],[.28,.239],[0,.228]],
        [[0,0],[.56,.016],[.88,.047],[1,.098],[.86,.151],
          [.57,.191],[.35,.224,.04],[0,.213]],
      ];
      const fruitColors=[0xb32d24,0xf39a24,0x91a447];
      for(let i=-1;i<=1;i++){
        const x=i*1.18;
        plank(oak,x,1.189,1.075,.214,.891,.82);
        plank(honey,x,1.287,1.1,.094,.921,.087);
        for(const s of [-1,1])plank(dark,x+.51*s,1.318,.078,.196,.91,.843);
        for(let j=0;j<9;j++){
          const t=.135+.012*sin(j*7+i),a=x+(j%3-1)*.308,z=.24+.255*Math.floor(j/3);
          const profile=fruitProfiles[i+1].map(([r,h,lobes])=>[t*r,h,lobes]);
          smoothTurn(a,1.25,z,profile,fruitColors[i+1],'plant',12,j*.71);
          if(i!==0){
            const well=i<0?.201:.213;
            smoothTurn(a,1.25,z,[[.016,well-.005],[.013,well+.009],[.009,.237],[0,.239]],
              i<0?0x745334:0x626238,'plant',6,j*.71);
          }
        }
      }
      const jar=[[0,0],[.105,0],[.122,.014],[.132,.043],[.134,.082],[.132,.199],
        [.126,.238],[.111,.264],[.087,.285],[.082,.307],[.086,.332],[0,.332]];
      const lid=[[0,.329],[.087,.329],[.095,.335],[.099,.345],[.099,.367],[.092,.379],[0,.38]];
      // The old 11 entries repeated the first five at identical shelf positions.
      for(let j=0;j<6;j++){
        const h=j%2?1.61:2.16,a=(j-2.5)*.49;
        smoothTurn(a,h,-.682,jar,j%3?0xba5432:blue,'glaze',16);
        smoothTurn(a,h,-.682,lid,cream,'cork',16);
      }
    }else{
      // Standing seams run down the pitched cap. Paired trusses and an
      // inset sunburst hold the small balance under the ridge.
      for(const s of [-1,1]){
        sheet(s<0?-R:0,s<0?0:R,0x456566,'iron');
        for(let j=0;j<6;j++)rail(0x577476,0,3.933,s*R,3.173,.056,1.42-j*.553,.055,'iron');
        for(const v of [1.384,-1.19]){
          rail(honey,0,3.732,s*R,2.972,.15,v,.16);
          rail(oak,0,3.65,s*1.16,2.82,.126,v-.046,.119);
          // Set the post behind the rafter face, where the two overlap.
          post(dark,s*(r-.093),2.76,3.14,.16,v-.012,.16);
        }
      }
      // A rolled ridge cap beds over the seam heads. Its wings turn down
      // to the pans, leaving a soft highlight along the crest.
      const crest=[[-.135,3.855],[-.135,3.92],[-.118,3.937],[-.05,3.96],[-.03,3.974],[0,3.988],
        [.03,3.974],[.05,3.96],[.118,3.937],[.135,3.92],[.135,3.855]];
      const ridge=[-1.448,1.448].map(z=>crest.map(([x,y])=>[x,y,z]));
      loft(iron,ridge,'iron');
      face(iron,[...ridge[1]].reverse(),'iron');face(iron,ridge[0],'iron',.8);
      // Hem the raw sheet over a wire. Six straight runs meet in mitres
      // at the eaves and peak, with no normals shared across a corner.
      const verge=[[-R,-1.43,-1,-1],[-R,1.43,-1,1],[0,1.43,0,1],[R,1.43,1,1],[R,-1.43,1,-1],[0,-1.43,0,-1]]
        .map(([x,z,u,v])=>[[-.043,-.094],[-.01,-.11],[.015,-.092],[.022,-.049],[.015,-.006],[-.01,.01],[-.043,-.004]]
          .map(([o,h])=>{const X=x+u*o;return [X,roof(Math.min(R,Math.abs(X)),0)+h,z+v*o]}));
      for(let i=0;i<6;i++)loft(0x4b6b6c,[verge[i],verge[(i+1)%6]],'iron');
      post(oak,0,2.8,3.69,.17,1.342,.134);
      for(let j=0;j<4;j++){
        const a=j*PI/4;
        rail(gold,-.32*cos(a),3.26-.32*sin(a),.32*cos(a),3.26+.32*sin(a),.085,1.436,.079,'brass');
      }
      plank(blue,0,3.26,.232,.23,1.463,.049,'enamel');
      // Filled canvas rounds into a pinched throat; loose cloth flares
      // above the leather tie and folds back into the recessed mouth.
      const sack=[[0,0],[.21,0],[.299,.074,.02],
        [.325,.196,.019],[.313,.333,.025],[.281,.419,.028],[.225,.482,.047],
        [.153,.523,.085],[.105,.552,.07],[.115,.603,.115],
        [.148,.68,.065],[.123,.672,.065],[.091,.638,.045],[0,.625]];
      const tie=[[.1,.547],[.119,.551],[.122,.563],[.115,.579],[.103,.581]];
      for(const x of [-1.29,1.29]){
        const phase=x<0?.19:.82;
        smoothTurn(x,1.09,.43,sack,x<0?0xc69660:0xb88957,'canvas',20,phase);
        smoothTurn(x,1.09,.43,tie,dark,'leather',12,phase);
      }
      // A broad stepped foot, tapered spindle and pivot carry the beam.
      const stand=[[0,0],[.227,0],[.25,.01],[.257,.029],[.243,.072],[.22,.09],
        [.083,.127],[.055,.163],[.043,.202],[.037,.864],
        [.047,.909],[.081,.946],[.092,.959],[.056,1.004],[0,1.05]];
      smoothTurn(0,1.08,.66,stand,gold,'brass',16);
      rail(iron,-.69,1.96,.69,2.03,.068,.701,.082,'iron');
      // Spun pans have a rolled lip and a recessed bowl.
      const pan=[[0,0],[.168,.012],[.23,.061],[.262,.107],
        [.277,.125],[.276,.136],[.266,.143],[.251,.139],[.241,.122],
        [.167,.049],[0,.043]];
      for(const s of [-1,1]){
        const x=s*.58,h=1.47+s*.031;
        for(const j of [-1,1])rail(gold,x,h+.515,x+.249*j,h+.131,.019,.692,.026,'brass');
        smoothTurn(x,h,.674,pan,gold,'brass',20);
      }
      const jar=[[.133,.012],[.148,.071],[.15,.181],
        [.144,.243],[.112,.282],[.111,.309]];
      const foot=[[.132,0],[.158,.009],[.16,.043],[.152,.058],[.142,.061]];
      const lid=[[.108,.282],[.156,.287],[.167,.299],[.167,.316],
        [.152,.336],[0,.338]];
      for(let i=0;i<7;i++){
        const x=(i%4-1.5)*.84,h=i<4?1.607:2.157;
        smoothTurn(x,h,-.652,jar,0xffc767,'glaze',16);
        smoothTurn(x,h,-.652,foot,iron,'iron',12);
        smoothTurn(x,h,-.652,lid,iron,'iron',16);
      }
    }
    finish();
  }

  for(const {x,z,w,eave,rise} of d.canyon.court){
    const shed=rise>0,r=w/2,trim=shed?oxblood:blue;
    const {rail,face,wheel,finish,pos}=workshop(shed?'South court • wheelwright':'South court • dry goods',x,z,PI);
    const bar=(c,x,y,w,h,z,t,f)=>rail(c,x-w/2,y,x+w/2,y,h,z,t,f);
    const stile=(c,x,y,h,w,z,t,f)=>rail(c,x,y-h/2,x,y+h/2,w,z,t,f);
    const peak=u=>eave+rise*(1-Math.abs(u)/r);
    // Lapped boards taper individually up the gable. Dress the returns
    // too, particularly the exposed end facing the red stockade.
    const courses=Math.ceil((eave+rise)/.294);
    for(let i=0;i<courses;i++){
      const y=i*(eave+rise)/courses,Y=(i+1)*(eave+rise)/courses;
      const width=h=>rise&&h>eave?r*(1-(h-eave)/rise):r;
      const a=width(y),b=width(Y),c=shed?[0x985131,0xa75b34,0x924933]:[0xbb8856,0xca9260,0xbd8451];
      const col=c[i%3],light=y<.5?.55:y>3&&y<4.4?.69:.94;
      const loop=[[-a,y,.065],[a,y,.065],[b,Y,-.015]];
      if(b>.001)loop.push([-b,Y,-.015]);
      face(col,loop,'cedar',light);
      face(dark,[[-a,y,-.03],[a,y,-.03],[a,y,.065],[-a,y,.065]]);
      if(y>=eave)continue;
      for(const s of [-1,1]){
        const X=s*(r-.06),A=X+s*.065,B=X-s*.015;
        // The wheelwright's exposed west return meets the same timber sill
        // and cap as the frontage, behind the full-height corner post.
        // Keep the upper part of the third lapped course at its exact plane.
        if(shed&&s>0&&y<.695){
          if(Y>.695){
            const seam=A+(B-A)*(.695-y)/(Y-y);
            face(col,[[seam,.695,.035],[seam,.695,-6.6],[B,Math.min(eave,Y),-6.6],[B,Math.min(eave,Y),.035]],'cedar',light*.83);
          }
          continue;
        }
        const side=[[A,y,.035],[A,y,-6.6],[B,Math.min(eave,Y),-6.6],[B,Math.min(eave,Y),.035]];
        face(col,s>0?side:side.reverse(),'cedar',light*.83);
        const lip=[[B,y,-6.6],[A,y,-6.6],[A,y,.035],[B,y,.035]];
        face(dark,s>0?lip:lip.reverse());
      }
    }
    if(shed){
      // Dark structural sill, with a projecting oak cap of the same
      // height as the front trim. The post closes its street end.
      // Do not grow the original return envelope (r+.005), or cut any
      // floor, window, front or hidden opposite-return geometry.
      const X=r-.005,A=r+.005,low=.585,top=.695,z0=-.22,z1=-6.6;
      const pitch=(eave+rise)/courses,course=Math.floor(top/pitch);
      const seam=A-.08*(top-course*pitch)/pitch;
      face(dark,[[X,0,z0],[X,0,z1],[X,low,z1],[X,low,z0]],'cedar',.71);
      face(oak,[[A,low,z0],[A,low,z1],[A,top,z1],[A,top,z0]],'cedar',.83);
      face(dark,[[X,low,z0],[X,low,z1],[A,low,z1],[A,low,z0]],'cedar',.71);
      face(oak,[[A,top,z0],[A,top,z1],[seam,top,z1],[seam,top,z0]],'cedar',.83);
      // The original closed back wall already covers x<=r. Close only
      // the five-mm outer cap strip, sharing its edge without coplanar overlap.
      face(oak,[[r,low,z1],[r,top,z1],[A,top,z1],[A,low,z1]],'cedar',.71);
    }
    for(const s of [-1,1]){
      const a=s*r;
      const back=[[0,0,-6.6],[0,peak(0),-6.6],[a,eave,-6.6],[a,0,-6.6]];
      face(dark,s>0?back:back.reverse());
      // Fold the sheet itself. Seams drain from the ridge on the shop
      // and run away from the false front on the flat roof.
      const span=shed?6.9:r,pans=Math.round(span/.49);
      const section=(u,h)=>shed?[[0,peak(0)+h,.26-u],[a,eave+h,.26-u]]:
        [[s*u,eave+h,.26],[s*u,eave+h,-6.64]];
      let prev=section(0,0);
      function fold(u,h,c){
        const next=section(u,h),loop=[prev[0],prev[1],next[1],next[0]];
        face(c,(s>0)===shed?loop:loop.reverse(),'iron');
        prev=next;
      }
      for(let i=0;i<pans;i++){
        const u=span*(i+.5)/pans,c=shed?0x867872:0x737579;
        fold(u-.034,0,c);
        fold(u-.013,.034,0x625956);
        fold(u+.013,.034,0xa6998b);
        fold(u+.034,0,c);
        fold(span*(i+1)/pans,0,c);
      }
      rail(dark,0,peak(0),a,eave,.26,.29,.49);
      rail(cream,0,peak(0),a,eave,.089,.31,.047,'paint');
      stile(dark,s*(r-.14),eave/2,eave,.29,.21,.43);
      stile(trim,s*(r-.14),eave/2,eave-.18,.19,.24,.05,'paint');
    }
    bar(dark,0,.29,w,.64,.19,.31);
    bar(oak,0,.64,w,.11,.255,.31);
    function sash(x,y,w,h){
      bar(dark,x,y,w+.23,h+.28,.139,.22);
      for(const s of [-1,1]){
        for(const t of [-1,1]){
          const a=x+s*w*.25,b=y+t*h*.25;
          bar(t>0?0x436377:0x203749,a,b,w*.49,h*.5,.168,.05,'pane');
        }
        stile(trim,x+s*w/2,y,h+.23,.14,.243,.189,'paint');
        bar(cream,x,y+s*(h/2+.03),w+.37,.121,.28,.31,'paint');
      }
      stile(cream,x,y,h,.053,.213,.069,'paint');
      bar(cream,x,y,w,.051,.214,.071,'paint');
      bar(dark,x,y-h/2-.12,w+.46,.116,.32,.32);
    }
    // A workshop light on the exposed return, framed into the siding.
    // Rotate the joinery in place, preserving local grain and winding.
    function returnWindow(s,y){
      const first=pos.length;
      sash(0,y,1.97,2.11);
      for(let i=first;i<pos.length;i+=3){
        const u=pos[i];
        pos[i]=s*(r-.047+.61*pos[i+2]);
        pos[i+2]=-2.13-s*u;
      }
    }
    returnWindow(shed?1:-1,2.47);
    if(!shed)returnWindow(-1,6.53);
    if(shed){
      // Two closed, diagonally braced sliding leaves with wall-hung stock.
      for(const s of [-1,1]){
        const a=1.27*s;
        bar(dark,a,1.8,2.53,3.62,.161,.18);
        for(let j=-4;j<=4;j++)stile(j%2?0x335659:0x365e62,a+j*.267,1.78,3.44,.254,.192,.08,'paint');
        rail(oak,a-s*1.15,.23,a+s*1.15,3.28,.174,.259,.085);
        for(const t of [-1,1]){
          stile(honey,a+t*1.15,1.78,3.34,.15,.296,.15);
          bar(honey,a,1.78+t*1.59,2.42,.15,.296,.15);
        }
        wheel(a,1.58,.373,.976);
        sash(s*3.25,2.16,.85,1.63);
      }
      bar(iron,0,3.61,5.64,.13,.31,.15,'iron');
      // Slatted loft ventilator follows the pitch.
      for(let j=0;j<8;j++)bar(j%2?dark:oak,0,5.05+j*.24,5.1-j*.53,.21,.156,.16);
      for(const s of [-1,1])rail(cream,s*2.86,4.91,0,6.95,.134,.217,.162,'paint');
    }else{
      // Projecting false front with chased cornice, inset fanlight and
      // shuttered lodging windows above the shop.
      for(const [W,y,h] of [[9.58,9.26,.48],[6.4,9.68,.36],[5.56,10.15,.55]]){
        bar(trim,0,y,W,h,.17,.38,'paint');
        bar(dark,0,y+h*.5,W+.17,.103,.29,.52);
        bar(cream,0,y+h*.5+.058,W+.21,.051,.31,.54,'paint');
      }
      for(let j=-8;j<=8;j++)stile(cream,j*.528,8.86,.34,.161,.24,.25,'paint');
      for(const y of [4.58,8.57])bar(trim,0,y,w,.24,.25,.32,'paint');
      for(let j=-1;j<=1;j++){
        const a=j*3;
        sash(a,6.53,1.57,2.51);
        for(const s of [-1,1])for(let k=0;k<10;k++)
          bar(oxblood,a+s*1.116,5.47+.235*k,.417,.199,.19,.12,'paint');
      }
      for(let j=-4;j<=4;j++){
        const a=j*.28;
        rail(gold,1.04*sin(a),9.17+.23*cos(a),1.91*sin(a),9.17+1.05*cos(a),.082,.226,.079,'brass');
      }
      sash(0,2.02,1.54,2.79);
      for(const s of [-1,1]){
        const a=2.79*s;
        sash(a,2.21,2.87,2.67);
        // Folded striped serapes drape over a polished timber display rail.
        for(let j=-1;j<=1;j++){
          const X=a+j*.873,Y=2.43+j*.127;
          const bands=[blue,oxblood,0xbd682a],palette=[bands[j+1],cream,0x51323a,cream,bands[j+1]];
          for(let k=0;k<16;k++){
            const at=(u,v)=>[X+u,Y-1.35*v+.037*cos(7*u),.294+.104*sin(v*PI)+.026*cos(21*u)];
            for(let l=0;l<6;l++){
              const L=(l-3)*.132,R=L+.132;
              face(palette[k%8<4?k%8:4],[at(L,k/16),at(L,(k+1)/16),at(R,(k+1)/16),at(R,k/16)],'cloth');
            }
          }
          for(let l=-4;l<=4;l++)stile(cream,X+l*.084,Y-1.399,.162,.027,.311,.033,'cloth');
          bar(oak,X,Y,.854,.072,.31,.133);
        }
      }
    }
    // Standing seam canopy. Its ties return into the lintel instead of
    // leaving a line of bollards across the lane.
    const n=shed?22:26;
    for(let i=0;i<n;i++){
      const a=-r+i*w/n,b=a+w/n;
      const at=(x,z,lift=0)=>[x,4.31-.32*z+lift,z];
      const c=shed?0x485962:i%2?0x913728:0x9e422c;
      face(c,[at(a,2.06),at(b,2.06),at(b,-.05),at(a,-.05)],'iron');
      face(dark,[at(a,-.05,-.04),at(b,-.05,-.04),at(b,2.06,-.04),at(a,2.06,-.04)]);
      face(c,[at(a,2.06),at(a+.021,2.06,.056),at(a+.021,-.05,.056),at(a,-.05)],'iron');
      face(c,[at(a+.021,2.06,.056),at(a+.042,2.06),at(a+.042,-.05),at(a+.021,-.05,.056)],'iron');
      if(!shed){
        const loop=[[b,3.62,2.03],[a,3.62,2.03]];
        for(let j=0;j<=8;j++)loop.push([a+(b-a)*j/8,3.49-.165*sin(j*PI/8),2.03]);
        face(i%2?oxblood:cream,loop,'canvas');
        face(i%2?oxblood:cream,loop.reverse(),'canvas',.68);
      }
    }
    bar(dark,0,3.628,w,.145,2.076,.214);
    bar(cream,0,3.668,w,.057,2.091,.035,'paint');
    for(const X of [-r+.15,-1.17,1.17,r-.15]){
      const profile=[[0,3.05],[1.91,3.57],[1.91,3.695],[0,4.27]];
      for(const s of [-1,1]){
        const side=profile.map(([z,y])=>[X+s*.09,y,z]);
        face(oak,s<0?side:side.reverse());
      }
      for(let i=0;i<4;i++){
        const [a,h]=profile[i],[b,H]=profile[(i+1)%4];
        face(dark,[[X-.09,h,a],[X-.09,H,b],[X+.09,H,b],[X+.09,h,a]]);
      }
    }
    finish();
  }
  // Pleated parade bunting fixed to the hotel balcony, with a shorter
  // pair on the barber canopy. The post lanterns remain visible below.
  {
    const {face,finish}=workshop('Court • parade cloth',0,0,0);
    function swag(x,z,yaw,left,right,y,h){
      const point=(t,k)=>{
        const fold=sin(PI*t),u=left+(right-left)*t;
        const v=.025+k*(.041*cos(PI*18*t)+.12*fold+.079);
        return [x+cos(yaw)*u+sin(yaw)*v,y-h*fold*k-k*.081,z-sin(yaw)*u+cos(yaw)*v];
      };
      // Hem fastened to a continuous timber strip under the fascia.
      const anchor=(u,h,v)=>[x+cos(yaw)*u+sin(yaw)*v,y+h,z-sin(yaw)*u+cos(yaw)*v];
      const a=anchor(left,.04,.045),b=anchor(right,.04,.045);
      face(oak,[anchor(left,-.06,.045),anchor(right,-.06,.045),b,a]);
      face(honey,[a,b,anchor(right,.04,-.36),anchor(left,.04,-.36)]);
      for(const [l,r,c] of [[0,.51,oxblood],[.51,.66,cream],[.66,.93,blue],[.93,1,0xe8a853]]){
        for(let j=0;j<36;j++){
          const a=j/36,b=(j+1)/36;
          const strip=[point(a,r),point(b,r),point(b,l),point(a,l)];
          face(c,strip,'cloth');face(c,strip.reverse(),'cloth',.77);
        }
      }
    }
    const row=[-5.59,-1.99,1.99,5.59];
    for(let j=0;j<3;j++)swag(-66.7,45.21,0,row[j],row[j+1],5.14,.65);
    const a=136.4*PI/180;
    for(const [l,r] of [[-5.205,-3.485],[-3.485,-.865]])
      swag(-85.75+3.8*sin(a),66.1+3.8*cos(a),a,l*1.4,r*1.4,4.72,.53);
    finish();
  }
  // Wall lanterns in the stockade uprights. Swage a half-round copper
  // bonnet and ribbed amber lens flush against each post, above head height.
  {
    const {face,finish}=workshop('Court • pass lanterns',0,0,0);
    for(const {x,z,yaw} of d.canyon.sideGates)for(const side of [-1,1]){
      const c=cos(yaw),s=sin(yaw);
      const at=(a,y,r,lip=0)=>{
        const u=side*4.1+(r+lip)*sin(a),v=.59+(.74*r+lip)*cos(a);
        return [x+c*u+s*v,3.81+y,z-s*u+c*v];
      };
      const shape=[[-.94,.018],[-.76,.17],[-.71,.32],[-.62,.33],[-.58,.25],
        [-.42,.265],[.28,.32],[.42,.31],[.45,.386],[.52,.39],[.57,.32],
        [.71,.154],[.79,.154],[.85,.067],[.94,.012]];
      for(let j=0;j<24;j++){
        const a=(j/24-.5)*PI,b=a+PI/24;
        for(let i=1;i<shape.length;i++){
          const [y,r]=shape[i-1],[Y,R]=shape[i],lens=i>=5&&i<=7,ring=i===3||i===9||i===12;
          face(lens?0xffcb73:ring?gold:iron,[at(a,y,r),at(b,y,r),at(b,Y,R),at(a,Y,R)],
            lens?'glass':ring?'brass':'iron',lens?1.14+.11*sin(a*15):1);
          if(lens&&j%6===3)face(iron,[at(a,y,r,.014),at(b,y,r,.014),at(b,Y,R,.014),at(a,Y,R,.014)],'iron');
        }
      }
    }
    finish();
  }
  // Flush boards meet a continuous cedar nosing. The joint is part of
  // the top surface. Only the vertical returns pass below the sand.
  const {face,finish}=workshop('Court • boardwalk aprons',0,0,0);
  function apron(x,z,yaw,width,depth,arch,back=0){
    const n=Math.round(width/.31),c=cos(yaw),s=sin(yaw);
    function section(i){
      const t=i/n,a=width*(t-.5),end=depth+arch*sin(PI*t)**4;
      const at=(b,h)=>[x+a*c+b*s,h,z+b*c-a*s];
      return [at(back,-.025),at(back,.023),at(end-.11,.023),
        at(end,.023),at(end,-.025)];
    }
    let L=section(0),run=0;
    function cap(p,right){
      for(let j=1;j<3;j++){
        const low=k=>[p[k][0],-.025,p[k][2]];
        const loop=[p[j],p[j+1],low(j+1),low(j)];
        face(0x754126,right?loop:loop.reverse());
      }
    }
    cap(L,false);
    function strip(R,col){
      face(col,[L[1],L[2],R[2],R[1]]);
      // Carry grain around the entire curve, including the narrow joints.
      const next=run+.24*Math.hypot(R[3][0]-L[3][0],R[3][2]-L[3][2]);
      face(0x965732,[L[3],R[3],R[2],L[2]],'cedar',1,
        [[0,run],[0,next],[.064,next],[.064,run]]);
      face(0x804729,[L[3],L[4],R[4],R[3]],'cedar',1,
        [[0,run],[-.028,run],[-.028,next],[0,next]]);
      run=next;
      face(0x754126,[L[0],L[1],R[1],R[0]]);
      L=R;
    }
    for(let i=0;i<n;i++){
      const col=[0xa5633d,0xac6e43,0xa1603b,0xb9774b,0xae724a][i%5];
      if(i)strip(section(i+.009*n/width),0x854d30);
      strip(section(i+1),col);
    }
    cap(L,true);
  }
  const C=d.canyon,S=C.souvenirs,B=C.gallery?.site;
  for(const [x,w,l] of [[-76.5,6.72,.74],[-66.7,10.81,1.36],[-56.9,6.72,.74]])
    apron(x,45.18,0,w,.63,l);
  const from=(frame,v,yaw,w,l,h,back)=>apron(frame.x+sin(yaw)*v,frame.z+cos(yaw)*v,yaw,w,l,h,back);
  // Start under the raised threshold lips, clear of the shop floor.
  from(S,1.435,S.yaw+PI,10.65,.205,1.14);
  if(B){
    // Gallery only. Splay the boards from under the step to a bowed
    // firing line. Keep the same flush top, below the resting confetti.
    const c=cos(B.yaw),s=sin(B.yaw);
    function section(t){
      const v=5.48-.68*t*t,u=3.22*t;
      const at=(x,z,y=.023)=>[B.x+c*x+s*z,y,B.z-s*x+c*z];
      return [at(2.58*t,2.605,-.025),at(2.58*t,2.605),at(u,v-.22),
        at(u,v-.165),at(u,v),at(u,v,-.025)];
    }
    // Painted lozenges on the two edging boards echo the counter panels.
    // Cut them into the surface so the paint never floats over the grain.
    function edging(L,R){
      const at=(x,y)=>L[1].map((a,i)=>(a+(L[2][i]-a)*y)*(1-x)+
        (R[1][i]+(R[2][i]-R[1][i])*y)*x);
      const paint=(color,loop)=>face(color,loop,'paint',1,loop.map(([x,,z])=>
        [((x-B.x)*c-(z-B.z)*s)*.58,((x-B.x)*s+(z-B.z)*c)*.24]));
      const ground=loop=>paint(0x713929,loop);
      let left=L[1],right=R[1],tip=at(.5,.05);
      ground([right,left,tip]);
      for(let j=0;j<3;j++){
        const mid=.2+.3*j,far=at(.5,mid+.15);
        const a=at(.09,mid),b=at(.91,mid);
        // Run the field right up to each point, without splitting the
        // outside edges shared with the return and the adjacent seam.
        ground([left,a,tip]);ground([right,tip,b]);
        if(j){ground([L[1],a,left]);ground([R[1],right,b])}
        const outer=[a,far,b,tip];
        const inner=[at(.27,mid),at(.5,mid+.084),at(.73,mid),at(.5,mid-.084)];
        for(let i=0;i<4;i++){
          const k=(i+1)%4;
          paint(honey,[outer[i],outer[k],inner[k],inner[i]]);
        }
        paint(j===1?blue:oxblood,inner);
        left=a;right=b;tip=far;
      }
      ground([L[1],L[2],left]);ground([R[1],right,R[2]]);
      ground([left,L[2],tip]);ground([right,tip,R[2]]);
      ground([L[2],R[2],tip]);
    }
    let L=section(-1),run=0;
    function end(p,right){
      for(let i=1;i<4;i++){
        const low=k=>[p[k][0],-.025,p[k][2]];
        const loop=[p[i],p[i+1],low(i+1),low(i)];
        face(0x713929,right?loop:loop.reverse());
      }
    }
    function board(t,col){
      const R=section(t);
      if(col)face(col,[L[1],L[2],R[2],R[1]]);
      else edging(L,R);
      // Carry grain along the nosing and its pale inlay.
      const next=run+.24*Math.hypot(R[4][0]-L[4][0],R[4][2]-L[4][2]);
      const strip=(i,color,a,b)=>face(color,[L[i],L[i+1],R[i+1],R[i]],'cedar',1,
        [[a,run],[b,run],[b,next],[a,next]]);
      strip(2,0xe3aa68,.128,.096);
      strip(3,0x87452a,.096,0);
      strip(4,0x713929,0,-.028);
      face(0x713929,[L[0],L[1],R[1],R[0]]);
      L=R;run=next;
    }
    end(L,false);
    board(-.852);
    const boards=[0xa96840,0xba7847,0xb37242,0xa46139,0xb67648];
    for(let i=0;i<15;i++){
      board(-.85+1.7*i/15+.002,0x693d2a);
      board(-.85+1.7*(i+1)/15-.002,boards[i%5]);
    }
    board(.852,0x693d2a);
    board(1);
    end(L,true);
  }
  for(const g of C.sideGates)from(g,.37,g.yaw,6.83,1.14,.13,-.28);
  for(const g of C.court)from(g,.12,PI,g.w-.14,1.89,.46);
  apron(-84.49,45.53,PI/6,6.54,.67,.49);
  const a=136.4*PI/180;
  apron(-85.75-4.25*cos(a)+3.64*sin(a),66.1+4.25*sin(a)+3.64*cos(a),a,5.99,.59,.71);
  finish(false);
  return cedar=>{
    // Copy just the maps before the boardwalk receives its own dress pass.
    for(const {material:m} of batches){
      for(const key of ['map','normalMap','roughnessMap','metalnessMap'])m[key]=cedar[key];
      m.normalScale.copy(cedar.normalScale);m.roughness=cedar.roughness;m.needsUpdate=true;
    }
  };
}
