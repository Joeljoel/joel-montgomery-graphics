import * as T from './vendor/three.module.min.js';

// Masonry kit for the ticket village and the walls round the training pools.
// Openings are cut through a wall skin that stands clear of a smaller core, so
// arches, loggias and window reveals have real depth. Nothing here moves the
// collision: a building fills the same bed as before and is hollowed inwards.
// Below head height trim stays within .06 of the bed. The follow boom stops
// .137 off a wall and its near plane needs .057 of that.
const pi=Math.PI;
export const C={
  travertine:0xf1e3c6,bone:0xe2d0ad,shadow:0xb89a78,cream:0xf9dda8,straw:0xf0c987,ochre:0xe6ab58,apricot:0xeeb184,
  rose:0xdc9072,siena:0xc97050,brick:0xb9573f,blush:0xe9b9a0,inside:0xd9a57d,
  clay:0xb8523a,clayDark:0x7f3526,ink:0x14334a,deep:0x185370,mint:0x24b6ac,sea:0x23807c,sage:0x4b7b5e,wine:0x8d3b39,
  glass:0x2b6f86,glassDark:0x1d5068,sky:0x73c4cd,honey:0xf0aa3c,wood:0x7c4530,oak:0xa3633c,leaf:0x3b7a48,light:0x86ab45,
  olive:0x8c9f6c,oliveLight:0xb4bf90,cypress:0x214f37
};
const CLAYS=[0xc25c3e,0xb14c34,0xcd6b47,0xa9452f,0xd17f59,0xba5539];
// How strongly the lime wash or stone grain shows on each paint. Enamel,
// glass, timber and leaves are absent and keep the park's clean finish.
const LIME=new Map([...['cream','straw','ochre','apricot','rose','siena','brick','blush','inside'].map(k=>[C[k],1]),
  ...['travertine','bone','shadow'].map(k=>[C[k],.62]),[C.clay,.8],[C.clayDark,.8],...CLAYS.map(c=>[c,.8])]);
export const limed=(tint,k)=>{LIME.set(tint,k);return tint};
export const chance=(i,j=0)=>{const v=Math.sin(i*127.1+j*311.7+7.3)*43758.5453;return v-Math.floor(v)};

