'use strict';
// The two landings, collision, choreography and score all use the Souvenirs
// shutter frame. u runs to the right, negative v heads through the shop.
// Heights are absolute in the sim, measured from the club deck in the art.
function createSecretClub(d,site,solid,plaza){
  // Leave the hoist and both of its landings in the shop frame. Thirteen
  // extra bays put a full camera orbit between the floor and the entrance.
  const floor=-26,roof=15,front=-22.5,back=-73,half=15,gate=-60.6,stage=5.4,dj=-70.15;
  const apron=-36,checkpointV=-32.5;
  const shaft={half:2.8,near:-15.5,far:-20.6,duration:4.25};
  const sat=x=>Math.min(1,Math.max(0,x)),ease=x=>sat(x)**2*(3-2*sat(x));
  const point=(u,v)=>{const [x,z]=site.point(u,v);return {x:x+d.origin,z}};
  const U=p=>site.u(p.x-d.origin,p.z),V=p=>site.v(p.x-d.origin,p.z);
  const shapes=[];
  function block(l,r,b,f,lo,hi,name){
    const box=solid(l,r,b,f,lo-plaza,hi-plaza);
    Object.assign(box,{club:name,camera:true});
    shapes.push(box);
    return box;
  }
  const below=(l,r,b,f,h,name)=>block(l,r,b,f,floor,floor+h,name);
  const {half:w,near,far,duration}=shaft;
  // Always leave a real car at the open landing. Close the other leaf
  // before the floor can move. The shaft never intersects park solids.
  const car=block(-w,w,far-.2,near+.2,plaza-.55,plaza,'car');
  const upper=block(-w-.4,w+.4,near-.18,near+.21,floor-.5,plaza+6.6,'street grille');
  const lower=block(-w-.4,w+.4,far-.21,far+.18,floor-.5,plaza+6.6,'house grille');
  // Permanent shaft lining beyond the moving grilles.
  block(-w,w,near+.06,near+.29,floor-.5,plaza-.06,'shaft');
  block(-w,w,far-.29,far-.06,floor+5.8,plaza+6.6,'shaft');
  const lid=block(-w,w,far-.2,near+.2,plaza+5.8,plaza+6.55,'cab roof');
  lid.bottomAt=()=>car.h+5.8;
  // One analytic platform, on the same 1.5 m grid as the mesh. Keep the
  // outer slab and threshold continuous. There are no exposed floor gaps.
  const pitch=1.5,cols=20,rows=16,first=apron-rows*pitch;
  const heights=new Float64Array(cols*rows),pads={};
  const stroke=new Float64Array(heights.length);
  const charge=new Float32Array(heights.length);
  const grid={pitch,cols,rows,first,heights,pads,stroke,charge,banks:[],clearance:0};
  const index=(u,v)=>Math.floor((u+half)/pitch)+cols*Math.floor((v-first)/pitch);
  function support(u,v){
    return Math.abs(u)<half&&v>=first&&v<apron?heights[index(u,v)]:0;
  }
  // Bound the full stroke for enemy sight lines and keep the same base.
  const slab=block(-half,half,back,front,floor-.8,floor+1.5,'floor');
  slab.topAt=(x,z)=>floor+support(site.u(x-d.origin,z),site.v(x-d.origin,z));
  // Reuse the park's .255 grounded step AND descending contact test.
  // Airborne players still have to clear the side of an ascending tile.
  slab.deckAt=slab.topAt;
  for(const [id,u,v] of [['NW',-6,-52.5],['NE',6,-52.5],['SW',-6,-43.5],['SE',6,-43.5]]){
    const n=index(u,v);
    pads[id]={id,u,v,cells:[n-1-cols,n-cols,n-1,n],h:0};
  }
  block(-w,w,front-.15,far+.12,floor-.8,floor,'foyer');
  block(-w,w,front-.05,far,floor+5.8,floor+6.3,'foyer').bottomAt=()=>floor+5.8;
  block(-half,half,back,front,floor+roof,floor+roof+.45,'roof').bottomAt=()=>floor+roof;
  // The spectrum and steel uprights stand proud of the backing sheet.
  const rearFace=back+.83;
  const rearWall=below(-half,half,back-.5,rearFace,roof,'rear wall');
  // Booth side of the lift, outside the fight grille. Rotate both local
  // axes half a turn about the flush sill, just like the room mesh.
  const bath={u:-6.7,opening:1.18,lintel:3.12,half:3,depth:6,height:3.84,open:0};
  const left=bath.u-bath.opening,right=bath.u+bath.opening;
  const entry=(l,r)=>below(l,r,front-.65,front+.5,roof,'entry return');
  const jambs=[entry(-half-.2,left),entry(right,-w+.26)];
  entry(w-.26,half+.2);
  // The rising contact probe is one metre above the boots. Reserve the
  // remaining height of the helmet without lowering the camera ceiling.
  const headroom=.43;
  block(left,right,front-.65,front+.5,floor+bath.lintel,floor+roof,'door head').bottomAt=()=>floor+bath.lintel-headroom;
  const door=block(left,right,front-.65,front+.5,floor-.2,floor+bath.lintel,'bathroom door');
  const room=(l,r,b,f,lo,hi,name)=>block(bath.u-r,bath.u-l,front-f,front-b,floor+lo,floor+hi,name);
  const B=bath.half,D=bath.depth,H=bath.height;
  room(-B,B,-D-.2,.1,-.55,0,'bathroom floor');
  room(-B,B,-D-.2,0,H,H+.35,'bathroom roof').bottomAt=()=>floor+H-headroom;
  room(-B-.2,B+.2,-D-.3,-D+.29,-.3,H,'tile wall');
  room(-B-.3,-B+.29,-D,0,-.3,H,'tile wall');
  room(B-.29,B+.3,-D,0,-.3,H,'tile wall');
  // The camera uses the actual panel faces. Keep an extra shoulder of
  // clearance for the player, including at the corners of both openings.
  const divider=room(-.7,-.52,-D,-3.29,0,H,'stall divider');
  const panel=room(1.5,B,-3.51,-3.19,0,H,'stall return');
  const aisle={left:-.08,right:1.06,front:-3.19,rear:-4.29};
  room(-B,-.94,-D,-4.69,0,1.04,'vanity');
  room(-.52,1.45,-D,aisle.rear,0,.64,'toilet');
  room(-.52,1.45,-D,-5.28,0,1.19,'cistern');
  room(-.52,.06,-5.28,-4.63,0,1.02,'paper holder');
  const stall={...point(bath.u-.49,front+3.93),y:floor,promptLift:1.74};
  function stallTarget(p){
    if(paused||!state.clear||!state.inside||!state.lowered||state.ride||bath.open<1||Math.abs(p.y-floor)>.05)return null;
    const x=bath.u-U(p),z=front-V(p);
    return x>aisle.left&&x<aisle.right&&z<aisle.front&&z>=aisle.rear?stall:null;
  }
  function slideDoor(){
    bath.open=state.clear?ease(state.cheer/.52):0;
    door.broken=bath.open===1;
  }
  for(const s of [-1,1]){
    const side=(a,b,...rest)=>block(s<0?-b:a,s<0?-a:b,...rest);
    side(w-.26,w+.19,far-.3,near+.19,floor-.6,plaza+6.6,'lift rail');
    side(w-.26,w+.36,front-.87,far+.1,floor,floor+6,'foyer');
    side(half-.4,half+.5,back-.2,front+.3,floor,floor+roof,'house wall');
  }
  // Above the doorway the wall is solid all the way up to the truss.
  block(-w,w,front-.72,front+.4,floor+5.8,floor+roof,'lintel').bottomAt=()=>floor+5.8;
  const bars=below(-half,half,gate-.18,gate+.34,10.8,'safety curtain');
  block(-half,half,gate-.3,gate+.36,floor+10.8,floor+roof,'header').bottomAt=()=>floor+10.8;
  const cabinets=[];
  function stack(x,z,width,depth,h,type){
    const tag={x,z,w:width,d:depth,h,type};
    cabinets.push(tag);
    tag.body=below(x-width/2-.1,x+width/2+.1,z-depth/2-.1,z+depth/2+.1,h,type);
  }
  // All rises fit the first held jump. The staggered edges let a missed
  // upper jump land one tier down. The sides of the proscenium are solid.
  stack(0,-62.12,6.2,2.12,1.35,'bass');
  stack(0,-64.36,7.5,2.36,2.7,'flight case');
  stack(0,-66.58,5.5,2.08,4.05,'bass');
  stack(0,-70.31,30,5.38,stage,'stage');
  for(const s of [-1,1]){
    stack(s*5.25,-63.6,2.9,3.5,1.35,'case');
    stack(s*4.55,-66.4,3.4,2.4,3.98,'tower');
    stack(s*9.25,-65.4,5.05,4.4,5.4,'wing');
    stack(s*6.75,-70.36,3.15,5.12,10.1,'main');
  }
  stack(0,dj+1.02,3.96,1.28,stage+.74,'mixer');
  below(-.83,.83,dj-.62,dj+.63,stage+2.58,'DJ');
  // The camera tests the actual wall. Keep the centre of Joelbot's body
  // a shoulder inside it so even a parallel arm can clear the speaker faces.
  // Like the gate this skin is only a side stop, never a perch or a shove.
  // The entrance security grille only blocks the player; the camera may
  // look through it. Keep it out of the park and camera footprint grids.
  const entrancePoint=point(0,apron),entranceGate={...entrancePoint,
    w:2*half+1,d:2*half+1,h:floor+roof+.1,thickness:roof+.4,
    kind:'arcade',club:'dancefloor exit grille',noClimb:true,demo:true,broken:true,
    contains:(x,z)=>{const u=site.u(x-d.origin,z),v=site.v(x-d.origin,z);
      return Math.abs(u)<half+.3&&v>=apron-.26&&v<=apron+.26;}};
  const playerShapes=shapes.map(b=>{
    if(b===rearWall)return {...b,contains:(x,z)=>{
      const v=site.v(x-d.origin,z);
      return v>=back-.5&&v<=rearFace+.43&&Math.abs(site.u(x-d.origin,z))<=half;
    }};
    if(b===divider||b===panel){
      return {...b,contains:(x,z)=>{
        const u=bath.u-site.u(x-d.origin,z),v=front-site.v(x-d.origin,z);
        return b===divider?u>=-1.08&&u<=aisle.left&&v>=-D&&v<=-2.91:
          u>=aisle.right&&u<=B&&v>=-3.93&&v<=-2.82;
      }};
    }
    if(jambs.includes(b)){
      const side=b===jambs[0]?-1:1;
      return {...b,contains:(x,z)=>{
        if(b.contains(x,z))return true;
        const u=side*(site.u(x-d.origin,z)-bath.u),v=front-site.v(x-d.origin,z);
        const frontEdge=u<bath.opening+.62 ? .99 : .65;
        return u>=bath.opening-.43&&u<=B&&v>=-.93&&v<=frontEdge;
      }};
    }
    if(b.club!=='house wall')return b;
    const sign=Math.sign(site.u(b.x-d.origin,b.z));
    return {...b,contains:(x,z)=>{
      const v=site.v(x-d.origin,z);
      return v>=back&&v<=front&&sign*site.u(x-d.origin,z)>=half-.78;
    }};
  });
  playerShapes.push(entranceGate);
  const zone={box:[],y0:floor-.1,y1:slab.h,contains(x,z){
    const v=site.v(x,z);
    return Math.abs(site.u(x,z))<half-.85&&v>gate+.87&&v<apron-.55;
  }};
  const corners=[-half,half].flatMap(u=>[gate,apron].map(v=>site.point(u,v)));
  for(const i of [0,1])zone.box.push(Math.min(...corners.map(v=>v[i])),Math.max(...corners.map(v=>v[i])));

  // Quarter notes, zero based. The first attack on each recorded accent
  // remains on that accent. Entries between them are the independent replies.
  // [beat, emitter, high, hold in beats, optional radial range]
  const overload=63,close=75,end=76,lip=gate+.34,wall=half-.4;
  const charts=[
    [116,[
      [4,'stage'],[8,'stage',0,.25],
      [12,'left',1,1.25],[13.5,'right',1,1],[15,'NW',1,1.25],
      [20,'stage'],[24,'NE'],[27,'NE',1,1.5],
      [32,'left',0,.75],[36,'left',0,.25],
      [40,'left',1,1.25],[41.5,'right',1,1],[43,'SW',1,1.5],[48,'stage']
    ]],
    [128,[
      [4,'left',1,1.25],[5,'right',1,1],[7,'SE',1,1.5],
      [12,'stage'],[14,'stage'],[19,'NW',0,.25,7],[19.5,'SE',0,.25,7],
      [24,'NW',1,1.25],[25.25,'right',1,1],[26,'left',1,1.25],
      [31,'stage',0,1.25],[35,'stage'],
      [39,'right',1,1.5],[40.5,'left',1,1],[44,'SW',1,1],[47,'SW',0,.25]
    ]],
    [140,[
      [3,'stage'],[6,'stage',0,.375],
      [10,'left',1,1.5],[11,'right',1,1],[12,'SW',1,1],[14,'NE',1,1.25],
      [18,'right'],[21,'right',0,1.5],
      [25,'SE',1,1.25],[26,'left',1,1.5],[28,'right',1,1],
      [32,'SW',0,.25,7],[32.5,'NE',0,.25,7],[35,'NW',0,.25,7],[35.5,'SE',0,.25,7],
      [39,'stage',1,1.5],[40,'NW',1,1],[41,'NE',1,1.25],[42,'stage',1,1.25],
      [46,'stage'],[48,'stage']
    ]]
  ];
  // [up, down, column, row from stage, width, depth, stroke]. One beat
  // each way. Leave sockets, perimeter and the gate runout unobstructed.
  // A high reply can still catch a rider on the tallest bank (1.475 m).
  const lifts=[
    [ // An opening pair on the centre line, then trade sides with the cones.
      [1.5,8,9,10,2,3,.86],[3,14,8,6,3,2,1.08],
      [18,25,7,4,2,3,1],[20,29,11,7,3,2,1.16],
      [30,37,3,7,3,2,.92],[32,42,8,8,2,3,1.14],[34,39,13,7,3,2,.97],
      [46,51,10,11,3,2,.88],[48,54,7,7,2,3,1.08],[51,58,9,2,3,2,1.2]
    ],
    [ // Split the opening highs. Cross the two short radial replies on
      // opposite diagonals, then alternate lanes for the sustained sweep.
      [2,7,4,7,3,2,.86],[2,7,13,7,3,2,.86],
      [10,16,8,10,3,3,1.04],[12,20,11,5,2,3,1.17],
      [17,23,7,5,2,2,1.1],[17,26,11,9,2,2,.98],
      [29,36,8,3,4,2,1.18],[29,34,4,8,3,2,.9],[33,41,11,7,3,2,1.12],
      [45,51,7,10,2,3,.94],[49,54,10,6,3,2,1.14],
      [51,58,6,2,3,2,1.2],[51,58,11,2,3,2,1.2]
    ],
    [ // Faster call and response. Step in from the right, exchange
      // diagonals on the four short rings, finish in a staggered climb.
      [2,8,8,10,2,3,.96],[3,12,10,6,3,2,1.18],
      [16,22,14,7,3,2,.94],[17,24,10,8,2,3,1.12],[18,27,6,6,3,2,1.2],
      [30,34,7,10,2,2,.94],[30,34,11,4,2,2,.94],
      [33,41,7,4,2,2,1.15],[33,38,11,10,2,2,1.15],
      [44,48,9,11,3,2,.92],[46,52,7,7,2,3,1.1],[48,54,10,5,3,2,1.18],
      [51,58,8,2,4,2,1.24]
    ]
  ].map(part=>part.map(([up,down,i,j,w,h,rise])=>{
    const cells=[];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)cells.push((j+y)*cols+i+x);
    const u=(i+w/2)*pitch-half,v=(j+h/2)*pitch+first;
    return {up,down,i,j,w,h,rise,cells,u,v,rx:w*pitch/2,rz:h*pitch/2,travel:0,light:0};
  }));
  const phrases=charts.map(([bpm,chart],i)=>{
    const unit=60/bpm;
    chart.push([52,'stage',0,.25],[56,'stage',i>0,i?1.25:.375]);
    if(i===2)chart.push([56,'NW',1,.75],[56,'NE',1,.75]);
    chart.push([60,'stage',0,.25]);
    const pulses=chart.map(([at,source,high=0,hold=.125,radius=12])=>{
      const big=[52,56,60].indexOf(at)+1,pad=pads[source],stage=source==='stage';
      const span=pad?radius:stage?apron-lip:2*wall;
      // Even the slowest last crest and its tail clear the brass lip
      // before overload. A long note cannot leave a sliver of safe floor.
      const pace=pad?6.75+i*.375:stage?8.9+i*.25:10+i*.5;
      return {at,source,overhead:!!high,hold,big,warning:at-2,span,pace,
        x:pad?.u??(source==='left'?-wall:source==='right'?wall:0),
        z:pad?.v??lip,radial:!!pad};
    });
    // Preserve the recording's public accent list. Replies also receive
    // windup / launch callbacks on the very same clock.
    const replies=[[13.5,41.5],[5,19.5,25.25,40.5],[11,12,26,32.5,35.5,40,41]][i];
    const launches=pulses.filter(w=>!w.big&&!replies.includes(w.at)).map(w=>w.at);
    const crewAt=[[0,30,16],[0,17,9],[0,5,13]][i];
    return {id:'club-phase-'+(i+1),phase:i+1,bpm,unit,launches,pulses,crewAt,overload,close,end};
  });
  const dance={id:'club-dance',phase:0,bpm:116,unit:60/116};
  const decks={...point(0,dj+1.02),y:floor+stage,promptLift:1.28};
  // One transport from actual contact through the victory tail. Cue offsets
  // are seconds on that transport, even if a sim step straddles a marker.
  const finale={...dance,id:'club-finale',zaps:[0,.46,.80,1.08,1.31,1.50,1.66,1.78],
    burst:1.95,reboot:2.65,friendly:4,victory:5.0345,loop:9.1724};
  const marks=[[0,'club-finale-start'],[finale.burst,'club-coin-burst'],
    [finale.reboot,'club-reboot'],[finale.friendly,'club-friendly'],[finale.victory,'club-victory']];
  // Centre of the VU bank in the slumped pose, in the shutter frame.
  const chest={u:0,y:floor+stage+1.21,v:dj+.66};
  const state={floor,roof,front,back,half,gate,stage,dj,site,point,U,V,shaft,zone,shapes,cabinets,car,bars,phrases,dance,
    chest,finale,grid,support,apron,playerShapes,entranceGate,entryGateClose:0,checkpointV,checkpoint:false,
    danceHeight:(u,v)=>support(u,v)+.014,
    clear:false,inside:false,lowered:false,ride:0,shut:0,mode:'idle',hits:0,serial:0,seconds:0,beat:0,
    track:null,waves:[],warnings:[],warning:null,flash:0,stagger:0,curtain:1,returnV:null,age:0,cheer:0,
    get active(){return !!state.track&&!state.clear},
    get vulnerable(){return state.mode==='stun'},
    get buried(){return state.inside&&car.h<plaza-6},
    get catchY(){return state.inside?floor-3:-5},
    deck:0,deckAt:-Infinity,deckTarget,useDeck,bath,stallTarget,testGroove:false,
    reset,restore,advance,spin,position,suspend,sync,distance,band,limitRecoil,pushCrew,bankWall,devFinalBlow
  };
  let armed=true,dwell=0,elapsed=0,transition=end,cursor=0,windIndex=0,returnTime=0,paused=false,trim=1;
  let clockSource=null,seekAfter=0,returnDuration=0;
  // Root owns the optional adapter. read() returns seconds from audible
  // beat zero or null. An unavailable asset must never block a fight.
  function position(){
    const t=state.track;
    return {serial:state.serial,id:t?.id??null,phase:t?.phase??0,bpm:t?.bpm??0,
      seconds:state.seconds,beat:state.beat,mode:state.mode,paused,inside:state.inside,deck:state.deck,
      depth:sat((plaza-car.h)/(plaza-floor)),shut:state.shut,
      nextBeat:state.active?transition:null,hits:state.hits,clear:state.clear,ride:state.ride,rideElapsed:elapsed,lowered:state.lowered,age:state.age,finaleSeconds:t===finale?state.seconds:null};
  }
  function hook(method,...args){
    try{return globalThis.joelClubScore?.[method]?.(...args)}
    catch(error){if(!state.warned){state.warned=true;console.warn('Club score offline',error)}}
  }
  function cue(event,at=state.beat,data={}){
    if(globalThis.joelClubScore)hook('cue',event,{...position(),at,offset:at*(state.track?.unit||0),...data});
  }
  function deckTarget(p){
    if(paused||!state.inside||!state.lowered||state.ride||!state.clear||state.track!==dance)return null;
    // Reach either platter from the front lip, the sides or the mixer itself.
    const h=p.y-decks.y;
    return h>=-.05&&h<=.8&&Math.hypot(Math.max(0,Math.abs(U(p))-1.115),V(p)-dj-1.02)<1.56?decks:null;
  }
  function useDeck(p){
    if(!deckTarget(p)||state.seconds<state.deckAt+dance.unit*.5)return false;
    const next=(state.deck+1)%3,at=hook('switchDeck',position(),next);
    if(at===false)return false;
    state.deck=next;state.deckAt=at??state.seconds;
    return true;
  }
  function stop(){
    if(state.track)hook('stop',position());
    clockSource=null;trim=1;state.track=null;seekAfter=0;
  }
  function suspend(flag){
    if(flag===paused)return;
    paused=flag;trim=1;seekAfter=0;
    hook(flag?'pause':'resume',position());
  }
  function sync(){
    hook('scene',position());
    if(!state.track||paused)return;
    const a=globalThis.joelClubScore;
    if(!a){trim=1;clockSource=null;return}
    if(a!==clockSource){clockSource=a;hook('start',position(),state.track)}
    const t=hook('read',state.serial);
    trim=1;
    if(Number.isFinite(t)){
      const error=t-state.seconds;
      // Chase small continuous clock skew. A tab stall or stale callback
      // re-seats the adapter; never jump through a backlog of hazards.
      if(Math.abs(error)>.09){
        if(state.seconds>=seekAfter){seekAfter=state.seconds+.25;hook('seek',position())}
      }
      else if(Math.abs(error)>.002)trim+=Math.min(.06,Math.max(-.06,error*2));
    }
    hook('frame',position());
  }
  function start(t,overrun=0){
    stop();state.serial++;
    Object.assign(state,{track:t,seconds:overrun,beat:overrun/t.unit,mode:t===dance?'dance':t===finale?'finale':'fight',warning:null});
    cursor=windIndex=0;transition=end;state.warnings.length=state.waves.length=0;
    if(!state.clear)entranceGate.broken=false;
    clockSource=globalThis.joelClubScore;
    hook('start',position(),t);
    cue('downbeat',0);
    if(t===dance)cue('club-dance-start',0);
  }
  // Unsaved developer checkpoint. Seat Joelbot on the mixer at the real
  // third vulnerability window; only a real spin can start the finale.
  function devFinalBlow(p){
    if(d.parkSave?.testing!=='dj-final'||!state.inside||state.clear)return false;
    state.hits=2;
    start(phrases[2],overload*phrases[2].unit);
    cursor=windIndex=state.track.pulses.length;
    state.mode='stun';state.flash=0;state.curtain=0;state.entryGateClose=1;
    bars.broken=true;
    Object.assign(p,point(0,chest.v+.19),{y:floor+stage+.74,vx:0,vy:0,vz:0});
    return true;
  }
  function playFinale(){
    state.cheer=state.seconds;
    while(cursor<marks.length&&state.seconds+1e-9>=marks[cursor][0]){
      const [offset,name]=marks[cursor++];
      if(name==='club-coin-burst')d.bossCoins.burstDJ(state);
      cue(name,offset/finale.unit,{offset});
    }
    if(state.seconds+1e-9>=finale.loop)start(dance,Math.max(0,state.seconds-finale.loop));
  }
  function dock(bottom){
    state.lowered=bottom;
    car.h=bottom?floor:plaza;
    lid.h=car.h+6.55;lid.base=car.h+5.8;
    upper.broken=!bottom;lower.broken=bottom;
  }
  function reset(retry=false){
    stop();suspend(false);cue('club-reset');
    state.deckAt=-Infinity;
    if(!state.clear)state.deck=0;
    d.bossCoins?.settleDJ();
    Object.assign(state,{inside:retry,ride:0,shut:0,hits:state.clear?3:retry?state.hits:0,age:0,cheer:state.clear?finale.loop:0,
      seconds:0,beat:0,mode:'idle',flash:0,stagger:0,curtain:state.clear?0:1,returnV:null,warning:null});
    heights.fill(0);stroke.fill(0);charge.fill(0);grid.banks.length=grid.clearance=0;
    for(const pad of Object.values(pads))pad.h=0;
    state.checkpoint=retry;state.warnings.length=state.waves.length=0;bars.broken=state.clear;entranceGate.broken=true;state.entryGateClose=0;elapsed=dwell=returnTime=0;
    dock(retry);armed=!retry;
    slideDoor();
    if(retry&&state.clear)start(dance);
  }
  function restore(flag){
    // Every Jump To (even the same stop) and return to the save loads
    // a new run. A ride or checkpoint reset within the run does not.
    state.testGroove=false;
    state.clear=flag===true;reset();
  }
  function travel(p,dt,v,grounded){
    if(!state.ride){
      if(state.lowered?v<far-.6:v>near+.6)armed=true;
      const inCab=state.lowered?v>far+.86:v<near-.86;
      const seated=armed&&inCab&&Math.abs(U(p))<w-.26&&v<near&&v>far&&
        grounded&&Math.abs(p.y-car.h)<.015&&!d.carrying&&!d.transfer&&!d.spares?.rider;
      dwell=seated?dwell+dt:0;
      if(dwell<.24)return;
      state.inside=true;state.ride=state.lowered?1:-1;
      upper.broken=lower.broken=false;dwell=elapsed=0;armed=false;
      if(state.ride===1)state.checkpoint=false;
      else if(state.clear)start(dance);
      cue(state.ride===1?'ascend':'descend');
    }
    elapsed+=dt;
    state.shut=ease(elapsed/.36)*ease((duration-elapsed)/.36);
    const delta=(plaza-floor)*ease((elapsed-.4)/(duration-.8));
    const oldHeight=car.h;
    car.h=state.ride===1?floor+delta:plaza-delta;
    lid.h=car.h+6.55;lid.base=car.h+5.8;
    // Carry the start of the entire vertical sweep in the lift frame.
    // The landing solver must see the new deck at both ends of a jump.
    p.y+=car.h-oldHeight;
    if(elapsed+1e-8<duration)return;
    if(state.ride===1){reset();armed=false}
    else{
      state.ride=0;state.shut=0;dock(true);
    }
  }
  // Keep the helmet clear of raised faces. Only stop inward movement,
  // so a bank lifting beside a foot never traps it. The landing probe
  // still uses the exact glass footprint, including on a walk-off.
  function bankWall(p,x,z,air){
    if(!grid.clearance)return false;
    const u=site.u(x-d.origin,z),v=site.v(x-d.origin,z);
    for(const b of grid.banks){
      if(!b.travel)continue;
      const dx=u-b.u,dz=v-b.v;
      const a=Math.max(0,Math.abs(dx)-b.rx),c=Math.max(0,Math.abs(dz)-b.rz);
      if(a*a+c*c>=.34*.34||!a&&!c)continue;
      const r=Math.max(0,Math.abs(U(p)-b.u)-b.rx),t=Math.max(0,Math.abs(V(p)-b.v)-b.rz);
      if(a*a+c*c>=r*r+t*t)continue;
      const h=support(u-Math.sign(dx)*(a+.001),v-Math.sign(dz)*(c+.001));
      if(p.y<floor+h-(air?.05:.255))return true;
    }
    return false;
  }
  // A pulse owns the bot instead of roster.update during the stagger.
  // A bank can rise after hitPatrol checked the original push path.
  function pushCrew(e,f,push){
    const x=f.x+push*f.dx,z=f.z+push*f.dz;
    if(Math.abs(slab.topAt(x,z)-slab.topAt(e.x,e.z))>.34){
      f.x=e.x;f.z=e.z;f.dx=f.dz=0;
    }else{e.x=x;e.z=z}
    e.shade.x=e.x;e.shade.z=e.z;
    e.y=e.ground=e.home.h=e.shade.h=slab.topAt(e.x,e.z);
  }
  function moveBanks(beat,mode){
    const banks=grid.banks;
    banks.length=grid.clearance=0;
    stroke.fill(0);charge.fill(0);
    if(mode!=='fight')return;
    for(const bank of lifts[state.track.phase-1]){
      const a=beat-bank.up,b=beat-bank.down;
      if(a< -2||b>=1)continue;
      // Two charging pulses in the perimeter lamps, then a dim-out
      // before retraction. The glass still rides its own ripple above.
      const travel=bank.travel=bank.rise*ease(a)*ease(1-b);
      bank.light=ease((a+2)*4)*(a<0?.7+.3*Math.cos(2*Math.PI*a):1-.84*ease(a))*
        (1-ease(b+1));
      banks.push(bank);
      for(const n of bank.cells){
        heights[n]+=travel;
        stroke[n]=travel;
        charge[n]=bank.light;
      }
      grid.clearance=Math.max(grid.clearance,travel);
    }
  }
  // Keep a flat deck in the foyer, on the climb and for the dancers. A
  // locked group attains its actual launch height half a beat in advance.
  function moveDeck(p,grounded){
    const {beat,mode}=state,u=U(p),v=V(p),was=floor+support(u,v);
    const drive=mode==='fight'?ease(beat)*ease((overload-beat)/1.25):0;
    if(!drive)heights.fill(0);
    else{
      const a=Math.PI*beat;
      for(let j=0,k=0;j<rows;j++)for(let i=0;i<cols;i++,k++){
        const ripples=.072*Math.sin(a-1.32*j+.81*i)+.043*Math.sin(2*a+1.82*j-1.32*i);
        heights[k]=drive*(.12+ripples);
      }
    }
    for(const pad of Object.values(pads)){
      const firing=state.track?.pulses?.find(w=>w.source===pad.id&&beat>=w.warning&&beat<w.at+w.hold+.5);
      let h=heights[pad.cells[0]];
      if(firing){
        const lock=ease((beat-firing.warning)/1.5)*ease((firing.at+firing.hold+.5-beat)*2);
        h+=((firing.overhead?.24:.02)*drive-h)*lock;
      }
      pad.h=h;
      for(const k of pad.cells)heights[k]=h;
    }
    moveBanks(beat,mode);
    // Move the old contact first, before the controller sweeps sideways.
    // Crossing a seam is then just a step. Never pull down a jumping foot.
    const now=floor+support(u,v);
    if(grounded&&Math.abs(p.y-was)<.001)p.y=now;
    // A horizontal air dash can pause the normal vertical sweep. Catch a
    // rising deck inside the park's .05 airborne seam tolerance even then.
    else if(now>was&&p.y<now&&p.y>=was-.05)p.y=now;
  }
  function band(w){
    // The socket stroke extends a pressure collar above each moving cone.
    // Latch the world plane on launch. A returning piston can't move a
    // ring that's already out on the floor.
    const h=w.radial?pads[w.source].h:null;
    const low=w.radial?.36+4*(h-.02):w.overhead?1.24:.26;
    const high=w.radial?low+(h>.15?.23:.38):w.overhead?1.5: .66+state.track.phase*.044+.087*w.big;
    return {low,high,deckHeight:h};
  }
  function distance(w,u,v){
    if(w.radial)return Math.hypot(u-w.x,v-w.z);
    return w.source==='stage'?v-w.z:Math.abs(u-w.x);
  }
  function limitRecoil(p){
    // A hit just inside the brass threshold must not end the phrase for
    // someone who let go of the stick. Only trim the outward part of the
    // initial hurt impulse. The normal steering and walk out remain live.
    const dx=Math.sin(site.angle),dz=Math.cos(site.angle);
    const outward=p.vx*dx+p.vz*dz;
    const excess=Math.max(0,outward-Math.max(0,apron-V(p)-.25)*1.6);
    p.vx-=dx*excess;p.vz-=dz*excess;
  }
  function attacks(p,bodyHeight,damage){
    const s=state,u=U(p),v=V(p),feet=p.y-floor,head=feet+bodyHeight;
    // Durations are physical. The tail only leaves the cone on note-off.
    for(let i=s.waves.length-1;i>=0;i--){
      const w=s.waves[i],age=s.beat-w.at;
      w.lead=Math.min(w.span,Math.max(0,age*w.pace));
      w.tail=Math.max(0,(age-w.hold)*w.pace);
      if(w.tail>w.span){s.waves.splice(i,1);continue}
      if(w.hit||feet>w.high||head<w.low||v>apron||v<lip)continue;
      const r=distance(w,u,v);
      if(r>w.span||r>w.lead+.16||r<w.tail-.16)continue;
      let from;
      if(w.radial&&r>.01)from=point(w.x,w.z);
      else if(w.radial||w.source==='stage')from=point(u,v-1);
      else from=point(w.x,v);
      w.hit=true;damage(from.x,from.z);
    }
  }
  function release(at,hitReturn=null){
    const s=state;
    s.mode='recover';s.warning=null;s.returnV=back-1;returnTime=0;
    // Late hits and misses still have one full beat for the return.
    // Relatch before the next downbeat, including during clock correction.
    returnDuration=hitReturn??Math.min(.79,(transition-s.beat)*s.track.unit*.88);
    cue('release',at,{returnDuration});
  }
  function sweep(p,dt){
    returnTime+=dt;
    // The moving air front returns anyone on the risers safely BEFORE
    // raising the grille. Never put a closing solid through the player.
    const k=sat(returnTime/returnDuration);
    state.returnV=back-1+(gate+1.6-back+1)*k;
    const v=V(p),u=U(p);
    // Divert a late jumper around the booth if they got behind the DJ.
    // The shoulder pods and cabinet backs remain solid during recovery.
    const around=1.44*ease((state.returnV-back+1)/3);
    if(v<dj+.64&&p.y<floor+stage+2.58&&Math.abs(u)<around){
      Object.assign(p,point((Math.sign(u)||1)*around,v));
    }
    if(v<state.returnV){
      Object.assign(p,point(U(p),state.returnV));
      p.vz=p.vx=0;
      let deck=floor;
      for(const a of cabinets)if(a.body.contains(p.x,p.z))deck=Math.max(deck,floor+a.h);
      p.y=Math.max(p.y,deck);
    }
    if(k===1){state.returnV=null;bars.broken=false;cue('latch')}
  }
  function spin(p){
    if(paused||!state.vulnerable)return false;
    const dy=p.y+.68-chest.y;
    if(Math.abs(dy)>.91||Math.hypot(U(p)-chest.u,V(p)-chest.v,dy)>1.55)return false;
    state.hits++;state.stagger=.82;
    if(state.hits<3)transition=state.beat+8*phrases[state.hits].unit/state.track.unit;
    cue('strike');
    if(state.hits===3){
      state.clear=true;state.cheer=state.curtain=state.flash=0;entranceGate.broken=true;
      const test=d.parkSave.testing;
      state.testGroove=test==='dj'||test==='dj-final';
      state.warnings.length=state.waves.length=0;state.warning=null;state.returnV=null;bars.broken=true;
      state.shotSide=U(p)>0?-1:1;
      d.bossCoins.bankDJ();
      d.parkSave.save();
      start(finale);playFinale();
    }else release(state.beat,4*phrases[state.hits].unit);
    return true;
  }
  function advance(p,dt,grounded,damage,bodyHeight=1.30){
    if(paused||!(dt>0))return;
    const s=state,v=V(p);
    travel(p,dt,v,grounded);
    // A cleared car carries the same transport through both thresholds,
    // even if a fast exit catches the last bars of the victory cue.
    if(!s.inside||s.ride&&!s.clear)return;
    s.entryGateClose=sat(s.entryGateClose+(entranceGate.broken?-dt*2.3:dt*6));
    s.age+=dt;s.stagger=Math.max(0,s.stagger-dt);s.flash=Math.max(0,s.flash-dt);
    if(!s.clear){
      // A session checkpoint on the house side of the lift, before the
      // first pull. It never replaces a saved park stop or grants a hit.
      if(v<=checkpointV)s.checkpoint=true;
      if(!s.track&&v<apron-1.25){start(phrases[s.hits]);return}
      // No retreat resets. A rare external displacement across the closed
      // leaf is seated on the inside without altering the phrase clock.
      if(s.track&&!entranceGate.broken&&v>=apron-.26){
        Object.assign(p,point(U(p),apron-.28));limitRecoil(p);
      }
    }
    if(!s.track)return;
    const previousBeat=s.beat;
    s.seconds+=dt*trim;
    s.beat=s.seconds/s.track.unit;
    moveDeck(p,grounded);
    if(s.clear){
      if(s.track===finale){
        if(s.seconds>=4.63||Math.hypot(U(p),v-dj)>4.5||v<rearFace+.55||p.y<floor+stage-.5)s.shotSide=0;
        playFinale();
      }
      else s.cheer=finale.loop+s.seconds;
      if(bath.open<1)slideDoor();
      return;
    }
    if(s.mode==='fight'){
      const pulses=s.track.pulses;
      // Independent cursors allow overlapping windups and exact unisons.
      while(windIndex<pulses.length&&s.beat>=pulses[windIndex].warning-1e-8){
        const w=pulses[windIndex++];
        s.warnings.push(w);cue('windup',w.warning,{pulse:w});
      }
      while(cursor<pulses.length&&s.beat>=pulses[cursor].at-1e-8){
        const w=pulses[cursor++];
        s.warnings.shift();s.flash=w.big?.26:.16;
        const wave={...w,...band(w),hit:false};
        s.waves.push(wave);cue('launch',w.at,{pulse:wave});
      }
      s.warning=s.warnings[0]??null;
      if(previousBeat<61&&s.beat>=61)cue('charge',61);
      if(s.beat>=overload-1e-8){
        s.waves.length=0;s.mode='stun';s.flash=.48;bars.broken=true;
        cue('overload',overload);
      }else attacks(p,bodyHeight,damage);
    }
    const holdFinalPreview=d.parkSave?.testing==='dj-final'&&s.vulnerable;
    if(!holdFinalPreview&&s.vulnerable&&s.beat>=close-1e-8)release(close);
    if(s.returnV!==null)sweep(p,dt);
    s.curtain=sat(s.curtain+(bars.broken?-7:3.9)*dt);
    if(!holdFinalPreview&&s.beat>=transition-1e-8)start(phrases[s.hits],Math.max(0,s.seconds-transition*s.track.unit));
  }
  reset();
  return state;
}
