import * as T from './vendor/three.module.min.js';
// Explicitly registered, fully installed scenery only: no movable joints,
// animated models or later children. Visibility/LOD/material changes still
// run normally. Parent motion and reattachment force the full exact update.
export function stationaryRoot(root){
  if(!root)return root;
  let unsafe=false;root.traverse(o=>{if(o.isSkinnedMesh||o.isBone)unsafe=true});
  if(unsafe)return root;
  root.traverse(o=>{if(o.matrixAutoUpdate)o.updateMatrix();o.matrixAutoUpdate=false});
  const prior=root.updateMatrixWorld,parentWorld=new T.Matrix4(),local=new T.Matrix4();
  let previousParent=null,ready=false;
  root.updateMatrixWorld=function(force){
    const parent=this.parent;
    if(ready&&parent===previousParent&&(!parent||parentWorld.equals(parent.matrixWorld))&&local.equals(this.matrix)&&!this.matrixWorldNeedsUpdate)return;
    prior.call(this,true);previousParent=parent;
    if(parent)parentWorld.copy(parent.matrixWorld);
    local.copy(this.matrix);ready=true;
  };
  return root;
}
