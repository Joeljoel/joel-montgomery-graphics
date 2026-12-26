import {staticSpatialBatchSliced} from './spatial-batch.js?v=0.1199.0-dev';
import {courtTide,COURT_LEVEL,COURT_REACH} from './canopy-water.js?v=0.1129.0-dev';
import {bedMarks} from './bed-marks.js?v=0.173.0-dev';
// Pre-refill finishes only. The river bed and the spillway share the playable
// contours. Switching the colour buffer does not displace any vertices.
import * as T from './vendor/three.module.min.js';
import {box,group,bake,part} from './models.js?v=0.10.0';

export function* dryCanopy(live,cn,fall,poolY,rim,pool){
  const {groundAt,channelAt,levels}=cn.geom;
  const details=group(live);
  yield;bedMarks(details,cn);
  const hollows=[...cn.puddles,{x:73,z:-13,r:2.05},{x:84,z:-7,r:1.45},
    {x:204,z:-70,r:2.45},{x:213,z:-54,r:1.95}];
  // Uneven wet margins and a narrow sky reflection around the far lip.
  const corners=[],tones=[],tint=new T.Color();
  function triangle(a,b,c,color){
    corners.push(...a,...b,...c);
    tint.setHex(color);for(let i=0;i<3;i++)tones.push(tint.r,tint.g,tint.b);
  }
  for(const {x,z,r} of hollows){
    yield;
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
  yield;const patches=new T.BufferGeometry();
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
  // Shared with the river: where the refill has reached, and its local height.
  const tide=courtTide();
  // The first water covers the dry finishes as it reaches them. They break up
  // under the foam instead of vanishing along the whole river at once.
  function washAway(material){
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,tide.uniforms);
      shader.vertexShader='varying vec2 courtSpot;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncourtSpot=position.xz;');
      shader.fragmentShader='varying vec2 courtSpot;\n'+COURT_LEVEL+COURT_REACH+shader.fragmentShader.replace('#include <color_fragment>',
        `#include <color_fragment>
        if(surge>0.){
          vec3 b=courtBehind(courtSpot);
          float speck=fract(sin(dot(floor(courtSpot*24.),vec2(12.9898,78.233)))*43758.5453);
          if(max(b.x,max(b.y,b.z))>.8+2.6*speck)discard;
        }`);
    };
  }
  function shoreline(material){
    // Linear packed red relief, green soil mask and blue leaf litter.
    // Both samples are world anchored. Mip filtering takes out the small
    // strokes at distance, independently of the one-metre terrain grid.
    const soil={value:0},detail=new T.TextureLoader().load(new URL('./assets/CourtLoam.png',import.meta.url).href,()=>soil.value=1);
    detail.wrapS=detail.wrapT=T.RepeatWrapping;
    material.onBeforeCompile=shader=>{
      shader.uniforms.grassKit={value:detail};
      shader.uniforms.grassReady=soil;
      shader.uniforms.courtSurface=waterline;Object.assign(shader.uniforms,tide.uniforms);
      const vary='varying vec2 courtUV; varying vec3 submerged; varying float bankHeight;\n';
      shader.vertexShader=vary+'attribute vec3 wetTint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncourtUV=position.xz*.128;submerged=wetTint;bankHeight=position.y;');
      shader.fragmentShader=vary+'uniform sampler2D grassKit;uniform float grassReady;uniform float courtSurface;\n'+COURT_LEVEL+COURT_REACH+shader.fragmentShader.replace('#include <color_fragment>',
        `#include <color_fragment>
        float shore=courtSurface;
        if(surge>0.){vec2 spot=courtUV/.128;shore=courtLevel(courtBehind(spot),spot);}
        float immersed=1.-smoothstep(shore-.055,shore,bankHeight);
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
  function prepare(geo){
    const wet=geo.attributes.color,dry=wet.clone();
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
  yield;const verts=[],uv=[],idx=[],rockTint=[],stations=[];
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
  yield;const [wx,wz]=rim[0],[ex,ez]=rim[1],northLen=Math.hypot(ex-wx,ez-wz)*.64;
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
  yield;stations.unshift(...north);
  const sat=x=>Math.max(0,Math.min(1,x)),soft=x=>sat(x)**2*(3-2*sat(x));
  const beds=[0,.095,.21,.285,.45,.555,.69,.77,.89,1];
  // Stagger the joints in the four beds beside the north walk.
  const walkJoints=[[-2.6,-.54],[-3.7,-1.3],[-2.1,.08],[-3.2,-.82]];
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
  // North half of the spill face only: broken, pinching courses cut back INTO the
  // wall between the dry shoulder and the plain wet stone. Same rows, stations,
  // atlas and draw. Offsets never pass the face's original outermost ledge.
  const chip=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v)};
  const wander=(v,id)=>{const i=Math.floor(v),a=chip(i+id*37.3);return a+(chip(i+1+id*37.3)-a)*soft(v-i)};
  // One course: blocks of unequal length, set at their own depth, with leaning joints.
  function course(j,s,f){
    const w=2.5+2.3*chip(j+4.2),c=(s+9*chip(j+1.3)+(chip(j+8.1)-.5)*13*f+.5*Math.sin(s*.9+j))/w;
    const i=Math.floor(c),t=c-i,side=t<.5?-1:1,d=Math.min(t,1-t)*w;
    const own=chip(i*3.1+j*17.7),next=chip((i+side)*3.1+j*17.7);
    const cut=chip((side<0?i:i+1)*5.3+j*11.9)>.3?Math.exp(-((d/.3)**2)):0;
    return {set:own+(next-own)*.5*(1-soft(d/.5)),cut};
  }
  const parting=(j,s)=>j<=0||j>=beds.length-1?1:.12+.88*soft((wander(s/3.1,j+20)-.27)*3.2);
  const drift=(j,s)=>j<=0||j>=beds.length-1?0:.44*(wander(s/2.7,j+50)-.5);
  let stationNo=0;
  for(const [x,z,nx,nz,s,k] of stations){
    if((stationNo++&7)===0)yield;
    // The south shoulder picks the same courses up again and eases them into the
    // ledged return by the Filter Works. Only the middle of the spill stays plain.
    const carve=Math.max(soft((k-1.9)/.75)*soft((8.2-k)/1.9),soft((k-8.1)/1.5)*soft((12-k)/.9));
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
      let offset=.42+end*(profile-.42)*(1-northSeat)
        +northSeat*westFade*(westFace-.42)+northSeat*westFade*.018*soft((f-.06)*14);
      // Leave the waterline toe and the lip rows exactly as they were.
      const cut=carve*soft((f-.1)/.09)*soft((.985-f)/.08);
      if(cut>0){
        const t=[0,.09,.22,.66,.87,.96,1][q],open=parting(q<3?j:j+1,s);
        const body=1-(1-[0,.3,.86,1,.88,.42,0][q])*open;
        const a=course(j,s,f),b=course(Math.max(0,Math.min(beds.length-2,q<3?j-1:j+1)),s,f);
        const share=[.5,.2,0,0,.08,.3,.5][q],set=a.set+(b.set-a.set)*share,joint=a.cut+(b.cut-a.cut)*share;
        const front=.76+.76*(.23*(1-center)+.045+.63*dry),back=.25;
        const depth=(.3+.7*set)*(.22+.78*body)*(1-.62*joint);
        offset+=cut*(back+(front-back)*depth-offset);
        const lift=cut*(drift(j,s)*(1-t)+drift(j+1,s)*t);
        verts.push(x+nx*offset,y+lift,z+nz*offset);
        // Slip the mineral runs a little from course to course, inside the partings.
        const slip=(chip(j+70)-.5)*(1-share)+(chip((q<3?j-1:j+1)+70)-.5)*share;
        uv.push(s/length+cut*(.075*slip+.012*Math.sin(s*.8+f*9)),(128+384*f)/512);
        const old=(.74+.22*strata+.065*Math.cos(j*7.32+s*.7)+
          .08*Math.sin(Math.floor((s+.35*Math.sin(s*1.7)+j*2)/3.3)*45+j*23))*(1-center*.12);
        const tone=(.55+.45*body)*(1-.3*joint)*(.9+.2*set);
        const shade=old+(tone-old)*cut;
        rockTint.push(shade,shade,shade);
        continue;
      }
      let px=x+nx*offset,py=y,pz=z+nz*offset,tone=1;
      // North walk, last turn before the amber rail ends. Measure along a
      // local tangent and set the lower beds back beyond its 48 m arc.
      // Keep a rolled foot just under the paving and lap into the wet return.
      if(s< -northLen&&r>=8&&j<=walkJoints.length){
        const u=.6*(px-wx)+.8*(pz-wz),depth=.8*(px-wx)-.6*(pz-wz);
        const fit=soft((u+5.5)/2.6)*soft((-northLen-s)/1.94)*soft((14-y)/3.85);
        const [a,b]=walkJoints[j-1],v=u+.055*(q-3)*(j%2?1:-1);
        const seam=1-soft(Math.min(Math.abs(v-a),Math.abs(v-b))/.42);
        const bed=[1,.48,.12,0,.09,.54][q],middle=soft((v-a+.3)/.6)*soft((b+.3-v)/.6);
        const back=.51+.33*bed+(1-bed)*(.34*seam+.13*(j%2?1-middle:middle));
        // u² / (2R) follows the arc. Rows 8 and 9 straddle the paving.
        const inset=fit*Math.max(0,(r===8?-.17:back)-u*u/96-depth);
        px+=.8*inset;pz-=.6*inset;
        if(r<=9)py+=fit*((r===8?7.99:8.105)-y);
        else{
          const t=(f-beds[j])/(beds[j+1]-beds[j]);
          py+=fit*(drift(j,u)*(1-t)+drift(j+1,u)*t);
        }
        tone-=fit*(.23*bed+.34*seam*(1-bed)+.09*middle);
      }
      verts.push(px,py,pz);
      uv.push(s/length,(128+384*f)/512);
      const shade=(.74+.22*strata+.065*Math.cos(j*7.32+s*.7)+
        .08*Math.sin(Math.floor((s+.35*Math.sin(s*1.7)+j*2)/3.3)*45+j*23))*(1-center*.12)*tone;
      rockTint.push(shade,shade,shade);

    }
  }
  // South cheek toe: stepped beds carry the foot of the face past its old square end
  // and die out one by one against the hall wall. Same material and draw, art only.
  {
    const [ax,az]=rim[14],[bx,bz]=rim[15],l=Math.hypot(bx-ax,bz-az);
    const dx=(bx-ax)/l,dz=(bz-az)/l,nx=-dz,nz=dx,[ex,ez]=stations.at(-1);
    // [top above water, start, end, reach]; reach stays inside the face's own ledges.
    const steps=[[.2,-6.2,1.9,1.04],[.66,-5.5,1.6,1.1],[1.22,-4.7,1.3,1.05],[1.72,-3.6,1,1.14],
      [2.42,-3,.8,1.1],[3.05,-2.2,.55,1.16],[3.9,-1.7,.36,1.08]];
    const u0=-6.4,columns=36,du=(2.7-u0)/columns,shape=[[0,.17],[.16,.03],[.74,0],[1,.13]];
    const first=verts.length/3,across=columns+1;
    const level=(j,u)=>j<0?-.95:steps[j][0]+.075*Math.sin(1.15*u+j*2.1)+.04*Math.sin(2.9*u-j)-.05*Math.max(0,u);
    steps.forEach(([,from,to,reach],j)=>{
      const w=1.45+.9*chip(j+90.3);
      for(const [q,back] of shape)for(let i=0;i<=columns;i++){
        const u=u0+i*du,c=(u+20)/w+chip(j+60.7),k=Math.floor(c),d=Math.min(c-k,1-c+k)*w;
        const joint=Math.exp(-((d/.2)**2)),set=chip(k*3.7+j*13.1)-.5;
        const keep=soft((u-from)/1.3)*soft((to+.09*Math.sin(j*4+q*3)-u)/.42);
        // Shallower joints past the corner keep the thin end proud of the tiled lip.
        const front=reach+(.15*set-.09*joint-back)*(1-.55*soft(u/.4+.5));
        const o=.3+(front-.3)*keep,y=poolY+level(j-1,u)+(level(j,u)-level(j-1,u))*q;
        verts.push(ex+dx*u+nx*o,y,ez+dz*u+nz*o);
        uv.push((length+u)/length+.05*(chip(j+44)-.5),(128+384*(y-poolY+.08)/(fall.top-poolY+.08))/512);
        const shade=(.95+.16*set)*(1-1.7*back)*(1-.24*joint);
        rockTint.push(shade,shade,shade);
      }
    });
    for(let r=0;r<steps.length*shape.length-1;r++)for(let i=0;i<columns;i++){
      const a=first+r*across+i,b=a+across;idx.push(a,b,a+1,a+1,b,b+1);
    }
  }
  // Weathering crosses the ledges. Vertical salts concentrate beneath
  // the spillway, while the bedding follows each undulating course.
  yield;const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(1024,512);
  let seed=71;
  const grain=Float32Array.from({length:65536},()=>((seed=seed*16807%2147483647)/2147483647)-.5);
  // Every lattice sample in this column has the same X interpolation.
  // Cache that exact double-precision row blend; no texture downscaling.
  const columns=Array.from({length:7},()=>new Float64Array(256));
  // Noise is a convex blend in [-.5,.5], so y is in [-.065,16.034].
  // Only the highest-frequency column wraps over all 256 rows. The rest
  // need these conservative inclusive row ranges (including the halo).
  const prepareColumn=(x,out,last=255)=>{
    const i=Math.floor(x),a=soft(x-i);
    for(let j=last===255?0:-1;j<=last;j++){const k=i+j*256;out[j&255]=(1-a)*grain[k&65535]+a*grain[(k+1)&65535]}
  };
  const fraction=x=>x**2*(3-2*x);
  const noise=(col,y)=>{const j=Math.floor(y),b=fraction(y-j);return (1-b)*col[j&255]+b*col[(j+1)&255]};
  const [driftColumn,saltA,saltB,saltC,lightA,lightB,lightC]=columns;
  const wetA=new Float64Array(512),wetB=new Float64Array(512);
  for(let j=0;j<512;j++){const f=1-j/384;wetA[j]=soft(.92-f);wetB[j]=.72*soft((.22-f)*5)}
  const driftRow=new Uint8Array(512),driftWeight=new Float64Array(512);
  for(let j=0;j<512;j++){const at=j/85;driftRow[j]=Math.floor(at);driftWeight[j]=fraction(at-driftRow[j])}
  const data=pixels.data;
  for(let i=0;i<1024;i++){
    if((i&15)===0)yield;
    const x=i/32,runFactor=.29-Math.abs(i/1024-.46);
    prepareColumn(x*.7,driftColumn,9);prepareColumn(i*.34,saltA,11);prepareColumn(i*.089,saltB,4);
    prepareColumn(x*1.1,saltC,3);prepareColumn(x*.47,lightA,29);prepareColumn(x*1.9,lightB,97);prepareColumn(x*.84,lightC);
    for(let j=0;j<512;j++){
      const k=driftRow[j],b=driftWeight[j];
      const y=j/32+.13*((1-b)*driftColumn[k]+b*driftColumn[k+1]);
      const run=soft((runFactor+.09*noise(driftColumn,y*.5))*5);
      const salt=run*(noise(saltA,y*.64)*.52+noise(saltB,y*.21)+noise(saltC,y*.16));
      const wet=wetA[j]*run+wetB[j];
      const light=26*noise(lightA,y*1.8)+14*noise(lightB,y*6)+13*noise(lightC,y*21)+grain[(i+1021*j)&65535]*15+salt*43;
      const p=4*(i+1024*j);
      data[p]=221+light-wet*61;data[p+1]=160+light-wet*39;data[p+2]=110+light-wet*21;data[p+3]=255;
    }
  }
  yield;ctx.putImageData(pixels,0,0);
  yield;const face=new T.BufferGeometry();face.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  face.setAttribute('uv',new T.Float32BufferAttribute(uv,2));face.setIndex(idx);face.computeVertexNormals();
  face.setAttribute('color',new T.Float32BufferAttribute(rockTint,3));
  yield;const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.MirroredRepeatWrapping;
  const lining=part(live,face,new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide}));
  lining.name='Wave Pool sandstone reveal';lining.castShadow=false;lining.receiveShadow=true;
  if(face.index?.count===118296)void staticSpatialBatchSliced(lining,16,'Wave reveal cells');
  return {tide,tileEnds,footing,prepare,shoreline,finish(){
    if(feet.children.length)bake(feet).castShadow=false;
    details.traverse(m=>{if(m.isMesh)washAway(m.material)});
  },update(){
    details.visible=cn.fill===0||tide.dry;
    waterline.value=cn.fill>0?cn.river.surface:-100;
  }};
}
