import {C,mason,face,lathe,building,tiles,chimney,clock,lantern,cypress,olive,limed,chance,rake} from './tutorial-italian.js?v=0.1438.0-dev';

// The mill's dry side: a small hill town between the ticket reader and the
// arena. Buildings are cut and roofed by tutorial-italian.js. This file only
// composes them on the existing beds. Coordinates are park-local.
const milk=0xffedce,cream=0xf1d8ae,butter=0xf5bd72,peach=0xed996f,rose=0xc95342,
  clay=0xad4b36,sea=0x228d88,deep=0x185370,ink=0x153951,sky=0x6acbd2,
  blue=0x358b9e,honey=0xffb43c,wood=0x99503a,leaf=0x378451,light=0x89bd40;
const pi=Math.PI;
const chalk=0xfff3d9,stone=0xe9c79b,ochre=0xeab164,cotto=0xbf5639;
const FRUIT=[0xf0892c,0xf4cf52,0xd8432f,0x86ad4c],BLOOMS=[0xe2543f,0xf6e2c4,0xf0a04f,0xd77a9c],POTS=[0x2f8f99,0xf1e3c6,0xf0aa3c,0xc25c3e];

// A filled octagon from three quads, for small enamel or flower details.
function button(f,u,y,r,d,c){
  const p=j=>f.at(u+r*Math.cos(j*pi/4),y+r*Math.sin(j*pi/4),d);
  for(let j=1;j<7;j+=2)f.quad(p(0),p(j),p(j+1),p(j+2),c);
}

// The open arches below the clock sell flowers. Up the hill the red
// blinds shade citrus crates, the green ones a potter's work.
function pitcher(out,x,y,z,k,c,tall){
  const neck=tall?.5:.26;
  lathe(out,x,y,z,[[.105,0],[.18,.15,c],[.17,.21,milk],[.077,.32,c],
    [.09,neck+.1,c],[.11,neck+.14,honey],[.064,neck+.14,milk],[0,neck+.12,ink]]
    .map(([r,h,t])=>[r*k,h*k,t]),7);
}
// Clock-house florist. Keep the visor on a flat facet and the tallest
// daisy below the striped skirt, even on the raised shelf.
function florist(f,h,q,shelf){
  const {x,w,sill:y,i}=h,{at,quad}=f;
  function daisy(u,v,d,lean,r,c){
    const U=u+lean,V=v+r*1.65;
    f.line(u,v-.02,U,V,.045,d,C.leaf);
    for(const s of [-1,1]){
      const p=(a,b)=>at(u+lean*.22+s*a*r,v+b*r,d+.012+s*.005);
      // Reverse the left blade's winding so both leaves face the lane.
      quad(p(0,.18),p(.6,.65-s*.26),p(1.18,1),p(.6,.65+s*.26),s<0?C.light:leaf);
    }
    const petal=a=>at(U+r*Math.cos(a),V+r*Math.sin(a),d+.035);
    for(let j=0;j<5;j++){
      const a=j*pi*.4+pi*.5+lean;
      quad(at(U,V,d+.025),petal(a-.51),petal(a),petal(a+.51),c);
    }
    button(f,U,V,r*.37,d+.045,c===BLOOMS[2]?rose:honey);
  }
  for(const s of [-1,1])for(const high of [false,true]){
    const u=x+s*w*(high?.26:.326),v=high?shelf:y+.09,d=high?q+.22:-.44;
    lathe(f.out,...at(u,v,d),[[.13,0],[.188,.215,high?blue:sea],[.2,.276,milk],[0,.276,wood]],6);
    daisy(u,v+.276,d,s*.055,high?.142:.195,BLOOMS[(i+(high?2:0)+(s>0?1:0))%4]);
  }
  // A pair of souvenir planters in the toy shop's two shell colours.
  // Stop short of the shelf at the back and the counter edge in front.
  const centre=-.41,front=centre+.18;
  const ring=(v,k)=>[[-.32,.18],[.32,.18],[.41,.09],[.41,-.09],[.32,-.18],[-.32,-.18],[-.41,-.09],[-.41,.09]]
    .map(([a,b])=>at(x+a*k,y+v,centre+b*k));
  const foot=ring(.09,.8),body=ring(.16,1),rim=ring(.56,1),top=ring(.63,1);
  for(let j=0;j<8;j++){
    const k=(j+1)%8;
    quad(foot[j],foot[k],body[k],body[j],navy);
    quad(body[j],body[k],rim[k],rim[j],i?lagoon:shell);
    quad(rim[j],rim[k],top[k],top[j],milk);
  }
  for(let j=1;j<7;j+=2)quad(top[0],top[j],top[j+1],top[j+2],wood);
  patch(f,x,y+.36,.61,.35,front+.006,chalk);
  patch(f,x,y+.36,.54,.28,front+.012,visor);
  for(const s of [-1,1])patch(f,x+s*.105,y+.36,.07,.16,front+.018,led);
  for(const s of [-1,0,1])daisy(x+s*.19,y+.63,centre+s*.05,s*.12,s?.162:.216,s?BLOOMS[i?0:3]:chalk);
}
function market(trade){
  return (f,h,q)=>{
    const {x,w,sill:y,i}=h,{bar,at,out}=f;
    const l=x-w/2+.07,r=x+w/2-.07;
    if(trade==='fruit'){
      // A stepped fruit stand, with the back crate raised above the front pair.
      bar(x-w*.2,x+w*.2,y+.09,y+.36,q,q+.43,C.wood);
      for(const j of [-1,0,1]){
        const u=x+j*w*.237,v=y+(j?.09:.36),d=j?-.36:q+.25,b=w*.216;
        const c=FRUIT[(i+(j+1))%4];
        bar(u-b,u+b,v,v+.18,d-.2,d+.2,C.oak);
        bar(u-b,u+b,v+.08,v+.12,d+.2,d+.215,C.wood);
        for(const side of [-1,1])bar(u+side*(b-.05)-.04,u+side*(b-.05)+.04,v,v+.23,d+.2,d+.23,butter);
        for(const a of [-1,0,1]){
          const X=u+a*b*.57,V=v+.23+(a?0:.045);
          lathe(out,...at(X,V,d),[[.09,-.065],[.129,.03,c],[.07,.125,c],[0,.12,c]],6);
          f.line(X,V+.115,X+.12,V+.19,.064,d+.02,C.light);
        }
      }
      return;
    }
    const pots=trade==='pots',shelf=y+.69;
    bar(l,r,shelf-.07,shelf,q,q+.43,C.oak);
    if(pots){
      for(const j of [-1,0,1])pitcher(out,...at(x+j*w*.277,shelf,q+.22),j?.68:.84,POTS[(i+j+1)%4],!j);
      // Serving bowl and a pair of slip-banded carafes, handed across the door.
      const side=i?1:-1;
      lathe(out,...at(x-side*.46,y+.09,-.5),[[.18,0],[.35,.19,blue],[.36,.23,milk],
        [.315,.23,honey],[.22,.13,sea],[0,.13,milk]],10);
      pitcher(out,...at(x+side*.26,y+.09,-.52),1.19,POTS[i],true);
      pitcher(out,...at(x+side*.7,y+.09,-.37),.86,clay,false);
    }else florist(f,h,q,shelf);
  };
}

// Shelves' side windows, seen from inside the open shops.
function sash(f,x,y,w,h){
  const {rect,lip,line}=f;
  lip(x,y-.09,w+.24,h+.22,.022,milk);
  rect(x,y,w,h,.027,ink);
  for(const s of [-1,1]){
    const u=x+s*w*.239;
    rect(u,y+.085,w*.435,h-.17,.032,s<0?blue:0x317889);
    rect(u,y+h*.69,w*.435,h*.25,.036,sky);
    line(u-w*.186,y+h*.32,u+w*.18,y+h*.56,w*.066,.037,0x62b5bd);
    rect(u,y+h*.63,w*.44,.062,.042,milk);
  }
  rect(x,y,.064,h,.047,milk);
}
function fountain(out,x,y,z){
  // An enamel mosaic, inlaid like the teeth of the mill's escapement.
  lathe(out,x,y,z,[[3.35,.008],[3.24,.008,deep],[3.08,.008,milk],[2.97,.008,clay],
    [2.22,.008,milk],[1.87,.008,sea]],48);
  for(let j=0;j<24;j++){
    const P=(a,r)=>[x+r*Math.sin((j+a)*pi/12),y+.013,z+r*Math.cos((j+a)*pi/12)];
    out.quad(P(.07,2.57),P(.5,2.94),P(.93,2.57),P(.5,2.25),j%2?sea:honey);
  }
  // Eight streams fall from the upper bowl onto the turquoise rings.
  lathe(out,x,y,z,[[1.99,0],[2.04,.14,deep],[1.91,.25,sea],[1.91,.48,sea],
    [2.05,.53,honey],[2.05,.66,milk],[1.74,.66,cream],[1.68,.55,blue],
    [1.43,.55,sky],[1.39,.55,0xcffffb],[.28,.55,0x18b8cd]],32);
  lathe(out,x,y,z,[[.55,.53],[.41,.72,honey],[.26,1.03,deep],[.83,1.26,sea],
    [.88,1.36,honey],[.79,1.43,milk],[0,1.43,sky]],16);
  lathe(out,x,y,z,[[.21,1.42],[.18,1.87,deep],[.36,2.05,honey],[.34,2.23,honey],[0,2.46,honey]]);
  for(let i=0;i<8;i++){
    const a=pi*i/4,c=Math.cos(a),s=Math.sin(a);
    const jet=(t,u)=>[x+c*(.76+.69*t)-s*u,y+1.44+.68*t-1.57*t*t,z+s*(.76+.69*t)+c*u];
    for(let j=0;j<6;j++){
      const A=jet(j/6,-.047),B=jet(j/6,.047),C=jet((j+1)/6,.047),D=jet((j+1)/6,-.047);
      out.quad(A,B,C,D,j%3?sky:0xbafff8);out.quad(D,C,B,A,0xa6f7f6);
    }
    lathe(out,x+1.45*c,y,z+1.45*s,[[.15,.55],[.068,.62,0xcbffff],[0,.62,sky]],7);
  }
}

