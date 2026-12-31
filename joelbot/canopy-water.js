// Canopy shares the flumes' small mipmapped ripple field, never their clock.
// The vertex data comes from the *existing* river bed and current grid.
import * as T from './vendor/three.module.min.js';
import {filmMap} from './slide-flow.js?v=0.1597.0-dev';

// Local river height while a refill front is running. Ahead of every front the
// river keeps its previous height; each front lifts it to its own new one. The
// water, wet banks and dry-bed finishes all read this one definition.
export const COURT_LEVEL=`
  uniform vec4 courtRise,courtSwim; uniform vec3 surgeFront,courtSpan;
  float courtLevel(vec3 behind,vec2 p){
    vec3 h=mix(vec3(courtRise.w),courtRise.xyz,smoothstep(vec3(-.8),courtSpan,behind));
    // A swimmer beyond the front is carried by a small swell, never by air.
    return mix(max(h.x,max(h.y,h.z)),courtSwim.w,courtSwim.z*(1.-smoothstep(1.2,6.,distance(p,courtSwim.xy))));
  }
`;
export const COURT_REACH=`
  uniform float surge; uniform sampler2D courtReach; uniform vec4 courtMap;
  vec3 courtBehind(vec2 p){return surgeFront-texture2D(courtReach,(p-courtMap.xy)*courtMap.zw).rgb;}
`;
export function courtTide(){
  const v=n=>({value:new T.Vector3(n,n,n)}),q=()=>({value:new T.Vector4()});
  return {dry:false,uniforms:{surge:{value:0},surgeFront:v(-1e4),courtSpan:v(1),
    courtRise:q(),courtSwim:q(),courtMap:q(),courtReach:{value:null}}};
}

