// Private Summit escape. All poses are sampled, including on a paused frame.
// Each assembly shares one transform for its metal, wash and contact shadow.
import * as T from './vendor/three.module.min.js';

const {sin,cos,PI}=Math;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=clamp(x),x*x*(3-2*x));
const noise=i=>{const x=sin(i*47.165+1.28)*8731.27;return x-Math.floor(x)};
// Corrugated gable, raised seams, truss and rolled trim from arenaRoof.
const teal=0x117d89,rib=0x2897a0,steel=0x83b9d9,gold=0xffb52d,navy=0x163854;
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

function faces(){
  const pos=[],col=[],tint=new T.Color();
  function tri(a,b,c,color){
    pos.push(...a,...b,...c);tint.setHex(color);
    for(let k=0;k<3;k++)col.push(tint.r,tint.g,tint.b);
  }
  return {
    tri,quad(a,b,c,d,color){tri(a,b,c,color);tri(c,d,a,color)},
    geometry(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new T.Float32BufferAttribute(col,3));
      g.computeVertexNormals();g.computeBoundingSphere();return g;
    }
  };
}

// A sheared panel buckled into a low standing fold. Strips run the length
// of the metal, across both bends. The ends expose a pale, jagged cut edge.
// The same topology at lower detail makes the tumbling skyline silhouettes.
function sheet(batch,at,seed,far=false){
  const {quad}=batch;
  const jag=i=>noise(i+seed*31)-.5;
  const xs=far?[-.46,-.24,-.12,.17,.46]:[-.46,-.34,-.27,-.21,-.08,.05,.16,.23,.29,.46];
  const fold=seed%2?1:-1;
  function rail(i){
    const x=xs[i],seam=far?i===2:i===2||i===7;
    const tip=.63+.32*jag(i),tail=.65+.28*jag(i+12);
    const rise=seam?.078:0,top=.56+fold*x*.16+rise;
    const bend=-.12+fold*x*.34+.064*jag(i+3);
    return [[-tip,.037+rise],[-.43+fold*x*.12,.222+rise],[bend,top],
      [.21+fold*x*.16,.35+rise+.12*jag(i+17)],[tail,.026+rise]].map(([s,h])=>[x,s,h]);
  }
  const point=(a,dy=0)=>at(a[0],a[1],a[2]+dy);
  const rows=xs.map((x,i)=>rail(i));
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i],paint=(far?i===2:i===2||i===3||i===7||i===8)?rib:teal;
    for(let j=1;j<a.length;j++){
      const p=a[j-1],q=b[j-1],r=b[j],s=a[j];
      quad(point(p),point(q),point(r),point(s),j===3?0x146372:paint);
      if(!far)quad(point(p,-.085),point(s,-.085),point(r,-.085),point(q,-.085),navy);
      const edge=(u,v)=>quad(point(u),point(v),point(v,-.085),point(u,-.085),steel);
      if(j===1)edge(p,q);
      if(!far){
        if(i===1)edge(s,p);
        if(i===rows.length-1)edge(q,r);
        if(j===4)edge(r,s);
      }
    }
    // The torn gold flange follows the kink instead of bridging empty air.
    const lip=(v,k)=>at(v[0],v[1]-.047+k*.064,v[2]+.021+k*.083);
    quad(lip(a[1],0),lip(b[1],0),lip(b[1],1),lip(a[1],1),gold);
    if(!far)quad(lip(a[1],1),lip(b[1],1),point(b[1],.098),point(a[1],.098),0xffe28b);
  }
  if(far)return;
  // Snapped truss channel and two bright rivet heads tucked in the wash.
  const beam=(x,v,h)=>at(x,-.56+fold*x*.19+v,.081+h);
  quad(beam(-.44,0,0),beam(.41,0,0),beam(.41,0,.085),beam(-.44,0,.085),navy);
  quad(beam(-.44,0,.085),beam(.41,0,.085),beam(.41,.084,.085),beam(-.44,.084,.085),steel);
  for(const x of [-.28,.28])quad(beam(x-.03,-.003,.043),beam(x,-.003,.073),beam(x+.03,-.003,.043),beam(x,-.003,.013),0xfaffff);
}

