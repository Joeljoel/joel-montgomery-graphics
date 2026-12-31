import * as T from './vendor/three.module.min.js';
import {sunDirection} from './lighting.js?v=0.1623.0-dev';

// Splash Heights backdrop: a baked cloud panorama on the existing dome and one
// static mesh of far headlands. Nothing here casts, receives or writes depth.
// SplashSky.webp is a stereographic disc, so it has no seam or pole:
// Keep it lossless: chroma compression would leak one channel into another.
// red = cumulus light, green = cumulus cover, blue = high cirrus.
const EDGE=.94;

// Value noise around the full circle, repeating exactly at 360 degrees.
function circle(seed,cells){
  const v=Array.from({length:cells},(_,i)=>{const s=Math.sin((i+1)*127.1+seed*311.7)*43758.5453;return s-Math.floor(s)});
  return a=>{
    const x=(a/(Math.PI*2)%1+1)%1*cells,i=Math.floor(x),t=x-i,s=t*t*(3-2*t);
    return v[i%cells]*(1-s)+v[(i+1)%cells]*s;
  };
}
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};

// True distances in park units. The shader ignores the far plane, so walking
// and climbing slide the ranges against each other by the correct amount.
function headlands(skyBlue,center){
  const xyz=[],rgba=[],index=[],tint=new T.Color(),u=new T.Vector3(),v=new T.Vector3();
  // Ramp between display colours; tones flow along a range instead of tiling.
  const ramp=(...hex)=>{
    const c=hex.map(h=>new T.Color(h).convertLinearToSRGB());
    return x=>{const k=Math.min(.9999,Math.max(0,x))*(c.length-1),i=Math.floor(k);return tint.copy(c[i]).lerp(c[i+1],k-i)};
  };
  const rock=ramp(0xe0804a,0xffb878,0xe88a50,0xffcf98),leaf=ramp(0x256b45,0x469247,0x76b54c),peak=ramp(0x44738a,0x64919f,0x91b0ae),
    shoal=ramp(0x2ba9c9,0x3dbdd0,0xe6cf9a,0x8cbf74,0x62a45a);
  function strip(segments,rows,point,tone,haze){
    const grid=[],first=xyz.length/3;
    for(let j=0;j<=rows;j++)grid.push(Array.from({length:segments},(_,i)=>point(i/segments*Math.PI*2,j)));
    for(let j=0;j<=rows;j++)for(let i=0;i<segments;i++){
      const p=grid[j][i],k=(i+1)%segments;
      u.subVectors(grid[j][k],grid[j][(i+segments-1)%segments]);
      v.subVectors(grid[Math.min(rows,j+1)][i],grid[Math.max(0,j-1)][i]);
      u.cross(v).normalize();if(u.y<0)u.negate();
      const l=Math.max(0,u.dot(sunDirection)),c=tone(i/segments*Math.PI*2,j);
      xyz.push(p.x,p.y,p.z);
      rgba.push(c.r*(.62+.52*l),c.g*(.62+.52*l),c.b*(.74+.38*l),haze(j));
      if(j<rows){const a=first+j*segments+i,b=first+j*segments+k;index.push(a,b,b+segments,a,b+segments,a+segments)}
    }
  }
  const at=(t,r,y)=>new T.Vector3(Math.sin(t)*r,y,-Math.cos(t)*r);
  // Open water to the east and south-west leaves the skyline room to breathe.
  const gap=(t,c,w)=>{let d=Math.abs(t-c*Math.PI/180);d=Math.min(d,Math.PI*2-d)*180/Math.PI;return smooth(w,w+16,d)};
  const open=t=>gap(t,84,13)*gap(t,214,11);

  // Shallows and low islands, dissolving into the existing park haze inside.
  const s1=circle(3,19),s2=circle(4,47),reach=j=>240*Math.pow(11.4,j/14);
  strip(192,14,(t,j)=>at(t,reach(j),-6),(t,j)=>{
    const n=.58*s1(t+j*.21)+.42*s2(t-j*.37);
    return shoal(.24*n+.76*smooth(.56,.80,n));
  },j=>[1,.97,.93,.89,.86,.84,.82,.81,.80,.80,.81,.82,.83,.85,.87][j]);

  // Blue ranges: a few broad summits with spurs that turn toward the sun.
  const m1=circle(11,13),m2=circle(12,47),m3=circle(13,130);
  const fold=t=>Math.abs(m2(t)*2-1);
  const high=t=>-6+open(t)*(28+175*Math.pow(m1(t),1.9)+74*m1(t)*(1-fold(t))+20*m3(t));
  strip(480,5,(t,j)=>{
    const y=high(t),f=[0,.22,.46,.72,1,.9][j],spur=(m3(t+j*.004)*115+fold(t)*130)*[1,.9,.62,.3,0,0][j];
    return at(t,2500+[0,60,130,190,240,340][j]-spur,-6+(y+6)*f);
  },(t,j)=>peak(.2*j*(.5+.5*m2(t))+.25*m3(t)),j=>[.92,.87,.82,.785,.76,.76][j]);

  // Sandstone mesas: long talus, sheer banded face, flat caps and lone buttes.
  const b1=circle(21,29),b2=circle(22,83),b3=circle(23,210);
  const mesa=t=>{const v=b1(t);return -6+open(t)*(6+12*b2(t)+58*smooth(.50,.555,v)+44*smooth(.72,.755,v)+5*b3(t))};
  strip(720,7,(t,j)=>{
    const y=mesa(t),f=[0,.20,.44,.58,.72,.86,1,1][j];
    return at(t,1450+[0,40,78,82,88,92,97,190][j]-[1,.9,.7,.6,.55,.5,.45,0][j]*(34*b2(t)+26*b3(t)),-6+(y+6)*f);
  },(t,j)=>j<2?leaf(.35+.5*b2(t)):j===7?leaf(.6):rock([0,0,.34,.05,.62,.30,.95][j]+.12*(b3(t)-.5)),
  j=>[.90,.82,.70,.56,.54,.53,.51,.55][j]);

  // Nearer jungle headlands. Rounded shoulders and small crown steps only.
  const g1=circle(31,19),g2=circle(32,71),g3=circle(33,250);
  const low=t=>-6+open(t)*(3+44*smooth(.40,.98,g1(t))+8*g2(t)*g1(t)+3.4*g3(t));
  strip(600,4,(t,j)=>{
    const y=low(t),f=[0,.42,.72,.92,1][j];
    return at(t,930+[0,22,44,62,84][j]-(26*g2(t)+15*g3(t+j*.7))*(1-j*.2),-6+(y+6)*f);
  },(t,j)=>leaf(.12+.16*j+.42*g3(t+j*1.3)+.16*g2(t)),j=>[.90,.83,.78,.75,.74][j]);

  // North of the Summit, layer a blue saddle, a sandstone spur and a
  // forested apron. Each section gives x, distance north at sea level, rise.
  function ridge(profile,air,cliff=false){
    let prev;
    const steps=cliff?[0,.29,.54,.82,.88,1]:[0,.32,.76,1];
    for(const [k,[x,z,h]] of profile.entries()){
      const [x0,z0]=profile[k-1]||profile[k],[x1,z1]=profile[k+1]||profile[k];
      const west=(z0-z1)/Math.hypot(x1-x0,z1-z0);
      // Match the shoal haze at the foot and the distant jungle at the tips.
      const shore=1-.18*smooth(150,610,Math.hypot(x,z)),crest=air+(.74-air)*smooth(420,780,z);
      const row=steps.map((f,j)=>{
        if(!h&&j)return xyz.length/3-1; // collapse each end to one vertex
        const i=xyz.length/3;
        const light=j ? .93+.20*west+.16*Math.sin(.32*x+f*2) : 1;
        const face=cliff&&(j===2||j===3);
        const color=!j?shoal(.14):face?rock(j===2 ? .08 : .39):leaf(.1+.78*f);
        const haze=crest+(shore-crest)*(1-f)*(1-f);
        xyz.push(x,-6+h*f,-z-h*f*1.4);
        rgba.push(color.r*light,color.g*light,color.b*light,haze);
        return i;
      });
      if(prev)for(let j=1;j<row.length;j++){
        if(prev[j]!==prev[j-1])index.push(prev[j-1],row[j-1],prev[j]);
        if(row[j]!==row[j-1])index.push(prev[j],row[j-1],row[j]);
      }
      prev=row;
    }
  }
  ridge([[-237,884,0],[-212,810,13],[-185,746,27],[-158,674,35],[-138,612,41],
    [-115,581,43],[-94,566,38],[-79,574,46],[-66,569,52],[-56,574,51],
    [-36,556,40],[-24,559,39],[-6,569,44],[6,576,49],[14,592,48],
    [37,634,36],[56,675,29],[72,734,26],[90,818,12],[112,909,0]],.72);
  ridge([[-109,401,0],[-101,389,17],[-96,378,29],[-89,379,33],
    [-81,391,43],[-74,387,44],[-69,389,43],[-65,397,37],
    [-58,404,35],[-48,418,34],[-40,435,29],[-30,468,23],[-9,494,0]],.60,true);
  ridge([[-89,357,0],[-80,344,10],[-72,334,16],[-64,326,15],
    [-55,318,21],[-50,314,23],[-43,311,21],[-39,333,26],[-35,381,27],
    [-26,427,37],[-16,458,38],[-11,460,35],[-3,445,32],[4,424,34],
    [16,461,27],[26,514,25],[42,568,17],[59,672,0]],.50);

  const geo=new T.BufferGeometry();
  geo.setIndex(index);
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.BufferAttribute(new Uint8Array(rgba.map(v=>Math.round(255*Math.min(1,v)))),4,true));
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{center:{value:center}},side:T.DoubleSide,depthTest:false,depthWrite:false,
    vertexShader:`attribute vec4 color;uniform vec3 center;varying vec3 dir;varying vec4 tint;
    void main(){dir=position+center-cameraPosition;tint=color;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*dir,1.);gl_Position.z=gl_Position.w*.5;}`,
    fragmentShader:`varying vec3 dir;varying vec4 tint;
    void main(){vec3 d=normalize(dir);
      vec3 pale=${skyBlue},air=mix(vec3(.47,.76,.96),pale,smoothstep(.76,1.,tint.a)*.9+.1);
      gl_FragColor=vec4(mix(tint.rgb,air,tint.a),1.);}`
  }));
  mesh.name='Splash Heights far headlands';
  mesh.frustumCulled=false;mesh.renderOrder=-9;mesh.castShadow=mesh.receiveShadow=false;
  return mesh;
}

