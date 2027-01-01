import * as T from './vendor/three.module.min.js';

// The boardwalk bend uses the same Shade asset as the lawns. Reuse its
// skirt, upper crown and v1635 trunk/roots. Open the flat underside of
// each lobe and fill that space with folded leaves following its old rim.
export function boardwalkShade(source, rooted) {
  const {position, color}=source.attributes;
  if(position.count!==2790||source.index?.count!==4983||
     rooted.attributes.position.count!==3857||rooted.index?.count!==12780)return rooted;

  const p=Array.from(rooted.attributes.position.array);
  const n=Array.from(rooted.attributes.normal.array);
  const c=Array.from(rooted.attributes.color.array);
  const faces=[];
  const point=i=>new T.Vector3().fromBufferAttribute(position,i);
  const pigment=i=>new T.Color().fromBufferAttribute(color,i);
  const bounds=rooted.boundingBox;
  const up=new T.Vector3(0,1,0);
  let seed=5297;
  const random=()=> (seed=seed*48271%2147483647)/2147483647;
  const emit=(v,normal,paint)=>{
    const i=p.length/3;
    v.clamp(bounds.min,bounds.max).toArray(p,p.length);
    normal.toArray(n,n.length);
    paint.toArray(c,c.length);
    return i;
  };

  const heads=Array.from({length:16},(_,i)=>{
    const start=i<15?72+i*175:2682, sectors=i<15?10:9;
    return {start,sectors,pole:point(start+sectors)};
  });
  // The closed lobe's bottom fan is the only part of its hull removed.
  const lowerPole=new Set();
  let welded=267; // 42 trunk + 15 three-ring boughs after shadeRoots
  for(const {sectors} of heads){
    lowerPole.add(welded+1);
    welded+=2+2*sectors;
  }

  const old=rooted.index.array;
  let removed=0;
  for(let i=0;i<3168;i+=3){
    const [a,b,d]=old.subarray(i,i+3);
    if(a>=42&&a<267&&b>=42&&b<267&&d>=42&&d<267)continue;
    if(lowerPole.has(a)||lowerPole.has(b)||lowerPole.has(d)){removed++;continue}
    faces.push(a,b,d);
  }
  if(removed!==159)return rooted;
  // Keep the old folded skirt and upper blades, including their silhouette
  // tips. The seven-vertex underside blades have their own winding pattern.
  let cursor=3168;
  while(cursor<12210){
    const a=old[cursor],under=old[cursor+13]===a+5&&old[cursor+14]===a+3;
    const count=under?18:24;
    if(old[cursor+count-2]!==a+(under?6:7))return rooted;
    if(!under)for(let j=0;j<count;j++)faces.push(old[cursor+j]);
    cursor+=count;
  }
  if(cursor!==12210)return rooted;
  for(let i=cursor;i<old.length;i++)faces.push(old[i]);

  function bough(centres,radii,paints,rings,sides,bend){
    const path=new T.CatmullRomCurve3(centres);
    const start=p.length/3;
    for(let row=0;row<=rings;row++){
      const t=row/rings,v=path.getPoint(t),tangent=path.getTangent(t);
      const across=new T.Vector3().crossVectors(up,tangent).normalize();
      const vertical=new T.Vector3().crossVectors(tangent,across);
      const u=t*(radii.length-1),i=Math.min(radii.length-2,Math.floor(u));
      const radius=T.MathUtils.lerp(radii[i],radii[i+1],u-i);
      for(let k=0;k<sides;k++){
        const a=k*2*Math.PI/sides;
        const normal=across.clone().multiplyScalar(Math.cos(a)).addScaledVector(vertical,Math.sin(a));
        const grain=Math.sin(a*3+bend+.7*t);
        const paint=paints[i].clone().lerp(paints[i+1],u-i).multiplyScalar(.99+.10*grain+.06*normal.y);
        emit(v.clone().addScaledVector(normal,radius*(1+.08*grain)),normal,paint);
      }
    }
    for(let row=0;row<rings;row++)for(let k=0;k<sides;k++){
      const a=start+row*sides+k,b=start+row*sides+(k+1)%sides;
      faces.push(a,b,a+sides,b,b+sides,a+sides);
    }
    const end=start+rings*sides;
    const foot=emit(centres[0].clone(),path.getTangent(0).negate(),paints[0]);
    const tip=emit(centres.at(-1).clone(),path.getTangent(1),paints.at(-1));
    for(let k=0;k<sides;k++){
      const next=(k+1)%sides;
      faces.push(foot,start+next,start+k,tip,end+k,end+next);
    }
  }

  function blade(base,angle,length,width,rise,roll,paint){
    const axis=new T.Vector3(Math.cos(angle),0,Math.sin(angle));
    const side=new T.Vector3(-axis.z,0,axis.x);
    const start=p.length/3;
    const sample=(t,edge,span)=>{
      const bow=4*t*(1-t);
      const v=base.clone().addScaledVector(axis,length*t).addScaledVector(side,width*(edge*span+.22*roll*bow));
      v.y+=length*(rise*t+.19*bow+span*(.16*roll*edge-.11*Math.abs(edge)));
      const normal=up.clone().addScaledVector(axis,-.79*(rise+.76*(1-2*t)))
        .addScaledVector(side,.35*edge-.25*roll).normalize();
      emit(v,normal,paint.clone().multiplyScalar(.87+.14*t+.11*(1-Math.abs(edge))*bow));
    };
    sample(0,0,0);
    for(const [t,span] of [[.28,.78],[.51,1],[.77,.65]])
      for(const edge of [-1,0,1])sample(t,edge,span);
    sample(1,0,0);
    faces.push(start,start+2,start+1,start,start+3,start+2);
    for(const row of [1,4])for(let k=0;k<2;k++){
      const a=start+row+k;
      faces.push(a,a+1,a+3,a+1,a+4,a+3);
    }
    faces.push(start+7,start+8,start+10,start+8,start+9,start+10);
  }

  for(const [head,{start,sectors,pole}] of heads.entries()){
    const h=position.getY(start)-pole.y;
    const leafColor=pigment(start);
    if(head<15){
      const base=start-15;
      const rings=[0,5,10].map(offset=>Array.from({length:5},(_,i)=>point(base+offset+i)));
      const centres=rings.map(ring=>ring.reduce((sum,v)=>sum.add(v),new T.Vector3()).multiplyScalar(.2));
      const radii=rings.map((ring,i)=>ring.reduce((sum,v)=>sum+v.distanceTo(centres[i]),0)*.2);
      const paints=[0,5,10].map(offset=>pigment(base+offset));
      const [foot,knee,tip]=centres;
      const lateral=new T.Vector3(-tip.z,0,tip.x).normalize();
      knee.addScaledVector(lateral,.13*Math.sin(head*2.4));
      const shoulder=foot.clone().lerp(knee,.36).addScaledVector(lateral,-.08*Math.cos(head*2.4));
      bough([foot,shoulder,knee,tip],[radii[0]*1.46,radii[0]*1.19,radii[1]*1.16,radii[2]],
        [paints[0],paints[0],paints[1],paints[2]],5,7,head);
      const forkBase=knee.clone().lerp(tip,.23);
      const forkTip=pole.clone().addScaledVector(lateral,.67*(head%2?1:-1));
      forkTip.y+=.15;
      bough([forkBase,forkBase.clone().lerp(forkTip,.52).addScaledVector(up,-.07),forkTip],
        [radii[1]*.66,radii[1]*.43,.025],[paints[1],paints[1],paints[2]],3,5,head);
    }
    for(let j=0;j<sectors;j++){
      const rim=point(start+2*sectors+10*j).sub(pole);
      const radius=Math.hypot(rim.x,rim.z),angle=Math.atan2(rim.z,rim.x);
      // Two overlapping sprays leave small gaps at the rim and stagger the
      // leaf ends. The inner leaf shadows the junction under every other spray.
      for(let k=0;k<(j%2?2:3);k++){
        const turn=angle+[-.27,.19,.05][k]+.14*(random()-.5);
        const run=radius*[.39,.52,.15][k];
        const root=pole.clone().add(new T.Vector3(Math.cos(turn)*run,h*[.10,.20,.035][k],Math.sin(turn)*run));
        const length=radius*([.57,.54,.49][k]+.13*(random()-.5));
        const width=length*(.21+.082*random());
        const fall=[-.22,-.13,-.28][k]+.33*(random()-.5);
        const paint=leafColor.clone().lerp(pigment(start+sectors),.20+.19*random());
        paint.multiplyScalar(.81+.22*random());
        blade(root,turn,length,width,fall,2*random()-1,paint);
      }
    }
  }
  // Compact only after assembly to keep the retained source triangles intact.
  const remap=new Int32Array(p.length/3).fill(-1);
  const vertices=[],normals=[],colors=[];
  for(let i=0;i<faces.length;i++){
    const v=faces[i];
    if(remap[v]===-1){
      remap[v]=vertices.length/3;
      const a=v*3;
      vertices.push(p[a],p[a+1],p[a+2]);
      normals.push(n[a],n[a+1],n[a+2]);
      colors.push(c[a],c[a+1],c[a+2]);
    }
    faces[i]=remap[v];
  }
  const result=new T.BufferGeometry();
  result.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  result.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  result.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  result.setIndex(faces);
  result.computeBoundingBox();
  if(!result.boundingBox.equals(bounds))return rooted;
  result.boundingSphere=rooted.boundingSphere.clone();
  return result;
}