export function canopyWater(parent,cn,fall,origin,tide=courtTide()){
  const work=canopyWaterSteps(parent,cn,fall,origin,tide);
  for(;;){const v=work.next();if(v.done)return v.value;}
}
export function* canopyWaterSteps(parent,cn,fall,origin,tide=courtTide()){
  const G=cn.geom,P=G.plateau,grid=G.grid,level=G.levels.water;
  const pos=[],index=[],bed=[],flow=[],wash=[],ids=new Map();
  const grate=cn.grate.pts,clock={value:0},stage={value:0},line={value:0};
  const mouths=(cn.outlets||[cn.culvert]).map(o=>{
    const dx=Math.sin(o.yaw||0),dz=Math.cos(o.yaw||0);
    const length=o.jet??5.9,px=(o.pipeX??o.x)-origin,pz=o.pipeZ??o.z;
    return {o,length,dx,dz,px,pz,x:px+dx*length*.966,z:pz+dz*length*.966};
  });
  const running={value:new T.Vector3()};
  // A newly broken outlet sends its water down the channel. Until the front
  // arrives the river is drawn at its previous height. The simulated level and
  // current never wait. With surge at 0 the shader takes the settled path.
  const {surge,surgeFront:front,courtSpan:span,courtRise:rise,courtSwim:swim,courtMap,courtReach}=tide.uniforms;
  const LEAD=10,SWEEP=11,TRAIL=14,flowBefore={value:0};
  // Low enough that no ripple can wet the bed before the first front.
  const DRY=G.levels.bed-.2;
  // Distance from the curved trash rack. Positive is upstream. Retain
  // the original spillway stations from the rack to the waterfall lip.
  function rack(x,z){
    if(x>78||x<51||z< -28||z>7)return null;
    let best=64,out=null;
    for(let i=1;i<grate.length;i++){
      const [ax,az]=grate[i-1],[bx,bz]=grate[i],u=bx-ax,v=bz-az;
      const f=((x-ax)*u+(z-az)*v)/(u*u+v*v);
      const t=T.MathUtils.clamp(f,0,1),a=x-ax-t*u,b=z-az-t*v;
      if(a*a+b*b>=best)continue;
      best=a*a+b*b;
      const l=Math.hypot(u,v);
      out={d:(a*v-b*u)/l,x:-v/l,z:u/l,along:i-1+f};
    }
    return out;
  }
  function vertex(x,z,drop=0,lip=false){
    const id=pos.length/3;
    const key=(z+200)*512+x;
    if(!lip&&ids.has(key))return ids.get(key);
    if(!lip)ids.set(key,id);
    const k=Math.round((z-grid.z0)/grid.s)*grid.nx+Math.round((x-grid.x0)/grid.s);
    const ch=grid.c[k],speed=(ch===4||ch===5)?0:ch===6 ? .35 : ch>=8 ? .46 : ch===7 ? .6 : .7;
    let vx=grid.tx[k]*speed,vz=grid.tz[k]*speed;
    const edge=rack(x,z);
    let draw=0,d=8;
    if(edge&&edge.along>=-.35&&edge.along<=grate.length-.65){
      d=lip?0:edge.d;
      draw=1-T.MathUtils.smoothstep(d,0,5);
      vx+=(edge.x*1.18-vx)*draw;vz+=(edge.z*1.18-vz)*draw;
    }
    const w=[0,0,0];
    for(const [j,m] of mouths.entries()){
      const a=x-m.x,b=z-m.z,s=a*m.dx+b*m.dz,l=a*m.dz-b*m.dx;
      w[j]=Math.max(0,1-l*l/6.6-(s-.65)**2/6.25);
    }
    pos.push(x,drop,z);bed.push(lip?G.levels.apron:G.groundAt(x,z),d);
    flow.push(vx,vz,draw);wash.push(...w);return id;
  }
  // Match the unit grid and diagonal of the rendered terrain. Vertices
  // are shared at bends so depth and advection interpolate across cells.
  const rows=[];
  for(let z=Math.floor(P.z0);z<P.z1;z++){
    yield;const start=index.length;
    for(let x=Math.floor(P.x0);x<P.x1;x++){
      const ch=G.channelAt(x+.5,z+.5);
      if(!ch||ch===3||!G.onPlateau(x+.5,z+.5))continue;
      if(Math.min(G.groundAt(x,z),G.groundAt(x+1,z),G.groundAt(x,z+1),G.groundAt(x+1,z+1))>=level)continue;
      const a=vertex(x,z),b=vertex(x+1,z),c=vertex(x,z+1),e=vertex(x+1,z+1);
      index.push(a,c,b,b,c,e);
    }
    // Cells are emitted west to east. Include the gaps between bends.
    if(index.length>start)rows.push({start,box:new T.Box3(
      new T.Vector3(pos[3*index[start]],0,z),new T.Vector3(pos[3*index.at(-1)],0,z+1))});
  }
  yield;const riverEnd=index.length,lipStart=pos.length;
  for(let i=0;i<grate.length;i++){
    const [x,z]=grate[i],[a,b]=fall.path[i];
    const j=vertex(x,z,0,true);
    vertex(a,b,fall.lip+.03-level,true);
    if(i)index.push(j-2,j-1,j,j,j-1,j+1);
  }
  const {reach,far,map}=yield* channelReach(pos,index,riverEnd,mouths);
  yield;
  courtMap.value.set(map.x0-.5,map.z0-.5,1/map.w,1/map.h);
  courtReach.value=yield* reachTexture(map);
  yield;
  const total=index.length,geo=new T.BufferGeometry();
  for(const [name,data,n] of [['position',pos,3],['bed',bed,2],['current',flow,3],['wash',wash,3],['reach',reach,3]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,n));
  geo.setIndex(index);geo.computeVertexNormals();
  const mat=new T.MeshPhongMaterial({color:0xffffff,transparent:true,side:T.DoubleSide,
    depthWrite:false,forceSinglePass:true,specular:0x888f95,shininess:62});
  const ripple=filmMap('summit');
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{riverTime:clock,riverFill:stage,riverLevel:line,riverRipples:{value:ripple},outlets:running,flowBefore},tide.uniforms);
    const vars='varying vec4 river; varying vec4 drift; varying float apron; varying vec3 behind; uniform float surge;\n'+COURT_LEVEL;
    s.vertexShader=vars+'attribute vec2 bed; attribute vec3 current, wash, reach; uniform vec3 outlets; uniform float riverLevel;\n'+
      s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        river=vec4(position.xz,riverLevel+position.y-bed.x,bed.y);
        drift=vec4(current,dot(wash,outlets));
        apron=max(0.,-position.y);
        behind=vec3(0.);
        if(surge>0.){
          // Metres behind each running front, measured along the channel.
          behind=surgeFront-reach;
          vec3 hump=exp(-(behind-1.6)*(behind-1.6)*.16);
          hump*=smoothstep(vec3(-1.5),vec3(.5),behind);
          float swell=.24*max(hump.x,max(hump.y,hump.z))*step(apron,0.);
          swell+=courtLevel(behind,position.xz)-riverLevel;
          transformed.y+=swell;river.z+=swell;
        }
      `);
    s.fragmentShader=vars+'uniform float riverTime,riverFill; uniform sampler2D riverRipples; uniform float flowBefore;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        // Advect in two overlapping short intervals. The UV warp cannot
        // accumulate around a tight bend or snap when the clock wraps.
        vec2 p=river.xy;
        float t=riverTime;
        vec2 v=drift.xy*riverFill;
        float crest=0.;
        if(surge>0.){
          float lead=max(behind.x,max(behind.y,behind.z));
          v=drift.xy*mix(flowBefore,riverFill,smoothstep(-1.,5.,lead));
        }
        vec2 phase=fract(t*.34+vec2(0.,.5))-.5;
        vec2 breeze=vec2(.034,.051)*t;
        vec2 a=texture2D(riverRipples,(p-v*phase.x*2.94+breeze)*.133).rg;
        vec2 b=texture2D(riverRipples,(p-v*phase.y*2.94+breeze)*.133).rg;
        vec2 wave=mix(a,b,abs(phase.x)*2.)-.5;
        vec2 fine=texture2D(riverRipples,p.yx*.307+.11*wave+vec2(.036,-.027)*t).gr-.5;
        vec2 slope=wave+.48*fine;
        float d=river.z;
        float deep=smoothstep(.03,1.85,d);
        float edge=d+.129*slope.y+.031*sin(1.42*p.x+1.07*p.y-1.31*t);
        float rim=1.-smoothstep(.016,.245,abs(edge-.12));
        float rapids=drift.w+drift.z*(.26+apron*2.05)*step(.999,riverFill);
        if(surge>0.){
          // Ragged tongue, dense leading lip, then broken foam streaks. Water
          // ahead is untouched: same height, depth and light as before.
          vec3 q=behind+3.4*wave.x+2.1*fine.y+.55*sin(.9*p.x-.7*p.y+2.*t);
          vec3 lip3=smoothstep(-.5,.35,q)*(1.-smoothstep(.9,3.4,q));
          vec3 tail=smoothstep(-.5,.6,q)*(1.-smoothstep(1.5,12.,q));
          crest=max(lip3.x,max(lip3.y,lip3.z));
          rapids+=1.25*crest+.72*max(tail.x,max(tail.y,tail.z));
          // The new depth follows the ragged tongue, not a straight contour.
          float tongue=courtLevel(q,p)-courtLevel(behind,p);
          d+=tongue;edge+=tongue;
          deep=smoothstep(.03,1.85,d);
          rim=1.-smoothstep(.016,.245,abs(edge-.12));
        }
        float froth=smoothstep(.31,1.12,rapids*(.78+2.35*length(fine)+1.45*wave.x));
        float glint=smoothstep(.138,.442,dot(slope,vec2(.63,.78)));
        if(edge<-.035||river.w<-.012)discard;
        vec3 water=mix(vec3(.012,.68,.67),vec3(.002,.38,.49),deep);
        water+=vec3(.009,.19,.21)*(wave.x+.55*wave.y);
        diffuseColor.rgb=mix(water,vec3(.64,.95,.92),froth);
        diffuseColor.a=smoothstep(-.027,.104,edge)*(.41+.22*deep+.10*glint+.28*froth+.092*rim);
      `)
      .replace('#include <normal_fragment_maps>',`
        vec2 n=slope*(.45+.14*rapids);
        normal=normalize(normal+faceDirection*(viewMatrix*vec4(n.x,0.,n.y,0.)).xyz);
      `)
      .replace('#include <opaque_fragment>',`
        float graze=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        float sky=graze*graze*(.52+.4*graze);
        outgoingLight=mix(outgoingLight,vec3(.21,.71,.94),sky*.54);
        outgoingLight+=vec3(.26,.56,.65)*(glint*.53+rim*(.18+.58*length(fine)))+vec3(0.,.087,.122)*(.7+.3*deep);
        diffuseColor.a=min(.91,diffuseColor.a*(1.+.29*sky));
        // The short apron brightens into the existing vertical curtain.
        float lip=smoothstep(.16,.27,apron);
        outgoingLight=mix(outgoingLight,vec3(.085,.68,1.)+slope.y*.31,lip*.64);
        diffuseColor.a=mix(diffuseColor.a,.95,lip);
        #include <opaque_fragment>
      `);
  };
  const mesh=new T.Mesh(geo,mat);
  mesh.name='Canopy current';mesh.receiveShadow=true;parent.add(mesh);
  const lipBox=new T.Box3().setFromArray(geo.attributes.position.array.subarray(lipStart));
  rows.push({start:riverEnd,box:lipBox});
  const restoreRange=riverRanges(mesh,rows,P,tide.uniforms,line);
  // Break bits drive the origin. A restored outlet already has jam=1, so a
  // reload or reset settles at once; only a live break is between 0 and 1.
  let seen=cn.mask,last=cn.river.surface,lastFill=cn.fill;
  // Per outlet: null idle, 'armed' behind a breaking seal, or a running front.
  const fronts=mouths.map(()=>null);
  for(const m of mouths)m.level=last;
  function settle(){surge.value=0;tide.dry=false;swim.value.z=0;fronts.fill(null)}
  function noteClears(){
    const added=cn.mask&~seen,lost=seen&~cn.mask;
    seen=cn.mask;
    if(lost)settle();
    for(const [i,{o}] of mouths.entries()){
      if(!((o.bit??7)&added))continue;
      // A bit that arrives already open was restored, not broken.
      if(!(o.jam>0&&o.jam<1)){settle();return}
      if(!surge.value){
        // The river as last drawn, before any of the new water.
        front.value.setScalar(-1e4);
        tide.dry=lastFill<=0;flowBefore.value=lastFill;
        rise.value.setScalar(tide.dry?DRY:last);
        surge.value=1;
      }
      fronts[i]='armed';
    }
  }
  function launch(t){
    // The simulation holds the level while any seal is still breaking.
    if(!fronts.includes('armed')||mouths.some(({o})=>o.jam>0&&o.jam<.6))return;
    for(let i=0;i<fronts.length;i++){
      const f=fronts[i];
      // Earlier fronts carry only their own water once a newer one sets off.
      if(f&&f!=='armed'){f.live=false;rise.value.setComponent(i,last)}
      if(f!=='armed')continue;
      // The last clear is deep enough to swim in, so its front keeps pace with
      // the real fill and has crossed the whole river when that completes.
      const flood=cn.mask===7,ramp=flood?20:tide.dry?3.5:7;
      fronts[i]={at:t,live:true,flood,from:lastFill,end:far[i]+Math.max(TRAIL,ramp)+2};
      span.value.setComponent(i,ramp);
    }
  }
  function runSurge(t){
    launch(t);
    let busy=false;
    for(let i=0;i<fronts.length;i++){
      const f=fronts[i];
      if(!f)continue;
      if(f==='armed'){busy=true;continue}
      const age=t-f.at;
      if(age<0)return settle();
      // Readable beside the outlet, quicker through the distant reaches.
      let run;
      if(f.flood){
        const u=Math.min(1,(cn.fill-f.from)/Math.max(.001,1-f.from));
        run=f.end*u*(.5+.5*u);
      }else run=LEAD*age+Math.max(0,f.end-LEAD*SWEEP)/(SWEEP*SWEEP)*age*age;
      front.value.setComponent(i,run-2);
      if(f.live)rise.value.setComponent(i,cn.river.surface);
      if(run<f.end)busy=true;
    }
    // Finished fronts stay past the end until all are done, so a second
    // break never makes already running water look still again.
    if(!busy)settle();
  }
  // The same heights on the CPU, for the pipes' own splashes.
  function levelAt(x,z){
    if(!surge.value)return cn.river.surface;
    const u=T.MathUtils.clamp(x-map.x0,0,map.w-1.001),v=T.MathUtils.clamp(z-map.z0,0,map.h-1.001);
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*map.w+i,D=map.data,r=rise.value;
    let y=r.w;
    for(let m=0;m<3;m++){
      const at=n=>D[3*n+m],d=(at(k)*(1-a)+at(k+1)*a)*(1-b)+(at(k+map.w)*(1-a)+at(k+map.w+1)*a)*b;
      const s=T.MathUtils.smoothstep(front.value.getComponent(m)-d,-.8,span.value.getComponent(m));
      y=Math.max(y,r.w+(r.getComponent(m)-r.w)*s);
    }
    return y;
  }
  // The body floats on the simulated surface. Where that is already deep enough
  // to float in, lift the drawn water around it as well.
  function carry(p){
    const S=cn.river.surface;swim.value.z=0;
    if(!p||cn.fill<=0||!cn.river.contains(p.x,p.z))return;
    const x=p.x-origin,w=T.MathUtils.smoothstep(S-G.groundAt(x,p.z),.56,.68)*
      (1-T.MathUtils.smoothstep(p.y,S+.1,S+.7));
    swim.value.set(x,p.z,w,S);
  }
  return {mouths,levelAt,update(t,player){
    restoreRange();
    if(cn.mask!==seen)noteClears();
    if(surge.value)runSurge(t);
    if(surge.value)carry(player);
    last=cn.river.surface;lastFill=cn.fill;
    for(const m of mouths)m.level=levelAt(m.x,m.z);
    mesh.visible=cn.fill>0;if(!mesh.visible)return;
    line.value=mesh.position.y=cn.river.surface;clock.value=t;stage.value=cn.fill;
    geo.setDrawRange(0,cn.fill>=1?total:riverEnd);
    for(let i=0;i<mouths.length;i++)running.value.setComponent(i,T.MathUtils.smoothstep(mouths[i].o.jam,.5,.96));
  }};
}

