import * as T from './vendor/three.module.min.js';
import {finishShader} from './park-finishes.js';

const gardenMesh='Sun_terraces_•_cafe_furniture,_festoons_and_flowers';

// Index offsets in the pinned CourtFronts primitives. Each run is one
// rosette, with 11 blades in source order.
const leaves=[
  ['Burgers','Burgers_millwork',6896,10860,0x2d46d3ec,[9648,10236]],
  ['Treats','Treats_millwork',6872,10836,0x146274f4,[9732,10212]],
  ['Drinks','Drinks_millwork',6800,10716,0x7722b627,[9612,10236]],
  ['Garden_millwork',gardenMesh,13596,29724,0xdc25d1b7,[3900]],
];

// Only the corollas. The original flower centers enter independently in
// band 9, and the large pot beside Drinks has its corollas in band 5.
const blooms=[
  ['Burgers','Burgers_millwork',8024,16080,0xc6a1a0f8,[14184,14214,14244,14274,14304,14334]],
  ['Treats','Treats_millwork',8435,16731,0x11248b8c,[14835,14865,14895,14925,14955,14985]],
  ['Drinks','Drinks_millwork',13340,44067,0xd9d2ef9f,[34191,34221,34251,34281,34311,34341]],
  ['Garden_millwork',gardenMesh,8016,17220,0xbc5f215f,[7818,8148,8178,8208,8238,9018]],
];

const green=[0x3a7542,0x286245,0x5d8538,0x376b48,0x729347].map(c=>new T.Color(c));
const flower=[
  [0x8f2424,0xc44a36,0xe27754],
  [0x9b3426,0xd76135,0xe99356],
  [0xa65a26,0xde9a39,0xefbc60],
].map(colors=>colors.map(c=>new T.Color(c)));
const rigid=Symbol.for('joelbot.occlusionRigid');

function sourceStamp(g,juice){
  const {position,normal,color}=g.attributes;
  const arrays=[position.array,normal.array,color.array];
  // The earlier Drinks fit preserves the GLB vertex prefix and shifts
  // these six index runs to the start of its expanded eighth band.
  const source=juice?arrays.map(a=>a.subarray(0,7403*3)):arrays;
  source.push(juice?g.index.array.subarray(34191,34371):g.index.array);
  let hash=2166136261;
  for(const a of source){
    for(const byte of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))
      hash=Math.imul(hash^byte,16777619);
  }
  return hash>>>0;
}

