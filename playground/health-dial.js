import * as T from './vendor/three.module.min.js';

// One indexed draw. The bounded near-frontal angle lets us submit the
// turned surfaces back to front without touching world depth.
// X/Y are the concept's ellipse scales. Z points out of the visor.
const sx=1.055,sy=.97;
function housing(){
  const sides=48,positions=[],normals=[],parts=[],indices=[];
  function turn(part,profile){
    let previous;
    for(let j=0;j<profile.length;j++){
      const [r,z,radial,axial]=profile[j];
      const a=profile[Math.max(0,j-1)],b=profile[Math.min(j+1,profile.length-1)];
      const nr=radial??(b[1]-a[1]),nz=axial??(a[0]-b[0]);
      const start=parts.length;
      for(let i=0;i<(r?sides:1);i++){
        const angle=2*Math.PI*i/sides,x=Math.cos(angle),y=Math.sin(angle);
        positions.push(sx*r*x,sy*r*y,z);
        normals.push(nr*x/sx,nr*y/sy,nz);
        parts.push(part);
      }
      if(j)for(let i=0;i<sides;i++){
        const k=(i+1)%sides,lower=a[0]?previous+i:previous,upper=r?start+k:start;
        if(a[0])indices.push(lower,previous+k,upper);
        if(r)indices.push(lower,upper,start+i);
      }
      previous=start;
    }
  }
  // Analytic ellipsoid normals, including both poles.
  const shell=[];
  for(let i=-7;i<=7;i++){
    const t=i*Math.PI/14,r=Math.abs(i)===7?0:Math.cos(t);
    shell.push([r,.435*Math.sin(t),r,Math.sin(t)/.435]);
  }
  turn(0,shell);
  turn(1,[[.875,.203],[.884,.226],[.881,.247],[.858,.26],[.829,.25]]);
  turn(2,[[.860,.215],[.884,.239],[.886,.266],[.881,.303],[.867,.339],
    [.846,.367],[.822,.386],[.798,.390],[.776,.380],[.763,.359],[.762,.303]]);
  // Trim the convex cap at its intersection with the inner ceramic lip.
  const lens=[];
  for(let i=9;i>=0;i--){
    const t=i*Math.asin(.776/.783)/9,r=Math.sin(t),z=Math.cos(t);
    lens.push([.783*r,.348+.255*z,r/.783,z/.255]);
  }
  turn(3,lens);
  const healthCount=indices.length;
  appendVisor(positions,normals,parts,indices);
  const g=new T.BufferGeometry();
  g.setDrawRange(0,healthCount);
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setAttribute('dialPart',new T.Float32BufferAttribute(parts,1));
  g.setIndex(indices);
  g.normalizeNormals();
  return g;
}