// Keep the transparent river in its original sort slot, with one contiguous
// index range. Only drop whole end rows outside this draw's clip volume.
function riverRanges(mesh,rows,P,{surge,courtRise,courtSwim},line){
  const g=mesh.geometry,m=mesh.material,p=g.attributes.position,i=g.index,xyz=p.array,ids=i.array;
  const total=i.count,apron=rows.at(-1),riverEnd=apron.start;
  // Bound all grid positions, keep the 512-wide vertex keys unique, and
  // check the separately appended apron in its actual Float32 coordinates.
  const {min,max}=apron.box;
  if(T.REVISION!=='160'||!riverEnd||total<=riverEnd||
     !(P.x0>=-255&&P.x1<=255&&P.z0>=-255&&P.z1<=255&&
       min.x>=-256&&max.x<=256&&min.z>=-256&&max.z<=256&&min.y>=-1&&max.y<=1))return ()=>{};
  const mv=new T.Matrix4(),clip=new T.Matrix4(),frustum=new T.Frustum(),compile=m.onBeforeCompile;
  const viewBound=(v,k)=>Math.abs(v)<=(k<12?2:1024),projectionBound=v=>Math.abs(v)<=8;
  const level=v=>v>=18&&v<=21;
  let saved=0;
  function restore(){
    if(saved){g.setDrawRange(0,saved);saved=0}
  }
  mesh.onBeforeRender=function(renderer,scene,camera,geometry,material,group){
    restore(); // Also recover after an interrupted draw, before another eye or update.
    const {start,count}=g.drawRange,caps=renderer.capabilities;
    if(this!==mesh||mesh.onAfterRender!==restore||geometry!==g||material!==m||group||scene.overrideMaterial||
       !caps.isWebGL2||caps.precision!=='highp'||caps.logarithmicDepthBuffer||renderer.xr.isPresenting||
       !camera.isPerspectiveCamera||camera.isArrayCamera||m.precision||m.wireframe||m.displacementMap||
       m.onBeforeCompile!==compile||m.onBeforeRender!==T.Material.prototype.onBeforeRender||
       mesh.castShadow||g.isInstancedBufferGeometry||g.groups.length||g.morphAttributes.position||
       g.attributes.position!==p||p.version||p.array!==xyz||p.itemSize!==3||p.normalized||
       g.index!==i||i.version||i.array!==ids||i.itemSize!==1||i.normalized||i.count!==total||
       start!==0||(count!==total&&count!==riverEnd))return;
    mv.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld);
    const projection=camera.projectionMatrix;
    if(!mv.elements.every(viewBound)||!projection.elements.every(projectionBound))return;
    // Test w +/- x, w +/- y and w only. Ignore near/far and pad by one
    // clip unit for highp rounding in both matrix products (local xyz <= 256).
    const e=clip.multiplyMatrices(projection,mv).elements;
    e[2]=e[6]=e[10]=e[14]=0;e[15]+=1;
    frustum.setFromProjectionMatrix(clip);
    if(surge.value){
      // courtLevel interpolates the rise heights and optional swim height.
      // Relative to riverLevel this is within +/-3 m, plus at most .24
      // of hump. Expand every plane for +/-4 m, including the spill lip.
      const r=courtRise.value,s=courtSwim.value;
      if(!level(line.value)||!level(r.x)||!level(r.y)||!level(r.z)||!level(r.w)||
         !(s.z>=0&&s.z<=1)||s.z&&!level(s.w))return;
      for(const plane of frustum.planes)plane.constant+=4*Math.abs(plane.normal.y);
    }
    let a=0,b=count===total?rows.length:rows.length-1;
    while(a<b&&!frustum.intersectsBox(rows[a].box))a++;
    while(b>a&&!frustum.intersectsBox(rows[b-1].box))b--;
    const end=b===rows.length?total:rows[b].start;
    if(a===0&&end===count)return;
    saved=count;
    // Three r160 skips a negative count after the normal material setup.
    if(a===b)g.setDrawRange(0,-1);
    else g.setDrawRange(rows[a].start,end-rows[a].start);
  };
  mesh.onAfterRender=restore;
  return restore;
}

