'use strict';
// Wheel art for the two new secondaries, painted once at runtime on a 256px
// canvas, then cached as a data URL. The shield is a true projection of
// the in-game hex-panel shell (same lattice, light from upper left, fresnel
// rim). The jetpack follows the glossy toy finish of the Pop Star render.
// No downloaded art. Returns '' where no canvas exists, such as in Node.
const SecondaryGearIcons=(()=>{
  const cache=new Map(),S=256;
  function canvas(){
    if(typeof document==='undefined')return null;
    const c=document.createElement('canvas');c.width=c.height=S;
    const g=c.getContext('2d');
    if(g&&!g.roundRect)g.roundRect=function(x,y,w,h,r){
      r=Math.min(r,w/2,h/2);
      this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);
      this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath();
    };
    return g?{c,g}:null;
  }
  const rgba=(r,g,b,a)=>`rgba(${r|0},${g|0},${b|0},${Math.max(0,Math.min(1,a)).toFixed(3)})`;
  const mix=(a,b,t)=>a+(b-a)*t;
  function shield(g){
    const cx=128,cy=118,R=92;
    // Light and view. Yaw and pitch give the three-quarter look of the renders.
    const yaw=-.42,pitch=.3,L=[-.55,.62,.56];
    const ln=Math.hypot(...L);L[0]/=ln;L[1]/=ln;L[2]/=ln;
    function view(x,y,z){
      const c=Math.cos(yaw),s=Math.sin(yaw);
      let X=c*x+s*z,Z=-s*x+c*z;
      const cp=Math.cos(pitch),sp=Math.sin(pitch);
      const Y=cp*y-sp*Z;Z=sp*y+cp*Z;
      return [X,Y,Z];
    }
    function sphere(u,v){
      const lon=u/(2.55*1.15),lat=v/(2.9*1.15);
      const cl=Math.cos(lat);
      return [cl*Math.sin(lon),Math.sin(lat),cl*Math.cos(lon)];
    }
    // Outer bloom.
    let grad=g.createRadialGradient(cx,cy,R*.6,cx,cy,R*1.32);
    grad.addColorStop(0,rgba(40,170,255,.0));grad.addColorStop(.55,rgba(40,170,255,.28));grad.addColorStop(1,rgba(40,170,255,0));
    g.fillStyle=grad;g.beginPath();g.arc(cx,cy,R*1.32,0,7);g.fill();
    // The far wall seen through the near one.
    grad=g.createRadialGradient(cx-24,cy-28,8,cx,cy,R);
    grad.addColorStop(0,rgba(120,220,255,.34));grad.addColorStop(.6,rgba(20,80,220,.42));grad.addColorStop(1,rgba(10,40,160,.62));
    g.fillStyle=grad;g.beginPath();g.ellipse(cx,cy,R,R*1.04,0,0,7);g.fill();
    // Hex panels, back to front.
    const cells=[];
    const H=Math.sqrt(3);
    for(let j=-9;j<=9;j++)for(let i=-12;i<=12;i++){
      const u=i+(j&1?.5:0),v=j*H/2;
      const c=sphere(u,v);
      if(Math.abs(c[1])>.96)continue;
      const w=view(...c);
      if(w[2]<-.05)continue;
      const corners=[];
      for(let k=0;k<6;k++){
        const a=Math.PI/6+k*Math.PI/3,r=.5/Math.cos(Math.PI/6)*.88;
        const p=view(...sphere(u+r*Math.cos(a),v+r*Math.sin(a)));
        corners.push([cx+p[0]*R,cy-p[1]*R*1.04,p[2]]);
      }
      cells.push({w,corners,id:(Math.sin(i*127.1+j*311.7)*43758.5453)%1});
    }
    cells.sort((a,b)=>a.w[2]-b.w[2]);
    for(const {w,corners,id} of cells){
      const n=w,lam=Math.max(0,n[0]*L[0]+n[1]*L[1]+n[2]*L[2]);
      const fres=Math.pow(1-Math.max(0,n[2]),2.2);
      const hue=Math.abs(id);
      g.beginPath();
      corners.forEach(([x,y],k)=>k?g.lineTo(x,y):g.moveTo(x,y));
      g.closePath();
      const fill=g.createLinearGradient(corners[3][0],corners[3][1],corners[0][0],corners[0][1]);
      const a=.16+.3*fres+.12*hue;
      fill.addColorStop(0,rgba(mix(20,60,lam),mix(90,200,lam),255,a));
      fill.addColorStop(1,rgba(mix(80,200,lam),mix(190,245,lam),255,a+.12*lam));
      g.fillStyle=fill;g.fill();
      g.lineWidth=1.6+1.6*fres;g.lineJoin='round';
      g.strokeStyle=rgba(mix(90,230,lam),mix(210,252,lam),255,.45+.5*fres);
      g.stroke();
    }
    // Fresnel rim and an inner seam, matched to the visor cyan.
    g.save();
    g.shadowColor='rgba(70,230,255,.9)';g.shadowBlur=14;
    g.lineWidth=5;g.strokeStyle='rgba(120,240,255,.95)';
    g.beginPath();g.ellipse(cx,cy,R,R*1.04,0,0,7);g.stroke();
    g.restore();
    g.lineWidth=1.5;g.strokeStyle='rgba(235,252,255,.85)';
    g.beginPath();g.ellipse(cx,cy,R-4,R*1.04-4,0,Math.PI*.95,Math.PI*1.55);g.stroke();
    // Soft specular bloom, upper left.
    grad=g.createRadialGradient(cx-38,cy-46,2,cx-38,cy-46,46);
    grad.addColorStop(0,rgba(255,255,255,.85));grad.addColorStop(.35,rgba(220,250,255,.32));grad.addColorStop(1,rgba(220,250,255,0));
    g.fillStyle=grad;g.beginPath();g.ellipse(cx-38,cy-46,46,34,-.6,0,7);g.fill();
    // Boot emitter halo with its three charge arcs.
    const hy=cy+R*1.04-6;
    g.save();
    g.shadowColor='rgba(60,210,255,.9)';g.shadowBlur=10;g.lineCap='round';
    for(let k=0;k<3;k++){
      const a0=Math.PI*(.15+k*2/3),a1=a0+Math.PI*.56;
      g.lineWidth=7;g.strokeStyle=k===1?'rgba(235,252,255,.95)':'rgba(90,220,255,.95)';
      g.beginPath();g.ellipse(cx,hy,66,15,0,a0,a1);g.stroke();
    }
    g.restore();
  }
  function capsule(g,x,y,w,h,body){
    const r=w/2;
    g.save();
    g.beginPath();g.roundRect(x,y,w,h,r);g.clip();
    let grad=g.createLinearGradient(x,0,x+w,0);
    for(const [t,c] of body)grad.addColorStop(t,c);
    g.fillStyle=grad;g.fillRect(x,y,w,h);
    // Underside occlusion and a long gloss stripe.
    grad=g.createLinearGradient(0,y,0,y+h);
    grad.addColorStop(0,'rgba(255,255,255,.25)');grad.addColorStop(.4,'rgba(255,255,255,0)');grad.addColorStop(1,'rgba(6,20,48,.35)');
    g.fillStyle=grad;g.fillRect(x,y,w,h);
    grad=g.createLinearGradient(x+w*.18,0,x+w*.42,0);
    grad.addColorStop(0,'rgba(255,255,255,0)');grad.addColorStop(.5,'rgba(255,255,255,.85)');grad.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=grad;g.fillRect(x+w*.18,y+r*.55,w*.24,h-r*1.4);
    g.restore();
    g.lineWidth=2.5;g.strokeStyle='rgba(8,26,58,.55)';
    g.beginPath();g.roundRect(x,y,w,h,r);g.stroke();
  }
  function band(g,x,y,w,h,top,bottom){
    const grad=g.createLinearGradient(x,0,x+w,0);
    grad.addColorStop(0,bottom);grad.addColorStop(.32,top);grad.addColorStop(.5,'#fff7e8');grad.addColorStop(.62,top);grad.addColorStop(1,bottom);
    g.fillStyle=grad;g.beginPath();g.roundRect(x-2,y,w+4,h,h/2);g.fill();
    g.lineWidth=1.5;g.strokeStyle='rgba(90,30,0,.45)';g.stroke();
  }
  function stream(g,x,y,len,w0,w1,lean){
    // Tapered column: icy blue body, white core, frayed foam edge.
    const x1=x+lean,y1=y+len;
    g.save();
    g.beginPath();
    g.moveTo(x-w0/2,y);
    g.bezierCurveTo(x-w0/2,y+len*.4,x1-w1/2,y1-len*.35,x1-w1/2,y1);
    g.lineTo(x1+w1/2,y1);
    g.bezierCurveTo(x1+w1/2,y1-len*.35,x+w0/2,y+len*.4,x+w0/2,y);
    g.closePath();
    let grad=g.createLinearGradient(0,y,0,y1);
    grad.addColorStop(0,'rgba(170,230,255,.95)');grad.addColorStop(.7,'rgba(120,205,255,.72)');grad.addColorStop(1,'rgba(120,205,255,0)');
    g.fillStyle=grad;g.fill();
    g.clip();
    grad=g.createLinearGradient(x-w1/2,0,x+w1/2,0);
    grad.addColorStop(0,'rgba(255,255,255,0)');grad.addColorStop(.5,'rgba(255,255,255,.95)');grad.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=grad;g.globalAlpha=.9;
    g.fillRect(x-w1/2+lean*.4,y,w1,len*.85);
    // Pressure streaks moving down the column.
    g.globalAlpha=.55;g.strokeStyle='#ffffff';g.lineCap='round';
    for(let k=0;k<5;k++){
      const t=.12+k*.17,sx=x+lean*t+(k%2?-1:1)*w0*.18*(1+t);
      g.lineWidth=2.2-k*.25;
      g.beginPath();g.moveTo(sx,y+len*t);g.lineTo(sx+lean*.08,y+len*(t+.1));g.stroke();
    }
    g.restore();
    // Spray: soft beads breaking off the end.
    for(let k=0;k<11;k++){
      const a=k*2.39996,d=6+k*2.6,bx=x1+Math.cos(a)*d*.9,by=y1-4+Math.abs(Math.sin(a))*d*.55;
      const r=4.2-k*.26;
      const b=g.createRadialGradient(bx-r*.3,by-r*.35,0,bx,by,r);
      b.addColorStop(0,'rgba(255,255,255,.98)');b.addColorStop(.6,'rgba(170,228,255,.75)');b.addColorStop(1,'rgba(120,200,255,0)');
      g.fillStyle=b;g.beginPath();g.arc(bx,by,r,0,7);g.fill();
    }
  }
  function jet(g){
    // Shadowed backplate first, then tanks, then the water in front.
    const lx=62,rx=134,top=34,w=60,h=118;
    // Spine and harness plate.
    g.save();
    let grad=g.createLinearGradient(100,0,156,0);
    grad.addColorStop(0,'#0d2c52');grad.addColorStop(.5,'#2a5f97');grad.addColorStop(1,'#0d2c52');
    g.fillStyle=grad;g.beginPath();g.roundRect(98,52,60,86,16);g.fill();
    g.lineWidth=2;g.strokeStyle='rgba(4,14,34,.6)';g.stroke();
    g.restore();
    const shell=[[0,'#7e9bb7'],[.22,'#dff0fb'],[.48,'#ffffff'],[.78,'#b8d0e4'],[1,'#6f8ca9']];
    capsule(g,lx,top,w,h,shell);
    capsule(g,rx,top,w,h,shell);
    // Orange collars in the wheel palette, cyan water windows.
    for(const x of [lx,rx]){
      band(g,x,top+20,w,11,'#ff9a3a','#c44b06');
      band(g,x,top+h-30,w,11,'#ff9a3a','#c44b06');
      const wg=g.createLinearGradient(0,top+38,0,top+h-36);
      wg.addColorStop(0,'rgba(20,215,240,.25)');wg.addColorStop(.35,'rgba(20,215,240,.9)');wg.addColorStop(1,'rgba(0,120,210,.95)');
      g.fillStyle=wg;g.beginPath();g.roundRect(x+w*.62,top+38,9,h-76,4.5);g.fill();
      g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.roundRect(x+w*.62+2,top+42,3,h-90,1.5);g.fill();
    }
    // Pressure gauge on the spine, like the Pop Star badge.
    const gx=128,gy=96;
    grad=g.createRadialGradient(gx-5,gy-6,2,gx,gy,20);
    grad.addColorStop(0,'#2b7fd0');grad.addColorStop(1,'#0b2a55');
    g.fillStyle='#ffb347';g.beginPath();g.arc(gx,gy,22,0,7);g.fill();
    g.fillStyle=grad;g.beginPath();g.arc(gx,gy,18,0,7);g.fill();
    // Droplet emblem.
    g.beginPath();g.moveTo(gx,gy-12);
    g.bezierCurveTo(gx+3,gy-6,gx+9,gy-1,gx+9,gy+4);
    g.arc(gx,gy+4,9,0,Math.PI);
    g.bezierCurveTo(gx-9,gy-1,gx-3,gy-6,gx,gy-12);
    grad=g.createLinearGradient(gx-9,gy-12,gx+9,gy+13);
    grad.addColorStop(0,'#e9ffff');grad.addColorStop(1,'#3fd6f5');
    g.fillStyle=grad;g.fill();
    g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.ellipse(gx-3,gy+2,2,3.5,-.4,0,7);g.fill();
    // Nozzles.
    const nozzle=(x)=>{
      const nx=x+w/2,ny=top+h-6;
      let ng=g.createLinearGradient(nx-15,0,nx+15,0);
      ng.addColorStop(0,'#1a3656');ng.addColorStop(.45,'#6f93b8');ng.addColorStop(1,'#13283f');
      g.fillStyle=ng;
      g.beginPath();g.moveTo(nx-14,ny);g.lineTo(nx+14,ny);g.lineTo(nx+10,ny+20);g.lineTo(nx-10,ny+20);g.closePath();g.fill();
      g.fillStyle='#ff8a2a';g.beginPath();g.ellipse(nx,ny+20,11,4,0,0,7);g.fill();
      g.fillStyle='#0a1d33';g.beginPath();g.ellipse(nx,ny+20,7,2.4,0,0,7);g.fill();
      return [nx,ny+21];
    };
    const [ax,ay]=nozzle(lx),[bx,by]=nozzle(rx);
    stream(g,ax,ay,70,13,30,-7);
    stream(g,bx,by,70,13,30,7);
  }
  function paint(id){
    const k=canvas();
    if(!k)return '';
    const {c,g}=k;
    g.clearRect(0,0,S,S);
    if(id==='shield')shield(g);else if(id==='jet')jet(g);else return '';
    try{return c.toDataURL('image/png')}catch{return ''}
  }
  return {
    get(id){
      if(!cache.has(id)){const url=paint(id);if(!url)return '';cache.set(id,url)}
      return cache.get(id);
    }
  };
})();
if(typeof module!=='undefined')module.exports={SecondaryGearIcons};
