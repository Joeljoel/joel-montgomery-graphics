// Tutorial board artwork: one sequential side-view diagram per lesson.
// Pure 2D canvas painting. The caller repaints only when the bindings change.
// Every diagram is H units tall, W units wide, and reads left to right.
const H=500,TAU=Math.PI*2;
const NAVY='#0e3350',DEEP='#092238',EDGE='#071b2d',MID='#2b6687',SKY='#7cc9f0',FAR='#3f8fbd',PALE='#c5eaff';
const GOLD='#ffd04e',WHITE='#ffffff',INK='#10293d',ENEMY='#ff7d66';
const face='system-ui';

function trace(c,points){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
}
function pill(c,x,y,w,h,r){c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r)}

// Joint angles are degrees from straight down, positive towards the direction
// of travel. Elbows and knees add to the limb above. Rotation turns the figure.
const POSES={
  stand:{lean:0,arms:[[12,14],[-14,14]],legs:[[8,-8],[-10,0]]},
  run:{lean:14,arms:[[-62,82],[52,72]],legs:[[58,-52],[-30,-62]]},
  leap:{lean:6,arms:[[-58,66],[104,52]],legs:[[66,-74],[-22,-62]]},
  spin:{lean:0,arms:[[88,4],[-88,-4]],legs:[[10,-12],[-14,-14]]},
  crouch:{lean:26,arms:[[-34,62],[36,40]],legs:[[92,-126],[62,-118]]},
  slide:{lean:-34,arms:[[-46,-12],[62,30]],legs:[[82,-6],[62,18]]},
  pound:{lean:0,arms:[[150,12],[-150,-12]],legs:[[8,-4],[-10,2]]},
  reach:{lean:0,arms:[[172,4],[-14,8]],legs:[[8,-6],[-12,-6]]}
};
// x,y is the hip. s is roughly the standing height.
function joelbot(c,x,y,s,name,turn=0){
  const p=POSES[name],rad=Math.PI/180;
  c.save();c.translate(x,y);c.rotate(turn*rad);c.scale(s,s);c.lineCap=c.lineJoin='round';
  const step=([px,py],a,l)=>[px+Math.sin(a*rad)*l,py+Math.cos(a*rad)*l];
  const up=([px,py],l)=>step([px,py],180-p.lean,l);
  const rim=(w,color,points)=>{
    trace(c,points);c.lineWidth=w+.045;c.strokeStyle=EDGE;c.stroke();
    c.lineWidth=w;c.strokeStyle=color;c.stroke();
  };
  const neck=up([0,0],.27);
  function arm(i,color,hand){
    const [a,b]=p.arms[i],from=up([0,0],.21),mid=step(from,a,.13),end=step(mid,a+b,.12);
    rim(.075,color,[from,mid,end]);
    c.beginPath();c.arc(...end,.062,0,TAU);c.lineWidth=.024;c.fillStyle=hand;c.strokeStyle=EDGE;c.fill();c.stroke();
  }
  function leg(i,color,boot){
    const [a,b]=p.legs[i],hip=[i?-.035:.035,-.01],knee=step(hip,a,.14),foot=step(knee,a+b,.13);
    rim(.085,color,[hip,knee,foot]);
    c.save();c.translate(...foot);c.rotate(-(a+b)*rad*.85);
    c.beginPath();c.roundRect(-.075,-.05,.215,.115,.045);
    c.lineWidth=.024;c.fillStyle=boot;c.strokeStyle=EDGE;c.fill();c.stroke();c.restore();
  }
  arm(1,FAR,FAR);leg(1,FAR,FAR);
  leg(0,SKY,PALE);
  // Tapered chassis with the round lamp housing of the real suit.
  c.save();c.rotate(p.lean*rad);
  c.beginPath();c.moveTo(-.075,.035);c.lineTo(.075,.035);c.lineTo(.125,-.2);c.quadraticCurveTo(.1,-.27,0,-.27);c.quadraticCurveTo(-.1,-.27,-.125,-.2);c.closePath();
  c.lineWidth=.026;c.fillStyle=SKY;c.strokeStyle=EDGE;c.fill();c.stroke();c.restore();
  arm(0,SKY,PALE);
  // Broad helmet, dark wraparound visor, two bright eyes and an ear disc.
  const [hx,hy]=step(neck,180-p.lean*.6,.165);
  c.save();c.translate(hx,hy);c.rotate(p.lean*rad*.35);
  c.lineWidth=.028;c.strokeStyle=EDGE;
  c.beginPath();c.roundRect(-.235,-.185,.47,.365,.13);c.fillStyle=SKY;c.fill();c.stroke();
  c.beginPath();c.roundRect(-.05,-.125,.275,.245,.08);c.fillStyle=EDGE;c.fill();
  c.fillStyle=WHITE;
  for(const ex of [.055,.15]){c.beginPath();c.roundRect(ex-.021,-.065,.042,.12,.02);c.fill()}
  c.beginPath();c.arc(-.135,0,.062,0,TAU);c.fillStyle=PALE;c.fill();c.stroke();
  c.restore();c.restore();
}
function whirl(c,x,y,s){
  // Spin streaks, open at the front so the silhouette still reads.
  c.save();c.lineCap='round';c.strokeStyle=WHITE;
  for(const [dy,rx,w] of [[-.3,.4,.03],[-.14,.5,.045],[.04,.4,.03]]){
    c.lineWidth=w*s;c.beginPath();c.ellipse(x,y+dy*s,rx*s,.11*s,0,.12*Math.PI,.88*Math.PI);c.stroke();
    c.beginPath();c.ellipse(x,y+dy*s,rx*s,.11*s,0,1.06*Math.PI,1.3*Math.PI);c.stroke();
  }
  c.restore();
}
function speed(c,x,y,n=3,gap=36){
  c.save();c.strokeStyle=PALE;c.lineWidth=8;c.lineCap='round';
  for(let i=0;i<n;i++){trace(c,[[x-(i%2?22:0),y+i*gap],[x-58-(i%2?0:10),y+i*gap]]);c.stroke()}
  c.restore();
}
function enemy(c,x,y,s=1){
  c.save();c.translate(x,y);c.scale(s,s);c.lineWidth=5;c.strokeStyle=EDGE;c.fillStyle=ENEMY;
  for(const f of [-26,26]){c.beginPath();c.roundRect(f-18,-16,36,18,8);c.fill();c.stroke()}
  c.beginPath();c.roundRect(-52,-98,104,86,34);c.fill();c.stroke();
  c.fillStyle=EDGE;c.beginPath();c.roundRect(-42,-74,66,34,15);c.fill();
  c.fillStyle=WHITE;for(const e of [-28,-4]){c.beginPath();c.arc(e+4,-57,7,0,TAU);c.fill()}
  c.restore();
}
function burst(c,x,y,r=46){
  const points=[];
  for(let i=0;i<16;i++){const a=i*TAU/16,q=i%2?r*.5:r;points.push([x+Math.cos(a)*q,y+Math.sin(a)*q])}
  trace(c,points);c.closePath();c.fillStyle=GOLD;c.strokeStyle=EDGE;c.lineWidth=5;c.fill();c.stroke();
}
// One curved motion path with a solid head. The keycap is laid over it.
function arrow(c,x0,y0,qx,qy,x1,y1){
  const a=Math.atan2(y1-qy,x1-qx),tip=([u,v])=>[x1+Math.cos(a)*u-Math.sin(a)*v,y1+Math.sin(a)*u+Math.cos(a)*v];
  c.save();c.lineCap=c.lineJoin='round';c.strokeStyle=c.fillStyle=GOLD;c.lineWidth=13;
  const [bx,by]=tip([-20,0]);
  c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(qx,qy,bx,by);c.stroke();
  trace(c,[[2,0],[-34,-25],[-34,25]].map(tip));c.closePath();c.lineWidth=6;c.fill();c.stroke();
  c.restore();
}
function words(c,text,x,y,size,color=WHITE,max=400){
  c.textAlign='center';c.textBaseline='middle';c.font=`900 ${size}px ${face}`;c.fillStyle=color;c.fillText(text,x,y,max);
}
// White keycap. "A / B" bindings are alternatives, so the second is "or B".
function key(c,x,y,label,hold='',max=212){
  const [main,...rest]=label.split(' / '),alt=rest.length?'or '+rest.join(' or '):'';
  let size=main.length===1?72:50,small=34;
  const fit=(text,px,weight)=>{c.font=`${weight} ${px}px ${face}`;return c.measureText(text).width};
  while(size>30&&fit(main,size,900)>max-34)size-=2;
  while(small>24&&fit(alt,small,800)>max-34)small-=1;
  const w=Math.min(max,Math.max(104,fit(main,size,900)+44,alt?fit(alt,small,800)+40:0)),h=alt?112:86;
  pill(c,x,y+9,w+8,h+8,22);c.fillStyle=EDGE;c.fill();
  pill(c,x,y+8,w,h,18);c.fillStyle='#a9c0cf';c.fill();
  pill(c,x,y,w,h,18);c.fillStyle=WHITE;c.fill();
  words(c,main,x,alt?y-19:y+2,size,INK,w-26);
  if(alt){c.font=`800 ${small}px ${face}`;c.fillText(alt,x,y+31,w-22)}
  if(hold){
    c.font=`900 36px ${face}`;
    const q=c.measureText(hold).width+34;
    pill(c,x,y-h/2-25,q,46,14);c.fillStyle=GOLD;c.strokeStyle=EDGE;c.lineWidth=5;c.fill();c.stroke();
    words(c,hold,x,y-h/2-23,36,INK);
  }
}
function ground(c,x0,x1,y=438){
  c.fillStyle=MID;c.fillRect(x0,y,x1-x0,H-y);c.fillStyle=SKY;c.fillRect(x0,y,x1-x0,8);
}
function water(c,x0,x1,y){
  c.fillStyle='#14577a';c.fillRect(x0,y,x1-x0,H-y);
  c.strokeStyle=PALE;c.lineWidth=7;c.beginPath();c.moveTo(x0,y);
  for(let x=x0;x<x1;x+=48)c.quadraticCurveTo(x+12,y-14,x+24,y),c.quadraticCurveTo(x+36,y+14,x+48,y);
  c.stroke();
}
function bars(c,x,y0,y1){
  c.strokeStyle=PALE;c.lineWidth=9;
  for(const u of [-24,0,24]){trace(c,[[x+u,y0],[x+u,y1]]);c.stroke()}
  for(let y=y0+30;y<y1-10;y+=44){trace(c,[[x-30,y],[x+30,y]]);c.stroke()}
  c.fillStyle=GOLD;c.fillRect(x-40,y1-8,80,16);
}

