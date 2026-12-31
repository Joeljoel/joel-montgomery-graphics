import * as T from './vendor/three.module.min.js';
import {uploadGuestPrefix} from './guest-upload.js?v=0.788.0-dev';
import {worksOccludedRender} from './works-occlusion.js?v=0.1622.0-dev';

// Supersets of the eye regions in worksOccludedRender (v0.1494). Keep
// individual meshes throughout, even if an angle, height or lens test
// later disables a wall. The independent race hook only filters streams.
function mayOcclude(eye,walls,arena,pond,tutorial,pressure){
  if(tutorial)return true; // No tutorial walls registered in the current mill.
  const {x,z}=eye;
  if(walls?.length){
    // Include the maximum 17 m west approach to the pump gallery.
    if(!(x<walls[0].x0-17||x>walls[0].x1||z<walls[0].z||z>walls[1]?.z))return true;
  }
  return inside(eye,arena?.bounds)||inside(eye,pond)||inside(eye,pressure);
}
function inside({x,z},b){
  return b&&!(x<b.x0||x>b.x1||z<b.z0||z>b.z1);
}

// The original meshes still own animation, pickup visibility and every
// shadow draw. Only combine the open-view colour list, using the same
// brass geometry, material and instancing variant as Boss coins.
export function parkCoinPass(scene,coin,coins){
  if(coins.length<2)return worksOccludedRender;
  const batch=new T.InstancedMesh(coin.geometry,coin.material,coins.length);
  batch.name='Splash Heights brass pickups';
  batch.visible=batch.castShadow=batch.frustumCulled=false;
  batch.receiveShadow=coin.receiveShadow;
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(batch);

  const frustum=new T.Frustum(),matrix=new T.Matrix4(),identity=new T.Matrix4(),hidden=[];
  let before,depth;
  function restore(){
    for(let i=0;i<hidden.length;i++)hidden[i].visible=true;
    hidden.length=0;
    batch.visible=false;
  }
  function project(renderer,world,camera,target){
    before.call(this,renderer,world,camera,target);
    // This pass relies on both the batch and the originals being direct
    // children of the untransformed gameplay scene.
    if(!scene.matrixWorld.equals(identity)||batch.parent!==scene)return;
    // r160 has updated the world matrices. Use the final lens, including
    // any oblique near plane installed by the preceding scene callback.
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    // Subtract the batch origin in double precision before the Float32
    // instance upload, so a close pickup keeps its camera-relative detail.
    const origin=batch.position;
    let count=0,first;
    for(let i=0;i<coins.length;i++){
      const m=coins[i];
      if(!m.visible||m.parent!==scene||m.layers.mask!==batch.layers.mask||
         m.geometry!==batch.geometry||m.material!==batch.material||!m.frustumCulled||
         m.receiveShadow!==batch.receiveShadow||m.renderOrder!==batch.renderOrder)continue;
      // Don't make Three test rejected coins a second time.
      hidden.push(m);
      m.visible=false;
      if(!frustum.intersectsObject(m))continue;
      if(!count)first=m;
      const e=matrix.copy(m.matrixWorld).elements;
      e[12]-=origin.x;e[13]-=origin.y;e[14]-=origin.z;
      batch.setMatrixAt(count++,matrix);
    }
    if(count<2){
      if(first)first.visible=true;
      return;
    }
    batch.count=count;
    batch.computeBoundingSphere();
    uploadGuestPrefix(batch.instanceMatrix,batch.count);
    batch.visible=true;
  }
  function shadows(lights,world,camera){
    // Three builds the colour list first. Restore before the first sun
    // query, including off-screen casters and any cached shadow filters.
    restore();
    return depth.call(this,lights,world,camera);
  }
  return (renderer,world,camera,walls,arena,pond,tutorial,pressure)=>{
    if(world!==scene||mayOcclude(camera.position,walls,arena,pond,tutorial,pressure)||
       !renderer.capabilities.isWebGL2||renderer.xr.isPresenting||scene.overrideMaterial||
       !batch.layers.test(camera.layers)||batch.material.transparent||
       camera.parent||camera.isArrayCamera||!camera.isPerspectiveCamera||renderer.getRenderTarget())
      return worksOccludedRender(renderer,world,camera,walls,arena,pond,tutorial,pressure);
    batch.position.copy(camera.position);
    const shadow=renderer.shadowMap;
    before=scene.onBeforeRender;depth=shadow.render;
    scene.onBeforeRender=project;shadow.render=shadows;
    try{return worksOccludedRender(renderer,world,camera,walls,arena,pond,tutorial,pressure)}
    finally{
      scene.onBeforeRender=before;shadow.render=depth;
      before=depth=null;
      restore();
    }
  };
}
