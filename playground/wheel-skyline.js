import * as T from './vendor/three.module.min.js';

// Leaves for the shrubs along the top of the Sun Wheel's rear wall. They were bare twenty-sided lumps, which read as
// cut green stone from the wheel and the ridge walk. Every lump keeps its place, size and pigment as a shaded heart,
// under overlapping folded leaves. One static mesh, no collision.
const HEART=.9,LEAVES=62;
const mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp;
const chance=(i,j,k)=>{const v=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return v-Math.floor(v)};

// lumps: [{x,y,z,w,h,d,color}], the centre and half size of each old icosahedron.
export function skylineFoliage(lumps){
  const V=()=>new T.Vector3(),P=[],N=[],C=[],I=[];
  // The unit icosahedron: shared corners, faces and face planes.
  const raw=new T.IcosahedronGeometry(1,0).attributes.position,corners=[],faces=[],planes=[];
  for(let i=0;i<raw.count;i+=3){
    const f=[0,1,2].map(j=>{
      const p=V().fromBufferAttribute(raw,i+j);
      let k=corners.findIndex(q=>q.distanceTo(p)<1e-4);
      if(k<0)k=corners.push(p)-1;
      return k;
    });
    faces.push(f);
    planes.push(V().add(corners[f[0]]).add(corners[f[1]]).add(corners[f[2]]).normalize());
  }
  const flat=planes[0].dot(corners[faces[0][0]]);
  const depth=p=>{let m=0;for(const n of planes)m=Math.max(m,n.dot(p));return m/flat};   // 1 on the old surface
  const d=V(),root=V(),n=V(),run=V(),side=V(),top=V(),q=V(),m=V(),t=V(),tone=new T.Color();
  const local=(p,l)=>t.set((p.x-l.x)/l.w,(p.y-l.y)/l.h,(p.z-l.z)/l.d);
  const push=(p,normal,shade)=>{P.push(p.x,p.y,p.z);N.push(normal.x,normal.y,normal.z);C.push(tone.r*shade,tone.g*shade,tone.b*shade)};
  let leaves=0;
  lumps.forEach((l,s)=>{
    const size=V().set(l.w,l.h,l.d),base=P.length/3;
    const dome=(out,p)=>out.copy(p).sub(l).divide(size).divide(size).normalize();
    tone.setHex(l.color);
    for(const c of corners){
      q.copy(c).multiply(size).multiplyScalar(c.y>0?HEART:1).add(l);   // the foot still closes on the wall
      push(q,dome(m,q),mix(.3,.62,c.y*.5+.5));
    }
    for(const f of faces)I.push(...f.map(i=>base+i));
    for(let k=0;k<LEAVES;k++){
      // Even spiral from the crown to the overhanging skirt.
      const y=.97-1.6*(k+.5)/LEAVES,ring=Math.sqrt(1-y*y),a=k*2.39996+s*1.7,r=j=>chance(s+1,k+1,j);
      d.set(Math.cos(a)*ring,y,Math.sin(a)*ring);
      if(d.z<-.62)continue;                       // the far side faces the empty canyon
      root.copy(d).multiplyScalar(.93/depth(d)).multiply(size).add(l);
      if(lumps.some(o=>o!==l&&depth(local(root,o))<.86))continue;
      dome(n,root);
      // Outward and down, so each row laps the next; tips lift a little and roll about the rib.
      run.set(d.x,-.4-.5*ring,d.z);run.addScaledVector(n,-run.dot(n)).normalize();
      side.crossVectors(n,run);
      run.addScaledVector(side,1.1*(r(1)-.5)).addScaledVector(n,.14+.3*r(2)).normalize();
      side.crossVectors(n,run).normalize().addScaledVector(n,.5*(r(3)-.5)).normalize();
      top.crossVectors(run,side).normalize();
      const long=1.02+.42*r(4),half=long*(.25+.06*r(5)),first=P.length/3;
      const light=mix(.62,1.12,clamp(.5+.5*y+.35*(r(6)-.5),0,1));
      const put=(u,w,drop,shade,lean)=>{
        q.copy(root).addScaledVector(run,u*long).addScaledVector(side,w*half).addScaledVector(top,-drop*long);
        q.y-=.24*long*u*u;                        // the rib arches and the tip hangs
        dome(m,q).addScaledVector(top,.6).addScaledVector(side,lean).normalize();
        push(q,m,light*shade);
      };
      put(0,0,0,.6,0);
      put(.46,-1,0,.93,-.25);put(.5,0,.075,1.1,0);put(.46,1,0,.93,.25);
      put(1,0,.02,1.06,0);
      for(const i of [0,1,2,0,2,3,1,4,2,2,4,3])I.push(first+i);
      leaves++;
    }
  });
  const geo=new T.BufferGeometry();
  for(const [name,data] of [['position',P],['normal',N],['color',C]])geo.setAttribute(name,new T.Float32BufferAttribute(data,3));
  geo.setIndex(I);
  geo.computeBoundingBox();geo.computeBoundingSphere();
  geo.userData={leaves};
  return geo;
}

export function wheelSkyline(parent,lumps,walls){
  const mesh=new T.Mesh(skylineFoliage(lumps),walls.material);
  mesh.name='Sun Wheel skyline foliage';
  mesh.castShadow=walls.castShadow;mesh.receiveShadow=walls.receiveShadow;
  parent.add(mesh);
  return mesh;
}