function table(out,x,y,z){
  out.solid(x-.042,x+.042,z-.042,z+.042,y+.8,y+3.16,wood);
  lathe(out,x,y,z,[[.12,3.03],[.089,3.29,honey],[0,3.38,honey]],8);
  for(let j=0;j<12;j++){
    const point=(k,r,h)=>[x+r*Math.sin(k*pi/6),y+h,z+r*Math.cos(k*pi/6)];
    const a=point(j,1.46,2.75),b=point(j+1,1.46,2.75),c=point(j+1,.05,3.2),d=point(j,.05,3.2);
    const tint=j%2?milk:rose;
    out.quad(a,b,c,d,tint);out.quad(d,c,b,a,tint,.74);
    out.quad(point(j+.06,1.46,2.56),point(j+.94,1.46,2.56),b,a,tint);
  }
  lathe(out,x,y,z,[[.34,0],[.31,.075,deep],[.067,.12,sea],[.067,.71,deep],[.58,.72,deep],[.58,.8,honey],[0,.8,milk]],16);
  for(const s of [-1,1]){
    const X=x+s*.93;
    for(const a of [-.16,.16])for(const b of [-.18,.18])
      out.solid(X+a-.026,X+a+.026,z+b-.026,z+b+.026,y,y+(a*s>0?.99:.43),deep);
    out.solid(X-.24,X+.24,z-.26,z+.26,y+.41,y+.49,sea);
    for(let j=0;j<3;j++)out.solid(X+s*.18-.033,X+s*.18+.033,z-.25,z+.25,y+.67+j*.125,y+.755+j*.125,j===2?honey:sea);
    lathe(out,x+.31*s,y+.8,z,[[.14,0],[.15,.028,sea],[.068,.035,milk],[.096,.18,milk],[0,.18,wood]],8);
  }
}

// Tub geraniums, the florist's five petals modelled in the round. Each petal
// is two raised lobes folded along a low midrib. The flowers stand evenly
// round the soil, facing out and a little up, clear of one another.
function geranium(out,X,Y,Z,a,tint){
  const c=Math.cos(a),s=Math.sin(a),x=X+c*.53,y=Y+1.825+.1*c,z=Z+s*.53;
  const k=Math.cos(.5),q=Math.sin(.5);
  // u runs round the pot, v up the flower and d out of its face.
  const at=(u,v,d)=>[x+s*u+c*(d*k-v*q),y+v*k+d*q,z-c*u+s*(d*k-v*q)];
  const point=(t,r,d)=>at(r*Math.sin(t),r*Math.cos(t),d),heart=at(0,0,0);
  const both=([A,B,C,D],[e,f,g,h],color)=>{
    out.quad(A,B,C,D,color,[e,f,g,h]);
    out.quad(A,D,C,B,color,[e,h,g,f].map(v=>v*.76));
  };
  for(let j=0;j<5;j++){
    const t=j*pi*.4,tip=point(t,.325,.075);
    const lobe=e=>point(t+e*.42,.302,.108),waist=e=>point(t+e*.5,.185,.045);
    both([heart,waist(1),lobe(1),tip],[.5,.86,1.08,.92],tint);
    both([heart,tip,lobe(-1),waist(-1)],[.5,.92,1.08,.86],tint);
  }
  // A domed honey centre, then a stem from the soil to the back of the heart.
  const rim=i=>point(i*pi/4,.084,.012),dome=at(0,0,.082);
  for(let j=2;j<9;j+=2)out.quad(dome,rim(j),rim(j-1),rim(j-2),honey,[1.06,.8,.8,.8]);
  const foot=u=>[X+c*.3+s*u,Y+1.1,Z+s*.3-c*u];
  both([foot(.03),foot(-.03),at(-.02,0,-.012),at(.02,0,-.012)],[.7,.7,.9,.9],leaf);
}
function tub(out,plants,x,y,z,cypress){
  lathe(out,x,y,z,[[.58,0],[.58,.14,deep],[.78,.84,clay],[.81,.93,cream],
    [.84,1.07,sea],[.74,1.12,honey],[0,1.12,wood]]);
  if(cypress){
    // Narrow topiary in the same pot, the height of the previous flowers.
    lathe(plants,x,y,z,[[.48,1.12],[.24,1.22,leaf],[.09,1.22,0x294e38],
      [.09,1.29,wood],[.25,1.37,0x205743],[.23,1.76,0x286d48],
      [.12,2.07,0x347545],[0,2.23,0x619244]],8);
    return;
  }
  for(let j=0;j<10;j++){
    const a=2.4*j,s=Math.sin(a),c=Math.cos(a),h=.64+.37*Math.cos(4*j);
    const A=[x+c*.22,y+1.1,z+s*.22],B=[x+c*.69-s*.27,y+1.33,z+s*.69+c*.27],
      C=[x+c*.91,y+1.18+h,z+s*.91],D=[x+c*.66+s*.27,y+1.46,z+s*.66-c*.27];
    plants.quad(A,B,C,D,j%2?light:leaf);plants.quad(D,C,B,A,leaf);
  }
  for(let j=0;j<5;j++)geranium(plants,x,y,z,1.4+j*pi*.4,j%2?0xff6a4d:0xff492b);
}

// Souvenirs use the gate's enamel palette and the Joelbot visor from
// favicon.svg. Everything here goes into the existing opaque village batch.
const shell=0xff641f,visor=0x071f38,led=0x64fffa,navy=0x103852,lagoon=0x13b7ad;
function patch(f,x,y,w,h,d,c){
  const a=w/2,b=h/2,r=Math.min(a,b)*.46;
  f.rect(x,y-b+r,w,h-2*r,d,c);
  for(const s of [-1,1]){
    const p=(u,v)=>f.at(x+s*u,y+s*v,d);
    f.quad(p(-a,b-r),p(a,b-r),p(a-r,b),p(r-a,b),c);
  }
}
function mascot(f,x,y,k,d,c=shell){
  patch(f,x,y,k,k*.79,d,c);
  patch(f,x,y-.024*k,k*.92,k*.61,d+.005,chalk);
  patch(f,x,y-.024*k,k*.8,k*.5,d+.01,visor);
  for(const s of [-1,1])patch(f,x+s*k*.15,y-.024*k,k*.102,k*.274,d+.015,led);
}

// The seated plush has splayed boots, little mittens and a stuffed,
// bevelled shell. Squash depth only for the double-sided window figures.
// A packed one is just the head and mittens, looking over the rim of a tote.
function plush(out,x,y,z,k,window=false,c=shell,packed=false){
  const d=window?.101:.174,f=face(out,x,z);
  const pad=(u,v,w,h,q,D,color)=>{
    const at=(a,b,t)=>f.at((u+a*w)*k,y+(v+b*h)*k,t*d);
    const ring=(t,r)=>[[-.32,-.5],[.32,-.5],[.5,-.28],[.5,.28],[.32,.5],[-.32,.5],[-.5,.28],[-.5,-.28]]
      .map(([a,b])=>at(a*r,b*r,t));
    const A=ring(q,1),B=ring(D,.85);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      out.quad(A[i],A[j],B[j],B[i],color);
    }
    for(let i=1;i<7;i+=2){
      out.quad(B[0],B[i],B[i+1],B[i+2],color);
      out.quad(A[0],A[i+2],A[i+1],A[i],color,.85);
    }
  };
  if(!packed)pad(0,.294,.405,.37,-.63,.63,c);
  for(const s of [-1,1]){
    if(packed)pad(s*.23,.37,.17,.17,-1.2,1.2,sea);
    else{
      pad(s*.135,.107,.245,.214,window?-.99:-.52,1.08,navy);
      pad(s*.254,.322,.166,.213,-.41,.41,sea);
      pad(s*.277,.246,.157,.15,window?-.74:.1,.74,chalk);
    }
    pad(s*.365,.665,.14,.194,-.53,.46,chalk);
  }
  pad(0,.677,.76,.57,-.94,.84,c);
  for(const s of window?[1,-1]:[1]){
    const g=s>0?f:face(out,x,z,0,-1);
    mascot(g,0,y+.66*k,.636*k,(s>0?.84:.94)*d+.005,c);
    if(packed)continue;
    button(g,0,y+.334*k,.078*k,.63*d+.005,chalk);
    button(g,0,y+.334*k,.045*k,.63*d+.011,navy);
  }
}

// Printed canvas totes and raglan tees. Form the hems, cuffs and
// shoulder seams in the fabric outline so the silhouette works in reverse.
// Give a tote a rider's shell colour to pack a plush under longer straps.
function apparel(out,x,y,z,k,c,tee,window=false,rider){
  const f=face(out,x,z),d=.06*k;
  if(tee){
    if(window){
      out.solid(x-.19*k,x+.19*k,z-.1,z+.1,y,y+.045*k,navy);
      out.solid(x-.022*k,x+.022*k,z-.02,z+.02,y,y+.94*k,honey);
    }else f.bar(-.035*k,.035*k,y+.917*k,y+.957*k,-.241,.016,honey);
    if(!window)f.line(0,y+.79*k,0,y+.94*k,.037*k,.006,ink);
    for(const s of window?[1,-1]:[1]){
      const g=face(out,x,z,0,s);
      for(const j of [-1,1])g.line(0,y+.87*k,j*.28*k,y+.77*k,.045*k,window?.023:0,C.oak);
    }
  }
  for(const s of [-1,1]){
    const g=face(out,x,z,0,s),p=(u,v,t=d)=>g.at(u*k,y+v*k,t);
    // Each half owns the outer seam along its right edge.
    const seam=(a,b,U,V,tint)=>out.quad(p(a,b,-d),p(U,V,-d),p(U,V),p(a,b),tint,.85);
    if(tee){
      const trim=c===chalk?shell:chalk;
      seam(.284,.12,.26,.562,c);seam(.26,.562,.408,.49,trim);
      seam(.408,.49,.49,.696,trim);seam(.49,.696,.124,.837,trim);
      if(s>0){
        seam(.124,.837,-.124,.837,navy);
        seam(-.284,.12,.284,.12,c);
      }
      out.quad(p(-.284,.12),p(.284,.12),p(.26,.562),p(-.26,.562),c);
      out.quad(p(-.26,.562),p(.26,.562),p(.124,.837),p(-.124,.837),c);
      for(const j of [-1,1]){
        const q=(a,b)=>p(a*j,b);
        const sleeve=[q(.26,.562),q(.408,.49),q(.49,.696),q(.124,.837)];
        if(j<0)sleeve.reverse();
        out.quad(...sleeve,trim);
        g.line(j*.387*k,y+.519*k,j*.46*k,y+.69*k,.032*k,d+.005,c);
      }
      out.quad(p(-.075,.764,d+.005),p(.075,.764,d+.005),p(.124,.837,d+.005),p(-.124,.837,d+.005),navy);
      g.rect(0,y+.751*k,.15*k,.018*k,d+.01,honey);
      g.rect(0,y+.15*k,.552*k,.028*k,d+.005,trim);
    }else{
      seam(.31,0,.351,.603,c);
      if(s>0)seam(.351,.603,-.351,.603,navy);
      out.quad(p(-.31,0),p(.31,0),p(.351,.603),p(-.351,.603),c);
      g.rect(0,y,.62*k,.088*k,d+.004,navy);
      g.rect(0,y+.554*k,.694*k,.047*k,d+.004,rider?honey:shell);
      // The long loop clears the ears and frames the face from both sides.
      if(rider)for(const j of [-1,1]){
        g.line(j*.316*k,y+.501*k,j*.316*k,y+.94*k,.05*k,d+.01,navy);
        g.line(j*.316*k,y+.925*k,j*.19*k,y+1.09*k,.05*k,d+.011,navy);
      }else for(const j of [-1,1]){
        g.line(j*.176*k,y+.501*k,j*.143*k,y+.79*k,.055*k,d+.01,navy);
        g.line(j*.143*k,y+.776*k,j*.075*k,y+.864*k,.058*k,d+.011,navy);
      }
      g.rect(0,y+(rider?1.056:.829)*k,(rider?.41:.174)*k,(rider?.05:.057)*k,d+.009,navy);
    }
    if(s<0&&!window)continue;
    if(tee&&(c===navy||c===shell)){
      for(const j of [-1,1])g.rect(0,y+(.465+j*.078)*k,.523*k,.036*k,d+.008,honey);
      patch(g,0,y+.483*k,.283*k,.288*k,d+.014,sea);
      enamel(g,'R',(a,b)=>p((a-5)*.015,.385+.014*b,d+.021));
    }else if(!tee&&c===chalk){
      wheelPrint(g,0,y+.351*k,k,d+.01,sea);
    }else mascot(g,0,y+(tee?.487:.324)*k,(tee?.344:.39)*k,d+.012,c===shell?navy:shell);
  }
  if(rider)plush(out,x,y+.31*k,z,.66*k,window,rider,true);
}