// V6 in emblem-local coordinates (Blender's LEFT is now x=0). The two
// tangent semicircles keep their radii while the right half translates.
// Parts 4..7 use the dial's finishes. 8..10 are rim, inset and relief.
function appendVisor(positions,normals,parts,indices){
  function vertex(part,x,y,z,nx,ny,nz){
    positions.push(x,y,z);normals.push(nx,ny,nz);parts.push(part);
  }
  // Collapse a pole to one vertex per end and omit zero-area triangles.
  function band(start,next,n,reverse,lower=n,upper=n){
    const index=(k,count)=>count===n?k:Number(count===2&&k<n/2);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      const a=start+index(i,lower),b=start+index(j,lower);
      const c=next+index(j,upper),d=next+index(i,upper);
      if(a!==b)indices.push(a,reverse?c:b,reverse?b:c);
      if(c!==d)indices.push(a,reverse?d:c,reverse?c:d);
    }
  }
  function turn(part,profile,side=1){
    const capsule=part<8,n=capsule?26:20,half=capsule?12:10;
    let previous;
    for(let j=0;j<profile.length;j++){
      const [r,z,nr,nz]=profile[j];
      const a=profile[Math.max(0,j-1)],b=profile[Math.min(j+1,profile.length-1)];
      const radial=nr??b[1]-a[1],axial=nz??a[0]-b[0],start=parts.length;
      const count=r>1e-8?n:capsule?2:1;
      if(count<n){
        vertex(part,0,0,side*z,0,0,side*axial);
        if(capsule)vertex(part,1.55,0,side*z,0,0,side*axial);
      }else for(let i=0;i<n;i++){
        const right=capsule&&i<=half;
        const angle=((i-(capsule&&!right?1:0))/half-.5)*Math.PI;
        const x=Math.cos(angle),y=Math.sin(angle);
        vertex(part,(right?1.55:0)+r*x,r*y,side*z,radial*x,radial*y,side*axial);
      }
      if(j)band(previous,start,n,side<0,start-previous,count);
      previous=start;
    }
  }
  const body=[],lens=[];
  for(let i=-5;i<=5;i++){
    const t=i*Math.PI/10,r=Math.cos(t),z=Math.sin(t);
    body.push([.61*r,.205*z,r/.61,z/.205]);
  }
  turn(4,body);
  turn(5,[[.525,.105],[.539,.119],[.535,.135],[.512,.159],[.495,.145]]);
  turn(6,[[.515,.116],[.545,.143],[.550,.166],[.541,.193],[.521,.216],
    [.494,.231],[.476,.233],[.453,.224],[.441,.204],[.443,.170]]);
  // Trim at the ivory lip. The analytical cap meets it at r ~= .451.
  for(let i=7;i>=0;i--){
    const t=i*Math.asin(.451/.460)/7,r=Math.sin(t),z=Math.cos(t);
    lens.push([.460*r,.206+.077*z,r/.460,z/.077]);
  }
  turn(7,lens);

  // Draw the far motif, solid milled edge, then near motif. The vertex
  // shader exchanges the identical faces at grazing incidence. This keeps
  // the same painter order even mid-spin without borrowing scene depth.
  function motif(side){
    turn(9,[[.278,.031,1,0],[.275,.043],[.267,.0475,0,1],[0,.0475,0,1]],side);
    turn(10,[[.294,.040,1,0],[.294,.050,1,0],[.290,.059],
      [.281,.063,0,1],[.272,.059],[.268,.050,-1,0],[.268,.047,-1,0]],side);
    // Inset the star's five tips and valleys along their angle bisectors.
    const start=parts.length;
    for(const [z,inset,nz] of [[.044,0,0],[.065,0,0],[.075,.004,.7],[.079,.014,1]]){
      for(let i=0;i<10;i++){
        const t=Math.PI/2+i*Math.PI/5,x=Math.cos(t),y=Math.sin(t);
        const r=i%2?.086-inset*1.18:.195-inset*2.68;
        vertex(10,r*x,r*y,z*side,x*(1-nz),y*(1-nz),nz*side);
      }
    }
    for(let j=0;j<3;j++)band(start+j*10,start+(j+1)*10,10,side<0);
    const centre=parts.length;
    vertex(10,0,0,.079*side,0,0,side);
    for(let i=0;i<10;i++){
      const a=start+30+i,b=start+30+(i+1)%10;
      if(side<0)indices.push(centre,b,a);
      else indices.push(centre,a,b);
    }
  }
  motif(-1);
  turn(8,[[0,-.031,0,-1],[.302,-.031,0,-1],[.315,-.026],[.320,-.013,1,0],
    [.320,.013,1,0],[.315,.026],[.302,.031,0,1],[0,.031,0,1]]);
  motif(1);
}

// V6 five-by-seven artwork. Pack the current string once per change.
const glyphs=[
  [14,27,17,17,17,27,14],
  [4,6,4,4,4,4,14],
  [14,17,16,8,4,2,31],
  [15,16,16,14,16,16,15],
  [8,12,10,9,31,8,8],
  [31,1,1,15,16,16,15],
  [14,1,1,15,17,17,14],
  [31,16,8,4,2,2,2],
  [14,17,17,14,17,17,14],
  [14,17,17,30,16,16,14]
];

