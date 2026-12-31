// Wide ascent only. All heights below are relative to the top slab.
// The film drives the poses directly, including on a late first frame.
import * as T from './vendor/three.module.min.js';
import {group,box,rod,bake} from './models.js?v=0.1595.0-dev';

const ink=0x101d2c,navy=0x1d354b,steel=0x526577,edge=0x92a6af,teal=0x166070,
  brass=0xd38c24,cream=0xc2b69c,black=0x091521;
const {sin,cos,PI,hypot}=Math,tau=2*PI,V=(...a)=>new T.Vector3(...a);
const clamp=t=>Math.max(0,Math.min(t,1)),noise=i=>.5+.5*sin(i*45.771+3.68*sin(i*7.32));
const up=V(0,1,0),across=V(1,0,0),zero=[0,0,0];
const paint=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,shininess:19,specular:0x282c30});

// A draw per assembly. A fragment owns a contiguous range of vertices.
// During the short collapse, transform only moving ranges from their rest
// positions. Flat faces use screen derivatives. No per-frame normal bake.
class Fragments {
  constructor(){
    this.points=[];this.colors=[];this.index=[];this.parts=[];
    this.tint=new T.Color();
  }
  face(color,...points){
    const n=this.points.length/3,c=this.tint.setHex(color);
    for(const p of points){
      this.points.push(p.x,p.y,p.z);this.colors.push(c.r,c.g,c.b);
    }
    this.index.push(n,n+1,n+2);
    if(points.length===4)this.index.push(n,n+2,n+3);
  }
  bar(color,a,b,width,depth=width){
    const u=V(...a),v=V(...b),dir=v.clone().sub(u).normalize();
    const x=V().crossVectors(dir,Math.abs(dir.y)>.97?across:up).normalize();
    const z=V().crossVectors(dir,x).multiplyScalar(depth/2);
    x.multiplyScalar(width/2);
    const corners=p=>[-1,1].flatMap(k=>[-k,k].map(l=>p.clone().addScaledVector(x,k).addScaledVector(z,l)));
    const A=corners(u),B=corners(v);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      this.face(color,A[i],A[j],B[j],B[i]);
    }
    this.face(color,...A);this.face(color,...B);
  }
  // A lathed band can be incomplete. The cut faces close both cheeks of
  // the clamp, leaving the underlying tube and the torn gasket visible.
  band(color,a,b,r,bore=0,start=0,sweep=tau,n=14){
    const A=V(...a),B=V(...b),dir=B.clone().sub(A).normalize();
    const x=V().crossVectors(dir,Math.abs(dir.y)>.97?across:up).normalize();
    const y=V().crossVectors(dir,x);
    let prev;
    for(let i=0;i<=n;i++){
      const t=start+sweep*i/n,rad=x.clone().multiplyScalar(cos(t)).addScaledVector(y,sin(t));
      const row=[A.clone().addScaledVector(rad,r),B.clone().addScaledVector(rad,r),
        B.clone().addScaledVector(rad,bore),A.clone().addScaledVector(rad,bore)];
      if(prev){
        this.face(color,prev[0],row[0],row[1],prev[1]);
        if(bore){
          this.face(ink,prev[2],row[2],row[3],prev[3]);
          this.face(color,prev[1],row[1],row[2],prev[2]);
          this.face(color,prev[3],row[3],row[0],prev[0]);
        }else{
          this.face(color,A,prev[0],row[0]);this.face(color,B,row[1],prev[1]);
        }
      }
      if(sweep<tau&&(i===0||i===n))this.face(edge,...row);
      prev=row;
    }
  }
  // Lift is the height above the chord at half flight. A null vertical
  // offset lands on the lowest vertex of the rotated part, not its pivot.
  piece(beat,delay,duration,pivot,offset,turn,lift,build){
    const first=this.points.length;
    build();
    const last=this.points.length;
    if(offset[1]===null){
      const r=new T.Euler(...turn,'YXZ'),p=V(),o=V(...pivot);
      let low=Infinity;
      for(let i=first;i<last;i+=3)low=Math.min(low,p.fromArray(this.points,i).sub(o).applyEuler(r).y+o.y);
      offset[1]=.027-low;
    }
    this.parts.push({first,last,beat,delay,duration,pivot,offset,turn,lift,previous:-1});
  }
  finish(parent,name){
    const g=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(this.points,3);
    g.setAttribute('position',pos);g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    g.setIndex(this.index);g.computeVertexNormals();g.computeBoundingSphere();
    const mesh=new T.Mesh(g,paint);
    mesh.name=name;mesh.receiveShadow=mesh.castShadow=true;parent.add(mesh);
    const parts=this.parts;
    if(!parts.length)return;
    g.boundingSphere.radius+=7;
    const rest=pos.array.slice(),p=V(),o=V(),r=new T.Euler(0,0,0,'YXZ'),m=new T.Matrix4();
    pos.setUsage(T.DynamicDrawUsage);
    return (w,clock)=>{
      let moved=false;
      for(const f of parts){
        const {beat,delay,duration,pivot,offset,turn,lift}=f;
        const at=clock===Infinity?0:beat==='cap'?w.rooftop.capRelease():w.cinematic.burstAt[beat];
        const u=clamp((clock-at-delay)/duration);
        if(u===f.previous)continue;
        f.previous=u;
        const k=lift?u:u*u*(3-2*u);
        m.makeRotationFromEuler(r.set(k*turn[0],k*turn[1],k*turn[2]));
        o.fromArray(pivot);p.copy(o).applyMatrix4(m);
        m.setPosition(o.x-p.x+k*offset[0],o.y-p.y+k*offset[1]+4*lift*u*(1-u),o.z-p.z+k*offset[2]);
        for(let i=f.first;i<f.last;i+=3)p.fromArray(rest,i).applyMatrix4(m).toArray(pos.array,i);
        moved=true;
      }
      if(moved)pos.needsUpdate=true;
    };
  }
}

