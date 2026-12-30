// Palm River lower grove lawn. One matte cap over the grove bed and the four
// strips that continue it at the same height. The blades are drawn, not
// modelled: a small tile of tufts, plus one coarse map of where the lawn is
// lush, dry or bare. Collision beds, heights and outlines are untouched.
// The trail-level lawn behind the fence wears the same turf on its own map.
import * as T from './vendor/three.module.min.js';

const TILE=2.7;
const GROVE={x:-150,z:-21,w:42,d:38,px:8},LOWER={x:-164,z:5,w:120,d:52,px:4};

function randomizer(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}

// Combed, overlapping tufts seen from above, wrapped on all four sides.
// Red is blade height, green a hue for each blade, blue the crumbs in the soil.
function* bladeTile(){
  const n=512,canvas=document.createElement('canvas');canvas.width=canvas.height=n;
  const c=canvas.getContext('2d',{alpha:false}),rnd=randomizer(8053);
  c.fillStyle='rgb(52,120,0)';c.fillRect(0,0,n,n);
  function wrapped(x,y,r,draw){
    for(const ox of [-n,0,n])for(const oy of [-n,0,n]){
      const u=x+ox,v=y+oy;
      if(u>-r&&u<n+r&&v>-r&&v<n+r)draw(u,v);
    }
  }
  const tufts=720;
  for(let i=0;i<tufts;i++){
    if(i%16===0)yield;
    const x=rnd()*n,y=rnd()*n,level=i/tufts,turn=rnd()*6.283,hue=70+rnd()*110,count=5+Math.floor(rnd()*3);
    for(let k=0;k<count;k++){
      const a=turn+(k/(count-1)-.5)*2.1+(rnd()-.5)*.6,len=12+rnd()*17,wide=1.7+rnd()*1.3,bend=(rnd()-.5)*.8;
      const tone=62+level*72+rnd()*62,tint=Math.round(hue+(rnd()-.5)*60);
      const dx=Math.cos(a),dy=Math.sin(a),ex=Math.cos(a+bend)*len,ey=Math.sin(a+bend)*len;
      const mx=dx*len*.52,my=dy*len*.52;
      wrapped(x,y,len+4,(u,v)=>{
        // The shaded half first, then the half that faces the light.
        for(const side of [-1,1]){
          c.fillStyle='rgb('+Math.round(tone*(side<0?.74:1.16))+','+tint+',0)';
          c.beginPath();c.moveTo(u,v);
          c.quadraticCurveTo(u+mx-dy*side*wide*1.7,v+my+dx*side*wide*1.7,u+ex,v+ey);
          c.quadraticCurveTo(u+mx,v+my,u,v);c.fill();
        }
      });
    }
  }
  c.globalCompositeOperation='lighter';
  for(let i=0;i<900;i++){
    if(i%32===0)yield;
    const r=1.4+rnd()*rnd()*7,tone=Math.round(40+rnd()*100);
    wrapped(rnd()*n,rnd()*n,r,(u,v)=>{
      c.fillStyle='rgb(0,0,'+tone+')';
      c.beginPath();c.ellipse(u,v,r,r*.72,i,0,6.3);c.fill();
    });
  }
  const map=new T.CanvasTexture(canvas);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map;
}

// Beds follow the planting already standing here: [x,z, X,Z, radius].
const GROVE_BEDS=[
  [-118.3,-5.4,-118.3,-5.4,3.5],            // ringed palm beside the steps
  [-124.4,-11.2,-109,-11,1.9],              // foot of the north rock
  [-122.6,7.1,-112,7,1.15],[-110.5,8,-110.2,16,1.1], // path verge and fence
  [-150,-20.4,-130,-20.4,1.7],[-149.6,-21,-149.6,-6.5,1.5], // cliff toes
  [-150,17,-110,17,1],                      // south lip
  [-130,-21.1,-108,-21.1,.3],               // raft landing kerb
  [-121.5,-17.5,-121.5,-17.5,1.5],          // cable pillar, worn by the lead
  [-146.1,-6.2,-146.1,-6.2,1],[-133.7,-6,-133.2,-6,1.05],[-137.7,-8.4,-137.7,-8.4,.6]
];

