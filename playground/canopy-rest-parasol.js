import * as T from './vendor/three.module.min.js';

// The two rest pavilion parasols. The shared kit's canopy is four flats to a panel with a hard crease at the rim, over
// straight ribs that hang clear of the cloth. This redraws the cloth and frame for the pavilion's own merged copy only,
// in the kit's pigments: soft panels, a rolled shoulder and hem, seam piping, and ribs that follow the cloth.
// Table, seats, pole, finial and pot are the kit's. The Food Court and hub never pass through here.
const TABLE=[1192,2292],CLOTH=[890,1790],RIBS=1032;   // triangles and vertices; anything else is a different bake
const PANELS=10,STEP=2*Math.PI/PANELS,SEGS=6,PEAK=3.189;
// Cloth rows as [radius, roll below the collider's slope]. The last three turn the shoulder.
const ROWS=[[0,0],[.35,0],[.75,0],[1.1,0],[1.4,0],[1.62,0],[1.755,.01],[1.795,.028],[1.803,.045]];
const ribY=([r,roll])=>PEAK-r*(.18+.145*r)-roll;       // same slope as the parasol's topAt() in greybox.js
const puff=r=>.044*Math.min(1,r/1.1)-.008*Math.max(0,Math.min(1,(r-1.4)/.4));
const lift=t=>Math.sin(Math.PI*Math.max(0,Math.min(1,t)));

export function restParasol(table,cloth){
  const fits=(g,[tris,verts])=>g?.index?.count===3*tris&&g.attributes.position?.count===verts&&g.attributes.color;
  if(!fits(table,TABLE)||!fits(cloth,CLOTH))return [table,cloth];
  // Everything before the ribs stays. Renumber it, so no vertex order is assumed.
  const order=table.index.array,used=[],to=new Map(),cut=[];
  for(let t=0;t<3*RIBS;t++){
    const i=order[t];
    if(!to.has(i)){to.set(i,used.length);used.push(i)}
    cut.push(to.get(i));
  }

  // Pigments come from the kit, so both palettes stay exact.
  const paint=(g,i)=>{const c=g.attributes.color;return [c.getX(i),c.getY(i),c.getZ(i)]};
  const panel=k=>{
    const p=cloth.attributes.position,a=(k+.5)*STEP;let best=0,near=Infinity;
    for(let i=0;i<p.count;i++){
      const d=Math.hypot(p.getX(i)-1.484*Math.cos(a),p.getZ(i)-1.484*Math.sin(a));
      if(d<near){near=d;best=i}
    }
    return paint(cloth,best);
  };
  const pair=[panel(0),panel(1)],timber=paint(table,order[3*RIBS]);
  const piping=pair[pair[0][2]>pair[1][2]?1:0].map(v=>v*.8);   // a deeper shade of the stripe, not the cream

  const P=[],N=[],C=[],I=[];
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  // A smooth sheet of rows by columns. `face` is the side its first real triangle looks towards.
  function sheet(grid,colour,face){
    const first=P.length/3,w=grid[0].length,normals=grid.flat().map(()=>new T.Vector3());
    const flat=grid.flat(),tris=[];let flip=null;
    const tri=(i,j,k)=>{
      a.fromArray(flat[i]);b.fromArray(flat[j]).sub(a);c.fromArray(flat[k]).sub(a);
      const n=b.cross(c);
      if(n.lengthSq()<1e-14)return;
      flip??=n.x*face[0]+n.y*face[1]+n.z*face[2]<0;
      if(flip)n.negate();
      for(const v of [i,j,k])normals[v].add(n);
      tris.push(flip?[i,k,j]:[i,j,k]);
    };
    for(let r=0;r+1<grid.length;r++)for(let s=0;s+1<w;s++){
      const i=r*w+s;tri(i,i+1,i+w+1);tri(i,i+w+1,i+w);
    }
    flat.forEach((v,i)=>{
      const n=normals[i];if(n.lengthSq()<1e-20)n.fromArray(face);n.normalize();
      P.push(...v);N.push(n.x,n.y,n.z);C.push(...colour);
    });
    for(const t of tris)I.push(...t.map(i=>first+i));
  }
  // Radius along the seam at angle q, side across it.
  const at=(q,r,side,y)=>[r*Math.cos(q)-side*Math.sin(q),y,r*Math.sin(q)+side*Math.cos(q)];

  for(let k=0;k<PANELS;k++){
    const q=k*STEP;
    // One double-sided sheet: over the shoulder, down the valance and round the hem.
    const cols=Array.from({length:SEGS+1},(_,s)=>s/SEGS);
    const hem=t=>2.305-.1*lift(t)**1.3,rim=t=>ribY(ROWS.at(-1))+puff(1.803)*lift(t);
    const on=(r,y)=>cols.map(t=>[r*Math.cos(q+t*STEP),y(t),r*Math.sin(q+t*STEP)]);
    sheet([...ROWS.map(row=>on(row[0],t=>ribY(row)+puff(row[0])*lift(t))),
      on(1.797,t=>rim(t)+.5*(hem(t)+.012-rim(t))),
      on(1.785,t=>hem(t)+.012),on(1.776,hem),on(1.764,t=>hem(t)+.012)],pair[k%2],[0,1,0]);
    // Piping over the seam. Its edges sit just under the cloth.
    const seam=[[.075,0],...ROWS.slice(1)];
    sheet(seam.map(row=>{
      const r=row[0],w=Math.min(.018,.12*r),y=ribY(row),edge=y+puff(r)*lift(w/r/STEP)-.003;
      return [at(q,r,-w,edge),at(q,r,0,y+.013),at(q,r,w,edge)];
    }),piping,[0,1,0]);
    // Rib tucked under the same seam, tapering to the rim.
    const rib=[[.045,0],...ROWS.slice(1,7)],side=s=>rib.map(row=>{
      const y=ribY(row)-.004,f=1-.45*row[0]/1.755;
      return [at(q,row[0],s*.02*f,y),at(q,row[0],0,y-.042*f)];
    });
    for(const s of [-1,1])sheet(side(s),timber,[-s*Math.sin(q),-.3,s*Math.cos(q)]);
    // Short stretcher from the runner up to the rib.
    const foot=[.07,2.5],head=[.75,ribY([.75,0])-.03],bar=[[0,-.014],[.012,.008],[-.012,.008]];
    for(let i=0;i<3;i++){
      const e=[bar[i],bar[(i+1)%3]],sx=(e[0][0]+e[1][0])/2,sy=(e[0][1]+e[1][1])/2;
      sheet([foot,head].map(([r,y])=>e.map(([x,h])=>at(q,r,x,y+h))),timber,[-sx*Math.sin(q),sy,sx*Math.cos(q)]);
    }
  }
  // Runner collar on the pole, inside the pole's own collider.
  const ring=Array.from({length:PANELS+1},(_,i)=>i*STEP);
  sheet([[.047,2.455],[.08,2.47],[.08,2.53],[.047,2.545]].map(([r,y])=>ring.map(q=>[r*Math.cos(q),y,r*Math.sin(q)])),timber,[1,-1,0]);

  const made=new T.BufferGeometry(),base=new T.BufferGeometry();
  for(const [key,v] of [['position',P],['normal',N],['color',C]]){
    made.setAttribute(key,new T.Float32BufferAttribute(v,3));
    const s=table.attributes[key];
    base.setAttribute(key,new T.Float32BufferAttribute(used.flatMap(i=>[s.getX(i),s.getY(i),s.getZ(i)]),3));
  }
  made.setIndex(I);base.setIndex(cut);
  table.dispose();cloth.dispose();
  return [base,made];
}
