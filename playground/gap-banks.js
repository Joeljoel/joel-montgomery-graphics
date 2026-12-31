import {losslessTexture} from './lossless-texture.js?v=0.1229.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part} from './models.js?v=0.1626.0-dev';
import {bankWaterline} from './hub-waterline.js?v=0.1626.0-dev';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';

// Both Gap banks with their fallen stone (one draw), and the seabed between them (one draw).
// The ledges are carved INTO the banks: w is metres in front of the collision line, and stays between BACK and
// NOSE, so the visible stone never reaches past the point where the body stops. The seabed is drawn from the
// same d.feed.seabed.topAt that the feet use.
const STEP=.5,NOSE=.12,BACK=-.95;
export const BANK_CUT=1.1; // how far the drawn bank block steps back behind the ledges
const mix=(a,b,t)=>a+(b-a)*t,clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const random=seed=>()=>((seed=seed*16807%2147483647)/2147483647);
const pigments=[0xc48d66,0xbd865f,0xcb956d,0xc08a65,0xc79069,0xb98260];

// s runs so that along × up points into the channel on both sides.
function plans(d){
  const R=48,cz=8,east=33.5,west=-17,a0=Math.asin(east/R),a1=Math.asin(west/R);
  return [
    {name:'far',top:d.bank.h,length:Math.floor((33.5+18.5)/STEP)*STEP,seed:7731,
      at:(s,w)=>[-18.5+s,d.bankEdge+w],ladder:8,x:s=>-18.5+s,ends:[-21,32.4]},
    {name:'hub',top:8,length:Math.floor((a0-a1)*R/STEP)*STEP,seed:52121,
      at:(s,w)=>{const a=a0-s/R;return [Math.sin(a)*(R+w),cz-Math.cos(a)*(R+w)]},ladder:0,x:s=>Math.sin(a0-s/R)*R,ends:[-15.4,32.2]}
  ];
}

// Each ledge sits on the lowest open bed, so the joints step (as on the Splash Sips and Sun Wheel faces).
function layout(cells,top,rand){
  const rocks=[],sky=Array.from({length:cells},(_,i)=>-.75+.22*Math.sin(i*.31+1));
  let last=0;
  for(let guard=0;guard<400;guard++){
    let low=-1;
    for(let i=0;i<cells;i++)if(sky[i]<top-.05&&(low<0||sky[i]<sky[low]))low=i;
    if(low<0)break;
    let a=low,b=low;
    while(a>0&&Math.abs(sky[a-1]-sky[low])<.26)a--;
    while(b<cells-1&&Math.abs(sky[b+1]-sky[low])<.26)b++;
    const open=b-a+1,pick=rand();let l,h;
    if(pick<.42){l=3.6+2.8*rand();h=1.7+.9*rand()}
    else if(pick<.8){l=2.6+2.4*rand();h=1.05+.6*rand()}
    else{l=3+3.4*rand();h=.55+.3*rand()}
    let n=Math.round(l/STEP);
    if(open-n<4)n=Math.min(open,n+4);
    if(n<4)h=clamp(Math.min(a?sky[a-1]:99,b<cells-1?sky[b+1]:99)-sky[low],.42,1.7);
    n=Math.min(n,open);
    const from=rand()<.5?a:b-n+1;
    let base=-9;for(let i=from;i<from+n;i++)base=Math.max(base,sky[i]);
    const crest=base+h>top-.6;if(crest)h=Math.max(.05,top-base);
    let depth=rand();if(Math.abs(depth-last)<.24)depth=depth>.5?depth-.36:depth+.36;last=depth;
    rocks.push({from,n,base,h,depth,crest});
    for(let i=from;i<from+n;i++)sky[i]=base+h;
  }
  return rocks;
}

