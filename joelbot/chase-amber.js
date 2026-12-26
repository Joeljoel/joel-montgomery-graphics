// A single instanced batch for the split spray, hinge coating and syrup
// strands. Both rigs follow these same station-space joint targets.
import * as T from './vendor/three.module.min.js';
import {breakApart} from './chase-oil.js?v=0.409.0-dev';

const {sin,cos,PI}=Math;
const smooth=t=>T.MathUtils.smoothstep(t,0,1),mix=(a,b,u)=>a+(b-a)*u;
export function amberSpill(parent,station,barrel,finish){
  const {boss:b,arms,amber:d,pad}=station;
  const mat=new T.MeshStandardMaterial({roughness:.16,metalness:.02,emissive:0x361200});
  const pieces=new T.InstancedMesh(new T.SphereGeometry(1,10,7),mat,112);
  pieces.name='Filter sludge';pieces.count=0;pieces.visible=false;pieces.frustumCulled=false;
  pieces.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(pieces);
  const brush=new T.Object3D(),axis=new T.Vector3(),up=new T.Vector3(0,1,0);
  const honey=new T.Color(0xe66406),dark=new T.Color(0x963008),light=new T.Color(0xffac0d);
  let ready=false;
  function dab(x,y,z,r,l=r,dx=0,dy=1,dz=0,tint=honey){
    if(r<.004)return;
    brush.position.set(b.x+x,pad.h+y,b.z+z);
    brush.quaternion.setFromUnitVectors(up,axis.set(dx,dy,dz).normalize());
    brush.scale.set(r,l,r);brush.updateMatrix();
    pieces.setColorAt(pieces.count,tint);pieces.setMatrixAt(pieces.count++,brush.matrix);
  }
  function strand(x,y,z,X,Y,Z,r,c){
    dab((x+X)/2,(y+Y)/2,(z+Z)/2,r,.53*Math.hypot(X-x,Y-y,Z-z),X-x,Y-y,Z-z,c);
  }
  function coat(x,y,z,t,k,s,wrist){
    // Thick deposits around the hinge with a hanging, uneven lower edge.
    const radius=wrist?.53:.495;
    for(let j=0;j<7;j++){
      const a=2*PI*j/7+.28*s,drip=(1+sin(a*4+t*3))*.075;
      const u=x+radius*1.11*cos(a),v=y+.14*sin(a*2+t*2)-drip,w=z+radius*1.11*sin(a);
      const r=(.293+.047*sin(j*4+s))*k;
      dab(u,v,w,r,1.51*r,-.3*sin(a),.38,.3*cos(a),j%3?honey:dark);
      if(j===2||j===(s>0?0:3)){
        const h=Math.min(v-.16,(.73+.18*sin(4*t+j+s))*k);
        const drift=.09*sin(5*t+j);
        strand(u,v,w,u+drift,v-h,w+.06,.104*k,honey);
        dab(u+drift,v-h,w+.06,.108*k,.153*k,0,1,0,light);
      }
    }
  }
  return parts=>{
    breakApart(barrel.prop,barrel.low,d.age,parts,1);
    pieces.visible=false;
    if((d.phase!=='flight'&&d.phase!=='stuck')||station.state==='escaped')return;
    if(!ready){finish(mat);mat.envMapIntensity=.46;ready=true}
    const t=d.age-d.flight,k=smooth(t/.16)*smooth((d.duration-t)/1.04);
    pieces.count=0;
    for(const a of arms){
      const {x,y,z,ex,ey,ez,side:s}=a;
      // Split over the broken drum, then converge on two moving elbows.
      for(let j=0;j<14;j++){
        const u=(d.age-.019*j)/d.flight;
        if(u<=0||u>=1)continue;
        const arc=sin(u*PI),tx=ex+.35*sin(j*4),tz=ez+.3*cos(j*3);
        const dx=tx-(d.x-b.x),dy=ey-1.36,dz=tz-(d.z-b.z);
        const r=(j===0?.331:.16+.066*cos(j*4))*(1-j*.039)*smooth(9*u);
        dab(mix(d.x-b.x,tx,u)+arc*.38*sin(j*3),1.36+dy*u+arc*(1.02+.42*cos(j*4)),
          mix(d.z-b.z,tz,u),r,1.94*r,dx,dy+PI*cos(u*PI),dz,j%4?honey:light);
      }
      if(t<=0)continue;
      coat(ex,ey,ez,t,k,s,false);
      const flow=smooth(t/.32),u=mix(ex,x,flow),v=mix(ey,y,flow),w=mix(ez,z,flow);
      coat(u,v,w,t,k*flow,s,true);
      // A sticky web on the outside of each extending piston.
      const spread=.72*s,mid=(v+ey)*.5-(.46+.13*sin(5*t+s))*k;
      const cx=(u+ex)*.5+spread,cz=(w+ez)*.5;
      strand(ex+spread,ey,ez,cx,mid,cz,.119*k,dark);
      strand(cx,mid,cz,u+spread,v,w,.123*k,honey);
      dab(cx,mid,cz,.156*k,.194*k);
      const sag=Math.min(mid-.16,(.48+.29*sin(5*t+s))*k);
      if(sag>.04){
        strand(cx,mid,cz,cx,mid-sag,cz+.04,.072*k,honey);
        dab(cx,mid-sag,cz+.04,.113*k,.148*k,0,1,0,light);
      }
      for(let j=0;j<4;j++){
        const age=(t+j*.37+.12*s+1.5)%1.5,f=age*.81;
        const py=mix(ey,y,j*.31)-.12-5.9*age*age;
        if(py>.16&&age<t)dab(mix(ex,x,j*.31)+spread,py,mix(ez,z,j*.31)+f,.096*k,.153*k,0,1,0,light);
      }
    }
    pieces.visible=pieces.count>0;
    if(pieces.visible){pieces.instanceMatrix.needsUpdate=true;pieces.instanceColor.needsUpdate=true}
  };
}