function* replacePlantSurfaces(mesh,starts,isLeaf,large){
  const g=mesh.geometry,old=g.index.array,{position,color}=g.attributes;
  const ranges=[],vertices=[],colors=[],mr=[],triangles=[];
  const point=i=>new T.Vector3().fromBufferAttribute(position,old[i]);
  const ink=new T.Color();
  function vertex(v,c,rough){
    const i=vertices.length/3;
    vertices.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b);mr.push(0,rough);
    return i;
  }

  // Sheets share their center row with both sides. Single-vertex ends
  // keep the bases and tips closed without zero-area triangles.
  function sheet(rows){
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i];
      for(let j=0;j<2;j++){
        if(a.length>1)triangles.push(a[j],b[b.length>1?j:0],a[j+1]);
        if(b.length>1)triangles.push(a[a.length>1?j+1:0],b[j],b[j+1]);
      }
    }
  }
  function replace(first,count,build){
    const start=triangles.length;
    build();
    ranges.push({first,last:first+count,start,end:triangles.length});
  }
  function leaf(first,seed,bounds){
    const base=point(first+2),tip=point(first+(large?28:10));
    const spineOffsets=large?[1,5,11,17,23]:[1,5];
    const spine=new T.CatmullRomCurve3([base,...spineOffsets.map(i=>point(first+i)),tip],false,'catmullrom',.42);
    const across=point(first+(large?32:14)).sub(point(first));
    const width=across.length()/2,length=base.distanceTo(tip);
    across.normalize();
    const tint=green[(seed*3+Math.round(color.getY(old[first])*10))%green.length];
    const stations=large?[.16,.33,.51,.69,.84]:[.16,.36,.58,.79,.91];
    const rows=[[vertex(base,ink.copy(tint).multiplyScalar(.48),.73)]];
    for(const t of stations){
      const center=spine.getPoint(t),tangent=spine.getTangent(t);
      const side=across.clone().addScaledVector(tangent,-across.dot(tangent)).normalize();
      // Preserve the source winding. A raised center and curled margins
      // give the upper surface of the blades a continuous highlight.
      const up=tangent.clone().cross(side).normalize();
      const envelope=Math.sin(Math.PI*t)**.78*(1.14-.32*t);
      const sway=Math.sin(Math.PI*t)*length*((seed%5)-2)*.016;
      center.addScaledVector(side,sway);
      center.addScaledVector(up,Math.sin(Math.PI*t)*length*.045);
      const row=[];
      for(const s of [-1,0,1]){
        const curl=(s===0?.08:-.22+(.08*(seed%3))*s)*width*envelope;
        const v=center.clone().addScaledVector(side,s*width*envelope).addScaledVector(up,curl);
        v.clamp(bounds.min,bounds.max);
        const light=(.58+.48*Math.sin(t*1.77))*(s===0?1.09:.93+.035*s);
        row.push(vertex(v,ink.copy(tint).multiplyScalar(light),s===0?.57+.09*t:.68+.07*t));
      }
      rows.push(row);
    }
    rows.push([vertex(tip,ink.copy(tint).multiplyScalar(.86),.71)]);
    sheet(rows);
  }
  function blossom(first){
    const center=point(first);
    const k=old[first],red=color.getX(k),gold=color.getY(k)/red;
    const palette=flower[gold>.25?2:gold>.095?1:0];
    // Each source corolla uses five two-triangle kites in the local XY
    // plane. Use the same throat, petal axes, depth and radial extent.
    for(let i=0;i<5;i++){
      const start=first+i*6;
      const sourceTip=point(start+(large?2:4));
      const radius=Math.hypot(sourceTip.x-center.x,sourceTip.y-center.y);
      const x=(sourceTip.x-center.x)/radius,y=(sourceTip.y-center.y)/radius;
      const depth=point(start+1).z-center.z;
      const rows=[[vertex(center,palette[0],.79)]];
      for(const [t,width,rise] of [[.30,.155,.34],[.53,.30,.63],[.74,.33,.84],[.89,.245,.83]]){
        const row=[];
        for(const s of [-1,0,1]){
          const v=new T.Vector3(center.x+radius*(x*t-y*s*width),center.y+radius*(y*t+x*s*width),
            center.z+depth*(rise+(s===0?.12:0)));
          ink.copy(palette[0]).lerp(palette[1],Math.min(1,t*2.3))
            .lerp(palette[2],t*t*(s===0?.38:.85));
          row.push(vertex(v,ink,.76+.06*Math.abs(s)-.04*t));
        }
        rows.push(row);
      }
      sourceTip.z=center.z+depth*(.62+.06*(i%3));
      rows.push([vertex(sourceTip,palette[2],.81)]);
      sheet(rows);
    }
  }

  for(const first of starts){
    if(isLeaf){
      const count=large?60:24,bounds=new T.Box3();
      for(let i=first;i<first+11*count;i++)bounds.expandByPoint(point(i));
      for(let i=0;i<11;i++)
        replace(first+i*count,count,()=>leaf(first+i*count,first/6+i,bounds));
    }else{
      replace(first,30,()=>blossom(first));
    }
    yield; // Detach-safe deterministic work boundary.
  }
  const rebuilt=new T.BufferGeometry()
    .setAttribute('position',new T.Float32BufferAttribute(vertices,3)).setIndex(triangles);
  yield;
  rebuilt.computeVertexNormals();
  yield;
  const flags=g.userData.detailBands,ends=[],indices=[],offset=position.count;
  let cursor=0,previous=0;
  for(const boundary of flags??[old.length]){
    while(ranges[cursor]?.first<boundary){
      const {first,last,start,end}=ranges[cursor++];
      indices.push(...old.subarray(previous,first));
      for(let i=start;i<end;i++)indices.push(offset+triangles[i]);
      previous=last;
    }
    indices.push(...old.subarray(previous,boundary));
    previous=boundary;
    ends.push(indices.length);
    yield; // Detach-safe deterministic work boundary.
  }
  const extras={
    position:vertices,normal:rebuilt.attributes.normal.array,color:colors,parkMR:mr,
  };
  const attributes={...g.attributes};
  if(!attributes.parkMR){
    const base=new Float32Array(offset*2);
    const {metalness,roughness}=mesh.material;
    for(let i=0;i<offset;i++){base[2*i]=metalness;base[2*i+1]=roughness}
    attributes.parkMR=new T.BufferAttribute(base,2);
  }
  for(const [name,a] of Object.entries(attributes)){
    const data=new a.array.constructor(a.array.length+vertices.length/3*a.itemSize);
    data.set(a.array);
    if(extras[name])data.set(extras[name],a.array.length);
    g.setAttribute(name,new T.BufferAttribute(data,a.itemSize,a.normalized));
    yield; // Detach-safe deterministic work boundary.
  }
  g.setIndex(new T.BufferAttribute(new Uint16Array(indices),1));
  if(flags)g.userData.detailBands=ends;
}

