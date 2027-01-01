import * as T from './vendor/three.module.min.js';
import {uploadGuestPrefix as uploadPackedPrefix} from './guest-upload.js?v=0.788.0-dev';
import {parkAsset} from './park-assets.js?v=0.1731.0-dev';
import {registerPressurePortBounds} from './summit-main-frustum.js?v=0.1731.0-dev';

// Extra metres per second in the downstream texture coordinate only.
// Keep the original clocks for hull contact, spray, jet pulses and shutdown.
const surfaceDrift=4.5;

// Station of the last water released in the opening. Start upstream of
// the sill and accelerate down the first drop, then limit the speed.
// Derive it from shot age so a pause, skip or reset needs no saved state.
function palmTail(age){
  const t=age-21.6;
  if(t<0)return -10;
  // The tail reaches station zero as the latch seats 1.32 s into
  // the shot. Limit acceleration after the plunge into the tubes.
  const a=Math.min(t,5.4);
  return -3.4+a*(.6+1.5*a)+16.8*(t-a);
}

// Shared by the swept lining, the wetted boarding shoe and the lip wash.
// Leave slower threads down the middle after the thin edges have run off.
const recedingFilm=`
  uniform float uTailMetres;
  float remaining(float distanceAlong,float across,vec2 wave,vec2 chop){
    float ahead=distanceAlong-uTailMetres;
    if(ahead>2.5)return 1.;
    float fringe=.46*sin(13.*across+2.2*wave.y)+.35*wave.x+.21*chop.y;
    float depth=ahead+.89-1.54*abs(across)+fringe;
    return smoothstep(-1.43,1.03,depth);
  }
`;

// Share the ripple field. Palm coasts to a stop on its own clock.
// One tile in metres, sampled along the track rather than in world space.
const films=new Map();
// Different cache-busted importers retain their own texture objects and clocks.
// The generated image bytes alone are immutable and identical.
const imageKey=Symbol.for("joelbot.slide-film-images.1"),images=globalThis[imageKey]??=new Map();
// Keep the Texture and animated transform/clock per importer. Only the
// immutable image source is interned, so matching WebGL samplers can reuse
// their GPU texture allocation rather than uploading the same canvas again.
const sourceKey=Symbol.for("joelbot.slide-film-sources.1"),sources=globalThis[sourceKey]??=new Map();
function shareFilmSource(key,map){
  const source=sources.get(key),data=map.source.data;
  if(source&&(source.data===data||key==="summit"&&source.data?.data===data?.data&&
      source.data.width===data.width&&source.data.height===data.height))map.source=source;
  else sources.set(key,map.source);
  return map;
}

export function filmMap(key){
  if(key==='palm')key='summit';
  if(films.has(key))return films.get(key);
  if(key==='summit'){
    const map=shareFilmSource(key,rippleField());
    films.set(key,map);
    return map;
  }
  const cached=images.get(key);
  if(cached){const map=shareFilmSource(key,new T.CanvasTexture(cached));map.colorSpace=T.SRGBColorSpace;map.wrapT=T.RepeatWrapping;films.set(key,map);return map;}
  const c=document.createElement('canvas'),w=c.width=256,h=c.height=768;
  const center='#70ddff83';
  const g=c.getContext('2d'),wash=g.createLinearGradient(0,0,w,0);
  for(const [u,color] of [[0,'#b3f6ff49'],[.16,'#92e7ff95'],[.5,center],[.84,'#92e7ff95'],[1,'#b3f6ff49']])wash.addColorStop(u,color);
  g.fillStyle=wash;g.fillRect(0,0,w,h);
  let seed=25;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<210;i++){
    const edge=i<68, x=edge?(i%2?35:221)+19*(rand()-.5):w*rand(),y=h*rand();
    const len=12+rand()**2*(edge?146:72),width=.55+rand()*(edge?2:1.35);
    for(const offset of [-h,0]){
      const a=y+offset;
      const fade=g.createLinearGradient(x,a,x,a+len);
      fade.addColorStop(0,'#ceffff00');fade.addColorStop(.69,edge?'#e2ffffa0':'#deffff57');fade.addColorStop(1,'#ceffff00');
      g.beginPath();g.moveTo(x,a);g.bezierCurveTo(x+4,a+.45*len,x-4,a+.7*len,x+1,a+len);
      g.strokeStyle=fade;g.lineWidth=width;g.stroke();
      if(i%4===0){g.fillStyle='#e6ffff85';g.beginPath();g.ellipse(x+3,a+.62*len,.9,1.8,0,0,Math.PI*2);g.fill()}
    }
  }
  for(let i=0;i<32;i++){
    const x=rand()*w,y=10+rand()*(h-20),r=4+rand()*12;
    g.beginPath();g.moveTo(x-r,y-6*rand());g.quadraticCurveTo(x,y+5*rand(),x+r,y-7*rand());
    g.strokeStyle='#efffff55';g.lineWidth=.65+rand();g.stroke();
  }
  if(key==='spray'){
    g.clearRect(0,0,w,h);
    g.fillStyle=wash;g.fillRect(0,0,w,h);
    for(let i=0;i<1800;i++){
      const x=w*rand(),y=h*rand(),r=1+rand()**2*9;
      g.fillStyle=i%3?'#fafffff0':'#a4edfabb';
      for(const offset of [-h,0,h]){
        g.beginPath();g.ellipse(x,y+offset,r,2.1*r,.18*rand(),0,2*Math.PI);g.fill();
      }
    }
  }
  images.set(key,c);
  const map=shareFilmSource(key,new T.CanvasTexture(c));map.colorSpace=T.SRGBColorSpace;map.wrapT=T.RepeatWrapping;
  films.set(key,map);return map;
}

// Periodic slope field in linear data space. Mips average out the small
// waves at distance. All five Orange sections sample the same moving field.
function rippleField(){
  const n=128;let data=images.get("summit");
  if(!data){const heights=new Float32Array(n*n);data=new Uint8Array(n*n*4);
  let seed=981;
  const fade=x=>x*x*(3-2*x);
  for(const [cells,weight] of [[5,1],[12,.52],[27,.23]]){
    const tile=Float32Array.from({length:cells*cells},()=>((seed=seed*16807%2147483647)/2147483647)-.5);
    const at=(i,j)=>tile[j%cells*cells+i%cells];
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=x*cells/n,v=y*cells/n,i=Math.floor(u),j=Math.floor(v),t=fade(u-i);
      const a=T.MathUtils.lerp(at(i,j),at(i+1,j),t);
      const b=T.MathUtils.lerp(at(i,j+1),at(i+1,j+1),t);
      heights[y*n+x]+=weight*T.MathUtils.lerp(a,b,fade(v-j));
    }
  }
  const h=(i,j)=>heights[((j+n)%n)*n+(i+n)%n];
  const encode=d=>Math.round(T.MathUtils.clamp(127.5+515*d,0,255));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=4*(y*n+x);
    data[k]=encode(h(x-1,y)-h(x+1,y));
    data[k+1]=encode(h(x,y-1)-h(x,y+1));
    data[k+2]=data[k+3]=255;
  }
  images.set("summit",data);}
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.userData.flowTime={value:0};
  map.needsUpdate=true;
  return map;
}

