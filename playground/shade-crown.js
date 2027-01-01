import * as T from './vendor/three.module.min.js';

// Understory.glb Shade. Six low boughs, five middle, four high and the little
// nine-sided leader. A lobe has two poles, a staggered double ring and, except
// at the leader, five narrow horizontal leaves. Keep its whole closed volume
// for shade. Weld the split corners for soft light and grow three overlapping
// rows from the bough, with a folded blade reaching every original leaf tip.
const blade=[0,1,2,0,2,3,1,4,2,2,4,5,2,5,3,4,6,5];
const folded=[0,1,2,0,2,3,1,4,2,2,4,5,2,5,6,2,6,3,4,7,5,5,7,6];
export function shadeCrown(source){
  const {position:p,normal:n,color:c}=source.attributes,index=source.index;
  if(source.groups.length||Object.keys(source.attributes).length!==3)return source;
  if(p?.count!==2790||n?.count!==2790||c?.itemSize!==3||c.count!==2790||index?.count!==4983)return source;
  const P=[],N=[],C=[],I=[],remap=new Int32Array(p.count).fill(-1);
  const put=(x,y,z,nx,ny,nz,r,g,b)=>{
    const s=1/Math.sqrt(nx*nx+ny*ny+nz*nz);
    P.push(x,y,z);N.push(nx*s,ny*s,nz*s);C.push(r,g,b);
  };
  // Retain the exact wood buffers first, including the prefix used by restTree.
  // 57 trunk vertices, then 15 per branch. Each ten-sector head spans
  // 120 split vertices and five eight-vertex blades. The leader has no blades.
  let first=0;
  const heads=[];
  for(let k=0;k<16;k++){
    const a=k<15?72+k*175:2682,m=k<15?10:9;
    for(let i=first;i<a;i++){
      if(c.getY(i)>c.getX(i))return source;
      remap[i]=P.length/3;
      P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(c.getX(i),c.getY(i),c.getZ(i));
    }
    const x=p.getX(a),z=p.getZ(a),y=p.getY(a+m),h=p.getY(a)-y;
    if(h<.6||h>1.3||p.getX(a+m)!==x||p.getZ(a+m)!==z)return source;
    heads.push({a,m,x,y,z,h});
    first=a+12*m+(k<15?40:0);
  }
  for(const {a,m,x,y,z,h} of heads){
    for(let i=a;i<a+12*m;){
      const count=i<a+2*m?m:5,X=p.getX(i),Y=p.getY(i),Z=p.getZ(i);
      for(let j=i;j<i+count;j++){
        if(p.getX(j)!==X||p.getY(j)!==Y||p.getZ(j)!==Z||c.getY(j)<=c.getX(j))return source;
        remap[j]=P.length/3;
      }
      const v=(Y-y)/h;
      put(X,Y,Z,(X-x)/h,3.6*(v-.49),(Z-z)/h,c.getX(i)*.75,c.getY(i)*.78,c.getZ(i)*.82);
      i+=count;
    }
  }
  for(let t=0;t<index.count;t+=3){
    const a=remap[index.getX(t)],b=remap[index.getX(t+1)],d=remap[index.getX(t+2)];
    if(a>=0&&b>=0&&d>=0)I.push(a,b,d);
    else if(a>=0||b>=0||d>=0)return source;
  }
  if(I.length!==3183)return source; // 425 wood + 636 closed crown triangles
  let seed=429;
  const rnd=()=>(seed=seed*48271%2147483647)/2147483647;
  for(const {a,m,x,y,z,h} of heads){
    const r=h*1.92,angle=i=>Math.atan2(p.getZ(i)-z,p.getX(i)-x);
    const red=c.getX(a),green=c.getY(a),blue=c.getZ(a);
    // Angle comes from the actual rim. Scale lengths from the depth of
    // this bough, with separate curves for its underside, skirt and top.
    // The brighter rib and rolled edges follow the turn of the blade.
    function leaf(turn,row,tip){
      const under=row===0,high=row===2;
      const dx=Math.cos(turn),dz=Math.sin(turn),sweep=(rnd()-.5)*.24;
      const end=high ? .82+.22*rnd() : under ? .81+.17*rnd() : .99+.12*rnd();
      const start=high ? .17 : under ? .24 : .52;
      const root=high ? .905 : under ? .14 : .73;
      const drop=high ? .22+.32*rnd() : under ? -.18+.32*rnd() : -.35+.47*rnd();
      const arch=under ? -.034 : high ? .35+.11*rnd() : .42+.09*rnd();
      const w=(.149+.073*rnd())*(high ? 1.12 : tip===undefined ? 1 : .72),roll=(rnd()-.5)*.23;
      const light=(under ? .83 : high ? 1.02 : 1.09)*(.78+.44*rnd()),warm=rnd()*.065;
      const tx=tip===undefined?x+dx*r*end:p.getX(tip);
      const ty=tip===undefined?y+drop*h:p.getY(tip);
      const tz=tip===undefined?z+dz*r*end:p.getZ(tip);
      // Do not stack internal leaves in the overlap between adjacent heads.
      if(tip===undefined&&m===10&&x*dx+z*dz<-(under ? .86 : high ? .48 : .65)*r)return;
      const base=P.length/3,rise=m===9&&high ? .75*arch : arch;
      function point(t,side,gain){
        const curve=4*t*(1-t),along=start*r*(1-t),across=r*(sweep*curve+side*w);
        const X=x+dx*along+(tx-x)*t+dz*across,Z=z+dz*along+(tz-z)*t-dx*across;
        let v=root*(1-t)+rise*curve+roll*side-.115*Math.abs(side)+(ty-y)/h*t;
        // The leader bends over sooner without breaking the original apex.
        if(m===9&&v>.92)v=.92+.08*(1-Math.exp(-10*(v-.92)));
        const Y=y+v*h;
        const slope=under ? -.2+.6*t : high ? -.12+2.2*t : .02+2.1*t;
        const bend=.49*side-roll,lightness=light*gain;
        put(X,Y,Z,dx*slope+dz*bend,1,dz*slope-dx*bend,
          (red+green*warm*t)*lightness,green*lightness,blue*lightness);
      }
      point(0,0,.46);
      point(.41,-1,.74);point(.41,0,1.16);point(.41,1,.78);
      point(.71,-.69,.84);if(!under)point(.71,0,1.18);point(.71,.69,.89);
      point(1,0,.92);
      for(const i of under?blade:folded)I.push(base+i);
    }
    for(let j=0;j<m;j++){
      const turn=angle(a+2*m+j*10);
      leaf(turn+.1*rnd(),0);
      leaf(turn-.17+.18*rnd(),1);
      leaf(turn-.38+.23*rnd(),2);
    }
    if(m===10)for(let j=0;j<5;j++){
      const tip=a+127+8*j;
      leaf(angle(tip),1,tip);
    }
  }
  const g=new T.BufferGeometry();
  for(const [name,values] of [['position',P],['normal',N],['color',C]])
    g.setAttribute(name,new T.Float32BufferAttribute(values,3));
  g.setIndex(I);g.computeBoundingBox();
  if(source.boundingBox&&!source.boundingBox.equals(g.boundingBox))return source;
  // Retain the loader's conservative culling sphere for the original batches.
  if(source.boundingSphere)g.boundingSphere=source.boundingSphere.clone();
  else g.computeBoundingSphere();
  return g;
}

