import * as T from './vendor/three.module.min.js';

const {sin,cos,PI}=Math;
const dark=[0x145e42,0x216c42,0x19724b,0x267f46,0x278744];
const lime=[0x38883b,0x489933,0x58a238,0x63ad36,0x79b738];

// Build in bed space. Angles, flower colours and heights belong to the
// original planting stream. All the smaller variations are local to a leaf.
export function waveShrub({a,lush,bloom,heights,yaw,yaw2,skirt=0,close=false}){
  const pos=[],indices=[],paint=[],rough=[],color=new T.Color();
  function vertex(x,y,z,tone,gain,r){
    color.setHex(tone).multiplyScalar(gain);
    pos.push(x,y,z);
    paint.push(Math.min(1,color.r),Math.min(1,color.g),Math.min(1,color.b));
    rough.push(Math.round(255*r));
    return rough.length-1;
  }

  // Each blade has an ascending petiole, folded shoulders and a hooked
  // drip tip. Twist the margins around the tangent as the blade unfurls.
  // The large leaves have a separate tapered rib between the two panels.
  function blade(x,y,z,angle,length,rise,bow,width,tone,phase,rib=false){
    const dx=cos(angle),dz=sin(angle),bend=sin(phase)*width*.72;
    const roll=.54*cos(phase*1.9),bias=sin(phase*2.7);
    const wax=.68+.044*bias;
    const start=vertex(x,y,z,tone,.36,wax+.08);
    const lanes=rib?[-1,-.13,0,.13,1]:[-1,0,1];
    const full=rib&&(y>0||width>.23&&rise>.18);
    const rows=full?[.24,.51,.73,.885]:rib||skirt||y>0||rise>.3?[.31,.59,.85]:[.34,.73];
    let last;
    for(const t of rows){
      const fold=sin(t*PI),curl=roll*(t*1.64-.47)+.17*bias;
      const b=width*fold**.82*(1+(t-.5)*(.57+.54*bias));
      const curve=.15;
      const slope=(rise+4*bow*(1-2*t))/(length*(1+curve*PI*cos(t*PI))),k=1/Math.hypot(slope,1);
      const row=rough.length;
      for(const f of lanes){
        const edge=Math.abs(f)===1;
        const across=f*b*(1+f*.12*bias),offset=across*cos(curl);
        const ridge=(edge?-.36:rib&&f===0?.055:0)*b+across*sin(curl);
        const reach=(t+curve*fold)*length-k*slope*ridge+f*b*.085*sin(phase+t*4);
        const side=offset+bend*fold*t;
        const h=t*rise+4*t*(1-t)*bow+k*ridge;
        const tint=(.49+.60*t)*(edge?.92+.13*f:rib?(f===0?1.89+.27*bias:1.05):1.2);
        vertex(x+dx*reach-dz*side,y+h,z+dz*reach+dx*side,tone,tint,wax+(edge?.05:-.035));
        if(rib&&f===0){
          const i=paint.length-3;
          paint[i]=Math.min(1,paint[i]+.069*t);paint[i+1]=Math.min(1,paint[i+1]+.044*t);
        }
      }
      for(let j=1;j<lanes.length;j++){
        const q=row+j;
        if(last===undefined)indices.push(start,q,q-1);
        else indices.push(last+j-1,last+j,q-1,last+j,q,q-1);
      }
      last=row;
    }
    const tip=vertex(x+dx*length,y+rise,z+dz*length,tone,1.14,wax);
    for(let j=1;j<lanes.length;j++)indices.push(last+j-1,last+j,tip);
  }

  // The broad shoulders overlap in plan. A short, curved rim and a shallow
  // cross-cup make each lobe distinct under the same light as the leaves.
  function petal(x,y,z,angle,lift,tone){
    const dx=cos(angle),dz=sin(angle),length=.427-.128*lift;
    const phase=angle+.7,sweep=.047*sin(phase),curl=.20*cos(1.9*phase);
    const centre=corner(.56,0,0),outline=[corner(0,0,0)];
    for(const [t,span] of [[.36,.71],[.68,1],[.9,.69]])outline.push(corner(t,span,1));
    outline.push(corner(1,0,0));
    for(const [t,span] of [[.9,.69],[.68,1],[.36,.71]])outline.push(corner(t,span,-1));
    for(let i=0;i<outline.length;i++)
      indices.push(centre,outline[i],outline[(i+1)%outline.length]);

    function corner(t,span,lane){
      const width=.213*span,edge=lane*lane;
      const reach=length*t-edge*.018*span;
      const side=lane*width*(1+lane*.08*sin(phase))+sweep*sin(PI*t);
      const cup=edge*width*.23+lane*width*curl;
      const height=t*lift-.248*t*(1-t)+cup;
      const gain=.68+.48*t+edge*.035+lane*.025*sin(phase+t);
      return vertex(x+dx*reach-dz*side,y+height,z+dz*reach+dx*side,tone,gain,.82-.065*t+edge*.044);
    }
  }

  // The long, dark leaves turn down over the stone lip. Shorter light
  // growth behind them fills the gap between this apron and the rosette.
  const solid=[];
  let stemStart;
  if(skirt){
    const drop=1.24+.7*(1/skirt-1);
    for(let j=0;j<24;j++){
      const p=a+j*2.4,w=cos(2.6*p),low=j<14;
      blade(0,.24,0,p,(low?1:.82)+.08*w,low?-drop+.11*sin(4*p):-.36+.21*w,
        low?.34:.68,.34+.05*w,dark[(low?0:1)+j%3],p*3.8);
    }
  }else{
    // Two overlapping fans at the original ellipsoid centres. Spread the
    // low leaves on the old long axis, with the outer tips at soil level.
    function fan(cx,cz,az,rx,rz,h,tones,n){
      for(let j=0;j<n;j++){
        const p=a+2.39996*j+cx*4.1,low=j<n*.56,w=sin(p*3.16);
        const t=p+.17*w,u=rx*cos(t),v=rz*sin(t);
        const dir=az+Math.atan2(v,u),r=Math.hypot(u,v);
        const len=r*((low?1.012:.83)+.068*cos(3.7*p));
        const lift=low?-.08+.16*w:.34+.24*w;
        const bow=(low?.66+.09*cos(2.86*p):.77+.08*sin(7*p))+(close?0:.054);
        blade(cx,-.055,cz,dir,len,h*lift+.055,h*bow,(close?.28+.06*w:.372+.05*w)*Math.sqrt(r),
          tones[(low?0:2)+j%3],p*5.1,close);
      }
    }
    fan(0,0,-yaw,1.55,1.14,lush?1.01:.69,dark,close?30:23);
    if(lush)fan(.83,.25,-yaw2,1.07,.94,1.28,lime,close?19:14);

    // A lower, staggered tier wraps the plant skirt down to the soil.
    if(close)for(let i=0;i<18;i++){
      const t=2.4*i+a+.8,u=1.54*cos(t),v=1.13*sin(t),k=sin(t*5.1);
      blade(0,-.12,0,Math.atan2(v,u)-yaw,Math.hypot(u,v)*(1+.054*k),
        -.065+.13*k,lush?.49:.37,.33+.065*k,dark[i%3],t+.9,i%4===0);
    }

    // Short offshoots between the big arching leaves.
    if(close)for(let i=0;i<9;i++){
      const t=a+i*2.4+.45,k=sin(t*3.21);
      blade(.83*cos(t),-.11,.83*sin(t),t+.44*k,.56+.13*k,.12+.16*k,
        .38+.09*k,.174+.04*k,dark[1+i%4],t*2.1,i%2===0);
    }

    // Keep the high arching fans and their original heights above the beds.
    if(!lush)for(let j=0;j<5;j++)
      blade(0,.23,0,a+1.257*j,1.46,.25,.4225,.32,[0x126947,0x248842,0x53aa35][j%3],a+j,close);
    for(let j=0;j<7;j++)
      blade(0,.34,0,a+j*2.4,j%2?1.65:1.15,.52+.59*(j%3),.4075,lush?.43:.21,
        [0x248842,0x53aa35,0x94c938][j%3],a+2.1*j,close);

    // Five cupped, swept petals and a small yellow throat. Taper each
    // stalk down into the dense lower fan.
    if(bloom)for(let j=0;j<4;j++){
      const u=a+j*1.8,x=.69*cos(u),z=.69*sin(u),y=heights[j];
      for(let i=0;i<5;i++){
        const t=u+i*2*PI/5;
        const lift=.205+.27*sin(t+.78*cos(u))+.045*sin(2*t+j);
        petal(x,y-.065,z,t,lift,bloom);
      }
    }
    stemStart=rough.length;
    if(bloom)for(let j=0;j<4;j++){
      const u=a+j*1.8,x=.69*cos(u),z=.69*sin(u),y=heights[j];
      const stem=rough.length;
      for(const [h,r,tone,f] of [[-.98,.043,0x589029,.72],[.015,.03,0x589029,1],[.125,.108,0xffb21e,1],[.242,.065,0xffe154,1]]){
        for(let k=0;k<5;k++){
          const t=u+2*k*PI/5;
          vertex(x*f+r*cos(t),y+h,z*f+r*sin(t),tone,h>.1?1+.045*cos(t-u):1,.8);
        }
      }
      for(let i=0;i<15;i++){
        const l=stem+i,r=stem+i-i%5+(i+1)%5;
        solid.push(l,l+5,r,r,l+5,r+5);
      }
      for(let i=1;i<4;i++)solid.push(stem+15,stem+16+i,stem+15+i);
    }
  }

  // The host draw is front-sided. Give backs their own normals and a
  // softer, darker underside without any transparency or extra passes.
  const n=rough.length,backs=stemStart??n,geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos.concat(pos.slice(0,3*backs)),3));
  geo.setIndex(indices.concat(indices.map(i=>i+n).reverse(),solid));
  geo.computeVertexNormals();
  geo.userData.shrub={paint,rough};
  return geo;
}

