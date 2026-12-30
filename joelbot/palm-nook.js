// PALM-SERVICE-NOOK styling (isolated module, view only). Local (origin-relative) coordinates.
// Adds: forward-sloped corrugated lean-to roof on side brackets, wall switchboards and conduits, and
// live caged-lamp bulbs that pulse until the existing puzzle has plug AND switch, then stay lit.
// Nothing here collides or changes puzzle state; it only reads d.service.connected and d.staff.open.
import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,ball,tube,bake} from './models.js?v=0.1562.0-dev';

export function palmNook(g,live,d){
  const iron=0x1d2a35,slate=0x8493a1,slateLt=0xb3bfc9,rim=0x2c3944,plate=0x39434c,hazard=0xffc21a;
  // Bay interior in local coordinates: walls x -98.94 / -88.06, rear z -17.94, front z -6, floor 8, panel top 14.
  const XL=-98.94,XR=-88.06,ZB=-17.94,ZF=-6,FLOOR=8;

  // Corrugated sheet: sine profile across x, extruded along the slope (ridges run front to back).
  function sheet(x0,x1,len,amp=.09,pitch=.56,th=.05){
    const n=Math.round((x1-x0)/pitch*6),top=[],bot=[];
    for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=amp*Math.sin((x-x0)/pitch*Math.PI*2);top.push([x,y]);bot.push([x,y-th])}
    const sh=new T.Shape();sh.moveTo(top[0][0],top[0][1]);
    for(const [x,y] of top)sh.lineTo(x,y);
    for(const [x,y] of bot.reverse())sh.lineTo(x,y);
    sh.closePath();
    const geo=new T.ExtrudeGeometry(sh,{depth:len,bevelEnabled:false,curveSegments:1});
    geo.translate(0,0,-len/2);return geo;
  }
  {
    const backY=15.9,frontY=14.15,zb=ZB-.55,zf=ZF+.55,run=zf-zb,rise=backY-frontY,len=Math.hypot(run,rise),a=Math.atan2(rise,run);
    const cx=(XL+XR)/2,w=XR-XL+.4;
    const roof=group(g,cx,(backY+frontY)/2,(zb+zf)/2);roof.rotation.x=a;
    const m=part(roof,sheet(-w/2,w/2,len),slate,0,0,0);
    // Brighter ridge caps, thin edge returns and a folded front lip.
    const roofCaps=[];
    for(let i=0;i<20;i++){const x=-w/2+(i+.25)*.56;if(x<w/2-.1)roofCaps.push(box(roof,slateLt,x,.09,0,.13,.012,len-.02))}
    if(roofCaps.length){
      const caps=new T.InstancedMesh(roofCaps[0].geometry,roofCaps[0].material,roofCaps.length);
      caps.name='Palm nook roof standing seams';caps.castShadow=caps.receiveShadow=true;
      roofCaps.forEach((m,i)=>{m.updateMatrix();caps.setMatrixAt(i,m.matrix)});
      caps.instanceMatrix.needsUpdate=true;caps.computeBoundingSphere();roof.add(caps);
      for(const m of roofCaps)roof.remove(m);
    }
    box(roof,rim,0,-.04,len/2-.02,w,.17,.1);                      // front lip
    for(const s of [-1,1])box(roof,rim,s*(w/2-.03),-.05,0,.07,.2,len);   // side returns
    // Underside purlins, brackets from each side wall, and a flashing line against the rear rock.
    for(const x of [-3.9,-1.3,1.3,3.9])box(roof,iron,x,-.16,0,.12,.14,len-.1);
    for(const s of [-1,1]){
      const wx=s<0?-98.1:-88.9;
      for(const z of [ZB+2.2,-11.6,-7.4]){
        // L bracket: horizontal arm under the roof edge plus a diagonal strut to the wall.
        const ry=backY-(z-zb)*rise/run-.28;
        box(g,iron,wx-s*.22,ry,z,.5,.14,.16);
        const st=box(g,iron,wx-s*.45,ry-.55,z,.1,1.3,.14);st.rotation.z=s*.55;
      }
    }
    // Rear attachment: the roof runs into the rock, a flashing band and closure plate seal the gap above the rear
    // wall, and thin side plates close the wedge between each side wall top (y 14) and the rising underside.
    const under=z=>backY-(z-zb)*rise/run-.24;
    box(g,iron,cx,backY+.28,ZB-.12,w,.5,.3);
    box(g,slate,cx,backY+.62,ZB-.04,w,.18,.45);
    for(let i=0;i<9;i++)ball(g,0xb3bfc9,XL+.8+i*1.25,backY+.28,ZB+.04,.11);
    // Clean underside: the rock above the teal panels (y>14) pokes 0.1..0.6 into the bay. Slate closure panels stand in
    // front of the furthest lip (sides x -98.1 / -88.9, rear z -17.3), run from the panel tops up into the sheet and end in an
    // iron valance, so the eave reads as one continuous underside with no rock showing beneath it.
    const PL=-98.1,PR=-88.9,PZ=-16.9,pz1=-6.1,slab=0x2a3943;
    const top=z=>under(z)+.25;
    const sh=new T.Shape();sh.moveTo(-PZ,13.95);sh.lineTo(-pz1,13.95);sh.lineTo(-pz1,top(pz1));sh.lineTo(-PZ,top(PZ));sh.closePath();
    const geo=new T.ExtrudeGeometry(sh,{depth:.15,bevelEnabled:false});geo.rotateY(Math.PI/2);
    part(g,geo,slab,PL-.15,0,0);part(g,geo,slab,PR,0,0);
    box(g,slab,cx,(13.95+top(PZ))/2,PZ-.075,PR-PL+.3,top(PZ)-13.95,.15);
    // Iron valance along the three lower edges, with a bolt row.
    box(g,iron,PL+.03,14.0,(PZ+pz1)/2,.2,.4,pz1-PZ);box(g,iron,PR-.03,14.0,(PZ+pz1)/2,.2,.4,pz1-PZ);
    box(g,iron,cx,14.0,PZ+.03,PR-PL,.4,.2);
    for(let i=0;i<8;i++){const z=PZ+.9+i*1.4;ball(g,0xc9d1d8,PL+.14,14.0,z,.09);ball(g,0xc9d1d8,PR-.14,14.0,z,.09)}
    for(let i=0;i<7;i++)ball(g,0xc9d1d8,PL+.8+i*1.25,14.0,PZ+.14,.09);
  }
  // Wall switchboards: raised cabinet shells with door frames, hinges and fasteners, joined by continuous bent conduit.
  const zc2=ZB+.17,wallZ=ZB+.09,shell=0x3a454e,frame=0x56626d,pipe=0x4b5863;
  function cabinet(x,y,w,h){
    box(g,shell,x,y,zc2,w,h,.34);                                   // raised shell
    box(g,frame,x,y,zc2+.18,w-.1,h-.1,.04);                          // door
    for(const sx of [-1,1])for(const sy of [-1,1])ball(g,0xc9d1d8,x+sx*(w/2-.12),y+sy*(h/2-.12),zc2+.21,.09);
    for(const sy of [-.3,.3])rod(g,iron,x-w/2-.02,y+sy*h,zc2+.1,.05,.22);   // hinges
    box(g,iron,x+w/2-.2,y,zc2+.23,.06,.3,.05);                       // handle
  }
  cabinet(-96.05,11.0,1.5,1.9);cabinet(-91.2,11.1,1.45,1.1);
  for(let i=0;i<4;i++)box(g,0xd7d2c6,-96.65+i*.4,11.45,zc2+.23,.22,.32,.04);   // breaker switches
  box(g,hazard,-96.05,10.5,zc2+.22,.5,.42,.03);
  for(const dx of [-.38,.38])ball(g,dx<0?0x2fd49c:0xffb621,-91.2+dx,11.25,zc2+.22,.15);
  const cz=wallZ+.12,cr=.065;
  const conduit=pts=>tube(g,pipe,pts.map(([x,y])=>[x,y,cz]),cr);
  conduit([[-96.05,11.95],[-96.05,12.85],[-95.7,13.25],[-91.55,13.25],[-91.2,12.85],[-91.2,11.66]]);   // board to board, bent over the top
  conduit([[-96.05,10.05],[-96.05,9.0],[-96.35,8.5],[-96.7,8.38]]);
  conduit([[-91.2,10.55],[-91.2,9.1],[-90.95,8.5],[-90.65,8.38]]);
  for(const x of [-96.7,-90.65])box(g,frame,x,8.33,cz,.34,.2,.22);                                  // floor collars
  for(const [x,y] of [[-96.05,12.85],[-94.2,13.25],[-92.3,13.25],[-91.2,12.85]])box(g,iron,x,y,cz+.02,.1,.14,.1);   // clamps
  // Wall feed into the existing reel unit: junction box on the right wall, bent conduit down into its side.
  const rx=d.staff.reel.x-d.origin,rz=d.staff.reel.z;
  box(g,shell,XR-.2,9.7,rz,.34,.55,.5);box(g,frame,XR-.38,9.7,rz,.04,.45,.4);
  for(const sy of [-1,1])ball(g,0xc9d1d8,XR-.4,9.7+sy*.2,rz,.08);
  tube(g,pipe,[[XR-.34,9.7,rz],[XR-.75,9.7,rz],[rx+.9,9.4,rz],[rx+.72,8.95,rz],[rx+.6,8.82,rz]],.07);
  box(g,hazard,rx+.62,8.85,rz,.1,.3,.3);
  // Live caged-lamp bulbs, same spots as the baked housings: four on the side walls, two at the rear.
  const dim=new T.Color(0x7a5d12),bright=new T.Color(0xffe27a),mat=new T.MeshBasicMaterial({color:bright});
  const spots=[];
  for(const s of [-1,1])for(const z of [-10.4,-15.4])spots.push([-93.5+s*5.06,11.35,z]);
  spots.push([-97.5,11.75,-17.53],[-89.3,11.75,-17.53]);
  const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);
    gr.addColorStop(0,'rgba(255,190,70,.9)');gr.addColorStop(.4,'rgba(255,150,40,.35)');gr.addColorStop(1,'rgba(255,120,20,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
  const washes=[];
  for(const [x,y,z] of spots){
    const rear=z<-17,h=rear?.82:.98;
    const b=rod(live,mat,x,y,z,.26,h);b.material=mat;b.castShadow=false;
    // Dark metal cage: end caps, a mid band and six ribs around the bulb.
    for(const k of [-1,1])rod(g,iron,x,y+k*(h/2+.02),z,.34,.09);
    rod(g,iron,x,y,z,.335,.06);
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;box(g,iron,x+.31*Math.cos(a),y,z+.31*Math.sin(a),.055,h+.1,.055)}
    const w=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,opacity:.3,depthWrite:false,blending:T.AdditiveBlending}));
    w.position.set(x,y,z);w.scale.set(2.6,2.6,1);live.add(w);washes.push(w);
  }
  // Clamp a drum to each jamb, ahead of the recessed east wall. Keep the
  // hardware out of the plaza shell bake (its vertex ranges are significant).
  const mounts=group(live),amber=new T.Color(0xffb621),ready=new T.Color(0x2fd49c);
  const lens=new T.MeshBasicMaterial({color:amber});
  const pair=new T.InstancedMesh(new T.CylinderGeometry(.37,.37,.94,20),lens,2);
  pair.name='Service nook jamb lamps';
  const y=12.3,z=-5.31;
  for(const [i,x] of [-99.27,-87.56].entries()){
    pair.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y,z));
    // Backplate fits between the two exposed studs on the east post.
    const back=i?-6.09:-5.99,front=-5.83;
    box(mounts,iron,x,y,(back+front)/2,.34,1.08,front-back);
    for(const s of [-1,1]){
      box(mounts,iron,x,y+s*.51,-5.68,.22,.11,.4);
      rod(mounts,iron,x,y+s*.53,z,.445,.14);
      rod(mounts,slate,x,y+s*.62,z,.37,.05);
    }
  }
  bake(mounts).castShadow=false;
  pair.instanceMatrix.needsUpdate=true;pair.computeBoundingSphere();live.add(pair);
  const col=new T.Color();
  return function update(time,connected,open){
    const steady=!!(connected&&open);
    // One smooth two-second swell, in phase with the softer interior wash.
    const pulse=steady?1:.5+.5*Math.sin(time*Math.PI);
    if(steady)lens.color.copy(ready);
    else lens.color.copy(dim).lerp(amber,.06+.94*pulse*pulse);
    const k=.35+.65*pulse;
    col.copy(dim).lerp(bright,k);mat.color.copy(col);
    for(const w of washes)w.material.opacity=.14+.3*k;
    return {steady,k};
  };
}