function ledges(plan,out){
  const {P,C,I}=out,rand=random(plan.seed),cells=plan.length/STEP,tint=new T.Color(),L=plan.length;
  // Seams with the ladders and the neighbouring rock stay on the original line.
  const hold=s=>{const x=plan.x(s);return Math.max(1-smooth((Math.abs(x-plan.ladder)-1.25)/1),1-smooth((x-plan.ends[0])/1.4),smooth((x-plan.ends[1]+1.2)/1.2))};
  // Slow scallops, a worn band above the toe, and a heavier foot and brow.
  const erode=(s,y)=>-.17*(1+Math.sin(.37*s+.22*y+plan.seed))-.09*(1+Math.sin(.83*s-.4*y))
    -.2*Math.exp(-(((y-3.1-.5*Math.sin(.3*s))/1.1)**2))+.2*(1-smooth((y-.3)/1.5))+.16*smooth((y-plan.top+1.5)/1.2);
  const drift=(s,y)=>(.17*Math.sin(.41*s+.3*y+.6)+.09*Math.sin(1.02*s-.45*y+2))*smooth(y/1.5)*smooth((plan.top-y)/2);
  for(const r of layout(cells,plan.top,rand)){
    const s0=r.from*STEP-(r.from?.22:0),s1=(r.from+r.n)*STEP+(r.from+r.n<cells?.22:0);
    const s=(s0+s1)/2,l=s1-s0,y=r.base-.12,h=r.h+(r.crest?.12:.27);
    const ends=[-1,-.95,-.8],n=Math.max(2,Math.round(l*.8/.72));
    const us=[...ends,...Array.from({length:n-1},(_,i)=>-.8+1.6*(i+1)/n),...ends.map(u=>-u).reverse()];
    const rows=[[0,0,.5],[.07,.66,.6],[.2,.94,.82],[.45,1,.96],[.7,.97,1.03],[.88,.82,1.08],[.965,.52,1.1],[1,r.crest?.3:0,1.08]];
    // The brow laps unevenly onto the paving, so the lip is worn rock and not a ruled line.
    if(r.crest)rows.push([1,-1,1.06],[1,-2,.8]);
    const first=P.length/3,m=us.length,phase=rand()*6.28,tilt=r.crest?0:(rand()-.5)*.08;
    const taper=!r.crest&&rand()<.6?(.12+.26*rand())*(rand()<.5?-1:1):0,skew=(rand()-.5)*.4;
    tint.setHex(pigments[Math.floor(rand()*pigments.length)]).multiplyScalar(.94+.12*rand());
    for(const [v,f,light] of rows)for(const u of us){
      const end=(1-Math.abs(u)**6)**(1/2.6),tall=h*(1-Math.abs(taper)*smooth((u*Math.sign(taper)-.05)/.95));
      const along=clamp(s+u*l/2+skew*(v-.5)*Math.min(1,h/1.5),0,L);
      let Y=y+v*tall+tilt*u*l/2;Y=Math.min(plan.top-.012,Y+drift(along,Y));
      const swell=.1*Math.sin(2.6*u+phase)+.06*Math.sin(4.7*u+3*v+phase);
      const face=clamp(-.2+.34*(r.depth-.4)+swell+erode(along,Y),-.78,NOSE);
      const lap=.24+.42*r.depth+.12*Math.sin(3.1*u+phase);
      if(f<0)Y=plan.top+(f===-1?.034:-.12);
      let w=f<0?-lap*mix(.55,1,end)-(f===-1?0:.07):mix(BACK+.06,face,f*(r.crest?mix(1,end,.6):end));
      const keep=hold(along);if(f>=0&&keep)w=mix(w,Math.max(w,-.14*(1-f*end)-.02),keep);
      const [x,z]=plan.at(along,Math.min(w,NOSE));
      P.push(x,Y,z);
      const shade=light*mix(.7,1,smooth((1-Math.abs(u))/.14))*mix(.74,1,smooth((Y+.1)/1.5))*mix(.93,1,smooth((Y-2.6)/.6));
      C.push(tint.r*shade,tint.g*shade,tint.b*shade);
    }
    for(let j=1;j<rows.length;j++)for(let i=1;i<m;i++){
      const D=first+j*m+i,c=D-1,b=D-m,a=b-1;I.push(a,b,D,a,D,c);
    }
  }
  // Dark back of the joints. Closes the bank behind every ledge.
  const back=P.length/3,rise=[-.75,2,5,plan.top-.02];tint.setHex(0x8a5f42).multiplyScalar(.5);
  for(let i=0;i<=cells;i++)rise.forEach((y,j)=>{
    const s=i*STEP,[x,z]=plan.at(s,mix(BACK,-.17,hold(s)));
    P.push(x,y,z);C.push(tint.r,tint.g,tint.b);
    if(i&&j){const D=back+i*4+j,c=D-4,b=D-1,a=c-1;I.push(a,b,D,a,D,c)}
  });
}

