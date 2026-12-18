// Local Palm River scenery. Sweep each rock face as one sectioned surface.
// Coordinates are local to the park; the ledges have no collision of their own.
import * as T from './vendor/three.module.min.js';

import {parkAsset} from './park-assets.js?v=0.261.0-dev';

export function palmGarden(root,tufts=[],gate=null){
  let seed=7831;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const positions=[],colors=[],paint=new T.Color(),v=T.Vector3;
  function tri(a,b,c,color,light=1){
    paint.setHex(color).multiplyScalar(light);
    for(const p of [a,b,c]){
      positions.push(p.x,p.y,p.z);
      colors.push(paint.r,paint.g,paint.b);
    }
  }
  function quad(a,b,c,d,col,k=1){tri(a,b,c,col,k);tri(a,c,d,col,k)}
  const greens=[0x15643d,0x337c36,0x6ba731,0x9dc934,0x258953,0x4c9728];
  // Broad blades curl over the ledge. Keep the distant trailing leaves cheap.
  function leaf(o,a,r,rise,fall,w,c){
    const dx=Math.cos(a),dz=Math.sin(a),bend=w*.65*Math.sin(a*5+o.x);
    const n=w<.21?3:5;
    let left=o,right=o;
    for(let i=1;i<=n;i++){
      const t=i/n,half=w*1.19*Math.pow(Math.sin(Math.PI*t),.54);
      const point=side=>{
        const q=bend*t*t+side*half;
        return new v(o.x+r*t*dx-q*dz,o.y+fall*t+(rise-.5*fall)*4*t*(1-t)+side*half*(t-.4)*.6,
          o.z+r*t*dz+q*dx);
      };
      const l=point(-1),b=point(1),tone=.79+.26*t;
      if(i>1)tri(left,right,l,c,tone);
      if(i<n)tri(l,right,b,c,tone);
      left=l;right=b;
    }
  }
  function bush(o,s,flowers){
    // The last two Palm slide hoops roll the low lip towards the meadow.
    // Shorten just the crowns under that lip, keeping the same seed and roots.
    if(o.y>12&&o.y<12.2&&o.z>15&&o.x>-123&&o.x<-113){
      const edge=Math.max(0,Math.abs(o.x+118)-3.3);
      s=Math.min(s,.38+.57*edge);
    }
    for(let j=0;j<11;j++){
      const r=s*(.6+rand()*.64),high=j>=7;
      leaf(o,j*2.4+rand()*.55,high?r*.62:r,r*(high?.66:.36),r*(high?.95:rand()*.4-.3),r*.22,greens[(j+Math.floor(rand()*3))%6]);
    }
    if(flowers){
      const p=o.clone();p.y+=.81*s;
      for(let j=0;j<5;j++)leaf(p,j*1.257,.42*s,.14*s,.18*s,.16*s,j%2?0xff5342:0xff9135);
    }
  }
  // A few weathered projections break long strata and wrap exposed corners.
  function spur(x,y,z,rx,ry,rz){
    let prev;
    const phase=rand()*5;
    for(const [h,r,c] of [[-1,.26,0x975332],[-.66,.84,0xbb7448],[.22,1,0xd68c52],[.7,.86,0xe2a365],[.96,.58,0xf1b878],[1,0,0xf5c888]]){
      const row=[];
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+phase+.13*h,k=r*(.86+.2*rand());
        row.push(new v(x+rx*(k*Math.cos(a)+h*.08),y+ry*(h+k*.18*Math.sin(a+phase)),z+rz*k*Math.sin(a)));
      }
      if(prev)for(let i=0;i<8;i++){
        const j=(i+1)%8;
        quad(prev[j],prev[i],row[i],row[j],c,.95+rand()*.09);
      }
      prev=row;
    }
  }
  function cliff(x,z,X,Z,base,top,depth,beds,green=1){
    const len=Math.hypot(X-x,Z-z),u=(X-x)/len,w=(Z-z)/len,phase=rand()*7;
    const point=(t,y,d)=>new v(x+u*t-w*d,y,z+w*t+u*d);
    const run=Math.ceil(len/1.04),rows=[];
    // Each bedding plane is shared with its neighbours. Recess the joint,
    // then roll the next shelf forward. No vertical masonry courses.
    for(let i=0;i<=run;i++){
      const t=len*(i===0||i===run?i:i+rand()*.5-.25)/run;
      const col=[],wave=Math.sin(t*.68+phase),lip=.22*wave+.1*Math.cos(t*1.57);
      let low=base;
      col.push(point(t,base,-.08));
      for(let j=0;j<beds;j++){
        const last=j===beds-1;
        const y=last?top+.19+lip*.62:base+(top-base)*(j+1+.21*Math.sin(j*4+phase+t*.5)+.17*wave)/beds;
        const h=y-low,reach=depth*(.71+lip+.25*Math.sin(j*2.4+t*.86)+rand()*.21);
        const edge=Math.min(1,t*.9,(len-t)*.9);
        // Clear the return conveyor pier near the western wall.
        const pier=x===-150&&X===-150?Math.min(1,.1+Math.abs(z-t+14)*.55):1;
        const out=Math.max(.08,reach)*(.53+.47*edge)*pier;
        col.push(point(t,low+h*.18,out*.92),point(t,low+h*(.56+.22*rand()),out),
          point(t,y-h*.07,out*.78),point(t,y,last?-.18:out*.32));
        low=y;
      }
      rows.push(col);
    }
    const stone=[0xbd7148,0xd78b55,0xe7a569,0xf1b778];
    for(let i=1;i<=run;i++){
      const a=rows[i-1],b=rows[i];
      for(let j=0;j<a.length-1;j++){
        const layer=Math.floor(j/4),band=j%4;
        const k=(.95+.06*Math.sin(phase+layer*2+i*.66)+rand()*.055);
        quad(a[j],b[j],b[j+1],a[j+1],stone[band],k);
      }
    }
    for(const col of [rows[0],rows[run]]){
      const rear=col===rows[0]?0:len;
      for(let j=1;j<col.length;j++)quad(col[j-1],col[j],point(rear,col[j].y,-.13),point(rear,col[j-1].y,-.13),0xc47d51);
    }
    function spill(t,y,reach,count){
      const off=rand()*6;
      for(let j=0;j<count;j++){
        const a=off+j*.57,s=(1-j/count*.65)*(.85+rand()*.32);
        const p=point(t+.17*Math.sin(a),y-j*.195,reach+.09*Math.cos(a));
        leaf(p,Math.atan2(u,-w)+(j%2?1:-1)*(1+rand()*.62),.46*s,.06,-.48*s,.21*s,greens[2+Math.floor(rand()*4)]);
      }
    }
    for(let t=.4;t<len;t+=.56+rand()*.54){
      const s=green*(.87+rand()*.83),pos=point(t,top+.11,depth*.18);
      bush(pos,s,rand()<.46);
      if(rand()<.83){
        const count=6+Math.floor(rand()*Math.min(16,(top-base)*2.6));
        for(let j=-1;j<=1;j++)spill(t+.28*j,top+.19,depth*.78+.1,count-Math.abs(j)*3);
      }
    }
    // Plant a few deep pockets on the intermediate shelves.
    if(top-base>5&&len>4)for(let i=2;i<run;i+=3+Math.floor(rand()*4)){
      const j=1+Math.floor(rand()*(beds-1)),p=rows[i][4*j-1];
      if(p.y<6||p.x>-93&&p.x< -88&&p.y<18||p.x>-122&&p.x< -116&&p.y<16.8)continue;
      bush(p,green*(.55+rand()*.53),true);
      spill(len*i/run,p.y,depth*.9,6);
    }
  }
  // Cull the rear meadow separately from the entrance.
  function finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);
    mesh.receiveShadow=true;root.add(mesh);
    positions.length=colors.length=0;return mesh;
  }
  const material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:3});
  // Guest side of the divider and the two meadow returns behind the tower.
  cliff(-150,-21,-130.2,-21,11.96,18,1.28,3);
  cliff(-150,-6,-150,-21,11.96,18,1.12,3);
  finish();
  cliff(-130,-13.36,-111,-13.36,11.97,19,.79,3);
  cliff(-130,-13.6,-130,-21,11.98,18,.82,3);
  cliff(-111.24,-13.6,-111.24,-6.22,12,19,.48,3,.79);
  cliff(-111,-6,-108,-6,8,19,.64,4,.9);
  // Meadow lip, viewed from the plaza and the public stair.
  cliff(-110,17,-110,5,-8,12,1.24,6,1.14);
  cliff(-137,17,-110,17,-8,12,1.42,6,1.1);
  // Service recess. Keep the front clear below the teal fascia.
  cliff(-99,-18,-88,-18,13.89,22.5,.65,3,1.14);
  cliff(-99,-6,-99,-18,13.94,20,.57,3,.88);
  const cheekStart=positions.length;
  cliff(-88,-18,-88,-7,13.94,20,.61,3,.9);
  cliff(-88,-7,-83,-7,8,20,.85,4,1.03);
  // Cut the skin, both end returns and hanging foliage as a unit.
  // Split broad faces at the section changes so long edges cannot chord
  // across the throat. Leave the random sequence for every other bed intact.
  if(gate?.relief){
    const section=gate.relief,src=positions.splice(cheekStart),rgb=colors.splice(cheekStart);
    function emit(p){
      const i=section.findIndex(row=>row[0]>=p.y),[y,r]=section[i<0?section.length-1:i];
      const [lo,k]=section[Math.max(0,i-1)];
      const cut=i<=0?r:k+(r-k)*(p.y-lo)/(y-lo);
      positions.push(p.x,p.y,p.z-cut*T.MathUtils.clamp((p.z+12)/4,0,1));
    }
    for(let i=0;i<src.length;i+=9){
      const points=[0,3,6].map(j=>new v().fromArray(src,i+j));
      const polygon=ps=>{
        for(let j=2;j<ps.length;j++)for(const p of [ps[0],ps[j-1],ps[j]]){
          emit(p);colors.push(rgb[i],rgb[i+1],rgb[i+2]);
        }
      };
      let rest=points;
      for(const [y] of section){
        if(!rest.some(p=>p.y<y)||!rest.some(p=>p.y>y))continue;
        const lower=[],upper=[];
        for(let j=0;j<rest.length;j++){
          const a=rest[j],b=rest[(j+1)%rest.length];
          if(a.y<=y)lower.push(a);
          if(a.y>=y)upper.push(a);
          if((a.y-y)*(b.y-y)<0){
            const seam=a.clone().lerp(b,(y-a.y)/(b.y-a.y));
            lower.push(seam);upper.push(seam);
          }
        }
        polygon(lower);rest=upper;
      }
      polygon(rest);
    }
  }
  // Keep the thin crown beneath the belt and concentrate volume on the
  // lower shelves. Coordinates here are decorative, never added to terrain.
  for(const [x,y,z,rx,ry,rz] of [
    [-110,8.55,16.95,1.65,3.12,1.62],[-110,3.32,16.88,1.84,3.64,1.75],
    [-110.1,9.38,9.4,1.29,1.73,3.18],[-114.9,8.5,17,3.7,1.95,1.47],
    [-110.14,14.13,-5.98,.94,1.72,.75],[-109.84,17.35,-6,1.16,1.49,.86],
    [-126,13.31,-13.04,3.4,1.62,1],[-114,14,-13.28,2.35,1.96,.87],
    [-145,13.22,-20.95,4.4,1.88,1.82],[-134.6,15.24,-20.94,2.87,1.83,1.16],
    [-149.89,14.62,-20.8,2.22,2.63,2.52],[-149.9,13.18,-9.31,1.08,1.62,2.7],
    [-96.2,17.78,-17.91,2.68,1.19,.89],[-84.67,12.36,-6.98,1.81,1.62,1.05]
  ]){
    spur(x,y,z,rx,ry,rz);
    const o=new v(x,y+ry*.87,z);
    bush(o,1.3,true);
    for(let j=0;j<3;j++){
      const a=rand()*6.28;
      bush(new v(x+rx*.48*Math.cos(a),y+ry*.79,z+rz*.5*Math.sin(a)),.81+rand()*.54,j===1);
    }
  }
  for(let i=0;i<18;i++){
    const x=-149+i*1.04;
    bush(new v(x,12.07,-19.65+rand()*.6),1.2+rand()*.96,i%3===0);
  }
  for(let i=0;i<9;i++)bush(new v(-148.48,12.14,-18+i*1.29),1.48+rand()*.5,i%2===0);
  for(let i=0;i<8;i++)bush(new v(-114-i*1.8,12.14,-10.18+rand()),1.43+rand()*.73,i%3===0);
  for(const [x,y,z,r,k,trail=0] of tufts){
    bush(new v(x,y,z),r,k%3===0);
    for(let j=0;j<trail;j++)leaf(new v(x,y-.21*j,z),j%2?.44:2.72,.32,.02,-.39,.2,greens[2+j%2]);
  }

  // Only the small island inside the guest path gets this leaning date palm.
  function pathPalm(){
    const stem=t=>new v(-120+.65*t*t,12+5.05*t,-4.6-.38*Math.sin(t*Math.PI*.72));
    let prev;
    for(let i=0;i<=16;i++){
      const t=i/16,base=stem(t);
      for(const k of [1,.86]){
        const ring=[];
        for(let j=0;j<9;j++){
          const a=j*2*Math.PI/9,r=(.36-.16*t+.12*t**12)*k;
          ring.push(new v(base.x+Math.cos(a)*r,base.y+(1-k)*.46,base.z+Math.sin(a)*r));
        }
        if(prev)for(let j=0;j<9;j++){
          const h=(j+1)%9;
          quad(prev[j],prev[h],ring[h],ring[j],k===1?0xaf7140:0x815332,.95+.05*Math.sin(i*3));
        }
        prev=ring;
      }
    }
    const crown=stem(1);
    for(let i=0;i<17;i++){
      const a=i*2.4,tier=Math.floor(i/6),dx=Math.cos(a),dz=Math.sin(a);
      const length=3.38-.46*tier+rand()*.54,drop=-1.52+tier*1.12+rand()*.52;
      const col=[0x167347,0x399630,0x88bf2a][tier];
      function frond(t,side){
        const w=.54*Math.sin(Math.PI*t)**.68*side;
        return new v(crown.x+t*length*dx-w*dz,crown.y+t*drop+3.9*t*(1-t)-Math.abs(w)*.64,
          crown.z+t*length*dz+w*dx);
      }
      for(let j=0;j<14;j++){
        const t=j/14,u=(j+1)/14;
        for(const side of [-1,1]){
          // Sweep the outer edges forward, tapering the offset back to zero at the tip.
          const sweep=q=>q+.12*Math.sin(Math.PI*q);
          const gap=j>2&&j<13?.012:0;
          quad(frond(t,0),frond(u,0),frond(sweep(u),side),
            frond(sweep(t+gap),side),col,(side<0?.85:1.09)*(.81+.31*t));
        }
      }
    }
  }
  pathPalm();
  finish();
  // v0.248 gateway. Planted sandstone replaces the plain hill block (collision bed x -60..-49,
  // z -44..-8, top 24) and the green berm jamb beside the path. The flume tube is left untouched;
  // a ring of weathered lumps and a dark reveal form its rounded mouth on the north face.
  if(gate){
    const m=gate.mouth;
    // North face toward the trail corridor, west face toward the gully, east face behind the shops.
    cliff(-60,-8.05,-49,-8.05,8,24,1.25,6,1.1);
    cliff(-60,-44,-60,-8.05,8,24,.95,6,.9);
    cliff(-49,-8.05,-49,-30,8,24,.8,6,.9);
    finish();
    // Separate the old jamb from the hill so the imported return can replace it.
    for(const [a,b,top] of gate.jamb)cliff(a[0],a[1],b[0],b[1],8,top,.62,4,.95);
    const oldReturn=finish();
    parkAsset('PalmReturn',model=>{
      model.position.set(-46.7,8,-5.92);model.rotation.y=Math.PI/2;
      // Local bedding projection wraps onto the side return. Leave the shared
      // foliage material and original vertex-painted fallback intact.
      const stone=model.children.find(m=>m.isMesh&&m.name.includes('Honey'));
      if(stone){
        const loader=new T.TextureLoader();
        Promise.all(['HoneyWash','HoneyGrain','HoneyRelief'].map(name=>
          loader.loadAsync(new URL('./assets/'+name+'.png?v=0.278.0-dev',import.meta.url).href)
        )).then(([map,roughnessMap,normalMap])=>{
          for(const t of [map,roughnessMap,normalMap])t.wrapS=t.wrapT=T.RepeatWrapping;
          const pos=stone.geometry.attributes.position;
          const uv=new T.BufferAttribute(new Float32Array(pos.count*2),2);
          for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)+.38*pos.getZ(i))/4.8,pos.getY(i)/4.8);
          stone.geometry.setAttribute('uv',uv);
          stone.material=stone.material.clone();
          stone.material.setValues({map,normalMap,roughnessMap,roughness:1});
        }).catch(error=>console.warn('Keeping painted sandstone',error));
      }
      root.add(model);gate.fallback.removeFromParent();oldReturn.removeFromParent();oldReturn.geometry.dispose();
    });
    // Rounded mouth: lumps around the tube, kept just clear of its 1.75 radius.
    const lumps=18,ring=3.05;
    for(let k=0;k<lumps;k++){
      const a=k/lumps*Math.PI*2+rand()*.12,top=Math.sin(a)>.2;
      const r=ring+(rand()-.5)*.34,x=m.x+Math.cos(a)*r*1.06,y=m.y+Math.sin(a)*r*1.04;
      const s0=.9+rand()*.34;
      spur(x,y,m.z+.1+rand()*.35,s0*1.05,s0*.98,.95+rand()*.3);
      if(top&&rand()<.72)bush(new v(x,y+s0*.8,m.z+.2),.8+rand()*.45,rand()<.5);
    }
    // Keystone mass over the crown with a vine curtain, and a sill lump either side.
    spur(m.x,m.y+ring+.9,m.z+.15,1.7,1.05,1.1);
    bush(new v(m.x-.4,m.y+ring+1.95,m.z+.25),1.35,true);
    for(const sx of [-1,1]){
      spur(m.x+sx*(ring+1.1),m.y-.9,m.z+.2,1.25,1.5,1.0);
      bush(new v(m.x+sx*(ring+1.1),m.y+.65,m.z+.3),1.1,true);
    }
    for(let j=0;j<16;j++){
      const a=Math.PI*(.15+.7*j/15),p=new v(m.x+Math.cos(a)*(ring+.3),m.y+Math.sin(a)*(ring+.3),m.z+.65);
      leaf(p,Math.PI/2,.12,-.1,-1.1-rand()*1.3,.3,greens[2+j%4]);
    }
    // Dark reveal between the tube and the lumps, then a pale lip at the tube's edge.
    const rimRing=(r0,r1,z,col,k)=>{
      for(let i=0;i<28;i++){
        const a=i/28*Math.PI*2,b=(i+1)/28*Math.PI*2,C=Math.cos,S=Math.sin;
        quad(new v(m.x+C(a)*r0,m.y+S(a)*r0*1.06,z),new v(m.x+C(a)*r1,m.y+S(a)*r1*1.06,z),
          new v(m.x+C(b)*r1,m.y+S(b)*r1*1.06,z),new v(m.x+C(b)*r0,m.y+S(b)*r0*1.06,z),col,k);
      }
    };
    rimRing(1.68,2.5,m.z+.55,0x2a170f,1);
    rimRing(2.5,2.74,m.z+.62,0xf0bd7e,1);
    // Planted sandstone footings under each edge post of the gateway beam.
    for(const [x,z] of gate.piers){
      spur(x,8.55,z,1.15,.95,.95);
      bush(new v(x,9.3,z),1.1,true);
      for(let j=0;j<3;j++)bush(new v(x+(rand()-.5)*1.3,8.7,z+(rand()-.5)*1.2),.75+rand()*.4,j===1);
    }
    finish();
  }
}