// A ruptured coupling, looking into the bore from upstream. Put the
// enamel, clamps, brass lip and dark socket in the same metal batch.
function pipe({quad,tri},at){
  const rings=[[-.52,.19,navy],[-.58,.22,steel],[-.58,.32,gold],[-.43,.32,0xff7826],
    [-.41,.26,navy],[-.30,.26,steel],[-.30,.24,0xef3f20],[.26,.24,0xee351c],
    [.26,.29,steel],[.38,.29,navy],[.38,.24,0xff7722],[.61,.24,gold]];
  const point=(i,[s,r])=>at(r*cos(i*PI/8),s,.32+r*sin(i*PI/8)-.07*s);
  for(let i=0;i<16;i++){
    tri(at(0,-.39,.32),point(i,rings[0]),point(i+1,rings[0]),0x051731);
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j];
      quad(point(i,a),point(i+1,a),point(i+1,b),point(i,b),j===2&&i%4===0?navy:b[2]);
    }
  }
}

// Broken halves of a box truss. No crosspiece, shadow or spray spans
// the opening. Keep the top chord below the regular jump clearance.
function frame({quad},at,lane){
  const p=(x,s,y)=>at(lane*x,s,y+.07*x);
  for(const y of [.08,.54]){
    const a=p(-.44,-.43,y),b=p(.44,-.43,y),c=p(.44,-.43,y+.09),d=p(-.44,-.43,y+.09);
    quad(a,b,c,d,gold);
    quad(d,c,p(.44,.4,y+.09),p(-.44,.4,y+.09),y>.5?steel:navy);
    quad(a,d,p(-.44,.4,y+.09),p(-.44,.4,y),navy);
  }
  for(const sign of [-1,1]){
    const x=sign*.4,s=-.45+sign*.01;
    quad(p(x,s,.13),p(x-sign*.11,s,.13),p(-x,s,.58),p(-x+sign*.11,s,.58),steel);
    quad(p(x,-.48,.07),p(x-sign*.08,-.48,.07),p(x-sign*.08,-.48,.64),p(x,-.48,.64),navy);
    quad(p(x,-.44,.12),p(x,.39,.48),p(x,.39,.6),p(x,-.44,.24),gold);
    quad(p(x,-.46,.65),p(x-sign*.11,-.46,.65),p(x-sign*.11,.39,.65),p(x,.39,.65),gold);
  }
}