function wheelPrint(f,u,Y,k,d,spoke=milk){
  f.ring(u,Y,.158*k,.023*k,d+.016,navy,12);
  for(let i=0;i<6;i++){
    const a=i*pi/3,X=u+.15*k*Math.cos(a),H=Y+.15*k*Math.sin(a);
    f.line(u,Y,X,H,.015*k,d+.02,spoke);
    f.rect(X,H-.034*k,.058*k,.056*k,d+.024,i%2?shell:honey);
  }
  for(const j of [-1,1])f.line(u,Y,u+j*.084*k,Y-.21*k,.029*k,d+.028,navy);
}

// A rack of souvenir prints of the admission wheel at sunset.
function postcards(out,x,y,z,k){
  const f=face(out,x,z);
  for(const s of [-1,1]){
    const u=s*.206*k,v=y+(s>0?.095:0)*k,d=s>0?.034:.082;
    f.bar(u-.244*k,u+.244*k,v,v+.619*k,d-.04,d,chalk);
    f.rect(u,v+.096*k,.432*k,.495*k,d+.005,s>0?sky:peach);
    f.rect(u,v+.096*k,.432*k,.129*k,d+.01,s>0?sea:deep);
    wheelPrint(f,u,v+.403*k,k,d);
  }
  f.bar(-.47*k,.47*k,y,y+.133*k,-.1,.14,C.oak);
  f.rect(0,y+.081*k,.94*k,.028*k,.144,honey);
}

// Cut the existing ROBOTOPIA gate wordmark from cream enamel, using the
// same initial for the small embroidered monogram. Units are 10 by 14.
function enamel(f,letter,p){
  const band=(l,r,y,Y,L=l,R=r)=>f.quad(p(l,y),p(r,y),p(R,Y),p(L,Y),chalk);
  const bowl=y=>{
    band(3,8,y,y+2.5,3,10);
    band(7,10,y+2.5,y+5.5);
    band(3,10,y+5.5,y+8,3,8);
  };
  if(letter==='O'){
    band(2,8,0,2.6,0,10);band(0,3,2.6,11.4);band(7,10,2.6,11.4);band(0,10,11.4,14,2,8);
  }else if(letter==='A'){
    band(0,3,0,14,3.5,5);band(7,10,0,14,5,6.5);
    band(2,8,4,6.5);band(4,6,10,14);
  }else if(letter==='T'||letter==='I'){
    band(3.5,6.5,0,14);
    if(letter==='T')band(0,10,11.2,14);
  }else{
    band(0,3,0,14);bowl(6);
    if(letter==='B')bowl(0);
    if(letter==='R')band(7,10.5,0,6,3.5,7);
  }
}
function marquee(out,x,y){
  const f=face(out,x,138.4);
  f.bar(-1.58,1.58,y-.211,y+.211,-.04,.058,honey);
  const back=face(out,x,138.36,0,-1);
  back.rect(0,y-.211,3.16,.422,0,navy);
  patch(f,0,y,3.09,.56,.065,chalk);
  patch(f,0,y,3.02,.5,.072,navy);
  let u=-1.32;
  for(const letter of 'ROBOTOPIA'){
    if(letter==='I')u-=.068;
    enamel(f,letter,(a,b)=>f.at(u+a*.024,y+(b-7)*.023,.08));
    u+=letter==='I'?.244:.316;
  }
}
function capStand(out,x,y){
  // Brass hat block. Monogram near z=133.7, bill just inside the
  // existing 133.85 counter edge. The wearable and claim live elsewhere.
  const z=133.333,Y=y+.282,f=face(out,x,z,-.48,Math.sqrt(1-.48*.48));
  lathe(out,x,y,z,[[.353,0],[.353,.048,navy],[.343,.068,honey],[.114,.068,sea],
    [.065,.086,honey],[.065,.194,honey],[.233,.282,C.oak]],12);
  // Centre a facet under the stitching so the R sits flush on the cloth.
  const point=(i,r,h)=>f.at(r*Math.sin((i-.5)*pi/6),Y+h,1.035*r*Math.cos((i-.5)*pi/6));
  const rows=[[.345,0],[.345,.034,shell],[.344,.082,navy],[.293,.26,navy],[.178,.348,navy],[.037,.381,navy]];
  for(let i=-6;i<6;i++){
    for(let j=1;j<rows.length;j++){
      const [r,h]=rows[j-1],[R,H,c]=rows[j];
      out.quad(point(i,r,h),point(i+1,r,h),point(i+1,R,H),point(i,R,H),
        j>1&&Math.abs(i)<=2?0x18536a:c);
    }
    out.quad(point(i+1,.345,0),point(i,.345,0),point(i,.222,0),point(i+1,.222,0),visor);
  }
  lathe(out,x,Y,z,[[.042,.376],[.046,.402,shell],[0,.412,shell]],8);
  // The bill rolls down at both corners and tapers into the sweatband.
  const bill=(i,outer,drop=0)=>{
    const t=i*pi/16,s=Math.sin(t),c=Math.cos(t);
    return f.at(.315*s,Y+.055-.054*s*s-(outer?.034:0)-drop,.117+(outer?.423:.126)*c);
  };
  for(let i=-8;i<8;i++){
    const a=bill(i,0),b=bill(i+1,0),c=bill(i+1,1),d=bill(i,1);
    const A=bill(i,0,.03),B=bill(i+1,0,.03),D=bill(i,1,.03),E=bill(i+1,1,.03);
    out.quad(d,c,b,a,navy);out.quad(A,B,E,D,visor);out.quad(D,E,c,d,shell);
  }
  enamel(f,'R',(u,v)=>f.at((u-5)*.0136,Y+.09+v*.0115,.348-.0033*v));
  // Eyelets on the two side panels.
  for(const s of [-1,1]){
    const g=face(out,x,z,s*Math.sqrt(1-.48*.48),s*.48);
    button(g,0,Y+.201,.023,.311,sea);
    button(g,0,Y+.201,.012,.315,visor);
  }
}

// Keep a miniature park train and the baker's board.
function display(out,trade,x,y,z,w,i,window=false){
  const k=Math.min(1.38,w),D=window?.105:.18,tint=[sea,rose,honey,blue][i%4];
  const box=(u,v,a,b,d,c)=>out.solid(x+(u-a/2)*k,x+(u+a/2)*k,z-d,z+d,y+v*k,y+(v+b)*k,c);
  const sides=window?[-1,1]:[1];
  if(trade==='toys'){
    const engine=i%2===0;
    box(0,.09,.93,.095,D,ink);
    box(0,.185,.87,.19,D*.92,tint);
    if(engine){
      box(-.25,.375,.37,.205,D*.82,deep);
      box(-.25,.58,.46,.055,D,rose);
      box(.26,.375,.103,.14,D*.48,ink);
      box(.26,.515,.155,.047,D*.66,honey);
    }else{
      box(0,.375,.88,.15,D*.94,milk);
      box(0,.525,.95,.06,D,deep);
    }
    for(const s of sides){
      const f=face(out,x,z,0,s);
      for(const u of engine?[-.25]:[-.31,-.1,.1,.31])
        f.rect(s*u*k,y+.38*k,(engine?.22:.14)*k,(engine?.16:.12)*k,D*(engine?.86:.97),engine?sky:deep);
      for(const u of [-.27,.27]){
        button(f,u*k,y+.114*k,.114*k,D+.005,ink);
        button(f,u*k,y+.114*k,.069*k,D+.011,honey);
      }
      if(engine){
        f.rect(0,y+.094*k,.57*k,.04*k,D+.016,milk);
        if(window){
          // Joelbot drives the little park train.
          mascot(f,-.25*s*k,y+.46*k,.187*k,D*.86+.006);
          f.rect(0,y+.248*k,.842*k,.039*k,D*.92+.006,chalk);
          button(f,0,y+.27*k,.091*k,D*.92+.012,navy);
          enamel(f,'R',(a,b)=>f.at((a-5)*.008*k,y+(.218+.0075*b)*k,D*.92+.018));
        }
      }
    }
  }else if(i%2){
    // A ridged loaf with three pale cuts in the crust.
    box(0,0,.97,.045,D+.012,wood);
    const pts=[[-.45,.12],[-.38,.28],[-.2,.365],[.21,.365],[.38,.28],[.45,.12],[.39,.045],[-.39,.045]];
    const p=(j,s)=>[x+pts[j][0]*k,y+pts[j][1]*k,z+s*D*.84];
    for(let j=0;j<8;j++){
      const a=(j+1)%8;
      out.quad(p(j,1),p(a,1),p(a,-1),p(j,-1),j<4?butter:wood);
    }
    for(const s of sides){
      const f=face(out,x,z,0,s);
      for(let j=0;j<3;j++){
        const v=[p((7+j)%8,s),p(6-j,s),p(5-j,s),p(j,s)];
        if(s<0)v.reverse();
        out.quad(...v,peach);
      }
      for(const u of [-.19,0,.19])f.line((u-.04)*k,y+.21*k,(u+.04)*k,y+.35*k,.047*k,D*.84+.006,milk);
    }
  }else{
    // A layered torta on a footed stand. Flatten only across the sill.
    const p=(j,r,v)=>[x+k*r*Math.sin(j*pi/4),y+k*v,z+D*r*2.36*Math.cos(j*pi/4)];
    const bands=[[.22,0],[.08,.095,deep],[.45,.14,sea],[.45,.18,milk],[.38,.18,milk],
      [.38,.29,wood],[.38,.35,milk],[.38,.455,wood],[.4,.49,milk],[0,.49,milk]];
    for(let j=1;j<bands.length;j++){
      const [r,v]=bands[j-1],[R,V,c]=bands[j];
      for(let a=0;a<8;a++)out.quad(p(a,r,v),p(a+1,r,v),p(a+1,R,V),p(a,R,V),c);
    }
    for(const u of [-.22,0,.22])lathe(out,x+u*k,y+.49*k,z,[[.052*k,0],[.071*k,.067*k,rose],[0,.126*k,rose]],4);
  }
}

