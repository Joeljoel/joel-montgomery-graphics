import * as T from './vendor/three.module.min.js';
import {discharge} from './club-discharge.js?v=0.1353.0-dev';
import {makeBatch,joint,span,driver,forward,across,sides,clamp,ease,tau,
  black,ink,iron,steel,navy,pearl,brass,aqua,pink,gold,ice,purple} from './club-kit.js?v=0.1350.0-dev';

const shell=0x373668,cuff=0xf7dbbc;
function screen(head){
  const face=joint(head,'Pixel glass',0,-.026,.467);
  const looks=[
    ['.......##','.....####','...######','.#######.','..#####..','...##....'],
    ['##....##.','.##..##..','..####...','..####...','.##..##..','##....##.'],
    ['...###...','..#####..','.###.###.','###...###','##.....##','.........'],
    ['.........','.........','########.','########.','.........','.........'],
    ['.........','.........','...###...','...###...','.........','.........'],
    ['...###...','..#####..','..#####..','..#####..','..#####..','...###...']
  ].map((mask,k)=>{
    const g=makeBatch();
    for(const s of sides)for(const [i,row] of mask.entries())for(let j=0;j<row.length;j++){
      if(row[j]!=='.'){
        const x=s*(.071+.030*j),y=.084-i*.032;
        g.quad([x-.014,y-.014,.004],[x+.014,y-.014,.004],[x+.014,y+.014,.004],[x-.014,y+.014,.004],
          [pink,gold,0x3abaff,ice,0x388bf9,0x38adff][k]);
      }
    }
    return g.mesh(face,['Glare','Tripped','Smile','Blink','Boot','Awake'][k]);
  });
  return k=>looks.forEach((m,i)=>m.visible=i===k);
}

function headset(parent){
  const head=joint(parent,'Headphones and visor',0,.72,0),g=makeBatch();
  g.box(shell,0,0,0,1.28,.86,.92,.347);
  g.box(pearl,0,-.029,.214,1.133,.654,.482,.19);
  g.box(black,0,-.029,.29,1.04,.544,.356,.158);
  g.box(0x242443,0,.178,.465,.733,.019,.011);
  g.ring(ink,0,.025,-.036,.733,.081,undefined,Math.PI);
  g.ring(pink,0,.025,.012,.755,.045,undefined,Math.PI-.54,.27);
  for(const s of sides){
    g.box(steel,s*.685,.207,-.058,.173,.294,.215,.045,[0,0,s*.19]);
    g.drum(ink,s*.62,-.018,.017,.339,.219,across);
    g.drum(cuff,s*.746,-.018,.017,.337,.172,across);
    g.drum(shell,s*.843,-.018,.017,.265,.073,across);
    g.ring(aqua,s*.875,-.018,.017,.241,.024,[0,Math.PI/2,0]);
    for(let i=-1;i<=1;i++)g.box(pink,.885*s,-.027,.019+.083*i,.026,i?.103:.211,.051,.008);
    g.drum(brass,.292*s,.379,.02,.095,.065);
    g.ball(gold,.292*s,.407,.02,.068,.091,.068);
    g.box(steel,.352*s,-.014,-.461,.116,.282,.033,.014);
  }
  g.mesh(head,'Porcelain seal · padded headband');
  return {head,look:screen(head)};
}

