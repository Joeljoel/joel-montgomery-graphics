import * as T from './vendor/three.module.min.js';

// The two rest pavilion parasols. The shared kit's canopy is four flats to a panel with a hard crease at the rim, over
// straight ribs that hang clear of the cloth. This redraws the cloth and frame for the pavilion's own merged copy only,
// in the kit's pigments: soft panels, a rolled shoulder and hem, seam piping, and ribs that follow the cloth.
// Table frame, seats, pole and finial are the kit's. The tabletop planting is fitted here. The Food Court and hub never pass through here.
const TABLE=[1192,2292],CLOTH=[890,1790],RIBS=1032;   // triangles and vertices; anything else is a different bake
const PANELS=10,STEP=2*Math.PI/PANELS,SEGS=6,PEAK=3.189;
// Cloth rows as [radius, roll below the collider's slope]. The last three turn the shoulder.
const ROWS=[[0,0],[.35,0],[.75,0],[1.1,0],[1.4,0],[1.62,0],[1.755,.01],[1.795,.028],[1.803,.045]];
const ribY=([r,roll])=>PEAK-r*(.18+.145*r)-roll;       // same slope as the parasol's topAt() in greybox.js
const puff=r=>.044*Math.min(1,r/1.1)-.008*Math.max(0,Math.min(1,(r-1.4)/.4));
const lift=t=>Math.sin(Math.PI*Math.max(0,Math.min(1,t)));


const PLANT=[724,988];   // CourtPicnic Picnic primitive: pot, leaves, six flower heads
const TAU=2*Math.PI;