// A station clock over the railway, a hanging sample and a brick oven.
function centreBay(f,trade,y){
  if(trade==='toys')clock(f,0,y+2.83,.605,.03);
  else if(trade==='gifts'){
    for(const s of [-1,1]){
      f.rect(s*1.206,y+1.62,.032,1.67,.018,honey);
      for(const v of [1.62,3.29])button(f,s*1.206,y+v,.062,.023,honey);
    }
    apparel(f.out,...f.at(0,y+1.48,.25),2.03,chalk,true);
  }else{
    const Y=y+2.13;
    f.rect(0,y+1.39,2.26,.74,.02,C.brick);
    f.rect(0,y+1.39,1.56,.74,.04,0x432526,[1.8,1.8,.55,.55]);
    const p=(j,r,d)=>f.at(Math.cos(j*pi/12)*r,Y+Math.sin(j*pi/12)*r,d);
    for(let j=0;j<12;j++){
      f.quad(p(j,.78,.04),p(j+1,.78,.04),f.at(0,Y,.04),f.at(0,Y,.04),0x301c22);
      f.quad(p(j,1.13,.06),p(j+1,1.13,.06),p(j+1,.78,.06),p(j,.78,.06),j%2?cotto:peach);
    }
    for(const s of [-1,1])f.bar(s*.955-.175,s*.955+.175,y+1.39,Y,.03,.06,peach);
    f.bar(-1.22,1.22,y+1.36,y+1.42,0,.44,cream);
  }
}
// The three open trades. Their upper floors differ in height and rhythm.
const TOYS={tone:C.straw,tint:0x2a7a78,shutters:C.sea,top:5.5,roof:{rise:1.9,over:.6,rich:'SEW'},
  sides:{levels:[1.95,5.1],rows:[{n:4,kind:'window',ajar:1,flowers:2,sill:.72,tall:1.5}]}};
const GIFTS={tone:C.blush,tint:0x23607c,shutters:C.deep,top:9.9,roof:{rise:2.1,over:.62,rich:'SEW'},
  sides:{levels:[4.45,7.15,9.5],rows:[{n:3,kind:'tall',balcony:[1],ajar:1,flowers:2,sill:.5,tall:1.6},
    {n:5,kind:'loggia',depth:1.5,rail:.7,over:.3,col:.4,plain:1,back:C.apricot}]}};
const BAKERY={tone:C.ochre,tint:0xb8493a,shutters:C.sage,top:7.7,roof:{rise:2.2,over:.62,rich:'SEW'},
  sides:{levels:[4.45,7.4],rows:[{n:4,kind:'arch',ajar:1,flowers:1,sill:.66,wide:1.3}]}};
function shop(out,b,origin){
  const {l,r,x,h,eaves,trade,door}=b,w=r-l,F=face(out,x,137);
  const {tone,tint,...upper}=trade==='toys'?TOYS:trade==='gifts'?GIFTS:BAKERY;
  // Back and party walls. The front pair are cut for real display windows.
  for(const {x:X0,w,d,z,h:top,thickness} of b.walls.slice(0,3)){
    const X=X0-origin;out.solid(X-w/2,X+w/2,z-d/2,z+d/2,-8,Math.min(top,h+4.35),tone);
  }
  // Ceiling, inlaid border, pendant lamps and two runs of stocked shelving.
  const ceiling=h+4.35;
  out.quad([l,ceiling,132],[r,ceiling,132],[r,ceiling,137],[l,ceiling,137],butter);
  for(const s of [-1,1]){
    const X=x+s*w*.225;
    lathe(out,X,h,135.54,[[.22,2.92],[.33,3.17,0xffefa1],[.43,3.17,honey],[.09,3.42,tint],[.025,4.35,ink]],10);
    out.quad([X-.2,h+2.92,135.34],[X+.2,h+2.92,135.34],[X+.2,h+2.92,135.74],[X-.2,h+2.92,135.74],milk);
    const side=face(out,x+s*(w/2-.42),134.42,-s,0);
    sash(side,0,h+.98,3,2.3);
  }
  // A fitted dresser uses the existing high shelf bed. Two side racks
  // flank a single centrepiece, with a continuous lower display board.
  const back=face(out,x,132.1),edge=w/2-.63;
  out.solid(x-edge,x+edge,132,132.1,h+.64,h+3.74,wood);
  back.rect(0,h+1.23,2.88,2.39,.008,trade==='bakery'?C.clayDark:tint,[.72,.72,1.2,1.2]);
  centreBay(back,trade,h);
  back.bar(-edge,edge,h+3.57,h+3.74,0,.44,tint);
  back.bar(-edge,edge,h+3.54,h+3.59,0,.456,butter);
  back.bar(-edge,edge,h+1.24,h+1.36,0,.46,cream);
  for(const s of [-1,1]){
    for(const u of [1.46,edge-.07])back.bar(s*u-.07,s*u+.07,h+1.36,h+3.54,0,.412,C.oak);
    const len=edge-1.67;
    const mid=s*(1.53+len/2);
    back.rect(mid,h+1.36,len,2.18,.012,trade==='gifts'?cream:C.apricot,[.9,.9,.56,.56]);
    back.bar(mid-len/2,mid+len/2,h+2.36,h+2.47,0,.452,tint);
    for(let row=0;row<2;row++){
      const n=trade==='toys'&&!row?3:2,pitch=len/n;
      for(let j=0;j<n;j++){
        const X=x+mid+(j+.5-n/2)*pitch,Y=h+(row?2.47:1.36),i=(s<0?0:2)+j;
        if(trade==='gifts'){
          if(row)apparel(out,X,Y-.044,132.34,1.06,[sea,shell,navy,rose][i],true);
          else if(i===1||i===2)apparel(out,X,Y,132.34,1,i===1?chalk:lagoon,false);
          else postcards(out,X,Y,132.34,1.18);
        }else if(trade==='toys'&&row)plush(out,X,Y,132.34,1.036,false,i===1||i===2?shell:lagoon);
        else if(trade==='toys'&&j===1)postcards(out,X,Y,132.34,1.24);
        else if(trade==='bakery'&&row){
          // Preserves in pairs, the same citrus as the greengrocer above.
          for(const a of [-1,1])lathe(out,X+a*.245,Y,132.34,[[.16,0],[.18,.27,FRUIT[i]],
            [.16,.36,milk],[.13,.44,FRUIT[i]],[.146,.51,clay],[0,.51,clay]],6);
        }else{
          const item=trade==='toys'?(j<n-1?1+2*j:s<0?0:2):i;
          display(out,trade,X,Y,132.34,pitch*.88,item);
        }
      }
    }
  }
  if(trade==='bakery')display(out,trade,x,h+1.42,132.36,1.36,1);
  else if(trade==='toys')for(const s of [-1,1])display(out,trade,x+s*.56,h+1.36,132.34,1,s<0?1:0);
  out.solid(l+.5,r-.5,132.6,133.81,h,h+.93,tint);
  out.solid(l+.49,r-.49,132.56,133.85,h+.93,h+1.05,milk);
  const front=face(out,x,133.81);
  for(let i=-2;i<=2;i++){
    front.lip(i*(w-1)/5,h+.125,(w-1)/5-.12,.68,.013,deep);
    front.rect(i*(w-1)/5,h+.18,(w-1)/5-.24,.57,.019,tint);
    front.rect(i*(w-1)/5,h+.68,(w-1)/5-.33,.032,.024,cream);
  }
  if(trade==='gifts'){
    plush(out,x-2*(w-2)/5,h+1.05,133.45,.75);
    capStand(out,x,h+1.05);
  }
  out.solid(l+.53,r-.53,133.8,133.838,h+.88,h+.93,honey);
  out.solid(x+1,x+1.72,133.03,133.62,h+1.05,h+1.46,ink);
  out.solid(x+1.08,x+1.64,133.62,133.64,h+1.19,h+1.39,sky);

  // A real open threshold between two glazed bays. The glass is only
  // suggested by its bars and a few streaks, so the shelves show through.
  for(const s of [-1,1]){
    const a=s<0?-w/2:door,e=s<0?-door:w/2,wide=e-a,m=(a+e)/2,W=wide-1.05,lo=h+.78,hi=h+3.05,L=m-W/2,R=m+W/2;
    for(const [u,U,y,Y] of [[a,L,h,h+4.35],[R,e,h,h+4.35],[L,R,h,lo],[L,R,hi,h+4.35]]){
      F.rect((u+U)/2,y,U-u,Y-y,0,tone);
      const p=(k,v)=>F.at(k,v,-.34);out.quad(p(U,y),p(u,y),p(u,Y),p(U,Y),tone,.86);
    }
    for(const [p,q,P,Q] of [[[L,lo],[R,lo],1,0],[[R,lo],[R,hi],0,1],[[R,hi],[L,hi],1,0],[[L,hi],[L,lo],0,1]])
      out.quad(F.at(...p,0),F.at(...q,0),F.at(...q,-.34),F.at(...p,-.34),P?C.travertine:C.bone,p===q?1:.9);
    out.quad(F.at(e,h,0),F.at(e,h,-.34),F.at(e,h+4.35,-.34),F.at(e,h+4.35,0),tone,.9);
    out.quad(F.at(a,h,-.34),F.at(a,h,0),F.at(a,h+4.35,0),F.at(a,h+4.35,-.34),tone,.9);
    F.bar(a,e,h,h+.58,0,.05,tint);F.bar(a,e,h+.58,h+.66,0,.06,C.honey);
    F.bar(L-.1,R+.1,lo-.1,lo,-.3,.06,C.travertine);
    // A lined display ledge inside the reveal. Keep the centre stile
    // between the two exhibits and glaze above them, clear of the goods.
    // The outer face helper leaves an open back. Close it here because
    // both sides of the shop window are seen at eye level.
    const rail=(a,b,y,Y,d,D,c)=>{
      F.bar(a,b,y,Y,d,D,c);
      out.quad(F.at(b,y,d),F.at(a,y,d),F.at(a,Y,d),F.at(b,Y,d),c,.86);
    };
    rail(L,R,lo,lo+.105,-.34,.015,tint);
    rail(L,R,lo+.105,lo+.15,-.34,.024,cream);
    for(const u of [L,m,R]){
      rail(u-.044,u+.044,lo+.15,hi,-.056,.015,tint);
      F.rect(u,lo+.15,.035,hi-lo-.15,.022,cream);
    }
    for(const y of [h+2.38,hi-.08])rail(L,R,y,y+.08,-.075,.008,tint);
    for(const k of [-1,1]){
      const u=m+k*W*.25;
      if(trade!=='bakery')F.line(u-W*.13,lo+1.72,u+W*.02,lo+2.04,.043,-.03,0xc9eef0);
      else F.line(u-W*.13,lo+1.02,u+W*.06,lo+1.48,.043,-.03,0xc9eef0);
      // One plush packed for the day in each window, a team tee beside it.
      if(trade==='gifts')apparel(out,x+u,lo+.15,136.81,k===s?.75:1.02,
        k!==s?chalk:s<0?navy:shell,k===s,true,k!==s&&(s<0?shell:lagoon));
      else if(trade==='toys'&&k!==s)plush(out,x+u,lo+.15,136.81,1.32,true);
      else display(out,trade,x+u,lo+.15,136.81,W*.42,(s<0?0:2)+(trade==='bakery'&&k<0?1:0),true);
    }
    F.lip(s*(door+.12),h,.24,3.74,.07,chalk);
    F.rect(s*(door+.12),h+.24,.13,2.85,.075,stone);
    F.lip(s*(door+.16),h+3.12,.32,.2,.08,cream);
  }
  F.rect(0,h+3.74,2*door,.61,0,tone);
  out.quad(F.at(-door,h+3.74,-.34),F.at(door,h+3.74,-.34),F.at(door,h+3.74,0),F.at(-door,h+3.74,0),tone,.7);
  out.quad(F.at(door,h+3.74,-.34),F.at(-door,h+3.74,-.34),F.at(-door,h+4.35,-.34),F.at(door,h+4.35,-.34),tone,.86);
  // A tiled drip edge above the awning brings the clay roof colour
  // down to street level. Keep its projection inside the canopy lip.
  F.lip(0,h+4.11,w,.26,.16,stone);
  const tiles=Math.round(w/.52),pitch=w/tiles;
  for(let i=0;i<tiles;i++){
    const u=(i+.5)*pitch-w/2;
    F.rect(u,h+4.26,pitch-.022,.145,.17,i%3?cotto:clay);
    F.rect(u,h+4.38,pitch-.022,.04,.18,peach);
  }
  // An arched canvas hood over the clear span, striped skirts over
  // the displays. Even the low corners stay inside the shade collider.
  const at=F.at,span=w/2-.34-door,count=Math.round(span/.55)|1,d=span/count;
  for(const side of [-1,1])for(let i=0;i<count;i++){
    const u=(side<0?.34-w/2:door)+i*d,c=i%2?milk:tint;
    const A=at(u,h+3.61,1.45),B=at(u+d,h+3.61,1.45),C=at(u+d,h+4.14),D=at(u,h+4.14);
    out.quad(A,B,C,D,c);out.quad(D,C,B,A,c,.72);
    const a=at(u+.07,h+3.32,1.45),b=at(u+d-.07,h+3.32,1.45);
    out.quad(a,b,B,A,c);out.quad(A,B,b,a,c,.74);
  }
  const hood=(i,v,edge=0)=>at(-door*Math.cos(i*pi/11),
    h+4.14+v*(.53*Math.sin(i*pi/11)-.53-edge),1.45*v);
  for(let i=0;i<11;i++){
    const a=hood(i,1),b=hood(i+1,1),c=hood(i+1,0),e=hood(i,0);
    out.quad(a,b,c,e,tint);out.quad(a,e,c,b,tint,.72);
    for(const [lo,hi,color] of [[.22,0,tint],[.28,.22,milk]]){
      const p=hood(i,1,lo),q=hood(i+1,1,lo),r=hood(i+1,1,hi),s=hood(i,1,hi);
      out.quad(p,q,r,s,color);out.quad(s,r,q,p,color,.74);
    }
  }
  if(trade!=='bakery')marquee(out,x,h+3.805);
  const {top,sides,...rest}=upper;
  building(out,{box:[l,r,131,137],low:ceiling,top,tone,...rest,sides:{S:{plinth:0,foot:ceiling,...sides}}});
}

