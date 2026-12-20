import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';

// Collect the exact seeded root sites as the cliff is built. Render the old
// planting until all seven modules are ready; keep the original rock buffers,
// including relief cuts, normals, stone mask, transforms and draw ownership.
export function cliffGarden(root){
  const cells=new Map(), batches=[], ranges=[], matrix=new T.Object3D();
  let kit,arch;
  function add(region,name,p,angle,w,h,d){
    if(!cells.has(region))cells.set(region,[]);
    matrix.position.copy(p);matrix.rotation.y=angle;
    matrix.scale.set(w,h,d);matrix.updateMatrix();
    cells.get(region).push([name,matrix.matrix.clone()]);
  }
  function bed(p,r,bloom,region='Spurs',a=p.x*.57+p.z*1.72){
    // The small spur just below the covered teal elbow has less headroom
    // than the other shelves. Root its rosettes on the back of the ledge.
    if(region==='Spurs'&&p.x> -86&&p.x< -83&&p.y>12){
      p=p.clone();p.z-=.24;p.y-=.09;r*=.69;
    }
    const z=Math.sin(p.x*7.74+p.z*4.25);
    const key=bloom?'Bloom':z>.48?'Brake':'Clump';
    add(region,key,p,a,r*(.89+.13*z),r*(.94-.16*z),r*.85);
  }
  function bank(p,normal,r,depth,bloom,h,ledge){
    const region=p.x> -100?'Court':p.y<13?'Lower':'Upper';
    const q=Math.sin(p.x*2.51+p.z*3.2);
    const nook=p.x> -89&&p.x< -82&&p.z> -13;
    const size=Math.min(r*(ledge?1.04:.91),nook ? .54:1.38);
    bed(p,size,bloom,region,normal+.63*q);
    if(h>0){
      const sign=p.z< -12&&p.z> -14&&p.x> -129&&p.x< -121;
      const drop=Math.min(h*(.74+.22*q),p.y-8.45,nook ? .66:sign?1.63:3.65);
      const long=drop>1.68;
      if(drop>.36)add(region,long?'Trail1':'Trail0',p,normal,
        Math.min(size*1.05,1.22),drop/(long?1.7:1.13),Math.min(nook ? .48:1.64,depth+.39));
    }
  }
  function hide(start,end){ranges.push([start/3,end/3])}
  // The nook is cut after authoring, including any triangles that span a
  // step in the relief profile. Record the corresponding new vertex ranges.
  function cut(from){
    const edges=new Map();
    for(const pair of ranges)for(let i=0;i<2;i++)if(pair[i]>=from/3)edges.set(pair[i],n=>pair[i]=n);
    return (before,after)=>edges.get(before/3)?.(after/3);
  }
  function finish(mesh){
    if(ranges.length)batches.push([mesh.geometry,ranges.splice(0)]);
  }
  function build(name,sites){
    const parts=sites.map(([key,pose])=>kit.getObjectByName(key).geometry.clone().applyMatrix4(pose));
    const geo=mergeGeometries(parts);
    if(!geo)throw Error('Incompatible cliff foliage');
    geo.computeBoundingSphere();
    const m=new T.Mesh(geo,kit.getObjectByName(sites[0][0]).material);
    m.receiveShadow=true;m.name='Crest541 '+name;
    m.userData.plantCount=sites.length;
    return m;
  }
  function pots(){
    if(!kit||!arch)return;
    const leaves=[];
    arch.traverse(m=>{
      if(m.isMesh&&['Garden leaf pigment','Ginger flower pigment'].includes(m.material.name))leaves.push(m);
    });
    if(leaves.length!==2)return;
    // Authored gate-local pot centres. Both inherit the gateway span and
    // orientation; hinges, soil, ceramic rims and lanterns remain original.
    const sites=[-1,1].map((side,i)=>['Vase'+i,new T.Matrix4().makeTranslation(side*5.16,.565,1.48)]);
    const pair=build('Gateway',sites);
    arch.add(pair);
    for(const m of leaves){m.removeFromParent();m.geometry.dispose()}
  }
  function install(){
    parkAsset('CliffGarden',model=>{
      for(const name of ['Clump','Brake','Bloom','Trail0','Trail1','Vase0','Vase1']){
        const m=model.getObjectByName(name);
        if(!m?.isMesh||!m.geometry.index||!m.geometry.attributes.color||!m.material.map)return;
      }
      kit=model;
      const foliage=Array.from(cells,([name,sites])=>build(name,sites));
      const indices=batches.map(([g,skip])=>{
        const ids=[];
        let start=0;
        for(const [a,b] of skip){
          if(a<start||a%3||b%3||b>g.attributes.position.count)throw Error('Invalid cliff planting interval');
          for(let i=start;i<a;i++)ids.push(i);
          start=b;
        }
        for(let i=start;i<g.attributes.position.count;i++)ids.push(i);
        return ids;
      });
      batches.forEach(([g],i)=>g.setIndex(indices[i]));
      root.add(...foliage);
      cells.clear();batches.length=0;
      pots();
    },'0.541.0-dev');
    return model=>{arch=model;pots()};
  }
  return {bank,bed,hide,cut,finish,install};
}
