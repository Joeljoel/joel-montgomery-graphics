import * as T from './vendor/three.module.min.js';
import {ROCK,rockPart} from './splash-sandstone.js?v=0.1513.0-dev';
import {part} from './models.js?v=0.1628.0-dev';

// Bedded sandstone edging where the lagoon plaza boards run into the rising
// lawn. Visual only: every top stays within a few centimetres of the walkable
// grade, so the plaza and bank colliders are untouched.
export function plazaEdging(geom){
  const pad=geom.pads.find(p=>p.id==='plaza'),{groundAt,channelAt}=geom;
  const ring=pad.outline,n=ring.length,deck=pad.h;
  const inside=(x,z)=>{
    let hit=false;
    for(let i=0,j=n-1;i<n;j=i++){
      const [a,b]=ring[i],[c,e]=ring[j];
      if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)hit=!hit;
    }
    return hit;
  };
  // Outward corner normals, then the one stretch that the lawn stands over.
  const nodes=ring.map(([x,z],i)=>{
    const [a,b]=ring[(i+n-1)%n],[c,e]=ring[(i+1)%n],l=Math.hypot(c-a,e-b);
    let nx=(e-b)/l,nz=(a-c)/l;
    if(inside(x+nx*.15,z+nz*.15)){nx=-nx;nz=-nz}
    return {x,z,nx,nz};
  });
  const banked=nodes.map(({x,z,nx,nz})=>!channelAt(x+nx,z+nz)&&groundAt(x+nx,z+nz)>deck+.16);
  let first=0,count=0;
  for(let i=0;i<n;i++){
    if(!banked[i]||banked[(i+n-1)%n])continue;
    let k=0;while(k<n&&banked[(i+k)%n])k++;
    if(k>count){first=i;count=k}
  }
  const line=[];
  let length=0;
  for(let i=0;i<count;i++){
    const p=nodes[(first+i)%n],q=line.at(-1);
    if(q)length+=Math.hypot(p.x-q.x,p.z-q.z);
    line.push({...p,s:length});
  }
  const at=s=>{
    let i=1;while(i<line.length-1&&line[i].s<s)i++;
    const a=line[i-1],b=line[i],t=(s-a.s)/(b.s-a.s),mix=k=>a[k]+(b[k]-a[k])*t;
    return {x:mix('x'),z:mix('z'),nx:mix('nx'),nz:mix('nz')};
  };
  const out=(s,v)=>{const p=at(s);return [p.x+p.nx*v,p.z+p.nz*v]};
  const hash=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)};
  const tones=[0xc4a37c,0xb39270,0xceb08a,0xa98a69];

  // One worn block, swept round the curve between two arc lengths.
  function block(parent,s0,s1,near,far,top,seed){
    const rows=[],cuts=[0,.07,.36,.68,.94,1],mid=(near+far)/2;
    const skew=.09*(hash(seed+5)-.5),tilt=.05*(hash(seed+6)-.35);
    for(const f of cuts){
      const end=f===0||f===1,pinch=end?.89:1,drop=end?.035:0;
      const worn=.022*Math.sin(seed*2.3+f*5.1),h=top+worn-drop+tilt*(f-.5);
      const a=mid+(near-mid)*pinch+.03*Math.sin(seed+f*4.3),b=mid+(far-mid)*pinch+.05*Math.sin(seed*1.7+f*3.7);
      rows.push([[a+.025,deck-.34],[a-.012,h-.115],[a+.022,h-.036],[a+.10,h],
        [b-.12,h+.012],[b-.03,h-.045],[b,h-.14],[b-.02,deck-.34]].map(([v,y])=>{
        const [x,z]=out(s0+(s1-s0)*f+skew*(v-mid),v);return [x,y,z];
      }));
    }
    const pos=rows.flat(2),index=[],m=rows[0].length;
    for(let r=1;r<rows.length;r++)for(let k=1;k<m;k++){
      const d=r*m+k,c=d-1,b=d-m,a=b-1;
      index.push(a,b,d,a,d,c);
    }
    for(const r of [0,rows.length-1]){
      const base=pos.length/3;pos.push(...rows[r].flat());
      for(let k=2;k<m;k++)index.push(...(r?[base,base+k-1,base+k]:[base,base+k,base+k-1]));
    }
    // The outline may run either way round; face the skin outwards.
    let facing=0;
    const c=[0,1,2].map(k=>rows.flat().reduce((t,p)=>t+p[k],0)/(rows.length*m)),P=i=>[0,1,2].map(k=>pos[i*3+k]-c[k]);
    for(let i=0;i<index.length;i+=3){
      const [a,b,e]=[P(index[i]),P(index[i+1]),P(index[i+2])];
      facing+=a[0]*(b[1]*e[2]-b[2]*e[1])+a[1]*(b[2]*e[0]-b[0]*e[2])+a[2]*(b[0]*e[1]-b[1]*e[0]);
    }
    if(facing<0)for(let i=0;i<index.length;i+=3)[index[i+1],index[i+2]]=[index[i+2],index[i+1]];
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setIndex(index);geo.computeVertexNormals();
    rockPart(part(parent,geo,tones[Math.floor(hash(seed+9)*4)]),ROCK.cut);
  }
  return {
    length,
    // Render-grid vertices below the boards beside the stones. Dropping them
    // stops one-metre lawn triangles from sawing across the plank ends.
    under(x,z){
      if(x<pad.x0-2||x>pad.x1+2||z<pad.z0-2||z>pad.z1+2||!inside(x,z))return false;
      for(let i=1;i<line.length;i++){
        const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.z-a.z;
        const t=T.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);
        if(Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<1.6)return true;
      }
      return false;
    },
    build(parent,planters){
      const clear=(s,v,r)=>{const [x,z]=out(s,v);return planters.every(([a,b])=>Math.abs(a-x)>1.65+r||Math.abs(b-z)>.5+r)};
      const lawn=(s,v)=>groundAt(...out(s,v));
      for(let s=0,i=0;s<length-.3;i++){
        let L=.72+.76*hash(i);
        if(length-s-L<.75)L=length-s;
        const m=s+L/2,ease=T.MathUtils.smoothstep(Math.min(m,length-m),0,2.4);
        const top=Math.max(deck+.085+.055*ease,lawn(m,.36)+.045)+.045*(hash(i+40)-.4)*ease;
        block(parent,s+.018,s+L-.018,-.10,.46+.11*hash(i+70),top,i);
        s+=L;
      }
      // Short upper ledges step into the bank in uneven groups, with the
      // lawn left running down to the front course between them.
      for(let s=1.3,i=200;s<length-2.6;i++){
        const L=1.05+1.15*hash(i),m=s+L/2;
        const group=Math.sin(m*.47+.8)+.45*Math.sin(m*1.13)>.12;
        if(group&&[s,m,s+L].every(q=>clear(q,.8,.32))){
          const far=.98+.22*hash(i+30);
          block(parent,s+.02,s+L-.02,.43+.06*hash(i+60),far,lawn(m,far-.16)+.05+.04*hash(i+90),i);
        }
        s+=L;
      }
    }
  };
}
