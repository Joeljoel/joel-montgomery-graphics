// The regular Thrower's bomb: a small sibling of the Canopy carriers' pod (lobed shell, cream band with
// amber studs, orange collar, leaves and a lit fuse bead) in the little bot's own plum. View only.
// Unit shell radius; one shared vertex-coloured shell and one shared bead serve every held and thrown bomb.
import * as T from './vendor/three.module.min.js';

// Shell plum is the Thrower's own; the rest are the pod's baked paints (linear).
const PLUM=new T.Color(0x84386c),PLUM_LOW=new T.Color(0x5c2a4a),paint=(r,g,b)=>new T.Color(r/255,g/255,b/255);
const CREAM=paint(255,196,107),AMBER=paint(255,154,23),ORANGE=paint(255,121,6),LEAF=paint(29,82,7),LEAF_LOW=paint(22,63,6);
const LOBES=6,AROUND=30,ROWS=9;

export function bombGeometry(){
  const pos=[],nor=[],col=[],index=[];
  function add(geo,color,matrix){
    if(matrix)geo.applyMatrix4(matrix);
    const p=geo.attributes.position,n=geo.attributes.normal,base=pos.length/3;
    for(let i=0;i<p.count;i++){
      const c=typeof color==='function'?color(p.getY(i)):color;
      pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));col.push(c.r,c.g,c.b);
    }
    if(geo.index)for(const i of geo.index.array)index.push(base+i);
    else for(let i=0;i<p.count;i++)index.push(base+i);
    geo.dispose();
  }
  const at=(x,y,z,sx=1,sy=sx,sz=sx)=>new T.Matrix4().makeScale(sx,sy,sz).setPosition(x,y,z);

  // Lobed shell. Rows wrap onto themselves, so the smooth normals have no seam.
  {
    const p=[0,-.84,0],f=[];
    for(let r=1;r<ROWS;r++)for(let i=0;i<AROUND;i++){
      const v=r/ROWS*Math.PI,a=i/AROUND*Math.PI*2,k=Math.sin(v)*(.95+.055*Math.cos(a*LOBES));
      p.push(Math.sin(a)*k,-.84*Math.cos(v),Math.cos(a)*k);
    }
    p.push(0,.84,0);
    const top=p.length/3-1,q=(r,i)=>1+(r-1)*AROUND+i%AROUND;
    for(let i=0;i<AROUND;i++){
      f.push(0,q(1,i+1),q(1,i),top,q(ROWS-1,i),q(ROWS-1,i+1));
      for(let r=1;r<ROWS-1;r++)f.push(q(r,i),q(r,i+1),q(r+1,i+1),q(r,i),q(r+1,i+1),q(r+1,i));
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(f);g.computeVertexNormals();
    add(g,y=>y<-.1?PLUM_LOW:PLUM);
  }
  const lay=new T.Matrix4().makeRotationX(Math.PI/2);
  add(new T.TorusGeometry(.95,.125,6,24),CREAM,lay);
  for(let i=0;i<LOBES;i++){const a=(i+.5)/LOBES*Math.PI*2;add(new T.SphereGeometry(.115,6,4),AMBER,at(Math.sin(a)*1.05,0,Math.cos(a)*1.05))}
  add(new T.SphereGeometry(.34,12,5),ORANGE,at(0,.83,0,1,.36,1));
  // Leaves are thin closed blades, so the shell stays single sided.
  for(let i=0;i<3;i++){
    const g=new T.SphereGeometry(1,8,5),p=g.attributes.position;
    for(let k=0;k<p.count;k++){
      const x=p.getX(k),z=p.getZ(k),u=(z+1)/2;
      p.setXYZ(k,x*.17*(1-.45*u),p.getY(k)*.035+.3*Math.sin(u*2.3)-.1*u*u-.05*Math.abs(x),.08+.62*u);
    }
    g.computeVertexNormals();
    add(g,i?LEAF:LEAF_LOW,new T.Matrix4().makeRotationY(i/3*Math.PI*2+.4).setPosition(0,.86,0));
  }
  add(new T.CylinderGeometry(.055,.085,.44,7,1,true),LEAF,at(0,1.1,0));

  const out=new T.BufferGeometry();
  out.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  out.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
  out.setAttribute('color',new T.Float32BufferAttribute(col,3));
  out.setIndex(index);out.computeBoundingSphere();
  return out;
}

let shell,shellPaint,bead,beadPaint;
export function throwerBomb(parent,r){
  shell??=bombGeometry();
  shellPaint??=new T.MeshStandardMaterial({vertexColors:true,roughness:.45});
  bead??=new T.SphereGeometry(.15,10,7);
  beadPaint??=new T.MeshBasicMaterial({color:0xffc247});
  const g=new T.Group(),body=new T.Mesh(shell,shellPaint),fuse=new T.Mesh(bead,beadPaint);
  g.name='Thrower bomb';body.name='Thrower projectile shell';fuse.name='Thrower projectile fuse';
  body.castShadow=body.receiveShadow=true;
  fuse.position.y=1.38;g.add(body,fuse);g.scale.setScalar(r);parent.add(g);
  return g;
}
