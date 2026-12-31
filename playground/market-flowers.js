import * as T from './vendor/three.module.min.js';

const {sin,cos,PI}=Math;
const green=[0x167654,0x219350,0x59ae38,0x8fc93c,0x349047];
const v=(x,y,z)=>new T.Vector3(x,y,z);

// X along the fascia, Z out towards the plaza. Build in the frame of
// each wall panel so the runners follow the curve of the timber screen.
export function marketFlowers(){
  const positions=[],colors=[],indices=[],ink=new T.Color();
  let ox=0,oz=0,c=0,s=-1;
  function point(p,tint,gain=1){
    positions.push(ox-s*p.x-c*p.z,p.y,oz+c*p.x-s*p.z);
    ink.setHex(tint);
    colors.push(ink.r*gain,ink.g*gain,ink.b*gain);
    return colors.length/3-1;
  }
  function stitch(a,b,lanes=3){
    for(let i=1;i<lanes;i++,a++,b++)indices.push(a,a+1,b,b,a+1,b+1);
  }

  // Broad, swept blades. The centre rises clear of both rolled margins,
  // then hooks down towards the tip. The hanging leaves have high ears.
  function blade(root,run,width,arch,phase,tint,form='leaf',spill=false,tip=null){
    const across=v(run.y,-run.x,0).normalize();
    if(form==='rear')across.negate();
    const normal=across.clone().cross(run).normalize();
    const skew=sin(phase),offset=width*.57*skew;
    const start=point(root,tint,.25);
    const ivy=form==='ivy',rib=form==='rib';
    const lanes=rib?[-1,-.08,0,.08,1]:[-1,0,1];
    let last;
    for(const t of ivy?[.22,.61]:[.25,.51,.76]){
      const bow=4*t*(1-t),w=width*(ivy?(t<.4?1:.74):bow*(1.18-.52*t));
      const centre=root.clone().addScaledVector(run,t).addScaledVector(normal,arch*bow)
        .addScaledVector(across,offset*t*t);
      if(spill)centre.y+=.295*bow*(1-t);
      const row=positions.length/3;
      for(const j of lanes){
        const edge=Math.abs(j)===1;
        const roll=edge ? -.42 : j ? .055 : .093;
        const p=centre.clone().addScaledVector(across,j*w*(1+.12*j*skew))
          .addScaledVector(normal,w*(roll+.34*j*cos(phase+3*t)));
        if(tip&&t===.76)p.add(tip.shoulder);
        if(ivy&&edge&&t<.4)p.addScaledVector(run,-.21);
        const tintGain=edge ? .72+.14*j : j ? 1.13 : rib ? 2.16 : 1.45;
        point(p,tint,(.42+.79*t)*tintGain);
      }
      if(last===undefined){
        for(let i=1;i<lanes.length;i++)indices.push(start,row+i,row+i-1);
      }else stitch(last,row,lanes.length);
      last=row;
    }
    const apex=root.clone().add(run).addScaledVector(across,offset);
    if(tip)apex.add(tip.end);
    const end=point(apex,tint,1.26);
    for(let i=1;i<lanes.length;i++)indices.push(last+i-1,last+i,end);
  }

  // Tapered stalks run all the way from the timber to the throats
  // and connect successive leaf axils, including the long loose tails.
  function stalk(from,to,r){
    const run=to.clone().sub(from).normalize();
    const u=v(1,0,0).cross(run).normalize(),w=run.clone().cross(u);
    const first=positions.length/3;
    for(let j=0;j<3;j++){
      const a=j*2*PI/3,d=u.clone().multiplyScalar(r*cos(a)).addScaledVector(w,r*sin(a));
      point(from.clone().add(d),0x215d36);
      point(to.clone().addScaledVector(d,.72),0x63a637);
    }
    for(let i=0;i<3;i++){
      const a=first+i*2,b=first+((i+1)%3)*2;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
  }

  // Five overlapping spoon petals twist around a recessed warm throat.
  // Curl the leading lip into the light and let the trailing lip tuck
  // behind the next petal. Smaller screen blooms share a shorter profile.
  function flower(x,y,z,r,phase,gold,small=false){
    const centre=v(x,y,z),axis=v(.32*sin(phase*3),.04+.21*cos(phase*5),1).normalize();
    const right=v(axis.z,0,-axis.x).normalize(),up=axis.clone().cross(right);
    const throat=gold?0xee6414:0xb92232,body=gold?0xffbd1c:0xff4733,lip=gold?0xffeb85:0xff9b70;
    stalk(small?v(x,7.6,.12):v(x,7.83,.96),centre,.041);
    const heart=point(centre,throat),ring=[];
    for(let k=0;k<5;k++){
      const a=phase+2*PI*k/5;
      const along=right.clone().multiplyScalar(cos(a)).addScaledVector(up,sin(a));
      const side=along.clone().cross(axis);
      const size=r*(1+.05*sin(6*phase+2*k));
      const at=(u,h,d)=>centre.clone().addScaledVector(side,u*size)
        .addScaledVector(along,h*size).addScaledVector(axis,d*size);
      let last;
      function row(h,w,turn,depth,lift,paint){
        const i=point(at(turn-w,h-.045,depth-lift),paint,.76);
        point(at(turn,h,depth),paint);
        point(at(turn+w,h-.075,depth+lift),paint);
        if(last===undefined)indices.push(heart,i+1,i,heart,i+2,i+1);
        else stitch(last,i);
        last=i;
      }
      if(!small)row(.32,.247,-.05,.11,.07,body);
      row(.64,.397,.025,.22,.094,body);
      row(.894,.298,.143,.205,.061,lip);
      const end=point(at(.20,1.013,.13),lip);
      indices.push(last,last+1,end,last+1,last+2,end);
      ring.push(point(at(0,.238,.102),gold?0xff9920:0xffb219));
    }
    const pollen=point(centre.clone().addScaledVector(axis,.27*r),0xfff4ad);
    for(let i=0;i<5;i++)indices.push(pollen,ring[i],ring[(i+1)%5]);
  }

  function crown(side,swim){
    const phase=(swim?1.1:0)+side*.73;
    // Arch the rear blades out over the beam. The lower tier fans
    // down in a single direction so the tips clear the shop badges.
    for(let j=0;j<5;j++){
      const q=phase+2.4*j,foot=v(side*(6.64-j*.39),7.82,.71);
      blade(foot,v(side*(.43-.215*j+.1*cos(q)),.91+.24*sin(j),-.54),.34,.17,q,green[(j+1)%5]);
    }
    for(let j=0;j<7;j++){
      const q=phase+2.4*j,t=1-j/3,x=side*(5.86+.85*t);
      blade(v(x,7.82,.74),v(side*(.72*t+.15*cos(q)),1.04-.56*t*t+.14*sin(q),.67),
        .34,.24,q,green[(j+2)%5],j%2?'leaf':'rib');
      // Curl only the four trailing tips that cross the upper sign edges.
      // Keep the axils, full blade widths and flower heads in place.
      let tip=null;
      if(swim&&j===6){
        tip=side<0 ? {shoulder:v(0,0,0),end:v(.16,0,.21)}
                   : {shoulder:v(.055,0,-.045),end:v(.38,0,.27)};
      }else if(!swim&&side>0){
        if(j===5)tip={shoulder:v(0,0,0),end:v(.04,0,-.16)};
        if(j===6)tip={shoulder:v(0,.05,0),end:v(-.20,.09,-.16)};
      }
      blade(v(x,7.86,1.09),v(side*(.52*t-.16),-.46+.114*sin(q)-.18*t*t,.56+.07*cos(q)),
        .28,.245,q,green[(j+1)%5],j%2?'leaf':'rib',true,tip);
    }
    for(let j=0;j<5;j++){
      const q=phase+j*2.4;
      const y=8.02+.31*sin(j)+.046*cos(q)+(j===4 ? .093 : 0);
      const z=1.733+.048*sin(q)+(j===4 ? .075 : 0);
      flower(side*(6.78-j*.453),y,z,j===2 ? .32 : j%2 ? .293 : .268,q,j%2===0);
    }
  }

  function panel(radius,a,i,n){
    c=cos(a);s=sin(a);ox=radius*c;oz=8+radius*s;
    const h=7.55+.32*cos(i*2),q=i*2.4+a,base=v(0,7.56,.13);
    for(let j=0;j<5;j++){
      const t=-1.32+j*.66+.22*sin(q+j);
      blade(base,v(.97*sin(t),h-7.5+(.94+.105*sin(q))*cos(t),.36+.16*sin(q-j)),.331,.24,q+j,green[(i+j)%5],j===2?'rib':'leaf');
    }
    // A separate rank curls away from the plaza, keeping a solid
    // silhouette from above without double-siding the whole screen.
    for(const dir of [-1,1]){
      blade(base,v(dir*.85,h-8.06,.49),.35,.21,q-dir,green[dir+1]);
      blade(base,v(dir*.7,h-(dir>0?8.18:7.0)+.13*cos(q+dir),-.58),.445,.23,q+dir,green[(i+dir+3)%5],'rear');
    }
    blade(base,v(.22*cos(q),h-6.48,-.33),.48,.2,q,green[(i+2)%5],'rear');
    // Spill over the exposed end grain at the four breaks in the wall.
    if(i===0||i===n-1){
      const end=i===0 ? -1 : 1;
      blade(base,v(1.04*end,h-7.83,.56),.355,.26,q,green[2],'rib');
      blade(base,v(.72*end,h-8.31,.52),.31,.22,q+.7,green[1]);
    }
    if(i%3===1)return;
    const length=4+(i*7+n)%8;
    let previous=base;
    for(let k=0;k<length;k++){
      const dir=k%2?1:-1,t=1-.044*k;
      const root=v(.13*sin(.61*k+.3*sin(q)),h+.23-k*.245,.54+.05*sin(k+q));
      stalk(previous,root,.031*t);
      previous=root;
      blade(root,v(dir*.335*t,-.58*t,.16),.28*t,.11*t,q+k,green[(k+i)%5],'ivy');
    }
    for(let j=0;j<3;j++){
      flower(j*.292-.39+.12*sin(q),h-.12+.227*(j%2)+.062*cos(q+2*j),
        .925+.035*sin(q+j),.204,q+j*2,j===1,true);
    }
  }

  function geometry(twoSided){
    const geo=new T.BufferGeometry();
    if(twoSided){
      // Keep the shop batch single-sided. Only the thin plant tissue
      // needs an underside from flight and in the sun's depth pass.
      const n=positions.length/3;
      for(let i=0;i<n*3;i++){positions.push(positions[i]);colors.push(.77*colors[i])}
      for(let i=indices.length-1;i>=0;i--)indices.push(n+indices[i]);
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }
  return {panel,crown,geometry};
}