// One 128px grain, built once in memory. Red is broad cloudy wash, green is
// trowel texture and blue is fine pitting. No file and no per-frame work.
let grain;
function washTile(){
  if(grain)return grain;
  const n=128,data=new Uint8Array(n*n*4),fade=t=>t*t*(3-2*t);
  const layer=(x,y,k,seed)=>{
    const u=x*k/n,v=y*k/n,a=Math.floor(u),b=Math.floor(v),s=fade(u-a),t=fade(v-b);
    const at=(i,j)=>chance((i%k)+seed*57,(j%k)*1.7+seed);
    return (at(a,b)*(1-s)+at(a+1,b)*s)*(1-t)+(at(a,b+1)*(1-s)+at(a+1,b+1)*s)*t;
  };
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(x+y*n)*4;
    data[i]=255*(.62*layer(x,y,4,1)+.38*layer(x,y,9,2));
    data[i+1]=255*(.55*layer(x,y,17,3)+.45*layer(x,y,31,4));
    data[i+2]=255*layer(x,y,64,5);data[i+3]=255;
  }
  grain=new T.DataTexture(data,n,n,T.RGBAFormat);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.generateMipmaps=true;
  grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;grain.anisotropy=2;grain.needsUpdate=true;
  return grain;
}
let paint;
function limewash(){
  if(paint)return paint;
  paint=new T.MeshPhongMaterial({vertexColors:true,shininess:38,specular:0x30414c});
  paint.name='Ticket village limewash';paint.userData.masonry=true;
  paint.onBeforeCompile=shader=>{
    shader.uniforms.washGrain={value:washTile()};
    shader.vertexShader='attribute float lime;varying float vLime;varying vec3 vWash;varying vec3 vWashUp;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvLime=lime;vWash=(modelMatrix*vec4(transformed,1.)).xyz;vWashUp=abs(normal);');
    shader.fragmentShader='uniform sampler2D washGrain;varying float vLime;varying vec3 vWash;varying vec3 vWashUp;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
      if(vLime>.02){
        vec2 q=vWashUp.y>.72?vWash.xz:vec2(vWash.x+vWash.z,vWash.y);
        float cloud=texture2D(washGrain,q*.071).r-.5;
        vec2 fine=texture2D(washGrain,q*.29+.31).gb-.5;
        float m=vLime*(cloud*.34+fine.x*.17+fine.y*.07);
        // Sun-bleached patches go paler, sheltered ones keep more pigment.
        diffuseColor.rgb*=1.+m*vec3(.86,1.,1.24);
      }`)
      .replace('#include <specularmap_fragment>','#include <specularmap_fragment>\nspecularStrength*=1.-.82*clamp(vLime,0.,1.);');
  };
  paint.onBeforeCompile[Symbol.for('joelbot.occlusionRigid')]=true;
  paint.customProgramCacheKey=()=>'ticket-village-limewash-1';
  return paint;
}

// Indexed flat faces. shade may be one value or one per corner.
export function mason(parent,name){
  const pos=[],rgb=[],wash=[],indices=[],color=new T.Color();
  function quad(a,b,c,d,tint,shade=1){
    color.setHex(tint);
    const i=pos.length/3,k=LIME.get(tint)??0,row=[a,b,c,d];
    for(let j=0;j<4;j++){
      const s=typeof shade==='number'?shade:shade[j];
      pos.push(...row[j]);rgb.push(color.r*s,color.g*s,color.b*s);wash.push(k);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const panel=(at,u,v,w,h,d,tint,shade=1)=>
    quad(at(u,v,d),at(u+w,v,d),at(u+w,v+h,d),at(u,v+h,d),tint,shade);
  function block(at,u,v,w,h,d,tint,lip=.034){
    const e=Math.min(w*.2,h*.2,lip),ends=[[u,v],[u+w,v],[u+w,v+h],[u,v+h]];
    const outer=ends.map(([s,t])=>at(s,t,0));
    const inner=ends.map(([s,t],i)=>at(s+(i===1||i===2?-e:e),t+(i<2?e:-e),d));
    quad(...inner,tint);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      quad(outer[i],outer[j],inner[j],inner[i],tint,i===0?.68:i===2?1.04:.9);
    }
  }
  function solid(l,r,n,s,lo,hi,c,top=c){
    if(r-l<.001||s-n<.001||hi-lo<.001)return;
    quad([l,lo,s],[r,lo,s],[r,hi,s],[l,hi,s],c);
    quad([r,lo,n],[l,lo,n],[l,hi,n],[r,hi,n],c);
    quad([r,lo,s],[r,lo,n],[r,hi,n],[r,hi,s],c);
    quad([l,lo,n],[l,lo,s],[l,hi,s],[l,hi,n],c);
    quad([l,hi,s],[r,hi,s],[r,hi,n],[l,hi,n],top);
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setAttribute('lime',new T.Float32BufferAttribute(wash,1));
    g.setIndex(indices);g.computeVertexNormals();
    const mesh=new T.Mesh(g,limewash());
    mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
    return mesh;
  }
  return {quad,block,panel,solid,finish};
}

// Local u along the front, positive d out into the street.
export function face(out,x,z,nx=0,nz=1){
  const at=(u,y,d=0)=>[x+u*nz+d*nx,y,z-u*nx+d*nz];
  const rect=(u,y,w,h,d,c,s)=>out.panel(at,u-w/2,y,w,h,d,c,s);
  const lip=(u,y,w,h,d,c)=>out.block(at,u-w/2,y,w,h,d,c,.018);
  function line(u,y,U,Y,w,d,c){
    const k=.5*w/Math.hypot(U-u,Y-y),a=(Y-y)*k,b=(u-U)*k;
    out.quad(at(u+a,y+b,d),at(U+a,Y+b,d),at(U-a,Y-b,d),at(u-a,y-b,d),c);
  }
  function ring(u,y,r,t,d,c,n=20){
    const p=(i,R)=>at(u+R*Math.cos(i*2*pi/n),y+R*Math.sin(i*2*pi/n),d);
    for(let i=0;i<n;i++)out.quad(p(i,r),p(i+1,r),p(i+1,r-t),p(i,r-t),c);
  }
  // Five sides of a stone between two depths. The back is never seen.
  function bar(u0,u1,y0,y1,q0,q1,c,shade=1){
    const p=[at(u0,y0,q0),at(u1,y0,q0),at(u1,y1,q0),at(u0,y1,q0)],q=[at(u0,y0,q1),at(u1,y0,q1),at(u1,y1,q1),at(u0,y1,q1)];
    out.quad(...q,c,shade);
    out.quad(p[0],p[1],q[1],q[0],c,.72*shade);out.quad(p[1],p[2],q[2],q[1],c,.93*shade);
    out.quad(p[2],p[3],q[3],q[2],c,1.03*shade);out.quad(p[3],p[0],q[0],q[3],c,.93*shade);
  }
  // A stone or rafter whose ends butt or whose top is under the eave.
  function slab(u0,u1,y0,y1,q0,q1,c,sides){
    out.quad(at(u0,y0,q1),at(u1,y0,q1),at(u1,y1,q1),at(u0,y1,q1),c);
    out.quad(at(u0,y0,q0),at(u1,y0,q0),at(u1,y0,q1),at(u0,y0,q1),c,.7);
    if(!sides){out.quad(at(u1,y1,q0),at(u0,y1,q0),at(u0,y1,q1),at(u1,y1,q1),c,1.03);return}
    out.quad(at(u1,y0,q0),at(u1,y1,q0),at(u1,y1,q1),at(u1,y0,q1),c,.9);
    out.quad(at(u0,y1,q0),at(u0,y0,q0),at(u0,y0,q1),at(u0,y1,q1),c,.9);
  }
  return {out,at,rect,lip,line,ring,bar,slab,quad:out.quad};
}

export function lathe(out,x,y,z,bands,n=12){
  const p=(i,r,h)=>[x+r*Math.sin(2*pi*i/n),y+h,z+r*Math.cos(2*pi*i/n)];
  for(let j=1;j<bands.length;j++){
    const [r,h]=bands[j-1],[R,H,c]=bands[j];
    for(let i=0;i<n;i++)out.quad(p(i,r,h),p(i+1,r,h),p(i+1,R,H),p(i,R,H),c);
  }
}

// ---------------------------------------------------------------- openings
const WALL=-.1,segs=h=>h.w>1.7?10:6;
const head=(h,i,t=0)=>{
  const a=pi*(1-i/segs(h));
  return [h.x+(h.w/2+t)*Math.cos(a),h.spring+(h.rise?(h.rise+t)*Math.sin(a):0)];
};
// The plaster round a row of holes, and the four returns of every hole.
function skin(f,u0,u1,y0,y1,q,tint,holes){
  const {at,quad}=f,plain=(a,b,lo,hi)=>{if(b-a>.001&&hi-lo>.001)quad(at(a,lo,q),at(b,lo,q),at(b,hi,q),at(a,hi,q),tint)};
  let u=u0;
  for(const h of holes){
    const l=h.x-h.w/2,r=h.x+h.w/2,D=q-h.depth,rv=h.reveal??tint;
    // Columns carry the arches of a loggia, with nothing solid between them.
    plain(u,l,h.open&&u>u0?h.spring:y0,y1);
    if(h.open&&u>u0)quad(at(u,h.spring,D),at(l,h.spring,D),at(l,h.spring,q),at(u,h.spring,q),rv,.7);
    if(!h.open)plain(l,r,y0,h.sill);
    if(h.rise)for(let i=0;i<segs(h);i++){
      const a=head(h,i),b=head(h,i+1);
      quad(at(...a,q),at(...b,q),at(b[0],y1,q),at(a[0],y1,q),tint);
      quad(at(...a,D),at(...b,D),at(...b,q),at(...a,q),rv,[.55,.55,.86,.86]);
    }else{
      plain(l,r,h.spring,y1);
      quad(at(l,h.spring,D),at(r,h.spring,D),at(r,h.spring,q),at(l,h.spring,q),rv,[.55,.55,.8,.8]);
    }
    if(!h.open||u===u0)quad(at(l,h.sill,q),at(l,h.sill,D),at(l,h.spring,D),at(l,h.spring,q),rv,[.95,.66,.6,.9]);
    if(!h.open||h.last)quad(at(r,h.sill,D),at(r,h.sill,q),at(r,h.spring,q),at(r,h.spring,D),rv,[.66,.95,.9,.6]);
    if(!h.open)quad(at(l,h.sill,q),at(r,h.sill,q),at(r,h.sill,D),at(l,h.sill,D),rv,[1,1,.7,.7]);
    u=r;
  }
  plain(u,u1,y0,y1);
}
// The dark, glazed or plastered back of one opening, following its arch.
function backing(f,h,q,tint,shade=1,t=0){
  const {at,quad}=f,l=h.x-h.w/2-t,r=h.x+h.w/2+t,s=Array.isArray(shade)?shade:[shade,shade];
  quad(at(l,h.sill,q),at(r,h.sill,q),at(r,h.spring,q),at(l,h.spring,q),tint,[s[0],s[0],s[1],s[1]]);
  if(h.rise)for(let i=0;i<segs(h);i+=2){
    const a=head(h,i,t),m=head(h,i+1,t),b=head(h,i+2,t);
    quad(at(...b,q),at(...m,q),at(...a,q),at(h.x,h.spring,q),tint,s[1]);
  }
}
// Wedge stones round the head, running down the jambs as a flat architrave.
function surround(f,h,w,q,tint,{key=C.travertine,jamb=true,alternate,back:q0=WALL-.01}={}){
  const {at,quad,bar}=f;
  if(h.rise){
    for(let i=0;i<segs(h);i++){
      const a=head(h,i),b=head(h,i+1),A=head(h,i,w),B=head(h,i+1,w),c=alternate&&i%2?alternate:tint;
      quad(at(...a,q),at(...A,q),at(...B,q),at(...b,q),c,1);
      quad(at(...A,q),at(...A,q0),at(...B,q0),at(...B,q),c,1.02);
      quad(at(...b,q),at(...b,q0),at(...a,q0),at(...a,q),c,.68);
    }
    const y=h.spring+h.rise,k=Math.min(.17,h.w*.08);
    if(key){
      const lo=y-.07,hi=y+w+.1,p=[[h.x-k,lo],[h.x+k,lo],[h.x+k*1.55,hi],[h.x-k*1.55,hi]];
      quad(...p.map(v=>at(...v,q+.035)),key);
      for(let i=0;i<4;i++){const j=(i+1)%4;quad(at(...p[i],q0),at(...p[j],q0),at(...p[j],q+.035),at(...p[i],q+.035),key,i?.9:.66)}
    }
  }else bar(h.x-h.w/2-w,h.x+h.w/2+w,h.spring,h.spring+w*1.15,q0,q+.012,tint);
  if(jamb)for(const s of [-1,1]){
    const u=h.x+s*(h.w/2+w/2);
    bar(u-w/2,u+w/2,h.sill-.02,h.spring,q0,q,tint);
  }
}
// Louvred shutters. Flat to the wall below, ajar on the upper floors.
function shutter(f,h,s,tint,ajar){
  const {at,quad}=f,W=Math.min(.62,h.w*.48),a=ajar?.42:.0,c=Math.cos(a),n=Math.sin(a),q=WALL+.03;
  const u=h.x+s*(h.w/2+.13),top=h.spring+(h.rise?h.rise*.12:0);
  const p=(k,y,d=0)=>at(u+s*(k*W*c-d*n),y,q+k*W*n+d*c+.012);
  const lay=(k0,k1,y0,y1,d,tone,shade=1)=>{const v=[p(k0,y0,d),p(k1,y0,d),p(k1,y1,d),p(k0,y1,d)];if(s<0)v.reverse();quad(...v,tone,shade)};
  lay(0,1,h.sill-.03,top,.04,tint);
  {const v=[p(1,h.sill-.03,.04),p(1,h.sill-.03,-.02),p(1,top,-.02),p(1,top,.04)];if(s<0)v.reverse();quad(...v,tint,.7)}
  quad(p(0,top,.04),p(1,top,.04),p(1,top,-.02),p(0,top,-.02),tint,s<0?.8:1.05);
  const rows=Math.max(3,Math.round((top-h.sill)/.27)),dy=(top-h.sill-.12)/rows;
  for(let i=0;i<rows;i++)if(i!==(rows>>1))lay(.16,.84,h.sill+.03+i*dy,h.sill+.03+(i+.62)*dy,.046,tint,.62);
}
// Divided casements, set back in the reveal. Some rooms have the lamp on.
function casement(f,h,q,frame,warm){
  const {rect,at,quad,line}=f,w=h.w,H=h.spring-h.sill;
  backing(f,h,q,C.ink);
  const pane=warm?0xe9a552:C.glassDark,up=warm?0xffd58a:C.glass;
  for(const s of [-1,1]){
    const u=h.x+s*w*.24;
    quad(at(u-w*.2,h.sill+.07,q+.01),at(u+w*.2,h.sill+.07,q+.01),at(u+w*.2,h.spring-.05,q+.01),at(u-w*.2,h.spring-.05,q+.01),pane,[1,1,1.25,1.25]);
    rect(u,h.sill+H*.6,w*.4,H*.4-.05,q+.014,up);
    if(!warm)line(u-w*.16,h.sill+H*.2,u+w*.15,h.sill+H*.46,w*.07,q+.016,C.sky);
    rect(u,h.sill+H*.58,w*.42,.05,q+.022,frame);
  }
  rect(h.x,h.sill,.07,H,q+.028,frame);
  if(h.rise){
    const R=k=>{const a=pi*(1-k/6);return [h.x+w*.44*Math.cos(a),h.spring+.03+h.rise*.88*Math.sin(a)]};
    for(let i=0;i<6;i+=2)quad(at(...R(i+2),q+.01),at(...R(i+1),q+.01),at(...R(i),q+.01),at(h.x,h.spring+.03,q+.01),up,i===2?1.1:.86);
    rect(h.x,h.spring-.04,w,.08,q+.03,frame);
    rect(h.x,h.spring,.06,h.rise,q+.03,frame);
  }
}
function timberDoor(f,h,q,tint){
  const {rect,bar,ring}=f,H=h.spring-h.sill;
  backing(f,h,q,C.ink);
  for(const s of [-1,1]){
    const u=h.x+s*h.w*.245,w=h.w*.45;
    rect(u,h.sill+.03,w,H-.05,q+.02,tint);
    for(const [y,k] of [[.08,.34],[.47,.44]]){
      rect(u,h.sill+H*y,w*.74,H*k,q+.026,tint,.62);
      bar(u-w*.29,u+w*.29,h.sill+H*y+.07,h.sill+H*(y+k)-.07,q+.03,q+.05,tint);
    }
    ring(h.x+s*.13,h.sill+H*.47,.05,.05,q+.07,C.honey,6);
  }
  if(h.rise){
    backing(f,{...h,sill:h.spring,w:h.w*.9,rise:h.rise*.86},q+.02,C.glass);
    for(const a of [.3,.5,.7])f.line(h.x,h.spring,h.x+h.w*.44*Math.cos(pi*a),h.spring+h.rise*.86*Math.sin(pi*a),.05,q+.03,tint);
    rect(h.x,h.spring-.05,h.w,.11,q+.035,tint);
  }
}
export function lantern(f,u,y,q=WALL){
  f.bar(u-.05,u+.05,y+.6,y+.68,q,.03,C.ink);
  f.bar(u-.11,u+.11,y,y+.42,q+.03,.015,0xfff0ad);
  for(const v of [-.12,.04])f.rect(u+v+.04,y,.028,.42,.022,C.ink);
  f.bar(u-.15,u+.15,y+.42,y+.5,q+.02,.045,C.ink);f.bar(u-.13,u+.13,y-.06,y,q+.02,.04,C.ink);
}
function turned(f,u,y,h,q,w,tint){
  // A squat turned baluster, four-sided so a long rail stays light.
  const {at,quad}=f;
  for(const [a,b,r,R] of [[0,.38,.55,1],[.38,.72,1,.5],[.72,1,.5,.8]])for(let i=0;i<3;i++){
    const p=(k,v,m)=>at(u+w*m*[-1,-.25,.25,1][k],y+h*v,q+w*m*[-.4,.6,.6,-.4][k]);
    quad(p(i,a,r),p(i+1,a,r),p(i+1,b,R),p(i,b,R),tint,[.82,1,.9][i]);
  }
}
export function balustrade(f,u0,u1,y,h,q,tint=C.travertine,gap=.36){
  f.bar(u0,u1,y,y+.12,q-.13,q+.03,tint);f.bar(u0,u1,y+h-.13,y+h,q-.14,q+.05,tint);
  const n=Math.max(1,Math.round((u1-u0)/gap));
  for(let i=0;i<n;i++)turned(f,u0+(i+.5)*(u1-u0)/n,y+.12,h-.25,q-.04,.075,tint);
}
function column(f,u,y0,y1,q,r,tint=C.travertine){
  const [x,,z]=f.at(u,0,q),H=y1-y0;
  f.bar(u-r*1.45,u+r*1.45,y0,y0+.1,q-r*1.45,q+r*1.45,tint);
  lathe(f.out,x,y0,z,[[r*1.35,.1],[r*1.35,.17,tint],[r*1.05,.22,tint],[r*1.04,H*.38,tint],[r*.86,H-.3,tint],
    [r*1.02,H-.28,tint],[r*.9,H-.24,tint],[r*1.4,H-.12,tint]],9);
  f.bar(u-r*1.55,u+r*1.55,y1-.12,y1,q-r*1.55,q+r*1.55,tint);
}
// A wrought balcony on two scrolled stone brackets, above head height only.
function balcony(f,h,out=.46){
  const w=h.w+.7,l=h.x-w/2,r=h.x+w/2,y=h.sill-.16;
  f.bar(l,r,y,y+.13,WALL,out,C.travertine);
  for(const s of [-1,1])for(const [d,k] of [[out-.12,.12],[out-.26,.24]])f.bar(h.x+s*w*.36-.07,h.x+s*w*.36+.07,y-k,y-k+.12,WALL,d,C.bone);
  const top=y+.92,n=Math.round(w/.17);
  for(let i=0;i<=n;i++)f.bar(l+.04+i*(w-.08)/n-.014,l+.04+i*(w-.08)/n+.014,y+.13,top,out-.07,out-.045,C.ink);
  f.bar(l,r,top,top+.05,out-.09,out-.02,C.ink);
  for(const u of [l+.03,r-.03]){
    f.bar(u-.02,u+.02,top,top+.05,WALL,out-.05,C.ink);
    for(const d of [.08,.23])f.bar(u-.014,u+.014,y+.13,top,d-.014,d+.014,C.ink);
  }
}
export function windowBox(f,u,y,w,bloom,q=.24){
  f.bar(u-w/2,u+w/2,y-.3,y,WALL,q,C.clay);f.bar(u-w/2-.03,u+w/2+.03,y-.05,y+.02,WALL,q+.015,C.bone);
  const n=Math.round(w/.17);
  for(let i=0;i<n;i++){
    const x=u+w*((i+.5)/n-.5),h=.17+.13*chance(i,u);
    f.line(x-.07,y,x+.08,y+h,.17,q-.11+.07*(i%2),i%2?C.leaf:C.light);
    if(i%2)f.ring(x+.04,y+h,.075,.075,q-.02,bloom[i%bloom.length],5);
  }
}
// The fabric starts below a glazed fanlight. Set the fittings in the
// reveal, so even the bins on the sill stay behind the street wall.
function stall(f,h,q,tint,stock){
  const {bar,rect,at,quad}=f,l=h.x-h.w/2,r=h.x+h.w/2,y=h.sill;
  backing(f,h,q,C.wood,[1,.62]);
  const pane={...h,w:h.w*.91,rise:h.rise*.91};
  for(let i=0;i<segs(pane);i+=2){
    const arc=j=>at(...head(pane,j),q+.018);
    quad(arc(i+2),arc(i+1),arc(i),at(h.x,h.spring,q+.018),C.glass,[.72,.95,1.08,1.3,.92][i/2]);
    if(i)f.line(h.x,h.spring,...head(pane,i),.042,q+.032,C.bone);
  }
  rect(h.x,h.spring,h.w,.055,q+.045,C.bone);
  bar(l+.02,r-.02,y,y+.09,q,WALL-.02,C.bone);
  stock(f,h,q);
  const m=Math.max(4,Math.round(h.w/.36));
  for(let i=0;i<m;i++){
    const a=l+i*h.w/m,b=a+h.w/m,Y=h.spring+.02,c=i%2?C.travertine:tint;
    quad(at(a,Y-.3,WALL-.05),at(b,Y-.3,WALL-.05),at(b,Y+.05,q+.2),at(a,Y+.05,q+.2),c);
    quad(at(a+.02,Y-.46,WALL-.05),at(b-.02,Y-.46,WALL-.05),at(b,Y-.3,WALL-.05),at(a,Y-.3,WALL-.05),c,.92);
  }
}

// One storey. Kinds: window, tall, arch, door, arcade, loggia, stall, blank.
// pattern repeats over the bays; an opening may also be a full object.
function storey(f,u0,u1,y0,y1,q,b,row){
  const {tone,shutters,trim}=b,n=row.n||0,H=y1-y0,m=row.margin??0,W=(u1-u0-2*m)/Math.max(1,n);
  const pattern=[].concat(row.kind||'blank'),holes=(row.holes||[]).map(h=>({reveal:C.travertine,...h}));
  for(let i=0;i<n;i++){
    const kind=pattern[i%pattern.length];if(kind==='blank')continue;
    const x=u0+m+W*(i+.5),h={x,kind,i,reveal:C.travertine,depth:.3,rise:0};
    if(kind==='loggia'){
      h.w=W-(row.col??.42);h.sill=y0;h.open=true;h.depth=.34;h.reveal=tone;
      h.rise=Math.min(h.w/2,H*.4);h.spring=y1-(row.over??.42)-h.rise;h.last=i===n-1;
    }else if(kind==='arcade'||kind==='stall'){
      h.w=Math.min(W*(row.fill??.66),row.wide??9);h.sill=y0+(row.sill??.0);h.depth=row.depth??.85;
      h.rise=Math.min(h.w/2,H*.42);h.spring=y1-(row.over??.62)-h.rise;h.reveal=row.reveal??C.travertine;
    }else if(kind==='door'||kind==='arch'){
      h.w=Math.min(W*.6,row.wide??(kind==='door'?1.75:1.5));h.sill=y0+(row.sill??(kind==='door'?.02:H*.24));
      h.rise=h.w/2;h.spring=Math.min(y1-.5-h.rise,h.sill+(kind==='door'?2.25:H*.5));h.depth=row.depth??(kind==='door'?.5:.34);
      // A shop door can reach the pavement while its head stays aligned
      // with its neighbours above the raised display sills.
      if(kind==='door'&&row.doorSill!=null)h.sill=y0+row.doorSill;
    }else{
      const tall=kind==='tall';
      h.w=Math.min(W*.44,row.wide??1.12);h.sill=y0+(row.sill??H*(tall?.1:.24));
      h.spring=Math.min(y1-.3,h.sill+(row.tall??H*(tall?.68:.52)));
    }
    holes.push(h);
  }
  skin(f,u0,u1,y0,y1,q,tone,holes);
  if(holes[0]?.open)return gallery(f,holes,y0,y1,q,b,row);
  for(const h of holes){
    const D=q-h.depth,k=chance(h.x*3.1,y0+f.at(0,0,0)[2]);
    if(h.kind==='arcade'){
      // The bowl's own language: deep round heads between flat pilasters.
      if(!row.through){
        backing(f,h,D,row.back??C.inside,[.82,.5]);
        if(row.fit)row.fit(f,h,D);
        else{
          const g={...h,w:h.w*.56,rise:h.w*.28,sill:h.sill+.02,depth:.1};g.spring=Math.max(g.sill+.6,h.spring-.25);
          if(row.sill>.5)casement(f,g,D+.02,C.travertine,k>.72);else timberDoor(f,g,D+.02,shutters);
        }
      }
      surround(f,h,Math.min(.3,(W-h.w)*.32),-.055,C.travertine,{jamb:false,alternate:row.quiet?0:C.bone});
      for(const s of [-1,1]){
        const u=h.x+s*(h.w/2),v=u+s*Math.min(.3,(W-h.w)*.42),a=Math.min(u,v),z=Math.max(u,v);
        f.bar(a,z,h.spring-.17,h.spring,q-.01,-.04,C.travertine);
      }
      if(row.sill>.3&&!row.through)f.bar(h.x-h.w/2-.08,h.x+h.w/2+.08,h.sill-.13,h.sill,D,-.03,C.travertine);
      if(row.rail)balustrade(f,h.x-h.w/2,h.x+h.w/2,h.sill,row.rail,q-.1,C.travertine,.34);
      if(row.grille){
        const top=u=>h.spring+h.rise*Math.sqrt(Math.max(0,1-((u-h.x)/(h.w/2))**2)),bars=Math.round(h.w/.42);
        for(let i=1;i<bars;i++){const u=h.x-h.w/2+i*h.w/bars;f.bar(u-.022,u+.022,h.sill,top(u),q-.32,q-.27,C.ink)}
        for(const y of [h.sill+.5,h.spring-.02])f.bar(h.x-h.w/2,h.x+h.w/2,y,y+.045,q-.33,q-.26,C.ink);
      }
    }else if(h.kind==='stall'){
      stall(f,h,D,row.tint??C.brick,row.stock);
      surround(f,h,.2,-.05,C.travertine,{jamb:true});
    }else if(h.kind==='door'){
      timberDoor(f,h,D,row.tint??shutters);surround(f,h,.24,-.04,C.travertine,{alternate:C.bone});
      f.bar(h.x-h.w/2-.3,h.x+h.w/2+.3,y0-.02,y0+.05,q,.05,C.travertine);
      if(row.lamps)for(const s of [-1,1])lantern(f,h.x+s*(h.w/2+.62),h.spring-.55,q);
    }else{
      // Nothing projects where the resting follow camera can settle.
      const low=row.safe||h.sill<b.floor+4.15;
      casement(f,h,D,C.travertine,k>.8);
      surround(f,h,.13,-.055,trim);
      f.bar(h.x-h.w/2-.22,h.x+h.w/2+.22,h.sill-.13,h.sill,q,low?.05:.12,C.travertine);
      if(row.hood&&!h.rise)f.bar(h.x-h.w/2-.26,h.x+h.w/2+.26,h.spring+.2,h.spring+.32,q,low?.05:.14,C.travertine);
      if(!row.bare&&W>h.w+1.25)for(const s of [-1,1])shutter(f,h,s,shutters,!low&&!!row.ajar&&k>.3);
      if(row.balcony&&[].concat(row.balcony).includes(h.i))balcony(f,h);
      else if(row.flowers&&(h.i+row.flowers)%2===0)windowBox(f,h.x,h.sill-.06,h.w+.36,[0xe2543f,0xf6e6cf,0xf08a5d],low?.045:.24);
    }
  }
}
// A roofed walk behind a row of columns, one room deep in a single run.
function gallery(f,holes,y0,y1,q,b,row){
  const {at,quad}=f,l=holes[0].x-holes[0].w/2,r=holes.at(-1).x+holes.at(-1).w/2,D=q-(row.depth??1.25),front=q-.34;
  const c=y1-.2,tint=row.back??C.inside,parapet=row.rail??.95;
  quad(at(l,y0,D),at(r,y0,D),at(r,c,D),at(l,c,D),tint,[.92,.92,.62,.62]);
  quad(at(l,y0,front),at(r,y0,front),at(r,y0,D),at(l,y0,D),C.bone,[.95,.95,.75,.75]);
  quad(at(l,c,D),at(r,c,D),at(r,c,front),at(l,c,front),C.oak,.55);
  quad(at(l,y0,q),at(l,y0,D),at(l,c,D),at(l,c,q),tint,[.9,.7,.5,.7]);
  quad(at(r,y0,D),at(r,y0,q),at(r,c,q),at(r,c,D),tint,[.7,.9,.7,.5]);
  for(const h of holes){
    if(!row.plain){
      const g={x:h.x,w:Math.min(1.15,h.w*.5),sill:y0+.02,rise:0,depth:.1};g.rise=g.w/2;g.spring=Math.min(h.spring+.1,y0+2.1);
      surround(f,g,.12,D+.05,C.travertine,{back:D});
      (h.i%2===(row.start??0)?timberDoor:casement)(f,g,D+.03,h.i%2===(row.start??0)?b.shutters:C.travertine,true);
    }
    // Ceiling beams give the depth a scale from below.
    f.bar(h.x-.07,h.x+.07,c-.16,c,D,front,C.wood);
    surround(f,h,.16,-.06,C.travertine,{jamb:false,key:row.key===false?0:C.travertine});
    if(row.lamp&&h.i%2===1){const [x,,z]=at(h.x,0,(D+front)/2);
      lathe(f.out,x,c-.75,z,[[.0,0],[.13,.04,C.ink],[.15,.3,0xffedae],[.05,.4,C.ink],[.018,.75,C.ink]],6)}
  }
  const posts=holes.slice(1).map((h,i)=>(h.x-h.w/2+holes[i].x+holes[i].w/2)/2);
  for(const u of posts)column(f,u,y0+(row.solid?parapet:0),holes[0].spring,q-.17,row.r??.15);
  if(row.solid){
    f.bar(l,r,y0-.02,y0+parapet-.12,q-.3,q+.0,b.tone);
    f.bar(l-.05,r+.05,y0+parapet-.12,y0+parapet,q-.36,-.02,C.travertine);
  }else if(parapet){
    const stops=[l,...posts,r];
    for(let i=0;i<stops.length-1;i++)balustrade(f,stops[i]+(i?.2:0),stops[i+1]-(i<stops.length-2?.2:0),y0,parapet,q-.1);
  }
}

// ------------------------------------------------------------------- roofs
// Barrel tiles laid up one slope. a..b is the eave, up points to the ridge.
function slope(out,a,b,up,trimL,trimR,rows,seed,rich){
  const X=b.map((v,i)=>v-a[i]),L=Math.hypot(...X),t=X.map(v=>v/L);
  const N=[t[1]*up[2]-t[2]*up[1],t[2]*up[0]-t[0]*up[2],t[0]*up[1]-t[1]*up[0]],k=Math.hypot(...N)*(N[1]<0?-1:1);
  const p=(u,v,h=0)=>a.map((c,i)=>c+t[i]*u+up[i]*v+N[i]/k*h);
  // Straight pantile bed below, clipped to the hips.
  const l=trimL,r=trimR;
  out.quad(p(0,0),p(L,0),p(L-r,1),p(l,1),C.clayDark);
  const n=Math.max(2,Math.round(L/(rich?.5:.68))),w=L/n;
  for(let i=0;i<n;i++){
    const m=(i+.5)*w,end=Math.min(1,l?m/l:1,r?(L-m)/r:1);
    if(end<.08)continue;
    const R=rich?Math.max(1,Math.ceil(rows*end-.2)):1;
    for(let j=0;j<R;j++){
      const v0=j/R*end,v1=(j+1)/R*end,lift=rich?.045:0,tint=CLAYS[Math.floor(chance(i+seed*13,j+seed)*CLAYS.length)];
      const s=[[-.43,0],[-.22,.105],[.22,.105],[.43,0]];
      for(let e=0;e<3;e++){
        if(!rich&&e===1)continue;
        const [c,h]=s[e],[d,g]=rich?s[e+1]:e?s[3]:[0,.11],C0=rich||!e?c:0,H0=rich||!e?h:.11;
        out.quad(p(m+C0*w,v0,H0+lift),p(m+d*w,v0,g+lift),p(m+d*w*.92,v1,g),p(m+C0*w*.92,v1,H0),tint,[.92,1.1,.8][e]);
      }
      if(rich){
        out.quad(p(m-.43*w,v0,0),p(m+.43*w,v0,0),p(m+.22*w,v0,.15),p(m-.22*w,v0,.15),j?C.clayDark:tint,j?.8:.72);
      }
    }
  }
}
function ridge(out,a,b,seed=0){
  const d=b.map((v,i)=>v-a[i]),L=Math.hypot(...d),n=Math.max(1,Math.round(L/.62)),f=Math.hypot(d[0],d[2])||1,sx=-d[2]/f*.17,sz=d[0]/f*.17;
  for(let i=0;i<n;i++){
    const p=(v,s,h)=>[a[0]+d[0]*v+sx*s,a[1]+d[1]*v+h,a[2]+d[2]*v+sz*s],v=i/n,w=(i+1)/n,c=CLAYS[Math.floor(chance(i,seed+3)*6)];
    for(const [s,h,S,H] of [[1.15,-.05,.6,.13],[.6,.13,-.6,.13],[-.6,.13,-1.15,-.05]])
      out.quad(p(v,s,h+.03),p(w,s,h),p(w,S,H),p(v,S,H+.03),c,s>1?.95:S<-1?.82:1.1);
  }
}
// Hip, gable or lean-to with a deep eave on shaped rafter tails.
export function tiles(out,[l,r,n,s],y,{rise=1.8,over=.52,hip=1,axis,rich='NESW',shed,seed=1,tails=true,tone=C.cream}={}){
  const L=l-over,R=r+over,N=n-over,S=s+over;
  const drop=.0,Y=y-drop,run=axis??((r-l)>=(s-n)?'x':'z');
  const has=k=>rich.includes(k);
  // Boarded soffit and the brackets that hold it.
  out.quad([L,Y-.02,N],[R,Y-.02,N],[R,Y-.02,S],[L,Y-.02,S],C.oak,.72);
  for(const [a,b] of [[[L,Y,S],[R,Y,S]],[[R,Y,S],[R,Y,N]],[[R,Y,N],[L,Y,N]],[[L,Y,N],[L,Y,S]]])
    out.quad([a[0],Y-.05,a[2]],[b[0],Y-.05,b[2]],[b[0],Y+.04,b[2]],[a[0],Y+.04,a[2]],C.wood);
  if(tails)for(const [k,f,len] of [['S',face(out,l,s,0,1),r-l],['N',face(out,r,n,0,-1),r-l],['E',face(out,r,s,1,0),s-n],['W',face(out,l,n,-1,0),s-n]]){
    if(!has(k))continue;
    const m=Math.max(2,Math.round(len/.84));
    for(let i=0;i<m;i++){const u=(i+.5)*len/m;f.slab(u-.065,u+.065,Y-.17,Y-.03,-.1,over-.1,C.wood,true)}
    f.bar(-.05,len+.05,Y-.46,Y-.17,-.12,.08,C.travertine);
  }
  if(shed){
    // The high side sits against a taller neighbour or a terrace.
    const [dx,dz]={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]}[shed];
    const a=shed==='N'?[R,Y,N]:shed==='S'?[L,Y,S]:shed==='E'?[R,Y,S]:[L,Y,N];
    const b=shed==='N'?[L,Y,N]:shed==='S'?[R,Y,S]:shed==='E'?[R,Y,N]:[L,Y,S];
    const span=dx?R-L:S-N,up=[-dx*span,rise,-dz*span];
    slope(out,a,b,up,0,0,Math.ceil(span/1.15),seed,true);
    const q=v=>[v[0]+up[0],v[1]+rise,v[2]+up[2]];
    out.quad(b,q(b),[q(b)[0],Y,q(b)[2]],b,tone,.9);out.quad([q(a)[0],Y,q(a)[2]],q(a),a,a,tone,.9);
    out.quad([q(b)[0],Y,q(b)[2]],q(b),q(a),[q(a)[0],Y,q(a)[2]],tone,.85);
    ridge(out,q(a),q(b),seed);
    return Y+rise;
  }
  const h=Y+rise;
  if(run==='x'){
    const z=(N+S)/2,k=hip*(S-N)/2,d=(S-N)/2,rows=Math.max(2,Math.ceil(d/1.15));
    slope(out,[L,Y,S],[R,Y,S],[0,rise,-d],k,k,rows,seed,has('S'));
    slope(out,[R,Y,N],[L,Y,N],[0,rise,d],k,k,rows,seed+1,has('N'));
    const A=[L+k,h,z],B=[R-k,h,z];
    if(hip){
      slope(out,[R,Y,S],[R,Y,N],[-k,rise,0],d,d,Math.max(2,Math.ceil(k/1.15)),seed+2,has('E'));
      slope(out,[L,Y,N],[L,Y,S],[k,rise,0],d,d,Math.max(2,Math.ceil(k/1.15)),seed+3,has('W'));
      for(const [e,c] of [[[L,Y,S],A],[[L,Y,N],A],[[R,Y,S],B],[[R,Y,N],B]])ridge(out,e,c,seed);
    }else gable(out,l,r,n,s,Y,rise,over,z,tone,'x');
    if(R-L-2*k>.1)ridge(out,A,B,seed+4);
  }else{
    const x=(L+R)/2,k=hip*(R-L)/2,d=(R-L)/2,rows=Math.max(2,Math.ceil(d/1.15));
    slope(out,[R,Y,S],[R,Y,N],[-d,rise,0],k,k,rows,seed,has('E'));
    slope(out,[L,Y,N],[L,Y,S],[d,rise,0],k,k,rows,seed+1,has('W'));
    const A=[x,h,S-k],B=[x,h,N+k];
    if(hip){
      slope(out,[L,Y,S],[R,Y,S],[0,rise,-k],d,d,Math.max(2,Math.ceil(k/1.15)),seed+2,has('S'));
      slope(out,[R,Y,N],[L,Y,N],[0,rise,k],d,d,Math.max(2,Math.ceil(k/1.15)),seed+3,has('N'));
      for(const [e,c] of [[[L,Y,S],A],[[R,Y,S],A],[[L,Y,N],B],[[R,Y,N],B]])ridge(out,e,c,seed);
    }else gable(out,l,r,n,s,Y,rise,over,x,tone,'z');
    if(S-N-2*k>.1)ridge(out,A,B,seed+4);
  }
  return h;
}
function gable(out,l,r,n,s,y,rise,over,mid,tone,axis){
  if(axis==='x'){
    const k=rise*(s-n)/(s-n+2*over),e=rise*over/((s-n)/2+over);
    out.quad([r,y,s],[r,y,n],[r,y+e,n],[r,y+e,s],tone);out.quad([r,y+e,s],[r,y+e,n],[r,y+e+k,mid],[r,y+e+k,mid],tone);
    out.quad([l,y,n],[l,y,s],[l,y+e,s],[l,y+e,n],tone);out.quad([l,y+e,n],[l,y+e,s],[l,y+e+k,mid],[l,y+e+k,mid],tone);
  }else{
    const k=rise*(r-l)/(r-l+2*over),e=rise*over/((r-l)/2+over);
    out.quad([l,y,s],[r,y,s],[r,y+e,s],[l,y+e,s],tone);out.quad([l,y+e,s],[r,y+e,s],[mid,y+e+k,s],[mid,y+e+k,s],tone);
    out.quad([r,y,n],[l,y,n],[l,y+e,n],[r,y+e,n],tone);out.quad([r,y+e,n],[l,y+e,n],[mid,y+e+k,n],[mid,y+e+k,n],tone);
  }
}
export function chimney(out,x,z,y,h,tone=C.rose){
  out.solid(x-.3,x+.3,z-.26,z+.26,y,y+h,tone);
  out.solid(x-.38,x+.38,z-.34,z+.34,y+h,y+h+.12,C.travertine);
  for(const s of [-1,1])out.solid(x+s*.2-.09,x+s*.2+.09,z-.2,z+.2,y+h+.12,y+h+.38,tone);
  const Y=y+h+.38;
  out.quad([x-.42,Y,z+.36],[x+.42,Y,z+.36],[x+.42,Y+.2,z],[x-.42,Y+.2,z],CLAYS[0]);
  out.quad([x+.42,Y,z-.36],[x-.42,Y,z-.36],[x-.42,Y+.2,z],[x+.42,Y+.2,z],CLAYS[1]);
}

// --------------------------------------------------------------- buildings
const SIDES={S:[0,1,'W','E'],N:[0,-1,'E','W'],E:[1,0,'S','N'],W:[-1,0,'N','S']};
/* box [l,r,n,s], low (bottom of the core), top (eave). sides names the fronts:
   {levels:[y0,y1,...], rows:[...], plinth, base}. A side left out is a plain
   party wall on the bed. `open` is a band cut clean through the building. */
export function building(out,spec){
  const {box,low=-8,top,tone,sides,open}=spec;
  const b={shutters:C.sea,trim:C.travertine,...spec},[l,r,n,s]=box,cut={};
  for(const k in sides){
    let d=.12;
    for(const row of sides[k].rows){
      for(const h of row.holes||[])d=Math.max(d,.13+h.depth);
      const kinds=[].concat(row.kind);
      if(row.through||!row.n)continue;
      d=Math.max(d,.13+(kinds.includes('loggia')?row.depth??1.25:kinds.some(v=>v==='arcade'||v==='stall')?row.depth??.85:kinds.includes('door')?row.depth??.5:row.depth??.34));
    }
    cut[k]=d;
  }
  const core=(y0,y1)=>out.solid(l+(cut.W||0),r-(cut.E||0),n+(cut.N||0),s-(cut.S||0),y0,y1,tone);
  if(open){core(low,open[0]);core(open[1],top)}else core(low,top);
  for(const k in sides){
    const side=sides[k],[nx,nz,a,z]=SIDES[k],len=nx?s-n:r-l;
    const f=face(out,k==='E'||k==='N'?r:l,k==='S'||k==='E'?s:n,nx,nz);
    const A=!!sides[a],Z=!!sides[z],e0=p=>A?-p:0,e1=p=>Z?len+p:len;
    const {rows,plinth=C.bone,foot=side.levels[0]-.4}=side,levels=rows.length&&rows.length===side.levels.length?[...side.levels,top-.5]:side.levels,u0=e0(WALL),u1=e1(WALL),y0=levels[0];
    // Close the hollow at a party wall, the foot and the head.
    const D=-cut[k];
    if(!A)f.quad(f.at(0,foot,D),f.at(0,foot,WALL),f.at(0,top,WALL),f.at(0,top,D),tone);
    if(!Z)f.quad(f.at(len,foot,WALL),f.at(len,foot,D),f.at(len,top,D),f.at(len,top,WALL),tone);
    // Tuck the plaster into the neighbour's recess where two fronts meet.
    if(!A)f.rect(-.06,foot,.12,top-foot,WALL-.012,tone);
    if(!Z)f.rect(len+.06,foot,.12,top-foot,WALL-.012,tone);
    f.quad(f.at(u0,top,WALL),f.at(u1,top,WALL),f.at(u1,top,D),f.at(u0,top,D),tone);
    f.rect((u0+u1)/2,foot,u1-u0,y0-foot+.001,WALL,tone);
    rows.forEach((row,i)=>storey(f,u0,u1,levels[i],levels[i+1],WALL,{...b,tone:row.tone??tone,floor:side.floor??y0},row));
    if(levels.at(-1)<top)f.rect((u0+u1)/2,levels.at(-1),u1-u0,top-levels.at(-1),WALL,tone);
    // Battered stone foot, broken by any door or arch that reaches the floor.
    if(plinth){
      const row=rows[0]??{},stops=[],m=row.margin??0,W=(u1-u0-2*m)/Math.max(1,row.n||1),kinds=[].concat(row.kind||'');
      const h=side.kerb??.62;
      for(let i=0;i<row.n;i++){
        const kind=kinds[i%kinds.length],sill=kind==='door'?row.doorSill??row.sill:row.sill;
        if((sill??0)>=h)continue;
        const w=kind==='arcade'||kind==='stall'?Math.min(W*(row.fill??.66),row.wide??9):kind==='door'?Math.min(W*.6,row.wide??1.75)+.48:kind==='loggia'?W+1:0;
        if(w)stops.push([u0+m+W*(i+.5)-w/2,u0+m+W*(i+.5)+w/2]);
      }
      let u=e0(0);
      for(const [p,q] of [...stops,[e1(0),0]]){
        if(p-u>.05){
          f.bar(u,p,foot,y0+h,WALL-.01,0,plinth);
          if(side.dado){f.bar(u,p,y0+h,y0+h+.16,WALL-.01,.02,side.dado);f.bar(u,p,y0+h+.16,y0+h+.21,WALL-.01,.03,C.honey)}
        }
        u=q;
      }
    }
    // Alternating corner stones, meeting the next front at the arris.
    if(b.quoins!==false)for(const [on,end] of [[A,0],[Z,1]])if(on){
      const q=-.045,h=.44;let i=0;
      for(let y=y0+(side.kerb??.62);y<top-.5;y+=h,i++){
        const w=i%2?.34:.56,c=i%2?C.bone:C.travertine;
        if(end)f.slab(len+q-w,len+q,y+.012,Math.min(y+h,top-.46)-.012,WALL-.01,q,c);else f.slab(-q,-q+w,y+.012,Math.min(y+h,top-.46)-.012,WALL-.01,q,c);
      }
    }
    // String courses. The lower ones keep the low projection.
    for(let i=1;i<levels.length-(levels.at(-1)>=top-.3?1:0);i++){
      const y=levels[i],p=y-y0>4.4?.1:.045;
      f.bar(e0(p-.03),e1(p-.03),y-.16,y-.02,WALL-.01,p-.03,C.bone);f.bar(e0(p),e1(p),y-.02,y+.09,WALL-.01,p,C.travertine);
    }
    if(!spec.roof||spec.roof.cornice)for(const [y,h,p,c] of [[.62,.12,.05,C.bone],[.5,.24,.02,C.travertine],[.26,.12,.16,C.bone],[.14,.16,.27,C.travertine]])
      f.bar(e0(p),e1(p),top-y,top-y+h,WALL-.01,p,c);
    side.after?.(f,len);
  }
  if(!spec.roof){
    out.solid(l,r,n,s,top,top+.05,C.bone);
  }else if(!spec.roof.none)return tiles(out,box,top,{tone,seed:Math.round(l*7+n),...spec.roof});
  return top;
}
// Painted skirting that climbs with a flight. u0 is the lower end.
export function rake(f,u0,y0,u1,y1,h=.62,{plinth=C.deep,dado=C.mint}={}){
  const {at,quad}=f,flip=u1<u0;
  const band=(a,b,q,c,s)=>{const v=[at(u0,y0+a,q),at(u1,y1+a,q),at(u1,y1+b,q),at(u0,y0+b,q)];if(flip)v.reverse();quad(...v,c,s)};
  const cap=(b,q,c)=>{const v=[at(u0,y0+b,q),at(u1,y1+b,q),at(u1,y1+b,WALL),at(u0,y0+b,WALL)];if(flip)v.reverse();quad(...v,c,1.05)};
  band(-.6,h,0,plinth);band(h,h+.16,.02,dado);band(h+.16,h+.21,.03,C.honey);cap(h+.21,.03,C.honey);
}
export function clock(f,x,y,r,q=0){
  for(const [R,d,c] of [[r*1.16,.0,C.travertine],[r,.012,C.ink],[r*.93,.02,C.honey],[r*.82,.028,C.travertine]])f.ring(x,y,R,R,q+d,c,28);
  for(let i=0;i<12;i++){
    const a=i*pi/6,X=Math.cos(a)*r,Y=Math.sin(a)*r,k=i%3?.66:.55;
    f.line(x+k*X,y+k*Y,x+.76*X,y+.76*Y,r*.06,q+.034,C.deep);
  }
  f.line(x-.38*r,y+.21*r,x,y,.1*r,q+.04,C.ink);f.line(x,y,x+.33*r,y+.51*r,.075*r,q+.04,C.ink);
  f.ring(x,y,.1*r,.1*r,q+.046,C.brick,10);
}

// ---------------------------------------------------------------- planting
// Tall Italian cypress: a gathered flame of overlapping sprays.
export function cypress(out,x,y,z,h,r,seed=0){
  lathe(out,x,y,z,[[.1,0],[.08,h*.12,C.wood]],6);
  const rows=Math.round(5+h*.9),shape=t=>r*Math.pow(Math.sin(pi*Math.min(1,.17+.83*t)),.8)*(1-.25*t);
  for(let j=0;j<rows;j++){
    const t=j/rows,y0=y+h*(.07+.9*t),R=shape(t),n=8;
    for(let i=0;i<n;i++){
      const a=(i+.5*(j%2)+.3*chance(i,j+seed))*2*pi/n,w=1.15*pi/n,H=h*(.2+.07*chance(j,i+seed)),q=R*(.86+.28*chance(i+seed,j));
      const P=(b,k,v)=>[x+k*Math.cos(b),y0+v,z+k*Math.sin(b)];
      const c=[0x214f37,0x2a5f40,0x33704a,0x1b4431][Math.floor(4*chance(i*3+seed,j))];
      out.quad(P(a+w,q*.8,0),P(a,q,-.05*H),P(a,q*.62,H*.62),P(a+w*.5,q*.18,H),c,[.72,.82,1.08,1.2]);
      out.quad(P(a,q,-.05*H),P(a-w,q*.8,0),P(a-w*.5,q*.18,H),P(a,q*.62,H*.62),c,[.92,.8,1.2,1.12]);
    }
  }
}
// Old olive with a forked trunk and loose silver crown.
export function olive(out,x,y,z,k=1,seed=0){
  const limb=(a,b,r,R)=>{for(let i=0;i<5;i++){const p=(j,q,v)=>[q[0]+v*Math.cos(j*2*pi/5),q[1],q[2]+v*Math.sin(j*2*pi/5)];
    out.quad(p(i+1,a,r),p(i,a,r),p(i,b,R),p(i+1,b,R),i%2?0x8b7359:0x75604b)}};
  const at=(u,v,w)=>[x+u*k,y+v*k,z+w*k];
  limb(at(0,0,0),at(.12,.75,.05),.21*k,.15*k);
  const tips=[[.75,1.55,.2],[-.55,1.65,-.25],[.1,1.9,-.55],[-.1,1.75,.6]];
  for(const t of tips)limb(at(.12,.72,.05),at(...t),.12*k,.06*k);
  for(const [j,t] of [...tips,[.1,2.3,.05]].entries())for(let i=0;i<26;i++){
    const a=2.4*i,v=1-2*(i+.5)/26,s=Math.sqrt(1-v*v),R=(.62+.2*chance(i,j+seed))*k;
    const c=[t[0]*k+x+R*s*Math.cos(a),t[1]*k+y+R*.68*v,t[2]*k+z+R*s*Math.sin(a)],w=.3*k,b=a+1.2+chance(i,seed);
    const p=(u,q)=>[c[0]+u*Math.cos(b)-q*.45*Math.sin(b),c[1]+q*.8+u*.2,c[2]+u*Math.sin(b)+q*.45*Math.cos(b)];
    const tint=[C.olive,C.oliveLight,0x758d5c][i%3],m=.72+.34*(v+1)/2;
    out.quad(p(-w,0),p(0,-w*.5),p(w,0),p(0,w*.5),tint,m);out.quad(p(0,w*.5),p(w,0),p(0,-w*.5),p(-w,0),tint,m*.92);
  }
}