function arm(parent,body,s){
  const pod=joint(body,'Horn',s*.878,.125,.018),p=makeBatch();
  p.ball(shell,0,0,0,.47,.436,.441);p.drum(brass,0,.407,0,.104,.09);p.ball(gold,0,.462,0,.076,.097,.076);
  driver(p,0,0,.312,.394);p.mesh(pod,'Shoulder loudspeaker');
  const j=makeBatch();j.ring(aqua,0,0,0,.309,.024);
  const cone=j.mesh(pod,'Excursion');
  const b=makeBatch();
  b.drum(ink,0,0,0,.146,1);b.drum(steel,0,.19,0,.164,.38);b.drum(pearl,0,.12,0,.174,.13);
  const upper=b.mesh(parent,'Upper arm');
  const e=makeBatch();e.ball(iron,0,0,0,.192);
  e.drum(ink,s*.151,0,0,.117,.114,across);e.drum(pink,s*.21,0,0,.078,.025,across);
  const elbow=e.mesh(parent,'Elbow pin');
  const f=makeBatch();
  f.drum(black,0,0,0,.137,1);
  f.drum(shell,0,.041,0,.242,.73,undefined,.84);
  f.drum(cuff,0,.293,0,.247,.225);f.drum(iron,0,.414,0,.201,.045);
  f.box(steel,0,-.014,.205,.156,.38,.074,.033);
  const fore=f.mesh(parent,'Turned gauntlet');
  const hand=joint(parent,'Scratch grip'),h=makeBatch();
  h.box(ink,0,0,0,.39,.218,.336,.096);
  for(const k of [-1,0,1]){
    h.box(iron,k*.131,-.007,.123,.127,.182,.17,.048);
    h.box(cuff,k*.131,-.072,.216,.118,.156,.19,.055,[.48,0,0]);
  }
  h.box(cuff,-s*.208,-.02,.012,.147,.153,.191,.051,[0,-s*.47,0]);
  h.mesh(hand,'Finger caps');
  const shoulder=new T.Vector3(),mid=new T.Vector3(),target=new T.Vector3(),ear=new T.Vector3(s*.966,2.302,.243);
  return (beat,press,wind,punch,stun,recoil,happy,t,rest)=>{
    pod.rotation.y=s*(.165+.088*Math.sin(Math.PI*beat));
    cone.position.z=.374+press*.056;
    const scratch=Math.sin(beat*tau*1.5+s),right=s>0;
    const solo=(Math.floor((beat+1)/4)%2===0)===right;
    const mix=solo?1:0;
    const throwUp=solo?wind:0;
    // Keep one hand working the vinyl while the other cues the room.
    const clap=happy*ease(-2*s*Math.sin((beat+1)*Math.PI/4))*(.5+.5*Math.sin(beat*Math.PI+s*1.5));
    const up=Math.max(throwUp,clap,recoil*.6);
    const listen=(1-mix)*Math.pow(Math.max(0,Math.sin((beat-.85)*Math.PI/4)),4)*(1-wind)*(1-happy)*(1-stun)*(1-rest);
    const x=1.115+(mix?.186*scratch:-.18)+up*.47+stun*.24;
    target.set(s*x,.995+Math.abs(scratch)*.042+.02*press+2.01*up-.103*punch,
      1.001+.119*Math.cos(beat*tau+s)-.67*up+.13*stun);
    target.lerp(ear,listen);
    target.x+=(s*1.37-target.x)*rest;
    target.y+=(1.006-target.y)*rest;
    target.z+=(1.12-target.z)*rest;
    shoulder.copy(pod.position).applyMatrix4(body.matrix);
    // Folding elbow, with the pole outside the body; ends stay seated on
    // the horn and wrist even through a moving-body two-handed drop.
    const reach=shoulder.distanceTo(target),bend=Math.sqrt(Math.max(.012,.89**2-.25*reach**2));
    mid.lerpVectors(shoulder,target,.5);
    mid.x+=s*(.14+bend*.62);mid.y-=.21+bend*.34;mid.z-=.17+.29*bend;
    elbow.position.copy(mid);span(upper,shoulder,mid);span(fore,mid,target);
    hand.position.copy(target);
    hand.rotation.set(-1.49*up+.08*Math.cos(t*12),s*(.22*scratch+.49*listen),s*(.17*up+.94*listen));
    hand.rotation.y*=1-rest;
  };
}

function platter(parent,s){
  const g=makeBatch(),x=s*1.115,c=s>0?pink:aqua;
  g.drum(steel,0,.748,0,.536,.094);g.drum(black,0,.806,0,.49,.04);
  g.ring(c,0,.827,0,.461,.019,forward);
  for(const r of [.319,.353,.376])g.ring(iron,0,.828,0,r,.005,forward);
  g.drum(c,0,.823,0,.131,.023);
  g.box(ice,.397,.838,0,.068,.014,.025);
  const m=g.mesh(parent,'Cue vinyl');m.position.set(x,0,1.02);return m;
}

