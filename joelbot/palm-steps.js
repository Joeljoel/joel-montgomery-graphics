import * as T from './vendor/three.module.min.js';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';

// The two Palm River flights: the staff stair behind the gate and the guest steps to the meadow.
// Stretched boxes with a painted stripe are now laid stone. Worn slabs with a rolled, slightly
// uneven nose sit over a recessed course of split-faced blocks. Sloping kerb stones carry the rail
// posts and close the join with the walls. Bonded borders finish each landing.
// Scenery only. Every tread stays flat at the height it always had; see greybox.js for the ramps.
// Stones are laid in a flight frame: u across, out towards the foot, world y.

const SLAB=[0xe6b27e,0xdfa871,0xecbd8c,0xe2ac79,0xd9a26d],BLOCK=[0xc28a5e,0xb67d53,0xcb9568,0xbd8559];
const mix=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.max(0,Math.min(1,t));

function mason(seed){
  const P=[],K=[],I=[],tint=new T.Color();
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<5;i++)rand();
  // Sweep a section [out, y, light] along u. at() maps the frame into the park.
  // `edit` wears a point down and in, never up or out past the section it is given.
  function stone(us,rows,at,color,edit){
    tint.setHex(color).multiplyScalar(.95+.1*rand());
    const base=P.length/3,m=us.length;
    rows.forEach((row,j)=>us.forEach((u,i)=>{
      const [out,y,light]=edit(row,j,u,i);
      P.push(...at(u,out,y));K.push(tint.r*light,tint.g*light,tint.b*light);
    }));
    // Flights differ in handedness, so take the winding from the map itself.
    const o=at(0,0,0),a=at(1,0,0),b=at(0,1,0),flip=(a[0]-o[0])*(b[2]-o[2])-(a[2]-o[2])*(b[0]-o[0])<0;
    for(let j=1;j<rows.length;j++)for(let i=1;i<m;i++){
      const d=base+j*m+i,c=d-1,q=d-m,p=q-1;
      flip?I.push(p,c,q,q,c,d):I.push(p,q,c,q,d,c);
    }
  }
  // Uneven lengths that keep clear of the joints in the course below.
  function joints(a,b,least,most,below=[]){
    const out=[a];
    while(b-out.at(-1)>most){
      const left=b-out.at(-1);let best,score=-1;
      for(let i=0;i<6;i++){
        const n=mix(least,Math.min(most,left-least),rand()),u=out.at(-1)+n;
        const clear=Math.min(.4,...below.map(q=>Math.abs(q-u)));
        if(clear>score){score=clear;best=u}
      }
      out.push(best);
    }
    out.push(b);return out;
  }
  function stops(a,b,edge,pitch){
    const us=[a,a+edge*.35,a+edge],n=Math.max(1,Math.round((b-a-2*edge)/pitch));
    for(let i=1;i<n;i++)us.push(mix(a+edge,b-edge,i/n));
    us.push(b-edge,b-edge*.35,b);return us;
  }
  // How far a point falls into the joint at either end of its stone.
  const fall=(us,i)=>{const k=Math.min(i,us.length-1-i);return k===0?1:k===1?.4:0};

  // Walking slab. The top is dead flat at y; only its worn rim drops.
  function tread(a,b,front,back,y,thick,at,below,lip=.035){
    const cuts=joints(a,b,.95,2.15,below),roll=Math.min(.05,thick*.42);
    for(let k=1;k<cuts.length;k++){
      const us=stops(cuts[k-1]+.006,cuts[k]-.006,.045,.3),phase=rand()*6.28,set=(rand()-.5)*.02;
      const chips=us.map((_,i)=>i>2&&i<us.length-3&&rand()<.13?.5+.5*rand():0);
      const rows=[[-.12,y-thick,.42],[lip-.03,y-thick+.006,.55],[lip-.004,y-thick*.62,.9],[lip,y-roll,1.1],
        [lip-.016,y-roll*.36,1.2],[lip-.052,y,1.17],[lip-.12,y,1.03],[(back-front)*.55,y,1],[back-front,y,.86]];
      stone(us,rows,(u,out,h)=>at(u,front+out,h),SLAB[Math.floor(rand()*SLAB.length)],([out,h,light],j,u,i)=>{
        const nose=j>0&&j<7,f=fall(us,i),chip=chips[i]*(j>2&&j<6?1:0);
        const wave=nose?.014*Math.sin(1.7*u+y*5)+.008*Math.sin(4.3*u+phase)+set:0;
        return [out+wave-(nose?.035*f+.034*chip:0),h-(j>3?.03*f:0)-(j>3&&j<6?.022*chip:0),light*mix(1,.5,f)*(1-.13*chip)];
      });
    }
    return cuts;
  }
  // Split-faced blocks standing back under the nose.
  function riser(a,b,front,lo,hi,at){
    const cuts=joints(a,b,.55,1.35),h=hi-lo;
    for(let k=1;k<cuts.length;k++){
      const us=stops(cuts[k-1]+.005,cuts[k]-.005,.05,.24),phase=rand()*6.28,proud=.035*rand();
      const rows=[[-.115,lo-.03,.5],[-.07,lo+h*.12,.74],[-.045,lo+h*.36,.95],[-.05,lo+h*.68,.92],[-.075,lo+h*.9,.7],[-.115,hi+.02,.4]];
      stone(us,rows,(u,out,y)=>at(u,front+out,y),BLOCK[Math.floor(rand()*BLOCK.length)],([out,y,light],j,u,i)=>{
        const f=fall(us,i),face=j>0&&j<5?1:0;
        return [out+face*(proud-.05*f+.014*Math.sin(5.1*u+2.2*j+phase)),y,light*mix(1,.5,f)];
      });
    }
    return cuts;
  }
  // Kerb stones along a wall. path(t) gives [out, y] of their bed; u runs from the wall to the face.
  function kerb(from,to,path,wall,face,tall,at,least=.8,most=1.5){
    const cuts=joints(from,to,least,most),side=Math.sign(face-wall),wide=Math.abs(face-wall);
    for(let k=1;k<cuts.length;k++){
      const us=stops(cuts[k-1]+.008,cuts[k]-.008,.07,.3),phase=rand()*6.28,rise=tall*(.88+.2*rand()),w=wide*(.88+.12*rand());
      const rows=[[1,-.3,.45],[1,.2,.82],[.98,.62,1],[.88,.9,1.13],[.68,1,1.1],[.3,1.02,1.03],[-.12,.96,.8]];
      const place=(t,s,h)=>{const [out,y]=path(t);return at(wall+side*s,out,y+h)};
      // Here the sweep runs along the slope and the section stands across it.
      const color=SLAB[Math.floor(rand()*SLAB.length)],base=P.length/3,m=us.length;
      tint.setHex(color).multiplyScalar(.86+.1*rand());
      rows.forEach(([s,h,light],j)=>us.forEach((t,i)=>{
        const f=fall(us,i),bump=.012*Math.sin(3.1*t+phase)+.008*Math.sin(7*t+j);
        P.push(...place(t,s*w-(j<5?.05*f-bump:0),h*rise-(j>1?.055*f-bump*.6:0)));
        const shade=light*mix(1,.5,f);K.push(tint.r*shade,tint.g*shade,tint.b*shade);
      }));
      const o=place(us[0],0,0),x=place(us.at(-1),0,0),q=place(us[0],1,0);
      const flip=(x[0]-o[0])*(q[2]-o[2])-(x[2]-o[2])*(q[0]-o[0])<0;
      for(let j=1;j<rows.length;j++)for(let i=1;i<m;i++){
        const d=base+j*m+i,c=d-1,r=d-m,p=r-1;
        flip?I.push(p,c,r,r,c,d):I.push(p,r,c,r,d,c);
      }
    }
  }
  return {tread,riser,kerb,mesh(name){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('color',new T.Float32BufferAttribute(K,3));
    g.setIndex(I);g.computeVertexNormals();
    const mesh=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,shininess:4,specular:0x111111}));
    stoneSkin(mesh,ROCK.cut,name,undefined,0,true);
    mesh.name=name;mesh.receiveShadow=true;return mesh;
  }};
}

