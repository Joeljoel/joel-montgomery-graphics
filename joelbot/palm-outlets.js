// Three dry mouldings at the Palm runout. Coordinates are metres along
// the straight exit, above the local bed and out from each centreline.
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {finishShader} from './park-finishes.js?v=0.1625.0-dev';

const seal=[0x142f41,0,.78],saddle=[0x305673,0,.62],rim=[0x63849a,0,.48],
  ivory=[0xfff1cc,0,.34],brass=[0xe9ab45,.76,.32],steel=[0xc1dce2,.82,.29];
function coat(shader){finishShader(shader)}
coat[Symbol.for('joelbot.occlusionRigid')]=true;

// The two cream stripes on Seafoam are identical Phong draws. The first
// stripe's original sphere encloses every vertex of the other as well.
// Submit their exact data together in colour only. Keep separate original
// bounds and ranges for both shadow submissions (r160, indexed).
function pairStripes(fixed){
  const [a,b]=fixed.children.slice(4,6);
  if(![a,b].every(m=>m?.material.isMeshPhongMaterial&&m.material.color.getHex()===0xfff7df&&
    m.material.shininess===68&&m.material.side===T.DoubleSide&&m.geometry.index?.count===1152&&
    m.geometry.attributes.position.count===386))return false;
  const left=a.geometry,right=b.geometry;
  left.computeBoundingSphere();
  const v=new T.Vector3(),p=right.attributes.position;
  for(let i=0;i<p.count;i++)if(!left.boundingSphere.containsPoint(v.fromBufferAttribute(p,i)))return false;
  const both=mergeGeometries([left,right],false);
  if(!both)return false;
  both.boundingSphere=left.boundingSphere.clone();
  a.geometry=both;
  const count=left.index.count;
  a.onBeforeShadow=()=>both.setDrawRange(0,count);
  a.onAfterShadow=()=>both.setDrawRange(0,Infinity);
  b.onBeforeShadow=()=>right.setDrawRange(0,Infinity);
  b.onAfterShadow=()=>right.setDrawRange(0,-1);
  right.setDrawRange(0,-1);
  left.dispose();
  return true;
}