export function splashSky(scene,renderer,skyBlue,origin){
  const center=new T.Vector3(origin,0,0);
  const uniforms={sunDirection:{value:sunDirection},clouds:{value:null},cloudy:{value:0},drift:{value:new T.Vector2()},center:{value:center}};
  const dome=new T.Mesh(new T.SphereGeometry(180,32,16),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    // Cumulus sits a finite distance away: crossing the park moves it slightly.
    vertexShader:`uniform vec3 center;uniform vec2 drift;varying vec3 dir,low,high;
    vec3 turn(vec3 v,float a){float s=sin(a),c=cos(a);return vec3(c*v.x-s*v.z,v.y,s*v.x+c*v.z);}
    void main(){dir=position;vec3 walk=vec3(cameraPosition.x-center.x,0.,cameraPosition.z-center.z);
      low=turn(position+walk*.055,drift.x);high=turn(position+walk*.012,drift.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 sunDirection;uniform sampler2D clouds;uniform float cloudy;varying vec3 dir,low,high;
    vec2 disc(vec3 v){v=normalize(v);return vec2(.5,.5)+vec2(.5,-.5)*${EDGE}*v.xz/(1.+v.y);}
    void main(){vec3 d=normalize(dir);
      vec3 c=${skyBlue};
      float a=max(0.,dot(d,sunDirection));
      vec3 glow=vec3(.48,.25,.08)*pow(a,34.)+smoothstep(.998,.9985,a);
      if(cloudy>0.&&d.y>-.04){
        vec3 pale=vec3(.76,.95,1.);
        float wisps=texture2D(clouds,disc(high)).b*cloudy;
        vec2 bank=texture2D(clouds,disc(low)).rg;
        c=mix(c,vec3(.93,.98,1.),wisps*.55);
        // Cool undersides, warm crowns, and more air in front of low far banks.
        vec3 body=mix(vec3(.53,.71,.90),vec3(1.,.99,.955),smoothstep(.20,.82,bank.r));
        body=mix(body,pale,.46*(1.-smoothstep(.03,.22,d.y)));
        float cover=smoothstep(.03,.96,bank.g)*cloudy*smoothstep(-.01,.07,d.y);
        c=mix(c,body,cover*.97);glow*=1.-.8*cover;
      }
      gl_FragColor=vec4(c+glow,1.);
    }`
  }));
  dome.name='Splash Heights sky';dome.castShadow=dome.receiveShadow=false;dome.renderOrder=-10;
  const land=headlands(skyBlue,center);
  scene.add(dome,land);
  let ready=null;
  new T.TextureLoader().load(new URL('./assets/SplashSky.webp?v=0.752.0-dev',import.meta.url).href,texture=>{
    texture.colorSpace=T.NoColorSpace;texture.anisotropy=1;
    renderer.initTexture(texture);uniforms.clouds.value=texture;ready=-1;
  },undefined,()=>console.warn('Cloud panorama unavailable; keeping the clear sky'));
  return (camera,time,visible,park)=>{
    dome.position.copy(camera.position);dome.visible=visible;land.visible=visible&&park;
    if(ready===null)return false;
    if(ready<0)ready=time;
    uniforms.cloudy.value=park?smooth(0,1.2,time-ready):0;
    // Bounded sway at cloud speed. The baked light never turns far from the sun.
    uniforms.drift.value.set(.16*Math.sin(time*.0021),.24*Math.sin(time*.0027));
    return true;
  };
}
