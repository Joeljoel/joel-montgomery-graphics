import * as T from './vendor/three.module.min.js';

// The two neighbouring bays share one opaque, indexed draw. Use the park's
// coating shader, with a constant finish across each face (linear vertex RGB).
const wood=[0xa65b31,0,.68],end=[0x743d25,0,.76],honey=[0xd78c47,0,.62];
const enamel=[0x14686b,0,.35],rim=[0x24918b,0,.38],bronze=[0xf5b455,.74,.35];
const cream=[0xffebbe,0,.89],mango=[0xffb138,0,.87],lagoon=[0x2cafab,0,.86];
const sides=[-1,1];
const samples=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const turn=(n,f)=>Array.from({length:n},(_,i)=>f(i*2*Math.PI/n));
const arc=f=>samples(12,t=>f(2*t-1));
const up=[0,1,0];

export function* pierShelters(parent,deck,finishShader,probe){
  const pos=[],rgb=[],mr=[],index=[],color=new T.Color();
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),dir=a.clone();

  // Each strip owns its edge normals. Smooth along a moulding, crisp where
  // the timber changes plane. Mirrored ends need opposite winding.
  function skin(rows,paint,out,loop=false){
    const start=pos.length/3,n=rows[0].length;
    a.fromArray(rows[0][0]);
    b.fromArray(rows[0][1]).sub(a);
    c.fromArray(rows[1][0]).sub(a);
    const flip=b.cross(c).dot(dir.fromArray(out))<0;
    color.setHex(paint[0]);
    for(const row of rows)for(const [x,y,z,shade=1] of row){
      pos.push(x,y,z);
      const gain=65535*shade;
      rgb.push(Math.round(color.r*gain),Math.round(color.g*gain),Math.round(color.b*gain));
      mr.push(Math.round(255*paint[1]),Math.round(255*paint[2]));
    }
    for(let j=1;j<rows.length;j++)for(let i=0;i<(loop?n:n-1);i++){
      const k=start+(j-1)*n+i,l=i===n-1?k+1-n:k+1;
      if(flip)index.push(k,k+n,l,l,k+n,l+n);
      else index.push(k,l,k+n,l,l+n,k+n);
    }
  }
  // Varying depth timber, with each section ordered around the grain.
  function timber(path,paints,cap=null){
    for(let i=0;i<4;i++){
      if(!paints[i])continue;
      const j=(i+1)%4,p=path[0],q=p[(i+2)%4];
      skin(path.map(row=>[row[i],row[j]]),paints[i],p[i].map((x,k)=>x-q[k]));
    }
    if(cap)for(const [p,q] of [[path[0],path[1]],[path.at(-1),path.at(-2)]])
      skin([[p[0],p[1]],[p[3],p[2]]],cap,p[0].map((x,k)=>x-q[0][k]));
  }
  // Post and ferrules are turned together. No end discs inside the joints.
  function post(x,z,h){
    const rings=[
      [0,.128],[.085,.128,enamel],[.13,.117,rim],[.29,.117,enamel],
      [.327,.1,bronze],[h-1.27,.1,wood],[h-1.21,.126,bronze],
      [h-1.02,.126,enamel],[h-.98,.1,rim],[h-.52,.1,wood],
      [h-.47,.157,bronze],[h-.35,.177,enamel],[h-.31,.177,rim],[h-.29,.107,enamel]
    ];
    const row=([y,r])=>turn(16,t=>[x+r*Math.cos(t),y,z+r*Math.sin(t)]);
    for(let i=1;i<rings.length;i++)skin([row(rings[i-1]),row(rings[i])],rings[i][2],[1,0,0],true);
  }

  for(const [x,z,run,dye] of [[79,-25,2,mango],[86,-21,3,lagoon]]){
    // Retain the opposing 12 cm corner offsets. Lift the rolled edges
    // above the headers and let each canvas panel billow between bows.
    const H=(u,v)=>3.95+.12*u*v+1.18*(1-v*v);
    const bow=(u,v)=>[x+2.5*u,H(u,v),z+run*v];
    const panels=5;
    for(let i=0;i<panels;i++){
      const paint=i%2?cream:dye;
      const across=f=>samples(5,t=>f(2*(i+t)/panels-1,4*t*(1-t)));
      const roof=arc(v=>across((u,puff)=>{
        const [X,Y,Z]=bow(u,v);
        return [X,Y+.085+.067*puff*(1-v*v),Z,.89+.11*puff];
      }));
      // Duplicate the reverse surface only for fabric. Closed structural
      // members use front faces throughout, including in the depth pass.
      skin(roof,paint,up);skin(roof,paint,[0,-1,0]);
      for(const s of sides){
        const edge=roof[s<0?0:roof.length-1];
        const lip=across((u,t)=>[x+2.5*u,H(u,s)-.062,z+s*(run+.18),.94+.06*t]);
        const hem=(rise,offset)=>across((u,t)=>[x+2.5*u,H(u,s)-.265-.16*t+rise,z+s*(run+offset)]);
        const fold=hem(.048,.19),bottom=hem(0,.177);
        for(const face of sides){
          skin([edge,lip,fold],paint,[0,1.2*face,s*face]);
          skin([fold,bottom],enamel,[0,0,s*face]);
        }
      }
      yield;
    }

    // Broad arch fascias at the open ends. The amber lamination runs
    // continuously from one springing to the other, flush in the teal edge.
    for(let i=0;i<=panels;i++){
      const u=2*i/panels-1,outer=i===0||i===panels;
      const X=x+u*2.5,w=outer?.117:.043;
      const arch=(v,drop,side)=>[X+side*w,H(u+side*w/2.5,v)+(outer?.132:.085)-drop,z+run*v];
      const depth=v=>outer?.305+.12*v*v:.115;
      if(outer){
        for(const [lo,hi,coat] of [[0,.19,rim],[.19,.35,honey],[.35,1,enamel]]){
          skin(arc(v=>[arch(v,lo*depth(v),u),arch(v,hi*depth(v),u)]),coat,[u,0,0]);
        }
        skin(arc(v=>[arch(v,0,-u),arch(v,depth(v),-u)]),wood,[-u,0,0]);
        skin(arc(v=>sides.map(s=>arch(v,0,s))),honey,up);
        skin(arc(v=>sides.map(s=>arch(v,depth(v),s))),end,[0,-1,0]);
        for(const s of sides)skin([0,depth(s)].map(d=>sides.map(b=>arch(s,d,b))),end,[0,0,s]);
      }else{
        // A narrow arris bears against the seam. Relieve both shoulders
        // so the bow cannot flash through the thin cloth at the eaves.
        skin(arc(v=>[arch(v,.014,-1),arch(v,0,0),arch(v,.014,1)]),honey,up);
        timber(arc(v=>[arch(v,.014,-1),arch(v,.014,1),arch(v,depth(v),1),arch(v,depth(v),-1)]),
          [null,wood,end,wood]);
        for(const v of sides)skin([
          [arch(v,.014,-1),arch(v,0,0),arch(v,.014,1)],
          [-1,0,1].map(s=>arch(v,depth(v),s))
        ],end,[0,0,v]);
      }
      yield;
    }

    // Tie all six bows together below the crown and at both eaves.
    for(const v of [-1,0,1]){
      const w=v?.116:.069;
      timber(sides.map(u=>{
        const X=x+u*(v?2.56:2.51),Z=z+run*v,y=H((X-x)/2.5,v)-.018;
        const low=y-(v?.32:.14);
        return [[X,y,Z-w],[X,y,Z+w],[X,low,Z+w],[X,low,Z-w]];
      }),[honey,wood,end,wood],end);
    }

    // Curved knees spring from the lower post band. One seats into the
    // straight header, the other follows the rising end arch.
    for(const u of sides)for(const v of sides){
      const [X,h,Z]=bow(u,v);
      post(X,Z,h);
      // The saddle laps the projecting header and the end of the arch.
      // A bronze through-pin is visible on the outer cheek.
      const cheek=X+u*.142;
      timber([-.13,.13].map(d=>[
        [cheek,h+.074,Z+d],[X+u*.038,h+.074,Z+d],
        [X+u*.038,h-.34,Z+d],[cheek,h-.34,Z+d]
      ]),[rim,enamel,enamel,enamel],enamel);
      const hub=(r,offset)=>turn(6,t=>[cheek+u*offset,h-.13+r*Math.cos(t),Z+r*Math.sin(t)]);
      skin([hub(.069,0),hub(.055,.023)],bronze,[u,0,0],true);
      skin([hub(.055,.023),hub(.008,.024),hub(.006,-.003)],bronze,[u,0,0],true);
      for(const along of [true,false]){
        const length=along?1.03:run*.51;
        const top=along?H(u*(1-length/2.5),v)-.076:H(u,v*(1-length/run))-.02;
        const section=t=>{
          const offset=.021+(length-.021)*t;
          const y=h-1.04+(top-h+1.04)*t+(along?.115:.205)*4*t*(1-t);
          const d=along?.19-.052*4*t*(1-t):.169+.09*4*t*(1-t);
          const point=(s,Y)=>along?[X-u*offset,Y,Z+s*.067]:[X+s*.067,Y,Z-v*offset];
          return [point(-1,y),point(1,y),point(1,y-d),point(-1,y-d)];
        };
        timber(samples(5,section),[honey,wood,end,wood],end);
      }
      yield;
    }
  }

  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Uint16BufferAttribute(rgb,3,true));
  g.setAttribute('parkMR',new T.BufferAttribute(new Uint8Array(mr),2,true));
  g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();
  const material=new T.MeshStandardMaterial({vertexColors:true});
  material.envMap=probe??null;material.envMapIntensity=.65;
  material.name='Canopy pier · canvas, cedar and fittings';
  material.onBeforeCompile=finishShader;
  material.customProgramCacheKey=()=>'park-mr-1';
  const m=new T.Mesh(g,material);
  m.name='Canopy pier shelters';
  m.position.y=deck;m.castShadow=m.receiveShadow=true;
  parent.add(m);
}
