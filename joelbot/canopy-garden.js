import * as T from './vendor/three.module.min.js';
import {group,part,box,bake} from './models.js?v=0.10.0';

// The spring passes through the southern reveal at x146 z-101.
// Leave the entire water throat below the existing stone soffit clear.
export function canopyGarden(parent,d,O,bluffs,forest){
  const c=d.canopy;
  if(!c?.outcrop)return;
  const g=group(parent),bud=new T.IcosahedronGeometry(1),leaf=new T.OctahedronGeometry(1);
  const puff=(geo,col,x,y,z,w,h,r)=>{
    const m=part(g,geo,col,x,y,z);m.scale.set(w,h,r);return m;
  };
  const green=[0x267041,0x399449,0x81b92d,0xb3d83d];
  function cluster(x,y,z,s,flowers=true){
    for(let j=0;j<11;j++){
      const a=j*2.4,r=s*(.41+.11*Math.sin(j));
      const m=puff(leaf,green[j%4],x+r*Math.cos(a),y+s*(.2+j*.024),z+r*Math.sin(a),s*.81,s*.12,s*.22);
      m.rotation.set(0,-a,.13+.079*j,'YXZ');
    }
    if(flowers)for(let j=0;j<4;j++){
      const u=x+s*.37*Math.sin(4*j),v=z+s*.38*Math.cos(4*j);
      puff(bud,j%2?0xff7123:0xffb315,u,y+s*.75,v,s*.22,s*.23,s*.22);
      puff(bud,0xffdb48,u,y+s*.93,v,s*.12,s*.1,s*.12);
    }
  }
  function cascade(x,y,z,n){
    for(let j=-1;j<=1;j++){
      const count=n-Math.abs(j)*3+j;
      for(let i=0;i<count;i++){
        const s=.29*(1-.62*i/count);
        puff(leaf,green[(i+j+5)%4],x+.08*Math.sin(i),y-i*.235,z+j*.35+.1*Math.cos(i*3),s*.81,s*1.57,s)
          .rotation.x=(i%2?.5:-.5);
      }
    }
    cluster(x,y+.1,z,1.1);
  }
  // Broad bevels with a dark diagonal bedding plane and a sunlit upper lip.
  function shelf(x,y,z,w,h,r,colour){
    const geo=new T.CylinderGeometry(1,1,1,9,3),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),e=p.getZ(i);
      const k=(Math.abs(b)>.41?.75:1)*(.99+.084*Math.cos(x+3*a+4*e));
      p.setXYZ(i,w*(a*k+b*.07),h*(b*1.05+.11*a+.085*e),r*(e*k+.08*b));
    }
    geo.computeVertexNormals();
    part(g,geo,colour,x,y,z);
  }
  const tones=[0xc37140,0xea9758,0xffb668,0xd78851];
  for(const b of c.outcrop.slice(0,2)){
    const x=b.x-O,z=b.z,dir=Math.sign(z+105);
    for(let j=0;j<5;j++){
      const y=21.3+j*1.58,u=x+.31*Math.sin(j*3+dir),v=z-dir*j*.46;
      shelf(u,y-.57,v,4.3,.76,3.03,0x924c31);
      shelf(u,y,v,4.54,1.62,3.22,tones[(j+1+dir)%4]);
      if(j%2===0)cluster(u-3.45,y+.66,v+dir*1.28,1.27,j!==0);
    }
    cascade(x-3.79,28.65,z-dir*2,12);
    cluster(x+2.25,28.61,z-dir*1.35,1.6);
  }
  // Offset the crown pieces towards the sides of the existing arch.
  for(const side of [-1,1]){
    for(const [z,w,y] of [[-108,2.85,28.4],[-104.85,2.24,28.95],[-101.4,2.56,28.57]]){
      shelf(146+side*2,y,z,2,1.54,w,tones[Math.round(-z)%4]);
      shelf(146+side*1.87,y+.81,z,1.9,.74,w*.97,0xffba73);
    }
    cluster(146+side*2.76,29.69,-103.75,1.46);
    cluster(146+side*2.83,29.22,-108,1.35,false);
    cascade(146+side*3.76,29.64,-106.85,9);
  }
  for(const [x,y,z,s] of [[136,26,-113,1.6],[139,23.1,-110,1.13],[141,22.15,-96,1.35],
    [149,26,-117,1.42],[151,23,-98,1.3],[155,22.31,-98,1.5],[160,23.6,-115,1.63],
    [165,26.92,-116,1.76],[170,25.24,-114,1.95],[174,24.15,-110,1.62]]){
    shelf(x,y-.39,z,s*1.38,1.21,s*1.3,0xe6944d);
    shelf(x,y+.06,z,s*1.18,.58,s*1.15,0x76952a);
    cluster(x,y+.22,z,s);
  }


  // Follow the existing cliff courses. Deep greens underneath give way
  // to lime-lit tips. Keep trunks on the back shelves, clear of route C.
  const crown=new T.SphereGeometry(1,7,5);
  function canopy(x,y,z,r,top=false){
    const start=g.children.length;
    for(let i=0;i<7;i++){
      const a=2.4*i+x,rad=i<5?r*.61:r*.21,size=r*(.89-.039*i);
      const m=puff(crown,[0x125e41,0x23833a,0x358f36,0x55a52e,0x6eb529,0x88c62d,0xa0d538][i],
        x+Math.cos(a)*rad,y+r*(i*.133-.2),z+Math.sin(a)*rad,size,size*.79,size*.92);
      m.rotation.y=a;
    }
    if(!top)forest.crest(g,start,'bluffs',x,y-.69*r,z,x+z,r*.45,r*.57,r*.44);
  }
  for(const [i,[x,z,w,depth,h]] of bluffs.entries()){
    const y=21.4+h,front=i<6?z+.62*depth:z,west=i<6?x:x-.62*w;
    canopy(x,y+.35,z,w*.39);
    canopy(west,y-.56,front,w*.285);
    if(i<6){
      canopy(x-w*.54,y-2.55,z+depth*.55,w*.28);
      cascade(x-.16*w,y-1.3,z+.78*depth,10+i%3);
    }
  }
  for(const [x,y,z,size] of [[137,25,-113,1.95],[142,23,-117,1.53],[150,25,-117,1.68],
      [160,23,-116,1.8],[166,26,-116,2.04],[171,24,-114,1.8],[141,22,-93,1.84],
      [151,25,-92,2.15],[156,24,-93,1.73],[162,22,-94,1.91]]){
    canopy(x,y+.7,z,size);
    if(size>1.9){
      const start=g.children.length;
      part(g,new T.CylinderGeometry(.24,.48,4.5,7),0x94512e,x,y+2,z);
      canopy(x,y+4.6,z,size*1.18,true);
      forest.tree(g,start,x,y,z,false,.86,x-z,true);
    }
  }

  // Short trailing clusters frame the opening above the swimmer lane.
  for(const [x,y,z,n] of [[142.8,29.4,-103.2,9],[142.5,28.4,-109,12],
      [149.2,29.4,-106,9],[146.6,27.9,-96.9,10],[141.1,26.6,-114.5,9]]){
    cascade(x,y,z,n);
  }
  // A short honey-timber lookout on the existing north lawn spur.
  // All trim follows the real grade, keeping the C junction and spur mouth open.
  const trail=group(parent),wood=0xa35122,brass=0xffb335,steel=0x225162;
  const grade=c.geom.groundAt;
  const post=(x,z,lit)=>{
    const y=grade(x,z),h=lit?1.76:1.05;
    box(trail,wood,x,y+h/2,z,.23,h,.23);
    box(trail,steel,x,y+.15,z,.31,.35,.31);
    box(trail,brass,x,y+h-.09,z,.29,.11,.29);
    if(lit){
      box(trail,steel,x,y+h,z,.49,.13,.49);
      box(trail,0xffefab,x,y+h+.33,z,.39,.55,.39);
      for(const du of [-.18,.18])for(const dv of [-.18,.18])
        box(trail,wood,x+du,y+h+.33,z+dv,.044,.57,.044);
      part(trail,new T.CylinderGeometry(.08,.45,.28,4),steel,x,y+h+.74,z).rotation.y=Math.PI/4;
      box(trail,brass,x,y+h+.91,z,.12,.18,.12);
    }else box(trail,steel,x,y+h+.044,z,.31,.16,.31);
  };
  for(const x of [152.41,155.59]){
    for(let j=0;j<4;j++){
      const z=-121+j*1.9;
      post(x,z,j===0||j===3);
      if(j)for(const h of [.49,.91]){
        const a=grade(x,z-1.9),b=grade(x,z);
        box(trail,h>.5?0xe49c46:wood,x,(a+b)/2+h,z-.95,.15,.125,Math.hypot(1.9,b-a)).rotation.x=-Math.atan2(b-a,1.9);
      }
    }
    cluster(x+(x<154?-.68:.68),grade(x,-116),-116,.86);
  }
  for(let i=0;i<14;i++){
    const z=-121.1+.42*i;
    const tread=box(trail,[0xc57938,0xe3974c,0xd68c4f][i%3],154,grade(154,z)-.023,z,3.1,.113,.402);
    tread.rotation.x=Math.atan2(grade(154,z-.21)-grade(154,z+.21),.42);
    tread.rotation.z=Math.atan2(grade(155.55,z)-grade(152.45,z),3.1);
  }
  bake(g).castShadow=false;
  bake(trail).castShadow=false;
}