// Run a single reversible clock in seconds. Retarget a spinning emblem
// from its presented angle, including when several boss coins land.
function coinFeedback(u){
  const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const ramp=t=>1-.60*Math.exp(-t/.030)-.40*Math.exp(-t/.105);
  const duration=.375,end=2*duration+62/24,full=ramp(duration),tau=2*Math.PI;
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  let last,time,reset,held=true,age=end,spin=1,angle=0,from=0,lift=0,startLift=0;
  return (s,cut)=>{
    const change=s.coinChange,hide=!s.showMeter||s.hideCoins||cut;
    const restart=reset!==s.resetId||s.time<time;
    const dt=hide||held||restart?0:s.time-time;
    held=hide;time=s.time;reset=s.resetId;
    if(restart)age=end;
    if(!change){last=null;return false}
    if(change!==last){
      // Fold the outgoing clock back onto its exact opening sample. A
      // repeat at full extension renews all 62 authored hold frames.
      if(change.scope!==last?.scope||age>=end){age=angle=lift=0;spin=1}
      else age=Math.min(age,duration,end-age);
      last=change;
      const digits=String(change.balance),rows=u.coinRows.value;
      rows.fill(0);
      for(let i=0;i<digits.length;i++){
        const glyph=glyphs[digits[i]];
        for(let j=0;j<7;j++)rows[j]|=glyph[j]<<(i*6);
      }
      u.coinDigits.value=digits.length;
      if(change.delta>0){
        from=angle>Math.PI?angle-tau:angle;startLift=lift;spin=0;
      }
    }
    if(hide||age>=end)return false;
    age=Math.min(end,age+dt);
    if(reduce?.matches){
      spin=1;
      age=age>=end-duration?end:Math.max(age,duration);
    }
    const progress=Math.min(age,duration,end-age);
    if(progress<=1e-9)return false;
    const q=ramp(progress)/full;
    spin=Math.min(1,spin+dt*3);
    angle=spin===1?0:from+(tau-from)*(1-(1-spin)**2);
    lift=spin===1?0:startLift*(1-spin)+.025*Math.sin(Math.PI*spin);
    const sin=Math.sin(angle);
    u.coinPose.value.set(.75*q**.70,1.55*q,Math.cos(angle),sin);
    u.coinDepth.value=.289+.32*Math.abs(sin)+lift;
    const light=.9*smooth((24*progress-1)/2)+.25*smooth((24*progress-3)/5);
    const flash=smooth(spin*8)*(1-smooth((spin*8-1)/5));
    u.coinLight.value=light*(1+.435*flash);
    return true;
  };
}

const surface=`
  bool badge=dialLocal.z>7.5;
  bool capsule=dialLocal.z>3.5&&!badge;
  float part=dialLocal.z-(capsule?4.:0.);
  float shell=1.-step(.5,part);
  float seal=step(.5,part)-step(1.5,part);
  float glass=badge?0.:step(2.5,part);
  diffuseColor.rgb=mix(mix(dialIvory,dialOrange,shell),dialGlass,glass);
  metalnessFactor=mix(mix(dialPaint.z,dialPaint.x,shell),metalness,glass);
  roughnessFactor=mix(mix(dialPaint.w,dialPaint.y,shell),roughness,glass);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.007,.024,.054),seal);
  roughnessFactor=mix(roughnessFactor,.38,seal);
  if(capsule&&glass>.5)roughnessFactor=.13;
  if(badge){
    // FFBD38, C68113 and FFDE70 in linear space.
    diffuseColor.rgb=part<8.5?vec3(1.,.509,.0395):part<9.5?vec3(.565,.220,.0065):vec3(1.,.730,.162);
    metalnessFactor=part<8.5?.68:part<9.5?.65:.55;
    roughnessFactor=part<8.5?.25:part<9.5?.30:.23;
  }
`;