// Two short lagged positions follow the rider in 3-D, including the rolled
// bank and spiral. The disturbance is shaded on the wet triangles themselves.
const seat=new T.Vector4(),bend=new T.Vector3(),tail=new T.Vector3();
let lastRun,lastTime;
export function disturbFilm(s,player){
  const ride=s.summit;
  if(!ride||s.hideSlides||ride.lift>.05){
    seat.w=0;lastRun=null;
    return;
  }
  const tuck=s.chute?s.seatTuck||0:0;
  const x=player.x+tuck*Math.cos(player.face),z=player.z-tuck*Math.sin(player.face);
  const dt=s.time-lastTime;
  if(ride!==lastRun||dt>.13||dt<0||Math.hypot(seat.x-x,seat.y-player.y,seat.z-z)>5){
    bend.set(x,player.y,z);tail.copy(bend);
  }else{
    const k=1-Math.exp(-dt*18);
    tail.lerp(bend,k);
    bend.lerp(seat,k);
  }
  seat.set(x,player.y,z,Math.min(1,ride.v/30+.3*(s.rideBoost||0)));
  lastRun=ride;lastTime=s.time;
}

// Each lip is only a handspan above the runout. Match the terminal
// cross-section exactly, then carry the sheet onto the live pool triangles.
// All three fans share one small, indexed draw and the flume ripple field.
function palmSpills(root,lanes,height,tailMetres){
  const points=[],uv=[],station=[],index=[],samples=[];
  const edge=[-1.42,-1.21,-1,...Array.from({length:11},(_,i)=>(i-5)/6),1,1.21,1.42];
  const stride=edge.length;
  for(const [course,lane] of lanes){
    const end=course.track.at(-1),cs=Math.cos(end.face),sn=Math.sin(end.face);
    for(let j=0;j<=14;j++)for(let i=0;i<stride;i++){
      const u=edge[i],side=u/1.42;
      const y=end.y+.05+Math.max(0,Math.abs(u)-1)*(.2/.42)+u*course.widthScale*.26*end.bank;
      const fall=Math.min(1,j/6),wash=Math.max(0,(j-6)/8);
      const span=.58+.16*Math.abs(side)**4;
      const forward=fall*span+wash*1.1;
      const lateral=u*course.widthScale*(1-.08*fall+.24*wash);
      const x=end.x+sn*forward+cs*lateral,z=end.z+cs*forward-sn*lateral;
      const k=points.length/3;
      points.push(x,y,z);
      uv.push(side,fall+wash,lane.id*.73);
      station.push((.5+.5*side)*course.widthScale,course.length);
      if(j)samples.push({k,x,z,y,drop:fall*fall,foam:.018*fall,heightAt:height.fixed?.(x,z)});
      if(i&&j)index.push(k-stride-1,k-stride,k,k-stride-1,k,k-1);
    }
  }
  const geo=new T.BufferGeometry();
  const pos=new T.Float32BufferAttribute(points,3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',pos);
  geo.setAttribute('uv',new T.Float32BufferAttribute(station,2));
  geo.setAttribute('spill',new T.Float32BufferAttribute(uv,3));
  geo.setIndex(index);
  const material=new T.ShaderMaterial({
    uniforms:{field:{value:filmMap('summit')},clock:lanes.values().next().value.flowTime,uTailMetres:tailMetres},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute vec3 spill;
      varying vec3 vSpill;
      varying vec2 vLip;
      void main(){
        vSpill=spill;vLip=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 vSpill;
      varying vec2 vLip;
      uniform sampler2D field;
      uniform float clock;
      ${recedingFilm}
      void main(){
        float t=clock+vSpill.z,x=vSpill.x,s=vSpill.y;

        // Match the last film ripple phase at the lip, then stretch it
        // in the direction of travel and break it up again at impact.
        float d=.58*s+.52*max(0.,s-1.);
        vec2 stream=vec2(vLip.x*1.64,(vLip.y+d-${surfaceDrift.toFixed(2)}*t)*(5.6/9.));
        vec2 thread=texture2D(field,stream-vec2(.054,1.68)*t).rg-.5;
        vec2 eddy=texture2D(field,vec2(d*1.67-2.49*t,x*1.23)+thread*.25).rg-.5;
        vec2 bubbles=texture2D(field,vec2(x*2.6,d*3.6-t*4.)+.33*eddy).rg-.5;
        float n=thread.x+.5*eddy.y;
        float crest=s+thread.y*.38+eddy.x*.22;
        float hit=smoothstep(.42,1.,crest)*(1.-smoothstep(1.04,1.8,crest));
        float lace=smoothstep(-.22,.37,n+.49*eddy.x+.56*bubbles.y);
        float white=clamp(hit*(.26+.84*lace)+.46*smoothstep(.17,.49,n),0.,1.);
        float bead=smoothstep(-.21,.29,thread.x+.55*thread.y);
        white=max(white,(.12+.59*bead)*(1.-smoothstep(.2,.98,s)));
        float rim=1.-smoothstep(.81,1.,abs(x)+.22*n*smoothstep(0.,.5,s));
        float fade=1.-smoothstep(1.18,1.98,s+.29*n);
        float body=mix(.51+.17*thread.y,.08+.43*lace,smoothstep(0.,.88,s));
        vec3 water=mix(vec3(.062,.55,.76),vec3(.88,1.,1.),white);
        // Keep the last foam in the pool a little longer than the lip.
        float flow=remaining(vLip.y+d*3.,x,thread,eddy);
        gl_FragColor=vec4(water,flow*rim*fade*min(.92,body+.52*white));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,material);
  mesh.name='Palm lip wash';
  mesh.renderOrder=1;
  root.add(mesh);
  let previous;
  return enabled=>{
    mesh.visible=enabled;
    if(!enabled)return;
    const revision=height.revision?.();
    // Far from the runout the flat source mesh stops changing. Its lip
    // wash is then identical; retain the buffer while shader flow continues.
    if(revision!==undefined&&revision===previous)return;
    previous=revision;
    for(const p of samples)pos.setY(p.k,p.y+((p.heightAt?p.heightAt():height(p.x,p.z))-p.y)*p.drop+p.foam);
    pos.needsUpdate=true;
  };
}

// The film uses the sweep's own station UV, including inside the covered
// bends. Keep player and guest independent even during a shared launch.
export function palmFlow(root,d,height){
  const tailMetres={value:-10};
  const lanes=new Map(d.palm.courses.map((c,id)=>[c,{
    tailMetres,
    id,width:c.widthScale,length:c.length,flowTime:{value:0},contact:new T.Vector4(0,0,0,0)
  }]));
  const spills=palmSpills(root,lanes,height,tailMetres);
  const lastWash=Math.max(...d.palm.courses.map(c=>c.length))+9;
  function draining(age){
    tailMetres.value=palmTail(age);
    return tailMetres.value>-10&&tailMetres.value<lastWash;
  }
  const drops=20,pose=new T.Object3D();
  const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
    new T.MeshBasicMaterial({color:0xdcfbff,transparent:true,opacity:.73,depthWrite:false}),
    drops*(lanes.size+1));
  spray.name='Palm spray';
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage);

  spray.visible=false;
  root.add(spray);

  function scatter(course,s,power,time){
    if(power<=0)return;
    const track=course.track,w=course.widthScale;
    for(let i=0;i<drops;i++){
      const phase=i*1.37;
      const age=(time*(3.6+.55*Math.sin(phase))+i*.618)%1;
      const at=(s-.05-age*(1.35+.51*Math.sin(phase)))*(track.length-1)/course.length;
      if(at<0)continue;
      const j=Math.min(track.length-2,Math.floor(at)),u=at-j;
      const a=track[j],b=track[j+1];
      // Interpolate the banked cross-section, not angles across +/- pi.
      const x=(i%2?1:-1)*Math.min(w*1.34,.6+.12*Math.cos(phase)+age*.25);
      const level=.05+Math.max(0,Math.abs(x)/w-1)*(.20/.42);
      const lift=.044+age*(1-age)*power*(.69+.41*Math.cos(phase));
      pose.position.set(
        a.x+(b.x-a.x)*u+x*((1-u)*Math.cos(a.face)+u*Math.cos(b.face)),
        a.y+(b.y-a.y)*u+level+x*.26*(a.bank+(b.bank-a.bank)*u)+lift,
        a.z+(b.z-a.z)*u-x*((1-u)*Math.sin(a.face)+u*Math.sin(b.face)));
      const r=(.030+.011*Math.sin(i*2.8))*power*(1-age*age);
      pose.scale.set(r,r*.83,r*1.35);
      pose.updateMatrix();
      spray.setMatrixAt(spray.count++,pose.matrix);
    }
  }

  function tick(enabled){
    const queue=d.palm.queue,ride=d.sliding;
    spills(enabled);
    spray.count=0;
    for(const [course,lane] of lanes){
      const guest=queue.riders[lane.id],trip=queue.rides[lane.id];
      const p=enabled&&ride?.course===course&&d.palm.raft?.mounted?ride.s:0;
      const g=enabled&&guest?.phase==='ride'?trip.distanceAt(guest.age/trip.duration):0;
      const contact=lane.contact;
      contact.set(p,T.MathUtils.smoothstep(p,0,6),g,T.MathUtils.smoothstep(g,0,6));
      scatter(course,p,contact.y,lane.flowTime.value);
      scatter(course,g,contact.w,lane.flowTime.value+.43);
    }
    spray.visible=spray.count>0;
    if(spray.visible){
      uploadPackedPrefix(spray.instanceMatrix,spray.count);
      spray.computeBoundingSphere();
    }
  }
  return {lanes,tick,draining};
}

// The nozzle pairs of one jet run, shared by the shell and the film.
function portRun(a,b){
  // Start clear of the bowl seam and leave room for the last plume.
  const first=a+1,last=b-2.85;
  return {first,last,count:1+Math.round((last-first)/3.2)};
}

// Port number along a leg. Whole numbers are nozzle pairs and halves are
// midway or away from any run. Runs share their half values, so the ordinary
// linear interpolation between stations never sweeps across a phantom port.
export function portStations(runs){
  let base=0;
  const rows=runs.map(([a,b])=>{const row={...portRun(a,b),base};base+=row.count;return row});
  return s=>{
    let i=0;
    while(i<rows.length-1&&s>(rows[i].last+rows[i+1].first)/2)i++;
    const {first,last,count,base}=rows[i];
    return base+T.MathUtils.clamp((s-first)/(last-first)*(count-1),-.5,count-.5);
  };
}

export function flowingSurface(map,feather=false,palm=null){
  if(map.userData.flowTime){
    const mat=new T.MeshPhongMaterial({color:0x43ccee,normalMap:map,vertexColors:feather,side:T.DoubleSide,
      transparent:true,depthWrite:false,forceSinglePass:true,specular:0x80c5dd,shininess:122});
    // Let the bed show through. Distort the reflected sky and real sun
    // response instead of translating painted highlights over the floor.
    if(palm){
      mat.defines={PALM_FILM:1};
      mat.userData.palmFilm=palm;
    }
    if(!feather)mat.defines={...mat.defines,CHANNEL_WASH:1};
    if(!palm){
      mat.defines={...mat.defines,JET_FILM:1};
      // The connectors and central feed share finishes with the wet runs.
      mat.defaultAttributeValues={jetWash:[0,0],jetPort:[.5]};
    }
    mat.customProgramCacheKey=()=>palm?'palm-film-4':feather?'bowl-film-3':'summit-film-6';
    mat.onBeforeCompile=shader=>{
      shader.uniforms.uFlow=palm?.flowTime??map.userData.flowTime;
      if(palm){
        shader.uniforms.uTailMetres=palm.tailMetres;
        shader.uniforms.uContact={value:palm.contact};
        shader.uniforms.uLip={value:palm.length};
        shader.uniforms.uWidth={value:palm.width};
      }
      shader.uniforms.uSeat={value:seat};
      shader.uniforms.uBend={value:bend};
      shader.uniforms.uTail={value:tail};
      shader.vertexShader=`
        varying vec3 vWet;
        uniform float uTailMetres;
        #ifdef JET_FILM
        attribute vec2 jetWash;
        varying vec2 vJetWash;
        #ifdef CHANNEL_WASH
        attribute float jetPort;
        varying float vJetPort;
        #endif
        #endif
      `+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #ifdef JET_FILM
        vJetWash=jetWash;
        #ifdef CHANNEL_WASH
        vJetPort=jetPort;
        // Summit's twin launch returns hit the short negative-UV run-in
        // at -1.33 m. Carry the same wake across the station-zero join.
        float entry=uv.y*9.;
        if(entry<4.){
          float feed=smoothstep(-1.67,-1.27,entry);
          vJetWash=vec2(feed*(1.-smoothstep(-.38,4.,entry)),
                        feed*(1.-smoothstep(-1.15,.88,entry)));
        }
        #endif
        #endif
        #ifdef PALM_FILM
        // Lose depth against the actual invert. At the front edge of
        // the launch shoe there is almost no depth to lose.
        float station=uv.y*9.;
        float empty=1.-smoothstep(-2.2,1.65,station-uTailMetres);
        transformed.y-=.128*empty*smoothstep(-1.8,0.,station);
        #endif
        vWet=(modelMatrix*vec4(transformed,1.)).xyz;
      `);
      shader.fragmentShader=`
        uniform float uFlow;
        #ifdef JET_FILM
        varying vec2 vJetWash;
        #ifdef CHANNEL_WASH
        varying float vJetPort;
        #endif
        #endif
        #ifdef PALM_FILM
        ${recedingFilm}
        uniform vec4 uContact; // (metres along channel, intensity) for player and guest
        uniform float uWidth,uLip;
        float churnAt(vec2 hull,vec2 film,vec2 wave,vec2 chop){
          float lag=hull.x-film.y;
          if(hull.y<=0. || lag<-.32 || lag>3.8)return 0.;
          float age=max(lag,0.)/3.8;
          float side=abs(film.x+.14*wave.x+.09*chop.y);
          float fan=abs(side-(.64+.30*age));
          float edge=1.-smoothstep(.02,.21+.27*age,fan);
          float wash=smoothstep(.23,.98,lag)*(1.-smoothstep(.12,.85,side));
          return hull.y*smoothstep(-.32,.35,lag)*(1.-smoothstep(.24,1.,age))*max(edge,.82*wash);
        }
        #else
        uniform vec4 uSeat;
        uniform vec3 uBend,uTail;
        varying vec3 vWet;
        vec2 traceDist(vec3 p,vec3 line,float start){
          float f=clamp(dot(p,line)/max(.0001,dot(line,line)),0.,1.);
          return vec2(length(p-line*f),start+f*.5);
        }
        #endif
      `+shader.fragmentShader
        .replace('#include <normal_fragment_maps>',`
          // One moving distance for both ripple layers and the wet rims.
          // Leave the hull sample below in the original lane coordinates.
          float downstream=vNormalMapUv.y*9.-${surfaceDrift.toFixed(2)}*uFlow;
          vec2 st=vec2(vNormalMapUv.x*1.64,downstream*(5.6/9.));
          #ifdef PALM_FILM
          st.x*=uWidth;
          #endif
          vec2 wave=texture2D(normalMap,st-vec2(.054,1.68)*uFlow).rg-.5;
          vec2 chop=texture2D(normalMap,st.yx*vec2(10./7.,1.93)-vec2(3.28,-.12)*uFlow+.19*wave).gr-.5;
          vec2 slopes=wave*.49+chop*.32;
          float froth=0.;
          #ifdef PALM_FILM
          vec2 film=vec2((vNormalMapUv.x-.5)*2.84*uWidth,vNormalMapUv.y*9.);
          float churn=max(churnAt(uContact.xy,film,wave,chop),churnAt(uContact.zw,film,wave,chop));
          float edgeU=abs(2.*vNormalMapUv.x-1.);
          float flow=remaining(film.y,2.*vNormalMapUv.x-1.,wave,chop);
          diffuseColor.a*=flow;
          float streak=1.-smoothstep(.012,.13,abs(edgeU-.89+.16*wave.x+.09*chop.y));
          float bubbles=smoothstep(-.22,.36,chop.x+wave.y+.38*chop.y);
          slopes+=churn*(chop*1.3-wave.yx*.68);
          float lace=smoothstep(-.04,.44,wave.x+chop.y);
          froth=max(.54*streak*bubbles*lace,churn*(.23+.65*bubbles));
          froth=max(froth,flow*(1.-flow)*1.6*bubbles);
          // Carry the same rippling threads across the open end.
          float bead=smoothstep(-.21,.29,wave.x+.55*wave.y);
          float lip=1.-smoothstep(.0,.76,uLip-film.y);
          froth=max(froth,lip*(.12+.59*bead));
          #else
          vec3 rel=vWet-uSeat.xyz;
          if(uSeat.w>0.&&dot(rel,rel)<36.){
            vec2 a=traceDist(rel,uBend-uSeat.xyz,0.);
            vec2 b=traceDist(vWet-uBend,uTail-uBend,.5);
            vec2 track=a.x<b.x?a:b;
            float age=track.y;
            float spread=.34+.5*age;
            float d=track.x+.19*wave.x+.14*chop.y;
            float churn=(1.-smoothstep(.12,1.,age))*(1.-smoothstep(.08,spread+.12,d));
            float curl=sin(d*27.-age*9.+uFlow*12.+wave.y*4.);
            slopes+=churn*(vec2(curl,.6*curl)*.17+chop*1.08-wave.yx*.56);
            float bubbles=smoothstep(-.18,.32,chop.x+wave.y+.21*curl);
            froth=churn*(.18+.82*bubbles)*(.54+.46*uSeat.w);
          }
          #endif
          #ifdef CHANNEL_WASH
          // Travel in metres along the lane, with different phases per bank.
          // Already transparent beyond the run-up, fully joined at the toe.
          float across=2.*vNormalMapUv.x-1.;
          float bank=abs(across);
          float run=downstream-uFlow*2.65;
          float ripple=sin(1.73*run+across*3.8-.77*uFlow);
          float surge=.64*sin(run*3.26+across*4.1+1.7*ripple)+.36*ripple;
          float reach=1.078+.058*surge+.046*wave.y+.033*chop.x;
          float driven=0.;
          #ifdef JET_FILM
          // Pressure pulls deeper scallops into the same travelling edge.
          // Part it around each recessed port, 0.28 m behind to 0.58 m ahead.
          driven=vJetWash.x;
          reach-=.045*driven*(.5+.5*sin(2.1*run+3.*across));
          float port=(fract(vJetPort+.5)-.5)*3.2-.15;
          float dry=1.-smoothstep(.40,1.02,abs(port+.14*wave.x+.08*chop.y));
          reach=mix(reach,min(reach,.99+.03*wave.y),dry);
          #endif
          float wetSide=smoothstep(.72,1.04,bank);
          float wash=1.-smoothstep(reach-.057,reach+.045,bank);
          float curl=1.-smoothstep(.018,.13,abs(bank-reach+.099+.10*wave.x));
          float flecks=smoothstep(-.08,.38,wave.y+chop.x+.23*surge);
          froth=max(froth,curl*(.045+(.43+.22*driven)*flecks));
          slopes+=wetSide*(.63*chop+.34*wave.yx);
          diffuseColor.a*=wash*(1.+.14*wetSide);
          #endif
          #ifdef JET_FILM
          // Stretch the existing ripple field into downstream streaks.
          // Undo the bowl's .095 UV shear and convert five 9 m repeats
          // to arc length near the jet ring (2 pi * 10 / 45).
          float crossMetres=(vNormalMapUv.x-.5)*2.84;
          float metres=vNormalMapUv.y*9.;
          #ifndef CHANNEL_WASH
          metres=(metres+9.*.095*crossMetres)*1.39;
          #endif
          vec2 stream=vec2(1.06*crossMetres,.109*(metres-7.6*uFlow));
          vec2 dx=dFdx(stream),dy=dFdy(stream);
          float load=vJetWash.x*(1.-smoothstep(14.,37.,vViewPosition.z));
          if(load>.01){
            vec2 eddy=textureGrad(normalMap,stream+.032*wave,dx,dy).rg-.5;
            #ifdef CHANNEL_WASH
            // Paired impacts near ±.7 m. Let ragged fingers of foam cross
            // the quieter centre rather than drawing two straight stripes.
            float side=abs(bank-.50+.16*eddy.x+.09*wave.x+.06*surge);
            float fan=1.-smoothstep(.07,.49,side);
            load*=.27+.73*fan;
            #endif
            float strike=load*vJetWash.y;
            float swell=eddy.y+.37*wave.y+.23*chop.x;
            float crest=smoothstep(.014,.21,swell+.07*vJetWash.y);
            float thread=1.-smoothstep(.015,.098,abs(eddy.x+.16*wave.x-.09));
            float lace=smoothstep(-.14,.14,chop.y+wave.x+.47*eddy.y);
            slopes+=load*(.92*chop+.68*wave+.52*eddy)+strike*(chop-.62*wave.yx);
            float aeration=.115+.70*crest+thread*(.38+.39*lace)+.10*lace;
            froth=max(froth,min(1.,load*aeration+strike*(.14+.30*lace)));
          }
          #endif
          normal=normalize(tbn*vec3(slopes*faceDirection,1.));
        `)
        .replace('#include <opaque_fragment>',`
          vec3 viewDir=normalize(vViewPosition);
          float edge=1.-clamp(dot(normal,viewDir),0.,1.);
          float fresnel=edge*edge*edge;
          vec3 ray=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
          float sky=smoothstep(-.1,.42,ray.y);
          float gleam=pow(max(dot(ray,normalize(vec3(.42,.73,-.54))),0.),112.);
          float shine=clamp(reflectedLight.directSpecular.g+.57*gleam,0.,1.);
          outgoingLight=mix(outgoingLight,vec3(.38,.86,1.),.19*sky+.55*fresnel);
          #ifdef PALM_FILM
          // Pick out the moving ripple crests against the bright coloured
          // floor, even where the covered section masks the direct sun.
          float facet=dot(wave+.58*chop,vec2(.58,.82));
          float flash=smoothstep(.18,.51,facet+.26*edge-.05);
          outgoingLight+=vec3(.49,.76,.86)*flash*(.53+.47*edge);
          #endif
          outgoingLight+=vec3(.78,.96,1.)*gleam;
          #ifdef JET_FILM
          // Keep a translucent blue-green layer between the broken caps.
          outgoingLight=mix(outgoingLight,vec3(.015,.68,.91),.39*load);
          #endif
          diffuseColor.a*=min(.88,.27+.12*sky+.43*fresnel+.36*shine);
          outgoingLight=mix(outgoingLight,vec3(.84,.98,1.),froth);
          diffuseColor.a*=1.+1.58*froth;
          #include <opaque_fragment>
        `);
    };
    return mat;
  }
  return new T.MeshPhongMaterial({map,side:T.DoubleSide,transparent:true,
    depthWrite:false,forceSinglePass:true,specular:0x446675,shininess:38});
}

// Substitute the upper wall quads, sharing the sweep's actual boundary
// vertices. The hole follows the rolled wall even on the steep jet climb.
export function jetPockets(course,points,indices,jets){
  const step=course.length/(course.track.length-1);
  const vertex=i=>new T.Vector3().fromArray(points,i*3);
  const add=p=>points.push(p.x,p.y,p.z)/3-1;
  const omit=new Set(),patch=[],blend=[];
  // Preserve the smooth shading of the uncut sweep around the emboss.
  const smooth=new T.BufferGeometry();
  smooth.setAttribute('position',new T.Float32BufferAttribute(points,3));
  smooth.setIndex(indices);
  smooth.computeVertexNormals();
  const original=i=>new T.Vector3().fromBufferAttribute(smooth.attributes.normal,i);
  for(const [a,b] of course.jetRuns){
    const {first,last,count}=portRun(a,b);
    for(let pair=0;pair<count;pair++)for(const side of [-1,1]){
      const s=T.MathUtils.lerp(first,last,pair/(count-1));
      const start=Math.floor((s-.44)/step),end=Math.ceil((s+.94)/step);
      const toe=i=>i*6+(side>0?4:1),lip=i=>toe(i)+side;
      for(let i=start;i<end;i++)omit.add(Math.min(toe(i),lip(i)));
      const wall=(k,v)=>{
        const j=Math.min(end-1,Math.floor(k));
        const row=i=>vertex(toe(i)).lerp(vertex(lip(i)),v);
        return row(j).lerp(row(j+1),k-j);
      };
      // The lower rim grazes the contact line. Account for the setback
      // behind the sloping face as well as the bore radius.
      const k=s/step,v=course.leg==='b'?.10:.081;
      const center=wall(k,v);
      const along=wall(k+.15,0).sub(wall(k-.15,0)).normalize();
      const rise=wall(k,1).sub(wall(k,0)).normalize();
      const normal=along.clone().cross(rise).multiplyScalar(side).normalize();
      // Derive the small inward yaw from both wet edges at this station.
      // Unlike the steep wall normal this follows the rolled floor.
      const j=Math.floor(k),opposite=i=>vertex(toe(i)-3*side);
      const inward=opposite(j).lerp(opposite(j+1),k-j).sub(wall(k,0)).projectOnPlane(along).normalize();
      const dir=along.clone().addScaledVector(inward,.135).normalize();
      const up=normal.clone().cross(along).multiplyScalar(side).projectOnPlane(dir).normalize();
      const base=center.clone().addScaledVector(normal,-.081);
      const across=up.clone().cross(dir).normalize();
      jets.push({base,dir,up,course,s,side,end:b});

      // Wind from the short upstream cheek around the longer downstream
      // scallop. The last ring is welded to both edges of the channel.
      const border=[];
      const n=end-start;
      const split=j=>{
        const i=Math.floor(j*n/8),lo=Math.ceil(i*8/n),hi=Math.ceil((i+1)*8/n);
        return i+(j-lo)/(hi-lo);
      };
      for(let j=0;j<8;j++)border.push([start+split(j),0]);
      for(let j=0;j<4;j++)border.push([end,j/4]);
      for(let j=0;j<8;j++)border.push([end-split(j),1]);
      for(let j=0;j<4;j++)border.push([start,1-j/4]);
      // The machined rim, wall cheek and depth depend on the station
      // and angular sample, not on the seven interpolation rings.
      const rimCache=[],outerCache=[],depthCache=[];
      for(let j=0;j<24;j++){
        const angle=(j-10)*Math.PI/12,cs=Math.cos(angle),sn=Math.sin(angle);
        const rim=base.clone().addScaledVector(across,side*cs*.03818).addScaledVector(up,sn*.03818);
        const outer=wall(k+cs*(cs>0?.58:.28)/step,v+(sn<0?v-.023:.22)*sn);
        rimCache.push(rim);outerCache.push(outer);depthCache.push(outer.clone().sub(rim).dot(normal));
      }
      const rings=[];
      for(let row=0;row<=7;row++){
        const ids=[];
        for(let j=0;j<24;j++){
          const [u,h]=border[j];
          if(row===7){
            ids.push(Number.isInteger(u)&&(h===0||h===1)?(h?lip(u):toe(u)):add(wall(u,h)));
            continue;
          }
          // Match the 24-sided machined bezel. Local X is reversed
          // on the opposite bank so both scallops point uphill.
          const t=row/6,depth=depthCache[j];
          // Clone the cached rim; identical interpolation and depth terms.
          const p=rimCache[j].clone().lerp(outerCache[j],t).addScaledVector(normal,depth*t*(1-t)*(2*t-1));
          ids.push(add(p));
        }
        rings.push(ids);
      }
      for(let j=0;j<24;j++){
        const [u,h]=border[j],i=Math.min(end-1,Math.floor(u));
        const at=k=>original(toe(k)).lerp(original(lip(k)),h);
        const target=at(i).lerp(at(i+1),u-i);
        for(let r=4;r<=7;r++)blend.push([rings[r][j],target,(r-3)/4]);
      }
      for(let r=1;r<rings.length;r++)for(let j=0;j<24;j++){
        const i=(j+1)%24,A=rings[r-1],B=rings[r];
        const tri=(x,y,z)=>{if(x!==y&&y!==z&&z!==x)patch.push(x,side>0?z:y,side>0?y:z)};
        // On a steep wall the outer band can become concave near a
        // station corner. Choose its interior diagonal in the wall plane.
        const forward=(a,b,c)=>{
          const p=vertex(a);
          return vertex(b).sub(p).cross(vertex(c).sub(p)).dot(normal)*side;
        };
        if(r===7&&(forward(A[j],B[j],B[i])<0||forward(A[j],B[i],A[i])<0)){
          tri(A[j],B[j],A[i]);tri(A[i],B[j],B[i]);
        }else{
          tri(A[j],B[j],B[i]);tri(A[j],B[i],A[i]);
        }
      }
    }
  }
  let write=0;
  for(let i=0;i<indices.length;i+=6){
    if(omit.has(indices[i]))continue;
    for(let j=0;j<6;j++)indices[write++]=indices[i+j];
  }
  indices.length=write;
  for(const i of patch)indices.push(i);
  return normals=>{
    const value=new T.Vector3();
    for(const [id,target,t] of blend){
      value.fromBufferAttribute(normals,id).lerp(target,t).normalize();
      normals.setXYZ(id,value.x,value.y,value.z);
    }
  };
}


export function pressureJets(root,stations){
  const count=stations.length;
  const fallback=new T.CylinderGeometry(.082,.083,.01,24).rotateX(Math.PI/2).translate(0,0,-.005);
  const metal=new T.MeshStandardMaterial({color:0x24466a,roughness:.34,metalness:.38,side:T.DoubleSide});
  // Short batches keep the opposite side of the park out of the frustum.
  const batches=[];
  for(let i=0;i<count;i+=16){
    const mounts=new T.InstancedMesh(fallback,metal,Math.min(16,count-i));
    mounts.name='Pressure ports';root.add(mounts);batches.push(mounts);
  }
  parkAsset('PressureJet',model=>{
    const geo=model.getObjectByName('PressureJet')?.geometry;
    if(!geo?.attributes.color)return;
    for(const mounts of batches){mounts.geometry=geo;mounts.boundingSphere=null;}
    metal.vertexColors=true;metal.color.set(0xffffff);metal.needsUpdate=true;
    for(const mounts of batches)registerPressurePortBounds(mounts);
    fallback.dispose();
  },'0.319.0-dev');
  // Shape the free stream, impact and skimming tail in the same sweep.
  // The first leg owns the shared pressure curve for both legs.
  const pressure=stations.find(({course})=>course.pressure)?.course.pressure;
  // Bake pressure and where each actual fan rejoins the film. The two
  // legs have different UV origins, so work in local track metres.
  const washes=new Map();
  for(const {course} of stations)if(!washes.has(course)){
    const n=course.track.length,step=course.length/(n-1);
    const rows=new Uint8Array(n*2);
    for(let j=0;j<n;j++)rows[2*j]=Math.round(255*(pressure?.(course,j*step)??0));
    washes.set(course,{step,rows});
  }
  const pos=[],uv=[],idx=[],jet=[],centres=[],axes=[];
  const matrix=new T.Matrix4(),drop=new T.Matrix4(),p=new T.Vector3();
  const size=new T.Vector3();
  const rows=16,cols=6;
  const normals=new T.Int8BufferAttribute(count*(rows+1)*(cols+1)*3,3,true);
  stations.forEach(({base,dir,up,course,s,side,end},i)=>{
    const x=up.clone().cross(dir).normalize(),y=dir.clone().cross(x);
    matrix.makeBasis(x,y,dir).setPosition(base);
    batches[i>>4].setMatrixAt(i%16,matrix.scale(new T.Vector3(.46,.46,.46)));
    const power=pressure?.(course,s)??1,phase=i*.618034%1;
    const span=Math.min(3.55+.83*power+.18*Math.sin(i*4.7),end-s);
    const {step,rows:bed}=washes.get(course);
    // Even the low-pressure mouths at the start of a boost run are
    // throwing water. Hold a visible wake between consecutive impacts.
    for(let k=Math.ceil(s/step);k*step<s+span;k++){
      const t=(k*step-s)/span;
      const impact=T.MathUtils.smoothstep(t,.32,.66)*(1-T.MathUtils.smoothstep(t,.66,1));
      const wet=T.MathUtils.smoothstep(t,0,.28)*(1-T.MathUtils.smoothstep(t,.78,1));
      bed[2*k]=Math.max(bed[2*k],Math.round(255*wet*(.72+.28*power)));
      bed[2*k+1]=Math.max(bed[2*k+1],Math.round(255*impact));
    }
    for(let j=0;j<=rows;j++){
      // Reserve the first strip for the bore axis before turning inboard.
      const row=Math.max(0,j-1),t=j===1?.005:row/(rows-1),dist=t*span;
      const q=course.path((s+dist)/course.length);
      const fan=T.MathUtils.smoothstep(t,.08,.64);
      const width=.09+.34*fan+.042*Math.sin(i+14*t)*fan;
      const arc=T.MathUtils.smoothstep(t,.05,.24)*(1-T.MathUtils.smoothstep(t,.26,.69));
      const crest=(.145+.105*power+.024*Math.sin(19*t+i))*arc;
      for(let h=0;h<=cols;h++){
        const lateral=2*h/cols-1;
        const at=1.42-t*(1.34-.61*t)-.07*fan+width*lateral;
        const dx=side*at;
        const bed=.05+.20*Math.max(0,at-1)/.42;
        const crown=1-lateral*lateral;
        const height=bed+.036+crest*(.24+.76*crown)+.04*crown*(1-t);
        if(q.roll)p.fromArray(course.section(q,dx,height));
        else p.set(q.x+dx*Math.cos(q.face),q.y+height+.26*dx*q.bank,q.z-dx*Math.sin(q.face));
        if(j<4){
          // Clear the recessed lip in the rolled frame.
          const bore=base.clone().addScaledVector(up,.020*lateral+.018*row*(1+lateral))
            .addScaledVector(dir,dist).addScaledVector(x,-side*.091*row);
          p.lerp(bore,1-T.MathUtils.smoothstep(t,.07,.18));
        }
        if(h===cols/2)centres.push(p.clone());
        pos.push(p.x,p.y,p.z);uv.push(lateral,t);jet.push(dist,phase);
        const k=pos.length/3-1;
        if(j&&h)idx.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
      }
    }
    // Use the last cross-section and the line from the crest to the tail
    // to throw the beads along the stream, even in the rolled guard.
    const n=centres.length-1;
    const forward=centres[n].clone().sub(centres[n-rows+4]).normalize();
    const edge=new T.Vector3().fromArray(pos,pos.length-3*(cols+1));
    const lift=forward.clone().cross(p.sub(edge)).multiplyScalar(side).normalize();
    axes.push({forward,across:lift.clone().cross(forward),lift});
    for(let k=i*(rows+1)*(cols+1);k<pos.length/3;k++)normals.setXYZ(k,lift.x,lift.y,lift.z);
  });
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('normal',normals);
  geometry.setAttribute('jet',new T.Float32BufferAttribute(jet,2));geometry.setIndex(idx);
  const clock={value:0},bubbles=filmMap('spray');
  const water=new T.Mesh(geometry,new T.MeshBasicMaterial({map:filmMap('summit'),transparent:true,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true}));
  // Reuse the filtered wave field without scrolling the shared film map.
  // Measure travel in metres so even the clipped last ports fire forwards.
  water.material.customProgramCacheKey=()=>'summit-pressure';
  water.material.onBeforeCompile=shader=>{
    shader.uniforms.uJetTime=clock;
    shader.uniforms.uBubbles={value:bubbles};
    // Keep the near spurts bright. When looking through several fans
    // across a crest, thin the distant, edge-on ones behind them.
    shader.vertexShader='attribute vec2 jet; varying vec3 vJet;\n'+shader.vertexShader
      .replace('#include <project_vertex>',`
        #include <project_vertex>
        vJet=vec3(jet,dot(normalize(normalMatrix*normal),normalize(-mvPosition.xyz)));
      `);
    shader.fragmentShader='uniform float uJetTime; uniform sampler2D uBubbles; varying vec3 vJet;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float x=vMapUv.x,t=vMapUv.y,d=vJet.x,seed=vJet.y;
        vec2 rush=texture2D(map,vec2(.32*x+seed,.085*d-2.75*uJetTime+seed)).rg-.5;
        vec2 fizz=texture2D(map,vec2(.83*x-seed,.47*d-5.*uJetTime+seed)+.22*rush).rg-.5;
        vec2 uvFoam=vec2(.5+.38*x,.225*d-2.75*uJetTime+seed)+.06*rush;
        float beads=smoothstep(.68,.93,texture2D(uBubbles,uvFoam).a);
        float spray=smoothstep(.08,.68,t);
        float side=abs(x+(.26+.56*spray)*rush.x+.56*spray*fizz.y);
        float shaft=1.-smoothstep(.24,.69,t);
        float core=1.-smoothstep(.08+.18*shaft,.36+.21*shaft,side);
        float crest=smoothstep(.08,.25,rush.y+.64*fizz.y);
        float lace=smoothstep(-.08,.14,rush.x+fizz.x+.13*core);
        float rim=1.-smoothstep(.52,.96,side+.37*spray*fizz.x);
        float tail=1.-smoothstep(.55,.96,t-.46*rush.y-.56*fizz.x);
        float fleck=beads*smoothstep(.03,.42,t);
        float foam=clamp(core*(.58*shaft+.37*lace)+.75*crest+.24*spray*lace+.85*fleck,0.,1.);
        vec3 aqua=mix(vec3(.002,.38,.85),vec3(.024,.93,1.),core);
        diffuseColor.rgb=mix(aqua,vec3(.97,1.,1.),foam*foam);
        float sheet=rim*mix(.84+.13*core,.08+.68*lace+.22*crest,spray);
        float edge=1.-smoothstep(.78,1.,abs(x));
        float clarity=max(smoothstep(-.02,.08,vJet.z),smoothstep(.05,.113,gl_FragCoord.w));
        diffuseColor.a*=max(sheet,.86*fleck)*edge*tail*(1.-smoothstep(.89,1.,t))*(.12+.88*clarity);
      `);
  };
  water.renderOrder=2;
  const mist=new T.InstancedMesh(new T.OctahedronGeometry(1,0),new T.MeshBasicMaterial({
    color:0xe8ffff,transparent:true,opacity:.6,depthWrite:false}),count*4);
  mist.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      diffuseColor.a*=.12+.88*smoothstep(.05,.113,gl_FragCoord.w);
      #include <opaque_fragment>
    `);
  };
  mist.renderOrder=2.5; // Leave the falling panel shadows on top at 3.
  root.add(water,mist);
  mist.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const margin=.44;
  geometry.computeBoundingSphere();mist.boundingSphere=geometry.boundingSphere.clone();mist.boundingSphere.radius+=margin;
  const viewFrustum=new T.Frustum(),viewProjection=new T.Matrix4(),bounds=new T.Sphere();
  // Eight adjacent ports per sphere. Offsets in the two perpendicular
  // axes plus the longest bead stay within hypot(.22,.18)+.046*3.1 m.
  // Keep the same single transparent draw and authored instance order.
  const banks=[];
  for(let first=0;first<count;first+=8){
    const last=Math.min(count,first+8),box=new T.Box3();
    for(let i=first*(rows+1);i<last*(rows+1);i++)box.expandByPoint(centres[i]);
    const sphere=box.getBoundingSphere(new T.Sphere());sphere.radius+=margin;
    banks.push({first,last,sphere});
  }
  return (t,flow,camera)=>{
    // flumeSteps exposes the wet geometry on first show. Bind once, including
    // the two outer bank vertices, then leave it alone across drains/resets.
    if(washes.size)for(const [course,{step,rows}] of washes){
      const film=course.wakeFilm;
      if(!film)continue;
      const uv=film.attributes.uv,data=new Uint8Array(uv.count*2);
      for(let i=0;i<uv.count;i++){
        const k=2*Math.round((uv.getY(i)-uv.getY(0))*9/step);
        data[2*i]=rows[k];data[2*i+1]=rows[k+1];
      }
      film.setAttribute('jetWash',new T.BufferAttribute(data,2,true));
      washes.delete(course);
    }
    water.visible=mist.visible=flow>0;
    if(!flow)return;
    // All three texture layers repeat after four seconds.
    clock.value=t%4;water.material.opacity=flow;mist.material.opacity=.89*flow;
    // The mist has an immutable conservative bounding sphere and no
    // shadows. Match the renderer's own frustum decision before sampling
    // the time-driven particles. Re-entry samples the current phase.
    const culled=camera?.isPerspectiveCamera&&mist.frustumCulled&&!mist.castShadow&&t>=0;
    if(culled){
      camera.updateMatrixWorld();mist.updateWorldMatrix(true,false);
      viewFrustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      if(!viewFrustum.intersectsObject(mist))return;
    }
    let used=0;
    for(const bank of banks){
      if(culled&&!viewFrustum.intersectsSphere(bounds.copy(bank.sphere).applyMatrix4(mist.matrixWorld)))continue;
      for(let i=bank.first;i<bank.last;i++)for(let j=0;j<4;j++){
        const phase=t*(4.8+.31*j)+i*.317+j*.25;
        const u=phase-Math.floor(phase),arc=4*u*(1-u);
        const r=(.028+.006*j)*arc;
        const k=4+u*(rows-4)*.88,a=Math.floor(k),b=i*(rows+1)+a;
        const {across,lift,forward}=axes[i];
        p.lerpVectors(centres[b],centres[b+1],k-a);
        p.addScaledVector(lift,arc*(.22-.029*j)).addScaledVector(across,arc*(j-1.5)*.12);
        drop.makeBasis(across,lift,forward).scale(size.set(r,r,3.1*r));
        mist.setMatrixAt(used++,drop.setPosition(p));
      }
    }
    mist.count=used;
    if(used)uploadPackedPrefix(mist.instanceMatrix,used);
  };
}

// Only the slow film spills over this lip. The rider has an independent
// ballistic launch. In world space the lip is 0.64 m behind the basin centre.
export function summitRunoff(root,leg,basin,profile,phase=0){
  const lip=leg.track.at(-1),dx=Math.sin(lip.face),dz=Math.cos(lip.face);
  const y=basin.h+.05,g=9.81;
  const prev=leg.track.at(-2),grade=(lip.y-prev.y)/Math.hypot(lip.x-prev.x,lip.z-prev.z);
  const impact=(v,h)=>(v*grade+Math.sqrt((v*grade)**2+2*g*(h-y)))/g;
  // Fall into the open ring beyond the two existing fountain tiers.
  const reach=2.36-((lip.x-basin.x)*dx+(lip.z-basin.z)*dz);
  const speed=reach/Math.sqrt(2*(lip.y+.05+reach*grade-y)/g);
  const water=new T.Group();
  water.name='Summit runoff';
  root.add(water);
  // Continue the film's last four vertices exactly, including the raised
  // shoulders. Share every edge and keep the sampled surface stationary.
  const geo=new T.BufferGeometry(),pos=[],uv=[],index=[],steps=32,stride=profile.length;
  for(let j=0;j<=steps;j++){
    const t=j/steps;
    for(let i=0;i<stride;i++){
      const [x,h]=profile[i],start=lip.y+h,time=t*impact(speed,start);
      const across=x*(1-.23*t),along=speed*time,k=j*stride+i;
      pos.push(lip.x+dx*along+dz*across,start+grade*along-.5*g*time*time,
        lip.z+dz*along-dx*across);
      uv.push(x,t);
      if(i&&j)index.push(k-stride-1,k-stride,k,k-stride-1,k,k-1);
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  const field=filmMap('summit');
  const sheet=new T.MeshBasicMaterial({map:field,transparent:true,side:T.DoubleSide,
    forceSinglePass:true,depthWrite:false});
  const shot={value:-1},cinematic={value:0};
  sheet.customProgramCacheKey=()=>'summit-spill-sheet-1';
  sheet.onBeforeCompile=shader=>{
    shader.uniforms.uFlow=field.userData.flowTime;shader.uniforms.uShot=shot;shader.uniforms.uReveal=cinematic;
    shader.uniforms.uLip={value:(phase+leg.length)/9};
    shader.fragmentShader='uniform float uFlow, uShot, uReveal, uLip;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float fall=vMapUv.y,x=vMapUv.x;
        // Follow the channel's main ripple across the seam. Stretch the
        // second layer into long irregular highlights as the fall accelerates.
        vec2 drift=vec2((.5+x/2.84)*1.64,(uLip*9.-${surfaceDrift.toFixed(2)}*uFlow)*(5.6/9.))
          -vec2(.054,1.68)*uFlow+vec2(0.,6.4*fall);
        if(uReveal>.5)drift=vec2(x*.46,fall*2.6-uFlow*1.72);
        vec2 n=texture2D(map,drift).rg-.5;
        // Vary the width and arrival of the streaks across the trough so
        // the repeating field doesn't stamp matching white caps side by side.
        vec2 thread=vec2(x*(.68+.062*x),fall*1.12-uFlow*.78+.13*x)+.032*n;
        if(uReveal>.5)thread=drift*vec2(2.4,1.55)+.14*n;
        vec2 ripple=texture2D(map,thread).rg-.5;
        float rem=1.;
        if(uShot>=0.){
          // The last parcels are still travelling down the ballistic
          // sheet. Drying chases the water downward as separate streaks.
          float delay=.72*fall+.042*cos(vMapUv.x*30.);
          rem=1.-smoothstep(27.44,28.31,uShot-delay);
          rem*=smoothstep(.01,.22,rem+.17*n.r);
        }
        if(uReveal>.5){
          float phase=fall*25.-uFlow*15.+n.r*1.35+x*6.8;
          float tongues=pow(max(0.,sin(phase)),3.)*smoothstep(-.03,.32,ripple.r+.20);
          float caps=pow(max(0.,sin(fall*13.-uFlow*9.+x*9.2)),7.)
            *smoothstep(.02,.42,n.r+.26);
          float foamPatch=clamp(tongues*.76+caps*.87,0.,1.);
          float white=smoothstep(.02,.5,n.r+.58*ripple.g+.14*fall);
          diffuseColor.rgb=mix(vec3(.15,.68,.86),vec3(.91,1.,1.),white);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.13,.65,.88),vec3(.98,1.,1.),foamPatch),.77);
          diffuseColor.a*=mix(.38+.52*white,.35+.59*foamPatch,.80)*rem;
        }else{
          float loose=smoothstep(.0,.46,fall);
          float air=smoothstep(.62,1.,fall);
          float side=abs(x)/1.42;
          float lace=ripple.r+.48*ripple.g;
          float crest=mix(n.r,lace,loose)+.36*n.g;
          float froth=smoothstep(.10,.43,crest+.19*air+.08*side);
          float body=smoothstep(-.32,.32,lace+.29*n.r);
          vec3 blue=mix(vec3(.055,.50,.79),vec3(.17,.74,.94),body);
          diffuseColor.rgb=mix(blue,vec3(.91,1.,1.),froth);
          // Only feather the two outside edges and the foot at the spray.
          float rim=1.-loose*smoothstep(.92,1.,side+max(0.,.13*lace+.055*n.g));
          float foot=1.-smoothstep(.969+.03*lace,1.,fall);
          diffuseColor.a*=(.39+.14*body+.39*froth)*rim*foot*rem;
        }
      `);
  };
  const stream=new T.Mesh(geo,sheet);
  stream.renderOrder=2;water.add(stream);
  const foam=new T.MeshBasicMaterial({color:0xe4ffff,transparent:true,depthWrite:false});
  const spray=new T.InstancedMesh(new T.OctahedronGeometry(1,0),foam,42);
  const rings=new T.InstancedMesh(new T.RingGeometry(.89,1,24).rotateX(-Math.PI/2),foam,6);
  const hitX=lip.x+dx*reach,hitZ=lip.z+dz*reach;
  for(const m of [spray,rings]){
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.boundingSphere=new T.Sphere(new T.Vector3(hitX,y,hitZ),2);
    m.renderOrder=3;water.add(m);
  }
  const matrix=new T.Matrix4(),viewFrustum=new T.Frustum(),viewProjection=new T.Matrix4();
  return (time,flow,sceneAge,reveal=false,camera)=>{
    field.userData.flowTime.value=time;
    cinematic.value=+reveal;
    shot.value=sceneAge??-1;
    const fall=sceneAge==null?flow:1-T.MathUtils.smoothstep(sceneAge,28.16,29.11);
    water.visible=sceneAge==null?flow>0:sceneAge<29.11;
    if(!water.visible)return;
    sheet.opacity=sceneAge==null?flow:1;foam.opacity=.69*fall;
    // Both splash batches have the same fixed local sphere and neither
    // casts shadows. Their time-driven transforms are only needed when
    // at least one can be submitted by this gameplay camera.
    if(camera?.isPerspectiveCamera&&spray.frustumCulled&&rings.frustumCulled&&!spray.castShadow&&!rings.castShadow){
      camera.updateMatrixWorld();spray.updateWorldMatrix(true,false);rings.updateWorldMatrix(true,false);
      viewFrustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      if(!viewFrustum.intersectsObject(spray)&&!viewFrustum.intersectsObject(rings))return;
    }
    for(let i=0;i<48;i++){
      // Each bead leaves from a new place on the impact line every hop.
      const ring=i>=42,beat=time*(ring?1.65:3.1)+i*.618,hop=Math.floor(beat),age=beat-hop;
      const across=ring?(i%3-1)*.69:Math.sin(i*48+hop*2.4)*(.96+.115*age);
      const along=ring?0:.14*Math.cos(i*8+hop)+.32*Math.sin(i*5+hop*1.7)*age;
      const w=ring?.10+.31*age:(.03+.056*(i%5)/4)*(1-age);
      const h=ring?.018:.02+age*(1-age)*(.47+.31*(i%5));
      matrix.makeScale(w,ring?1:w*1.4,w).setPosition(hitX+dz*across+dx*along,y+h,hitZ-dx*across+dz*along);
      (ring?rings:spray).setMatrixAt(ring?i-42:i,matrix);
    }
    spray.instanceMatrix.needsUpdate=rings.instanceMatrix.needsUpdate=true;
  };
}
