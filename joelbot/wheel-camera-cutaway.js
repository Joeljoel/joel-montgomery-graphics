// Conservative camera-to-avatar segment intersection with the wheel's actual
// rotating plane and its forward gondola volume. Visual only; never a collider.
export function wheelObstructs(eye,p,W,O,hidden=false){
  const c=Math.cos(W.yaw),s=Math.sin(W.yaw),x=p.x-O-W.x,z=p.z-W.z;
  const a={x:x*c-z*s,y:p.y+.85-W.y,z:x*s+z*c};
  const X=eye.x-O-W.x,Z=eye.z-W.z,b={x:X*c-Z*s,y:eye.y-W.y,z:X*s+Z*c};
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,pad=hidden?.8:.35;
  // The two rims sit at z=0; cars in front extend to z=5.5.
  const lo=-.85-pad,hi=5.55+pad;
  let u=0,v=1;
  if(Math.abs(dz)<1e-8){if(a.z<lo||a.z>hi)return false}
  else{const t=(lo-a.z)/dz,k=(hi-a.z)/dz;u=Math.max(0,Math.min(t,k));v=Math.min(1,Math.max(t,k));if(u>v)return false}
  const den=dx*dx+dy*dy,t=den?Math.max(u,Math.min(v,-(a.x*dx+a.y*dy)/den)):u;
  const rad=W.r+2.65+pad;
  return (a.x+dx*t)**2+(a.y+dy*t)**2<=rad*rad;
}