const S=196,FLOOR=438,HIP=FLOOR-62;
// The wall boards are seen from further away: grow a scene up from its floor.
function enlarge(c,k){c.translate(0,FLOOR);c.scale(k,k);c.translate(0,-FLOOR)}
const DIAGRAMS={
  'JUMP'(c,n,W){
    water(c,300,W-270,474);ground(c,0,310);ground(c,W-290,W);
    speed(c,86,300);joelbot(c,150,HIP,S,'run');
    arrow(c,222,268,290,166,480,160);key(c,318,206,n.jump);
    joelbot(c,584,222,S,'leap');
    arrow(c,692,190,812,214,832,404);
  },
  'DOUBLE JUMP'(c,n,W){
    ground(c,0,W);speed(c,72,300);joelbot(c,136,HIP,S,'run');
    arrow(c,204,288,250,226,452,214);key(c,306,248,n.jump);
    joelbot(c,556,286,S,'leap');
    arrow(c,640,196,690,96,W-32,62);key(c,766,118,n.jump);
  },
  'HOVER'(c,n,W){
    water(c,240,W-190,474);ground(c,0,250);ground(c,W-200,W);
    joelbot(c,84,HIP,S,'run');
    arrow(c,144,276,190,196,348,186);key(c,248,226,n.jump,'',176);
    joelbot(c,446,232,S,'spin');whirl(c,446,232,S);
    arrow(c,560,206,800,218,W-92,400);key(c,696,222,n.spin,'HOLD');
  },
  'SLIDE'(c,n,W){
    ground(c,0,W);speed(c,76,300);joelbot(c,144,HIP,S,'run');words(c,'RUN',150,466,36);
    arrow(c,226,300,330,236,474,330);key(c,344,262,n.dive);
    speed(c,494,376,2);bars(c,650,26,268);joelbot(c,606,404,S*.86,'slide');
    arrow(c,752,392,820,392,W-40,392);
  },
  'DIVE'(c,n,W){
    water(c,0,W,216);ground(c,0,W,470);
    joelbot(c,120,232,S,'stand');c.fillStyle='rgba(20,87,122,.62)';c.fillRect(20,220,210,120);
    arrow(c,196,190,360,180,430,336);key(c,344,206,n.dive);
    bars(c,620,40,290);joelbot(c,540,382,S*.92,'reach',98);
    arrow(c,772,378,874,366,886,250);
  },
  'ATTACK'(c,n,W){
    ground(c,0,W);c.fillStyle=SKY;c.fillRect(414,132,6,284);
    joelbot(c,136,HIP,S*.96,'spin');whirl(c,136,HIP,S*.96);burst(c,254,350);enemy(c,340,FLOOR);
    key(c,292,196,n.spin);
    arrow(c,466,416,470,190,600,160);key(c,516,250,n.jump,'',160);
    joelbot(c,676,204,S*.92,'pound');
    arrow(c,736,196,846,190,846,300);key(c,842,176,n.dive,'',180);
    enemy(c,846,FLOOR);burst(c,846,332,40);
  },
  'LONG SPIN'(c,n,W){
    enlarge(c,1.24);ground(c,0,W);joelbot(c,96,HIP,S,'stand');
    arrow(c,164,322,300,322,444,322);key(c,294,322,n.spin,'HOLD');
    joelbot(c,552,HIP,S,'spin');whirl(c,552,HIP,S);
    arrow(c,652,268,810,150,990,276);
    burst(c,694,352,42);enemy(c,774,FLOOR);burst(c,878,352,42);enemy(c,958,FLOOR);
  },
  'CORKSCREW'(c,n,W){
    ground(c,0,W);joelbot(c,96,HIP,S*.94,'run');
    arrow(c,150,276,190,200,358,190);key(c,248,226,n.jump,'',180);
    joelbot(c,438,254,S*.94,'leap');
    arrow(c,512,190,600,160,716,176);key(c,612,176,n.spin,'',190);
    joelbot(c,806,236,S*.94,'spin');whirl(c,806,236,S*.94);
    arrow(c,906,170,1010,120,1090,186);key(c,990,150,n.dive,'',180);
    const x=1130,y=262;joelbot(c,x,y,S*.86,'reach',158);
    c.save();c.strokeStyle=WHITE;c.lineCap='round';
    for(const [u,v,r] of [[-14,-46,62],[4,0,74],[22,48,58]]){c.lineWidth=9;c.beginPath();c.ellipse(x+u,y+v,r,18,.3,.1*Math.PI,.9*Math.PI);c.stroke()}
    c.restore();enemy(c,1226,FLOOR+8,.9);burst(c,1190,364,32);
  },
  'SLIDE ATTACK'(c,n,W){
    enlarge(c,1.24);ground(c,0,W);speed(c,86,300);joelbot(c,150,HIP,S,'run');words(c,'RUN',150,464,34);
    arrow(c,222,300,350,250,478,338);key(c,350,286,n.dive,'TAP');
    speed(c,540,376,2);joelbot(c,646,400,S*.96,'slide');
    burst(c,816,388);enemy(c,910,FLOOR);arrow(c,774,300,880,226,990,300);
  },
  // Still, dive held, then jump before letting go. There is no charge time.
  'CROUCH JUMP'(c,n,W){
    enlarge(c,1.2);ground(c,0,W);joelbot(c,110,HIP,S,'stand');words(c,'STAND STILL',124,464,32,WHITE,210);
    arrow(c,176,330,290,330,410,330);key(c,290,330,n.dive,'HOLD',186);
    joelbot(c,494,400,S,'crouch');
    arrow(c,566,350,690,350,806,250);key(c,672,322,n.jump,'TAP',186);
    // The held button carries on underneath the jump press.
    c.fillStyle=GOLD;c.beginPath();c.roundRect(240,449,528,30,10);c.fill();words(c,'KEEP HOLDING',504,465,27,INK);
    joelbot(c,880,238,S,'leap');
    c.save();c.strokeStyle=PALE;c.lineWidth=9;c.lineCap='round';
    for(const [x,y] of [[842,346],[880,362],[918,346]]){trace(c,[[x,y],[x,y+54]]);c.stroke()}
    c.restore();arrow(c,1006,386,1006,260,1006,124);
  }
};

export function paintTutorialSign(ctx,width,height,title,names,optional=false){
  const k=height/H,W=width/k;
  ctx.setTransform(k,0,0,k,0,0);
  ctx.fillStyle=optional?DEEP:NAVY;ctx.fillRect(0,0,W,H);
  ctx.save();DIAGRAMS[title](ctx,names,W);ctx.restore();
  ctx.textAlign='left';ctx.textBaseline='middle';ctx.font=`900 62px ${face}`;ctx.fillStyle=WHITE;
  ctx.fillText(title,30,58,W*.58);
  // Gold trim marks a lesson, pale teal an optional technique, as before.
  ctx.fillStyle=optional?'#98cfcc':GOLD;ctx.fillRect(0,0,W,11);ctx.fillRect(0,H-11,W,11);
  ctx.setTransform(1,0,0,1,0,0);
}
