import * as T from './vendor/three.module.min.js';
import {group,part,box,bake} from './models.js?v=0.1621.0-dev';

// Line-pressure gauges on the existing dark board at the end of the Filter
// Works return leg. Its faceplate closes over the painted chevrons, so the
// open side of the turn does the directing. View only. Everything stays inside
// the board's own outline (x 57.08..61.72, y 10.215..11.785) and within .18 of
// the faceplate. Park-local coordinates, seen from -Z, so screen right is -X.
const X=59.4,Y=11.16,FACE=47.645;

export function gaugeBoard(parent,finish){
  const plate=0x2b5474,navy=0x1c354b,ink=0x102b42,steel=0xa4b8c8,
    dial=0xd9e6e4,pipe=0x2f79b8,amber=0xffb825,red=0xe84d25;
  const g=group(parent);
  // d is the distance out from the faceplate.
  const at=(geometry,c,x,y,d)=>part(g,geometry,c,x,y,FACE-d);
  const block=(c,x,y,d,w,h,t)=>box(g,c,x,y,FACE-d,w,h,t);
  const flat=new T.PlaneGeometry(1,1).rotateY(Math.PI);
  const mark=(c,x,y,d,w,h,a)=>{
    const m=at(flat,c,x,y,d);
    m.scale.set(w,h,1);m.rotation.z=a;
  };
  // The chevrons end at z 47.665, behind this face. The board frames it.
  block(plate,X,11,-.035,4.3,1.34,.07);

  const bezel=new T.LatheGeometry([[.42,0],[.42,.09],[.395,.12],[.36,.12],[.335,.05]]
    .map(([r,d])=>new T.Vector2(r,d)),24).rotateX(-Math.PI/2);
  const face=new T.CircleGeometry(.34,24).rotateY(Math.PI);
  const hub=new T.CylinderGeometry(.045,.045,.045,10).rotateX(Math.PI/2);
  const tail=new T.CylinderGeometry(.04,.04,.27,8,1,true);
  for(const [u,needle] of [[1.45,-.72],[0,.24],[-1.45,-.28]]){
    const x=X+u;
    at(bezel,steel,x,Y,0);
    at(face,dial,x,Y,.05);
    for(let i=-3;i<=3;i++){
      const a=i*Math.PI/4;
      mark(i===3?red:ink,x-.265*Math.sin(a),Y+.265*Math.cos(a),.058,i%3?.028:.044,.085,a);
    }
    mark(ink,x-.095*Math.sin(needle),Y+.095*Math.cos(needle),.068,.036,.27,needle);
    at(hub,steel,x,Y,.07);
    // Each dial is fed through its own cock from the line below.
    at(tail,steel,x,10.625,.08);
    block(navy,x,10.63,.08,.13,.11,.13);
    block(amber,x-.07,10.63,.16,.26,.045,.03);
  }

  // One blue service line, in the same paint as the pipe in the entry court.
  at(new T.CylinderGeometry(.065,.065,3.6,12,1,true).rotateZ(Math.PI/2),pipe,X,10.45,.08);
  const collar=new T.CylinderGeometry(.095,.095,.05,12).rotateZ(Math.PI/2);
  const screw=new T.CylinderGeometry(.045,.045,.03,6).rotateX(Math.PI/2);
  for(const side of [-1,1]){
    at(collar,steel,X+side*1.67,10.45,.08);
    block(navy,X+side*1.8,10.45,.085,.2,.2,.17);
    for(const y of [10.43,11.57])at(screw,steel,X+side*2.06,y,.015);
  }

  const mesh=bake(g);
  mesh.name='Filter Works line gauges';
  mesh.castShadow=false; // the board behind already casts this outline
  // The return leg's own powder coat, so the panel answers the same light.
  if(finish){mesh.material.dispose();mesh.material=finish}
  return mesh;
}