// Wall-mounted grips on the three straight village flights only. Return
// both ends into the wall. Even the heads of the pins sit within .06.
function rails(out,b,origin){
  const {w,z,d}=b,l=b.x-origin-w/2,r=l+w;
  for(const s of [-1,1]){
    const f=face(out,s===1?l:r,z-s*d/2,0,s),{at,quad}=f;
    const y=s===1?b.h:b.lo,Y=s===1?b.lo:b.h;
    const height=u=>y+(Y-y)*u/w;
    const p=(u,h,q)=>at(u,height(u)+h,q),a=.12,e=w-.12;
    // A bevel catches the light from the upper landing.
    for(const [v,q,V,Q,c] of [[.95,-.02,.95,.052,ink],[.95,.052,1.04,.052,deep],
      [1.04,.052,1.09,.052,honey],[1.09,.052,1.117,.024,butter],[1.117,.024,1.117,-.02,honey]])
      quad(p(a,v,q),p(e,v,q),p(e,V,Q),p(a,V,Q),c);
    for(let j=0;j<=4;j++){
      const u=a+(e-a)*j/4,H=height(u),end=j===0||j===4;
      f.bar(u-.055,u+.055,H+.72,H+(end?1.135:.98),-.13,end?.059:.046,deep);
      button(f,u,H+.814,.033,.06,honey);
    }
  }
}

// Folded fans rooted in small drifts. Short rosemary by the café, silver
// foliage and salvia between the two cypresses on the higher terrace.
function planting(out,x,y,z,r,h,seed,upper){
  for(let i=0;i<7;i++){
    const a=i*2.4+seed,c=Math.cos(a),s=Math.sin(a),R=r*(.53+.47*chance(i,seed)),H=h*(.48+.52*chance(seed,i));
    const p=(u,v,k)=>[x+R*(u*c-v*s),y+H*k,z+R*(u*s+v*c)];
    const A=p(0,0,0),B=p(.48,.41,.68),D=p(.46,-.41,.67),tip=p(1,0,1);
    const tone=upper?[C.olive,C.sage,0xa9bc78][i%3]:[C.leaf,0x68a34b,C.sage][i%3];
    out.quad(A,B,tip,D,tone,[.52,.8,1.18,1]);out.quad(A,D,tip,B,tone,.72);
  }
}
function border(out,plants,b,origin){
  const {w,z,d,h}=b,x=b.x-origin,l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2,upper=d>1;
  out.solid(l,r,n,s,-8,h-.22,sea);
  out.solid(l,r,n,s,h-.22,h-.16,honey);
  out.solid(l,r,n,s,h-.16,h,milk);
  out.solid(l+.085,r-.085,n+.11,s-.07,h,h+.02,wood);
  const count=Math.round(w/(upper?.7:.48)),pitch=w/count;
  for(let j=0;j<count;j++){
    const seed=j+l,X=l+(j+.5)*pitch,H=.29+.24*chance(seed),Z=z+(upper?.19:.035)*Math.sin(j*1.74);
    const R=Math.min(pitch*.72,X-l,r-X,Z-n,s-Z);
    planting(plants,X,h+.012,Z,R,H,seed,upper);
    if(upper){
      if(X<30||X>38||j%5===0)continue;
      for(let i=-1;i<=1;i++){
        const u=X+i*.14,v=h+H+.11+.15*chance(seed,i);
        lathe(plants,u,h,Z,[[.028,.012],[.022,v-h-.24,C.leaf],[.074,v-h-.19,0x76558e],
          [.047,v-h-.04,0x9772ad],[0,v-h,0xc4a2d2]],3);
      }
    }else if(j%4<2){
      // Keep the blooms low, facing the tables across the court.
      const f=face(plants,X,Z-.1,0,-1);
      for(const i of [-1,1]){
        button(f,i*.099,h+H*.88+i*.035,.128,.026+i*.012,j%2?rose:peach);
        button(f,i*.099,h+H*.88+i*.035,.045,.035+i*.012,butter);
      }
    }
  }
}

