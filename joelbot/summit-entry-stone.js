import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.1628.0-dev';

// Run the same cut across every step. Ease the exposed lip into a short
// return below the safety strip, with square backs against the risers.
export function entryTread(width,depth){
  const w=width/2,d=depth/2,s=Math.SQRT1_2;
  // Y, Z, ny, nz. Only the rolled edge shares normals.
  const edge=[[0,-d,1,0],[0,d-.034,1,0],[-.010,d-.010,s,s],[-.034,d,0,1],
    [-.142,d,0,1],[-.168,d-.012,-s,s],[-.18,d-.038,-1,0],[-.18,-d,-1,0]];
  const pos=[],norm=[],ids=[];
  function point(x,[y,z,ny,nz],nx=0){
    pos.push(x,y,z);norm.push(nx,nx?0:ny,nx?0:nz);
  }
  for(const p of [...edge,[-.18,-d,0,-1],[0,-d,0,-1]]){
    point(-w,p);point(w,p);
  }
  for(let i=0;i<=16;i+=2)if(i!==14)ids.push(i,i+2,i+1,i+1,i+2,i+3);
  for(const side of [-1,1]){
    const k=pos.length/3;
    for(const p of edge)point(w*side,p,side);
    for(let i=1;i<edge.length-1;i++)ids.push(k,k+i+(side<0?1:0),k+i+(side<0?0:1));
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
  g.setIndex(ids);return g;
}

// Both rails follow the original chord. Shear only the socket skirt to
// meet the sloping stringer. Keep the shafts upright and blind inside the
// handrail, even near the upper landing where the floor sample levels out.
export function entryGuards(parent,x,f,beam){
  const {z0,z1}=f,low=f.topAt(f.x,z0),rise=f.topAt(f.x,z1)-low;
  const length=Math.hypot(z1-z0,rise),slope=rise/(z1-z0);
  const top=new T.CylinderGeometry(.065,.065,length,10);
  const mid=new T.CylinderGeometry(.045,.045,length,8);
  const stem=new T.CylinderGeometry(.044,.044,1,8,1,true);
  const shoe=new T.LatheGeometry([[.096,.038],[.096,.093],[.043,.156]]
    .map(([r,y])=>new T.Vector2(r,y)),8);
  shoe.applyMatrix4(new T.Matrix4().makeShear(0,0,0,0,0,slope));
  for(const side of [-1,1]){
    const sx=x+side*(f.w/2-.02);
    beam([sx,low-.2,z0],[sx,low+rise-.2,z1],0xedc395,.3,.5);
    for(const [g,c,h] of [[top,0xffb52d,1.08],[mid,0x48779a,.58]]){
      const rail=part(parent,g,c,sx,low+rise/2+h,(z0+z1)/2);
      rail.rotation.x=Math.atan2(z1-z0,rise);
    }
    for(let j=0;j<=7;j++){
      const t=(.26+(f.d-.52)*j/7)/f.d;
      const y=low+t*rise,z=z0+t*(z1-z0);
      part(parent,stem,0x163854,sx,y+.58,z);
      part(parent,shoe,0x48779a,sx,y,z);
    }
  }
}
