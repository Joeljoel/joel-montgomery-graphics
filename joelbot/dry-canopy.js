import {bedMarks} from './bed-marks.js?v=0.173.0-dev';
// Pre-refill finishes only. The river bed and the spillway share the playable
// contours. Switching the colour buffer does not displace any vertices.
import * as T from './vendor/three.module.min.js';
import {box,group,bake,part} from './models.js?v=0.10.0';

export function dryCanopy(live,cn,fall,poolY,rim,pool){
  const {groundAt,channelAt,levels}=cn.geom;
  const details=group(live);
  bedMarks(details,cn);
  const hollows=[...cn.puddles,{x:73,z:-13,r:2.05},{x:84,z:-7,r:1.45},
    {x:204,z:-70,r:2.45},{x:213,z:-54,r:1.95}];
  // Uneven wet margins and a narrow sky reflection around the far lip.
  const corners=[],tones=[],tint=new T.Color();
  function triangle(a,b,c,color){
    corners.push(...a,...b,...c);
    tint.setHex(color);for(let i=0;i<3;i++)tones.push(tint.r,tint.g,tint.b);
  }
  for(const {x,z,r} of hollows){
    const y=groundAt(x,z)+.038;
    const point=(i,k,lift=0)=>{
      const a=i*Math.PI/16,f=k*r*(1+.14*Math.cos(3*a+x)+.07*Math.sin(5*a+z));
      return [x+f*Math.cos(a),y+lift,z+.64*f*Math.sin(a)];
    };
    for(let i=0;i<32;i++){
      const a=point(i,1),b=point(i+1,1),c=point(i,1.21),d=point(i+1,1.21);
      triangle([x,y,z],b,a,0x67adb3);triangle(a,b,d,0x987550);triangle(a,d,c,0x987550);
      if(i>16&&i<29)triangle(a,point(i+1,.91,.012),b,0xb7e0d7);
    }
  }
  const patches=new T.BufferGeometry();
  patches.setAttribute('position',new T.Float32BufferAttribute(corners,3));
  patches.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  patches.computeVertexNormals();
  part(details,patches,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide})).castShadow=false;
  const feet=group(details);
  function footing(x,z){
    const h=groundAt(x,z);
    if(h>levels.water-.24)return;
    box(feet,0xb19873,x,h+.09,z,.76,.49,.76);
    box(feet,0xe6cfa5,x,h+.34,z,.74,.09,.74);
    box(feet,0x514942,x,h+.43,z,.53,.11,.53);
  }
  const waterline={value:-100};
  function shoreline(material){
    // Linear packed red relief, green soil mask and blue leaf litter.
    // Both samples are world anchored. Mip filtering takes out the small
    // strokes at distance, independently of the one-metre terrain grid.
    const soil={value:0},detail=new T.TextureLoader().load(new URL('./assets/CourtLoam.png',import.meta.url).href,()=>soil.value=1);
    detail.wrapS=detail.wrapT=T.RepeatWrapping;
    material.onBeforeCompile=shader=>{
      shader.uniforms.grassKit={value:detail};
      shader.uniforms.grassReady=soil;
      shader.uniforms.courtSurface=waterline;
      const vary='varying vec2 courtUV; varying vec3 submerged; varying float bankHeight;\n';
      shader.vertexShader=vary+'attribute vec3 wetTint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncourtUV=position.xz*.128;submerged=wetTint;bankHeight=position.y;');
      shader.fragmentShader=vary+'uniform sampler2D grassKit;uniform float grassReady;uniform float courtSurface;\n'+shader.fragmentShader.replace('#include <color_fragment>',
        `#include <color_fragment>
        float immersed=1.-smoothstep(courtSurface-.055,courtSurface,bankHeight);
        vec3 turf=texture2D(grassKit,courtUV).rgb;
        float fleck=texture2D(grassKit,mat2(.38,.29,-.29,.38)*courtUV).g;
        vec3 base=diffuseColor.rgb;
        float grass=smoothstep(-.055,.065,base.g-base.r+.085*(turf.g-.5));
        float wear=smoothstep(.62,.87,.64*turf.g+.36*fleck);
        vec3 lawn=mix(base,vec3(.22,.153,.056),wear*.58);
        lawn=mix(lawn,vec3(.51,.315,.057),turf.b*smoothstep(.28,.65,fleck)*.77);
        vec3 ground=mix(base,lawn,grass);
        ground*=1.+(.24+.62*grass)*(turf.r-.5)+.22*(fleck-.5);
        diffuseColor.rgb=mix(base,ground,grassReady*smoothstep(20.35,21.28,bankHeight));
        diffuseColor.rgb=mix(diffuseColor.rgb,submerged*.78,immersed);`)
        .replace('#include <specularmap_fragment>','#include <specularmap_fragment>\nspecularStrength*=1.+immersed*.6;');
    };
  }
  let terrain,wet,dry;
  function prepare(geo){

    terrain=geo;wet=geo.attributes.color;dry=wet.clone();
    const pos=geo.attributes.position,sand=new T.Color(0xeac992),damp=new T.Color(0x926d4e);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i),lane=channelAt(x,z);
      if(!lane||lane===3||y>levels.water+.35)continue;
      const a=Math.sin(x*.52+z*.23),b=Math.cos(z*.73-x*.19);
      let stain=.16+.09*a+.06*b+.05*Math.sin(x*2.7-z*4.1);
      stain+=.33*Math.max(0,1-5*Math.abs(y-levels.water+.32+.11*a));
      for(const q of hollows){
        const dx=x-q.x,dz=(z-q.z)*1.45;
        stain+=.48*Math.max(0,1-(dx*dx+dz*dz)/(4*q.r*q.r));
      }
      tint.copy(sand).lerp(damp,Math.min(1,stain));
      dry.setXYZ(i,tint.r,tint.g,tint.b);
    }
    geo.setAttribute('wetTint',wet);
    geo.setAttribute('color',dry);
  }
  // Trace both returns around the existing spill stations. Restrict the
  // relief under the running sheet, then build up the dry shoulders.
  const verts=[],uv=[],idx=[],rockTint=[],stations=[];
  let length=0;
  for(let i=0;i<=14;i++){
    const [x,z]=rim[i],[a,b]=rim[i+1],l=Math.hypot(a-x,b-z);
    const start=i===0?.64:0,end=i===14?.645:1,n=Math.ceil(l*(end-start)*4);
    const normal=k=>{
      const [u,v]=rim[k],[s,t]=rim[k+1],r=Math.hypot(t-v,s-u);
      return [(v-t)/r,(s-u)/r];
    };
    const axis=k=>{
      if(k>=2&&k<=11){
        const [X,Z]=fall.path[k-2];return [(X-rim[k][0])/1.02,(Z-rim[k][1])/1.02];
      }
      const A=normal(Math.max(0,k-1)),B=normal(Math.min(15,k));
      const d=1+A[0]*B[0]+A[1]*B[1];
      return [(A[0]+B[0])/d,(A[1]+B[1])/d];
    };
    const A=axis(i),B=axis(i+1);
    for(let j=0;j<=n;j++){
      if(i&&j===0)continue;
      const t=start+(end-start)*j/n;
      stations.push([x+(a-x)*t,z+(b-z)*t,A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,length+l*(t-start),i+t]);
    }
    length+=l*(end-start);
  }
  // The north bridge-foot sits on the same bedrock as the spill. Extend in signed
  // station space: old >=0 values, texture sampling and tileEnds stay unchanged.
  // Ease the face into the older planted abutment; do not project into the path.
  const [wx,wz]=rim[0],[ex,ez]=rim[1],northLen=Math.hypot(ex-wx,ez-wz)*.64;
  const north=[],returnLen=9.65,courseLen=northLen+returnLen;
  for(let i=0,n=Math.ceil(courseLen*4);i<n;i++){
    const s=-courseLen+courseLen*i/n,t=s+northLen;
    const u=Math.max(0,-t/returnLen);
    // Follow the radial fan backing west of the lip. Flatten the tangent
    // as it meets the straight pool wall, then bury the ends in the buttress.
    const a=Math.atan2(wz-8,wx)-.222*u*u;
    const r=Math.hypot(wx,wz-8)+.71*u;
    const x=t>=0?wx+(ex-wx)*t/Math.hypot(ex-wx,ez-wz):r*Math.cos(a);
    const z=t>=0?wz:8+r*Math.sin(a);
    const nx=-.82*(1-Math.exp(-8*u)),nz=Math.sqrt(1-nx*nx);
    north.push([x,z,nx,nz,s,.64+s/Math.hypot(ex-wx,ez-wz)]);
  }
  stations.unshift(...north);
  const sat=x=>Math.max(0,Math.min(1,x)),soft=x=>sat(x)**2*(3-2*sat(x));
  const beds=[0,.095,.21,.285,.45,.555,.69,.77,.89,1];
  // Continue this face to the bed. Use the same station normals and a
  // shared row at the toe, with shallow relief inside the existing reveal.
  const submerged=12,rows=(beds.length-1)*6+1+submerged;
  const tileEnds=[];
  function nearestStation(x,z){
    let distance=Infinity,at=0;
    pool.poly.forEach(([a,b],i)=>{
      const r=(a-x)**2+(b-z)**2;
      if(r<distance){distance=r;at=i}
    });
    return at;
  }
  for(const [x,z,nx,nz,s,k] of stations){
    // Seat the bottom two courses against the liner even where the
    // coarse retaining segments cut across the finer curved pool outline.
    let lo=0,hi=2;
    for(let i=0;i<10;i++){
      const h=(lo+hi)*.5;
      if(pool.contains(x+nx*h,z+nz*h))hi=h;else lo=h;
    }
    const center=soft((k-1.92)*.72)*soft((11.1-k)*.72);
    const dry=soft(Math.max(2-k,k-11)*1.4);
    const oldEnd=soft(Math.min(s,length-s)/.7);
    const westFade=soft((s+courseLen)/.84),end=soft(Math.min(s+courseLen,length-s)/.7);
    const northSeat=1-soft((s+.45)/1.18);
    // Keep a short tiled return behind each recessed end cut. Omit the
    // intervening wall quads, leaving the original floor and coping alone.
    if(s>=1&&length-s>=1){
      const i=nearestStation(x+nx*hi,z+nz*hi);
      if(!tileEnds.length)tileEnds.push(i);
      tileEnds[1]=i;
    }
    for(let r=-submerged;r<rows-submerged;r++){
      const n=verts.length/3;
      if(r>-submerged&&n>=rows)idx.push(n-rows-1,n-rows,n,n-rows-1,n,n-1);
      if(r<0){
        const t=-r/submerged,phase=t*3,band=Math.floor(phase),q=phase-band;
        const bed=Math.sin(Math.PI*q)**2*soft(3*Math.abs(Math.sin(.68*s+band*2.5)));
        const depth=(poolY-pool.deepFloor+.15)*t+
          (.12*Math.sin(.75*s+phase)+.087*Math.sin(1.52*s-phase))*Math.sin(Math.PI*t);
        const toe=Math.max(hi+.072,.66);
        // The new high shoulder meets the lane's coping from behind. The low tiled
        // side and original trimmed plunge bay remain under their original surface.
        const oldOffset=.42+oldEnd*(toe-.42+.045*bed);
        const shoulderToe=.42+.13*westFade;
        const shoulderOffset=shoulderToe-(.23+.06*westFade)*soft(t*4);
        const offset=oldOffset+(shoulderOffset-oldOffset)*northSeat;
        verts.push(x+nx*offset,poolY-.08-depth,z+nz*offset);
        uv.push(s/length,(128-384*depth/(fall.top-poolY+.08))/512);
        const shade=(.74+.19*bed+.065*Math.cos(band*7.32+s*.7)+
          .08*Math.sin(Math.floor((s+.35*Math.sin(s*1.7)+band*2)/3.3)*45+band*23))*(1-center*.12)*(1-.16*t);
        rockTint.push(shade,shade,shade);
        continue;
      }
      const j=Math.min(beds.length-2,Math.floor(r/6)),q=r-j*6;
      const f=beds[j]+(beds[j+1]-beds[j])*[0,.09,.22,.66,.87,.96,1][q];
      const roll=.14*Math.sin(.81*s+f*8)+.26*Math.sin(.42*s-f*7)+.095*Math.cos(1.6*s+f*3)+.19*Math.sin(17*f+s*.35);
      const y=poolY-.08+(fall.top-poolY+.08)*f+roll*Math.sin(Math.PI*f);
      const joint=Math.abs(Math.sin(.68*s+3.6*j+.42*Math.sin(s)+f*3));
      const strata=[0,.25,.83,1,.82,.4,0][q]*soft(joint*3);
      const ledge=(.69+.17*Math.sin(s*1.8+j)+.14*Math.cos(.83*s-j))*strata;
      const relief=(.23*(1-center)+.045+.63*dry)*ledge;
      // Upper lip stays behind the spill edge. Recess the bottom into
      // the tiled reveal. Tuck both end cuts back inside the old wall.
      const toe=(hi+.072)*Math.max(0,Math.min(1,(.16-f)*20));
      const shelf=soft((1-f)*6)*soft(f*9);
      const bankShape=(.11+relief)*shelf;
      // Shallower, largely horizontal shelves above the north rail. Increasing
      // articulation as the stone meets the damp spill matches its worn strata.
      const westFace=.55+(.38+.62*soft((s+courseLen-1.2)/7))*bankShape;
      const profile=Math.max(toe,.66+bankShape);
      const offset=.42+end*(profile-.42)*(1-northSeat)
        +northSeat*westFade*(westFace-.42)+northSeat*westFade*.018*soft((f-.06)*14);
      verts.push(x+nx*offset,y,z+nz*offset);
      uv.push(s/length,(128+384*f)/512);
      const shade=(.74+.22*strata+.065*Math.cos(j*7.32+s*.7)+
        .08*Math.sin(Math.floor((s+.35*Math.sin(s*1.7)+j*2)/3.3)*45+j*23))*(1-center*.12);
      rockTint.push(shade,shade,shade);

    }
  }
  // Weathering crosses the ledges. Vertical salts concentrate beneath
  // the spillway, while the bedding follows each undulating course.
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(1024,512);
  let seed=71;
  const grain=Float32Array.from({length:65536},()=>((seed=seed*16807%2147483647)/2147483647)-.5);
  const noise=(x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),a=soft(x-i),b=soft(y-j),k=i+j*256;
    return (1-b)*((1-a)*grain[k&65535]+a*grain[(k+1)&65535])+b*((1-a)*grain[(k+256)&65535]+a*grain[(k+257)&65535]);
  };
  for(let i=0;i<1024;i++)for(let j=0;j<512;j++){
    const f=1-j/384,x=i/32,y=j/32+.13*noise(x*.7,j/85);
    const run=soft((.29-Math.abs(i/1024-.46)+.09*noise(x*.7,y*.5))*5);
    const salt=run*(noise(i*.34,y*.64)*.52+noise(i*.089,y*.21)+noise(x*1.1,y*.16));
    const wet=soft(.92-f)*run+.72*soft((.22-f)*5);
    const light=26*noise(x*.47,y*1.8)+14*noise(x*1.9,y*6)+13*noise(x*.84,y*21)+grain[(i+1021*j)&65535]*15+salt*43;
    const p=4*(i+1024*j),data=pixels.data;
    data[p]=221+light-wet*61;data[p+1]=160+light-wet*39;data[p+2]=110+light-wet*21;data[p+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const face=new T.BufferGeometry();face.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  face.setAttribute('uv',new T.Float32BufferAttribute(uv,2));face.setIndex(idx);face.computeVertexNormals();
  face.setAttribute('color',new T.Float32BufferAttribute(rockTint,3));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.MirroredRepeatWrapping;
  const lining=part(live,face,new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide}));
  lining.name='Wave Pool sandstone reveal';lining.castShadow=false;lining.receiveShadow=true;
  return {tileEnds,footing,prepare,shoreline,finish(){if(feet.children.length)bake(feet).castShadow=false},update(){
    details.visible=cn.fill===0;
    waterline.value=cn.fill>0?cn.river.surface:-100;
  }};
}
