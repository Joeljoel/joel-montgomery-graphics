// Rain poncho hood: the authored fold rests on the back; a pram-style bonnet in
// the same vinyl swings over the helmet while water falls on it. Display only.
import * as T from './vendor/three.module.min.js';
const PONCHO=6,BARE=0,SHADES=5;
const cl=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=cl(x);return x*x*(3-2*x)},mix=(a,b,u)=>a+(b-a)*u;

// ---- when, and the reach ----
export function hoodReach(rig){
  const state={k:0,hands:0,want:false,ready:false,source:''};
  let time,reset,wet=0,dry=0,calm=0,console;
  const clear=()=>{state.k=state.hands=wet=dry=0;state.want=false;calm=1};
  const busy=(s,frame)=>!!(s.attack>0||s.overheated||s.slide||s.skim||s.grinding||s.flume||s.dashTime>0||s.dazed||s.hero||
    s.hitPulse>0||s.death||!s.health||s.raft?.mounted||s.carrying||s.transfer||s.buttonPress||s.grip||s.vault||s.ladderY!=null||
    s.plunge||s.flight!=='ordinary'&&s.flight!=='float'||s.snacks?.held||s.snacks?.finish||s.pulse?.source||s.pulse?.shot||s.soaring||s.waterJet||
    s.palmBody||s.tumble||s.fitAmount>.02||s.breaker||s.finale||s.clawView||s.rideHop||s.free||s.cut||s.pitFall||frame?.rare||rig.lounge>0||
    // Both hands are on the seated arcade idle until he gets up.
    (console??=rig.root.getObjectByName('Controller'))?.visible);
  state.update=(p,s,frame)=>{
    const fresh=time===undefined||reset!==s.resetId;
    const dt=fresh?0:Math.max(0,Math.min(.08,s.time-time));
    time=s.time;reset=s.resetId;state.source=s.overheadWater||'';
    const o=s.outfit;
    if(fresh||!state.ready||o?.torso!==PONCHO||o.head!==BARE&&o.head!==SHADES){clear();return state}
    if(state.source){wet=Math.min(.3,wet+dt);dry=0}else{dry+=dt;wet=Math.max(0,wet-2*dt)}
    if(wet>=.3)state.want=true;else if(dry>=.9)state.want=false;
    const goal=state.want?1:0;
    if(busy(s,frame)){
      // Hands go straight back to the action. A half-drawn hood settles the near way.
      calm=0;state.hands=Math.max(0,state.hands-dt*14);
      state.k=cl(state.k+(state.k>.5?1:-1)*dt*3.5);
    }else if((calm+=dt)>.2&&state.k!==goal){
      state.hands=Math.min(1,state.hands+dt/.15);
      if(state.hands>.85)state.k=cl(state.k+(goal?1:-1)*dt/.5);
    }else state.hands=Math.max(0,state.hands-dt/.22);
    const w=ease(state.hands);
    if(w>0){
      // From the roll behind the neck to the rim beside each cheek, and back again.
      const u=ease(state.k);
      // Arm joints compose ZXY: with the arm overhead, outward is a negative side turn.
      for(const {side,arm,elbow} of rig.limbs){
        const a=arm.rotation,e=elbow.rotation;
        a.set(mix(a.x,mix(-2.42,-2.60,u),w),mix(a.y,0,w),mix(a.z,-side*(.88+.10*Math.sin(Math.PI*u)),w));
        e.set(mix(e.x,mix(-1.55,-.30,u),w),mix(e.y,0,w),mix(e.z,-side*.40,w));
        arm.scale.y=mix(arm.scale.y,1.32,w);
      }
      rig.head.rotation.x+=w*.10*Math.sin(Math.PI*u);
    }
    return state;
  };
  return state;
}

// ---- the authored fold, as its own mesh so it can give way ----
export function splitFold(poncho){
  const folds=[],meshes=[];
  poncho.traverse(o=>{if(o.isMesh)meshes.push(o)});
  for(const mesh of meshes){
    const g=mesh.geometry,p=g.attributes.position,index=g.index;
    if(!index)continue;
    // Weld by position, then take the one island that rises above the neckline.
    const ids=new Map(),of=[],up=[];
    for(let i=0;i<p.count;i++){
      const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e4)).join();
      if(!ids.has(k)){ids.set(k,up.length);up.push(up.length)}
      of.push(ids.get(k));
    }
    const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
    for(let i=0;i<index.count;i+=3)for(let j=1;j<3;j++)up[root(of[index.getX(i)])]=root(of[index.getX(i+j)]);
    const tall=new Set();
    for(let i=0;i<p.count;i++)if(p.getY(i)>.35)tall.add(root(of[i]));
    const parts=[[],[]];
    for(let i=0;i<index.count;i+=3)parts[+tall.has(root(of[index.getX(i)]))].push(index.getX(i),index.getX(i+1),index.getX(i+2));
    if(!parts[0].length||!parts[1].length)continue;
    const [shell,roll]=parts.map(list=>{
      const q=new T.BufferGeometry();
      for(const [name,a] of Object.entries(g.attributes))q.setAttribute(name,a);
      Object.assign(q.morphAttributes,g.morphAttributes);q.morphTargetsRelative=g.morphTargetsRelative;
      q.setIndex(list);return q;
    });
    mesh.geometry=shell;
    const fold=new T.Mesh(roll,mesh.material);fold.name='Rain hood • folded';
    if(mesh.morphTargetDictionary)fold.morphTargetDictionary={...mesh.morphTargetDictionary};
    mesh.parent.add(fold);fold.position.copy(mesh.position);fold.quaternion.copy(mesh.quaternion);fold.scale.copy(mesh.scale);
    folds.push(fold);
  }
  return folds;
}