function tabletopPlant(){
  const positions=[],colors=[],indices=[];
  const pigment=hex=>new T.Color(hex).toArray();
  const vertex=(x,y,z,color)=>{
    const i=positions.length/3;
    positions.push(x,y,z);colors.push(...color);
    return i;
  };
  const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
  const loop=(n,point)=>Array.from({length:n},(_,i)=>point(TAU*i/n,i));
  const join=(a,b)=>{
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      quad(a[i],b[i],b[j],a[j]);
    }
  };
  const profile=[
    [.156,.84000003,0x843722],[.174,.852,0x97432d],[.191,.891,0xae5438],
    [.225,1.014,0xb85c3e],[.239,1.106,0xb65a3b],[.2576,1.126,0xcd7652],
    [.2576,1.141,0xcd7652],[.247,1.152,0xc36b49],[.220,1.152,0xa64f34],
    [.214,1.125,0x793b2a],[.201,1.111,0x593524],[.136,1.110,0x67412d],
  ];
  // Wheel-thrown clay, rolled lip, and a recessed earth surface shared by the stems.
  const rings=profile.map(([r,y,hex])=>{
    const color=pigment(hex);
    return loop(16,q=>vertex(r*Math.cos(q),y,.1176+r*Math.sin(q),color));
  });
  for(let i=1;i<rings.length;i++)join(rings[i-1],rings[i]);
  const soil=vertex(0,1.108,.1176,pigment(0x573523)),edge=rings.at(-1);
  edge.forEach((i,k)=>indices.push(i,soil,edge[(k+1)%edge.length]));

  // Raised midribs and tucked edges give the leaves a curved blade in silhouette.
  const leaves=[
    [.040,.143,.345,1.168,.197,.071,0x608c2d],
    [-.041,.134,-.298,1.219,.138,.068,0x4c792e],
    [.038,.154,.210,1.065,.403,.064,0x527e29],
    [-.045,.097,-.144,1.294,-.175,.056,0x3b702f],
    [.045,.087,.261,1.205,-.058,.067,0x528132],
    [-.061,.156,-.284,1.091,.231,.067,0x659033],
    [-.052,.147,-.080,1.231,.321,.054,0x396a2c],
  ];
  for(const [x,z,tx,ty,tz,width,hex] of leaves){
    const dx=tx-x,dz=tz-z,length=Math.hypot(dx,dz),sx=-dz/length,sz=dx/length;
    const edge=pigment(hex).map(v=>v*.73),rib=pigment(hex).map(v=>v*1.13);
    const root=vertex(x,1.110,z,edge),tip=vertex(tx,ty,tz,edge);
    const rows=[[.24,.64],[.51,1],[.75,.69]].map(([t,w])=>{
      const px=x+t*dx,pz=z+t*dz,y=1.110+t*(ty-1.110)+.093*Math.sin(Math.PI*t);
      return [-1,0,1].map(s=>vertex(px+s*sx*width*w,y-Math.abs(s)*.025*w,pz+s*sz*width*w,s?edge:rib));
    });
    for(let k=0;k<2;k++){
      indices.push(root,rows[0][k+1],rows[0][k]);
      for(let r=1;r<rows.length;r++)quad(rows[r-1][k],rows[r-1][k+1],rows[r][k+1],rows[r][k]);
      indices.push(rows[2][k],rows[2][k+1],tip);
    }
  }

  const blooms=[
    [.124,1.269,.300,.105,.22,0xe88424],
    [.244,1.249,.305,.106,1.88,0xe45a38],
    [.013,1.320,.311,.107,-.33,0xd84330],
    [-.200,1.166,.334,.104,-.16,0xe75e42],
    [.041,1.154,.310,.095,1.12,0xd95132],
    [.068,1.363,.280,.106,1.66,0xdd4d34],
  ];
  const stem=pigment(0x49702d),gold=pigment(0xffc248),pollen=pigment(0xffd472);
  for(const [x,y,z,r,turn,hex] of blooms){
    const stemAxis=new T.Vector3(x*.62,y-1.109,z-.178).normalize();
    const across=stemAxis.clone().cross(new T.Vector3(0,0,1)).normalize(),back=across.clone().cross(stemAxis);
    const stalk=[[x*.38,1.109,.165,.009],[x*.70,(1.109+y)/2,(z+.152)/2-.009,.008],[x,y,z-.013,.006]]
      .map(([px,py,pz,w])=>loop(4,q=>{
        const offset=across.clone().multiplyScalar(w*Math.cos(q)).addScaledVector(back,w*Math.sin(q));
        return vertex(px+offset.x,py+offset.y,pz+offset.z,stem);
      }));
    join(stalk[0],stalk[1]);join(stalk[1],stalk[2]);
    const axis=new T.Vector3(Math.sin(turn),.34,Math.cos(turn)).normalize();
    const side=new T.Vector3(0,1,0).cross(axis).normalize(),up=axis.clone().cross(side);
    const point=(q,reach,depth,color)=>vertex(
      x+reach*(side.x*Math.cos(q)+up.x*Math.sin(q))+axis.x*depth,
      y+reach*up.y*Math.sin(q)+axis.y*depth,
      z+reach*(side.z*Math.cos(q)+up.z*Math.sin(q))+axis.z*depth,color);
    const petal=pigment(hex),throat=petal.map(v=>v*.63);
    const inner=loop(20,q=>point(q,r*.195,0,throat));
    const outer=loop(20,(q,i)=>point(q,r*[.63,.91,1,.91][i%4],
      [-.002,.009,.015,.009][i%4],petal));
    // The scalloped petal rim reads as five lobes around a raised pollen disc.
    join(inner,outer);
    const disc=loop(20,q=>point(q,r*.195,0,gold)),center=point(0,0,.013,pollen);
    disc.forEach((i,k)=>indices.push(i,disc[(k+1)%disc.length],center));
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Nine boards cut flush to the circular apron. Each contour is the intersection
// of a strip and a disc, inset on both cuts for the eased upper and lower edges.
function pavilionTop(table){
  const P=[],N=[],C=[],I=[],paint=table.attributes.color;
  for(let board=0;board<9;board++){
    const mid=(board-4)*.19992,half=.09716;
    const wood=new T.Color().fromBufferAttribute(paint,24*board);
    const vertex=(x,y,z,nx,ny,nz,shade)=>{
      const i=P.length/3;
      // The clay foot is offset from the pole. Keep its soft contact in the
      // timber itself, including the lips of the two seams beneath the pot.
      const d=Math.hypot(x,z-.1176);
      if(y>.81)shade*=.48+.52*T.MathUtils.smoothstep(d,.135,.305);
      P.push(x,y,z);N.push(nx,ny,nz);C.push(wood.r*shade,wood.g*shade,wood.b*shade);
      return i;
    };
    // Walk from the low-z seam up the right arc, then back down the left.
    // End boards have one continuous arc and just one straight cut.
    const end=board===0||board===8,steps=end?18:3;
    const samples=mid>-.3&&mid<.4?[-.34,-.22,-.14,0,.14,.22,.34]:[];
    function contour(inset,y,ny,shade){
      const r=.98-inset,w=half-inset,side=Math.sqrt(1-ny*ny),loop=[];
      const lo=Math.asin(Math.max(-1,(mid-w)/r)),hi=Math.asin(Math.min(1,(mid+w)/r));
      function arc(a,b){
        for(let i=0;i<=steps;i++){
          const t=a+(b-a)*i/steps,x=Math.cos(t),z=Math.sin(t);
          loop.push(vertex(r*x,y,r*z,x*side,ny,z*side,shade));
        }
      }
      function seam(sign){
        for(const x of samples)loop.push(vertex(-sign*x,y,mid+sign*w,0,ny,sign*side,shade));
      }
      if(board===0)arc(Math.PI-hi,TAU+hi);
      else if(board===8)arc(lo,Math.PI-lo);
      else {arc(lo,hi);seam(1);arc(Math.PI-hi,Math.PI-lo)}
      if(board!==0)seam(-1);
      return loop;
    }
    const bottom=contour(.006,.764,-1,.58);
    // Split normals where a sawn end meets a recessed seam. The outlines
    // still coincide, but the end highlight stops at the cut.
    function seamVertex(i,sign){
      const k=3*i,ny=N[k+1];
      if(Math.abs(ny)===1||N[k]===0)return i;
      P.push(P[k],P[k+1],P[k+2]);N.push(0,ny,sign*Math.sqrt(1-ny*ny));
      C.push(C[k],C[k+1],C[k+2]);
      return P.length/3-1;
    }
    function sides(loop){
      const start=loop.slice(),finish=loop.slice();
      function split(i,j,sign){
        start[i]=seamVertex(loop[i],sign);
        finish[j]=seamVertex(loop[j],sign);
      }
      if(board!==8)split(steps,end?0:steps+1+samples.length,1);
      if(board!==0)split(loop.length-1-samples.length,0,-1);
      return {start,finish};
    }
    let prev=sides(bottom),top;
    for(const row of [[0,.770,0,.68],[0,.829,0,.84],[.0032,.8368,Math.SQRT1_2,.96],[.011,.84,1,1]]){
      top=contour(...row);
      const next=sides(top);
      for(let i=0;i<top.length;i++){
        const j=(i+1)%top.length;
        I.push(prev.start[i],next.start[i],next.finish[j],prev.start[i],next.finish[j],prev.finish[j]);
      }
      prev=next;
    }
    const under=vertex(0,.764,mid,0,-1,0,.58);
    for(let i=0;i<bottom.length;i++)I.push(under,bottom[i],bottom[(i+1)%bottom.length]);
    const fan=(center,edge)=>{
      for(let i=1;i<edge.length;i++)I.push(center,edge[i],edge[i-1]);
    };
    if(!samples.length)fan(vertex(0,.84,mid,0,1,0,1),[...top,top[0]]);
    else {
      // Close each end separately so the contact gradient stays local.
      const n=steps+1,m=samples.length;

      let last;
      for(let i=0;i<m;i++){
        const col=[top[2*n+m+i],vertex(samples[i],.84,mid,0,1,0,1),top[n+m-1-i]];
        if(i===0)fan(col[1],top.slice(n+m-1,2*n+m+1));
        if(i===m-1)fan(col[1],[top.at(-1),...top.slice(0,n+1)]);
        if(last)for(let j=0;j<2;j++)I.push(last[j],last[j+1],col[j],col[j],last[j+1],col[j+1]);
        last=col;
      }
    }
  }
  const geo=new T.BufferGeometry();
  for(const [key,v] of [['position',P],['normal',N],['color',C]])geo.setAttribute(key,new T.Float32BufferAttribute(v,3));
  geo.setIndex(I);
  return geo;
}

export function restParasol(table,cloth){
  const fits=(g,[tris,verts])=>g?.index?.count===3*tris&&g.attributes.position?.count===verts&&g.attributes.color;
  if(!fits(table,TABLE)||!fits(cloth,CLOTH))return [table,cloth];
  // Match the packed kit's pot, leaf and finial boundaries before replacing the planting.
  const order=table.index.array;
  const planted=order[3*PLANT[0]]===1392&&order[3*768]===1464&&order[3*PLANT[1]]===1920;
  // Keep the kit faces outside the replacement ranges, in their original order.
  // The first 108 triangles are nine independent 24-vertex boards.
  let boards=planted&&order[324]===216;
  for(let i=0;boards&&i<9;i++){
    const z=table.attributes.position.getZ(24*i);
    boards=order[36*i]===24*i&&Math.abs(z-((i-4)*.19992-.09716))<.00001;
  }
  const used=[],to=new Map(),cut=[];
  for(let t=boards?324:0;t<3*RIBS;t++){
    if(planted&&t>=3*PLANT[0]&&t<3*PLANT[1])continue;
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

  const inserts=[];
  if(planted)inserts.push(tabletopPlant());
  if(boards)inserts.push(pavilionTop(table));
  const made=new T.BufferGeometry(),base=new T.BufferGeometry();
  for(const [key,v] of [['position',P],['normal',N],['color',C]]){
    made.setAttribute(key,new T.Float32BufferAttribute(v,3));
    const s=table.attributes[key];
    const retained=used.flatMap(i=>[s.getX(i),s.getY(i),s.getZ(i)]);
    for(const geo of inserts)retained.push(...geo.attributes[key].array);
    base.setAttribute(key,new T.Float32BufferAttribute(retained,3));
  }
  let offset=used.length;
  for(const geo of inserts){
    for(const i of geo.index.array)cut.push(offset+i);
    offset+=geo.attributes.position.count;
    geo.dispose();
  }
  made.setIndex(I);base.setIndex(cut);
  table.dispose();cloth.dispose();
  return [base,made];
}
