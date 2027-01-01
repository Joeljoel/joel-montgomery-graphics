import * as T from './vendor/three.module.min.js';
import {finishShader} from './park-finishes.js';

// CourtDetails v1642, node 10, mesh 6. These are complete position-welded
// components in the source index stream. Each replacement enters at its
// original detail band, with the rest of that band's triangles in source order.
const sourceBands=[672,2748,4524,7008,8526,9621,12063,12435,14067];
const sourceStamp=0x7ae7d4ee;

export function fitCourtJuice(root){for(const _ of fitCourtJuiceSteps(root)){} }
export function* fitCourtJuiceSteps(root){
  const mesh=root.getObjectByName('Drinks')?.getObjectByName('Drinks_millwork');
  if(!mesh?.isMesh||mesh.userData.name!=='Drinks millwork'||mesh.position.lengthSq()||
     mesh.quaternion.x||mesh.quaternion.y||mesh.quaternion.z||mesh.quaternion.w!==1||
     mesh.scale.x!==1||mesh.scale.y!==1||mesh.scale.z!==1)return;
  const src=mesh.geometry,base=mesh.material,bands=src.userData.detailBands;
  const {position,normal,color}=src.attributes;
  const attributes=[position,normal,color];
  if(!base.isMeshStandardMaterial||base.name!=='Painted timber • baked corner colours'||
     src.groups.length||!Array.isArray(bands)||bands.length!==sourceBands.length||
     !sourceBands.every((end,i)=>bands[i]===end)||src.index?.count!==14067||
     !(src.index.array instanceof Uint16Array)||Object.keys(src.attributes).length!==3||
     !attributes.every(a=>a?.count===7403&&a.itemSize===3&&!a.normalized&&a.array instanceof Float32Array))return;
  let stamp=2166136261;
  for(const {array} of [...attributes,src.index]){
    for(const byte of new Uint8Array(array.buffer,array.byteOffset,array.byteLength))
      stamp=Math.imul(stamp^byte,16777619);
    yield; // Detach-safe deterministic work boundary.
  }
  if((stamp>>>0)!==sourceStamp)return;

  const vertices=[],colors=[],finishes=[],triangles=[],replacements=[];
  const tint=new T.Color();

  // Join closed rings without a split seam. Collapse zero-radius rings to a
  // single vertex so the rolled lips and caps have no degenerate triangles.
  function loft(sides,profile,point){
    let previous;
    for(const row of profile){
      const [height,radius,hex,roughness,metalness=0,offset=0]=row;
      const count=radius?sides:1,start=vertices.length/3;
      tint.setHex(hex);
      for(let j=0;j<count;j++){
        const a=j*2*Math.PI/sides;
        vertices.push(...point(height,radius,Math.sin(a),Math.cos(a),offset));
        colors.push(tint.r,tint.g,tint.b);
        finishes.push(metalness,roughness);
      }
      if(previous){
        for(let j=0;j<sides;j++){
          const k=(j+1)%sides;
          const a=previous.start+j%previous.count,b=previous.start+k%previous.count;
          const c=start+j%count,d=start+k%count;
          if(a!==b)triangles.push(a,b,c);
          if(c!==d)triangles.push(b,d,c);
        }
      }
      previous={start,count};
    }
  }
  function turned(x,z,sides,profile,sx=1,sz=1,power=1){
    const shape=v=>Math.sign(v)*Math.abs(v)**power;
    loft(sides,profile,(y,r,s,c,dx)=>[x+dx+sx*r*shape(s),y,z+sz*r*shape(c)]);
  }
  function replace(first,last,build){
    const start=triangles.length;
    build();
    replacements.push({first,last,start,end:triangles.length});
  }

  const petrol=0x214c58,gasket=0x20383e,steel=0xbbd1cf,ivory=0xf8e6ca;
  for(const [offset,x] of [[1332,-.013],[1416,-.625],[1500,.599]]){
    // Rounded enamel plinth with raised drip rim and recessed catch deck.
    replace(offset,offset+84,()=>turned(x,2.118,12,[
      [1.227,0,gasket,.66],[1.227,.237,gasket,.66],[1.234,.252,petrol,.43],
      [1.254,.267,petrol,.35],[1.312,.267,petrol,.34],[1.340,.259,petrol,.34],
      [1.354,.245,steel,.36,.52],[1.355,.229,steel,.36,.52],
      [1.338,.211,gasket,.55],[1.338,0,gasket,.55],
    ],1,.81,.56));
    yield; // Detach-safe deterministic work boundary.
  }

  const juice=[
    [-.625,0xd64535,0xf17b61,0xf6b397,1.751],
    [-.013,0xeaa21c,0xffc349,0xffdf95,1.786],
    [ .599,0x6eaa41,0xa3ce68,0xcde29d,1.729],
  ];
  for(const [i,[x,drink,meniscus,shoulder,fill]] of juice.entries()){
    const first=1752+i*108;
    // The upper shoulder and the curved liquid line share the reservoir skin.
    replace(first,first+108,()=>turned(x,2.08,20,[
      [1.348,0,gasket,.56],[1.348,.148,gasket,.56],[1.361,.176,petrol,.36],
      [1.381,.192,steel,.34,.48],[1.395,.202,drink,.29],
      [1.445,.218,drink,.24],[fill-.013,.218,drink,.23],
      [fill,.218,meniscus,.19],[fill+.015,.218,shoulder,.24],
      [1.826,.216,shoulder,.23],[1.863,.199,shoulder,.22],[1.883,.173,shoulder,.23],
      [1.883,0,shoulder,.23],
    ],.96,1));
    yield; // Detach-safe deterministic work boundary.
  }
  for(const [i,[x]] of juice.entries()){
    const first=2808+i*108;
    replace(first,first+108,()=>turned(x,2.08,16,[
      [1.879,.175,gasket,.47],[1.885,.207,gasket,.44],[1.895,.231,ivory,.29],
      [1.911,.232,ivory,.31],[1.930,.213,ivory,.32],[1.942,.177,ivory,.34],
      [1.944,.075,ivory,.34],[1.957,.053,petrol,.36],[1.960,0,petrol,.36],
    ],.99,1));
    yield; // Detach-safe deterministic work boundary.
  }

  for(const [i,x,ink] of [[0,1.24,0x078e9e],[1,1.534,0xce4734]]){
    const first=8766+i*156;
    replace(first,first+156,()=>turned(x,2.238,14,[
      [1.231,0,ink,.77],[1.231,.078,ink,.77],[1.245,.086,ink,.73],
      [1.376,.107,ink,.62],[1.380,.108,ivory,.62],[1.394,.110,ivory,.62],
      [1.398,.111,ink,.62],[1.470,.120,ink,.68],[1.483,.119,ivory,.57],
      [1.484,.107,ivory,.57],[1.473,.104,ivory,.6],[1.258,.073,ivory,.68],[1.258,0,ivory,.68],
    ]));
    const lid=9201+i*156;
    replace(lid,lid+156,()=>turned(x,2.238,14,[
      [1.469,.114,gasket,.56],[1.469,.120,ivory,.38],[1.476,.124,ivory,.38],
      [1.490,.122,ivory,.34],[1.499,.112,ivory,.35],[1.500,.095,ivory,.36],
      [1.511,.081,ivory,.39],[1.512,.023,ivory,.41],[1.505,.016,ivory,.42],
      [1.502,0,gasket,.66],
    ]));
    const straw=10863+i*48;
    replace(straw,straw+48,()=>turned(x,2.238,8,[
      [1.504,.012,0xe99665,.38],[1.574,.012,0xe99665,.36,0,.015],
      [1.597,.012,0xe99665,.39,0,.023],[1.674,.012,0xe99665,.36,0,.067],
      [1.674,.007,ivory,.43,0,.067],[1.659,.007,0x733b33,.57,0,.058],
      [1.656,0,0x733b33,.57,0,.056],
    ]));
    yield; // Detach-safe deterministic work boundary.
  }
  for(const [i,[x,drink]] of juice.entries()){
    const first=12327+i*36;
    replace(first,first+36,()=>{
      // Outlet bends through ninety degrees, then turns back up inside its mouth.
      loft(8,[
        [1.458,.027,gasket,.48,0,2.273],[1.458,.029,steel,.39,.54,2.297],
        [1.458,.018,steel,.33,.58,2.308],[1.458,.017,steel,.31,.58,2.330],
        [1.450,.017,steel,.31,.58,2.350],[1.433,.017,steel,.34,.58,2.361],
        [1.417,.016,steel,.39,.54,2.361],[1.417,.009,gasket,.46,0,2.361],
        [1.433,.009,gasket,.56,0,2.361],[1.442,0,gasket,.59,0,2.357],
      ],(y,r,s,c,z)=>{
        const bend=z<=2.330?0:z<=2.350?Math.PI/4:Math.PI/2;
        return [x+r*s,y-r*c*Math.cos(bend),z-r*c*Math.sin(bend)];
      });
      turned(x,2.327,12,[
        [1.462,.015,steel,.38,.5],[1.480,.014,steel,.36,.5],
        [1.486,.025,petrol,.37],[1.499,.033,petrol,.36],
        [1.518,.030,drink,.38],[1.523,.021,drink,.38],[1.523,0,drink,.38],
      ],.88,.69);
    });
    yield; // Detach-safe deterministic work boundary.
  }

  // Lower display shelves, left to right. Each row pins the source index
  // starts of the body, paper wrap and cap, which enter in separate bands.
  const bottles=[
    [4260,11199,12435,0xdfa136],[8250,11271,12579,0x4ab9bb],
    [6456,11415,12651,0xd34438],[7728,11487,12723,0x84b940],
    [8106,11559,12795,0xf88633],[7008,11631,12867,0x84b940],
    [7152,11703,12939,0xdfa136],[6036,11343,12507,0xdfa136],
  ];
  function bottlePart(first,count,profile){
    const bounds=new T.Box3(),point=new T.Vector3();
    for(let i=first;i<first+count;i++)
      bounds.expandByPoint(point.fromBufferAttribute(position,src.index.array[i]));
    const {min,max}=bounds,center=bounds.getCenter(point);
    const rx=(max.x-min.x)/2,rz=(max.z-min.z)/2;
    replace(first,first+count,()=>turned(center.x,center.z,16,profile(min.y,max.y),rx,rz));
  }
  const paper=0xffebbc,capInk=0x572f25;
  for(const [body,label,cap,ink] of bottles){
    bottlePart(body,144,(bottom,top)=>{
      const shoulder=top-(top-bottom)*.31;
      const rise=top-shoulder;
      return [
        [bottom,0,ink,.37],[bottom,.80,ink,.37],[bottom+.004,.90,ink,.32],
        [bottom+.011,.97,ink,.29],[bottom+.024,1,ink,.27],
        [bottom+.060,.975,ink,.26],[bottom+.074,.953,ink,.25],
        [shoulder,.946,ink,.25],[shoulder+rise*.17,.911,ink,.24],
        [shoulder+rise*.34,.792,ink,.23],[shoulder+rise*.51,.623,ink,.23],
        [shoulder+rise*.68,.481,ink,.24],[shoulder+rise*.82,.421,ink,.25],
        [top,.402,ink,.25],[top,0,ink,.29],
      ];
    });
    // The beveled edges tuck into the bottle and keep the wrap thin.
    bottlePart(label,72,(bottom,top)=>[
      [bottom,.88,paper,.83],[bottom+.002,1,paper,.82],
      [bottom+.006,.999,paper,.84],[top-.005,.970,paper,.84],
      [top-.001,.965,paper,.82],[top,.87,paper,.83],
    ]);
    // Recessed underside, tamper-ring groove and rounded molded crown.
    bottlePart(cap,72,(bottom,top)=>{
      const h=t=>bottom+(top-bottom)*t;
      return [
        [h(.10),0,capInk,.53],[bottom,.79,capInk,.53],[h(.06),.94,capInk,.48],
        [h(.14),1,capInk,.45],[h(.23),.917,capInk,.55],[h(.31),1,capInk,.43],
        [h(.81),1,capInk,.42],[h(.94),.94,capInk,.40],
        [top,.77,capInk,.41],[top,0,capInk,.43],
      ];
    });
    yield; // Detach-safe deterministic work boundary.
  }

  replacements.sort((a,b)=>a.first-b.first);
  const index=[],limits=[],old=src.index.array,offset=position.count;
  let cursor=0,sourceEnd=0;
  for(const boundary of sourceBands){
    while(replacements[cursor]?.first<boundary){
      const {first,last,start,end}=replacements[cursor];
      index.push(...old.subarray(sourceEnd,first));
      for(let i=start;i<end;i++)index.push(offset+triangles[i]);
      sourceEnd=last;
      cursor++;
    }
    index.push(...old.subarray(sourceEnd,boundary));
    sourceEnd=boundary;
    limits.push(index.length);
    yield; // Detach-safe deterministic work boundary.
  }
  const insert=new T.BufferGeometry()
    .setAttribute('position',new T.Float32BufferAttribute(vertices,3)).setIndex(triangles);
  yield;
  insert.computeVertexNormals();
  yield;
  const next=new T.BufferGeometry().setIndex(index);
  for(const [name,original,extra,stride] of [
    ['position',position.array,insert.attributes.position.array,3],
    ['normal',normal.array,insert.attributes.normal.array,3],
    ['color',color.array,colors,3],
  ]){
    const values=new Float32Array(original.length+extra.length);
    values.set(original);
    values.set(extra,original.length);
    next.setAttribute(name,new T.BufferAttribute(values,stride));
  }
  const mr=new Float32Array(offset*2+finishes.length);
  for(let i=0;i<offset;i++){mr[2*i]=base.metalness;mr[2*i+1]=base.roughness}
  mr.set(finishes,offset*2);
  next.setAttribute('parkMR',new T.BufferAttribute(mr,2));
  next.userData={...src.userData,detailBands:limits};
  next.boundingBox=src.boundingBox?.clone()??null;
  next.boundingSphere=src.boundingSphere?.clone()??null;
  const material=base.clone();
  material.onBeforeCompile=finishShader;
  material.customProgramCacheKey=()=>'park-mr-1';
  mesh.geometry=next;
  mesh.material=material;
}