// ------------------------------------------------------------------ paving
// Travertine bands frame small warm setts, laid across the walk by turns.
const SETTS=[0xebcda3,0xe4c398,0xf0d6ae,0xdfbb90,0xe8c8a0].map(c=>limed(c,.7));
const STRIP=limed(0xf8e8c9,.55),INLAY=limed(0xc98a68,.7),INLAY2=limed(0xdfad87,.7);
function setts(at,out,l,r,n,s,lay,seed){
  // at(u,v) with v growing north. lay 0 runs the long joints along u.
  const w=r-l,d=s-n,L=.66,W=.36,cols=Math.max(1,Math.round((lay?d:w)/L)),rows=Math.max(1,Math.round((lay?w:d)/W));
  const U=(lay?d:w)/cols,V=(lay?w:d)/rows,g=.014;
  for(let j=0;j<rows;j++)for(let i=0;i<cols+(j%2);i++){
    const a=Math.max(0,(i-(j%2)*.5)*U)+g,b=Math.min(lay?d:w,(i+1-(j%2)*.5)*U)-g,p=j*V+g,q=(j+1)*V-g;
    if(b-a<.04)continue;
    const c=SETTS[Math.floor(chance(i+seed*7,j+seed)*5)];
    const v=lay?[[p,a],[q,a],[q,b],[p,b]]:[[a,p],[b,p],[b,q],[a,q]];
    out.quad(...v.map(([x,y])=>at(l+x,n+y)).reverse(),c);
  }
}
function pave(out,l,r,n,s,h,seed=1,cut){
  const at=(x,z,k=0)=>[x,h-.012+k,z],m=.46,strip=(a,b,c,d,t=STRIP)=>out.quad(at(a,d,.012),at(b,d,.012),at(b,c,.012),at(a,c,.012),t);
  out.solid(l,r,n,s,-8,h-.022,0xb98f6c);
  if(cut)return at;
  // Butt the cotto fillet into the paving instead of overlaying it.
  const t=m-.075;
  strip(l,r,n,n+t);strip(l,r,s-t,s);
  strip(l,l+m,n+t,s-t);strip(r-m,r,n+t,s-t);
  strip(l+m,r-m,n+t,n+m,INLAY);strip(l+m,r-m,s-m,s-t,INLAY);
  const X=l+m,Y=n+m,w=r-l-2*m,d=s-n-2*m,nx=Math.max(1,Math.round(w/3)),nz=Math.max(1,Math.round(d/3)),b=.2;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const x0=X+i*w/nx+(i?b/2:0),x1=X+(i+1)*w/nx-(i<nx-1?b/2:0),z0=Y+j*d/nz+(j?b/2:0),z1=Y+(j+1)*d/nz-(j<nz-1?b/2:0);
    setts(at,out,x0,x1,z0,z1,(i+j)%2,seed+i*5+j);
    if(i)strip(x0-b,x0,Y+j*d/nz,Y+(j+1)*d/nz);
    if(j)strip(x0,x1,z0-b,z0);
  }
}
// The ticket court's floor is one great oval star of interlaced bands, the
// kind that draws a sloping square together. Flat, with no pointing arms.
function starCourt(out,b,origin){
  const {w,d,z,h}=b,x=b.x-origin,l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2,at=pave(out,l,r,n,s,h,1,true);
  const A=6.75,B=8.1,N=16,P=(k,j)=>{const a=(j+(k%2)/2)*2*pi/N,t=RINGS[k];return [x+A*t*Math.cos(a),z+B*t*Math.sin(a)]};
  const RINGS=[.13,.235,.36,.5,.655,.82,.985],flat=(pts,c,k=.004)=>{
    // Wind every inlay to face the sky, whichever way round it was drawn.
    const turn=pts.reduce((v,p,i)=>{const q=pts[(i+1)%4];return v+p[0]*q[1]-q[0]*p[1]},0);
    out.quad(...(turn>0?pts.slice().reverse():pts).map(p=>at(...p,k)),c);
  };
  // Setts to the corners, then the oval on top of them.
  const m=.46,strip=(a,b1,c,e)=>flat([[a,c],[b1,c],[b1,e],[a,e]],STRIP,.012);
  strip(l,r,n,n+m);strip(l,r,s-m,s);strip(l,l+m,n+m,s-m);strip(r-m,r,n+m,s-m);
  const nx=5,nz=6,cw=(w-2*m)/nx,cd=(d-2*m)/nz;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    // Cells wholly under the star are never laid.
    const cx=l+m+(i+.5)*cw-x,cz=n+m+(j+.5)*cd-z,e=((Math.abs(cx)+cw/2)/A)**2+((Math.abs(cz)+cd/2)/B)**2;
    if(e>.93)setts(at,out,l+m+i*cw,l+m+(i+1)*cw,n+m+j*cd,n+m+(j+1)*cd,(i+j)%2,i*5+j+31);
  }
  const ring=(t0,t1,c,k)=>{for(let i=0;i<48;i++){const q=(t,v)=>[x+A*t*Math.cos(v*pi/24),z+B*t*Math.sin(v*pi/24)];
    flat([q(t0,i),q(t1,i),q(t1,i+1),q(t0,i+1)],c,k)}};
  ring(0,.985,0xecd0a8,.002);ring(.985,1.03,INLAY,.012);ring(1.03,1.085,STRIP,.012);
  for(let k=0;k+2<RINGS.length;k++)for(let j=0;j<N;j++){
    const o=k%2,a=P(k,j),b1=P(k+1,j+o),c=P(k+2,j),e=P(k+1,j+o-1),q=[(a[0]+c[0])/2,(a[1]+c[1])/2];
    // Pull the lozenge in from its bands, so they interlace round it.
    const pull=v=>[q[0]+(v[0]-q[0])*.8,q[1]+(v[1]-q[1])*.8];
    flat([a,b1,c,e].map(pull),k%2?(j%2?INLAY2:0xe4bb95):(k%4?0xd9ab86:0xeac59d),.007);
  }
  for(let k=0;k+1<RINGS.length;k++)for(let j=0;j<N;j++)for(const g of [0,1]){
    const a=P(k,j),b1=P(k+1,j+(k%2)-g),dx=b1[0]-a[0],dz=b1[1]-a[1],L=Math.hypot(dx,dz),u=-dz/L*.052*(1+k*.16),v=dx/L*.052*(1+k*.16);
    flat([[a[0]+u,a[1]+v],[b1[0]+u,b1[1]+v],[b1[0]-u,b1[1]-v],[a[0]-u,a[1]-v]],STRIP,.012);
  }
  ring(0,.13,STRIP,.012);ring(.03,.095,0x2f8f8d,.016);ring(0,.03,honey,.018);
}
// Stone treads over glazed tile risers. Four tiles repeat along a flight.
const TILE=[[0xf6ead0,0x2f8f99],[0x2f7f95,0xf4cf6a],[0xf6ead0,0xc9583f],[0x3aa79c,0xf6ead0]];
export function flight(out,b,origin){
  const {w,d,z,run,rise,lo}=b,x=b.x-origin,n=z-d/2,s=z+d/2,cells=Math.round(d/.56),W=d/cells;
  for(let j=0;j<b.count;j++){
    const h=lo+rise*(j+1),e=x+w/2-j*run,f=face(out,e,s,1,0);
    out.solid(e-run,e,n,s,-8,h-.05,C.bone);
    out.solid(e-run,e+.0,n,s,h-.05,h,C.travertine);
    for(let i=0;i<cells;i++){
      const u=(i+.5)*W,[a,c]=TILE[(i+j*3)%4],y=h-rise+.012,H=rise-.066;
      f.rect(u,y,W-.03,H,.004,a);
      out.quad(f.at(u-W*.3,y+H/2,.008),f.at(u,y+.012,.008),f.at(u+W*.3,y+H/2,.008),f.at(u,y+H-.012,.008),c);
    }
  }
}
function corner(out,b){
  out.solid(7,10.85,141,146,-8,b.lo,C.bone);
  for(let j=0;j<b.count;j++){
    const X=10.85-j*b.run,Z=144.85-j*b.run,y=b.lo+j*b.rise,h=y+b.rise;
    out.solid(7,X,141,Z,y,h-.05,C.bone);out.solid(7,X,141,Z,h-.05,h,C.travertine);
    for(const [f,len] of [[face(out,X,Z,1,0),Z-141],[face(out,7,Z,0,1),X-7]])for(let i=0,m=Math.round(len/.56);i<m;i++){
      const W=len/m,u=(i+.5)*W,[a,c]=TILE[(i+j*3)%4],Y=y+.012,H=b.rise-.066;
      f.rect(u,Y,W-.03,H,.004,a);
      out.quad(f.at(u-W*.3,Y+H/2,.008),f.at(u,Y+.012,.008),f.at(u+W*.3,Y+H/2,.008),f.at(u,Y+H-.012,.008),c);
    }
  }
}