const display=`
  vec2 xy=dialLocal.xy;
  vec2 ellipse=vec2(${sx},${sy});
  float radius=length(xy/ellipse);
  if(capsule)radius=length(vec2(xy.x-clamp(xy.x,0.,1.55),xy.y))/.61;
  vec3 ray=reflect(vec3(0.,0.,-1.),geometryNormal);
  vec3 wash=mix(dialLeft,dialRight,.5+.5*ray.x);
  vec2 grid=xy/dialPitch;
  vec2 footprint=max(fwidth(grid),vec2(.001));
  if(badge){
    outgoingLight=outgoingLight/(1.+.65*outgoingLight)+diffuseColor.rgb*(vec3(.34,.29,.20)+wash*.45);
  }else if(glass<.5){
    // Warm bounce on the enamel, contact shade at both seating surfaces.
    vec3 paint=totalDiffuse+totalSpecular/(1.+1.7*totalSpecular);
    paint+=diffuseColor.rgb*(vec3(.20,.17,.12)+wash*.72);
    paint+=wash*(.055+.13*abs(ray.x));
    paint*=mix(.62+.38*smoothstep(.776,.81,radius),
               .62+.38*smoothstep(.88,.925,radius),shell);
    outgoingLight=paint*(1.-.56*seal);
  }else{
    // Keep the hero's clearcoat and PMREM response continuous across the
    // display. Soften the brightest sun glints over unpowered segments.
    vec3 lens=vec3(.002,.008,.020)+outgoingLight/(1.+5.*outgoingLight);
    lens+=wash*(.012+.047*abs(ray.x));
    // Two soft studio cards like the concept's key and side strip. Shape
    // them in reflection space so the optical curve bends them over LEDs
    // and gaps alike. Let the club wash replace the daylight tint.
    vec2 key=vec2(ray.x+.035,ray.y-.24-.24*ray.x)/vec2(.28,.105);
    vec2 strip=vec2(ray.z-.30,ray.y+.27)/vec2(.12,.37);
    float warm=(1.-smoothstep(.15,1.4,dot(key,key)))*max(ray.z,0.);
    float cool=(1.-smoothstep(.12,1.2,dot(strip,strip)))*max(ray.x,0.);
    lens+=warm*(vec3(.20,.16,.12)*dialSun+.18*dialLeft);
    lens+=cool*(vec3(.09,.14,.18)*dialSun+.19*dialRight);
    lens*=1.-.52*smoothstep(.71,.777,radius);

    if(capsule){
      // The open UVs stay on the glass as the straight section telescopes.
      // Centre short balances within the reference's three-digit field.
      float pitch=coinDigits<3?dialPitch:.068;
      vec2 point=vec2(xy.x-1.075,-xy.y-.002)/pitch+vec2(float(coinDigits)*3.-1.,3.);
      vec2 site=floor(point+.5);
      vec2 pixel=clamp((.39706-abs(point-site))/max(fwidth(point),vec2(.001))+.5,0.,1.);
      if(site.x>=0.&&site.x<17.&&site.y>=0.&&site.y<7.){
        int bit=(coinRows[int(site.y)]>>int(site.x))&1;
        lens+=vec3(.025,.68,1.)*coinLight*float(bit)*pixel.x*pixel.y;
      }
    }else{
      // Centred square sites in local screen space. Both the annular limits
      // and the inset clockwise radial cuts classify WHOLE cells, including
      // the dark sites. No lines, normals or relief on the glass itself.
      vec2 cell=floor(grid+.5);
      vec2 p=cell*dialPitch/ellipse;
      float r=length(p);
      float sector=6.28318530718/dialCapacity;
      float turn=mod(atan(-p.y,p.x+.00001),6.28318530718)/sector;
      float gap=r*sin(min(fract(turn),1.-fract(turn))*sector);
      if(r>=.30 && r<=.688 && gap>.037){
        int slot=min(3,int(turn));
        vec2 aperture=clamp((.395-abs(grid-cell))/footprint+.5,0.,1.);
        // A stable threshold per site. Reverse the same order on recharge.
        uvec2 site=uvec2(cell+16.);
        uint bits=site.x+32u*site.y;
        bits=(bits^(bits>>5u))*0x9e3779b9u;
        bits=(bits^(bits>>16u))*0x85ebca6bu;
        float rank=float(bits>>16u)/65536.;
        float power=smoothstep(.87*rank,.87*rank+.13,dialPower[slot]);
        vec3 led=mix(vec3(.08,.85,1.),vec3(1.,.024,.009),dialFlash[slot]);
        lens+=mix(vec3(.005,.024,.043),led,power)*aperture.x*aperture.y;
      }
    }
    outgoingLight=lens;
  }
`;

