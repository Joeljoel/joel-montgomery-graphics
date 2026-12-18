import * as T from './vendor/three.module.min.js';
import {FACES,pixelVisor} from './enemy-face.js?v=0.323.0-dev';

// All three lenses are in game units. The chase sphere is scaled on its
// mesh, so bake that scale into its geometry before fitting the display.
FACES.carrier={cell:.025,hx:4,hy:8,round:3};
FACES.carrierBackup={cell:.025,hx:5,hy:7,round:3};
FACES.chase={cell:.025,hx:6,hy:10,round:4};

export function bossFace(mesh,family,y,eyeX){
  const glass=new T.MeshStandardMaterial();
  mesh.material=glass;
  const u=pixelVisor(glass,{family,x:0,y,eyeX,color:0xfff0a8});
  // The fallback box and chase sphere have rear surfaces too. Restrict
  // the shared mask to the front, and support an entirely unlit wreck.
  const compile=glass.onBeforeCompile;
  glass.customProgramCacheKey=()=>'boss-face-1';
  glass.onBeforeCompile=shader=>{
    compile(shader);
    shader.vertexShader='varying float lensZ;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n lensZ=position.z;');
    shader.fragmentShader='varying float lensZ;\n'+shader.fragmentShader.replace(
      'outgoingLight=mix(outgoingLight,faceColor,faceLit);',
      'if(lensZ>0. && faceOpen>=0.) outgoingLight=mix(outgoingLight,faceColor,faceLit);');
  };
  return u;
}
