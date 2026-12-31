import * as T from './vendor/three.module.min.js';

// In WavePoolRails the inner arc and the lift return are the first 30
// bronze shoes. Leave the last five outer plates, bank assemblies and
// every rail/post vertex alone. Both sizes of square tube are present.
export function terraceSockets(rails){
  const mesh=rails.getObjectByName('TerraceBronze');
  const g=mesh.geometry,rail=rails.getObjectByName('TerraceAmber').geometry;
  const {position:p,normal:n}=g.attributes,posts=rail.attributes.position;
  if(p.count!==840||n?.count!==840||g.index?.count!==1260||posts.count!==8232||
     g.groups.length||Object.keys(g.attributes).length!==2)return;
  const seats=[];
  for(let i=0;i<30;i++){
    const b=i*24,h=6672+b,x=(p.getX(b)+p.getX(b+12))/2,z=(p.getZ(b)+p.getZ(b+3))/2;
    const r=(posts.getX(h+12)-posts.getX(h))/2;
    if(Math.abs(x-posts.getX(h)-r)>.0001||Math.abs(z-posts.getZ(h)-r)>.0001||
       Math.abs(posts.getZ(h+3)-z-r)>.0001||Math.abs(posts.getY(h)-20.035)>.0001||
       Math.min(Math.abs(r-.063),Math.abs(r-.09))>.0001)return;
    for(let j=b;j<b+24;j++){
      if(Math.abs(Math.abs(p.getX(j)-x)-.114)>.0001||Math.abs(Math.abs(p.getZ(j)-z)-.121)>.0001||
         Math.abs(Math.abs(p.getY(j)-20.058)-.03)>.0001)return;
    }
    seats.push({x,z,r});
  }
  const original=g.index.array;
  for(let i=0;i<original.length;i++)if(Math.floor(original[i]/24)!==Math.floor(i/36))return;

  const P=[],N=[],I=[];
  for(const {x,z,r} of seats){
    // An eased shoulder from the existing footprint to a close fitting
    // ferrule. Recess the base 2 mm into the paving, as in the export.
    const loop=(a,b,c,y)=>[[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],
      [a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]].map(([u,v])=>new T.Vector3(x+u,y,z+v));
    const rows=[loop(.114,.121,.027,20.028),loop(.114,.121,.027,20.069),
      loop(r+.009,r+.009,.014,20.116),loop(r+.009,r+.009,.014,20.165)];
    for(let j=0;j<8;j++){
      const k=(j+1)%8,start=P.length/3;
      for(let i=0;i<rows.length;i++){
        const row=rows[i],across=row[k].clone().sub(row[j]);
        const slope=rows[Math.min(i+1,3)][j].clone().sub(rows[Math.max(0,i-1)][j]);
        const normal=slope.cross(across).normalize();
        P.push(...row[j],...row[k]);N.push(...normal,...normal);
        const a=start+i*2;
        if(i)I.push(a-2,a,a-1,a-1,a,a+1);
      }
    }
    for(const side of [-1,1]){
      const start=P.length/3;
      for(const v of rows[side===1?3:0]){P.push(...v);N.push(0,side,0)}
      for(let j=1;j<7;j++)I.push(start,start+j+(side===1?1:0),start+j+(side===1?0:1));
    }
  }
  const offset=P.length/3-720;
  for(let i=720;i<p.count;i++){
    P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));
  }
  for(let i=1080;i<original.length;i++)I.push(original[i]+offset);
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  g.setIndex(I);g.computeBoundingBox();g.computeBoundingSphere();
}