// Read the original linear COLOR_0 and the matching heroFinish M/R pair
// together. Choose the closest swatches to the authored dial, ignoring trim.
function helmetPaint(asset,u){
  const helmet=asset.getObjectByName('Helmet');
  const orange=new T.Color(0xfe610d),ivory=new T.Color(0xfff2dc);
  let bestOrange=Infinity,bestIvory=Infinity;
  (helmet||asset).traverse(o=>{
    const a=o.geometry?.attributes,c=a?.color,mr=a?.heroMRL;
    if(!c||!mr)return;
    for(let i=0;i<c.count;i++){
      const m=mr.getX(i),r=c.getX(i),g=c.getY(i),b=c.getZ(i);
      if(m!==0&&Math.abs(m-.08)>.001)continue;
      const target=m===0?orange:ivory;
      const delta=(r-target.r)**2+(g-target.g)**2+(b-target.b)**2;
      if(m===0&&delta<bestOrange){
        bestOrange=delta;u.dialOrange.value.setRGB(r,g,b);
        u.dialPaint.value.x=m;u.dialPaint.value.y=mr.getY(i);
      }else if(m!==0&&delta<bestIvory){
        bestIvory=delta;u.dialIvory.value.setRGB(r,g,b);
        u.dialPaint.value.z=m;u.dialPaint.value.w=mr.getY(i);
      }
    }
  });
}

// One reversible level per sector. A full sector gets 40 ms of solid red
// (1.25 -> 1), then its cells fade in shuffled order over the next 160 ms.
// No timers: the view can replay a pose or hold a shot for any duration.
function feedback(u){
  const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const power=u.dialPower.value,flash=u.dialFlash.value,offset=u.dialOffset.value;
  let lastTime,lastReset,capacity,health,held=true,kick=0;
  return (s,cut)=>{
    const hold=!s.showMeter||cut;
    const reset=capacity!==s.maxHealth||lastReset!==s.resetId||s.time<lastTime||
      reduce?.matches||(hold&&s.health!==health);
    const dt=reset||held||hold?0:s.time-lastTime;
    kick=reset?0:s.health<health?1:Math.max(0,kick-dt/.2);
    for(let i=0;i<4;i++){
      const lit=i<s.health;
      let level=power.getComponent(i);
      if(reset){
        level=lit?1:0;
      }else if(lit){
        // Pickups are immediate. Only the game's recharge event sweeps in.
        if(i>=health)level=s.rechargeFlash>0?Math.min(1,level):1;
        else level=Math.min(1,level+dt/.16);
      }else if(i<health){
        if(level===1)level=1.25;
      }else{
        level=Math.max(0,level-dt/.16);
      }
      // Avoid a residual pulse after summing fractional simulation ticks.
      if(level<1e-7)level=0;
      power.setComponent(i,level);
      flash.setComponent(i,!lit&&level>0?1:0);
    }
    offset.set(0,0);
    if(kick>1e-7){
      const t=1-kick,a=.064*kick*kick;
      offset.set(-a*Math.cos(t*14),.65*a*Math.cos(t*19));
    }
    lastTime=s.time;lastReset=s.resetId;held=hold;health=s.health;
    u.dialCapacity.value=capacity=s.maxHealth;
    return dt;
  };
}

