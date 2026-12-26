import * as T from './vendor/three.module.min.js';
// Renderer half of the Splash Heights completion screen. Every weight comes from completion.js, so at zero
// the pose, camera, lights and projection are exactly those of the ordinary flight.
const mix=(a,b,k)=>a+(b-a)*k;
const near=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Left arm thrown up towards the title, right arm swung out low, one knee driven up and the other leg trailing.
export function finalePose(rig,solve){
  return (p,s,smooth)=>{
    const frame=solve(p,s,smooth),f=s.finale,k=f?.pose||0;
    if(!k)return frame;
    const t=f.t,sway=Math.sin(t*1.900),lag=Math.sin(t*1.900-.8),cheer=f.cheer;
    const {pivot,body,head,eyes,limbs}=rig;
    const set=(o,x,y,z)=>o.rotation.set(mix(near(o.rotation.x),x,k),mix(near(o.rotation.y),y,k),mix(near(o.rotation.z),z,k));
    set(pivot,-.12+.018*lag,0,-.21+.022*sway);
    pivot.position.y=mix(pivot.position.y,.65+.018*sway+.05*cheer,k);
    pivot.scale.set(mix(pivot.scale.x,1,k),mix(pivot.scale.y,1,k),mix(pivot.scale.z,1,k));
    set(body,.02,.12,.07+.016*lag);
    set(head,-.06-.05*cheer,.12+.03*lag,.05-.03*sway);
    for(const eye of eyes){
      const blink=Math.max(0,1-Math.abs(t%3.700-3.100)/.075);
      eye.scale.set(mix(eye.scale.x,1.040,k),mix(eye.scale.y,1.080-.97*blink,k),1);
    }
    for(const {side,arm,elbow,leg,knee,ankle} of limbs){
      const up=side>0;
      // Shoulder order is ZXY, so z opens the arm in the plane facing the lens and the elbow folds within it.
      set(arm,up?-.22:.10,0,up?2.500+.06*sway+.16*cheer:-1.050-.08*lag);
      set(elbow,up?-.16:-.22,0,up?-.38-.08*lag:.72+.08*sway);
      arm.scale.y=mix(arm.scale.y,up?1.420:1.300,k);arm.scale.z=mix(arm.scale.z,.86,k);
      arm.position.x=mix(arm.position.x,side*(up?.345:.33),k);arm.position.y=mix(arm.position.y,up?.262:.237,k);arm.position.z=mix(arm.position.z,0,k);
      set(leg,up?.30+.05*lag:-1.250+.05*sway,0,up?.66:-.16);
      set(knee,up?.30:1.700,0,0);
      set(ankle,up?.62:.12,0,up?-.10:.08);
      leg.position.set(mix(leg.position.x,side*.127,k),mix(leg.position.y,-.207,k),mix(leg.position.z,0,k));
      knee.position.y=mix(knee.position.y,-.165,k);ankle.position.y=mix(ankle.position.y,-.165,k);
    }
    const h=f.hover;
    if(h){
      const w=k*h.weight,side=h.side;
      pivot.position.y-=.135*h.dip*w;
      pivot.rotation.z-=side*.255*h.roll*w;
      body.rotation.x+=.21*h.brace*w;
      head.rotation.x+=.32*h.look*w;
      head.rotation.y+=side*.34*h.look*w;
      head.rotation.z+=side*.22*h.roll*w;
      for(const {side:s,arm,elbow,leg,knee,ankle} of limbs){
        const weak=s===side;
        arm.rotation.z=mix(arm.rotation.z,s*(weak?1.19:1.91),h.brace*w);
        arm.rotation.x-=w*(weak?.54:.26)*h.brace;
        elbow.rotation.x-=w*.53*h.brace;
        leg.rotation.x+=w*(weak?-.63:.32)*h.brace;
        knee.rotation.x+=w*((weak?.68:-.58)*h.brace-.36*h.fire);
        ankle.rotation.z+=side*.29*h.roll*w;
      }
    }
    return frame;
  };
}

