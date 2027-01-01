import * as T from './vendor/three.module.min.js';
import {stationaryRoot} from './stationary-root.js?v=0.1061.0-dev';
import {parkAsset} from './park-assets.js?v=0.1731.0-dev';
import {fitCourtJuiceSteps} from './court-juice.js';
import {fitCourtPlantersSteps} from './court-planters.js';
import {fitCourtScoopsSteps} from './court-scoops.js';

export const palmFoodVendors={
  PalmTerrace:[-88.85,-35.50,Math.PI/2],
  Burgers:[-80.00,-56.50,0],
  Treats:[-68.70,-56.50,0],
  Drinks:[-57.40,-56.50,0],
};

// Parent is court-local: greybox live group already supplies the origin.
// Shared transform and flags retain original CourtFronts behavior.
function locate(root){
  const items=Object.entries(palmFoodVendors).map(([name,v])=>[root.getObjectByName(name),v]);
  if(items.some(([n])=>!n))return false;
  for(const [item,[x,z,yaw]] of items){item.position.set(x,0,z);item.rotation.y=yaw}
  return true;
}
function finishRoot(root,y){
  root.position.y=y;
  root.traverse(m=>{
    if(!m.isMesh)return;
    const translucent=!!m.material?.transparent;
    m.castShadow=!translucent&&!/^Warm /.test(m.name);
    m.receiveShadow=!translucent;
    if(translucent){m.material.depthWrite=false;m.material.forceSinglePass=true}
  });
  stationaryRoot(root);
}
// Only CourtDetails is sliced. No partially refitted mesh is exposed to a
// renderer: root stays detached until all original operations have completed.
export function* prepareCourtDetailsSteps(root,parent,y,onReady){
  if(!locate(root))return;
  yield* fitCourtJuiceSteps(root);
  finishRoot(root,y);
  yield;
  yield* fitCourtPlantersSteps(root,false);
  yield* fitCourtScoopsSteps(root);
  yield* fitLampsSteps(root);
  parent.add(root);
  onReady?.(root);
}
export function palmTerraceVendors(parent,y,onReady,name,rev){
  if(name==='CourtDetails')return parkAsset(name,async(root,slice)=>{
    for(const _ of prepareCourtDetailsSteps(root,parent,y,onReady))if(slice.needed())await slice();
  },rev,{slicedInstall:true});
  return parkAsset(name,root=>{
    if(!locate(root))return;
    finishRoot(root,y);parent.add(root);
    onReady?.(root);
  },rev);
}

// CourtDetails, after juice, planters and scoops. The three sets of
// glowing panes were exported together in Treats coordinates.
function* fitLampsSteps(root){
  const jobs=[
    ['Burgers_millwork',17340,1332,5820,6228],
    ['Treats_millwork',27711,1332,2496,3144],
    ['Drinks_millwork',45327,3060,10224,10812],
    ['Warm_lanterns002',720]
  ].map(([name,count,roof,bars,base])=>{
    const g=root.getObjectByName(name)?.geometry;
    const runs=roof?[[180,216],[672,216],[roof,168],[bars,288],[base,336]]:[[0,720]];
    return {g,count,runs,glass:!roof};
  });

  // Match the indexed positions of every part before changing any batch.
  for(const {g,count,runs,glass} of jobs){
    const bands=g?.userData.detailBands;
    if(g?.index?.count!==count||g.groups.length||bands?.length!==9||bands[8]!==count||
      Boolean(g.attributes.parkMR)===glass||
      Object.entries(g.attributes).some(([key,a])=>glass&&key==='color'?
        !(a.array instanceof Uint8Array&&a.normalized):!(a.array instanceof Float32Array)||a.normalized)||
      g.attributes.position.count>64000||runs.some(([i,n])=>bands.find(v=>v>i)<i+n))return;
    const p=g.attributes.position.array,bits=new Uint32Array(p.buffer,p.byteOffset,p.length);
    let h=2166136261;
    for(const [start,n] of runs)for(let i=start;i<start+n;i++){
      const j=g.index.array[i]*3;
      for(let k=j;k<j+3;k++)h=Math.imul(h^bits[k],16777619);
    }
    if((h>>>0)!==(glass?0x56269fd5:0xf41ec9a9))return;
    yield; // Detach-safe deterministic work boundary.
  }
  for(const job of jobs){yield* refitSteps(job);yield}
}

