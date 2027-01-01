// Soapy water laid down by Scrub Bruiser's rollers and rear tyres. Every sample is
// written once in plaza space and never moved: only the newest segment stretches to
// reach the live contact patch. One mesh, one draw, one fixed ring buffer.
import * as T from './vendor/three.module.min.js';

export const SOAP_LIFE=9;
// Offsets from the chassis centre: across, along, half width, contact depth.
const LANES=[[-.72,1.658,.53,.30],[.72,1.658,.53,.30],[-1.243,-.96,.29,.24],[1.243,-.96,.29,.24]];
const CAP=320,STRIDE=9,SEG=LANES.length*4*STRIDE,STEP=.5,TURN=.11,LIFT=.06;

// R broad noise, G fine noise, B bubble film and rims, A bubble identity (when it pops).
function soapNoise(){
  const N=128,data=new Uint8Array(N*N*4),table=new Float32Array(4096);
  let seed=74321;
  for(let i=0;i<table.length;i++){seed=(seed*16807)%2147483647;table[i]=seed/2147483647}
  const at=(x,y,n,k)=>table[(((y+n)%n)*n+(x+n)%n+k*577)&4095];
  const smooth=(u,v,n,k)=>{
    const x=Math.floor(u*n),y=Math.floor(v*n);let a=u*n-x,b=v*n-y;
    a=a*a*(3-2*a);b=b*b*(3-2*b);
    return (at(x,y,n,k)*(1-a)+at(x+1,y,n,k)*a)*(1-b)+(at(x,y+1,n,k)*(1-a)+at(x+1,y+1,n,k)*a)*b;
  };
  const cells=13;
  for(let j=0,o=0;j<N;j++)for(let i=0;i<N;i++){
    const u=i/N,v=j/N,x=Math.floor(u*cells),y=Math.floor(v*cells);
    let near=9,id=0;
    for(let q=-1;q<=1;q++)for(let p=-1;p<=1;p++){
      const X=x+p,Y=y+q,r=.27+.42*at(X,Y,cells,3);
      const d=Math.hypot(X+.2+.6*at(X,Y,cells,1)-u*cells,Y+.2+.6*at(X,Y,cells,2)-v*cells)/r;
      if(d<near){near=d;id=at(X,Y,cells,4)}
    }
    const rim=Math.max(0,1-Math.abs(near-.83)/.27),fill=near<1?.36:0;
    data[o++]=255*(.65*smooth(u,v,4,5)+.35*smooth(u,v,9,6));
    data[o++]=255*(.55*smooth(u,v,14,7)+.45*smooth(u,v,31,1));
    data[o++]=255*Math.min(1,fill+.7*rim);
    data[o++]=255*id;
  }
  const map=new T.DataTexture(data,N,N);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.anisotropy=2;map.needsUpdate=true;
  return map;
}

