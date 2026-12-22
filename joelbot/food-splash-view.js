// Food Court shallow play-water. A genuine Blender kit, two batches of
// small moving droplets and translucent ribbons; distant/closed park is idle.
import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';
const limit=x=>Math.max(0,Math.min(1,x));
const ease=x=>(x=limit(x),x*x*(3-2*x));
function ribbons(n,name,vary=false){
  const g=new T.BufferGeometry(),p=new Float32Array(n*18),k=new Float32Array(n*12);
  g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('motion',new T.BufferAttribute(k,2));
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{time:{value:0},amount:{value:0},style:{value:vary?1:0}},
    vertexShader:`
      attribute vec2 motion; varying vec2 q;
      void main(){ q=motion; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
    `,
    fragmentShader:`
      uniform float time,amount,style; varying vec2 q;
      void main(){
        float u=q.x, wave=q.y;
        float f=sin(u*46.-time*(10.+style*3.)+wave*2.);
        float g=sin(u*70.-time*7.5-wave*1.3);
        float sparkle=smoothstep(.70,1.,f);
        float mist=.36+.29*smoothstep(-.55,.62,g)+.25*sparkle;
        vec3 c=mix(vec3(.24,.64,.72),vec3(.87,.99,1.0),.54+.44*sparkle);
        float fade=style>.5?(.40+.62*smoothstep(0.,.28,u)):(1.-.31*smoothstep(.64,1.,u));
        gl_FragColor=vec4(c,amount*mist*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const ob=new T.Mesh(g,m);ob.name=name;ob.frustumCulled=false;ob.renderOrder=3;
  let j=0;
  function put(s,u,phase){const pp=j*3,kk=j*2;p[pp]=s[0];p[pp+1]=s[1];p[pp+2]=s[2];k[kk]=u;k[kk+1]=phase;j++;}
  return {ob,p,k,m,begin(){j=0},write(a,b,c,d,t0,t1,ph0,ph1=ph0){
    put(a,t0,ph0);put(b,t0,ph1);put(d,t1,ph1);put(a,t0,ph0);put(d,t1,ph1);put(c,t1,ph0);
  },commit(keys=false){g.setDrawRange(0,j);g.attributes.position.needsUpdate=true;if(keys)g.attributes.motion.needsUpdate=true}};
}
export function foodSplashView(root,court){
  const state=court.splash,Q=state.plan,[cx,cz]=Q.center,[bx,by,bz]=Q.bucket;
  const group=new T.Group();group.position.set(cx,court.floor.h,cz);group.name='Food Court • splash play';root.add(group);
  const effects=new T.Group();effects.name='Splash playground water (near)';effects.visible=false;group.add(effects);
  let pivot,waterFill,ready=false;
  const bucketWet=new T.Mesh(new T.CircleGeometry(1,22),
    new T.MeshPhongMaterial({color:0x40cfe0,emissive:0x09546d,shininess:120,side:T.DoubleSide,transparent:true,opacity:.86}));
  bucketWet.rotation.x=-Math.PI/2;bucketWet.name='Rising water in bucket';
  // Stream the static kit ahead of an approaching camera. A flat
  // dry fallback is non-interactive, removed only when all essential art exists.
  const flat=new T.Shape();state.outline.forEach(([x,z],i)=>i?flat.lineTo(x,-z):flat.moveTo(x,-z));flat.closePath();
  const waiting=new T.Mesh(new T.ShapeGeometry(flat),new T.MeshPhongMaterial({color:0x2a88a8,shininess:20}));
  waiting.rotation.x=-Math.PI/2;waiting.position.y=.017;waiting.name='Splash floor artwork placeholder';group.add(waiting);
  let fetching=false;
  async function showKit(){
    if(fetching)return;fetching=true;
    await parkAsset('FoodCourtSplash',scene=>{
      pivot=scene.getObjectByName('BucketTip');
      if(!pivot||!scene.getObjectByName('SplashFloorBlue'))throw Error('missing splash assembly, floor or tipping pivot');
      scene.traverse(o=>{if(!o.isMesh)return;o.castShadow=/Molded|cedar|enamel|powder|lemon|resin|rail/i.test(o.name)&&!/inset|veins/.test(o.name);});
      group.add(scene);pivot.add(bucketWet);waterFill=bucketWet;
      group.remove(waiting);waiting.geometry.dispose();waiting.material.dispose();ready=true;
    },'0.595.0-dev');
  }
  const jets=ribbons(Q.jets.length*12*2,'Ground fountain arcs');
  const sheet=ribbons(13*5+26,'Bucket sheet and fill thread',true);
  const splash=ribbons(48,'Animated impact foam necklaces',true);
  for(const x of [jets,sheet,splash])effects.add(x.ob);
  const dropMat=new T.MeshBasicMaterial({color:0xd6fbfb,transparent:true,opacity:.7,depthWrite:false});
  const drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),dropMat,116);
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage);drops.name='Batched splash droplets · near';drops.frustumCulled=false;drops.renderOrder=4;
  effects.add(drops);
  const dummy=new T.Object3D(),padH=.058,deck=Q.deck[4];
  const glint=new T.Mesh(new T.ShapeGeometry(flat),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:{value:0}},
    vertexShader:`varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float time;varying vec2 q;void main(){
      vec2 r=q*.89+vec2(.21,-.12)*time;
      float a=sin(r.x*3.+sin(r.y*2.7+time*.8)*1.5), b=sin(r.y*3.5+sin(r.x*2.8-time*.6)*1.4);
      float m=smoothstep(1.5,2.,a+b)*(.07+.11*smoothstep(.3,1.,sin(q.x*.11-q.y*.42)));
      gl_FragColor=vec4(.70,.96,1.0,m);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }));
  glint.name='Thin intermittent water glints';glint.rotation.x=-Math.PI/2;glint.position.y=.048;glint.renderOrder=1;effects.add(glint);
  function jetPoint(no,t){
    const [x,z,h,ph]=Q.jets[no],a=ph*2.4,travel=.64+.21*Math.sin(ph*4);
    return [x+travel*Math.sin(a)*t,padH+4.6*h*t*(1-t),z+travel*Math.cos(a)*t];
  }
  jets.begin();
  for(let no=0;no<Q.jets.length;no++){
    for(let i=0;i<12;i++){
      const t=i/12,u=(i+1)/12,a=jetPoint(no,t),b=jetPoint(no,u),w=.039+.018*u;
      jets.write([a[0]-w,a[1],a[2]],[a[0]+w,a[1],a[2]],[b[0]-w,b[1],b[2]],[b[0]+w,b[1],b[2]],t,u,no*1.41);
      jets.write([a[0],a[1],a[2]-w],[a[0],a[1],a[2]+w],[b[0],b[1],b[2]-w],[b[0],b[1],b[2]+w],t,u,no*1.41+.2);
    }
  }
  jets.commit(true);
  function ring(x,y,z,r,thickness,phase,n=14){
    for(let i=0;i<n;i++){
      const a=6.2832*i/n,b=6.2832*(i+1)/n,p=(t,s)=>[x+Math.cos(t)*s,y,z+Math.sin(t)*s];
      splash.write(p(a,r),p(a,r+thickness),p(b,r),p(b,r+thickness),i/n,(i+1)/n,phase);
    }
  }
  const boxCenter=new T.Vector3(),direction=new T.Vector3();
  function visibility(camera){
    camera.getWorldDirection(direction);
    boxCenter.copy(group.getWorldPosition(boxCenter)).y+=2;
    boxCenter.sub(camera.position);
    return boxCenter.lengthSq()<77*77&&(boxCenter.lengthSq()<21*21||boxCenter.dot(direction)>-.16*boxCenter.length());
  }
  let lastShot=0,updated=-Infinity;
  return (s,camera)=>{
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
    if(!ready){effects.visible=false;return}
    const on=state.powered();
    // The sculptural bucket remains visible when dry, always settle upright.
    pivot.rotation.x=state.tip;
    waterFill.visible=near&&on&&state.fill>.015;
    if(waterFill.visible){
      waterFill.position.y=-.43+1.025*state.fill;
      const r=.46+.27*state.fill;waterFill.scale.set(r,r,1);
    }
    effects.visible=near&&on;
    if(!effects.visible||s.time<updated+.028&&state.age>=lastShot)return;
    updated=s.time;lastShot=state.age;
    const t=s.time,age=state.cycle,q=state.tip,k=state.spill,tip=age>=18.28&&age<20.65&&k>.025;
    jets.m.uniforms.time.value=t;jets.m.uniforms.amount.value=.79;
    glint.material.uniforms.time.value=t;
    splash.m.uniforms.time.value=t;splash.m.uniforms.amount.value=.73;
    sheet.m.uniforms.time.value=t;sheet.m.uniforms.amount.value=tip?.91:.52;
    let n=0;
    function dot(x,y,z,a,b){
      dummy.position.set(x,y,z);dummy.scale.set(a,b,a);dummy.updateMatrix();drops.setMatrixAt(n++,dummy.matrix);
    }
    for(let i=0;i<Q.jets.length;i++){
      const ph=Q.jets[i][3];
      for(let j=0;j<4;j++){
        const [x,y,z]=jetPoint(i,(t*(.93+ph*.016)+j*.241+ph)%1);
        dot(x,y,z,.027+(j%2)*.012,.043+(j%2)*.021);
      }
    }
    sheet.begin();splash.begin();
    if(tip){
      const sy=by+.63*Math.cos(q)-.79*Math.sin(q),sz=bz+.63*Math.sin(q)+.79*Math.cos(q);
      // Narrow connected body at actual lip, resolving into ropes of water and softer floor splash.
      const y=deck+.085,ez=sz+1.44,dropY=sy-y;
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
      for(let j=0;j<48;j++){
        const v=(t*1.53+j*.183)%1,a=j*2.3999632;
        const r=(.3+1.24*v)*Math.sqrt(k), yy=deck+.10+.73*4*v*(1-v)*Math.sqrt(k);
        dot(bx+Math.cos(a)*r,yy,ez+.23+Math.sin(a)*r*.66,.047+.037*(1-v),.062+.063*(1-v));
      }
      ring(bx,y,ez,.31+.74*((t*2.9)%1),.05,2.4,16);
      ring(bx,y+.007,ez,.50+1.05*((t*2.9+.52)%1),.042,4.4,16);
      ring(bx,padH,ez+2.8,.33+1.15*((t*2.3)%1),.044,6.3,16);
    }else{
      const y0=by+1.19,stop=by-.46+state.fill;
      const no=(o,z)=>[bx+.34+o, z,bz+.014*Math.sin(t*11+z*9)];
      for(let i=0;i<13;i++){
        const a=i/13,b=(i+1)/13,c=y0+(stop-y0)*a,d=y0+(stop-y0)*b;
        sheet.write(no(-.032,c),no(.032,c),no(-.032,d),no(.032,d),a,b,1.5);
      }
      for(let j=0;j<13;j++){
        const id=j,t0=(t*(1+.023*j)+j*.271)%1;
        const [x,y,z]=jetPoint(id,1);
        if(j%2===Math.floor(t*1.8)%2)ring(x,padH,z,.092+.29*t0,.021,1.8*j,7);
        // Never exceed the fixed 48-quad index budget.
        if(j>=10)break;
      }
    }
    sheet.commit(true);splash.commit(true);drops.count=n;drops.instanceMatrix.needsUpdate=true;
  };
}
