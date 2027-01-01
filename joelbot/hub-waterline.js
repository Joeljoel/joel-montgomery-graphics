// Read the same interpolated level as the water box, including during fills
// and resets. Three uploads the uniform when binding the material. No tick,
// depth change or second water surface. The stone cells share one material.
function atWaterline(m,water,key,finish){
  const prior=m.onBeforeCompile,base=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>base+'|hub-waterline-'+key;
  m.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer);
    shader.uniforms.gapLevel={get value(){return water.surface}};
    shader.fragmentShader='uniform float gapLevel;\n'+shader.fragmentShader;
    finish(shader);
  };
  m.onBeforeCompile[Symbol.for('joelbot.occlusionRigid')]=true;
}

// Use the existing sandstone bedding sample. Coarse pores carry the damp
// edge a little higher. Leave the dry pigment and worn normals intact.
export function bankWaterline(mesh,water){
  atWaterline(mesh.material,water,'stone',shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float bankGrain=0.;`)
      .replace('float bedding=', 'bankGrain=silt.b; float bedding=')
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        float above=vSWorld.y-gapLevel;
        float dampEdge=smoothstep(.05,.28,gapLevel)*
          (1.-smoothstep(.015,.32,above-.37*bankGrain));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.68,.73,.78),dampEdge);
        roughnessFactor=mix(.91,.56,dampEdge)+.13*bankGrain;`);
  });
  return mesh;
}

// One original draw for the complete ladder pair. The pale tread and
// mounting sleeves are bare alloy, navy and rescue yellow are powder coat.
// The optional park cards are never requested or built by this installer.
export function ladderFinish(mesh,water,probe){
  const m=mesh.material;
  if(!m.isMeshStandardMaterial||!m.vertexColors)return;
  if(probe){m.envMap=probe;m.envMapIntensity=.42}
  atWaterline(m,water,probe?'ladder-cards':'ladder',shader=>{
    const decl='varying vec2 vRung;\n';
    shader.vertexShader=decl+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vRung=vec2((modelMatrix*vec4(position,1.)).y,
        step(.32,color.r)*step(.46,color.b));`);
    shader.fragmentShader=decl+shader.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      float wetRung=smoothstep(.05,.23,gapLevel)*(1.-smoothstep(-.04,.11,vRung.x-gapLevel));
      metalnessFactor=mix(.018,${probe?'.72':'.36'},vRung.y);
      roughnessFactor=mix(.49,.36,vRung.y)-.09*wetRung;
      diffuseColor.rgb*=1.-.09*wetRung;`);
  });
}
