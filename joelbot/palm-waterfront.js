import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {sunDirection} from './lighting.js?v=0.1731.0-dev';
import {finishShader} from './park-finishes.js?v=0.1731.0-dev';
import {liftFacade,facadeTone} from './lift-facade.js?v=0.1731.0-dev';

// Linear tangent normals + local roughness multiplier in a single filtered read.
// The canvas in sandstone-paving is flipped on upload. The bottom row starts
// half a stone over, so the relief repeats after two courses, not sixteen.
function relief(paving){
  const w=paving?90:64,h=paving?112:64,data=new Uint8Array(w*h*4);
  let seed=739;
  const grain=()=>((seed=seed*16807%2147483647)/2147483647)-.5;
  const bevel=d=>Math.sign(d)*Math.max(0,1-Math.abs(d)/3.5);
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++){
    let u=0,v=0;
    if(paving){
      u=bevel((x+.5+(y<56?0:45))%90-45);
      v=bevel((y+28.5)%56-28);
    }
    const edge=Math.max(Math.abs(u),Math.abs(v));
    const grit=grain(),pore=grit<-.47;
    const tooth=pore?.19:paving?.064:.09;
    const a=grain()*tooth-.46*u,b=grain()*tooth-.46*v;
    const scale=127/Math.sqrt(1+a*a+b*b);
    data[k++]=Math.round(128+a*scale);data[k++]=Math.round(128+b*scale);
    data[k++]=Math.round(128+scale);
    data[k++]=Math.round(255*Math.min(1,.87+.12*edge+.11*grit+(pore?.16:0)));
  }
  const map=new T.DataTexture(data,w,h);
  map.name=paving?'Palm · eased paver joints':'Palm · cast grain';
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(paving?12:4,paving?8:4);
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;map.anisotropy=2;map.needsUpdate=true;
  return map;
}

