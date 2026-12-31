import * as T from './vendor/three.module.min.js';
import {part,box} from './models.js?v=0.1626.0-dev';

// Helmet space, +Z towards the visor. Fit the enamel shell with a slightly
// squared band, then round off the gores as they meet the covered button.
export function robotopiaCap(g){
  const navy=0x102d46,teal=0x105061,welt=0x246273,orange=0xff7224,ivory=0xfff0ca;
  // Buttons and eyelets are small even in the fitting close-up.
  const stud=new T.SphereGeometry(1,12,8);
  function button(color,x,y,z,w,h=w,d=w){
    const mesh=part(g,stud,color,x,y,z);
    mesh.scale.set(w,h,d);
    return mesh;
  }
  function surface(color,cols,rows,point){
    const positions=[],indices=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      positions.push(...point(i/cols,j/rows));
      const n=positions.length/3-1;
      if(i&&j)indices.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    part(g,geo,color);
  }
  // Radius, height at the brow. The band drops towards the nape.
  const profile=[[.73,.187],[.982,.187],[1,.195],[1,.209],[.995,.222],
    [.99,.286],[.944,.35],[.86,.396],[.74,.432],[.56,.461],[.31,.48],[.04,.487]];
  function dome(angle,j,offset=0){
    const [r,y]=profile[j],s=Math.sin(angle),c=Math.cos(angle);
    const scale=(r+offset)/(Math.abs(s)**2.5+Math.abs(c)**2.5)**(.2*r);
    return [.39*s*scale,y-(.042*(1-c*c)+.058*Math.min(c,0)**2)*r,.026+.366*c*scale];
  }
  for(const [first,last,color] of [[0,2,navy],[2,3,orange],[3,4,navy],[4,11,teal]]){
    surface(color,48,last-first,(u,v)=>dome(2*Math.PI*u,first+Math.round(v*(last-first))));
  }
  for(let k=0;k<6;k++){
    const a=(k+.5)*Math.PI/3;
    surface(navy,2,7,(u,v)=>dome(a+(u-.5)*.032,4+Math.round(7*v),.004));
  }
  button(orange,0,.487,.026,.039,.018,.039);

  // A rolled sandwich peak. Both edges wrap into the side panels and
  // the centre arches high enough to leave the blinking eyes clear.
  function peak(u,v,h){
    const a=(u-.5)*Math.PI,x=Math.sin(a),reach=Math.cos(a)**.72;
    return [.358*x,.221-.052*x*x-.015*v*reach+h,.106+reach*(.155+.332*v)];
  }
  surface(navy,32,5,(u,v)=>peak(u,1-v,.005));
  surface(0x082037,32,5,(u,v)=>peak(u,v,-.03));
  for(const [lo,hi,color] of [[-.03,-.024,navy],[-.024,-.006,orange],[-.006,.005,teal]])
    surface(color,32,1,(u,v)=>peak(u,1,v?hi:lo));
  surface(welt,32,1,(u,v)=>peak(u,.912-.016*v,.0065));

  // Raised park monogram. The R carries a little signal mast, echoed
  // on the wardrobe icon. Bend the embroidery to follow the front panel.
  const mark=new T.Shape();
  mark.moveTo(-.083,-.073);mark.lineTo(-.083,.071);mark.lineTo(.012,.071);
  mark.bezierCurveTo(.092,.071,.093,-.009,.048,-.022);
  mark.lineTo(.09,-.073);mark.lineTo(.032,-.073);mark.lineTo(-.006,-.027);
  mark.lineTo(-.031,-.027);mark.lineTo(-.031,-.073);mark.closePath();
  const hole=new T.Path();
  hole.moveTo(-.031,.009);hole.lineTo(.005,.009);
  hole.bezierCurveTo(.032,.009,.032,.037,.005,.037);
  hole.lineTo(-.031,.037);hole.closePath();mark.holes.push(hole);
  const badge=new T.ExtrudeGeometry(mark,{depth:.009,curveSegments:6,bevelSegments:1,bevelSize:.002,bevelThickness:.002});
  const {position:p,normal}=badge.attributes;
  const n=new T.Vector3();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i);
    p.setZ(i,p.getZ(i)+.388-.36*y-2.8*y*y-.86*x*x);
    // Carry the panel normal across the long triangles of the letter.
    n.fromBufferAttribute(normal,i);
    n.set(n.x+1.72*x*n.z,n.y+(.36+5.6*y)*n.z,n.z).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
  }
  part(g,badge,ivory,0,.31,0);
  box(g,ivory,-.056,.391,.345,.016,.044,.016).rotation.x=-.72;
  button(orange,-.056,.405,.333,.017);
  // The strap, brass keeper and paired eyelets read from the chase camera.
  box(g,navy,0,.179,-.34,.266,.059,.024,.007);
  box(g,orange,-.066,.179,-.354,.058,.065,.016,.007);
  box(g,navy,-.066,.179,-.363,.029,.039,.009,.004);
  for(const x of [.008,.051,.094])button(welt,x,.179,-.354,.008,.008,.004);
  for(const s of [-1,1]){
    const [x,y,z]=dome(s*2*Math.PI/3,7);
    for(const [c,r,d] of [[welt,.022,0],[navy,.012,.003]]){
      const eyelet=button(c,x+s*d,y+d,z-d*.5,r,r,.005);
      eyelet.rotation.set(-.62,s*2.02,0,'YXZ');
    }
  }
}