export function discJockey(parent,club,contact){
  const base=joint(parent,'DJ',0,club.stage,club.dj);
  // Only the friendly DJ uses guest contact. Leave the combat chest,
  // final blow, reboot and deck controls entirely with the club.
  const [x,z]=club.site.point(0,club.dj);
  const post={x,z,y:club.floor+club.stage+.74,h:club.site.angle,fixture:'DJ',contactHeight:1.84};
  const host={zone:'club',role:'host',anchored:true,pose:()=>post,
    shown:()=>club.clear&&club.buried&&!club.ride&&club.cheer>=club.finale.friendly};
  contact?.register(host);
  const booth=makeBatch();
  booth.box(ink,0,.357,1.02,3.87,.701,1.23,.124);
  booth.box(steel,0,.632,1.02,3.985,.201,1.291,.089);
  booth.box(navy,0,.723,1.02,3.801,.072,1.20,.033);
  booth.box(black,0,.336,1.639,2.78,.35,.08,.039);
  // The existing front panel wipes to the selected record's colour on cue.
  const leds=makeBatch(),colours=[aqua,pink,gold].map(c=>new T.Color(c));
  for(let j=-9;j<=9;j++){
    leds.box(j>0?pink:aqua,j*.13,.343,1.687,.061,.11+.109*(.5+.5*Math.cos(j*1.13)),.015);
  }
  const strip=leds.mesh(base,'Deck LEDs').geometry.attributes.color,original=strip.array.slice();
  let lastSweep=-1,lastDeck=-1;
  function panel(){
    const deck=club.mode==='dance'?club.deck:-1;
    const sweep=deck<0?-1:Math.floor(20*clamp((club.seconds-club.deckAt)/club.dance.unit*2));
    if(lastDeck===deck&&lastSweep===sweep)return;
    lastDeck=deck;lastSweep=sweep;
    if(deck<0)strip.array.set(original);
    else for(let i=0;i<strip.count;i++){
      const bar=Math.floor(19*i/strip.count);
      const c=colours[bar<sweep?deck:(deck+2)%3];
      if(bar===sweep)strip.setXYZ(i,1,1,1);
      else strip.setXYZ(i,c.r,c.g,c.b);
    }
    strip.needsUpdate=true;
  }
  for(let k=-2;k<=2;k++){
    booth.box(black,k*.145,.765,1.194,.049,.019,.48);
    booth.box(pearl,k*.145,.801,1.18+.106*Math.cos(k*5.1),.092,.071,.104,.018);
    for(let j=0;j<2;j++)booth.drum(j?gold:steel,k*.146,.814,.55+j*.22,.043,.105);
  }
  for(const s of sides){
    booth.box(iron,s*1.62,.331,1.619,.248,.615,.135,.038,[0,0,-s*.195]);
    booth.drum(brass,1.76*s,.773,1.42,.088,.067);
    booth.ball(gold,1.76*s,.844,1.42,.071);
    for(let i=0;i<5;i++)booth.box(i%2?pink:aqua,(.69+i*.192)*s,.767,1.54,.132,.042,.099,.01);
    booth.box(ink,s*.508,.195,0,.637,.368,.82,.127);
    booth.box(steel,s*.508,.262,.074,.614,.353,.787,.133);
    booth.box(ink,.508*s,.253,.442,.328,.121,.092,.031);
    booth.box(aqua,.508*s,.276,.498,.254,.051,.021);
    booth.drum(iron,s*.505,.468,0,.259,.462,undefined,.84);
    booth.drum(cuff,s*.498,.566,0,.225,.115);
    booth.rod(ink,[s*.491,.642,0],[s*.274,1.08,0],.17);
    booth.drum(steel,s*.483,.741,0,.197,.282,across);
    booth.ring(pink,s*.62,.741,0,.12,.024,[0,Math.PI/2,0]);
  }
  booth.mesh(base,'Dual decks · crossfader · ankle servos');
  const decks=sides.map(s=>platter(base,s));
  const body=joint(base,'Suspension',0,1.53,0),g=makeBatch();
  g.ball(ink,0,-.368,0,.522,.466,.384);
  g.box(steel,0,-.364,.287,.552,.48,.188,.091);
  for(const y of [-.439,-.34])g.box(black,0,y,.391,.317,.053,.016,.007);
  g.ball(shell,0,.024,0,.851,.651,.538);
  g.box(pearl,0,.042,.325,1.108,.755,.429,.201);
  g.box(black,0,.043,.527,.91,.305,.083,.034);
  g.box(steel,0,.342,.265,.458,.286,.332,.044);
  g.box(cuff,0,.052,-.431,.981,.718,.267,.119);
  for(const s of sides){
    g.box(pink,.594*s,-.166,.352,.085,.414,.096,.025,[0,s*.541,-s*.36]);
    g.box(ink,s*.552,-.249,.252,.121,.205,.11,.022);
  }
  for(let k=-1;k<=1;k++)g.box(pink,0,.091+k*.109,-.578,.633,.056,.04,.017);
  g.mesh(body,'Ceramic yoke and amplifier');
  const vu=[aqua,gold,pink].map((c,i)=>{
    const l=makeBatch();l.box(c,0,0,0,.224,.147,.071,.028);
    const m=l.mesh(body,'VU cell');m.position.set((i-1)*.272,.043,.579);return m;
  });
  const {head,look}=headset(body),arms=sides.map(s=>arm(base,body,s));
  const zap=discharge(base,club.finale),target=new T.Vector3();
  const burst=makeBatch();
  for(let i=0;i<16;i++){
    const a=i*tau/16,x=Math.cos(a),y=Math.sin(a),r=i%2?.68:.5;
    burst.rod(i%2?gold:ice,[r*x,r*y,0],[(r+.22)*x,(r+.22)*y,.063],.026,5);
  }
  const hit=burst.mesh(base,'VU contact',true);
  hit.material=hit.material.clone();
  const sparks=joint(base,'Short circuit',0,3.18,0);
  for(let i=0;i<5;i++){
    const a=i*tau/5,j=makeBatch();
    for(const k of [0,1])j.box(i%2?ice:gold,0,0,0,.246,.064,.063,.012,[0,0,k*Math.PI/2]);
    j.mesh(sparks,'Star').position.set(.792*Math.sin(a),.112*Math.sin(a*2),.792*Math.cos(a));
  }
  return (beat,t,press,wind,punch,time)=>{
    const win=club.clear,stun=club.vulnerable?ease((beat-63)*3):0;
    panel();
    const age=club.cheer+1e-9,show=club.mode==='finale',shock=zap(show?age:-1);
    const happy=win?ease((age-3.94)/.58):0,rest=show?ease((age-1.98)/.25)*(1-happy):0;
    const recoil=show?clamp(ease(club.stagger/.73)+shock*.54):ease(club.stagger/.73);
    const sway=Math.sin(beat*Math.PI*.5),nod=Math.cos(beat*tau);
    const energy=1-stun;
    hit.visible=club.stagger>.49;
    if(hit.visible){
      const k=(.82-club.stagger)/.33;
      hit.position.set(0,club.chest.y-club.stage-club.floor,.72+.86*k);
      hit.scale.setScalar(.36+k*1.68);hit.material.opacity=1.63*(1-k);
    }
    body.position.set(.106*sway*energy,1.547+.065*nod*energy-.193*stun-.113*punch+.117*wind,
      .045+.075*stun-.24*recoil);
    body.rotation.set(.079+.14*punch+.29*stun-.46*recoil,.156*sway*energy,.076*sway+.135*stun+.228*recoil);
    head.rotation.set(.06+.164*press*energy+.225*stun-.165*wind,-.21*sway,.119*Math.sin(Math.PI*beat)+stun*.21);
    if(show&&age<4.52){
      const lift=.24*ease((age-2.79)/.105)+.32*ease((age-3.05)/.097)+.44*ease((age-3.27)/.16);
      const sag=ease((age-2.06)/.34)*(1-lift);
      const shake=shock*Math.sin(89*age),jerk=shock*Math.cos(63*age);
      const still=1-happy;
      body.position.lerp(target.set(.064*shake,1.54-.235*sag+.058*jerk,.045+.115*sag-.18*shock),still);
      body.rotation.set(.241*sag-.22*shock+happy*body.rotation.x,.093*shake+happy*body.rotation.y,
        .112*sag+.14*jerk+happy*body.rotation.z);
      head.rotation.set(.276*sag+.19*shake+happy*head.rotation.x,.16*jerk+happy*head.rotation.y,
        -.16*sag-.25*shake+happy*head.rotation.z);
    }
    const r=host.contact?.react&&host.pose(time).react;
    if(r){
      const k=Math.min(1,r.stagger);
      body.rotation.x+=.47*r.tilt;
      head.rotation.x+=.24*k;
      head.rotation.z+=r.side*.14*k;
    }
    body.updateMatrix();
    // No lit pixels during the blackout. The two catches progressively
    // fill the matrix, then the eyes curl up on the chime.
    const face=age<2.2?1:age<3.15?-1:age<3.23?4:age<3.45?-1:age<3.58?3:age<3.77?-1:age<4?5:2;
    look(win?face:stun||recoil>.37?1:beat%8>7.84?3:0);
    for(const [i,m] of vu.entries()){
      m.visible=win?age>=4+i*.12931:i<3-club.hits;
      m.scale.y=win||stun?.92+.3*nod:.72+.53*Math.max(.05,Math.sin(beat*tau-i));
    }
    for(let i=0;i<2;i++){
      decks[i].rotation.y=beat*2+.533*Math.sin(beat*tau*1.5+i);
      arms[i](beat,press,wind,punch,stun,recoil,happy,t,rest);
    }
    sparks.visible=stun>0;sparks.rotation.y=t*3.72;sparks.rotation.z=.19*Math.sin(t*5);
    sparks.position.y=2.974+.045*nod;
  };
}
