// Wave Pool waterfall presentation: one curtain and one foam batch.
// Water heights come from the caller's contact reader; nothing here feeds play.
import * as T from './vendor/three.module.min.js';

// Four tileable fields in one texture. R fine strands, G broad sheets,
// B isotropic churn, A bubble walls.
function waterField(){
  const N=256,data=new Uint8Array(N*N*4),fields=[];
  let seed=74611;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  function add(out,nx,ny,gain){
    const grid=Float32Array.from({length:nx*ny},rnd);
    for(let y=0;y<N;y++){
      const v=y*ny/N,j=v|0,g=v-j,b=g*g*(3-2*g),r0=j*nx,r1=(j+1)%ny*nx;
      for(let x=0;x<N;x++){
        const u=x*nx/N,i=u|0,f=u-i,a=f*f*(3-2*f),k=(i+1)%nx;
        out[y*N+x]+=gain*((grid[r0+i]*(1-a)+grid[r0+k]*a)*(1-b)+(grid[r1+i]*(1-a)+grid[r1+k]*a)*b);
      }
    }
  }
  for(const octaves of [[[23,3,.3],[57,4,.42],[121,5,.28]],[[7,2,.55],[19,3,.45]],[[7,7,.4],[15,15,.28],[31,31,.2],[67,67,.12]]]){
    const out=new Float32Array(N*N);for(const [x,y,g] of octaves)add(out,x,y,g);fields.push(out);
  }
  const C=15,cells=Float32Array.from({length:C*C*2},rnd),walls=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x*C/N,v=y*C/N,i=u|0,j=v|0;let a=9,b=9;
    for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){
      const k=((j+q+C)%C*C+(i+p+C)%C)*2,dx=i+p+cells[k]-u,dy=j+q+cells[k+1]-v,d=dx*dx+dy*dy;
      if(d<a){b=a;a=d}else if(d<b)b=d;
    }
    walls[y*N+x]=1-Math.min(1,(Math.sqrt(b)-Math.sqrt(a))*2.1);
  }
  fields.push(walls);
  for(const [c,f] of fields.entries()){
    let lo=Infinity,hi=-Infinity;for(const v of f){if(v<lo)lo=v;if(v>hi)hi=v}
    for(let i=0;i<f.length;i++)data[i*4+c]=255*(f[i]-lo)/(hi-lo);
  }
  const map=new T.DataTexture(data,N,N);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;return map;
}

