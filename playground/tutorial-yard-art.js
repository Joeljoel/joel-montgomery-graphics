import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1597.0-dev';
import {tightStaticFrustum} from './works-occlusion.js?v=0.1494.0-dev';
import {retainYard} from './tutorial-mill-view.js?mill=2&v=0.1597.0-dev';

// Covers the retained bowl, trimmed apron and their procedural equivalents.
export function tutorialYardArt(origin,install){
  const bounds=new T.Box3(new T.Vector3(origin-32,-10,89),new T.Vector3(origin+32,32,142));
  const frustum=new T.Frustum(),projection=new T.Matrix4();
  let requested=false,pending=null,finished=false,wasInView=false;
  function prepare(){
    if(requested)return;
    requested=true;
    parkAsset('TutorialEntry',asset=>{
      if(!retainYard(asset))return;
      asset.traverse(m=>{
        if(m.isMesh&&((m.name==='TutorialBatch_0_2'&&m.geometry.index?.count===30852)||
          (m.name==='TutorialBatch_0_1'&&m.geometry.index?.count===18240)))tightStaticFrustum(m);
      });
      pending=asset;
    },'tutorial-bowl-02').then(()=>{finished=!pending});
  }
  function present(camera,player){
    if(finished)return;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const inView=frustum.intersectsBox(bounds);
    if(inView||bounds.distanceToPoint(camera.position)<55||bounds.distanceToPoint(player)<55)prepare();
    // Install before a first look or while the bowl is out of shot. If a
    // slow decode misses first exposure, keep the complete procedural view
    // until the next cut or look away, even in Photo Flight.
    if(pending&&(!wasInView||!inView)){
      install(pending);pending=null;finished=true;
    }
    wasInView=inView;
  }
  return {prepare,present};
}
