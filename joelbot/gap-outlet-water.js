// Water for the three pipes that pour into the Gap: Palm, Canopy and Filter Works.
// Each outlet is two draws. 'stream' is the liquid: it fills the lower half of the
// real bore, slides over the lip and falls. 'splash' is everything at the landing:
// whitewater carpet, crown, droplets and mist. All motion runs on the GPU.
// The caller owns every gate, clock and water level. Nothing here feeds play.
import * as T from './vendor/three.module.min.js';
import {sunDirection} from './lighting.js?v=0.1627.0-dev';
import {waterField} from './wave-fall.js?v=0.1486.0-dev';

import {BORE,GRAVITY,WORKS_FRONT_RATE,outletFlight,worksImpactAge} from './gap-outlet-flight.js';

const streamVertex=`
  #define TAU 6.2831853
  #define GRAV ${GRAVITY}
  uniform float clock,speed,join,start,inner,tail,front,charge,offset,radius,gauge,heading,contact;
  varying vec3 vNormalW,vWorld;
  varying vec4 vFlow,vTone;
  #include <fog_pars_vertex>
  // One path in seconds of flight. Before 'join' it is the bore's own slope, and
  // the fall leaves along that same tangent, so nothing kinks at the lip.
  vec2 rate(float t){return vec2(speed,-GRAV*max(t,join));}
  vec2 track(float t){
    float s=max(t,join);
    return vec2(speed*s,-.5*GRAV*s*s)+vec2(speed,-GRAV*join)*min(0.,t-join);
  }
  float fill(){return mix(offset-radius+.07*gauge,.69*gauge,charge);}
  float loosen(float t){return smoothstep(.02,.46,t-join);}
  #ifdef WORKS_JET
  float edgeLag(float side){return .055*side*side+.026*abs(sin(8.*side));}
  #endif
  // Lateral, height above the path, and how close to the bore wall (top only).
  vec3 section(float u,float t,float layer){
    float a=u*TAU,s=sin(a),c=cos(a),p=t-clock,fall=max(0.,t-join);
    // In the pipe: the bore's circle, cut by a choppy waterline.
    float chop=gauge*charge*(.040*sin(p*TAU*2.9+s*2.1)+.026*sin(p*TAU*4.57-s*3.7+1.3)+.018*sin(p*TAU*1.71+s*6.));
    float b=min(offset+radius*c,fill()+chop);
    float chord=sqrt(max(.0004,radius*radius-(b-offset)*(b-offset)));
    vec2 bore=vec2(clamp(radius*s,-chord,chord),b);
    // In the air: it narrows as it speeds up, and folds deepen with the fall.
    float narrow=.60+.40*sqrt(length(rate(join))/length(rate(t)));
    float folds=.5*sin(3.*a+p*TAU*1.3)+.3*sin(5.*a-p*TAU*2.1+1.)+.2*sin(8.*a+p*TAU*3.4);
    float r=1.+(.03+.13*smoothstep(.1,1.1,fall))*folds;
    vec2 air=vec2(radius*s,gauge*mix(.72,.86,smoothstep(.15,1.,fall))*c)*narrow*r;
    vec2 q=mix(bore,air,loosen(t))*(1.+layer*(.04+.20*smoothstep(.12,1.2,fall)));
    #ifdef WORKS_JET
    // Close the sheet along a crease spanning the jet. Opposite
    // sides meet on the same uneven edge (both use sin(a)).
    float edge=front-edgeLag(s)-t;
    q=mix(vec2(radius*s*narrow,gauge*(.09*sin(9.*s)+.05*s)),q,smoothstep(0.,.085,edge));
    #else
    // A new stream has a rounded, fingered leading edge.
    float finger=.07*(.5+.5*sin(5.*a+1.7)*sin(2.*a+.6));
    q*=sqrt(smoothstep(0.,.16/(1.+1.4*max(t,0.)),front-t-finger));
    #endif
    return vec3(q,abs(bore.x)/chord*smoothstep(-.05,.1,c));
  }
  vec3 lift(vec2 q,float t){
    vec2 P=track(t),v=rate(t),n=vec2(-v.y,v.x)/length(v);
    return vec3(heading*(P.x+n.x*q.y),P.y+n.y*q.y,q.x);
  }
  void main(){
    // Rows below zero only reach back up the pipe. Rows 0 to 1 are unchanged by it.
    float u=position.x,layer=position.z,t=position.y<0.?start+position.y*inner:mix(start,tail,position.y);
    #ifdef WORKS_JET
    float side=sin(u*TAU);
    float lag=edgeLag(side);
    t-=lag*(1.-smoothstep(0.,.19,front-t));
    #endif
    vec3 cut=section(u,t,layer),at=lift(cut.xy,t);
    vec3 du=lift(section(u+.008,t,layer).xy,t)-at,dt=lift(section(u,t+.012,layer).xy,t+.012)-at;
    vec3 core=lift(vec2(0.,mix((offset-radius+fill())*.5,0.,loosen(t))),t);
    vec3 n=cross(dt,du);
    n*=dot(n,at-core)<0.?-1.:1.;
    vNormalW=normalize(n+vec3(0.,1e-6,0.));
    vec4 world=modelMatrix*vec4(at,1.);
    vWorld=world.xyz;
    vFlow=vec4(u,t,max(0.,t-join),world.y-contact);
    vTone=vec4(layer,cut.z,min(front-t,9.),max(0.,(join-t)*speed)/gauge);
    vec4 mvPosition=viewMatrix*world;
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }`;