// Hub/west corner: the ledges end at x -15.5 and the fitted west wall starts at x -15.9. One narrow course of
// stones turns through that slot, so the beds run round the corner. Every point stays behind a line where the body
// already stops: x -15.84 on the wall side, or NOSE in front of the Hub arc.
function corner(out){
  const {P,C,I}=out,rand=random(6133),tint=new T.Color(),wall=-15.85;
  const arc=(x,w)=>8-Math.sqrt((48+w)**2-x*x);
  // [height, Hub end x, wall end z]: uneven laps, so neither side ends on a ruled vertical.
  const beds=[[.95,-15.02,-38.3],[.62,-15.3,-37.95],[1.3,-14.86,-38.12],[.72,-15.2,-38.5],[1.12,-15.34,-37.9],[.56,-14.95,-38.35],[1.25,-15.24,-38.05],[.8,-15.05,-38.4],[.8,-15.2,-38.1]];
  const rows=[[0,.5,.62],[.08,.84,.78],[.3,1,.93],[.7,1,1.02],[.92,.88,1.05],[1,.5,1]];
  let y=-.35;
  for(const [h,left,right] of beds){
    const first=P.length/3,inset=.05*rand(),phase=rand()*6.28,tilt=(rand()-.5)*.09;
    tint.setHex(pigments[Math.floor(rand()*pigments.length)]).multiplyScalar(.94+.12*rand());
    const plan=[];
    for(const t of [0,.08,.35,.75,.98])plan.push([mix(left,wall,t),0,t]);
    for(const t of [.06,.22,.5,.76,.93,1])plan.push([0,mix(arc(wall,.1),right,t),t]);
    const m=plan.length;
    for(const [v,f,light] of rows)plan.forEach(([px,pz,t],i)=>{
      const hub=i<5,edge=hub?1-t:t,end=(1-edge**5)**.5,k=f*end;
      let x,z;
      if(hub){x=px;z=arc(x,mix(-.3,.09-inset*.4*edge,k))}
      else{x=mix(-16.35,wall-inset*edge-.02*(1+Math.sin(4*t+phase))*edge,k);z=pz}
      const Y=Math.min(7.88,y+v*(h+.05)+tilt*(i/(m-1)-.5)+.03*Math.sin(i*.8+phase)*v);
      P.push(x,Y,z);
      const shade=light*mix(.72,1,smooth((1-edge)/.16))*mix(.86,1,smooth(edge/.5))*mix(.74,1,smooth((Y+.1)/1.5))*mix(.93,1,smooth((Y-2.6)/.6));
      C.push(tint.r*shade,tint.g*shade,tint.b*shade);
    });
    for(let j=1;j<rows.length;j++)for(let i=1;i<m;i++){
      const D=first+j*m+i,c=D-1,b=D-m,a=b-1;I.push(a,b,D,a,D,c);
    }
    y+=h;
  }
}

function seabed(d,out){
  const {P,C,I}=out,top=d.feed.seabed.height,NX=66,NZ=30,first=P.length/3;
  const sand=new T.Color(0xc2a077),silt=new T.Color(0x8d7a5c),rock=new T.Color(0xa87a58),c=new T.Color();
  for(let i=0;i<=NX;i++){
    const x=mix(-20.4,33.6,i/NX),z0=d.bankEdge-1,z1=8-Math.sqrt(47*47-x*x);
    for(let j=0;j<=NZ;j++){
      // Rows gather at the two toes, where the bed bends.
      const t=j/NZ,z=mix(z0,z1,t-.11*Math.sin(2*Math.PI*t)),y=top(x,z);
      P.push(x,y,z);
      const worn=.5+.28*Math.sin(.33*x+.9*Math.sin(.21*z))+.22*Math.sin(.47*z-.26*x+1.3);
      c.copy(silt).lerp(sand,clamp(.25+worn*.55+y*.8)).lerp(rock,.65*smooth((y-.16)/.24));
      C.push(c.r,c.g,c.b);
      if(i&&j){const D=first+i*(NZ+1)+j,a=D-NZ-2,b=D-NZ-1,e=D-1;I.push(a,b,D,a,D,e)}
    }
  }
}

