// Filter Works guard bay. Dimensions in the live room frame, measured on
// WorksBreach. The leaf seats over the full reveal at both edges. Only the
// cheeks lift during the locked breach. The six-unit footway never moves.
import * as T from './vendor/three.module.min.js';
import {finishShader} from './park-finishes.js?v=0.1731.0-dev';
import {coat,face,fitter} from './works-entry-interior.js?v=0.1731.0-dev&entry=1';

const gap=coat(0x0e2030,0,.8),plinth=coat(0x1b3346,.1,.55),frame=coat(0x24566a,.05,.42),rim=coat(0x2b8494,0,.36),
  upper=coat(0x67848f,.08,.46),upperRim=coat(0x8ca6b0,.1,.4),
  steel=coat(0xb5c7d1,.82,.36),bright=coat(0xdfe8e8,.9,.27),iron=coat(0x4d6475,.6,.48);

const V=(x,y,z)=>new T.Vector3(x,y,z),UP=V(0,1,0),ALONG=V(0,0,1);

const WEST=73.5,EAST=74.5,MID=-11,HALF=3,DECK=20,TOP=31,S=25.383497,H=S+1.68;
const throat=4.5,post=throat+.06,shoe=20.48;
const aqua=coat(0x15818c,.04,.36),enamel=coat(0xacc9ce,.09,.36);
const flat=(a,b)=>T.MathUtils.smoothstep(a,0,b);

