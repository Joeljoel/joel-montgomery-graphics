import * as T from './vendor/three.module.min.js';

// Follow the full-water contour of the actual bed. At the lagoon junctions
// this turns into the inlet/outlet instead of laying a kerb across the flow.
function shoreline({grid:g,levels}){
  const {nx,nz,h,s,x0,z0}=g,y=levels.water+.015,points=new Map();
  function crossing(a,b){
    const key=2*Math.min(a,b)+(Math.abs(a-b)===1?0:1);
    if(!points.has(key)){
      const t=(y-h[a])/(h[b]-h[a]);
      points.set(key,{x:x0+s*(a%nx+t*(b%nx-a%nx)),z:z0+s*((a/nx|0)+t*((b/nx|0)-(a/nx|0))),links:[]});
    }
    return points.get(key);
  }
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){
    const a=j*nx+i,b=a+1,c=b+nx,d=a+nx;
    if(Math.min(h[a],h[b],h[c],h[d])>=y||Math.max(h[a],h[b],h[c],h[d])<y)continue;
    const p=[];
    for(const [m,n] of [[a,b],[b,c],[c,d],[d,a]])if((h[m]<y)!==(h[n]<y))p.push(crossing(m,n));
    if(p.length===4&&((h[a]+h[b]+h[c]+h[d])/4<y)===(h[a]<y))p.push(p.shift());
    for(let k=0;k<p.length;k+=2){p[k].links.push(p[k+1]);p[k+1].links.push(p[k])}
  }
  const runs=[];
  for(const degree of [1,2])for(const start of points.values()){
    if(start.links.length!==degree||start.used)continue;
    const path=[start];let prev,cur=start;
    do{
      cur.used=true;
      const next=cur.links.find(p=>p!==prev);
      if(!next)break;
      path.push(next);prev=cur;cur=next;
    }while(!cur.used);
    runs.push(path);
  }
  return runs;
}

export function canopyBrick(live,CN){
  const {groundAt,levels,apron,grate,onPlateau,channelAt}=CN.geom,water=levels.water;
  const keep=[];
  function exclude(line,margin,closed=false){
    for(let i=1;i<line.length+Number(closed);i++){
      const [x,z]=line[i-1],[X,Z]=line[i%line.length],dx=X-x,dz=Z-z;
      keep.push({x,z,dx,dz,rr:(margin+.65)**2,len2:dx*dx+dz*dz||1});
    }
  }
  for(const line of [...Object.values(CN.routes),CN.approach])exclude(line,1.5);
  for(const span of Object.values(CN.spans))exclude(span.pts,span.half+.5);
  exclude(CN.pier.outline,.75,true);exclude(apron,3,true);exclude(grate,3);
  function blocked(x,z){
    return !onPlateau(x,z)||!channelAt(x,z)||keep.some(s=>{
      const u=x-s.x,v=z-s.z,t=Math.min(1,Math.max(0,(u*s.dx+v*s.dz)/s.len2));
      return (u-t*s.dx)**2+(v-t*s.dz)**2<s.rr;
    });
  }
  const pos=[],colors=[],idx=[],tones=[0xd6bf9d,0xdccaae,0xc9b697,0xcfbda4,0xe0ceb1].map(c=>new T.Color(c));
  function block(a,b,n){
    const x=(a.x+b.x)/2,z=(a.z+b.z)/2,L=Math.hypot(b.x-a.x,b.z-a.z);
    if(L<.65||blocked(x,z)||Math.abs(groundAt(x,z)-water-.015)>.13)return;
    const dx=(b.x-a.x)/L,dz=(b.z-a.z)/L,c=tones[(n*17+(n>>2))%tones.length];
    const w=.35+.02*Math.cos(n*7),l=L/2-.018,top=water+.34+.023*Math.sin(n*13);
    // Sunk skirt, eased corners and sunlit chamfer in one indexed batch.
    for(const [y,inset,shade] of [[water-.57,0,.56],[top-.078,0,.91],[top,.067,1]]){
      const u=l-inset,v=w-inset,r=.09,k=pos.length/3;
      for(const [i,j] of [[-u+r,-v],[-u,-v+r],[-u,v-r],[-u+r,v],[u-r,v],[u,v-r],[u,-v+r],[u-r,-v]]){
        pos.push(x+dx*i-dz*j,y,z+dz*i+dx*j);colors.push(c.r*shade,c.g*shade,c.b*shade);
      }
      if(y===top)for(let i=1;i<7;i++)idx.push(k,k+i,k+i+1);
      if(y>=top-.08)for(let i=0;i<8;i++){
        const m=k+i,p=k+(i+1)%8;idx.push(m-8,p-8,p,m-8,p,m);
      }
    }
  }
  for(const path of shoreline(CN.geom)){
    let length=0;
    for(let i=1;i<path.length;i++){
      const p=path[i],q=path[i-1];p.s=length+=Math.hypot(p.x-q.x,p.z-q.z);
    }
    const count=Math.round(length/1.29);
    let a=path[0],j=1;
    for(let i=1;i<=count;i++){
      const s=i===count?length:length*i/count;
      while(path[j].s<s)j++;
      const p=path[j-1],q=path[j],t=(s-(p.s||0))/(q.s-(p.s||0)||1);
      const b={x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t};
      block(a,b,i);a=b;
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  live.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true})));
}