// Flatten the lips across one axis and pull alternating tongues along
// the bore. Both walls are modelled so the view up a torn end stays dark.
function pipe(g,path,seed,r=.35){
  const points=path.map(a=>V(...a)),n=14;
  let previous;
  for(let j=0;j<points.length;j++){
    const p=points[j],last=points.length-1,end=j===0||j===last;
    const dir=V().subVectors(points[Math.min(last,j+1)],points[Math.max(0,j-1)]).normalize();
    const x=V().crossVectors(dir,V(0,0,1)).normalize(),y=V().crossVectors(dir,x);
    const rim=[];
    for(let i=0;i<n;i++){
      const a=tau*i/n,chip=noise(seed+i*7+j),k=end?.67+.28*chip:1;
      const lip=p.clone().addScaledVector(dir,end?(j?1:-1)*r*(chip-.3)*(i%3===0?1.25:.48):0);
      const v=x.clone().multiplyScalar(k*cos(a)).addScaledVector(y,(end?1.1:1)*sin(a));
      rim.push([lip.clone().addScaledVector(v,r),lip.addScaledVector(v,r*.73)]);
    }
    for(let i=0;i<n;i++){
      const h=(i+1)%n;
      if(end)g.face(i%4?edge:steel,rim[i][0],rim[h][0],rim[h][1],rim[i][1]);
      if(!previous)continue;
      const a=previous[i],b=previous[h];
      g.face(teal,a[0],b[0],rim[h][0],rim[i][0]);
      g.face(black,a[1],b[1],rim[h][1],rim[i][1]);
    }
    previous=rim;
  }
}