export function finaleStage(scene,camera,renderer){
  const uniforms={size:{value:new T.Vector2(1,1)},hero:{value:new T.Vector2(.27,.5)},amount:{value:0},clock:{value:0},flash:{value:0},tall:{value:0}};
  // A card just behind Joelbot. Depth keeps him and his jets in full light while it grades the live park behind.
  const card=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,fog:false,
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec2 size,hero;uniform float amount,clock,flash,tall;
    void main(){
      vec2 uv=gl_FragCoord.xy/size,d=(uv-hero)*vec2(size.x/size.y,1.);
      float r=length(d),across=mix(uv.x,1.-uv.y,tall);
      float board=smoothstep(.22,.72,across+.10*(uv.y-.5)*(1.-tall));
      float halo=1.-smoothstep(.10,.80,r);
      vec3 ink=mix(vec3(.012,.115,.29),vec3(.018,.055,.18),board);
      vec3 c=mix(ink,vec3(.02,.52,.68),.72*halo*(1.-.5*board));
      float low=smoothstep(.55,0.,uv.y);
      c=mix(c,vec3(.03,.10,.30),.75*low);
      // Broad light shafts turning slowly behind the helmet.
      float a=atan(d.y,d.x),ray=smoothstep(.15,.95,.5+.5*sin(a*11.+clock*.22))*smoothstep(1.15,.12,r);
      c+=vec3(.10,.34,.38)*ray*(1.-.75*board);
      // Printed dots fade the shafts into the plain ground under the lettering.
      vec2 cell=mat2(.8,-.6,.6,.8)*gl_FragCoord.xy/(size.y*mix(.022,.013,tall));
      float dot0=length(fract(cell)-.5),band=smoothstep(.16,.52,across)*smoothstep(.98,.50,across);
      c+=vec3(.02,.13,.17)*(1.-smoothstep(.30*band,.30*band+.07,dot0))*band;
      float veil=mix(mix(.62,.42,halo)+.24*low,.88,board);
      gl_FragColor=vec4(c+flash*vec3(.55,.42,.22),amount*clamp(veil+.22*ray*(1.-board)+flash*.3,0.,.94));
    }`}));
  card.name='Finale backdrop';card.visible=false;card.frustumCulled=false;card.castShadow=card.receiveShadow=false;card.renderOrder=50;
  scene.add(card);
  const fill=scene.children.find(o=>o.isHemisphereLight),key=scene.children.find(o=>o.isDirectionalLight&&!o.castShadow);
  const rest={fill:fill.intensity,key:key.intensity,at:key.position.clone()};
  const home=new T.Vector3(),aim=new T.Vector3(),ahead=new T.Vector3(),from=new T.Quaternion();
  const lifted=new Map();let lit=false,primed=false;
  // Transparent parts of the figure don't write depth, so draw them after the card.
  function lift(on){
    if(on)for(const name of ['Joelbot','Boot jets'])scene.getObjectByName(name)?.traverse(o=>{
      if(o.isMesh&&!lifted.has(o)&&[].concat(o.material).some(m=>m.transparent)){lifted.set(o,o.renderOrder);o.renderOrder=60}
    });
    else{for(const [o,n] of lifted)o.renderOrder=n;lifted.clear()}
  }
  return (s,player,w,h)=>{
    const f=s.finale;
    if(!f||!(f.cam>0||f.dim>0)){
      if(lit){lit=false;lift(false);fill.intensity=rest.fill;key.intensity=rest.key;key.position.copy(rest.at)}
      // Link the card's shader early in the ride instead of in the launch frame.
      card.visible=!!s.summit&&!primed;
      if(card.visible){primed=true;uniforms.amount.value=0;card.position.set(0,0,-3).applyMatrix4(camera.matrixWorld)}
      return;
    }
    const k=f.cam,tall=camera.aspect<1,a=camera.aspect;
    if(!lit)lit=true;
    lift(true);
    home.copy(camera.position).sub(player);from.copy(camera.quaternion);
    // Head to trailing boot fills most of a wide frame, or the space above the board on a tall one.
    const span=tall?Math.max(4.050,1.950/a):Math.max(2.200,3.350/a),lens=36;
    const reach=span/(2*Math.tan(lens*Math.PI/360))*(1-.045*Math.min(1,f.t/14)-.05*f.hit);
    const yaw0=Math.atan2(home.x,home.z),r0=Math.hypot(home.x,home.z);
    const yaw=yaw0+near(player.face+.36+.05*Math.sin(f.t*.33)-yaw0)*k;
    const r=mix(r0,reach,k),y=mix(home.y,.50,k);
    camera.position.set(player.x+r*Math.sin(yaw),player.y+y,player.z+r*Math.cos(yaw));
    aim.set(player.x,player.y+.80,player.z);
    camera.lookAt(aim);
    camera.quaternion.slerp(from,(1-k)**4);
    if(f.hit>.01)camera.rotateZ(.012*f.hit*Math.sin(f.t*63));
    camera.fov=mix(camera.fov,lens,k);
    camera.setViewOffset(w,h,tall?0:.222*w*f.side,tall?.262*h*f.side:-.015*h*k,w,h);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    const depth=home.copy(aim).sub(camera.position).length()+1.250;
    camera.getWorldDirection(ahead);
    card.visible=f.dim>.002;
    card.position.copy(camera.position).addScaledVector(ahead,depth);card.quaternion.copy(camera.quaternion);
    const high=2.200*depth*Math.tan(camera.fov*Math.PI/360);card.scale.set(high*Math.max(1,a)*2,high*2,1);
    renderer.getDrawingBufferSize(uniforms.size.value);
    uniforms.hero.value.set(tall?.5:.278,tall?.775:.52);uniforms.tall.value=tall?1:0;
    uniforms.amount.value=f.dim;uniforms.clock.value=f.t;uniforms.flash.value=.5*f.hit*f.dim;
    // Borrow the park's soft lights for the portrait. No light is added, so no material has to recompile.
    fill.intensity=rest.fill+.15*f.dim;key.intensity=mix(rest.key,1.900,f.dim);
    ahead.set(Math.sin(yaw+.55),.55,Math.cos(yaw+.55));key.position.copy(rest.at).lerp(ahead.multiplyScalar(6),f.dim);
  };
}
