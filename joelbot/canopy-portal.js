import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';
import {bake,part} from './models.js?v=0.10.0';

// A rounded sandstone reveal around the existing dry passage. The inner
// outline follows the soffit and only flares outward toward daylight.
export function canopyPortal(parent,r){
  const arch=[];
  for(const y of [21.15,22.2,23.35,24.4])arch.push([-r.half,y,-1,0]);
  for(let i=0;i<=22;i++){
    const a=Math.PI*(1-i/22),v=r.half*Math.cos(a);
    arch.push([v,r.soffit(v),Math.cos(a),Math.sin(a)]);
  }
  for(const y of [24.4,23.35,22.2,21.15])arch.push([r.half,y,1,0]);

  const profile=[
    [.68,.045],[.12,.075],[-.24,.25],
    [-.51,.55],[-.57,.88],[-.36,1.25],
    [-.05,1.68],[.31,2.17],
  ];
  const leaf=new T.OctahedronGeometry(1),tuft=new T.IcosahedronGeometry(1);
  const greens=[0x477f35,0x6b9b38,0x86af3f,0xacbd49];
  const entries=[];
  for(const sign of [-1,1]){
    const mouth=sign<0?r.x0:r.x1;
    const center=r.centre(mouth);
    const ring=(i,j)=>{
      const [d,spread]=profile[i], [v,y,horizontal,vertical]=arch[j];
      const weather=.84+.16*Math.sin(v*2.2+y*.93+sign*1.6)+.12*Math.sin(y*2.4-sign);
      const width=spread*weather;
      return [
        mouth+sign*(-d+Math.min(.29,spread*.22)*Math.sin(y*2.65+v*.8+sign)),
        y+Math.min(.79,width*.72)*vertical,
        center+v+width*horizontal,
      ];
    };
    entries.push(arch.map((_,j)=>ring(0,j)));
    const pos=[],indices=[];
    for(let i=0;i<profile.length;i++)for(let j=0;j<arch.length;j++){
      pos.push(...ring(i,j));
      if(i&&j){
        const n=i*arch.length+j,p=n-arch.length;
        if(sign<0)indices.push(p-1,p,n,p-1,n,n-1);
        else indices.push(p-1,n,p,p-1,n-1,n);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    part(parent,geo,0xc48858);

    // Swap only the west shoulders once the complete kit is available.
    const trim=sign<0?new T.Group():parent;
    if(sign<0)parent.add(trim);
    // Horizontally bedded shoulders interrupt the curved lip at the sides.
    // Their inside edges sit beyond the 5.3-unit opening.
    const profileRings=[[0,.78],[.15,.94],[.38,1],[.73,.97],[.91,.87],[1,.65]];
    const shades=[0xb97549,0xd5955f,0xc18255,0xe2a871];
    for(const side of [-1,1]){
      for(let row=0;row<4;row++){
        const seed=sign*.82+side*2.3+row*1.27;
        const base=21.0+row*1.21+.18*Math.sin(seed);
        const x=mouth+sign*(.11+.17*Math.sin(seed));
        const z=center+side*(4.41+.11*Math.cos(seed));
        const pt=[],faces=[],sides=12;
        const width=1.4+.24*Math.sin(seed),depth=1.20+.12*Math.cos(seed);
        for(let k=0;k<profileRings.length;k++){
          const [f,scale]=profileRings[k];
          for(let j=0;j<sides;j++){
            const a=j*2*Math.PI/sides;
            const r=scale*(1+.07*Math.sin(3*a+seed));
            pt.push(x+width*r*Math.cos(a),base+1.47*f+.085*Math.sin(a+seed),z+depth*r*Math.sin(a));
            if(k){
              const c=k*sides+j,d=k*sides+(j+1)%sides;
              faces.push(c-sides,c,d,c-sides,d,d-sides);
            }
          }
        }
        const lid=pt.length/3-sides;
        for(let j=1;j<sides-1;j++)faces.push(lid,lid+j+1,lid+j);
        const bed=new T.BufferGeometry();
        bed.setAttribute('position',new T.Float32BufferAttribute(pt,3));
        bed.setIndex(faces);bed.computeVertexNormals();
        part(trim,bed,shades[(row+(side>0?1:0))%shades.length]);
      }
    }
    // Spill down the shoulders and stop above the crown of the usable
    // opening. The far ledge carries a longer cascade on its outer edge.
    const plants=sign<0?[[-3.45,26.88,7],[1.05,27.29,2],[3.66,26.84,10]]:
      [[-3.44,26.82,9],[-.78,27.29,2],[3.45,26.78,6]];
    for(const [v,y,length] of plants){
      const x=mouth+sign*.23,z=center+v;
      const bedParent=sign<0&&Math.abs(v)>3?trim:parent;
      const moss=part(bedParent,tuft,0x73883b,x,y,z);
      moss.scale.set(.37,.135,.51);
      for(let i=0;i<7;i++){
        const a=i*2.4;
        const frond=part(bedParent,leaf,greens[i%4],x+.25*Math.cos(a),y+.16,z+.33*Math.sin(a));
        frond.scale.set(.55,.09,.21);
        frond.rotation.set(.16,a,.38,'YXZ');
      }
      for(let strand=0;strand<3;strand++)for(let k=0;k<length-(strand===1?0:1);k++){
        const t=k/length,side=v<0?-1:1;
        const reach=.22+.30*Math.sin(t*Math.PI*.84);
        const trail=z+(strand-1)*.20+.14*Math.sin(7*t+strand)+side*t*.3;
        const offshoot=part(bedParent,leaf,greens[(k+strand)%4],x+sign*reach,y-k*.225,trail);
        offshoot.scale.set(.105,.245*(1-t*.42),.24*(1-t*.4));
        offshoot.rotation.x=(k%2?1:-1)*.48;
        offshoot.rotation.y=.19*Math.sin(k);
      }
    }
    if(sign<0){
      bake(trim);
      parkAsset('Shelves',model=>{
        const stone=new T.MeshPhongMaterial({vertexColors:true,shininess:5,specular:0x14100c});
        const leaves=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:10,specular:0x151909});
        model.traverse(o=>{
          if(o.isMesh&&!o.material.map)o.material=o.name.startsWith('Cascade')?leaves:stone;
        });
        model.position.set(mouth,21.5,center);
        parent.add(model);
        parent.remove(trim);
      },'0.282.0-dev');
    }
  }
  // Continue the two rounded mouths through the passage as one lining,
  // so the old slabs cannot show through as sharp edges between the joins.
  const pos=[],indices=[],length=12;
  for(let i=0;i<=length;i++)for(let j=0;j<arch.length;j++){
    const t=i/length,a=entries[0][j],b=entries[1][j];
    const relief=Math.sin(t*Math.PI)*(.095+.064*Math.sin(arch[j][1]*3.8+t*12));
    pos.push(
      T.MathUtils.lerp(a[0],b[0],t),
      T.MathUtils.lerp(a[1],b[1],t)+arch[j][3]*relief,
      T.MathUtils.lerp(a[2],b[2],t)+arch[j][2]*relief,
    );
    if(i&&j){
      const n=i*arch.length+j,p=n-arch.length;
      indices.push(p-1,n,p,p-1,n-1,n);
    }
  }
  const lining=new T.BufferGeometry();
  lining.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  lining.setIndex(indices);lining.computeVertexNormals();
  part(parent,lining,0xb47b51);

}