export function fitCourtPlanters(root,isLeaf){for(const _ of fitCourtPlantersSteps(root,isLeaf)){} }
export function* fitCourtPlantersSteps(root,isLeaf){
  const shared=new Map();
  for(const [parent,name,vertices,indices,stamp,starts] of isLeaf?leaves:blooms){
    const mesh=root.getObjectByName(parent)?.getObjectByName(name);
    const g=mesh?.geometry,m=mesh?.material,hasMR=!!g?.attributes.parkMR;
    const isJuice=!isLeaf&&parent==='Drinks',large=parent==='Garden_millwork';
    if(!mesh?.isMesh||m.name!=='Painted timber • baked corner colours'||!m.isMeshStandardMaterial||
      g.groups.length||g.index?.count!==indices||!(g.index.array instanceof Uint16Array)||
      !['position','normal','color'].every(key=>{
        const a=g.getAttribute(key);
        return a?.count===vertices&&a.itemSize===3&&!a.normalized&&a.array instanceof Float32Array;
      })||hasMR!==isJuice||
      Object.keys(g.attributes).length!==3+Number(hasMR)+Number(!!g.attributes.oakCut)||
      (isLeaf?g.userData.detailBands!==undefined:
        g.userData.detailBands?.length!==9||g.userData.detailBands.at(-1)!==indices||
        !starts.every(first=>g.userData.detailBands.find(end=>end>first)>=first+30))||
      sourceStamp(g,isJuice)!==stamp)continue;
    yield;
    yield* replacePlantSurfaces(mesh,starts,isLeaf,large);
    yield;
    if(hasMR)continue;
    if(g.attributes.oakCut){
      // Court timber already owns this material. Keep its wood shader and
      // selector, including the original roughness on all untagged stock.
      const wood=m.onBeforeCompile;
      m.onBeforeCompile=function(shader,renderer){
        wood.call(this,shader,renderer);
        finishShader(shader);
      };
      m.onBeforeCompile[rigid]=true;
      m.customProgramCacheKey=()=>'court-oak-mr-1';
      m.needsUpdate=true;
    }else{
      // One variant for the affected primitives sharing the baked paint.
      // Other primitives keep their original material and shader.
      if(!shared.has(m)){
        const surface=m.clone();
        surface.onBeforeCompile=shader=>finishShader(shader);
        surface.onBeforeCompile[rigid]=true;
        surface.customProgramCacheKey=()=>'park-mr-1';
        shared.set(m,surface);
      }
      mesh.material=shared.get(m);
    }
  }
}