// ---- the raised hood ----
// Arches hinge on a line under the jaw. Radius is a function of the current
// angle, so the vinyl clears the helmet at every moment of the swing.
const ROWS=11,ARCH=23,COLS=ARCH+2,HINGE=[-.30,.14],REST=.665;
const deg=Math.PI/180,UP=[77,194],DOWN=[186,214];
// Tighter crown and back, retaining room at the side ear housings and visor opening.
const spans=[[60,.65],[77,.650],[100,.680],[120,.705],[138,.676],[158,.578],[180,.510],[196,.490],[220,.48]];
function clearance(a){
  for(let i=1;i<spans.length;i++)if(a<=spans[i][0]){
    const [x,r]=spans[i-1],[X,R]=spans[i];return mix(r,R,ease((a-x)/(X-x)));
  }
  return spans.at(-1)[1];
}
export function ponchoHood(body,hat,poncho,folds){
  let vinyl,hem;
  poncho.traverse(o=>{if(o.isMesh){if(/hem/i.test(o.material.name))hem=o.material;else vinyl??=o.material}});
  const make=(count,index,material,name)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('normal',new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage));
    g.setIndex(index);
    const m=new T.Mesh(g,material);m.name=name;m.frustumCulled=false;m.castShadow=m.receiveShadow=false;m.visible=false;m.renderOrder=2;
    body.add(m);return m;
  };
  const grid=(rows,cols,wrap)=>{
    const list=[];
    for(let j=0;j<rows-(wrap?0:1);j++)for(let i=0;i<cols-1;i++){
      const a=j*cols+i,b=(j+1)%rows*cols+i;list.push(a,b,a+1,a+1,b,b+1);
    }
    return list;
  };
  const cloth=make(ROWS*COLS,grid(ROWS,COLS),vinyl,'Rain hood • raised');
  const rim=make(6*COLS,grid(6,COLS,true),hem||vinyl,'Rain hood • welded rim');rim.renderOrder=3;
  const P=cloth.geometry.attributes.position,R=rim.geometry.attributes.position;
  const v=new T.Vector3(),still=new T.Vector3(),t=new T.Vector3(),n=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(1,0,0);
  function shape(k){
    const wide=ease(k/.42),swing=ease((k-.12)/.88);
    for(let j=0;j<ROWS;j++){
      const f=j/(ROWS-1),angle=mix(mix(DOWN[0],DOWN[1],f),mix(UP[0],UP[1],f),swing),a=angle*deg;
      // Gathered roll while down; a soft scallop between seams once up.
      const roll=.055*Math.sin(f*Math.PI*3)*(1-swing),pleat=.007*Math.sin(f*Math.PI*8)*swing;
      const radius=mix(.455,clearance(angle),wide)+roll+pleat,half=mix(.235,.428,wide);
      const follow=swing*(1-.30*f**4);
      for(let i=0;i<COLS;i++){
        if(i===0||i===COLS-1){
          // Cheeks tuck into the poncho neckline, which stays with the shoulders.
          const s=i?-1:1;
          v.set(s*mix(.20,.255,wide),mix(.27,.285,wide),mix(-.20,mix(.155,-.215,f),wide));
        }else{
          const q=(i-1)/(ARCH-1)*Math.PI,c=Math.cos(q),s=Math.sin(q);
          const x=half*Math.sign(c)*Math.abs(c)**.72,r=radius*Math.max(0,s)**.72;
          // A short brim leans over the visor, never down across it.
          const brim=j===0?.014*s*swing:0;
          v.set(x,HINGE[0]+r*Math.sin(a),HINGE[1]+r*Math.cos(a)+brim);
          still.copy(v);still.y+=REST;
          v.multiply(hat.scale).applyQuaternion(hat.quaternion).add(hat.position);
          v.lerpVectors(still,v,follow);
        }
        P.setXYZ(j*COLS+i,v.x,v.y,v.z);
      }
    }
    P.needsUpdate=true;cloth.geometry.computeVertexNormals();
    // A narrow welded tube along the face opening.
    for(let i=0;i<COLS;i++){
      v.fromBufferAttribute(P,i);
      t.fromBufferAttribute(P,Math.min(COLS-1,i+1)).sub(still.fromBufferAttribute(P,Math.max(0,i-1))).normalize();
      n.fromBufferAttribute(P,COLS+i).sub(v);n.addScaledVector(t,-n.dot(t));
      if(n.lengthSq()<1e-8)n.crossVectors(t,axis);n.normalize();b.crossVectors(t,n);
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3,r=.0125;
        R.setXYZ(j*COLS+i,v.x+r*(Math.cos(a)*n.x+Math.sin(a)*b.x),v.y+r*(Math.cos(a)*n.y+Math.sin(a)*b.y),v.z+r*(Math.cos(a)*n.z+Math.sin(a)*b.z));
      }
    }
    R.needsUpdate=true;rim.geometry.computeVertexNormals();
  }
  return (k,shown)=>{
    const up=shown&&k>.02;
    for(const f of folds)f.visible=!up;
    // With the camera inside the helmet the view cuts the head; the hood goes with it.
    cloth.visible=rim.visible=up&&!globalThis.__cameraHeadCutActive;
    if(up)shape(k);
  };
}
