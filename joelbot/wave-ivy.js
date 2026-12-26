import * as T from './vendor/three.module.min.js';
// Wave Pool, right of the waterfall: climbing vines over the sandstone cheek. They replace the solid
// trailing() clumps one for one: same five strands, reach and seed draws, so every later plant stays put.
// Woody runners root in the lip soil, hug the rock and carry folded leaves; everything joins the same bake.

// Half outline of a leaf, root at the origin and tip at -Y: [half width, drop, height off the wall].
const OVATE=[[.17,.03,-.02],[.285,.4,-.015],[.16,.75,-.05]];
const LOBED=[[.21,-.05,-.03],[.36,.3,-.045],[.155,.62,-.02]];
const RIB=[[0,0,0],[0,.31,.085],[0,.66,.06],[0,1,-.09]];
// Rib is 0-3, then three edge points a side.
const SIDE=[0,4,1,4,5,1,5,6,1,6,2,1,6,3,2];

function leaf(edge,back){
  const pos=[];
  for(const [x,y,z] of RIB)pos.push(x,-y,z);
  for(const s of [-1,1])for(const [x,y,z] of edge)pos.push(s*x,-y,z);
  const idx=[...SIDE];
  for(let i=0;i<SIDE.length;i+=3){
    const [a,b,c]=SIDE.slice(i,i+3).map(v=>v>3?v+3:v);
    idx.push(a,c,b);
  }
  const front=new T.BufferGeometry();
  front.setAttribute('position',new T.Float32BufferAttribute(pos,3));front.setIndex(idx);front.computeVertexNormals();
  if(!back)return front;
  const nor=[...front.attributes.normal.array],n=pos.length/3,geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([...pos,...pos],3));
  geo.setAttribute('normal',new T.Float32BufferAttribute([...nor,...nor.map(v=>-v)],3));
  geo.setIndex([...idx,...idx.map(i=>i+n).reverse()]);
  return geo;
}

export function waveIvy({part,dec,greens,rnd}){
  const blades=[leaf(OVATE,true),leaf(LOBED,true)],faces=[leaf(OVATE,false),leaf(LOBED,false)],shade=faces[1];
  const tone=(c,k)=>new T.Color(c).multiplyScalar(k).getHex();
  const deep=tone(greens[0],.7),dark=[0,1,2,3].map(i=>tone(greens[i],.84));

  // Three-sided tapered stem through a list of points.
  function stem(points,r0,r1,tx,tz,nx,nz,color){
    const pos=[],idx=[],last=points.length-1;
    points.forEach((p,k)=>{
      const r=r0+(r1-r0)*k/last;
      for(let q=0;q<3;q++){
        const u=q*Math.PI*2/3,c=r*Math.sin(u),d=r*Math.cos(u);
        pos.push(p[0]+tx*c+nx*d,p[1],p[2]+tz*c+nz*d);
        if(k){const i=k*3+q,m=k*3+(q+1)%3;idx.push(i-3,i,m,i-3,m,m-3)}
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    part(dec,geo,color);
  }

  return function climb(x,y,z,nx,nz,length){
    const tx=nz,tz=-nx,yaw=Math.atan2(nx,nz);
    // Overlapping leaves drape over the planted lip, so no bare soil shows above the runners.
    for(let i=0;i<18;i++){
      const row=Math.floor(i/6),w=Math.sin(x*3.1+z*1.7+i*2.4),v=Math.sin(x+z*2.3+i*4.1);
      const s=(i%6-2.5)*.47+(row%2?.2:-.03)+.1*w,out=.36+.13*row+.07*v-.2*s*s;
      const m=part(dec,faces[(i+row)%3?0:1],v<-.3?dark[1+(i&1)]:greens[w>.4?2:v>.2?1:0],
        x+tx*s+nx*out,y+.2-row*.43+.09*v,z+tz*s+nz*out);
      m.rotation.set(-.3-.12*v,yaw+.45*s,.4*s+.3*w,'YXZ');m.scale.set(1.12+.14*w,1.05+.14*w,1);
    }
    for(let j=-2;j<=2;j++){
      const reach=length*(.44+.56*rnd()),a=rnd()*6,n=Math.ceil(reach/.54);
      // The top bends back into the lip soil; below it the runner wanders and lies against the rock.
      const at=(f,side=0,lift=0)=>{
        const root=Math.max(0,1-f*reach/.6);
        const s=j*.45*(1-.3*root)+.2*Math.sin(a+f*5.3)+.07*Math.sin(a*2.7+f*reach*2.1)+side;
        const out=.1+.07*Math.cos(f*5+j)-.75*root*root+.3*Math.exp(-((f*reach-.5)**2)/.6)+lift;
        return [x+tx*s+nx*out,y-f*reach+.1*root,z+tz*s+nz*out];
      };
      const place=(geo,color,p,size,wide,turn,roll,lean)=>{
        const m=part(dec,geo,color,...p);
        m.rotation.set(lean,yaw+turn,roll,'YXZ');m.scale.set(size*wide,size,size);
      };
      stem(Array.from({length:n+1},(_,k)=>at(k/n*.97)),.066,.018,tx,tz,nx,nz,j%2?0x5f5a2c:0x6b5a35);
      for(let k=0;k<n;k++){
        const f0=k/n,tip=f0>.7;
        // A dark leaf flat on the stone closes the gaps behind the runner.
        if(k%2===0)place(shade,deep,at(f0+.1/n,.1*Math.sin(a+k),-.05),.98-.36*f0,1.12,0,.7*Math.sin(a*3+k*1.9),-.06);
        for(const dir of [-1,1]){
          const f=Math.min(.97,(k+.3+dir*.22)/n),w=Math.sin(a+k*2.4+dir*1.3),v=Math.sin(a*1.7+k*4.1+dir*2.2);
          const size=(1.04-.46*f)*(1+.2*w),g=tip?2+(k+j&1):v>.45?2:dir*w>0?1:0;
          // Every third pair stands on a short side shoot, breaking the straight columns.
          const shoot=!tip&&(k+j+6)%3===1&&dir===(k%2?1:-1),p=at(f,shoot?dir*.27:dir*.03,.03+.05*(1+v));
          if(shoot){p[1]-=.1;stem([at(f),p],.028,.014,tx,tz,nx,nz,0x5f6b2c)}
          place((dir>0?blades:faces)[(k+j+(dir>0?1:0)+6)%3?0:1],v<-.35?dark[g]:greens[g],p,size,.98+.2*v,
            dir*(.3+.22*v),dir*(.6+.38*w),-.2-.17*v);
        }
      }
      // One leaf closes the end of each runner.
      place(blades[0],greens[3],at(.96,0,.05),.5,.9,.3*Math.sin(a),.25*Math.cos(a),-.12);
    }
  };
}
