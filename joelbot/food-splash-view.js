import {tightStaticFrustum} from './works-occlusion.js?v=0.1494.0-dev';
// Food Court shallow play-water. A genuine Blender play set on an authored
// lagoon-scale pad, with five near-only water draws. Everything except the
// tipping sheet runs on the GPU clock; a dry, closed or distant pad is idle.
import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1579.0-dev';
const G=9.8,STEPS=16,CROWN=12,RINGS=28;
// Local centres of the five trench grates in FoodCourtSplash.glb.
const DRAINS=[[-1.25,-9.87],[9.7,-1.35],[7.58,10.19],[-3.18,8.22],[-10.81,3.85]];
const FLOOR=.022,SKIN=.034;
const limit=x=>Math.max(0,Math.min(1,x));
const OUT='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
function ribbons(n,name){
  const g=new T.BufferGeometry(),p=new Float32Array(n*18),k=new Float32Array(n*12);
  g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('motion',new T.BufferAttribute(k,2).setUsage(T.DynamicDrawUsage));
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{time:{value:0},amount:{value:0}},
    vertexShader:`
      attribute vec2 motion; varying vec2 q;
      void main(){ q=motion; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
    `,
    fragmentShader:`
      uniform float time,amount; varying vec2 q;
      void main(){
        float u=q.x, wave=q.y;
        // Falling threads stretch as they speed up; the body thins into them.
        float f=sin(u*u*34.-time*17.+wave*5.+1.3*sin(wave*3.1));
        float g=sin(u*u*21.-time*13.-wave*7.3);
        float thread=smoothstep(.35,1.,.6*f+.5*g);
        float body=.40+.26*smoothstep(-.6,.6,g)+.30*thread;
        vec3 c=mix(vec3(.24,.64,.72),vec3(.90,1.,1.),.46+.52*thread);
        gl_FragColor=vec4(c,amount*body*(.48+.55*smoothstep(0.,.28,u))*(1.-.25*smoothstep(.7,1.,u)));${OUT}
      }
    `
  });
  const ob=new T.Mesh(g,m);ob.name=name;ob.frustumCulled=false;ob.renderOrder=3;
  let j=0;
  function put(s,u,phase){const pp=j*3,kk=j*2;p[pp]=s[0];p[pp+1]=s[1];p[pp+2]=s[2];k[kk]=u;k[kk+1]=phase;j++;}
  return {ob,m,begin(){j=0},write(a,b,c,d,t0,t1,ph0,ph1=ph0){
    put(a,t0,ph0);put(b,t0,ph1);put(d,t1,ph1);put(a,t0,ph0);put(d,t1,ph1);put(c,t1,ph0);
  },commit(){g.setDrawRange(0,j);g.attributes.position.needsUpdate=g.attributes.motion.needsUpdate=true}};
}
const quad=new T.PlaneGeometry(2,2);
function instanced(sets){
  const g=new T.InstancedBufferGeometry();
  g.setIndex(quad.index);g.setAttribute('position',quad.attributes.position);
  for(const [name,size,data] of sets)g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(data),size));
  return g;
}
export function foodSplashView(root,court,finish){
  const state=court.splash,Q=state.plan,[cx,cz]=Q.center,[bx,by,bz]=Q.bucket,deck=Q.deck[4];
  const group=new T.Group();group.position.set(cx,court.floor.h,cz);group.name='Food Court • splash play';root.add(group);
  const effects=new T.Group();effects.name='Splash playground water (near)';effects.visible=false;group.add(effects);
  let pivot,waterFill,ready=false;
  const bucketWet=new T.Mesh(new T.CircleGeometry(1,40),
    new T.MeshPhongMaterial({color:0x40cfe0,emissive:0x09546d,shininess:120,side:T.DoubleSide,transparent:true,opacity:.86}));
  bucketWet.rotation.x=-Math.PI/2;bucketWet.name='Rising water in bucket';
  // Stream the static kit ahead of an approaching camera. A flat
  // dry fallback is non-interactive, removed only when all essential art exists.
  const flat=new T.Shape();state.outline.forEach(([x,z],i)=>i?flat.lineTo(x,-z):flat.moveTo(x,-z));flat.closePath();
  const waiting=new T.Mesh(new T.ShapeGeometry(flat),new T.MeshPhongMaterial({color:0x1b7aa4,shininess:20}));
  waiting.rotation.x=-Math.PI/2;waiting.position.y=.017;waiting.name='Splash floor artwork placeholder';group.add(waiting);
  let fetching=false,wetShown=-1;
  const surface=[];
  async function showKit(){
    if(fetching)return;fetching=true;
    await parkAsset('FoodCourtSplash',scene=>{
      pivot=scene.getObjectByName('BucketTip');
      if(!pivot||!['SplashFloorBlue','SplashFloorInlay','SplashPadTrim','SplashPadGrate'].every(n=>scene.getObjectByName(n)?.isMesh))
        throw Error('missing splash assembly, floor, edging or tipping pivot');
      scene.traverse(o=>{if(!o.isMesh)return;o.castShadow=/Molded|cedar|enamel|powder|lemon|resin|rail/i.test(o.name)&&!/inset|veins/.test(o.name);});
      for(const n of ['SplashFloorBlue','SplashFloorInlay']){
        const m=scene.getObjectByName(n).material;
        for(const k of ['map','normalMap'])if(m[k])m[k].anisotropy=4;
        finish?.visor?.(m);m.envMapIntensity=0;surface.push({m,rough:m.roughness});
      }
      const metal=scene.getObjectByName('SplashPadGrate').material;finish?.visor?.(metal);metal.envMapIntensity=.9;
      for(const [name,count] of [['SplashPadGrate',22584],['Splash_mesh_·_Golden_safety_rail',14760],['Splash_mesh_·_Golden_rope_braid',12456]]){
        const m=scene.getObjectByName(name);if(m?.isMesh&&m.geometry.index?.count===count){m.userData.exactTight1216=name;tightStaticFrustum(m);}
      }
      group.add(scene);pivot.add(bucketWet);waterFill=bucketWet;
      group.remove(waiting);waiting.geometry.dispose();waiting.material.dispose();ready=true;
    },'0.1272.0-dev');
  }

  // ---- water. One seeded, closed-form throw per droplet ----
  let seed=5077;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,mix=(a,b)=>a+(b-a)*rnd();
  const clock={value:0},flow={value:0},film={value:0},spill={value:0},foot={value:new T.Vector3()};
  const reach=new T.Sphere(new T.Vector3(0,2.5,0),14);
  function add(geometry,options,name,order){
    const m=new T.Mesh(geometry,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,...options}));
    geometry.boundingSphere=reach;m.name=name;m.renderOrder=order;effects.add(m);return m;
  }
  const origin=[],launch=[],timing=[],spot=[],beat=[];
  function drop(x,y,z,vx,vy,vz,size,kind,to,mark=0,phase=rnd()){
    const life=(vy+Math.sqrt(vy*vy+2*G*Math.max(0,y-to)))/G;
    origin.push(x,y,z);launch.push(vx,vy,vz);timing.push(phase,life,size,kind);
    if(rnd()<mark){spot.push(x+vx*life,to+.004,z+vz*life,mix(.12,.25));beat.push(phase,life,kind)}
  }
  // The same thirteen arcs as before, as ballistic throws.
  const jets=Q.jets.map(([x,z,h,ph])=>{
    const a=ph*2.4,travel=.64+.21*Math.sin(ph*4),up=Math.sqrt(2*G*1.15*h),life=2*up/G;
    return {x,z,up,life,vx:travel*Math.sin(a)/life,vz:travel*Math.cos(a)/life,ph};
  });
  for(const j of jets)for(let i=0;i<44;i++){
    const k=mix(.90,1.035),q=rnd()*6.283,o=.17*Math.sqrt(rnd());
    drop(j.x,SKIN+.02,j.z,j.vx*k+Math.cos(q)*o,j.up*k,j.vz*k+Math.sin(q)*o,mix(.015,.031),0,SKIN,.34);
  }
  {
    // The bucket's slug breaks on the deck, and part of it runs off the front.
    const ez=bz+.70+1.44;
    for(let i=0;i<84;i++){
      const q=i*2.3999632,o=mix(.5,2.3);
      drop(bx+Math.cos(q)*mix(.05,.4),deck+.08,ez+Math.sin(q)*mix(.05,.3),Math.cos(q)*o,mix(1.5,4.1),Math.sin(q)*o*.7,mix(.026,.052),1,deck+.04);
    }
    for(let i=0;i<34;i++)drop(mix(.42,1.22),deck+.03,.42,mix(-.2,.2),mix(0,.7),mix(.7,1.9),mix(.022,.044),1,SKIN,.6);
    for(let i=0;i<14;i++){const q=i*2.4,o=mix(.1,.75);spot.push(bx+Math.cos(q)*o,deck+.05,ez+Math.sin(q)*o*.8,mix(.24,.5));beat.push(rnd(),mix(.4,.6),1)}
  }
  const firstStep=timing.length/4,firstRing=beat.length/3;
  for(let i=0;i<STEPS*CROWN;i++){origin.push(0,0,0);launch.push(0,0,0);timing.push(-1e6,1,.02,2)}
  for(let i=0;i<RINGS;i++){spot.push(0,0,0,.1);beat.push(-1e6,1,2)}
  const motion='float u=KIND>1.5?(time-PHASE)/LIFE:fract(time/LIFE+PHASE);\nfloat gate=KIND>1.5?step(0.,u)*step(u,1.):KIND>.5?spill:smoothstep(PHASE*.7,PHASE*.7+.3,flow);\n';
  const timed=(phase,life,kind)=>motion.replaceAll('PHASE',phase).replaceAll('LIFE',life).replaceAll('KIND',kind);

  const dropGeometry=instanced([['origin',3,origin],['launch',3,launch],['timing',4,timing]]);
  add(dropGeometry,{
    uniforms:{time:clock,flow,spill,foot},
    vertexShader:`
      uniform float time,flow,spill; uniform vec3 foot;
      attribute vec3 origin,launch; attribute vec4 timing;
      varying vec2 q; varying float a;
      void main(){
        ${timed('timing.x','timing.y','timing.w')}
        q=position.xy;a=gate*smoothstep(0.,.05,u)*(1.-smoothstep(.93,1.,u));
        if(a<.004){gl_Position=vec4(2.,2.,2.,1.);return;}
        float t=u*timing.y;vec3 v=launch;
        if(timing.w<.5){
          // A foot over a ground jet turns its column into a low, wide spray.
          float cover=foot.z*(1.-smoothstep(.26,.5,distance(origin.xz,foot.xy)));
          v*=vec3(1.+3.2*cover,(1.-.6*cover)*mix(.45,1.,flow),1.+3.2*cover);
        }
        vec3 p=origin+v*t;p.y-=${(G/2).toFixed(2)}*t*t;v.y-=${G.toFixed(2)}*t;
        a*=step(${(FLOOR+.004).toFixed(3)},p.y);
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
        float o=(1.-smoothstep(.35,1.,length(q)))*a*.82;
        if(o<.01)discard;
        float core=1.-smoothstep(.0,.55,length(q-vec2(-.2,-.25)));
        gl_FragColor=vec4(mix(vec3(.50,.80,.88),vec3(1.),core),o);${OUT}
      }`
  },'Splash playground droplets',5);

  // Coherent glassy core of each fountain, breaking up into the droplets.
  {
    const path=[],flowing=[],key=[],index=[],n=18;
    jets.forEach((j,k)=>{
      const base=path.length/3;
      for(let i=0;i<=n;i++)for(const side of [-1,1]){
        const t=i/n*j.life;
        path.push(j.x,SKIN,j.z);flowing.push(j.vx,j.up,j.vz);key.push(t,side,i/n,k*1.41);
      }
      for(let i=0;i<n;i++){const a=base+2*i;index.push(a,a+1,a+2,a+2,a+1,a+3)}
    });
    const g=new T.BufferGeometry();g.setIndex(index);
    g.setAttribute('position',new T.Float32BufferAttribute(path,3));
    g.setAttribute('launch',new T.Float32BufferAttribute(flowing,3));
    g.setAttribute('key',new T.Float32BufferAttribute(key,4));
    add(g,{
      uniforms:{time:clock,flow,foot},
      vertexShader:`
        uniform float time,flow; uniform vec3 foot; attribute vec3 launch; attribute vec4 key; varying vec3 q;
        void main(){
          float cover=foot.z*(1.-smoothstep(.26,.5,distance(position.xz,foot.xy)));
          vec3 v=launch;v.y*=(1.-.8*cover)*mix(.45,1.,flow);
          float t=key.x*v.y/launch.y;
          vec3 p=position+v*t;p.y-=${(G/2).toFixed(2)}*t*t;v.y-=${G.toFixed(2)}*t;
          vec4 c=modelViewMatrix*vec4(p,1.);
          vec3 side=normalize(cross(mat3(modelViewMatrix)*v,c.xyz)+vec3(1e-5));
          float pulse=1.+.22*sin(key.z*24.-time*15.+key.w)+.12*sin(key.z*51.-time*23.);
          c.xyz+=side*key.y*max(-c.z*.0012,(.024+.040*key.z)*pulse);
          q=vec3(key.y,key.z,key.w);gl_Position=projectionMatrix*c;
        }`,
      fragmentShader:`
        uniform float time,flow; varying vec3 q;
        void main(){
          float across=1.-q.x*q.x,travel=q.y*31.-time*15.+q.z;
          float bead=smoothstep(-.35,.75,sin(travel)+.45*sin(travel*1.83+q.x*2.));
          float o=flow*across*mix(.62,.62*bead,smoothstep(.12,.55,q.y))*(1.-smoothstep(.62,1.,q.y));
          if(o<.01)discard;
          float glint=smoothstep(.72,1.,1.-abs(q.x+.28))*(.55+.45*bead);
          gl_FragColor=vec4(mix(vec3(.46,.79,.88),vec3(1.),glint),o);${OUT}
        }`
    },'Ground fountain streams',4);
  }

  // Impact ripples share the droplet clock. The final slots belong to feet.
  const ringGeometry=instanced([['spot',4,spot],['beat',3,beat]]);
  add(ringGeometry,{
    uniforms:{time:clock,flow,spill},
    vertexShader:`
      uniform float time,flow,spill; attribute vec4 spot; attribute vec3 beat;
      varying vec2 q; varying vec2 w;
      void main(){
        ${timed('beat.x','beat.y','beat.z')}
        q=position.xy;w=vec2(u,gate);
        if(gate<.01){gl_Position=vec4(2.,2.,2.,1.);return;}
        gl_Position=projectionMatrix*modelViewMatrix*vec4(spot.x+q.x*spot.w,spot.y,spot.z+q.y*spot.w,1.);
      }`,
    fragmentShader:`
      varying vec2 q; varying vec2 w;
      void main(){
        float r=length(q),u=clamp(w.x,0.,1.),front=.22+.70*sqrt(u);
        float lead=1.-smoothstep(0.,.11,abs(r-front)),wake=1.-smoothstep(0.,.10,abs(r-front*.62));
        float o=(lead*.66+wake*.30)*(1.-u)*(1.-u);
        o+=(1.-smoothstep(.05,.32,r))*(1.-smoothstep(.0,.2,u))*.66;
        o*=w.y;if(o<.01)discard;
        gl_FragColor=vec4(.80,.97,1.,o);${OUT}
      }`
  },'Splash playground ripples',2);
  for(const a of [...['origin','launch','timing'].map(k=>dropGeometry.attributes[k]),ringGeometry.attributes.spot,ringGeometry.attributes.beat])a.setUsage(T.DynamicDrawUsage);

  // One moving film over the scales and down both chutes, sharing a draw.
  {
    const g=new T.ShapeGeometry(flat),pos=[],way=[],index=[...g.index.array],p=g.attributes.position;
    for(let i=0;i<p.count;i++){pos.push(p.getX(i),SKIN-.004,-p.getY(i));way.push(p.getX(i),-p.getY(i),0)}
    for(const {x,z,e} of state.chutes){
      const base=pos.length/3,n=28,m=6;let along=0,last=null;
      for(let j=0;j<=n;j++){
        const v=z+.02+(e-z-.02)*j/n,y=state.chuteTop(z,e,v);if(last!==null)along+=Math.hypot((e-z)/n,y-last);last=y;
        for(let i=0;i<=m;i++){const s=(i/m-.5)*1.12;pos.push(x+s,y+.024+.09*Math.max(0,Math.abs(s)-.42),v);way.push(s,along,1)}
      }
      for(let j=0;j<n;j++)for(let i=0;i<m;i++){const a=base+j*(m+1)+i;index.push(a,a+m+1,a+1,a+1,a+m+1,a+m+2)}
    }
    g.dispose();
    const sheet=new T.BufferGeometry();sheet.setIndex(index);
    sheet.setAttribute('position',new T.Float32BufferAttribute(pos,3));sheet.setAttribute('way',new T.Float32BufferAttribute(way,3));
    add(sheet,{
      uniforms:{time:clock,film,flow,drains:{value:DRAINS.map(q=>new T.Vector2(...q))}},
      vertexShader:`
        attribute vec3 way; varying vec3 q,eye;
        void main(){q=way;eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`
        uniform float time,film,flow; uniform vec2 drains[5]; varying vec3 q,eye;
        void main(){
          vec3 c;float o;
          if(q.z>.5){
            // Thin running threads, quicker down the steep middle.
            float a=sin(q.x*21.+.9*sin(q.y*1.9-time*4.))+.6*sin(q.x*37.-.7*sin(q.y*2.7-time*6.));
            float b=smoothstep(.1,1.,sin(q.y*6.5-time*15.+q.x*5.+a));
            o=flow*(.10+.20*smoothstep(.55,1.5,a)+.16*b)*(1.-smoothstep(.42,.56,abs(q.x)));
            c=mix(vec3(.60,.90,.96),vec3(1.),b*.7);
          }else{
            vec2 p=q.xy;float t=time;
            vec2 g=vec2(.8,.6)*cos(dot(p,vec2(4.4,3.3))-t*2.1)*.050
              +vec2(-.5,.86)*cos(dot(p,vec2(-3.9,6.7))-t*2.7+sin(p.x*1.3))*.042
              +vec2(.96,-.28)*cos(dot(p,vec2(10.6,-3.1))-t*3.9+sin(p.y*2.1+t*.5))*.030;
            vec3 n=normalize(vec3(-g.x,1.,-g.y)),v=normalize(eye);
            float sky=pow(1.-max(dot(n,v),0.),4.),sun=pow(max(dot(reflect(-v,n),normalize(vec3(.42,.80,.43))),0.),70.);
            vec2 r=p*1.05+vec2(-.16,.07)*t;
            float net=sin(r.x*3.1+sin(r.y*2.6+t*.8)*1.5)+sin(r.y*3.4+sin(r.x*2.7-t*.6)*1.4);
            float near=9.;for(int i=0;i<5;i++)near=min(near,distance(p,drains[i]));
            float run=smoothstep(.55,1.,sin(near*8.+t*5.+.7*sin(p.y*5.+p.x*2.)))*(1.-smoothstep(.5,2.7,near));
            o=film*min(.72,.035+.15*smoothstep(1.35,2.,net)+.14*run+.34*sky+.55*sun);
            c=mix(vec3(.64,.92,1.),vec3(1.,.99,.95),clamp(sun*1.6,0.,1.));
          }
          gl_FragColor=vec4(c,o);${OUT}
        }`
    },'Splash playground water film',1);
  }
  const sheet=ribbons(13*5+13,'Bucket sheet and fill thread');effects.add(sheet.ob);

  // ---- feet ----
  let slot=0,ring=0,rested=-Infinity;
  function touched(a,from,count){a.addUpdateRange(from*a.itemSize,count*a.itemSize);a.needsUpdate=true}
  function ripple(x,y,z,time,size,life){
    const i=firstRing+ring++%RINGS,{spot,beat}=ringGeometry.attributes;
    spot.setXYZW(i,x,y,z,size);beat.setXYZ(i,time,life,2);touched(spot,i,1);touched(beat,i,1);
  }
  function crown({time,x,y,z,force,face}){
    const {origin,launch,timing}=dropGeometry.attributes,first=firstStep+slot++%STEPS*CROWN;
    const y0=y+(y<.05?SKIN:.03),fx=Math.sin(face)*.55*force,fz=Math.cos(face)*.55*force;
    for(let i=0;i<CROWN;i++){
      const a=(i+Math.random()*.8)/CROWN*6.283,o=(.45+.75*Math.random())*force,up=(1.15+1.25*Math.random())*Math.sqrt(force);
      origin.setXYZ(first+i,x+Math.cos(a)*.09,y0,z+Math.sin(a)*.09);
      launch.setXYZ(first+i,Math.cos(a)*o+fx,up,Math.sin(a)*o+fz);
      timing.setXYZW(first+i,time,2*up/G,(.011+.013*Math.random())*(.8+.25*force),2);
    }
    for(const a of [origin,launch,timing])touched(a,first,CROWN);
    if(y<.3){ripple(x,y0+.003,z,time,.30*Math.sqrt(force),.42);ripple(x,y0+.003,z,time+.05,.62*Math.sqrt(force),.95)}
    rested=time;
  }

  const boxCenter=new T.Vector3(),direction=new T.Vector3();
  function visibility(camera){
    camera.getWorldDirection(direction);
    boxCenter.copy(group.getWorldPosition(boxCenter)).y+=2;
    boxCenter.sub(camera.position);
    return boxCenter.lengthSq()<77*77&&(boxCenter.lengthSq()<21*21||boxCenter.dot(direction)>-.16*boxCenter.length());
  }
  let last=null,head=0,wet=0;const supply=state.frame;
  return (s,camera,player)=>{
    state.frame(s.time,s.resetId);
    const near=visibility(camera);
    // An elevated camera can see the deck before entering the effects
    // radius. Keep splash timing, triggers and water work at the old range.
    if(!fetching){
      const photo=s.free;
      if(near||(boxCenter.lengthSq()<132*132&&boxCenter.dot(direction)>.60*boxCenter.length())||
          (photo&&group.getWorldPosition(boxCenter).distanceToSquared(photo)<132*132))showKit();
    }
    if(ready&&near&&!state.artReady)state.enable();
    if(!ready){effects.visible=false;state.steps.length=0;return}
    const on=state.powered(),t=s.time;
    // The opening montage dresses the pad as running for single draws. It
    // must not advance or leave behind the live supply pressure.
    const staged=state.frame!==supply;
    if(!staged){
      const dt=last===null?0:limit(t-last);
      // Loading into a running park starts wet. A live switch-on builds pressure.
      if(last===null&&on)head=wet=1;
      last=t;head=limit(head+(on?dt/1.4:-dt/.8));wet=limit(wet+(on?dt/2.2:-dt/8));
    }
    flow.value=staged?1:head;film.value=staged?1:wet;spill.value=on?state.spill:0;
    if(Math.abs(film.value-wetShown)>.004||film.value!==wetShown&&(film.value===0||film.value===1)){
      wetShown=film.value;
      for(const {m,rough} of surface){m.roughness=rough-.36*wetShown;m.envMapIntensity=.32*wetShown;m.color.setScalar(1-.17*wetShown)}
    }
    // The sculptural bucket remains visible when dry, always settle upright.
    pivot.rotation.x=state.tip;
    waterFill.visible=near&&on&&state.fill>.015;
    if(waterFill.visible){
      waterFill.position.y=-.43+1.025*state.fill;
      const r=.46+.27*state.fill;waterFill.scale.set(r,r,1);
    }
    effects.visible=near&&film.value>.002;
    if(!effects.visible){state.steps.length=0;return}
    clock.value=t;
    if(!staged){
      for(const step of state.steps)crown(step);
      const wading=on&&player&&!s.airborne&&state.wetAt(player);
      const px=wading?player.x-state.origin-cx:0,pz=wading?player.z-cz:0;
      if(rested>t)rested=t;
      // A slow ring while standing still. Moving feet report their own contacts.
      if(wading&&t-rested>.85&&player.y<court.floor.h+.12){ripple(px,SKIN+.003,pz,t,.52,1.1);rested=t}
      foot.value.set(px,pz,wading&&player.y<court.floor.h+.12?1:0);
    }
    state.steps.length=0;
    const age=state.cycle,q=state.tip,k=state.spill,tip=age>=18.28&&age<20.65&&k>.025;
    sheet.ob.visible=on;if(!on)return;
    sheet.m.uniforms.time.value=t;sheet.m.uniforms.amount.value=tip?.95:.58;
    sheet.begin();
    if(tip){
      const sy=by+.63*Math.cos(q)-.79*Math.sin(q),sz=bz+.63*Math.sin(q)+.79*Math.cos(q);
      // Narrow connected body at actual lip, resolving into ropes of water and softer floor splash.
      const dropY=sy-deck-.05;
      for(let j=0;j<5;j++){
        const u=j/4-.5;
        const point=(v,side)=>{
          const travel=sz+v*(.47+.97*v);
          const spread=.93+.98*v*v;
          return [bx+u*spread+side*(.095+.15*v)*Math.sqrt(k),sy-dropY*v*v,travel+Math.sin(v*9+u*5+t*4)*v*.1];
        };
        for(let i=0;i<13;i++){
          const c=i/13,d=(i+1)/13;
          sheet.write(point(c,-1),point(c,1),point(d,-1),point(d,1),c,d,j*.9,j*.9+1.9);
        }
      }
    }else{
      const y0=by+1.19,stop=by-.46+state.fill;
      const no=(o,z)=>[bx+.34+o, z,bz+.014*Math.sin(t*11+z*9)];
      for(let i=0;i<13;i++){
        const a=i/13,b=(i+1)/13,c=y0+(stop-y0)*a,d=y0+(stop-y0)*b;
        sheet.write(no(-.032,c),no(.032,c),no(-.032,d),no(.032,d),a,b,1.5);
      }
    }
    sheet.commit();
  };
}
