import * as T from './vendor/three.module.min.js';

// CourtDetails node 6 / mesh 3, after the v1645 planter pass. Each row
// lists the cone, lower swirl, shoulder and crown source index starts.
const portions=[
  [7452,6540,8148,11169,0xf4a7bc,0xffdfda],
  [7536,6636,8244,10977,0x9ad8b7,0xe4f5d4],
  [7620,6828,8052,11073,0xe7a96f,0xffe2aa],
  [7704,6732,8436,11265,0xd895c5,0xf8d4eb],
  [7788,6924,8340,10881,0x92c9df,0xe2f3f7],
];
const bands=[672,2292,3744,6252,8532,11361,14835,16359,17991];
const rigid=Symbol.for('joelbot.occlusionRigid');

function waffleFinish(shader){
  shader.vertexShader='attribute vec3 scoopsWaffle; varying vec3 vScoopsWaffle;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\n vScoopsWaffle=scoopsWaffle;');
  shader.fragmentShader=`
    varying vec3 vScoopsWaffle;
    float waffleRelief(vec2 uv, vec2 filterWidth) {
      vec2 ridge = pow(0.5 + 0.5 * cos(6.283185 * uv), vec2(5.0));
      ridge = mix(ridge, vec2(0.25), smoothstep(vec2(0.14), vec2(0.48), filterWidth));
      return max(ridge.x, ridge.y);
    }
  `+shader.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec2 waffleUV = vec2(vScoopsWaffle.x + vScoopsWaffle.y, vScoopsWaffle.x - vScoopsWaffle.y);
      vec2 waffleDx = dFdx(waffleUV), waffleDy = dFdy(waffleUV);
      vec2 waffleWidth = abs(waffleDx) + abs(waffleDy);
      float waffleMask = vScoopsWaffle.z;
      float waffleHeight = 0.0;
      if (waffleMask > 0.0) {
        waffleHeight = waffleRelief(waffleUV, waffleWidth);
        diffuseColor.rgb *= mix(1.0, 0.71 + 0.37 * waffleHeight, waffleMask);
      }
    `)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 waffleX = dFdx(-vViewPosition), waffleY = dFdy(-vViewPosition);
      if (waffleMask > 0.0) {
        vec2 slope = vec2(waffleRelief(waffleUV + waffleDx, waffleWidth),
                          waffleRelief(waffleUV + waffleDy, waffleWidth)) - waffleHeight;
        vec3 acrossX = cross(waffleY, normal), acrossY = cross(normal, waffleX);
        float determinant = dot(waffleX, acrossX);
        if (abs(determinant) > 1e-12) {
          normal = normalize(abs(determinant) * normal - sign(determinant) *
            (slope.x * acrossX + slope.y * acrossY) * (0.0021 * waffleMask));
        }
      }
    `);
}