// One continuous penumbra across the combined contact footprint. The
// cross-section is sampled on the water, including the bank and toe.
function fallingShadow(h,at){
  const positions=[],colors=[],index=[],nx=h.slam?14:22,nz=h.slam?10:16;
  const uphill=h.id==='flyover';
  const left=-h.lanes.at(-1)*.98-.54*1.1,right=-h.lanes[0]*.98+.54*1.1;
  // At the pullback, centre the feather on the actual hit boundary.
  // One cell straddles each shoulder of the double sheet, with no inner edge.
  const feather=uphill?(right-left)/(2*(nx-1)):0;
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const u=i/nx,v=j/nz,x=left-feather+(right-left+2*feather)*u;
    // Long soft edges read across the foreshortened water. Keep the
    // dark centre over the swept lanes, including the seam between sheets.
    const s=(v-.5)*(uphill?3.8:h.fall?3.12:1.84);
    const a=positions.length/3;
    positions.push(...at(x,s,.043));
    const end=.487-.041*(2*u-1)**2+.005*sin(10*u);
    const alpha=h.fall
      ?ease(Math.min(u,1-u)/(uphill?1/nx:.11))*ease((end-Math.abs(v-.5+.018*sin(8*u)))/(uphill?.27:.35))
      :ease(Math.min(u,1-u)/.15)*ease((end-Math.abs(v-.5))/.21);
    colors.push(.004,.021,.037,alpha);
    if(i&&j)index.push(a-nx-2,a-1,a,a-nx-2,a,a-nx-1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4));g.setIndex(index);
  return g;
}
function obstruction(h,course,O,metal){
  const i=h.seed??9,skid=h.id==='helix';
  // The bore and its exit bend hide the two covered pieces beyond 36 m.
  const reveal=skid?h.slam+12:h.id==='pipe'||h.id==='frame'?38:64;
  const base=course.path(h.s/course.length),panel=faces(),wash=faces(),shadow=faces();
  const pivot=new T.Vector3(base.x-O,base.y+.35,base.z);
  const turn=h.lanes[0]+h.lanes.at(-1);
  // Exactly the orange film's crossfall and the two raised toes. Sample
  // along the spline per vertex so a piece can sit on both a bank and grade.
  const surface=(k,s,y)=>{
    const q=course.path((s+h.s)/course.length);
    const edge=Math.max(0,Math.abs(k)-1),film=.05+edge*(.2/.42);
    const bed=edge>.42?.25+(edge-.42)*(.88/.54):-.09+edge*(.34/.42);
    return [q.x-O+k*cos(q.face)-pivot.x,q.y+.26*k*q.bank+Math.max(bed+.022,film+y)-pivot.y,q.z-k*sin(q.face)-pivot.z];
  };
  for(const lane of h.lanes){
    const at=(x,s,y)=>surface(x-lane*.98,s,y);
    if(h.id==='pipe')pipe(panel,at);
    else if(h.id==='frame')frame(panel,at,lane);
    else sheet(panel,at,i*3+lane+1);
    for(let j=0;j<32;j++){
      const a=2*PI*j/32,b=2*PI*(j+1)/32;
      const rim=(t,k,y)=>at(.47*k*cos(t),1.08*k*sin(t),y);
      if(!h.fall&&!skid)shadow.tri(at(0,0,.044),rim(a,1,.044),rim(b,1,.044),0x071c31);
      // Curl of white water around the planted edge, split by the ribs.
      const r=.88+.1*sin(j*3.3+i);
      wash.quad(rim(a,r,.06),rim(b,r,.06),rim(b,1,.095),rim(a,1,.11+.045*sin(a*7)),j%3?0xdfffff:0x77e4f9);
    }
  }
  const body=new T.Mesh(panel.geometry(),metal);
  const foam=new T.Mesh(wash.geometry(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  const mark=new T.Mesh(h.fall||skid?fallingShadow(h,surface):shadow.geometry(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
    transparent:true,opacity:.68,depthWrite:false,forceSinglePass:true}));
  const group=new T.Group();group.name='Summit sheet · '+h.id;
  mark.renderOrder=3; // after the translucent water
  group.position.copy(pivot);group.add(body,mark,foam);group.visible=false;
  return {h,group,update(run,impactAge,side){
    const gap=h.s-run.s,impact=run.escape.lastImpact,hit=impact?.station===h&&impact.hit;
    group.visible=run.leg===h.leg&&gap<reveal&&gap> -7;
    if(!group.visible)return;
    if(h.slam){
      // A stationary sheet would be hidden round this tight spiral.
      // Carry the whole footprint down the outside rail 2–4 m ahead,
      // then lodge it at the exact collision station before the sweep.
      if(skid){
        const s=Math.min(h.s,run.s+2+.05*gap),q=course.path(s/course.length);
        group.position.set(q.x-O,q.y+.35,q.z);
        group.rotation.y=q.face-base.face;
      }
      const u=clamp((gap-h.slam)/(skid?12:9));
      body.position.y=(skid?6:1.26)*u*(2-u);
      body.rotation.y=(skid?1.5:.22)*ease(u);
      mark.material.opacity=.88-.25*u;
      foam.visible=!hit&&!u;
      mark.visible=body.visible=!hit;
      return;
    }
    const u=h.fall?clamp(gap/h.fall):0;
    // Establish the landing before lowering the sheet into the shot.
    // The same shadow stays under the fold as the wash takes over.
    mark.visible=!hit&&(!h.fall||gap<h.fall+8);
    mark.material.opacity=h.id==='flyover'?(.92+.02*(1-u))*ease((h.fall+8-gap)/6):
      h.fall?(.62+.17*(1-u))*ease((h.fall+8-gap)/8):.83;
    foam.visible=!hit&&u===0;
    body.visible=!hit;
    // Kick the struck fold away from the rider, then sink it in the wash.
    if(h.id==='apron'){
      const t=hit?clamp(impactAge/.38):0,k=side*1.06*(1-(1-t)**4);
      body.position.set(k*cos(base.face),t*(2.2-3.2*t),-k*sin(base.face));
      body.rotation.set(-t*1.7,side*t*.72,-side*t*2.6);
      body.visible=t<1;
    }
    if(!h.fall)return;
    // Show the painted face while there is still room to steer. Keep
    // the last metre of descent for the sweep across the rider's path.
    // The uphill view catches the tumbling pair edge-on above the coins.
    // Finish the turn higher so both gold flanges face the rider on entry.
    const fall=h.id==='flyover'?ease((gap-29)/23):ease((u-.4)/.6),drift=-turn*.72*u*u;
    const plunge=clamp(gap/1.8),above=Math.max(0,gap-.70*h.fall);
    const y=6.35*u+1.1*plunge*(2-plunge)+.08*above*above;
    body.position.set(drift*cos(base.face),y,-drift*sin(base.face));
    body.rotation.set(-fall*2.25,turn*fall*2.84,turn*fall*1.62);
    body.scale.setScalar(ease((h.fall+18-gap)/6));
  }};
}

// Fixed clear columns around and beyond the playable park. Their minimum
// elevations keep sheets above local roofs. No atmosphere particle enters
// the track collision query or leaves a persistent object on the ground.
const columns=[
  [-102,-135,28],[-87,-70,26],[-60,-46,23],[-32,-69,31],[26,-83,37],
  [-180,-89,22],[-186,-29,10],[-188,28,12],[-165,70,9],[-128,61,15],
  [-78,35,20],[-44,12,21],[-18,40,22],[21,55,17],[64,30,21],
  [94,-4,21],[94,-68,26],[56,-94,25],[4,-122,48],[2,-9,26]
];
function skyline(root,boss,metal){
  const shape=faces();
  sheet(shape,(x,s,h)=>[x,s,h-.25],7,true);
  const shards=new T.InstancedMesh(shape.geometry(),metal,columns.length*3+10);
  shards.name='Summit · distant airborne roof and trim';shards.frustumCulled=false;
  shards.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(shards);
  const m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),size=new T.Vector3(),rot=new T.Euler();
  function put(x,y,z,t,i,k){
    if(k<=0)return;
    q.setFromEuler(rot.set(i+2.74*t,i*1.73+t*1.87,i+1.61*t));
    size.set(k*(i%3===0?.58:1.25),k,.74*k);
    shards.setMatrixAt(shards.count++,m.compose(v.set(x,y,z),q,size));
  }
  return (age,fade)=>{
    shards.count=0;
    // Pick up the upward motion over the real hole, above the ridge.
    if(age<4)for(let i=0;i<10;i++){
      const t=age-.38-.045*i;
      if(t<=0)continue;
      const a=i*2.4,d=t*(13+6*noise(i+4));
      put(boss.x+cos(a)*d,boss.y+12+(29+7*noise(i)-6*t)*t,boss.z+.93+sin(a)*d,t,i,
        2.1*ease(t/.16)*ease((3.1-t)/.75));
    }
    const veil=fade*ease((age-1.44)/1.25);
    if(veil>0)for(let i=0;i<columns.length*3;i++){
      const [x,z,floor]=columns[i%columns.length];
      const cycle=age/(3.4+noise(i+27)*1.8)+noise(i+11),u=cycle%1;
      const seed=i+83*Math.floor(cycle),a=seed*2.4,drift=5+4*u;
      const y=floor+(59+noise(seed+8)*26)*(1-u*(.42+.58*u));
      const k=veil*(1.3+2.4*noise(seed+1))*ease(u/.12)*ease((1-u)/.14);
      put(x+drift*cos(a),y,z+drift*sin(a),age,seed,k);
    }
    shards.visible=!!shards.count;
    if(shards.visible)shards.instanceMatrix.needsUpdate=true;
  };
}