// A small, camera-relative inertial tilt. Simulation time owns the spring so
// a held still, replay or pause cannot accumulate motion. No scene work added.
function dialMotion(face){
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const baseX=.052,baseY=.069; // about five degrees instead of seventeen
  const pose=new T.Euler(baseX,baseY,0,'YXZ');
  let x=0,y=0,z=0,hitAge=1,health,resetId;
  const clamp=v=>Math.max(-1,Math.min(1,Number.isFinite(v)?v:0));
  return (s,p,dt,cut)=>{
    const reset=resetId!==s.resetId||!s.showMeter||cut||reduced?.matches;
    const hit=!reset&&health!=null&&s.health<health;
    if(reset){x=y=z=0;hitAge=1}
    else{
      const side=clamp(((p.vx||0)*Math.cos(s.angle)-(p.vz||0)*Math.sin(s.angle))/11);
      const forward=clamp(((p.vx||0)*Math.sin(s.angle)+(p.vz||0)*Math.cos(s.angle))/13);
      const lift=s.airborne?clamp((p.vy||0)/11):0;
      const dive=s.flight==='dive',dash=s.flight==='dash'||s.dashTime>0;
      const landing=s.landingAge<.22?Math.max(0,1-s.landingAge/.22)*(s.landingForce||0):0;
      const targetX=clamp(-lift*.78+(dive?.68:0)+(dash?.35:0)-forward*.12+landing*.28)*.095;
      const targetY=side*.07;
      const targetZ=-side*(dash?.07:.045);
      const alpha=1-Math.exp(-Math.min(.08,Math.max(0,dt))*14);
      x+=(targetX-x)*alpha;y+=(targetY-y)*alpha;z+=(targetZ-z)*alpha;
      hitAge=hit?0:Math.min(1,hitAge+Math.max(0,dt));
    }
    // A damped rotational recoil complements the existing positional jolt.
    const t=hitAge,amp=t<.31?Math.exp(-12*t)*(1-t/.31):0;
    pose.set(baseX+x+amp*.07*Math.cos(32*t),baseY+y+amp*.052*Math.sin(38*t),z+amp*.055*Math.cos(31*t),'YXZ');
    face.quaternion.setFromEuler(pose);
    resetId=s.resetId;health=s.health;
  };
}