// ----------------------------------------------------------------- streets
// Ticket court. The corner palazzo turns its clock on the arrivals. Lower
// houses, and a columned walk along the south, let the afternoon sun in.
function* arrivals(out){
  building(out,{box:[70,81,144,152],top:8.7,tone:C.ochre,shutters:C.sea,roof:{rise:2.3,over:.66},sides:{
    S:{levels:[-1.2,3,6.1],foot:-4,kerb:.8,dado:C.mint,plinth:C.deep,rows:[{n:3,kind:'arch',sill:2,wide:1.45,bare:1},
      {n:3,kind:'tall',balcony:[1],hood:1,ajar:1,flowers:1,sill:.42,tall:1.95},{n:3,kind:['window','blank','window'],ajar:1,sill:.55,tall:1.25}],
      after:f=>clock(f,5.5,7.5,.82,-.02)},
    E:{levels:[-2.4,2.1,5.4],rows:[{n:2,kind:'stall',fill:.72,sill:.78,depth:.95,over:.5,tint:0x2a7a78,stock:market('flowers')},
      {n:2,kind:'tall',balcony:[1],ajar:1,hood:1,flowers:2,sill:.6,tall:1.9},{n:2,kind:'window',ajar:1,sill:.7,tall:1.4}]},
    N:{levels:[.1,3.5,6.1],foot:-3,plinth:0,after:f=>{rake(f,4,-2.4,11,.1);f.bar(.03,4,-3,-1.78,-.11,0,C.deep);f.bar(.03,4,-1.78,-1.62,-.11,.02,C.mint);f.bar(.03,4,-1.62,-1.57,-.11,.03,C.honey)},rows:[{n:3,kind:'arch',sill:1.05,wide:1.4,safe:1},{n:4,kind:'window',ajar:1,flowers:2,sill:.5,tall:1.5},{n:4,kind:'window',ajar:1,sill:.55,tall:1.25}]},
    W:{levels:[.1,4.6,6.1],rows:[{n:2,kind:'arcade',sill:.86,depth:.7,over:.7},{},{n:3,kind:'window',ajar:1,sill:.55,tall:1.25}]}
  }});
  chimney(out,73.2,146.6,9.8,1.5,C.apricot);yield;
  building(out,{box:[90,96,142.6,152],top:6.3,tone:C.siena,shutters:C.sage,roof:{rise:2,over:.6,axis:'z'},sides:{
    S:{levels:[-2.4,1.7,5.4],kerb:.8,rows:[{n:2,kind:'arcade',sill:.8,depth:.85,over:.55,fill:.62},{n:2,kind:'window',ajar:1,flowers:1,sill:1,tall:1.75}]},
    W:{levels:[-2.4,1.7,5.4],kerb:.8,rows:[{n:3,kind:'arcade',sill:.8,depth:.85,over:.55},{n:3,kind:'tall',balcony:[1],ajar:1,hood:1,flowers:1,sill:.8,tall:2}]}
  }});
  chimney(out,94.4,145.4,7.1,1.4);
  building(out,{box:[90,96,135,142.6],top:3.6,tone:C.cream,shutters:C.wine,roof:{rise:1.7,over:.5,axis:'z',hip:0},sides:{
    W:{levels:[-2.4,.9],rows:[{n:2,kind:['door','arch'],lamps:1,tint:C.wine},{n:3,kind:'window',sill:.72,tall:1.2,ajar:1}]}
  }});yield;
  building(out,{box:[70,77,133,137],top:7.1,tone:C.rose,shutters:C.deep,roof:{rise:1.8,over:.55,axis:'z'},sides:{
    S:{levels:[.1,4.3],foot:-3,kerb:1.1,rows:[{n:2,kind:'arch',sill:1.35,wide:1.35,safe:1},{n:2,kind:'tall',balcony:[0],ajar:1,flowers:1,sill:.55,tall:1.6}]},
    E:{levels:[5.6],rows:[]}
  }});yield;
  // South: a walk of slim columns, a tall house, then the pool arcade.
  building(out,{box:[81,98,170,172],top:2.7,tone:C.blush,shutters:C.sage,roof:{shed:'N',rise:1.35,over:.55,rich:'NE'},sides:{
    N:{levels:[-2.4,2.35],plinth:0,rows:[{n:5,kind:'loggia',depth:1.4,over:.44,rail:.92,lamp:1,back:C.apricot,r:.16}]}
  }});yield;
  building(out,{box:[70,81,170,172],top:7.2,tone:C.apricot,shutters:C.sea,roof:{rise:1.2,over:.6,rich:'NEW'},sides:{
    N:{levels:[-1.2,3.1,6.5],foot:-4,kerb:.8,dado:C.mint,plinth:C.deep,rows:[{n:3,kind:'arcade',sill:1.3,depth:.9,over:.7,fill:.58},{n:4,kind:'window',ajar:1,flowers:1,sill:.8,tall:1.6}]},
    E:{levels:[4.4],rows:[]},W:{levels:[4.4],rows:[]}
  }});yield;
  building(out,{box:[59.4,70,170,172],top:3.9,tone:C.straw,shutters:C.sage,roof:{rise:1,over:.5,rich:'NW'},sides:{
    N:{levels:[-1],foot:-4.2,kerb:.85,dado:C.mint,plinth:C.deep,rows:[]},
    W:{levels:[0],foot:-4,kerb:.62,dado:C.mint,plinth:C.deep,rows:[]}
  }});
  // Two blind arches clear of the spout and the round planter.
  // A terrace garden climbs behind. Cypresses show above the tiles.
  out.solid(61.4,98,172,179,-8,2.4,C.bone,0x8f9a58);
  for(const [x,z,h,r] of [[62.9,174.6,9.4,.72],[66,176.4,11,.82],[69,174.8,8.4,.68],[83.4,175.6,8.6,.74],[86.9,177,10.6,.84],[96.4,176,9.2,.76]])cypress(out,x,2.2,z,h,r,x);
  olive(out,91.8,2.3,175.2,1.55,3);olive(out,79.6,2.3,177.4,1.9,8);
}
// Café square: a low arcade over the mill pools on the sunny side, the town
// hall across the end, and the campanile at the turn of the hill.
function* square(out,village,origin){
  const band=[1.2,4.05];
  building(out,{box:[59.4,70,150,152],top:4.75,tone:C.cream,open:band,roof:{rise:1.05,over:.45},sides:{
    N:{levels:[.1,...band],rows:[{},{n:3,kind:'arcade',through:1,depth:1.8,fill:.74,over:.42,sill:0,rail:0,grille:1}]},
    S:{levels:[-1,...band],foot:-4,kerb:.85,dado:C.mint,plinth:C.deep,rows:[{},{n:3,kind:'arcade',through:1,depth:0,fill:.74,over:.42,sill:0}]}
  }});yield;
  building(out,{box:[40,48,134,146],top:11.7,tone:C.siena,shutters:C.deep,roof:{rise:2.4,over:.8},sides:{
    E:{levels:[.1,4.6,8.9],rows:[{n:4,kind:'arcade',depth:1,over:.75,sill:.02,fill:.7},
      {n:4,kind:'loggia',depth:1.7,rail:.85,over:.5,col:.46,lamp:1,back:C.straw,r:.19},{n:4,kind:'window',ajar:1,sill:.62,tall:1.45,hood:1}]},
    S:{levels:[.1,4.6,8.9],floor:3.3,kerb:.8,rows:[{},{n:3,kind:'tall',ajar:1,hood:1,flowers:1,sill:.95,tall:2},{n:3,kind:'window',ajar:1,sill:.62,tall:1.45}]},
    W:{levels:[3.3,7.6,8.9],rows:[{n:3,kind:'arch',sill:1.05,wide:1.35,safe:1},{},{n:3,kind:'window',ajar:1,sill:.62,tall:1.45}]}
  }});
  chimney(out,42.4,137.2,12.6,1.6,C.rose);yield;
  // Campanile. Four open belfry arches, one bell, a steep tiled cap.
  const tall=[13.6,17.2],belfry={n:1,kind:'arcade',through:1,depth:.5,fill:.62,over:.6,sill:.0,rail:.8},slit={n:1,kind:'arch',sill:1.5,wide:.8,bare:1};
  const shaft={levels:[.1,5.2,9.6,...tall],kerb:1.1,rows:[{},slit,{},belfry]},dial=f=>clock(f,2,11.6,1.18,-.04);
  building(out,{box:[40,44,153,157],top:18,tone:C.apricot,open:tall,quoins:true,roof:{rise:3.3,over:.62,cornice:1},sides:{
    S:{...shaft,foot:-3,after:dial},N:{...shaft,after:dial},E:{...shaft,after:dial},W:{...shaft,levels:[3.3,6.6,9.6,...tall],after:dial}
  }});
  for(const X of [40.12,43.2])for(const Z of [153.12,156.2])out.solid(X,X+.68,Z,Z+.68,...tall,C.bone);
  out.quad([40.1,17.2,153.1],[43.9,17.2,153.1],[43.9,17.2,156.9],[40.1,17.2,156.9],C.wood,.7);
  lathe(out,42,14.95,155,[[.78,0],[.72,.1,C.honey],[.5,.5,0xc8862e],[.4,1.05,C.honey],[.12,1.25,0xc8862e],[.05,2.2,C.ink]],14);yield;
  building(out,{box:[44,52.4,153,155],top:7.3,tone:C.straw,shutters:C.sea,roof:{rise:1.1,over:.6,rich:'NSE'},sides:{
    S:{levels:[0,3.1,6.6],foot:-4,kerb:.62,dado:C.mint,plinth:C.deep,rows:[{},{n:4,kind:'window',ajar:1,flowers:2,sill:.95,tall:1.55}]},
    N:{levels:[.1,3.1,6.6],floor:1.7,rows:[{n:4,kind:'arch',sill:1.35,wide:1.05,safe:1,bare:1},{n:4,kind:'window',ajar:1,flowers:1,sill:.95,tall:1.55}]},
    E:{levels:[5.2],rows:[]}
  }});
  building(out,{box:[52.4,59.4,153,155],top:4.6,tone:C.rose,shutters:C.sage,roof:{rise:1,over:.45,rich:'NS'},sides:{
    S:{levels:[.65],foot:-3,kerb:.7,dado:C.mint,plinth:C.deep,rows:[]},
    N:{levels:[.1,4],rows:[{n:3,kind:'arch',sill:1.5,wide:1.05,safe:1}]},
    E:{levels:[0],foot:-3,kerb:.62,dado:C.mint,plinth:C.deep,rows:[]}
  }});
  building(out,{box:[57.4,59.4,150,153],top:4.6,tone:C.rose,shutters:C.sage,roof:{rise:.9,over:.45,rich:'EW',axis:'z'},sides:{
    W:{levels:[.1,4],rows:[{n:1,kind:'arch',sill:1.2,wide:1.1,safe:1}]},
    E:{levels:[0,4],foot:-4,kerb:.62,dado:C.mint,plinth:C.deep,rows:[{n:1,kind:'arch',sill:1.2,wide:1.1,bare:1}]}
  }});yield;
}
// Two tiers of round arches, as in the arena they lead to.
const TIERS=[{kind:'arcade',sill:2.1,depth:.95,over:.55,fill:.62},{kind:'arcade',sill:.55,through:1,depth:1.8,over:.75,fill:.62}];
function* upperTown(out){
  const band=[4.5,7.4];
  building(out,{box:[32,40,155,157],top:8.2,tone:C.cream,open:band,roof:{rise:1,over:.45},sides:{
    N:{levels:[3.3,...band],rows:[{},{n:2,kind:'arcade',through:1,depth:1.8,fill:.72,over:.42,sill:0,grille:1}]},
    S:{levels:[.1,...band],kerb:.8,dado:C.mint,plinth:C.deep,rows:[{},{n:2,kind:'arcade',through:1,depth:0,fill:.72,over:.42,sill:0}]}
  }});yield;
  building(out,{box:[28,40,134,139],top:10.3,tone:C.blush,shutters:C.sage,roof:{rise:2,over:.66},sides:{
    S:{levels:[3.3,7.1],rows:[{n:4,kind:['stall','door','stall','arcade'],fill:.74,sill:.75,doorSill:.02,depth:.95,over:.55,tint:0xb8493a,stock:market('fruit')},
      {n:4,kind:'tall',balcony:[1,3],ajar:1,hood:1,flowers:2,sill:.6,tall:1.85}]},
    E:{levels:[8.6],rows:[]},W:{levels:[8.6],rows:[]}
  }});
  chimney(out,37.4,136,11.2,1.4);yield;
  // The last big house carries the arena's order: navy and mint course,
  // deep lower arches, a columned gallery above.
  building(out,{box:[9,28,146,155],top:14.7,tone:C.cream,shutters:C.sea,roof:{rise:2.6,over:.8},sides:{
    N:{levels:[6.7,10.9,14.4],foot:2.6,plinth:0,after:f=>{rake(f,0,3.3,8.5,6.7);f.bar(8.5,19,6.1,7.32,-.11,0,C.deep);f.bar(8.5,19,7.32,7.48,-.11,.02,C.mint);f.bar(8.5,19,7.48,7.53,-.11,.03,C.honey)},rows:[{n:6,kind:'arcade',sill:.95,depth:.95,over:.62,fill:.62},
      {n:6,kind:'arcade',sill:.72,depth:1.15,over:.6,fill:.62,rail:.62}]},
    E:{levels:[3.3,7.3,10.9,14.4],dado:C.mint,plinth:C.deep,rows:[{n:3,kind:['stall','door','stall'],sill:.8,doorSill:.02,depth:1.1,over:.55,fill:.72,tint:0x2a7a78,stock:market('pots'),lamps:1},
      {n:3,kind:'tall',balcony:[1],ajar:1,hood:1,flowers:2,sill:.6,tall:2},{n:3,kind:'loggia',depth:1.6,rail:.7,over:.5,col:.44,back:C.apricot,plain:1}]}
  }});
  chimney(out,24.6,152.6,16,1.5,C.apricot);yield;
  building(out,{box:[10.85,28,136,139],top:13.4,tone:C.apricot,shutters:C.sage,roof:{rise:1.6,over:.66,rich:'SE'},sides:{
    S:{levels:[6.7,10.1],foot:2.6,plinth:0,after:f=>rake(f,17.15,3.3,8.65,6.7),rows:[{n:5,kind:['door','window','window','window','window'],sill:null,tall:1.55,flowers:1,safe:1,tint:C.sage},{n:5,kind:'tall',balcony:[2],ajar:1,flowers:1,sill:.55,tall:1.75}]},
    E:{levels:[11.6],rows:[]}
  }});yield;
  // Pier at the last bend, in front of the arena's own outer wall.
  out.solid(7.12,8.99,139,140.4,-8,29.6,C.bone);
  building(out,{box:[7.12,10.85,139,141],top:17,tone:C.cream,quoins:false,roof:{rise:1.5,over:.5,rich:'SE'},sides:{
    S:{levels:[8,12.5,16.6],foot:6,kerb:.5,dado:C.mint,plinth:C.deep,rows:[{n:1,kind:'arcade',sill:.85,depth:.7,fill:.54,over:.8,rail:.6},{n:1,kind:'arcade',sill:.7,depth:.7,fill:.54,over:.8,rail:.6}]},
    E:{levels:[8,12.5,16.6],foot:5.6,kerb:.5,dado:C.mint,plinth:C.deep,rows:[{n:1,kind:'arcade',sill:.85,depth:.6,fill:.62,over:.8,rail:.6},{n:1,kind:'arcade',sill:.7,depth:.6,fill:.62,over:.8,rail:.6}]}
  }});yield;
}
// The walls that hold the training pools. Same beds, lower or roofed tops.
export function* poolWallsView(root,terrain,near){
  const out=mason(root,'Mill · reservoir and wheel tower'),race=(f,h,D)=>{
    const n=9;for(let i=0;i<n;i++){const u=h.x-h.w/2+(i+.5)*h.w/n;f.rect(u,h.sill,h.w/n,h.spring+h.rise-h.sill,D+.01,i%2?0x24646d:0x2a727a,.9)}
  };
  // Wheel tower. The lesson wall stays pale and plain, so Joelbot reads
  // clearly against it all the way up the shaft.
  building(out,{box:[7,32,157,165],top:14.4,tone:C.cream,shutters:C.sea,roof:{rise:2.7,over:.8},sides:{
    S:{levels:[.1,10.5],foot:-4,kerb:.5,dado:C.mint,plinth:C.deep,rows:[{holes:[{x:19.5,w:6.5,sill:1.5,spring:3.1,rise:3.25,depth:.9,kind:'arcade'}],fit:race,quiet:1},
      {n:7,kind:'window',ajar:1,sill:.9,tall:1.7}]},
    E:{levels:[.1,5.3,10.5],kerb:.8,dado:C.mint,plinth:C.deep,rows:[{n:1,kind:'arcade',wide:3.6,fill:.5,sill:1.2,depth:1.2,over:.7},
      {n:2,kind:'tall',balcony:[0,1],ajar:1,hood:1,flowers:2,sill:1.2,tall:2.5},{n:3,kind:'loggia',depth:1.8,rail:.85,over:.55,col:.44,back:C.straw,plain:1,lamp:1}]},
    W:{levels:[6.7,11.6],foot:2.4,kerb:.9,dado:C.mint,plinth:C.deep,rows:[{n:2,...TIERS[0]},{n:3,kind:'window',sill:.6,tall:1.5,ajar:1}]}
  }});yield;
  // The counterweight wall stands over both roofs. Its street side gets the
  // same plaster, a blind arcade and a tiled coping; the shaft side is as was.
  building(out,{box:[16.2,16.68,165.02,170.98],low:9.9,top:17.3,tone:C.blush,quoins:false,roof:{none:1},sides:{E:{levels:[9.9,16.9],plinth:0,foot:9.9,
    rows:[{n:3,kind:'arcade',sill:4.4,depth:.14,over:.5,fill:.66,fit:()=>{},back:C.rose}]}}});
  tiles(out,[15.55,16.7,162.45,171.15],18,{rise:.62,over:.22,axis:'z',hip:0,tails:false,seed:5});yield;
  // Upper reservoir. The high tier is open to the sky, like the bowl's.
  const sky=[11.7,16.2],wall=(box,sides,n)=>building(out,{box,top:17.4,tone:C.cream,quoins:false,open:n?sky:null,sides});
  const tier=(n,through)=>({levels:[6.7,...sky],foot:2.4,kerb:.9,dado:C.mint,plinth:C.deep,rows:[{n,...TIERS[0]},through?{n,...TIERS[1],depth:through}:{n,...TIERS[0],sill:.7,over:.75,rail:.6}]});
  wall([-9,-7,141,184],{E:tier(9,1.8),W:{levels:[8,...sky],plinth:0,rows:[{},{n:9,...TIERS[1],depth:0}]}},1);yield;
  wall([-7,12,182,184],{N:tier(4,1.8),S:{levels:[8,...sky],plinth:0,rows:[{},{n:4,...TIERS[1],depth:0}]}},1);
  wall([7,9,146,157],{W:tier(2,0),E:{levels:[15.4],rows:[]}},0);yield;
  // South basin: an aqueduct over the far bank and a low gardener's range.
  building(out,{box:[44,61.4,175,177],top:8.6,tone:C.travertine,quoins:false,open:[4,7.4],sides:{
    N:{levels:[0,4,7.4],foot:-4,kerb:.62,dado:C.mint,plinth:C.deep,rows:[{n:5,kind:'arcade',sill:1.2,depth:.85,over:.5,fill:.68},{n:5,kind:'arcade',sill:.35,through:1,depth:1.8,over:.6,fill:.68}]},
    S:{levels:[0,4,7.4],plinth:0,rows:[{},{n:5,kind:'arcade',sill:.35,through:1,depth:0,over:.6,fill:.68}]}
  }});yield;
  building(out,{box:[59.4,61.4,172,175],top:3.9,tone:C.rose,roof:{rise:.8,over:.45,rich:'W',axis:'z'},sides:{W:{levels:[0],foot:-4,kerb:.62,dado:C.mint,plinth:C.deep,rows:[]}}});
  building(out,{box:[44,46,177,184],top:5.8,tone:C.blush,shutters:C.sage,roof:{rise:.9,over:.5,rich:'W',axis:'z'},sides:{
    W:{levels:[.1,3.6],kerb:.8,dado:C.mint,plinth:C.deep,rows:[{n:2,kind:'arch',sill:1.2,wide:1.3,safe:1},{n:3,kind:'window',ajar:1,sill:.5,tall:1.1}]}}});
  building(out,{box:[32,44,182,184],top:7.2,tone:C.straw,shutters:C.sea,roof:{rise:1,over:.55,rich:'N'},sides:{
    N:{levels:[.1,4,6.8],kerb:.8,dado:C.mint,plinth:C.deep,rows:[{n:4,kind:'arcade',sill:.9,depth:.9,over:.6},{n:4,kind:'window',ajar:1,flowers:1,sill:.75,tall:1.5}]}}});
  out.finish();yield;
  // The gallery's near block has its own mesh: the profile camera hides it.
  building(near,{box:[12,32,171,184],top:14.2,tone:C.rose,shutters:C.sea,roof:{rise:2.6,over:.7,rich:'NEW'},sides:{
    E:{levels:[.1,5.3,9.6],kerb:.8,dado:C.mint,plinth:C.deep,rows:[{n:3,kind:'arcade',sill:1,depth:1,over:.7},{n:3,kind:'tall',balcony:[1],ajar:1,hood:1,flowers:1,sill:.8,tall:2.3},{n:4,kind:'window',ajar:1,sill:1,tall:1.7}]},
    N:{levels:[.1,9.6],kerb:.5,rows:[{},{n:6,kind:'window',ajar:1,sill:1,tall:1.7}]},
    W:{levels:[6.7,10.6],kerb:.62,dado:C.mint,plinth:C.deep,rows:[{n:3,kind:'arcade',sill:.9,depth:.9,over:.6},{n:3,kind:'window',ajar:1,sill:.7,tall:1.6}]}
  }});
}

