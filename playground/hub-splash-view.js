import {tightStaticFrustum} from './works-occlusion.js?v=0.1494.0-dev';
// Hub splash pad: the Blender kit, three GPU-driven water draws and one thin
// wet film. Layout, colliders and the power state live in greybox.js; this
// module only reads them, and submits no water while the pad is off or far away.
import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1560.0-dev';

const G=9.8,LIVE=20;
const limit=x=>Math.max(0,Math.min(1,x));
const instanced=(source,sets)=>{
  const g=new T.InstancedBufferGeometry();
  g.setIndex(source.index);g.setAttribute('position',source.attributes.position);
  for(const [name,size,data] of sets)g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(data),size));
  return g;
};

// Every droplet is a closed-form throw: origin, velocity and time to the deck.
function droplets(plan){
  const [cx,cz]=plan.center,deck=plan.floorY+.012,from=[],speed=[],timing=[],rings=[];
  let seed=6741;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,mix=(a,b)=>a+(b-a)*rnd();
  function drop(x,y,z,vx,vy,vz,size,phase=rnd(),source=0,mark=.25){
    const life=(vy+Math.sqrt(vy*vy+2*G*(y-deck)))/G;
    from.push(x-cx,y,z-cz);speed.push(vx,vy,vz);timing.push(phase,life,size,source);
    if(rnd()<mark)rings.push([x-cx+vx*life,z-cz+vz*life,phase,life,mix(.13,.27)]);
  }
  for(const {a,b,leg} of plan.hoops){
    const half=Math.hypot(b[0]-a[0],b[1]-a[1])/2,ux=(b[0]-a[0])/(2*half),uz=(b[1]-a[1])/(2*half),r=half-plan.tube-.04;
    for(let i=0;i<90;i++){
      // Nine nozzle threads, matching the nine steel nozzles modelled on each hoop.
      const th=Math.PI*(.14+.72*(i%9)/8),s=-Math.cos(th)*r+mix(-.05,.05),n=mix(-.06,.06);
      drop((a[0]+b[0])/2+ux*s-uz*n,leg+Math.sin(th)*r,(a[1]+b[1])/2+uz*s+ux*n,-uz*mix(-.12,.12),-.35,ux*mix(-.12,.12),mix(.017,.025));
    }
  }
  for(const {at,r,h} of plan.mushrooms)for(let i=0;i<60;i++){
    const q=(i+mix(-.3,.3))*Math.PI/30,c=Math.cos(q),s=Math.sin(q),out=mix(.28,.48);
    drop(at[0]+c*r*.98,h-.5*r,at[1]+s*r*.98,c*out,-.08,s*out,mix(.014,.022));
  }
  {
    const {at,r,h}=plan.pole;
    for(let i=0;i<170;i++){
      const arc=i%10,q=arc*Math.PI/5+mix(-.035,.035),out=(arc%2?1.62:1.18)+mix(-.05,.05),up=arc%2?3.72:4.25;
      drop(at[0]+Math.cos(q)*r*.7,h+.03,at[1]+Math.sin(q)*r*.7,Math.cos(q)*out,up+mix(-.08,.08),Math.sin(q)*out,mix(.022,.033),(Math.floor(i/10)+rnd()*.6)/17);
    }
  }
  plan.jets.forEach(([x,z,h],k)=>{
    for(let i=0;i<54;i++){
      const q=rnd()*6.283,out=mix(.02,.24),top=h*(1-1.3*out)*mix(.72,1);
      drop(x,deck+.02,z,Math.cos(q)*out,Math.sqrt(2*G*top),Math.sin(q)*out,mix(.022,.036),rnd(),k+1,.35);
    }
  });
  return {from,speed,timing,rings};
}

