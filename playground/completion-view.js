import * as T from './vendor/three.module.min.js';
// Renderer half of the Splash Heights completion screen.
const mix=(a,b,k)=>a+(b-a)*k;
const PUSH=.415,TAKEOFF=.505,BLACK=1.85,SETTLE=1.66;
const LIFT=19,GRAVITY=16,BRAKE=1.10;
const STANDOFF=28.5,PLAZA_EYE=.55;
const clamp=T.MathUtils.clamp;
function ease(u,a,b){
  const x=clamp((u-a)/(b-a),0,1);
  return x*x*x*(10+x*(6*x-15));
}
// Integral of a smoothstep velocity ramp. Subtract a second ramp to
// decelerate to rest, with zero acceleration at both ends.
function ramp(u,a,b){
  const x=clamp((u-a)/(b-a),0,1);
  return (b-a)*x*x*x*(1-.5*x)+Math.max(0,u-b);
}
function travel(u,a,b,c,d){
  if(u>=d)return 1;
  return (ramp(u,a,b)-ramp(u,c,d))/((c+d-a-b)/2);
}
const near=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Left arm thrown up towards the title, right arm swung out low, one knee driven up and the other leg trailing.
export function finalePose(rig,solve,entrance){
  const start=new T.Vector3(),gate=new T.Vector3(),normal=new T.Vector3();
  let facing=0;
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
    const {root}=rig;
    if(!f.departing){
      start.copy(root.position);facing=root.rotation.y;
    }else{
      const u=f.out;
      const panel=entrance();
      panel.getWorldPosition(gate);
      panel.getWorldDirection(normal);
      const dx=gate.x-start.x,dz=gate.z-start.z,distance=Math.hypot(dx,dz);
      const course=Math.atan2(dx,dz);
      // A single push through the boot extension. Coast over the lintel
      // towards the landing pad, with constant gravity after release.
      const flight=ramp(u,PUSH,TAKEOFF),air=Math.max(0,u-TAKEOFF);
      const speed=(distance+6.5)/ramp(BLACK,PUSH,TAKEOFF);
      root.position.copy(start);
      root.position.x+=speed*flight*dx/distance;
      root.position.z+=speed*flight*dz/distance;
      root.position.y+=LIFT*flight-.5*GRAVITY*air*air;
      f.launch=start;f.course=course;f.speed=speed;f.range=distance;f.gate=gate;f.normal=normal;

      // Fold at the hips and gather both boots. Hold the compression
      // while the visor picks up the destination, then drive hands first.
      const load=smooth(u/.265),push=smooth((u-.375)/.09);
      const reach=smooth((u-.355)/.155),float=smooth((u-.61)/.65);
      const fall=smooth((u-1.18)/.66),spot=smooth((u-.81)/.84);
      f.heading=root.rotation.y=facing+near(course-facing)*load-.12*load+.58*reach-.46*float;
      pivot.position.y=mix(pivot.position.y,.375,load)+.275*push;
      pivot.rotation.set(mix(pivot.rotation.x,.14,load)+.05*push+.16*float-.13*fall,
        0,mix(pivot.rotation.z,-.045,load)+.115*reach-.16*float+.13*fall);
      body.rotation.set(mix(body.rotation.x,.56,load)-.67*reach+.16*float+.055*fall,
        mix(body.rotation.y,-.12,load)+.30*reach-.29*float+.13*fall,
        mix(body.rotation.z,.04,load)-.09*reach+.10*float-.05*fall);
      head.rotation.set(mix(head.rotation.x,-.56,load)-.41*smooth((u-.24)/.125)+.53*reach+.57*spot+.12*fall,
        mix(head.rotation.y,-.06,load)-.08*reach-.11*spot,mix(head.rotation.z,0,load));
      for(const {side,arm,elbow,leg,knee,ankle} of limbs){
        const lead=side>0;
        const kick=smooth((u-(lead?.392:.378))/.084);
        const tuck=smooth((u-(lead?.61:.68))/.53);
        const extend=smooth((u-(lead?1.29:1.17))/.62);
        const coil=load*(1-kick);
        leg.position.x+=side*.043*coil;
        leg.position.z+=.065*coil;
        knee.position.y=ankle.position.y=-.165-.027*coil;
        // Split the knees and keep the soles level under the crouch.
        leg.rotation.set(mix(leg.rotation.x,lead?-1.51:-1.32,load)+(lead?1.24:1.58)*kick
          -(lead?1.25:.36)*tuck+(lead?.91:.28)*extend,0,
          mix(leg.rotation.z,side*.38,load)+side*(-.07*kick+.105*tuck-.13*extend));
        knee.rotation.set(mix(knee.rotation.x,lead?2.26:2.33,load)-(lead?2.13:2.25)*kick
          +(lead?1.42:.89)*tuck-(lead?1.18:.49)*extend,0,0);
        ankle.rotation.set(mix(ankle.rotation.x,lead?-.89:-1.15,load)+(lead?1.10:1.22)*kick
          -(lead?.39:.63)*tuck+(lead?.23:.33)*extend,0,mix(ankle.rotation.z,-side*.19,load)*(1-kick));
        const swing=smooth((u-(lead?.35:.38))/.15);
        const spread=smooth((u-.60)/.74);
        arm.rotation.set(mix(arm.rotation.x,.75,load)-(lead?2.05:.38)*swing
          +(lead?1.18:-.32)*spread-(lead?.21:.44)*fall,0,
          mix(arm.rotation.z,side*.82,load)+side*((lead?.48:.07)*swing+(lead?.56:.20)*spread+(lead?-.58:.98)*fall));
        elbow.rotation.set(mix(elbow.rotation.x,-.83,load)-(lead?.09:-.13)*swing
          +(lead?.75:.46)*spread+.10*fall,0,mix(elbow.rotation.z,-side*.16,load)+side*.23*spread);
        arm.scale.y=mix(arm.scale.y,1.21,load)+.10*swing;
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
  const portrait=camera.clone(false);
  const level=new T.Euler(0,0,0,'YXZ');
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
      if(lit){
        lit=false;lift(false);fill.intensity=rest.fill;key.intensity=rest.key;key.position.copy(rest.at);
        // A resize during the lock must not leave the old aspect on the next shot.
        if(w&&h&&camera.aspect!==w/h){camera.aspect=w/h;camera.updateProjectionMatrix()}
      }
      // Link the card's shader early in the ride instead of in the launch frame.
      card.visible=!!s.summit&&!primed;
      if(card.visible){primed=true;uniforms.amount.value=0;card.position.set(0,0,-3).applyMatrix4(camera.matrixWorld)}
      return;
    }
    if(f.departing){
      // Begin at the exact asymmetric results lens.
      camera.copy(portrait,false);
      // Keep the portrait grade covering the full viewport until it clears.
      const u=f.out,open=T.MathUtils.smoothstep(u,0,.21);
      uniforms.amount.value=f.dim*(1-open);
      card.visible=uniforms.amount.value>.002;
      if(u>0){
        const start=f.launch,eye=portrait.position,{gate,normal}=f;
        const dx=eye.x-start.x,dz=eye.z-start.z,r0=Math.hypot(dx,dz);
        // Take the same short way round as the original eye-to-gate pan.
        // Start on the brace, build speed through release, coast to rest.
        const from=Math.atan2(dx,dz),turn=travel(u,0,.33,1.01,SETTLE);
        const yaw=from+near(Math.atan2(normal.x,normal.z)-from)*turn;
        const dolly=f.speed*(BRAKE+SETTLE-PUSH-TAKEOFF)/2;
        const along=dolly*travel(u,PUSH,TAKEOFF,BRAKE,SETTLE);
        const pull=travel(u,.21,.66,1.12,1.39);
        const run=f.range-dolly,radius=mix(r0,STANDOFF-run,pull);
        // End square to the actual panel, even after an off-centre exit.
        const square=ease(u,.75,SETTLE),drop=travel(u,.28,.90,1.04,SETTLE);
        const low=gate.y-10.05+PLAZA_EYE; // sign at 18.05, plaza at 8
        camera.position.set(start.x+along*Math.sin(f.course)+radius*Math.sin(yaw),
          mix(eye.y,low,drop),start.z+along*Math.cos(f.course)+radius*Math.cos(yaw));
        camera.position.x+=square*run*(normal.x+Math.sin(f.course));
        camera.position.z+=square*run*(normal.z+Math.cos(f.course));

        // Look up into the burst. Finish with the threshold just above
        // the bottom edge and enough horizontal space for both lanterns.
        const half=Math.max(Math.tan(27*Math.PI/180),8.55/(STANDOFF*camera.aspect));
        const endPitch=Math.atan(.905*half)-Math.atan2(PLAZA_EYE,STANDOFF+1.92);
        const tilt=travel(u,.29,.46,.48,1.14),finish=ease(u,1.08,SETTLE);
        const pitch=mix(mix(Math.atan2(.30-.115*ease(u,0,.16),r0),.49,tilt),endPitch,finish);
        camera.quaternion.setFromEuler(level.set(pitch,yaw,0));
        const wide=ease(u,.205,.84),frame=.50*ease(u,0,.54)+.50*ease(u,.47,1.36);
        camera.fov=mix(36+28*wide,2*Math.atan(half)*180/Math.PI,finish);
        const v=portrait.view;
        camera.setViewOffset(v.fullWidth,v.fullHeight,v.offsetX*(1-frame),
          v.offsetY*(1-ease(u,0,.57)),v.width,v.height);
      }
      camera.updateMatrixWorld();
      if(card.visible){
        card.position.set(0,0,-f.cardDepth).applyMatrix4(camera.matrixWorld);
        card.quaternion.copy(camera.quaternion);
      }
      renderer.getDrawingBufferSize(uniforms.size.value);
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
    const boardY=tall?.262*h*f.side:-.015*h*k;
    camera.setViewOffset(w,h,tall?0:.222*w*f.side,boardY,w,h);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    if(k===1)f.portrait=portrait.copy(camera,false);
    const depth=home.copy(aim).sub(camera.position).length()+1.250;
    f.cardDepth=depth;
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
