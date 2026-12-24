// Canopy shares the flumes' small mipmapped ripple field, never their clock.
// The vertex data comes from the *existing* river bed and current grid.
import * as T from './vendor/three.module.min.js';
import {filmMap} from './slide-flow.js?v=0.1013.0-filmA';

export function canopyWater(parent,cn,fall,origin){
  const G=cn.geom,P=G.plateau,grid=G.grid,level=G.levels.water;
  const pos=[],index=[],bed=[],flow=[],wash=[],ids=new Map();
  const grate=cn.grate.pts,clock={value:0},stage={value:0},line={value:0};
  const mouths=(cn.outlets||[cn.culvert]).map(o=>{
    const dx=Math.sin(o.yaw||0),dz=Math.cos(o.yaw||0);
    const length=o.jet??5.9,px=(o.pipeX??o.x)-origin,pz=o.pipeZ??o.z;
    return {o,length,dx,dz,px,pz,x:px+dx*length*.966,z:pz+dz*length*.966};
  });
  const running={value:new T.Vector3()};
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
  for(let z=Math.floor(P.z0);z<P.z1;z++)for(let x=Math.floor(P.x0);x<P.x1;x++){
    const ch=G.channelAt(x+.5,z+.5);
    if(!ch||ch===3||!G.onPlateau(x+.5,z+.5))continue;
    if(Math.min(G.groundAt(x,z),G.groundAt(x+1,z),G.groundAt(x,z+1),G.groundAt(x+1,z+1))>=level)continue;
    const a=vertex(x,z),b=vertex(x+1,z),c=vertex(x,z+1),e=vertex(x+1,z+1);
    index.push(a,c,b,b,c,e);
  }
  const riverEnd=index.length;
  for(let i=0;i<grate.length;i++){
    const [x,z]=grate[i],[a,b]=fall.path[i];
    const j=vertex(x,z,0,true);
    vertex(a,b,fall.lip+.03-level,true);
    if(i)index.push(j-2,j-1,j,j,j-1,j+1);
  }
  const total=index.length,geo=new T.BufferGeometry();
  for(const [name,data,n] of [['position',pos,3],['bed',bed,2],['current',flow,3],['wash',wash,3]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,n));
  geo.setIndex(index);geo.computeVertexNormals();
  const mat=new T.MeshPhongMaterial({color:0xffffff,transparent:true,side:T.DoubleSide,
    depthWrite:false,forceSinglePass:true,specular:0x888f95,shininess:62});
  const ripple=filmMap('summit');
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{riverTime:clock,riverFill:stage,riverLevel:line,riverRipples:{value:ripple},outlets:running});
    const vars='varying vec4 river; varying vec4 drift; varying float apron;\n';
    s.vertexShader=vars+'attribute vec2 bed; attribute vec3 current, wash; uniform vec3 outlets; uniform float riverLevel;\n'+
      s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        river=vec4(position.xz,riverLevel+position.y-bed.x,bed.y);
        drift=vec4(current,dot(wash,outlets));
        apron=max(0.,-position.y);
      `);
    s.fragmentShader=vars+'uniform float riverTime,riverFill; uniform sampler2D riverRipples;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        // Advect in two overlapping short intervals. The UV warp cannot
        // accumulate around a tight bend or snap when the clock wraps.
        vec2 p=river.xy;
        float t=riverTime;
        vec2 v=drift.xy*riverFill;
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
  return {mouths,update(t){
    mesh.visible=cn.fill>0;if(!mesh.visible)return;
    line.value=mesh.position.y=cn.river.surface;clock.value=t;stage.value=cn.fill;
    geo.setDrawRange(0,cn.fill>=1?total:riverEnd);
    for(let i=0;i<mouths.length;i++)running.value.setComponent(i,T.MathUtils.smoothstep(mouths[i].o.jam,.5,.96));
  }};
}
