const profiles={"cedar": [0, 0, 0, 1], "zinc": [0, 0, 0, 1], "sign": [0.39, 0, 0, 1], "pane": [0.16, 0, 0, 1.16], "paint": [0.58, 0, 3, 0.94], "enamel": [0.34, 0, 0, 0.99], "brass": [0.32, 0.64, 0, 1.14], "iron": [0.48, 0.58, 3, 1.02], "felt": [0.91, 0, 1, 1.13], "cloth": [0.82, 0, 2, 0.96], "canvas": [0.86, 0, 2, 1], "glass": [0.14, 0, 0, 1.19], "glaze": [0.23, 0, 0, 1.22], "paper": [0.73, 0, 1, 1], "stone": [0.93, 0, 3, 1], "leather": [0.53, 0, 1, 0.91], "straw": [0.89, 0, 2, 1], "cork": [0.9, 0, 3, 0.86], "pottery": [0.69, 0, 3, 1], "plant": [0.62, 0, 0, 1], "blackout": [0.96, 0, 0, 0.76]};
const runs={"Boardwalk":[["Cedar",73809,131151,[[4,1314],[14,24],[0,24],[4,258],[0,24],[4,306],[0,24],[4,312],[0,24],[4,570],[0,24],[4,258],[0,48],[5,24],[0,48],[5,1202],[0,24],[4,432],[16,288],[0,72],[16,24],[4,888],[0,1584],[11,72],[0,3912],[4,24],[0,48],[4,24],[0,72],[4,24],[0,24],[4,858],[14,24],[0,240],[20,24],[4,24],[0,24],[4,48],[0,96],[4,24],[0,24],[4,48],[0,168],[4,48],[0,66],[4,24],[20,24],[0,24],[4,48],[0,24],[4,48],[0,24],[4,48],[0,48],[4,24],[0,48],[4,24],[0,72],[4,24],[0,24],[4,72],[0,222],[4,24],[0,48],[4,24],[0,72],[4,24],[0,24],[4,750],[20,24],[4,24],[0,24],[4,48],[0,96],[4,24],[0,24],[4,48],[0,168],[4,48],[0,66],[4,258],[14,24],[4,1080],[0,24],[4,258],[14,24],[4,1080],[0,24],[4,570],[0,96],[4,480],[0,24],[4,570],[0,96],[4,480],[0,24],[4,570],[0,96],[4,690],[0,2400],[4,42],[0,552],[4,42],[0,120],[4,42],[0,72],[4,24],[0,48],[4,24],[0,72],[4,24],[0,24],[4,768],[14,24],[0,240],[20,24],[4,24],[0,24],[4,48],[0,96],[4,24],[0,24],[4,48],[0,168],[4,48],[0,66],[4,24],[20,24],[0,24],[4,48],[0,24],[4,48],[0,24],[4,48],[0,48],[4,24],[0,48],[4,24],[0,72],[4,24],[0,24],[4,18],[0,48],[4,216],[0,1158],[4,3042],[0,738],[11,36],[0,888],[11,36],[0,444],[11,36],[0,840],[11,36],[0,342],[12,442],[13,68],[12,528],[13,68],[12,528],[13,68],[12,396],[9,100],[8,431],[9,100],[8,175],[0,48],[8,256],[9,100],[8,431],[9,100],[8,431],[9,100],[8,2],[10,1638],[0,1544],[4,810],[14,24],[0,48],[20,24],[4,24],[0,24],[4,48],[0,96],[4,24],[0,24],[4,48],[0,168],[4,48],[0,66],[4,258],[0,24],[4,258],[0,42],[4,690],[14,24],[0,48],[20,24],[4,24],[0,24],[4,48],[0,96],[4,24],[0,24],[4,48],[0,168],[4,48],[0,66],[4,258],[0,24],[4,258],[0,42],[4,360],[0,72],[4,258],[0,24],[4,258],[0,24],[4,258],[0,42],[4,888],[14,24],[0,48],[20,24],[4,24],[0,24],[4,48],[0,96],[4,24],[0,24],[4,48],[0,168],[4,48],[0,66],[4,258],[0,24],[4,258],[14,24],[4,552],[14,24],[4,576],[0,1248],[4,792],[14,24],[0,24],[4,258],[0,24],[4,258],[0,72],[4,792],[14,24],[0,24],[4,258],[0,24],[4,888],[20,24],[4,24],[0,24],[4,48],[0,96],[4,24],[0,24],[4,48],[0,168],[4,48],[0,66],[4,24],[20,24],[0,24],[4,48],[0,24],[4,48],[0,24],[4,48],[0,48],[4,24],[0,48],[4,24],[0,72],[4,24],[0,24],[4,24],[0,24],[4,258],[0,24],[4,258],[0,108],[4,258],[0,132],[4,42],[0,24],[4,258],[0,24],[4,966],[0,48],[5,24],[0,48],[5,780],[0,804],[11,36],[0,294],[11,36],[0,120],[8,96],[0,648],[4,24],[0,1128],[4,576],[14,24],[0,24],[4,258],[0,24],[4,558],[20,24],[4,24],[0,24],[4,48],[0,96],[4,24],[0,24],[4,48],[0,168],[4,48],[0,66],[4,426],[15,48],[4,1140],[0,48],[5,24],[0,48],[5,1087],[4,120],[0,408],[11,36],[0,642],[8,333],[9,100],[8,431],[12,86],[13,68],[12,528],[13,68],[12,132],[11,168],[5,1296]]],["Folded tin",704,1128,[[1,704]]],["Foundry",14644,29220,[[7,192],[6,48],[7,1148],[6,172],[7,360],[6,96],[7,264],[6,144],[7,384],[6,264],[7,60],[6,96],[7,480],[6,48],[7,1872],[6,278],[5,54],[7,24],[5,51],[7,105],[6,32],[7,24],[6,118],[5,70],[7,864],[6,120],[7,792],[6,288],[7,444],[6,156],[7,168],[6,48],[7,1548],[5,35],[7,205],[11,264],[7,100],[11,108],[7,576],[6,282],[7,780],[11,156],[7,100],[11,4],[7,48],[11,260],[7,48],[6,866]]],["Signwriter",12,18,[[2,12]]],["Shop glass",2226,3420,[[3,2226]]]],"Gallery":[["Cedar",44604,73890,[[0,2952],[4,1152],[0,240],[4,1152],[0,4992],[4,3444],[0,624],[9,396],[0,624],[9,396],[0,120],[11,144],[0,3552],[16,1440],[0,840],[18,400],[17,272],[9,240],[14,24],[4,552],[14,24],[0,120],[4,576],[0,192],[4,552],[14,24],[0,120],[4,576],[0,192],[4,750],[0,720],[4,1968],[0,1848],[5,4056],[0,1200],[5,2146],[0,2104],[11,48],[0,1840],[11,48],[0,1944]]],["Folded tin",1824,2796,[[1,1824]]],["Foundry",12044,20844,[[6,964],[5,84],[6,364],[5,84],[6,256],[7,1224],[6,48],[7,288],[6,24],[7,96],[6,144],[7,300],[6,48],[7,300],[6,48],[7,300],[6,48],[11,408],[7,408],[6,3144],[7,2816],[6,100],[7,336],[6,140],[7,72]]],["Foundry",1190,3612,[[5,526],[13,116],[6,174],[11,232],[6,140],[5,2]]],["Foundry",1248,3780,[[5,760],[7,116],[5,232],[6,140]]],["Foundry",1256,2352,[[7,216],[5,672],[6,140],[5,228]]],["Cedar",1724,2952,[[0,240],[7,672],[5,672],[6,140]]],["Foundry",2312,3720,[[7,1344],[5,24],[7,96],[5,24],[7,204],[5,480],[6,140]]],["Cedar",1319,3912,[[5,421],[9,132],[8,495],[6,140],[0,24],[5,107]]]],"Souvenirs":[["Cedar",44160,79896,[[0,3360],[14,48],[0,72],[4,258],[0,834],[14,48],[0,72],[4,258],[0,1770],[14,48],[0,48],[4,288],[0,282],[4,258],[0,66],[4,258],[0,1290],[19,120],[18,200],[19,204],[18,200],[9,476],[0,468],[4,144],[0,96],[4,144],[11,36],[0,96],[4,144],[0,96],[4,144],[11,36],[0,24],[4,768],[0,24],[4,48],[0,48],[4,48],[0,24],[4,72],[0,1152],[4,48],[0,48],[4,48],[0,48],[13,624],[10,1224],[0,24],[4,768],[0,24],[4,48],[0,48],[4,48],[0,24],[4,72],[0,1152],[4,48],[0,48],[4,48],[0,48],[13,624],[10,1224],[0,720],[9,1864],[17,52],[11,78],[17,104],[11,78],[17,104],[11,78],[17,18],[0,96],[4,42],[0,24],[5,192],[0,192],[17,86],[11,78],[17,100],[0,24],[5,192],[0,192],[17,4],[11,78],[17,104],[11,78],[0,48],[5,240],[0,192],[11,1840],[5,3012],[0,24],[4,1440],[0,24],[4,258],[0,42],[9,132],[0,24],[4,258],[0,42],[9,132],[0,24],[4,258],[0,42],[9,132],[0,24],[4,258],[0,42],[9,132],[0,24],[4,258],[0,24],[4,258],[0,24],[4,258],[0,24],[4,978],[0,24],[4,930],[0,24],[4,930],[0,48],[4,48],[0,48],[4,768],[0,24],[4,930],[0,24],[4,930],[0,48],[4,48],[0,48],[4,48],[0,192],[4,192],[0,24],[4,186],[0,1122],[4,120],[0,144],[4,168],[0,144],[4,168],[0,144],[4,240],[19,84],[18,200],[19,204],[0,504]]],["Folded tin",72,108,[[1,72]]],["Foundry",6557,12468,[[3,48],[7,48],[3,48],[7,96],[3,192],[6,96],[7,252],[6,96],[7,252],[6,528],[7,72],[6,528],[7,360],[6,94],[7,24],[6,94],[7,24],[6,1340],[3,240],[6,96],[3,48],[6,96],[7,360],[6,991],[11,390],[6,144]]],["Cedar",1440,2520,[[0,1440]]],["Foundry",834,1350,[[5,42],[6,328],[5,42],[6,422]]],["Cedar",1440,2520,[[0,1440]]],["Foundry",834,1350,[[5,42],[6,328],[5,42],[6,422]]]]};
// Runs are generated by author.py against the shipped vertex order. Each byte
// selects roughness, metalness, surface grain and linear pigment gain.
Object.assign(profiles,{vinyl:[.35,0,0,1],rubber:[.61,0,1,.96]});
const table=new Float32Array(Object.values(profiles).flat());
const names=Object.keys(profiles);
export const surfaceID=name=>names.indexOf(name);
let grain;
function swatch(T){
  if(grain)return grain;
  // Mip-filtered nap, alternating warp/weft and limewash in linear RGB.
  const data=new Uint8Array(64*64*4);
  let seed=91;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296-.5);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const i=4*(x+64*y),u=x*Math.PI/2,v=y*Math.PI/2;
    const thread=((x>>2)^(y>>2))&1?Math.cos(u):Math.cos(v);
    data[i]=128+159*rand()+54*rand();
    data[i+1]=128+thread*61+21*(Math.cos(u)+Math.cos(v))+31*rand();
    data[i+2]=128+91*rand()+26*Math.sin(u/4+Math.sin(v/4))+19*Math.sin(v/2);
    data[i+3]=255;
  }
  grain=new T.DataTexture(data,64,64);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;
  grain.generateMipmaps=true;grain.needsUpdate=true;
  return grain;
}
function coat(T,m){
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'-canyon-finish-1';
  m.onBeforeCompile=(shader,renderer)=>{
    prior.call(m,shader,renderer);
    shader.uniforms.canyonPalette={value:table};
    shader.uniforms.canyonGrain={value:swatch(T)};
    const vary='varying vec4 vFinish; varying vec2 vFiber;\n';
    shader.vertexShader=vary+'attribute float canyonID; uniform vec4 canyonPalette['+names.length+'];\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vFinish = canyonPalette[int(canyonID)];
        #ifdef USE_MAP
          vFiber = uv * vec2(8.0,5.5);
        #else
          vFiber = vec2(position.x + .57*position.z,position.y + .78*position.z)*4.5;
        #endif`);
    shader.fragmentShader=vary+'uniform sampler2D canyonGrain;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float applied = step(.05,vFinish.x);
        vec3 fleck = texture2D(canyonGrain,vFiber).rgb - .5;
        float grainValue = vFinish.z < .5 ? 0.0 :
          (vFinish.z < 1.5 ? fleck.r*.48 : (vFinish.z < 2.5 ? fleck.g*.53 :
           fleck.b*(vFinish.x>.9 ? .53 : .15)));
        #include <map_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuse*vFinish.w*(1.0+grainValue),applied);
      `)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,clamp(vFinish.x-grainValue*.29,.1,1.),applied);
        metalnessFactor=mix(metalnessFactor,vFinish.y,applied);`)
      .replace('#include <normal_fragment_maps>',`vec3 cleanNormal=normal;
        #include <normal_fragment_maps>
        normal=mix(normal,cleanNormal,applied);
      `)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        // A narrow sky strip remains visible on glazed goods under the eaves.
        // Evaluate in world space so it travels across the surface as the eye moves.
        if(vFinish.x>.1 && (vFinish.x<.25 || vFinish.y>.5 || abs(vFinish.x-.35)<.002)){
          vec3 eye=normalize(vViewPosition);
          vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
          float rim=1.-abs(dot(normal,eye));
          float sky=smoothstep(-.25,.52,ray.y);
          float strip=1.-smoothstep(.025,.31,abs(ray.x+.66-.14*ray.y));
          float gain=(.012+.055*sky+.105*strip+.13*rim*rim);
          gain*=vFinish.x<.19 ? .74 : (vFinish.x<.25 ? .45 : .24);
          reflectedLight.indirectSpecular+=gain*mix(vec3(.78,.9,1.),diffuseColor.rgb,vFinish.y);
        }`);
  };
  m.needsUpdate=true;
}
export function dressStock(T,geometry,material,ids){
  geometry.setAttribute('canyonID',new T.BufferAttribute(new Uint8Array(ids),1));
  coat(T,material);
}
export function dressShop(T,asset,kind){
  const meshes=[],plan=runs[kind],seen=new Set();
  asset.traverse(o=>{if(o.isMesh)meshes.push(o)});
  if(meshes.length!==plan.length||meshes.some(({geometry:g,material:m},i)=>{
    const [name,n,k]=plan[i];
    return m.name!==name||g.attributes.position.count!==n||g.index?.count!==k;
  }))return console.warn('Unrecognized Canyon mesh order',kind);
  meshes.forEach(({geometry:g,material:m},i)=>{
    if(m.name==='Folded tin')return;
    if(m.name==='Signwriter'){
      m.normalMap=m.roughnessMap=m.metalnessMap=null;m.roughness=profiles.sign[0];return;
    }
    if(m.name==='Shop glass'){m.metalness=0;m.roughness=profiles.pane[0]}
    if(m.name==='Foundry')m.map=m.normalMap=m.roughnessMap=m.metalnessMap=null;
    const ids=new Uint8Array(plan[i][1]);
    let offset=0;
    for(const [id,n] of plan[i][3]){ids.fill(id,offset,offset+n);offset+=n}
    const color=g.attributes.color,stone=surfaceID('stone');
    for(let j=0;j<ids.length;j++)if(ids[j]===stone)color.setXYZ(j,.383,.266,.183);
    g.setAttribute('canyonID',new T.BufferAttribute(ids,1));
    if(!seen.has(m)){coat(T,m);seen.add(m)}
  });
}
