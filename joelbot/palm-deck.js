// Palm River launch deck: fitted anti-slip panels, joints and drains.
// One flat, single-material surface at the original deck height. The slab
// behind it, its silhouette and its collision are still the plain station bed.
import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.10.0';

// The slab top sits this far below the finish, so the two never share a plane.
export const DECK_FINISH=.012;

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
