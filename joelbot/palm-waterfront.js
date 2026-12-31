import * as T from './vendor/three.module.min.js';
import {finishShader} from './park-finishes.js?v=0.1611.0-dev';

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
      }
      if(gain!==1)color.setXYZ(i,color.getX(i)*gain,color.getY(i)*gain,color.getZ(i)*gain);
      return pair;
    });
    mesh.material=m;
  }
  prior.dispose(); // its cast-concrete colour map is still shared by the three runs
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
