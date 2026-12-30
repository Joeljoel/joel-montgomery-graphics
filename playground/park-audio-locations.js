// Low-frequency acoustic geometry only. The basin lip projection is the same
// as the impact disc in summitRunoff (slide-flow.js), not the fountain center.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const memo=new WeakMap();
export function summitImpact(map){
  if(!map?.fountain||!map.orange?.next?.track?.length)return null;
  let q=memo.get(map);
  if(!q){const b=map.fountain,l=map.orange.next.track.at(-1),dx=Math.sin(l.face),dz=Math.cos(l.face);
    const reach=2.36-((l.x-b.x)*dx+(l.z-b.z)*dz);
    q={x:l.x+dx*reach,y:b.h+.05,z:l.z+dz*reach};memo.set(map,q);
  }
  return q;
}
const paths=new WeakMap();
export function distanceToFlow(map,p,palm,summit){
  let tracks=paths.get(map);
  if(!tracks){
    tracks=[...(map.palm?.courses||[]).map(k=>[0,k]),[1,map.orange],[1,map.orange?.next]].flatMap(([f,t])=>{
      const rows=t?.track;if(!rows?.length)return [];
      // Only long segments at this broad audible range; prebuild once per map.
      const stride=Math.ceil(rows.length/18);
      return [[f,[...rows.filter((_,i)=>i%stride===0),rows.at(-1)]]];
    });
    paths.set(map,tracks);
  }
  let near=Infinity;
  for(const [hill,row] of tracks){
    if(hill?!summit:!palm)continue;
    for(let i=1;i<row.length;i++){
      const a=row[i-1],b=row[i],dx=b.x-a.x,dy=(b.y-a.y)*1.35,dz=b.z-a.z;
      const x=p.x-a.x,y=(p.y-a.y)*1.35,z=p.z-a.z,length=dx*dx+dy*dy+dz*dz;
      const t=length?clamp((dx*x+dy*y+dz*z)/length,0,1):0;
      const dist=(x-dx*t)**2+(y-dy*t)**2+(z-dz*t)**2;
      if(dist<near)near=dist;
    }
  }
  return Math.sqrt(near);
}
export const inWorks=(d,p)=>{
  if(!d?.works?.site||p.y<=6)return false;
  const {dx,dz}=d.works.site,x=p.x-d.origin-dx,z=p.z-dz;
  // pressureLine extends the east gallery walls from 40 to 62 around the upper hoist and jets.
  return p.y<32&&x>47&&x<170&&z>=-27&&z<=41||
    p.y<62&&x>=163&&x<=195&&z>=-8&&z<=32;
};
export function distanceToShore(w,x,z){
  const [a,b]=[w.edge(w.waterU,1),w.edge(w.waterU,2)];
  const [x1,z1]=w.point(w.waterU,a),[x2,z2]=w.point(w.waterU,b);
  const dx=x2-x1,dz=z2-z1,L=dx*dx+dz*dz;
  const u=L?clamp(((x-x1)*dx+(z-z1)*dz)/L,0,1):0;
  return Math.hypot(x-x1-u*dx,z-z1-u*dz);
}