export function fitCourtScoops(root){for(const _ of fitCourtScoopsSteps(root)){} }
export function* fitCourtScoopsSteps(root){
  const mesh=root.getObjectByName('Treats')?.getObjectByName('Treats_millwork');
  if(!mesh?.isMesh||mesh.userData.name!=='Treats millwork'||mesh.position.lengthSq()||
    mesh.quaternion.x||mesh.quaternion.y||mesh.quaternion.z||mesh.quaternion.w!==1||
    mesh.scale.x!==1||mesh.scale.y!==1||mesh.scale.z!==1)return;
  const g=mesh.geometry,base=mesh.material,limits=g.userData.detailBands;
  const {position,normal,color,parkMR}=g.attributes;
  if(!base?.isMeshStandardMaterial||base.name!=='Painted timber • baked corner colours'||
    base.customProgramCacheKey()!=='park-mr-1'||base.onBeforeCompile[rigid]!==true||
    g.groups.length||Object.keys(g.attributes).length!==4||limits?.length!==bands.length||
    !bands.every((end,i)=>limits[i]===end)||g.index?.count!==bands.at(-1)||
    !(g.index.array instanceof Uint16Array)||
    ![position,normal,color,parkMR].every((a,i)=>a?.count===8855&&a.itemSize===(i===3?2:3)&&
      !a.normalized&&a.array instanceof Float32Array))return;
  let stamp=2166136261;
  for(const {array} of [position,normal,color,parkMR,g.index]){
    for(const byte of new Uint8Array(array.buffer,array.byteOffset,array.byteLength))
      stamp=Math.imul(stamp^byte,16777619);
    yield; // Detach-safe deterministic work boundary.
  }
  if((stamp>>>0)!==0x10e712a0)return;

  const xyz=[],rgb=[],mr=[],waffle=[],triangles=[],parts=[],seams=[];
  const tint=new T.Color();
  function vertex(x,y,z,color,rough,u=0,v=0,relief=0){
    const index=xyz.length/3;
    xyz.push(x,y,z);rgb.push(color.r,color.g,color.b);mr.push(0,rough);waffle.push(u,v,relief);
    return index;
  }
  function bridge(lower,upper,sides){
    for(let j=0;j<sides;j++){
      const k=j+1,a=lower[j%lower.length],b=lower[k%lower.length],
        c=upper[j%upper.length],d=upper[k%upper.length];
      if(a!==b)triangles.push(a,b,c);
      if(c!==d)triangles.push(b,d,c);
    }
  }
  function replace(first,count,build){
    const start=triangles.length;
    build();
    parts.push({first,last:first+count,start,end:triangles.length});
  }
  function bounds(first,count){
    const box=new T.Box3(),p=new T.Vector3();
    for(let i=first;i<first+count;i++)box.expandByPoint(p.fromBufferAttribute(position,g.index.array[i]));
    return box;
  }

  const coneProfile=[
    [0,.22,0xbe793c,.86,0],[.22,.36,0xca8747,.89,1],
    [.55,.65,0xd49a55,.87,1],[.86,.94,0xd69a55,.83,1],
    [.954,1,0xe4ac69,.76,.22],[1,.95,0xe8b375,.75,0],
  ];
  // One continuous surface. A broad helical ridge winds into the soft tip.
  // The ring at .65 is the boundary between the two original detail bands.
  const creamProfile=[
    [0,0],[.028,.104],[.075,.132],[.13,.145],[.212,.142],
    [.295,.132],[.38,.121],[.47,.115],[.56,.102],[.65,.088],
    [.735,.076],[.81,.064],[.88,.051],[.933,.037],[.972,.021],[1,0],
  ];
  for(const [i,[cone,lower,shoulder,crown,flavor,highlight]] of portions.entries()){
    const shell=bounds(cone,84),baseCream=bounds(lower,96),topCream=bounds(crown,96);
    const center=shell.getCenter(new T.Vector3()),radius=shell.max.x-center.x;
    const rise=shell.max.y-shell.min.y;
    replace(cone,84,()=>{
      const sides=16;
      tint.setHex(coneProfile[0][2]);
      let row=[vertex(center.x,shell.min.y,center.z,tint,.86)];
      for(const [t,r,hex,rough,relief] of coneProfile){
        tint.setHex(hex);
        const next=[];
        for(let j=0;j<=sides;j++){
          const angle=(j%sides)*2*Math.PI/sides;
          next.push(vertex(center.x+radius*r*Math.sin(angle),shell.min.y+t*rise,
            center.z+radius*r*Math.cos(angle),tint,rough,j*8/sides,t*4.4,relief));
        }
        seams.push([next[0],next[sides]]);
        bridge(row,next,sides);row=next;
      }
      bridge(row,[vertex(center.x,shell.max.y,center.z,tint,.75)],sides);
    });

    const sides=20,flavorInk=new T.Color(flavor),creamInk=new T.Color(highlight);
    const height=topCream.max.y-baseCream.min.y,phase=i*.78;
    const rows=creamProfile.map(([t,r])=>{
      const row=[],y=baseCream.min.y+t*height;
      const curl=.036*t**3,turn=phase+t*4.5;
      for(let j=0;j<(r?sides:1);j++){
        const angle=j*2*Math.PI/sides,coil=2*Math.PI*2.05*t-angle+phase;
        const ridge=(.5+.5*Math.cos(coil))**1.4;
        const envelope=Math.sin(Math.PI*t)**.35;
        const rad=r*(1+envelope*(.30*(ridge-.50)+.037*Math.sin(2*angle+phase)));
        tint.copy(flavorInk).lerp(creamInk,.12+.55*t+.10*ridge);
        row.push(vertex(center.x+curl*Math.sin(turn)+rad*Math.sin(angle),y,
          center.z+curl*Math.cos(turn)+rad*Math.cos(angle),tint,.46+.09*t-.04*ridge));
      }
      return row;
    });
    replace(lower,96,()=>{
      for(let j=1;j<=4;j++)bridge(rows[j-1],rows[j],sides);
    });
    replace(shoulder,96,()=>{
      for(let j=5;j<=9;j++)bridge(rows[j-1],rows[j],sides);
      // Close the distant silhouette until its crown enters. Duplicate
      // this rim so the lid does not affect the continuous swirl normals.
      const lid=rows[9].map(source=>{
        tint.fromArray(rgb,source*3);
        return vertex(xyz[source*3],xyz[source*3+1],xyz[source*3+2],tint,.54);
      });
      const y=xyz[rows[9][0]*3+1];
      bridge(lid,[vertex(center.x,y+.015,center.z,tint,.54)],sides);
    });
    replace(crown,96,()=>{
      for(let j=10;j<rows.length;j++)bridge(rows[j-1],rows[j],sides);
    });
    yield; // Detach-safe deterministic work boundary.
  }

  const firstNew=position.count,old=g.index.array,index=[],ends=[];
  parts.sort((a,b)=>a.first-b.first);
  let cursor=0,previous=0;
  for(const boundary of bands){
    while(parts[cursor]?.first<boundary){
      const {first,last,start,end}=parts[cursor++];
      index.push(...old.subarray(previous,first));
      for(let j=start;j<end;j++)index.push(firstNew+triangles[j]);
      previous=last;
    }
    index.push(...old.subarray(previous,boundary));
    previous=boundary;
    ends.push(index.length);
    yield; // Detach-safe deterministic work boundary.
  }

  const insert=new T.BufferGeometry()
    .setAttribute('position',new T.Float32BufferAttribute(xyz,3)).setIndex(triangles);
  yield;
  insert.computeVertexNormals();
  yield;
  const normals=insert.attributes.normal,a=new T.Vector3(),b=new T.Vector3();
  for(const [first,last] of seams){
    a.fromBufferAttribute(normals,first).add(b.fromBufferAttribute(normals,last)).normalize();
    normals.setXYZ(first,a.x,a.y,a.z);normals.setXYZ(last,a.x,a.y,a.z);
    yield; // Detach-safe deterministic work boundary.
  }
  for(const [name,extra] of Object.entries({position:xyz,normal:normals.array,color:rgb,parkMR:mr})){
    const original=g.attributes[name],data=new Float32Array(original.array.length+extra.length);
    data.set(original.array);data.set(extra,original.array.length);
    g.setAttribute(name,new T.BufferAttribute(data,original.itemSize));
    yield; // Detach-safe deterministic work boundary.
  }
  const relief=new Float32Array(firstNew*3+waffle.length);
  relief.set(waffle,firstNew*3);
  g.setAttribute('scoopsWaffle',new T.BufferAttribute(relief,3));
  g.setIndex(new T.BufferAttribute(new Uint16Array(index),1));
  g.userData.detailBands=ends;

  const material=base.clone(),finish=base.onBeforeCompile;
  material.onBeforeCompile=function(shader,renderer){
    finish.call(this,shader,renderer);
    waffleFinish(shader);
  };
  material.onBeforeCompile[rigid]=true;
  material.customProgramCacheKey=()=>'court-scoops-waffle-1';
  mesh.material=material;
}