export function healthDial(renderer,scene,asset,displayColors=false){
  const svg=document.querySelector('#health'),canvas=renderer.domElement;
  if(!svg||!renderer.capabilities.isWebGL2)return;
  let shield;
  asset.traverse(o=>{if(o.isMesh&&o.material.name==='Optical shield')shield=o.material});
  if(!shield?.envMap)return;
  const u={
    dialRect:{value:new T.Vector4()},dialOffset:{value:new T.Vector2()},
    dialPower:{value:new T.Vector4(0,0,0,0)},dialFlash:{value:new T.Vector4(0,0,0,0)},
    dialCapacity:{value:3},dialPitch:{value:.068},
    coinPose:{value:new T.Vector4()},coinDepth:{value:0},coinLight:{value:0},
    coinDigits:{value:0},coinRows:{value:new Int32Array(7)},
    dialGlass:{value:shield.color.clone()},dialPaint:{value:new T.Vector4(0,.23,.08,.27)},
    dialOrange:{value:new T.Color(0xfe610d)},dialIvory:{value:new T.Color(0xfff2dc)},
    dialLeft:{value:new T.Color(0)},dialRight:{value:new T.Color(0)},dialSun:{value:1}
  };
  helmetPaint(asset,u);
  const material=new T.MeshPhysicalMaterial({
    envMap:shield.envMap,envMapIntensity:shield.envMapIntensity,
    metalness:shield.metalness,roughness:shield.roughness,
    clearcoat:shield.clearcoat??.24,clearcoatRoughness:shield.clearcoatRoughness??0,
    transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:!displayColors
  });
  material.customProgramCacheKey=()=>'joel-health-coin-visor-6';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,u);
    // Orthographic HUD projection. Rotate positions AND normals in the
    // camera frame, retaining Joelbot's world position for point lights.
    shader.vertexShader=`#undef USE_SHADOWMAP
      attribute float dialPart;
      varying vec3 dialLocal;
      uniform vec4 dialRect;
      uniform vec2 dialOffset;
      uniform vec4 coinPose;
      uniform float coinDepth;
    `+shader.vertexShader
      .replace('#include <defaultnormal_vertex>',`
        mat3 hud=mat3(modelMatrix);
        vec3 localPos=position,localNormal=normal;
        if(dialPart>3.5){
          if(dialPart>7.5){
            vec2 cs=coinPose.zw;
            if((hud*vec3(cs.y,0.,cs.x)).z<0.)cs=-cs;
            mat2 spin=mat2(cs.x,-cs.y,cs.y,cs.x);
            localNormal.xz=spin*normal.xz;
            localPos.xz=spin*position.xz;
            localPos.z+=coinDepth;
          }else if(position.x>.775){
            localPos.x+=coinPose.y-1.55;
          }
          localPos=vec3(1.59,0.,.13)+coinPose.x*localPos;
        }
        vec3 transformedNormal=hud*localNormal;`)
      .replace('#include <project_vertex>',`
        vec4 mvPosition=modelViewMatrix[3];
        vec3 turned=hud*localPos;
        dialLocal=vec3(position.xy,dialPart);
        gl_Position=vec4(dialRect.xy+(turned.xy+dialOffset)*dialRect.zw,-turned.z,1.);`);
    const lights=T.ShaderChunk.lights_fragment_begin
      .replace('IncidentLight directLight;', 'geometryViewDir=vec3(0.,0.,1.); IncidentLight directLight;')
      .replace('getDirectionalLightInfo( directionalLight, directLight );','$& directLight.color*=dialSun;');
    shader.fragmentShader=`#undef USE_SHADOWMAP
      varying vec3 dialLocal;
      uniform vec4 dialPower,dialFlash,dialPaint;
      uniform float dialCapacity,dialPitch;
      uniform float coinLight;
      uniform int coinDigits,coinRows[7];
      uniform vec3 dialGlass,dialOrange,dialIvory,dialLeft,dialRight;
      uniform float dialSun;
    `+shader.fragmentShader
      .replace('#include <normal_fragment_begin>',surface+'\n#include <normal_fragment_begin>')
      // A phone can have just two samples across a lip. Limit the derivative
      // roughness boost at the seam after Three has taken its coat normal.
      .replace('#include <lights_physical_fragment>',`
        nonPerturbedNormal*=.24;
        #include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoat*=glass;
          if(capsule){
            material.clearcoat=glass>.5?.24:seal>.5?0.:shell>.5?.16:.14;
            material.clearcoatRoughness=.15;
          }
          if(badge)material.clearcoat=part<8.5?.16:part<9.5?0.:.12;
        #endif`)
      .replace('#include <lights_fragment_begin>',lights)
      .replace('#include <opaque_fragment>',display+'\n#include <opaque_fragment>');
  };
  const face=new T.Mesh(housing(),material),animate=feedback(u),motion=dialMotion(face);
  const coins=coinFeedback(u),healthCount=face.geometry.drawRange.count;
  face.quaternion.setFromEuler(new T.Euler(.052,.069,0,'YXZ'));
  face.name='Joelbot health dial';
  face.frustumCulled=false;face.visible=false;face.renderOrder=1e6;
  scene.add(face);

  let dirty=true,drawn=false,failed=false,covered=false,shade=0;
  function cover(on){
    if(covered===on)return;
    covered=on;svg.style.opacity=on?'0':'';
  }
  function invalidate(){dirty=true}
  function fallback(error){
    failed=true;drawn=face.visible=false;
    cover(false);
    console.warn('Keeping SVG health',error);
  }
  let lost=false,triangles=0,linked;
  canvas.addEventListener('webglcontextlost',()=>{lost=true;linked=null;cover(false)});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;invalidate()});
  if(globalThis.ResizeObserver){
    const observer=new ResizeObserver(invalidate);
    observer.observe(svg);observer.observe(canvas);
  }
  // onAfterRender also fires for a skipped or one-triangle diagnostic
  // draw. Read Three's existing counters without resetting or adjusting them.
  face.onBeforeRender=()=>{triangles=renderer.info.render.triangles};
  face.onAfterRender=()=>{
    drawn=false;
    if(lost||renderer.info.render.triangles-triangles<face.geometry.drawRange.count/3-.5)return;
    try{
      const program=renderer.properties.get(material).currentProgram;
      if(!program)return;
      if(program!==linked){
        const gl=renderer.getContext();
        if(gl.isContextLost())return;
        if(program.diagnostics?.runnable===false||!gl.getProgramParameter(program.program,gl.LINK_STATUS)){
          failed=true;return;
        }
        linked=program;
      }
      drawn=!failed;
    }catch(error){fallback(error)}
  };
  function layout(){
    const a=svg.getBoundingClientRect(),b=canvas.getBoundingClientRect();
    if(!a.width||!a.height||!b.width||!b.height||!canvas.width||!canvas.height)return;
    const scale=canvas.width/b.width,size=Math.min(a.width,a.height);
    const x=Math.floor((a.left-b.left+.5*a.width)*scale)+.5;
    const y=Math.floor((a.top-b.top+.5*a.height)*canvas.height/b.height)+.5;
    // Allow the near-frontal shell and its small inertial rotation to fit.
    const span=size/1.06;
    u.dialRect.value.set(2*x/canvas.width-1,1-2*y/canvas.height,
      span/b.width,span/b.height);
    // Keep the uncompressed pitch above two backing pixels at 52 CSS px.
    u.dialPitch.value=span*scale<66 ? .085 : .068;
    dirty=false;
  }
  const cyan=new T.Color(0x30f4ff),pink=new T.Color(0xff439e),spill=new T.Color();
  function prepare(s,player,indoor,inClub,deep,cut,coinCut=cut,target=scene){
    drawn=false;
    if(failed||lost)return;
    try{
      if(renderer.getRenderTarget()||target.overrideMaterial)return;
      update(s,player,indoor,inClub,deep,cut,coinCut);
      // Borrow the same visor for the mine scene, including its draw checks.
      if(face.visible&&face.parent!==target)target.add(face);
    }catch(error){fallback(error)}
  }
  function update(s,player,indoor,inClub,deep,cut,coinCut){
    const dt=animate(s,cut);
    motion(s,player,dt,cut);
    const showCoins=coins(s,coinCut);
    face.geometry.setDrawRange(0,showCoins?face.geometry.index.count:healthCount);
    if(!s.showMeter){invalidate();return}
    if(dirty)layout();
    if(dirty)return;
    face.position.copy(player);face.position.y+=1.1;
    // The Works roof blocks sunlight. Approximate that loss with the same
    // interior classification used for fog. Actual point lamps stay live.
    const weight=covered?1-Math.exp(-12*dt):1;
    shade+=((indoor||deep?1:0)-shade)*weight;
    u.dialSun.value=1-.93*shade;
    const left=u.dialLeft.value,right=u.dialRight.value;
    if(inClub){
      // club-room's Par wash uses vertex colour, not Three lights. Estimate
      // opposing spill from its palette, pan phase and the local bank charge.
      const c=s.club,g=c.grid,x=c.U(player),z=c.V(player);
      const i=Math.floor((x+c.half)/g.pitch),j=Math.floor((z-g.first)/g.pitch);
      const charge=i>=0&&i<g.cols&&j>=0&&j<g.rows?g.charge[j*g.cols+i]:0;
      const pan=Math.sin(.475*(c.track?c.beat:c.age*.886)+x*.19);
      left.lerp(spill.copy(cyan).multiplyScalar(.61+.23*pan+.32*charge),weight);
      right.lerp(spill.copy(pink).multiplyScalar(.71-.26*pan+.36*charge),weight);
    }else{
      spill.setRGB(0,deep?.23:0,deep?.4:0);
      left.lerp(spill,weight);right.lerp(spill,weight);
    }
    face.visible=true;
  }
  function finish(){
    face.visible=false;
    if(face.parent!==scene)scene.add(face);
    cover(drawn&&!lost);
  }
  return {prepare,finish,invalidate};
}
