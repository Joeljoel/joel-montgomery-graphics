import {staticSpatialBatchSliced} from './spatial-batch.js?v=0.1731.0-dev';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';
import * as T from './vendor/three.module.min.js';
import {line} from './canopy-south-rock.js?v=0.1513.0-dev';
import {group,part} from './models.js?v=0.1731.0-dev';

// The rock that carries the ridge across the river, with both abutments and
// the shelves stepping down the banks. One mason, one tone, one skin.
// Visual only: the piers and lintel keep their colliders, and no stone hangs
// below the mouth line, so the channel and the spring stay open.
const palette=[0xd08954,0xda9961,0xbf784b,0xdfa066,0xc78251,0xce8e62];
const STEP=[.92,1.5,.62,1.22,.8,1.66,.7,1.12,.56,1.38];
const MID=-105,HALF=5.7,SILL=19,CROWN=26.58;
// Mouth of the arch, looking along the river. Zero beyond the jambs.
// Grow moves the same curve back into the rock, for edges hidden by the lip.
const mouth=(z,grow=0)=>{
  const t=Math.abs(z-MID)/(HALF+grow);
  return t>=1?0:SILL+(CROWN-SILL+grow)*Math.pow(1-t**4,.25);
};
// Skewed plan: the south abutment stands downstream of the north one.
const PLAN=[[144,-117.1],[147.4,-116.9],[148.3,-115.6],[148.4,-111.4],[149.4,-107.6],[149.8,-102.2],[152,-98.7],
  [152.3,-94.6],[151.2,-93],[145,-92.9],[143.7,-94.3],[143.5,-98.2],[142.3,-102.4],[141.9,-106.6],[140,-110.6],
  [139.8,-115.2],[140.9,-116.8],[144,-117.1]];
const oval=(x,z,w,d,seed)=>line(Array.from({length:11},(_,i)=>{
  const a=(i%10)*Math.PI/5,k=.95+.07*Math.sin(3*a+seed)+.04*Math.cos(2*a-seed);
  const u=x+w*k*Math.sin(a),v=z-d*k*Math.cos(a);
  // Bank shelves stop at the jambs; they never step into the mouth.
  return [u,u>138.5&&u<153.5&&Math.abs(v-MID)<HALF?MID+HALF*Math.sign(z-MID):v];
}));

const within=(x,z)=>{
  let hit=false;
  for(let i=1;i<PLAN.length;i++){
    const [a,b]=PLAN[i-1],[c,d]=PLAN[i];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;
  }
  return hit;
};

