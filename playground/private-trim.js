// Provisional private review only. The public checkpoint excludes this module,
// its two maps and the single import block. No models or game state are edited.
import * as T from './vendor/three.module.min.js';
const V=T.Vector3,pi=Math.PI;
// Trim windows in the three 1254 x 352 source strips, with transparent gutters.
const art={
  Zapco:[21,26,605,287], Upwell:[637,72,590,233],
  Flumeform:[23,399,587,238], Drift:[627,362,606,334],
  Impella:[11,779,620,212], Sunspun:[639,721,603,318]
};
function badge(key,w,metal=false,dye=[1,1,1]){
  const [x,y,W,H]=art[key],h=w*H/W,p=[],tex=[],paint=[],idx=[];
  function rim(w,h,r,z,tint,offsetX=0){
    const a=p.length/3;
    for(let i=0;i<16;i++){
      const q=i>>2,t=(q+(i%4)/3)*pi/2,
        u=(q===0||q===3?1:-1)*(w/2-r)+r*Math.cos(t),
        v=(q<2?1:-1)*(h/2-r)+r*Math.sin(t);
      p.push(u+offsetX,v,z);
      if(tint)tex.push(.239,.678);
      else tex.push((x+W*(u/w+.5))/1254,1-(y+H*(.5-v/h))/1056);
      paint.push(...(tint||dye));
      if(i>=2)idx.push(a,a+i-1,a+i);
    }
  }
  if(metal){
    rim(w*1.16,h*1.19,h*.21,0,[.028,.06,.085]);
    rim(w*1.135,h*1.13,h*.19,.002,[.45,.56,.62]);
    rim(w*1.106,h*1.075,h*.16,.003,key==='Upwell'?[.71,.79,.8]:[.018,.048,.067]);
    for(const sign of [-1,1]){
      const d=Math.min(.033,w*.055);
      rim(d,d,d/2,.004,[.012,.026,.036],sign*w*.532);
      rim(.68*d,.68*d,.34*d,.005,[.56,.68,.71],sign*w*.532);
    }
  }
  rim(w,h,h*(metal ? .14 : .19),metal ? .006 : 0);
  return geometry(p,tex,paint,idx);
}
function geometry(p,tex,paint,idx){
  const geo=new T.BufferGeometry();
  for(const [key,buf] of [['position',p],['uv',tex],['color',paint]])
    geo.setAttribute(key,new T.Float32BufferAttribute(buf,key==='uv'?2:3));
  geo.setIndex(idx);geo.computeVertexNormals();return geo;
}

// Clip the print to each underlying facet once, in local print coordinates.
// The open ring and loaded raft have identical outer tubing. No per-frame work.
function wrap(src,key,width,center,yaw,pitch,depth){
  const [x,y,W,H]=art[key],height=width*H/W;
  const M=new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,yaw,0,'YXZ')).setPosition(...center);
  const inv=M.clone().invert(),pos=src.attributes.position,p=[],tex=[],paint=[],idx=[];
  const get=k=>new V().fromBufferAttribute(pos,src.index?src.index.getX(k):k).applyMatrix4(inv);
  const cuts=[v=>v.x-width/2,v=>-v.x-width/2,v=>v.y-height/2,
    v=>-v.y-height/2,v=>v.z-depth,v=>-v.z-depth];
  // Chamfer the corners in UV space before folding the vinyl over the seam.
  for(const a of [-1,1])for(const b of [-1,1])
    cuts.push(v=>a*v.x+b*v.y-(width+height)/2+height*.092);
  for(let i=0;i<(src.index?.count??pos.count);i+=3){
    let f=[get(i),get(i+1),get(i+2)];
    if((f[1].x-f[0].x)*(f[2].y-f[0].y)<=(f[2].x-f[0].x)*(f[1].y-f[0].y))continue;
    for(const distance of cuts){
      const out=[];let a=f.at(-1);
      for(const b of f){
        const da=distance(a),db=distance(b);
        if((da>0)!==(db>0))out.push(a.clone().lerp(b,da/(da-db)));
        if(db<=0)out.push(b);
        a=b;
      }
      f=out;if(f.length<3)break;
    }
    if(f.length<3)continue;
    const base=p.length/3;
    f.forEach((v,j)=>{
      tex.push((x+W*(v.x/width+.5))/1254,1-(y+H*(.5-v.y/height))/1056);
      v.z+=.004;p.push(...v.applyMatrix4(M).toArray());paint.push(1,1,1);
      if(j>=2)idx.push(base,base+j-1,base+j);
    });
  }
  return geometry(p,tex,paint,idx);
}