export function* ticketVillageView(root,terrain,origin){
  const {village}=terrain;
  // Three static batches, east to west, so a view down one street does not
  // submit the whole hill. They share one material.
  const outs=['ticket court','café square','upper town'].map(k=>mason(root,'Mill · village · '+k));
  const at=x=>outs[x>70?0:x>40?1:2];
  starCourt(outs[0],terrain.route.find(b=>b.x-origin===88.5&&b.z===161),origin);
  flight(outs[0],terrain.route.find(b=>b.kind==='tutorialStairs'&&b.x-origin>70),origin);
  // Bridge the reader's threshold up to the paddles.
  outs[0].solid(96,97.05,158,160,-2.6,-2.4,C.travertine);
  let seed=3;
  for(const b of village.paving){
    const x=b.x-origin,out=at(x);
    if(b===village.turn)corner(out,b);
    else if(b.timberStair){flight(out,b,origin);rails(out,b,origin)}
    else pave(out,x-b.w/2,x+b.w/2,b.z-b.d/2,b.z+b.d/2,b.h,seed++);
    yield;
  }
  // The boom clears the solid rims. Only the planting above them can
  // share the follow camera cutaway, never the paving or shopfronts.
  const plants=mason(root,'Mill · village · planting');
  for(const b of village.boxes)border(at(b.x-origin),plants,b,origin);
  yield* arrivals(outs[0]);yield* square(outs[1],village,origin);yield* upperTown(outs[2]);
  for(const x of [29.1,38.9])cypress(plants,x,4.3,154.25,5.6,.46,x);
  for(const b of village.shops){shop(at(b.x),b,origin);yield}
  for(const {type,x,z,h} of village.furniture){
    const out=at(x);
    if(type==='fountain')fountain(out,x,h,z);
    else if(type==='table')table(out,x,h,z);
    else tub(out,plants,x,h,z,x===49.4||x===29.6||x===17.65);
  }
  yield;for(const out of outs){out.finish();yield}
  return plants.finish();
}