// The same channel distances on a one-metre grid, for the banks and dry bed.
function* reachTexture({w,h,data}){
  const out=new Uint16Array(w*h*4);
  for(let k=0;k<w*h;k++){if(k%2048===0)yield;for(let m=0;m<3;m++)out[4*k+m]=T.DataUtils.toHalfFloat(data[3*k+m]);}
  const map=new T.DataTexture(out,w,h,T.RGBAFormat,T.HalfFloatType);
  map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map;
}

// Shortest wet path from each broken pipe to every river vertex. Steps only
// cross drawn water cells, so islands and neighbouring bends stay separate.
// Runs once while the river is built.
function* channelReach(pos,index,riverEnd,mouths){
  const n=pos.length/3,reach=new Float32Array(n*3),far=[];
  let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;
  for(let i=0;i<riverEnd;i++){if(i%4096===0)yield;
    const x=pos[3*index[i]],z=pos[3*index[i]+2];
    x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);
  }
  // Two empty cells on every side keep the longest step inside the arrays.
  x0-=2;z0-=2;
  const w=x1-x0+3,h=z1-z0+3,at=new Int32Array(w*h).fill(-1),cell=new Uint8Array(w*h),data=new Float32Array(w*h*3);
  const spot=id=>(pos[3*id+2]-z0)*w+pos[3*id]-x0;
  for(let i=0;i<riverEnd;i+=6){if(i%6144===0)yield;
    cell[spot(index[i])]=1;
    for(let j=0;j<6;j++)at[spot(index[i+j])]=index[i+j];
  }
  // Each step lists the cells it crosses: straight steps need either side.
  const steps=[];
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const cx=sx>0?0:-1,cz=sz>0?0:-1;
    steps.push([sx,sz,cx,cz,cx,cz]);
    steps.push([2*sx,sz,cx,cz,cx+sx,cz],[sx,2*sz,cx,cz,cx,cz+sz]);
  }
  for(const s of [-1,1]){
    const c=s>0?0:-1;
    steps.push([s,0,c,-1,c,-1],[s,0,c,0,c,0],[0,s,-1,c,-1,c],[0,s,0,c,0,c]);
  }
  const plan=steps.map(([dx,dz,ax,az,bx,bz])=>[dz*w+dx,az*w+ax,bz*w+bx,Math.hypot(dx,dz)]);
  for(const [m,{px,pz}] of mouths.entries()){
    const dist=new Float64Array(w*h).fill(1e9),queue=[];
    const add=(k,d)=>{if(d<dist[k]){dist[k]=d;(queue[Math.floor(dist[k])]||=[]).push(k)}};
    let near=1e9;
    for(let k=0;k<at.length;k++){if(k%2048===0)yield;if(at[k]>=0)near=Math.min(near,Math.hypot(k%w+x0-px,Math.floor(k/w)+z0-pz));}
    for(let k=0;k<at.length;k++){if(k%2048===0)yield;if(at[k]>=0){
      const d=Math.hypot(k%w+x0-px,Math.floor(k/w)+z0-pz);
      if(d<near+2.5)add(k,d-near);
    }
    }
    // Every step is at least 1 m, so whole-metre buckets settle in order.
    let last=0;
    for(let b=0;b<queue.length;b++){if(b%4===0)yield;for(const k of queue[b]||[]){
      const d=dist[k];
      if(Math.floor(d)!==b)continue;
      last=Math.max(last,d);
      for(const [to,a,c,len] of plan)if(cell[k+a]&&cell[k+c])add(k+to,d+len);
    }
    }
    far.push(last);
    for(let k=0;k<at.length;k++){if(k%2048===0)yield;if(at[k]>=0)reach[3*at[k]+m]=Math.min(dist[k],last);}
    // Carry the distances a few metres up the banks so sampling never blends
    // with an empty cell at the water's edge.
    for(let pass=0;pass<4;pass++){
      const old=dist.slice();
      for(let k=w+1;k<at.length-w-1;k++){if(k%2048===0)yield;if(old[k]===1e9)
        dist[k]=Math.min(old[k-1],old[k+1],old[k-w],old[k+w],old[k-w-1],old[k-w+1],old[k+w-1],old[k+w+1]);}
    }
    for(let k=0;k<at.length;k++){if(k%2048===0)yield;data[3*k+m]=Math.min(dist[k],last);}
  }
  // The spillway lip duplicates rack points; borrow the nearest river vertex.
  for(let id=0;id<n;id++){if(id%1024===0)yield;
    const x=pos[3*id],z=pos[3*id+2],i=Math.round(x)-x0,j=Math.round(z)-z0;
    if(i>=0&&j>=0&&i<w&&j<h&&at[j*w+i]===id)continue;
    let best=1e9,from=-1;
    for(let b=Math.max(0,j-4);b<=Math.min(h-1,j+4);b++)for(let a=Math.max(0,i-4);a<=Math.min(w-1,i+4);a++){
      const k=at[b*w+a],d=Math.hypot(a+x0-x,b+z0-z);
      if(k>=0&&d<best){best=d;from=k}
    }
    for(let m=0;m<3;m++)reach[3*id+m]=from<0?far[m]||0:reach[3*from+m];
  }
  return {reach,far,map:{x0,z0,w,h,data}};
}