// Fallen pieces: low, half buried, gathered at the toes. Pebbles stay ankle-high.
function talus(d,sides,out){
  const {P,C,I}=out,rand=random(90317),top=d.feed.seabed.height,tint=new T.Color();
  const form=new T.IcosahedronGeometry(1,1),raw=form.attributes.position,ids=[],points=[],seen=new Map();
  for(let i=0;i<raw.count;i++){
    const p=[raw.getX(i),raw.getY(i),raw.getZ(i)],key=p.map(v=>v.toFixed(3)).join();
    if(!seen.has(key)){seen.set(key,points.length);points.push(p)}
    ids.push(seen.get(key));
  }
  form.dispose();
  const stone=(x,z,r,h)=>{
    const first=P.length/3,a=rand()*6.28,q=rand()*6.28,long=.72+.5*rand(),y=top(x,z)-h*.28;
    tint.setHex(pigments[Math.floor(rand()*pigments.length)]).multiplyScalar(.82+.16*rand());
    for(const [u,v,w] of points){
      const k=1+.13*Math.sin(3*u+q)+.11*Math.sin(4*w-q+2*v),X=u*k*r,Z=w*k*r*long;
      P.push(x+X*Math.cos(a)-Z*Math.sin(a),y+v*k*h*.86,z+X*Math.sin(a)+Z*Math.cos(a));
      const shade=mix(.62,1.04,smooth((v+.35)/1.1));C.push(tint.r*shade,tint.g*shade,tint.b*shade);
    }
    for(const i of ids)I.push(first+i);
  };
  for(const plan of sides){
    for(let s=3;s<plan.length-2;s+=2.4+4.2*rand()){
      if(Math.abs(plan.x(s)-plan.ladder)<3)continue;
      const r=.34+.36*rand();
      stone(...plan.at(s,.1+.24*rand()),r,r*.78);
      for(let k=Math.floor(3*rand());k>0;k--)stone(...plan.at(s+(rand()-.5)*2.4,.5+1.3*rand()),.1+.14*rand(),.07+.06*rand());
    }
  }
  for(let i=0;i<44;i++){
    const x=-15+46*rand(),z=mix(d.bankEdge+3,5-Math.sqrt(48*48-x*x),rand());
    if(Math.hypot(x,z+40)>4)stone(x,z,.09+.13*rand(),.05+.04*rand());
  }
}

// World-space silt from the basin half of the Gap atlas, at two scales, with faint sand ripples.
function siltMaterial(){
  const m=new T.MeshLambertMaterial({vertexColors:true}),ready={value:0};
  const atlas=losslessTexture('./assets/GapSandstone.webp?v=0.1229.0-dev','./assets/GapSandstone.png?v=0.468.0-dev',()=>{ready.value=1});
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  m.onBeforeCompile=shader=>{
    shader.uniforms.siltAtlas={value:atlas};shader.uniforms.siltReady=ready;
    shader.vertexShader='varying vec2 vSilt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSilt=position.xz;');
    shader.fragmentShader=`uniform sampler2D siltAtlas;uniform float siltReady;varying vec2 vSilt;
      float siltAt(vec2 q){
        q=abs(fract(q*.5)*2.-1.);
        return dot(texture2D(siltAtlas,(vec2(3.5)+q*505.)/vec2(1024.,512.)).rgb,vec3(1.25));
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(siltReady>.5){
        vec2 q=mat2(.86,-.51,.51,.86)*vSilt;
        float broad=siltAt(q*.071+.3),fine=siltAt(q.yx*.29);
        float fade=1.-smoothstep(.25,1.1,fwidth(q.y)*4.6);
        float ripple=sin(q.y*4.6+1.5*sin(q.x*.55)+broad*5.)*smoothstep(.75,1.15,broad)*fade;
        diffuseColor.rgb*=clamp(.42+.36*broad+.24*fine+.055*ripple,.55,1.3);
      }
    `);
  };
  m.customProgramCacheKey=()=>'gap-seabed-1';
  return m;
}

function mesh(root,out,material,name){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(out.P,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(out.C,3));
  geo.setIndex(out.I);geo.computeVertexNormals();
  const m=part(root,geo,material);m.name=name;m.castShadow=false;m.receiveShadow=true;return m;
}

export function gapBanks(parent,d){
  const bed={P:[],C:[],I:[]},out={P:[],C:[],I:[]},sides=plans(d);
  for(const side of sides)ledges(side,out);
  // Plug behind the Hub corner, where the ledges pass under the west wall's edge. No sky shows through the joint.
  {
    const n=out.P.length/3,c=new T.Color(0x8a5f42).multiplyScalar(.5);
    for(const [x,y,z] of [[-15.1,-.75,-37.25],[-18.9,-.75,-37.95],[-15.1,7.9,-37.25],[-18.9,7.9,-37.95]]){out.P.push(x,y,z);out.C.push(c.r,c.g,c.b)}
    out.I.push(n,n+1,n+3,n,n+3,n+2);
  }
  const seam=[out.P.length/3,out.I.length];corner(out);seam.push(out.P.length/3,out.I.length);
  talus(d,sides,out);seabed(d,bed);
  const root=group(parent);root.name='Gap · eroded banks and seabed';
  mesh(root,bed,siltMaterial(),'Gap seabed · sand and silt');
  const m=mesh(root,out,new T.MeshStandardMaterial({vertexColors:true,roughness:.92}),'Gap banks · fitted ledges');
  m.userData.hubCorner=seam; // [first vertex, first index, end vertex, end index]
  return bankWaterline(stoneSkin(m,ROCK.natural,'Gap banks · fitted ledges',undefined,.24,true),d.water);
}