export function* archRock(parent,shelves,ground){
  // Skip shelf stones that would lie wholly under turf or inside other rock.
  const buried=(own,x,z,y)=>y<ground(x,z)-.3||(own&&(
    (Math.abs(z-MID)>HALF+1&&y<27.6&&within(x+Math.sign(146-x)*-.9,z)&&within(x,z+Math.sign(z-MID)*.9)&&within(x,z-Math.sign(z-MID)*.9))||
    shelves.some(q=>q!==own&&q[5]>y+.3&&((x-q[0])/q[2])**2+((z-q[1])/q[3])**2<.5)));
  let seed=9241;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const P=[],N=[],C=[],I=[],tint=new T.Color();
  function skin(rows,col){
    const m=rows[0].length,pos=rows.flatMap(r=>r.flatMap(p=>p.slice(0,3))),index=[];
    for(let i=1;i<rows.length;i++)for(let k=1;k<m;k++){
      const d=i*m+k,c=d-1,b=d-m,a=b-1;
      index.push(a,b,d,a,d,c);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setIndex(index);g.computeVertexNormals();
    const n=g.attributes.normal,shade=rows.flatMap(r=>r.map(p=>p[3])),first=P.length/3;
    tint.setHex(col);
    for(let i=0;i<shade.length;i++){
      P.push(pos[3*i],pos[3*i+1],pos[3*i+2]);N.push(n.getX(i),n.getY(i),n.getZ(i));
      C.push(tint.r*shade[i],tint.g*shade[i],tint.b*shade[i]);
    }
    for(const i of index)I.push(first+i);
    g.dispose();
  }
  // [height, relief, light]: tucked underside, worn belly, rounded upper lip
  const profile=[[0,0,.44],[.09,.62,.66],[.32,.95,.92],[.68,1,1.04],[.89,.78,1.13],[1,.10,.94]];

  // A closed ring of fitted courses with a worn cap.
  function* mass({path,foot,top,vary,recess,back,under,core,own,scale=1}){
    const beds=[foot-.3*rand()];
    for(let i=Math.floor(10*rand());beds.at(-1)<33;i++)beds.push(beds.at(-1)+STEP[i%10]*scale);
    const phase=6*rand();
    const level=(j,s)=>beds[j]+scale*(.17*Math.sin(s*.41+j*2.4+phase)+.10*Math.sin(s*.97-j*1.7));
    function stone(low,high,s0,s1,push){
      const floor=under?s=>Math.max(low(s),under(s)):low;
      // End a course where the mouth cuts through it; never bridge the opening.
      if(under){
        const n=20,from=s0,d=(s1-s0)/n,open=i=>high(from+d*i)-floor(from+d*i)>.3;
        let a=0,b=n;
        while(a<n&&!open(a))a++;
        while(b>a&&!open(b))b--;
        // Broken ends: every course stops short of the mouth by its own amount.
        s0=from+a*d+(a?.5*rand():0);s1=from+b*d-(b<n?.5*rand():0);
        if(s1-s0<.5)return;
      }
      const chip=.34*rand(),L=s1-s0,col=palette[Math.floor(6*rand())],tone=.93+.14*rand();
      const tilt=.24*scale*(rand()-.5),lean=.16*(rand()-.5),skew=.4*recess*(rand()-.5),wave=6.3*rand();
      const blunt=Math.min(L*.4,.30+.34*rand()),cuts=[0,.09,L-.09,L];
      if(L>.8)cuts.push(.28,L-.28);
      const n=Math.max(1,Math.round((L-.56)/(own?1.5:1.05)));
      for(let i=1;i<n;i++)cuts.push(.28+(L-.56)*i/n);
      for(const s of path.stops)if(s>s0+.12&&s<s1-.12)cuts.push(s-s0);
      cuts.sort((a,b)=>a-b);
      if([0,.25,.5,.75,1].every(t=>{const s=s0+L*t,[x,z]=path.at(s,0);return buried(own,x,z,high(s)+.12)}))return;
      skin(cuts.map(c=>{
        const s=s0+c,u=c/L-.5,edge=Math.min(1,Math.max(0,Math.min(c,L-c))/blunt),round=Math.sqrt(edge*(2-edge));
        let lo=low(s)+tilt*u,hi=high(s)+tilt*u;
        if(under&&under(s))lo=Math.max(lo,under(s)+chip+.10*Math.sin(s*2.3+wave)+.10);
        // A clipped end thins under its own bed; it must not climb the arch.
        if(hi-lo<.2&&under&&under(s))lo=Math.max(under(s)+.04,hi-.2);
        if(hi-lo<.2)hi=lo+.2;
        const h=hi-lo,pinch=.12*h*(1-round);
        const face=-push+skew*u+.08*recess*Math.sin(s*1.9+wave);
        const at=(v,y,light)=>{const [x,z]=path.at(s,v);return [x,y,z,light]};
        const row=profile.map(([y,r,light])=>at(
          Math.min(0,face-recess*(1-r*(.22+.78*round))+lean*recess*(y-.5)),lo+pinch+(h-2*pinch)*y,light*tone*(.80+.20*round)));
        // The bed top runs back into the mass, closes, and returns underneath.
        // Over the mouth the return stops just behind the joint sheet, above the vault.
        const clipped=under&&under(s),[tx,tz]=path.at(s,clipped?-1.1:-back);
        const tail=clipped?Math.max(lo,Math.min(hi-.05,mouth(tz,.34))):lo;
        row.push(at(-back,hi-.02,.98*tone),[tx,tail,tz,.5*tone],[...row[0].slice(0,3),.46*tone]);
        return row;
      }),col);
    }
    let blocked=[];
    for(let j=0;j<beds.length-2;j++){
      const next=[];
      let s=0;
      for(const [from,to] of [...blocked,[path.length,path.length]]){
        while(from-s>.05){
          let L=(1.25+3.3*Math.pow(rand(),1.3))*Math.max(.72,scale);
          if(from-s-L<1.1)L=from-s;
          if(L>5)L*=.56;
          const mid=s+L/2,rise=top(mid);
          const tall=beds[j+2]<rise-.4&&L>1.5&&L<3.3&&rand()<.28&&(!next.length||s-next.at(-1)[1]>1.4);
          const k=tall?j+2:j+1,last=beds[k]>rise-.5*scale;
          if(beds[j]<rise-.45*scale){
            const s0=Math.max(0,s-.1),s1=Math.min(path.length,s+L+.1),push=vary*rand()*(tall?.45:1),lift=.32*scale*(rand()-.5);
            const low=v=>level(j,v)-.10,high=last?v=>top(v)+lift:v=>level(k,v)+.02;
            if(!tall&&beds[k]-beds[j]>1.15&&L>1.9&&rand()<.45){
              const cut=.36+.28*rand(),seam=v=>low(v)+(high(v)-low(v))*cut;
              stone(low,seam,s0,s1,push);
              stone(v=>seam(v)-.05,high,s0+.16*rand(),s1-.16*rand(),vary*rand());
            }else stone(low,high,s0,s1,push);
          }
          if(tall)next.push([s+.08,s+L-.08]);
          s+=L;yield;
        }
        s=to;
      }
      blocked=next;
    }
    // Recessed joints and the cap, one continuous sheet from foot to crown.
    const sheet=[],n=Math.ceil(path.length/.8),inset=vary+recess*.86;
    // Long chords used to cut across the opening. Add one column per face at
    // each of twelve offsets: always 24, so the triangle count stays fixed.
    const haunch=[];
    if(under)for(const dir of [1,-1])for(const off of [-6.06,-6.03,-5.9,-5.6,-5.1,-4.4,4.4,5.1,5.6,5.9,6.03,6.06]){
      const past=s=>dir*(path.at(s,-inset)[1]-MID-off)>=0;
      let a=0,b=.1;
      while(b<path.length&&(past(a)||!past(b))){a=b;b+=.1;}
      for(let i=0;i<20;i++){const m=(a+b)/2;if(past(m))b=m;else a=m;}
      haunch.push(Math.min(b,path.length));yield;
    }
    for(const s of [...Array.from({length:n+1},(_,i)=>path.length*i/n),...path.stops,...haunch].sort((a,b)=>a-b)){
      const [x,z]=path.at(s,-inset),y=top(s)-.2*scale,lo=Math.max(foot-.6,under?mouth(z,.34):-9),[cx,cz]=core(x,z);
      yield;sheet.push([[x,Math.min(lo,y),z,.44],[x,y,z,.6],[x,y,z,.95],[(x+cx)/2,y+.12*scale,(z+cz)/2,1.02],[cx,y+.1*scale,cz,1]]);
    }
    skin(sheet,0xc78251);
  }

  const spine=(x,z)=>[T.MathUtils.lerp(144,148,T.MathUtils.clamp((z+114)/18,0,1)),z];
  const path=line(PLAN),zAt=s=>path.at(s,-.5)[1];
  const hump=(z,ends,middle)=>ends+(middle-ends)*(1-T.MathUtils.smoothstep(Math.abs(z-MID),4.4,9.5));
  yield* mass({path,foot:19.2,under:s=>mouth(zAt(s)),core:spine,vary:.34,recess:.56,back:1.7,
    top:s=>hump(zAt(s),28.25,28.75)+.26*Math.sin(s*.47)+.16*Math.sin(s*1.13+1)});
  // Upper beds step back along the crown.
  const upper=line(PLAN.map(([x,z])=>{const [cx]=spine(x,z);return [cx+(x-cx)*.74,MID+(z-MID)*.86]})),zUp=s=>upper.at(s,-.5)[1];
  yield* mass({path:upper,foot:27.9,core:spine,vary:.3,recess:.46,back:1.3,scale:.72,
    top:s=>hump(zUp(s),28.95,30.05)+.18*Math.sin(s*.6+2)+.1*Math.sin(s*1.4)});

  // Vault: bedding grooves run up both jambs and over the crown. Relief is
  // always cut into the rock, never out toward the water.
  const edge=(z,side)=>{
    let best=null;
    for(let i=1;i<PLAN.length;i++){
      const a=PLAN[i-1],b=PLAN[i];
      if((a[1]-z)*(b[1]-z)>0||a[1]===b[1])continue;
      const x=a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]);
      if(best===null||side*(x-best)>0)best=x;
    }
    return best;
  };
  const vault=[],R=CROWN-SILL,ledges=[];
  // Blocks of the vault: courses along the curve, broken at uneven joints.
  for(let p=0;p<1;){
    const w=.040+.055*rand(),cells=[];
    for(let x=138-2*rand();x<154;){const l=1.3+2.7*rand();cells.push([x,x+l,.42*rand(),.88+.2*rand()]);x+=l}
    ledges.push([p,p+w,cells]);p+=w;
  }
  const ROWS=132,SPAN=23,MARGIN=.52;
  // Rounded lip on both faces, one surface with the vault. From behind the
  // joint sheet, over the shoulder, to the front: [inset, depth in rock, light].
  const LIP=[[1.12,.78,.46],[.46,.62,.88],[.34,.28,.82]];
  const worn=rim=>Math.sqrt(Math.max(0,rim*(2-rim)));
  for(let i=0;i<=ROWS;i++){
    // Superellipse by angle, so jambs and crown are sampled evenly.
    const t=i/ROWS,a=Math.PI*t,c=Math.cos(a),q=Math.sin(a),k=Math.pow(c**4+q**4,-.25);
    const z=MID-HALF*k*c,y=SILL+R*k*q,w=edge(z,-1),e=edge(z,1),row=[];
    const course=x=>{
      const bed=t+.007*Math.sin(x*.9+t*19)+.004*Math.sin(x*2.1),[p0,p1,cells]=ledges.find(l=>bed<l[1])||ledges.at(-1);
      return [Math.min((bed-p0)*20,(p1-bed)*20,.3),cells];
    };
    const lip=side=>{
      const bedding=worn(course((side<0?w:e)-side*MARGIN)[0]/.3);
      return LIP.map(([inset,cut,light],n)=>{
        const u=z-cut*c,wear=n?.05*(1-bedding)+.035*Math.sin(t*37+side*2):0;
        return [edge(u,side)-side*(inset+wear),y+cut*.8*q,u,light*(.82+.18*bedding)];
      });
    };
    row.push(...lip(-1));
    for(let j=0;j<=SPAN;j++){
      const x=T.MathUtils.lerp(w+MARGIN,e-MARGIN,j/SPAN),[gap,cells]=course(x);
      const [x0,x1,deep,tone]=cells.find(l=>x<l[1])||cells.at(-1);
      const round=worn(Math.min(gap,x-x0,x1-x)/.3),bedding=worn(gap/.3);
      // Shallow beds run out to the lip; the deep block relief starts inside it.
      const inner=T.MathUtils.smoothstep(Math.min(x-w,e-x),1,1.65);
      const cut=T.MathUtils.lerp(.03+.05*(1-bedding),.03+deep*round+.5*(1-round),inner);
      row.push([x,y+cut*.8*q,z-cut*c,T.MathUtils.lerp(.58+.26*bedding,(.42+.50*round)*tone,inner)]);
    }
    row.push(...lip(1).reverse());
    vault.push(row.reverse());yield;
  }
  skin(vault,0xce8e62);

  // Shelves down both banks: [x,z,half width,half depth,foot,top]
  for(const own of shelves){
    const [x,z,w,d,foot,top]=own;
    const small=top-foot<1.6;
    yield* mass({path:oval(x,z,w,d,x*.7+z),foot,own,core:()=>[x,z],vary:small?.12:.24,recess:small?.26:.4,
      back:Math.min(w,d)*.5,scale:small?.55:.8,top:s=>top+.12*Math.sin(s*.8+x)});
  }
  // West foot of the south jamb. The courses above stop short of the mouth, so
  // bonded corner stones close their open ends, root the jamb in the sand and
  // take the end of the pale kerb. Fixed sizes: the masonry above is unchanged.
  function cornerStone(x0,x1,z0,z1,y0,y1,slope,tone,col,wave,round=3.2){
    const cx=(x0+x1)/2,cz=(z0+z1)/2,w=(x1-x0)/2,d=(z1-z0)/2,h=y1-y0,rows=[],n=32;
    for(let i=0;i<=n;i++){
      // Close the loop at the back corner, inside the jamb.
      const a=Math.PI/4+2*Math.PI*(i%n)/n,c=Math.cos(a),q=Math.sin(a);
      const r=Math.pow(Math.abs(c)**round+Math.abs(q)**round,-1/round)*(1+.018*Math.sin(3*a+wave)+.012*Math.sin(5*a-wave));
      const bed=.045*Math.sin(a+wave)+.025*Math.sin(2*a-wave);
      const row=profile.map(([y,relief,light])=>{
        const inset=.15*(1-relief),z=cz+(d-inset)*r*q;
        return [cx+(w-inset)*r*c+slope*(z-cz),y0+h*y+bed,z,light*tone];
      });
      rows.push([[cx,y0+.03,cz,.44*tone],...row,[cx,y1+.02,cz,.98*tone]]);
    }
    skin(rows,col);
  }
  // The jamb has no collider here, so fronts stay within a few centimetres of
  // the old rock face. The plan runs back at LEAN.
  const LEAN=1.2/4.2;
  for(const [y0,y1,proud,width,back,front,tone,col,wave,round] of [
    [19.25,20.66,-.07,1.75,-98.02,-99.29,.94,4,.6,2.3],[20.58,21.86,-.03,1.45,-98.32,-99.18,1,0,2.1],
    [21.79,22.47,-.05,1.02,-98.45,-99.19,.97,2,3.7,2.5],[22.40,23.69,-.02,1.37,-98.24,-99.22,1.03,5,5.2],
    [23.62,24.27,.01,1.01,-98.62,-99.50,.96,1,1.3],[24.20,25.12,-.02,1.25,-98.80,-99.71,1,4,4.4],
  ]){
    const mid=(front+back)/2,west=143.4+LEAN*(mid+98.7)-proud;
    yield;cornerStone(west,west+width,front,back,y0,y1,LEAN,tone,palette[col],wave,round);
  }
  // Low return stone: the kerb runs into this instead of ending on the jamb.
  yield;cornerStone(143.50,144.35,-98.40,-97.58,19.7,21.24,.12,.98,palette[2],2.9);
  const geo=new T.BufferGeometry();
  for(const [key,data] of [['position',P],['normal',N],['color',C]])geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
  geo.setIndex(I);
  const name='Canopy Court river arch sandstone';
  const m=part(group(parent),geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  m.name=name;m.castShadow=false;
  const result=stoneSkin(m,ROCK.natural,name,undefined,0,true);
  if(result.geometry.index?.count===351408&&!result.castShadow)void staticSpatialBatchSliced(result,16,'River arch cells');
  return result;
}
