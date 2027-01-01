// Hoar frost for the Crawler's coolant finale. Presentation only.
// Every part carries its own resting coordinates and a distance along the
// body, so cracks and grains stay on the metal while the arm swings. The front
// opens where the coolant strikes the chest and runs out along each limb.
import * as T from './vendor/three.module.min.js';

export const FRONT=9;               // front value once the last claw has set
const SIZE=512,SPAN=2.4,REACH=.07;  // texels, metres per tile, metres of crack distance kept
const smooth=t=>T.MathUtils.smoothstep(t,0,1);
export const rimeFront=t=>FRONT*smooth((t-.45)/5.1);

// One tile, four fields: R distance to a crack, G crystal grains, B patches,
// A how much later than its trunk each twig is reached. Seeded, so every
// run and every device gets the same frost.
export function rimePixels(){
  let seed=0x51f0a7;
  const rnd=()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
  const n=SIZE*SIZE,wrap=SIZE-1,unit=SPAN/SIZE,radius=REACH/unit;
  const gap=new Float32Array(n).fill(REACH),late=new Float32Array(n).fill(1),grain=new Float32Array(n);
  function stroke(x0,y0,x1,y1,b0,b1,t0,t1){
    const dx=x1-x0,dy=y1-y0,l=dx*dx+dy*dy||1;
    const ax=Math.floor(Math.min(x0,x1)-radius),bx=Math.ceil(Math.max(x0,x1)+radius);
    const ay=Math.floor(Math.min(y0,y1)-radius),by=Math.ceil(Math.max(y0,y1)+radius);
    for(let y=ay;y<=by;y++)for(let x=ax;x<=bx;x++){
      const q=Math.min(1,Math.max(0,((x-x0)*dx+(y-y0)*dy)/l)),ex=x-x0-q*dx,ey=y-y0-q*dy;
      const d=Math.sqrt(ex*ex+ey*ey)*unit+t0+(t1-t0)*q,i=(y&wrap)*SIZE+(x&wrap);
      if(d<gap[i]){gap[i]=d;late[i]=b0+(b1-b0)*q}
    }
  }
  // Twigs leave a trunk at a shallow angle and fork again. Their delay is the
  // extra path walked, so they grow out of the fork as the front goes by.
  function twig(x,y,side,length,birth,taper,depth){
    let a=side*(.55+.5*rnd()),walked=0;
    while(walked<length){
      const step=9+10*rnd(),k=(walked+step)/length;
      const nx=x+Math.sin(a)*step,ny=y+Math.cos(a)*step;
      const b=birth+(1.35*step-Math.cos(a)*step)*unit,t=taper+.009*k;
      stroke(x,y,nx,ny,birth,b,taper+.009*walked/length,t);
      if(depth&&rnd()<.62)twig(nx,ny,rnd()<.5?-1:1,length*(.26+.3*rnd()),b,t,depth-1);
      x=nx;y=ny;birth=b;walked+=step;a=a*.86+(rnd()-.5)*.78;
    }
  }
  for(let k=0;k<3;k++){
    const steps=22,x0=(k+.5)*SIZE/3,lead=.13*k,off=[];
    for(let i=0;i<steps;i++)off.push((rnd()-.5)*30+26*Math.sin(i/steps*2*Math.PI+k*2.2));
    off.push(off[0]);
    for(let i=0;i<steps;i++){
      const ya=i*SIZE/steps,yb=(i+1)*SIZE/steps;
      stroke(x0+off[i],ya,x0+off[i+1],yb,lead,lead,0,0);
      if(rnd()<.8)twig(x0+off[i],ya,(i+k)%2?1:-1,46+92*rnd(),lead,.002,2);
    }
  }
  // Overlapping domed crystals. Each has its own height, so a rising
  // density reveals more of them and fattens the ones already there.
  for(let i=0;i<9800;i++){
    const x=rnd()*SIZE,y=rnd()*SIZE,r=2.1+4.6*rnd()**2.2,h=.22+.78*rnd(),c=.65+.7*rnd(),turn=rnd()*Math.PI,s=Math.sin(turn),co=Math.cos(turn),m=Math.ceil(r*1.5);
    for(let v=-m;v<=m;v++)for(let u=-m;u<=m;u++){
      const px=Math.floor(x)+u,py=Math.floor(y)+v,ex=px-x,ey=py-y;
      const d=Math.max(Math.abs(ex*co+ey*s)*c,Math.abs(ey*co-ex*s)/c)*.55+Math.hypot(ex,ey)*.45;
      if(d<r){const g=h*(1-(d/r)**2*.72),at=(py&wrap)*SIZE+(px&wrap);if(g>grain[at])grain[at]=g}
    }
  }
  // Three octaves of tiling noise, stretched to use the full range.
  const cells=[5,11,23],grids=cells.map(c=>Float32Array.from({length:c*c},rnd)),px=new Uint8Array(n*4);
  for(let y=0,i=0;y<SIZE;y++)for(let x=0;x<SIZE;x++,i++){
    let f=0;
    for(let o=0;o<3;o++){
      const c=cells[o],g=grids[o],u=x*c/SIZE,v=y*c/SIZE,a=Math.floor(u),b=Math.floor(v),p=u-a,q=v-b;
      const s=p*p*(3-2*p),w=q*q*(3-2*q),a1=(a+1)%c,b1=(b+1)%c;
      f+=[.5,.32,.18][o]*((g[b*c+a]*(1-s)+g[b*c+a1]*s)*(1-w)+(g[b1*c+a]*(1-s)+g[b1*c+a1]*s)*w);
    }
    px[4*i]=255*(1-gap[i]/REACH);px[4*i+1]=255*grain[i];
    px[4*i+2]=255*Math.min(1,Math.max(0,(f-.26)/.48));px[4*i+3]=255*Math.min(1,late[i]);
  }
  return px;
}
let map=null;
// Called while the park is still being built, so the tile never lands on a played frame.
export function rimeMap(){
  if(map)return map;
  map=new T.DataTexture(rimePixels(),SIZE,SIZE,T.RGBAFormat);
  map.name='Crawler rime';map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

// Resting size of each part in metres and when the front reaches it:
// arrival = path.xyz . local position + path.w, in front units.
// The boom and forearm meshes are one unit long, so they use a fixed nominal
// length. Local +Y (or -Y where negative) always points the way frost grows.
// Both arms freeze from shoulder to claw, the nearer right one slightly ahead.
// The body has no single axis: hit = the strike point in the part's own
// metres and front units per metre away from it, measured at every pixel.
export const CHEST=[.41,2.58,2.5];
const SPREAD=.8;
const body=(y=0,z=0)=>({size:[1,1,1],path:[0,0,0,0],hit:[CHEST[0],CHEST[1]-y,CHEST[2]-z,SPREAD]});
const legs={Knee:3.2,Boot:3.9};
const limbs=[
  {Boom:[3.7,1.75,2.75],Elbow:[1,.25,4.65],Piston:[2.9,1.3,4.75],Cuff:[2.9,1.3,4.7],Wrist:[-1,-.35,6.2],Jaw:[-1,-.66,6.42]},
  {Boom:[3.7,1.75,2.4],Elbow:[1,.25,4.3],Piston:[2.9,1.3,4.4],Cuff:[2.9,1.3,4.35],Wrist:[-1,-.35,5.85],Jaw:[-1,-.66,6.07]}
];
export function rimePlan(name,arm){
  const jaw=/^(Hook|Inner|Hazard)$/.test(name),limb=arm>=0&&limbs[arm][jaw?'Jaw':name];
  if(limb)return {size:[1,limb[0],1],path:[0,limb[1],0,limb[2]]};
  if(legs[name])return {size:[1,1,1],path:[0,-.5,0,legs[name]]};
  return name==='Revolving head'?body(3.46,1.25):body();
}
// When the front reaches a local point. The shader evaluates the same sum.
export function rimeArrival({size,path,hit},x,y,z){
  const far=hit?Math.hypot(x*size[0]-hit[0],y*size[1]-hit[1],z*size[2]-hit[2])*hit[3]:0;
  return x*path[0]+y*path[1]+z*path[2]+path[3]+far;
}
const order='Hull,Castings,Boiler,Pipework,Lamps,Revolving head,Knee,Boot,Boom,Elbow,Piston,Cuff,Wrist,Hook,Inner,Hazard'.split(',');

// Which arm a rig part belongs to: 0 left, 1 right, -1 neither.
function armOf(rig,m){
  let top=m;while(top.parent&&top.parent!==rig)top=top.parent;
  if(!limbs[0][top.name])return -1;
  return rig.children.filter(o=>o.name===top.name).indexOf(top);
}

export const rimeVertex=[
`varying vec3 rimeAt;varying vec4 rimeOn;uniform vec3 rimeSize,rimeShift;uniform vec4 rimePath;
`,`#include <begin_vertex>
rimeAt=position*rimeSize+rimeShift;
rimeOn=vec4(normal/rimeSize,dot(vec4(position,1.),rimePath));`];
export const rimeFragment={
pars:`varying vec3 rimeAt;varying vec4 rimeOn;uniform float front;uniform vec4 rimeHit;uniform sampler2D rimeMap;
vec4 rimeTap(vec3 p,vec3 w){
  return texture2D(rimeMap,p.zy)*w.x+texture2D(rimeMap,p.xz)*w.y+texture2D(rimeMap,p.xy)*w.z;
}
`,
color:`#include <color_fragment>
float rimeIce=0.,rimeLift=0.,rimeStar=0.;
if(front>=0.){
  vec3 n=normalize(rimeOn.xyz),w=n*n;w*=w*w;w/=w.x+w.y+w.z;
  vec3 px=dFdx(rimeAt),py=dFdy(rimeAt);
  float reach=sqrt(max(dot(px,px),dot(py,py)));
  float blur=smoothstep(.003,.017,reach);
  // Convex bevels, rims and bolt heads read directly from the mesh.
  float bend=(dot(dFdx(n),px)+dot(dFdy(n),py))/max(dot(px,px)+dot(py,py),1e-8);
  float ridge=smoothstep(1.,7.,bend);
  vec4 wide=rimeTap(rimeAt*.416667,w),fine=rimeTap(rimeAt*1.07+.31,w);
  // On the body, distance from the strike. Coolant soaks a ragged patch of
  // breastplate at once, then fingers of cold reach out through the plate.
  float chest=step(1e-4,rimeHit.w),far=chest*distance(rimeAt,rimeHit.xyz);
  float wave=front-rimeOn.w-rimeHit.w*far+chest*.9*exp(-3.2*far*far)*smoothstep(0.,.05,front);
  ridge*=.55+.6*fine.b;
  float age=wave-.75*(1.-wide.b)+chest*.35*(fine.b-.5)*smoothstep(.2,1.2,far);
  float chill=smoothstep(-.1,.55,age),grown=smoothstep(0.,1.1,age+.3*ridge);
  // Bare metal shows through sheltered panels. Ridges and patches pack solid.
  float pack=grown*(.2+.62*smoothstep(.3,.95,wide.b)+.55*ridge)+.3*chill*(1.-grown);
  float soft=mix(.1,.42,blur);
  float dust=smoothstep(1.-pack-soft,1.-pack+soft,fine.g);
  float lump=smoothstep(1.2-pack-soft,1.2-pack+soft,wide.g);
  // Cracks run ahead of the frost, thin at the tip, widening as they age.
  float run=wave+.95*smoothstep(0.,.7,front)-1.15*wide.a;
  float gap=(1.-wide.r)*.07,girth=.009*smoothstep(0.,.9,run);
  float core=(1.-smoothstep(girth-reach,girth+reach,gap))*min(1.,girth/(reach+1e-5));
  float bank=(1.-smoothstep(girth*1.6,girth*4.6+reach,gap))*smoothstep(.05,.7,run);
  bank*=(.3+.7*smoothstep(.2,.7,fine.g+.3*bank))*(1.-.35*grown);
  vec3 c=diffuseColor.rgb;
  c=mix(c,c*vec3(.44,.6,.8)+vec3(.03,.062,.105),.85*chill);
  float ice=max(max(dust*.92,lump),bank*.85);
  c=mix(c,mix(vec3(.36,.55,.74),vec3(.86,.93,.98),clamp(.25+.6*fine.g+.5*lump+.25*bank,0.,1.)),ice);
  c=mix(c,mix(vec3(.62,.9,1.),vec3(.1,.31,.5),smoothstep(.25,1.1,age)),core*(.9-.45*blur));
  diffuseColor.rgb=c;
  rimeIce=max(ice,core);
  rimeLift=(.006*dust*fine.g+.02*lump*wide.g+.006*bank-.006*core)*(1.-.75*blur);
  rimeStar=ice*smoothstep(.8,.94,fine.g)*(1.-.6*blur);
}`,
rough:`#include <roughnessmap_fragment>
roughnessFactor=mix(mix(roughnessFactor,.58,rimeIce),.16,rimeStar);`,
metal:`#include <metalnessmap_fragment>
metalnessFactor*=1.-rimeIce;`,
normal:`#include <normal_fragment_maps>
if(front>=0.){
  vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);
  vec3 rx=cross(sy,normal),ry=cross(normal,sx);
  float area=dot(sx,rx);
  vec3 slope=(dFdx(rimeLift)*rx+dFdy(rimeLift)*ry)*sign(area)/max(abs(area),1e-9);
  normal=normalize(normal+slope*min(1.,1.1/max(length(slope),1e-4)));
}`};

// Clone only this actor's finishes. One program serves every part; the
// resting size and path are uniforms.
export function rimeCoat(rig,front){
  const asset=rig.name==='Crawler asset',copies=new Map(),inverse=new T.Matrix4(),rest=new T.Matrix4();
  rig.updateWorldMatrix(true,true);inverse.copy(rig.matrixWorld).invert();
  const parts=[];
  rig.traverse(m=>{
    if(!m.isMesh||m.name==='Glass'||m.name==='Boss chase visor'||m.material.map||m.material.isMeshBasicMaterial)return;
    const arm=asset?armOf(rig,m):-1;
    let plan;
    if(asset)plan=rimePlan(m.name,arm);
    else{
      // Loading fallback: the same strike point, carried into each part's
      // own axes as it stands when coated.
      const e=rest.multiplyMatrices(inverse,m.matrixWorld).elements;
      const size=[0,4,8].map(i=>Math.hypot(e[i],e[i+1],e[i+2])||1),at=new T.Vector3(...CHEST);
      if(Math.abs(rest.determinant())>1e-12)at.applyMatrix4(rest.invert());
      plan={size,path:[0,0,0,0],hit:[at.x*size[0],at.y*size[1],at.z*size[2],SPREAD]};
    }
    const key=asset?m.name+arm+m.material.uuid:m.uuid;
    let mat=copies.get(key);
    if(!mat){
      mat=m.material.clone();copies.set(key,mat);
      const k=Math.max(0,order.indexOf(m.name))+(arm>0?17:0);
      const shift=[k*.37%SPAN,k*.71%SPAN,k*.53%SPAN],hit=plan.hit||[0,0,0,0];
      const uniforms={front,rimeMap:{value:rimeMap()},rimeSize:{value:new T.Vector3(...plan.size)},
        rimeShift:{value:new T.Vector3(...shift)},rimePath:{value:new T.Vector4(...plan.path)},
        rimeHit:{value:new T.Vector4(hit[0]+shift[0],hit[1]+shift[1],hit[2]+shift[2],hit[3])}};
      mat.customProgramCacheKey=()=>'chase-rime-3';
      mat.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,uniforms);
        shader.vertexShader=rimeVertex[0]+shader.vertexShader.replace('#include <begin_vertex>',rimeVertex[1]);
        shader.fragmentShader=rimeFragment.pars+shader.fragmentShader
          .replace('#include <color_fragment>',rimeFragment.color)
          .replace('#include <roughnessmap_fragment>',rimeFragment.rough)
          .replace('#include <metalnessmap_fragment>',rimeFragment.metal)
          .replace('#include <normal_fragment_maps>',rimeFragment.normal);
      };
    }
    m.material=mat;parts.push({mesh:m,name:m.name,arm,plan});
  });
  return parts;
}

