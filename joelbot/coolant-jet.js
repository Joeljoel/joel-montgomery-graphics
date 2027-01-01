// Pressurised coolant for the Crawler's port burst. Presentation only.
// One opaque, tearing liquid core with four loose strands, wrapped in soft
// vapour. Two draws. All motion is a pure function of the finale clock, so
// seeking, pausing and replaying always give the same frame.
import * as T from './vendor/three.module.min.js';

export const JET_END=2.7;   // the finale clock's original spray cutoff
const SIZE=128;

// Tiling noise: R broad billows, GB their slope, A fine wisps.
export function jetNoise(){
  let seed=0x2c9277b5;
  const rnd=()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
  function field(cells){
    const out=new Float32Array(SIZE*SIZE);
    let gain=1;
    for(const c of cells){
      const g=Float32Array.from({length:c*c},rnd);
      for(let y=0,i=0;y<SIZE;y++)for(let x=0;x<SIZE;x++,i++){
        const u=x*c/SIZE,v=y*c/SIZE,a=Math.floor(u),b=Math.floor(v),p=u-a,q=v-b;
        const s=p*p*(3-2*p),w=q*q*(3-2*q),a1=(a+1)%c,b1=(b+1)%c;
        out[i]+=gain*((g[b*c+a]*(1-s)+g[b*c+a1]*s)*(1-w)+(g[b1*c+a]*(1-s)+g[b1*c+a1]*s)*w);
      }
      gain*=.52;
    }
    let lo=Infinity,hi=-Infinity;
    for(const n of out){lo=Math.min(lo,n);hi=Math.max(hi,n)}
    return out.map(n=>(n-lo)/(hi-lo));
  }
  const broad=field([4,8,16,32]),wisps=field([9,18,36]),px=new Uint8Array(SIZE*SIZE*4),wrap=SIZE-1;
  const slope=n=>Math.round(255*Math.min(1,Math.max(0,.5+n*3.2)));
  for(let y=0,i=0;y<SIZE;y++)for(let x=0;x<SIZE;x++,i++){
    px[4*i]=Math.round(255*broad[i]);
    px[4*i+1]=slope(broad[y*SIZE+(x-1&wrap)]-broad[y*SIZE+(x+1&wrap)]);
    px[4*i+2]=slope(broad[(y-1&wrap)*SIZE+x]-broad[(y+1&wrap)*SIZE+x]);
    px[4*i+3]=Math.round(255*wisps[i]);
  }
  return px;
}

// position = distance along the jet, turn around it, strand (0 is the core).
export function jetCore(){
  const at=[],index=[];
  function tube(id,rows,sides){
    const first=at.length/3;
    for(let i=0;i<=rows;i++)for(let j=0;j<=sides;j++)at.push(i/rows,j/sides,id);
    for(let i=0;i<rows;i++)for(let j=0;j<sides;j++){
      const a=first+i*(sides+1)+j,b=a+sides+1;
      index.push(a,b,a+1,b,b+1,a+1);
    }
  }
  tube(0,60,16);
  for(let id=1;id<5;id++)tube(id,44,5);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(at,3));
  geo.setIndex(index);
  return geo;
}

// Every puff lives once. kind 0 rides the jet, 1 rolls out over the deck
// around the port, 2 spreads where the jet meets the Crawler.
export function jetPuffs(){
  const list=[],add=(kind,n,first,last,life)=>{
    for(let i=0;i<n;i++){
      const a=(i*.61803+.17*kind)%1,b=(i*.75488+.31+.23*kind)%1;
      list.push({kind,a,b,birth:first+(last-first)*i/(n-1),life:life+.18*a});
    }
  };
  add(1,10,0,1.25,1.0);
  add(0,34,.01,1.68,.76);
  add(2,12,.38,1.66,.82);
  return list;
}

