// Pressurised water shots for the Works launch pads and wall nozzles.
// Every ring of the stream is a parcel with its own emission time. It leaves
// the nozzle, slows, falls and tears apart on its own age. Closing the valve
// only stops new parcels; the ones already out keep travelling.
const TAU=Math.PI*2;
const NOISE=`
  float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float noise(vec3 x){
    vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
  }`;
let sheet=null,bulb=null,bead=null;

// Two nested sleeves in one draw: a dense core, then a torn outer sheath.
function sleeves(T){
  if(sheet)return sheet;
  const around=28,along=40,pos=[],uv=[],layer=[],index=[];
  for(let l=0;l<2;l++){
    const base=pos.length/3;
    for(let j=0;j<=along;j++)for(let i=0;i<=around;i++){pos.push(0,0,0);uv.push(i/around,j/along);layer.push(l)}
    for(let j=0;j<along;j++)for(let i=0;i<around;i++){
      const a=base+j*(around+1)+i,b=a+around+1;index.push(a,b,a+1,b,b+1,a+1);
    }
  }
  sheet=new T.BufferGeometry();
  sheet.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  sheet.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  sheet.setAttribute('layer',new T.Float32BufferAttribute(layer,1));
  sheet.setIndex(index);
  return sheet;
}

const streamVertex=`
  uniform float now,end,life,drag,grav,r0,sag,span;
  uniform vec3 vel,sideA,sideB;
  attribute float layer;
  varying vec4 flow;
  varying vec3 tone;
  varying float facing;
  void main(){
    float u=uv.x*6.2831853,closed=step(.0001,now-end);
    float young=max(0.,now-end),old=max(young,min(now,life)),run=old-young;
    // Fingers at both ends, so neither the front nor the tail is a clean cut.
    old-=min(.055,run*.3)*(.5+.5*sin(5.*u+1.7)*sin(2.*u+.6));
    young+=closed*min(.08,run*.35)*(.5+.5*sin(4.*u+2.1)*sin(3.*u));
    float a=mix(young,max(old,young),uv.y),e=now-a,lead=old-a;
    float t=(1.-exp(-drag*a))/drag,pace=1.-sag*pow(clamp(e/span,0.,1.),2.);
    vec3 c=vel*pace*t;c.y-=.5*grav*a*a;
    float cap=sqrt(clamp(lead/.03,0.,1.))*mix(1.,sqrt(clamp((a-young)/.05,0.,1.)),closed);
    float ridge=.5*sin(5.*u+e*38.)+.3*sin(9.*u-e*61.)+.2*sin(3.*u+e*90.);
    float r=r0*(.8+(1.15+.8*layer)*a+.45*exp(-lead*16.)*min(1.,now*9.));
    r*=1.+.12*ridge*(1.+2.5*a)+layer*(.17+.1*sin(7.*u-e*47.));
    r*=cap;
    vec3 out1=sideA*cos(u)+sideB*sin(u);
    // The column stays straight near the valve and starts to curl with age.
    vec3 curl=(sideA*sin(e*33.+a*4.)+sideB*cos(e*29.-a*5.))*.5*min(1.,a*a*2.);
    vec4 eye=modelViewMatrix*vec4(c+out1*r+curl,1.);
    facing=abs(dot(normalize(normalMatrix*out1),normalize(eye.xyz)));
    flow=vec4(cos(u),sin(u),e,a/life);
    tone=vec3(exp(-lead*20.),closed*exp(-(a-young)*16.),layer);
    gl_Position=projectionMatrix*eye;
  }`;