function soapMaterial(clock){
  const soap={value:soapNoise()};
  // Lit like the paving, so the foam dims in shade and under the machine.
  const mat=new T.MeshLambertMaterial({transparent:true,depthWrite:false,
    // Without this three.js draws a transparent double-sided mesh twice.
    side:T.DoubleSide,forceSinglePass:true,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  mat.name='Soapy water';
  mat.onBeforeCompile=s=>{
    s.uniforms.uSoapTime=clock;s.uniforms.uSoap=soap;
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      attribute vec4 soap;attribute vec2 soapLane;
      uniform float uSoapTime;varying vec4 vSoap;varying vec2 vSoapLane;`)
      .replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      vSoap=vec4(soap.x*soapLane.x,soap.y,uSoapTime-soap.z,soap.w);vSoapLane=soapLane;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      uniform sampler2D uSoap;varying vec4 vSoap;varying vec2 vSoapLane;`)
      .replace('#include <normal_fragment_maps>',`
      normal=normalize(vNormal);
      float age=vSoap.z/${SOAP_LIFE.toFixed(2)};
      if(age>=1.||vSoap.w<=.002)discard;
      vec2 q=vSoap.xy;float hw=vSoapLane.x,shift=vSoapLane.y*.37;
      vec4 broad=texture2D(uSoap,q*vec2(.31,.19)+shift);
      float streak=texture2D(uSoap,vec2(q.x*.86+shift,q.y*.045)).g;
      vec4 froth=texture2D(uSoap,q*.38+shift+broad.xy*.05),fizz=texture2D(uSoap,q*.83+shift);
      float dry=smoothstep(.40,1.,age);
      // Uneven waterline. It draws in from both edges as the paving dries.
      float body=hw-abs(q.x)-.13+(broad.r-.5)*.34+(broad.g-.5)*.10
        -(1.-vSoap.w)*hw*.8-dry*hw*(.35+broad.g);
      float keep=(1.-smoothstep(.62,1.,age))*smoothstep(0.,.4,vSoap.w);
      float film=smoothstep(0.,.13,body)*mix(.5,1.,smoothstep(.32,.62,streak))*keep;
      // Lather gathers at the waterline and in loose clumps, then pops bubble by bubble.
      float rim=smoothstep(-.05,.02,body)*(1.-smoothstep(.08,.31,body));
      float clump=smoothstep(.50,.64,broad.r*.55+streak*.45)*smoothstep(0.,.1,body);
      float fresh=1.-smoothstep(.03,.48,age);
      float bubbles=max(froth.b*smoothstep(0.,.14,froth.a*.95+.24-age),
        .8*fizz.b*smoothstep(0.,.14,fizz.a*.80+.14-age));
      float foam=clamp(max(rim,clump*.8)*(.42*fresh+bubbles)*keep,0.,1.);
      float graze=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float sheen=film*smoothstep(.40,.60,streak*.6+broad.r*.4)*(.34+.66*graze);
      // Dark wet stone, then broken sky reflection, then pale foam.
      vec3 tone=vec3(.075,.33,.43);float a=film*.44,b=sheen*.58;
      float mixed=b+a*(1.-b);tone=(vec3(.52,.86,1.)*b+tone*a*(1.-b))/max(.001,mixed);
      vec3 lather=mix(vec3(.80,.94,.99),vec3(1.,.95,.98),froth.a);
      b=foam*.93;a=b+mixed*(1.-b);tone=(lather*b+tone*mixed*(1.-b))/max(.001,a);
      diffuseColor=vec4(tone,a);`);
  };
  return mat;
}

export function soapTrail(parent,b){
  const clock={value:0},material=soapMaterial(clock);
  const data=new Float32Array(CAP*SEG),buffer=new T.InterleavedBuffer(data,STRIDE);
  buffer.setUsage(T.DynamicDrawUsage);
  const geo=new T.BufferGeometry(),index=new Uint16Array(CAP*LANES.length*6);
  geo.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0));
  geo.setAttribute('soap',new T.InterleavedBufferAttribute(buffer,4,3));
  geo.setAttribute('soapLane',new T.InterleavedBufferAttribute(buffer,2,7));
  for(let i=0,v=0;i<index.length;i+=6,v+=4){
    index[i]=v;index[i+1]=v+1;index[i+2]=v+2;index[i+3]=v+2;index[i+4]=v+1;index[i+5]=v+3;
  }
  geo.setIndex(new T.BufferAttribute(index,1));geo.setDrawRange(0,0);
  const mesh=new T.Mesh(geo,material);
  mesh.name='Soap trails';mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.visible=false;
  mesh.renderOrder=-1;parent.add(mesh);

  // Absolute segment numbers. A segment lives at number % CAP.
  let head=0,tail=0,dirty=0,laying=false,serial=0,resetId;
  let px=0,pz=0,pyaw=0;
  const born=new Float64Array(CAP);
  // Committed end of each lane: position, unit travel, half width, distance, strength.
  const ends=LANES.map(()=>({x:0,z:0,u:0,v:1,hw:0,s:0,k:0}));
  const next={x:0,z:0,u:0,v:1,hw:0,s:0,k:0};
  const first={start:0,count:0},second={start:0,count:0};
  mesh.onAfterRender=()=>{dirty=head};

  function clear(){
    head=tail=dirty=0;laying=false;mesh.visible=false;geo.setDrawRange(0,0);
  }
  function vertex(o,q,side,time,lane){
    data[o]=q.x+side*q.v*q.hw;data[o+1]=b.y+LIFT;data[o+2]=q.z-side*q.u*q.hw;
    data[o+3]=side;data[o+4]=q.s;data[o+5]=time;data[o+6]=q.k;data[o+7]=q.hw;data[o+8]=lane;
  }
  function contact(q,lane,x,z,yaw){
    const [across,along]=LANES[lane],u=Math.sin(yaw),v=Math.cos(yaw);
    q.x=x+across*v+along*u;q.z=z-across*u+along*v;
  }
  function begin(time){
    laying=true;px=b.x;pz=b.z;pyaw=b.yaw;
    for(let i=0;i<LANES.length;i++){
      const q=ends[i];contact(q,i,px,pz,pyaw);
      q.u=Math.sin(pyaw);q.v=Math.cos(pyaw);q.hw=LANES[i][2];q.s=0;q.k=0;q.t=time;
    }
  }
  // Write segment `head` from the committed ends to this pose. Only a commit moves the ends.
  function segment(x,z,yaw,time,commit){
    const slot=head%CAP,U=Math.sin(yaw),V=Math.cos(yaw);
    if(head-tail>=CAP)tail=head-CAP+1;
    for(let i=0;i<LANES.length;i++){
      const from=ends[i],[,,half,depth]=LANES[i];
      contact(next,i,x,z,yaw);
      const dx=next.x-from.x,dz=next.z-from.z,d=Math.hypot(dx,dz);
      next.u=from.u;next.v=from.v;
      if(d>.03){
        // An unloading tyre may reverse. Keep left and right on their own sides.
        const flip=dx*from.u+dz*from.v<0?-1:1;
        next.u=flip*dx/d;next.v=flip*dz/d;
      }
      // Width swept by the patch: a sideways slide leaves a narrower smear.
      const grip=Math.abs(next.u*U+next.v*V);
      next.hw=half*grip+depth*Math.sqrt(Math.max(0,1-grip*grip));
      next.s=from.s+d;next.k=commit?Math.min(1,next.s/1.1):0;
      const o=slot*SEG+i*4*STRIDE;
      vertex(o,from,-1,from.t,i);vertex(o+STRIDE,from,1,from.t,i);
      vertex(o+2*STRIDE,next,-1,time,i);vertex(o+3*STRIDE,next,1,time,i);
      if(commit){
        from.x=next.x;from.z=next.z;from.u=next.u;from.v=next.v;
        from.hw=next.hw;from.s=next.s;from.k=next.k;from.t=time;
      }
    }
    born[slot]=time;
    if(commit){px=x;pz=z;pyaw=yaw;head++}
  }
  function lay(time){
    const x=px,z=pz,yaw=pyaw,then=ends[0].t;
    const dx=b.x-x,dz=b.z-z,dy=b.yaw-yaw;
    const span=Math.max(Math.hypot(dx,dz)/STEP,Math.abs(dy)/TURN);
    // A teleport, not a slide. Start a separate track.
    if(span>24){begin(time);return}
    // Resample long display frames so the arcs match at any frame rate.
    for(let k=1;k<=span;k++){const f=k/span;segment(x+dx*f,z+dz*f,yaw+dy*f,then+(time-then)*f,true)}
    segment(b.x,b.z,b.yaw,time,false);
  }
  function upload(end){
    // Fixed range objects: nothing is allocated while he slides.
    const n=Math.min(CAP,end-dirty),at=(end-n)%CAP,ranges=buffer.updateRanges;
    if(n<=0)return;
    ranges.length=0;
    first.start=at*SEG;first.count=Math.min(n,CAP-at)*SEG;ranges.push(first);
    if(at+n>CAP){second.start=0;second.count=(at+n-CAP)*SEG;ranges.push(second)}
    buffer.needsUpdate=true;
  }
  return {
    mesh,
    // Same geometry and material, so the program is ready before his first charge.
    warm(){const q=new T.Mesh(geo,material);q.receiveShadow=true;return q},
    update(s){
      const time=s.time;
      if(b.chargeSerial<serial||resetId!==s.resetId||time<clock.value)clear();
      serial=b.chargeSerial;resetId=s.resetId;clock.value=time;
      const on=b.phase==='rush'||b.phase==='spinout';
      let end=head;
      if(on){
        if(!laying)begin(time);
        lay(time);end=head+1;
      }else if(laying){
        // Leave the last stretch where it stopped, tapered to nothing.
        laying=false;head++;end=head;
      }
      if(end===0)return;
      while(tail<end&&time-born[tail%CAP]>SOAP_LIFE)tail++;
      if(tail>=end){clear();return}
      upload(end);
      const at=tail%CAP,n=end-tail,k=LANES.length*6;
      if(at+n<=CAP)geo.setDrawRange(at*k,n*k);else geo.setDrawRange(0,CAP*k);
      mesh.visible=true;
    }
  };
}
