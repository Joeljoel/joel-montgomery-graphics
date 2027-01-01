// One final settled Palm cliff wall, full geometry unchanged. Only its
// ordinary main colour draw may retain the original [0,7698) corner prefix.
// Conservative suffix support is rebuilt in small asynchronous slices. The
// exact pre-existing draw remains the only draw until admission succeeds.
export const PALM=Object.freeze({name:'Sandstone · Palm planted cliffs and garden retaining ledges',family:'Palm planted cliffs and garden retaining ledges',key:'onBeforeCompile(){}|splash-sandstone-2',corners:68442,prefix:7698,margin:.08,slice:3072,near:.06,far:235,eye:[218.68616,26.86365,-105.81539],eyeRadius:4});
const AXES=Object.freeze([[0.7920138961115559,-0.2124665453166408,-0.5723390214614108],[-0.5857117932569167,0,-0.8105193984352053],[0.17220825649764998,0.9771683412397333,-0.12444416126451165]]);
const EXPECTED_HOOK="(shader,renderer)=>{\n    previous.call(m,shader,renderer);\n    shader.uniforms.ssMineral={value:mineralTile()};\n    if(loam)Object.assign(shader.uniforms,loam);\n    const top=soil?'varying float vOffTop;\\n':'';\n    shader.vertexShader=top+'attribute float ssKind;varying float vSKind;varying vec3 vSWorld;\\n'+shader.vertexShader\n      .replace('#include <begin_vertex>','#include <begin_vertex>\\nvSKind=ssKind;vSWorld=(modelMatrix*vec4(transformed,1.)).xyz;'+(soil?topVertex:''));\n    shader.fragmentShader=top+(soil?'uniform sampler2D grassKit;uniform float grassReady;\\n':'')+`uniform sampler2D ssMineral;varying float vSKind;varying vec3 vSWorld;\n    `+shader.fragmentShader.replace('#include <color_fragment>',`\n      #include <color_fragment>\n      float sMask=step(.41,vSKind);\n      ${soil?soilFinish+' ':''}if(sMask>.5){\n        vec3 p=vSWorld;\n        float crest=step(3.5,vSKind),damp=step(2.5,vSKind)*(1.-crest);\n        float dressed=step(1.5,vSKind)*(1.-step(2.5,vSKind));\n        float u=p.x*.76+p.z*.64, seam=sin(u*.24)*.22+sin(u*.83+p.z*.12)*.065;\n        float scale=mix(1.,.33,crest);\n        vec2 sUV=vec2((u*.158 + p.z*.032)*scale,(p.y+seam)*(.23-.06*dressed)*scale);\n        vec3 silt=texture2D(ssMineral,sUV).rgb-.5;\n        float bedding=sin(p.y*(1.67-1.13*crest)+sin(u*.38)*.37+silt.b*1.82);\n        float streak=sin(u*(.29+.08*dressed)+p.y*.18+silt.b*1.04);\n        float grain=silt.r*.63+silt.g*(.58-.13*dressed)+silt.b*.39;\n        grain+=bedding*(.039-.011*dressed)+streak*.022;\n        vec3 raw=diffuseColor.rgb;\n        float lum=dot(raw,vec3(.24,.64,.12));\n        vec3 golden=vec3(.635,.374,.213);\n        vec3 cool=vec3(.498,.352,.224);\n        vec3 honey=mix(golden,cool,crest*.86+damp*.31);\n        float pigment=clamp(pow(max(.012,lum)/.36,.63),.38,1.34);\n        float natural=.79+damp*.035+crest*.15-dressed*.16;\n        diffuseColor.rgb=mix(raw,honey*pigment,natural)*max(.58,1.+grain);\n      }\n      `).replace('#include <specularmap_fragment>',\n        '#include <specularmap_fragment>\\nspecularStrength*=mix(1.,.16,sMask);')\n        .replace('#include <roughnessmap_fragment>',\n          '#include <roughnessmap_fragment>\\nroughnessFactor=mix(roughnessFactor,.92,sMask);');\n  }";
const ATTR={position:['Float32Array',3],color:['Float32Array',3],normal:['Float32Array',3],ssKind:['Uint8Array',1]};
const pause=()=>new Promise(r=>setTimeout(r,0));
export function createPalmWallPrefix(T,ordinary){
 const rigid=Symbol.for('joelbot.occlusionRigid');
 function attribute(a,k){const spec=ATTR[k];return !!a&&a.constructor===T.BufferAttribute&&!a.isInterleavedBufferAttribute&&a.array.constructor.name===spec[0]&&a.itemSize===spec[1]&&a.count===PALM.corners&&a.normalized===false&&a.version===0&&a.usage===T.StaticDrawUsage}
 function material(m){return !!m&&!Array.isArray(m)&&m.isMeshPhongMaterial&&m.visible&&m.side===T.DoubleSide&&!m.transparent&&m.opacity===1&&m.depthWrite&&m.depthTest&&m.colorWrite&&!m.alphaTest&&!m.alphaHash&&!m.alphaToCoverage&&!m.displacementMap&&!m.transmission&&!m.clippingPlanes?.length&&!m.stencilWrite&&!m.wireframe&&!m.polygonOffset&&!m.precision&&m.depthFunc===T.LessEqualDepth&&m.blending===T.NormalBlending&&m.onBeforeRender===T.Material.prototype.onBeforeRender&&m.onBeforeCompile[rigid]===true&&m.customProgramCacheKey()===PALM.key}
 function geometry(g){return !!g&&g.constructor===T.BufferGeometry&&!g.index&&!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity&&!Object.keys(g.morphAttributes).length&&!g.isInstancedBufferGeometry&&Object.keys(g.attributes).length===4&&Object.keys(ATTR).every(k=>attribute(g.attributes[k],k))}
 function identity(o){return !!o&&o.constructor===T.Mesh&&o.name===PALM.name&&o.userData.stoneFamily===PALM.family&&!!o.parent&&!o.castShadow&&o.receiveShadow&&!o.customDepthMaterial&&!o.customDistanceMaterial&&o.onBeforeShadow===T.Object3D.prototype.onBeforeShadow&&o.onAfterShadow===T.Object3D.prototype.onAfterShadow}
 const axes=AXES.map(x=>new T.Vector3(...x));
 function prepare(g){const p=g.attributes.position.array,span=axes.map(()=>[Infinity,-Infinity]);let cursor=PALM.prefix;
   return {span,step(){const end=Math.min(PALM.corners,cursor+PALM.slice);for(;cursor<end;cursor++){const i=cursor*3,x=p[i],y=p[i+1],z=p[i+2];if(!Number.isFinite(x+y+z))throw Error('finite position');for(let k=0;k<3;k++){const a=axes[k],d=x*a.x+y*a.y+z*a.z;span[k][0]=Math.min(span[k][0],d);span[k][1]=Math.max(span[k][1],d)}}return cursor===PALM.corners;}}}
 function supports(c,cam,o){const eye=cam.matrixWorld.elements;const dist=(eye[12]-PALM.eye[0])**2+(eye[13]-PALM.eye[1])**2+(eye[14]-PALM.eye[2])**2;if(!(dist<PALM.eyeRadius**2))return false;
  const m=o.matrixWorld.elements;if(!pureTranslation(m)||m[12]!==320||m[13]!==0||m[14]!==0)return false;
  c.pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);c.frustum.setFromProjectionMatrix(c.pv);const plane=c.frustum.planes[0],n=plane.normal;
  let upper=plane.constant+n.x*320;for(let k=0;k<3;k++){const d=n.dot(axes[k]),[lo,hi]=c.span[k];upper+=d*(d>=0?hi+PALM.margin:lo-PALM.margin)}return Number.isFinite(upper)&&upper<-.02;
 }
 function live(c,R,scene,cam,group){if(globalThis.__palmWallPrefix===false||c.R&&c.R!==R||!R||typeof R.render!=='function'||typeof R.renderBufferDirect!=='function'||typeof R.shadowMap?.render!=='function'||typeof R.getRenderTarget!=='function'||R.getRenderTarget()!==null||R.xr?.isPresenting||!scene?.isScene||scene.overrideMaterial||group||!cam)return false;
  try{if(typeof ordinary!=='function'||ordinary()!==true)return false}catch{return false}
  let up=c.mesh;while(up&&up!==scene)up=up.parent;if(!up)return false;
  const {mesh,g,m}=c;
  return identity(mesh)&&mesh.parent===c.owner&&mesh.geometry===g&&mesh.material===m&&mesh.onBeforeRender===c.hook&&mesh.onAfterRender===c.after&&geometry(g)&&Object.keys(ATTR).every(k=>g.attributes[k]===c.attrs[k]&&c.attrs[k].array===c.arrays[k])&&material(m)&&m.onBeforeCompile===c.compile&&m.customProgramCacheKey===c.keyFn&&standardCamera(cam)&&supports(c,cam,mesh);
 }
  function standardCamera(camera){
    const e=camera.projectionMatrix.elements,w=camera.matrixWorld.elements,v=camera.matrixWorldInverse.elements;
    if(!camera.isPerspectiveCamera||camera.isArrayCamera||camera.near!==PALM.near||camera.far!==PALM.far||
       camera.zoom!==1||camera.view?.enabled||!(camera.fov>0&&camera.fov<=100)||!(camera.aspect>0&&camera.aspect<=3))return false;
    for(let i=0;i<16;i++)if(!Number.isFinite(e[i])||!Number.isFinite(w[i])||!Number.isFinite(v[i]))return false;
    if(e[2]||e[3]||e[6]||e[7]||e[11]!==-1||e[15]||Math.abs(e[8])>1||Math.abs(e[9])>1||
       e[10]!==-(PALM.far+PALM.near)/(PALM.far-PALM.near)||
       e[14]!==-2*PALM.far*PALM.near/(PALM.far-PALM.near))return false;
    // The inverse the renderer will actually use must be this camera's world matrix's inverse.
    for(let r=0;r<4;r++)for(let c=0;c<4;c++){
      let s=0;for(let k=0;k<4;k++)s+=w[r+4*k]*v[k+4*c];
      if(Math.abs(s-(r===c?1:0))>1e-6)return false;
    }
    return true;
  }
  function pureTranslation(a){
    for(let i=0;i<16;i++){if(!Number.isFinite(a[i]))return false;if(i<12||i===15){if(a[i]!==(i%5===0?1:0))return false}}
    return true;
  }
  // Only the window while this one draw is in flight. Nested render / shadow / direct calls see
  // the original range. Any range they leave behind is theirs to keep. Restored in finally.
  function drawWindow(R,g,start,count,draw,receiver,args){
    const render=R.render,depth=R.shadowMap.render,direct=R.renderBufferDirect;
    let full={start:0,count:Infinity},windowed=true;
    const fullCall=(fn,ctx,a)=>{
      const keep={start:g.drawRange.start,count:g.drawRange.count};
      g.setDrawRange(full.start,full.count);
      try{return fn.apply(ctx,a)}
      finally{
        const {start:s,count:n}=g.drawRange;
        if(s!==full.start||n!==full.count){full={start:s,count:n};windowed=false}
        if(windowed)g.setDrawRange(keep.start,keep.count);
      }
    };
    const nestedRender=function(){return fullCall(render,this,arguments)},
      nestedDepth=function(){return fullCall(depth,this,arguments)},
      nestedDirect=function(){return fullCall(direct,this,arguments)};
    try{
      R.render=nestedRender;R.shadowMap.render=nestedDepth;R.renderBufferDirect=nestedDirect;
      g.setDrawRange(start,count);
      return draw.apply(receiver,args);
    }finally{
      g.setDrawRange(full.start,full.count);
      if(R.render===nestedRender)R.render=render;
      if(R.shadowMap.render===nestedDepth)R.shadowMap.render=depth;
      if(R.renderBufferDirect===nestedDirect)R.renderBufferDirect=direct;
    }
  }

 async function admit(mesh){
  try{const g=mesh?.geometry,m=mesh?.material,owner=mesh?.parent;
   if(!identity(mesh)||!geometry(g)||!material(m)||Function.prototype.toString.call(m.onBeforeCompile)!==EXPECTED_HOOK||mesh.onBeforeRender!==T.Object3D.prototype.onBeforeRender||mesh.onAfterRender!==T.Object3D.prototype.onAfterRender)return {ok:false,reason:'identity'};
   const attrs={...g.attributes},arrays=Object.fromEntries(Object.keys(ATTR).map(k=>[k,attrs[k].array])),valid=()=>mesh.parent===owner&&mesh.geometry===g&&mesh.material===m&&geometry(g)&&Object.keys(ATTR).every(k=>g.attributes[k]===attrs[k]&&attrs[k].array===arrays[k]);
   const work=prepare(g);let slices=0;for(;;){if(!valid())return {ok:false,reason:'stale'};const done=work.step();slices++;if(done)break;await pause()}
   if(!valid()||mesh.onBeforeRender!==T.Object3D.prototype.onBeforeRender||mesh.onAfterRender!==T.Object3D.prototype.onAfterRender||!identity(mesh)||!material(m)||Function.prototype.toString.call(m.onBeforeCompile)!==EXPECTED_HOOK)return {ok:false,reason:'stale'};
   const c={mesh,g,m,owner,attrs,arrays,span:work.span,pv:new T.Matrix4(),frustum:new T.Frustum(),R:null,pending:null,compile:m.onBeforeCompile,keyFn:m.customProgramCacheKey};
   function restore(){if(!c.pending)return;const {R,original,one}=c.pending;c.pending=null;if(R.renderBufferDirect===one)R.renderBufferDirect=original}
   c.hook=(R,scene,cam,geo,mat,group)=>{restore();if(geo!==g||mat!==m||!live(c,R,scene,cam,group))return;c.R??=R;const original=R.renderBufferDirect;let spent=false;
    const one=function(camera,world,geometry,material,object,part){restore();if(!spent&&camera===cam&&world===scene&&geometry===g&&material===m&&object===mesh&&!part&&live(c,R,scene,cam,null)){spent=true;return drawWindow(R,g,0,PALM.prefix,original,this,arguments)}spent=true;return original.apply(this,arguments)};
    c.pending={R,original,one};R.renderBufferDirect=one;
   };
   c.after=restore;mesh.onBeforeRender=c.hook;mesh.onAfterRender=c.after;
   return {ok:true,slices,visits:PALM.corners-PALM.prefix,maxVisits:PALM.slice,span:c.span};
  }catch{return {ok:false,reason:'admission'}}
 }
 return {admit};
}
