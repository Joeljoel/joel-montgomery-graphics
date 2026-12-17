import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';

// Keep original columns until the kit has loaded and we have measured
// the underside of the real slide. In particular the bowl is not level.
export function dressSummit(live,frame,candidates,d){
  parkAsset('SummitKit',asset=>{
    const nodes=Object.fromEntries(asset.children.map(n=>[n.name,n]));
    const {Ledge,Cascades,Column,Socket,Pivot,Saddle,Plinth}=nodes;
    if(![Ledge,Cascades,Column,Socket,Pivot,Saddle,Plinth].every(o=>o?.isMesh))return;
    const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
    const steel=new T.MeshStandardMaterial({vertexColors:true,roughness:.49,metalness:.38});
    for(const mesh of [Ledge,Cascades]){
      mesh.material=stone;stone.side=T.DoubleSide;mesh.receiveShadow=true;mesh.castShadow=false;
      live.add(mesh);
    }
    const root=frame.parent;
    root.updateWorldMatrix(true,true);
    const bowl=frame.getObjectByName('Summit bowl'),targets=[];
    root.traverse(o=>{
      if(!o.isMesh||o.isInstancedMesh)return;
      if(o.geometry.type==='BufferGeometry'&&(o.material.color?.getHex()===0x174078||o.parent===frame&&o.material.vertexColors))targets.push(o);
    });
    bowl.traverse(o=>{if(o.isMesh)targets.push(o)});
    const ray=new T.Raycaster(),up=new T.Vector3(0,1,0);
    ray.far=1.65;
    const placements=[];
    for(const c of candidates){
      const {y,foot,face}=c;
      let {x,z}=c;
      // Pull only the outboard dish post off the curb onto the same slab.
      const radius=Math.hypot(x-d.origin,z-8);
      if(c.dish&&radius>47.4&&radius<48){
        x=d.origin+(x-d.origin)*47.03/radius;z=8+(z-8)*47.03/radius;
      }
      if(foot!==8||Math.hypot(x-d.origin,z-8)>47.414)continue;
      if(Array.from({length:16},(_,i)=>i*Math.PI/8).some(a=>d.wave.contains(x+.58*Math.cos(a),z+.58*Math.sin(a))))continue;
      const start=frame.localToWorld(new T.Vector3(x,y-1,z));
      ray.set(start,up);
      const hit=ray.intersectObjects(targets,false)[0];
      if(!hit||Math.abs(hit.distance-1)>.65)continue;
      const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      if(normal.y<0)normal.negate();
      if(normal.y<.74)continue;
      const forward=new T.Vector3(Math.sin(face),0,Math.cos(face)).projectOnPlane(normal).normalize();
      const basis=new T.Matrix4().makeBasis(new T.Vector3().crossVectors(normal,forward),normal,forward);
      const h=frame.worldToLocal(hit.point).y;
      const pivot=h-.327/normal.y;
      placements.push({
        Plinth:new T.Matrix4().makeTranslation(x,foot,z),
        Socket:new T.Matrix4().makeTranslation(x,foot,z),
        Column:new T.Matrix4().makeScale(1,pivot-foot-.34,1).setPosition(x,foot+.34,z),
        Pivot:new T.Matrix4().makeTranslation(x,pivot,z),
        Saddle:basis.setPosition(x,h+.023,z)
      });
      c.retire();
    }
    if(!placements.length)return;
    for(const n of [Column,Socket,Pivot,Saddle,Plinth]){
      const batch=new T.InstancedMesh(n.geometry,n===Plinth?stone:steel,placements.length);
      batch.name='Summit '+n.name;
      placements.forEach((p,i)=>batch.setMatrixAt(i,p[n.name]));
      batch.receiveShadow=true;frame.add(batch);
    }
  },'0.285.0-dev');
}