// Local +X runs outboard on either flank. The stagger is deliberate:
// the taller stump is at the plinth on one bank and the wall on the other.
function header(g,inlet,joint,west){
  const drum=(color,x,lo,hi,r,bore=0)=>g.band(color,[x,lo,0],[x,hi,0],r,bore);
  const clampAt=(x,y,split=0)=>{
    g.band(navy,[x,y-.11,0],[x,y+.11,0],.452,.332,split,split?4.65:tau);
    g.band(cream,[x,y-.038,0],[x,y+.038,0],.467,.371,split,split?4.65:tau);
  };
  drum(navy,joint,0,.98,.665);drum(brass,joint,.94,1.08,.69,.34);
  // The former inner feed ends in the ripped-out station, just under
  // the old return elbow. Leave bright torn metal round the dark throat.
  drum(steel,inlet,-.07,.37,.51,.29);
  pipe(g,[[inlet,.24,0],[inlet,.96,0],[inlet-.19,1.18,0],[inlet-.79,1.1,.28]],4);
  for(const x of [inlet,joint]){
    const outer=x===joint,k=outer?-1:1,tall=outer!==west,seed=x*11;
    // The second chain blast is centred on the east return bend.
    const late=!west&&!outer;
    if(outer)pipe(g,[[x,.92,0],[x,1.24,0],[x,1.48,.03]],seed);
    clampAt(x,1.45,tall?0:1.35);
    const knee=[x,1.46,0];
    const middle=()=>{
      pipe(g,[knee,[x+.035*k,2.16,0],[x-.07*k,3.18,.05],[x-.28*k,3.85,.21]],seed+8);
      clampAt(x-.18*k,3.67,-.7);
    };
    if(tall)g.piece('blastAt',.02,.59,knee,zero,[west?.55:.32,.12,west?-.34:-.48],0,middle);
    else g.piece(late?'chain2':'chain1',.02,.84,[x,2.55,0],[outer?.83:-.93,null,outer?2.58:2.33],
      [1.44,outer?.21:-.64,.28],.97,middle);
    // Tear at the union below each elbow. Each upper bend retains its
    // half-collar, the other half spins away independently.
    g.piece(late?'chain2':'blastAt',outer?.17:.035,outer?1.12:.96,[x,4.84,0],
      [outer?2.15:-.76,null,outer?1.32:west?2.32:2.84],
      outer?[1.38,west?.75:1.11,-.23]:[1.67,west?-1.42:-.83,.41],1.95,()=>{
        pipe(g,[[x,3.93,0],[x,4.85,0],[x+.56*k,5.45,0],[x+1.59*k,5.45,.08]],seed);
        clampAt(x,4.72,2.1);
      });
    g.piece(late?'chain2':'chain1',outer?.08:0,1.08,[x,4.72,0],[outer?2.94:-.85,null,outer?3.44:1.13],
      [4.8,2.25,1.77],2.44,()=>g.band(brass,[x,4.61,0],[x,4.83,0],.45,.34,.57,1.35,6));
  }
  const mid=(joint+inlet)/2;
  for(const side of [-1,1]){
    const x=mid+side*.9;
    g.piece('chain1',side<0?0:.07,1.08,[x,5.45,0],
      [side<0?-.45:1.72,null,side<0?2.65:3.04],[2.96,side*(west?.88:1.34),.12],2.23,()=>{
        pipe(g,[[x-.92,5.45,0],[x-.14,5.44,0],[x+.35,5.4,.07],[x+.88,5.23,.19]],x);
        const a=side<0?mid:mid+(joint-inlet)/4;
        for(const [r,h,color] of [[.46,.155,steel],[.472,.063,brass]])
          g.band(color,[a-h,5.45,0],[a+h,5.45,0],r,.339,.38,side<0?4.45:5.6);
      });
  }
  // Pressure dial ripped from the first brass clamp, glass star broken
  // through the pointer. One comes to rest on its rim, the other face up.
  const a=inlet+1.67,h=5.45;
  g.piece('blastAt',.13,1.16,[a,h,.34],[west?.68:-.32,null,west?.56:3.8],
    [west?-.31:-1.43,west?-.43:.73,west?4.08:-4.89],2.38,()=>{
      g.band(navy,[a,h,.02],[a,h,.46],.68);
      g.band(cream,[a,h,.46],[a,h,.5],.545);
      g.band(brass,[a,h,.45],[a,h,.55],.62,.52,.31,5.83,23);
      const line=(x,y,u,v,width,color=ink)=>g.bar(color,[a+x,h+y,.519],[a+u,h+v,.519],width,.028);
      for(let j=-2;j<=2;j++){
        const x=sin(j*.69),y=cos(j*.69);
        line(.32*x,.32*y,.46*x,.46*y,.043);
      }
      line(0,0,-.36,.06,.07,0xbf5626);
      for(const [x,y,u,v] of [[-.38,-.36,-.12,-.2],[-.12,-.2,-.18,-.12],[-.18,-.12,.1,.09],[.1,.09,.19,.45],
        [.1,.09,.28,.03],[.28,.03,.32,.13],[.32,.13,.57,.07]])line(x,y,u,v,.032);
      g.band(navy,[a,h,.5],[a,h,.58],.085);
    });
}

function turret(g,x,west){
  const drum=(color,lo,hi,r,bore=0)=>g.band(color,[x,lo,.5],[x,hi,.5],r,bore);
  drum(ink,.018,.22,.895);drum(steel,.21,1.23,.766);
  // Pulled studs and opposing tears in the pressed base.
  for(const side of [-1,1]){
    const a=x+side*.46;
    g.bar(ink,[a,.26,1.1],[a-side*.17,.65,1.22],.093,.074);
    g.bar(ink,[a-side*.17,.65,1.22],[a+side*.06,.99,1.09],.063,.057);
    g.band(edge,[a,.18,1.12],[a,.29,1.12],.052,0,0,tau,6);
  }
  drum(navy,1.14,1.34,.87,.64);
  pipe(g,[[x+.57,1,.51],[x+1.13,1,.5],[x+1.46,.79,.39]],29,.22);
  // The orange port face peels away from the feed drum.
  g.piece('chain1',.03,.53,[x,1.03,1.29],[west?.29:-.24,null,west?.28:.59],
    [west?-.46:-1.31,west?.46:-.47,west?-.58:.32],.3,()=>{
      g.bar(navy,[x-.79,1.03,1.17],[x+.79,1.03,1.17],.29,1.42);
      g.band(ink,[x,1.03,1.31],[x,1.03,1.36],.655);
      g.band(0xb75421,[x,1.03,1.32],[x,1.03,1.47],.73,.59,-.58,5.19,22);
      g.band(steel,[x,1.03,1.36],[x,1.03,1.42],.36,.28,1.08,4.9);
      g.bar(black,[x-.56,1.55,1.43],[x+.17,.64,1.37],.076,.075);
    });
  // Splintered barrel seat and the hydraulic rods sticking out of it.
  for(let i=0;i<4;i++){
    const a=x-.41+.23*i;
    g.band(i%2?edge:navy,[a,1.28,.58],[a+.39,1.94+.31*noise(i),.72-.14*i],.067,0,0,tau,7);
  }
}

