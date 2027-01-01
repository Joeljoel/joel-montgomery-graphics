import * as T from './vendor/three.module.min.js';

// One camera-facing quad per ember. Keep the halo on the same quad as
// the incandescent grain so it also reads on a direct, non-bloom canvas.
export function emberBatch(root,name,capacity){
  const geometry=new T.InstancedBufferGeometry();
  geometry.setIndex([0,1,2,0,2,3]);
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    -1,-1,0, 1,-1,0, 1,1,0, -1,1,0
  ],3));
  const data=new Float32Array(capacity*10);
  const buffer=new T.InstancedInterleavedBuffer(data,10).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('grain',new T.InterleavedBufferAttribute(buffer,4,0));
  geometry.setAttribute('drift',new T.InterleavedBufferAttribute(buffer,4,4));
  geometry.setAttribute('thermal',new T.InterleavedBufferAttribute(buffer,2,8));
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      attribute vec4 grain,drift;
      attribute vec2 thermal;
      varying vec2 patchXY,heat;
      varying float trail;
      void main(){
        vec4 center=modelViewMatrix*vec4(grain.xyz,1.);
        vec2 speed=(modelViewMatrix*vec4(drift.xyz,0.)).xy;
        float rate=length(speed);
        vec2 tangent=rate>.001 ? speed/rate : vec2(1.,0.);
        trail=min(6.,rate*drift.w);
        patchXY=vec2(position.x*(1.+.5*trail)-.5*trail,position.y);
        // Keep the core legible at chase distance and cap its screen
        // footprint when the cinematic lens gets close to a particle.
        float depth=max(.01,-center.z);
        float projected=depth/projectionMatrix[1][1];
        float radius=clamp(grain.w,projected*.008,projected*.015);
        radius*=1.-.32*smoothstep(.5,3.,trail);
        center.xy+=radius*(tangent*patchXY.x+vec2(-tangent.y,tangent.x)*patchXY.y);
        heat=thermal;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      varying vec2 patchXY,heat;
      varying float trail;
      void main(){
        float along=clamp(-patchXY.x,0.,trail);
        vec2 offset=patchXY+vec2(along,0.);
        float d=dot(offset,offset);
        float taper=1.-.91*along/(trail+.001);
        float core=1.-smoothstep(.024,.19,d/(.28+.72*taper));
        float halo=1.-smoothstep(.035,1.,d);
        float energy=heat.x;
        vec3 orange=mix(vec3(.94,.035,.001),vec3(1.6,.235,.009),energy);
        vec3 hotCore=vec3(1.7,1.14,.82);
        vec3 fire=mix(orange,hotCore,min(1.,1.36*core*energy*sqrt(taper)));
        float alpha=min(1.,1.35*core+.32*halo*halo)*heat.y*sqrt(taper);
        gl_FragColor=vec4(fire,alpha);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name=name;
  mesh.frustumCulled=false;
  mesh.visible=false;
  geometry.instanceCount=0;
  mesh.renderOrder=3;
  root.add(mesh);
  let count=0;
  function add(x,y,z,vx,vy,vz,age,life,radius,heat,tail,gravity){
    if(count>=capacity||age>=life)return;
    const u=age/life,fade=1-u*u;
    let j=10*count++;
    data[j++]=x+age*vx;
    data[j++]=y+age*(vy-.5*gravity*age);
    data[j++]=z+age*vz;
    data[j++]=radius*(1-.29*u);
    data[j++]=vx;
    data[j++]=vy-gravity*age;
    data[j++]=vz;
    data[j++]=tail*fade*Math.min(1,age*95);
    data[j++]=heat*(1-.90*u*u);
    data[j]=fade*(.82+.18*heat);
  }
  function finish(){
    geometry.instanceCount=count;
    mesh.visible=count>0;
    if(count)buffer.needsUpdate=true;
    count=0;
  }
  function dispose(){
    mesh.removeFromParent();
    geometry.dispose();
    material.dispose();
  }
  return {add,finish,dispose};
}

// One extra draw for all the contact patches. The strip lies on the
// steel, the arc follows the outside wheel rim, and the corona faces
// the lens. Each uses the normal scene depth test.
export function contactGlow(root){
  const geo=new T.InstancedBufferGeometry();
  geo.setIndex([0,1,2,0,2,3]);
  geo.setAttribute('position',new T.Float32BufferAttribute([
    -1,-1,0, 1,-1,0, 1,1,0, -1,1,0
  ],3));
  const values=new Float32Array(16*12);
  const buffer=new T.InstancedInterleavedBuffer(values,12).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('foot',new T.InterleavedBufferAttribute(buffer,4,0));
  geo.setAttribute('across',new T.InterleavedBufferAttribute(buffer,4,4));
  geo.setAttribute('normalAxis',new T.InterleavedBufferAttribute(buffer,4,8));
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
    side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute vec4 foot,across,normalAxis;
      varying vec2 uvGlow;
      varying float kind,strength;
      void main(){
        uvGlow=position.xy;
        kind=normalAxis.w;
        strength=foot.w;
        vec3 up=normalAxis.xyz;
        vec3 rear=cross(across.xyz,up);
        vec3 outboard=across.xyz*across.w;
        vec3 p=foot.xyz;
        if(kind<.5){
          p+=across.xyz*.068*position.x+rear*(.48+.86*position.y);
        }else if(kind<1.5){
          p+=outboard*.102+up*(.26+.26*position.y)+rear*.26*position.x;
        }else if(kind<2.5){
          p+=outboard*.109+rear*.10+up*.048;
        }else{
          // Incandescent base of the spray, widening away from the flange.
          float t=.5+.5*position.x;
          p+=outboard*(.08+.18*t)+rear*(.055+1.37*t)
            +up*(.052+.14*t+position.y*(.09+.29*t));
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        if(kind>1.5&&kind<2.5)eye.xy+=position.xy*(.19+.24*strength);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec2 uvGlow;
      varying float kind,strength;
      void main(){
        float r2=dot(uvGlow,uvGlow);
        float light;
        if(kind<.5){
          light=(1.-smoothstep(.32,1.,abs(uvGlow.x)))*(1.-smoothstep(0.,1.,abs(uvGlow.y)));
        }else if(kind<1.5){
          light=smoothstep(.52,.77,r2)*(1.-smoothstep(.84,1.,r2))*
            (1.-smoothstep(-.94,.47,uvGlow.y));
        }else if(kind>2.5){
          float t=.5+.5*uvGlow.x;
          light=.79*smoothstep(0.,.085,t)*(1.-t)*(1.-t)
            *(1.-smoothstep(0.,1.,abs(uvGlow.y)));
        }else{
          float falloff=max(0.,1.-r2);
          light=falloff*falloff/(1.+10.*r2);
        }
        float core=kind>1.5&&kind<2.5 ? 1.-smoothstep(0.,.048,r2) : .18*light;
        gl_FragColor=vec4(mix(vec3(1.,.105,.003),vec3(1.,.93,.54),core),
                          min(1.,strength*(light+.55*core)));
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,material);
  mesh.name='Wheel contact glow';
  mesh.renderOrder=2;
  mesh.frustumCulled=false;
  mesh.visible=false;
  geo.instanceCount=0;
  root.add(mesh);
  const across=new T.Vector3(),up=new T.Vector3();
  let count=0;
  function patch(x,y,z,side,power,rotation,wagon,axle,continuous=true){
    if(power<=0||count>=16)return;
    across.set(1,0,0);up.set(0,1,0);
    if(rotation){across.applyQuaternion(rotation);up.applyQuaternion(rotation)}
    for(let kind=0;kind<4;kind++){
      if(!continuous&&(kind===0||kind===3))continue;
      let j=12*count++;
      if(wagon&&kind===1){
        // The rim rotates with the lifted tub, the steel stays banked.
        const m=wagon.elements;
        across.set(m[0],m[1],m[2]);
        up.set(m[4],m[5],m[6]);
        values[j++]=m[12]+side*.61*m[0]+axle*m[8];
        values[j++]=m[13]+side*.61*m[1]+axle*m[9];
        values[j++]=m[14]+side*.61*m[2]+axle*m[10];
      }else{
        values[j++]=x;values[j++]=y;values[j++]=z;
      }
      values[j++]=power;
      across.toArray(values,j);values[j+3]=side;
      up.toArray(values,j+4);values[j+7]=kind;
      if(wagon&&kind===1){
        across.set(1,0,0).applyQuaternion(rotation);
        up.set(0,1,0).applyQuaternion(rotation);
      }
    }
  }
  function finish(){
    geo.instanceCount=count;
    mesh.visible=count>0;
    if(count)buffer.needsUpdate=true;
    count=0;
  }
  function dispose(){
    mesh.removeFromParent();geo.dispose();material.dispose();
  }
  return {patch,finish,dispose};
}

export function wheelFX(root,haze){
  const sparks=emberBatch(root,'Flange sparks',1792),glow=contactGlow(root);
  haze.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const dummy=new T.Object3D();
  const seed=i=>{const k=Math.sin(i*43.73+9)*8257.93;return k-Math.floor(k)};
  const smoke=Array.from({length:haze.count},(_,i)=>({
    phase:i<4?0:seed(i),a:seed(i+93),k:seed(i+347)
  }));
  // Cache the production object-returning samplers once per travel plan.
  // Birth ticks are absolute film time, so jumps and reverse seeks agree.
  const hz=120,steps=Math.ceil(globalThis.CanyonCrash.snap*hz)+2;
  const back=new Float32Array(steps),load=new Float32Array(steps),torque=new Float32Array(steps);
  let plan;
  function prepare(b){
    if(plan===b.travel)return;
    plan=b.travel;
    for(let i=0;i<steps;i++){
      const time=i/hz,brake=b.lever.brakeAt(time);
      back[i]=globalThis.CanyonRail.end-plan(time).s;
      load[i]=brake.effort;
      torque[i]=brake.tension;
    }
  }
  function stationHaze(t,rotation,stationBack){
    haze.visible=false;
    haze.material.opacity=.41;
    for(let i=0;i<haze.count;i++){
      const {phase,a,k}=smoke[i],life=.24+.18*k;
      const u=i<4?0:(t/life+phase)%1,age=u*life;
      const frame=(t-age)*hz,j=Math.floor(frame);
      const z=back[j]+(back[j+1]-back[j])*(frame-j)+(i%4<2?-.65:.65);
      const active=Math.abs(z-stationBack)<6.1;
      if(active)haze.visible=true;
      const flare=1+.84*Math.exp(-4*Math.abs(z-stationBack));
      dummy.position.set((i%2?1:-1)*(.61+age*(.38+.84*a)),.064+age*(.46+1.19*k),z-2*age);
      dummy.quaternion.copy(rotation);
      dummy.scale.setScalar(active?(.23+u*1.73)*(1-u)*flare:0);
      dummy.updateMatrix();
      haze.setMatrixAt(i,dummy.matrix);
    }
    haze.instanceMatrix.needsUpdate=true;
  }
  const grains=Array.from({length:4096},(_,i)=>({
    a:seed(i+11),b:seed(i+163),c:seed(i+317),size:seed(i+541),
    heat:seed(i+713),life:seed(i+953),phase:seed(i+1223),tail:seed(i+1399)
  }));
  return function spray(b,rotation){
    // Warm on takeover, before the first flyby frame. Approach placeholders
    // have no lever or travel plan.
    if(b?.lever)prepare(b);
    const station=b&&b.t>=2.18&&b.t<=3.34;
    const now=b?Math.floor(b.t*hz):0;
    // Stop feeding a released shoe, but let its airborne grains fall.
    if(!b?.lever||b.lever.broken||(!station&&!b.lever.effort&&!load[now-29])){
      glow.finish();
      sparks.finish();
      return false;
    }
    const {stationBack}=globalThis.CanyonCrash;
    if(station)stationHaze(b.t,rotation,stationBack);
    const effort=b.lever.effort;
    const rise=Math.max(0,effort-load[Math.max(0,now-15)]);
    const intensity=station?.88:Math.min(1.85,1.32*effort+3.4*rise);
    for(let wheel=0;wheel<4;wheel++){
      const side=wheel%2?1:-1;
      if(side<0&&!station&&torque[now]>.14)continue;
      const z=globalThis.CanyonRail.end-b.motion.s+(wheel<2?-.65:.65);
      const distance=Math.abs(z-stationBack);
      if(station&&distance>=6.1)continue;
      const power=station?intensity*(1+.42*Math.exp(-3*distance)):intensity;
      glow.patch(side*.61,.013,z,side,power);
    }
    glow.finish();
    // Stagger births within each physical tick. Sampling both ends of
    // the survey interval avoids evenly spaced rows at high speeds.
    const oldest=now-(station?23:29);
    for(let tick=now;tick>=oldest;tick--){
      const birth=station?1:load[tick];
      if(!birth)continue;
      const single=!station&&torque[tick]>.14;
      const surge=station?0:Math.max(0,birth-load[tick-15]);
      const rate=station?88:Math.min(98,Math.ceil(94*Math.sqrt(birth)+99*surge));
      const speed=(back[tick]-back[tick+1])*hz;
      const roll=station?0:.055*torque[tick],sn=Math.sin(roll),cs=Math.cos(roll);
      for(let i=0;i<rate;i++){
        const g=grains[(tick*137+i*113)&4095];
        const age=b.t-(tick+g.phase)/hz;
        // One in four chips rides the outside of the shoe up past
        // the boards. The rest fan out low from the loaded tread.
        const high=!station&&i%4===0;
        const life=station?.058+.131*g.life:high?.19+.053*g.life:.077+.065*g.life;
        if(age<0||age>=life)continue;
        const side=high?(i&4?1:-1):(single||i%2?1:-1);
        const pair=high?i>>3:single?i:i>>1;
        const axle=pair%2?.65:-.65;
        const z=back[tick]+g.phase*(back[tick+1]-back[tick])+axle;
        if(station&&Math.abs(z-stationBack)>=6.1)continue;
        if(!station){
          // World space: hot fines retain some cart speed. The lifted
          // shoe follows the wheel, never a false patch on the rail.
          // Rotate about the loaded (+X) contact. Start the high
          // arc on the aft quadrant of the .26 m rim, clear of the hub.
          const dx=side*(high?.708:.65)-.61,dy=high?.11:.014;
          const x=.61+dx*cs+dy*sn,y=dy*cs-dx*sn;
          const vx=side*(high?3.8+7.7*g.a:1.9+10*g.a);
          const vy=high?21+9.6*g.b:2.7+8.5*g.b*g.b;
          // Flecks flung up at the leading shoe still travel with
          // the wheel. Trailing chips shed more forward speed.
          const vz=high&&axle<0?.8+3.5*g.c-speed:(high?2+9*g.c:6+22*g.c)-speed*.74;
          const hot=Math.min(1,(high?.63:.49)+.30*g.heat+.11*birth+.38*surge);
          sparks.add(x,y,z+(high?.21:0),vx,vy,vz,age,life,
            .024+.021*g.size,hot,g.tail<.84?0:.035+.065*g.size,high?190:89);
          continue;
        }
        // Retain the station flyby unchanged.
        const vx=side*(.48+7.9*g.a*g.a);
        const vy=(1.55+10.7*g.b*g.b)*(.70+.30*birth);
        const vz=3.6+15*g.c;
        const heat=.63+.37*g.heat;
        const tail=g.tail<.54?0:.13+.26*g.size;
        sparks.add(side*.61,.014,z,vx,vy,vz,age,life,
          .015+.021*g.size,heat,tail,36);
      }
    }
    sparks.finish();
    return true;
  };
}