export function waveFall({fall:F,base,height}){
  const top=F.lip,hgt=top-base,field={value:waterField()};
  // Every scroll rate below is a multiple of .01, so a 100 s clock wraps unseen.
  const clock={value:0},tailClock={value:-10},force={value:1};
  const verts=[],colors=[],fallST=[],indices=[],columns=[],rows=14,steps=6;
  const sections=(F.path.length-1)*steps,wide=F.w.toFixed(3);
  for(let i=0;i<=sections;i++){
    const k=Math.min(F.path.length-2,Math.floor(i/steps)),f=i/steps-k;
    const lerp=(p,j)=>p[k][j]*(1-f)+p[k+1][j]*f;
    const x=lerp(F.path,0),z=lerp(F.path,1),dx=lerp(F.impact,0)-x,dz=lerp(F.impact,1)-z;
    columns.push({dx,dz});
    const fold=.19*Math.sin(i*1.24)+.12*Math.sin(i*.51);
    for(let j=0;j<=rows;j++){
      const v=j/rows,n=i*(rows+1)+j,arc=v*(1+fold+.65*(1-v));
      verts.push(x+dx*arc,top+.03-(hgt+.32)*v*v,z+dz*arc);
      const glint=Math.min(1.06,.84+fold*.42+.16*(1-v));
      colors.push(glint*.97,glint,Math.sqrt(glint));fallST.push(i/sections,v);
      if(i&&j)indices.push(n-rows-2,n-1,n,n-rows-2,n,n-rows-1);
    }
  }
  const curtainGeo=new T.BufferGeometry();
  const curtainPos=new T.Float32BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage);
  const pool=new T.Float32BufferAttribute(new Float32Array(verts.length/3).fill(base),1).setUsage(T.DynamicDrawUsage);
  curtainGeo.setAttribute('position',curtainPos);
  curtainGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  curtainGeo.setAttribute('fallST',new T.Float32BufferAttribute(fallST,2));
  curtainGeo.setAttribute('pool',pool);curtainGeo.setIndex(indices);
  const sheet=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.96,depthWrite:false,side:T.DoubleSide});
  sheet.forceSinglePass=true;
  sheet.customProgramCacheKey=()=>'wave-fall-sheet-1';
  sheet.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{tailClock,fallClock:clock,waterField:field});
    shader.vertexShader='attribute vec2 fallST; attribute float pool; varying vec2 streamST; varying float above;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nstreamST=fallST;above=position.y-pool;');
    shader.fragmentShader='uniform float tailClock,fallClock; uniform sampler2D waterField; varying vec2 streamST; varying float above;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        if(tailClock>=0.){
          float u=streamST.x,v=streamST.y;
          float ribbon=.045+.041*sin(u*83.)+.055*sin(u*39.+.9)+.037*cos(u*163.);
          float release=tailClock-v*1.55-ribbon;
          // Descending water is removed only after the last source
          // parcels pass. Strand time differences leave torn ribbons.
          if(release>.075)discard;
          float crease=sin(u*184.+v*8.4)+.58*sin(u*413.-v*9.);
          if(release>.018 && crease>.67)discard;
        }
        // v is fall time, so even steps in v already stretch with gravity.
        float s=streamST.x*${wide},v=streamST.y,c=fallClock;
        vec4 gust=texture2D(waterField,vec2(s*.047,v*.62-c*.39));
        float sway=(gust.b-.5)*(.05+.30*v*v);
        float back=texture2D(waterField,vec2(s*.071+.37,v*.46-c*.25)).g;
        vec4 mid=texture2D(waterField,vec2((s+sway)*.13,v*.83-c*.53));
        vec4 near=texture2D(waterField,vec2((s+sway*1.6)*.29+.21,v*1.22-c*.85));
        float veil=smoothstep(.34,.70,mid.g*.62+gust.b*.38);
        float strands=smoothstep(.47,.80,mid.r*.52+near.r*.48+(gust.g-.5)*.34+v*.05);
        float threads=smoothstep(.62,.86,near.r+(veil-.5)*.16);
        // Torn water whitens on the way down, then churns at the live waterline.
        float torn=smoothstep(.50,.80,near.b*.5+gust.b*.5+.20*v*v)*v;
        float churn=(1.-smoothstep(.05,1.9,above+(near.b-.5)*1.7+(mid.r-.5)*1.1))*smoothstep(-.5,.05,above);
        float white=clamp(strands*.50+threads*.36+torn*.36+churn*.8,0.,1.);
        vec3 water=mix(vec3(.012,.36,.50),vec3(.05,.60,.70),smoothstep(.25,.75,back));
        water=mix(water,vec3(.20,.78,.82),veil*.6);
        water=mix(water,vec3(.80,.94,.92),white);
        water=mix(vec3(.07,.62,.80),water,smoothstep(-.01,.16,v+(near.r-.5)*.09));
        float body=.74+.10*back+.12*veil+.30*white;
        body=mix(.95,body,smoothstep(0.,.17,v));
        float side=min(streamST.x,1.-streamST.x)*${wide};
        body*=smoothstep(-.02,.24,side-mid.r*.22*v);
        body*=smoothstep(-.5,.02,above+(near.b-.5)*.3);
        diffuseColor.rgb=water;diffuseColor.a*=min(1.,body);`);
  };
  const curtain=new T.Mesh(curtainGeo,sheet);curtain.name='Wave Pool waterfall sheet';

  // One mesh: a lace skirt draped on the water, a low broken splash crown
  // and small clusters of ballistic droplets. Cards face the camera on the GPU.
  const spread=[-.42,.02,.48,1.05,1.8,2.75],per=3,stations=(F.impact.length-1)*per;
  const place=[],foam=[],push=[],faces=[],line=[],R=spread.length,hash=n=>{const x=Math.sin(n*127.1+31.7)*43758.5453;return x-Math.floor(x)};
  let along=0;
  for(let i=0;i<=stations;i++){
    const k=Math.min(F.impact.length-2,Math.floor(i/per)),f=i/per-k;
    const lerp=(p,j)=>p[k][j]*(1-f)+p[k+1][j]*f;
    const x=lerp(F.impact,0),z=lerp(F.impact,1),ax=x-lerp(F.path,0),az=z-lerp(F.path,1),l=Math.hypot(ax,az)||1;
    if(i)along+=Math.hypot(x-line[i-1].x,z-line[i-1].z);
    line.push({x,z,dx:ax/l,dz:az/l,reach:1.57+.12*Math.sin(i/per*1.78),along});
  }
  for(const [i,q] of line.entries())for(let j=0;j<R;j++){
    const n=i*R+j,edge=Math.min(1,Math.min(q.along,along-q.along)/.7);
    place.push(q.x+q.dx*spread[j],base,q.z+q.dz*spread[j]);foam.push(0,q.along,spread[j],edge);push.push(q.dx,q.dz,q.reach);
    if(i&&j)faces.push(n-R-1,n-1,n,n-R-1,n,n-R);
  }
  const cards=[];
  function card(kind,id,count){
    const g=(id+.2+.6*hash(id+kind*91))/count*stations,i=Math.min(stations-1,g|0),f=g-i,a=line[i],b=line[i+1],n=place.length/3;
    const mix=k=>a[k]*(1-f)+b[k]*f,out=.34+.3*hash(id*3.7+kind),x=mix('x')+mix('dx')*out,z=mix('z')+mix('dz')*out;
    for(const [p,q] of [[-1,0],[1,0],[1,1],[-1,1]]){
      place.push(x,base,z);foam.push(kind,p,q,hash(id*1.93+kind*17));push.push(mix('dx'),mix('dz'),mix('reach'));
    }
    faces.push(n,n+1,n+2,n,n+2,n+3);cards.push({n,i,f});
  }
  for(let i=0;i<46;i++)card(1,i,46);
  for(let i=0;i<54;i++)card(2,i,54);
  const foamGeo=new T.BufferGeometry(),foamPos=new T.Float32BufferAttribute(place,3).setUsage(T.DynamicDrawUsage);
  foamGeo.setAttribute('position',foamPos);foamGeo.setAttribute('foam',new T.Float32BufferAttribute(foam,4));
  foamGeo.setAttribute('push',new T.Float32BufferAttribute(push,3));foamGeo.setIndex(faces);
  foamGeo.boundingSphere=new T.Sphere(new T.Vector3(F.x,base,F.z),F.w+3);
  // The sheet composites over the translucent pool, so the foam must follow it.
  // Drawn beneath a crest instead, it turns into dark cutouts on the pale sheet.
  const froth=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.92,depthWrite:false});
  froth.forceSinglePass=true;froth.customProgramCacheKey=()=>'wave-fall-foam-1';
  froth.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{tailClock,fallClock:clock,waterField:field,force});
    shader.vertexShader=`attribute vec4 foam; attribute vec3 push; uniform float fallClock,tailClock,force;
      varying vec4 foamAt; varying vec3 foamLife;
      float chance(float n){return fract(sin(n*91.7+4.1)*4375.85);}
      `+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float seed=foam.w,age=0.,linger=force;
        if(tailClock>=0.)linger*=1.-smoothstep(0.,1.,(tailClock-push.z-(foam.x>1.5?.04:0.))/(foam.x>1.5?.40:.47));
        vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
        if(foam.x>1.5){
          age=fract(fallClock*(seed<.5?.83:1.07)+seed*7.3);
          float size=.20+.42*age,h=4.*age*(1.-age)*(.45+1.05*chance(seed))*linger;
          transformed.xz+=push.xy*age*(.55+1.5*chance(seed+.3));
          transformed+=right*foam.y*size;transformed.y+=h+(foam.z*2.-1.)*size;
        }else if(foam.x>.5){
          age=fract(fallClock*(seed<.5?.71:.93)+seed*5.7);
          transformed.xz+=push.xy*age*.5;
          transformed+=right*foam.y*(.62+.45*chance(seed));
          transformed.y+=-.10+foam.z*(.62+.75*chance(seed+.7))*(.55+.45*linger);
        }
        foamAt=foam;foamLife=vec3(age,linger,seed);`);
    shader.fragmentShader=`uniform sampler2D waterField; uniform float fallClock; varying vec4 foamAt; varying vec3 foamLife;
      `+shader.fragmentShader.replace('#include <map_fragment>',`
        float c=fallClock,seed=foamLife.z,age=foamLife.x,on=foamLife.y,edge=-1.,lit=1.;
        bool lace=foamAt.x<.5;
        vec2 p=foamAt.yz;
        vec4 one=texture2D(waterField,lace?p*vec2(.115,.15)-vec2(c*.01,c*.13):p*vec2(.13,.17)+vec2(seed*3.1,-c*.31));
        vec2 curl=(one.bg-.5)*.16;
        vec4 two=texture2D(waterField,lace?p*vec2(.27,.31)+curl-vec2(-c*.02,c*.23):p*vec2(.31,.29)+vec2(seed*5.3,-c*.47)+curl);
        if(lace){
          // Dense at impact, then stretched bubble walls and loose flecks.
          float near=1.-smoothstep(.1,2.65,p.y+(one.b-.5)*1.5);
          float d=near*1.12+(two.b-.5)*.95+(two.a-.5)*.62*(1.-near*.55)-.40;
          d-=(1.-on)*1.5+(1.-foamAt.w)*.5;
          d-=.6*smoothstep(2.2,2.75,p.y);edge=d-.06;
          lit=smoothstep(.02,.72,d+(two.b-one.b)*.7);
        }else if(foamAt.x<1.5){
          float life=smoothstep(0.,.22,age)*(1.-smoothstep(.55,1.,age));
          float low=max(0.,.42-p.y);
          float d=.92-p.y*1.02-p.x*p.x*.95-low*low*4.6+(two.b-.5)*1.25+(one.b-.5)*.75-(1.-life)*.75-(1.-on)*1.5;
          d-=.9*smoothstep(.7,1.,p.y)+.9*smoothstep(.7,1.,abs(p.x));edge=d-.16;
          lit=smoothstep(-.1,.75,d*.6+p.y*.55+(two.b-one.b)*.8);
        }else{
          vec2 q=vec2(p.x,p.y*2.-1.);
          for(int i=0;i<4;i++){
            float n=seed*37.+float(i)*2.4;
            vec2 at=vec2(sin(n*3.1),cos(n*2.3))*(.35+.13*float(i));
            vec2 e=(q-at)*vec2(1.,.72);
            edge=max(edge,.13-.022*float(i)-length(e));
          }
          edge-=.14*(1.-smoothstep(0.,.08,age)*(1.-smoothstep(.72,1.,age))*smoothstep(0.,.4,on));
        }
        float a=clamp(edge/max(fwidth(edge),.001)+.5,0.,1.);
        if(a<.01)discard;
        diffuseColor.rgb=mix(vec3(.42,.76,.79),vec3(.87,.955,.94),lit);diffuseColor.a*=a;`);
  };
  const spray=new T.Mesh(foamGeo,froth);spray.name='Wave Pool waterfall foam';spray.renderOrder=1;
  const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
  const levels=new Float32Array(stations+1);
  const foamY=foamPos.array,curtainXYZ=curtainPos.array,poolY=pool.array;
  const queries=typeof height.fixed==='function'?Array.from({length:(stations+1)*R},(_,n)=>height.fixed(place[n*3],place[n*3+2])):null;
  // Store invariant terms in double precision, with the original
  // multiplication and addition order; only time and water height vary.
  const profiles=columns.map(({dx,dz},i)=>{
    const g=i*per/steps,a=Math.min(stations-1,g|0),phase=i*.73;
    return {dx,dz,a,f:g-a,tailFactor:1+.09*Math.sin(i*.25),
      rows:Array.from({length:rows},(_,j)=>{const v=j/rows;return {phase:phase+v*10.996,ripple:.76*v*(1-v),drop:1-v*v}})};
  });

  function tick(t,amount,cutAge){
    const staged=cutAge!=null;
    tailClock.value=staged?cutAge:-10;clock.value=t%100;
    curtain.visible=staged?cutAge<1.79:amount>0;
    spray.visible=staged?cutAge<2.16:amount>.25;
    force.value=staged?1:smooth((amount-.25)/.5);
    const shutdown=staged?0:1-amount;
    sheet.opacity=staged?.96:.96*Math.min(1,amount*2);
    if(!curtain.visible&&!spray.visible)return;
    for(let i=0;i<=stations;i++){
      for(let j=0;j<R;j++){
        const n=i*R+j,y=queries?queries[n]():height(place[n*3],place[n*3+2]);
        foamY[n*3+1]=y+.055+(j===1?.10:j===2?.05:0);
        if(j===1)levels[i]=y;
      }
    }
    for(const {n,i,f} of cards){
      const y=levels[i]*(1-f)+levels[i+1]*f;
      for(let k=0;k<4;k++)foamY[(n+k)*3+1]=y;
    }
    foamPos.needsUpdate=true;
    if(!curtain.visible)return;
    // Corrugations travel with the flow. Keep the lip and foot pinned.
    const phase=t*7.98;
    for(let i=0;i<profiles.length;i++){
      const q=profiles[i],{dx,dz,a,f}=q,y=levels[a]+(levels[a+1]-levels[a])*f;
      const tail=Math.min(1,shutdown*q.tailFactor),drop=hgt*tail*tail;
      for(let j=0;j<=rows;j++){
        const n=i*(rows+1)+j,k=3*n;
        poolY[n]=y;if(j===rows)continue;
        const r=q.rows[j],ripple=r.ripple*Math.sin(r.phase-phase);
        curtainXYZ[k+1]=verts[k+1]-drop*r.drop;
        curtainXYZ[k]=verts[k]+dx*ripple;
        curtainXYZ[k+2]=verts[k+2]+dz*ripple;
      }
    }
    curtainPos.needsUpdate=true;pool.needsUpdate=true;
  }
  curtainGeo.computeBoundingSphere();
  return {curtain,spray,tick};
}
