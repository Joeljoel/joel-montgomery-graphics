// Effects and fixtures for the wide-terrace Warden ascent (?summitlayout=wide only). Reads summit-ascent-wide.js, never
// changes it. summit-ascent-view.js still draws ?summitlayout=ascent.
import {wrappedBeam} from './summit-climb-wide-view.js?v=0.1731.0-dev';
import {upperWorks} from './summit-upper-view.js?v=0.1731.0-dev';
import {railCannon,baffle,roundedStock} from './summit-rail-view.js?v=0.1731.0-dev';
import {createCannon} from './summit-cannon-art.js?v=0.1338.0-dev';
import {registerExactInstanceFrustum} from './works-occlusion.js?v=0.1731.0-dev';
import {stationaryRoot} from './stationary-root.js?v=0.1731.0-dev';
import * as T from './vendor/three.module.min.js';
import {roofBottles,contactor,shoulderValves,tieRods,lockingDogs,seizedCoupling,reliefValve,sightBubbles,bubblesPerPane} from './summit-rooftop-fixtures.js?v=0.1513.0-dev';
import {summitRooftopView,roomImpulse} from './summit-rooftop-view.js?v=0.1731.0-dev';
import {group,part,ball,box,rod,ring,bake} from './models.js?v=0.1731.0-dev';
import {summitFinaleView} from './summit-finale-wide-view.js?v=0.1731.0-dev';
import {summitVault} from './summit-vault-wide.js?v=0.1290.0-dev';
import {summitEscapeView} from './summit-escape-wide-view.js?v=0.1731.0-dev';
import {createWardenRig} from './summit-warden-rig.js?v=warden-joints-1640';
import {loadBreakerBox} from './shared-breaker.js?v=0.1513.0-dev';
import {breakerDrop,fitBreaker} from './control-kit.js?v=0.1513.0-dev';
import {summitPortDamage} from './summit-finale-arena-damage.js?v=0.1513.0-dev';

const navy=0x163854,gold=0xffb52d,steel=0x456f89,orange=0xff7a1f,cream=0xf3ecdc;
const reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

// The returning shot and its splash are one continuous surface. The first
// rings follow the falling head. Only on contact do the last rings turn
// out along the tiles, lift into a broken lip and fold back down.
function downpourView(parent,flow,R){
  const root=new T.Group();root.name='Warden downpour';root.visible=false;parent.add(root);
  const sides=72,fall=24,curl=8,stride=sides+1,size=(fall+curl+1)*stride;
  const geo=new T.BufferGeometry(),indices=[];
  const buffer=(name,n)=>{
    const a=new T.BufferAttribute(new Float32Array(size*n),n).setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name,a);return a;
  };
  const pos=buffer('position',3),uv=buffer('uv',2),tint=buffer('color',4);
  for(let i=1;i<=fall+curl;i++)for(let j=1;j<=sides;j++){
    const k=i*stride+j,b=k-stride;
    indices.push(b-1,b,k,b-1,k,k-1);
  }
  geo.setIndex(indices);
  const skin=new T.Mesh(geo,new T.MeshBasicMaterial({map:flow,vertexColors:true,transparent:true,
    side:T.DoubleSide,forceSinglePass:true,depthWrite:false}));
  skin.name='Falling water and curling sheet';skin.frustumCulled=false;skin.renderOrder=5;root.add(skin);
  // Short streaks lift in two pulses. Keep their trajectories independent
  // of the receding lip and of the general glass and debris particle pool.
  const count=94,beads=new T.InstancedMesh(new T.SphereGeometry(1,6,4),
    new T.MeshBasicMaterial({color:0xe1faff,transparent:true,opacity:.86,depthWrite:false}),count);
  beads.name='Downpour spray';beads.frustumCulled=false;beads.renderOrder=6;
  beads.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(beads);
  const p=new T.Vector3(),v=new T.Vector3(),up=new T.Vector3(0,1,0),scale=new T.Vector3();
  const spin=new T.Quaternion(),matrix=new T.Matrix4(),smooth=T.MathUtils.smoothstep;
  const {sin,cos,PI}=Math;
  function spray(t){
    let n=0;
    for(let i=0;i<count;i++){
      const a=i*2.39996,delay=(i%11)*.006+(i%3===0 ? .12 : 0),s=t-delay;
      if(s<0)continue;
      // A few fine drops outrun the sheet. The lower, faster fan
      // feathers out at the same radius as the warning.
      const reach=.5+.5*sin(i*41.3),rise=.5+.5*cos(i*5.17);
      const vy=5+9*rise*rise,vr=R.blast*(1+1.5*reach-.43*rise);
      const y=.18+vy*s-27*s*s,r=R.blast*(.36+.16*reach)+vr*s;
      if(y<.09||r>=R.blast)continue;
      const width=(.023+.034*(.5+.5*sin(13*i)))*(1-smooth(r/R.blast,.83,1))*
        (1-smooth(t/R.tail,.77,1))*smooth(y,.09,.32);
      if(width<.001)continue;
      p.set(sin(a)*r,y,cos(a)*r);v.set(sin(a)*vr,vy-54*s,cos(a)*vr);
      scale.set(width,width*(1+.2*v.length()),width);
      spin.setFromUnitVectors(up,v.normalize());matrix.compose(p,spin,scale);
      beads.setMatrixAt(n++,matrix);
    }
    beads.count=n;beads.visible=n>0;beads.instanceMatrix.needsUpdate=true;
  }
  return (q,deck)=>{
    root.visible=!!q;if(!q)return;
    root.position.set(q.land.x,deck,q.land.z);root.rotation.y=q.id*2.39996;
    const t=Math.max(0,q.t-R.lands),end=Math.min(1,t/R.tail);
    const bottom=q.landed ? .16 : Math.max(.16,q.y-deck);
    const length=Math.max(0,R.high-bottom),water=1-smooth(end,.49,1);
    const front=1-(1-Math.min(1,(t+.018)/.22))**3;
    const phase=(q.t-R.rise-R.hang)*12;
    geo.setDrawRange(0,(fall+(q.landed?curl:0))*sides*6);
    for(let j=0;j<=sides;j++){
      const a=2*PI*j/sides,x=sin(a),z=cos(a),u=4*j/sides;
      const fold=sin(5*a+phase),rib=cos(9*a-phase*.7);
      // Ragged trailing edge. The texture keeps flowing towards the
      // impact as the column shortens, without stretching with the mesh.
      const h=length*(1-end)*(1-end*(.16+.11*fold+.05*rib));
      let foot=0;
      for(let i=0;i<=fall;i++){
        const k=i*stride+j,l=i/fall,y=bottom+h*(1-l)**1.3;
        const run=phase+y*1.5,pleat=sin(4*a+run)+.6*cos(7*a-run*1.4);
        foot=R.blast*(.16+.22*l)*(1+.105*pleat+.06*rib)*(1-.57*end);
        const foam=.82+.19*pleat+.53*Math.max(0,fold)*l;
        pos.setXYZ(k,x*foot,y,z*foot);uv.setXY(k,u,-y*.43);
        tint.setXYZW(k,foam,foam,1.1,water*smooth(l,0,.09+.16*end)*.92);
      }
      if(!q.landed)continue;
      // Neighbouring lobes break at different heights and times. The
      // last two rows roll over, exposing a narrow white, porous edge.
      const lobe=.5+.26*sin(7*a+.58*fold)+.16*cos(13*a-.4*phase)+.08*sin(19*a+phase);
      const peak=.113+.066*lobe,lift=Math.max(0,1-((t-peak)/(peak+.025))**2);
      const height=R.blast*lift*(.09+.91*lobe*lobe);
      const radius=R.blast*(.51+.485*front)*(.91+.085*lobe);
      for(let i=1;i<=curl;i++){
        const k=(fall+i)*stride+j,s=i/curl;
        const r=foot+(radius-foot)*(.55*s+.45*s*s);
        const y=.11+height*(1-cos(PI*s**1.7))*.5-(i===curl ? .13*height : 0);
        const foam=.95+3.8*smooth(s,.67,.91)+.6*cos(11*a-2*phase+s*4);
        pos.setXYZ(k,x*r,y,z*r);uv.setXY(k,u,-bottom*.43+(r-foot+y-.11)*.64);
        tint.setXYZW(k,foam,1+.55*foam,1.35,(1-smooth(end,.64,1))*(i===curl ? .4 : .9));
      }
    }
    pos.needsUpdate=uv.needsUpdate=tint.needsUpdate=true;
    spray(q.landed?t:-1);
  };
}

// One pressure mark at a time. A short pulse leaves each nozzle, loses
// pressure and breaks into free drops which finish the same arc.
function pressureBurstView(parent,flow){
  const g=new T.Group();g.name='Pressure burst';g.visible=false;parent.add(g);
  const sides=12,steps=16,stride=sides+1,rows=steps+1,jets=7;
  const geo=new T.BufferGeometry(),index=[];
  const attribute=(name,n)=>{
    const a=new T.BufferAttribute(new Float32Array(jets*stride*rows*n),n).setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name,a);return a;
  };
  const pos=attribute('position',3),uv=attribute('uv',2),color=attribute('color',4);
  for(let i=0;i<jets;i++)for(let j=1;j<rows;j++)for(let k=1;k<stride;k++){
    const a=(i*rows+j)*stride+k,b=a-stride;
    index.push(b-1,a-1,a,b-1,a,b);
  }
  geo.setIndex(index);
  const streams=new T.Mesh(geo,new T.MeshBasicMaterial({map:flow,vertexColors:true,
    transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false}));
  streams.renderOrder=5;streams.frustumCulled=false;g.add(streams);
  const perJet=14; // Double the spray at the central bore.
  const spray=new T.InstancedMesh(new T.SphereGeometry(1,6,4),
    new T.MeshBasicMaterial({color:0xdafaff,transparent:true,opacity:.91,depthWrite:false}),perJet*(jets+1));
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage);
  spray.renderOrder=6;spray.frustumCulled=false;g.add(spray);
  const up=new T.Vector3(0,1,0),p=new T.Vector3(),vel=new T.Vector3(),scale=new T.Vector3();
  const quat=new T.Quaternion(),matrix=new T.Matrix4();
  const {sin,cos,sqrt,PI}=Math,smooth=T.MathUtils.smoothstep;
  return (source,roof)=>{
    const age=source?.burst ? source.t-source.track-source.lock : -1;
    // The haul ends at +.30 s. The broken supply fires under a live sweep.
    const low=!!source?.supply,duration=low ? .43 : roof ? .30 : .52;
    g.visible=age>=0&&age<duration;
    if(!g.visible)return;
    g.position.set(source.x,source.y,source.z);
    const t=age/duration,reach=source.r,fade=1-smooth(t,.74,1);
    let count=0;
    for(let i=0;i<jets;i++){
      const a=i*PI/3,dx=cos(a),dz=sin(a),bore=i ? .66 : 0;
      const height=i?1.96+.46*sin(i*8.1):3.48,flight=.73*sqrt(height/3.48);
      const h=height*(low ? .44 : 1),width=(i ? .205 : .55)*(low ? .65 : 1);
      const outward=i ? .34+.08*cos(i*5) : .09,side=.13*sin(i*4.2);
      const time=Math.max(0,t-(i%3)*.013);
      // q is time in flight as a fraction of a full parabola. The
      // continuous part ends near the apex. The last water leaves slower.
      const head=Math.min(.45,time/flight)*(1-smooth(time,.42,.81));
      for(let j=0;j<rows;j++){
        const s=j/steps,tip=smooth(s,.68,1);
        for(let k=0;k<stride;k++){
          const n=(i*rows+j)*stride+k,b=k*2*PI/sides;
          const rib=sin(3*b+8*s-19*t+i)+.55*cos(5*b-5*s+24*t);
          const q=head*s*(1-tip*(.09+.055*rib)),fired=time-q*flight;
          const power=1-.87*smooth(fired,.15,.8);
          const y=.04+4*h*q*(power-q),r=reach*(bore+outward*q);
          const bend=reach*q*(side+.09*sin(10*fired+i));
          const radius=width*power*(1+.14*rib+.10*sin(15*s-26*t))*
            (1-.30*s)*(1-.98*tip)*smooth(time,0,.09);
          pos.setXYZ(n,r*dx-bend*dz+radius*cos(b),y,r*dz+bend*dx+radius*sin(b));
          uv.setXY(n,k/sides,y*.51-2*t+i*.23);
          const froth=.94+.24*rib+3.8*smooth(s,.57,.94);
          color.setXYZW(n,froth,1+.45*froth,1.48,fade*(1-.67*tip)*smooth(head,0,.12));
        }
      }
      // Shed a fan from each jet. Orient every streak along its velocity,
      // turning it into a bead at the crest and a falling drop on the way out.
      for(let j=0;j<(i ? perJet : 2*perJet);j++){
        const seed=i*37+j,b=seed*2.39996;
        const q=(time-(j%perJet)*.023)/flight;
        const power=.83+.205*sin(seed*4.7),y=.05+4*h*q*(power-q);
        if(q<=0||y<=.06)continue;
        const spread=i ? .32 : .87,vr=reach*(outward+spread*cos(b)),vt=reach*(side+spread*sin(b));
        const r=reach*bore+vr*q,z=vt*q,d=Math.hypot(r,z)/reach;
        const w=(.038+.032*cos(seed*7.1)**2)*(low ? .78 : 1)*fade*
          smooth(q,.012,.13)*(1-smooth(d,.85,.985))*smooth(y,.06,.25);
        if(w<.002)continue;
        p.set(r*dx-z*dz,y,r*dz+z*dx);
        vel.set(vr*dx-vt*dz,4*h*(power-2*q),vr*dz+vt*dx);
        scale.set(w,w*(1+.24*vel.length()),w);
        quat.setFromUnitVectors(up,vel.normalize());
        matrix.compose(p,quat,scale);spray.setMatrixAt(count++,matrix);
      }
    }
    pos.needsUpdate=uv.needsUpdate=color.needsUpdate=true;
    spray.count=count;spray.instanceMatrix.needsUpdate=true;
  };
}

// Test the finite player-to-lens segment against either a terrace
// baffle or the existing rooftop gun and its outer riser.
const portFeather=.72;
function portClearance(eye,p,O,floor,c,riser=false,panel=false){
  const dx=(eye.x-p.x)*.5,dy=(eye.y-p.y-.74)*.5,dz=(eye.z-p.z)*.5;
  const mx=p.x-O+dx,my=p.y+.74-floor+dy,mz=p.z+dz;
  const ax=Math.abs(dx),ay=Math.abs(dy),az=Math.abs(dz);
  const xy=Math.hypot(dx,dy),xz=Math.hypot(dx,dz),yz=Math.hypot(dy,dz);
  // Separating axes of a segment and a box. Keep the signed clearance
  // in metres for the blend, including when the lens is inside a fitting.
  function gap(cx,cy,cz,w,h,d){
    const x=mx-cx,y=my-cy,z=mz-cz;
    // Do not fade a port the player has walked up to and is looking at.
    let depth=xz?((cx+O-p.x)*dx+(cz-p.z)*dz)/xz:0;
    if(panel&&xz){
      // Use the near face at glancing angles. The centre of a long
      // baffle can be behind the player while its end covers their feet.
      const u=cx+O-p.x,v=cz-p.z;
      const facing=((u-T.MathUtils.clamp(u,-w,w))*dx+(v-T.MathUtils.clamp(v,-d,d))*dz)/xz;
      depth=portFeather*facing/.16; // full fade at the player's collision margin
    }
    // Half extents plus room for the player's silhouette.
    w+=.34;h+=.63;d+=.34;
    return Math.max(portFeather-depth,Math.abs(x)-ax-w,Math.abs(y)-ay-h,Math.abs(z)-az-d,
      xy?(Math.abs(x*dy-y*dx)-w*ay-h*ax)/xy:0,
      xz?(Math.abs(x*dz-z*dx)-w*az-d*ax)/xz:0,
      yz?(Math.abs(y*dz-z*dy)-h*az-d*ay)/yz:0);
  }
  if(panel)return gap(c.x-O,c.h-floor-c.thickness/2,c.z,c.w/2,c.thickness/2,c.d/2);
  return riser?gap(c.x+c.side*2.05,2.75,c.z-.50,.55,2.75,.55):
    gap(c.x,1.8,c.z+.10,.89,1.8,.96);
}

// Retain the original pipe's lower rings and redistribute the exact upper
// ring budget into two tangential circular elbows. The straight sections
// remain seated inside every unchanged collar and the pressure gauge.
function roundedFeedElbows(geo,path,side,inlet,joint,topY,wall){
  const p=geo.attributes.position,n=geo.attributes.normal,radial=12,rows=53,stride=radial+1;
  if((side!==1&&side!==-1)||p.count!==rows*stride||n.count!==p.count||geo.index?.count!==52*radial*6)return geo;
  const first=14,last=38,a=path.getPointAt(first/52),b=path.getPointAt(last/52);
  const near=(x,y)=>Math.abs(x-y)<1e-7;
  if(!near(a.x,joint)||!near(b.x,inlet)||!near(a.z,wall)||!near(b.z,wall)||
    !(a.y-topY<4.83&&a.y-topY>4.2&&b.y-topY<4.83&&b.y-topY>4.2))return geo;
  const startNormals=Array.from({length:stride},(_,j)=>[n.getX(first*stride+j),n.getY(first*stride+j),n.getZ(first*stride+j)]);
  // The untouched boundary rows must lie on the two straight risers.
  for(let j=0;j<stride;j++){
    const k=last*stride+j,[x,y,z]=startNormals[j];
    if(Math.abs(y)>1e-5||Math.abs(n.getY(k))>1e-5||Math.abs(n.getX(k)+x)>1e-5||Math.abs(n.getZ(k)-z)>1e-5)return geo;
  }
  // 24 intervals: approach, six outer arc, ten header, six inner
  // arc, exit. End points match all original route datums.
  const rings=[[joint,topY+4.9,0]];
  for(let j=1;j<=6;j++){
    const t=j*Math.PI/12;
    rings.push([joint-side*.55+side*.55*Math.cos(t),topY+4.9+.55*Math.sin(t),t]);
  }
  const left=joint-side*.55,right=inlet+side*.52;
  for(let j=1;j<=10;j++)rings.push([left+(right-left)*j/10,topY+5.45,Math.PI/2]);
  for(let j=1;j<=6;j++){
    const t=Math.PI/2+j*Math.PI/12;
    rings.push([inlet+side*.52+side*.52*Math.cos(t),topY+4.93+.52*Math.sin(t),t]);
  }
  if(rings.length!==last-first-1)return geo;
  for(let i=0;i<rings.length;i++){
    const [x,y,t]=rings[i],c=Math.cos(t*side),v=Math.sin(t*side);
    for(let j=0;j<stride;j++){
      const [u,w,z]=startNormals[j],nx=u*c-w*v,ny=u*v+w*c,k=(first+1+i)*stride+j;
      p.setXYZ(k,x+.35*nx,y+.35*ny,wall+.35*z);
      n.setXYZ(k,nx,ny,z);
    }
  }
  // The geometry is immediately consumed by the unchanged indexed bake.
  p.needsUpdate=n.needsUpdate=true;
  return geo;
}

// Each bank owns its fade. The cannon enamel is shared with the climb,
// so only swap local meshes. Live lamps still follow their original paint.
function portCutaway(bank){
  const parts=[],veils=new Map();
  bank.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const paint=mesh.material;
    if(!veils.has(paint)){
      const veil=paint.clone();
      veil.transparent=true;veil.depthWrite=false;veil.forceSinglePass=true;
      veil.color=paint.color;veils.set(paint,veil);
    }
    parts.push({mesh,paint,veil:veils.get(paint)});
  });
  let last=1;
  return alpha=>{
    if(alpha===1&&last===1)return;
    for(const {mesh,paint,veil} of parts){
      // Keep the original intensity of the gauge glass, including its
      // fully dark state, during a stationary partial cutaway.
      veil.opacity=alpha*paint.opacity;
      mesh.material=alpha<1?veil:paint;
    }
    last=alpha;
  };
}

// One closed skin for the hand and the entire pool. Three pairs of welded
// vinyl gores twist into the end fittings, all inside the .7 hit radius.
function rollingBuoyGeometry(){
  const {sin,cos,PI}=Math,rad=PI/180,R=.7;
  const positions=[],normals=[],colors=[],indices=[],tint=new T.Color();
  function vertex(x,y,z,nx,ny,nz,paint){
    positions.push(x,y,z);
    const len=Math.hypot(nx,ny,nz);
    normals.push(nx/len,ny/len,nz/len);
    tint.setHex(paint).toArray(colors,colors.length);
  }
  // Each weld has a dark root and two rounded shoulders. Spend samples
  // there instead of subdividing the whole sphere at the same density.
  const columns=[];
  function gore(start,width,steps,paint,edge){
    columns.push([start,0x882f19,0,.009],[start+1,edge,-.33,.004],[start+2.6,paint,-.06,0]);
    for(let i=1;i<steps;i++)columns.push([start+2.6+(width-5.2)*i/steps,paint,0,0]);
    columns.push([start+width-2.6,paint,.06,0],[start+width-1,edge,.33,.004]);
  }
  for(let i=0;i<3;i++){
    gore(i*120-44,88,8,0xff751c,0xe95312);
    gore(i*120+44,32,2,cream,0xd8b998);
  }
  function join(a,b,count){
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      indices.push(a+i,a+j,b+i,b+i,a+j,b+j);
    }
  }
  const count=columns.length,rows=20,twist=.58,limit=74*rad,phase=22*rad;
  for(let j=0;j<=rows;j++){
    const lat=limit*(2*j/rows-1),h=sin(lat),w=cos(lat);
    for(const [deg,paint,slope,depth] of columns){
      const lon=phase+deg*rad+twist*h,s=sin(lon),c=cos(lon),r=R-depth*w;
      // Tilt across the weld, accounting for its changing bearing.
      const k=slope*twist*w*w;
      vertex(r*w*s,r*h,r*w*c,w*s+slope*c+k*h*s,h-k*w,w*c-slope*s+k*h*c,paint);
    }
    if(j)join((j-1)*count,j*count,count);
  }
  // A rolled rubber seat, alloy ferrule and a recessed hex drive. Continue
  // the same loops through the plug so no disks intersect the panel ends.
  const sides=24,step=2*PI/sides;
  // Collapse the closely spaced weld samples onto a coarser circular
  // section. No interval between columns spans a full fitting segment.
  const rim=columns.map(([deg])=>Math.round((deg-columns[0][0])*rad/step)%sides);
  for(const pole of [-1,1]){
    const end=pole>0?rows*count:0,offset=phase+columns[0][0]*rad+pole*twist*sin(limit);
    const face=(a,b,c)=>pole>0?indices.push(a,b,c):indices.push(b,a,c);
    let last=positions.length/3;
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      face(end+i,end+j,last+rim[i]);
      if(rim[i]!==rim[j])face(last+rim[i],end+j,last+rim[j]);
    }
    function lip(radius,height,tilt,paint,hex=false){
      const next=positions.length/3;
      for(let i=0;i<sides;i++){
        const a=offset+i*step,s=sin(a),c=cos(a);
        const r=hex?radius/cos((i%(sides/6))*step-PI/6):radius;
        vertex(r*s,pole*height,r*c,s*sin(tilt),pole*cos(tilt),c*sin(tilt),paint);
      }
      if(next!==last)join(pole>0?last:next,pole>0?next:last,sides);
      last=next;
    }
    lip(.179,.671,.1,0x0b2132);
    lip(.168,.678,.48,navy);
    lip(.14,.684,0,navy);
    lip(.129,.677,-.75,0x081c2c);
    lip(.12,.683,.78,0x7499a7);
    lip(.109,.687,0,0xc4dce0);
    lip(.095,.682,-.4,0x314f61);
    lip(.085,.688,.58,gold);
    lip(.045,.688,0,0xffc555,true);
    lip(.039,.68,-1,navy,true);
    lip(.035,.664,0,0x091929,true);
    const centre=positions.length/3;
    vertex(0,pole*.664,0,0,pole,0,0x091929);
    for(let i=0;i<sides;i++)face(last+i,last+(i+1)%sides,centre);
  }
  const geometry=new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  // Keep the culling centre on the spin axis despite uneven seam spacing.
  geometry.boundingSphere=new T.Sphere(new T.Vector3(),R+1e-7);
  return geometry;
}