// Use the actual castings. Copy neither the running lights nor the
// pressure tell. Their shared enamel and all live gun joints stay intact.
function tornCastings(parent,bank,x,west){
  const pieces=[],dull=new T.MeshPhongMaterial({vertexColors:true,color:0xb2a99e,shininess:16,specular:0x31363b});
  function cast(name,from,to,turn,scale,delay,duration,lift,pitch=0){
    const source=bank.getObjectByName('Summit '+name);
    const m=new T.Mesh(source.geometry,dull);
    m.name='Sheared '+name;m.castShadow=m.receiveShadow=true;parent.add(m);
    if(to[1]===null){
      const vert=source.geometry.attributes.position,p=V(),r=new T.Euler(...turn,'YXZ'),s=V(...scale);
      let min=Infinity;
      for(let i=0;i<vert.count;i++)min=Math.min(min,p.fromBufferAttribute(vert,i).multiply(s).applyEuler(r).y);
      to[1]=.027-min;
    }
    const a=V(...from),b=V(...to),size=V(...scale);
    pieces.push(t=>{
      const u=clamp((t-delay)/duration),k=lift?u:u*u*(3-2*u);
      m.position.lerpVectors(a,b,k);m.position.y+=4*lift*u*(1-u);
      m.rotation.set(pitch+(turn[0]-pitch)*k,turn[1]*k,turn[2]*k,'YXZ');
      m.scale.setScalar(1).lerp(size,k);
    });
  }
  cast('foundation',[x,1.32,.5],[x+.09,1.19,.52],[.12,.15,-.16],[1,.76,.99],.04,.38,0);
  cast('single swivel',[x,1.32,.5],[x,1.18,.5],[west?-.27:.25,west?.58:-.36,west?-.39:.31],
    [1.06,west?.56:.68,.89],.08,.49,0);
  cast('single receiver',[x,2.67,.57],west?[x+.65,1.79,.84]:[x-1.53,null,1.79],
    west?[1.04,.85,-1.24]:[2.95,-1.05,1.85],[1,.79,.91],.07,west?.56:.87,west?.64:1.36,.57);
  cast('single flanges',[x,2.67-.95*sin(.57),.57+.95*cos(.57)],[x+(west?-.96:1.19),null,west?2.65:2.31],
    [.22,west?-.84:.61,4.48],[1.14,.83,1],.025,.83,1.47,.57);
  return (w,clock)=>{for(const pose of pieces)pose(clock===Infinity?Infinity:clock-w.cinematic.blastAt)};
}

export function summitPortDamage(manifold,w){
  const intact=group(manifold),wreck=group(manifold,w.boss.x,w.boss.y,w.boss.z-1.02);
  wreck.name='Warden • burst headers';wreck.visible=false;
  const animate=[];
  function build(){
    for(const [i,c] of w.flank.guns.entries()){
      const side=group(wreck),x=Math.abs(c.x-w.boss.x),west=c.side<0;
      side.scale.x=c.side;
      const g=new Fragments();
      header(g,2.55,x+2.05,west);turret(g,x,west);
      animate.push(g.finish(side,'Ruptured '+c.id+' feed'),tornCastings(side,intact.children[i],x,west));
    }
  }
  return {intact,update:sequence(w,w.finaleStaging.chipCut,build,burst=>{
    intact.visible=!burst;wreck.visible=burst;
  },animate)};
}

