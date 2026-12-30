import * as T from './vendor/three.module.min.js';

// Catch stale files and vertex reordering, including on local HTTP previews.
function checksum(view){
  const bytes=new Uint8Array(view.buffer,view.byteOffset,view.byteLength);
  let hash=2166136261;
  for(const b of bytes)hash=Math.imul(hash^b,16777619);
  return hash;
}

export async function applyPorch(asset){
  const mesh=asset.getObjectByProperty('type','Mesh');
  if(mesh?.material.name!=='Cedar')return;
  const {geometry,material}=mesh;
  if(geometry.hasAttribute('porchPixel')||geometry.index?.count!==115647||
     checksum(geometry.attributes.position.array)!==-1148263234||
     material.onBeforeCompile!==T.Material.prototype.onBeforeCompile)return;
  const {data}=await import('./porch-data.js?v=2ac6284bc4b1');
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  if(bytes.length!==137952||checksum(bytes)!==681483896)throw Error('Stale porch bake');
  if(mesh.geometry!==geometry||mesh.material!==material)return;

  // Uncharted faces sample (0,0), a neutral texel. Independent face islands
  // interpolate between texel centers with one unused cell between neighbors.
  const pixels=new Uint8Array(geometry.attributes.position.count*2);
  for(let j=0;j<6880;j+=4){
    const i=bytes[j]+256*bytes[j+1];
    pixels[2*i]=bytes[j+2];pixels[2*i+1]=bytes[j+3];
  }
  const atlas=new T.DataTexture(bytes.subarray(6880),256,256,T.RGFormat);
  atlas.minFilter=atlas.magFilter=T.LinearFilter;
  atlas.needsUpdate=true;
  const local=material.clone();
  local.addEventListener('dispose',()=>atlas.dispose());
  local.customProgramCacheKey=()=> 'hotel-porch-v1';
  local.onBeforeCompile=(shader,renderer)=>{
    if(!renderer.capabilities.isWebGL2)return;
    shader.uniforms.hotelLight={value:atlas};
    shader.vertexShader='attribute vec2 porchPixel; varying vec2 vPorch;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vPorch = (porchPixel + 0.5) / 256.0;');
    shader.fragmentShader='uniform sampler2D hotelLight; varying vec2 vPorch;\n'+
      shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
        vec2 bakedPorch = texture2D(hotelLight, vPorch).rg;
        reflectedLight.indirectDiffuse *= 1.0 - 0.32 * bakedPorch.r;
        reflectedLight.indirectDiffuse += material.diffuseColor * vec3(1.0,0.78,0.56)
          * min(0.032, 0.14 * bakedPorch.g);
      `);
  };
  geometry.setAttribute('porchPixel',new T.BufferAttribute(pixels,2));
  mesh.material=local;
}