export function summitAscentView(scene,w){
  const O=w.d.origin,root=group(scene,O,0,0);root.name='Summit Warden ascent pilot';
  const glow=(c,o=1)=>new T.MeshBasicMaterial({color:c,transparent:o<1,opacity:o,depthWrite:o===1,side:T.DoubleSide});
  // Seamless longitudinal flow with rolling, translucent blue pockets,
  // white aeration and narrow irregular highlights instead of plastic stripes.
  const art=document.createElement('canvas');art.width=96;art.height=256;
  const c2=art.getContext('2d'),field=c2.createImageData(96,256);
  for(let y=0;y<256;y++)for(let x=0;x<96;x++){
    const a=x/96*2*Math.PI,b=y/256*2*Math.PI,k=(y*96+x)*4;
    const f=.5+.23*Math.sin(7*a+1.7*Math.sin(b)+.55*Math.sin(b*3))+.15*Math.cos(15*a-2*b+.7*Math.sin(b*2))+.12*Math.sin(23*a+5*b);
    const white=Math.max(0,(f-.63)*2.8),base=.3+.7*f;
    field.data[k]=39+79*base+105*white;field.data[k+1]=126+83*base+41*white;field.data[k+2]=172+69*base+13*white;field.data[k+3]=122+106*base;
  }
  c2.putImageData(field,0,0);
  for(let i=0;i<86;i++){const x=(i*47.29)%96,y=(i*89.1)%256,len=25+i*31%145,wide=.6+(i%4)*.43;for(const q of [0,-256,256]){const v=c2.createLinearGradient(0,y+q,0,y+q+len);v.addColorStop(0,'rgba(240,255,255,0)');v.addColorStop(.28,'rgba(235,253,255,.72)');v.addColorStop(.68,'rgba(204,241,255,.39)');v.addColorStop(1,'rgba(223,250,255,0)');c2.fillStyle=v;c2.fillRect(x,y+q,wide,len)}}
  const flow=new T.CanvasTexture(art);flow.wrapS=flow.wrapT=T.RepeatWrapping;flow.colorSpace=T.SRGBColorSpace;
  const water=new T.MeshBasicMaterial({map:flow,color:0xbbe7f2,transparent:true,opacity:.83,depthWrite:false,side:T.DoubleSide}),foam=glow(0xf4ffff,.88);
  const aerated=new T.MeshBasicMaterial({map:flow,color:0xf5ffff,transparent:true,opacity:.66,depthWrite:false,side:T.DoubleSide});
  const up=new T.Vector3(0,1,0),va=new T.Vector3(),vb=new T.Vector3(),tube=new T.CylinderGeometry(1,1,1,16,8,true);
  {const p=tube.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),u=y+.5;const r=(.68+.32*Math.sin(Math.PI*u)**.7)*(1+.065*Math.sin(a*5+u*12)+.05*Math.cos(a*3-u*21));p.setXYZ(i,x*r,y,z*r)}tube.computeBoundingSphere()}
  // The parent still moves. These meshes keep their authored local transforms.
  const composeLocalLeaves=g=>{
    for(const mesh of g.children){
      mesh.updateMatrix();
      mesh.matrixAutoUpdate=false;
    }
  };
  const stream=geo=>{
    const g=group(root),a=new T.Mesh(geo,water),b=new T.Mesh(geo,aerated);
    b.scale.set(.58,1,.58);g.add(b,a);composeLocalLeaves(g);g.visible=false;
    return g;
  };
  const span=(g,a,b,r)=>{va.set(...a);vb.set(...b).sub(va);const l=vb.length();g.position.copy(va).addScaledVector(vb,.5);g.quaternion.setFromUnitVectors(up,vb.normalize());g.scale.set(r,l,r);g.visible=l>.05};

  const teal=0x2397a8,fix=group(root);
  const disc=(mat,x,y,z,r)=>{const m=new T.Mesh(new T.CircleGeometry(r,28),mat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);root.add(m);return m};
  const cannons=w.cannons.map(c=>{
    const mount=c.rail?root:group(root,0,c.riser,0);
    const machine=c.rail?railCannon(root,c,w):createCannon(mount,c);
    // Stair lamps: red while the cannon guards this flight.
    const lamp=glow(0xff3b2c),f=c.flight;
    for(const k of [-1,1]){const x=f.x-O+k*(f.w/2+.1);rod(fix,steel,x,c.y+.8,f.z0,.07,1.6);const m=new T.Mesh(new T.SphereGeometry(.17,12,8),lamp);m.position.set(x,c.y+1.7,f.z0);root.add(m)}
    // A clear view through the folded stair. Striped shoes retract with the hinge.
    const G=c.gate,gx=G.x-O,wall=group(root,gx,c.y,c.front);
    box(fix,navy,gx,c.y+.05,c.front,G.w,.1,.48);
    for(const z of [0,-G.d/2]){
      const edge=z!==0;
      for(const side of [-1,1]){
        const bar=group(wall,edge?side*(G.w/2+.08):side*G.w/4,.86,z);
        if(edge)bar.rotation.y=Math.PI/2;
        const len=edge?G.d:G.w/2;
        wrappedBeam(bar,len,.3,.12,0,0,Math.round(len/1.05));
        bake(bar);
      }
    }
    return {c,machine,lamp,wall};
  });
  const [k1,k2,k3]=w.cannons,Y1=k1.y,Y2=k2.y,Y3=k3.y;
  // Miniatures of the traverse receivers, in wall order. Tip the paired
  // housing up toward the high follow view, clear of the moving button.
  function feedGauge(body,boards){
    const plate=group(body,0,2-breakerDrop,.353);
    plate.name='Traverse feed indicators';plate.rotation.x=-.24;
    box(plate,navy,0,-.035,0,1.01,.58,.18,.045);
    box(plate,steel,0,-.273,.09,.88,.022,.014);
    box(plate,0x117887,0,0,.09,.966,.46,.026,.025);
    box(plate,gold,0,0,.112,.52,.044,.028);
    const lens=new T.CircleGeometry(1,24);
    const feeds=boards.map(board=>{
      const x=board.id?.239:-.239;
      rod(plate,gold,x,0,.119,.218,.054).rotation.x=Math.PI/2;
      rod(plate,0x101f33,x,0,.15,.186,.022).rotation.x=Math.PI/2;
      ring(plate,cream,x,0,.163,.112,.013);
      for(const k of [-1,1]){
        box(plate,0x62fff2,x,k*.148,.165,.034,.044,.012);
        box(plate,0x62fff2,x+k*.148,0,.165,.044,.034,.012);
      }
      const light=part(plate,lens,new T.MeshBasicMaterial({toneMapped:false}),x,0,.18);
      light.castShadow=false;
      return {board,light};
    });
    bake(plate);
    function sync(){
      const brightness=k1.rail.feedBrightness();
      for(const feed of feeds){
        const {board,light}=feed;
        if(feed.dead===board.dead&&feed.brightness===brightness)continue;
        feed.dead=board.dead;feed.brightness=brightness;
        light.material.color.setHex(board.dead?0x29ff70:0x5cffff);
        if(!board.dead)light.material.color.multiplyScalar(brightness);
        light.scale.setScalar(board.dead?.174:.093);
      }
    }
    sync();
    return sync;
  }
  // Two little sight glasses in gallery order. A drained feed goes dark
  // with its bank on the post. Both lamps come up together on interlock.
  function pressureGauge(body){
    const plate=group(body,0,2.035-breakerDrop,.36);
    plate.name='Gantry pressure pair';plate.rotation.x=-.29;
    box(plate,navy,0,0,0,1.08,.43,.18,.04);
    box(plate,steel,0,0,.09,1.01,.35,.03);
    const lenses=w.joints.map(j=>{
      const x=j.id?.25:-.25;
      box(plate,0x091927,x,0,.11,.47,.30,.045,.018);
      for(const side of [-1,1]){
        rod(plate,gold,x+side*.195,0,.148,.136,.074).rotation.z=Math.PI/2;
        rod(plate,navy,x+side*.159,0,.148,.124,.024).rotation.z=Math.PI/2;
      }
      const lens=rod(plate,glow(0x4ef5ff),x,0,.148,.106,.31);
      lens.rotation.z=Math.PI/2;lens.castShadow=false;
      box(plate,cream,x,.068,.232,.268,.016,.012);
      return lens;
    });
    bake(plate);
    return ()=>{
      const ready=k3.breaker.ready;
      for(const j of w.joints)lenses[j.id].material.color.setHex(ready?0x32ff73:j.dead?0x14293a:0x4ef5ff);
    };
  }
  // The beacon and mushroom still follow the actual breaker interlock.
  function stairBox(c){
    const q=c.breaker,u=Math.sin(q.yaw),v=Math.cos(q.yaw),g=group(root,q.x-O-.36*u,q.y,q.z-.36*v),body=group(g);
    g.name=c===k1?'First terrace breaker':'Gantry breaker';g.scale.setScalar(1.19);g.rotation.y=q.yaw;
    const foot=c.flight.x-O+(c===k1?-1:1)*c.flight.w/2;
    box(fix,navy,(q.x-O+foot)/2,q.y+.05,q.z-.75,Math.abs(foot-q.x+O)+.2,.1,.26);box(fix,gold,(q.x-O+foot)/2,q.y+.11,q.z-.75,Math.abs(foot-q.x+O)+.1,.03,.1);
    const lens=new T.MeshStandardMaterial({color:0x831024,emissive:0xff2210,emissiveIntensity:0}),paint=new T.MeshLambertMaterial({color:0xec3022});
    const gauge=c===k1?feedGauge(body,c.rail.boards):pressureGauge(body),spare=group(body,0,-breakerDrop,0);
    box(spare,0x455b72,0,breakerDrop+.4,0,.29,.8,.29);box(spare,0xffdfa5,0,1.59,0,1.08,1.25,.48);box(spare,0x22374c,0,1.59,.248,.88,1.06,.04);
    box(spare,0x238991,-1.04,1.59,.415,.98,1.2,.08).rotation.y=.285;
    let beacon=rod(spare,lens,0,2.45,0,.168,.46),button=rod(spare,paint,0,1.326,.41,.175,.18),home=.41;button.rotation.x=Math.PI/2;
    const halo=new T.Sprite(new T.SpriteMaterial({color:c===k3?0x24ff69:0xff2412,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    halo.position.set(0,2.51-breakerDrop,0);halo.scale.setScalar(1.3);halo.visible=false;body.add(halo);
    loadBreakerBox(model=>{
      fitBreaker(model);
      const lamp=model.getObjectByName('Beacon'),cap=model.getObjectByName('Mushroom');
      if(!lamp?.isMesh||!cap?.isMesh)return;
      lamp.material=lamp.material.clone();lamp.material.emissiveIntensity=0;
      // The kit bakes ruby red into both its vertices and filament map.
      // Only this dual-colour beacon uses the interlock's own tints.
      if(c===k3){lamp.material.emissiveMap=null;lamp.material.vertexColors=false}
      spare.removeFromParent();body.add(model);model.traverse(m=>{if(m.isMesh)m.castShadow=true});beacon=lamp;button=cap;home=cap.position.z;
    });
    return {halo,update(t){
      const beat=q.ready&&!q.on?Math.max(0,Math.cos(t*1.45*Math.PI*2))**.56:0,e=q.on?q.t*1.85:0,at=T.MathUtils.smoothstep;
      if(c===k3){
        beacon.material.color.setHex(q.ready?0x12854b:0x831024);
        beacon.material.emissive.setHex(q.ready?0x24ff69:0xff2210);
      }
      beacon.material.emissiveIntensity=beat*2.3+(c===k3&&q.ready?.72:0);halo.visible=beat>.01;halo.material.opacity=beat*.84;
      button.position.z=home-.112*(at(e,0,.068)-at(e,.17,.305));
      gauge();
    }};
  }
  const L=w.d.summitLayout,box1=stairBox(k1),box3=stairBox(k3);
  const updateWorks=upperWorks(root,w,{flow,stream:()=>stream(tube),span,glow});
  // Concentric warning collapses onto the fixed footprint, then the
  // water erupts through the deck. No lingering damage on the spray.
  const pressure=group(root),danger=glow(orange),wash=glow(orange,.2);
  const flatRing=(geometry,mat,y)=>{
    const m=new T.Mesh(geometry,mat);m.rotation.x=-Math.PI/2;m.position.y=y;pressure.add(m);return m;
  };
  flatRing(new T.CircleGeometry(1,48),wash,0);
  flatRing(new T.RingGeometry(.925,1,48),danger,.01);
  const countdown=flatRing(new T.RingGeometry(.94,1,48),glow(cream),.025);
  const spouts=Array.from({length:7},()=>stream(tube)),erupt=pressureBurstView(root,flow);
  function updatePressure(){
    showKit();
    const v=w.vent;pressure.visible=!!v;
    erupt(v,w.reached===4);
    for(const s of spouts)s.visible=false;
    if(!v)return;
    const age=v.t-v.track-v.lock,u=T.MathUtils.clamp(1+age/v.lock,0,1);
    pressure.position.set(v.x,v.y+.16,v.z);pressure.scale.setScalar(v.r);
    danger.color.setHex(v.burst?0xa5fdff:v.fixed?0xff3231:gold);
    wash.color.copy(danger.color);wash.opacity=v.burst?.12:.14+.22*u;
    countdown.scale.setScalar(v.fixed?1-u:1.22-.22*v.t/v.track);
    if(v.fixed&&!v.burst)spouts.forEach((s,i)=>{
      const a=i*Math.PI/3,r=i?v.r*.73:0,x=v.x+r*Math.cos(a),z=v.z+r*Math.sin(a);
      span(s,[x,v.y,z],[x,v.y+.18+.4*u,z],.075);
    });
  }
  const shields=[];
  for(const b of w.covers){
    const x=b.x-O,first=k1.rail.shields.includes(b);
    const panel=first?group(root):group(root,x,0,b.z);
    if(first)baffle(panel,b,x);
    else{
      panel.rotation.y=Math.PI/2;
      baffle(panel,{...b,w:b.d,d:b.w,z:0},0);
    }
    const m=bake(panel,12324),opaque=m.material,veil=opaque.clone();
    m.castShadow=m.receiveShadow=true;veil.transparent=true;veil.depthWrite=false;
    shields.push({b,m,opaque,veil,side:!first});
  }
  {const m=bake(fix);if(m)m.castShadow=m.receiveShadow=true}
  // Aim line and target ring: amber while it follows, white and tight once it has committed.
  const aimMat=glow(0xffa21c,.4),aimLine=new T.Mesh(tube,aimMat),spotMat=glow(0xff7a1f,.95),target=new T.Mesh(new T.RingGeometry(.62,.82,32),spotMat);
  target.rotation.x=-Math.PI/2;aimLine.visible=target.visible=false;root.add(aimLine,target);
  for(const k of [-1,1]){
    box(target,spotMat,k*.76,0,0,.58,.12,.02);
    box(target,spotMat,0,k*.76,0,.12,.58,.02);
  }
  // The uncharged sight dies on the muzzle side of cover. Never paint
  // the back of a pressure glass as if the shot could reach the runner.
  const swivel=root.getObjectByName('Summit swivel cannon'),muzzle=swivel.getObjectByName('Muzzle');
  const fadeSwivel=portCutaway(swivel);
  const bore=new T.CylinderGeometry(1,1,1,12,1,true),origin=new T.Vector3(),axis=new T.Vector3();
  const sightLine=new T.Mesh(bore,glow(0xff9912,.97)),rim=new T.Mesh(bore,glow(0xff3426));
  rim.material.side=T.BackSide;
  // Open tube, from the first surface (+Y) back to the muzzle. Let the
  // last stretch break up and spread out, with no bright cap or decal.
  const falloff=[[1,4,0],[.979,2.1,.29],[.95,1.3,.05],[.91,1,.67],[.78,1,.93],[0,1,1]];
  const sides=10,diffuser=new T.CylinderGeometry(1,1,1,sides,falloff.length-1,true),rgba=[];
  const pos=diffuser.attributes.position;
  for(let i=0;i<pos.count;i++){
    const [u,r,a]=falloff[Math.floor(i/(sides+1))];
    pos.setXYZ(i,pos.getX(i)*r,u-.5,pos.getZ(i)*r);
    rgba.push(1,1,1,a);
  }
  diffuser.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  const search=new T.Mesh(diffuser,new T.MeshBasicMaterial({color:0xc14146,vertexColors:true,transparent:true,depthWrite:false}));
  root.add(sightLine,search,rim);
  function swivelSight(){
    sightLine.visible=search.visible=rim.visible=false;
    const {aim,preview,mode}=k3;
    if(aim&&!preview?.blocked){
      // Keep the exact frozen bore, even as the player leaves it.
      const m=k3.muzzle,end=preview?.joint?preview:aim,locked=mode!=='tell';
      span(sightLine,[m.x,m.y,m.z],[end.x,end.y,end.z],locked?.047:.041);
      sightLine.material.color.setHex(locked?0xffffff:0xff9912);
      if(locked)span(rim,[m.x,m.y,m.z],[end.x,end.y,end.z],.083);
      return;
    }
    if(!viewer||w.deck!==k3||k3.off||k3.act.done||(!k3.t&&!aim)||w.shots.length)return;
    muzzle.getWorldPosition(origin);origin.x-=O;muzzle.getWorldDirection(axis);
    const h=w.swivelSearch(viewer,origin,axis);
    if(!h)return;
    span(search,[origin.x,origin.y,origin.z],[h.x,h.y,h.z],.029);
    search.material.opacity=reducedMotion?.matches ? .46 : .46+.13*Math.sin(time*19)+.08*Math.sin(time*31);
  }
  const rooftop=summitRooftopView(root,w);
  const buoySkin=rollingBuoyGeometry();
  const vinyl=new T.MeshPhongMaterial({vertexColors:true,shininess:60,specular:0x585652});
  const buoy=parent=>part(parent,buoySkin,vinyl);
  const pool=Array.from({length:7},()=>{
    const g=buoy(root),spot=new T.Mesh(new T.CircleGeometry(.62,24),glow(0x0c1b2c,.4));spot.rotation.x=-Math.PI/2;root.add(spot);g.visible=spot.visible=false;return {g,spot};
  });
  // Project only the threatened lanes. The reflection runs downhill on
  // the treads, then the rolling buoy casts its own shadow in front of it.
  const dangerSpot=new T.CircleGeometry(1,20);
  dangerSpot.rotateX(-Math.PI/2);
  const rolling=new T.InstancedMesh(dangerSpot,glow(0xff461d,.8),pool.length*3);
  rolling.name='Rolling buoy warnings';rolling.frustumCulled=false;root.add(rolling);
  const marks=Array.from({length:3},()=>{
    const g=group(root),r=new T.Mesh(new T.RingGeometry(.72,.95,32),glow(0xff4a1f,.95));
    g.name='Buoy landing and run';r.rotation.x=-Math.PI/2;g.add(r);
    const lane=new T.InstancedMesh(dangerSpot,glow(0xffffff,.87),Math.max(...w.cannons.map(c=>c.flight.steps)));
    lane.frustumCulled=false;g.add(lane);
    g.visible=false;return {g,lane};
  });
  const reflection=new T.Color();
  const station=group(root,w.boss.x,w.boss.y,w.boss.z),rig=createWardenRig(station),held=buoy(rig.sockets.hand);
  // Water grenade: a clear bright shell of water with an orange cap, cream band and a blinking lamp. Same size as the rules'.
  const shellGeo=new T.SphereGeometry(1,20,14),shellMat=new T.MeshPhongMaterial({color:0x82cbe3,map:flow,emissive:0x0b415b,shininess:80,specular:0xe6fbff,transparent:true,opacity:.82,depthWrite:false});
  const grenade=parent=>{
    const g=group(parent),lamp=glow(0xff3b2c),halo=new T.Mesh(shellGeo,glow(0xffffff,.3));
    g.add(new T.Mesh(shellGeo,shellMat));const heart=new T.Mesh(shellGeo,foam);heart.scale.setScalar(.5);g.add(heart);
    ring(g,cream,0,0,0,.98,.1).rotation.x=Math.PI/2;rod(g,orange,0,.95,0,.42,.34);rod(g,navy,0,1.2,0,.2,.2);
    const m=new T.Mesh(shellGeo,lamp);m.scale.setScalar(.2);m.position.y=1.42;g.add(m,halo);halo.scale.setScalar(1.35);
    composeLocalLeaves(g);
    g.scale.setScalar(w.lob.r);g.visible=false;return {g,lamp,halo};
  };
  const armed=grenade(rig.sockets.hand),lobs=Array.from({length:4},()=>grenade(root)),blast=w.lob.blast;
  // A glazed conveyor let into the paving. It climbs the east bank, goes round the east end of
  // the third terrace and disappears into the Warden's pedestal under the arena deck.
  const magazine=k1.rail.magazine,main=10.67,INLAY=-.02,conduit=group(root);
  const glass=glow(0x37d6f9,.28),feeders=[];
  conduit.name='Terrace magazine line';
  // Skip each intact or ruptured window: the insert owns its own load.
  function line(points,windows){
    const path=new T.CurvePath(),cuts=[];
    for(let i=1;i<points.length;i++){
      const a=new T.Vector3(...points[i-1]),b=new T.Vector3(...points[i]);
      if(windows.has(i))cuts.push({at:path.getLength()+a.distanceTo(b)/2,bay:windows.get(i)});
      path.add(new T.LineCurve3(a,b));
      if(windows.has(i))continue;
      const dir=b.clone().sub(a),length=dir.length(),q=new T.Quaternion().setFromUnitVectors(up,dir.normalize());
      const skin=new T.Mesh(new T.CylinderGeometry(.32,.32,length,12,1,true),glass);
      skin.position.copy(a).lerp(b,.5);skin.quaternion.copy(q);conduit.add(skin);
      for(const k of [-1,1]){
        const bar=rod(conduit,teal,0,0,0,.052,length);
        bar.position.set(k*.31,0,0).applyQuaternion(q).add(skin.position);bar.quaternion.copy(q);
      }
      const n=Math.ceil(length/3);
      for(let j=0;j<n;j++){
        const m=rod(conduit,j?cream:gold,0,0,0,.36,j?.1:.24);
        m.position.copy(a).lerp(b,j/n);m.quaternion.copy(q);
      }
    }
    const length=path.getLength(),n=Math.ceil(length/5);
    const rounds=group(root);
    ball(rounds,0x43dbfd,0,0,0,.245);ring(rounds,cream,0,0,0,.24,.035).rotation.x=Math.PI/2;
    rod(rounds,orange,0,.24,0,.106,.125);
    const m=bake(rounds,4560);
    const balls=new T.InstancedMesh(m.geometry,m.material,n);balls.frustumCulled=false;root.add(balls);
    rounds.visible=false;
    m.geometry.computeBoundingSphere();
    const sphere=m.geometry.boundingSphere;
    const envelope=new T.Box3().setFromPoints(points.map(p=>new T.Vector3(...p))).expandByScalar(sphere.center.length()+sphere.radius+.02);
    const publishBounds=registerExactInstanceFrustum(balls);
    feeders.push({path,balls,length,cuts,envelope,publishBounds});
  }
  const rise=magazine.rise;
  {
    // Keep the original conveyor length and phasing under the new east bay.
    const edge=4.5,back=L.decks.t3[2]-.4,side=-12.6,top=w.boss.y-.3;
    // A recessed return between flanged, separately breakable inserts.
    // The feed wraps over the front lip. Walk level across each low run.
    const {left,right,z}=magazine,points=[[left,Y1-4,-91.76],[left,Y1-4,-91.08],[left,Y1+INLAY,-91.08],[left,Y1+INLAY,z]];
    const windows=new Map();
    for(const b of w.bays){
      const a=b.x-b.half,d=b.x+b.half;
      points.push([a-1.04,Y1+INLAY,z],[a-.28,Y1+rise,z]);
      windows.set(points.length,b);
      points.push([d+.28,Y1+rise,z],[d+1.04,Y1+INLAY,z]);
    }
    points.push([right,Y1+INLAY,z],[right,Y1+INLAY,-110.6],[main,Y1+INLAY,-110.6],
      [main,Y2-.6,-110.6],[main,Y2+INLAY,-110.6],[main,Y2+INLAY,-133.3],[main,Y3-.1,-133.3],[edge,Y3-.1,-134.8],[edge,Y3-.1,back],[side,Y3-.1,back],
      [side,top,back],[side,top,-172.7],[w.boss.x,top,-172.7]);
    line(points,windows);
    for(const k of [-1,1])box(conduit,0x147c69,(left+right)/2,Y1+.045,z+k*.36,right-left,.08,.13);
    box(conduit,navy,(left+right)/2,Y1+.028,z,right-left,.045,.65);
  }
  // Bake once around the float's centre. Keep each pair in a single
  // draw with its own culling bounds, including the run to either stop.
  const stock=new T.Group();
  ball(stock,0x16bce8,0,0,0,.345);
  ring(stock,cream,0,-.008,0,.343,.039).rotation.x=Math.PI/2;
  rod(stock,navy,0,.29,0,.184,.068);
  rod(stock,orange,0,.351,0,.168,.105);
  rod(stock,navy,0,.42,0,.085,.054);
  ball(stock,0x42ffc4,0,.45,0,.068,.054,.068);
  const round=bake(stock,7200);round.material.shininess=85;
  function stockBay(g,pane,shine){
    const load=new T.InstancedMesh(round.geometry,round.material,2);
    load.position.y=rise;load.receiveShadow=true;g.add(load);
    load.boundingSphere=new T.Sphere(new T.Vector3(),magazine.half+.1);
    load.instanceMatrix.setUsage(T.DynamicDrawUsage);
    // A chipped edge and its darker bevel. Trace forks in unrolled
    // glass coordinates, wrapping over the crown and down either face.
    const P=[],C=[],light=new T.Color(0xffffff).toArray(),shade=new T.Color(0x115274).toArray();
    function split(face,width,...points){
      const at=(x,y)=>[x,rise+.463*Math.sin(face+y/.463),.463*Math.cos(face+y/.463)];
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i-1],[u,v]=points[i],l=Math.hypot(v-y,u-x);
        const nx=(y-v)/l,ny=(u-x)/l;
        const a=width*(1-(i-1)/points.length),b=width*(1-i/points.length);
        for(const k of [-1,1]){
          const A=at(x,y),B=at(x+k*nx*a,y+k*ny*a),D=at(u,v),E=at(u+k*nx*b,v+k*ny*b);
          if(k<0)P.push(...A,...B,...E,...A,...E,...D);
          else P.push(...A,...D,...E,...A,...E,...B);
          for(let j=0;j<6;j++)C.push(...(k<0?light:shade));
        }
      }
    }
    for(const face of [0,Math.PI]){
      const chip=[0,0];
      // The upper fork ends at the torn opening, clear of the rising shell.
      if(!face)split(face,.083,chip,[.07,.19],[-.04,.30]);
      else split(face,.083,chip,[.07,.19],[-.04,.38],[.2,.57],[.13,.81],[.28,1.05],[.19,1.25]);
      split(face,.065,chip,[-.31,.06],[-.49,.29],[-.74,.26],[-.99,.51]);
      split(face,.065,chip,[-.22,-.23],[-.4,-.29],[-.52,-.63]);
      split(face,.077,chip,[.2,-.15],[.4,-.08],[.56,-.27],[.89,-.33]);
      split(face,.045,[.07,.19],[.28,.14],[.53,.36],[.84,.41]);
      split(face,.04,[-.49,.29],[-.41,.56],[-.58,.73]);
      split(face,.035,[.4,-.08],[.59,.057],[.75,.01]);
    }
    // Two peeled lips in the same draw as the forks. The dark undersides
    // and broken white edges frame the round above the old silhouette.
    const ice=new T.Color(0x8de6ff).toArray();
    for(const k of [-1,1]){
      const a=[k*.37,rise+.26,.37],b=[k*.37,rise+.26,-.37];
      const c=[k*.68,rise+.57,-.21],d=[k*.49,rise+.75,.09],e=[k*.61,rise+.53,.23];
      P.push(...a,...b,...c,...a,...c,...d,...a,...d,...e);
      C.push(...shade,...shade,...ice,...shade,...ice,...light,...shade,...light,...ice);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(C,3));
    const crack=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
    crack.visible=false;g.add(crack);
    // Cut just the crown from the middle strip of the open cylinder.
    // Its local Y runs west after the quarter turn. Keep the collars fixed.
    const whole=pane.geometry,r=magazine.r;
    const splitPane=new T.CylinderGeometry(r,r,2*magazine.half,20,3,true);
    // Six quads (36 to 144 degrees) in the second row of twenty.
    splitPane.setIndex([...splitPane.index.array].filter((_,i)=>i<22*6||i>=28*6));
    function buckle(chip){
      const cracked=chip!=null;
      crack.visible=cracked;
      pane.geometry=cracked?splitPane:whole;
      if(!cracked){shine.scale.x=2*magazine.half-.3;shine.position.x=0;return}
      // Leave room for the lip at either collar. Break the glint at the
      // opening, keeping the reflection on the longer piece of glass.
      const limit=magazine.half-1,x=crack.position.x=T.MathUtils.clamp(chip,-limit,limit);
      const end=(x>0?-1:1)*(magazine.half-.15);
      shine.scale.x=Math.abs(x-end)-.4;
      shine.position.x=end-Math.sign(end)*shine.scale.x/2;
      const pos=splitPane.attributes.position;
      for(let j=0;j<=20;j++){
        pos.setY(21+j,-x+.37);pos.setY(42+j,-x-.37);
      }
      pos.needsUpdate=true;
    }
    return {load,crack,buckle,poses:[{},{}]};
  }
  function rockStock(v,age){
    const {q,contents}=v,{load,poses}=contents;
    const pressure=q.c.off?1-ease(q.c.offT,0,.4):1;
    if(!pressure&&contents.parked)return 0;
    contents.parked=!pressure;
    // Pack just the east shell into instance zero after the entry shot.
    // Keep the old west pose for the handoff to the live pickup.
    const emptyWest=contents.crack.visible&&q===w.bays[0]?1:0;
    load.count=2-emptyWest;
    const wedged=contents.crack.visible?(q.chip>0?1:0):-1;
    let pulse=0;
    for(let i=emptyWest;i<2;i++){
      const side=i?1:-1,p=poses[i],wave=pressure*Math.sin(w.clock*2.5+v.id*1.9+i*2.4);
      let drive=0,recoil=0;
      if(contents.crack.visible){
        // The nearer round takes the first shove. Different return times
        // give a double knock, then separate, intermittent blows.
        const lag=i===wedged?0:.16,period=1.08+i*.31+v.id*.053;
        const t=Math.max(0,age-lag)%period,hit=t-.19;
        // Accelerate into a hard stop, rebound immediately, drift back.
        drive=pressure*(hit<0?(t/.19)**2:Math.max(0,1-hit/.42)**2);
        recoil=pressure*ease(hit,0,.07)*(1-ease(hit,.07,.32));
        pulse=Math.max(pulse,drive*(.78+.22*Math.sin(age*5+v.id)));
      }
      // The first shove wedges the nearer shell halfway through the seam.
      // Its mate keeps knocking inside until the real second hit.
      const idle=.76+.065*wave;
      if(i===wedged&&!emptyWest){
        const slide=ease(age,0,.15),lift=ease(age,.08,.27);
        p.x=side*idle*(1-slide)+contents.crack.position.x*slide;
        p.roll=-side*(.11*wave+lift*(.32+.19*drive));
        p.y=-.078+.012*wave+lift*(.55+.08*drive);
      }else{
        p.x=side*(idle+(q.half-.41-idle)*drive);
        p.roll=-side*(.72*drive+.4*recoil+.11*wave*(1-drive));
        p.y=-.078+.012*wave+.30*(1-Math.cos(p.roll));
      }
      mat.makeRotationZ(p.roll).setPosition(p.x,p.y,0);
      load.setMatrixAt(i-emptyWest,mat);
    }
    load.instanceMatrix.needsUpdate=true;
    return pulse;
  }
  // Nested steel sleeves withdraw into the two gold collars with the
  // receiver shutter. Share the frame finish and replace the glint at rest.
  function magazineLock(g,material,L){
    // Each collar runs from L+.04 to L+.24. Overlap the seams even
    // at grazing angles, then stow the entire stack inside that span.
    const n=6,pitch=(L+.04)/n;
    const profile=[[.46,0],[.468,0],[.468,.038],[.464,.05],[.464,pitch+.006]];
    const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),20);
    const colors=[],tint=new T.Color();
    for(let i=0;i<geo.attributes.position.count;i++){
      const j=i%profile.length;
      tint.setHex(j<2?navy:j===2?0x91acba:0x354e62).toArray(colors,3*i);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const sleeves=new T.InstancedMesh(geo,material,2*n),mat=new T.Matrix4();
    sleeves.name='East magazine safety sleeves';sleeves.position.y=rise;
    sleeves.castShadow=sleeves.receiveShadow=true;g.add(sleeves);
    sleeves.boundingSphere=new T.Sphere(new T.Vector3(),Math.hypot(L+.24,.52));
    let previous;
    return (pressure,broken)=>{
      material.color.setScalar(.36+.64*pressure);
      // Leave the torn mouths clear through refills and pressure loss.
      const open=broken?1:pressure;
      if(previous===open)return;
      previous=open;
      sleeves.visible=open<1;
      for(let i=0;i<n;i++){
        const x=T.MathUtils.lerp(i*pitch,L+.041+.002*i,open);
        const r=1+i*.02;
        // Turn the lathe axis out along +/-X, scaling only its radius.
        for(const k of [-1,1]){
          mat.set(0,k,0,k*x,-k*r,0,0,0,0,0,r,0,0,0,0,1);
          sleeves.setMatrixAt(i*2+(k>0?1:0),mat);
        }
      }
      sleeves.instanceMatrix.needsUpdate=true;
    };
  }
  // The glass between the gold collars brightens while the aim runs through it.
  const bayViews=[...w.bays,...w.flank.guns.map(c=>c.bay).filter(Boolean)].map((q,id)=>{
    const g=group(root,q.x,q.y,q.z),frame=group(g),L=q.half;if(q.turned)g.rotation.y=Math.PI/2;
    // Recess only the walk-through rooftop sight glass. Down on T1
    // the pane and two collars are solid across their full height.
    if(q.c.roof){g.name='East magazine';g.scale.y=.55}
    const collar=q===w.bays[0]?group(g,0,rise,0):null;
    for(const k of [-1,1]){
      roundedStock(frame,navy,k*(L+.2),.09,0,.5,.18,.74,.04);roundedStock(frame,steel,k*(L+.2),.42,0,.26,.6,.34,.04);
      const hub=k<0&&collar?collar:frame,h=hub===frame?rise:0;
      for(const [x,c,r,d] of [[L+.14,gold,.52,.2],[L+.29,navy,.46,.14]]){const m=rod(hub,c,k*x,h,0,r,d);m.rotation.z=Math.PI/2}
      for(let i=0;i<6;i++){const a=i*Math.PI/3;rod(hub,cream,k*(L+.02),h+.43*Math.sin(a),.43*Math.cos(a),.05,.08).rotation.z=Math.PI/2}
    }
    if(collar)bake(collar);
    // A low hazard kerb under the glass ties the two feet together and marks the width that breaks.
    for(let i=0;i<8;i++)box(frame,i%2?navy:gold,(i-3.5)*L/4,.05,0,L/4,.1,.42);
    const m=bake(frame,collar?5808:7728);m.castShadow=m.receiveShadow=true;
    const skin=new T.MeshBasicMaterial({color:0x6fe6ff,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide});
    const radius=q.c.roof?.45:magazine.r;
    const pane=new T.Mesh(new T.CylinderGeometry(radius,radius,2*L,20,1,true),skin);pane.rotation.z=Math.PI/2;pane.position.y=rise;g.add(pane);
    const lock=q.c.roof?magazineLock(g,m.material,L):null;
    const shine=box(g,0xffffff,0,rise+(q.c.roof?.36:.382),q.c.roof?.22:.235,2*L-.3,.035,.05);
    const contents=q.c===k1?stockBay(g,pane,shine):null;
    if(contents){g.name='Magazine '+(id+1);pane.name='Breakable window '+(id+1)}
    // What is left standing in the collars afterwards.
    const teeth=group(g),tooth=new T.ConeGeometry(.11,.36,3);
    for(const k of [-1,1])for(let i=0;i<7;i++){
      const a=i*.9+(k>0?.3:0),t=part(teeth,tooth,0xbdf3ff,k*(L-.1-.05*(i%3)),rise+.42*Math.sin(a),.42*Math.cos(a));
      t.rotation.z=k*Math.PI/2;t.scale.set(1,.7+.5*(i%3)/2,.35);
    }
    bake(teeth);
    return {q,id,g,skin,pane,shine,lock,teeth,contents,collar,crackedAt:-Infinity,jets:[stream(tube),stream(tube)],hits:0,broken:false};
  });
  const loose=Array.from({length:2*w.bays.length},()=>{const o=grenade(root);o.g.scale.setScalar(.39);return o});
  const entryShade=disc(glow(0x0c1b2c,.35),0,0,0,.39);
  entryShade.visible=false;
  // A torn crown throws water over the back spray. The stream
  // bows out into the walk each time the last round hits its stop.
  const spout=new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(
    new T.Vector3(0,0,0),new T.Vector3(.53,1.84,.38),new T.Vector3(1.44,-1.12,1.86)
  ),12,.092,7,false),water);
  spout.visible=false;root.add(spout);
  bake(conduit,31308);
  stationaryRoot(conduit);
  function spillPose(g,q,p){
    const {bay}=q,side=Math.sign(q.x-bay.x),air=w.supply.air;
    const u=Math.min(1,q.t/air),land=q.t-air;
    // Hand the last visible pose to the real spill. Later refills start
    // at the nozzle as usual. Lose the offset well before collection.
    const start=bayViews[bay.id].contents.poses[(q.entry||side<0)?0:1];
    const blend=bay.t<.22&&start.x!=null?1-ease(q.t,0,q.entry ? .065 : .22):0;
    const dx=blend?blend*(bay.x+start.x-q.from.x):0;
    const dy=blend?blend*(bay.y+rise+start.y-q.from.y):0;
    // Water kicks them up and apart. A short, damped pair of rebounds
    // starts at deck contact, with the shell always clear of the tiles.
    const kick=2*u*(1-u)**2;
    const bounce=land>0&&land<.48?Math.abs(Math.sin(land*Math.PI/.24))*(1-land/.48)**2:0;
    const rock=Math.sin(time*4+q.id)*ease(land,.34,.65);
    if(q.entry){
      // Sail cap-first out of the split. Tumble along the diagonal
      // as the shell skips, then rock upright on the last bounce.
      const roll=4*Math.PI*ease(u,.08,1);
      g.position.set(p.x+dx,p.y+dy+.05*u+.1*bounce+(.05+.045*rock)*ease(land,0,.48),p.z);
      va.set(q.z-q.from.z,0,q.from.x-q.x).normalize();
      g.quaternion.setFromAxisAngle(va,roll+.36*bounce);
      g.rotateZ((blend?blend*start.roll:0)+.12*rock);
      const height=g.position.y-q.y-.39;
      entryShade.visible=u>.32;
      entryShade.position.set(p.x,q.y+.016,p.z);
      entryShade.scale.setScalar(1+.19*height);
      entryShade.material.opacity=.34*ease(u,.32,.56)/(1+height);
      return;
    }
    g.position.set(p.x+dx,p.y+dy+kick+.05*u+.46*bounce+(.05+.045*rock)*ease(land,0,.48),p.z);
    g.rotation.set(side*2*Math.PI*u,0,(blend?blend*start.roll:0)-side*(.65*Math.sin(Math.PI*u)+.42*bounce)+.12*rock);
  }
  function updateBays(dt,blink){
    spout.visible=entryShade.visible=false;
    if(w.wash&&w.clock-w.wash.t<.32&&Math.random()<dt*60)burst(w.wash.x,w.wash.y+.12,w.wash.z,2,1.8);
    for(const v of bayViews){
      const {q,g,skin,pane,shine,teeth,contents,jets}=v,x=q.x,y=q.y+rise*g.scale.y,z=q.z;
      const roof=q.c.roof,live=roof?w.flankLive()&&!q.c.off:!q.c.off;
      const at=(k,h,f)=>q.turned?[x+f,h,z-k]:[x+k,h,z+f]; // k along the pipe, f out of its front
      const chip=q.chip??0;
      if(q.hits>v.hits&&(!roof||q.t<.25)){
        if(contents&&q.broken){
          // Split the same spray budget between the strike and the
          // two open mouths, leaving space above for the actual pair.
          burst(x+chip,y,z,22,5.5);
          for(const side of [-1,1])burst(x+side*(q.half-.26),y,z,12,3.5);
        }else burst(x+chip,y,z,q.broken?46:16,q.broken?5.5:3.4);
        for(let i=0;i<(q.broken?18:7);i++)spark(...at(chip+(Math.random()-.5)*1.4,y,0));
        if(roof)glassBurst(x,y,z,.72);else if(q.broken)glassBurst(x,y,z,1,q);
        else if(q===w.bays[0])glassBurst(x+chip,y+.4,z,.72,q);
      }
      let pulse=0;
      if(contents){
        const cracked=q.hits>0&&!q.broken;
        if(cracked!==contents.crack.visible){
          if(cracked)v.crackedAt=w.clock;
          contents.parked=false; // A later landing can restore an intact, unpowered tube.
          contents.buckle(cracked?chip:null);
        }
        contents.load.visible=!q.broken;
        const age=w.clock-v.crackedAt;
        if(v.collar){
          // The clamp kicks against its seat, then settles on the spring.
          const kick=cracked&&age<.7?Math.sin(age*28)*Math.exp(-age*6):0;
          v.collar.position.x=-.17*kick;v.collar.rotation.x=.46*kick;
        }
        if(!q.broken)pulse=rockStock(v,age);
      }
      v.hits=q.hits;
      const stress=q.hits/q.need,tremble=(q.shake*.09+(q.aimed?.014:0))*Math.sin(time*71);
      const recess=roof?.17:0;
      g.position.set(x+tremble*.5,q.y-recess,z+tremble);
      pane.visible=shine.visible=!q.broken;teeth.visible=q.broken;
      if(v.lock){
        const pressure=q.c.pressure;
        v.lock(pressure,q.broken);
        shine.visible=pane.visible&&pressure>0;
      }
      // Amber while his aim is on it, white the moment the shot is committed. The same language as his aim line.
      const set=q.aimed&&q.c.mode!=='tell';
      skin.color.setHex(set?0xffffff:q.aimed?0xffb52d:0x6fe6ff);
      // Never solid: the rounds inside and the cracks on it have to stay readable through the flash.
      skin.opacity=(q.aimed?(set?.42:.4)+.11*Math.sin(time*15):roof?.21:.34+.05*Math.sin(time*3))+.12*q.shake;
      if(contents)skin.opacity*=q.aimed?.72:.58;
      // Cracked glass spits through the split. A rupture pours from both ends.
      if(live&&!contents&&!q.broken&&stress&&Math.random()<dt*22*stress)burst(...at(chip+(Math.random()-.5)*1.3,y-.3,.3),1,1.1);
      const pressure=roof?(q.c.off?1-ease(q.c.offT,0,1.2):live?1:0):+live;
      const flowing=pressure>0&&q.broken,surge=1+.9*Math.max(0,1-q.t/.7);
      jets.forEach((s,i)=>{
        s.visible=false;
        if(live&&contents?.crack.visible&&(i===1||q===w.bays[0])){
          // Keep the entry shot's back spray. Every window vents towards
          // the front walk, with short surges as the load hits its stops.
          const kick=1-ease(w.clock-v.crackedAt,.11,.48);
          const push=Math.max(kick,pulse),flutter=Math.sin(time*17+v.id+Math.sin(time*7));
          const reach=.86+.07*flutter+.91*push+.29*kick;
          // A rim hit sprays at contact first, then drains from the split.
          const leak=T.MathUtils.lerp(contents.crack.position.x,chip,kick);
          if(i&&q===w.bays[0]){
            spout.visible=true;
            spout.position.set(g.position.x+leak,y+.4,g.position.z);
            spout.scale.set(.72+.55*push,1,.66+.44*push+.055*flutter);
            if(Math.random()<dt*24)burst(x+leak+1.44*spout.scale.x,q.y+.1,z+1.86*spout.scale.z,1,1.3);
            return;
          }
          const end=at(leak-(.19+.29*push)*(chip<0?-1:1),q.y+.06,i?reach:-reach*.8);
          span(s,[g.position.x+leak,y,g.position.z+(i?.44:-.44)],end,(i?.073:.058)+.067*push+.026*kick);
          if(i&&Math.random()<dt*(9+24*push))burst(...end,1,.8+push);
        }
        if(!flowing)return;
        const k=i?1:-1,p=1+.12*Math.sin(time*9+i*2);
        span(s,at(k*(q.half-.1),y-recess,0),at(k*(q.half-.1-.75*p*surge*pressure),q.y+.06,.3*surge*pressure),.17*surge*pressure);
        if(Math.random()<dt*34*pressure)burst(...at(k*(q.half-.85*p),q.y+.12,.25),1,1.5);
      });
    }
    loose.forEach(({g,lamp,halo},i)=>{
      const q=w.kit.loose[i];g.visible=!!q;if(!q)return;
      const p=w.roundAt(q),down=q.t>=w.supply.air,left=w.supply.air+w.supply.rest-q.t;
      if(q.c===k1)spillPose(g,q,p);
      else{
        g.position.set(p.x,p.y+(down?.1+.06*Math.sin(time*4+i):0),p.z);
        g.rotation.set(down?0:q.t*11,0,down?.1*Math.sin(time*3+i):q.t*7);
      }
      lamp.color.setHex(left<2?(blink?0xffffff:0xff3b2c):0x42ffc4);halo.visible=down&&(left<2?blink:Math.sin(time*5)>.2);
      if(!down&&Math.random()<dt*(q.c===k1?28:50))burst(g.position.x,g.position.y,g.position.z,1,1);
    });
  }
  const carried=grenade(root),pointer=glow(0xffb837),dots=Array.from({length:15},()=>{
    const dot=new T.Mesh(new T.SphereGeometry(.073,8,6),pointer);root.add(dot);return dot;
  });
  const reticle=new T.Mesh(new T.RingGeometry(.84,.94,40),pointer);root.add(reticle);
  let handRig=null,wrist=null;
  // Reuse the existing pre- and post-skin hooks for the finale.
  const vault=summitVault(w);
  function poseThrow(rig){
    vault.pose(rig);
    const k=w.kit;
    if(!k.held&&!(k.cast&&k.cast.t<.32))return;
    handRig=rig;wrist??=rig.root.getObjectByName('RightWrist');
    const {arm,elbow}=rig.limbs.find(q=>q.side<0);
    const t=k.cast?ease(k.cast.t,0,.23):0;
    const weight=k.held?ease(w.clock-k.picked,0,.14):1-ease(k.cast.t,.21,.32);
    const blend=(a,b)=>a+(b-a)*weight;
    arm.rotation.x=blend(arm.rotation.x,-.29-1.95*Math.sin(t*Math.PI)-.64*t);
    arm.rotation.z=blend(arm.rotation.z,-1.34+1.14*t);
    elbow.rotation.x=blend(elbow.rotation.x,-.13);
    elbow.rotation.z=blend(elbow.rotation.z,-.81*(1-t));
    rig.body.rotation.y+=weight*(-.12-.24*t);
  }
  function fitGrenade(){
    vault.plant();
    const k=w.kit,g=carried.g;
    if(!handRig||!k.held)return;
    const joint=wrist||handRig.limbs.find(q=>q.side<0).elbow;
    joint.localToWorld(g.position.set(0,wrist?-.31:-.4,0));root.worldToLocal(g.position);g.position.y+=.07;
  }
  const shuttle=new T.Object3D();
  function showKit(){
    const k=w.kit,a=k.aim,g=k.cast,ball=carried.g;
    for(const {path,balls,length,cuts,envelope,publishBounds} of feeders){
      // Keep the pipe on the cliff even from the last stair. Its source
      // stops feeding when the first cannon floods.
      balls.visible=!k1.off||k1.offT<1;
      if(!balls.visible)continue;
      for(let i=0;i<balls.count;i++){
        const u=(i/balls.count+w.clock*4.7/length)%1;
        let scale=k1.off?1-ease(k1.offT,0,1):1;
        for(const {at,bay} of cuts)scale*=ease(Math.abs(u*length-at),bay.half,bay.half+.44);
        shuttle.scale.setScalar(scale);
        shuttle.position.copy(path.getPoint(u));shuttle.quaternion.setFromUnitVectors(up,path.getTangent(u));
        shuttle.updateMatrix();balls.setMatrixAt(i,shuttle.matrix);
      }
      balls.instanceMatrix.needsUpdate=true;publishBounds(envelope);
    }
    // The fuse. It starts at pickup, and the last two seconds are hard to miss.
    const hot=k.held&&k.fuse<2,wink=Math.sin(time*(k.held?8+4.2*(w.supply.fuse-k.fuse):8))>0;
    reticle.visible=!!a;
    pointer.color.setHex(hot&&wink?0xff3b2c:a?.hit?0x39ffc2:0xffb837);
    dots.forEach((m,i)=>{
      m.visible=!!a;if(!a)return;
      m.position.copy(w.point(a,(i+.35)/dots.length));
      m.scale.setScalar(((i+Math.floor(time*19))%5?1:1.6)*(a.q.c.roof?1:1.65));
    });
    if(a){
      reticle.position.copy(a.end);reticle.position.z+=a.panel?.09:a.hit&&!a.bot?.35:0;
      reticle.rotation.set(a.hit&&!a.bot?0:-Math.PI/2,0,0);
      reticle.scale.setScalar(1+.07*Math.sin(time*7));
    }
    ball.visible=!!k.held||!!g;
    if(ball.visible){
      ball.scale.setScalar(.35*(hot&&wink?1.16:1));ball.rotation.x=g?g.t*14:0;
      carried.halo.visible=!!hot&&wink;carried.lamp.color.setHex(k.held?(wink?(hot?0xffffff:a?.hit?0x42ffc4:gold):0xff3b2c):gold);
      if(g)ball.position.copy(w.point(g,Math.min(1,g.t/g.air)));
    }
  }
  // Its floor ring: the outer edge is the exact reach of the burst. The inner ring closes on it as the burst nears.
  // Break only the outside rim into twelve segments. The fuse stays
  // circular and contracts continuously right up to the return deadline.
  const dashed=new T.RingGeometry(blast-.18,blast,60);
  dashed.setIndex(Array.from(dashed.index.array).filter((_,i)=>i%30<18));
  const rings=Array.from({length:4},()=>{
    const g=group(root),mat=glow(0xffa21c,.95),fillMat=glow(0xffab21,.16),q=(geo,m)=>{const o=new T.Mesh(geo,m);o.rotation.x=-Math.PI/2;g.add(o);return o};
    q(dashed,mat);q(new T.CircleGeometry(blast-.16,36),fillMat);const closing=q(new T.RingGeometry(.86,1,40),mat);closing.position.y=.01;
    g.visible=false;return {g,mat,fillMat,closing};
  });
  // A torn impact crown spreads across the indicated blast radius; an
  // expanding thin ripple catches the light on the deck. Airborne impacts
  // retain a separate, brief water envelope (never a flat floor marker).
  const crownGeo=(()=>{const g=new T.BufferGeometry(),p=[],uv=[],i=[],N=40;
    for(let k=0;k<4;k++)for(let j=0;j<=N;j++){const a=j/N*Math.PI*2,edge=.5+.5*Math.sin(j*2.31)+.21*Math.sin(j*.73),r=[.22,.54,.81,.97][k]*(1+.035*Math.sin(a*9)),y=[.02,.12,.48,.07][k]*(k===2?.52+.64*edge:1);p.push(Math.sin(a)*r,y,Math.cos(a)*r);uv.push(j/N*3,k/3);if(k&&j){const n=p.length/3-1,o=n-(N+1);i.push(o-1,o,n,o-1,n,n-1)}}
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(i);return g})();
  const domes=Array.from({length:4},()=>{const m=new T.Mesh(crownGeo,new T.MeshBasicMaterial({map:flow,color:0xd5f5ff,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide})),rim=new T.Mesh(new T.RingGeometry(.86,1,48),glow(0xe2f9ff,.5)),cloud=new T.Mesh(shellGeo,new T.MeshBasicMaterial({color:0xc2ecfa,map:flow,transparent:true,opacity:0,depthWrite:false}));rim.rotation.x=-Math.PI/2;m.visible=rim.visible=cloud.visible=false;root.add(m,rim,cloud);return {m,rim,cloud,t:9,r:1,ground:false}});
  // Smoke and arcs on fried sections, and a soft light on the live ones, big enough to read across the arena.
  const smokeMat=new T.MeshBasicMaterial({color:0x2a2f36,transparent:true,opacity:.42,depthWrite:false}),smoke=new T.InstancedMesh(new T.SphereGeometry(.2,8,6),smokeMat,48),puffs=[];smoke.frustumCulled=false;root.add(smoke);
  const bolts=new T.InstancedMesh(new T.BoxGeometry(.045,.045,1),glow(0xfff3a6),18),bq=new T.Quaternion(),bs=new T.Vector3(),fwd=new T.Vector3(0,0,1);bolts.frustumCulled=false;root.add(bolts);
  const haze=document.createElement('canvas');haze.width=haze.height=64;{const c=haze.getContext('2d'),r=c.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(.35,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=r;c.fillRect(0,0,64,64)}
  const hazeMap=box3.halo.material.map=box1.halo.material.map=new T.CanvasTexture(haze),lights=w.boss.panels.map(q=>{const s=new T.Sprite(new T.SpriteMaterial({map:hazeMap,color:0x45e4ff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));s.position.set(q.x,q.y,q.z+.35);station.add(s);return s});
  const drawBottles=roofBottles(root,w,rig.sockets.hand,lobs.length,hazeMap),drawPanel=contactor(station,w);
  // The back wall and each gun have different sightlines. Never cut a
  // whole hydraulic bank just because the lens has crossed the shutter.
  const manifold=group(root),topY=w.boss.y;
  const rear=summitPortDamage(manifold,w);
  function returnWheel(c,bank,needle){
    const q=c.wheel,to=c.gauge,g=group(root,q.x,q.y,q.z),spokes=group(g,0,-.12,0);
    g.name='West return valve';
    // The recessed rack goes straight to the swivel. One bright slug chases
    // the input up the rack as the jet swings off the tiles onto the gauge.
    const length=q.z-c.z,deck=topY-q.y;
    box(g,navy,0,deck+.041,-length/2,.53,.08,length);
    box(g,teal,0,deck+.09,-length/2,.32,.05,length);
    for(let j=1.32;j<length-.9;j+=.87)box(g,cream,0,deck+.13,-j,.51,.045,.11);
    // The handle seats inside a bolted deck flange until the rack fills.
    // Leave the rack at its original height, including the travelling slug.
    rod(g,navy,0,deck+.036,0,1.07,.072);
    rod(g,teal,0,deck+.072,0,.98,.044);
    for(let i=-3;i<=3;i++){
      const width=2*Math.sqrt(.52-(i*.19)**2);
      box(g,navy,0,deck+.096,i*.19,width,.012,.106);
      box(g,steel,0,deck+.102,i*.19+.05,width,.014,.022);
    }
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      rod(g,steel,.85*Math.sin(a),deck+.1,.85*Math.cos(a),.064,.03);
    }
    ring(spokes,orange,0,0,0,.82,.14).rotation.x=Math.PI/2;
    for(let i=0;i<3;i++)box(spokes,gold,0,0,0,1.52,.14,.15).rotation.y=i*Math.PI/3;
    rod(spokes,cream,0,.035,0,.26,.19);
    rod(spokes,steel,0,-.18,0,.15,.37);
    ball(spokes,cream,.82,.12,0,.17);
    const wheel=bake(spokes);bake(g);
    const lamp=glow(navy);
    rod(spokes,lamp,0,.14,0,.19,.045);
    const flash=box(g,glow(0x8ffffa),0,deck+.16,0,.36,.04,1.12);
    const jet=stream(tube);jet.name='West return stream';
    const glass=glow(0x72faff,.42);
    ring(bank,glass,to.x,to.y,to.z,.67,.077);
    return (dt,pressure)=>{
      const r=w.flank.redirect,k=c.off?1:r?ease(r.t,0,w.flank.turn):0;
      const lift=pressure*(1-ease(k,.68,1));
      spokes.position.y=deck-.21+.613*lift;
      wheel.material.color.setScalar(.38+.62*lift);
      lamp.color.setHex(r?0x68ffee:w.atSwivel(viewer)?0xfffbd9:gold).multiplyScalar(.03+.97*lift);
      spokes.rotation.y=-k*Math.PI*2.7;
      const travel=r?ease(r.t,0,.43):0;
      flash.visible=!!r&&r.t<.43;flash.position.z=-length*travel;
      glass.opacity=r?.37+.59*travel:.37*pressure;
      jet.visible=!!r;
      if(r){
        needle.rotation.z=-1.25-1.48*k;
        const a=c.aim,m=c.muzzle,t=Math.min(1,r.t/.12);
        span(jet,[m.x,m.y,m.z],[m.x+(a.x-m.x)*t,m.y+(a.y-m.y)*t,m.z+(a.z-m.z)*t],.28);
        if(t===1&&Math.random()<dt*50)burst(a.x,a.y,a.z,2,2.6);
      }
      if((k===1&&r||c.off&&c.offT<.88)&&Math.random()<dt*58)spark(to.x,to.y,to.z+.1);
    };
  }
  const portViews=w.flank.guns.map(c=>{
    const {x,y,z,side,bay:b}=c,face=c.act;
    const bank=group(rear.intact),header=group(bank),lines=group(header);
    const foot=group(bank),mount=group(bank),sole=group(bank);
    bank.name='Warden '+c.id+' gun and feed';
    mount.name='Warden '+c.id+' carriage';
    // Clamped risers, header, two return bends into the stationary pedestal.
    const inlet=w.boss.x+side*2.55,wall=w.boss.z-1.02,joint=x+side*2.05;
    const path=new T.CurvePath(),pts=[[joint,0],[joint,4.9],[joint-.55*side,5.45],[inlet+.52*side,5.45],[inlet,4.93],[inlet,1.18],[inlet-side*1.07,1.18]];
    for(let i=1;i<pts.length;i++){
      const [a,h]=pts[i-1],[u,v]=pts[i];
      path.add(new T.LineCurve3(new T.Vector3(a,topY+h,wall),new T.Vector3(u,topY+v,wall)));
    }
    part(lines,roundedFeedElbows(new T.TubeGeometry(path,52,.35,12,false),path,side,inlet,joint,topY,wall),teal,0,0,0);
    for(const a of [inlet,joint])for(const h of [1.45,3.84,4.72]){
      rod(lines,navy,a,topY+h,wall,.449,.22);
      rod(lines,cream,a,topY+h,wall,.458,.077);
    }
    for(let i=1;i<=3;i++){
      const a=inlet+(joint-inlet)*i/4;
      rod(lines,steel,a,topY+5.45,wall,.46,.31).rotation.z=Math.PI/2;
      rod(lines,gold,a,topY+5.45,wall,.465,.13).rotation.z=Math.PI/2;
    }
    rod(lines,navy,joint,topY+.5,wall,.66,1);
    rod(lines,gold,joint,topY+1,wall,.69,.13);
    rod(sole,navy,x,topY+.12,z,.89,.21);
    rod(sole,steel,x,topY+.32,z,.77,.19);
    rod(foot,steel,x,topY+.8675,z,.77,.905);
    rod(foot,navy,x,topY+1.26,z,.89,.21);
    rod(lines,teal,x+side*.96,topY+1,z,.22,2.04).rotation.z=Math.PI/2;
    // A gauge in a brass collar in each feed line.
    const {x:a,y:h}=c.gauge;
    rod(lines,navy,a,h,wall+.24,.68,.44).rotation.x=Math.PI/2;
    rod(lines,cream,a,h,wall+.48,.55,.05).rotation.x=Math.PI/2;
    ring(lines,gold,a,h,wall+.52,.57,.065);
    for(let j=-2;j<=2;j++)box(lines,navy,a+.395*Math.sin(j*.69),h+.395*Math.cos(j*.69),wall+.525,.047,.14,.04).rotation.z=-j*.69;
    const needle=group(header,a,h,wall+.56);
    box(needle,orange,0,.145,0,.07,.46,.044);ball(needle,navy,0,0,0,.094);
    // Park an unfed barrel outboard, low in its carriage. Pivot at the
    // swivel and leave live aim and the spent barrel's slump to the rig.
    const cradle=group(mount,x,0,z);
    const machine=createCannon(group(cradle,-x,0,-z),c);
    // Own the enamel before the port cutaway takes its colour references.
    // The original coat also paints all three live terrace cannons.
    let enamel;
    cradle.traverse(m=>{
      if(m.isMesh&&m.material.isMeshPhongMaterial){
        enamel??=m.material.clone();
        m.material=enamel;
      }
    });
    const headerPaint=bake(lines,11604).material;
    // Satin-painted pressure lines, not a glossy plastic shell. Keep
    // the same vertex palette and pressure tint through the veil clone.
    headerPaint.shininess=29;headerPaint.specular.setHex(0x343e42);
    function park(pressure){
      const idle=c.off||c.aim?0:1-pressure;
      cradle.position.y=-.48*idle;
      cradle.rotation.y=c.side*1.16*idle;
      const power=c.off?1:pressure;
      enamel.color.setRGB(.22+.78*power,.33+.67*power,.47+.53*power);
      headerPaint.color.setScalar(.56+.44*power);
    }
    // Cut the pipework, carriage and low drum independently. The rear
    // shutter can be behind the player's heels even with a clear lens.
    function cutaway(){
      bake(foot);bake(sole);
      const pipes=portCutaway(header),gun=portCutaway(mount),base=portCutaway(foot),rim=portCutaway(sole);
      return (eye,p,active)=>{
        if(!active){pipes(1);gun(1);base(1);rim(1);return}
        const gap=portClearance(eye,p,O,topY,c);
        const clear=ease(gap,0,portFeather);
        pipes(.24+.76*ease(portClearance(eye,p,O,topY,c,true),0,portFeather));
        // Same square and offset as the 2.9 m walkable gun collider.
        // Keep the casting when the sightline starts above the receiver.
        // Even on a low reverse look keep its drum below the player's feet.
        const edge=Math.max(Math.abs(p.x-O-x),Math.abs(p.z-z-.08))-.89;
        const near=1-ease(edge,.32,1.52);
        const room=ease(Math.hypot(eye.x-O-x,eye.z-z),1.5,2.35);
        const high=ease(p.y-topY,2.18,2.87)*ease(eye.y-topY,3.1,3.72);
        const casting=.18+.82*Math.max(clear,near*room*high);
        gun(casting);
        const low=Math.min(eye.y,p.y+.74)-topY;
        // A ground-level approach still needs the outline above the
        // footing, even when the barrel would cover the whole avatar.
        const drum=Math.max(casting,near*room*(.2+.8*ease(low,1.39,1.98)));
        base(Math.max(.34,drum));
        rim(Math.max(drum,ease(low,.45,.7)));
      };
    }
    if(c.wheel)return {c,needle,machine,park,valve:returnWheel(c,header,needle),cut:cutaway()};
    const screen=glow(0x132939),target=group(foot),shutter=group(foot,x,face.y+.79,face.z+.33);
    target.name='East return port';shutter.name='East port armour';
    box(foot,navy,x,face.y,face.z-.065,1.72,1.62,.35,.08);
    for(const k of [-1,1])box(foot,steel,x+.825*k,face.y,face.z+.21,.088,1.59,.31,.025);
    box(target,screen,x,face.y,face.z+.14,1.36,1.21,.045);
    ring(target,orange,x,face.y,face.z+.19,.64,.079);
    ring(target,cream,x,face.y,face.z+.2,.32,.041);
    // Five overlapping slats roll up under the lip. The rings stay
    // behind them, including during the last turn of a spent shutter.
    for(let i=0;i<5;i++){
      box(shutter,0x293f50,0,-.16-i*.31,0,1.58,.318,.088,.024);
      box(shutter,0x425665,0,-.293-i*.31,.046,1.55,.032,.03);
    }
    box(shutter,steel,0,-1.556,.035,1.58,.073,.1);
    const bezel=bake(target),slats=bake(shutter);
    const track=group(root);track.name='East magazine feed';
    box(track,navy,x,topY+.036,b.z,3.62,.071,.92);
    for(const k of [-1,1]){
      rod(track,teal,x+k*1.62,topY+.19,b.z,.224,.82).rotation.z=Math.PI/2;
      ring(track,gold,x+k*1.84,topY+.19,b.z,.236,.045).rotation.y=Math.PI/2;
      // Both ends dive into the deck. The outer branch runs back to
      // the foot of the real east riser, clear of the sight glass.
      rod(track,navy,x+k*2.05,topY+.076,b.z,.31,.17);
      ball(track,teal,x+k*2.05,topY+.17,b.z,.224);
    }
    const crossing=w.boss.z+(x+2.05-w.boss.x)/Math.tan(w.boss.supplies[2].a);
    box(track,navy,x+2.05,topY+.023,crossing,.46,.034,3.25);
    for(const [from,to] of [[z,crossing-1.6],[crossing+1.6,b.z]]){
      const span=to-from;
      box(track,navy,x+2.05,topY+.034,to-span/2,.46,.068,span);
      rod(track,teal,x+2.05,topY+.014,to-span/2,.145,span).rotation.x=Math.PI/2;
      for(let n=.5;n<span;n+=1.5)ring(track,steel,x+2.05,topY+.03,to-n,.16,.036);
      const end=from===z?to:from;
      rod(track,steel,x+2.05,topY+.08,end,.235,.18);
      rod(track,gold,x+2.05,topY+.17,end,.198,.035);
      rod(track,navy,x+2.05,topY+.19,end,.146,.022);
    }
    bake(track,22464);
    // The centre flask flies out. Its neighbours are driven back into
    // the elbows, leaving the broken channel empty between refills.
    const stock=group(track,x,topY+.247,b.z);stock.name='East magazine rounds';
    ball(stock,0x32bddd,0,0,0,.25,.178,.25);
    ring(stock,cream,0,-.015,0,.248,.028).rotation.x=Math.PI/2;
    rod(stock,navy,0,.144,0,.13,.056);
    rod(stock,orange,0,.195,0,.114,.074);
    const round=bake(stock,4800),reserve=[round.clone(),round.clone()];
    stock.add(...reserve);
    return {c,stock,round,reserve,needle,machine,park,screen,shutter,slats,bezel,cut:cutaway()};
  });
  const warning=glow(0xff8742),guide=new T.Mesh(new T.CylinderGeometry(1,1,1,8),warning),jetShot=stream(tube);
  root.add(guide);
  const strikeMark=new T.Mesh(new T.RingGeometry(1.32,1.48,40),warning);root.add(strikeMark);strikeMark.rotation.x=-Math.PI/2;
  const strikeFill=disc(glow(0xff3829,.23),0,topY+.137,0,1.32);
  function updatePorts(dt,blink){
    const gun=w.flank.gun;
    guide.visible=jetShot.visible=strikeMark.visible=strikeFill.visible=false;
    for(const v of portViews){
      const {c,stock,needle,machine,screen}=v,b=c.bay;
      const carrying=w.kit.held?.c===c;
      const spent=c.off?ease(c.offT,.05,.78):0,pressure=c.pressure;
      v.park(pressure);
      machine.update(dt,time,blink,c.off&&c.offT<.55&&blink,false,null,O);
      needle.rotation.z=c.off&&v.valve?-2.73+4.2*spent:
        1.34+.13*spent-pressure*(1.84+.8*c.warn-.045*Math.sin(time*8));
      if(v.valve){v.valve(dt,pressure);continue}
      v.shutter.scale.y=1-.95*pressure;
      v.slats.material.color.setScalar(1-.64*spent);
      v.bezel.material.color.setScalar(.22+.78*pressure);
      screen.color.setHex(carrying?(w.kit.aim?.hit?0x45ffbc:gold):0x57ddff).multiplyScalar(.015+.985*pressure);
      const kick=b.broken?ease(b.t,0,.27):0;
      stock.visible=kick<1;v.round.visible=!b.broken;
      if(stock.visible)v.reserve.forEach((round,i)=>{
        round.position.set((i?1:-1)*(.63+.77*kick),-.067*kick,0);
        round.rotation.z=(i?-1:1)*1.5*kick;
      });
      if(c.off&&c.offT<1.05&&Math.random()<dt*45)spark(c.x,c.act.y,c.act.z+.16);
    }
    if(gun?.aim){
      const q=gun.aim,m=gun.muzzle,set=gun.mode!=='tell';
      warning.color.setHex(gun.bay?.aimed?0x59ffbd:set?0xff4c37:0xffba36);
      strikeMark.visible=!gun.bay?.aimed;
      strikeMark.position.set(q.x,topY+.145,q.z);
      strikeFill.visible=strikeMark.visible&&set;
      strikeFill.position.set(q.x,topY+.137,q.z);
      span(guide,[m.x,m.y,m.z],[q.x,q.y,q.z],set?.06:.032);
      if(gun.mode==='fire'){
        const t=gun.t/w.flank.fire;
        span(jetShot,[m.x,m.y,m.z],[m.x+(q.x-m.x)*t,m.y+(q.y-m.y)*t,m.z+(q.z-m.z)*t],.23);
      }
    }
  }
  // His three water supplies: glazed runs let in flush with the floor, a wide window part way along each. Local +z of each
  // group points out from him, so water runs along -z. pull is their own copy of the water, sped up while he draws on it.
  const pull=flow.clone(),smokedGlass=new T.Color(.14,.18,.21);pull.needsUpdate=true;
  // Compress the moving water texture into a curling band of air, with
  // a deep trough just ahead. Only the liquid under the cover changes.
  function chargeGlass(window,q){
    const {geometry,material}=window,{uv}=geometry.attributes,rest=uv.array.slice();
    const width=q.w*.9,length=q.l/2.4;
    const tint=new T.BufferAttribute(new Float32Array(3*uv.count).fill(1),3);
    geometry.setAttribute('color',tint);material.vertexColors=true;
    uv.setUsage(T.DynamicDrawUsage);tint.setUsage(T.DynamicDrawUsage);
    let active=false;
    return (front,force)=>{
      if(!force&&!active)return;
      active=!!force;
      for(let i=0;i<uv.count;i++){
        const u=rest[2*i],v=rest[2*i+1],x=u/width-.5;
        const curl=Math.sin(17*x+front*9),d=v/length-front+.49*x*x+.056*curl;
        const crest=1-ease(Math.abs(d),.012,.14),wake=1-ease(Math.abs(d+.22),0,.13);
        const foam=force*(crest+.52*wake)*(.82+.18*curl);
        const dark=1-.72*force*(1-ease(Math.abs(d-.15),0,.14));
        tint.setXYZ(i,dark+4.5*foam,dark+1.34*foam,dark+.46*foam);
        uv.setXY(i,u+.19*x*foam,v+.085*foam);
      }
      uv.needsUpdate=tint.needsUpdate=true;
    };
  }
  const foot=w.boss.screen-1.2,supplies=w.boss.supplies.map(q=>{
    const g=group(root,w.boss.x,w.boss.y,w.boss.z),still=group(g),z0=q.far-q.l/2,z1=q.far+q.l/2;g.rotation.y=q.a;g.name='Warden water supply '+(q.id+1);
    const skin=()=>new T.MeshBasicMaterial({map:pull}),down=skin(),feed=skin(),lens=skin();
    const arch=(a,b,width,h,mat,parent=g)=>{
      const geo=new T.PlaneGeometry(width,b-a,16,mat===lens?12:1),{position:p,uv}=geo.attributes;
      for(let i=0;i<p.count;i++){
        const u=uv.getX(i),v=uv.getY(i),theta=(u-.5)*Math.PI;
        p.setXYZ(i,Math.sin(theta)*width/2,.052+h*Math.cos(theta),b-(b-a)*v);
        uv.setXY(i,u*width*.9,v*(b-a)/2.4);
      }
      geo.computeVertexNormals();
      const m=new T.Mesh(geo,mat);parent.add(m);return m;
    };
    for(const [a,b] of [[foot,z0],[z1,q.in]]){
      arch(a,b,.59,.133,a===foot?down:feed);
      box(still,navy,0,.04,(a+b)/2,.91,.08,b-a);
      for(const k of [-1,1])rod(still,teal,k*.348,.067,(a+b)/2,.091,b-a).rotation.x=Math.PI/2;
      for(let z=a+.48;z<b;z+=1.65){
        const band=ring(still,steel,0,.065,z,.36,.066);band.scale.y=.57;
        for(const k of [-1,1])box(still,gold,k*.378,.09,z,.126,.166,.18);
      }
    }
    const glass=group(g),pane=glow(0xe4fdff,.2),glint=glow(0xffffff,.58);
    const window=arch(z0,z1,q.w,.154,lens,glass);window.name='Supply window';
    arch(z0,z1,q.w+.016,.165,pane,glass);
    box(still,navy,0,.032,q.far,q.w,.06,q.l);
    for(const k of [-1,1]){box(still,gold,k*(q.w/2+.09),.035,q.far,.18,.07,q.l+.36);box(still,gold,0,.035,q.far+k*(q.l/2+.09),q.w,.07,.18);for(const e of [-1,1])box(still,navy,k*(q.w/2+.09),.04,q.far+e*(q.l/2+.09),.26,.08,.26)}
    box(still,navy,0,.04,q.in+.2,1.1,.08,.5);
    for(const k of [-1,1]){
      const rim=ring(still,gold,0,.056,q.far+k*q.l/2,q.w/2,.055);rim.scale.y=.247;
      const m=new T.Mesh(new T.BoxGeometry(.056,.01,1.04),glint);m.position.set(k*.37,.207,q.far+k*.68);m.rotation.y=.21;glass.add(m);
    }
    tieRods(still,q);
    const casing=bake(still,q.id===1?25968:23736);
    // What is left of it: a hole, teeth of glass round the rim and long cracks.
    const wreck=group(g,0,0,q.far),hole=new T.Mesh(new T.CircleGeometry(.6,9),glow(0x06141f));hole.rotation.x=-Math.PI/2;hole.position.y=.068;hole.scale.set(1,1.5,1);wreck.add(hole);
    const ice=glow(0xf2feff,.95);
    for(let i=0;i<11;i++){
      const a=i*Math.PI*2/11+.2*Math.sin(i*5),r=.62+.12*Math.sin(i*3),m=new T.Mesh(new T.BoxGeometry(.035,.006,.5+.25*Math.sin(i*7)),ice);
      m.position.set(Math.sin(a)*r*.85,.071,Math.cos(a)*(r+.4));m.rotation.y=a;wreck.add(m);
      const t=new T.Mesh(new T.ConeGeometry(.1,.26,3),ice);t.position.set(Math.sin(a)*.6,.07,Math.cos(a)*.92);t.rotation.set(1.35*Math.cos(a),0,-1.35*Math.sin(a));t.scale.setScalar(.8);wreck.add(t);
    }
    wreck.visible=false;
    stationaryRoot(wreck);
    const rim=glow(0x45e4ff,.9);
    for(const k of [-1,1]){const m=new T.Mesh(new T.BoxGeometry(.112,.07,q.l-.18),rim);m.position.set(k*(q.w/2+.08),.133,q.far);g.add(m)}
    const puddle=disc(glow(0x4fd8ee,.42),q.x,w.boss.y+.05,q.z,2.3);puddle.visible=false;
    return {q,down,feed,glass,ice,pane,glint,lens,casing,wreck,rim,puddle,
      vent:stream(tube),rise:stream(tube),was:false,pressure:0,head:0,churn:chargeGlass(window,q)};
  });
  const beads=new T.InstancedMesh(new T.CircleGeometry(.1,10),glow(0xffffff,.9),supplies.length*(14+bubblesPerPane)),bead=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);beads.frustumCulled=false;root.add(beads);
  // Four short leaks from the loaded seams. Keep the centre clear for
  // the player and the existing red impact warning.
  const leaks=new T.InstancedMesh(new T.SphereGeometry(1,6,4),glow(0x99faff),supplies.length*4*8);
  leaks.name='Supply gasket spray';leaks.frustumCulled=false;root.add(leaks);
  const shardMesh=new T.InstancedMesh(new T.TetrahedronGeometry(.12),glow(0xdffbff,.9),60),shards=[];shardMesh.frustumCulled=false;root.add(shardMesh);
  function glassBurst(x,y,z,size,bay=null){
    const split=bay&&!bay.broken,count=split?8:20;
    for(let j=0;j<count&&shards.length<60;j++){
      const a=Math.random()*7,f=(1.5+Math.random()*3)*size;
      if(bay){
        // Peel strips off both faces along the full tube. Throw the
        // glass across the walk, clear of the rising pair in the middle.
        const side=j%2?1:-1,u=(2*j+1)/count-1;
        shards.push({floor:bay.y,x:x+u*(split ? .44 : bay.half-.26),y:y+.23*Math.sin(a),z:z+side*.35,
          vx:u*2,vy:2.5+Math.random()*3,vz:side*(1+f*.56),r:a,t:.82+Math.random()*.4,sliver:1.4+.7*Math.cos(a)});
      }else{
        shards.push({floor:w.boss.y,x:x+Math.sin(a)*.5,y,z:z+Math.cos(a)*.5,vx:Math.sin(a)*f,vy:(3+Math.random()*3.5)*size,vz:Math.cos(a)*f,r:a,t:.9+Math.random()*.4});
      }
    }
  }
  // The shot: a ball in his hand, a jet up to the rafters, a hanging mass over the ring, then a falling column.
  const orbOf=parent=>{const g=group(parent),a=new T.Mesh(shellGeo,shellMat),b=new T.Mesh(shellGeo,foam);b.scale.setScalar(.55);g.add(b,a);g.visible=false;return g};
  // The rising shot trails several strands of aerated water.
  const fallShape=(strands)=>{const g=new T.BufferGeometry(),P=[],U=[],I=[],N=12,C=10;
    for(let band=0;band<strands;band++)for(let i=0;i<=N;i++)for(let j=0;j<=C;j++){
      const t=i/N,a=j/C*Math.PI*2,b=band*2.39996+t*.6,off=strands===1?0:(.18+.34*t)*(band===0?.3:1),r=(strands===1?.28+.68*t:.12+.14*t)*(1+.12*Math.sin(a*3+t*17+band));
      const k=P.length/3;P.push(Math.sin(a)*r+Math.sin(b)*off,t-.5,Math.cos(a)*r+Math.cos(b)*off);U.push(j/C*1.4,t*3.4);if(i&&j){const o=k-C-1;I.push(o-1,o,k,o-1,k,k-1)}
    }
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g};
  const fallVeil=fallShape(1),fallThreads=fallShape(5),fallOuter=new T.MeshBasicMaterial({map:flow,color:0xc8ebf5,transparent:true,opacity:.45,side:T.DoubleSide,depthWrite:false}),fallFoam=new T.MeshBasicMaterial({map:flow,color:0xf2fdff,transparent:true,opacity:.79,side:T.DoubleSide,depthWrite:false});
  const fallStream=()=>{const g=group(root),a=new T.Mesh(fallVeil,fallOuter.clone()),b=new T.Mesh(fallThreads,fallFoam.clone());g.add(a,b);g.visible=false;return g};
  // Foam filaments travel behind the swept front. No grenade shell,
  // return band or sphere on this gun. Grow out of the actual muzzle.
  const entryTrail=9;
  const slugs=Array.from({length:3},()=>{
    const g=fallStream();g.name='Traverse · aerated water burst';
    const core=new T.Mesh(tube,water);core.scale.set(.59,1,.59);g.add(core);
    return g;
  });
  const full=orbOf(rig.sockets.hand),falls=Array.from({length:4},()=>({ball:orbOf(root),tail:fallStream()}));
  const downpour=downpourView(root,flow,w.rain);
  // Keep the impact boundary on the deck except where it crosses a supply.
  // The arched glass rises to .282 during lock. Drape the rim over its crown
  // and the narrower pipe, keeping the fill below the glass and the XZ radius fixed.
  const runs=w.boss.supplies.map(q=>({q,s:Math.sin(q.a),c:Math.cos(q.a)}));
  function fitRainRim(rim,at){
    const p=rim.attributes.position;
    for(let i=0;i<p.count;i++){
      // RingGeometry is rotated -90 degrees around X.
      const x=at.x+p.getX(i)-w.boss.x,z=at.z-p.getY(i)-w.boss.z;
      let lift=0;
      for(const {q,s,c} of runs){
        const along=x*s+z*c,across=Math.abs(x*c-z*s);
        const pipeGap=Math.max(across-.44,foot-along,along-q.in);
        const paneGap=Math.max(across-q.w/2,Math.abs(along-q.far)-q.l/2);
        lift=Math.max(lift,.11*(1-ease(pipeGap,0,.72)),.21*(1-ease(paneGap,.08,.86)));
      }
      p.setZ(i,lift);
    }
    p.needsUpdate=true;
  }
  const wide=w.rain.blast,landing=Array.from({length:4},()=>{
    const g=group(root),mat=glow(0xffa21c,.95),fillMat=glow(0xff3829,.2),q=(geo,m)=>{const o=new T.Mesh(geo,m);o.rotation.x=-Math.PI/2;g.add(o);return o};
    const rim=new T.RingGeometry(wide-.18,wide,48);
    q(rim,mat);q(new T.CircleGeometry(wide-.18,40),fillMat);
    const rain=new T.InstancedMesh(new T.BoxGeometry(.046,1,.046),foam,14);
    rain.frustumCulled=false;g.add(rain);
    g.visible=false;return {g,mat,fillMat,rain,rim};
  });
  let pulled=0,draw=.18;
  // Flush vault hatches inside the new safety screen. Same warning lamps.
  const ladders=w.gates.map(q=>{
    const g=group(root,q.x-q.out*.96,w.boss.y,q.z),still=group(g);
    box(still,navy,0,.024,0,1.34,.04,1.52);
    for(let i=-2;i<=2;i++)box(still,steel,i*.22,.05,0,.17,.028,1.26);
    for(const k of [-1,1])box(still,gold,0,.054,k*.7,1.29,.04,.075);
    bake(still);
    const lamp=glow(0x7a5a20);for(const k of [-.5,.5]){const m=new T.Mesh(shellGeo,lamp);m.scale.set(.09,.13,.09);m.position.set(q.out*.56,1.38,k);g.add(m);box(g,steel,q.out*.56,.69,k,.07,1.38,.07)}
    const landing=new T.Mesh(new T.RingGeometry(.83,.98,24),glow(orange,.85));
    landing.rotation.x=-Math.PI/2;landing.position.set(q.to.x,w.boss.y+.107,q.to.z);root.add(landing);
    stationaryRoot(g);
    return {q,g,lamp,landing};
  });
  const jacket=seizedCoupling(root,rig,w,hazeMap),showValve=reliefValve(rig.sockets.core,w);
  const elbowAt=new T.Vector3();
  let blown=w.boss.finale.arm,drowned=w.boss.finale.quench,opened=false;
  const updateFinale=(dt,b,blink)=>{
    const F=b.finale,on=F.on&&!w.cleared,hot=on?[1,.6,0][F.quench]:0;
    for(const v of ladders){
      v.landing.visible=!!v.q.due;
      v.landing.scale.setScalar(1+.18*Math.sin(time*8));
      v.lamp.color.setHex(v.q.due?(blink?0xffffff:0xff7a1f):0x7a5a20);v.g.visible=true}
    const j=w.coupling,open=w.jointOpen();
    jacket(w.jointContact(viewer));
    // Pressure escapes through the split, not back through a floor pipe.
    if(open&&!opened){
      burst(j.x,j.y-.58,j.z,15,3.2);
      for(let i=0;i<14;i++)spark(j.x,j.y,j.z);
    }
    opened=open;
    if(open&&Math.random()<dt*12)spark(j.x,j.y+.4,j.z);
    if(F.arm&&!blown){
      burst(j.x,j.y,j.z,38,5.4);
      for(let i=0;i<26;i++)spark(j.x,j.y,j.z);
    }
    rig.sockets.core.getWorldPosition(grip);const cx=grip.x-O,cy=grip.y,cz=grip.z;
    if(hot){
      if(Math.random()<dt*(b.mode==='overload'?80:12*hot))spark(cx+(Math.random()-.5)*.9,cy+(Math.random()-.3)*.8,cz+.3);
      if(puffs.length<48&&Math.random()<dt*(b.mode==='overload'?24:7))puffs.push({x:cx+(Math.random()-.5),y:cy+.9,z:cz-.2,vx:(Math.random()-.5)*.8,vy:1.3+Math.random()*.6,t:0,l:1.1+Math.random()*.6});
    }
    if(rig.joint){
      rig.joint.getWorldPosition(elbowAt);elbowAt.x-=O;
      if(F.arm&&!blown){burst(elbowAt.x,elbowAt.y,elbowAt.z,46,6);for(let i=0;i<50;i++)spark(elbowAt.x,elbowAt.y,elbowAt.z)}
      if(F.arm&&!w.cleared&&station.visible){
        if(Math.random()<dt*(F.t<1.7?80:9))spark(elbowAt.x,elbowAt.y,elbowAt.z);
        if(puffs.length<48&&Math.random()<dt*(F.t<1.7?22:4))puffs.push({x:elbowAt.x,y:elbowAt.y+.2,z:elbowAt.z,vx:(Math.random()-.5)*.5,vy:.9+Math.random()*.4,t:0,l:1.2+Math.random()*.6});
      }
    }
    blown=F.arm;
    if(F.quench>drowned){burst(cx,cy,cz+.4,60,5.5);for(let i=0;i<40;i++)spark(cx,cy,cz+.5)}
    drowned=F.quench;
    // Out of pressure: the last of it leaves him as steam and drips.
    if((b.mode==='quench'||b.mode==='spent'||F.quench>=2&&b.mode==='exposed')&&!w.cleared){
      if(Math.random()<dt*(b.mode==='exposed'?10:40)){
        // As the brace loses pressure, the spray runs off the lower
        // lip. Leave the impact and every drop already in flight alone.
        const drain=b.mode==='spent'?ease(b.t,0,w.last.spent):b.mode==='exposed'?1:0;
        const start=drops.length;
        burst(cx+(Math.random()-.5)*(1-.65*drain),cy-.28*drain,cz+.4-.27*drain,1,1.6);
        if(drain&&drops.length>start)drops[start].vy*=1-1.4*drain;
      }
      if(puffs.length<48&&Math.random()<dt*(b.mode==='exposed'?8:26))puffs.push({x:cx+(Math.random()-.5)*1.4,y:cy+.5,z:cz,vx:(Math.random()-.5)*1.6,vy:1+Math.random(),t:0,l:1.2+Math.random()*.7});
    }
  };
  // Send one crest along the visible pipe into the glass after two
  // empty volleys. Keep its starting side stable for a whole pulse.
  const ripple=new T.Mesh(new T.PlaneGeometry(.52,1.25),glow(0xf2ffff,.92));
  ripple.name='Supply ripple';ripple.rotation.x=-Math.PI/2;ripple.visible=false;root.add(ripple);
  const trail=new T.Mesh(new T.PlaneGeometry(.42,1.9),glow(0xa3ffff,.38));
  trail.position.y=-.68;ripple.add(trail);
  let visiblePane=null,pingPane=null,pingAge=0,startSide=0,pingStart=0;
  const updateSupply=(dt,b,blink)=>{
    // The moving texture stays in the line. Open the throttle only for
    // a real draw, never for a squad volley or a last hand-made attack.
    const pulling=b.mode==='charge',on=w.drawing(),R=w.rain;
    // Still, smoked inspection glass until the broken arm gives the
    // floor circuit its turn. Restore all its usual colours on the recoil.
    const feed=b.hits===0?0:b.hits===1&&b.mode==='hit'?ease(b.t,0,.62):1;
    draw+=((on?(pulling?3.6:1):.18)-draw)*(1-Math.exp(-6*dt));
    pull.offset.y-=dt*draw*.8*feed;pulled+=dt*draw*2.2*feed;
    rig.sockets.core.getWorldPosition(grip);const cx=grip.x-O,cy=grip.y,cz=grip.z;let n=0;
    // Tracking can move on and off a pane before lock. Use the same
    // rectangular glass distance and threshold as the impact, never steer it.
    const preview=on&&pulling&&w.target?.k>0?w.target:null;
    const underRing=q=>!q.dead&&(q.aimed||preview&&w.glassGap(q,preview.x,preview.z)<R.touch);
    const hint=w.emptyVolleys>=2&&on&&!visiblePane?.dead&&!b.supplies.some(underRing)?visiblePane:null;
    if(pingPane!==hint){pingAge=0;pingPane=hint}
    ripple.visible=!!hint;
    if(hint){
      if(!pingAge||pingAge+dt>=1.65)pingStart=startSide;
      pingAge=(pingAge+dt)%1.65;
      const t=Math.min(1,pingAge/.92),z=T.MathUtils.lerp(pingStart,hint.far,t);
      trail.position.y=pingStart>hint.far?-.68:.68;
      ripple.position.set(b.x+Math.sin(hint.a)*z,b.y+.232,b.z+Math.cos(hint.a)*z);
      ripple.rotation.set(-Math.PI/2,hint.a,0,'YXZ');
      const strength=(1-ease(pingAge,.89,1.14))*ease(pingAge,0,.14);
      ripple.material.opacity=.94*strength;trail.material.opacity=.41*strength;
    }
    const bubble=(x,y,z,r)=>{
      va.set(x,b.y+y,z);bs.setScalar(10*r);mat.compose(va,bead,bs);beads.setMatrixAt(n++,mat);
    };
    leaks.count=0;
    const pulse=reducedMotion?.matches ? .65 : .5+.5*Math.sin(w.clock*11);
    supplies.forEach((v,i)=>{
      const {q}=v,t=q.t,s=Math.sin(q.a),c=Math.cos(q.a);
      if(q.dead&&!v.was&&t<.25){
        burst(q.x,b.y+.2,q.z,40,6);glassBurst(q.x,b.y+.2,q.z,1);
      }
      const covered=on&&underRing(q),drain=q.dead?ease(t,.36,2.72):0;
      // The travelling circle raises pressure before overlap. Only the
      // controller's committed, in-range shot can open the seam jets.
      const near=preview&&!preview.set&&!q.dead?1-ease(w.glassGap(q,preview.x,preview.z),R.touch,5):0;
      const locked=on&&q.aimed&&!q.dead;
      // The real draw clock includes the shorter second charge. Wash
      // through the far ferrule before release, even on a missed lock.
      const gust=preview&&!q.dead?preview.k:0,front=1.56*gust-.19;
      const force=ease(gust,0,.2)*(1-ease(gust,.66,.94))*(reducedMotion?.matches ? .55 : 1);
      v.churn(front,force);
      const demand=on&&!q.dead?(covered?1:pulling?.36+.24*b.windup+.25*near:.36):0;
      if(!feed)v.pressure=v.head=0; // A fresh encounter can reuse the same view.
      v.pressure+=(demand-v.pressure)*(1-Math.exp(-dt*(covered?11:5)));
      const pressure=v.pressure;
      v.glint.opacity=.04+.15*feed+.39*pressure;
      v.casing.material.color.setScalar((.68+.32*pressure)*(1-.58*drain)*(.58+.42*feed));
      v.ice.opacity=.95-.69*drain;
      v.was=q.dead;v.glass.visible=!q.dead;v.wreck.visible=q.dead;
      const ping=q===hint?ease(pingAge,.38,.79)*(1-ease(pingAge,1.02,1.56)):0;
      const surge=covered?1:near*(.44+.35*pulse);
      v.rim.color.setRGB(locked?1:.04+.78*ping,.65+.35*surge,1);
      v.rim.opacity=q.dead?0:Math.max(pressure*.55,surge);
      v.glass.position.y=surge*(.028+.037*pulse);
      v.lens.color.setRGB(.24+.33*pressure,.56+.8*pressure,.83+.75*pressure);
      if(feed<1)v.lens.color.lerp(smokedGlass,1-feed);
      v.pane.color.setHex(locked?0xe4fdff:0x00ebff);
      v.pane.opacity=.055*feed+.39*ping+surge*(.31+.24*pulse);
      if(locked)for(const side of [-1,1])for(const end of [-1,1])for(let j=0;j<8;j++){
        const u=(j+(w.clock*19)%1)/8,a=side*(q.w*.5-.4*u),z=end*(1.17-.48*u);
        const h=.16+(.55+.16*pulse)*4*u*(1-u),r=.083-.044*u;
        mat.makeScale(r,r*(1+1.7*Math.abs(1-2*u)),r);
        mat.setPosition(q.x+c*a+s*z,b.y+h,q.z-s*a+c*z);
        leaks.setMatrixAt(leaks.count++,mat);
      }
      // The first spout subsides. The reversal still gets its own
      // full warning, pressure jet and hit volume on a broken window.
      const k=(.16+.27*feed+.66*pressure)*(1-drain);
      // The last slug races back to the pedestal on a real break.
      const flush=q.dead?ease(t,0,.12)*(1-ease(t,.3,.64)):0;
      v.down.color.setRGB(.019+k,.038+k+flush,.06+k+flush);
      v.feed.color.setRGB(.019+k+.55*ping,.038+k+ping,.06+k+ping);
      v.vent.visible=q.dead&&drain<1;
      if(v.vent.visible){
        const h=2.7*Math.exp(-t*.75)*(1-drain)*Math.min(1,t/.1);
        span(v.vent,[q.x,b.y+.05,q.z],[q.x,b.y+.05+h,q.z],.16+.13*Math.min(1,h/2));
        if(Math.random()<dt*55*(1-drain))burst(q.x,b.y+h,q.z,1,2.4);
      }
      v.puddle.visible=q.dead&&drain<1;v.puddle.scale.setScalar(Math.min(1,.2+t*.45));
      v.puddle.material.opacity=.42*(1-drain);
      // While he fills, each live pipe is seen climbing into his chest.
      const fill=on&&pulling&&!q.dead;
      v.head=fill?Math.min(1,b.windup*3):Math.max(0,v.head-dt*5);
      v.rise.visible=v.head>0;
      if(v.rise.visible){const e=v.head,x=b.x+s*foot,z=b.z+c*foot;span(v.rise,[x,b.y+.06,z],[x+(cx-x)*e,b.y+.06+(cy-b.y)*e,z+(cz-z)*e],e*(.07+.07*pressure))}
      const run=q.in-foot;
      if(flush){
        for(let j=0;j<14;j++){
          const r=q.far-q.l/2-(q.far-q.l/2-foot)*(t/.58-j*.013);
          if(r>foot&&r<q.far-q.l/2)bubble(b.x+s*r,.202,b.z+c*r,flush*(.2-.008*j));
        }
      }
      if(feed&&!q.dead&&w.sight!==false){
        const size=feed*(.44+.56*pressure);
        for(let j=0;j<14;j++){
          const r=q.in-(pulled+j*run/14+i)%run,side=.13*Math.sin(j*9);
          bubble(b.x+s*r+c*side,.19,b.z+c*r-s*side,size*(.07+.04*Math.sin(j*5)));
        }
        sightBubbles(v,pulled+i,(x,y,z,r)=>{
          // Gather the same bubbles into the crest, then let them go.
          const d=.5-((x-q.x)*s+(z-q.z)*c)/q.l-front;
          const lift=force*(1-ease(Math.abs(d+.04),.06,.34));
          const drift=d*q.l*.36*lift;
          bubble(x+s*drift,y+.006*lift,z+c*drift,r*(size+1.42*lift));
        });
      }
      // Injury that stays: the part this pipe fed spits sparks and smokes.
      if(!q.dead||w.cleared||!station.visible)return;
      const x=cx+[-1.25,0,.1][i],y=cy+[.75,.35,2][i],z=cz+[-.3,.25,-.1][i];
      if(Math.random()<dt*(t<1.6?70:6))spark(x+(Math.random()-.5)*.5,y,z);
      if(puffs.length<48&&Math.random()<dt*(t<2?14:3))puffs.push({x,y:y+.2,z,vx:(Math.random()-.5)*.5,vy:.8+Math.random()*.4,t:0,l:1.3+Math.random()*.7});
    });
    leaks.visible=leaks.count>0;if(leaks.visible)leaks.instanceMatrix.needsUpdate=true;
    beads.count=n;if(n)beads.instanceMatrix.needsUpdate=true;
    n=0;for(const q of shards){
      q.t-=dt;q.vy-=13*dt;q.x+=q.vx*dt;q.z+=q.vz*dt;q.y=Math.max(q.floor+.09,q.y+q.vy*dt);
      if(q.t<=0)continue;
      if(q.sliver){
        if(q.y<=q.floor+.09){q.vx=q.vz=0;q.t=Math.min(q.t,.14)}
        bs.set(q.sliver,1,.48).multiplyScalar(ease(q.t,0,.18));
      }else bs.setScalar(1.1);
      bq.setFromAxisAngle(fwd,q.r+=dt*9);mat.compose(va.set(q.x,q.y,q.z),bq,bs);shardMesh.setMatrixAt(n++,mat);
    }
    for(let i=shards.length;i--;)if(shards[i].t<=0)shards.splice(i,1);shardMesh.count=n;if(n)shardMesh.instanceMatrix.needsUpdate=true;
    // The last volleys collect entirely in the raised hand. Nothing
    // draws from a shattered pane.
    full.visible=pulling;full.scale.setScalar(.12+.68*b.windup+.04*Math.sin(time*30));
    if(pulling&&Math.random()<dt*45){rig.sockets.hand.getWorldPosition(grip);burst(grip.x-O,grip.y,grip.z,1,1.4)}
    if(b.mode==='dry'&&Math.random()<dt*24){rig.sockets.hand.getWorldPosition(grip);burst(grip.x-O,grip.y,grip.z,1,.5);spark(cx,cy,cz)}
    // Even the quick follow-up (gap + charge) is further apart than
    // fall + tail. A single returning sheet can serve the entire volley.
    let descending=null;
    falls.forEach(({ball,tail},i)=>{
      const q=w.strikes[i];ball.visible=!!q&&!q.landed;tail.visible=false;if(!q)return;
      const top=b.y+R.high,hang=R.rise+R.hang;
      if(q.t<.4){const id='r'+q.id;if(!flung.has(id)){rig.sockets.hand.getWorldPosition(grip);flung.set(id,{x:grip.x-O-q.from.x,y:grip.y-q.from.y,z:grip.z-q.from.z})}}
      const o=flung.get('r'+q.id)??{x:0,y:0,z:0},e=(1-Math.min(1,q.t/.4))**2;
      ball.position.set(q.x+o.x*e,q.y+o.y*e,q.z+o.z*e);
      if(q.t<hang){
        const u=Math.max(0,q.t-.28)/R.rise,u2=Math.min(1,u);ball.scale.setScalar(.55+.32*Math.min(1,q.t/hang));
        if(q.t<R.rise)span(tail,[q.from.x+(q.land.x-q.from.x)*u2,q.from.y+(top-q.from.y)*Math.sin(u2*Math.PI/2),q.from.z+(q.land.z-q.from.z)*u2],[ball.position.x,ball.position.y,ball.position.z],.40);
        if(Math.random()<dt*60)burst(q.x,q.y,q.z,1,1.2);
        // Drips fall into the ring first.
        if(q.t>R.rise*.8&&drops.length<110&&Math.random()<dt*60)drops.push({x:q.land.x+(Math.random()-.5)*1.8,y:q.y-.5,z:q.land.z+(Math.random()-.5)*1.8,vx:0,vy:-3,vz:0,t:.75,s:1.3});
      }else{
        ball.scale.set(.82,1.08,.82);descending=q;
        if(q.landed)flung.delete('r'+q.id);
      }
    });
    downpour(descending,b.y);
    const due=w.strikes.filter(q=>!q.landed);
    landing.forEach(({g,mat:m,fillMat,rain,rim},i)=>{
      const q=due[i],k=q??(i===due.length?w.target:null);g.visible=!!k;if(!k)return;
      const at=q?q.land:k,near=q&&q.t>R.rise,set=!!q||k.set;
      if(g.position.x!==at.x||g.position.z!==at.z)fitRainRim(rim,at);
      g.position.set(at.x,b.y+.1+i*.004,at.z);
      m.color.setHex(near&&blink?0xffcbc0:set?0xff3325:0xff7254);
      fillMat.opacity=near?.49:set?.34:.2;
      const urgency=q?q.t/R.lands:0;
      for(let j=0;j<rain.count;j++){
        const a=j*2*Math.PI/rain.count,t=1-(time*2.65+j*.38197)%1;
        const h=(.5+.58*urgency)*Math.sin(Math.PI*t);
        mat.makeScale(1,h,1).setPosition(1.55*Math.sin(a),h/2+t*(1.8-urgency),1.55*Math.cos(a));
        rain.setMatrixAt(j,mat);
      }
      rain.instanceMatrix.needsUpdate=true;
    });
  };
  let burstId=w.bursts.at(-1)?.id??0,boltT=0,boltN=0;
  // Two thin scuff lines and a trailing wet brush show where the low
  // passes count. The third (long) strike has no pass requirement.
  const sw=w.swing,track=group(station),wipe=glow(0x8ee4f4,.055),scrape=glow(0xe2f1f4,.92);
  const floorArc=(lo,hi,m,len=sw.east-sw.west)=>{
    const g=new T.Mesh(new T.RingGeometry(lo,hi,64,1,-Math.PI/2+sw.west,len),m);
    g.rotation.x=-Math.PI/2;g.position.y=.087;track.add(g);return g;
  };
  const keyline=glow(0x152937,.82);
  floorArc(sw.inner-.12,sw.inner,keyline);floorArc(sw.inner,sw.inner+.17,scrape);
  // The white-water reach is the actual combat deck boundary. The old
  // fixed outer circle falsely implied a dry standing zone behind it.
  function washArc(lo,hi,mat){
    const N=64,P=[],I=[];
    for(let i=0;i<=N;i++){const a=sw.west+(sw.east-sw.west)*i/N,edge=w.washEdge(a);for(const r of [lo(edge),hi(edge)])P.push(Math.sin(a)*r,.088,Math.cos(a)*r);if(i){const k=i*2;I.push(k-2,k-1,k,k,k-1,k+1)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);const m=new T.Mesh(g,mat);track.add(m);return m;
  }
  washArc(e=>e-.20,e=>e-.1,keyline);washArc(e=>e-.33,e=>e-.20,scrape);
  // Separate, diffuse upper-arm shadow, then tight contact under the
  // low forearm. Follow the actual bent links, including the return pass.
  const shadow=[.27,.65].map(opacity=>{
    const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x071423,map:hazeMap,transparent:true,opacity,depthWrite:false}));
    m.rotation.x=-Math.PI/2;m.renderOrder=2;track.add(m);return m;
  });
  function shade(m,u,v,width){
    const x=v.x-u.x,z=v.z-u.z;
    m.position.set((u.x+v.x)*.5,.105,(u.z+v.z)*.5);
    m.rotation.set(-Math.PI/2,Math.atan2(x,z),0,'YXZ');
    m.scale.set(width,Math.hypot(x,z)*1.64,1);
  }
  const sheen=washArc(()=>sw.inner,e=>e-.20,glow(0xd2e5eb,.1));
  const brush=floorArc(sw.inner,sw.reach,wipe,.22);brush.position.y=.092;
  // A high-pressure sheet of water, with a wrinkled blue envelope and a
  // narrow aerated interior. It starts at the short fist/nozzle and is low
  // by the marked inner radius. The last metre tears into separate droplets.
  const sweepJet=group(station);sweepJet.name='Warden low hydraulic water sweep';sweepJet.visible=false;
  const RINGS=24,CROSS=14;
  // Pale aerated flow texture: staggered longitudinal streaks, broken glints
  // and translucent gaps; no opaque blue rope or uniformly glowing beam.
  const jetArt=document.createElement('canvas');jetArt.width=64;jetArt.height=256;
  const jc=jetArt.getContext('2d');jc.fillStyle='rgba(117,189,220,.16)';jc.fillRect(0,0,64,256);
  for(let i=0;i<100;i++){
    const x=(i*37.38)%64,y=(i*97.7)%256,len=12+(i*43)%112,wide=.75+(i%4)*.62;
    for(const dy of [-256,0,256]){const g=jc.createLinearGradient(0,y+dy,0,y+dy+len);g.addColorStop(0,'rgba(233,251,255,0)');g.addColorStop(.24,'rgba(233,251,255,.75)');g.addColorStop(.8,'rgba(211,248,255,.52)');g.addColorStop(1,'rgba(211,248,255,0)');jc.fillStyle=g;jc.fillRect(x,y+dy,wide,len)}
  }
  const jetMap=new T.CanvasTexture(jetArt);jetMap.wrapS=jetMap.wrapT=T.RepeatWrapping;jetMap.colorSpace=T.SRGBColorSpace;
  const jetCoreMap=flow.clone();jetCoreMap.needsUpdate=true;
  function jetSkin(core,near=false){
    const g=new T.BufferGeometry(),pos=new Float32Array((RINGS+1)*(CROSS+1)*3),uv=new Float32Array((RINGS+1)*(CROSS+1)*2),ids=[];
    for(let i=0;i<=RINGS;i++)for(let j=0;j<=CROSS;j++){
      const k=i*(CROSS+1)+j;uv[2*k]=j/CROSS;uv[2*k+1]=i/RINGS*3.2;
      if(i&&j){const a=k-CROSS-2,b=a+1;ids.push(a,b,k,a,k,k-1)}
    }
    g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(ids);
    const m=new T.MeshBasicMaterial({color:core?0xf5ffff:0xc8e9f5,map:core?jetCoreMap:jetMap,transparent:true,opacity:core?.88:.69,depthWrite:false,side:T.DoubleSide});
    const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=core?6:7;mesh.castShadow=false;sweepJet.add(mesh);return {mesh,g,pos,core,near};
  }
  const jetSkins=[jetSkin(false),jetSkin(true),jetSkin(false,true)];
  // Separate puddle highlights and impact spray, not a bent extension of
  // the nozzle stream. Every airborne droplet has its own arc and lifespan.
  const foamCanvas=document.createElement('canvas');foamCanvas.width=foamCanvas.height=64;
  const fc=foamCanvas.getContext('2d'),fg=fc.createRadialGradient(32,32,3,32,32,31);
  fg.addColorStop(0,'rgba(232,249,255,.72)');fg.addColorStop(.38,'rgba(171,225,241,.46)');fg.addColorStop(.72,'rgba(199,239,247,.20)');fg.addColorStop(1,'rgba(199,239,247,0)');
  fc.fillStyle=fg;fc.fillRect(0,0,64,64);const foamTex=new T.CanvasTexture(foamCanvas);foamTex.colorSpace=T.SRGBColorSpace;
  const impacts=[false,true].map(near=>{
    const g=new T.Group();g.name=near?'Close cannon wash impact':'Main cannon stream impact';sweepJet.add(g);
    const foam=new T.Mesh(new T.PlaneGeometry(2.35,2.35),new T.MeshBasicMaterial({map:foamTex,transparent:true,opacity:.68,depthWrite:false,color:0xe1f4ff}));foam.rotation.x=-Math.PI/2;foam.position.y=.058;g.add(foam);
    const waves=Array.from({length:3},(_,i)=>{const mesh=new T.Mesh(new T.RingGeometry(.84,1,28),glow(0xbce5f5,.35));mesh.rotation.x=-Math.PI/2;mesh.position.y=.066+i*.004;g.add(mesh);return mesh});
    return {g,foam,waves,near};
  });
  // Low break of white water spreading independently past the primary
  // contact. Fine foam cells and short disconnected crests flow OUTWARD;
  // the mesh sits on the deck, never bends the airborne pressure jet.
  const washArt=document.createElement('canvas');washArt.width=128;washArt.height=256;
  const wc=washArt.getContext('2d');let salt=173;const rand=()=>{salt=(salt*1664525+1013904223)>>>0;return salt/4294967296};
  wc.fillStyle='rgba(155,214,231,.32)';wc.fillRect(0,0,128,256);
  for(let i=0;i<390;i++){
    const x=rand()*128,y=rand()*256,rx=1.3+rand()*6,ry=.55+rand()*3.4;
    wc.fillStyle='rgba(242,253,255,'+(.24+rand()*.68)+')';
    for(const dy of [-256,0,256]){wc.beginPath();wc.ellipse(x,y+dy,rx,ry,-.3+rand()*.6,0,Math.PI*2);wc.fill()}
  }
  for(let i=0;i<57;i++){
    const x=rand()*128,y=rand()*256,l=4+rand()*16;wc.strokeStyle='rgba(255,255,255,'+(.34+rand()*.56)+')';wc.lineWidth=.8+rand()*2.2;
    for(const dy of [-256,0,256]){wc.beginPath();wc.moveTo(x-l,y+dy);wc.quadraticCurveTo(x,y+dy+rand()*6,x+l,y+dy+rand()*4);wc.stroke()}
  }
  // Porous feathered edges, leaving the high-contrast foam as the readable
  // active hazard and letting the wet tile pattern show between patches.
  wc.globalCompositeOperation='destination-in';
  const edgeMask=wc.createLinearGradient(0,0,128,0);edgeMask.addColorStop(0,'rgba(255,255,255,0)');edgeMask.addColorStop(.12,'rgba(255,255,255,.82)');edgeMask.addColorStop(.26,'rgba(255,255,255,1)');edgeMask.addColorStop(.74,'rgba(255,255,255,1)');edgeMask.addColorStop(.88,'rgba(255,255,255,.82)');edgeMask.addColorStop(1,'rgba(255,255,255,0)');wc.fillStyle=edgeMask;wc.fillRect(0,0,128,256);
  const washMap=new T.CanvasTexture(washArt);washMap.wrapT=T.RepeatWrapping;washMap.colorSpace=T.SRGBColorSpace;
  const WR=32,WC=12,wp=new Float32Array((WR+1)*(WC+1)*3),wu=new Float32Array((WR+1)*(WC+1)*2),wi=[];
  for(let i=0;i<=WR;i++)for(let j=0;j<=WC;j++){const k=i*(WC+1)+j;wu[k*2]=j/WC;wu[k*2+1]=i/WR*3.0;if(i&&j){let a=k-WC-2;wi.push(a,a+1,k,a,k,k-1)}}
  const wg=new T.BufferGeometry();wg.setAttribute('position',new T.BufferAttribute(wp,3).setUsage(T.DynamicDrawUsage));wg.setAttribute('uv',new T.BufferAttribute(wu,2));wg.setIndex(wi);
  const whitewater=new T.Mesh(wg,new T.MeshBasicMaterial({color:0xf5feff,map:washMap,transparent:true,opacity:.89,side:T.DoubleSide,depthWrite:false}));
  whitewater.name='Warden independent rear white-water break';whitewater.frustumCulled=false;whitewater.renderOrder=6;sweepJet.add(whitewater);
  // Three separate low white breaking crests travel through the fan.
  // Their porous/scalloped foam rises briefly then flattens to the deck,
  // rather than looking like a uniform wet lane under the airborne jet.
  const crestArt=document.createElement('canvas');crestArt.width=128;crestArt.height=64;
  const cc=crestArt.getContext('2d'),cg=cc.createLinearGradient(0,0,0,64);
  cg.addColorStop(0,'rgba(219,246,252,0)');cg.addColorStop(.24,'rgba(238,253,255,.48)');cg.addColorStop(.54,'rgba(255,255,255,.92)');cg.addColorStop(.79,'rgba(240,253,255,.62)');cg.addColorStop(1,'rgba(226,250,254,0)');
  cc.fillStyle=cg;cc.fillRect(0,0,128,64);
  for(let i=0;i<90;i++){const x=rand()*128,y=10+rand()*44;cc.fillStyle='rgba(255,255,255,'+(.16+rand()*.57)+')';cc.beginPath();cc.ellipse(x,y,1+rand()*5,.5+rand()*2,0,0,Math.PI*2);cc.fill()}
  cc.globalCompositeOperation='destination-in';const ce=cc.createLinearGradient(0,0,128,0);ce.addColorStop(0,'rgba(255,255,255,0)');ce.addColorStop(.16,'rgba(255,255,255,.95)');ce.addColorStop(.84,'rgba(255,255,255,.95)');ce.addColorStop(1,'rgba(255,255,255,0)');cc.fillStyle=ce;cc.fillRect(0,0,128,64);
  const crestMap=new T.CanvasTexture(crestArt);crestMap.colorSpace=T.SRGBColorSpace;
  const CN=3,CR=4,CW=22,cp=new Float32Array(CN*(CR+1)*(CW+1)*3),cu=new Float32Array(CN*(CR+1)*(CW+1)*2),ci=[];
  for(let n=0;n<CN;n++)for(let i=0;i<=CR;i++)for(let j=0;j<=CW;j++){
    const k=n*(CR+1)*(CW+1)+i*(CW+1)+j;cu[k*2]=j/CW;cu[k*2+1]=i/CR;if(i&&j){const a=k-CW-2;ci.push(a,a+1,k,a,k,k-1)}
  }
  const cgeo=new T.BufferGeometry();cgeo.setAttribute('position',new T.BufferAttribute(cp,3).setUsage(T.DynamicDrawUsage));cgeo.setAttribute('uv',new T.BufferAttribute(cu,2));cgeo.setIndex(ci);
  const crests=new T.Mesh(cgeo,new T.MeshBasicMaterial({color:0xffffff,map:crestMap,transparent:true,opacity:.92,side:T.DoubleSide,depthWrite:false}));
  crests.name='Warden white foam breaking crests';crests.frustumCulled=false;crests.renderOrder=7;sweepJet.add(crests);
  const NSPRAY=88,REARSPRAY=56,impactSpray=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshBasicMaterial({color:0xc9efff,transparent:true,opacity:.75,depthWrite:false}),NSPRAY+REARSPRAY);
  impactSpray.name='Independent ballistic cannon impact droplets';impactSpray.instanceMatrix.setUsage(T.DynamicDrawUsage);impactSpray.frustumCulled=false;impactSpray.renderOrder=8;sweepJet.add(impactSpray);
  const mtx=new T.Matrix4(),sp=new T.Vector3(),ss=new T.Vector3(),sd=new T.Vector3(),sq=new T.Quaternion(),axisY=new T.Vector3(0,1,0);
  const nozzleDelta=[new T.Vector3(),new T.Vector3()],socketPoint=new T.Vector3(),tangent=new T.Vector3(),right=new T.Vector3(),normal=new T.Vector3();
  function updateWaterSweep(b,t){
    const a=b.arm,hot=b.mode==='sweep'&&a.hot;
    sweepJet.visible=hot;if(!hot)return;
    sweepJet.rotation.y=a.a;sweepJet.updateWorldMatrix(true,false);jetMap.offset.y=-t*5.8;jetCoreMap.offset.y=-t*7.2;
    // Use the live model's exact muzzle centres when loaded. The endpoint
    // remains the rules' physical contact point; correct sub-foot pose lag
    // only at the nozzle, not at the impact or near/far collision hazards.
    for(const near of [false,true]){
      const d=nozzleDelta[near?1:0],q=w.waterProfile(0,near),socket=near?rig.under:rig.nozzle;
      d.set(0,0,0);if(socket){socket.getWorldPosition(socketPoint);sweepJet.worldToLocal(socketPoint);d.set(socketPoint.x-q.x,socketPoint.y-q.y,socketPoint.z-q.z)}
    }
    for(const {g,pos,core,near} of jetSkins){
      const width=core?.45:1,height=core?.63:1,d=nozzleDelta[near?1:0];
      for(let i=0;i<=RINGS;i++){
        const u=i/RINGS,q=w.waterProfile(u,near),tail=T.MathUtils.smoothstep(u,.83,1),shiver=Math.sin(u*Math.PI)*(1-tail);
        const pre=w.waterProfile(Math.max(0,u-.01),near),post=w.waterProfile(Math.min(1,u+.01),near),du=Math.min(1,u+.01)-Math.max(0,u-.01);
        tangent.set(post.x-pre.x-d.x*du,post.y-pre.y-d.y*du,post.z-pre.z-d.z*du).normalize();
        right.crossVectors(axisY,tangent).normalize();normal.crossVectors(tangent,right).normalize();
        const cx=q.x+d.x*(1-u)+.018*Math.sin(u*25-t*21)*shiver,cy=q.y+d.y*(1-u)+.015*Math.sin(u*32-t*28)*shiver,cz=q.z+d.z*(1-u);
        const rad=q.width*width,rise=q.rise*height;
        for(let j=0;j<=CROSS;j++){
          const th=j/CROSS*Math.PI*2,k=(i*(CROSS+1)+j)*3,ruffle=1+.07*Math.sin(u*43+th*3-t*28),x=Math.cos(th)*rad*ruffle,y=Math.sin(th)*rise*ruffle;
          pos[k]=cx+right.x*x+normal.x*y;pos[k+1]=cy+right.y*x+normal.y*y;pos[k+2]=cz+right.z*x+normal.z*y;
        }
      }
      g.attributes.position.needsUpdate=true;
    }
    for(const {g,foam,waves,near} of impacts){
      const impact=w.waterProfile(1,near);g.position.set(impact.x,0,impact.z);
      foam.scale.set(near?.70:.94,near?.85:1.04,1);
      waves.forEach((m,i)=>{const u=(t*2.4+i/3)%1,k=.14+u*(near?.80:1.05);m.scale.set(k,k,1);m.material.opacity=.37*(1-u)**1.7});
    }
    // The broad sheet is clipped to the real arena geometry. Three quick
    // rippled crests move downstream with the foam texture and dissolve.
    washMap.offset.y=-t*2.65;
    whitewater.visible=w.backwashProfile(1).end>a.r-1.38+.05;
    if(whitewater.visible)for(let i=0;i<=WR;i++){
      const u=i/WR,p=w.backwashProfile(u),ripple=.5+.5*Math.sin(u*24-t*15),wave=Math.pow(ripple,4);
      for(let j=0;j<=WC;j++){
        const v=j/WC,k=(i*(WC+1)+j)*3,fan=Math.sin(v*Math.PI);
        wp[k]=p.left+(p.right-p.left)*v;
        wp[k+1]=.075+.035*fan+Math.min(p.height-.12,.23)*wave*fan*(.73+.27*Math.sin(v*9+u*8-t*4));
        wp[k+2]=p.z;
      }
    }
    wg.attributes.position.needsUpdate=true;
    crests.visible=whitewater.visible;
    if(crests.visible){
      const first=a.r-1.38,last=w.backwashProfile(1).end,span=Math.max(.01,last-first);
      for(let n=0;n<CN;n++){
        const u=(t*1.33+n/CN)%1,fade=Math.sin(Math.PI*u),center=first+span*u;
        for(let i=0;i<=CR;i++)for(let j=0;j<=CW;j++){
          const v=j/CW,k=(n*(CR+1)*(CW+1)+i*(CW+1)+j)*3,r=i/CR,edge=Math.sin(v*Math.PI);
          // Rounded transverse front with smaller ragged fingers. Clipped
          // to the same floor boundaries as the visible collision fan.
          const z=T.MathUtils.clamp(center+(.72*(r-.58)+.16*Math.sin(v*12+n*1.4+u*8)-.22*(1-edge))*fade,first,last);
          const f=w.backwashProfile((z-first)/span);
          cp[k]=f.left+(f.right-f.left)*v;
          cp[k+1]=.095+(f.height-.10)*Math.sin(r*Math.PI)*edge*fade*(.75+.25*Math.sin(v*17+u*15+n));
          cp[k+2]=z;
        }
      }
      cgeo.attributes.position.needsUpdate=true;
    }

    for(let i=0;i<NSPRAY;i++){
      const near=i>=NSPRAY/2,back=(i%4)===0||near&&i%2===0,seed=(i*0.61803398875)%1,u=(t*(1.8+.65*(i%5)/5)+seed)%1;
      const q=w.sprayProfile(u,near,back),f=(i*0.754877666)%1,side=(f-.5)*2*q.width;
      const size=(.035+(i%7)*.008)*(1-.60*u),lift=(.65+.66*((i*0.381966)%1));
      sp.set(side,q.y*lift+.035*(i%3),q.z);
      sd.set(side*.8,.4*(1-2*u),back?-1:1).normalize();sq.setFromUnitVectors(axisY,sd);ss.set(size,size*(2.1+.8*(1-u)),size);
      mtx.compose(sp,sq,ss);impactSpray.setMatrixAt(i,mtx);
    }
    for(let i=0;i<REARSPRAY;i++){
      const u=(t*(1.05+.43*(i%5)/5)+(i*.61803398875)%1)%1,p=w.backwashProfile(u);
      const v=(i*.754877666)%1,side=p.left+(p.right-p.left)*v;
      const life=Math.sin(u*Math.PI),size=whitewater.visible?(.038+.039*(i%7)/6)*(.35+.65*life):0;
      sp.set(side,.12+(p.height-.1)*Math.pow(Math.abs(Math.sin(u*11.4+i*.8)),2),p.z);
      sd.set(side*.12,.34*Math.sin(u*13+i),1).normalize();sq.setFromUnitVectors(axisY,sd);ss.set(size,size*(2.7-.7*u),size);
      mtx.compose(sp,sq,ss);impactSpray.setMatrixAt(NSPRAY+i,mtx);
    }
    impactSpray.instanceMatrix.needsUpdate=true;
  }

  // The short fist hits a substantial hydraulic crash stop beside the screen.
  // Its grounded steel foot stays in place; the orange shock head bends on impact.
  const post=sw.crash,bumper=group(root,post.x,w.boss.y,post.z);bumper.name='Warden sweep impact bumper';bumper.rotation.y=sw.slam;
  box(bumper,navy,0,.09,0,.94,.18,.98,.05);box(bumper,steel,0,.23,0,.72,.18,.84,.04);
  box(bumper,navy,0,(post.y-.55)/2+.22,.05,.67,post.y-.55,.7,.07);
  for(const x of [-.28,.28])for(const z of [-.3,.3])rod(bumper,cream,x,.34,z,.065,.09);
  const collar=group(bumper,0,post.y-.30,0),buffer=group(collar);collar.name='Deformable crash pad';
  box(collar,steel,0,.31,0,.72,.79,.80,.08);box(buffer,orange,0,.32,-.39,.78,.66,.24,.08);
  const vulnerablePad=glow(0xffb52d,.06),padLamp=new T.Mesh(new T.BoxGeometry(.66,.14,.04),vulnerablePad);padLamp.position.set(0,.28,.43);collar.add(padLamp);
  for(const x of [-.26,.26])box(buffer,gold,x,.32,-.525,.085,.53,.028,.025);
  for(const y of [.15,.5])box(buffer,cream,0,y,-.525,.53,.07,.025,.02);
  const cap=rod(collar,navy,0,.76,0,.28,.10);
  let crash=w.crash?.id??0,shudder=0;
  // Curved splash screen: a solid kerb, clear panels and a gold cap. The kerb hides nothing above the console's skirt.
  const curb=group(station),R=w.boss.screen-.14,N=14,bay=2*R*Math.tan(Math.PI/2/N)+.03;
  const piece=(c,a,y,wide,h,deep)=>{const m=box(curb,c,R*Math.cos(a),y,R*Math.sin(a),wide,h,deep);m.rotation.y=Math.PI/2-a;return m};
  for(let i=0;i<N;i++){
    const a=Math.PI*(i+.5)/N;
    piece(navy,a,.14,bay,.28,.3);piece(i%2?0x097888:cream,a,.52,bay,.5,.22);piece(gold,a,.82,bay,.12,.28);piece(gold,a,1.72,bay,.1,.14);
  }
  for(let i=0;i<=N;i+=2)piece(steel,Math.PI*i/N,1.25,.1,.95,.12);
  for(const k of [-1,1]){box(curb,navy,k*R,.14,-.85,.3,.28,1.7);box(curb,0x097888,k*R,.52,-.85,.22,.5,1.7);box(curb,gold,k*R,.82,-.85,.28,.12,1.7);box(curb,gold,k*R,1.72,-.85,.14,.1,1.7)}
  const guard=bake(curb),railPaint=guard.material,railGhost=railPaint.clone();
  guard.castShadow=false;railGhost.transparent=true;railGhost.depthWrite=false;
  // The upper rail itself lights while the core is open, with the same
  // cutaway as its steel housing. White means the spin is in reach.
  const railLens=new T.Mesh(new T.CylinderGeometry(R+.109,R+.109,.115,N,1,true,-Math.PI/2,Math.PI),glow(gold,.92));
  railLens.position.y=1.72;railLens.name='Guard cap lamps';station.add(railLens);
  const pad=sw.striker;
  // Impact drives a short ram out of the side of the stop, over the open tiles.
  const ram=group(root,post.x,pad.y,post.z),shoe=group(ram),reach=Math.hypot(pad.x-post.x,pad.z-post.z);
  ram.rotation.y=Math.atan2(pad.x-post.x,pad.z-post.z);
  rod(shoe,steel,0,0,-.62,.17,1.27).rotation.x=Math.PI/2;
  for(const [z,r,h,c] of [[-.22,.32,.24,navy],[-.1,.49,.16,gold],[.08,.24,.06,cream]])
    rod(shoe,c,0,0,z,r,h).rotation.x=Math.PI/2;
  bake(shoe);
  // The lit bezel winds down on the moving ram. Its face and the lamp
  // on the stop turn white together when a strike can connect.
  const faceLamp=glow(gold),remaining=new T.Mesh(new T.RingGeometry(.33,.46,60),glow(cream));
  remaining.position.z=.092;remaining.name='Ram pressure gauge';shoe.add(remaining);
  rod(shoe,faceLamp,0,0,.116,.224,.022).rotation.x=Math.PI/2;
  // Repeat the contact light above helmet height on the approach side.
  const stopLamp=box(bumper,faceLamp,-.345,1.96,.05,.045,.16,.5);
  const lockRam=lockingDogs(shoe,sw.time);
  function showRam(b,contact){
    // A blow bottoms the plunger against its stop. On expiry the spring
    // simply winds it back in, with no flash or kick.
    const struck=b.mode==='hit'&&b.hits===1&&b.recoil;
    const u=b.mode==='stuck'?ease(b.t,.05,sw.time.stuck):b.mode==='dazed'?1:
      struck?1-ease(b.t,.035,.155):b.mode==='recover'&&!b.hits?1-ease(b.t,0,.24):0;
    ram.visible=u>0;shoe.position.z=reach*u;
    shoe.scale.z=u;
    lockRam(b,contact,u);
    stopLamp.visible=remaining.visible=b.mode==='dazed';
    remaining.geometry.setDrawRange(0,6*Math.ceil(60*Math.max(0,1-b.t/sw.time.dazed)));
    faceLamp.color.setHex(struck?(b.t<.075?0xffffff:navy):contact?0xffffff:remaining.visible?0xffac17:orange);
    if(contact){vulnerablePad.opacity=1;vulnerablePad.color.copy(faceLamp.color)}
  }
  const panes=new T.Mesh(new T.CylinderGeometry(R,R,.82,N,1,true,-Math.PI/2,Math.PI),glow(0x9fe9f5,.16));panes.position.y=1.28;station.add(panes);
  const drops=[],spray=new T.InstancedMesh(new T.SphereGeometry(.1,7,5),glow(0xd6fbff,.95),120),mat=new T.Matrix4();spray.frustumCulled=false;root.add(spray);
  const embers=new T.InstancedMesh(new T.BoxGeometry(.07,.07,.2),glow(0xffd84a),90),hot=[];embers.frustumCulled=false;root.add(embers);
  // Sample the contact once, before the rig pulls away. The short fan of
  // hot filings runs on the accepted blow's clock, even across dropped frames.
  const contactPoint=new T.Vector3();
  let lastBlow=null;
  function strikeSparks(age,count){
    const n=12;
    count=Math.min(count,embers.instanceMatrix.count-n);
    for(let i=0;i<n;i++){
      const a=i*2.4+.3,u=age/(.24+.045*(i%4));
      if(u>=1)continue;
      const fade=1-u*u,r=.33+1.45*u*(1.6-.6*u);
      bs.set(Math.cos(a),Math.sin(a),.18+.54*Math.sin(3*a)).normalize();
      va.copy(contactPoint).addScaledVector(bs,r);va.y-=4*age*age;
      bq.setFromUnitVectors(fwd,bs);
      mat.compose(va,bq,bs.set(1.24*fade,1.24*fade,(i%2?2.9:1.8)*fade));
      embers.setMatrixAt(count++,mat);
    }
    return count;
  }
  const spark=(x,y,z)=>{if(hot.length<90)hot.push({x,y,z,vx:(Math.random()-.5)*6,vy:2+Math.random()*3,vz:(Math.random()-.5)*6,t:.25+Math.random()*.25})};
  const burst=(x,y,z,n,f)=>{for(let i=0;i<n&&drops.length<120;i++){const a=Math.random()*7,s=f*(.3+Math.random()*.7);drops.push({x,y,z,vx:Math.sin(a)*s,vy:1.4+Math.random()*f,vz:Math.cos(a)*s,t:.4+Math.random()*.35,s:.6+Math.random()*1.2})}};
  const reliefs=shoulderValves(station,w,rig,burst,spark);
  // A roof punch briefly erupts in wet mist and jagged canopy offcuts.
  // Both pools are bounded, reused, and cosmetic (no new collision/hits).
  const ceilingBits=[],CEILING_CAP=56,chipShape=new T.Shape();
  chipShape.moveTo(-.47,-.19);chipShape.lineTo(-.13,-.36);chipShape.lineTo(.43,-.24);chipShape.lineTo(.34,.17);chipShape.lineTo(.02,.31);chipShape.lineTo(-.36,.24);chipShape.closePath();
  const chipGeo=new T.ExtrudeGeometry(chipShape,{depth:.045,bevelEnabled:false,steps:1});chipGeo.translate(0,0,-.022);
  const ceilingChips=new T.InstancedMesh(chipGeo,new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide}),CEILING_CAP);
  ceilingChips.name='Warden torn canopy fragments';ceilingChips.instanceMatrix.setUsage(T.DynamicDrawUsage);ceilingChips.frustumCulled=false;ceilingChips.count=0;root.add(ceilingChips);
  const chipPalette=[0x117d89,0x2897a0,0x197e89,0x76a2ac,0x346c79].map(c=>new T.Color(c));
  const roofPuffs=Array.from({length:4},()=>{
    const g=new T.Group();g.name='Warden roof puncture splash';g.visible=false;root.add(g);
    const rings=[.26,.52].map((r,i)=>{
      const m=new T.Mesh(new T.RingGeometry(r,r+.18,32),glow(0xe6faff,.68));m.rotation.x=-Math.PI/2;m.position.y=i*.05;g.add(m);return m
    });
    const crown=new T.Mesh(new T.CylinderGeometry(.95,.26,.42,18,1,true),glow(0xd0f6ff,.38));crown.position.y=.12;g.add(crown);
    return {g,rings,crown,t:1,dir:1,radius:1};
  });
  const chipM=new T.Matrix4(),chipP=new T.Vector3(),chipS=new T.Vector3(),chipQ=new T.Quaternion(),chipE=new T.Euler();
  let roofGen=-1,lastRoofPunch=0;
  function updateRoofPunch(dt,b){
    const rd=w.roofDamage;if(!rd)return;
    if(roofGen!==rd.generation){roofGen=rd.generation;ceilingBits.length=0;for(const f of roofPuffs){f.g.visible=false;f.t=1}}
    for(const event of rd.events){
      if(event.id<=lastRoofPunch)continue;lastRoofPunch=event.id;
      const dir=event.direction==='up'?1:-1;
      // Even a repeat crossing sprays water; only newly removed canopy
      // generates fragments and the stronger debris burst.
      const f=roofPuffs.reduce((a,b)=>a.t>b.t?a:b);f.t=0;f.dir=dir;f.radius=event.radius;
      f.g.position.set(event.x,event.y,event.z);f.g.visible=true;
      burst(event.x,event.y+dir*.13,event.z,event.added?30:12,event.added?5.8:3.3);
      const count=Math.min(19,Math.ceil(event.added*.64));
      for(let j=0;j<count&&ceilingBits.length<CEILING_CAP;j++){
        const a=Math.random()*Math.PI*2,u=.28+Math.random()*.73,s=event.radius*u,spread=1.4+Math.random()*4;
        ceilingBits.push({x:event.x+Math.cos(a)*s,y:event.y+.10,z:event.z+Math.sin(a)*s,
          vx:Math.cos(a)*spread,vy:dir*(2.3+Math.random()*4.3),vz:Math.sin(a)*spread,
          rx:Math.random()*6,ry:Math.random()*6,rz:Math.random()*6,wx:(Math.random()-.5)*9,wy:(Math.random()-.5)*10,wz:(Math.random()-.5)*8,
          size:.36+Math.random()*.67,t:1.45+Math.random()*.48,color:chipPalette[j%chipPalette.length]})
      }
    }
    for(const f of roofPuffs){
      f.t+=dt;const u=f.t/.48;f.g.visible=u<1;if(!f.g.visible)continue;
      f.g.scale.setScalar(f.radius*(.40+1.35*u));f.rings.forEach((m,i)=>{m.scale.setScalar(1+i*.24);m.material.opacity=(1-u)**1.4*(.68-i*.12)});
      f.crown.scale.set(.85+u*.7,Math.max(.05,1-u*1.3)*f.dir,.85+u*.7);f.crown.material.opacity=.42*(1-u)**1.5;
    }
    let n=0;
    for(let i=ceilingBits.length-1;i>=0;i--){
      const q=ceilingBits[i];q.t-=dt;q.vy-=20*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.rx+=q.wx*dt;q.ry+=q.wy*dt;q.rz+=q.wz*dt;
      if(q.y<=b.y+.14){q.y=b.y+.14;q.vy=0;q.vx*=.8;q.vz*=.8;q.t=Math.min(q.t,.14)}
      if(q.t<=0){ceilingBits.splice(i,1);continue}
      const k=q.size*Math.min(1,q.t/.14);chipP.set(q.x,q.y,q.z);chipQ.setFromEuler(chipE.set(q.rx,q.ry,q.rz));chipS.setScalar(k);
      chipM.compose(chipP,chipQ,chipS);ceilingChips.setMatrixAt(n,chipM);ceilingChips.setColorAt(n,q.color);n++;
    }
    ceilingChips.count=n;if(n){ceilingChips.instanceMatrix.needsUpdate=true;if(ceilingChips.instanceColor)ceilingChips.instanceColor.needsUpdate=true;}
  }
  const finaleScene=summitFinaleView(root,w,rig,{burst,spark,flow});
  const escapeScene=summitEscapeView(root,w);
  let time=0,splash=0;const flung=new Map(),grip=new T.Vector3();
  // Feed the ordinary follow solver a higher endpoint before it tests
  // clearance. Photo mode and rides keep their own lens.
  const ease=T.MathUtils.smoothstep;
  function cutaways(eye,p,follow){
    if(!follow){visiblePane=gateYaw=guardTilt=null;buoyTilt=watch=0;sightReset=undefined}
    // Photo flight skips cinemaCamera. Keep the entry shoes on the same
    // rupture frame as the flying parts whichever lens is in use.
    const cameraSide=rooftop(eye,p,follow&&!w.cinematic.active);
    const spent=follow&&k3.open&&!w.rooftop.arrived&&p.y>Y3-.5&&p.y<k3.pedestal.h+.6;
    fadeSwivel(spent?.06+.94*ease(portClearance(eye,p,O,Y3,k3.pedestal,false,true),0,portFeather):1);
    const clearGuns=follow&&w.rooftop.arrived&&!w.cleared&&p.y>topY-1;
    for(const v of portViews)v.cut(eye,p,clearGuns);
    // Only dissolve the splash rail if looking back out over it with
    // the camera squeezed right up to the screen. The pedestal stays solid.
    const gap=Math.hypot(p.x-O-w.boss.x,p.z-w.boss.z)-w.boss.screen;
    const near=follow&&p.y>w.boss.y-.5?(1-ease(gap,.22,.95))*(1-ease(Math.hypot(eye.x-p.x,eye.z-p.z),.6,2.1)):0;
    railGhost.opacity=1-.84*near;guard.material=near>0?railGhost:railPaint;
    for(const {b,m,opaque,veil,side} of shields){
      let a=1;
      if(follow&&p.y<b.h&&p.y>b.h-Math.max(2,b.thickness+.4)){
        if(!side||b.h>Y3){
          const gap=portClearance(eye,p,O,0,b,false,true);
          a=.09+.91*Math.max(ease(gap,0,portFeather),ease(p.y,b.h-.32,b.h));
        }else{
          // Keep the existing T2 sightlines across the moving decks.
          const t=(b.x-p.x)/(eye.x-p.x);
          if(t>0&&t<1){
            const edge=Math.abs(p.z+(eye.z-p.z)*t-b.z)-b.d/2;
            const y=p.y+(eye.y-p.y)*t;
            a=.16+.84*Math.max(ease(edge,-.15,.54),ease(y,b.h-.3,b.h+.5));
          }
        }
      }
      veil.opacity=a;m.material=a<1?veil:opaque;
    }
    return cameraSide;
  }
  let pocket=0,buoyTilt=0,ridgeTilt=0,gallery=0,portrait=1;
  let climb=0,sight=0,autoSight=0,sightReset;
  const lastStair=k3.flight,stairEast=lastStair.x+lastStair.w/2,steep=new T.Quaternion(),angles=new T.Euler();
  const upperObstacles=[k3.breaker.body,...w.covers.slice(6),...w.gantry.slice(2),
    ...w.joints.flatMap(j=>[j.body,...j.ends])];
  const upperCabinet=[root.getObjectByName('Gantry breaker')],galleries=[root.getObjectByName('Pressure galleries'),
    ...w.joints.map(j=>root.getObjectByName('Pressure glass '+(j.id+1)))];
  const footParts=[...upperCabinet,galleries[0],...w.joints.map(j=>root.getObjectByName('Pressure bank '+j.id)?.parent)];
  const swivelPost=[k3.pedestal];
  let approach=0,autoFlight=0;
  let upperForeground=null,riverBlend=0,riverReset,riverTilt=0;
  // The rotating wheel, projecting handle, cabinet and needle all share
  // this mount. The pipe, stair bars and gun are separate assemblies.
  const valveParts=[root.getObjectByName('Sluice spindle').parent];
  let valveForeground=null;
  // clearArm sweeps from the pivot, even for a panel with a visual
  // cutaway. Raise that probe before contact, leaving the actual look
  // target at the player. Keep all solids in the sweep, including stairs.
  function clearForeground(p,aim,eye,blocks,weight=1){
    let lift=0;
    for(const b of blocks){
      if(b.broken||aim.y>=b.h+.32)continue;
      const dx=Math.max(0,Math.abs(p.x-b.x)-b.w/2),dz=Math.max(0,Math.abs(p.z-b.z)-b.d/2);
      const near=1-ease(Math.hypot(dx,dz),2.6,7);
      lift=Math.max(lift,near*(b.h+.32-aim.y));
    }
    lift*=weight;
    aim.y+=lift;
    eye.y+=Math.min(1.28,lift*.58);
  }
  // How much of the terrace framing applies. East of the ridge it only starts on the terraces themselves, so riding the
  // wheel and stepping off it keep the ordinary follow.
  const along=(x,z)=>ease(x,-40,-36)*Math.max(1-ease(x,-17,-13),ease(-z,90,92)*(1-ease(x,20,26)));
  let viewer;
  let combat=null,roofEpoch=null,watch=0,gateYaw=null,shoulder=0,overhead=0,guardTilt=null;
  // The player's centre can touch the pedestal. Keep the padded camera
  // pivot on the apron, rolling the clearance in before the last step.
  function passGuard(p,aim,eye,{pad,dt,aspect}){
    const dx=eye.x-p.x,dz=eye.z-p.z,dy=eye.y-aim.y;
    const x=p.x-O-w.boss.x,z=p.z-w.boss.z,reach=Math.hypot(dx,dz);
    if(reach<.01)return;
    const radius=w.boss.screen+pad+.025,top=w.boss.solid.h+pad+.025;
    const r=Math.hypot(x,Math.max(z,0)),free=r-radius;
    if(r<.01||(guardTilt==null&&r>12&&free>reach+2))return;
    const length=Math.hypot(reach,dy),start=Math.atan2(dy,reach);
    // Ease out along the normal. At contact this leaves room for both
    // the near plane and the short horizontal part of a rising arm.
    const near=Math.max(0,1.34-free)**2/3;
    if(near){
      aim.x+=near*x/r;aim.z+=near*Math.max(z,0)/r;
    }
    // Round the open side without turning the controls with the boom.
    const across=-Math.sign(dx)*x,angle=Math.atan2(dz,Math.abs(dx));
    const side=ease(across,.25,2)*ease(angle,-1.46,-.12)*ease(Math.abs(dx)/reach,0,.34)*
      (1-ease(r,7,12))*(1-ease(aim.y+dy*free/reach,top,top+1));
    const gap=Math.asin(Math.min(1,radius/(Math.hypot(x,z)+near)))-Math.atan2(z,across)-angle;
    // A narrow lens has less room for a sideways pass.
    const turn=.54+.36*ease(aspect,.6,1.5);
    shoulder=Math.sign(dx)*side*turn*ease(gap,-.55,1.02);
    const yaw=Math.atan2(dx,dz)-shoulder,ux=Math.sin(yaw),uz=Math.cos(yaw);
    // Project onto the tangent plane at the closest point on the D.
    // Either end can be the silhouette, including on its straight flank.
    const feather=.42+.7*ease(-angle,.15,1.2);
    function arc(a,b,R){
      const d=Math.hypot(a,b);
      return Math.atan2(-a*ux-b*uz,Math.abs(a*uz-b*ux))-Math.acos(Math.min(1,R/d));
    }
    const a=aim.x-O-w.boss.x,b=aim.z-w.boss.z;
    const toward=-(x*ux+Math.max(0,z)*uz)/r;
    const margin=Math.max(arc(a,b,radius),arc(a,b+w.boss.solid.d-w.boss.screen,radius));
    // Allow less of the pivot offset when close. The line from the
    // helmet to the eye has gained only part of it at the top of the guard.
    const tight=1-ease(free,-.15,1.35);
    const weight=Math.max(ease(margin,-feather,0),ease(toward-1.6*(r-w.boss.screen),-.48,.08));
    const slope=Math.atan2((top-aim.y)*Math.max(.5,toward),free+near*(1-.56*tight));
    let lift=Math.max(0,slope-start)*weight*(1-ease(free,.8*reach,reach));
    // The impact bumper protrudes past the screen. Cover the sightline
    // from the player as well as the shifted, padded pivot.
    function bumper(X,Z){
      const R=Math.hypot(.36+pad,.42+pad),d=Math.hypot(X,Z)-R;
      const slope=Math.atan2(topY+post.y+.35+pad-aim.y,Math.max(.04,d));
      const blend=Math.max(feather,.94-.30*Math.max(0,d));
      return Math.max(0,slope-start)*ease(arc(X,Z,R),-blend,0)*(1-ease(d,.8*reach,reach));
    }
    lift=Math.max(lift,bumper(p.x-O-post.x,p.z-post.z));
    if(near)lift=Math.max(lift,bumper(aim.x-O-post.x,aim.z-post.z));
    // Rise before the swept test. Ease the elevation floor back down
    // without storing yaw or adding a second lift to a manual tilt.
    if(guardTilt!=null&&guardTilt>start+lift){
      const above=guardTilt-start;
      lift=Math.max(lift,above-Math.min(2*dt,above*(1-Math.exp(-9*dt))));
    }
    if(lift<.0001)lift=0;
    guardTilt=lift?start+lift:null;
    if(!shoulder&&!lift)return;
    const tilt=Math.min(1.564,start+lift),arm=Math.cos(tilt)*length;
    const push=ease(lift,0,.6);
    eye.set(p.x+push*(aim.x-p.x)+arm*ux,aim.y+Math.sin(tilt)*length,p.z+push*(aim.z-p.z)+arm*uz);
    overhead=ease(tilt,.25,.95)*ease(lift,0,.25);
  }
  function composeGuard(camera,p,orbit,pitch,dt,level){
    const edge=Math.atan(Math.tan((combat.fov??camera.fov)*Math.PI/360)*camera.aspect);
    if(shoulder)camera.rotateOnWorldAxis(up,Math.min(.38,.64*edge)*shoulder);
    if(overhead){
      // Maintain a defined bearing above the helmet. Retain the input
      // pitch even where clearance leaves very little vertical travel.
      const a=camera.position;
      const tilt=Math.atan2(a.y-p.y-.85,Math.hypot(a.x-p.x,a.z-p.z));
      const back=-((p.x-O-w.boss.x)*Math.sin(orbit)+(p.z-w.boss.z)*Math.cos(orbit));
      const room=ease(back,3,6);
      const look=Math.min(1.47+.085*pitch,tilt+.27*room+.18*(pitch-.13));
      steep.setFromEuler(angles.set(-look,orbit-.34*shoulder,0,'YXZ'));
      camera.quaternion.slerp(steep,overhead);
    }
    // Share the frame during the vault too. Measure against the normal
    // lens so opening it cannot feed back into the pan. Keep the same
    // shoulder as the player retreats through the edge of the picture.
    let extra=0;
    if(!w.waves.on)gateYaw=null;
    else if(w.gates.some(g=>g.due===2))gateYaw=orbit;
    if(gateYaw!=null&&level&&overhead<.55&&!combat.manual){
      const a=camera.position;
      const parked=1-ease(Math.abs(orbit-gateYaw),.04,.22);
      camera.getWorldDirection(va);
      const forward=Math.atan2(va.x,-va.z);
      const bearing=q=>{
        const delta=Math.atan2(q.x+O-a.x,a.z-q.z)-forward;
        return Math.atan2(Math.sin(delta),Math.cos(delta));
      };
      const error=bearing(w.boss),side=Math.sign(error);
      let limit=Math.min(.29,edge*.55);
      // Reserve the opposite edge for the live landing footprint.
      for(const g of w.gates)if(g.due===2)
        limit=Math.min(limit,Math.max(0,edge*.86+side*bearing(g.to)));
      const share=parked*level*(1-ease(overhead,0,.55))*(1-ease(Math.abs(shoulder),0,.62));
      extra=share*side*Math.min(limit,Math.max(0,Math.abs(error)-edge+.18))*(1-ease(Math.abs(error),1.32,1.65));
    }
    dt=Math.min(.05,dt);
    watch+=T.MathUtils.clamp((extra-watch)*(1-Math.exp(-6*dt)),-.75*dt,.75*dt);
    if(Math.abs(watch)>.001)camera.rotateOnWorldAxis(up,-watch);
  }
  function frame(p,aim,eye,pitch,guard,river,follow){
    // A checkpoint restore may jump straight back into follow.
    if(guard&&roofEpoch!==w.rooftop.epoch){
      roofEpoch=w.rooftop.epoch;gateYaw=null;watch=0;
    }
    combat=guard;
    overhead=shoulder=0;
    viewer=p;
    pocket=ridgeTilt=gallery=riverTilt=climb=sight=approach=0;upperForeground=valveForeground=null;
    if(!river)riverBlend=0;
    const x=p.x-O,z=p.z,level=w.boss.y;
    if(!w.d.active||x< -43||x>26||x> -12&&z> -90||z> -70||z< -176)return;
    // Extend the user's orbit on the climb only, before the swept boom.
    // Blend out on the upper flight so the roof has its normal follow.
    const wide=ease(z,-155,-147)*(1-ease(z,-81,-76))*ease(p.y,25,27)*along(x,z);
    // Hold the near pipe and the raised rail together in the terrace framing.
    const vista=portrait*wide*ease(p.y,Y1-2.6,Y1-.4)*(1-ease(p.y,Y2-1.6,Y2))*ease(-z,89,93)*ease(z,-111.5,-108.5);
    // Keep the launch framing through a miss. Blending out the crossing
    // stretch in the last metre of a fall used to pull the eye in sharply.
    const deck=river?Y2:p.y;
    const crossing=ease(deck,Y2-1,Y2)*ease(z,-155,-149)*(1-ease(z,-113,-109));
    // Pull back while the side panels wake, then ease in on the final short.
    const [west,centre,east]=w.boss.panels;
    const flanking=w.boss.hits===1&&centre.dead&&p.y>=level-.45?
      ease(centre.t,0,.72)*(west.dead&&east.dead?1-ease(Math.min(west.t,east.t),0,.72):1):0;
    const stretch=1+.34*wide+.52*vista+.25*crossing+.32*flanking;
    eye.y+=2.58*flanking;
    eye.x=p.x+(eye.x-p.x)*stretch;eye.z=p.z+(eye.z-p.z)*stretch;
    eye.y=deck+(eye.y-deck)*stretch;
    // Keep the opening eye north of the leaves until there is clearance.
    const bank=ease(deck,Y2-2,Y2)*(1-ease(z,-111,-107))*ease(z,-135,-131);
    const ridge=ease(z,-90,-85)*(1-ease(z,-76,-70))*ease(x,-34,-31)*(1-ease(x,-26,-23));
    if(ridge&&eye.z>p.z){
      const dz=eye.z-p.z;
      const scale=1-ridge*Math.max(0,1-Math.max(7.77,-76.6-z)/dz);
      eye.x=p.x+(eye.x-p.x)*scale;eye.z=p.z+dz*scale;
      eye.y=p.y+(eye.y-p.y)*(1-ridge*(1-1/stretch));
      ridgeTilt=ridge*ease(dz,2,5)*(1-ease(Math.abs(pitch-.13),.06,.28));
    }
    const first=ease(p.y,Y1-1,Y1)*(1-ease(z,-92,-88))*ease(z,-111,-107);
    const third=ease(p.y,Y3-1,Y3)*(1-ease(z,-134,-130))*ease(z,-155,-150);
    // Use progress along F4 here. A height-only blend on the final
    // metre used to apply much of the rail lift in a single tread.
    const crest=k3.open&&!w.rooftop.arrived&&Math.abs(p.x-lastStair.x)<lastStair.w/2+.3;
    const roof=crest?ease(p.y,level-4,level-2.6)*(1-ease(z,lastStair.z1,lastStair.z1+3.5)):
      ease(p.y,level-1,level)*(1-ease(z,-155,-151));
    const rail=roof*(1-ease(Math.min(x+41.4,-13.2-x,-154.8-z,z+174.3),1,5));
    // Lift the pivot itself clear of the short cover. Ease off when
    // deliberately looking skyward, or when already looking down.
    const free=ease(pitch,-.42,0)*(1-ease(pitch,.48,1));
    aim.y+=free*(.87*(first+third)+.52*rail+.64*bank+.56*ridge);
    eye.y+=free*(3.95*first+4.85*third+4.35*bank+1.42*ridge+
      1.25*wide*(1-ridge)+1.3*vista+roof*(.65+1.95*rail));
    // Keep the far catwalk and the water exit legible below the orbit.
    gallery=third*free*ease(p.y,Y3+.9,Y3+3.4)*ease(x,-6,5);
    eye.y+=2.2*gallery;
    // Look further down into the two gaps. Use the approach along the
    // deck, not jump height, so the landing stays put through the apex.
    if(third&&x>-6&&x<14&&!guard&&follow){
      const high=w.joints[1],level=1-ease(Math.abs(pitch-.13),.08,.36);
      const zoom=ease(follow.cameraDistance,3.5,8);
      const auto=follow.wardenManual?0:1;
      if(sightReset!==follow.resetId){sightReset=follow.resetId;autoSight=auto}
      autoSight+=(auto-autoSight)*(1-Math.exp(-Math.min(.05,follow.elapsed)*8));
      climb=third*level*zoom*ease(autoSight,.03,.97)*ease(x,-6,2)*(1-ease(x,10,14));
      const pipe=ease(high.z-z,-7.5,-1)*(1-ease(high.z-z,2,6));
      const live=high.dead?1-ease(high.t,0,1.2):1;
      sight=climb*pipe*live*ease(p.y,Y3+.2,Y3+3)*ease(x,2,5);
      eye.y+=2.3*climb+.7*sight;
      // Extend only this end of the existing orbit, before clearArm.
      eye.x+=(eye.x-p.x)*.15*sight;
      eye.z+=(eye.z-p.z)*.15*sight;
    }
    if(first&&p.y>=Y1-.1)clearForeground(p,aim,eye,k1.rail.shields);
    // At the angled chest the player can touch the casting while the
    // padded probe starts inside it. Lift only the sweep origin, never
    // the look target or requested eye. Keep testing the full segment.
    if(follow?.health&&!follow.death&&!follow.finale&&!river&&p.y>=Y2-.16&&p.y<Y2+3){
      const box=k2.valve.body,dist=Math.hypot(p.x-box.x,z-box.z);
      if(dist<5){
        aim.y+=(1-ease(dist,2.7,5))*Math.max(0,box.h+.32-aim.y);
        valveForeground=valveParts;
      }
    }
    if(third&&p.y>=Y3-.1&&p.y<Y3+5.3){
      clearForeground(p,aim,eye,upperObstacles);
      const box=k3.breaker.body,middle=w.gantry[2];
      if(Math.hypot(p.x-box.x,z-box.z)<5.5)upperForeground=upperCabinet;
      else if(p.x>middle.x-middle.w/2-5.5||Math.abs(p.x-w.gantry[0].x)<w.gantry[0].w/2+5.5)upperForeground=galleries;
    }
    // The spent swivel stands directly behind the walk from the button.
    // Clear its top with the probe before the normal padded arm test.
    // Look and steering remain on the player's orbit.
    if(k3.open&&!w.rooftop.arrived&&follow?.health&&!follow.death&&!follow.finale){
      const f=lastStair,side=Math.abs(p.x-f.x);
      const near=ease(p.y,Y3-.5,Y3)*ease(z,f.z1,f.z1+4)*(1-ease(z,f.z0+3,f.z0+7))*(1-ease(side,6,9));
      if(near){
        const reveal=ease(k3.openT,0,.8);
        const auto=follow.wardenManual?0:1;
        autoFlight+=(auto-autoFlight)*(1-Math.exp(-Math.min(.05,follow.elapsed)*8));
        approach=near*reveal*autoFlight*free*ease(eye.z-z,1,5);
        if(p.y<k3.pedestal.h+.6){
          clearForeground(p,aim,eye,swivelPost,near*ease(k3.openT,0,.35));
          upperForeground=footParts;
        }
        eye.y+=1.42*approach;
        // The shortest slider setting otherwise aims almost straight down.
        const widen=approach*Math.max(0,6.35/follow.cameraDistance-1);
        eye.x+=(eye.x-p.x)*widen;eye.z+=(eye.z-p.z)*widen;
      }
    }
    const swim=ease(p.y,31,33)*(1-ease(p.y,34,36.5))*ease(z,-135,-132)*(1-ease(z,-112,-111));
    if(river){
      // Sweep from just above the highest moving grid, still testing
      // the full padded arm. Keep the look target down at swim height.
      // Use the existing damped follow centre to absorb entry heave.
      const {cx,cy,cz,angle,cameraDistance}=river;
      // The fall can cross the whole band in a quarter second. Limit
      // the blend going in; on the way up follow the actual ladder travel.
      const depth=T.MathUtils.clamp((Y2-.05-p.y)/3.1,0,1);
      if(riverReset!==river.resetId){riverReset=river.resetId;riverBlend=depth}
      riverBlend=Math.min(depth,riverBlend+1.28*Math.min(.05,river.elapsed));
      const wet=ease(riverBlend,0,1);
      // Rise over the front fence and the lip on the camera side.
      const front=L.channel.z1-z,side=L.channel.x1-x;
      const lip=(1-ease(front,.7,6.4))*ease(Math.cos(angle),0,.75);
      const bankSide=(1-ease(side,0,4))*ease(Math.sin(angle),0,.75);
      const tilt=T.MathUtils.lerp(.87+.55*(pitch-.13)+.25*bankSide,1.46+.09*pitch,lip);
      // Trade the uphill lead for a little room on the return side.
      // Stop short of vertical, even at the limit of manual pitch.
      riverTilt=wet*(.103+.085*(1-ease(tilt,1.27,1.46)));
      const radius=Math.max(7,cameraDistance*1.39),reach=radius*Math.cos(tilt);
      eye.x+=(cx+reach*Math.sin(angle)-eye.x)*wet;
      eye.z+=(cz+reach*Math.cos(angle)-eye.z)*wet;
      eye.y+=Math.max(0,Y2+.85-cy)*(stretch-.55)*ease(depth,0,.4);
      eye.y+=(cy+radius*Math.sin(tilt)-eye.y)*wet;
      aim.y=Math.max(aim.y,Y2+.43);
    }else{
      eye.y+=5.5*swim*free;aim.y+=.46*swim*free;
    }
    // Low beside the third flight, see past the stringer on the way
    // back to the entrance. Keep the actual treads and manual orbit free.
    const flight=k2.flight,offset=p.x-flight.x,edge=Math.abs(offset)-flight.w/2;
    const beside=ease(edge,-.08,.24)*(1-ease(edge,.6,3.4))*ease(flight.z0-z,0,3)*
      ease(z,flight.z1-.6,flight.z1)*ease(p.y,Y2-.3,Y2)*(1-ease(p.y,Y2+2,Y2+4))*
      ease(eye.z-p.z,2,7)*free;
    aim.x+=.38*beside*Math.sign(offset);
    eye.x+=3.4*beside*Math.sign(offset);
    eye.y+=4.8*beside;
    // Beside the stair the wall and solid stair bank can pinch both
    // near-plane corners. Lean the pivot into clear air and lift the eye
    // BEFORE the normal swept boom test. Leave the climb itself alone.
    const side=p.x-stairEast,depth=lastStair.z0-z;
    // The terrace is open east of this flight, so only the stair's own side needs it.
    pocket=ease(side,-.22,.08)*(1-ease(side,.9,2.2))*ease(depth,.2,6.8)*
      (1-ease(p.y-Y3,2.5,5.1))*ease(p.y-Y3,-.5,0)*ease(z,lastStair.z1-.4,lastStair.z1);
    if(pocket){
      aim.x+=.42*pocket;aim.z+=.54*pocket;
      eye.x+=pocket*(p.x+1.6+(eye.x-p.x)*.14-eye.x);
      eye.z+=pocket*(p.z+depth*.51+(eye.z-p.z)*.14-eye.z);
      eye.y+=pocket*(p.y+7.2+depth*.62-eye.y);
    }
    if(guard)passGuard(p,aim,eye,guard);
    // Wheel occlusion now cuts out its art instead of pushing the camera off the orbit.
  }
  // A wave can put the pedestal directly behind the camera. Spend the
  // compressed length above the player, outside the curved guard. Check
  // the vertical and the diagonal segment before committing the lift.
  function overScreen(p,aim,eye,clear,k){
    const x=p.x-O-w.boss.x,z=p.z-w.boss.z,r=Math.hypot(x,z);
    if(p.y<w.boss.y-.5||r>6||r<.1||aim.y>w.boss.y+7)return false;
    const out=Math.max(0,w.boss.screen+.45-r)*k;
    va.copy(aim);va.x+=out*x/r;va.z+=out*z/r;
    vb.copy(va);vb.y+=Math.min(4.7,w.boss.y+7.6-va.y)*k;
    if(clear(va,vb)<1)return false;
    eye.y+=vb.y-va.y;
    eye.lerpVectors(vb,eye,clear(vb,eye));
    return true;
  }
  // Give the Warden headroom when he fills the view and let the
  // player see along the apron toward the arriving wave at the same time.
  function compose(camera,p,orbit,pitch,dt){
    portrait=camera.aspect<.8?.6:1; // a tall screen already has the wider lens; keep him readable on it
    // Include the summit above the first stair without changing steering.
    if(ridgeTilt)camera.rotateX(.225*ridgeTilt);
    const lead=ease(p.z,-155,-148)*(1-ease(p.z,-90,-85))*ease(p.y,27,30)*along(p.x-O,p.z);
    if(lead)camera.rotateX((.103-riverTilt)*lead*(1-ease(Math.abs(pitch-.13),.07,.38)));
    const x=p.x-O-w.boss.x,z=p.z-w.boss.z,r=Math.hypot(x,z);
    const tight=ease(p.y,w.boss.y-.6,w.boss.y)*(1-ease(r,4,10));
    const face=(x*Math.sin(orbit)+z*Math.cos(orbit))/Math.max(.01,r);
    const level=1-ease(Math.abs(pitch-.14),.09,.4);
    if(gallery)camera.rotateX(-.085*gallery*level);
    if(climb)camera.rotateX(-.062*climb);
    if(approach)camera.rotateX(.095*approach*level);
    if(sight){
      // Give the swivel a little left margin as the existing bearing
      // brings it in. Never turn the orbit or change the movement basis.
      const across=Math.sin(orbit),toward=Math.cos(orbit);
      camera.rotateY(.125*sight*ease(across,-.32,.32)*ease(toward,.1,.72));
    }
    const lift=tight*ease(face,.2,.8)*level;
    if(lift)camera.rotateX(.105*lift);
    // Tilt only the composed follow view. Bearing, steering and manual orbit stay live.
    if(k1.open&&k1.openT<3.1&&level){
      const u=k1.openT;
      camera.rotateX(.245*level*ease(u,.14,.94)*(1-ease(u,1.85,3.1))*ease(p.z,-111,-103));
    }
    // Keep the hand and the landing in the same frame through the last volley.
    if(k3.act.done&&level&&p.z>-155){
      const toe=ease(p.z,-155,-150)*(1-ease(p.z,-142,-137))*ease(p.y,Y3-.35,Y3);
      const above=ease(p.y,Y3+.2,Y3+3.48)*ease(p.x-O,-15,-11);
      const corner=1-ease(Math.hypot(p.x-stairEast,p.z-lastStair.z0),1.5,5);
      // Crossfade the earlier flood reveal instead of stacking both tilts.
      camera.rotateX((.183-.09*corner)*level*toe*(1-above)*(1-approach)*ease(w.clock-(k3.releaseAt??w.clock),0,.62));
    }
    if(pocket){
      // Keep the player's bearing and see back to the foot of the flight.
      steep.setFromEuler(angles.set(-1.50,orbit,0,'YXZ'));
      camera.quaternion.slerp(steep,pocket);
    }
    const incoming=w.arrivalBuoy(p);
    let liftBall=0;
    if(incoming&&incoming.t<incoming.air&&level){
      const a=camera.position,dx=incoming.x+O-a.x,dz=incoming.z-a.z;
      const rise=Math.atan2(incoming.y-a.y,Math.hypot(dx,dz));
      camera.getWorldDirection(va);
      const tilt=Math.min(.32,Math.max(0,rise-Math.asin(va.y)-.36));
      liftBall=tilt*level*ease(incoming.t,0,.55);
    }
    buoyTilt+=(liftBall-buoyTilt)*(1-Math.exp(-16*dt));
    if(buoyTilt>.001)camera.rotateX(buoyTilt);
    // Only choose a pane whose centre is actually in frame, in front of
    // the eye and outside the pedestal silhouette. Never steer the ring.
    visiblePane=null;
    if(w.emptyVolleys>=2&&w.drawing()){
      camera.updateMatrixWorld();
      let best=Infinity;
      for(const q of w.boss.supplies){
        if(q.dead)continue;
        va.set(O+q.x,w.boss.y+.08,q.z).project(camera);
        if(Math.abs(va.x)>.94||Math.abs(va.y)>.92||Math.abs(va.z)>1)continue;
        const a=camera.position,dx=q.x+O-a.x,dz=q.z-a.z;
        const u=T.MathUtils.clamp(((w.boss.x+O-a.x)*dx+(w.boss.z-a.z)*dz)/(dx*dx+dz*dz),0,1);
        if(Math.hypot(a.x-O+u*dx-w.boss.x,a.z+u*dz-w.boss.z)<w.boss.screen)continue;
        const distance=Math.hypot(q.x+O-p.x,q.z-p.z);
        if(distance<best){
          best=distance;visiblePane=q;
          // From beside the exit the intake can be behind the camera.
          // In that case send the glint out from the pedestal instead.
          const inlet=q.in-.75;
          va.set(O+w.boss.x+Math.sin(q.a)*inlet,w.boss.y+.08,w.boss.z+Math.cos(q.a)*inlet).project(camera);
          startSide=Math.abs(va.x)<.96&&Math.abs(va.y)<.96&&Math.abs(va.z)<1?inlet:w.boss.screen+1;
        }
      }
    }
    let side=0;
    if(w.waves.on&&tight){
      const next=w.gates.filter(g=>g.due===2).at(-1);
      if(next){
        const dx=next.to.x+O-p.x,dz=next.to.z-p.z;
        if(face<.6)side=(dx*Math.cos(orbit)-dz*Math.sin(orbit))/Math.max(.1,Math.hypot(dx,dz));
      }
    }
    pan+=(side-pan)*(1-Math.exp(-5*dt));
    if(Math.abs(pan)>.001)camera.rotateY(-pan*(combat?.12:.32)*tight*level);
    if(combat)composeGuard(camera,p,orbit,pitch,dt,level);
    else{watch=0;gateYaw=guardTilt=null}
    if(w.rooftop.arrived&&!w.cleared)roomImpulse(w,null,0,camera);
  }
  let pan=0;
  function cinemaCamera(camera,p,fov){
    const lens=finaleScene.camera(camera,p,fov);
    rooftop(camera.position,p,false);
    return lens;
  }
  return {rig,poseThrow,fitGrenade,frame,overScreen,cutaways,compose,cinemaCamera,escapeCamera:escapeScene.camera,
    cabinet:[root.getObjectByName('First terrace breaker')],
    get valveForeground(){return valveForeground},
    get upperForeground(){return upperForeground},
    update(elapsed){
    const dt=Math.min(.05,Math.max(0,elapsed));time+=dt; // elapsed is this frame's own length, not a running clock
    root.visible=w.d.active;if(!root.visible)return;
    escapeScene.update(time);
    rear.update();
    updatePressure();
    flow.offset.y-=dt*2.8;const blink=Math.sin(time*18)>0;
    updateWorks(dt,time,burst);
    updateBays(dt,blink);
    const shown=w.lanes??w.buoys.filter(b=>b.t<b.air);
    let live=null;
    for(const v of cannons){
      const {c}=v,a=c.act,t=c.off?c.offT:0;
      if(c.aim&&c.mode!=='travel')live=c;
      const up=c.open?1-T.MathUtils.smoothstep(c.openT,.68,1.12):1;
      v.wall.visible=up>.02;v.wall.scale.y=Math.max(.02,up);
      const flick=(c.off?t>.4:a.kind==='board'&&a.done)&&blink;
      v.machine.update(dt,time,blink,flick,false,c===k1&&w.deck===c?viewer:null,O);
      v.lamp.color.setHex(c.open?0x35e07a:0xff3b2c);
      if(c===k1){
        for(const a of c.rail.boards)if(a.dead&&a.t<2.6){
          if(Math.random()<dt*(a.t<.63?110:13))spark(a.x+(Math.random()-.5)*1.42,a.y+.35,a.z+.43);
          if(Math.random()<dt*26)burst(a.x,a.y+.3*Math.random(),a.z+.34,1,1.6);
          if(puffs.length<48&&Math.random()<dt*14)puffs.push({x:a.x+.25,y:a.y+.42,z:a.z+.45,vx:-.2,vy:.9+Math.random()*.5,t:0,l:1.3+Math.random()*.8});
        }
        if(c.off&&t<1.24&&Math.random()<dt*70)spark(c.x,c.y+c.rail.base+.14,c.z+.9);
        continue;
      }
      if(c.off&&t<1.24&&Math.random()<dt*46)burst(c.x,c.y+c.riser+1,c.z,2,1.8);
    }
    box1.update(time);box3.update(time);
    swivelSight();
    aimLine.visible=false;target.visible=!!live;
    if(live){
      const {aim:q,muzzle:m}=live,set=live.mode!=='tell';
      const h=live.rail?.preview??live.preview;
      const blocked=h&&(live===k3?h.blocked:h.bay||h.t*live.beat.range<=Math.hypot(q.x-m.x,q.y-m.y,q.z-m.z));
      if(live!==k3){
        const tip=blocked?h:q,glass=h?.bay;
        span(aimLine,[m.x,m.y,m.z],[tip.x,tip.y,tip.z],glass?(set?.073:.05):set?.05:.025);
        aimMat.color.setHex(glass?0x59ffbd:set?0xffffff:0xffa21c);aimMat.opacity=glass?.95:set?.75:.4;
      }
      target.visible=!blocked;
      target.position.set(q.x,q.y-(live===k1?.6:.57),q.z);
      target.scale.setScalar(set?1:1.9-.9*live.warn);spotMat.color.setHex(set?(blink?0xffffff:0xff3b2c):0xffa21c);
      if(!set&&!(live===k3&&blocked)&&Math.random()<dt*22)burst(m.x,m.y,m.z,1,1.2);
    }
    const front=w.splash,tail=front?.tail;
    const tailLength=tail?Math.min(entryTrail,tail.far)-(w.clock-tail.at)*k1.beat.speed:0;
    slugs.forEach((jet,i)=>{
      const b=w.shots[i];
      jet.visible=!!b;
      if(!b&&i===0&&tailLength>0&&w.bays[0].hits===1){
        const {x,y,z}=front;
        span(jet,[x-tail.dx*tailLength,y-tail.dy*tailLength,z-tail.dz*tailLength],[x,y,z],k1.beat.jet*1.52*ease(tailLength,0,4));
      }
      if(!b)return;
      const trail=Math.min(b.opening?entryTrail:4.5,b.far);
      span(jet,[b.x-b.dx*trail,b.y-b.dy*trail,b.z-b.dz*trail],[b.x,b.y,b.z],b.c.beat.jet*1.52);
      burst(b.x,b.y,b.z,2,1.7);
    });
    let nRolling=0;
    pool.forEach(({g,spot},i)=>{
      const b=w.buoys[i];g.visible=!!b;spot.visible=!!b&&b.run>0;if(!b)return;
      g.position.set(b.x,b.y,b.z);
      // The rules throw from a fixed point. Start the drawn buoy exactly at the real hand and blend onto that path.
      if(b.t<.4){
        if(!flung.has(b.id)){rig.sockets.hand.getWorldPosition(grip);flung.set(b.id,{x:grip.x-O-b.from.x,y:grip.y-b.from.y,z:grip.z-b.from.z})}
        const q=flung.get(b.id),k=(1-b.t/.4)**2;g.position.x+=q.x*k;g.position.y+=q.y*k;g.position.z+=q.z*k;
      }else flung.delete(b.id);
      g.rotation.set(b.spin*b.dir.z,0,-b.spin*b.dir.x);if(spot.visible)spot.position.set(b.x,b.floor(b.z)+.06,b.z);
      if((b.f===k2.flight||b.f===lastStair)&&b.run>0)for(const lead of [.96,1.81,2.66]){
        if(b.run+lead>=b.length)break;
        const z=b.z+lead;
        mat.makeScale(.68,.8,.22).setPosition(b.x,b.floor(z)+.105,z);
        rolling.setMatrixAt(nRolling++,mat);
      }
    });
    rolling.count=nRolling;if(nRolling)rolling.instanceMatrix.needsUpdate=true;
    marks.forEach(({g,lane},i)=>{
      const l=shown[i];g.visible=!!l&&l.f.deploy>.85;if(!g.visible)return;
      const extent=w.lanes?1.5+9*ease(w.boss.windup,.18,.91):l.length;
      g.position.set(l.land.x,l.land.y+.08,l.land.z);
      const step=l.f.d/l.f.steps,head=(time*1.65)%1;
      lane.count=0;
      for(let j=0;j<l.f.steps;j++){
        const z=l.f.z1+(j+.5)*step,s=z-l.land.z;
        if(s<1||s>=extent||s>=l.length)continue;
        const light=Math.max(0,1-7*Math.abs(s/l.length-head));
        mat.makeScale(.71,1,step*.48).setPosition(0,l.floor(z)-l.land.y,z-l.land.z);
        lane.setMatrixAt(lane.count,mat);
        // Deeper red against F4's amber nosings. Keep the moving glint
        // and hand off to the rolling reflection at actual touchdown.
        if(l.f===lastStair)reflection.setRGB(.68+.32*light,.009+.24*light,.015);
        else reflection.setRGB(1,.047+.41*light,.012+.076*light);
        lane.setColorAt(lane.count++,reflection);
      }
      lane.instanceMatrix.needsUpdate=true;
      if(lane.instanceColor)lane.instanceColor.needsUpdate=true;
    });
    const b=w.boss;held.visible=b.mode==='windup';held.scale.setScalar(Math.min(1,.35+1.3*b.windup));
    const cin=w.cinematic,cs=cin.active?{...cin,blueAt:w.finaleStaging.blue,wideFilm:w.finaleStaging}:null;
    const pump=w.vent?.wave?(w.vent.burst?'surge':'charge'):w.vent&&b.mode==='idle'?(w.vent.fixed?'surge':'charge'):null;
    // Over the first terrace he uses the rooftop's own throw: arm up while the ring follows, then the toss.
    const lob=w.first.aim?'load':w.first.bombs.some(q=>q.t<.4)?'toss':null;
    const visualMode=cs?(cin.t<w.finaleStaging.chipLand?'cinemaReel':cin.t<w.finaleStaging.alarm?'cinemaRecognize':'cinemaOverload'):pump||(b.mode==='idle'&&lob)||b.mode;
    const coreHitAge=visualMode==='hit'&&(b.hits===2||b.hits===3)?b.t:null;
    const recoil=b.recoil&&(visualMode==='hit'||visualMode==='cinemaReel')?{...b.recoil,t:cs?cs.t:b.t}:null;
    if(recoil&&b.recoil!==lastBlow){
      lastBlow=b.recoil;
      if(b.hits===1)contactPoint.set(pad.x,pad.y,pad.z+.12);
      else root.worldToLocal(rig.sockets.core.localToWorld(contactPoint.set(0,0,.74)));
    }
    const roof=w.rooftop.arrived,centre=w.returnTarget()===b.panels[1],contact=w.armContact(viewer);
    const open=w.open(),near=open&&viewer&&Math.hypot(viewer.x-O-b.x,viewer.z-b.z)<b.reach&&viewer.y>b.y-.3&&viewer.y<b.y+4;
    const ramFace=showValve(near);
    drawPanel(centre);
    rig.update(dt,{ascent:true,roof,cinema:cs,coreHitAge,recoil,open,ramFace,yaw:b.yaw,lean:b.lean,mode:visualMode,windup:w.first.aim?.k??b.windup,hits:b.hits,total:b.total,flash:b.flash,time,arm:b.arm,contact,panels:b.panels,supplies:b.supplies,finale:b.finale,side:b.side??0,lit:centre,ready:w.cannons.every(c=>c.off)});
    for(const relief of reliefs)relief.update(dt);
    updatePorts(dt,blink);updateSupply(dt,b,blink);updateRoofPunch(dt,b);updateFinale(dt,b,blink);finaleScene.update(dt);
    // Grenades. In the hand it swells and blinks; from the hand it blends onto the rules' own path like the buoys do.
    armed.g.visible=b.mode==='load';armed.g.scale.setScalar(w.lob.r*Math.min(1,.3+1.6*b.windup));
    armed.lamp.color.setHex(Math.sin(time*(8+26*b.windup))>0?0xffffff:0xff3b2c);armed.halo.visible=b.windup>w.lob.follow&&blink;
    if(b.mode==='load'&&Math.random()<dt*30){rig.sockets.hand.getWorldPosition(grip);burst(grip.x-O,grip.y,grip.z,1,1)}
    lobs.forEach(({g,lamp,halo},i)=>{
      const q=w.grenades[i];g.visible=!!q;if(!q)return;
      g.position.set(q.x,q.y,q.z);const age=q.t-w.lob.air;
      if(!q.panel&&q.t<.4){
        const id='g'+q.id;if(!flung.has(id)){rig.sockets.hand.getWorldPosition(grip);flung.set(id,{x:grip.x-O-q.from.x,y:grip.y-q.from.y,z:grip.z-q.from.z})}
        const o=flung.get(id),k=(1-q.t/.4)**2;g.position.x+=o.x*k;g.position.y+=o.y*k;g.position.z+=o.z*k;
      }else flung.delete('g'+q.id);
      const socket=q.panel?.core?rig.sockets.core:q.panel?.shoulder?reliefs[q.panel.id].seat:null;
      if(socket){
        socket.getWorldPosition(grip);const k=Math.min(1,q.t/q.air)**2;
        g.position.x+=(grip.x-O-b.x-q.panel.x)*k;
        g.position.y+=(grip.y-b.y-q.panel.y)*k;
        g.position.z+=(grip.z-b.z-q.panel.z)*k;
      }
      // On the floor it stands up, trembles and swells until it goes. Sent back, it blazes white and trails water.
      const sit=!q.panel&&age>0,fuse=sit?age/w.lob.fuse:0;
      g.rotation.set(sit?.12*Math.sin(time*50)*fuse:q.spin,0,sit?.12*Math.cos(time*43)*fuse:0);
      g.scale.setScalar(q.r*(sit?1+.25*fuse*(blink?1:.6):q.panel?1.15:1));
      halo.visible=!!q.panel||sit&&blink;halo.material.color.setHex(q.panel?0xfff2a8:0xffffff);halo.material.opacity=q.panel?.55:.35;
      lamp.color.setHex(q.panel?0x7dffb0:blink?0xffffff:0xff3b2c);
      const pos=socket?g.position:q;
      if(Math.random()<dt*(q.panel?150:sit?45:30))burst(pos.x,pos.y,pos.z,q.panel?2:1,q.panel?1.4:1);
      if(q.panel&&Math.random()<dt*60)spark(pos.x,pos.y,pos.z);
    });
    drawBottles(armed,lobs,viewer);
    const coming=w.grenades.filter(q=>!q.panel),whole=w.lob.air+w.lob.fuse;
    rings.forEach(({g,mat:m,fillMat,closing},i)=>{
      const q=coming[i],k=q??(i===coming.length?w.mark:null);g.visible=!!k;if(!k)return;
      const at=q?q.land:k,set=!!q||k.set,down=q&&q.t>w.lob.air;
      g.position.set(at.x,b.y+.085+i*.004,at.z);m.color.setHex(down&&blink?0xfff0ac:set?0xffb11c:0xffd367);
      fillMat.opacity=down?.34:set?.2:.1;closing.visible=!!q;if(q)closing.scale.setScalar(Math.max(.05,blast*(1-q.t/whole)));
    });
    // Water bombs on the first terrace borrow the rooftop's grenades and floor rings, idle until he is up there.
    if(!w.grenades.length&&!w.mark){
      const {aim,bombs}=w.first,B=w.firstRules.bomb,wideB=B.blast/blast;
      if(aim){armed.g.visible=true;armed.g.scale.setScalar(w.lob.r*Math.min(1,.3+1.6*aim.k))}
      bombs.forEach((q,i)=>{
        const v=lobs[i];if(!v)return;v.g.visible=true;v.g.position.set(q.x,q.y,q.z);v.g.rotation.set(q.t*7,0,0);v.g.scale.setScalar(w.lob.r*1.35);
        v.halo.visible=blink;v.halo.material.color.setHex(0xffffff);v.halo.material.opacity=.35;v.lamp.color.setHex(blink?0xffffff:0xff3b2c);
        if(Math.random()<dt*40)burst(q.x,q.y,q.z,1,1);
      });
      rings.forEach(({g,mat:m,fillMat,closing},i)=>{
        const q=bombs[i],k=q?.land??(i===bombs.length?aim:null);g.visible=!!k;g.scale.setScalar(k?wideB:1);if(!k)return;
        g.position.set(k.x,Y1+.085+i*.004,k.z);m.color.setHex(q&&q.t>B.air*.7&&blink?0xfff0ac:q||k.set?0xff7a1c:0xffd367);
        fillMat.opacity=q?.32:k.set?.22:.1;closing.visible=!!q;if(q)closing.scale.setScalar(Math.max(.05,blast*(1-q.t/B.air)));
      });
    }else for(const {g} of rings)g.scale.setScalar(1);
    for(const q of w.bursts)if(q.id>burstId){
      // Rain keeps the deck ripple. Its sheet and spray follow the live
      // strike above, independently of this generic grenade effect.
      burstId=q.id;const d=domes.reduce((a,c)=>c.t>a.t?c:a),rain=q.kind==='rain',ground=q.kind==='floor'||rain;Object.assign(d,{t:0,r:q.r,ground,rain});
      d.m.position.set(q.x,q.y-.16,q.z);d.rim.position.set(q.x,q.y-.07,q.z);d.cloud.position.set(q.x,q.y,q.z);
      if(rain)continue;
      d.cloud.material.color.setHex(q.kind==='bat'?0xfff2a8:0xc2ecfa);burst(q.x,q.y+.1,q.z,q.kind==='panel'?46:ground?36:14,q.kind==='panel'?5.5:4);
      if(q.kind==='panel')for(let i=0;i<34;i++)spark(q.x,q.y,q.z+.2);
    }
    for(const d of domes){d.t+=dt;const k=Math.min(1,d.t/.14),life=Math.max(0,1-d.t/.45);d.m.visible=d.ground&&!d.rain&&life>0;d.rim.visible=d.ground&&d.t<.6;d.cloud.visible=!d.ground&&d.t<.28;
      d.m.scale.set(d.r*(.35+.65*k),d.r*(.85+.32*Math.sin(Math.PI*k))*life,d.r*(.35+.65*k));d.m.material.opacity=.82*life;
      d.rim.scale.setScalar(d.r*(.35+.65*Math.min(1,d.t/.22)));d.rim.material.opacity=.72*Math.max(0,1-d.t/.6);
      d.cloud.scale.setScalar(d.r*(.3+.7*k));d.cloud.material.opacity=.55*Math.max(0,1-d.t/.28)}
    b.panels.forEach((q,i)=>{
      const x=b.x+q.x,y=b.y+q.y,z=b.z+q.z,s=lights[i],hunt=centre&&i===1,fresh=q.dead&&q.t<2.2;
      s.visible=hunt||q.dead&&q.t<1.4&&blink;const pulse=.5+.5*Math.sin(time*(q.aimed?26:5)+i*.7);
      s.material.color.setHex(q.dead?0xffd98a:q.aimed?0xffffff:0x45e4ff);s.material.opacity=q.dead?.95:q.aimed?.6+.4*pulse:.28+.3*pulse;s.scale.setScalar(q.dead?2.6:q.aimed?2:1.55);
      if(!q.dead||!station.visible)return;
      if(Math.random()<dt*(fresh?70:7))spark(x+(Math.random()-.5)*.8,y,z+.15);
      if(puffs.length<48&&Math.random()<dt*(fresh?20:6))puffs.push({x:x+(Math.random()-.5)*.6,y:y+.25,z:z+.1,vx:q.x*.22+(Math.random()-.5)*.3,vy:.8+Math.random()*.5,t:0,l:1.5+Math.random()*.8});
    });
    let sn=0;for(const q of puffs){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;const u=q.t/q.l;if(u<1){const k=(.5+1.7*u)*(u>.75?(1-u)*4:1);mat.makeScale(k,k,k).setPosition(q.x,q.y,q.z);smoke.setMatrixAt(sn++,mat)}}
    for(let i=puffs.length;i--;)if(puffs[i].t>=puffs[i].l)puffs.splice(i,1);smoke.count=sn;if(sn)smoke.instanceMatrix.needsUpdate=true;
    // Jagged arcs jump about on each section: constant as it shorts out, an occasional flicker ever after.
    if((boltT-=dt)<=0){
      boltT=.05;boltN=0;
      if(station.visible&&!w.cleared)for(const q of b.panels){
        if(!q.dead||!(q.t<1.8||Math.random()<.09))continue;
        va.set(b.x+q.x-.55,b.y+q.y+(Math.random()-.5)*.5,b.z+q.z+.22);
        for(let j=0;j<6;j++){
          vb.set(b.x+q.x-.55+(j+1)*.18,b.y+q.y+(Math.random()-.5)*.7,b.z+q.z+.22+Math.random()*.15);
          bs.copy(vb).sub(va);const l=bs.length();bq.setFromUnitVectors(fwd,bs.divideScalar(l));mat.compose(va.lerp(vb,.5),bq,bs.set(1,1,l));bolts.setMatrixAt(boltN++,mat);va.copy(vb);
        }
      }
      if(boltN)bolts.instanceMatrix.needsUpdate=true;
    }
    bolts.count=boltN;
    // The arm: spray off the fist as it drags, sparks along it where it broke, and a wrecked elbow ever after.
    const {e:el,h:fist}=b.arm,fx=b.x+fist.x,fy=b.y+fist.y,fz=b.z+fist.z,strong=b.arm.step===3;
    // A sputter as the shutters seat, then a stronger spit when the
    // nozzle drops west. Short, separate beads leave the moving muzzle.
    // Only the live sweep below produces a continuous jet or floor wash.
    if(!b.hits&&!b.arm.step&&rig.nozzle&&dt>0&&(b.mode==='rest'||b.mode==='reach')){
      const low=b.mode==='reach',age=b.t-(low?.84:.54);
      if(age>=0&&age<.42){
        rig.nozzle.getWorldPosition(va);rig.nozzle.getWorldDirection(vb);
        const rate=low?86:60;
        for(let i=Math.max(0,Math.floor((age-dt)*rate)+1);i<=age*rate&&drops.length<120;i++){
          const speed=(low?7.5:5.4)*(.78+.22*Math.cos(i*4)),a=i*2.4;
          drops.push({x:va.x-O,y:va.y,z:va.z,vx:vb.x*speed+Math.sin(a)*.85,
            vy:vb.y*speed+.72*Math.sin(3*a),vz:vb.z*speed+Math.cos(a)*.85,t:.4,s:1+.36*Math.cos(a)});
        }
      }
    }
    updateWaterSweep(b,time);
    track.visible=(!b.hits||b.hits===3&&!b.finale.arm)&&['reach','sweep','turn','haul'].includes(b.mode);
    if(track.visible){
      const miss=b.mode==='turn'&&(!b.arm.swept||b.arm.step===2),pulse=miss?Math.sin(Math.PI*Math.min(1,b.t/.91)):0;
      scrape.color.setHex(miss?0xffffff:0xe2f1f4);sheen.material.opacity=.115+.24*pulse;
      shadow[0].visible=shadow[1].visible=b.mode==='sweep';
      if(shadow[0].visible){shade(shadow[0],b.arm.s,el,1.48);shade(shadow[1],el,b.arm.f,1.1)}
      brush.visible=b.mode==='sweep';
      brush.rotation.z=T.MathUtils.clamp(b.arm.a-sw.west-(b.arm.dir===1?.22:0),0,sw.east-sw.west-.22);
      
    }
    if(b.mode==='sweep'&&b.arm.hot){
      // The fast-moving impact leaves droplets behind in world space;
      // they fan out, ricochet, fall and vanish instead of joining a beam.
      for(const near of [false,true])if(drops.length<120&&Math.random()<dt*(near?36:72)){
        const q=w.waterProfile(1,near),a=b.arm.a,side=(Math.random()-.5)*.34,dx=Math.sin(a),dz=Math.cos(a),tx=Math.cos(a),tz=-Math.sin(a);
        const vel=(near?1.8:3.4)*(Math.random()*.6+.4)*(near&&Math.random()<.45?-1:1),spread=(Math.random()-.5)*3.4;
        drops.push({x:b.x+dx*q.z+tx*side,y:b.y+.13,z:b.z+dz*q.z+tz*side,
          vx:dx*vel+tx*spread,vy:1.0+Math.random()*2.1,vz:dz*vel+tz*spread,t:.25+Math.random()*.35,s:.22+Math.random()*.58});
      }
      if(strong&&Math.random()<dt*24)spark(fx,fy,fz);
    }
    if(w.crash&&w.crash.id!==crash){crash=w.crash.id;shudder=1;burst(fx,fy,fz,30,6);for(let i=0;i<24;i++)spark(fx,fy,fz)}
    if(b.mode==='dazed'&&Math.random()<dt*26){const k=Math.random();spark(b.x+el.x+(fist.x-el.x)*k,b.y+el.y+(fist.y-el.y)*k,b.z+el.z+(fist.z-el.z)*k)}
    shudder=Math.max(0,shudder-dt*1.6);const bent=b.hits>0||b.mode==='stuck'||b.mode==='dazed';vulnerablePad.opacity=b.mode==='dazed'?(Math.sin(time*12)>.0?.94:.38):.06;vulnerablePad.color.setHex(b.mode==='dazed'&&Math.sin(time*12)>0?0xfff0a0:0xffb52d);
    collar.rotation.set(bent?-.16:0,0,(bent?.2:0)+Math.sin(time*70)*.14*shudder);collar.scale.set(bent?1.12:1,bent?.8:1,1);
    if(b.hits>0&&!w.cleared&&rig.joint&&station.visible&&Math.random()<dt*(b.flash>.1?60:5)){rig.joint.getWorldPosition(grip);spark(grip.x-O,grip.y,grip.z)}
    station.visible=w.sight!==false&&!cin.exploded&&!cin.done;bumper.visible=!cin.exploded&&!cin.done;
    showRam(b,contact);
    // The crushed buffer stays on its post. The light dies as the
    // impact drives the head down into the bent collar.
    const sunk=b.hits?(b.mode==='hit'&&b.hits===1?ease(b.t,0,.32):1):0;
    buffer.position.y=-.29*sunk;buffer.rotation.x=-.44*sunk;
    cap.position.y=.76-.15*sunk;padLamp.visible=!b.hits;
    railLens.visible=open;
    if(open){
      railLens.material.opacity=guard.material.opacity*(near?1:.78+.2*Math.sin(time*10));
      railLens.material.color.setHex(near?0xfffbdc:gold);
    }
    if(w.splash&&w.splash.id!==splash){splash=w.splash.id;burst(w.splash.x,w.splash.y,w.splash.z,18,4)}
    if(b.mode==='defeated'&&!w.cinematic.active&&!w.cinematic.done&&w.clearT<1.6)burst(b.x,b.y+2.6,b.z,3,5);
    let n=0;for(const q of drops){q.t-=dt;q.vy-=12*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.t>0){bs.set(q.vx,q.vy,q.vz);const speed=bs.length();bq.setFromUnitVectors(up,bs.normalize());mat.compose(va.set(q.x,q.y,q.z),bq,bs.set(q.s*.68,q.s*(1+Math.min(1.35,speed*.13)),q.s*.68));spray.setMatrixAt(n++,mat)}}
    for(let i=drops.length;i--;)if(drops[i].t<=0)drops.splice(i,1);
    let e=0;for(const q of hot){q.t-=dt;q.vy-=14*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.t>0){mat.makeTranslation(q.x,q.y,q.z);embers.setMatrixAt(e++,mat)}}
    for(let i=hot.length;i--;)if(hot[i].t<=0)hot.splice(i,1);
    embers.count=recoil&&recoil.t<.375?strikeSparks(recoil.t,e):e;
    if(embers.count)embers.instanceMatrix.needsUpdate=true;
    spray.count=n;if(n)spray.instanceMatrix.needsUpdate=true;
  }};
}