// The static bake expands indices and writes flat per-part colour. Restore
// the leaf gradients in place and reserve zero roughness for untouched props.
export function finishShrubs(mesh,sources){
  const {color}=mesh.geometry.attributes,values=new Uint8Array(color.count);
  let offset=0;
  for(const {geometry:g} of sources){
    const count=g.index?.count??g.attributes.position.count,leaf=g.userData.shrub;
    if(leaf){
      const {paint,rough}=leaf,n=rough.length;
      for(let j=0;j<count;j++){
        const id=g.index.getX(j),i=id%n,k=i*3,back=id>=n,t=back?.83:1;
        color.setXYZ(offset+j,t*paint[k],t*paint[k+1],t*paint[k+2]);
        values[offset+j]=rough[i]+(back?14:0);
      }
    }
    offset+=count;
  }
  mesh.geometry.setAttribute('leafRoughness',new T.BufferAttribute(values,1,true));
  leafFinish(mesh.material);
}

// The cell is also home to stone, wood and rails. Keep their original
// Phong lobe and all existing hooks. Only the leaf faces use dielectric
// Schlick / GGX with correlated Smith visibility (Three r160 direct light).
function leafFinish(m){
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'|wave-leaf-1';
  m.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer);
    shader.vertexShader='attribute float leafRoughness; varying float vLeafR;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvLeafR=leafRoughness;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_phong_pars_fragment>',`
      varying float vLeafR;
      vec3 leafSpecular(vec3 L,vec3 V,vec3 N,vec3 base,float gloss){
        if(vLeafR==0.)return BRDF_BlinnPhong(L,V,N,base,gloss);
        vec3 H=normalize(L+V);
        float nl=saturate(dot(N,L)),nv=saturate(dot(N,V)),nh=saturate(dot(N,H));
        float a2=pow2(pow2(vLeafR));
        float vis=.5/max(nl*sqrt(a2+(1.-a2)*nv*nv)+nv*sqrt(a2+(1.-a2)*nl*nl),EPSILON);
        float D=RECIPROCAL_PI*a2/pow2(1.+(a2-1.)*nh*nh);
        return F_Schlick(vec3(.035),1.,saturate(dot(V,H)))*(vis*D);
      }
      `+T.ShaderChunk.lights_phong_pars_fragment.replace('BRDF_BlinnPhong(', 'leafSpecular('));
  };
  const rigid=Symbol.for('joelbot.occlusionRigid');
  if(prior===T.Material.prototype.onBeforeCompile||prior[rigid])m.onBeforeCompile[rigid]=true;
}
