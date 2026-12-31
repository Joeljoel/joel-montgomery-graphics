import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1616.0-dev';
export const powerLocator=(root,id)=>root?.children.find(o=>o.userData.power_locator===id);
let model=null,starting=false;
const awaiting=[];
function install(run){if(model)run(model);else{
  awaiting.push(run);
  if(!starting){
    starting=true;
    parkAsset('PowerHardware',art=>{
      const byName=Object.fromEntries(art.children.map(o=>[o.name,o]));
      for(const key of ['CellPark','CellWorks','DockPark','DockParkSolo','DockWorks','SocketPark','SocketWorks','Plug'])if(!byName[key])throw Error('Power hardware incomplete: '+key);
      for(const key of ['DockPark','DockParkSolo','DockWorks'])for(const n of ['DockRed','DockGreen','Seat'])if(!powerLocator(byName[key],n))throw Error('Missing '+n);
      if(!powerLocator(byName.Plug,'Tail'))throw Error('Missing plug tail');
      model=byName;
      for(const fn of awaiting.splice(0))fn(model);
    },'0.1235.0-dev');
  }
}}
export function loadPowerHardware(style,solo,ready){
  install(art=>{
    const clone=n=>{
      const root=art[n].clone(true);
      // Only the authored kit root is posed by supplyView. Locators and
      // rigid child mesh transforms remain fixed; lights change visibility
      // and draw ranges, not their local matrices.
      root.traverse(o=>{
        if(o.isMesh){o.castShadow=true;o.receiveShadow=true}
        if(o!==root){o.updateMatrix();o.matrixAutoUpdate=false}
      });
      return root;
    };
    const kit={
      dock:clone('Dock'+style+(solo?'Solo':'')),cell:clone('Cell'+style),
      plug:solo?null:clone('Plug'),socket:solo?null:clone('Socket'+style)
    };
    ready(kit);
  });
}
export const powerSeatTilt=-.735;

// The three docks share this authored four-lens X row. Keep GPU position/material
// buffers shared; only the per-dock draw ranges vary, so no GLB edit or extra lamps.
const lampOrder=new WeakMap();
function orderedLenses(group){
  const part=group?.children.length===1?group.children[0]:null;
  const geo=part?.geometry,p=geo?.getAttribute('position'),idx=geo?.index;
  if(!part?.isMesh||!p||!idx||idx.count!==2304)return null;
  let row=lampOrder.get(geo);
  if(!row){
    const buckets=[[],[],[],[]],centres=[-.447,-.149,.149,.447];
    for(let i=0;i<idx.count;i+=3){
      const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);
      const x=(p.getX(a)+p.getX(b)+p.getX(c))/3;
      const k=x<-.298?0:x<0?1:x<.298?2:3;
      if([a,b,c].some(j=>Math.abs(p.getX(j)-centres[k])>.081))return null;
      buckets[k].push(a,b,c);
    }
    if(buckets.some(list=>list.length!==576))return null;
    const ordered=new T.BufferAttribute(new idx.array.constructor(buckets.flat()),1);
    lampOrder.set(geo,row=ordered);
  }
  const lensGeo=new T.BufferGeometry();
  for(const [name,attr] of Object.entries(geo.attributes))lensGeo.setAttribute(name,attr);
  lensGeo.setIndex(row);
  lensGeo.boundingBox=geo.boundingBox;
  lensGeo.boundingSphere=geo.boundingSphere;
  part.geometry=lensGeo;
  return lensGeo;
}
export function dockIndicators(red,green){
  const r=orderedLenses(red),g=orderedLenses(green);
  let prev=-1;
  return n=>{
    if(n===prev)return;
    prev=n;
    if(!r||!g){red.visible=n===0;green.visible=n>0;return}
    r.setDrawRange(576*n,576*(4-n));g.setDrawRange(0,576*n);
    red.visible=n<4;green.visible=n>0;
  };
}