// steps: [front, back, tread height, height of the tread below], from the foot up. `out` falls towards the head.
function flight(m,at,a,b,steps,thick){
  let below=[];
  for(const [front,back,y,lo] of steps){
    const deep=y-lo>thick+.04;
    if(deep)below=m.riser(a,b,front,lo,y-thick,at);
    below=m.tread(a,b,front,back,y,Math.min(thick,y-lo+.02),at,below);
  }
}

// Park-local x/z. `slope` and `steps` are the unchanged walk surfaces.
export function palmSteps(parent,slope,steps,origin){
  const staff=mason(4127),X=slope.x-origin,run=slope.footZ-slope.headZ,d=run/16,head=slope.z-slope.d/2;
  const north=(u,out,y)=>[X+u,y,out],rows=[];
  let last=8;
  for(let i=0;i<16;i++){
    const front=slope.footZ-i*d,y=slope.topAt(slope.x,front-d/2);
    rows.push([front,front-d-.1,y,last]);last=y;
  }
  rows.push([slope.headZ,head,12,last]);
  flight(staff,north,-4,4,rows,.12);
  // Threshold course, flush with the paving inside the gate.
  staff.tread(-4,4,slope.footZ+.5,slope.footZ-.06,8.028,.03,north,[],.01);
  const ramp=z=>8+4*clamp((slope.footZ-z)/run);
  for(const side of [-1,1]){
    staff.kerb(0,run-.1,t=>[slope.footZ-t,ramp(slope.footZ-t)+.05],side*4.06,side*3.72,.23,north);
    // A squat foot stone takes the first rail post.
    staff.kerb(-.46,.1,t=>[slope.footZ-t,8],side*4.06,side*3.66,.36,north,.4,.7);
  }
  // Coping along the bank beside the stair. It covers the straight turf lip that showed between the
  // lower ledges and the shoulder, and settles into the meadow at the head of the flight.
  staff.kerb(-19.7,-7.72,z=>[z,11.93-.16*clamp((-18.6-z)/1.1)],-4.52,-3.93,.27,north,.75,1.7);
  parent.add(staff.mesh('Palm River · staff stair'));

  const guest=mason(8821),x1=steps.x-origin+steps.w/2,g=steps.w/10,half=steps.d/2;
  const east=(u,out,y)=>[out,y,steps.z+u],high=[];
  let under=8;
  for(let i=8;i>=0;i--){
    const front=x1-(9-i)*g,y=steps.topAt(steps.x+(front-g/2-(x1-steps.w/2)),0);
    high.push([front,i?front-g-.1:front-g,y,under]);under=y;
  }
  flight(guest,east,-half,half,high,.17);
  guest.tread(-half,half,x1,x1-g-.06,8.022,.03,east,[],0);
  const pitch=x=>8+4*clamp((x1-.3-x)/(steps.w-.6));
  for(const side of [-1,1]){
    guest.kerb(.62,steps.w-.12,t=>[x1-t,pitch(x1-t)+.12],side*(half+.05),side*(half-.32),.24,east);
    guest.kerb(.1,.74,t=>[x1-t,8],side*(half+.05),side*(half-.38),.48,east,.4,.8);
  }
  parent.add(guest.mesh('Palm River · guest steps'));
}