// Keep the lower trunk and bough joints. Replace the five zero-width fins
// with bark-covered buttresses that start inside the trunk and end at the
// kit toes. The closed profile stays within the old root spread.
export function shadeRoots(source){
  const {position,normal,color}=source.attributes,index=source.index;
  const first=42,end=57,firstIndex=225,endIndex=240;
  if(position.count!==3767||index?.count!==12225||Object.keys(source.attributes).length!==3||
     normal?.itemSize!==3||color?.itemSize!==3||source.groups.length)return source;
  for(let i=firstIndex;i<endIndex;i++){
    const v=index.getX(i),base=first+3*Math.floor((i-firstIndex)/3);
    if(v<base||v>=base+3)return source;
  }

  const points=[],pigment=[],faces=[];
  // Along-root fraction, crest height and half-width at each cross-section.
  const profile=[[.18,1.9,.09],[.36,1.04,.16],[.57,.48,.155],[.81,.12,.10]];
  const sides=[-1,-.55,0,.55,1],foot=-.28;
  for(let i=first;i<end;i+=3){
    const x=position.getX(i+1),z=position.getZ(i+1),reach=Math.hypot(x,z);
    const toe=position.getY(i+1),top=position.getY(i);
    if(Math.abs(reach-1.3)>.001||Math.abs(toe+.12)>.001||Math.abs(top-1.9)>.001)return source;
    const dx=x/reach,dz=z/reach,base=points.length/3,root=(i-first)/3;
    for(const [run,height,width] of profile){
      for(const side of sides){
        const across=width*(1+.12*Math.cos(root*2.4))*side+.024*Math.sin(root*2.3)*Math.sin(Math.PI*run);
        const arch=Math.sqrt(1-side*side);
        const y=foot+(height-foot)*(1+.1*Math.sin(root*2.4))*arch;
        points.push(x*run-dz*across,y,z*run+dx*across);
        const grain=Math.cos(root*2.2+side*9.5+.8*run);
        const tone=(.60+.45*arch+.095*grain)*(1-.22*run);
        pigment.push(.155*tone,.086*tone,.044*tone);
      }
    }
    points.push(x,toe,z);
    pigment.push(.096,.051,.026);
    for(let j=0;j<3;j++){
      const row=base+j*5;
      for(let k=0;k<4;k++){
        const a=row+k;
        faces.push(a,a+1,a+5,a+1,a+6,a+5);
      }
      faces.push(row,row+5,row+4,row+4,row+5,row+9);
    }
    const last=base+15,tip=last+5;
    for(let k=0;k<4;k++)faces.push(last+k,last+k+1,tip);
    // Close the toe and the buried end of the buttress.
    faces.push(last,tip,last+4);
    for(let k=1;k<4;k++)faces.push(base,base+k+1,base+k);
  }
  const roots=new T.BufferGeometry();
  roots.setAttribute('position',new T.Float32BufferAttribute(points,3));
  roots.setIndex(faces);roots.computeVertexNormals();

  const result=new T.BufferGeometry(),retained=position.count-(end-first);
  for(const [name,extra] of [['position',points],['normal',roots.attributes.normal.array],['color',pigment]]){
    const a=source.attributes[name].array,combined=new Float32Array(retained*3+extra.length);
    combined.set(a.subarray(0,first*3));
    combined.set(a.subarray(end*3),first*3);
    combined.set(extra,retained*3);
    result.setAttribute(name,new T.BufferAttribute(combined,3));
  }
  const indices=[];
  for(let i=0;i<index.count;i++){
    if(i>=firstIndex&&i<endIndex)continue;
    const v=index.getX(i);
    if(v>=first&&v<end)return source;
    indices.push(v<first?v:v-(end-first));
  }
  for(const i of faces)indices.push(retained+i);
  result.setIndex(indices);
  result.boundingBox=source.boundingBox.clone();
  result.boundingSphere=source.boundingSphere.clone();
  return result;
}
