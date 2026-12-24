import * as T from './vendor/three.module.min.js';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.685.0-dev';
import {ledges} from './raft-rock.js?v=0.948.0-staffrocks';

// The rock either side of the Staff Gate. A slab sheet with two lumps, flattened balls on a green
// box and a flat orange panel used to meet at the gate posts. The raft crossing's ledges now carry
// on round both jambs and die into the back of the steel, which stays the only straight edge here.
// Park-local x/z, world y; see raft-rock.js for how a run is walked. Scenery only.
// The posts fill x -108.47..-107.93 and -100.07..-99.53, z -6.49..-5.87.
// Beds start level below the paving, so both flights cut across them instead of stepping them.

const RUNS=[
  // West side. The low wall beside the staff stair steps up at the gate shoulder.
  {seed:3307,path:[[-108,-21.3],[-108,-6.42]],out:.06,wide:10,least:3,beds:.78,
    floor:()=>7.3,crest:(x,z)=>z>-7.7?13:11.98,flush:()=>false,bias:()=>-.04},
  // Shoulder above it, wrapped round from the near bank ledges.
  {seed:1621,path:[[-109.3,-7.87],[-108,-7.87],[-108,-6.42]],out:.06,wide:3,least:2,beds:.85,
    floor:(x,z)=>z>-7.4?12.6:11.9,crest:()=>19,flush:()=>false,bias:()=>-.02},
  // Guest face, from the post along the public steps, behind their rail, and back to the garden wall.
  {seed:7429,path:[[-108.4,-5.98],[-111.78,-5.98],[-111.78,-12.95]],out:.06,wide:6,least:3,beds:.82,
    floor:(x,z)=>z>-6.55?7.6:11.9,crest:()=>18.95,flush:()=>false,bias:x=>x<-110.8?.1:0},
  // East side. Close the gap between the post and the intake wall.
  {seed:509,path:[[-100,-6.38],[-100,-7.75]],out:.08,wide:3,least:2,
    floor:()=>7.85,crest:()=>20,flush:()=>false,bias:()=>.02},
  // Over the bay's steel jamb, in from the rock above its roof.
  {seed:2851,path:[[-98.55,-8.7],[-98.55,-5.78],[-99.66,-5.78]],out:.06,wide:4,least:2,
    floor:()=>14,crest:()=>20,flush:()=>false}
];

export function staffGateRock(parent){
  const P=[],K=[],N=[],I=[];
  for(const run of RUNS){
    const g=ledges(run),from=P.length/3;
    for(const [list,name] of [[P,'position'],[K,'color'],[N,'normal']])for(const n of g.attributes[name].array)list.push(n);
    for(const i of g.index.array)I.push(from+i);
    g.dispose();
  }
  const g=new T.BufferGeometry();
  for(const [list,name] of [[P,'position'],[K,'color'],[N,'normal']])g.setAttribute(name,new T.Float32BufferAttribute(list,3));
  g.setIndex(I);
  const mesh=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,shininess:4,specular:0x111111}));
  stoneSkin(mesh,ROCK.natural,'Staff gate · approach ledges',undefined,0,true);
  mesh.name='Staff gate · approach ledges';mesh.receiveShadow=true;parent.add(mesh);
  return mesh;
}