export function breachPortal(parent,finish){
  const metal=new T.MeshStandardMaterial({vertexColors:true});
  metal.name='Works breach enamel and steel';
  metal.onBeforeCompile=finishShader;metal.customProgramCacheKey=()=>'park-mr-1';
  finish?.visor?.(metal);metal.envMapIntensity=.9;
  const root=new T.Group();root.name='Guard lift';parent.add(root);
  const batch=(builder,name)=>builder.build(root,name,{steel:metal});
  const k=fitter([{at:V(77.2,27.6,-13),power:2.2},{at:V(77.2,27.6,-9),power:2.2},
    {at:V(77.4,22.6,MID),power:1.5},{at:V(71,26.4,MID),power:2.2}]);
  const front=face(V(EAST,0,MID),ALONG,V(1,0,0)),back=face(V(WEST,0,MID),ALONG,V(-1,0,0));
  function cap(builder,f,u,y,d,r){
    builder.turned(f(u,y,d),f.dir(0,0,1),[[r*1.28,-.006,iron],[r*1.28,.01,steel],
      [r,.01,iron],[r*.85,r*.48,bright],[0,r*.56,steel]],12,true);
  }

  // The two cheeks pass through the hollow ends of the headstock.
  for(const f of [front,back]){
    k.rail(f,-4.92,4.92,[[S,-.012],[S,.19,iron],[S+.06,.28,bright],[S+.17,.28,steel],
      [S+.23,.21,steel],[H-.23,.21,frame],[H-.17,.28,steel],[H-.06,.28,bright],
      [H,.19,steel],[H,-.012,iron],[S,-.012,iron]],false,10);
    k.plate(f,-4.46,4.46,S+.32,H-.32,.24,[[0,.20],[0,.236,rim],[.05,.275,upperRim]],[upper,10,2]);
    k.plate(f,-3.7,3.7,S+.64,H-.64,.2,[[0,.27],[0,.302,iron],[.05,.326,steel]],[plinth,9,1]);
    k.plate(f,-3.48,3.48,S+.774,H-.774,.066,[[0,.32],[0,.358,rim]],[aqua,9,1]);
    for(const s of [-1,1]){
      for(const y of [S+.41,H-.41])cap(k,f,s*4.69,y,.21,.103);
      // Outer post and fixed shoe. The steel arris marks the collision edge.
      const c=s*4.72;
      k.plate(f,c-.22,c+.22,DECK,TOP,.075,[[0,-.012],[0,.11,frame],[.043,.16,rim]],[frame,1,14]);
      k.rail(f,Math.min(3*s,4.95*s),Math.max(3*s,4.95*s),
        [[DECK,-.5],[DECK,.20,iron],[shoe-.09,.2,plinth],[shoe,.12,steel],[shoe,-.5,iron],[DECK,-.5,iron]],false,3);
      for(const u of [3.22,4.71])cap(k,f,s*u,20.21,.2,.065);
    }
    // Recessed transom skins and a rolled head flashing.
    k.plate(f,-throat,throat,H-.04,TOP,.004,[[0,-.015],[0,-.009,gap]],[gap,9,3]);
    for(let j=-1;j<=1;j++){
      const c=j*2.97;
      k.plate(f,c-1.46,c+1.46,H+.06,TOP-.12,.16,[[0,-.01],[0,.01,iron],[.047,.055,upperRim]],[upper,4,4]);
      for(const a of [-1,1])cap(k,f,c+1.28*a,TOP-.32,.055,.052);
    }
    k.rail(f,-4.97,4.97,[[TOP-.15,-.05],[TOP-.15,.17,frame],[TOP-.07,.25,steel],
      [TOP,.2,bright],[TOP,-.5,iron],[TOP-.15,-.05,iron]],false,8);
  }
  // Closed central soffit between the two lift slots.
  k.rail(front,-HALF,HALF,[[S,-1],[S,0,iron],[S+.10,0,frame],[S+.10,-1,frame],[S,-1,frame]],false,6);

  // Lifting shaft over the header, catwalk side: barrel, two hubs and closed bearings.
  const y=H+.62,axis=o=>front(o,y,.41);
  const shaft=[[.15,-3.1,steel]];for(let j=1;j<=10;j++)shaft.push([.15,-3.1+.62*j,steel]);
  k.turned(axis(0),ALONG,shaft,22);
  for(const u of [-1.55,1.55])
    k.turned(axis(u),ALONG,[[.15,-.2,iron],[.2,-.2,iron],[.22,-.18,steel],[.22,-.06,steel],[.29,-.06,iron],[.31,-.04,bright],[.31,.04,bright],[.29,.06,steel],[.22,.06,iron],[.22,.18,steel],[.2,.2,steel],[.15,.2,iron]],24);
  for(const s of [-1,1]){
    const c=s*3.35;
    k.plate(front,c-.3,c+.3,y-.42,y+.42,.14,[[0,.04],[0,.26,iron],[.03,.29,steel]],[frame,1,1]);
    k.turned(axis(c),V(0,0,s),[[0,-.27,iron],[.24,-.27,iron],[.29,-.23,rim],[.29,.12,rim]],24);
    k.turned(axis(c),V(0,0,s),[[.29,.12,bright],[.27,.19,bright],[.2,.25,bright],[.1,.285,bright],[0,.295,bright]],24,true);
  }

  batch(k,'Breach headstock');
  // Both guides share one mesh. In the raised position they fit entirely
  // inside the transom, leaving the original steel shoes on the deck.
  const j=fitter([{at:V(77,24,-7),power:1.9},{at:V(71,23,-7),power:1.4}]);
  for(const f of [front,back]){
    j.rail(f,HALF,throat,[[shoe,-.5],[shoe,-.16,iron],[shoe+.055,-.105,steel],
      [S+.02,-.105,frame],[S+.02,-.5,iron],[shoe,-.5,iron]],false,3);
    j.plate(f,3.13,4.37,shoe+.11,S-.08,.16,[[0,-.11],[0,-.099,rim],[.05,-.094,aqua]],[frame,2,6]);
    // Polished guide with two captive ferrules, recessed behind the wall face.
    const o=f(3.75,0,-.203);
    j.turned(o,UP,[[.14,shoe+.33,bright],[.14,S-.29,bright]],16);
    for(const y of [shoe+.33,S-.29])
      j.turned(o,UP,[[0,y-.115,iron],[.15,y-.115,iron],[.168,y-.09,steel],[.168,y+.09,steel],[.15,y+.115,bright],[0,y+.115,iron]],16);
  }
  const guides=batch(j,'Breach guide');
  const opposite=guides.clone();opposite.name='Opposite guide';
  opposite.position.set(148,0,2*MID);opposite.rotation.y=Math.PI;root.add(opposite);

  // A welded leaf with an unbroken back pan and a rolled edge. The pan
  // covers the old 0.175 edge recess on each side up to the steel guides.
  const l=fitter([{at:V(77,24,MID),power:2},{at:V(71,23,MID),power:1.5}]);
  l.rail(front,-HALF,HALF,[[DECK,-.705],[DECK,-.03,iron],[S,-.03,plinth],[S,-.705,iron],[DECK,-.705,frame]],false,8);
  const pitch=(S-DECK)/4;
  for(const f of [front,back]){
    const d=f===front?-.03:-.295;
    for(const s of [-1,1]){
      const c=s*1.5;
      l.plate(f,c-1.45,c+1.45,20.05,S-.05,.22,[[0,d-.004],[0,d+.036,steel],[.055,d+.09,rim]],[aqua,4,8]);
      l.plate(f,c-1.23,c+1.23,20.31,S-.31,.31,[[0,d+.08],[0,d+.128,iron],[.07,d+.168,steel]],[frame,4,8]);
      const u=s*1.29;
      l.plate(f,u-.235,u+.235,20.43,S-.43,.235,[[0,d+.16],[0,d+.19,iron],[.057,d+.23,rim]],[aqua,1,6]);
      for(const y of [20.24,S-.24])cap(l,f,c+s*1.23,y,d+.09,.073);
    }
    // The flush circular dog is centred on the meeting seam.
    const o=f(0,(DECK+S)/2,d+.16),axis=f.dir(0,0,1);
    l.turned(o,axis,[[.84,-.17,iron],[.84,.012,iron],[.79,.07,steel],[.71,.07,bright],
      [.67,.03,iron],[0,.03,plinth]],36);
    l.turned(o,axis,[[.49,.025,frame],[.49,.12,frame],[.42,.18,steel],[0,.18,aqua]],32);
    cap(l,f,0,(DECK+S)/2,d+.34,.17);
    for(let i=0;i<6;i++){
      const t=i*Math.PI/3;
      cap(l,f,.585*Math.cos(t),(S+DECK)/2+.585*Math.sin(t),d+.19,.045);
    }
  }
  // Continue the pan inside the lift channels. The guides uncover this
  // steel during preload, so the first crack spans the same blank already
  // visible between the posts. Both ends are buried in the existing pan
  // and posts, with no coincident caps.
  for(const side of [-1,1]){
    const a=side*HALF,b=side*post;
    l.rail(front,Math.min(a,b),Math.max(a,b),[
      [shoe,-.705],[shoe,-.335,iron],[S,-.335,frame],[S,-.705,iron],[shoe,-.705,frame]
    ],false,2,false);
  }
  const leaf=batch(l,'Guard leaf');

  // Eight captive steel dogs break free of the pan at impact.
  // Each moves on the original burst clock, then skids flat on the deck.
  const r=fitter([]);
  r.turned(V(0,0,0),V(1,0,0),[[0,-.12,iron],[.186,-.12,iron],[.22,-.084,steel],
    [.22,.02,iron],[.19,.056,bright],[.135,.056,steel],[.135,.086,plinth],
    [.105,.12,steel],[0,.12,enamel]],16);
  const dogs=new T.InstancedMesh(r.build(new T.Group(),'Dog',{steel:metal}).children[0].geometry,metal,8);
  dogs.name='Breach dogs';dogs.receiveShadow=true;root.add(dogs);
  const pose=new T.Object3D();
  const tear=tornGuard(root,metal,leaf);
  let previous=-1,wasOpen;
  function update(open,age){
    const t=open?Math.min(age??3.2,3.2):0;
    if(t===previous&&wasOpen===open)return;
    previous=t;wasOpen=open;
    tear(open,t);
    const lift=1-Math.pow(1-Math.min(1,t/.085),2);
    // The blast wedges both guides inside the transom until a closed reset.
    const rise=(S-shoe+.05)*lift;
    guides.position.y=opposite.position.y=rise;
    dogs.visible=t<3.2;
    if(!dogs.visible)return;
    const scale=1-flat(t-2.4,.8);
    for(let i=0;i<8;i++){
      const s=i%2?1:-1,row=i>>1,y=DECK+pitch*(row+.5);
      const fall=Math.max(0,t-.07),air=Math.sqrt((y-DECK-.125)/10);
      const f=Math.min(1,fall/air),turn=flat(f,1),slide=1-Math.exp(-4*Math.max(0,fall-air));
      // Fan the rail-side fasteners out once past the breaking cabinet.
      const travel=Math.min(t,air+.07)+.22*slide;
      pose.position.set(74.812+(21+row*.65)*travel,DECK+.125+(y-DECK-.125)*(1-f*f),
        MID+s*(1.29+1.52*travel+(s>0 ? .27*flat(t-.075,.105) : 0)));
      pose.rotation.set(0,s*(.12+row*.085)*turn,-Math.PI*.5*turn,'YXZ');
      pose.scale.setScalar(scale);pose.updateMatrix();dogs.setMatrixAt(i,pose.matrix);
    }
    dogs.instanceMatrix.needsUpdate=true;dogs.computeBoundingSphere();
  }
  update(false,null);
  return update;
}

