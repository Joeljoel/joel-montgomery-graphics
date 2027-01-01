// The distant Canyon display stock is sometimes wholly hidden by a small
// actual opaque terrain/bridge polygon from the ordinary upper Wave lens.
// Exact triangle corners, actual earlier main submission, full projected
// target bounds, and unchanged materials. No shell, door, enemy, shadow,
// transparent, photo, cutscene, distance or offscreen culls.
import * as T from './vendor/three.module.min.js';
const stock=new WeakMap(),occluders=new WeakMap(),depthBits=new WeakMap();
const box=new T.Box3(),cameraSpace=new T.Vector3(),point=new T.Vector3(),view=new T.Matrix4(),clip=new T.Matrix4();
const terrain={name:'Canopy Court terrain cells 12,0',kind:'terrain',faces:[1,2],count:390,verts:[[69,19.858592987060547,0],[68,21.66807746887207,1],[69,21.578264236450195,1],[70,19.700000762939453,0]]};
const bridge={name:'WaveBridge_01_|_Sandstone,_warm-cut_edge',kind:'bridge',faces:[614,615],count:1896,verts:[[52.11894989013672,19.040000915527344,9.02348518371582],[52.11894989013672,19.989999771118164,9.02348518371582],[52.05765151977539,19.989999771118164,10.726112365722656],[52.05765151977539,19.040000915527344,10.726112365722656]]};
const terrainCompile="shader=>{\n      Object.assign(shader.uniforms,loam);\n      shader.uniforms.courtSurface=waterline;Object.assign(shader.uniforms,tide.uniforms);\n      const vary='varying vec2 courtUV; varying vec3 submerged; varying float bankHeight;\\n';\n      shader.vertexShader=vary+'attribute vec3 wetTint;\\n'+shader.vertexShader.replace('#include <begin_vertex>',\n        '#include <begin_vertex>\\ncourtUV=position.xz*.128;submerged=wetTint;bankHeight=position.y;');\n      shader.fragmentShader=vary+'uniform sampler2D grassKit;uniform float grassReady;uniform float courtSurface;\\n'+COURT_LEVEL+COURT_REACH+shader.fragmentShader.replace('#include <color_fragment>',\n        `#include <color_fragment>\n        float shore=courtSurface;\n        if(surge>0.){vec2 spot=courtUV/.128;shore=courtLevel(courtBehind(spot),spot);}\n        float immersed=1.-smoothstep(shore-.055,shore,bankHeight);\n${courtGrass}\n        diffuseColor.rgb=mix(base,ground,grassReady*smoothstep(20.35,21.28,bankHeight));\n        diffuseColor.rgb=mix(diffuseColor.rgb,submerged*.78,immersed);`)\n        .replace('#include <specularmap_fragment>','#include <specularmap_fragment>\\nspecularStrength*=1.+immersed*.6;');\n    }";
const names=new Set(['Trail scarf cloth','Trail scarf vinyl','Mesa hat vinyl','Mesa hat felt','Mesa hat brass','Pop star vinyl','Pop star enamel','Pop star rubber','Counter plinth vinyl']);
const intact=(o,g,m)=>o?.constructor===T.Mesh&&o.geometry===g&&o.material===m&&!Array.isArray(m)&&o.onBeforeRender===T.Object3D.prototype.onBeforeRender&&m.onBeforeRender===T.Material.prototype.onBeforeRender&&!m.precision&&m.visible&&!m.transparent&&m.opacity===1&&!m.alphaTest&&!m.alphaHash&&!m.alphaMap&&!m.wireframe&&m.depthTest&&m.depthWrite&&m.depthFunc===T.LessEqualDepth&&m.colorWrite&&!m.stencilWrite&&m.blending===T.NormalBlending&&!m.alphaToCoverage&&!m.polygonOffset&&!m.displacementMap&&!m.clippingPlanes?.length&&!(m.transmission>0)&&!g.groups.length&&!g.isInstancedBufferGeometry&&!Object.keys(g.morphAttributes).length&&g.drawRange.start===0&&g.drawRange.count===Infinity;
const plainPosition=p=>p&&p.itemSize===3&&!p.normalized&&!p.isInterleavedBufferAttribute&&p.array instanceof Float32Array&&p.usage===T.StaticDrawUsage;
const plainIndex=ix=>ix&&ix.itemSize===1&&!ix.normalized&&!ix.isInterleavedBufferAttribute&&(ix.array instanceof Uint16Array||ix.array instanceof Uint32Array||ix.array instanceof Uint8Array);
export function certifyWaveSouvenirFaces(g,spec){const p=g?.attributes.position,ix=g?.index;if(!plainPosition(p)||!plainIndex(ix)||ix.count!==spec.count)return false;
 const [a,b,c,d]=spec.verts;for(const [face,tri] of [[spec.faces[0],[a,b,c]],[spec.faces[1],[a,c,d]]])for(let i=0;i<3;i++){const k=ix.getX(face*3+i),v=tri[i];if(p.getX(k)!==v[0]||p.getY(k)!==v[1]||p.getZ(k)!==v[2])return false;}return true}