// Palette and field channels match the Wave Pool fall: R strands, G sheets, B churn, A cells.
const streamFragment=`
  uniform float clock,gauge;
  uniform vec3 sun;
  uniform sampler2D field;
  varying vec3 vNormalW,vWorld;
  varying vec4 vFlow,vTone;
  #include <fog_pars_fragment>
  void main(){
    float u=vFlow.x,t=vFlow.y,fall=vFlow.z,above=vFlow.w,c=clock;
    float v=smoothstep(.1,1.25,fall),loose=smoothstep(.02,.46,fall);
    // t is flight time, so the pattern rides the water and stretches as it falls.
    vec4 gust=texture2D(field,vec2(u,t*.31-c*.31));
    float sway=(gust.b-.5)*(.02+.06*v);
    vec4 mid=texture2D(field,vec2(u+sway,t*.57-c*.57));
    vec4 fine=texture2D(field,vec2(u*2.+.21+sway*1.6,t*.91-c*.91));
    float back=texture2D(field,vec2(u+.37,t*.23-c*.23)).g;

    // Wear. The body opens small ragged holes late; the outer layer is only ribbons.
    float wear=fine.b*.5+mid.r*.3+gust.g*.2;
    float body=.95*smoothstep(0.,.08,wear-mix(-.2,.36,smoothstep(.45,1.35,fall)));
    float ribbon=.85*smoothstep(.50,.66,fine.r*.45+mid.r*.35+fine.b*.20+.10*v-.05)*smoothstep(.12,.5,fall);
    float a=mix(body,ribbon,vTone.x);
    a*=smoothstep(-.75,-.12,above);
    if(a<.22)discard;

    float veil=smoothstep(.34,.70,mid.g*.62+gust.b*.38);
    float strands=smoothstep(.50,.82,mid.r*.52+fine.r*.48+(gust.g-.5)*.34+v*.08);
    float threads=smoothstep(.64,.88,fine.r+(veil-.5)*.16);
    float torn=smoothstep(.50,.80,fine.b*.5+gust.b*.5+.20*v)*v;
    float churn=(1.-smoothstep(.1,1.4*gauge,above+(fine.b-.5)*1.7+(mid.r-.5)))*smoothstep(-.6,0.,above);
    // Froth rides the waterline against the pipe wall and out over the lip.
    float froth=smoothstep(.78,.98,vTone.y)*(1.-loose)*smoothstep(.40,.66,fine.b*.6+mid.r*.4);
    float calm=mix(.42,1.,smoothstep(0.,.5,fall));
    float white=(strands*.50+threads*.34+torn*.42)*calm+churn*.80+froth*.75;
    #ifdef WORKS_JET
    white+=(.24+.68*smoothstep(.32,.72,wear))*exp(-max(0.,vTone.z)*12.);
    #else
    white+=.6*exp(-max(0.,vTone.z)*9.);
    #endif
    white=clamp(max(white,vTone.x*.45),0.,1.);

    vec3 V=normalize(cameraPosition-vWorld);
    vec3 N=normalize(vNormalW+vec3(fine.b-.5,gust.b-.5,fine.r-.5)*mix(.30,.75,v));
    float day=dot(N,sun)*.5+.5,face=abs(dot(N,V));
    vec3 water=mix(vec3(.012,.36,.50),vec3(.05,.60,.70),smoothstep(.25,.75,back));
    water=mix(water,vec3(.20,.78,.82),veil*.5)*mix(.60,1.10,day);
    water=mix(water,vec3(.42,.80,.90),.42*pow(1.-face,3.));
    vec3 col=mix(water,vec3(.84,.95,.94)*mix(.76,1.05,day),white);
    col+=vec3(.95,.97,.90)*pow(max(0.,dot(N,normalize(V+sun))),64.)*.60*(1.-white);
    // The pipe roof shades the pool behind the mouth.
    col*=mix(1.,.26,smoothstep(.05,1.75,vTone.w));
    // Further back it goes black with the bore, before the stream's hidden end.
    col*=1.-smoothstep(1.75,5.8,vTone.w);
    gl_FragColor=vec4(col,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

// mark: kind, seed, angle, radius. Kinds: 0 carpet, 1 crown, 2 droplets, 3 mist.
const splashVertex=`
  #define TAU 6.2831853
  uniform float clock,hit,spread,force,pool,gauge,heading;
  uniform vec2 slope;
  attribute vec4 mark;
  varying vec4 vMark;
  varying vec3 vLife;
  #include <fog_pars_vertex>
  float chance(float n){return fract(sin(n*91.7+4.1)*4375.85);}
  void main(){
    float kind=mark.x,seed=mark.y,ang=mark.z,size=gauge*mix(.80,1.08,force),age=0.,live=hit;
    vec2 dir=vec2(cos(ang),sin(ang));
    float h1=chance(seed),h2=chance(seed+.37),h3=chance(seed+.71);
    vec3 at;vec4 mvPosition;
    if(kind<.5){
      // Draped on the live surface: a boiling mound, then rings rolling out.
      float r=mark.w*3.3;
      vec2 q=dir*r,p=q*size*mix(.35,1.,spread);
      p.x=p.x*1.10+heading*.16*r*size;
      float mound=.22*exp(-r*r*1.1)*(.78+.22*sin(clock*TAU*1.3+ang*2.));
      float ring=.052*sin(r*3.9-clock*TAU*1.1+.8*sin(ang*3.))*smoothstep(.3,1.,r)*exp(-r*.5);
      float y=mix(.065+dot(slope,p)+.05*exp(-r*r),.06+size*(mound+ring),pool);
      at=vec3(p.x,y,p.y);
      vMark=vec4(0.,q,seed);
      vLife=vec3(0.,live,r);
      mvPosition=modelViewMatrix*vec4(at,1.);
    }else{
      // Everything else leaves the edge of the falling column.
      vec3 foot=vec3(dir.x*.74,0.,dir.y*.96)*gauge;
      vMark=vec4(kind,position.xy,seed);
      if(kind<1.5){
        age=fract(clock*(h3<.5?.71:.93)+seed*5.7);
        at=foot+vec3(dir.x,0.,dir.y)*age*gauge*mix(1.15,.62,pool);
        vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
        float tall=(.62+.85*h2)*size*mix(.55,1.,pool)*(.50+.50*sin(3.14159*min(1.,age*1.25)));
        at+=right*position.x*(.44+.34*h1)*size;
        at.y+=-.09+(position.y*.5+.5)*tall;
        mvPosition=modelViewMatrix*vec4(at,1.);
      }else if(kind<2.5){
        // Ballistic. The rate is fixed per drop, so a rising level never skips one.
        float beat=.90+.01*floor(60.*h1);
        age=fract(clock*beat+seed*7.3);
        float s=age/beat,up=4.9/beat*mix(.66,1.,force)*mix(.70,1.,pool);
        float out1=(.45+1.75*h2)*mix(1.5,1.,pool)*sqrt(gauge);
        at=foot+vec3(dir.x*out1*s+heading*.5*s,up*s-4.9*s*s,dir.y*out1*s);
        vec3 vel=vec3(dir.x*out1+heading*.5,up-9.8*s,dir.y*out1);
        live*=smoothstep(-.10,.03,at.y);
        vec2 along=(viewMatrix*vec4(vel,0.)).xy;
        float pace=length(along);
        along=pace>.05?along/pace:vec2(0.,1.);
        float w=(.13+.13*age)*mix(.8,1.,gauge);
        mvPosition=modelViewMatrix*vec4(at,1.);
        mvPosition.xy+=vec2(along.y,-along.x)*position.x*w+along*position.y*w*(1.+.16*pace);
      }else{
        age=fract(clock*(h3<.5?.23:.31)+seed*3.1);
        at=foot*.7+vec3(dir.x*.9+heading*.35,0.,dir.y*.9)*age*size;
        at.y=.25+age*1.25*size*force;
        mvPosition=modelViewMatrix*vec4(at,1.);
        mvPosition.xy+=position.xy*(.65+.85*age)*size;
      }
      vLife=vec3(age,live,h3);
    }
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }`;

const splashFragment=`
  uniform float clock,force,pool;
  uniform sampler2D field;
  varying vec4 vMark;
  varying vec3 vLife;
  #include <fog_pars_fragment>
  // Two crossfaded copies that keep stretching from the middle, so the foam
  // itself travels outward. Each copy restarts while it is invisible.
  vec4 drift(vec2 q,float scale){
    float a=fract(clock*.37),b=fract(clock*.37+.5);
    vec4 f=mix(texture2D(field,q*scale*(1.35-.8*a)+.13),texture2D(field,q*scale*(1.35-.8*b)+.61),abs(2.*a-1.));
    return (f-.5)*1.25+.5;
  }
  void main(){
    float kind=vMark.x,age=vLife.x,live=vLife.y,seed=vMark.w,c=clock,alpha;
    vec2 p=vMark.yz;
    vec3 shade=vec3(.42,.76,.79),bright=vec3(.87,.955,.94),col;
    if(kind<.5){
      float r=length(p);
      vec4 one=drift(p,.17),two=drift(p+(one.bg-.5)*.45,.39);
      float tongue=.75*smoothstep(.5,.8,one.g)*smoothstep(.4,1.4,r);
      float close=1.-smoothstep(.25,2.9,r-tongue+(one.b-.5)*1.3);
      // Dense churn at the foot, then bubble walls, then loose flecks.
      float d=close*1.15+(two.b-.5)*.95+(two.a-.5)*.62*(1.-close*.55)-.48;
      d-=(1.-live)*1.5+.9*smoothstep(2.3,3.25,r)+(1.-pool)*.42*smoothstep(.5,1.9,r);
      float foam=smoothstep(-.02,.14,d)*mix(1.,.58,smoothstep(1.2,3.,r));
      float lit=smoothstep(.02,.78,d+(two.b-one.b)*.7);
      // Below the foam: milky aerated water in the pool, a clear film on dry sand.
      float reach=r+(one.g-.5)*1.5;
      float under=mix((1.-smoothstep(.9,2.5,reach))*.36,(1.-smoothstep(.3,2.8,reach))*.46,pool)*live;
      col=mix(mix(vec3(.10,.42,.48),vec3(.20,.70,.75),pool),mix(shade,bright,lit),foam);
      alpha=max(foam*.94,under)*(1.-smoothstep(2.9,3.3,r));
    }else if(kind<1.5){
      p.y=p.y*.5+.5;
      vec4 one=texture2D(field,p*vec2(.13,.17)+vec2(seed*3.1,-c*.31));
      vec4 two=texture2D(field,p*vec2(.31,.29)+vec2(seed*5.3,-c*.47)+(one.bg-.5)*.16);
      float born=smoothstep(0.,.2,age)*(1.-smoothstep(.5,1.,age)),low=max(0.,.30-p.y);
      float d=.86-p.y*1.02-p.x*p.x*.95-low*low*3.+(two.b-.5)*1.35+(one.b-.5)*.8-(1.-born)*.8-(1.-live)*1.5;
      d-=.9*smoothstep(.7,1.,p.y)+.9*smoothstep(.7,1.,abs(p.x));
      col=mix(shade,bright,smoothstep(-.1,.75,d*.6+p.y*.55+(two.b-one.b)*.8));
      alpha=.88*smoothstep(.12,.26,d);
    }else if(kind<2.5){
      // Three uneven beads per card, stretched along their own flight.
      float edge=-1.;
      for(int i=0;i<3;i++){
        float n=seed*37.+float(i)*2.4;
        vec2 e=p-vec2(sin(n*3.1),cos(n*2.3))*(.30+.16*float(i));
        edge=max(edge,.24-.055*float(i)-length(e));
      }
      edge-=.25*(1.-smoothstep(0.,.08,age)*(1.-smoothstep(.75,1.,age))*live);
      alpha=.90*clamp(edge/max(fwidth(edge),.001)+.5,0.,1.);
      col=mix(vec3(.50,.83,.88),vec3(.92,.98,.98),smoothstep(0.,.14,edge));
    }else{
      float puff=texture2D(field,p*.11+vec2(seed*2.3,-c*.05)).b;
      alpha=(1.-smoothstep(.05,1.,length(p)+(puff-.5)*.7))*(1.-smoothstep(.85,1.,length(p)));
      alpha*=.19*sin(3.14159*age)*live*force*mix(.7,1.,pool);
      col=vec3(.84,.95,.96);
    }
    if(alpha<.01)discard;
    gl_FragColor=vec4(col,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

// position = around, along, layer. The body comes first, so the ribbons
// outside it are depth tested against it in the same draw.
function streamGeometry(){
  const pos=[],index=[];
  // The body has 8 more rows, at -1 to 0, for the still-hidden reach up the pipe.
  for(const [layer,around,along,up] of [[0,32,44,8],[1,24,30,0]]){
    const base=pos.length/3;
    for(let j=-up;j<=along;j++)for(let i=0;i<=around;i++)pos.push(i/around,j<0?j/up:j/along,layer);
    for(let j=0;j<along+up;j++)for(let i=0;i<around;i++){
      const a=base+j*(around+1)+i,b=a+around+1;index.push(a,b,a+1,a+1,b,b+1);
    }
  }
  return {position:new T.Float32BufferAttribute(pos,3),index};
}
function splashGeometry(){
  const pos=[],mark=[],index=[],around=40,rings=9;
  for(let j=0;j<=rings;j++)for(let i=0;i<=around;i++){
    pos.push(0,0,0);mark.push(0,0,i/around*Math.PI*2,(j/rings)**1.25);
    if(i&&j){const n=j*(around+1)+i,m=n-around-1;index.push(m-1,n-1,m,m,n-1,n)}
  }
  for(const [kind,count] of [[3,6],[1,16],[2,22]])for(let i=0;i<count;i++){
    const n=pos.length/3,seed=(i*.618034+kind*.271)%1,ang=(i+.35*Math.sin(i*2.7))/count*Math.PI*2;
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(x,y,0);mark.push(kind,seed,ang,0)}
    index.push(n,n+1,n+2,n,n+2,n+3);
  }
  return {position:new T.Float32BufferAttribute(pos,3),mark:new T.Float32BufferAttribute(mark,4),index};
}
// Separate shells over the same buffers: only the bounds differ per outlet.
function shell({index,...attributes},sphere){
  const geo=new T.BufferGeometry();
  for(const [name,a] of Object.entries(attributes))geo.setAttribute(name,a);
  geo.setIndex(index);geo.boundingSphere=sphere;return geo;
}

// ground(x,z) is the drawn seabed height, in the same space as 'live'.
export function gapOutletWater(live,ground){
  const clock={value:0},field={value:waterField()},sun={value:sunDirection};
  const flow=streamGeometry(),burst=splashGeometry();
  // Every setIndex below must see one attribute, not one array copied three times.
  for(const g of [flow,burst])g.index=new T.Uint16BufferAttribute(g.index,1);
  const material=(uniforms,vertexShader,fragmentShader,depthWrite)=>new T.ShaderMaterial({
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),clock,field,...uniforms},vertexShader,fragmentShader,
    fog:true,transparent:true,depthWrite,side:T.DoubleSide,forceSinglePass:true});
  const values=o=>Object.fromEntries(Object.entries(o).map(([k,value])=>[k,{value}]));
  const mix=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);

  // face: the kit's wall socket. lip: the established release point. heading: +1 east, -1 west.
  function outlet(name,splashName,heading,face,lip,pressurized=false){
    const {scale,speed,join,from,start,mouth,inner,offset,landAt}=outletFlight(heading,face,lip);
    const s=values({speed,join,gauge:scale,heading,radius:BORE.radius*.985*scale,offset,
      start,inner,tail:0,front:0,charge:0,contact:0});
    const w=values({gauge:scale,heading,hit:0,spread:0,force:1,pool:1,slope:new T.Vector2()});
    // Every level from the dry bed up, the bore, and the splash at its foot.
    const box=new T.Box3(
      new T.Vector3(-2.2*scale,-from.y-.5,-2.4*scale),
      new T.Vector3(speed*Math.sqrt(2*from.y/GRAVITY)+2.4*scale,1.4*scale,2.4*scale));
    const sphere=box.getBoundingSphere(new T.Sphere());sphere.center.x*=heading;
    const stream=new T.Mesh(shell(flow,sphere),material({...s,sun},streamVertex,streamFragment,true));
    if(pressurized){
      stream.material.defines.WORKS_JET=1;
      stream.material.uniforms.clock={value:0};
    }
    const splash=new T.Mesh(shell(burst,new T.Sphere(new T.Vector3(0,.8,0),4.8*scale)),
      material(w,splashVertex,splashFragment,false));
    stream.name=name;splash.name=splashName;
    // After the Gap's own surface, which writes depth and cuts the waterline.
    stream.renderOrder=1;splash.renderOrder=2;
    stream.position.set(from.x,from.y,from.z);
    stream.visible=splash.visible=false;live.add(stream,splash);
    let settled=NaN;

    // age: seconds since the front passed the mouth. Infinity: already running.
    function show(on,base=0,age=0){
      stream.visible=on;splash.visible=false;
      if(!on)return;
      const land=landAt(base),pace=GRAVITY*land;
      if(base!==settled){
        settled=base;
        const cx=from.x+heading*speed*land,cz=from.z,floor=ground(cx,cz),y=Math.max(base,floor);
        splash.position.set(cx,y,cz);s.contact.value=y;
        w.slope.value.set(ground(cx+.9,cz)-ground(cx-.9,cz),ground(cx,cz+.9)-ground(cx,cz-.9)).divideScalar(1.8);
        w.pool.value=mix(base-floor,.05,.7);
        w.force.value=T.MathUtils.clamp(pace/13,.45,1.05);
      }
      // Run on a little past the surface: hidden from above, a plume from below.
      const tail=land+Math.min(.14,.4/pace);
      let since=age-land;
      if(pressurized){
        const rate=WORKS_FRONT_RATE;
        since=(age-worksImpactAge(mouth,land))*rate;
        // Advect the texture with the front, reaching the shared clock at impact.
        stream.material.uniforms.clock.value=clock.value-(rate-1)*Math.max(0,-since/rate);
        age=mouth+age*rate;
      }
      s.tail.value=Math.min(age,tail);
      s.front.value=age>tail+.3?1e3:age;
      s.charge.value=pressurized?1:mix(age,0,.3);
      splash.visible=since>=0;
      w.hit.value=mix(since,0,.22);
      w.spread.value=mix(since,0,1.6);
    }
    return {stream,splash,sphere,show};
  }
  // Every rate in the shaders is a multiple of .01, so a 100 s clock wraps unseen.
  return {outlet,tick(time){clock.value=((time%100)+100)%100}};
}