function spray(root,A,O,stations){
  const coil=stations.find(h=>h.id==='helix').s;
  const drops=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),24);
  drops.name='Summit · spray and sheared metal';drops.frustumCulled=false;
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(drops);
  const m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),rot=new T.Euler(),size=new T.Vector3();
  const color=new T.Color();
  let foaming;
  return (ride,r,t)=>{
    const impact=ride?.lastImpact;
    const next=ride&&stations[ride.index];
    const ahead=next&&next.leg===r.leg&&t>=.52;
    const wall=ahead&&next.lanes.length===3&&next.s-r.s<46;
    const burst=ahead&&next.id==='pipe'&&next.s-r.s<36;
    // Borrow the impact pool for a short backwash after the sheet.
    // Both fans stay on the raised toes, behind the seat. Hits take priority.
    const wake=ahead&&!reduced?.matches&&r.leg==='a'?ease((r.s-coil-2)/10)*ease((coil+35-r.s)/15):0;
    const water=!!(wall||burst||wake);
    drops.visible=water||t<.52;
    if(!drops.visible)return;
    if(water!==foaming){
      const palette=water?[0xeaffff,0x6fdcff,0xffffff]:[steel,0xffffff,0xb8f7ff,gold,0xe5ffff,teal];
      for(let i=0;i<24;i++)drops.setColorAt(i,color.setHex(palette[i%palette.length]));
      drops.instanceColor.needsUpdate=true;foaming=water;
    }
    const h=water?next:impact.station,c=h.leg==='a'?A:A.next;
    const at=c.path((wake?r.s-1.75:h.s-(wall?.5:0))/c.length);
    for(let i=0;i<24;i++){
      if(wake||burst){
        const u=(ride.age*2+i*.387)%1,side=i%2?1:-1;
        const x=wake?side*(1.58+.1*sin(i+4*u)):.98+.32*u*cos(i*2.4);
        const s=wake?(noise(i)-.5)*1.6+.45*u:-.08+.32*u*sin(i*2.4);
        const y=wake?.37+wake*(.14+2.65*u*(1-u)):.58+1.44*u*(2-u);
        const k=wake?wake*(.07-.052*u):.084*(1-.77*u);
        v.set(at.x-O+x*cos(at.face)+s*sin(at.face),at.y+.26*at.bank*x+y,at.z-x*sin(at.face)+s*cos(at.face));
        q.setFromEuler(rot.set(wake?u*1.8:.28*sin(i),at.face,wake?side*.22:-.35*u*cos(i*2.4),'YXZ'));
        drops.setMatrixAt(i,m.compose(v,q,size.set(k,k*(wake?2:4),k*1.32)));
        continue;
      }
      // A full blockage throws the water up in three fans. Reuse the
      // impact pool for this early cue, leaving the folded lips visible.
      if(wall){
        const u=(ride.age*2.3+i*.387)%1,lane=i%3-1;
        const x=lane*.98+(i%2?1:-1)*(.25+.14*u),s=.54*u*u;
        const k=.06*(1-.66*u);
        v.set(at.x-O+x*cos(at.face)+s*sin(at.face),at.y+.26*at.bank*x+.2+1.13*u*(2-u),
          at.z-x*sin(at.face)+s*cos(at.face));
        q.setFromEuler(rot.set(.62*u,at.face,0,'YXZ'));
        size.set(k,k*(4-2*u),k);
        drops.setMatrixAt(i,m.compose(v,q,size));
        continue;
      }
      const a=i*2.4,d=(3+noise(i)*2)*t,k=.086*ease((.52-t)/.22);
      const x=cos(a)*d-h.lanes[i%h.lanes.length]*.98;
      v.set(at.x-O+x*cos(at.face)+sin(a)*d*sin(at.face),at.y+.16+(3+noise(i+1)*3-7*t)*t,
        at.z-x*sin(at.face)+sin(a)*d*cos(at.face));
      q.setFromEuler(rot.set(a+7*t,a,a-10*t));
      drops.setMatrixAt(i,m.compose(v,q,size.set(k,k*2.6,k*.74)));
    }
    drops.instanceMatrix.needsUpdate=true;
  };
}