export function* palmOutlets(root,palm,hulls,finish){
  const lanes=palm.courses;
  if(lanes.length!==3||lanes.some(c=>{
    const q=c.track.at(-1);
    return Math.abs(q.face-Math.PI/2)>1e-5||q.bank||q.x!==274||q.y!==7.95||
      ![.60,.72].includes(c.widthScale);
  }))return;
  const probe=finish?.existingProbe?.()??null;
  const pos=[],normal=[],color=[],mr=[],index=[],tint=new T.Color();
  function vertex(p,n,[hex,m,r],gain=1){
    pos.push(...p);normal.push(...n);
    tint.setHex(hex).multiplyScalar(gain);
    color.push(tint.r,tint.g,tint.b);
    mr.push(probe?m:Math.min(.48,m),r);
    return pos.length/3-1;
  }
  function quad(a,b,c,d,flip){
    if(flip)index.push(a,c,b,a,d,c);
    else index.push(a,b,c,a,c,d);
  }
  // Normalise each tangent before averaging so short rolled edges don't
  // inherit the normal of a whole panel. Split only at finish boundaries.
  function tangent(a,b,c){
    const v=new T.Vector3();
    if(a)v.subVectors(b,a).normalize();
    if(c)v.add(new T.Vector3().subVectors(c,b).normalize());
    return v.normalize();
  }
  function loft(rows,paints,flip){
    const cache=rows.map(row=>row.map(()=>new Map()));
    function at(i,j,mat){
      const table=cache[i][j];
      if(table.has(mat))return table.get(mat);
      const row=rows[i],p=row[j],dx=tangent(rows[i-1]?.[j],p,rows[i+1]?.[j]);
      const du=tangent(row[j-1],p,row[j+1]);
      const n=dx.cross(du).normalize().multiplyScalar(flip?-1:1);
      const k=vertex(p,n,mat,p.gain);table.set(mat,k);return k;
    }
    for(let i=1;i<rows.length;i++)for(let j=1;j<rows[i].length;j++){
      const mat=paints(i,j);
      quad(at(i-1,j-1,mat),at(i,j-1,mat),at(i,j,mat),at(i-1,j,mat),flip);
    }
  }
  // Turned parts, from buried skirt to face. A profile entry gives axial
  // depth, radius, normal angle from the axis and finish at that ring.
  function turn(center,axis,across,profile,count){
    const up=new T.Vector3().crossVectors(axis,across);
    let prev;
    for(let i=0;i<profile.length;i++){
      const [depth,r,theta,mat,gain]=profile[i],angle=theta*Math.PI/180;
      const base=center.clone().addScaledVector(axis,depth);
      const ring=[];
      for(let j=0;j<(r?count:1);j++){
        const a=2*Math.PI*j/count,radial=across.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a));
        const n=axis.clone().multiplyScalar(Math.cos(angle)).addScaledVector(radial,Math.sin(angle));
        ring.push(vertex(base.clone().addScaledVector(radial,r),n,mat,gain));
      }
      if(prev)for(let j=0;j<count;j++){
        const k=(j+1)%count;
        if(r)quad(prev[j],prev[k],ring[k],ring[j],false);
        else index.push(prev[j],prev[k],ring[0]);
      }
      prev=ring;
    }
  }
  for(const course of lanes){
    const w=course.widthScale,end=course.track.at(-1),track=course.track;
    const gel=[course.shellColor,0,.29],skin=[course.shellColor,0,.39];
    // Interpolate the actual last straight spans, including the shallow
    // change of pitch just before the water departs.
    function level(x){
      let i=track.length-1;
      while(i>1&&track[i-1].x>end.x+x)i--;
      const a=track[i-1],b=track[i];
      return T.MathUtils.lerp(a.y,b.y,(end.x+x-a.x)/(b.x-a.x));
    }
    for(const s of [-1,1]){
      yield;
      const point=(x,y,u,gain=1)=>{
        const p=new T.Vector3(end.x+x,level(x)+y,end.z+s*u);
        p.gain=gain;return p;
      };
      // A deep bottom pan rolls out into a convex cheek. Lift the little
      // ivory reveal towards the nose instead of cutting a square end.
      function body(x,raise=0,gain=1){
        const t=Math.max(0,1+x/2.94),h=.24+.25*t*t;
        const profile=[[0,-.442,0],[1,-.442,0],[1.21,-.4,.015],
          [1.55,-.16,.048],[1.69,-.04,.054],[1.77,.065,.055],
          [1.77+.23*(h-.065),h-.055,.062],[1.77+.23*h,h,.07],
          [1.77+.23*h,h+.052,.069],[1.77+.23*h,h+.093,.054],
          [1.94,.87,.053],[1.98,1.09,.01]];
        return profile.map(([u,y,d],j)=>point(x,y-raise*Math.max(0,1-j/6),
          u*w+d+raise*Math.min(1,j/5),gain*(j<3?.74:j===9?.72:1)));
      }
      // Close the rear return into the underside at the bay wall. Bury
      // the first ring slightly inside the dry laminate, clear of the liner.
      const seat=[0,1,1.08,1.42,1.61,1.7,1.73,1.758,1.78,1.81,1.89,1.95].map(u=>{
        const h=u<=1.08?-.39:u<=1.7?-.39+(u-1.08)*.46/.62:.07+(u-1.7)*1.06/.26;
        return point(-3,h+.017,u*w,.55);
      });
      const rows=[seat,body(-2.94,-.018,.77),body(-2.80),body(-2.55),body(-2.17),body(-1.55),
        body(-1.02),body(-.62),body(-.28)];
      // Fold back to the real lining edge. The lower inner contour stops
      // below the wet V and the upper contour lands on the dry shoulder.
      const inner=[0,.90,1,1.17,1.32,1.42,1.51,1.56,1.61,1.67,1.83,1.94];
      const edge=body(0),reach=[1,1,.85,.51,.22,.08,.14,.26,.44,.68,.95,1];
      for(const [x,k,gain] of [[-.065,0,1],[.001,.038,1],[.049,.17,1],[.065,.34,1],
        [.065,.68,1],[.05,.86,1],[.026,.96,1],[0,1,.84]]){
        rows.push(edge.map((v,j)=>{
          const u=inner[j],y=u<=1?-.09:u<=1.42?-.09+(u-1)*.34/.42:.25+(u-1.42)*.88/.54;
          const p=point(0,y,u*w).lerp(v,1-k);
          // Roll further back at the wet corner of the V so the lip
          // does not mask the feathered edge of the falling sheet.
          p.x+=x>0?x*reach[j]:x;
          p.gain=gain;return p;
        }));
      }
      loft(rows,(i,j)=>{
        if(i>=10)return gel;
        if(j<=5)return saddle;
        if(i>3&&i<=7){
          if(j===8)return ivory;
          if(j===9)return seal;
        }
        return skin;
      },s<0);
      yield;
      // Two pressed saddles wrap under the pan. Form each shoulder around
      // the fastener seats, with a small undercut at either side.
      for(const x of [-2.55,-.62]){
        const band=[];
        for(const [dx,r,g] of [[-.125,-.018,.54],[-.117,.03,.68],[-.087,.058,1],[.087,.058,1],[.117,.03,.68],[.125,-.018,.54]]){
          const row=body(x+dx,r,g);
          band.push([row[0],row[1],row[2],row[4],row[5],row[7],row[10],row[11]]);
        }
        loft(band,i=>i===3?saddle:i===1||i===5?seal:rim,s<0);
        // Seat the fasteners on the formed strap, following its rake.
        const mid=body(x,.058);
        for(const [y,j,k] of [[.18,5,7],[.78,7,10]]){
          const a=mid[j],b=mid[k],center=a.clone().lerp(b,(level(x)+y-a.y)/(b.y-a.y));
          const axis=new T.Vector3(0,-Math.abs(b.z-a.z),s*(b.y-a.y)).normalize();
          turn(center,axis,new T.Vector3(1,0,0),[
            [-.046,.069,90,seal],[.016,.069,68,seal],[.024,.046,0,rim],
            [.039,.037,22,steel],[.042,0,0,steel]],6);
        }
      }
      // Fit independent rolled sockets over both open tube ends. The
      // cream bead continues over the crown of the larger socket.
      const fwd=new T.Vector3(1,0,0),vertical=new T.Vector3(0,1,0);
      const hub=point(0,1.13,1.92*w);
      turn(hub,fwd,vertical,[
        [-.214,.215,150,seal],[-.194,.263,119,seal],[-.167,.28,90,gel],
        [.015,.28,90,gel],[.086,.26,55,gel],[.135,.207,24,gel],
        [.148,.155,0,gel],[.144,.125,-35,seal],[.119,.106,0,seal],
        [.126,.082,0,brass],[.144,.074,35,brass],[.147,0,0,brass]
      ].map(([x,r,...a])=>[x*w,r*w,...a]),12);
      turn(point(0,1.13+.225*w,1.92*w),fwd,vertical,[
        [-.20*w,.080*w,115,ivory],[-.155*w,.10*w,90,ivory],
        [.025*w,.10*w,90,ivory],[.089*w,.072*w,42,ivory],[.113*w,0,0,ivory]],8);
    }
  }
  yield;
  const geo=new T.BufferGeometry();
  geo.setIndex(index);
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new T.Int16BufferAttribute(normal.map(x=>Math.round(x*32767)),3,true));
  geo.setAttribute('color',new T.Uint16BufferAttribute(color.map(x=>Math.round(x*65535)),3,true));
  geo.setAttribute('parkMR',new T.Uint8BufferAttribute(mr.map(x=>Math.round(x*255)),2,true));
  if(!pairStripes(hulls.get(palm.leads[1]).parent)){geo.dispose();return}
  const mat=new T.MeshStandardMaterial({vertexColors:true,envMap:probe,envMapIntensity:.81});
  mat.onBeforeCompile=coat;
  mat.customProgramCacheKey=()=>'park-mr-1';
  const mesh=new T.Mesh(geo,mat);
  mesh.name='Palm River · moulded outlet saddles';
  mesh.receiveShadow=true;
  root.add(mesh);
}
