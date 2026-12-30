// Palm River launch deck: fitted anti-slip panels, joints and drains.
// The rim and joists share its mesh. The walking surface stays flat.
import * as T from './vendor/three.module.min.js';
import {part,box} from './models.js?v=0.1565.0-dev';

// The slab top sits this far below the finish, so the two never share a plane.
const DECK_FINISH=.012;

const PANEL=[0xb3c8d3,0xbccfd8],MARGIN=0xc9d9e0,JOINT=0x557689,EDGE=0x83b9d9,SUMP=0x1f3b55,BAR=0x9cc3d8;
const TILE=.72; // metres per tread repeat

function treadMap(){
  const c=document.createElement('canvas');c.width=c.height=256;
  const x=c.getContext('2d');
  x.fillStyle='#f0f0f0';x.fillRect(0,0,256,256);
  // Two crossed pressed bars per repeat, clear of the tile border. Texel
  // (0,0) stays plain for the joints, margins and drains.
  for(const [u,v,turn] of [[64,64,1],[192,64,-1],[64,192,-1],[192,192,1]]){
    for(const [dy,tone] of [[5,'#c3c3c3'],[0,'#ffffff']]){
      x.save();x.translate(u,v+dy);x.rotate(turn*Math.PI/4);
      x.fillStyle=tone;x.beginPath();x.ellipse(0,0,41,9.5,0,0,Math.PI*2);x.fill();x.restore();
    }
  }
  const map=new T.CanvasTexture(c);
  map.name='Palm River deck tread';map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  return map;
}

// Retain the two box slots in the tower cutaway. The recessed pan and
// centre bearer leave room for the folded rim in the old .55-deep band.
export function palmDeckBed(root,b,O){
  const x=b.x-O;
  box(root,0xd9dee3,x,b.h-(b.thickness+DECK_FINISH)/2,b.z,b.w-.16,b.thickness-DECK_FINISH,b.d-.16);
  box(root,0x547f99,x,b.h-.47,b.z,.32,.16,b.d-.56);
}

function underframe(quad,x0,x1,z0,z1,y,bays){
  const dark=0x294965,web=0x497f9f,steel=0x87b6d2,edge=0xc7e2ec,sole=0x557e97;
  const face=(a,b,c,d,col)=>{
    const n=T.Triangle.getNormal(new T.Vector3(...a),new T.Vector3(...b),new T.Vector3(...c),new T.Vector3());
    quad([a,b,c,d],n.toArray(),col);
  };
  // Down from the lip, out from the slab. Recess the stair and turn
  // faces, returning to the original two-tone band on the blind sides.
  const flange=[[.41,.03,steel],[.49,.03,0x6998b4],[.55,-.025,sole],[.55,-.30,dark],[.39,-.30]];
  const open=[[DECK_FINISH,0,EDGE],[.055,.025,edge],[.10,.025,dark],[.12,-.045,0x325674],
    [.19,-.045,web],[.39,-.045,edge],...flange];
  // Same folds on both sides of every joint, even where the paint changes.
  const plain=open.map(([h,v,c])=>[h,v,h===.12||h===.19?0xd9dee3:c]);
  // Wind around the deck. Mitre each flange into the next at both ends.
  function rim(x,z,dx,dz,length,section){
    const at=(u,h,v)=>[x+dx*u+dz*v,y-h,z+dz*u-dx*v];
    const strip=(a,b,c,d,col)=>face(at(...a),at(...b),at(...c),at(...d),col);
    for(let i=1;i<section.length;i++){
      const [h,v,col]=section[i-1],[H,V]=section[i];
      strip([-v,h,v],[length+v,h,v],[length+V,H,V],[-V,H,V],col);
    }
    return strip;
  }
  const w=x1-x0,d=z1-z0;
  const north=rim(x0,z0,1,0,w,open),east=rim(x1,z0,0,1,d,open);
  rim(x1,z1,-1,0,w,plain);
  const west=rim(x0,z1,0,-1,d,plain);

  // Folded stiffeners seat on the web between the two lips.
  function fin(strip,u){
    strip([u-.09,.098,-.045],[u-.045,.098,.009],[u-.045,.413,.009],[u-.09,.413,-.045],sole);
    strip([u-.045,.098,.009],[u+.045,.098,.009],[u+.045,.413,.009],[u-.045,.413,.009],steel);
    strip([u+.045,.098,.009],[u+.09,.098,-.045],[u+.09,.413,-.045],[u+.045,.413,.009],dark);
  }
  // Wrap the existing .40 square post collar. Bevelled hex heads
  // sit inside the flange instead of floating clear of the steel.
  function plate(strip,u,dir,bolts=true){
    const a=u-dir*.014,b=u+dir*.57,c=u+dir*.64;
    const band=(l,r,v,V,col)=>{
      if(l>r){[l,r]=[r,l];[v,V]=[V,v]}
      strip([l,.098,v],[r,.098,V],[r,.413,V],[l,.413,v],col);
    };
    band(a,b,.014,.014,0x286783);band(b,c,.014,-.045,0x1e4b69);
    if(!bolts)return;
    for(const col of [.135,.43])for(const h of [.177,.333]){
      const hex=(r,v)=>Array.from({length:6},(_,i)=>{
        const t=i*Math.PI/3;return [u+dir*col+Math.cos(t)*r,h+Math.sin(t)*r,v];
      });
      const seat=hex(.054,.012),head=hex(.039,.029);
      for(let i=0;i<6;i++){
        const j=(i+1)%6;
        strip(seat[i],seat[j],head[j],head[i],i<3?dark:steel);
      }
      strip(head[0],head[1],head[2],head[3],edge);
      strip(head[3],head[4],head[5],head[0],edge);
    }
  }
  plate(north,w,-1);plate(east,0,1);
  plate(north,0,1);plate(west,d,-1,false);
  // Two stiffeners on the return, stopping at the top landing.
  for(let i=1;i<3;i++)fin(east,5.5*i/3);
  const channel=[[-.115,.39,dark],[-.115,.507,web],[-.075,.546,steel],[.075,.546,web],[.115,.507,dark],[.115,.39]];
  for(let i=1;i<bays;i++){
    const u=w*i/bays,x=x0+u;
    fin(north,u);
    if(2*i===bays)continue; // Full-depth centre bearer in palmDeckBed.
    for(let k=1;k<channel.length;k++){
      const [r,h,c]=channel[k-1],[R,H]=channel[k];
      face([x+r,y-h,z0+.26],[x+R,y-H,z0+.26],[x+R,y-H,z1-.26],[x+r,y-h,z1-.26],c);
    }
  }
}

