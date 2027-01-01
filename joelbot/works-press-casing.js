import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,bake} from './models.js?v=0.1731.0-dev';
import {finishShader} from './park-finishes.js?v=0.1731.0-dev';

// Constructed casing for the press runway and the dressing on its two lateral
// crusher heads. View only. Every plate stays on or behind the collision planes:
// the runway is 6 x 16 (y 8..14.6) and each head is 6 x 4 x 3.8. Relief is cut
// inward, so the silhouette and the landing edges are the ones he stands on.
const NAVY=0x153650,INK=0x0e2438,TEAL=0x168298,DECK=0x25778f,FOLD=0x2b5f7c,
  STEEL=0x8fa6b5,SILVER=0xc6d3df,AMBER=0xffbc20,IMPACT=0xff642d,EMBER=0xc9431c;

function faces(quads){
  const p=[],n=[],u=new T.Vector3(),v=new T.Vector3(),o=new T.Vector3();
  for(const [a,b,c,d] of quads){
    o.fromArray(a);u.fromArray(b).sub(o);v.fromArray(d).sub(o);u.cross(v).normalize();
    for(const q of [a,b,c,a,c,d]){p.push(...q);n.push(u.x,u.y,u.z)}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  return g;
}
const walls=(lo,hi)=>lo.map((a,i)=>[a,lo[(i+1)%4],hi[(i+1)%4],hi[i]]);
// Pressed plate in XY facing +Z: back edge at z=0, chamfered to its face at t.
function plate(w,h,t,b=0){
  const r=(x,y,z)=>[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],top=r(w/2-b,h/2-b,t);
  return faces(t?[top,...walls(r(w/2,h/2,0),top)]:[top]);
}
// Folded cover: upright skirt, chamfered shoulder, flat top.
function cover(w,d,h,b){
  const r=(x,z,y)=>[[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]];
  const rim=r(w/2,d/2,h-b),top=r(w/2-b,d/2-b,h);
  return faces([...walls(r(w/2,d/2,0),rim),...walls(rim,top),top]);
}
// Painted diagonal bar, sheared so both ends finish level with the band.
const slash=(w,h,lean)=>faces([[[-w/2-lean,-h/2,0],[w/2-lean,-h/2,0],[w/2+lean,h/2,0],[-w/2+lean,h/2,0]]]);
const bolt=new T.CylinderGeometry(.075,.09,.035,6).rotateX(Math.PI/2).translate(0,0,.0175);

export function pressCasing(g,x,z){
  const back=-.3;                        // face of the recessed core
  const lower=[8.66,10.94],upper=[11.3,13.98];
  // Chamfered base and the walking plate; both fill the collision footprint.
  part(g,cover(6,16,.56,.08),INK,x,8,z);
  part(g,cover(6,16,.46,.07),DECK,x,14.14,z);
  box(g,NAVY,x,14.15,z,5.96,.05,15.96);
  // Flush seams where the three deck plates meet, clear of the crush zone.
  for(const u of [-3.4,2.4]){
    part(g,plate(5.6,.05,0),NAVY,x,14.604,z+u).rotation.x=-Math.PI/2;
    for(const s of [-1,1])for(const v of [-.22,.22])
      part(g,new T.CircleGeometry(.07,6),STEEL,x+s*2.5,14.605,z+u+v).rotation.x=-Math.PI/2;
  }
  for(const [turn,half,run] of [[Math.PI/2,3,16],[-Math.PI/2,3,16],[0,8,6],[Math.PI,8,6]]){
    const c=Math.cos(turn),s=Math.sin(turn);
    // u runs along the face, v is world height, out is measured from collision.
    const put=(geo,color,u,v,out)=>{
      const m=part(g,geo,color,x+c*u+s*(half+out),v,z-s*u+c*(half+out));
      m.rotation.y=turn;return m;
    };
    const bolts=(u,v,w,h,out,color=SILVER)=>{
      for(const a of [-1,1])for(const b of [-1,1])put(bolt,color,u+a*w/2,v+b*h/2,out);
    };
    const long=run>6,bays=long?4:1,pitch=run/bays;
    // Uprights and the belt that ties the two rows of panels together.
    for(let i=0;i<=bays;i++){
      const end=i===0||i===bays,w=end?.42:.36;
      const u=-run/2+i*pitch+(i===0?w/2:i===bays?-w/2:0);
      put(plate(w,5.6,.24,.05),TEAL,u,11.35,back);
      for(const v of [8.86,13.86])put(bolt,SILVER,u,v,-.06);
    }
    put(plate(run-.62,.3,.22,.05),FOLD,0,11.12,back);
    for(let i=0;i<=bays;i++){
      const u=Math.max(-run/2+.32,Math.min(run/2-.32,-run/2+i*pitch));
      put(plate(.6,.56,.265,.03),NAVY,u,11.12,back);
      for(const a of [-.18,.18])put(bolt,SILVER,u+a,11.12,-.035);
    }
    for(let i=0;i<bays;i++){
      const u=-run/2+(i+.5)*pitch,w=pitch-(long?.5:1.02),v0=(lower[0]+lower[1])/2,h0=lower[1]-lower[0],
        v1=(upper[0]+upper[1])/2,h1=upper[1]-upper[0];
      const vented=!long||i%2===(turn>0?0:1);
      // Upper row: a sheet-metal cover, or a framed louvre bank over a dark duct.
      if(vented){
        const W=Math.min(w-.8,2.9),H=h1-.64,edge=(w-W)/2,rail=(h1-H)/2;
        put(plate(W,H,0),INK,u,v1,back+.01);
        for(const a of [-1,1]){
          put(plate(edge,h1,.2,.04),TEAL,u+a*(W+edge)/2,v1,back);
          put(plate(W+.08,rail,.2,.04),TEAL,u,v1+a*(H+rail)/2,back);
        }
        for(let k=0;k<6;k++){
          // Hooded blade: the lower lip stands out and throws the shadow line.
          const y=v1+(k-2.5)*H/6;
          put(faces([[[-W/2,-.08,.15],[W/2,-.08,.15],[W/2,.11,0],[-W/2,.11,0]],
            [[-W/2,-.12,.14],[W/2,-.12,.14],[W/2,-.08,.15],[-W/2,-.08,.15]]]),DECK,u,y,back+.02);
        }
        bolts(u,v1,w-.3,h1-.3,-.1);
      }else{
        put(plate(w,h1,.2,.05),TEAL,u,v1,back);
        // Pressed stiffeners keep the wide sheet from reading as one slab.
        for(const a of [-1,0,1])put(plate(w/3-.24,h1-.62,.04,.06),DECK,u+a*(w/3-.06),v1,-.1);
        bolts(u,v1,w-.2,h1-.24,-.1);
      }
      // Lower row: removable service panels, one hinged door per long side.
      const door=!long||i===(turn>0?1:2);
      put(plate(w,h0,.17,.03),INK,u,v0,back);
      put(plate(w-.14,h0-.14,.055,.05),door?NAVY:FOLD,u,v0,-.135);
      bolts(u,v0,w-.46,h0-.46,-.08);
      if(door){
        put(plate(w-.86,h0-.8,.02,.02),FOLD,u,v0,-.08);
        for(const b of [-.62,.62])put(plate(.16,.4,.022,.02),STEEL,u-w/2+.2,v0+b,-.08);
        put(plate(.34,.62,.018,.02),INK,u+w/2-.8,v0,-.06);
        put(plate(.1,.42,.04,.015),AMBER,u+w/2-.8,v0,-.042);
        put(plate(.92,.5,.012,.01),SILVER,u-.35,v0+.32,-.06);
        for(let k=0;k<3;k++)put(plate(k<2?.66:.4,.045,0),NAVY,u-.35-(k<2?0:.13),v0+.45-k*.13,-.046);
      }else for(const b of [-.36,.36])put(plate(w-1,.3,.026,.05),DECK,u,v0+b,-.08);
    }
    // Hazard strip on the deck fascia, only along the crushers' own width.
    if(long){
      // Crusher centre is half a metre north of the runway centre.
      const mid=turn>0?.5:-.5;
      put(plate(3.8,.27,0),AMBER,mid,14.35,.003);
      for(let k=0;k<8;k++)put(slash(.22,.27,.07),INK,mid+(k-3.5)*.462,14.35,.005);
    }
  }
}

// Finish pairs are [metalness, roughness], keyed by the authored source tints.
const headFinishes={
  [STEEL]:[.78,.36], [SILVER]:[.88,.27],
  [INK]:[0,.68], [NAVY]:[0,.49], [FOLD]:[0,.42],
  [IMPACT]:[0,.44], [AMBER]:[0,.46], [EMBER]:[0,.55],
};
const bushingFinishes={
  [NAVY]:[.52,.43], // dark metal housing
  [AMBER]:[0,.76],  // dust seal
};

function bakeCrusher(g,finishes,envMap){
  let corners=0;
  const spans=g.children.map(({geometry,material})=>{
    corners+=geometry.index?.count??geometry.attributes.position.count;
    const [metal,rough]=finishes[material.color.getHex()]??[0,.5];
    return [corners,Math.round(metal*255),Math.round(rough*255)];
  });
  const mesh=bake(g,corners),geo=mesh.geometry,index=geo.index?.array;
  const mr=new Uint8Array(geo.attributes.position.count*2);
  // The rigid bake keeps the corner order and only shares vertices within a part.
  let i=0;
  for(const [end,metal,rough] of spans)for(;i<end;i++){
    const at=2*(index?index[i]:i);
    mr[at]=metal;
    mr[at+1]=rough;
  }
  geo.setAttribute('parkMR',new T.BufferAttribute(mr,2,true));
  const material=new T.MeshStandardMaterial({vertexColors:true,envMap:envMap??null,envMapIntensity:.78});
  material.onBeforeCompile=finishShader;
  material.customProgramCacheKey=()=>'park-mr-1';
  mesh.material=material;
  return mesh;
}

// Shared by both heads: local x=-3 is the striking plane, +x the actuator.
export function crusherDressing(live,anchors,envMap){
  const g=group(live),flat=(geo,color,x,y,z,axis)=>{
    const m=part(g,geo,color,x,y,z);
    if(axis==='strike')m.rotation.y=-Math.PI/2;
    if(axis==='top')m.rotation.x=-Math.PI/2;
    if(axis==='back')m.rotation.y=Math.PI/2;
    if(axis==='north')m.rotation.y=Math.PI;
    return m;
  };
  // Striking end: a backing plate carries three replaceable wear pads. The pad
  // faces are the exact closing plane; the joints between them are cut inward.
  box(g,INK,-2.7,-.105,0,.32,3.77,3.72);
  for(const [y,h,color] of [[-1.38,1.2,IMPACT],[-.1,1.24,AMBER],[1.17,1.18,IMPACT]]){
    flat(plate(3.78,h,.42,.1),color,-2.58,y,0,'strike');
    if(color===AMBER)for(let k=-3;k<=3;k++)flat(slash(.25,h-.22,.16),INK,-3.003,y,k*.5,'strike');
    else{
      flat(plate(2.5,h-.62,0),EMBER,-3.002,y,0,'strike');
      for(const a of [-1.52,1.52])for(const b of [-.28,.28]){
        flat(new T.CircleGeometry(.125,12),INK,-3.003,y+b,a,'strike');
        flat(new T.CircleGeometry(.07,6),STEEL,-3.005,y+b,a,'strike');
      }
    }
  }
  // Cover over the warning lamp. Its windows and the open band beneath it keep
  // the amber/red signal readable from the runway and from above.
  const lid=(x,z,w,d)=>part(g,cover(w,d,.085,.03),IMPACT,x,1.912,z);
  for(const s of [-1,1])lid(0,s*1.72,5.98,.48);
  for(const [x,w] of [[-2.68,.62],[0,.5],[2.68,.62]])lid(x,0,w,2.96);
  for(const x of [-2.68,0,2.68])for(const s of [-1,1])
    flat(new T.CircleGeometry(.085,6),SILVER,x,1.9985,s*1.72,'top');
  for(const s of [-1,1]){
    const side=s>0?'south':'north',out=(geo,c,x,y,z)=>flat(geo,c,x,y,s*z,side);
    // Bolted cheek plate at the pad joint, with a hardened slide shoe below.
    for(const x of [-2.48,2.62]){
      out(plate(x<0?.18:.24,3.4,.05,.03),NAVY,x,-.15,1.9);
      for(const y of [-1.55,-.52,.52,1.3])out(bolt,SILVER,x,y,1.945);
    }
    out(plate(4.7,.24,.055,.04),STEEL,.1,-1.82,1.9);
    for(const x of [-1.8,-.6,.6,1.8])out(bolt,INK,x+.1,-1.82,1.95);
  }
  // Rear crosshead: a clamped flange, twin tie bars and four guide rods that
  // run back through bushings in the tower (tower side is fixed, below).
  box(g,NAVY,3,-.1,0,.12,3.5,3.5);
  for(const y of [-1.3,1.12])box(g,FOLD,3.05,y,0,.1,.3,3.1);
  for(const y of [-1.3,1.12])for(const z of [-1.28,1.28]){
    rod(g,STEEL,3.16,y,z,.27,.14).rotation.z=Math.PI/2;
    rod(g,SILVER,4.75,y,z,.15,3.3).rotation.z=Math.PI/2;
  }
  const pieces=bakeCrusher(g,headFinishes,envMap);
  const trim=new T.InstancedMesh(pieces.geometry,pieces.material,anchors.length);
  trim.name='Crusher head dressing';trim.receiveShadow=true;
  // One lamp batch for both heads. They always warn together.
  const amber=new T.MeshPhongMaterial({color:0xffc322,shininess:48,specular:0x474747}),red=amber.clone();
  red.color.set(0xff3024);
  const lamp=new T.InstancedMesh(new T.BoxGeometry(5.98,.31,3.92).translate(0,1.757,0),amber,anchors.length);
  lamp.name='Crusher warning lamps';lamp.castShadow=lamp.receiveShadow=true;
  g.remove(pieces);live.remove(g);live.add(trim,lamp);
  const matrix=new T.Matrix4(),last=[];
  return warning=>{
    lamp.material=warning?red:amber;
    let moved=false;
    anchors.forEach(({node,flip},i)=>{
      const p=node.position;
      if(last[i]===p.x)return;
      last[i]=p.x;moved=true;
      matrix.makeRotationY(flip?Math.PI:0).setPosition(p.x,p.y,p.z);
      trim.setMatrixAt(i,matrix);lamp.setMatrixAt(i,matrix);
    });
    if(!moved)return;
    for(const batch of [trim,lamp]){batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere()}
  };
}

// Fixed bushings on the tower faces. The retracted head closes over them. The
// kit towers cast no shadow, so these must not leave loose spots on the floor.
export function crusherBushings(live,x,z,envMap){
  const g=group(live);
  for(const side of [-1,1])for(const y of [15.3,17.72])for(const dz of [-1.28,1.28]){
    rod(g,NAVY,x+side*8.97,y,z+dz,.31,.24).rotation.z=Math.PI/2;
    rod(g,AMBER,x+side*8.84,y,z+dz,.22,.05).rotation.z=Math.PI/2;
  }
  const mesh=bakeCrusher(g,bushingFinishes,envMap);mesh.name='Crusher guide bushings';mesh.castShadow=false;
}