const lane=`
uniform float time,ground;
uniform vec3 mouth,reach;
// Out of the breach, over, and down into the breastplate at u=.8. The rest
// of the path is inside the hull, so a leaning chest still meets the stream.
vec3 lane(float u,float power){
  return mouth+(reach*u+vec3(0.,1.9*u+1.75*sin(3.14159*u),0.))*power;
}
`;
const coreVertex=lane+`
varying vec3 vSeen,vOut,vAlong,vSun;
varying vec4 vStream;
void main(){
  vSeen=vOut=vAlong=vSun=vec3(0.);vStream=vec4(0.);
  gl_Position=vec4(2.,2.,2.,1.);
  if(time>=0.&&time<2.15){
    // Pressure fails at the end: the arc sinks back towards the port and tears.
    float wear=smoothstep(1.3,2.05,time),power=1.-.72*wear;
    float head=1.-pow(1.-min(time/.46,1.),1.5);
    float u=position.x*head*.97,turn=position.y*6.283185,id=position.z;
    vec3 at=lane(u,power),along=normalize(lane(u+.02,power)-at);
    vec3 side=normalize(cross(along,vec3(0.,1.,0.))),over=cross(side,along);
    float s=u*9.-time*14.,r,k=0.,hitting=0.;
    if(id<.5){
      // Wrenched out of a ragged hole: lobed and surging at the root, then
      // pulled by its own speed into a tight stream.
      float root=1.-smoothstep(0.,.24,u);
      r=mix(.38,.175,smoothstep(0.,.15,u))+.11*smoothstep(.3,.95,u);
      r*=1.+root*(.2*sin(3.*turn+1.3+time*6.)+.12*sin(5.*turn-time*11.));
      r*=1.+.07*sin(u*13.-time*29.);
      r*=1.+(.08+.2*u)*(sin(s*2.1+2.*turn)+.6*sin(s*3.7-3.*turn+1.3));
    }else{
      float w=id*1.5708+u*5.-time*5.;
      at+=(side*cos(w)+over*sin(w))*smoothstep(.04,.3,u)*(.15+.27*u)*(1.-.55*smoothstep(.55,.8,u));
      r=.038+.02*sin(s*3.1+id*2.);
      // Loose strands burst sideways off the plate and fall away in front.
      hitting=1.-smoothstep(0.,.3,wear);
      k=max(u-.8,0.)/.17;
      float fan=id*1.5708+.6+.25*sin(time*7.+id*2.);
      vec3 fling=vec3(1.25*cos(fan),.62*sin(fan),.6);
      at+=hitting*(lane(min(u,.8),power)-lane(u,power)+fling*k-vec3(0.,.95,.25)*k*k+vec3(0.,0.,.12*smoothstep(0.,.3,k)));
      along=normalize(mix(along,fling-vec3(0.,1.9,.5)*k,hitting*min(1.,4.*k)));
      side=normalize(cross(along,vec3(0.,1.,0.)));over=cross(side,along);
      r*=1.+.9*k*hitting;
    }
    r*=sqrt(clamp((1.-position.x)/.1,0.,1.))*(1.-.45*wear);
    // Rises from the liquid down in the broken bore.
    at.y-=.42*(1.-smoothstep(0.,.05,u));
    vec3 rim=side*cos(turn)+over*sin(turn);
    vec4 seen=modelViewMatrix*vec4(at+rim*r,1.);
    vSeen=seen.xyz;
    vOut=mat3(modelViewMatrix)*rim;
    vAlong=mat3(modelViewMatrix)*along;
    vSun=mat3(modelViewMatrix)*normalize(vec3(-.25,1.,.35));
    float strand=step(.5,id);
    // Holds together until it lands. Flung sheets start whole and shred.
    float loose=.62*smoothstep(.42,1.05,u)+.38*strand;
    loose=mix(loose,.32+.4*k,strand*hitting*smoothstep(.68,.8,u));
    vStream=vec4(u*3.-time*4.7+id*.37,position.y,u,loose+1.25*wear);
    gl_Position=projectionMatrix*seen;
  }
}`;
const coreFragment=`
uniform sampler2D noise;
varying vec3 vSeen,vOut,vAlong,vSun;
varying vec4 vStream;
void main(){
  vec4 a=texture2D(noise,vStream.xy);
  vec4 b=texture2D(noise,vStream.xy*vec2(1.7,2.)+.37);
  float streak=.6*a.r+.4*b.a;
  // Solid at the port, then sheets, then ever finer spray near the hull.
  float fleck=texture2D(noise,vStream.xy*vec2(3.7,5.)+.61).a;
  float hold=mix(streak,fleck,.6*smoothstep(.35,.85,vStream.z))-.85*vStream.w+.12*(1.-smoothstep(0.,.12,vStream.w));
  if(hold<0.)discard;
  vec3 rim=normalize(vOut),along=normalize(vAlong),sun=normalize(vSun),eye=normalize(-vSeen);
  vec3 n=normalize(rim+along*(a.g-.5)*1.1+cross(rim,along)*(b.b-.5)*1.1);
  float glance=pow(1.-clamp(dot(n,eye),0.,1.),1.8);
  vec3 c=mix(vec3(.2,.52,.7),vec3(.66,.88,.96),clamp(.24+.5*glance+.8*smoothstep(.42,.74,streak),0.,1.));
  c=mix(c,vec3(.8,.93,1.),.4*vStream.z);
  // Torn lips whip air into the root of the stream.
  c=mix(c,vec3(.86,.96,1.),.6*(1.-smoothstep(.03,.2,vStream.z))*smoothstep(.42,.68,fleck));
  c*=.74+.34*max(dot(n,sun),0.);
  // Torn edges froth white.
  c=mix(vec3(.84,.95,1.),c,smoothstep(0.,.17,hold));
  // A cold wet glint, not polished plastic.
  c+=.22*pow(max(dot(n,normalize(sun+eye)),0.),40.);
  gl_FragColor=vec4(min(c,vec3(1.)),1.);
  #include <colorspace_fragment>
}`;
const mistVertex=lane+`
attribute vec2 span;
attribute vec3 seed;
varying vec2 vQuad;
varying vec4 vLook;
varying vec3 vSpot,vSun;
void main(){
  vQuad=position.xy;vLook=vec4(0.);vSpot=vSun=vec3(0.);
  gl_Position=vec4(2.,2.,2.,1.);
  float age=(time-span.x)/span.y;
  if(time>=0.&&age>0.&&age<1.){
    mat3 look=mat3(modelViewMatrix);
    vec3 at;
    vec2 dir;
    float size,stretch=1.,push=0.,veil=1.;
    if(seed.x<.5){
      // Shear drags vapour along the jet, slower than the core, and rolls it outward.
      float run=1.-pow(1.-age,1.6),u=.015+run*(.5+.42*seed.y);
      float power=1.-.72*smoothstep(1.3,2.05,time)*(1.-.6*age);
      at=lane(u,power);
      vec3 along=normalize(lane(u+.02,power)-at);
      vec3 side=normalize(cross(along,vec3(0.,1.,0.))),over=cross(side,along);
      float w=seed.z*6.283185+age*(seed.y>.5?1.9:-1.9);
      vec3 off=(side*cos(w)+over*sin(w))*(.16+.66*pow(age,.8)*(.4+.6*seed.y));
      at+=off;at.y-=.8*age*age;
      size=.4+.98*pow(age,.6);
      vec2 flow=(look*along).xy;
      float l=length(flow);
      dir=l>.001?flow/l:vec2(1.,0.);
      stretch=1.+.9*(1.-age)*l;
      // Clear of the core, in front or behind, so no puff slices through it.
      // Dense halo behind, thinner veil in front, so the core stays readable.
      // Eased, because a puff can swirl from one side to the other.
      float front=clamp((look*off).z/.12,-1.,1.);
      push=.24*front;
      veil=.8-.2*front;
    }else{
      float k=1.-pow(1.-age,1.9),w=seed.z*6.283185;
      if(seed.x<1.5){
        // Low, wide banks creeping out across the deck.
        float d=.4+1.55*k;
        at=mouth+vec3(cos(w)*d,.24+.3*age,sin(w)*d);
        size=.42+.72*k;
        stretch=1.4;
        w=(seed.y-.5)*.5;
      }else{
        // Atomised burst thrown back off the hull, then sinking.
        at=lane(.8,1.)+vec3((seed.z-.5)*3.2*k,(seed.y-.35)*1.4*k-1.3*age*age,.3+.7*k);
        size=.5+.95*k;
        veil=.85;
        w+=(seed.y-.5)*1.6*age;
      }
      dir=vec2(cos(w),sin(w));
    }
    vec4 seen=modelViewMatrix*vec4(at,1.);
    seen.z+=push;
    vec2 p=position.xy*size*vec2(stretch,1.),across=vec2(-dir.y,dir.x);
    vec2 shift=dir*p.x+across*p.y;
    seen.xy+=shift;
    vSpot=at+vec3(shift,push)*look;
    vec3 sun=look*normalize(vec3(-.25,1.,.35));
    vSun=vec3(dot(sun.xy,dir),dot(sun.xy,across),sun.z);
    // The lens fade also keeps Joelbot clear in the close cut, where he
    // stands about two metres away and the port about three.
    float show=veil*smoothstep(0.,.06,age)*(1.-smoothstep(.4,1.,age))*smoothstep(1.7,3.1,-seen.z);
    vLook=vec4(age,show,seed.yz);
    gl_Position=projectionMatrix*seen;
  }
}`;
const mistFragment=`
uniform sampler2D noise;
uniform float ground;
uniform vec2 hull;
varying vec2 vQuad;
varying vec4 vLook;
varying vec3 vSpot,vSun;
void main(){
  float r=length(vQuad),age=vLook.x;
  if(r>=1.)discard;
  // Two drifting layers. The broad one bends the fine one, so wisps curl.
  vec2 home=vQuad*.22+vLook.zw*vec2(3.7,5.3);
  vec4 broad=texture2D(noise,home+vec2(-.19,.08)*age);
  vec2 curl=broad.gb-.5;
  vec4 wisp=texture2D(noise,home*2.3+curl*.3-vec2(.32,-.14)*age);
  float body=.62*broad.r+.38*wisp.a;
  // Bend the outline too, so a puff is a ragged billow and never a disc.
  vec2 bent=vQuad+curl*.8+(wisp.gb-.5)*.35;
  float d=1.2*(1.-dot(bent,bent))+2.5*(body-.5)-.2-.6*age;
  float alpha=smoothstep(0.,.8,d)*(1.-smoothstep(.55,1.,r))*vLook.y*.86;
  // Melt into the deck and hull instead of being cut by them.
  alpha*=smoothstep(0.,.28,vSpot.y-ground);
  float gap=length(max(abs(vSpot.xz-hull)-vec2(2.,1.6),0.));
  alpha*=mix(smoothstep(0.,.45,gap),1.,smoothstep(3.6,4.6,vSpot.y-ground));
  if(alpha<.004)discard;
  vec3 n=normalize(vec3(vQuad*.9+curl*1.5+(wisp.gb-.5)*.8,sqrt(1.-r*r)+.35));
  float lit=smoothstep(-.35,.95,dot(n,normalize(vSun)));
  gl_FragColor=vec4(mix(vec3(.36,.53,.67),vec3(.92,.97,1.),lit),alpha);
  #include <colorspace_fragment>
}`;

