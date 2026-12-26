import * as T from './vendor/three.module.min.js';

// One surface batch for all occupied rings. Samples stay behind in basin
// coordinates, so turns, a stop or a dismount leave the old fan to disperse.
export function raftWakes(root,d,player,palmHeight,waveHeight){
  const palm=d.runout,wave=d.wave,river=d.canopy.river,O=d.origin;
  const limit=480,spots=Array.from({length:limit},()=>({end:-1}));
  const geo=new T.BufferGeometry(),indices=[],uv=[];
  const xyz=new T.BufferAttribute(new Float32Array(limit*12),3).setUsage(T.DynamicDrawUsage);
  const rgba=new T.BufferAttribute(new Float32Array(limit*16),4).setUsage(T.DynamicDrawUsage);
  for(let i=0;i<limit*4;i+=4){
    indices.push(i,i+1,i+2,i,i+2,i+3);
    uv.push(0,0,1,0,1,1,0,1);
  }
  geo.setIndex(indices);geo.setAttribute('position',xyz);geo.setAttribute('color',rgba);
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const tile=document.createElement('canvas');tile.width=tile.height=64;
  const ctx=tile.getContext('2d');
  // A soft aerated centre and broken bubbles, baked once.
  const mist=ctx.createRadialGradient(32,32,0,32,32,31);
  mist.addColorStop(0,'#ffffffad');mist.addColorStop(1,'#ffffff00');
  ctx.fillStyle=mist;ctx.fillRect(0,0,64,64);
  for(let j=0;j<56;j++){
    const a=j*2.4,r=Math.sqrt(j/56)*27;
    ctx.beginPath();ctx.arc(32+Math.sin(a)*r,32+Math.cos(a)*r,1+3*(.5+.5*Math.sin(j*9)),0,Math.PI*2);
    ctx.fillStyle=j%3?'#ffffffc0':'#ffffff55';ctx.fill();
  }
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:new T.CanvasTexture(tile),transparent:true,
    vertexColors:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}));
  mesh.name='Raft wakes';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=3;root.add(mesh);
  const tracks=new WeakMap();
  let cursor=0,time=-1,reset,frame=0,cx,cz,rightX,rightZ;
  function wet(w,x,z){
    return w.contains(x+O,z)&&w.floorAt(x+O,z)<w.surface-.025;
  }
  function height(w,x,z){
    return w===wave?waveHeight(x,z):w===palm?palmHeight(x+O,z):river.surface;
  }
  function add(w,x,z,dx,dz,drift,length,width,life,alpha,arc){
    const p=spots[cursor];cursor=(cursor+1)%limit;
    p.w=w;p.x=x;p.z=z;p.dx=dx;p.dz=dz;p.drift=drift;
    p.l=length;p.r=width;p.life=life;p.end=time+life;p.alpha=alpha;p.arc=arc;
  }
  function track(key,w,x,z,r,age=-1){
    if((x-cx)**2+(z-cz)**2>46**2||!wet(w,x,z))return;
    let a=tracks.get(key);
    if(!a){a={x,z,t:time,seq:0};tracks.set(key,a)}
    const dt=time-a.t,dx=x-a.x,dz=z-a.z,dist=Math.hypot(dx,dz);
    if(a.frame!==frame-1||a.w!==w||dt>.16||dist>dt*23+.02){
      a.travel=0;
      if(age>=0&&age<.14){
        // Paired low crowns at the lip, independent of render frequency.
        for(let j=0;j<46;j++){
          const side=j%2?1:-1,f=(j%11)/10;
          add(w,x+.25+.74*Math.sin(j*7),z+side*.58,1,0,side*(.66+f*.94),
            .15+.19*f,.11+.17*f,.35+.29*f,.94,.27+.86*Math.abs(Math.sin(j*13)));
        }
      }
    }else if(dt>0&&dist>.045*dt){
      const speed=dist/dt,fast=Math.min(1,speed/12),ux=dx/dist,uz=dz/dist;
      const step=Math.min(.31,.075+speed*.029);
      a.travel+=dist;
      while(a.travel>=step){
        a.travel-=step;
        const k=++a.seq,fade=Math.min(1,speed*4);
        for(let side=-1;side<=1;side+=2){
          const jitter=Math.sin(k*13.37+side),off=side*r*(.88+.09*jitter);
          const aft=a.travel+.32*r,jag=.16*Math.sin(k*2.79+side);
          const X=x-ux*aft-uz*off,Z=z-uz*aft+ux*off;
          add(w,X,Z,ux,uz,side*(.44+.82*fast+.22*jitter+jag),
            .26+.18*fast+.08*jitter,.15+.14*fast+.08*jitter,1.05-.53*fast+.19*jitter,fade*(.77+.14*fast),0);
          if(speed>4){
            add(w,X,Z,ux,uz,side*(.42+.33*jitter),.22,.145,.24+.1*fast,.95,.1+.38*fast*(1+jitter));
            add(w,X+uz*off*(.6+jag),Z-ux*off*(.6+jag),ux,uz,side*.29,.39,.27,.51,.64*fast,0);
          }
        }
      }
    }else if(dt>0)a.travel=0;
    a.w=w;a.frame=frame;a.x=x;a.z=z;a.t=time;
  }
  function begin(s,eye){
    if(reset!==s.resetId||s.time<time){
      for(const p of spots)p.end=-1;
      reset=s.resetId;frame++;
    }
    time=s.time;frame++;cx=eye.position.x-O;cz=eye.position.z;
    rightX=eye.matrixWorld.elements[0];rightZ=eye.matrixWorld.elements[2];
    if(!s.raft?.mounted||d.sliding||s.airborne||(!s.skim&&s.flight!=='float'))return;
    const w=d.waterAt(player);
    if(w===palm||w===wave||w===river)track(s.raft,w,player.x-O,player.z,.91*d.palm.ringScale(false),s.skim?(d.palm.run??d.slide).skimTime-s.skim:-1);
  }
  function guest(a,q,kid){
    const r=.91*d.palm.ringScale(kid);
    // NPC follow-up: a rider spun off a guest ring splashes down (crown on first contact), then leaves a swimmer's wake.
    if(q.ejected==='swim')track(a,a.zone==='canopy'?river:wave,q.x,q.z,.7*r,q.splash);
    else if(a.phase==='pool'&&q.v<.72&&q.y<palm.surface+.2)track(a,palm,q.x,q.z,r,q.splash);
    else if(a.fate==='ring'&&q.seated)track(a,wave,q.x,q.z,r);
    else if(a.zone==='canopy'&&q.seated&&q.y<river.surface+.01)track(a,river,q.x,q.z,r);
  }
  function draw(){
    let n=0;
    for(const p of spots){
      if(p.end<=time)continue;
      const w=p.w,u=1-(p.end-time)/p.life,drift=p.drift*u*(1.55-.55*u);
      const x=p.x-p.dz*drift,z=p.z+p.dx*drift;
      if((x-cx)**2+(z-cz)**2>48**2||!wet(w,x,z))continue;
      const y=height(w,x,z)+.036+p.arc*4*u*(1-u);
      const l=p.l*(1+.57*u),r=p.r*(1+.87*u),alpha=p.alpha*(1-u*u)*(1-u*.42);
      for(let j=0;j<4;j++){
        const along=(j===1||j===2?l:-l),side=j<2?-r:r;
        // Spray faces the camera. Flat foam conforms to the live crest.
        const X=x+(p.arc?along*rightX:along*p.dx-side*p.dz);
        const Z=z+(p.arc?along*rightZ:along*p.dz+side*p.dx);
        const Y=p.arc?y+1.5*side:w===wave?height(w,X,Z)+.036:y;
        xyz.setXYZ(n,X,Y,Z);
        const opacity=w===palm&&!wet(w,X,Z)?0:alpha;
        rgba.setXYZW(n++,.78,.97,1,opacity);
      }
    }
    mesh.visible=n>0;geo.setDrawRange(0,n*1.5);
    if(n){
      xyz.clearUpdateRanges();rgba.clearUpdateRanges();
      xyz.addUpdateRange(0,n*3);rgba.addUpdateRange(0,n*4);
      xyz.needsUpdate=rgba.needsUpdate=true;
    }
  }
  return {begin,guest,draw};
}