// The last airborne frame and the first ride frame share this eye and
// optical axis. Only a fresh touchdown can advance the orbit parameter.
export function reverseDive(eye,look,p,portrait,top,jump,u,orbit=0,near=0){
  const arc=4*u*(1-u),land=ease((u-.61)/.39);
  // Open up from the low running line. Skim the east handle,
  // then travel under the arch with sky above the pressure column.
  const dx=1.08+.12*land+.08*portrait,dz=3.28-.26*portrait;
  const lift=ease((jump+.065)/.23)*(1-ease((jump-.18)/.30));
  const distance=Math.hypot(dx,dz),radius=distance+.32*orbit-1.26*near;
  const bearing=T.MathUtils.lerp(Math.atan2(dx,dz),PI,orbit);
  const height=.89+1.17*lift+.43*land;
  eye.set(p.x-radius*sin(bearing),top+height+
    1.33*orbit+1.74*sin(PI*orbit)+1.15*near,p.z+radius*cos(bearing));
  const angle=bearing+(.31+.024*arc-.135*portrait)*(1-orbit);
  // Frame the rise and fall independently of the player's feet. Lower
  // the gaze through the swing, following the seat into the trough.
  let pitch=.35+.19*arc-.135*lift-.064*land;
  if(orbit||near){
    const seat=Math.atan2(p.y+.68-eye.y,radius);
    const lead=pitch-Math.atan2(.68-height,distance);
    pitch=seat+lead*(1-ease(orbit*1.8));
  }
  look.set(sin(angle),Math.tan(pitch),-cos(angle)).multiplyScalar(3).add(eye);
  return 78-9*arc+5*land;
}