const streamFragment=`
  varying vec4 flow;
  varying vec3 tone;
  varying float facing;
  ${NOISE}
  void main(){
    float e=flow.z,age=flow.w;
    float n=.44*noise(vec3(flow.xy*1.7+4.,e*17.))+.32*noise(vec3(flow.xy*5.3+9.,e*15.))+.24*noise(vec3(flow.xy*8.+2.,e*64.));
    float wear=1.12*smoothstep(.2,1.,age)+.64*tone.z+.3*tone.x+.36*tone.y;
    float left=n-(wear*.86-.1);
    float alpha=smoothstep(0.,.055,left);
    if(alpha<.01)discard;
    float torn=(1.-smoothstep(.015,.085,left))*smoothstep(.06,.4,wear);
    float streak=smoothstep(.6,.74,noise(vec3(flow.xy*6.2,e*10.+3.)))+.6*smoothstep(.7,.8,noise(vec3(flow.xy*3.,e*34.)));
    float rim=pow(1.-facing,2.5);
    vec3 col=mix(vec3(.002,.1,.6),vec3(.003,.56,.98),smoothstep(.28,.72,n));
    float foam=max(max(torn*.9,streak*.7),max(rim*.2,.6*tone.x*n*1.6));
    foam=max(foam,.1*tone.z+.3*smoothstep(.45,.95,age));
    gl_FragColor=vec4(mix(col,vec3(.86,1.,1.),clamp(foam,0.,1.)),alpha*mix(.95,.8,tone.z));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// Pressure bulge: water crowding the outlet, spinning tighter as it builds.
function swell(T){
  return new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:{value:0},power:{value:0}},
    vertexShader:`
      uniform float clock,power;varying vec3 at;
      void main(){
        float a=atan(position.z,position.x),r=length(position.xz);
        float shake=.09*power*sin(a*5.+clock*31.)+.07*power*sin(a*3.-clock*43.);
        vec3 p=position;p.y+=shake*(1.-r*r);p.xz*=1.+shake*.7;at=vec3(cos(a),sin(a),r);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float clock,power;varying vec3 at;
      ${NOISE}
      void main(){
        float w=at.z*5.-clock*(5.+9.*power),c=cos(w*.6),s=sin(w*.6);
        vec2 q=mat2(c,-s,s,c)*at.xy;
        float n=.6*noise(vec3(q*1.9+5.,at.z*2.-clock*2.))+.4*noise(vec3(q*4.3+9.,at.z*5.-clock*5.));
        float foam=smoothstep(.62-.07*power,.72-.05*power,n)+.4*smoothstep(.88,1.,at.z);
        vec3 col=mix(vec3(.003,.2,.72),vec3(.004,.74,1.),smoothstep(.25,.7,n));
        gl_FragColor=vec4(mix(col,vec3(.86,1.,1.),min(1.,foam)),.92*smoothstep(0.,.18,power));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
}

// One outlet. `slugs` shots may overlap; all buffers are allocated once.
export function waterOutlet(T,live,{x,y,z,axis,sideA,sideB,r0,drag,grav,life,span=1,sag=0,slugs=1,drops=44,crown=false,mouth,dome,reach}){
  const up=new T.Vector3(0,1,0),N=new T.Vector3(...axis),A=new T.Vector3(...sideA),B=new T.Vector3(...sideB);
  bulb||=new T.SphereGeometry(1,28,8,0,TAU,0,Math.PI/2);
  bead||=new T.IcosahedronGeometry(1,0);
  const bulge=new T.Mesh(bulb,swell(T));
  bulge.position.set(x,y,z);bulge.quaternion.setFromUnitVectors(up,N);bulge.visible=false;live.add(bulge);
  const ink=new T.MeshBasicMaterial({color:0xb4f7ff});
  const shots=Array.from({length:slugs},()=>{
    const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      uniforms:{now:{value:0},end:{value:99},life:{value:life},drag:{value:drag},grav:{value:grav},r0:{value:r0},sag:{value:sag},span:{value:span},
        vel:{value:new T.Vector3()},sideA:{value:A},sideB:{value:B}},vertexShader:streamVertex,fragmentShader:streamFragment});
    // All shader sleeves use immutable local attributes and triangle order.
    // Only the conservative world-oriented bounds differ per outlet/shot.
    const source=sleeves(T),geometry=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(source.attributes))geometry.setAttribute(name,attr);
    geometry.setIndex(source.index);
    geometry.boundingSphere=new T.Sphere(N.clone().multiplyScalar(reach/2),reach/2+3);
    const core=new T.Mesh(geometry,material),spray=new T.InstancedMesh(bead,ink,drops);
    spray.boundingSphere=geometry.boundingSphere;
    core.position.set(x,y,z);spray.position.copy(core.position);
    core.visible=spray.visible=false;core.renderOrder=1;live.add(core,spray);
    return {core,spray,u:material.uniforms};
  });
  const m=new T.Matrix4(),p=new T.Vector3(),v=new T.Vector3(),q=new T.Quaternion(),k=new T.Vector3();
  const place=(spray,i,size,long)=>{
    if(v.lengthSq()>1e-6)q.setFromUnitVectors(up,v.normalize());
    spray.setMatrixAt(i,m.compose(p,q,k.set(size,size*long,size)));
  };
  const around=(a,r)=>p.addScaledVector(A,Math.cos(a)*r).addScaledVector(B,Math.sin(a)*r);
  const hide=()=>{bulge.visible=false;for(const s of shots)s.core.visible=s.spray.visible=false};
  // power: 0..1 pressure at the outlet. list: [{t,end,vel}] per shot.
  const update=(clock,power,list)=>{
    bulge.visible=power>.01;
    if(bulge.visible){
      // Swells, then draws back in the last instant before it lets go.
      const pinch=power>.8?1-.45*Math.sin((power-.8)/.2*Math.PI):1;
      bulge.scale.set(mouth*(.7+.3*power),dome*(.15+.85*power)*pinch,mouth*(.7+.3*power));
      bulge.material.uniforms.clock.value=clock;bulge.material.uniforms.power.value=power;
    }
    for(let n=0;n<shots.length;n++){
      const s=shots[n],o=list[n],T0=o.t,alive=T0<o.end+life,spit=!alive&&n===0&&power>.01;
      s.core.visible=alive||spit;s.spray.visible=alive||spit;
      if(!s.core.visible)continue;
      s.u.now.value=alive?T0:0;s.u.end.value=alive?o.end:99;s.u.vel.value.copy(o.vel);
      for(let i=0;i<drops;i++){
        const a0=i*i*1.7+i*.9;let size=0,long=1;p.set(0,0,0);v.set(0,0,0);
        if(spit){
          // Beads shaken loose by the pressure, before the valve opens.
          if(i<16){
            const f=(clock*2.7+i*.618)%1;
            p.addScaledVector(N,mouth*.4+power*(2.1*f-1.5*f*f));around(a0,mouth*(.35+.6*f));
            size=power*(.03+.008*(i%5))*(1-f*f);
          }
        }else if(crown&&i%4===0){
          // First kick: a low ring of water thrown off the rim of the pad.
          const a=T0-(i%5)*.008;
          if(a>0&&a<.62){
            const out=3.4+(i%7)*.45,rise=3.6+(i%3)*1.5;
            p.y=Math.max(.02,rise*a-12*a*a);around(a0,.75+out*a);
            v.set(0,rise-24*a,0).addScaledVector(A,Math.cos(a0)*out).addScaledVector(B,Math.sin(a0)*out);
            size=(.055+.014*(i%4))*(1-(a/.62)**3);long=1.9;
          }
        }else{
          const off=(i*.618%1)*life;let e=off+life*Math.floor((T0-off)/life);
          if(e>o.end)e-=life*Math.ceil((e-o.end)/life);
          const a=T0-e;
          if(e>=0&&a>0&&a<life){
            const pace=1-sag*Math.min(1,e/span)**2,go=pace*(1-Math.exp(-drag*a))/drag,slow=pace*Math.exp(-drag*a);
            const out=.5+(i%7)*.42;
            p.copy(o.vel).multiplyScalar(go);p.y-=grav*a*a/2;around(a0,r0*.85+out*a);
            v.copy(o.vel).multiplyScalar(slow);v.y-=grav*a;long=1+Math.min(2.2,v.length()*.09);
            v.addScaledVector(A,Math.cos(a0)*out).addScaledVector(B,Math.sin(a0)*out);
            size=(.036+.013*(i%6))*Math.min(1,a*16)*(1-(a/life)**3);
          }
        }
        place(s.spray,i,size,long);
      }
      s.spray.instanceMatrix.needsUpdate=true;
    }
  };
  return {update,hide};
}