// Fracture the pressing in leaf coordinates. Each cut runs all the way
// from a captive edge to the split, including the metal over the lift slots.
function tornGuard(root,metal,leaf){
  const pan=leaf.children[0].geometry.attributes.position;
  const rest=pan.array.slice();
  let bent=false;
  const pos=[],rgb=[],mr=[],ix=[],sections=[];
  const sin=Math.sin,cos=Math.cos,abs=Math.abs;
  const vertex=c=>{
    rgb.push(c.c.r,c.c.g,c.c.b);mr.push(c.m,c.r);
    return pos.push(0,0,0)/3-1;
  };
  function quad(a,b,c,d,flip){
    if(flip)ix.push(a,c,b,a,d,c);
    else ix.push(a,b,c,a,c,d);
  }
  function shell(cols,rows,s,sample,chip=false){
    const points=[],edges=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const p=sample(i/cols,j/rows);
      p.front=vertex(p.paint);p.back=vertex(p.lining||iron);
      points.push(p);
      if(!i||!j)continue;
      const d=points.length-1,c=d-1,b=d-cols-1,a=b-1;
      for(const side of ['front','back'])
        quad(points[a][side],points[b][side],points[d][side],points[c][side],(s<0)===(side==='front'));
      // Split the normals at the shear. Freshly exposed steel on the lip.
      function edge(u,v){
        const k=vertex(bright);vertex(chip?steel:bright);
        vertex(chip?iron:upperRim);vertex(chip?steel:upperRim);
        quad(k,k+1,k+2,k+3,s>0);edges.push({k,u:points[u],v:points[v]});
      }
      if(j===1)edge(a,b);
      if(i===cols)edge(b,d);
      if(j===rows)edge(d,c);
      if(i===1)edge(c,a);
    }
    return {points,edges,cols};
  }
  const wave=(x,k)=>.54*sin(13*x+k)+.31*sin(31*x-2*k)+.15*sin(73*x+k);
  const mix=(a,b,t)=>a+(b-a)*t;
  // The same crushed profile on either side of the fracture frame.
  function pressure(u,h){
    return .13*u+.41*Math.exp(-((u-.21)**2*36+(h-3.08)**2*2));
  }
  const crown=S-DECK+.055;
  // The upper rip is shared by the heads of the side panels and the
  // hanging fragments. Stations are [across, fall, final tip angle].
  // Short, tightly rolled metal over the dome, long skew tears at the ears.
  const cuts=[
    [[-post,.94,1.97],[-4.25,1.12,2.43],[-3.61,1.01,2.28],[-3.23,1.17,1.86],[-3.15,.96,2.04]],
    [[-3.15,.96,1.37],[-2.84,.91,1.62],[-2.66,1.28,1.41],[-2.6,1.27,1.32],[-2.23,1.36,1.12],
      [-2.16,1.12,1.23],[-1.87,.97,1.47],[-1.64,.72,1.66]],
    [[-1.64,.72,2.32],[-1.47,.85,2.45],[-1.24,.66,2.3],[-.9,.59,2.75],[-.71,.41,2.58],[-.32,.48,2.33]],
    [[-.32,.48,2.72],[.14,.66,2.84],[.25,.47,2.47],[.72,.58,2.48],[1.19,.42,2.63],[1.33,.54,2.32]],
    [[1.33,.54,2.64],[1.66,.66,2.42],[1.96,.71,1.97],[2.32,1.21,1.52],[2.41,1.14,1.46],
      [2.51,1.42,1.4],[2.86,1.05,1.52],[3.12,.87,1.76]],
    [[3.12,.87,2.46],[3.36,1.04,2.21],[3.79,1.15,2.29],[3.9,.96,2.17],[4.25,1.13,1.94],[post,1.06,2.13]]
  ];
  const seam=cuts.flat();
  function cutAt(line,z){
    let i=1;
    while(i<line.length-1&&line[i][0]<z)i++;
    const [a,h,angle]=line[i-1],[b,k,end]=line[i];
    const f=(z-a)/(b-a);
    return [mix(h,k,f),mix(angle,end,f)];
  }
  // Paint samples stay in the flat pattern. Carry the pressed ribs,
  // the steel land around the lock and the dark reverse around each roll.
  function pressing(z,h){
    const margin=Math.min(3-abs(z),abs(z),h,S-DECK-h);
    const rib=abs(abs(z)-1.29),r=Math.hypot(z,h-2.69);
    let paint=frame,lining=frame,depth=0;
    if(abs(z)<=3&&margin<.35){paint=margin<.06?plinth:margin>.25?steel:aqua;lining=rim}
    if(rib<.23&&h>.43&&h<4.95){paint=rib>.165?steel:aqua;lining=rib>.165?iron:rim;depth=.05}
    if(r<.84){paint=r>.68||r<.15||abs(r-.45)<.06?steel:r<.45?aqua:plinth;lining=r>.66?iron:plinth;depth=.085}
    return {paint,lining,depth};
  }
  // Tank side, then rail. Height, straight shoulder, fold radius,
  // starting and terminal angles, twist across the course, and lip lift.
  // The rail-side curls turn early to clear the first hinged screen.
  const courses=[
    [1.09,.95,.45,.20,3.01,.12,.14],
    [2.21,.57,.40,.20,3.26,-.13,-.17],
    [3.35,.24,.35,.83,3.44,.12,-.08],
    [0,.30,.33,.73,3.09,-.15,.23],
    [1.40,.025,.21,1.80,3.38,-.12,-.12],
    [2.21,.021,.19,1.68,3.05,.13,.11],
    [3.46,.026,.19,1.70,3.76,-.14,-.17],
    [0,.038,.20,1.83,3.53,.15,.22]
  ];
  for(const [key,[top,shoulder,radius,start,turn,twist,lift]] of courses.entries()){
    const s=key<4?-1:1,first=key%4===0,last=key%4===3;
    const bottom=first?0:courses[key-1][0];
    const span=shoulder+radius*(turn-start);
    const shape=shell(36,16,s,(u,v)=>{
      const across=s*post*(1-u);
      const split=(y,k)=>y+u*(.16*sin(4*u+k*3)+.075*wave(u,k));
      const lo=first? .53*(1-flat(u-.35,.08)):split(bottom,key-1);
      const hi=last?mix(4.1,crown-cutAt(seam,across)[0],flat(u,.15)):split(top,key);
      const h=mix(lo+.017,hi-(last? .11+.16*flat(3.2-abs(across),.5):.017),v);
      const crack=.105*sin(5*h)+.06*wave(h*.62,3);
      const z=across+u**4*(crack+s*.032);
      const d=u*span,straight=Math.min(d,shoulder),curved=d-straight;
      const fold=mix((first?.54:bottom)+.02,(last?3.98:top)-.02,v);
      const pinch=s>0&&!last?u*u*(.5-v)*.40:0;
      const rollLift=u**5*(lift+(2*v-1)*twist*.45)+pinch;
      const rise=mix(h,fold,flat(u,.15))+u*(.5-v)*.12;
      const dent=pressure(Math.max(0,1-abs(z)/3),h)*flat(u,.35);
      return {u,h,z,rise,rollLift,straight,curved,dent,...pressing(z,h)};
    });
    sections.push({...shape,s,start,radius,span,kick:key===4? .145:key===5? .32:.57});
  }
  for(const [key,line] of cuts.entries()){
    const shape=shell(14,24,-1,(u,v)=>{
      // Share the exact hinge line under the flashing. The cuts open
      // quadratically away from it as the broken corners twist apart.
      const z=mix(line[0][0],line.at(-1)[0],v)+.002*(1-2*v)*u*u;
      const [length,end]=cutAt(line,z);
      const h=crown-u*length;
      const start=.27+.13*sin(key*4+v*3),angle=mix(start,end,u);
      const r=length/(end-start);
      const x=r*(cos(start)-cos(angle)),pull=r*(sin(angle)-sin(start));
      const rise=z+u*u*(.138*(.5-v)+.06*sin(key*5));
      return {u,h,z,x,pull,rise,dent:0,...pressing(z,h)};
    });
    sections.push({...shape,head:true,kick:.27});
  }

  // Small pieces of the sheared centre seam. Each has a dished face,
  // two broken edges and its own ballistic arc and frictional slide.
  const flakes=[];
  for(let n=0;n<6;n++){
    const s=n%2?1:-1,i=n>>1;
    const shape=shell(6,4,-1,(u,v)=>{
      const a=(u-.5)*(.33+.07*i+.07*sin(n))+.08*wave(v,n);
      const b=(v-.5)*(.29+.07*sin(n)+.055*wave(u,n));
      return {a,b,paint:i===1?aqua:steel};
    },true);
    flakes.push({...shape,s,i,n});
  }

  const g=new T.BufferGeometry();
  const xyz=new T.Float32BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',xyz);g.setIndex(ix);
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('parkMR',new T.Uint8BufferAttribute(mr,2,true));
  const mesh=new T.Mesh(g,metal);mesh.name='Ruptured guard';
  mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
  const weld=part=>{
    for(const {k,u,v} of part.edges){
      xyz.copyAt(k,xyz,u.front);xyz.copyAt(k+1,xyz,v.front);
      xyz.copyAt(k+2,xyz,v.back);xyz.copyAt(k+3,xyz,u.back);
    }
  };
  function peel(part,t){
    const {head,s,cols,points,start,radius,span}=part;
    // One release clock for the entire leaf. Separate the torn courses
    // before their corners sweep past the hanging points.
    const roll=flat(t-.036,head? .082:.089);
    const snap=sin(Math.PI*roll);
    const spring=.065*sin(38*(t-.15))*flat(t-.15,.045)*(1-flat(t-.15,.18));
    const kick=part.kick*snap+spring,load=(1-flat(t-.04,.042))*.78;
    const split=head?roll:flat(t-.036,.026);
    const pitch=roll**5;
    for(let i=0;i<points.length;i++){
      const p=points[i],{u,x,pull,rise,z,h,depth,rollLift}=p;
      const along=head?z:h,run=head?crown-h:post-s*z;
      let X,R,angle;
      const A=mix(along,rise,split);
      if(head){
        X=74.615+roll*x+u*kick+p.dent*load;
        R=mix(run,pull,roll);
        const col=i%(cols+1),l=col?points[i-1]:p,r=col<cols?points[i+1]:p;
        const dx=roll*(r.x-l.x)+kick*(r.u-l.u)+(r.dent-l.dent)*load;
        const dr=mix(l.h-r.h,r.pull-l.pull,roll);
        angle=col?Math.atan2(dx,dr):.24*roll+kick;
      }else{
        // Open the bend by turning its tangent progressively. Scaling the
        // arc with the sheet span keeps a continuous radius through the peel.
        const {straight,curved}=p;
        const scale=mix(post/span,1,roll),a=start*roll;
        const r=radius*scale/roll;
        angle=a+curved*roll/radius;
        X=74.615+u*kick+p.dent*load+straight*scale*sin(a)+r*(cos(a)-cos(angle));
        R=straight*scale*cos(a)+r*(sin(angle)-sin(a))+(run-u*post)*(1-roll);
        angle=Math.atan2(span*scale*sin(angle)+kick,span*scale*cos(angle));
      }
      const nx=cos(angle),nr=sin(angle);
      for(let front=1;front>=0;front--){
        const d=front? .064+depth:-.083;
        const reach=R-d*nr;
        const y=head?crown-reach:A+pitch*rollLift;
        // A shared shear in room coordinates keeps adjacent upper roots sealed.
        xyz.setXYZ(front?p.front:p.back,X+d*nx,DECK+y,MID+(head?A+.065*reach:s*(post-reach)));
      }
    }
    weld(part);
  }
  function toss(part,t){
    const {s,i,n}=part,h=2.48+i*.68+.14*sin(n*4),vy=2.4+i*.5+.45*sin(n*2);
    const time=Math.max(0,t-.046-.006*i-.008*(s>0)),air=(vy+Math.sqrt(vy*vy+46*(h-.068)))/23;
    const f=Math.min(time,air),rest=time-f,turn=flat(f,air);
    // Lead the crushed seam clear of the pan, rejoin the original skid.
    const x=74.81+.76*(1-flat(time,.24))+(23+i*1.4)*(f+.11*(1-Math.exp(-8*rest)));
    const origin=.22+.27*(1+sin(n*4));
    const z=origin+(2.55-origin)*flat(time,.31+.045*cos(n*4))+(.45+i*.29)*flat(time-.39,.26);
    const pitch=(Math.PI*2.5+i*Math.PI*2)*turn**(.56+.16*n)+.48*cos(2*n)*(1-turn);
    const yaw=s*(.7+n*.5)*turn+.38*sin(n*3+1)*(1-turn);
    for(const p of part.points)for(let front=1;front>=0;front--){
      const d=(front ? .035 :-.035)+p.a*p.a*.24,b=p.b*cos(pitch)-d*sin(pitch);
      const a=d*cos(pitch)+p.b*sin(pitch);
      xyz.setXYZ(front?p.front:p.back,x+a*cos(yaw)+p.a*sin(yaw),
        DECK+Math.max(.068,h+vy*f-11.5*f*f)+b,MID+s*z+p.a*cos(yaw)-a*sin(yaw));
    }
    weld(part);
  }
  let last;
  return (open,time)=>{
    // Keep the real lock, bolts and pressed profiles through preload.
    // Use absolute time, including a first frame already past rupture.
    mesh.visible=open&&time>=.04;
    leaf.visible=!mesh.visible;
    if(leaf.visible&&(open||bent)){
      const load=flat(time,.049);
      for(let i=0;i<pan.count;i++){
        const u=Math.max(0,1-abs(rest[3*i+2]-MID)/HALF),h=rest[3*i+1]-DECK;
        // Crush the hidden box section against the face as the hooks arrive.
        const x=rest[3*i],crush=open ? .58 *Math.max(0,74.47-x):0;
        pan.setX(i,x+crush+load*pressure(u,h));
      }
      pan.needsUpdate=true;
      bent=open;
    }
    if(!mesh.visible)return;
    const t=Math.min(time,1.8);
    if(last===t)return;
    if(!(last>=.33&&t>=.33))for(const part of sections)peel(part,Math.min(t,.33));
    last=t;
    for(const part of flakes)toss(part,t);
    xyz.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
  };
}