function registerOccluder(o,spec,material){const g=o?.geometry,p=g?.attributes.position,ix=g?.index,m=o?.material;if(!g||o.name!==spec.name||m!==material||!intact(o,g,m)||!certifyWaveSouvenirFaces(g,spec))return;
 if(spec.kind==='terrain'?(!m.isMeshPhongMaterial||m.side!==T.FrontSide||m.onBeforeCompile.toString()!==terrainCompile||m.customProgramCacheKey()!==terrainCompile):(!m.isMeshStandardMaterial||m.side!==T.DoubleSide||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile))return;
 occluders.set(o,{spec,g,p,ix,pa:p.array,ia:ix.array,pv:p.version,iv:ix.version,m,mv:m.version,compile:m.onBeforeCompile,key:m.customProgramCacheKey,keyValue:m.customProgramCacheKey()});}
export function registerWaveSouvenirTerrain(land,cells){const cell=cells?.children.find(o=>o.name===terrain.name);if(cell&&cell.parent===cells&&cells.parent===land.parent&&cell.geometry.attributes.position===land.geometry.attributes.position)registerOccluder(cell,terrain,land.material)}
export function registerWaveSouvenirBridge(asset){const o=asset?.getObjectByName(bridge.name);if(o)registerOccluder(o,bridge,o.material)}
export function registerWaveSouvenirStock(stand,model){if(stand.name!=='Canyon souvenirs'||model.parent!==stand)return;model.traverse(o=>{if(!o.isMesh||!names.has(o.name))return;const g=o.geometry,p=g.attributes.position,ix=g.index,m=o.material;
 if(!intact(o,g,m)||!plainPosition(p)||p.version!==0||!plainIndex(ix)||ix.version!==0||!m.isMeshStandardMaterial||!m.userData.stock||m.customProgramCacheKey()!=='onBeforeCompile(){}-canyon-finish-1'||!g.attributes.canyonID)return;
 const b=new T.Box3().setFromBufferAttribute(p);if(b.isEmpty())return;stock.set(o,{stand,model,g,p,ix,pa:p.array,ia:ix.array,pv:p.version,iv:ix.version,m,mv:m.version,compile:m.onBeforeCompile,key:m.customProgramCacheKey,b});});}
