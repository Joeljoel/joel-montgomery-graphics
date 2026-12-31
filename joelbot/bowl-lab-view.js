import * as T from './vendor/three.module.min.js';
import {box} from './models.js?v=0.1622.0-dev';

export function bowlLabView(scene,lab,installation=null){
  const work=bowlLabViewSteps(scene,lab,installation);
  for(;;){const v=work.next();if(v.done)return v.value;}
}
export function* bowlLabViewSteps(scene,lab,installation=null){
  const group=new T.Group();
  scene.add(group);
  const slides=installation?group:new T.Group();
  if(!installation)group.add(slides);
  const red=new T.Color(0xd74631),gold=new T.Color(0xffb44d);
  const blend=(a,b,t)=>a.clone().lerp(b,t);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
  const mix=T.MathUtils.lerp;
  const tau=2*Math.PI;
  const material=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:46});
  for(const p of lab.deck)if(!p.topAt)box(group,p.h>3.1?0x92acaf:0xb8d2cf,p.x,p.h-p.thickness/2,p.z,p.w,p.thickness,p.d);
  function* mesh(rows,cols,sample,finish=material,uv){
    const positions=[],colors=[],indices=[],texcoords=[];
    for(let i=0;i<=rows;i++){if(i%8===0)yield;for(let j=0;j<=cols;j++){
      const p=sample(i/rows,j/cols,i,j);
      positions.push(p.x,p.y,p.z);colors.push(p.color.r,p.color.g,p.color.b);
      if(uv)texcoords.push(...uv(i/rows,j/cols));
      if(!i||!j)continue;
      const k=i*(cols+1)+j;
      indices.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
    }
    }
    yield;const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    if(uv)geometry.setAttribute('uv',new T.Float32BufferAttribute(texcoords,2));
    const surface=new T.Mesh(geometry,finish);
    slides.add(surface);
    return surface;
  }
  const waterCanvas=document.createElement('canvas');
  waterCanvas.width=96;
  waterCanvas.height=512;
  const paint=waterCanvas.getContext('2d');
  const film=paint.createLinearGradient(0,0,96,0);
  film.addColorStop(0,'#c9eff200');
  film.addColorStop(.27,'#c9eff244');
  film.addColorStop(.62,'#e1faff60');
  film.addColorStop(1,'#c9eff200');
  paint.fillStyle=film;
  paint.fillRect(0,0,96,512);
  // Repeat a sparse, uneven scatter of long threads and short bubbles.
  for(let i=0;i<34;i++){
    const x=14+(i*53%68)+Math.sin(i*10.97)*4;
    const y=i*137%512;
    const length=3+(i*11%21),width=.55+(i*7%5)*.26;
    const skew=Math.sin(i*3.1)*1.9;
    paint.fillStyle=i%6===0?'#fff8':'#e9ffff49';
    for(const offset of [0,-512]){
      const start=y+offset;
      if(start+length<0)continue;
      paint.beginPath();
      paint.moveTo(x,start);
      paint.quadraticCurveTo(x+skew+width,start+length*.48,x+skew,start+length);
      paint.quadraticCurveTo(x-width,start+length*.53,x,start);
      paint.fill();
    }
  }
  const flowTexture=new T.CanvasTexture(waterCanvas);
  flowTexture.colorSpace=T.SRGBColorSpace;
  flowTexture.wrapT=T.RepeatWrapping;
  const waterMaterial=new T.MeshBasicMaterial({
    map:flowTexture,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.81
  });
  for(const c of lab.courses){
    const accent=c.index===1?gold:new T.Color(0xffad56);
    const deepBlue=new T.Color(0x2456b5),purple=new T.Color(0xb44793);
    const base=c.index===1?purple:red;
    const spring=c.ramp;
    if(!installation)group.add(yield* mesh(10,4,(s,t)=>{
      const x=spring.x+(t-.5)*spring.w,z=spring.z+(s-.5)*spring.d;
      return {x,z,y:spring.topAt(x,z),color:new T.Color(0x8dafb5)};
    }));
    const lane=c.tangentRadius;
    const shell=c.index===1?new T.Color(0xda4998):new T.Color(0xffbc39);
    const {radius,cu,cv,inner,turn,mouth}=c;
    const sample=s=>c.path(clamp(s/c.route.length,0,1));
    const bed=c.base-.10;
    const ring=(a,r)=>({x:c.x+r*Math.cos(a),z:c.z+r*Math.sin(a)});
    const rimPoint=(u,v)=>({...c.point(u,v,c.floor(u,v)-.10),color:base});

    // The annulus has no masked cells. Its outer seam is the exact circle
    // used by the feed, its inner seam is the perimeter of the collector.
    const origin=Math.atan2(c.point(0,1,0).z,c.point(0,1,0).x-c.x);
    const cuts=[origin+c.cut,-Math.PI,origin-Math.acos(inner/c.rim),origin,0,.07,origin+c.cut+tau];
    const rows=[12,20,64,80,12,112];
    const back=rows[0],tip=back+rows[1],nose=tip+rows[2],zero=nose+rows[3];
    const angles=[cuts[0]];
    for(let j=0;j<rows.length;j++){
      for(let i=1;i<=rows[j];i++)angles.push(mix(cuts[j],cuts[j+1],i/rows[j]));
    }
    const n=angles.length-1;
    const stripes=c.index===1?[deepBlue,accent,purple]:[red,accent];
    yield* mesh(n,56,(_,t,i)=>{
      const a=angles[i],r=mix(radius,c.rim,t),p=ring(a,r);
      p.y=c.height(p)-.10;
      const phase=(a-origin)/(tau+c.cut),panel=clamp(Math.floor(phase*22),0,21);
      const seam=smooth(phase*55)*smooth((1-phase)*55);
      p.color=blend(base,stripes[panel%stripes.length],seam*smooth(t*3));
      return p;
    });

    // Fill only the region beyond the circle. The outside tangent runs
    // right to twelve o'clock in local space. A round return is inscribed
    // at the other end instead of chopping a slot out of the bank.
    const edges=[];
    for(let i=0;i<=nose;i++){
      const a=angles[i]-origin,v=c.rim*Math.cos(a);
      const u=i<=tip?cu+Math.sqrt(Math.max(0,turn**2-(v-cv)**2)):-22;
      edges.push([u,c.rim*Math.sin(a),v]);
    }
    // The fillet undercuts its own plan tangent. Split at v=inner,
    // so each row still advances in one direction, including the tip.
    yield* mesh(tip,12,(_,t,i)=>{
      const [a,b,v]=edges[i];
      return rimPoint(mix(a,b,t),v);
    });
    // On Summit, use the actual cover stations on both spring lines.
    // Nine connector spans, 48 sleeve spans, then one to the fillet.
    // Keep the same transverse profile and the final twelve cells.
    const tubeStart=-19.8,tubeEnd=cu-.18;
    const covered=installation?58:52;
    const lead=yield* mesh(nose-tip,covered+12,(_,t,i,j)=>{
      let [,b,v]=edges[i+tip];
      let u;
      if(installation&&j<covered){
        u=j<=9?mix(-22,tubeStart,j/9):mix(tubeStart,tubeEnd,(j-9)/48);
        t=(u+22)/(cu+22)*52/64;
      }else{
        const split=covered/(covered+12);
        u=t<=split?mix(-22,cu,t/split):mix(cu,b,(t-split)/(1-split));
      }
      // Resolve the vertical tangents of the installed circular invert
      // without changing the ordered samples on the far bank seam.
      if(installation){
        const curved=lane-(c.rim-lane)*Math.cos(Math.PI*i/(nose-tip));
        v=mix(curved,v,smooth((t-.49)/.31));
      }
      return rimPoint(u,v);
    });
    if(installation){
      installation.lead=lead;
      lead.geometry.userData.stride=covered+13;
      // Same ordered vertices as the last open inlet, including the
      // vertical and fore/aft shift from pitching the whole assembly.
      installation.inlet=edges.slice(tip,nose+1).map((_,j)=>{
        const v=lane-(c.rim-lane)*Math.cos(Math.PI*j/(nose-tip));
        return {
        point:rimPoint(-22,v),fraction:(v-lane)/(c.rim-lane)
        };
      });
    }
    // Rolled perimeter, continuous from the outer rail round to the
    // short internal return. There is no rail across the riding lane.
    const tubeRadius=installation?c.rim-lane:3.09;
    const edge=[];
    for(let i=0;i<=64;i++)edge.push(rimPoint(mix(-22,0,i/64),c.rim));
    for(let i=nose+1;i<=n;i++)edge.push(rimPoint(c.rim*Math.sin(angles[i]-origin),c.rim*Math.cos(angles[i]-origin)));
    for(let i=1;i<=tip;i++)edge.push(rimPoint(edges[i][0],edges[i][2]));
    const returnStart=edge.length-1;
    for(let i=1;i<=40;i++)edge.push(rimPoint(mix(cu,-22,i/40),inner));
    function* rolledEdge(points){
      yield* mesh(points.length-1,8,(_,t,i)=>{
        const a=points[Math.max(0,i-1)],b=points[Math.min(i+1,points.length-1)],q=points[i];
        const theta=Math.atan2(b.z-a.z,b.x-a.x);
        const offset=.066*Math.cos(tau*t);
        return {x:q.x-offset*Math.sin(theta),z:q.z+offset*Math.cos(theta),y:q.y+.066*Math.sin(t*tau),color:accent};
      });
    }
    if(c.spiral){
      // Continue the open-flume trim only where it is outside the sleeve.
      const farStart=Math.ceil((tubeEnd+22)*64/22);
      const nearEnd=returnStart+Math.floor((cu-tubeEnd)*40/(cu+22));
      yield* rolledEdge([rimPoint(tubeEnd,c.rim),...edge.slice(farStart,nearEnd+1),rimPoint(tubeEnd,inner)]);
      if(!installation)for(const v of [inner,c.rim]){
        yield* rolledEdge(Array.from({length:9},(_,i)=>rimPoint(mix(-22,tubeStart,i/8),v)));
      }
    }else{
      yield* rolledEdge(edge);
    }
    // The launch stays open. The sleeve keeps a full arch through the
    // straight run, then opens crown first into a short rounded bell.
    const peel=s=>smooth((s-.49)/.51);
    function roundFeed(s,t,upper){
      const angle=Math.PI*t;
      const shoulder=-Math.cos(angle);
      const arch=Math.sin(angle);
      const opening=peel(s);
      const flare=installation?1.05*arch*arch*(1-smooth(s/.45)):0;
      const u=mix(tubeStart+flare,tubeEnd,s)-(upper?1.45*arch*arch*opening:0);
      const v=lane+shoulder*mix(tubeRadius,c.rim-lane,opening);
      const springLine=c.floor(u,lane)-.10+tubeRadius-(installation?0:.24);
      const circularY=springLine+(upper?1:-1)*tubeRadius*arch;
      const left=c.floor(u,inner)-.10;
      const right=c.floor(u,c.rim)-.10;
      const openY=upper
        ?mix(left,right,(1+shoulder)*.5)+2.05*arch
        :c.floor(u,v)-.10-.13*arch;
      let y=mix(circularY,openY,opening);
      if(installation&&upper){
        // The installed floor already peels from circle to bank. A second
        // blend at the spring opens the lining. Ease the correction out
        // across the haunch and leave the crown and exposed lip intact.
        const wall=mix(left,right,(1+shoulder)*.5);
        y+=(wall-springLine)*(1-opening)*(1-arch)**2;
      }
      return {...c.point(u,v,y),color:base};
    }
    function feedRoof(s,t){
      if(c.spiral){
        const p=roundFeed(s,t,true);
        p.color=blend(base,accent,smooth((s-.982)/.018)*.62);
        return p;
      }
      const across=(1-Math.cos(t*Math.PI))*.5;
      const arch=Math.sin(Math.PI*t);
      const u=mix(-19.8,cu-.18-1.45*arch**2,s);
      const p=rimPoint(u,mix(inner,c.rim,across));
      p.y+=3.08*arch;
      p.color=blend(base,accent,smooth((s-.982)/.018)*.62);
      return p;
    }
    if(installation){
      installation.archIn=Array.from({length:49},(_,i)=>feedRoof(0,i/48));
      installation.sidesIn=[inner,c.rim].map(v=>Array.from({length:10},(_,i)=>rimPoint(mix(-22,tubeStart,i/9),v)));
    }
    const cover=yield* mesh(48,48,feedRoof);
    if(installation){
      const lower=lead.geometry.attributes,upper=cover.geometry.attributes;
      const n=new T.Vector3(),m=new T.Vector3();
      for(const side of [0,1])for(let i=0;i<=48;i++){
        const a=side*64*lead.geometry.userData.stride+9+i,b=i*49+side*48;
        upper.position.copyAt(b,lower.position,a);
        // Smooth the round bore, retaining the crease where the roof
        // rolls away from the bank. Both grids are wound outwards.
        n.fromBufferAttribute(lower.normal,a);
        m.fromBufferAttribute(upper.normal,b);
        const w=.5*(1-peel(i/48)),shared=n.clone().lerp(m,w).normalize();
        m.lerp(n,w).normalize();
        lower.normal.setXYZ(a,shared.x,shared.y,shared.z);
        upper.normal.setXYZ(b,m.x,m.y,m.z);
      }
    }
    // Roll the exposed edge back into the shell.
    yield* mesh(48,8,(_,t,i)=>{
      const a=feedRoof(1,i/48);
      const b=feedRoof(1,Math.max(0,i-1)/48);
      const next=feedRoof(1,Math.min(48,i+1)/48);
      const tangent=new T.Vector3(next.x-b.x,next.y-b.y,next.z-b.z).normalize();
      const cross=new T.Vector3();
      const upstream=feedRoof(.99,i/48);
      cross.set(a.x-upstream.x,a.y-upstream.y,a.z-upstream.z);
      cross.addScaledVector(tangent,-cross.dot(tangent)).normalize();
      const normal=new T.Vector3().crossVectors(tangent,cross);
      const arc=t*tau;
      return {x:a.x+.075*(cross.x*Math.cos(arc)+normal.x*Math.sin(arc)),
        y:a.y+.075*(cross.y*Math.cos(arc)+normal.y*Math.sin(arc)),
        z:a.z+.075*(cross.z*Math.cos(arc)+normal.z*Math.sin(arc)),color:accent};
    });
    // The lower shell surrounds the original riding surface and shares
    // its spring lines with the round upper shell until the peel starts.
    if(c.spiral&&!installation){
      yield* mesh(48,48,(s,t)=>roundFeed(s,t,false));
      const band=blend(base,accent,.53);
      yield* mesh(64,8,(s,t)=>{
        const a=tau*s,round=tau*t;
        const r=tubeRadius+.072*Math.sin(round);
        const springLine=c.floor(tubeStart,lane)-.10+tubeRadius-.24;
        return {...c.point(tubeStart+.072*Math.cos(round),lane+r*Math.cos(a),springLine+r*Math.sin(a)),color:band};
      });
    }
    const portal=c.opening, high=mouth.h+.72;
    const crown=f=>f<.16?f*(f/.16)*(2-f/.16):f;
    const lipTrim=side=>smooth((1-Math.abs(side))/.22);
    let mouthOuter;
    if(c.spiral){
      // Both half discs use the outlet's exact transverse samples on
      // the west radius. On one side these are the bed, on the other
      // the arch. The remaining edges meet the annulus directly.
      const centre=c.x-mouth.x;
      const radii=[];
      for(let i=0;i<20;i++)radii.push((centre-portal)*i/20);
      for(let i=0;i<=48;i++)radii.push(centre-portal*Math.cos(i*Math.PI/48));
      for(let i=1;i<=24;i++)radii.push(mix(centre+portal,radius,i/24));
      function spiralPoint(a,r,roof){
        const p=ring(a,r);
        const angle=Math.acos(clamp(-Math.cos(a),-1,1));
        let y=c.intakeHeight(r,angle);
        if(roof){
          // The arch is the first cross-section of the tube. Carry
          // its shoulder back over the descending tube before rolling
          // into the mound. At the opposite radius match the wet face.
          const side=(r-centre)/portal;
          // The exact elliptical lip has a vertical tangent at the two
          // jambs. Round that tangent into the cheeks behind the lip.
          const flare=.48*clamp(angle/.31,0,1);
          const f=1-side*side;
          const curve=Math.sqrt((f+Math.hypot(f,flare))*.5);
          const arch=c.base-mouth.drop+mouth.side+(mouth.h-mouth.side)*curve;
          y=mix(arch,y,flare?smooth((Math.abs(side)-1)/flare):Number(f<0));
          const roll=2.65*(1-smooth((angle-1.05)/1.62));
          const mound=c.base+1.5*(1-smooth((r-roll)/(radius-roll)));
          const open=clamp(angle/.53,0,1);
          y=mix(y,mound,1-(1-open)**3);
        }
        p.y=y-.1;
        p.color=blend(base,shell,smooth((radius-r)/.96));
        return p;
      }
      yield* mesh(n-zero+back,radii.length-1,(_,t,i,j)=>spiralPoint(angles[(zero+i)%n],radii[j],false));
      function trimmedMound(a,r){
        const distance=.18*lipTrim((r-centre)/portal);
        const sweep=distance/Math.max(1,r)*(1-smooth((a+Math.PI)/.24));
        return spiralPoint(a+sweep,r,true);
      }
      mouthOuter=t=>trimmedMound(-Math.PI,centre-portal*Math.cos(Math.PI*t));
      yield* mesh(zero-back,radii.length-1,(_,t,i,j)=>trimmedMound(angles[back+i],radii[j]));
    }else{
      // Sweep nested half-ellipses from the exact tunnel entrance to
      // the widest vertical section of the mound. Each (x,y) appears
      // once on the front and once on the round back. The shoulder
      // therefore cannot fold across its own doorway.
      const shoulder=h=>blend(base,shell,smooth(h/.47));
      const front=(s,t)=>{
        const a=Math.PI*t,b=(1-Math.cos(Math.PI*s))*.5;
        const dx=mix(mouth.x-c.x+portal*Math.cos(a),radius*Math.cos(a),b);
        const h=mix(mouth.h,high,b)*Math.sin(a);
        const distance=radius*Math.sqrt(Math.max(0,1-(dx/radius)**2-(h/high)**2));
        // The left toe is short. The opposite side curls further round
        // the approach, following the mirrored intake in the second photo.
        const reach=smooth(s/((c.index ? .51 : .60)+.19*Math.sin(a)));
        const z=mix(mouth.z+.51*Math.sin(s*Math.PI),distance*(.965-.09*smooth((s-.79)/.21)),reach);
        return {x:c.x+dx,z:s===1?0:z,y:bed+high*crown(h/high),color:shoulder(h)};
      };
      const steps=56;
      yield* mesh(steps,48,front);
      yield* mesh(zero-back,24,(_,t,i)=>{
        const p=ring(angles[i+back],radius*Math.cos(t*Math.PI/2));
        if(i===0||i===zero-back||t===1)p.z=0;
        const h=high*Math.sin(t*Math.PI/2);
        return {...p,y:bed+high*crown(h/high),color:shoulder(h)};
      });

      // Fill the concave approach right up to the flat tunnel chord.
      // Reuse the points on all three adjoining surfaces.
      const apron=[];
      for(let i=zero;i<n+back;i++)apron.push(ring(angles[i%n],radius));
      for(let i=steps;i>0;i--)apron.push(front(i/steps,1));
      for(let i=48;i>0;i--)apron.push(front(0,i/48));
      for(let i=0;i<steps;i++)apron.push(front(i/steps,0));
      const contour=apron.map(p=>new T.Vector2(p.x-c.x,p.z));
      const landing=new T.BufferGeometry();
      landing.setAttribute('position',new T.Float32BufferAttribute(apron.flatMap(p=>[p.x,bed,p.z]),3));
      landing.setAttribute('color',new T.Float32BufferAttribute(apron.flatMap(()=>base.toArray()),3));
      landing.setIndex(T.ShapeUtils.triangulateShape(contour,[]).flat());
      landing.computeVertexNormals();
      slides.add(new T.Mesh(landing,material));

    }

    // Outlet spring lines, ceiling and floor use the same stations.
    // A/B have a flat sill. C carries its curved invert into the tube.
    const count=installation?176:128,exit=c.route.length-c.throat;
    const sections=Array.from({length:count+1},(_,i)=>{
      const d=i*exit/count;
      const q=sample(c.throat+d);
      const flare=smooth(d/3.2);
      return {...q,d,nx:i?Math.cos(q.face):-1,nz:i?-Math.sin(q.face):0,
        side:mix(mouth.side||0,.40,flare)*(installation?1:1-smooth((d-exit+4)/3.7))};
    });
    const lining=new T.Color(0x29536a);
    function outlet(i,t,roof){
      if(installation?.section)return installation.section(sections[i],t,roof,c,exit);
      const q=sections[i],lateral=portal*Math.cos(Math.PI*t);
      const arc=high*crown(mouth.h*Math.sin(Math.PI*t)/high);
      const arch=c.spiral?(mouth.h-q.side)*Math.sin(Math.PI*t):(1-q.side/mouth.h)*arc;
      const rise=roof?q.side+arch:q.side*Math.abs(lateral/portal)**(c.spiral?2:5);
      const color=c.spiral ? blend(shell,lining,smooth(q.d/1.9)) : blend(base,lining,smooth(q.d/4.8));
      return {x:q.x-lateral*q.nx,z:q.z-lateral*q.nz,y:q.y-.10+rise,color};
    }
    if(installation){
      installation.exit=Array.from({length:49},(_,i)=>({
        point:outlet(count,i/48,false),fraction:-Math.cos(Math.PI*i/48)
      }));
    }
    const invert=yield* mesh(count,48,(_,t,i)=>outlet(i,t,false));
    if(installation)installation.invert=invert;
    const roofStations=Math.round(count*(c.roofEnd-c.throat)/exit);
    if(c.spiral){
      function trimmedRoof(i,t){
        // At the open end the sides finish with the invert, while the
        // crown rolls back upstream. No exposed cut across the walls.
        const edge=installation?(count-roofStations)*Math.cos(Math.PI*t)**2*
          smooth((i-roofStations+32)/32):0;
        const at=Math.min(count,i+edge+1.35*lipTrim(Math.cos(Math.PI*t))*(1-smooth(i/8)));
        const a=outlet(Math.floor(at),t,true);
        if(Number.isInteger(at))return a;
        const b=outlet(Math.ceil(at),t,true);
        const f=at%1;
        return {x:mix(a.x,b.x,f),y:mix(a.y,b.y,f),z:mix(a.z,b.z,f),
          color:blend(a.color,b.color,f)};
      }
      if(installation)installation.archOut=Array.from({length:49},(_,i)=>trimmedRoof(roofStations,i/48));
      yield* mesh(roofStations,48,(_,t,i)=>trimmedRoof(i,t));
      // Roll the leading edge between the outer mound and tunnel roof,
      // tapering the roundover into the fixed floor at the spring lines.
      yield* mesh(10,48,(s,t)=>{
        const outer=mouthOuter(t),edge=outlet(0,t,true),inner=trimmedRoof(0,t);
        const quadratic=(a,b,d)=>mix(mix(a,b,s),mix(b,d,s),s);
        return {x:quadratic(outer.x,edge.x,inner.x),
          y:quadratic(outer.y,edge.y,inner.y),
          z:quadratic(outer.z,edge.z,inner.z),color:blend(outer.color,inner.color,s)};
      });
    }else{
      yield* mesh(roofStations,48,(_,t,i)=>outlet(i,t,true));
    }
    // The film follows the same sampled flume, bank and outlet as the rider.
    const flowLength=c.route.length-(installation?0:2.85);
    const wet=yield* mesh(360,16,(s,t)=>{
      const distance=(installation?0:1.35)+s*flowLength;
      const q=sample(distance),span=distance-c.throat;
      const taper=installation?1:smooth(s*30)*smooth((1-s)*32);
      const offset=(2*t-1)*(.98+.08*Math.sin(distance*.54))*taper;
      if(span<0){
        const p={x:q.x+Math.cos(q.face)*offset,z:q.z-Math.sin(q.face)*offset};
        return {...p,y:c.height(p)-.067,color:base};
      }
      const j=span/exit*count,lo=Math.floor(j),hi=Math.min(count,lo+1);
      const across=Math.acos(-offset/portal)/Math.PI;
      const a=outlet(lo,across,false),b=outlet(hi,across,false);
      return {x:mix(a.x,b.x,j-lo),y:mix(a.y,b.y,j-lo)+.033,z:mix(a.z,b.z,j-lo),color:base};
    },waterMaterial,(s,t)=>[t,s*flowLength/18]);
    wet.renderOrder=1;
    if(installation){
      // Fade the moving highlights into the wet transition pieces.
      const opacity=[];
      for(let i=0;i<=360;i++){
        const a=smooth(Math.min(i,360-i)/7);
        for(let j=0;j<=16;j++)opacity.push(1,1,1,a);
      }
      wet.geometry.setAttribute('color',new T.Float32BufferAttribute(opacity,4));
      waterMaterial.vertexColors=true;
      installation.water=wet;
      continue;
    }
    for(const [u,v] of [[-15,lane],[-7,-5],[5,-7],[5,6]]){
      const p=c.point(u,v,0),h=c.floor(u,v)-3.50;
      const obstructsExit=c.route.track.some(q=>q.y<=3.26+h&&Math.hypot(q.x-p.x,q.z-p.z)<c.opening+.65);
      if(!obstructsExit)box(slides,0x385665,p.x,3.05+h*.5,p.z,.57,h,.57);
    }
    const sign=document.createElement('canvas');
    sign.width=512;sign.height=168;
    const ctx=sign.getContext('2d');
    ctx.fillStyle='#173843';ctx.fillRect(0,0,512,168);
    ctx.fillStyle='#fff';ctx.font='bold 40px sans-serif';ctx.textAlign='center';ctx.fillText(c.name,256,64);
    ctx.fillStyle='#c2f2e7';ctx.font='26px sans-serif';ctx.fillText(c.spiral?'Hold left for a second lap':'Walk or hop into the flume',256,116);
    const placard=new T.Mesh(new T.PlaneGeometry(5.2,1.71),new T.MeshBasicMaterial({
      map:new T.CanvasTexture(sign),side:T.DoubleSide
    }));
    placard.material.map.colorSpace=T.SRGBColorSpace;
    placard.position.set(c.start.x+Math.cos(c.face)*2.55,c.start.y+1.65,c.start.z-Math.sin(c.face)*2.55);
    placard.rotation.y=c.face+Math.PI+.37;
    group.add(placard);
  }
  return (elapsed,hideSlides=false)=>{
    group.visible=lab.active;
    if(!installation)slides.visible=!hideSlides;
    if(lab.active)flowTexture.offset.y=(flowTexture.offset.y-Math.min(.05,elapsed)*.5)%1;
  };
}