// Crusted clumps seated on real convex edges: [clusters, lump radius].
const seats={Boom:[8,.066],Elbow:[7,.086],Piston:[2,.05],Cuff:[7,.066],Wrist:[7,.084],Hook:[4,.058],Inner:[4,.058],Hazard:[4,.058],
  Hull:[13,.08],Castings:[4,.064],Boiler:[4,.068],'Revolving head':[4,.05]};
const LUMPS=4;
export function rimeClumps(parts,parent){
  const a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3(),m=new T.Vector3(),up=new T.Vector3(0,1,0),twist=new T.Quaternion();
  const beds=[];
  for(const {mesh,name,arm,plan} of parts){
    const seat=seats[name];if(!seat)continue;
    const {position:P,normal:N}=mesh.geometry.attributes,I=mesh.geometry.index;
    const size=new T.Vector3(...plan.size.map(Math.abs)),spots=[];
    const id=k=>I?I.getX(k):k,total=I?I.count:P.count;
    const faces=[];
    for(let k=0;k<total;k+=3){
      let bend=0;
      for(let e=0;e<3;e++){
        const i=id(k+e),j=id(k+(e+1)%3);
        b.fromBufferAttribute(P,j).sub(a.fromBufferAttribute(P,i)).multiply(size);
        m.fromBufferAttribute(N,j).sub(n.fromBufferAttribute(N,i));
        bend=Math.max(bend,b.dot(m)/Math.max(1e-6,b.lengthSq()));
      }
      if(bend>2.4)faces.push(k);
    }
    for(let q=0,step=Math.max(1,Math.floor(faces.length/360));q<faces.length;q+=step){
      const at=new T.Vector3(),dir=new T.Vector3(),face=[];
      for(let e=0;e<3;e++){
        const i=id(faces[q]+e),v=new T.Vector3().fromBufferAttribute(P,i);
        face.push(v);at.addScaledVector(v,1/3);dir.add(n.fromBufferAttribute(N,i));
      }
      dir.normalize();
      if(arm>=0||dir.y>-.2&&at.z>-1.2)spots.push({at,dir,face,real:at.clone().multiply(size)});
    }
    // Spread the clusters: always take the spot farthest from those chosen.
    // On the hull the first four sit round the strike itself.
    const picks=[],hit=name==='Hull'&&plan.hit?new T.Vector3(...plan.hit):null;
    const chest=hit?spots.filter(s=>s.real.distanceTo(hit)<1.15):[];
    for(let k=0;k<seat[0]&&spots.length;k++){
      let best=null;
      if(!k)best=hit?spots.reduce((p,s)=>s.real.distanceToSquared(hit)<p.real.distanceToSquared(hit)?s:p):spots[Math.floor(spots.length*.37)];
      else for(const s of k<4&&chest.length>3?chest:spots)if(!best||s.d>best.d)best=s;
      picks.push(best);
      for(const s of spots)s.d=Math.min(s.d??Infinity,s.real.distanceToSquared(best.real));
    }
    const crystals=[];
    picks.forEach(({at,dir,real},i)=>{
      const mirror=Math.sign(mesh.scale.x)||1,face=dir.clone();face.x*=mirror;
      const side=new T.Vector3(dir.z,.3,-dir.x).cross(dir).normalize();
      // Neighbours sit on points of nearby faces, never beside the metal.
      const near=spots.map(s=>[s.real.distanceToSquared(real),s]).sort((p,q)=>p[0]-q[0]).slice(0,8),ground=[];
      for(const [,{face:f}] of near)for(const [u,v] of [[.33,.33],[.62,.19],[.19,.62],[.19,.19],[.48,.48],[.48,.04],[.04,.48]])
        ground.push(f[0].clone().multiplyScalar(1-u-v).addScaledVector(f[1],u).addScaledVector(f[2],v));
      for(let j=0;j<LUMPS;j++){
        const r=Math.sin(i*12.9+j*78.2+name.length)*.5+.5,w=seat[1]*[1,.76,.58,.4][j]*(.8+.4*r);
        let spot=at;
        if(j){
          const want=real.clone().add(side.clone().applyAxisAngle(dir,i*2.1+j*1.9).multiplyScalar(seat[1]*(.8+.32*j)));
          let gap=Infinity;
          for(const g of ground){const d=a.copy(g).multiply(size).distanceToSquared(want);if(d<gap){gap=d;spot=g}}
        }
        const turn=new T.Quaternion().setFromUnitVectors(up,face).multiply(twist.setFromAxisAngle(up,r*6.28));
        const lean=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.5*(r-.3));
        crystals.push({spot,turn:turn.multiply(lean),w,tall:.55+.35*r,late:rimeArrival(plan,spot.x,spot.y,spot.z)+(plan.hit?.12:.3)+.35*r});
      }
    });
    beds.push({mesh,crystals});
  }
  const inverse=new T.Matrix4(),rel=new T.Matrix4(),out=new T.Matrix4(),at=new T.Vector3(),turn=new T.Quaternion(),scale=new T.Vector3(),spin=new T.Quaternion();
  // One draw, only while the finale is up. Same material setup as the bay's
  // ground crystals, so no further program is linked.
  const count=beds.reduce((s,x)=>s+x.crystals.length,0);
  const batch=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshPhongMaterial({color:0xe9f5ff,flatShading:true}),Math.max(1,count));
  batch.name='Crawler rime clumps';batch.frustumCulled=false;batch.visible=false;batch.count=0;parent.add(batch);
  return {batch,count,place(front){
    batch.count=0;batch.visible=false;if(front<0)return;
    batch.parent.updateWorldMatrix(true,false);inverse.copy(batch.parent.matrixWorld).invert();
    for(const {mesh,crystals} of beds){
      if(!crystals.some(c=>front>c.late))continue;
      mesh.updateWorldMatrix(true,false);
      rel.multiplyMatrices(inverse,mesh.matrixWorld).decompose(at,turn,scale);
      for(const c of crystals){
        const g=smooth((front-c.late)/.85);if(g<=0)continue;
        at.copy(c.spot).applyMatrix4(rel);spin.multiplyQuaternions(turn,c.turn);
        scale.set(c.w*g,c.w*c.tall*g,c.w*.86*g);
        batch.setMatrixAt(batch.count++,out.compose(at,spin,scale));
      }
    }
    batch.visible=batch.count>0;if(batch.visible)batch.instanceMatrix.needsUpdate=true;
  }};
}