function mineralShader(shader){
  finishShader(shader);
  // r160 tangent space. Smooth sprayed enamel and zinc take much less of
  // the cast grain. Keep Three's own derivative frame and geometry roughness.
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
    vec4 grain = texture2D(normalMap, vNormalMapUv);
    float body = smoothstep(.46,.83,vParkMR.y);
    vec3 grainN = grain.xyz*2.-1.;
    grainN.xy *= normalScale * mix(.13,1.,body);
    normal = normalize(tbn * grainN);
    roughnessFactor *= mix(.98,grain.a,body);
  `);
}

// Both hooks pass only finish values. Preserve the rigid-mesh tests in
// works-occlusion, including the east wall's existing tight frustum.
// Keep the marker local instead of changing the shared park hook.
function linerShader(shader){finishShader(shader)}
for(const hook of [mineralShader,linerShader])hook[Symbol.for('joelbot.occlusionRigid')]=true;

function surface(name,map,normalMap,finish){
  const m=new T.MeshStandardMaterial({name,vertexColors:true,map,normalMap});
  m.onBeforeCompile=mineralShader;
  m.customProgramCacheKey=()=>'palm-mineral-1';
  m.envMap=finish?.existingProbe?.()??null;
  m.envMapIntensity=.46;
  return m;
}

// Each authored quad has its own vertices. Use bytes as in the patrol hatch,
// so fixings and tread edges keep a crisp boundary in the same draw.
function linearKey(r,g,b){
  return (Math.round(r*255)<<16)|(Math.round(g*255)<<8)|Math.round(b*255);
}
function palette(entries){
  return new Map(entries.map(([hex,pair])=>{
    const {r,g,b}=new T.Color(hex);
    return [linearKey(r,g,b),pair];
  }));
}
function finishes(geometry,select){
  const {color,position}=geometry.attributes,bytes=new Uint8Array(color.count*2);
  for(let i=0;i<color.count;i++){
    const key=linearKey(color.getX(i),color.getY(i),color.getZ(i));
    const pair=select(key,position.getY(i),i);
    if(!pair)return false;
    const [metal,rough]=pair;
    bytes[2*i]=Math.round(255*metal);bytes[2*i+1]=Math.round(255*rough);
  }
  geometry.setAttribute('parkMR',new T.BufferAttribute(bytes,2,true));
  return true;
}

const wall=palette([
  [0x8799a3,[.68,.38]], // zinc coping and corners
  [0x9a8673,[.56,.43]], // warm oxidised hex heads
  [0x238886,[.02,.39]],[0xffb622,[.01,.36]], // stove enamel
  [0x203952,[.03,.55]],[0x1b2a38,[.12,.64]],[0x75614f,[0,1]]
]);
const concrete=[0,.96];
const castFaces=palette([0xd7bc99,0xe1c7a6,0xd9c3a4,0xddc29e].map(hex=>[hex,concrete]));
export function crossingFinish(meshes,finish){
  const prior=meshes[0].material;
  const m=surface('Palm · precast and folded trim',prior.map,relief(false),finish);
  for(const mesh of meshes){
    const {color,normal}=mesh.geometry.attributes;
    finishes(mesh.geometry,(key,y,i)=>{
      const pair=wall.get(key)??concrete;
      // Warm top bevels and shaded lower returns around the inset joints.
      let gain=1;
      if(pair===concrete){
        const up=normal.getY(i);
        if(Math.abs(up)>.1)gain=up>0?1.12:.77;
        else if(!castFaces.has(key))gain=.93;
        if(mesh!==meshes[2])gain*=facadeTone(y); // lift side, not the near bank
      }
      if(gain!==1)color.setXYZ(i,color.getX(i)*gain,color.getY(i)*gain,color.getZ(i)*gain);
      return pair;
    });
    mesh.material=m;
  }
  prior.dispose(); // its cast-concrete colour map is still shared by the three runs
}

const depthFamily='Raft crossing planters';
const across=[-1,-.53,-.12,0,.12,.53,1];
const rows=[.15,.31,.50,.68,.85];
// [root X, root Z, lean X, lean Z, rise, width, twist, colour] in trough space.
const leaves=[
  [-.37,.35,-.80,.041,.39,.132,-.36,0x356b3c],
  [-.42,.35,-.50,-.074,.63,.134,.21,0x528344],
  [-.41,.40,-.33,.143,.40,.147,-.23,0x719548],
  [-.35,.34,-.16,-.045,.74,.118,.34,0x51894b],
  [-.34,.42,.18,.088,.57,.152,-.19,0x396d3c],
  [-.29,.43,.31,.146,.41,.138,.37,0x548b43],
  [.38,.35,.78,.062,.44,.129,.30,0x497c41],
  [.42,.36,.54,-.073,.65,.139,-.17,0x78974d],
  [.40,.40,.35,.150,.45,.141,.23,0x5b8b43],
  [.38,.35,.14,-.056,.76,.114,-.33,0x467d41],
  [.33,.42,-.16,.104,.60,.144,.23,0x638e48],
  [.29,.42,-.36,.158,.40,.125,-.28,0x3f793f]
];

function trough(x,face,side){
  const p=[],uv=[],c=[],mr=[],indices=[],colour=new T.Color(),base=new T.Color();
  const add=(u,y,z,tint,metal,rough,s,t)=>{
    p.push(u+x,y,z+face);c.push(tint.r,tint.g,tint.b);
    mr.push(Math.round(255*metal),Math.round(255*rough));uv.push(s,t);
  };
  const quad=(points,hex,metal,rough)=>{
    const i=p.length/3;
    colour.setHex(hex);
    for(const [u,y,z] of points)add(u,y,z,colour,metal,rough,(x+u)/4,y/4+z/8);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  };
  const ring=(half,y,near,far)=>[[-half,y,near],[-half,y,far],[half,y,far],[half,y,near]];
  const bottom=ring(.97,17.41,0,.66),bodyTop=ring(.97,17.93,0,.66);
  const rim=[
    ring(.99,17.89,-.005,.685),ring(1,17.90,-.015,.695),
    ring(1,17.973,-.015,.695),ring(.975,17.99,.010,.67),
    ring(.913,17.99,.075,.604),ring(.894,17.954,.095,.584)
  ];
  for(let k=0;k<4;k++){
    const next=(k+1)%4;
    quad([bottom[k],bottom[next],bodyTop[next],bodyTop[k]],0x238886,.02,.39);
    for(let j=1;j<rim.length;j++){
      const a=rim[j-1],b=rim[j];
      quad([a[k],a[next],b[next],b[k]],j===5?0x8b8065:0xffefd3,.06,j===5?.69:.44);
    }
  }
  quad([...bottom].reverse(),0x206d6e,.02,.45);

  const soil=p.length/3;
  for(let iz=0;iz<=4;iz++)for(let ix=0;ix<=10;ix++){
    const u=(ix/5-1)*.906,z=.082+iz*.128,variation=Math.sin(ix*13.8+iz*7.4);
    const mound=Math.sin(ix*Math.PI/10)*Math.sin(iz*Math.PI/4);
    colour.setHex(variation>.47?0x544431:0x403426).multiplyScalar(.92+.12*mound);
    add(u,17.956+mound*(.009+.007*variation),z,colour,0,.94,(x+u)/4,z/4);
  }
  for(let j=0;j<4;j++)for(let k=0;k<10;k++){
    const a=soil+j*11+k,b=a+11;
    indices.push(a,b,b+1,a,b+1,a+1);
  }

  for(const [root,z0,dx,dz,rise,width,twist,hex] of leaves){
    // An eased petiole becomes a cupped blade, with a hooked tip and a raised midrib.
    // Reverse the winding for the lower face so the existing front-sided wall material serves both.
    base.setHex(hex);
    const variation=side<0?1:.94+.08*Math.sin(root*54+twist);
    for(const underside of [false,true]){
      const first=p.length/3,offset=across.length;
      const point=(t,s)=>{
        const spread=width*Math.pow(Math.sin(Math.PI*t),1.15)*(.74+.45*t);
        const rib=(1-Math.abs(s))**3,turn=twist*(.35+t),wing=s*spread;
        const u=root+dx*t*(.55+.45*t)+wing*Math.cos(turn);
        const y=17.957+rise*variation*(2.05*t-1.06*t*t)+wing*Math.sin(turn)*.44
          +Math.sin(Math.PI*t)*(.019*rib-.041*s*s);
        const z=z0+dz*t+.033*Math.sin(Math.PI*t)+wing*Math.sin(turn)*.45+.015*rib*Math.sin(Math.PI*t);
        colour.copy(base).multiplyScalar((underside?.73:1)*(.69+.37*t+.15*rib*Math.sin(Math.PI*t)-.13*s*s));
        add(u,y,z,colour,0,underside?.64:.46+.09*s*s,s*.28,t*.6);
      };
      point(0,0);
      for(const t of rows)for(const s of across)point(t,s);
      const tip=p.length/3;
      point(1,0);
      const tri=(a,b,d)=>indices.push(a,underside?b:d,underside?d:b);
      for(let k=0;k<offset-1;k++){
        tri(first,first+k+1,first+k+2);
        for(let j=0;j<rows.length-1;j++){
          const a=first+1+j*offset+k,b=a+offset;
          tri(a,b,a+1);tri(a+1,b,b+1);
        }
        const end=tip-offset+k;
        tri(end,tip,end+1);
      }
    }
  }

  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
  geo.setAttribute('parkMR',new T.Uint8BufferAttribute(mr,2,true));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

export function mountLiftPlanters(walls,pockets,face,shade){
  const matrix=new T.Matrix4();
  pockets.forEach((x,i)=>{
    // Panels are ordered east, west, near bank. Append only to the wall carrying each trough.
    const wall=walls[1-i],panel=wall.geometry,planter=trough(x,face,i===0?-1:1);
    wall.geometry=mergeGeometries([panel,planter]);
    panel.dispose();
    // Use each actual mount to select its existing 24-metre scenery-depth grid cell.
    planter.translate(-x,0,-face);
    shade.mesh(planter,matrix.makeTranslation(x,0,face),depthFamily);
    planter.dispose();
  });
}

// Each conduit follows the original legs, with a tangent quarter bend in
// the corner. The shoes sit behind the retaining collars, against the wall.
function liftConduit(x,face,side){
  const gold=[0xffb622,.01,.36],navy=[0x203952,.03,.55],
    seal=[0x1b2a38,.05,.72],steel=[0x8799a3,.56,.39];
  const z=face+.19,pieces=[],segments=12;
  function finish(g,[hex,metal,rough]){
    const p=g.attributes.position,c=new Float32Array(p.count*3),mr=new Uint8Array(p.count*2);
    const {r,g:green,b}=new T.Color(hex);
    for(let i=0;i<p.count;i++){
      c[3*i]=r;c[3*i+1]=green;c[3*i+2]=b;
      mr[2*i]=Math.round(255*metal);mr[2*i+1]=Math.round(255*rough);
    }
    g.setAttribute('color',new T.BufferAttribute(c,3));
    g.setAttribute('parkMR',new T.BufferAttribute(mr,2,true));
    pieces.push(g);
  }
  const radius=.09,bend=.23,height=18.5;
  const route=[[0,12,0]];
  for(let i=0;i<=6;i++){
    const a=i*Math.PI/12;
    route.push([bend*(1-Math.cos(a)),height-bend*(1-Math.sin(a)),a]);
  }
  route.push([1.185,height,Math.PI/2],[1.24,height,Math.PI/2,.071],[1.32,height,Math.PI/2,.071]);
  const p=[],n=[],uv=[],ix=[];
  for(const [u,y,a,r=radius] of route)for(let i=0;i<segments;i++){
    const t=i*2*Math.PI/segments;
    const nx=side*Math.cos(t)*Math.cos(a),ny=-Math.cos(t)*Math.sin(a),nz=Math.sin(t);
    const px=x+side*u+r*nx,py=y+r*ny,pz=z+r*nz;
    p.push(px,py,pz);n.push(nx,ny,nz);uv.push(px/4,py/4+pz/8);
  }
  function tri(a,b,c){ix.push(a,side>0?b:c,side>0?c:b)}
  for(let j=0;j<route.length-1;j++)for(let i=0;i<segments;i++){
    const a=j*segments+i,b=j*segments+(i+1)%segments;
    tri(a,a+segments,b+segments);tri(a,b+segments,b);
  }
  const pipe=new T.BufferGeometry();
  pipe.setAttribute('position',new T.Float32BufferAttribute(p,3));
  pipe.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  pipe.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  pipe.setIndex(ix);finish(pipe,gold);

  const turned=(profile,mat,axis,px,y,pz)=>{
    const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),8);
    if(axis==='x')g.rotateZ(-side*Math.PI/2);
    if(axis==='z')g.rotateX(Math.PI/2);
    finish(g.translate(px,y,pz),mat);
  };
  for(const y of [12.6,15.25,18.15]){
    finish(new T.BoxGeometry(.132,.128,.123).translate(x,y,face+.1095),navy);
    turned([[.089,-.095],[.115,-.095],[.134,-.074],[.134,.074],[.115,.095],[.089,.095]],navy,'y',x,y,z);
  }
  // The deck gland covers the paving penetration. The horizontal union
  // seats against a wall boss tucked into the grille's lower inner corner.
  turned([[.121,0],[.121,.055],[.108,.081],[.089,.081]],seal,'y',x,12,z);
  turned([[.082,0],[.09,.012],[.09,.196],[.077,.225],[0,.225]],steel,'x',x+side*1.205,height,z);
  turned([[.086,0],[.086,.151],[.073,.176],[0,.176]],navy,'z',x+side*1.344,height,face+.046);
  const geometry=mergeGeometries(pieces);
  for(const piece of pieces)piece.dispose();
  return geometry;
}

export function mountLiftConduits(walls,runs,face,shade){
  const matrix=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(const {x,side,legacy} of runs){
    const wall=walls[side<0?1:0],panel=wall.geometry;
    const conduit=liftConduit(x,face,side);
    // Riser centres are 5.52 from the lift centreline.
    const {geometry:facade,depth}=liftFacade(x-side*5.52,face,side);
    wall.geometry=mergeGeometries([panel,conduit,facade]);
    panel.dispose();conduit.dispose();

    // The shell's front-sided colour material used BackSide for sun depth.
    // Copy those exact triangles into the existing scenery depth cell.
    // All of the park sun maps use the same fixed direction.
    const {position:p}=legacy.attributes,indices=[];
    for(let i=0;i<p.count;i+=3){
      a.fromBufferAttribute(p,i);
      b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);
      if(b.cross(c).dot(sunDirection)<0)indices.push(i,i+1,i+2);
    }
    legacy.setIndex(indices);
    legacy.translate(-x,0,-face);
    shade.mesh(legacy,matrix.makeTranslation(x,0,face),'Raft crossing conduit depth');
    legacy.dispose();

    // Share the conduit cell and its existing live-depth ownership.
    const {position:q}=facade.attributes,lit=[];
    for(let i=0;i<depth.length;i+=3){
      a.fromBufferAttribute(q,depth[i]);
      b.fromBufferAttribute(q,depth[i+1]).sub(a);c.fromBufferAttribute(q,depth[i+2]).sub(a);
      if(b.cross(c).dot(sunDirection)>0)lit.push(depth[i],depth[i+1],depth[i+2]);
    }
    facade.setIndex(lit);
    facade.translate(-x,0,-face);
    shade.mesh(facade,matrix.makeTranslation(x,0,face),'Raft crossing conduit depth');
    facade.dispose();
  }
}

const tread=palette([
  [0xafcace,[.68,.33]],[0x678e9b,[.56,.44]],[0x83b8ba,[.5,.4]],
  [0x225467,[.02,.44]],[0xffbc28,[.02,.39]],[0x254554,[.06,.65]],[0x143446,[.07,.71]]
]);
const stone=[0,.86],matte=[0,1],glaze=[0,.37],nose=[0,.70];
const border=palette([
  [0x297875,glaze],[0x205957,glaze],[0x916747,matte],[0x74523d,matte],
  [0xd3985c,stone],[0xffdd9d,stone]
]);

// Trim both pieces of the old paving to the same bed joint. The east end
// dies into the actual diagonal of the cliff. No second surface over the deck.
export function pondCoping({entrance,terrace},batch){
  const [[join,z0],[end],[x1,z1]]=entrance.outline,west=join-terrace.w,y=entrance.deck.h;
  const width=.84,edge=d=>end+d*(x1-end)/(z1-z0);
  const inset=([x,z])=>z===z0?[x===end?edge(width):x,z0+width]:[x,z];
  const n=25,pitch=(end-west)/n;
  function course(face){
    const stones=[0xffda9e,0xeeb881,0xf2c58b,0xf7ce95,0xeabd86];
    const strip=(a,b,near,far,tone,low=tone)=>{
      const point=(t,d,c)=>[t===n?edge(d):west+t*pitch,y,z0+d,c];
      face(tone,[point(a,near,low),point(a,far,tone),point(b,far,tone),point(b,near,low)]);
    };
    // Sawn honey coping with a damp outer arris. Only the final block
    // is scribed to the cliff. The green ceramic line echoes the lift trim.
    for(let i=0;i<n;i++){
      const a=i,b=i+1,s=a+.035/pitch,tone=stones[(i*3+Math.floor(i/4))%5];
      strip(a,s,0,.63,0x916747);
      strip(s,b,0,.105,0xe8b474,0xad7954);
      strip(s,b,.105,.63,tone);
    }
    strip(0,n,.63,.665,0x74523d);
    strip(0,n,.665,.775,0x297875,0x205957);
    strip(0,n,.775,width,0xd3985c,0xffdd9d);
  }
  return {
    triangle(a,b,c,h,col){batch.triangle(inset(a),inset(b),inset(c),h,col)},
    draw(g,pondTerrace,finish){
      batch.draw(g,face=>{
        pondTerrace((col,points,laid)=>{
          if(laid)points=points.map(([x,h,z])=>[x,h,z===z0?z0+width:z]);
          face(col,points,laid);
        });
        course(face);
      });
      const mesh=g.children.at(-1),prior=mesh.material,geo=mesh.geometry;
      const m=surface('Palm · sandstone and landing steel',prior.map,relief(true),finish);
      m.color.copy(prior.color);
      const {position:p,uv}=geo.attributes;
      finishes(geo,(key,h,i)=>{
        if(h>y-.1){
          if(tread.has(key))return tread.get(key);
          const z=p.getZ(i);
          if(z<z0+width+.001&&uv.getX(i)>0){
            // Each block borrows the interior of a different existing stone.
            // Align its front arris with the rounded nose in the relief map.
            if(border.has(key))return border.get(key);
            const x=(p.getX(i)-west)/pitch;
            const j=Math.ceil(x-.00001)-1;
            const row=2*(j%8),col=(j*7)%12;
            uv.setXY(i,(col+.56+.86*(x-j))/12,(row+.006+(z-z0)*1.3)/16);
            return nose;
          }
          if(h<y-.035)return matte;
        }
        return stone;
      });
      mesh.material=m;
    }
  };
}

// RunoutCheeks has folded lips, steel buttons and dark seals in one export.
// Distinguish them with the existing park shader, without a texture or split.
const liner=new Map([
  [0x060f16,[0,.78]],[0x213e48,[.02,.42]],[0x2d4c51,[.03,.34]],
  [0x09141d,[0,.69]],[0x0c1b25,[.05,.52]],[0x112530,[.28,.47]],[0x648582,[.74,.31]]
]);
export function runoutFinish(mesh,finish){
  const g=mesh.geometry,c=g.attributes.color;
  if(c.count!==7872||g.index?.count!==13392)return;
  if(!finishes(g,key=>liner.get(key)))return;
  const m=mesh.material.clone();
  m.onBeforeCompile=linerShader;m.customProgramCacheKey=()=>'park-mr-1';
  m.envMap=finish?.existingProbe?.()??null;m.envMapIntensity=.64;
  mesh.material=m;
}