function* refitSteps({g,runs,glass}){
  const position=[],normal=[],color=[],parkMR=[],tri=[],ink=new T.Color();
  const old=g.index.array,first=g.attributes.position.count;
  const brass=[0xf6b95d,.45,.29],edge=[0xffda89,.39,.25],bronze=[0x633426,.27,.39],
    copper=[0xb56334,.32,.34],shade=[0x42252a,.18,.48],opal=[0xffffff,0,.6];
  function vertex(x,y,z,[hex,m,r],nx,ny,nz){
    position.push(x,y,z);
    normal.push(nx,ny,nz);
    ink.setHex(hex).toArray(color,color.length);
    parkMR.push(m,r);
    return position.length/3-1;
  }
  function stitch(a,b){
    const n=Math.max(a.length,b.length);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      if(a.length>1)tri.push(a[i],a[j],b[i]??b[0]);
      if(b.length>1)tri.push(a[j]??a[0],b[j],b[i]);
    }
  }
  // Bisect profile tangents so large caps cannot flatten the rolled edges.
  function turn(x,z,n,profile,openBottom=false,openTop=false){
    let prev;
    const slope=(a,b)=>Math.atan2(a[1]-b[1],b[0]-a[0]);
    for(const [i,p] of profile.entries()){
      const [y,r,finish]=p;
      if(!r&&(i?openTop:openBottom))continue; // End buried inside its fitting.
      const angle=r?(slope(profile[i-1],p)+slope(p,profile[i+1]))/2:Math.PI*(i ? .5 : -.5);
      const h=Math.cos(angle);
      const row=[];
      for(let j=0;j<(r?n:1);j++){
        const a=2*Math.PI*j/n;
        row.push(vertex(x+r*Math.sin(a),y,z+r*Math.cos(a),finish,h*Math.sin(a),Math.sin(angle),h*Math.cos(a)));
      }
      if(prev)stitch(prev,row);
      prev=row;
    }
  }
  // Four flared ribs with a narrow polished arris and swept shoulders.
  function cage(x,z){
    for(let i=0;i<4;i++){
      const a=(i+.5)*Math.PI/2,s=Math.sin(a),c=Math.cos(a);
      const at=(r,w,y,f,nx,nz)=>vertex(x+r*s+w*c,y,z+r*c-w*s,f,nx,0,nz);
      let prev;
      for(const [y,w] of [[1.956,.064],[2.004,.018],[2.329,.018],[2.408,.086]]){
        const row=[at(.202,0,y,brass,s,c),at(.184,w,y,bronze,c,-s),
          at(.172,0,y,shade,-s,-c),at(.184,-w,y,bronze,-c,s)];
        if(prev)stitch(prev,row);
        prev=row;
      }
    }
  }

  const index=[],ends=[];
  let cursor=0,previous=0;
  for(const end of g.userData.detailBands){
    while(runs[cursor]?.[0]<end){
      const [start,n]=runs[cursor];
      index.push(...old.subarray(previous,start));
      previous=start+n;
      for(const side of [-1,1]){
        const x=side*2.639,z=2.532;
        if(glass){
          for(const offset of [-11.3,0,11.3]){
            turn(x+offset,z,12,[
              [1.95,0,opal],[1.96,.144,opal],[2.04,.166,opal],
              [2.33,.166,opal],[2.41,.144,opal],[2.411,0,opal]
            ],true,true);
            turn(side*1.34+offset,1.442,14,[
              [2.351,0,opal],[2.358,.126,opal],[2.384,.183,opal],
              [2.44,.207,opal],[2.451,0,opal]
            ],false,true);
          }
        }else if(cursor===0){
          // Rolled lip and recessed reflector. Keep the first distance band.
          turn(side*1.34,1.442,14,[
            [2.449,0,shade],[2.421,.284,edge],[2.426,.309,brass],
            [2.441,.318,edge],[2.454,.303,brass],[2.455,0,shade]
          ]);
        }else if(cursor===1){
          turn(side*1.34,1.442,14,[
            [2.45,0,shade],[2.45,.297,bronze],[2.472,.287,copper],
            [2.505,.218,copper],[2.601,.155,copper],[2.632,.124,bronze],
            [2.644,.077,brass],[2.683,.073,brass],[2.693,0,shade]
          ],true);
        }else if(cursor===2){
          turn(x,z,12,[
            [2.387,0,shade],[2.388,.206,bronze],[2.421,.216,bronze],
            [2.432,.253,brass],[2.449,.26,edge],[2.47,.197,copper],
            [2.534,.083,copper],[2.556,.054,brass],[2.556,0,bronze]
          ]);
        }else if(cursor===3)cage(x,z);
        else turn(x,z,12,[
          [1.91,0,shade],[1.94,.203,bronze],
          [1.957,.213,edge],[1.969,.208,brass],[1.979,.176,bronze],[1.979,0,shade]
        ]);
      }
      for(const i of tri)index.push(first+i);
      tri.length=0;
      cursor++;
    }
    index.push(...old.subarray(previous,end));
    previous=end;
    ends.push(index.length);
    yield; // Detach-safe deterministic work boundary.
  }
  const extra={position,color,parkMR,normal};
  for(const [key,a] of Object.entries(g.attributes)){
    // Zero coverage on new vertices for the existing waffle shader.
    const data=new a.array.constructor(a.array.length+position.length/3*a.itemSize);
    data.set(a.array);
    if(a.normalized)data.fill(255,a.array.length); // Warm glass uses packed white.
    else if(extra[key])data.set(extra[key],a.array.length);
    g.setAttribute(key,new T.BufferAttribute(data,a.itemSize,a.normalized));
    yield; // Detach-safe deterministic work boundary.
  }
  g.setIndex(new T.BufferAttribute(new Uint16Array(index),1));
  g.userData.detailBands=ends;
}
