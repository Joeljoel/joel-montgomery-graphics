import {losslessTexture} from './lossless-texture.js?v=0.1229.0-dev';
import * as T from './vendor/three.module.min.js';

// Only the north retaining face and the two existing Gap floor pads use
// this atlas. One shared sampler, no added geometry or draw pass.
const FALLBACK=0xb48b62;
const atom=k=>Number(k).toFixed(7);
const glColor=c=>`vec3(${[c.r,c.g,c.b].map(atom).join(',')})`;
const UV_ATLAS=`
  uniform sampler2D gapStoneAtlas;
  uniform float gapStoneReady;
  vec2 gapStoneUV(vec2 q,float tile) {
    return vec2((vec2(3.5)+clamp(q,0.,1.)*505.)/vec2(1024.,512.))+vec2(.5*tile,0.);
  }
`;
const hook=(m,name,build)=>{
  const prior=m.onBeforeCompile, priorKey=m.customProgramCacheKey();
  m.onBeforeCompile=function(shader,renderer){prior.call(this,shader,renderer);build(shader)};
  m.customProgramCacheKey=()=>priorKey+'|'+name;
};

export function gapStone(d){
  const {floor,feed,round}=d;
  const marker=FALLBACK, floorRGB=glColor(new T.Color(marker)),wallRGB=glColor(new T.Color(0xb98c66));
  const ready={value:0};
  const atlas=losslessTexture('./assets/GapSandstone.webp?v=0.1229.0-dev','./assets/GapSandstone.png?v=0.468.0-dev',()=>{ready.value=1},()=>{ready.value=0});
  atlas.name='Gap sandstone · basin and sandstone strata';
  atlas.colorSpace=T.SRGBColorSpace;
  atlas.anisotropy=2;
  function bind(shader){shader.uniforms.gapStoneReady=ready;shader.uniforms.gapStoneAtlas={value:atlas}}
  const x0=feed.recess.x,x1=floor.x-d.origin+floor.w*.5,z0=floor.z-floor.d*.5,z1=floor.z+floor.d*.5;
  function bedBake(material){
    hook(material,'gap-silt-1',shader=>{
      bind(shader);
      shader.vertexShader=`varying vec3 gapBed;\n`+shader.vertexShader.replace('#include <color_vertex>',`
        #include <color_vertex>
        // Same vertex tint on all six sides identifies precisely the two floor boxes.
        // Only their upward faces can use the silt; broad static geometry stays unaffected.
        float gapTop=step(0.99,normal.y)*(1.0-step(0.002,abs(position.y)));
        float gapPaint=1.0-step(0.0003,distance(color,${floorRGB}));
        float basin=step(${atom(x0-.03)},position.x)*step(position.x,${atom(x1+.03)})
          *step(${atom(z0-.03)},position.z)*step(position.z,${atom(z1+.03)});
        gapBed=vec3((position.x-(${atom(x0)}))/${atom(x1-x0)},
                    (position.z-(${atom(z0)}))/${atom(z1-z0)},gapTop*gapPaint*basin);
      `);
      shader.fragmentShader=UV_ATLAS+`varying vec3 gapBed;\n`+shader.fragmentShader
        .replace('#include <color_fragment>',`
          #include <color_fragment>
          if(gapBed.z>.99 && gapStoneReady>.5)diffuseColor.rgb=texture2D(gapStoneAtlas,gapStoneUV(gapBed.xy,0.)).rgb;
        `)
        .replace('#include <specularmap_fragment>',`
          #include <specularmap_fragment>
          if(gapBed.z>.99)specularStrength*=.18;
        `);
    });
  }
  function wall(slab,material){
    // Select complete original extrusion side triangles only. They are
    // stored in XY plan with Z height before the existing -90° rotation.
    // Negative U is reserved for this one face class; the park map's
    // normal positive UVs, top shading and every other fascia survive.
    const {position:p,normal:n,uv}=slab.attributes,ids=slab.index;
    let count=0;
    for(let i=0;i<ids.count;i+=3){
      const js=[ids.getX(i),ids.getX(i+1),ids.getX(i+2)];
      if(!js.every(j=>Math.abs(n.getZ(j))<.01&&n.getY(j)>.06))continue;
      const midX=js.reduce((a,j)=>a+p.getX(j),0)/3,midZ=-js.reduce((a,j)=>a+p.getY(j),0)/3;
      if(midX<x0-.5||midX>x1+1.85||midZ>z1+.05)continue;
      for(const j of js){
        const x=p.getX(j),z=-p.getY(j),a=Math.atan2(x-round.x,round.z-z);
        uv.setXY(j,-2+(a+.490)/1.4,p.getZ(j)/d.heights.plaza);
      }
      count++;
    }
    hook(material,'gap-retaining-1',shader=>{
      bind(shader);
      // Preserve the existing two-texture paving shader byte-for-byte in
      // the else branch. On the retaining triangles, use this one sampler.
      const start='vec4 paintLayer=texture2D(map,vMapUv);';
      const stop='diffuseColor.rgb*=paintLayer.rgb*mix(vec3(1.),stoneColor,mask);';
      shader.fragmentShader=UV_ATLAS+shader.fragmentShader
        .replace(start,`
          if(vMapUv.x< -1.) {
            float u=vMapUv.x+2.;
            vec3 strata=${wallRGB};
            if(gapStoneReady>.5)strata=texture2D(gapStoneAtlas,gapStoneUV(vec2(u,vMapUv.y),1.)).rgb;
            diffuseColor.rgb*=strata;
          }else{
            ${start}
        `).replace(stop,stop+'\n}');
    });
    return count;
  }
  return {marker,bedBake,wall};
}