// Red lush, green distance to bare soil, blue sun-dried, alpha the tile blend.
function* lawnField({x:X0,z:Z0,w:W,d:D,px:PX},beds,guestEdge){
  const w=W*PX,h=D*PX,data=new Uint8Array(w*h*4),rnd=randomizer(4117);
  const table=Float32Array.from({length:4096},rnd);
  function noise(x,z){
    const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;
    u*=u*(3-2*u);v*=v*(3-2*v);
    const a=(j&63)*64,b=(j+1&63)*64,p=i&63,q=i+1&63;
    return (table[a+p]*(1-u)+table[a+q]*u)*(1-v)+(table[b+p]*(1-u)+table[b+q]*u)*v;
  }
  const clamp=v=>Math.max(0,Math.min(1,v));
  // The path edge depends only on the texture column. Keep the original
  // arithmetic, with both slopes evaluated once per column.
  const cols=guestEdge&&Array.from({length:w},(_,i)=>{
    const x=X0+(i+.5)/PX,t=clamp((-114-x)/14.4),[,near]=guestEdge(t,0),[,far]=guestEdge(t,1),e=.02;
    const denom=v=>Math.hypot(1,(guestEdge(Math.min(1,t+e),v)[1]-guestEdge(Math.max(0,t-e),v)[1])/(28.8*e));
    return {near,far,nearDen:denom(0),farDen:denom(1)};
  });
  const bedSegs=beds.map(([ax,az,bx,bz,r])=>{
    const dx=bx-ax,dz=bz-az;
    return {ax,az,dx,dz,r,l2:dx*dx+dz*dz||1,minX:Math.min(ax,bx),maxX:Math.max(ax,bx),minZ:Math.min(az,bz),maxZ:Math.max(az,bz)};
  });
  for(let j=0;j<h;j++){
    if(j%4===0)yield;for(let i=0;i<w;i++){
    const x=X0+(i+.5)/PX,z=Z0+(j+.5)/PX;
    const broad=noise(x*.17+9,z*.17+3),mid=noise(x*.47+31,z*.47+17),fine=noise(x*1.35+5,z*1.35+41);
    // Output green saturates at zero beyond .9 m. The mid/fine noise can
    // lower distance by at most .9 m, so 1.81 preserves final RGBA bytes.
    let bed=1.81;
    for(const {ax,az,dx,dz,r,l2,minX,maxX,minZ,maxZ} of bedSegs){
      // This conservative AABB lower bound cannot improve the current distance.
      if(Math.max(minX-x,x-maxX,minZ-z,z-maxZ,0)-r>bed+1e-9)continue;
      const t=clamp(((x-ax)*dx+(z-az)*dz)/l2);
      bed=Math.min(bed,Math.hypot(x-ax-t*dx,z-az-t*dz)-r);
    }
    bed+=(mid-.5)*1.1+(fine-.5)*.7;
    // Outside the curved kerb. A thin crumbly joint, not another drawn stripe.
    let path=9;
    if(cols){
      const {near,far,nearDen,farDen}=cols[i];
      const across=Math.max(near-z,z-far)/(near-z>0?nearDen:farDen);
      path=Math.hypot(Math.max(0,across),Math.max(0,-128.4-x))-.12+(fine-.5)*.2;
    }
    const k=(j*w+i)*4;
    data[k]=255*clamp((broad*.6+mid*.4-.5)*1.9+.5);
    data[k+1]=255*clamp(.5-Math.min(bed,path)/1.8);
    data[k+2]=255*clamp((noise(x*.23+47,z*.23+23)*.62+noise(x*.8+3,z*.8+11)*.38-.5)*2.1+.5);
    data[k+3]=255*clamp((noise(x*.62+19,z*.62+53)-.5)*2.4+.5);
  }
  }
  yield;const map=new T.DataTexture(data,w,h);
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;return map;
}