// Same datum, spacing, paint and slight post stagger as the ridge rail in
// greybox-view. The centre is a separate intact draw through glove release.
function vaultFence(root,d){
  const outer=group(root),centre=group(root);
  const {vaultRails,westGate:gate}=d.summitLayout;
  for(const r of vaultRails){
    const dest=r===vaultRails[2]?centre:outer,n=Math.ceil(r.d/3);
    for(const h of [0,.65])box(dest,h?0x1d2b4f:0xffac18,r.x-d.origin,r.h-h,r.z,r.w,.12,r.d);
    for(let i=0;i<=n;i++)rod(dest,0x1d2b4f,r.x-d.origin+(i/n-.5)*r.w,r.h-.54,r.z+(i/n-.5)*r.d,.065,1.08);
  }
  bake(outer).name='Summit west fence';bake(centre).name='Summit vault cap';
  const rail=group(root,gate.x,d.summitLayout.H[4],gate.z);
  rail.name='Summit • sheared guard';rail.visible=false;
  const torn=group(rail);
  function build(animate){
    const wings=new Fragments(),cap=new Fragments();
    for(const sign of [-1,1]){
      const north=sign<0,r=vaultRails[north?0:1],n=Math.ceil(r.d/3),step=r.d/n;
      const z=i=>sign*(gate.d/2+i*step);
      // The feet remain pinned. Successive bays kink in opposite
      // directions, breaking the upper bar but retaining a low guard.
      const fold=north?[-.33,.11,-.53,.01]:[-.16,-.62,0];
      for(let i=0;i<=n;i++){
        const foot=[sign*(i/n-.5)*r.w,.02,z(i)],bend=fold[i];
        wings.piece('blastAt',.09+.035*i,.44,foot,zero,[0,0,-bend],0,()=>{
          wings.band(navy,foot,[foot[0],1.08,z(i)],.069,0,0,tau,8);
        });
        if(i===n)break;
        for(const h of [1.08,.43]){
          const top=h>1,snap=top&&(north?i===1:i===0),a=[0,h,z(i)],b=[0,h,z(i+1)];
          const pitch=sign*(snap?.29:(.5*fold[i+1]**2-.5*bend**2)*h/step);
          wings.piece('blastAt',.09+.035*i,.48,a,[h*sin(bend),h*(cos(bend)-1),0],
            [pitch,sign*(sin(fold[i+1])-sin(bend))*h/step,bend],0,()=>{
              wings.bar(top?0xeb9e20:0x1d2b4f,a,b,.12);
              if(snap)wings.bar(edge,[0,h,b[2]-.05*sign],[0,h,b[2]+.07*sign],.09);
            });
        }
      }
      // Let go at chain three or the end of the vault, whichever is
      // later. The two halves land along opposite sides of the opening.
      for(const h of [1.08,.43]){
        const top=h>1;
        cap.piece('cap',top?0:.047,top?.65:.52,[0,h,1.25*sign],
          [top?-.77:.32,null,sign*(top?2.41:2.85)],
          [sign*(top?.06:-.15),sign*(top?.72:-.42),top?2.26:-1.92],top?.58:.45,()=>{
            cap.bar(top?0xf0a523:navy,[0,h,0],[0,h,2.5*sign],.12);
            cap.bar(edge,[0,h,0],[.04,h,.17*sign],.097);
          });
      }
    }
    cap.piece('cap',0,.57,[0,.55,0],[-.58,null,-2.93],[1.54,-.32,.24],.46,
      ()=>cap.band(navy,[0,0,0],[0,1.08,0],.065,0,0,tau,8));
    animate.push(wings.finish(rail,'Kinked west railing'),cap.finish(torn,'Dislodged palm rail'));
  }
  function show(burst){
    outer.visible=!burst;rail.visible=burst;
    torn.visible=burst&&vaultRails[2].broken;centre.visible=!torn.visible;
  }
  return {build,show};
}

// The two residual entry shoes are normally instanced by rooftop-view.
// At rupture each cap, latch and three links fly clear of the full F4
// width. Turn the long slats lengthwise on the narrow eastern shoulder.
function entryShoes(g,w){
  const flight=w.d.summitLayout.flights[3],cx=flight.x-w.d.origin;
  for(const p of w.rooftop.panels){
    if(p.side!=='entry')continue;
    const k=p.span/4,s=Math.sign(p.x-cx),right=s>0;
    const left=p.x-1.88*k,rightEnd=p.x+1.88*k,z=p.z-.03;
    for(let i=0;i<3;i++){
      const y=.18+.331*i;
      const far=right?[.35,.81,.34][i]:1.46+1.16*i;
      const depth=right?[2.23,6.94,7.62][i]:3.1+.63*i;
      g.piece('blastAt',.057*i,.82+.086*i,[p.x,y,z],
        [s*(p.span/2+far),null,-depth],
        [1.56+PI*i,s*(right?PI/2:1.31-.32*i),.006*s],1.86+.16*i,()=>{
          g.bar(0x11758c,[left,y,z],[rightEnd,y,z],.106,.326);
          for(const [dy,width,h,c] of [[-.119,.147,.065,navy],[.112,.14,.047,edge],[.039,.169,.032,cream]])
            g.bar(c,[left,y+dy,z],[rightEnd,y+dy,z],width,h);
        });
    }
    // Shear the badge off between the chevron strips.
    for(const half of [-1,1]){
      const x=p.x+half*1.07*k,y=.982;
      const dx=right?(half<0?.35:.79):2.87+.16*half;
      const dz=right?(half<0?4.92:1.77):1.64+(s*half+1)*2.27;
      g.piece('blastAt',.014,1.12+.08*half,[x,y,z],
        [cx+s*(p.span+dx)-x,null,-dz],
        [4.72,s*(right?PI/2:1.9),-.026],2.76,()=>{
          const a=p.x+half*.26*k,b=p.x+half*1.9*k;
          g.bar(ink,[a,.90,z],[b,.90,z],.25,.178);
          g.bar(0xf2a11d,[a,y,z],[b,y,z],.28,.192);
          for(let j=0;j<3;j++){
            const u=p.x+half*(1.55-.29*j)*k;
            g.bar(ink,[u+.061*half,y-.09,z],[u-.061*half,y+.09,z],.302,.105);
          }
        });
    }
    g.piece('blastAt',0,.91,[p.x,.99,z],[s*(p.span/2+.77),null,right?-2.96:-1.21],
      [2.38,-.71,2.43],2.24,()=>{
        g.bar(black,[p.x-.26*k,.99,z],[p.x+.26*k,.99,z],.314,.288);
        g.bar(cream,[p.x-.18*k,.99,z],[p.x+.18*k,.99,z],.343,.192);
      });
  }
}