export function summitEscapeView(root,w){
  const {d,escape,cinematic:c}=w,A=d.orange,B=A.next,O=d.origin;
  const scene=new T.Group();scene.name='Summit · escape';root.add(scene);scene.visible=false;
  const metal=new T.MeshPhongMaterial({vertexColors:true,shininess:50,specular:0x444444,side:T.DoubleSide});
  const sky=skyline(scene,w.boss,metal),splash=spray(scene,A,O,escape.stations);
  const props=escape.stations.map(h=>obstruction(h,h.leg==='a'?A:B,O,metal));
  for(const prop of props)scene.add(prop.group);
  let struck,at,side=1;
  function update(time=0){
    const r=d.sliding,ride=r?.escape;
    scene.visible=!!ride||c.active&&c.exploded;
    if(!scene.visible)return;
    // A saved retry has no blast clock. Start after the four-second roof launch.
    const age=ride?(c.exploded?c.end-c.blastAt:4)+ride.age:c.t-c.blastAt;
    sky(age,ride&&r.leg==='b'?ease((B.length-r.s-8)/30):1);
    // The seat clock freezes on a last heart. Finish the apron impact
    // and its existing spray on the view clock during the collapse.
    const impact=ride?.lastImpact;
    let t=impact?ride.age-impact.at:1;
    if(impact?.hit&&impact.station.id==='apron'){
      if(struck!==impact){struck=impact;at=time-t;side=r.lane<0?-1:1}
      t=time-at;
    }
    splash(ride,r,t);
    for(const prop of props){
      if(ride)prop.update(r,t,side);
      else prop.group.visible=false;
    }
  }
  const eye=new T.Vector3(),seat=new T.Vector3(),to=new T.Vector3(),aim=new T.Vector3();
  const from=new T.Quaternion(),incoming=props.filter(p=>p.h.fall);
  const netEnd=A.spans.find(([,,tag])=>tag==='n')[1];
  const tubes=A.spans.filter(([,,tag])=>tag==='t'||tag==='u');
  // Blend outside the normal boom's four-metre ramps. Sample the eye
  // on the curve and reserve space under the crown during a hop.
  function inside(cam,r,p){
    const portrait=cam.aspect<.8,lift=r.lift||0;
    let weight=0;
    if(r.leg==='a'){
      for(const [a,b,tag] of tubes){
        // Keep the second west jump in its original shot through the coin.
        const lead=tag==='u'?6.6:11;
        weight=Math.max(weight,ease((r.s-a+lead)/(lead-4))*ease((b+11-r.s)/7));
      }
      if(!weight)return;
      const q=A.path((r.s-3.7)/A.length),here=A.path(r.s/A.length);
      const lead=portrait?here:A.path((r.s+1.8)/A.length);
      // Stay over the rolled floor without swinging the horizon.
      const side=-sin(q.roll)*.95,follow=portrait?.66:.24;
      eye.set(q.x+side*cos(q.face),q.y+2.08+.34*lift,q.z-side*sin(q.face));
      aim.set(lead.x+(p.x-here.x)*follow,lead.y+(portrait?.58:.87)+.6*lift,lead.z+(p.z-here.z)*follow);
    }else{
      // Both bowl lines share the same outlet. The first bend has a
      // low lip and tight radius. Extend fully only as it straightens.
      const bowl=A.bowl,run=bowl.rig.ride;
      if(!run&&(r.leg!=='b'||r.s>=10))return;
      const line=run?.line||bowl.course;
      const exit=run?run.distance-line.route.length:r.s;
      const throat=exit+line.route.length-line.throat;
      weight=ease((throat+3)/6)*ease((10-exit)/6);
      if(!weight)return;
      const open=ease((throat-5)/10),back=2.95+.72*open;
      const point=s=>s<0?bowl.world(line.route.path(1+s/line.route.length)):B.path(s/B.length);
      const q=point(exit-back),lead=point(exit+(portrait?.7:1.6));
      eye.set(q.x,q.y+1.2+.74*open+.14*lift,q.z+.46*(1-open));
      aim.set(lead.x,lead.y+.63+.28*open+.58*lift,lead.z+.23*(1-open));
    }
    from.copy(cam.quaternion);
    to.copy(cam.position);cam.position.copy(eye);cam.lookAt(aim);
    cam.position.lerp(to,1-weight);cam.quaternion.slerp(from,1-weight);
  }
  function camera(cam,r,p,fov){
    const ride=r.escape;
    if(ride.opening&&ride.age<.77){
      const portrait=clamp((1.45-cam.aspect)/.9);
      const orbit=ease((ride.age-.05)/.72),blend=ease((ride.age-.49)/.28);
      // Shorten and raise the boom if the rider steers straight into
      // the near bank. Otherwise the rolled rim can mask the seat.
      const near=clamp((A.track[0].x-p.x)/1.1);
      const lens=reverseDive(eye,aim,p,portrait,p.y,w.finaleStaging.jumpLength,1,orbit,near);
      // Swing downstream of the arch, staying above the rolled lip.
      // Blend to this frame's actual follow boom, including steering.
      const keep=Math.max(0,A.track[0].z+1.95-eye.z);
      eye.z+=keep;
      aim.z+=keep*(1-3/Math.hypot(p.x-eye.x,p.z-eye.z));
      from.copy(cam.quaternion);
      to.copy(cam.position);cam.position.copy(eye);cam.lookAt(aim);
      cam.position.lerp(to,blend);cam.quaternion.slerp(from,blend);
      return T.MathUtils.lerp(Math.min(88,lens+portrait*30),fov,ease(orbit));
    }
    inside(cam,r,p);
    // Bisect the sightlines to the rider and landing on the open bends.
    for(const {h,group} of incoming){
      if(r.leg!==h.leg)continue;
      const gap=h.s-r.s;
      const flyover=h.id==='flyover';
      const approach=flyover?ease((h.fall+16-gap)/18):ease((h.fall+8-gap)/13);
      const weight=approach*ease((gap+7)/14);
      if(!weight)continue;
      const leg=h.leg==='a'?A:B,back=reduced?.matches?5.9:7.4;
      const past=leg.path((r.s-back)/leg.length);
      eye.set(past.x,past.y+(reduced?.matches?3.95:5.15)+.47*r.lift,past.z);
      // Look over the inside rail while the centre coins are still ahead.
      const hill=flyover?ease((gap-9)/25):0;
      if(hill){
        // Swing outboard on the approach so the high inside lip
        // doesn't mask the footprint against the rising bed.
        eye.x+=3.2*hill*cos(past.face);eye.z-=3.2*hill*sin(past.face);
        eye.y+=(reduced?.matches?1.4:2.1)*hill;
      }
      seat.set(p.x,p.y+.72,p.z).sub(eye).normalize();
      to.copy(group.position);to.x+=O;to.y+=.5+5*clamp(gap/h.fall)-3*hill;
      to.sub(eye).normalize();
      // Stop aiming down the track at this sheet once alongside it.
      aim.copy(seat).lerp(to,.51*ease(gap/7)).normalize().add(eye);
      from.copy(cam.quaternion);cam.position.lerp(eye,weight);
      to.copy(aim).sub(eye).add(cam.position);cam.lookAt(to);
      cam.quaternion.slerp(from,1-weight);
      return fov+weight*(reduced?.matches?4:8);
    }
    // Keep the lower edge of the next opening visible on a bank even
    // at full thumb deflection. Only raise the eye after leaving a net.
    const h=escape.stations[r.escape.index];
    if(h&&!h.fall&&h.leg===r.leg){
      const gap=h.s-r.s,jump=h.lanes.length===3;
      const prev=escape.stations[r.escape.index-1];
      const after=prev?.leg===r.leg?ease((r.s-prev.s-(prev.fall?7:1))/9):1;
      const weight=ease((42-gap)/12)*ease(gap/12)*after;
      if(!weight||!jump&&h.leg!=='b'&&h.id!=='inlet')return fov;
      const clear=jump?ease((r.s-(h.leg==='a'?netEnd:57)-4)/7):0;
      eye.copy(cam.position);
      if(jump&&h.leg==='b'){
        // Look up the steep jet climb. Extend the boom as it rises or
        // the seat can fall below frame on a landscape display.
        const q=B.path((r.s-6.4)/B.length);
        eye.lerp(to.set(q.x-1.8*cos(q.face),q.y+4.9+.5*r.lift,q.z+1.8*sin(q.face)),weight*clear);
      }else eye.y+=weight*(jump?clear*2.6:h.leg==='b'?.38:1.1);
      seat.set(p.x,p.y+.7,p.z).sub(eye).normalize();
      to.copy(props[r.escape.index].group.position);to.x+=O;
      aim.copy(seat).lerp(to.sub(eye).normalize(),.48).normalize().add(eye);
      from.copy(cam.quaternion);cam.position.copy(eye);cam.lookAt(aim);
      cam.quaternion.slerp(from,1-weight);
      return fov+weight*4;
    }
    return fov;
  }
  return {update,camera};
}