export function coolantJet(parent){
  const noise=new T.DataTexture(jetNoise(),SIZE,SIZE,T.RGBAFormat);
  noise.name='Coolant vapour';noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;
  noise.generateMipmaps=true;noise.needsUpdate=true;
  const uniforms={time:{value:-1},ground:{value:0},mouth:{value:new T.Vector3()},
    reach:{value:new T.Vector3()},hull:{value:new T.Vector2()},noise:{value:noise}};
  const core=new T.Mesh(jetCore(),new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:coreVertex,fragmentShader:coreFragment}));
  const quad=new T.PlaneGeometry(2,2),geo=new T.InstancedBufferGeometry(),puffs=jetPuffs();
  geo.setIndex(quad.index);geo.setAttribute('position',quad.attributes.position);
  geo.setAttribute('span',new T.InstancedBufferAttribute(new Float32Array(puffs.flatMap(p=>[p.birth,p.life])),2));
  geo.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(puffs.flatMap(p=>[p.kind,p.a,p.b])),3));
  geo.instanceCount=puffs.length;
  const mist=new T.Mesh(geo,new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:mistVertex,fragmentShader:mistFragment,forceSinglePass:true,transparent:true,depthWrite:false}));
  core.name='Coolant core';mist.name='Coolant vapour';mist.renderOrder=4;
  // Each program links on one empty draw during the approach, not on the burst frame.
  const cold=new Set([core,mist]);
  for(const m of [core,mist]){
    m.frustumCulled=false;m.castShadow=m.receiveShadow=false;
    m.onAfterRender=()=>{cold.delete(m)};
    parent.add(m);
  }
  return {core,mist,update(t,f,b,h,lip=.15){
    const on=t>=0&&t<JET_END;
    uniforms.time.value=on?t:-1;
    core.visible=on&&t<2.15||cold.has(core);
    mist.visible=on||cold.has(mist);
    if(!on)return;
    uniforms.ground.value=h;
    uniforms.mouth.value.set(f.pipeX,h+lip,f.pipeZ);
    uniforms.reach.value.set(b.x-f.pipeX,0,b.z+1.45-f.pipeZ);
    uniforms.hull.value.set(b.x,b.z);
  }};
}