const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
export function waveSouvenirPolygon(spec,camera,world){
 view.multiplyMatrices(camera.matrixWorldInverse,world);clip.multiplyMatrices(camera.projectionMatrix,view);const poly=[];
 for(const v of spec.verts){cameraSpace.fromArray(v).applyMatrix4(view);point.fromArray(v).applyMatrix4(clip);const z=-cameraSpace.z;if(!(z>.3&&z<234.5&&Number.isFinite(point.x+point.y+z)&&Math.abs(point.x)<.98&&Math.abs(point.y)<.98))return null;poly.push({x:point.x,y:point.y,z})}
 // Two actual triangles A,B,C / A,C,D. If the projected boundary is
 // strictly convex and both triangles front-wound, their union is the
 // whole convex polygon, with no hidden seam/concavity assumption.
 for(let i=0;i<4;i++)if(cross(poly[i],poly[(i+1)%4],poly[(i+2)%4])<=1e-8)return null;
 if(cross(poly[0],poly[1],poly[2])<=1e-8||cross(poly[0],poly[2],poly[3])<=1e-8)return null;
 const far=Math.max(...poly.map(v=>v.z));return {poly,far};
}
export function waveSouvenirCovered(polygon,camera,b,margin){const {poly,far}=polygon;
 for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
  cameraSpace.set(x,y,z).applyMatrix4(camera.matrixWorldInverse);if(!(-cameraSpace.z>far+.25))return false;
  point.copy(cameraSpace).applyMatrix4(camera.projectionMatrix);
  for(let i=0;i<4;i++){const a=poly[i],b=poly[(i+1)%4];if(!(cross(a,b,point)>Math.hypot(b.x-a.x,b.y-a.y)*margin))return false;}
 }
 return true;
}
function validOccluder(o,g,m,r){const a=o.matrixWorld.elements;return intact(o,g,m)&&o.name===r.spec.name&&g===r.g&&m===r.m&&g.attributes.position===r.p&&g.index===r.ix&&r.p.array===r.pa&&r.ix.array===r.ia&&r.p.version===r.pv&&r.ix.version===r.iv&&m.version===r.mv&&m.onBeforeCompile===r.compile&&m.customProgramCacheKey===r.key&&m.customProgramCacheKey()===r.keyValue&&a.every((v,i)=>v===(i===12?320:i%5===0?1:0))&&certifyWaveSouvenirFaces(g,r.spec)}
function targetBox(o,g,m,r){if(!intact(o,g,m)||!names.has(o.name)||g!==r.g||m!==r.m||g.attributes.position!==r.p||g.index!==r.ix||r.p.array!==r.pa||r.ix.array!==r.ia||r.p.version!==r.pv||r.ix.version!==r.iv||m.version!==r.mv||m.onBeforeCompile!==r.compile||m.customProgramCacheKey!==r.key||m.customProgramCacheKey()!=='onBeforeCompile(){}-canyon-finish-1'||r.model.parent!==r.stand)return null;
 let p=o.parent;while(p&&p!==r.model)p=p.parent;if(!p)return null;
 const a=o.matrixWorld.elements;if(!a.every(Number.isFinite)||a[3]!==0||a[7]!==0||a[11]!==0||a[15]!==1)return null;
 const {min,max}=r.b,ax=Math.max(Math.abs(min.x),Math.abs(max.x)),ay=Math.max(Math.abs(min.y),Math.abs(max.y)),az=Math.max(Math.abs(min.z),Math.abs(max.z));const term=i=>Math.abs(a[i])*ax+Math.abs(a[i+4])*ay+Math.abs(a[i+8])*az+Math.abs(a[i+12]),scale=Math.max(term(0),term(1),term(2));if(!Number.isFinite(scale)||scale>10000)return null;
 return box.copy(r.b).applyMatrix4(o.matrixWorld).expandByScalar(.075+scale*2e-6);
}
function cameraEligible(renderer,scene,c){const e=c.projectionMatrix.elements,p=c.position;return T.REVISION==='160'&&renderer.capabilities.isWebGL2&&renderer.capabilities.precision==='highp'&&!renderer.capabilities.logarithmicDepthBuffer&&!renderer.xr?.isPresenting&&!renderer.getRenderTarget()&&!renderer.clippingPlanes.length&&!scene.overrideMaterial&&c.isPerspectiveCamera&&!c.isArrayCamera&&!c.parent&&!c.view?.enabled&&c.scale.x===1&&c.scale.y===1&&c.scale.z===1&&c.near===.06&&c.far===235&&c.fov<=100&&c.aspect<=3&&c.zoom===1&&!e[2]&&!e[3]&&!e[6]&&!e[7]&&e[11]===-1&&e[15]===0&&e[10]===-(235+.06)/(235-.06)&&e[14]===-2*235*.06/(235-.06)&&Math.abs(e[8])<=1&&Math.abs(e[9])<=1&&p.x>385&&p.x<406&&p.y>20&&p.y<26&&p.z> -12&&p.z<8&&c.matrixWorld.elements[8]>.85}
export function withWaveSouvenirOcclusion(renderer,scene,camera,enabled,draw){
 if(!enabled||globalThis.__waveSouvenirOcclusion===false||!cameraEligible(renderer,scene,camera))return draw();const gl=renderer.getContext();let bits=depthBits.get(renderer);if(bits===undefined){bits=gl.getParameter(gl.DEPTH_BITS);depthBits.set(renderer,bits);renderer.domElement.addEventListener('webglcontextrestored',()=>depthBits.delete(renderer))}if(!(bits>=24&&gl.drawingBufferWidth>=640&&gl.drawingBufferHeight>=360))return draw();
 const margin=Math.max(.003,4/Math.min(gl.drawingBufferWidth,gl.drawingBufferHeight)),direct=renderer.renderBufferDirect,clear=renderer.clear,clearDepth=renderer.clearDepth,setTarget=renderer.setRenderTarget;let polygons=[];
 renderer.clear=function(){if(!renderer.getRenderTarget()&&arguments[1]!==false)polygons=[];return clear.apply(this,arguments)};
 renderer.clearDepth=function(){if(!renderer.getRenderTarget())polygons=[];return clearDepth.apply(this,arguments)};
 renderer.setRenderTarget=function(target){if(target!==renderer.getRenderTarget())polygons=[];return setTarget.apply(this,arguments)};
 renderer.renderBufferDirect=function(c,s,g,m,o,group){if(c!==camera||s!==scene||renderer.getRenderTarget()||group||globalThis.__waveSouvenirOcclusion===false)return direct.apply(this,arguments);
  const r=occluders.get(o);if(r){const list=renderer.renderLists.get(scene,0),valid=cameraEligible(renderer,scene,camera)&&validOccluder(o,g,m,r)&&!!list&&!list.transmissive.length&&list.opaque.some(x=>x.object===o&&x.geometry===g&&x.material===m&&!x.group),info=renderer.info.render,a=info.calls,b=info.triangles;const v=direct.apply(this,arguments);if(valid&&info.calls-a===1&&info.triangles-b===r.spec.count/3){const polygon=waveSouvenirPolygon(r.spec,camera,o.matrixWorld);if(polygon)polygons.push(polygon)}return v;}
  if(polygons.length){const r=stock.get(o),b=r&&targetBox(o,g,m,r);if(b&&polygons.some(p=>waveSouvenirCovered(p,camera,b,margin)))return;}
  return direct.apply(this,arguments);
 };
 try{return draw()}finally{renderer.renderBufferDirect=direct;renderer.clear=clear;renderer.clearDepth=clearDepth;renderer.setRenderTarget=setTarget}
}