// Lower trail texture has longer boundary segments and benefits from this
// separate, stable lattice-sampling kernel. Keep the faster raw grove path
// above; a shared polymorphic noise function regressed fresh-load timing.
function* lowerField({x:X0,z:Z0,w:W,d:D,px:PX},beds,guestEdge){
  const w=W*PX,h=D*PX,data=new Uint8Array(w*h*4),rnd=randomizer(4117);
  const table=Float32Array.from({length:4096},rnd);
  // Each of the six world-noise layers samples a fixed X per column and
  // a fixed Z per row. Keep the exact original double-precision operation
  // order, but compute horizontal lattice blends once per column.
  const layers=[[.17,9,3],[.47,31,17],[1.35,5,41],[.23,47,23],[.8,3,11],[.62,19,53]];
  const horizontal=[];for(const [scale,bx] of layers){
    yield;
    const col=new Float64Array(w*64);
    for(let i=0;i<w;i++){
      const x=(X0+(i+.5)/PX)*scale+bx,k=Math.floor(x);let u=x-k;u*=u*(3-2*u);
      const p=k&63,q=k+1&63;
      for(let j=0;j<64;j++)col[i*64+j]=table[j*64+p]*(1-u)+table[j*64+q]*u;
    }
    horizontal.push(col);
  }
  const vertical=layers.map(([scale,,bz])=>Array.from({length:h},(_,j)=>{
    const z=(Z0+(j+.5)/PX)*scale+bz,k=Math.floor(z);let v=z-k;v*=v*(3-2*v);
    return [k&63,k+1&63,v];
  }));
  function noise(layer,i,j){
    const [a,b,v]=vertical[layer][j],col=horizontal[layer],k=i*64;
    return col[k+a]*(1-v)+col[k+b]*v;
  }
  const clamp=v=>Math.max(0,Math.min(1,v));
  // The path edge depends only on the texture column. Keep the original
  // arithmetic, with both slopes evaluated once per column.
  const cols=guestEdge&&Array.from({length:w},(_,i)=>{
    const x=X0+(i+.5)/PX,t=clamp((-114-x)/14.4),[,near]=guestEdge(t,0),[,far]=guestEdge(t,1),e=.02;
    const denom=v=>Math.hypot(1,(guestEdge(Math.min(1,t+e),v)[1]-guestEdge(Math.max(0,t-e),v)[1])/(28.8*e));
    return {near,far,nearDen:denom(0),farDen:denom(1)};
  });
  const bedSegs=beds.map(([ax,az,bx,bz,r])=>{
    const dx=bx-ax,dz=bz-az;
    return {ax,az,dx,dz,r,l2:dx*dx+dz*dz||1,minX:Math.min(ax,bx),maxX:Math.max(ax,bx),minZ:Math.min(az,bz),maxZ:Math.max(az,bz)};
  });
  for(let j=0;j<h;j++){
    if(j%4===0)yield;for(let i=0;i<w;i++){
    const x=X0+(i+.5)/PX,z=Z0+(j+.5)/PX;
    const broad=noise(0,i,j),mid=noise(1,i,j),fine=noise(2,i,j);
    // Output green saturates at zero beyond .9 m. The mid/fine noise can
    // lower distance by at most .9 m, so 1.81 preserves final RGBA bytes.
    let bed=1.81;
    for(const {ax,az,dx,dz,r,l2,minX,maxX,minZ,maxZ} of bedSegs){
      // This conservative AABB lower bound cannot improve the current distance.
      if(Math.max(minX-x,x-maxX,minZ-z,z-maxZ,0)-r>bed+1e-9)continue;
      const t=clamp(((x-ax)*dx+(z-az)*dz)/l2);
      bed=Math.min(bed,Math.hypot(x-ax-t*dx,z-az-t*dz)-r);
    }
    bed+=(mid-.5)*1.1+(fine-.5)*.7;
    // Outside the curved kerb. A thin crumbly joint, not another drawn stripe.
    let path=9;
    if(cols){
      const {near,far,nearDen,farDen}=cols[i];
      const across=Math.max(near-z,z-far)/(near-z>0?nearDen:farDen);
      path=Math.hypot(Math.max(0,across),Math.max(0,-128.4-x))-.12+(fine-.5)*.2;
    }
    const k=(j*w+i)*4;
    data[k]=255*clamp((broad*.6+mid*.4-.5)*1.9+.5);
    data[k+1]=255*clamp(.5-Math.min(bed,path)/1.8);
    data[k+2]=255*clamp((noise(3,i,j)*.62+noise(4,i,j)*.38-.5)*2.1+.5);
    data[k+3]=255*clamp((noise(5,i,j)-.5)*2.4+.5);
  }
  }
  yield;const map=new T.DataTexture(data,w,h);
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;return map;
}