// X/Z silhouette of the missing top course, relative to the station.
// Broad faults fork into finer cracks between the three old supply lines.
// One contour keeps every branch connected and the perimeter unbroken.
const breakLine=[
  [-3,-.48],[-2.25,-.63],[-2.1,-1.27],[-1.16,-1.12],[-.4,-1.51],[.39,-1.28],[1.4,-1.38],[1.94,-.85],[2.78,-.96],
  [2.53,-.31],[3.73,.23],[5.46,-.1],[4.35,.32],[4.87,.49],[6.33,.22],[6.11,.48],[9.76,.77],
  [7.32,.79],[5.88,.63],[5.93,.45],[4.78,.76],[3.4,.49],[3.73,1.11],[3.05,1.56],
  [4.46,2.65],[5.33,2.35],[5.96,2.84],[7.71,2.84],[8.92,2.23],[9.46,2.21],[10.95,1.6],
  [9.45,2.33],[8.98,2.36],[8.01,3.04],[8.64,3.45],[10.33,3.51],[10.21,3.74],[11.88,4.44],
  [10.03,3.8],[10.19,3.65],[8.42,3.65],[7.49,3.16],[5.86,3.14],[5.21,2.78],[4.35,3.14],[3.25,2.55],
  [2.68,2.74],[3.6,3.85],[3.39,4.34],[4.43,5.18],[4.55,5.84],[5.74,6.9],[6.69,6.75],
  [7.76,7.34],[8.53,7.18],[9.58,7.82],[8.51,7.29],[7.67,7.5],[6.52,6.99],[5.93,7.18],
  [6.87,8.02],[6.7,8.53],[7.14,9.23],[6.52,8.59],[6.63,8.1],[5.45,7.22],[4.22,6.04],
  [4.06,5.35],[2.8,4.55],[3,4.04],[2.07,3.57],[1.39,3.86],
  [1.8,4.82],[1.64,6.07],[2.57,7.6],[2.47,8.78],[3.42,9.97],[3.27,10.69],[3.99,11.52],
  [3.13,10.74],[3.23,10.01],[2.12,8.85],[2.24,7.72],[1.22,6.29],[1.28,5.15],[.56,4.46],
  [-.53,4.21],[-1.22,5.37],[-1.86,5.45],[-2.6,6.99],[-3.52,7.53],[-3.16,8.46],
  [-3.43,9.23],[-3.19,10.74],[-3.67,9.24],[-3.43,8.43],[-3.99,7.83],[-4.88,9.38],
  [-5.69,9.62],[-6.77,10.74],[-6.48,10.07],[-5.74,9.39],[-5.02,9.15],[-4.07,7.43],
  [-3.1,6.83],[-2.9,6.1],[-3.7,6.3],[-4.67,5.79],[-5.93,6.06],[-4.63,5.53],[-3.71,5.99],
  [-2.71,5.76],[-2.23,5.09],[-1.62,4.9],[-1.42,3.83],[-2.29,3.52],[-3.92,4.28],
  [-4.71,4.02],[-6.37,5.17],[-7.36,5.09],[-8.18,6.12],[-9.44,6.52],[-9.81,7.33],[-10.65,7.85],
  [-9.96,7.19],[-9.57,6.36],[-8.36,5.89],[-7.63,4.89],[-8.93,4.38],[-10.57,4.51],
  [-9,4.18],[-7.32,4.74],[-6.4,4.71],[-4.89,3.46],[-3.99,3.8],[-3.04,3.16],
  [-3.49,2.36],[-3.18,1.94],[-4.39,1.32],[-5.2,1.72],[-6.52,1.57],[-7.43,2.2],
  [-8.12,2.05],[-9.86,2.78],[-8.07,1.84],[-7.48,1.93],[-6.88,1.39],[-7.48,.84],
  [-8.8,.78],[-7.38,.65],[-6.44,1.19],[-5.32,1.34],[-4.42,.83],[-2.95,1.14],[-2.61,.52]
];

