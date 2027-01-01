import * as T from './vendor/three.module.min.js';

function checksum(a){
  let h=2166136261;
  for(const x of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^x,16777619);
  return h;
}

function finish(original,atlas,rockToTram,bounce){
  const m=original.clone(),rock=!!rockToTram;
  m.customProgramCacheKey=()=>rock?'adit-stone-2':'adit-cedar-2-'+bounce;
  m.onBeforeCompile=(s,renderer)=>{
    if(!renderer.capabilities.isWebGL2)return;
    s.uniforms.aditAtlas={value:atlas};
    if(rock)s.uniforms.aditToLocal={value:rockToTram};
    const varying=rock?'varying vec3 aditPoint;':'varying vec2 aditUV;';
    s.vertexShader=varying+(rock?'uniform mat4 aditToLocal;':'attribute vec2 aditPixel;')+'\n'+
      s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+
        (rock?'aditPoint=(aditToLocal*vec4(position,1.)).xyz;':
          'aditUV=(aditPixel/64.+.5)/vec2(512.,960.);'));
    // The upper atlas stores only the frontmost Adit layer. Reject folds
    // and the far side by depth, clamping inside the dedicated rectangle.
    const light=rock?`
      vec2 px=(aditPoint.xy+vec2(12.,8.))*16.;
      vec2 edge=min(px,vec2(384.,288.)-px);
      vec2 probe=texture2D(aditAtlas,clamp(px,vec2(.5),vec2(383.5,287.5))/vec2(512.,960.)).rg;
      float valid=smoothstep(0.,8.,min(edge.x,edge.y))*
        (1.-smoothstep(.08,.28,abs(aditPoint.z+7.-probe.g*(255./16.))));
      float closeContact=valid*smoothstep(.015,.70,probe.r);
      reflectedLight.indirectDiffuse *= 1.-.88*closeContact;
      reflectedLight.directDiffuse *= 1.-.32*closeContact;
    `:`
      vec2 contact=texture2D(aditAtlas,aditUV).rg;
      float closeContact=smoothstep(.015,.70,contact.r);
      reflectedLight.indirectDiffuse *= 1.-.88*closeContact;
      reflectedLight.directDiffuse *= 1.-.26*closeContact;
      ${bounce?`reflectedLight.indirectDiffuse += material.diffuseColor * vec3(.25,.105,.035)
        * smoothstep(.015,.65,contact.g) * (1.-.78*closeContact);`:''}
    `;
    s.fragmentShader=varying+'uniform sampler2D aditAtlas;\n'+s.fragmentShader.replace(
      '#include <aomap_fragment>','#include <aomap_fragment>\n'+light);
  };
  m.onBeforeCompile[Symbol.for('joelbot.occlusionRigid')]=true;
  return m;
}

export async function applyAdit(works,rock,mode){
  const wood=works.children.find(m=>m.isMesh&&m.material.name==='Cedar');
  if(!wood||wood.geometry.hasAttribute('aditPixel')||
     [wood,rock].some(m=>!m.material.isMeshStandardMaterial||
       m.material.onBeforeCompile!==T.Material.prototype.onBeforeCompile)||
     checksum(wood.geometry.attributes.position.array)!==1126100254||
     checksum(rock.geometry.attributes.position.array)!==-691549185)return;
  wood.updateWorldMatrix(true,false);
  rock.updateWorldMatrix(true,false);
  const matrix=wood.matrixWorld.clone().invert().multiply(rock.matrixWorld);
  const expected=new T.Matrix4().makeRotationY(-1.94).setPosition(-42,17.5,78).invert();
  if(matrix.elements.some((n,i)=>Math.abs(n-expected.elements[i])>1e-5))return;
  const a=wood.material,b=rock.material;
  const response=await fetch(new URL('./adit.bin?v=9c5eaa10c931',import.meta.url));
  if(!response.ok)throw Error('Missing Adit bake');
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes.length!==1014744||checksum(bytes)!==693143061)throw Error('Stale Adit bake');
  if(wood.material!==a||rock.material!==b)return;
  const atlas=new T.DataTexture(bytes.subarray(31704),512,960,T.RGFormat);
  atlas.minFilter=atlas.magFilter=T.LinearFilter;
  atlas.needsUpdate=true;
  const w=finish(a,atlas,null,mode==='warm'),r=finish(b,atlas,matrix,false);
  let users=2;
  function release(e){
    e.target.removeEventListener('dispose',release);
    if(!--users)atlas.dispose();
  }
  for(const m of [w,r])m.addEventListener('dispose',release);
  wood.geometry.setAttribute('aditPixel',new T.BufferAttribute(new Uint16Array(bytes.buffer,0,15852),2));
  wood.material=w;rock.material=r;
}