// Tops and rims only, in park coordinates. The solid beds close the underside.
function caps(rects){
  const position=[],normal=[];
  const quad=(n,...p)=>{for(const i of [0,1,2,0,2,3]){position.push(...p[i]);normal.push(...n)}};
  for(const [a,b,c,d,y] of rects){
    const l=y-.14;
    quad([0,1,0],[a,y,c],[a,y,d],[b,y,d],[b,y,c]);
    quad([0,0,1],[a,l,d],[b,l,d],[b,y,d],[a,y,d]);
    quad([0,0,-1],[b,l,c],[a,l,c],[a,y,c],[b,y,c]);
    quad([1,0,0],[b,l,d],[b,l,c],[b,y,c],[b,y,d]);
    quad([-1,0,0],[a,l,c],[a,l,d],[a,y,d],[a,y,c]);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  return geo;
}

// The same thin cap over any outline: one flat top and a short rim.
function outlineCap(outline,y){
  const position=[],normal=[],l=y-.14,put=(n,...p)=>{for(const v of p){position.push(...v);normal.push(...n)}};
  const points=outline.map(([x,z])=>new T.Vector2(x,z)),turn=T.ShapeUtils.isClockWise(points)?-1:1;
  for(const f of T.ShapeUtils.triangulateShape(points,[])){
    const [a,b,c]=f.map(i=>outline[i]),up=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1])>0;
    put([0,1,0],...(up?[a,b,c]:[a,c,b]).map(([x,z])=>[x,y,z]));
  }
  for(let i=0;i<outline.length;i++){
    let a=outline[i],b=outline[(i+1)%outline.length];
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    if(len<1e-6)continue;
    const n=[turn*dz/len,0,-turn*dx/len];
    if(turn<0)[a,b]=[b,a];
    put(n,[a[0],l,a[1]],[a[0],y,a[1]],[b[0],y,b[1]],[a[0],l,a[1]],[b[0],y,b[1]],[b[0],l,b[1]]);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  return geo;
}

// Edging between the raft landing and its lawn, in the guest path's colours and
// lift. It joins the Palm River paving batch, so there is no extra draw.
export function raftKerb(stone){
  const lengths=[1.16,.94,1.24,1.02,1.1,.9,1.2,1.06],tones=[0xf2ca9c,0xe6b888,0xeec294,0xdca474,0xebbd8e];
  for(let x=-130,i=0;x<-108;i++){
    let to=x+lengths[i%lengths.length];if(to>-108.5)to=-108;
    stone.rect(x,to-.025,-21.31,-20.99+.018*Math.sin(i*2.3),12.03,tones[i*3%5]);
    x=to;
  }
}