export function hubSplashView(live,d,finish){
  const pad=d.splashPad,plan=pad.plan,[cx,cz]=plan.center,O=d.origin,P=d.heights.plaza;
  const root=new T.Group();root.name='Hub splash pad';root.position.set(cx,P,cz);live.add(root);
  const shape=new T.Shape();plan.outline.forEach(([x,z],i)=>i?shape.lineTo(x-cx,cz-z):shape.moveTo(x-cx,cz-z));shape.closePath();
  const waiting=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshPhongMaterial({color:0x1d5f78,shininess:20}));
  waiting.rotation.x=-Math.PI/2;waiting.position.y=plan.floorY;waiting.receiveShadow=true;waiting.name='Splash pad floor placeholder';root.add(waiting);

  const rubber=[];
  parkAsset('HubSplash',kit=>{
    for(const name of ['floor','band','stone','steel','dark','teal','yellow','coral','blue','white'])
      if(!kit.getObjectByName('HubSplash_'+name)?.isMesh)throw Error('Incomplete splash pad kit: '+name);
    kit.traverse(o=>{
      if(!o.isMesh)return;
      const kind=o.name.replace('HubSplash_','');
      o.castShadow=/^(dark|teal|yellow|coral|blue)$/.test(kind);
      if(/^(steel|teal|yellow|coral|blue|white)$/.test(kind)){finish?.visor?.(o.material);o.material.envMapIntensity=kind==='steel'?.9:.5}
      if(o.name==='HubSplash_steel'&&o.geometry.index?.count===28920)tightStaticFrustum(o);
      if(kind==='floor'||kind==='band'){
        finish?.visor?.(o.material);o.material.envMapIntensity=0;
        rubber.push({m:o.material,rough:o.material.roughness});
      }
    });
    root.add(kit);root.remove(waiting);waiting.geometry.dispose();waiting.material.dispose();wetShown=-1;
  },'0.680.0-dev');

  const water=new T.Group();water.name='Splash pad water';water.visible=false;root.add(water);
  const clock={value:0},flow={value:0},press={value:new T.Vector2()};
  const {from,speed,timing,rings}=droplets(plan),reach=new T.Sphere(new T.Vector3(0,1.5,0),10);
  const add=(geometry,options,name,order)=>{
    const m=new T.Mesh(geometry,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,...options}));
    geometry.boundingSphere=reach;m.name=name;m.renderOrder=order;water.add(m);return m;
  };
  const finishColor='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
  add(instanced(new T.PlaneGeometry(2,2),[['origin',3,from],['launch',3,speed],['timing',4,timing]]),{
    uniforms:{time:clock,flow,press},
    vertexShader:`
      uniform float time,flow; uniform vec2 press;
      attribute vec3 origin,launch; attribute vec4 timing;
      varying vec2 q; varying float a;
      void main(){
        float u=fract(time/timing.y+timing.x),t=u*timing.y;
        // A foot over a ground jet turns its column into a low, wide spray.
        float cover=timing.w>1.5?press.y:timing.w>.5?press.x:0.;
        vec3 v=launch*vec3(1.+7.*cover,1.-.62*cover,1.+7.*cover);
        v.y*=mix(.45,1.,flow);
        vec3 p=origin+v*t;p.y-=${(G/2).toFixed(2)}*t*t;
        v.y-=${G.toFixed(2)}*t;
        q=position.xy;
        a=smoothstep(0.,.04,u)*(1.-smoothstep(.93,1.,u))*step(.012,p.y)*smoothstep(timing.x*.7,timing.x*.7+.3,flow);
        vec4 c=modelViewMatrix*vec4(p,1.);
        vec3 along=mat3(modelViewMatrix)*v;
        float pace=length(along);along/=max(pace,.001);
        vec3 side=normalize(cross(along,c.xyz)+vec3(1e-5));
        // Never thinner than about a pixel at long range.
        float w=max(timing.z,-c.z*.0011);
        c.xyz+=side*position.x*w+along*position.y*(w+.026*pace);
        gl_Position=projectionMatrix*c;
      }`,
    fragmentShader:`
      varying vec2 q; varying float a;
      void main(){
        float body=1.-smoothstep(.35,1.,length(q));
        float core=1.-smoothstep(.0,.55,length(q-vec2(-.2,-.25)));
        float o=body*a*.82;
        if(o<.01)discard;
        gl_FragColor=vec4(mix(vec3(.50,.80,.88),vec3(1.),core),o);${finishColor}
      }`
  },'Splash pad droplets',4);

  // Impact rings share the droplet clock. The final slots belong to feet.
  const spot=[],beat=[];
  for(const [x,z,phase,life,size] of rings){spot.push(x,z,size);beat.push(phase,life)}
  for(let i=0;i<LIVE;i++){spot.push(0,0,.6);beat.push(-1e6,-.85)}
  const ringGeometry=instanced(new T.PlaneGeometry(2,2),[['spot',3,spot],['beat',2,beat]]);
  for(const k of ['spot','beat'])ringGeometry.attributes[k].setUsage(T.DynamicDrawUsage);
  add(ringGeometry,{
    uniforms:{time:clock,flow},
    vertexShader:`
      uniform float time,flow; attribute vec3 spot; attribute vec2 beat;
      varying vec2 q; varying float u;
      void main(){
        u=beat.y>0.?fract(time/beat.y+beat.x):(time-beat.x)/-beat.y;
        float shown=step(0.,u)*step(u,1.)*step(.05,flow);
        q=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(spot.x+q.x*spot.z*shown,${(plan.floorY+.012).toFixed(3)},spot.y+q.y*spot.z*shown,1.);
      }`,
    fragmentShader:`
      varying vec2 q; varying float u;
      void main(){
        float r=length(q),w=.25+.70*sqrt(clamp(u,0.,1.));
        float o=(1.-smoothstep(.0,.13,abs(r-w)))*(1.-u)*(1.-u)*.62;
        o+=(1.-smoothstep(.05,.34,r))*(1.-smoothstep(.0,.22,u))*.7;
        if(o<.01)discard;
        gl_FragColor=vec4(.80,.97,1.,o);${finishColor}
      }`
  },'Splash pad ripples',2);

  // Thin falling skirts under the two caps.
  {
    const pos=[],uv=[],index=[];
    for(const {at,r,h} of plan.mushrooms){
      const base=pos.length/3,top=h-.5*r,n=40,m=7;
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
        const a=i/n*Math.PI*2,v=j/m,R=r*.97+.24*Math.sqrt(v)+.02*Math.sin(a*9)*v;
        pos.push(at[0]-cx+Math.cos(a)*R,top+(plan.floorY-top)*v,at[1]-cz+Math.sin(a)*R);uv.push(i/n*r*9,v);
      }
      for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=base+j*(n+1)+i;index.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2)}
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
    add(g,{uniforms:{time:clock,flow},
      vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`
        uniform float time,flow; varying vec2 q;
        void main(){
          float s=sin(q.x*6.2832)*.5+sin(q.x*15.1+1.7)*.5;
          float thread=smoothstep(-.1,.9,s+.35*sin(q.y*13.-time*11.+q.x*4.));
          float o=(.10+.36*thread)*(1.-.55*q.y)*smoothstep(q.y-.12,q.y+.05,flow*1.12);
          gl_FragColor=vec4(mix(vec3(.42,.78,.86),vec3(.96,1.,1.),thread),o);${finishColor}
        }`
    },'Mushroom water skirts',3);
  }
  // A moving film slides toward the two trench drains; dry again after shutdown.
  const drains=plan.drains.map(([x,z])=>new T.Vector2(x-cx,z-cz)),film={value:0};
  {
    const g=waiting.geometry.clone();g.rotateX(-Math.PI/2);g.translate(0,plan.floorY+.008,0);
    add(g,{uniforms:{time:clock,film,drains:{value:drains}},
      vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`
        uniform float time,film; uniform vec2 drains[2]; varying vec2 q;
        void main(){
          vec2 r=q*1.15+vec2(-.20,.05)*time;
          float net=sin(r.x*3.1+sin(r.y*2.6+time*.8)*1.5)+sin(r.y*3.4+sin(r.x*2.7-time*.6)*1.4);
          float near=min(distance(q,drains[0]),distance(q,drains[1]));
          float run=smoothstep(.55,1.,sin(near*8.+time*5.+.6*sin(q.y*5.)))*(1.-smoothstep(.5,2.6,near));
          float o=film*(.04+.17*smoothstep(1.35,2.,net)+.16*run);
          gl_FragColor=vec4(.66,.94,1.,o);${finishColor}
        }`
    },'Splash pad water film',1);
  }

  let wetShown=-1,last=null,slot=0,updated=false;
  const walkers=[{},...pad.players.map(()=>({}))],eye=new T.Vector3();
  function ripple(x,z,time,size){
    const i=rings.length+slot++%LIVE,{spot,beat}=ringGeometry.attributes;
    spot.setXYZ(i,x-cx,z-cz,size);beat.setX(i,time);updated=true;
  }
  // One ripple per step length while moving, or a slow beat while standing.
  function wade(w,x,z,time,size){
    if(w.x===undefined||time<w.t||Math.hypot(x-w.x,z-w.z)>.4||time-w.t>.75){
      w.x=x;w.z=z;w.t=time;ripple(x,z,time,size);
    }
  }
  const cover=[0,0];
  return (s,camera,player)=>{
    const time=s.time,dt=last===null?0:limit(time-last);last=time;
    const on=pad.powered();
    // Loading into a running park starts wet. A live switch-on builds pressure.
    if(dt===0&&!updated&&flow.value===0&&on&&wetShown<0)flow.value=film.value=1;
    flow.value=limit(flow.value+(on?dt/1.6:-dt/.9));
    film.value=limit(film.value+(on?dt/2.4:-dt/9));
    if(Math.abs(film.value-wetShown)>.004||wetShown<0&&rubber.length){
      wetShown=film.value;
      for(const {m,rough} of rubber){
        m.roughness=rough-.36*wetShown;m.envMapIntensity=.34*wetShown;m.color.setScalar(1-.2*wetShown);
      }
    }
    const from=s.free||camera.position;
    eye.set(from.x-O-cx,from.y-P,from.z-cz);
    water.visible=film.value>.002&&eye.lengthSq()<82*82;
    if(!water.visible)return;
    clock.value=time;
    cover[0]=cover[1]=0;
    function touch(w,x,y,z,size){
      if(Math.abs(y-P)>.12||!pad.inside(x,z)){w.x=undefined;return}
      wade(w,x,z,time,size);
      plan.jets.forEach(([jx,jz],i)=>{if(Math.hypot(x-jx,z-jz)<.46)cover[i]=1});
    }
    if(film.value>.3){
      if(player)touch(walkers[0],player.x-O,player.y,player.z,.62);
      pad.players.forEach((a,i)=>{const q=a.lastQ;if(q&&a.shown())touch(walkers[i+1],q.x,q.y,q.z,.46)});
    }
    const k=1-Math.exp(-dt*14);
    press.value.x+=(cover[0]-press.value.x)*k;press.value.y+=(cover[1]-press.value.y)*k;
    if(updated){updated=false;ringGeometry.attributes.spot.needsUpdate=ringGeometry.attributes.beat.needsUpdate=true}
  };
}