export function palmDeck(root,b,O){
  const position=[],normal=[],color=[],uv=[],index=[],tint=new T.Color();
  const x0=b.x-O-b.w/2,x1=x0+b.w,z0=b.z-b.d/2,z1=z0+b.d,y=b.h;
  const quad=(points,n,c,tread)=>{
    const k=position.length/3;tint.set(c);
    for(const p of points){
      position.push(...p);normal.push(...n);color.push(tint.r,tint.g,tint.b);
      uv.push(tread?p[0]/TILE:0,tread?p[2]/TILE:0);
    }
    index.push(k,k+1,k+2,k,k+2,k+3);
  };
  const rect=(a,c,A,C,col,tread=false)=>
    quad([[a,y,c],[a,y,C],[A,y,C],[A,y,c]],[0,1,0],col,tread);
  // A bordered rectangle: four plain strips around a tread field.
  const panel=(a,c,A,C,col)=>{
    const m=.1;
    rect(a,c,A,c+m,MARGIN);rect(a,C-m,A,C,MARGIN);
    rect(a,c+m,a+m,C-m,MARGIN);rect(A-m,c+m,A,C-m,MARGIN);
    rect(a+m,c+m,A-m,C-m,col,true);
  };
  // Slotted trench, flush with the boots.
  const drain=(c,C)=>{
    const lip=.03,n=Math.round((x1-x0-.32)/.16),step=(x1-x0-.32)/n;
    rect(x0+.16,c,x1-.16,c+lip,EDGE);rect(x0+.16,C-lip,x1-.16,C,EDGE);
    for(let i=0;i<n;i++){
      const a=x0+.16+i*step;
      rect(a,c+lip,a+step*.62,C-lip,SUMP);rect(a+step*.62,c+lip,a+step,C-lip,BAR);
    }
  };
  // Steel perimeter flange, with a short skirt down to the slab.
  const f=.16,low=y-DECK_FINISH;
  rect(x0,z0,x1,z0+f,EDGE);rect(x0,z1-f,x1,z1,EDGE);
  rect(x0,z0+f,x0+f,z1-f,EDGE);rect(x1-f,z0+f,x1,z1-f,EDGE);
  quad([[x1,y,z0],[x0,y,z0],[x0,low,z0],[x1,low,z0]].reverse(),[0,0,-1],EDGE);
  quad([[x0,y,z1],[x0,low,z1],[x1,low,z1],[x1,y,z1]],[0,0,1],EDGE);
  quad([[x0,y,z0],[x0,low,z0],[x0,low,z1],[x0,y,z1]],[-1,0,0],EDGE);
  quad([[x1,y,z1],[x1,low,z1],[x1,low,z0],[x1,y,z0]],[1,0,0],EDGE);
  // Drains: behind the rear rail and across the feet of the three launches.
  const rear=z0+f+.2,front=z1-.72;
  drain(z0+f,rear);drain(front,front+.2);
  // Two-metre bays line up with the four-metre launch trays.
  const j=.035,bays=Math.round(b.w/2);
  const field=(c,C,rows,shift)=>{
    const d=(C-c-j*(rows+1))/rows;
    for(let r=0;r<=rows;r++)rect(x0+f,c+r*(d+j),x1-f,c+r*(d+j)+j,JOINT);
    for(let r=0;r<rows;r++){
      const t=c+j+r*(d+j);
      for(let i=0;i<bays;i++){
        const a=i?x0+i*b.w/bays+j/2:x0+f,A=i<bays-1?x0+(i+1)*b.w/bays-j/2:x1-f;
        if(i)rect(a-j,t,a,t+d,JOINT);
        if(shift)rect(a,t,A,t+d,MARGIN);
        else panel(a,t,A,t+d,PANEL[(i+r)%2]);
      }
    }
  };
  field(rear,front,3,false);field(front+.2,z1-f,1,true);
  underframe(quad,x0,x1,z0,z1,y,bays);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(index);
  const deck=part(root,geo,0xffffff);
  deck.name='Palm River launch deck finish';
  deck.material=deck.material.clone();
  deck.material.vertexColors=true;deck.material.map=treadMap();
  deck.castShadow=false;
  return deck;
}