function turfMaterial(blades,field,{x,z,w,d}){
  const material=new T.MeshPhongMaterial({shininess:5,specular:0x0a0c06});
  material.name='Palm lawn';
  material.customProgramCacheKey=()=>'palm-lawn-v2';
  material.onBeforeCompile=shader=>{
    shader.uniforms.lawnBlades={value:blades};shader.uniforms.lawnField={value:field};
    shader.uniforms.lawnFrame={value:new T.Vector4(x,z,w,d)};
    shader.vertexShader='varying vec2 lawnPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n lawnPoint=position.xz;');
    shader.fragmentShader='varying vec2 lawnPoint; uniform sampler2D lawnBlades; uniform sampler2D lawnField; uniform vec4 lawnFrame;\n'+
      shader.fragmentShader.replace('#include <map_fragment>',`
        vec4 lawn=texture2D(lawnField,(lawnPoint-lawnFrame.xy)/lawnFrame.zw);
        // Two turns of the same tile trade places, so no row ever repeats.
        vec3 one=texture2D(lawnBlades,lawnPoint/${TILE}).rgb;
        vec3 two=texture2D(lawnBlades,mat2(.788,-.616,.616,.788)*lawnPoint/${(TILE*1.31).toFixed(3)}+.37).rgb;
        vec3 leaf=mix(one,two,smoothstep(.36,.64,lawn.a+(one.r-two.r)*.4));
        float tall=smoothstep(.16,.86,leaf.r);
        float near=(lawn.g-.5)*1.8;
        float soil=smoothstep(-.09,.13,near-(tall-.42)*.42);
        float verge=smoothstep(-.8,-.05,near);
        float dry=clamp(lawn.b*.95-.12+(leaf.g-.47)*.75-verge*.55,0.,1.);
        vec3 tip=mix(mix(vec3(.455,.610,.120),vec3(.265,.490,.095),lawn.r),vec3(.700,.625,.190),dry*.7);
        tip=mix(tip,vec3(.200,.400,.080),verge*.6);
        vec3 root=mix(vec3(.170,.305,.060),vec3(.290,.315,.085),dry*.6);
        vec3 turf=mix(root,tip,tall);
        vec3 earth=mix(vec3(.165,.082,.042),vec3(.360,.195,.100),clamp(leaf.b*1.25+lawn.a*.25,0.,1.));
        diffuseColor.rgb=mix(turf,earth,soil);
      `);
  };
  return material;
}

export function palmLawn(live,beds,O,guestEdge,lower){
  const work=palmLawnSteps(live,beds,O,guestEdge,lower);
  for(;;){const r=work.next();if(r.done)return r.value;}
}
export function* palmLawnSteps(live,beds,O,guestEdge,lower,westSlope){
  const blades=yield* bladeTile(),field=yield* lawnField(GROVE,GROVE_BEDS,guestEdge);
  yield;const material=turfMaterial(blades,field,GROVE);
  const mesh=new T.Mesh(caps(beds.map(b=>[b.x-O-b.w/2,b.x-O+b.w/2,b.z-b.d/2,b.z+b.d/2,b.h])),material);
  mesh.name='Palm meadow turf';mesh.castShadow=mesh.receiveShadow=true;live.add(mesh);
  // Left of the approach fence, at trail height. Soil gathers in a thin joint
  // under the rails and a little wider at the foot of the banks.
  const edge=lower.outline,joints=edge.map(([x,z],i)=>{
    const [X,Z]=edge[(i+1)%edge.length];
    return [x,z,X,Z,z===5&&Z===5?.12:.55];
  });
  const lowerMap=yield* lowerField(LOWER,joints);
  yield;const lawn=new T.Mesh(outlineCap(edge,lower.h),turfMaterial(blades,lowerMap,LOWER));
  lawn.name='Palm approach turf';lawn.receiveShadow=true;live.add(lawn);
  if(westSlope){
    // The distant hollow needs only a coarse bed mask. Share the grove's
    // blade tile at full density and keep the closure visible from below.
    const frame={x:-188,z:-69,w:65,d:88,px:2};
    const map=yield* lawnField(frame,westSlope.beds);
    yield;const surface=turfMaterial(blades,map,frame);
    surface.side=T.DoubleSide;surface.vertexColors=true;
    const slope=new T.Mesh(westSlope.geometry,surface);
    slope.name='Palm west bank turf';slope.receiveShadow=true;live.add(slope);
  }
}