// Clip the triangulated solid to the original plate rectangles. All
// triangles on a given plate use one plane, including at the cut edges.
function clip(poly,axis,bound,sign){
  const out=[];
  // Snap contacts on a tile edge before clipping. Roundoff at a shared
  // corner otherwise creates slivers that collapse in the Float32 buffer.
  const distance=v=>Math.abs(v-bound)<1e-6?0:sign*(v-bound);
  let a=poly.at(-1);
  for(const b of poly){
    const u=distance(a[axis]),v=distance(b[axis]);
    if(u*v<0){
      const t=u/(u-v);
      out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
    if(v>=0)out.push(b);
    a=b;
  }
  return out;
}
function crackedDeck(g,tiles){
  const frame=[[-17,-3],[17,-3],[17,18],[-17,18]],points=frame.concat(breakLine);
  const vec=q=>new T.Vector2(...q);
  const triangles=T.ShapeUtils.triangulateShape(frame.map(vec),[breakLine.map(vec)]).map(ids=>ids.map(i=>points[i]));
  for(const [cx,cz,w,d] of tiles){
    const x0=cx-w/2,x1=cx+w/2,z0=cz-d/2,z1=cz+d/2;
    const r=hypot(cx,cz),heat=clamp((8.1-r)/5.25),n=noise(57*cx+cz);
    const color=new T.Color(0x64788f).multiplyScalar(1-heat*(.42+.25*n)).getHex();
    const y=(x,z)=>.027+heat*(.064*n-.039+.047*(cx-x)+.042*(z-cz)*(n-.5));
    const bounds=[[0,x0,1],[0,x1,-1],[1,z0,1],[1,z1,-1]];
    for(const tri of triangles){
      let poly=tri;
      for(const [axis,bound,sign] of bounds){
        poly=clip(poly,axis,bound,sign);
        if(poly.length<3)break;
      }
      if(poly.length<3)continue;
      const top=poly.map(([x,z])=>V(x,y(x,z),z));
      for(let i=2;i<top.length;i++)g.face(color,top[0],top[i-1],top[i]);
      for(let i=0;i<top.length;i++){
        const a=top[i],b=top[(i+1)%top.length];
        if(bounds.some(([k,h])=>Math.abs(poly[i][k]-h)+Math.abs(poly[(i+1)%poly.length][k]-h)<.00001))
          g.face(0x3c4a5a,a,b,V(b.x,-.122,b.z),V(a.x,-.122,a.z));
      }
    }
    // Torn side walls follow the same clipped line, independent of the
    // triangulation. The short raw bevel catches light above a dark core.
    for(let i=0;i<breakLine.length;i++){
      const a=breakLine[i],b=breakLine[(i+1)%breakLine.length],dx=b[0]-a[0],dz=b[1]-a[1];
      let l=0,h=1;
      for(const [k,t,s] of bounds){
        const v=s*(b[k]-a[k]),u=s*(t-a[k]);
        if(v>0)l=Math.max(l,u/v);
        else if(v<0)h=Math.min(h,u/v);
        else if(u>0)h=-1;
      }
      if((h-l)*(Math.abs(dx)+Math.abs(dz))<1e-6)continue;
      const at=(t,drop)=>{const x=a[0]+t*dx,z=a[1]+t*dz;return V(x,y(x,z)-drop,z)};
      const p=at(l,0),q=at(h,0);
      g.face(i%3?edge:steel,p,q,at(h,.028),at(l,.028));
      g.face(0x263345,at(l,.028),at(h,.028),V(q.x,-.123,q.z),V(p.x,-.123,p.z));
    }
  }
  // Shallow charred sub-deck on the retained steel. Never expose an
  // open drop beneath the player's flat collision plane.
  g.face(0x142231,V(-13,-.125,-1.66),V(13,-.125,-1.66),V(13,-.125,12),V(-13,-.125,12));
}

// The burst strips away the tiles over the plinth. Severed steel and
// fragments of the mounting ring sit inside the existing guard footprint.
function crater(g){
  const iron=0x785242;
  for(let j=0;j<7;j++){
    const x=(j-3)*.61,z=.68+.36*noise(j);
    for(const side of [-1,1]){
      const a=side<0?-.95:3.45,b=side<0?z-.39:z+.42;
      g.bar(iron,[x,-.051,a],[x,-.051,b],.069);
      g.bar(j%2?iron:steel,[x,-.051,b],[x-.12,.13+.34*noise(j+side),b-.22*side],.069);
    }
  }
  for(let i=0;i<6;i++){
    const z=i*.62-.27;
    for(const s of [-1,1]){
      const x=s*(.62+.66*noise(i*s));
      g.bar(steel,[2.57*s,-.089,z],[x,-.089,z],.076);
      g.bar(iron,[x,-.089,z],[x-.36*s,.17+.26*noise(i*3+s),z+.19],.076);
    }
  }
  const point=(angle,r,h)=>V(r*sin(angle),h,r*cos(angle));
  for(let i=0;i<16;i++){
    const a=(i-7.5)*PI/16,high=.24+.34*noise(i+4);
    if(i===2||i===8||i===9||i===13)continue;
    const p=point(a,2.25,0);
    g.piece('blastAt',.04*noise(i),.52+.27*noise(i+9),p.toArray(),[0,.045,0],
      [.36*cos(i*41),.12*sin(i),.28*sin(i*3)],.48*noise(i+18),()=>{
        const l=a-.097,r=a+.097;
        const arc=(u,v,y,color)=>g.face(color,point(l,u,y),point(l,v,y),point(r,v,y),point(r,u,y));
        const wall=(radius,min,max,color)=>g.face(color,point(l,radius,min),point(r,radius,min),
          point(r,radius,max),point(l,radius,max));
        wall(2.44,-.13,high,navy);wall(2.04,-.13,high,black);
        for(const t of [l,r])g.face(steel,point(t,2.04,-.13),point(t,2.44,-.13),point(t,2.44,high),point(t,2.04,high));
        arc(2.04,2.44,high,i%4?steel:brass);
        wall(2.455,high-.09,high-.02,i%3?steel:brass);
        g.band(ink,point(a,2.24,high).toArray(),point(a,2.24,high+.084).toArray(),.084,0,0,tau,6);
      });
  }
  // Angular pieces of the missing upper course kick up, turn and reseat
  // around the socket. The highest broken edges face the empty plinth.
  for(let i=0;i<32;i++){
    const a=(i+.44*noise(i))*tau/32,t=sin(a),u=cos(a),large=i%3!==1;
    const radius=large?1.89:1.33,x=t*radius,z=1.01+u*radius*.77;
    const w=(large?.51:.21)*(.65+.45*noise(i)),d=w*(1.1+.65*noise(i+72));
    const thick=large?.173:.086;
    const dist=large?1.12+.61*noise(i+2):2.61+1.02*noise(i+81);
    if(u>.9&&Math.abs(t)<.12)continue; // clear the central supply
    const offset=[t*dist,null,Math.max(-.56-z,u*dist)];
    const tilt=z+offset[2]>3.1?.084:.33;
    const lift=large?.81+noise(i):1.39+noise(i*2);
    g.piece('blastAt',.035*noise(i),.67+.41*noise(i-13),[x,0,z],offset,
      [large?tilt*u:3.14+.14*t,.66*t,large?-tilt*t:.13*u],lift,()=>{
        const face=large?[0x657489,0x526072,0x445366][i%3]:0x8593a0;
        const pts=[[-.9,-.76],[.55,-1],[.98,-.26],[.24,1.14],[-.68,.58]];
        const ring=pts.map(([l,h])=>V(x+w*(l*u+h*t),.027,z+d*(h*u-l*t)));
        for(let j=0;j<ring.length;j++){
          const p=ring[j],q=ring[(j+1)%ring.length];
          const bottom=v=>V(v.x,-thick,v.z);
          g.face(j%2?0x384354:0x293242,p,q,bottom(q),bottom(p));
          if(j>=2){
            g.face(face,ring[0],ring[j-1],ring[j]);
            g.face(0x354151,bottom(ring[0]),bottom(ring[j-1]),bottom(ring[j]));
          }
        }
      });
  }
}

// Remove only paint spans actually crossed by a fault. The untouched
// outer arc and remaining pieces of the inner arc still mark the deck.
function brokenArc(mesh){
  const whole=mesh.geometry;
  const {innerRadius,outerRadius,thetaSegments,thetaStart,thetaLength}=whole.parameters;
  const R=(innerRadius+outerRadius)/2,cuts=new Set();
  for(let i=0;i<breakLine.length;i++){
    const [x,z]=breakLine[i],[u,v]=breakLine[(i+1)%breakLine.length];
    const d=hypot(x,z),l=hypot(u,v);
    if((d-R)*(l-R)>=0)continue;
    const t=(R-d)/(l-d),angle=Math.atan2(-z-(v-z)*t,x+(u-x)*t);
    cuts.add(Math.floor((angle+tau-thetaStart)*thetaSegments/thetaLength));
  }
  if(!cuts.size)return;
  const damaged=whole.clone();
  damaged.setIndex(Array.from(whole.index.array).filter((_,i)=>!cuts.has(Math.floor(i/6))));
  return burst=>{mesh.geometry=burst?damaged:whole};
}

function sequence(w,prepareAt,build,show,animate){
  let prepared=false,previous=-1;
  return ()=>{
    const c=w.cinematic,burst=w.rooftop.ruptured();
    // Prepare once during the close-up, without submitting any wreckage.
    if(!prepared&&(burst||c.active&&c.t>=prepareAt)){
      build();prepared=true;
    }
    const clock=!burst?-1:c.done?Infinity:c.burstClock;
    if(clock===previous)return;
    previous=clock;show(burst);
    if(burst)for(const pose of animate)pose(w,clock);
  };
}

export function summitArenaDamage(root,room,d,surface,inlays){
  const fence=vaultFence(root,d),w=d.summitAscent,B=d.summitLayout.boss;
  const tiles=surface.children.map(({position:p,scale:s})=>[p.x-B.x,p.z-B.z,s.x,s.z]);
  bake(surface).name='Summit arena tiles';
  if(!w)return ()=>{};
  const damage=group(room,0,B.y,0),floor=group(damage,B.x,0,B.z);
  damage.name='Summit • fractured arena';damage.visible=false;
  const animate=[],arcs=[];
  function build(){
    const plates=new Fragments(),socket=new Fragments(),shoes=new Fragments();
    crackedDeck(plates,tiles);plates.finish(floor,'Split upper course');
    crater(socket);entryShoes(shoes,w);
    animate.push(socket.finish(floor,'Spalled plinth and rebar'),shoes.finish(damage,'Torn entry shoes'));
    for(const m of inlays){
      const swap=brokenArc(m);
      if(swap)arcs.push(swap);
    }
    fence.build(animate);
  }
  return sequence(w,w.finaleStaging.faceCut,build,burst=>{
    damage.visible=burst;surface.visible=!burst;
    for(const swap of arcs)swap(burst);
    fence.show(burst);
  },animate);
}
