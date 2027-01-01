// Chase test only. All poses and particles are sampled from the same spill
// clock. No simulation bodies, late timers or persistent oil on the floor.
import * as T from './vendor/three.module.min.js';
const delays=[.12,.41,.22,.54,.06],lifetimes=[1.94,1.31,2.46,1.6,1.13];
const {sin,cos,PI}=Math,clamp=u=>Math.min(1,Math.max(0,u));
const ease=u=>T.MathUtils.smoothstep(u,0,1);
const turns=(q,n)=>2*PI*n*ease(q);

export function breakApart(drum,shell,age,parts,direction=-1){
    const f=ease(age/.39),k=1-ease((age-.48)/.25);
    drum.visible=k>0;
    if(k===0)return;
    if(!parts){shell.scale.y=1-.97*f;return}
    const [l,r,lid,seal]=parts;
    l.rotation.z=f*1.42;r.rotation.z=-f*1.42;
    l.scale.setScalar(k);r.scale.setScalar(k);
    lid.rotation.x=7*age;lid.position.set(direction*age,1.364+3.4*age-7*age*age,-1.4*age);
    lid.scale.setScalar(k);seal.visible=age<.04;
  }

export function oilSpill(parent,station,drum,shell,finish){
  const {oil:o,boss:b,pad}=station;
  const tar=new T.MeshStandardMaterial({color:0x0c091b,roughness:.19,metalness:.24,side:T.DoubleSide});
  const glint=new T.MeshBasicMaterial({color:0xffbe41});
  const chip=new T.Object3D(),up=new T.Vector3(0,1,0),v=new T.Vector3();
  function pool(n,geo,material){
    const p=new T.InstancedMesh(geo,material,n);
    p.visible=false;p.frustumCulled=false;parent.add(p);
    p.instanceMatrix.setUsage(T.DynamicDrawUsage);
    return p;
  }
  const bead=new T.Vector3();
  const beads=pool(64,new T.SphereGeometry(1,10,7),tar);
  const sparks=pool(12,new T.OctahedronGeometry(1),glint);
  // Coordinates relative to the chassis, with y measured from the deck.
  function dab(x,y,z,r,len=r,dx=0,dy=1,dz=0,p=beads){
    chip.position.set(b.x+x,pad.h+y,b.z+z);chip.scale.set(r,len,r);
    chip.quaternion.setFromUnitVectors(up,v.set(dx,dy,dz).normalize());
    chip.updateMatrix();p.setMatrixAt(p.count++,chip.matrix);
  }
  // Flexible sheet wrapped around the actual domed lens and its lower rim.
  // Its trailing edge forms unequal lobes, then peels back in the turn.
  const nx=36,ny=14;
  const geo=new T.PlaneGeometry(1,1,nx,ny);
  const film=new T.Mesh(geo,tar);
  film.frustumCulled=false;film.visible=false;film.name='Visor spill';
  let lit=false;
  function coat(t,q,head){
    if(film.parent!==head)head.add(film);
    film.visible=true;
    const p=geo.attributes.position,cover=ease(t/.15),shed=ease((q-.22)/.57);
    for(let i=0;i<=nx;i++){
      const u=i/nx*2-1,az=u*(1.32+.08*sin(9*u+5*t))*cover*(1-.97*shed);
      const drip=(.23+.45*Math.pow(.5+.5*cos(18*u+sin(9*u)),3)+.12*cos(11*u+t*4))*ease(t/.55);
      const edge=(.07-drip+.03*sin(13*u+t*5))*(1-shed)+1.1*shed;
      for(let j=0;j<=ny;j++){
        const h=.63+cover*((1.086+.03*cos(8*u))*(1-j/ny)+edge*j/ny-.63);
        const k=clamp((h-.134)/.97),r=Math.sqrt(1-k*k);
        const fat=.081+.04*cos(14*u+h*6+6*t)+.025*sin(23*u+t*7-8*h);
        const w=r+fat+.095*ease((.31-h)/.2);
        p.setXYZ(j*(nx+1)+i,sin(az)*w,h,.125+cos(az)*w);
      }
    }
    p.needsUpdate=true;geo.computeVertexNormals();
  }
  return (head,parts)=>{
    const ready=o.phase==='ready',age=o.age,t=age-o.flight;
    const q=clamp((t-o.wild)/o.whirl),yaw=turns(q,o.turns);
    head.rotation.y=yaw;
    film.visible=beads.visible=sparks.visible=false;
    if(!pad.works)breakApart(drum,shell,ready?0:age,parts);
    if(ready||o.phase==='missed'||o.phase==='spent'||station.state==='escaped')return;
    if(!lit){finish(tar);tar.envMapIntensity=.56;lit=true}
    beads.count=sparks.count=0;
    const x=o.x-b.x,z=o.z-b.z;
    // Start on the torn panel, fan out into the clear aisle, then hit the moving visor.
    // Keep the original free-standing drum for the separate chase test.
    for(let i=0;i<21;i++){
      const a=(age-i*.014)/o.flight;if(a<=0||a>=1)continue;
      const mid=sin(PI*a),size=i===0?.36:i%3===0?.11:.22;
      const r=size*(1-i*.028)*ease(a*12);
      if(pad.works){
        const w=(x-.64)*(1-a)**2+mid*.46*sin(i*4);
        dab(w,1.71+2.22*a+mid*(1.21+.36*cos(i*3)),
          (z-.58)*(1-a)+2.43*a,r*1.22,r*2.5,-2*(x-.64)*(1-a),2.22+PI*cos(PI*a)*1.21,3.01-z);
        continue;
      }
      dab(x*(1-a)+mid*.57*sin(i*4),1.37+2.56*a+mid*(1.69+.54*cos(i*3)),
        z*(1-a)+2.43*a,r,r*1.87,-x,2.56+PI*cos(PI*a)*1.69,2.43-z);
    }
    // Short secondary fan leaves the same torn edge. Keep the 64-bead
    // pool bounded before the five existing drip chains become active.
    if(pad.works&&t<0)for(let i=0;i<26;i++){
      const a=age-.006*i;if(a<=0||a>.54)continue;
      const r=(.048+.061*(i%4)/3)*(1-ease((a-.26)/.28));
      const dx=-1.54-1.47*sin(i*7),dy=1.92+3.34*cos(i*5),dz=-2.6-2.35*sin(i*2);
      dab(x-.65+dx*a,1.92+dy*a-7*a*a,z-.61+dz*a,r,2.7*r,dx,dy-14*a,dz);
    }
    if(t>0&&q<.79)coat(t,q,head);
    if(t>0){
      // Variable-speed beads leave thin tails attached to the tipping
      // chassis. Roll over the sill and out over the projecting hatch.
      head.parent.updateWorldMatrix(true,false);
      for(let i=0;i<5;i++){
        const a=t-delays[i],life=lifetimes[i];
        const f=clamp(a/life);
        if(f<=0||f>=1)continue;
        const r=(.088+.032*cos(i*3.5))*ease(f*8)*(1-ease((f-.77)/.23));
        const length=(.6+.34*sin(i*4))*ease(f*3);
        for(let j=0;j<5;j++){
          const y=3.48-2.62*Math.pow(f,1.68)+j*.21*length;
          if(y>3.51)break;
          const x=(i-2)*.334+.064*sin(i+y*3);
          const z=2.39-.22*x*x+.31*ease((y-2.86)/.68)+.32*ease((2.88-y)/.42);
          bead.set(x,y,z).applyMatrix4(head.parent.matrixWorld);
          // The gallery has its own translation and a quarter turn.
          if(pad.works)parent.worldToLocal(bead);
          dab(bead.x-b.x,bead.y-pad.h,bead.z-b.z,r*(j?.56:1),j?.152:.164);
        }
      }
      // Short sputters from the two rim contacts, never a sustained aura.
      for(let i=0;i<5;i++){
        const a=(t-.16-.53*i)/.17;if(a<=0||a>1||q>.08)continue;
        const s=i%2?1:-1;
        for(let j=0;j<7;j++){
          const dx=s*(.4+.5*sin(j*4)),dy=cos(j*2.9),dz=.36*sin(j*6);
          dab(.87*s+dx*a,3.8+dy*a-.28*a*a,1.98+dz*a,.039*(1-a),.17*(1-a),dx,dy,dz,sparks);
        }
      }
      // Evaluate the head angle at release, then leave each glop on its
      // own tangent, independent of the subsequent head rotation.
      if(q>0)for(let i=0;i<44;i++){
        const launch=.13+i*.014,a=(q-launch)*o.whirl;
        if(a<=0||a>.51)continue;
        const az=turns(launch,o.turns)+.92*sin(i*7),c=cos(az),s=sin(az);
        const speed=7.6+3.1*sin(i*4.9),dx=c*speed+s*2,dz=-s*speed+c*2,dy=3.45+3.95*cos(i*5);
        const r=(.091+.116*sin(i)**2)*(pad.works?1.26:1)*(1-ease((a-.18)/.33));
        dab(s+a*dx,3.92+.29*cos(i)+a*(dy-8*a),1.35+c+a*dz,r,r*2.38,dx,dy-16*a,dz);
      }
    }
    for(const p of [beads,sparks]){p.visible=p.count>0;if(p.visible)p.instanceMatrix.needsUpdate=true}
  };
}