// The rear consists of two isolated triangles of the sloping kiln-enamel casting.
// Give only those vertices die coordinates. All other faces sample flat
// normal at the margin. Neither a quad nor an extra draw on the casing.
function press(dock,die){
  const shell=dock.children.find(o=>o.isMesh&&o.material.name==='Park • kiln enamel');
  if(!shell||shell.material.map||shell.material.normalMap)return;
  const src=shell.geometry,{position:p,normal:n}=src.attributes;
  if(p.count!==348||src.attributes.uv||!src.index)return;
  const uv=new T.BufferAttribute(new Float32Array(p.count*2),2);
  const rear=new Set();
  for(let i=0;i<p.count;i++){
    if(n.getZ(i)>-.999||Math.abs(Math.abs(p.getX(i))-.624)>.001||
       Math.abs(p.getZ(i)+.547106-.03392*p.getY(i))>.001)continue;
    rear.add(i);
    uv.setXY(i,.5-p.getX(i)/.855,.5+(p.getY(i)-.502)/.406);
  }
  if(rear.size!==4)return;
  let count=0;
  for(let i=0;i<src.index.count;i+=3){
    const hits=[0,1,2].filter(j=>rear.has(src.index.getX(i+j))).length;
    if(hits&&hits!==3)return;
    if(hits)count++;
  }
  if(count!==2)return;
  const geo=src.clone(),paint=shell.material.clone();
  geo.setAttribute('uv',uv);
  paint.normalMap=die;
  // One tangent-space sample for the rolled edges and the contact shade
  // in the pressed crease. The original light, pigment and gloss do the rest.
  paint.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      vec4 strike=texture2D(normalMap,vNormalMapUv);
      vec3 relief=strike.xyz*2.0-1.0;
      relief.xy=(relief.xy-vec2(1.0/255.0))*normalScale;
      normal=normalize(tbn*relief);
      diffuseColor.rgb*=strike.a;
    `);
  };
  shell.geometry=geo;shell.material=paint;
}

export async function mount({live,g,liftPad,car,shop,fightProps,supply,reel,intake,origin}){
  // The cabled meadow reel only. No Works dock, solo cell or Nook alias.
  new T.TextureLoader().loadAsync(new URL('./assets/PrivatePress.webp?v=0.588.0-dev',import.meta.url).href)
    .then(async die=>{
      die.anisotropy=4;
      for(let i=0;i<14;i++){
        const dock=supply.children.find(o=>o.name==='DockPark'&&o.position.x===reel.x&&
          o.position.z===reel.z&&o.position.y===12&&reel.x-origin===-116.5);
        if(dock){press(dock,die);return}
        await new Promise(r=>setTimeout(r,Math.min(2000,120*2**i)));
      }
      die.dispose();
    }).catch(()=>{});
  const map=await new T.TextureLoader().loadAsync(new URL('./assets/PrivateTrim.webp?v=0.588.0-dev',import.meta.url).href);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const ink=new T.MeshPhongMaterial({map,alphaTest:.38,vertexColors:true,shininess:12,specular:0x242424,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  function fit(parent,key,geo,x=0,y=0,z=0,yaw=0,pitch=0){
    const m=new T.Mesh(geo,ink);m.receiveShadow=true;m.name='Trim '+key;
    // Stop drawing sub-detail at distance. Keep the moving equipment's own
    // visibility, transforms and shadow flags independent of this child.
    const lod=new T.LOD();
    lod.position.set(x,y,z);lod.rotation.set(pitch,yaw,0,'YXZ');
    lod.addLevel(m,0);lod.addLevel(new T.Group(),key==='Raft'?19:35,.07);
    parent.add(lod);return m;
  }
  // The dark steel casing at the uphill roller feed, below the service
  // lamp. The exposed face ends at the adjoining tiled wall at x=-97.
  if(Math.abs(intake.x-origin+98.3)<.001&&Math.abs(intake.z+32.1)<.001&&intake.w===3.4){
    const face=fit(g,'Intake',badge('Impella',1.74),-98.47,13.37,intake.z+intake.d/2+.0015);
    const paint=ink.clone();
    paint.transparent=true;paint.opacity=.94;paint.alphaTest=.045;paint.depthWrite=false;
    face.material=paint;
  }
  // A removable plate below the Hub call station. Trail retains the original pad.
  fit(liftPad,'Hub',badge('Upwell',.565,true),-2.015,.702,2.061);
  fit(car,'Trail',badge('Upwell',.77,true),-.97,.044,1.26,0,-pi/2);
  const ring=new T.TorusGeometry(.67,.18,10,36),[x,z]=shop.point(3.52,.25);
  fit(live,'Swim',wrap(ring,'Drift',.435,[0,.67,.172],0,0,.11),x,9.35,z,shop.angle);
  ring.dispose();
  let stamp;
  for(const hull of live.children){
    // Select the Palm dispatch fleet only, including the upper return belt.
    if(!hull.userData.raftHull||(hull.name&&!hull.name.startsWith('Palm return ')))continue;
    stamp??=wrap(hull.geometry,'Drift',.296,[0,.451,-.942],pi,-pi/8,.043);
    fit(hull,'Raft',stamp);
  }
  // Optional GLBs arrive independently. Bind only to real installed parts.
  const jobs=[
    [g,'Hub concession kiosks',root=>{
      const snow=root.getObjectByName('Snow'),slot=fightProps.find(q=>q.prop===snow);
      if(!snow||!slot)return;
      const m=fit(snow,'Scoop',badge('Sunspun',.85),0,.737,.864);
      // If the kiosk has already faded for combat, join its existing pass.
      if(slot.panes){
        const faded=ink.clone();faded.alphaTest=.015;faded.transparent=true;faded.depthWrite=false;
        faded.opacity=1-.966*slot.fade;slot.panes.push([faded,ink]);
        m.userData.canopy={src:ink,faded};if(slot.fade)m.material=faded;
      }
    }],
    [live,'Breaker Coating',o=>{
      const decal=badge('Zapco',.5);
      fit(o.parent,'Panel',decal,55.338,22.639,-10.22,pi/2);
      fit(o.parent,'Panel',decal,71.34,22.639,-6.838,pi);
    }],
    [live,'Isolation Coating',o=>{
      // Navy pad print on the left cheek, clear of the switch face and its travel.
      fit(o.parent,'Isolator',badge('Zapco',.36,false,[.011,.031,.093]),-.898,.59,-.021,-pi/2);
    }],
    [live,'Filter Works plant',bank=>{
      const plate=badge('Impella',.91,true);
      for(const x of [87,103,119])fit(bank,'Motor',plate,x+2.304,8.28,1.53,pi/2);
    }],
    [live,'Summit bay',bay=>{
      const shell=bay.getObjectByName('Summit');
      fit(shell,'Flume',wrap(shell.geometry,'Flumeform',.78,[1.886,.66,-.88],pi/2,0,.21));
    }]
  ];
  for(let i=0;jobs.length&&i<14;i++){
    for(let j=jobs.length-1;j>=0;j--){
      const [parent,name,apply]=jobs[j],root=parent.getObjectByName(name);
      if(root){apply(root);jobs.splice(j,1)}
    }
    if(jobs.length)await new Promise(r=>setTimeout(r,Math.min(2000,120*2**i)));
  }
}
