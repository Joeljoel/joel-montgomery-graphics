'use strict';
// Standard Summit Warden ascent and the unsaved Orange preview share these wide terraces.
// Rules, collision and clocks live here. summit-ascent-wide-view.js draws the effects and summit-warden-rig.js draws the
// Warden; neither changes anything below. Local park coordinates, x relative to d.origin.
//
//   Every stair climbs north. Cut the water to lower the hinged flight.
//   T1 and T3 also need a park breaker. Bots can interfere, but no stair waits for a kill.
//   His first shot knocks one round out. Draw another through the split to free its mate.
//   T1: the traversing gun can be drawn through any magazine on the south edge.
//   Short both bus feeds with thrown grenades, then throw the breaker at the foot of F2.
//   The approach shot is harmless. It obeys the same glass and occlusion tests as live fire.
//   T2: cross guided hulls over a recirculating race. The west sluice valve also drives F3.
//   T3: draw the swivel through two pressure glasses on opposite galleries. Restore power to the F4 breaker.
//   The flight stays sealed through its swing. Only the docked stair takes weight.
//   summit: a roofed arena. He stands on its north edge behind a curved splash screen and faces south over the floor.
//   Phase A: his left arm runs out along the floor and sweeps it, west to east, then back. Jump the arm. The third,
//   stronger sweep traps the fist on the guard. Strike the sprung pad or the actual arm.
//   Draw a falling shot onto any one of three feeds. The pressure loss
//   trips the pump covers. Return his retaliation into the contactor:
//   both side guns take over. Flood the west gauge with its own swivel
//   and burst the east magazine to throw at its receiver, in either order.
//   After the second hit he draws harder on the two remaining lines.
//   Each rupture lifts a shoulder relief. Bat the bottle back into it
//   before he can draw again. Both blown, he slumps for the third hit.
//   Between phases a few park bots vault the side rails. One Warden attack can catch them too.
//   During the phases themselves raiders vault in one or two at a time. No phase waits for them, his own attacks
//   catch them, and they lose power whenever he does.
//   Finale: nothing is repaired. His core runs away and drives what is left of him. It forces the wrecked arm through two
//   sweeps. Spin the split coupling where the cannon catches on the rail to shear it off. Then water and a grenade
//   come one after the other: leave the first ring, send the grenade back into the glowing core. Twice, and he is spent.
//   The last slump takes the fourth and final spin.
//   Buoys roll on the three gated stairs.
globalThis.createSummitAscent=(d,sound=()=>{},sfx={})=>{
  // The private bank only fires in the active, audible Warden footprint.
  // Cold/unavailable physical cues use their existing generic fallback; no late voice queue.
  const cue=(id,fallback,opt)=>{if(!sfx.play?.(id,opt)&&fallback)sound(fallback)};
  const O=d.origin,lay=d.summitLayout,[RIDGE,T1,T2,T3,TOP]=lay.H,[,F2,F3,F4]=lay.flights,DEG=Math.PI/180;
  const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const parts=[],solid=(x,z,w,depth,floor,height,extra)=>{
    const b={x:x+O,z,w,d:depth,h:floor+height,thickness:height,kind:'ascentSolid',noClimb:true,demo:true,wardenPart:true,...extra};
    parts.push(b);return b;
  };
  const rect=k=>lay.decks[k],inside=(r,x,z,m=0)=>x>r[0]-m&&x<r[1]+m&&z>r[2]-m&&z<r[3]+m;

  // Broad faces towards the wall, with a clear cross-route behind them.
  const shields=[[-18.55,-102.4,4.6,2.45],[-5.95,-100.3,4.4,2.14],[4.7,-103.6,3.6,2.57]]
    .map(([x,z,w,h])=>solid(x,z,w,1.18,T1,h,{camera:false}));
  const covers=[...shields,solid(11.56,-129.35,.84,3,T2,1.56),
    solid(-8.66,-126.1,.85,2.05,T2,1.88),solid(-25.9,-122.6,1.18,3.2,T2,1.84),
    solid(-23.9,-137.92,1.18,3.55,T3,2.27),solid(-10.65,-139.3,1.18,4.1,T3,2.52)];
  for(const panel of covers)panel.camera=false; // The view fades each panel across the orbit.
  const C=lay.channel;
  // A moored deck never wraps, sinks or changes lanes. Its pair of sliding
  // collars and physical end stops use these exact limits in the view.
  const floats=[[2.7,-129,-119.6,9.8,0],[-17.1,-126.7,-118.15,11.4,2.2]].map(([x,min,max,period,phase])=>{
    const b=solid(x,min,6.9,5.15,T2-.48,.52,{previousH:T2+.04,min,max,period,phase});
    b.bottomAt=()=>b.h-b.thickness;
    b.keels=[-1,1].map(k=>solid(x+k*(b.w/2-.72),min,.94,b.d,C.bed,C.water-C.bed+.57,
      {previousH:C.water+.57,kind:'wardenRail'}));
    return b;
  });
  function floatAt(b){
    const t=w.clock*2*Math.PI/b.period+b.phase;
    b.z=b.min+(b.max-b.min)*(.5-.5*Math.cos(t));
    b.h=T2+.04+.075*Math.sin(3*t);b.speed=Math.PI*(b.max-b.min)*Math.sin(t)/b.period;
    for(const k of b.keels){
      k.previousH=k.h;k.z=b.z;k.h=C.water+.57+b.h-(T2+.04);k.thickness=k.h-C.bed;
    }
  }
  function stepRafts(p,env){
    const rider=env.airborne?null:floats.find(b=>d.aboard(p,b));
    for(const b of floats){
      const was=b.z;b.previousH=b.h;floatAt(b);
      if(b===rider){p.z+=b.z-was;p.y=b.h}
      for(const k of b.keels){
        if(p.y>=b.h||p.y<C.bed-.3||Math.abs(p.x-k.x)>=k.w/2+.16)continue;
        if(!env.airborne&&Math.abs(p.y-k.previousH)<.012&&Math.abs(p.z-was)<k.d/2+.16){
          p.z+=b.z-was;p.y=k.h;
        }else if(p.y<k.h&&Math.abs(p.z-b.z)<k.d/2+.16){
          // The moving bow can overtake a swimmer. Push continuously
          // along the unobstructed guide lane, at most one tick of travel.
          p.z+=b.z-was;
        }
      }
    }
  }
  // Two chutes drive south. The intake diverts the surface east into the
  // quiet corner. Deflect around the island nose instead of pinning a swimmer.
  function current(p){
    const x=p.x-O,z=p.z,[a,b,north,south]=C.pier;
    const turn=smooth((z-south+.3)/3.6),eddy=smooth((x-4)/4.7)*smooth((z+116.6)/2);
    const split=smooth((z-north+4)/3.7)*(1-smooth((z-north)/1.2));
    const nose=split*smooth((x-a+2)/2)*smooth((b+2-x)/2);
    const cross=(x<(a+b)/2?-1:1)*7.5;
    // The rounded upstream ends of the buoyancy drums split the race.
    // South of the ends the eastward return has a clear 3.8 m channel.
    for(const b of floats)for(const k of b.keels){
      const d=p.x-k.x,front=k.z-k.d/2-z;
      if(front>.36&&front<2.25&&Math.abs(d)<1.15){
        const u=smooth((2.25-front)/1.45)*smooth((1.15-Math.abs(d))/.45);
        return {x:1.48*(1-u)+(d<0?-7:7)*u,z:6.35-4*u};
      }
    }
    return {x:(1-eddy)*((1-nose)*(1.48+6.6*turn)+nose*cross)+eddy*clamp((C.x1-.64-x)*2,-1,1),
      z:(1-eddy)*(6.35*(1-.82*turn)*(1-.82*nose))+eddy*clamp((C.ladder.z-z)*2.4,-3,3)};
  }
  // The pipe drops flush with the paving between windows. Dimensions are
  // also used for the glass, machined collars and shot sweep in the view.
  const magazine={left:-32.55,right:18.9,z:-95.8,rise:.78,r:.45,half:2.36,flange:.52};
  const bays=[-24.45,-12.35,-.25,11.85].map((x,id)=>{
    const {z,half,rise,r,flange}=magazine;
    const body=(dx,w,h)=>solid(x+dx,z,w,2*h,T1,rise+h,{kind:'wardenRail'});
    return {id,x,z,y:T1,need:2,half,hits:0,broken:false,aimed:false,shake:0,t:0,refill:0,
      solid:body(0,half*2,r),collars:[-1,1].map(k=>body(k*(half+.2),.4,flange))};
  });
  const wall=solid(-11.3,-110.44,43,1.12,T1,2.4);
  // Leave room at both limits for a stop, the outboard tyre and 2 cm of play.
  const reach=wall.w/2-.515-1.535-.02;
  const rail={min:wall.x-O-reach,max:wall.x-O+reach,home:-12.4,base:2.46,scale:1.3,z:-109.14,
    wall,magazine,shields};
  // A steel spill tray runs under the entire moving assembly. As at the
  // hinge, reserve the swept volume for bodies. Water only meets the low
  // actual sill, the two boxes and the backing, never this clearance box.
  const travel=rail.travel=solid(wall.x-O,wall.z+wall.d/2+.98,wall.w,1.96,T1,T2-T1,{kind:'wardenRail'});
  const sill={...travel,h:T1+.33,thickness:.33};
  const boards=rail.boards=[-21.9,4.15].map((x,id)=>({
    id,x,y:T1+1.13,z:-108.88,dead:false,t:0,body:solid(x,-109.38,2.28,1,T1,2.10)
  }));
  // past: on the guarded stair behind its water, or up on the terrace above. Never true from a jump on this terrace.
  const past=(f,next)=>(x,y,z)=>Math.abs(x+O-f.x)<f.w/2&&z<f.z0-1.1&&z>f.z1&&y>f.topAt(f.x,z)-.3||z<=f.z1&&y>next-.3;
  const valve={kind:'sluice',x:-35.45,y:T2+1.3,z:-120.65,yaw:.84,turn:0,t:0,on:false,delay:.78};
  const cannons=[
    {id:1,kind:'single',rail,x:rail.home,z:rail.z,y:T1,face:-.79,deck:'t1',mat:{x:-28.4,z:-93.35},flight:F2,
      beat:{rest:.82,tell:.72,lock:.38,gap:.16,speed:31,range:60,jet:.245,impactRadius:.41},
      act:{kind:'board',delay:.5}},
    {id:2,kind:'triple',x:-27.35,z:-129.14,y:T2,riser:.93,face:1.1,deck:'t2',mat:{x:14,z:-112.7},flight:F3,
      beat:{rest:1.64,tell:1.2,lock:.61,speed:25,gap:.22,range:53,jet:.24,pulses:3},act:valve,valve},
    {id:3,kind:'swivel',x:-17.95,z:-141.45,y:T3,riser:1.95,face:-1.2,deck:'t3',mat:{x:-33,z:-135.8},flight:F4,
      beat:{rest:1.23,tell:1.34,lock:.62,speed:29,gap:.24,range:44,jet:.26,pulses:2},
      act:{kind:'manifold',delay:.74}}];
  const single=cannons[0],glass=bays[0];
  for(const b of bays)b.c=single;
  const river=cannons[1],swivelDeck=cannons[2];
  // The park breaker is live only after both feeds blow.
  const breaker=cannons[0].breaker={x:O+9.3,y:T1,z:-100.6,yaw:-.3,on:false,t:0,get ready(){return cannons[0].off}};
  const cabinet=solid(9.35,-100.95,1.7,.75,T1,2.1);
  const upper=swivelDeck.breaker={x:O-12.72,y:T3,z:-144.38,yaw:.23,on:false,t:0,get ready(){return swivelDeck.off}};
  const upperBox=upper.body=solid(-12.8,-144.73,1.7,.75,T3,2.1);
  for(const c of cannons){
    const control=c.breaker??c.valve;
    Object.defineProperties(c,{open:{get:()=>control?c.off&&control.on:c.off},openT:{get:()=>control?control.t:c.offT}});
  }
  for(const c of cannons){
    c.stop=past(c.flight,c.flight.h);
    if(c!==single)c.pedestal=solid(c.x,c.z,2.36,2.36,c.y,c.riser+2.12);
    // Open safety bars around the travel of the hinged stair.
    // Keep the entire swept volume out of play, including side approaches.
    const f=c.flight;
    c.gate=solid(f.x-O,f.z+.1,f.w,f.d+.2,c.y,f.h-c.y+1.15,{kind:'wardenRail'});
    // The rails stand .13 m proud of the flight and turn solid the moment it docks. Hold the player off by a little more
    // than that until then, or anyone leaning on the side of the wall is sealed inside the rail and cannot move.
    c.berth=solid(f.x-O,f.z+.1,f.w+.44,f.d+.2,c.y,f.h-c.y+1.15,{kind:'wardenRail'});
    c.front=f.z0+.2;c.signals=[];
  }
  const uValve=Math.sin(valve.yaw),vValve=Math.cos(valve.yaw);
  const valveBody=valve.body=solid(valve.x,valve.z-.48,2.38,1.76,T2,2.25,{
    contains(X,z){
      const x=X-this.x,d=z-this.z;
      return Math.abs(x*vValve-d*uValve)<this.w/2&&Math.abs(x*uValve+d*vValve-.14)<this.d/2;
    }
  });
  // Closed equipment bays with load-bearing tops. The two high gaps on
  // the east route are short enough for ordinary running jumps.
  const gantry=[
    [-34.05,-145.25,5.2,8.7,1.16],  // low service gallery
    [-5.55,-138.2,4.4,4.6,1.12],
    [1.65,-138.65,5.45,4.8,2.31],
    [8.57,-139.18,5.3,4.65,3.48],
    [10.25,-148.13,6.08,8.64,3.48]
  ].map(([x,z,w,d,h])=>solid(x,z,w,d,T3,h));
  // Centre the exposed runs on F3 (x -33) and the last hop (x 8.57).
  // Keep 3.20 / 2.98 m from glass axis to gun-side lip, with cover behind.
  const joints=[[-34.65,-144.65,gantry[0]], [10.19,-147.26,gantry[4]]].map(([x,z,deck],id)=>{
    const half=1.98,r=.58,y=deck.h+.95,body=solid(x,z,r*2,half*2,deck.h,y+r-deck.h);
    const ends=[-1,1].map(k=>solid(x,z+k*(half+.24),1.42,.48,deck.h,1.66));
    return {id,x,y,z,r,half,body,ends,dead:false,t:0,deck};
  });
  const furniture2=[...floats,...floats.flatMap(b=>b.keels),valveBody,...covers.slice(3,6)];
  const furniture3=[upperBox,...gantry,...covers.slice(6)];
  for(const [x,z,w,d,k] of lay.beds)if(k>1)(k===2?furniture2:furniture3).push({x:O+x,z,w,d,h:lay.H[k]+.75,thickness:.75});
  // The shutter is the access gate to the new west departure deck. The
  // actual launch is farther west and faces south.
  const gate=lay.westGate;
  const mouth={...gate,w:.36,y:TOP,open:0,solid:solid(gate.x,gate.z,.36,gate.d,TOP,2.4,{camera:false})};
  // The screen, pedestal and body share one solid: a half disc toward the arena, straight sides back to the edge.
  // It is as tall as he is, so nobody can land inside. reach is where a spin counts.
  const S={x:lay.boss.x,z:lay.boss.z,r:lay.boss.screen,reach:4.95};
  const guard=solid(S.x,S.z-(2-S.r)/2,2*S.r,S.r+2,TOP,6,{footprintBox:false,
    contains:(X,z)=>{const x=X-O-S.x,q=z-S.z;return Math.abs(x)<S.r&&q>-2&&(q<0||x*x+q*q<S.r*S.r)}});
  const boss={x:S.x,y:TOP,z:S.z,reach:S.reach,screen:S.r,yaw:0,lean:0,mode:'idle',t:0,windup:0,hits:0,total:3,flash:0,
    // Slumped core centre and the release hand, measured from the authored rig (qa/fit.mjs).
    core:{x:S.x,y:TOP+3.47,z:S.z+1.03},palm:{side:-1.42,y:6.72,out:-.61},solid:guard};
  // One entry per hit still to earn.
  const PHASES=['sweeps','bypass','pressure','finale'],last=()=>PHASES[boss.hits]==='finale';
  // Finale damage. on: the core has run away. arm: the seized arm was blown. quench: grenades taken in the core, of two.
  const F=boss.finale={on:false,arm:false,quench:0,t:0,aimed:false};
  // Where a returned grenade goes once every console section is dead: the open core, from the boss.
  const CORE={core:true,id:3,x:0,y:3.7,z:1.05};
  // The authored console's own three sections, on the fixed pedestal: twin dials, name plate, valve. x, y, z from the boss.
  const panels=boss.panels=[{x:-1.22,y:1.6,z:1.1},{x:0,y:1.12,z:1.5},{x:1.22,y:1.55,z:1.15}].map((q,id)=>({...q,id,dead:false,t:0,aimed:false}));
  boss.total=PHASES.length;
  // His water supplies: three pipes let in flush with the floor, each running straight to him from the edge at bearing a.
  // x, z: centre of the glass, l long and w wide, far from the boss. in: where the pipe starts. Nothing here is solid.
  const supplies=boss.supplies=[[-61.5,12.7,15.42],[0,13.9,16.95],[66,12.3,14.68]].map(([deg,far,start],id)=>({id,a:deg*DEG,far,in:start,l:3,w:1.5,
    x:boss.x+Math.sin(deg*DEG)*far,z:boss.z+Math.cos(deg*DEG)*far,dead:false,t:0,aimed:false}));
  // First the thrower's shoulder, then the cannon's. As with the core,
  // the view takes the last part of the return onto the moving socket.
  const reliefs=boss.reliefs=[-1,1].map((side,id)=>({id,shoulder:true,x:side*1.03,y:4.42,z:.6,dead:false,t:0,aimed:false}));
  const fixtures=[...panels,...supplies,...reliefs];
  // Store the actual receiver on the broken line. A retry can lose the
  // projectile, never the outstanding retaliation or an earned short.
  const pending=()=>supplies.find(q=>q.reply&&!q.reply.dead)?.reply;
  // k: 0 folded, 1 fully on the published points. s, e, w, h: shoulder, elbow, wrist and fist centre, relative to the
  // boss. The rig puts its own pivots exactly on e, w and h, and the hit test below uses the same points.
  const arm=boss.arm={jammed:false,k:0,a:0,r:6,lift:3,dir:1,palm:0,turn:0,step:0,next:1,passes:0,hot:false,swept:false,from:0,s:null,e:null,w:null,h:null,f:null};

  const north=(c,y)=>({x:c.mat.x,y,z:c.mat.z,face:Math.PI});
  const starts=[{...lay.entry,face:Math.PI},north(cannons[0],T1),north(cannons[1],T2),north(cannons[2],T3),
    {x:F4.x-O,y:TOP,z:F4.z1-1.9,face:Math.PI}];
  // Pump 2 is the park's durable full-river milestone, including legacy saves.
  // Wheel speed eases up from zero on load, even when the river is already full.
  const testing=()=>d.parkSave.testing==='orange'&&!d.completion.done;
  const enabled=()=>testing()||d.pumps===2&&d.canopy.open&&d.canopy.fill===1;
  let checkpoint=false;
  const w=d.summitAscent={pilot:true,d,cannons,mouth,covers,floats,pool:C.pool,current,gantry,joints,boss,buoys:[],grenades:[],bursts:[],mark:null,strikes:[],target:null,shots:[],reached:0,clock:0,cleared:false,clearT:0,log:[],
    get locked(){return !enabled()||!w.cleared||!mouth.solid.broken},
    get ownsRetry(){return checkpoint||testing()},
    get checkpointLabel(){return checkpoint&&(w.cleared?'Summit escape':w.reached===4?'Summit rooftop':'Summit terrace '+w.reached)}};
  const rooftop=createSummitRooftop(w,solid);
  d.platforms.unshift(...parts);
  // Warden finale staging (private ascent only). Fixed beat times and
  // all world anchors relative to the authored station, exit and slide.
  // No alternate save/checkpoint or slide system is created.
  const CINE=w.finaleStaging={eject:.68,chipLand:1.82,chipCut:1.22,faceCut:3.70,blue:4.42,alarm:6.25,escape:8.05,jumpLength:.82,vaultHalf:.36};
  const cinema=w.cinematic={active:false,done:false,exploded:false,t:0,serial:0,phase:'off',running:false,airborne:false,
    burstAt:null,burstSchedule:[],burstEvents:[],partLand:[],tail:0,get burstClock(){return this.t+this.tail}};
  w.escape=createSummitEscape(w,sound,cue);
  const cineEase=u=>{u=clamp(u);return u*u*(3-2*u)};
  const cineAngle=(a,b,u)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*cineEase(u);
  function buildEscape(p){
    const from=[p.x-O,p.z],a=Math.atan2(from[0]-boss.x,from[1]-boss.z),points=[from];
    // Come round the curved screen only as far as needed. A hit on
    // its west flank already has a clear line to the exit.
    const add=(x,z)=>{if(Math.hypot(x-points.at(-1)[0],z-points.at(-1)[1])>.035)points.push([x,z])};
    if(a>.38&&p.z<boss.z+4){
      const n=Math.ceil((a-.38)/.34);
      for(let i=0;i<=n;i++){
        const angle=a+(.38-a)*i/n;
        add(boss.x+Math.sin(angle)*4.5,Math.max(boss.z-1,boss.z+Math.cos(angle)*4.5));
      }
    }
    const sx=lay.start[0],sz=lay.start[1];
    // Cross the new cap on the diagonal. The last few strides keep the
    // same tangent on both sides of the palm plant.
    const lane=mouth.z+.35,slope=.43;
    // A long-range finish can start right beside the gate. Give the
    // turn some width instead of doubling back on the same line.
    if(from[0]<mouth.x+5.3&&Math.abs(from[1]-lane)<2.6)add(mouth.x+4.5,lane-3.1);
    add(mouth.x+5.3,lane-5.3*slope);add(mouth.x,lane);
    // Smooth the route at its corners without cutting through the guard
    // or shutter. Arc radius is limited by each adjoining segment.
    const path=[points[0]];
    for(let i=1;i<points.length-1;i++){
      const a=points[i-1],v=points[i],b=points[i+1],l=Math.hypot(v[0]-a[0],v[1]-a[1]),m=Math.hypot(b[0]-v[0],b[1]-v[1]),r=Math.min(2.8,l*.36,m*.36);
      if(r<.05){path.push(v);continue}
      const q=[v[0]+(a[0]-v[0])*r/l,v[1]+(a[1]-v[1])*r/l],w=[v[0]+(b[0]-v[0])*r/m,v[1]+(b[1]-v[1])*r/m];path.push(q);
      for(let j=1;j<=6;j++){const t=j/6,u=1-t;path.push([u*u*q[0]+2*u*t*v[0]+t*t*w[0],u*u*q[1]+2*u*t*v[1]+t*t*w[1]])}
    }
    path.push(points.at(-1));
    // A shallow bend aims the last stride over the east rim. The dive,
    // not a right-angle turn on the deck, takes up the remaining yaw.
    const bend=path.length-1,[x0,z0]=path[bend],x1=sx+4.2,z1=sz-3.65;
    const dx=x1-x0,dz=z1-z0;
    for(let j=1;j<=24;j++){
      const t=j/24;
      path.push([x0+dx*t,z0+t*(-dx*slope+t*(dz+dx*slope))]);
    }
    const along=[0];for(let i=1;i<path.length;i++)along.push(along.at(-1)+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
    return {path,along,railS:along[bend],lane,length:along.at(-1),end:[sx,sz],
      railFace:Math.atan2(-1,slope),launchFace:Math.atan2(dx,2*dz+dx*slope)};
  }
  function scenePoint(route,s){
    const j=route.along.findIndex(v=>v>s),i=j<1?route.path.length-2:j-1,p=route.path[i],q=route.path[i+1],l=Math.max(.001,route.along[i+1]-route.along[i]),t=clamp((s-route.along[i])/l);
    return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
  }
  // Integrate a continuous speed profile in metres. The short weight
  // transfer slows the hips just enough to plant without sliding a glove.
  const ramp=.32,turn=.54,plantSpeed=3.25;
  function runDistance(c,t){
    const {speed,route,jumpAt,vaultAt,launchSpeed}=c,h=CINE.vaultHalf;
    const run=t-CINE.escape,delta=t-vaultAt,left=jumpAt-t;
    if(run<ramp)return speed*run*run/(2*ramp);
    if(delta<-h)return speed*(run-ramp/2);
    if(delta<h)return route.railS+delta*(plantSpeed+(speed-plantSpeed)*(delta/h)**2/3);
    if(left<turn)return route.length-left*(launchSpeed+(speed-launchSpeed)*left/(2*turn));
    return route.length-speed*left+(speed-launchSpeed)*turn/2;
  }
  function beginCinema(p){
    const route=buildEscape(p),runDuration=clamp(route.length/7.4,4.1,5.7),jumpAt=CINE.escape+runDuration;
    const launchSpeed=7.6;
    const transfer=4*CINE.vaultHalf/3;
    const speed=(route.length-plantSpeed*transfer-launchSpeed*turn/2)/(runDuration-transfer-(ramp+turn)/2);
    const vaultAt=CINE.escape+ramp/2+(route.railS+(speed-plantSpeed)*transfer/2)/speed;
    const chipFrom={x:boss.x-.72,y:TOP+4.52,z:boss.z+.88},chipLand={x:boss.x-1.65,y:TOP+.07,z:boss.z+4.8};
    if(Math.hypot(p.x-O-chipLand.x,p.z-chipLand.z)<1.24)chipLand.x-=1.48;
    Object.assign(cinema,{active:true,done:false,exploded:false,t:0,serial:cinema.serial+1,phase:'impact',running:false,airborne:false,
      from:{x:p.x-O,y:clamp(p.y,TOP,TOP+2.5),z:p.z,face:p.face},route,runDuration,jumpAt,end:jumpAt+CINE.jumpLength,
      speed,launchSpeed,vaultAt,blastAt:vaultAt-1.03,
      chipFrom,chipLand,handedOff:false,started:false});
    // One bounded timeline per take. Advance on simulation crossings,
    // independent of display rate. The view solves each arc to its own
    // scheduled first deck contact, even if a pose or frame was skipped.
    const b=cinema.blastAt,serial=cinema.serial;
    cinema.burstAt={leftPop:CINE.escape+.045,rightPop:CINE.escape+.405,blastAt:b,roofPunch:b+.26,chain1:b+.36,chain2:b+.79,
      chain3:jumpAt-.72,climax:jumpAt+.105};
    cinema.tail=0;cinema.burstEvents.length=0;
    cinema.partLand=[
      ['Valve',.88,'small'],['Flex_R',1.00,'small'],['Flex_L',1.04,'small'],
      ['Core',1.09,'medium'],['Shoulder_L',1.13,'medium'],['Pauldron_L',1.17,'medium'],
      ['Wrist_R',1.21,'medium'],['Yaw',1.25,'heavy'],['Ram_R',1.28,'small'],
      ['Tank_R',1.32,'heavy'],['Bellows',1.35,'medium'],['Pauldron_R',1.38,'medium'],
      ['Shoulder_R',1.41,'heavy'],['Torso',1.45,'heavy'],['Ram_L',1.48,'small'],
      ['Neck',1.53,'heavy'],['Tank_L',1.58,'heavy']
    ].map(([piece,offset,size])=>({serial,id:'partLand',piece,size,at:b+offset}));
    cinema.burstSchedule=Object.entries(cinema.burstAt).map(([id,at])=>({id,at,serial}))
      .concat(cinema.partLand).sort((a,b)=>a.at-b.at);
    note('warden finale cinematic'); // final hit already owns its damage cue
  }
  w.cinematicStep=(p,dt)=>{
    if(!cinema.active)return false;
    const was=cinema.t,t=cinema.t=Math.min(cinema.end,cinema.t+dt);w.clock+=dt;w.clearT=t;boss.t+=dt;
    boss.flash=Math.max(0,boss.flash-dt*1.8);
    if(was<CINE.eject&&t>=CINE.eject)cue('finale_chip_eject','plug');
    if(was<CINE.chipLand&&t>=CINE.chipLand)cue('finale_chip_land','iceTap');
    if(was<CINE.alarm&&t>=CINE.alarm)cue('overload','overload');
    if(!cinema.exploded&&t>=cinema.blastAt){cinema.exploded=true;cue('finale_rupture','scrubBlast');note('warden finale explosion')}
    const {burstSchedule,burstEvents}=cinema;
    while(burstSchedule[burstEvents.length]?.at<=t)burstEvents.push(burstSchedule[burstEvents.length]);
    rooftop.cinema(was,t);
    let x=cinema.from.x,z=cinema.from.z,y=TOP+(cinema.from.y-TOP)*(1-cineEase(t/.32)),face=cinema.from.face,air=y>TOP+.03;
    cinema.phase=t<CINE.chipCut?'impact':t<CINE.faceCut?'chip':t<CINE.alarm?'recognition':t<CINE.escape?'overload':t<cinema.jumpAt?'escape':'jump';
    cinema.running=t>=CINE.escape&&t<cinema.jumpAt;
    if(t>=CINE.alarm&&t<CINE.escape){
      const q=scenePoint(cinema.route,.75),a=Math.atan2(q[0]-x,q[1]-z);
      // Joelbot looks over his shoulder, then turns to escape.
      face=cineAngle(cinema.from.face,a,(t-(CINE.escape-.70))/.70);
    }
    if(cinema.running){
      const s=runDistance(cinema,t),route=cinema.route;
      const prev=scenePoint(route,Math.max(0,s-.24)),next=scenePoint(route,Math.min(route.length,s+.24));
      [x,z]=scenePoint(route,s);
      face=Math.atan2(next[0]-prev[0],next[1]-prev[1]);
      const v=(t-cinema.vaultAt)/CINE.vaultHalf;
      if(Math.abs(v)<1){
        cinema.phase='vault';air=true;
        y+=1.23*(1-v*v);
      }
    }else if(t>=cinema.jumpAt){
      const u=clamp((t-cinema.jumpAt)/CINE.jumpLength),start=cinema.route.path.at(-1),end=cinema.route.end;
      // Hermite flight takes the launch stride into station zero of
      // the real spline. Its entry tick clamps to 9 m/s heading south.
      const span=CINE.jumpLength,dir=cinema.route.launchFace;
      const vx=cinema.launchSpeed*Math.sin(dir),vz=cinema.launchSpeed*Math.cos(dir);
      const point=(a,b,v0,v1)=>a+(b-a)*u*u*(3-2*u)+span*u*(1-u)*(v0*(1-u)-v1*u);
      x=point(start[0],end[0],vx,0);z=point(start[1],end[1],vz,9);
      y=TOP+2.22*4*u*(1-u);face=dir*(1-cineEase((u-.39)/.58));air=u>0&&u<1;
      if(was<cinema.jumpAt&&t>=cinema.jumpAt)sound('jump');
    }
    p.vx=(O+x-p.x)/dt;p.vz=(z-p.z)/dt;p.vy=(y-p.y)/dt;p.x=O+x;p.z=z;p.y=y;p.face=face;
    if(!cinema.running&&!air){p.vx=p.vz=p.vy=0}
    cinema.airborne=air;
    if(t>=cinema.end){
      cinema.active=false;cinema.done=true;cinema.phase='handoff';p.y=TOP;p.vy=0;p.vx=0;p.vz=6;p.face=0;
      note('warden finale slide handoff');return 'handoff';
    }
    return true;
  };
  // Bounded, persistent roof damage grid. The game state owns this
  // union of jagged openings (not decals or a growing set of meshes), so
  // every view can reconstruct it and repeated strikes cannot leak memory.
  const roof=lay.roof,roofNX=Math.ceil((roof.x1-roof.x0)/.24),roofNZ=Math.ceil((roof.z1-roof.z0)/.24);
  const roofD=w.roofDamage={nx:roofNX,nz:roofNZ,mask:new Uint8Array(roofNX*roofNZ),revision:0,generation:0,eventId:0,events:[],removed:0};
  const roofHeight=z=>roof.ridge-(roof.ridge-roof.eave)*Math.abs(z-(roof.z0+roof.z1)/2)/((roof.z1-roof.z0)/2)+.10;
  const underRoof=(x,z)=>x>=roof.x0&&x<=roof.x1&&z>=roof.z0&&z<=roof.z1;
  function roofPunch(p,dir,env){
    if(!p||!underRoof(p.x,p.z))return;
    const radius=dir==='up'?1.40:1.65,dx=(roof.x1-roof.x0)/roofNX,dz=(roof.z1-roof.z0)/roofNZ;
    // Deterministic jagged perimeter tied to this location: overlapping
    // and identical holes union in the same finite mask.
    const seed=Math.floor(p.x*5)*.754877666+Math.floor(p.z*5)*.61803398875;let added=0;
    const ix0=clamp(Math.floor((p.x-radius*1.4-roof.x0)/dx),0,roofNX-1),ix1=clamp(Math.floor((p.x+radius*1.4-roof.x0)/dx),0,roofNX-1);
    const iz0=clamp(Math.floor((p.z-radius*1.4-roof.z0)/dz),0,roofNZ-1),iz1=clamp(Math.floor((p.z+radius*1.4-roof.z0)/dz),0,roofNZ-1);
    for(let iz=iz0;iz<=iz1;iz++)for(let ix=ix0;ix<=ix1;ix++){
      const i=iz*roofNX+ix,x=roof.x0+(ix+.5)*dx-p.x,z=roof.z0+(iz+.5)*dz-p.z,a=Math.atan2(z,x);
      const jag=radius*(1+.135*Math.sin(a*5+seed)+.095*Math.cos(a*9-seed*.7)+.075*Math.sin(a*13+seed*.4));
      if(!roofD.mask[i]&&Math.hypot(x,z)<=jag){roofD.mask[i]=1;added++}
    }
    roofD.removed+=added;if(added)roofD.revision++;
    roofD.events.push({id:++roofD.eventId,x:p.x,y:roofHeight(p.z),z:p.z,direction:dir,radius,added,t:+w.clock.toFixed(3)});
    if(roofD.events.length>24)roofD.events.shift();
    if(added){rooftop.hit('roof',.45);note('roof punched '+dir);env.impact()}
  }
  const note=what=>{w.log.push([+w.clock.toFixed(2),what]);if(w.log.length>200)w.log.shift()};
  let throwIn=1,laneTurn=0,thrown=0,volley=0,queue=[],hurtBy=0,touchedShot=null,support=null;
  const mode=(m)=>{
    if(boss.mode==='sweep'&&m!=='sweep')sfx.cut?.('sweep');
    if(boss.mode==='hit')boss.recoil=null;
    if(boss.mode==='jam')jointFoot.broken=true;
    boss.mode=m;boss.t=0;if(m!=='windup')boss.windup=0;note('warden '+m);
    if(m==='dazed'||m==='exposed')cue('vulnerable');
  };

  // Intermissions. Three reusable bots, never more than three alive, each beaten once per wave and never replaced.
  // game.js already owns contact, spins, stomps, slides and pulses for anything in d.sentries; this only moves them.
  //   from: which side ladder. at: seconds after the call. Beaten bots stay beaten across a retry; the rest vault in again.
  const WAVE=w.waveRules={limit:7.7,call:1.5,air:1.2,arc:5.7,land:.36,alert:.45,calm:.85,
    speed:{basic:4.35,spring:4.25,helmet:4,armour:3.5},
    list:[[['basic',0,.6],['basic',1,1.5]],[['spring',2,.6],['basic',3,1.4],['helmet',4,2.2]],[['helmet',1,.6],['armour',0,1.4],['basic',2,3]]]};
  // Ladder heads on the side rails. x, z: the rail. to: where a bot lands, clear of the pipes' windows and the columns.
  const gates=w.gates=[[-41.4,-169.8,-36.4,-169],[-41.4,-157.4,-36,-158],[-13.2,-170,-18.4,-169.2],[-13.2,-165,-17.8,-164.6],[-13.2,-159.2,-18.2,-159.4]]
    .map(([x,z,tx,tz],id)=>({id,x,z,out:Math.sign(x+27.3),deck:id<2,to:{x:tx,z:tz},due:0}));
  const waves=w.waves={done:0,down:new Set(),on:false,t:0,calm:0,units:[]};
  // Raiders. The same bots, the same ladders, but in the middle of a phase. Nothing ever waits for them.
  //   plan, by hits landed: kinds in order, most alive together, seconds of quiet after the last one is gone.
  //   A call is only made in the opening moments of a windup, timed so the landing falls clear of that attack's sting.
  const RAID=w.raidRules={near:5.4,eye:6.5,speed:{basic:3.7,spring:3.6,helmet:3.3},plan:[
    {kinds:['basic','basic'],most:2,rest:.5},{kinds:['basic','spring'],most:2,rest:1.4},
    {kinds:['spring','basic'],most:2,rest:1.4},{kinds:['basic','helmet','basic'],most:2,rest:2.15}]};
  const raid=w.raid={phase:-1,called:0,cool:0};
  // While he is stunned, open or losing a part, the bots he drives lose power too. Never a contact hit in a strike window.
  const powerless=new Set(['stuck','dazed','exposed','hit','jolt','choke','dry','sever','quench','spent']);
  // Keep the contact/chase lock in game.js. Only real combat stun may
  // squash a raider, including on the frame it breaks up.
  const pauseStun=.12;
  function endRaidPause(e){
    if(e.raidVisualStun!=null&&e.stun<=pauseStun)e.stun=Math.min(e.stun,e.raidVisualStun);
    e.raidVisualStun=null;
  }
  const TOPR=lay.combatDeck??rect('top'),bay={x:-36.65,z0:-166.05,z1:-159.95};
  const progress=e=>e.leap?.phase==='air'?Math.min(1,e.leap.t/WAVE.air):0;
  const spinTo=(e,yaw,rate,dt)=>{e.heading+=wrap(yaw-e.heading)*(1-Math.exp(-rate*dt))};
  // Keep a body on open floor: inside the rails, out of the exit bay, round the screen and the columns.
  function clearSpot(x,z,ox,oz){
    x=clamp(x,TOPR[0]+.6,TOPR[1]-.6);z=clamp(z,TOPR[2]+.6,TOPR[3]-.6);
    if(x<bay.x&&z>bay.z0&&z<bay.z1){if(ox>=bay.x)x=bay.x;else{z=oz<=bay.z0?bay.z0:bay.z1;x=Math.max(x,ox+Math.abs(z-oz)+.02)}}
    for(const [cx,cz,r] of [[boss.x,boss.z,S.r+.55],...lay.roof.columns.map(c=>[...c,.75]),...gunClearance]){
      const dx=x-cx,dz=z-cz,l=Math.hypot(dx,dz);if(l<r&&l>.001){x=cx+dx*r/l;z=cz+dz*r/l}
    }
    return [x,z];
  }
  function chase(e,dt,env){
    const p=env.player;let dx=p.x-e.x,dz=p.z-e.z;const l=Math.max(.001,Math.hypot(dx,dz));
    if((e.alert=Math.max(0,e.alert-dt))||l<.3||e.raid&&armComing(p)){spinTo(e,Math.atan2(dx,dz),9,dt);return}
    dx/=l;dz/=l;
    // Walk round the screen instead of into it, and leave room for each other.
    const bx=e.x-O-boss.x,bz=e.z-boss.z,b=Math.hypot(bx,bz);
    if(b<S.r+1.1&&dx*bx+dz*bz<0){const s=Math.sign(dx*bz-dz*bx)||1;dx+=s*bz/b;dz-=s*bx/b}
    for(const q of waves.units)if(q!==e&&!q.dead&&!q.entering){const sx=e.x-q.x,sz=e.z-q.z,d=Math.hypot(sx,sz);if(d<1.7&&d>.001){const k=(1.7-d)/1.7*1.4;dx+=sx/d*k;dz+=sz/d*k}}
    const n=Math.max(.001,Math.hypot(dx,dz)),q=Math.min(l,(e.raid?RAID:WAVE).speed[e.kind]*dt),ox=e.x-O,oz=e.z;
    const [x,z]=clearSpot(ox+dx/n*q,oz+dz/n*q,ox,oz);
    e.travel+=Math.hypot(x-ox,z-oz);e.x=x+O;e.z=z;e.y=TOP;e.shade.x=e.x;e.shade.z=z;spinTo(e,Math.atan2(dx,dz),8,dt);
  }
  // From the hatch inside the catch screen, one arc and a settled landing. Harmless and untouchable until it is over.
  function vault(e,dt,env){
    const l=e.leap,g=e.gate,to=g.to,from={x:g.x-g.out*.96,y:TOP,z:g.z},u=l.phase==='land'?1:progress(e);
    l.t+=dt;e.x=O+from.x+(to.x-from.x)*u;e.z=from.z+(to.z-from.z)*u;e.y=from.y+(TOP-from.y)*u+4*(g.deck?3.8:WAVE.arc)*u*(1-u);
    e.heading=Math.atan2(to.x-from.x,to.z-from.z);const over=(e.x-O-g.x)*g.out<.2;
    e.shade.x=e.x;e.shade.z=e.z;e.shade.h=over||g.deck?TOP:-99;
    if(l.phase==='crouch'){e.landing={x:O+to.x,y:TOP,z:to.z};if(l.t>=.5){l.phase='air';l.t=0;env.sound('jump')}}
    else if(l.phase==='air'){if(l.t>=WAVE.air){l.phase='land';l.t=0;env.sound('scrubGrip')}}
    else if(l.t>=WAVE.land){Object.assign(e,{leap:null,landing:null,entering:false,alert:WAVE.alert,hunting:true,y:TOP});return true}
    return false;
  }
  // Slots 0 to 2 belong to the intermissions, 3 and 4 to the raiders. The two are never out together.
  for(let slot=0;slot<5;slot++){
    const e={slot,raid:slot>2,wardenWave:true,kind:undefined,dead:true,defeatedAt:-99,entering:false,leap:null,landing:null,generation:0,x:O+boss.x,y:TOP-30,z:boss.z,
      heading:0,travel:0,path:0,phase:slot,range:1,stun:0,brace:0,laugh:0,alert:0,height:.87,ambush:{tumble:slot%2?0:1},
      home:{x:O+(TOPR[0]+TOPR[1])/2,z:(TOPR[2]+TOPR[3])/2,w:TOPR[1]-TOPR[0],d:TOPR[3]-TOPR[2],h:TOP},shade:{x:0,z:0,w:3,d:3,h:TOP},floorAt:()=>TOP,
      entrance:{progress,launch:vault},escort:chase,
      onDefeat(){
        e.hunting=false;
        if(e.raid){endRaidPause(e);raid.cool=RAID.plan[Math.min(boss.hits,3)].rest;note('raider '+e.kind+' beaten');return}
        waves.down.add(slot);note('bot '+slot+' '+e.kind+' beaten');
      }};
    waves.units.push(e);
  }
  d.sentries.push(...waves.units);
  function recall(){
    boss.recoil=null;
    for(const e of raiders)endRaidPause(e);
    if(w.vent?.wave)w.vent=null;
    waves.on=false;for(const g of gates)g.due=0;
    for(const e of waves.units)if(!e.dead)Object.assign(e,{dead:true,defeatedAt:-99,defeatBreak:null,entering:false,leap:null,landing:null,hunting:false});
  }
  const raiders=waves.units.filter(e=>e.raid);
  // The arm is about to pass the player. Hold still: the jump is his to make without a body running into it.
  function armComing(p){
    if(boss.mode!=='sweep')return false;
    const lead=(Math.atan2(p.x-O-boss.x,p.z-boss.z)-boss.arm.a)*boss.arm.dir;
    return lead>-.14&&lead<.8;
  }
  function raidOpen(){
    const m=boss.mode,t=boss.t;
    // Leave room to learn the first return. Later raiders arrive on
    // the draw, never just as the player has to meet a bottle.
    if(boss.hits===1)return m==='charge'&&t<.4||m==='flank'&&flank.gun?.mode==='tell'&&flank.gun.t<.32&&!kit.held&&!kit.cast;
    if(boss.hits===2)return m==='charge'&&t<.4;
    // Called while he winds up a sweep: the landing falls just behind the passing arm, and the bot reaches the player
    // in the pause before the next one.
    const before=raidSide()&&t>.1&&t<.5;
    return boss.hits===0?before:F.on&&F.quench<2&&((m==='load'||m==='charge')&&t<.4||before);
  }
  // Which rail is behind the sweep he is about to make: -1 west, 1 east, 0 when none is coming that leaves time after it.
  const raidSide=()=>boss.mode==='reach'?-1:boss.mode==='turn'&&boss.arm.next===2?1:0;
  // Somewhere the player can see him come. The camera stands behind the player looking at the Warden, so take the ladder
  // nearest the middle of that view, never on top of them. Before a sweep only the side the arm starts from: he
  // drops in behind it with the whole turn to close the distance, instead of straight into the next pass.
  function raidGate(p,x){
    const f=Math.atan2(boss.x-x,boss.z-p.z),cx=x-Math.sin(f)*RAID.eye,cz=p.z-Math.cos(f)*RAID.eye;let best=null,cost=Infinity;
    for(const g of gates){
      if(Math.hypot(g.to.x-x,g.to.z-p.z)<RAID.near||raiders.some(e=>!e.dead&&e.gate===g))continue;
      if(raidSide()&&g.out!==raidSide())continue;
      const off=Math.abs(wrap(Math.atan2(g.to.x-cx,g.to.z-cz)-f)),k=off+(g.id===raid.last?.2:0);
      if(k<cost){cost=k;best=g}
    }
    return best;
  }
  function stepRaid(p,x,dt){
    if(raid.phase!==boss.hits)Object.assign(raid,{phase:boss.hits,called:0,cool:0,last:-1});
    const plan=RAID.plan[Math.min(boss.hits,3)],out=raiders.filter(e=>!e.dead),off=powerless.has(boss.mode);
    for(const g of gates)g.due=0;
    for(const e of out){
      if(e.entering)e.gate.due=2;
      // updateEnemies has already counted down stun. Remember a real
      // stomp's remaining time under the floor, through its release too.
      if(!e.stun||e.stun>pauseStun)e.raidVisualStun=null;
      else if(e.raidVisualStun!=null)e.raidVisualStun=Math.max(0,e.raidVisualStun-dt);
      if(off&&e.stun<pauseStun){e.raidVisualStun??=e.stun;e.stun=pauseStun}
    }
    raid.cool=Math.max(0,raid.cool-dt);
    if(off||raid.cool||out.length>=plan.most||out.some(e=>e.entering)||!raidOpen())return;
    const g=raidGate(p,x),e=raiders.find(e=>e.dead);if(!g||!e)return;
    const kind=plan.kinds[raid.called++%plan.kinds.length];raid.last=g.id;raid.cool=.6;g.due=2;
    Object.assign(e,{kind,gate:g,dead:false,defeatedAt:-99,defeatBreak:null,generation:e.generation+1,entering:true,hunting:true,raidVisualStun:null,
      leap:{phase:'crouch',t:0,roll:0},stun:0,brace:0,laugh:0,alert:0,safeUntil:0,pulseFall:null,travel:0,x:O+g.x-g.out*.96,y:TOP,z:g.z});
    note('raider '+kind+' in');
  }
  // His own attacks do not spare them. r: how far the blow reaches.
  function caught(x,z,r,by,env){
    for(const e of waves.on?waves.units:raiders)if(!e.dead&&!e.entering&&Math.hypot(e.x-O-x,e.z-z)<r){
      note(by+' caught '+(e.raid?'raider':'wave '+e.kind));env.defeat(e);
    }
  }
  // A hit on him drops whatever he was driving.
  function dropRaiders(env){
    for(const e of raiders)if(!e.dead){
      if(e.entering){
        endRaidPause(e);
        Object.assign(e,{dead:true,defeatedAt:-99,defeatBreak:null,entering:false,leap:null,landing:null,hunting:false});
      }else env.defeat(e);
    }
    for(const g of gates)g.due=0;
  }
  function callWave(){Object.assign(waves,{on:true,t:0,calm:0,side:0});mode('call');sound('boost');note('wave '+(waves.done+1)+' called')}
  // One familiar attack per call. Start the warning while the first pair
  // vault in. Each landing can be lured into the pursuing pack, even armour.
  function waveAttack(p,x,dt,env,was){
    const start=waves.done===0?2.42:1.86;
    if(was<start&&waves.t>=start){
      if(waves.done===0){
        w.vent={wave:true,x,y:TOP,z:p.z,r:1.95,fixed:true,t:0,track:0,lock:1.46};
        sound('iceTap');note('wave vent locked');
      }else{
        volley=1;
        if(waves.done===1)load(LOB.load);
        else charge(RAIN.charge);
      }
    }
    if(w.vent?.wave){
      roofVent(p,x,dt,env);
      boss.windup=w.vent?clamp(w.vent.t/w.vent.lock):0;
    }else if(boss.mode==='load')stepLoad(p,x);
    else if(boss.mode==='charge')stepCharge(p,x);
    else if(boss.mode==='toss'&&!w.grenades.length||boss.mode==='surge'&&!w.strikes.length)mode('watch');
  }
  function stepWave(p,x,dt,env){
    const row=WAVE.list[waves.done],was=waves.t;waves.t+=dt;
    for(const g of gates)g.due=0;
    row.forEach(([kind,gate,at],slot)=>{
      if(waves.down.has(slot))return;
      const e=waves.units[slot];if(waves.t<at){gates[gate].due=1;return}
      if(was<at||was===0&&at===0)Object.assign(e,{kind,gate:gates[gate],dead:false,defeatedAt:-99,defeatBreak:null,generation:e.generation+1,entering:true,hunting:true,
        leap:{phase:'crouch',t:0,roll:0},stun:0,brace:0,laugh:0,alert:0,safeUntil:0,pulseFall:null,travel:0,x:O+gates[gate].x-gates[gate].out*.96,y:TOP,z:gates[gate].z});
      if(e.entering)gates[gate].due=2;
    });
    if(boss.mode==='call'&&boss.t>WAVE.call)mode('watch');
    // Turn toward whoever is vaulting in. Look input from the player overrides this, as it does for the Warden.
    const next=gates.filter(g=>g.due===2).at(-1)??(waves.t<row[0][2]?gates[row[0][1]]:null);
    if(next){
      // The rear of the orbit must stay on the player's side of the
      // splash screen. At close range frame arrivals along its tangent.
      const desired=Math.atan2(x-next.to.x,p.z-next.to.z),dx=x-S.x,dz=p.z-S.z;
      const radial=Math.atan2(dx,dz),radius=Math.hypot(dx,dz);
      const limit=Math.PI-Math.asin(clamp((S.r+.56)/radius))-.09;
      const delta=wrap(desired-radial);
      // Successive ladders can straddle the opposite bearing. Keep the
      // same shoulder while the pedestal cuts off that side of the orbit.
      if(!waves.side||Math.abs(delta)<2.35)waves.side=Math.sign(delta);
      // At the rail the two allowed tangents can still be >180 degrees
      // apart as the player moves. The ordinary shortest-path follow
      // then swings through the pedestal and has to climb over his head.
      // Leave angular room for that motion on automatic vault looks only.
      const apron=1-smooth((radius-3.8)/2.6);
      const cap=limit-apron*(limit-1.18);
      const turn=Math.abs(delta)>cap?waves.side*cap:delta;
      // Running under a vault reverses the bearing to its landing in a
      // single stride. Let the bot enter the shared frame instead of
      // orbiting through the gun to keep looking at its feet.
      const rear=next.to.z<S.z+5;
      const track=rear?smooth((Math.hypot(x-next.to.x,p.z-next.to.z)-1.8)/4):1;
      env.look(bankLook(radial+turn*track,dx,dz),dt);
    }
    // A long evasion is valid too. The Warden cuts their power when he
    // takes over. No surviving intermission bot can hold a phase shut.
    if(waves.down.size<row.length){
      if(waves.t<WAVE.limit){waveAttack(p,x,dt,env,was);return}
      note('wave power cut');
      for(const e of waves.units)if(!e.raid&&!e.dead)env.defeat(e);
    }
    // A quick clear cancels pending damage immediately. Finished splashes
    // can play out over the recovery, but no fresh target follows the player.
    if(!waves.calm){
      dropGrenades();w.target=null;w.strikes=w.strikes.filter(s=>s.landed);
      if(!w.vent?.burst)w.vent=null;
      mode('watch');note('wave '+(waves.done+1)+' cleared');
    }
    if(w.vent?.wave)roofVent(p,x,dt,env);
    // Spend the breathing room finding the Warden again, before the next tell.
    env.look(bankLook(Math.atan2(x-S.x,p.z-S.z),x-S.x,p.z-S.z),dt);
    if((waves.calm+=dt)<WAVE.calm)return;
    waves.done++;waves.down.clear();waves.on=false;env.heal();mode('rest');
  }

  // Terrace crews use the park combat loop (including shields, pulse, slides,
  // rebound and invulnerability). Each patrol has its own strip of open deck.
  // They are pressure, never a lock: the stair answers to its cannon alone. A beaten one stays beaten across a retry.
  const crew=w.crew=[];
  function post(id,kind,role,from,to,bounds,speed,trigger){
    const c=cannons[id-1],[left,right,north,south]=bounds;
    const e={kind,role,c,dead:true,beaten:false,defeatedAt:-99,entering:false,generation:0,
      x:O+to[0],y:c.y,z:to[1],heading:0,travel:0,path:0,phase:0,range:1,height:.87,
      ambush:{tumble:kind==='armour'?0:1},trigger,
      home:{x:O+(left+right)/2,z:(north+south)/2,w:right-left,d:south-north,h:c.y},
      shade:{x:0,z:0,w:3,d:3,h:c.y},floorAt:()=>c.y,
      entrance:{
        progress:q=>clamp(q.leap.t/.84),
        launch(q,dt,env){
          const l=q.leap;l.t+=dt;
          const u=q.entrance.progress(q);
          q.x=O+from[0]+(to[0]-from[0])*u;q.z=from[1]+(to[1]-from[1])*u;
          q.y=c.y+u*(1-u)*11.6-(1-u)*1.2;
          q.heading=Math.atan2(to[0]-from[0],to[1]-from[1]);
          Object.assign(q.shade,{x:q.x,z:q.z,h:u>.42?c.y:-99});
          if(u<1)return false;
          Object.assign(q,{leap:null,landing:null,entering:false,alert:.34});env.sound('scrubGrip');
          return true;
        }
      },
      escort(q,dt,{player:p}){
        const ox=q.x-O,oz=q.z;
        // The helmet holds the far bank. The shield patrols the service aisle.
        const patrol=kind==='helmet'&&p.x-O>C.x0+1||kind==='armour'&&Math.hypot(p.x-q.x,p.z-q.z)>6.4;
        if(patrol&&Math.abs(ox-q.end)<.1)q.end=q.end===left?right:left;
        // With his cannon out the shield gives up the foot of the open stair, so a living one never seals it by standing there.
        const limit=c.off&&kind==='armour'?north+2.4:north;
        const tx=patrol?q.end:clamp(p.x-O,left,right),tz=patrol?to[1]:clamp(p.z,limit,south);
        const dx=tx-ox,dz=tz-oz;
        const r=Math.hypot(dx,dz);
        if(r>.02)spinTo(q,Math.atan2(dx,dz),10,dt);
        q.alert=Math.max(0,q.alert-dt);if(q.alert||r<.02)return;
        const step=Math.min(r,dt*speed*(patrol?.68:1));
        q.travel+=step;q.x+=dx*step/r;q.z+=dz*step/r;q.y=c.y;
        q.shade.x=q.x;q.shade.z=q.z;
      },
      arrive(){
        Object.assign(e,{dead:false,defeatedAt:-99,defeatBreak:null,entering:true,generation:e.generation+1,
          hunting:true,leap:{phase:'air',t:0},landing:{x:O+to[0],y:c.y,z:to[1]},end:left,
          stun:0,brace:0,laugh:0,alert:0,safeUntil:0,pulseFall:null,travel:0});
        e.entrance.launch(e,0);sound('jump');note('terrace '+id+' '+kind+' in');
      },
      onDefeat(){e.beaten=true;e.hunting=false;note('terrace '+id+' '+kind+' beaten')}
    };
    if(role==='guard')c.guard=e;
    crew.push(e);
  }
  // The first terrace has its own two, in stepFirst below. On the others the heavier one works around the machinery.
  post(2,'spring','flank',[16,-109],[16,-122],[12.8,17.4,-128.6,-117.4],4.25,p=>p.z<-116);
  post(2,'helmet','guard',[-24,-117],[-26,-117.8],[-33.4,-25.6,-120.15,-115.55],4.2,p=>p.x-O<1);
  post(3,'armour','guard',[-29,-131.5],[-29,-137.7],[-35.8,-25.15,-140.14,-135.5],3.45,p=>p.z<-138||p.x-O>-29);
  post(3,'basic','flank',[-16,-131.5],[-15.8,-136.5],[-21.4,-12.25,-139.4,-135.15],4.6,p=>p.x-O>-26);
  // Use the same bodies for shot occlusion, landing clearance and pursuit.
  // Coordinates in the park collision list include O. The jet and bots work locally.
  const furniture=[...shields,cabinet,single.gate,sill,rail.wall,...boards.map(q=>q.body),
    ...lay.beds.filter(b=>b[4]===1).map(([x,z,w,d])=>({x:O+x,z,w,d,h:T1+.75,thickness:.75}))];
  const obstacles=[...furniture,...bays.flatMap(b=>[b.solid,...b.collars])];
  const FIRST=w.firstRules={grace:1.85,rest:3.75,perch:.6,air:1.05,arc:2.1,land:.3,alert:.4,speed:3.75,
    ground:[-32,16,-107,-92.55],bomb:{grace:5.25,every:7.1,load:1.15,follow:.6,air:1.5,arc:4,blast:1.6,tall:1.3}};
  const first=w.first={next:FIRST.grace,bombIn:FIRST.bomb.grace,aim:null,bombs:[],leapers:[],on:false};
  // Segment parameter inside the padded slabs, or Infinity on a miss.
  function slab(x,v,half){
    if(Math.abs(v)<1e-9)return Math.abs(x)>half?[Infinity,-Infinity]:[-Infinity,Infinity];
    const s=-x/v,r=half/Math.abs(v);
    return [s-r,s+r];
  }
  function blockTime(b,x,z,dx,dz,pad,y,dy){
    if(Math.abs(x+O-b.x)>b.w/2+pad+Math.abs(dx)||Math.abs(z-b.z)>b.d/2+pad+Math.abs(dz))return Infinity;
    const [a,u]=slab(x+O-b.x,dx,b.w/2+pad),[c,v]=slab(z-b.z,dz,b.d/2+pad);
    let start=Math.max(0,a,c),end=Math.min(1,u,v);
    if(start>end)return Infinity;
    if(y!==undefined){
      const h=b.thickness*.5,[e,w]=slab(y-b.h+h,dy,h+pad);
      start=Math.max(start,e);end=Math.min(end,w);
    }
    return start<=end?start:Infinity;
  }
  const freeFloor=(x,z,pad)=>!obstacles.some(b=>!b.broken&&Math.abs(x+O-b.x)<b.w/2+pad&&Math.abs(z-b.z)<b.d/2+pad);
  function footing(p,self){
    const x=p.x-O,z=p.z,[x0,x1,z0,z1]=FIRST.ground,k=self.slot%2?-1:1;
    const free=([a,b])=>a>=x0&&a<=x1&&b>=z0&&b<=z1&&freeFloor(a,b,.77)&&
      first.leapers.every(q=>q===self||q.dead||Math.hypot((q.landing?.x??q.x)-O-a,(q.landing?.z??q.z)-b)>1.9);
    const spots=[[k*4.4,-1.2],[-k*4.4,-1.2],[k*3.4,3],[-k*3.4,3],[0,4.4],[0,-4.4],[k*6,0],[-k*6,0]].map(([a,b])=>[x+a,z+b]);
    const spot=spots.find(free)??[-25,-13,0,7,13].flatMap(X=>[-99,-104,-93.6].map(Z=>[X,Z])).sort((a,b)=>Math.abs(a[0]-x)-Math.abs(b[0]-x))
      .find(q=>free(q)&&Math.hypot(q[0]-x,q[1]-z)>3.2);
    return spot?{x:O+spot[0],y:T1,z:spot[1]}:null;
  }
  // Round the first obstructing corner. Treat each intact magazine as
  // one long obstacle, then use the actual opening once the glass goes.
  const patrol=[...furniture,...bays.map(b=>({...b.solid,w:b.solid.w+.8,bay:b})),...bays.flatMap(b=>b.collars)];
  function pursue(q,p,dt){
    const [a,b,c,f]=FIRST.ground,x=q.x-O,z=q.z,tx=clamp(p.x-O,a,b),tz=clamp(p.z,c,f);
    let dx=tx-x,dz=tz-z,hit=null,first=Infinity;
    for(const h of patrol){
      if(h.bay?.broken)continue;
      const t=blockTime(h,x,z,dx,dz,.44);
      if(t<first){hit=h;first=t}
    }
    if(hit){
      const X=hit.x-O,Z=hit.z,w=hit.w/2+.54,d=hit.d/2+.54;
      let best=Infinity;
      for(const nx of [X-w,X+w])for(const nz of [Z-d,Z+d]){
        const r=Math.hypot(nx-x,nz-z),cost=r+Math.hypot(nx-tx,nz-tz);
        if(r<.08||cost>=best||nx<a||nx>b||nz<c||nz>f||!freeFloor(nx,nz,.44)||
            blockTime(hit,x,z,nx-x,nz-z,.44)<=1)continue;
        best=cost;dx=nx-x;dz=nz-z;
      }
    }
    const r=Math.hypot(dx,dz);
    q.alert=Math.max(0,q.alert-dt);
    if(r>.02)spinTo(q,Math.atan2(dx,dz),10,dt);
    if(q.alert||r<.02)return;
    const n=Math.min(r,FIRST.speed*dt)/r;
    if(freeFloor(x+dx*n,z+dz*n,.43)){
      q.travel+=n*r;q.x+=dx*n;q.z+=dz*n;
    }
    q.y=T1;q.shade.x=q.x;q.shade.z=q.z;q.shade.h=T1;
  }
  for(let slot=0;slot<3;slot++){
    const [x0,x1,z0,z1]=rect('t1');
    const e={slot,kind:'basic',role:'leaper',c:cannons[0],dead:true,beaten:false,defeatedAt:-99,entering:false,leap:null,landing:null,generation:0,
      x:O+x0+4,y:T1-30,z:z0,heading:0,travel:0,path:0,phase:slot,range:1,height:.87,ambush:{tumble:1},trigger:()=>false,
      home:{x:O+(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0,h:T1},shade:{x:0,z:0,w:3,d:3,h:T1},floorAt:()=>T1,
      entrance:{
        progress:q=>q.leap?.phase==='air'?clamp(q.leap.t/FIRST.air):q.leap?.phase==='land'?1:0,
        launch(q,dt,env){
          const l=q.leap,a=l.from,b=q.landing;l.t+=dt;
          if(l.phase==='crouch'){
            // Up from behind onto the rail, then a beat in full view. From the terrace floor it only crouches.
            const u=l.rail?smooth(l.t/.26):1;
            Object.assign(q,{x:a.x,y:a.y-1.5*(1-u),z:a.z-.9*(1-u)});
            if(l.t>=(l.rail?FIRST.perch:.3)){l.phase='air';l.t=0;env.sound('jump')}
          }else if(l.phase==='air'){
            const u=clamp(l.t/FIRST.air);
            Object.assign(q,{x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u+4*FIRST.arc*u*(1-u),z:a.z+(b.z-a.z)*u});
            if(u===1){l.phase='land';l.t=0;env.sound('scrubGrip')}
          }else{
            // The park moves every bot along its patrol before its entrance runs, so the landing spot is set each step.
            Object.assign(q,{x:b.x,y:T1,z:b.z});
            if(l.t>=FIRST.land){Object.assign(q,{leap:null,landing:null,entering:false,alert:FIRST.alert,hunting:true});return true}
          }
          q.heading=Math.atan2(b.x-a.x,b.z-a.z);
          Object.assign(q.shade,{x:q.x,z:q.z,h:q.z>z0+.4?T1:-99});
          return false;
        }
      },
      escort(q,dt,{player:p}){pursue(q,p,dt)},
      onDefeat(){e.hunting=false;first.next=Math.max(first.next,FIRST.rest*.7);note('leaper beaten')}
    };
    first.leapers.push(e);crew.push(e);
  }
  cannons[0].guard=first.leapers[0];
  function leapIn(e,p){
    const to=footing(p,e);if(!to)return;const x=clamp(to.x-O,-31,9.4);
    Object.assign(e,{dead:false,defeatedAt:-99,defeatBreak:null,entering:true,generation:e.generation+1,hunting:true,landing:to,
      leap:{phase:'crouch',t:0,roll:0,rail:true,from:{x:O+x,y:T2+1.12,z:rect('t2')[3]-.06}},stun:0,brace:0,laugh:0,alert:0,safeUntil:0,pulseFall:null,travel:0});
    e.entrance.launch(e,0,{sound});note('leaper in');
  }
  function stepFirst(p,x,dt,env){
    for(const q of boards)if(q.dead)q.t+=dt;
    const B=FIRST.bomb,c=cannons[0],on=!c.act.done&&inside(rect('t1'),x,p.z,.12)&&p.y>T1-2.5&&p.y<T1+7;
    if(on&&!first.on)Object.assign(first,{next:FIRST.grace,bombIn:B.grace});
    first.on=on;
    for(const b of first.bombs){
      b.t+=dt;const u=clamp(b.t/B.air);
      b.x=b.from.x+(b.land.x-b.from.x)*u;b.z=b.from.z+(b.land.z-b.from.z)*u;b.y=b.from.y+(T1+.4-b.from.y)*u+4*B.arc*u*(1-u);
      if(u<1)continue;
      b.gone=true;burstAt(b.land.x,T1+.2,b.land.z,'floor',B.blast);cue('grenade_burst','splash');note('water bomb');
      blastCrew({x:b.land.x,y:T1,z:b.land.z},env);
      if(on&&Math.hypot(x-b.land.x,p.z-b.land.z)<B.blast&&Math.abs(p.y-T1)<B.tall)hurt(env,b.land.x,b.land.z,'water bomb');
    }
    first.bombs=first.bombs.filter(b=>!b.gone);
    if(!on||!glass.hits){first.aim=null;return}
    const alive=first.leapers.filter(e=>!e.dead);
    // The shot gets the stage to itself. One crawler can contest the lure.
    // Only the rupture brings the second attacker and the overhead bombs.
    const supplied=bays.some(b=>b.broken);
    if(alive.length<(supplied?first.leapers.length:2)&&(first.next-=dt)<=0){
      first.next=FIRST.rest;leapIn(first.leapers.find(e=>e.dead),p);
    }
    if(!supplied)return;
    const m=first.aim;
    if(!m){
      if((first.bombIn-=dt)<=0&&env.protection<=0&&!first.bombs.length){first.aim={x:0,z:0,t:0,k:0,set:false};sound('iceTap')}
      return;
    }
    m.t+=dt;m.k=clamp(m.t/B.load);
    if(!m.set){
      m.x=clamp(x,rect('t1')[0]+.9,rect('t1')[1]-.9);m.z=clamp(p.z,-109,-92.2);
      if(m.k>=B.follow){m.set=true;sound('iceTap')}
    }
    if(m.k<1)return;
    const from=handAt();
    first.bombs.push({id:++thrown,from,land:{x:m.x,z:m.z},...from,t:0});first.aim=null;first.bombIn=B.every;cue('grenade_toss','boost');
  }
  // The breaker. Use reaches for its button through the park's own press; a spin or a pulse on it counts at once.
  function throwBreaker(q=breaker){
    if(q.on||!q.ready)return false;
    q.on=true;q.t=0;w.buoys=[];w.lanes=null;laneTurn=0;
    // Let the F4 hinge lead the first draw. Release just after docking,
    // while a runner still has to pick a side. Subsequent throws keep time.
    throwIn=q===upper?.5:.18;
    sound('plug');sound('boost');
    note(q===upper?'gantry breaker on':'breaker on');return true;
  }
  const lever=q=>({at:q,face:.235,height:.864,ready:()=>q.ready,on:()=>q.on,trigger:()=>throwBreaker(q)});
  const handle=lever(breaker),upperHandle=lever(upper);
  const nearBreaker=(p,r=2.4)=>Math.abs(p.y-T1)<1.2&&Math.hypot(p.x-breaker.x,p.z-breaker.z)<r;
  const atBreaker=(p,r)=>breaker.ready&&!breaker.on&&nearBreaker(p,r);
  // Only a failed Use at the cabinet makes the remaining live feeds dip.
  let testedAt=-Infinity;
  rail.feedBrightness=()=>w.clock-testedAt<.58?1-.94*Math.sin(Math.PI*(w.clock-testedAt)/.58)**2:1;
  function press(p,control=handle){
    const q=control.at;
    const fx=Math.sin(q.yaw),fz=Math.cos(q.yaw),x=q.x+control.face*fx,z=q.z+control.face*fz;
    const dx=p.x-x,dz=p.z-z,ahead=dx*fx+dz*fz,side=dx*fz-dz*fx;
    if(ahead<.2||Math.abs(p.y-q.y)>.1)return throwBreaker(q);
    const a=q.yaw+clamp(Math.atan2(side,Math.max(.3,ahead)),-.45,.5),r=clamp(Math.hypot(side,ahead),.52,.62);
    const stand={x:x+r*Math.sin(a)-.06*Math.cos(a),y:p.y,z:z+r*Math.cos(a)+.06*Math.sin(a)};
    const approach=Math.hypot(stand.x-p.x,stand.z-p.z),contact=clamp(.05+approach/8.5,.13,.28);
    p.face=a+Math.PI;
    d.buttonPress={handle:control,target:q,button:{x,y:q.y+control.height,z,yaw:q.yaw},rocker:0,stand,approach,
      pace:approach/(contact-.03),contact,age:0,since:0,fired:false,live:true,lift:0,lunge:Math.max(0,r-.6)};
    return true;
  }
  function stepBreaker(p,env){
    if(!breaker.ready||breaker.on)return;
    if(atBreaker(p,2.35)&&env.attack>.045){throwBreaker();return}
    const s=env.shot;if(!s||!(s.travel>.01))return;
    const u=clamp((breaker.x-s.x)*s.dx+(T1+1-s.y)*s.dy+(breaker.z-s.z)*s.dz,0,s.travel);
    if(Math.hypot(s.x+s.dx*u-breaker.x,s.z+s.dz*u-breaker.z)<.95&&Math.abs(s.y+s.dy*u-T1-1)<1.2)throwBreaker();
  }
  d.sentries.push(...crew);
  // The first terrace now stands where three of the Sun Wheel's five park bots had their posts, and the wheel itself has
  // come out among them. Same bots, but they hold the open bank in front of it, clear of the planters and the cars.
  for(const [id,x,z] of [['wheel-path',9,-73.5],['wheel-lob',23.5,-89],['wheel-kite',-3,-70.5],['wheel-spring',-12,-80]]){
    const e=d.roster?.byId.get(id);if(e)for(const at of [e.spot,e.home])Object.assign(at,{x:O+x,z});
  }
  // They fight for the bank, not for the ride. Waiting on the mat of a turning wheel means standing still, and a car has
  // nowhere to dodge, so on either one they lose interest and walk back.
  const wheelCrew=d.roster?.zones.bank,sunWheel=d.canopy.hydro.wheel;
  const riding=p=>sunWheel.speed>.5&&(sunWheel.decks.some(b=>!b.broken&&d.aboard(p,b))||
    p.y<sunWheel.board.y+1.6&&Math.hypot(p.x-sunWheel.board.x,p.z-sunWheel.board.z)<3.2);
  if(wheelCrew){const inBank=wheelCrew.has;wheelCrew.has=p=>inBank(p)&&!riding(p)}
  function calmWheel(p){
    if(wheelCrew?.units.some(e=>e.hunting)&&riding(p))for(const e of wheelCrew.units)if(e.hunting)e.lost=9;
  }
  function withdraw(c){
    for(const e of crew)if((!c||e.c===c)&&!e.dead)
      Object.assign(e,{dead:true,defeatedAt:-99,defeatBreak:null,entering:false,leap:null,landing:null,hunting:false});
  }

  // The ruptured bay and the roof share the same carry and throw controls.
  //   air: thrown clear of the break. rest: lies there before it fizzles. every: until the broken pipe spits another.
  //   fuse: from pickup until it goes off in the hand. cone: cosine of the aim assist. blast: also catches his bots.
  const SUPPLY=w.supply={air:.62,rest:9,every:1.5,fuse:6.5,cone:.94,far:13.7,blast:1.9};
  w.bays=bays;
  const kit=w.kit={held:null,cast:null,refill:0,aim:null,picked:0,fuse:0,loose:[],serial:0};
  // A west-side short must not delete a grenade in flight, in hand or waiting by the east pipe.
  const mixed=()=>w.fighting&&!waves.on&&waves.done===boss.hits&&(boss.hits===1||boss.hits===2);
  const flankLive=w.flankLive=()=>mixed()&&boss.hits===1&&panels[1].dead&&panels.some(q=>!q.dead);
  w.returnTarget=()=>mixed()?pending():null;
  w.drawing=()=>mixed()&&!pending()&&(boss.hits===2||!panels[1].dead)&&supplies.some(q=>!q.dead);
  const live=c=>!c.act.done&&(c.roof?flankLive():w.deck===c);
  w.roundAt=q=>{
    const u=clamp(q.t/SUPPLY.air);
    if(q.entry){
      // Punch vertically through the crown, then skip along the approach.
      // Finish the roll at the ordinary collection time and anchor.
      const flight=clamp(u/.78),skip=clamp((u-.78)/.22);
      const run=clamp((u-.17)/.61),travel=.84*run+.16*skip*(2-skip);
      return {x:q.from.x+(q.x-q.from.x)*travel,z:q.from.z+(q.z-q.from.z)*travel,
        y:q.from.y+(q.y+.34-q.from.y)*flight+8*flight*(1-flight)+.92*skip*(1-skip)};
    }
    return {x:q.from.x+(q.x-q.from.x)*u,y:q.from.y+(q.y+.34-q.from.y)*u+4.4*u*(1-u),z:q.from.z+(q.z-q.from.z)*u};
  };
  const nearRound=p=>kit.loose.filter(q=>live(q.c)&&q.t>=SUPPLY.air&&Math.abs(q.y-p.y)<.55&&Math.hypot(q.x+O-p.x,q.z-p.z)<(q.c.roof?1.7:2.2))
    .sort((a,b)=>Math.hypot(a.x+O-p.x,a.z-p.z)-Math.hypot(b.x+O-p.x,b.z-p.z))[0];
  function spill(b,side,entry=false){
    const dx=entry?clamp(b.chip,1-b.half,b.half-1):side*.58;
    kit.loose.push({id:++kit.serial,c:b.c,bay:b,t:0,entry,from:{x:b.x+dx,y:b.y+.85,z:b.z},
      x:b.x+(entry?4.75:side*1.18),y:b.y,z:b.z+(entry?2.2:side*1.32)});
    if(!entry)sound('boost');
  }
  function hitBay(b,env){
    if(b.broken||b.c.act.done)return;
    b.chip=clamp(w.splash.x-b.x,-b.half+.12,b.half-.12);
    b.hits++;b.shake=1;env.impact();
    if(b.hits<b.need){
      cue('water_hit','iceTap');note('window '+(b.id+1)+' cracked');
      // Only the entry tube loses its west round early. The hit survives
      // a retry, even if this grenade is lost. No refill until rupture.
      if(b===glass)spill(b,-1,true);
      return;
    }
    b.broken=b.solid.broken=true;b.t=0;cue('supply_break','slam');note('window '+(b.id+1)+' ruptured');
    b.refill=SUPPLY.every;
    if(b!==glass)spill(b,-1);
    spill(b,1);
  }
  // A grenade that lands beside his bots takes them with it.
  function blastCrew(q,env){
    for(const e of crew)if(!e.dead&&!e.entering&&Math.hypot(e.x-O-q.x,e.z-q.z)<SUPPLY.blast&&Math.abs(e.y-q.y)<2.4){
      note('grenade caught '+e.kind);env.defeat(e);
    }
  }
  const targetOf=a=>({x:a.x,y:a.y+.08,z:a.z});
  // A held terrace grenade prefers a live receiver inside the player's
  // throw cone. Only a more deliberate off-panel throw assists against a bot.
  // Select once on release. A moving enemy can run out of the splash.
  function boardThrow(p,q){
    const x=p.x-O,z=p.z,dx=Math.sin(p.face),dz=Math.cos(p.face);
    const from={x:x-.81*dz,y:p.y+.91,z:z+.81*dx};
    let end={x:x+dx*8,y:T1+.18,z:z+dz*8},panel=null,bot=null,dist=8,best=.9;
    function better(X,Z,range){
      const d=Math.hypot(X-x,Z-z),cos=((X-x)*dx+(Z-z)*dz)/Math.max(.01,d);
      if(d>range||cos<best)return false;
      best=cos;dist=d;return true;
    }
    for(const a of boards)if(!a.dead&&better(a.x,a.z,23.5)){panel=a;end=targetOf(a)}
    if(!panel){
      best=.97;
      for(const e of first.leapers)if(!e.dead&&!e.entering&&better(e.x-O,e.z,10)){
        bot=e;end={x:e.x-O,y:T1+.3,z:e.z};
      }
    }
    // Loft over the top edge even on the approach side of a shield.
    let arc=1.15+.09*dist;
    for(const b of shields){
      const dx=end.x-from.x,dz=end.z-from.z;
      const u=blockTime(b,from.x,from.z,dx,dz,.25);
      if(u>1)continue;
      for(const t of [u,1-blockTime(b,end.x,end.z,-dx,-dz,.25)]){
        const lift=b.h+.36-from.y-(end.y-from.y)*t;
        arc=Math.max(arc,Math.min(4.6,lift/Math.max(.01,4*t*(1-t))));
      }
    }
    return {q,from,end,hit:!!(panel||bot),panel,bot,t:0,air:.36+.034*dist,arc};
  }
  function trajectory(p,q){
    if(q.c===single)return boardThrow(p,q);
    const x=p.x-O,z=p.z,dx=Math.sin(p.face),dz=Math.cos(p.face),to=targetOf(q.c.act);
    const dist=Math.hypot(to.x-x,to.z-z),dot=dx*(to.x-x)+dz*(to.z-z);
    const {far=SUPPLY.far,cone=SUPPLY.cone}=q.c.act,hit=dist<far&&dot>=dist*cone;
    const from={x:x-.81*dz,y:p.y+.91,z:z+.81*dx};
    const end=hit?to:{x:x+dx*8,y:q.y+.18,z:z+dz*8};
    return {q,from,end,hit,t:0,air:.36+.034*(hit?dist:8),arc:1.1+.085*(hit?dist:8)};
  }
  w.point=(g,u)=>{
    const {from:a,end:b}=g;
    return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u+4*g.arc*u*(1-u),z:a.z+(b.z-a.z)*u};
  };
  function atValve(p){
    if(valve.on||!single.gate.broken||Math.abs(p.y-T2)>.16)return false;
    const x=p.x-valveBody.x,z=p.z-valveBody.z;
    const ahead=x*uValve+z*vValve-.87,side=x*vValve-z*uValve;
    return ahead>0&&Math.hypot(ahead,side)<1.78;
  }
  function turnValve(){
    valve.on=true;valve.t=0;sound('scrubGrip');note('sluice closed');return true;
  }
  function spinValve(p){
    if(d.buttonPress||!atValve(p))return;
    // Reach the spindle from the exposed face, inside the wider use prompt.
    const dx=valveBody.x+.87*uValve-p.x,dz=valveBody.z+.87*vValve-p.z;
    if(dx*uValve+dz*vValve>-.14||Math.hypot(dx,dz)>1.38)return;
    const blocks=b=>b!==valveBody&&!b.broken&&blockTime(b,p.x-O,p.z,dx,dz,.04,p.y+.8,valve.y-p.y-.8)<=1;
    if(!furniture2.some(blocks)&&!river.steel.some(blocks))turnValve();
  }
  const atUpper=p=>upper.ready&&!upper.on&&Math.abs(p.y-T3)<.25&&Math.hypot(p.x-upper.x,p.z-upper.z)<2.4;
  w.offer=p=>{
    if(!enabled()||d.buttonPress)return null;
    if(atBreaker(p))return {action:'use',label:'Lower the stairs',ready:true,anchor:{x:breaker.x,y:T1,z:breaker.z,promptLift:1.9}};
    if(atValve(p))return {action:'use',label:'',ready:true,anchor:{x:valveBody.x+.87*uValve,y:valve.y,z:valveBody.z+.87*vValve,promptLift:1.18}};
    if(atUpper(p))return {action:'use',label:'',ready:true,anchor:{x:upper.x,y:T3,z:upper.z,promptLift:1.9}};
    if((!w.deck&&!flankLive())||kit.cast)return null;
    if(kit.held)return {action:'use',label:'Throw',ready:true,anchor:{x:p.x,y:p.y,z:p.z,promptLift:1.75}};
    const q=nearRound(p);
    return q?{action:'use',label:'Take water grenade',ready:true,anchor:{x:O+q.x,y:q.y,z:q.z,promptLift:1.2}}:null;
  };
  w.use=p=>{
    if(w.offer(p)?.action!=='use'){
      if(w.deck===single&&!single.act.done&&!kit.cast&&!d.buttonPress&&nearBreaker(p))testedAt=w.clock;
      return false;
    }
    if(atBreaker(p))return press(p);
    if(atValve(p))return turnValve();
    if(atUpper(p))return press(p,upperHandle);
    if(!kit.held){
      const q=nearRound(p);kit.loose=kit.loose.filter(r=>r!==q);
      kit.held={c:q.c,y:q.y,bay:q.bay};kit.fuse=SUPPLY.fuse;kit.picked=w.clock;kit.aim=trajectory(p,kit.held);
      sound('plug');note('take grenade '+kit.held.c.id);
    }else{
      kit.cast=trajectory(p,kit.held);kit.held=kit.aim=null;
      sound('boost');note('throw grenade '+kit.cast.q.c.id);
    }
    return true;
  };
  w.drop=()=>{
    if(!kit.held)return;
    note('dropped grenade '+kit.held.c.id);
    kit.held=kit.aim=null;kit.refill=SUPPLY.every;
  };
  function clearKit(){
    w.drop();kit.cast=null;
  }
  function stepKit(p,dt,env){
    for(const b of bays){
      b.shake=Math.max(0,b.shake-dt*2.2);if(b.broken)b.t+=dt;
      // The entry lock spans the lip of F1, just before stepDeck owns T1.
      if(b.broken||w.deck!==b.c&&rail.preview?.bay!==b)b.aimed=false;
      // A spin only rings the collars: visibly breakable, visibly not by hand.
      if(!b.broken&&live(b.c)&&env.attack>.045&&!b.shake&&Math.abs(p.y-b.y)<1.4&&Math.hypot(p.x-O-b.x,p.z-b.z)<2){b.shake=.55;sound('iceTap')}
    }
    kit.loose=kit.loose.filter(q=>{
      // The opening shot can land while the runner is still on F1.
      if(!live(q.c)&&!(q.entry&&!w.deck&&!single.act.done))return false;
      if((q.t+=dt)<SUPPLY.air+SUPPLY.rest)return true;
      w.splash={x:q.x,y:q.y+.3,z:q.z,id:(w.splash?.id??0)+1};sound('splash');return false;
    });
    if(kit.held){
      if(!live(kit.held.c))w.drop();
      else{
        const was=kit.fuse;kit.fuse-=dt;kit.aim=trajectory(p,kit.held);
        if(kit.fuse<2&&Math.floor(kit.fuse*2.5)!==Math.floor(was*2.5))sound('iceTap');
        if(kit.fuse<=0){
          const {x,z}=kit.aim.from;w.splash={x,y:p.y+.8,z,id:(w.splash?.id??0)+1};
          note('grenade went off in hand');sound('splash');w.drop();hurt(env,x,z,'own grenade');
        }
      }
    }
    // Each rupture owns its stock. A spare at the other end never blocks
    // the local refill. Cap at one replacement after the initial pair.
    if(live(single))for(const b of bays){
      if(!b.broken||kit.loose.some(q=>q.bay===b))continue;
      if(b===glass&&(kit.held?.bay===b||kit.cast?.q.bay===b))continue;
      if((b.refill-=dt)>0)continue;
      b.refill=SUPPLY.every;spill(b,p.z>b.z?1:-1);
    }
    const g=kit.cast;
    if(!g||(g.t+=dt)<g.air)return;
    kit.cast=null;kit.refill=SUPPLY.every;
    const c=g.q.c;
    w.splash={...g.end,id:(w.splash?.id??0)+1};
    if(c.roof){
      burstAt(g.end.x,g.end.y,g.end.z,'floor',1.2);
      if(!flankLive()||!c.bay.broken||c.off)return;
      if(!g.hit){
        // A replacement still has to fly out of the pipe. Give it time
        // to land during the next dodge, without delaying a committed shot.
        c.refill=.42;note('throw missed '+c.id);sound('splash');return;
      }
      note('throw hit '+c.id);c.off=c.act.done=true;c.offT=0;
      restGun();kit.loose=kit.loose.filter(q=>q.c!==c);
      fry(c.panel,env);return;
    }
    blastCrew(g.end,env);
    const a=g.panel;
    if(!a||a.dead||c.act.done){note(g.bot?'grenade at leaper':'grenade missed 1');sound('splash');return}
    a.dead=true;a.t=0;cue('panel_fry','slam');env.impact();note('feed '+(a.id+1)+' shorted');
    if(boards.every(q=>q.dead)){
      Object.assign(c.act,{x:a.x,y:a.y,z:a.z});
      first.aim=null;first.bombs=[];rail.move=null;rail.velocity=0;clearLine();
      releaseWater(c,env);
    }
  }
  function signal(c,level){
    c.signals.push({from:targetOf(c.act),t:0,level});
  }
  function stepSignals(c,dt){
    for(const s of c.signals)if(s.t<.5&&(s.t+=dt)>=.5)c.lit=Math.max(c.lit,s.level);
    while(c.signals.length&&c.signals[0].t>=.5)c.signals.shift();
  }
  function hinge(c,t){
    const f=c.flight;
    f.deploy=t;
    c.gate.broken=c.berth.broken=t===1;f.broken=t<1;
    for(const r of f.rails)r.broken=f.broken;
  }

  // The Warden primes a pressure vent under a runner. The mark follows
  // briefly, then stays put. Only the burst hits. It can break a guard,
  // including the shield, if the player draws it into the marked circle.
  function coolDeck(backToEntry=false){
    w.sluiceShove=null;w.vent=null;w.deck=null;clearKit();kit.loose=backToEntry?kit.loose.filter(q=>q.entry):[];
    for(const b of bays){b.aimed=false;b.shake=0}
  }
  function stepDeck(p,x,dt,env){
    // Bots left alive behind a dead cannon keep hunting on their own terrace until the player is off its level.
    for(const c of cannons)if(c.off&&(p.y<c.y-.45||p.y>c.y+(c.id===1?5:3.5)))withdraw(c);
    const c=cannons.find(q=>!q.off);
    // An accidental dunk leaves the living patrols in place. Neither
    // the submerged runner nor a climber is a new cannon target.
    if(c===river&&C.pool.contains(p.x,p.z)&&p.y<T2-.45){
      w.vent=null;c.wait=2.9;return;
    }
    if(!c||p.y<c.y-.45||!inside(rect(c.deck),x,p.z,.12)){
      if(w.deck){withdraw();coolDeck(w.deck===single&&!glass.broken)}
      return;
    }
    if(w.deck!==c){
      withdraw();w.deck=c;w.vent=null;c.wait=[0,3.9,2.9,3.85][c.id];
    }
    for(const e of crew)if(e.c===c&&e.dead&&!e.beaten&&e.trigger(p))e.arrive();
    if(c.id===1||c.act.done){w.vent=null;return}
    const pocket=c===swivelDeck?tankCover(c,p,x):undefined,aloft=env.airborne&&pocket===undefined;
    if(!w.vent){
      if(Math.hypot(x-c.mat.x,p.z-c.mat.z)<1.58||aloft)return;
      // Vents are bolted into the dry floors, never into open water.
      if(c===river&&x>C.x0&&x<C.x1&&!d.aboard(p,pier))return;
      if((c.wait-=dt)>0||env.protection>0)return;
      w.vent={t:0,track:.52,lock:1.15,r:1.85};
      sound('iceTap');
    }
    const v=w.vent;
    v.t+=dt;
    if(v.t<=v.track){
      if(aloft||c===river&&x>C.x0&&x<C.x1&&!d.aboard(p,pier))return;
      v.x=x;v.z=p.z;
      v.y=env.airborne?pocket:p.y;
    }else if(!v.fixed){
      v.fixed=true;
      cue('column','jet');note('vent locked '+c.id);
    }
    const age=v.t-v.track-v.lock;
    if(age>=0&&!v.burst){
      v.burst=true;cue('downpour','splash');note('vent burst '+c.id);
      for(const e of crew)if(!e.dead&&!e.entering&&e.c===c&&Math.abs(e.y-v.y)<2.4&&Math.hypot(e.x-O-v.x,e.z-v.z)<v.r){
        note('vent caught '+e.kind);env.defeat(e);
      }
      if(Math.hypot(x-v.x,p.z-v.z)<v.r&&p.y>v.y-.4&&p.y<v.y+2.4)hurt(env,v.x,v.z,'vent');
    }
    if(age>.52){
      w.vent=null;
      c.wait=c===river?5.3:4.65;
    }
  }

  let spentSpin=null;
  function settle(){
    testedAt=-Infinity;
    withdraw();coolDeck();resetGuns(false);w.dry=null;spentSpin=null;laneTurn=0;hurtBy=0;
    for(const c of cannons){
      c.signals.length=0;c.lit=c.act.done?1:c.act.turn||0;
      // A death in the middle of a release must retain the earned cut.
      if(c!==single&&(c.act.done||c===river&&valve.on)){
        c.off=c.act.done=true;c.lit=c.act.flow=1;
      }
      if(c.breaker){c.breaker.on=c.off&&(c.breaker.on||w.reached>c.id);c.breaker.t=c.breaker.on?2:0}
      if(c===river)Object.assign(valve,{on:c.off,turn:c.off?1:0,t:c.off?2:0});
      if(c===swivelDeck)for(const j of joints){
        if(c.off)j.dead=true;
        j.body.broken=j.dead;j.t=j.dead?4:0;
      }
      c.preview=null;
      hinge(c,c.open?1:0);
      if(c.off)c.offT=2;
    }
    Object.assign(first,{next:FIRST.grace,bombIn:FIRST.bomb.grace,aim:null,bombs:[],on:false});
    Object.assign(rail,{move:null,velocity:0,brake:0,cycle:0,preview:null});
    single.muzzle=null;w.wash=null;
    if(!single.act.done)single.x=rail.home;
    // Never strand a pending second short between its signal and flood.
    if(single.act.done){
      for(const q of boards){q.dead=true;q.t=3}
      single.off=true;single.offT=2;
    }
    for(const b of bays)b.refill=.35;
    if(d.buttonPress?.target===breaker||d.buttonPress?.target===upper)d.buttonPress=null;
    sfx.stop?.();
    w.emptyVolleys=0;
    w.buoys=[];w.shots=[];dropGrenades();dropRain();recall();queue=[];throwIn=1;support=null;w.lanes=null;foldArm();boss.flash=boss.windup=boss.lean=0;
    for(const c of cannons)Object.assign(c,{t:0,yaw:c.face,pitch:0,mode:c.off?'off':'rest',warn:0,left:0,aim:null,beam:null,side:0});
    if(!w.cleared){boss.mode='idle';boss.t=0}
  }
  function clearCinema(done){
    cinema.burstEvents.length=cinema.partLand.length=cinema.burstSchedule.length=0;
    Object.assign(cinema,{active:false,done,exploded:false,t:0,phase:'off',running:false,airborne:false,
      started:false,handedOff:false,burstAt:null,tail:0});
  }
  w.restart=()=>{
    checkpoint=false;
    w.escape.reset();
    clearCinema(false);cinema.serial++;
    roofD.mask.fill(0);roofD.removed=0;roofD.events.length=0;roofD.revision++;roofD.generation++;
    Object.assign(w,{reached:0,cleared:false,clearT:0,devFinalBlowHold:false});boss.hits=0;Object.assign(F,{on:false,arm:false,quench:0,t:0});waves.done=0;waves.down.clear();
    for(const q of fixtures)Object.assign(q,{dead:false,t:0,aimed:false});
    for(const q of supplies)q.reply=null;
    breaker.on=false;breaker.t=0;
    for(const q of boards)Object.assign(q,{dead:false,t:0});
    for(const c of cannons){c.off=false;c.offT=0;c.gate.broken=false;Object.assign(c.act,{rattle:0,done:false,flow:0})}
    for(const e of crew)e.beaten=false;
    for(const b of bays){Object.assign(b,{hits:0,broken:false,t:0,chip:0});b.solid.broken=false}
    resetGuns(true);Object.assign(valve,{on:false,turn:0,t:0});upper.on=false;
    for(const j of joints)j.dead=false;
    rooftop.restore(true);w.fighting=false;
    settle();
  };
  // Return to the highest landing reached, keeping every valve and hit already earned.
  w.place=p=>{
    if(cinema.active){clearCinema(true);cinema.handedOff=true}
    rooftop.restore(false);w.fighting=false;
    const bank=w.reached===2&&w.dry?.x<C.pier[1]?w.dry:null,s=bank||starts[w.reached];
    Object.assign(p,{x:O+s.x,y:s.y,z:s.z,vx:0,vy:0,vz:0,face:s.face??-Math.PI/2});settle();
    if(bank)w.dry=bank;
  };
  // Private dev jump-to: recreate earned pre-strike state without touching
  // park saves or directly triggering the cinematic. Real attack required.
  w.devFinalBlow=p=>{
    if(d.parkSave.testing!=='orange'||!lay.wide)return false;
    w.restart();
    for(const a of cannons){a.off=a.act.done=true}
    w.reached=4;waves.done=3;boss.hits=boss.total-1;
    for(const q of fixtures)Object.assign(q,{dead:true,t:8});
    Object.assign(port.bay,{broken:true,hits:1,t:8});
    Object.assign(F,{on:true,arm:true,quench:2,t:2});
    for(const q of rooftop.panels)if(q.beat&&!['west','exit'].includes(q.beat))q.fallAt=-Infinity;
    for(const q of supplies){
      const cross=roofCrossings(handAt(),q);
      roofPunch(cross.up,'up',{impact(){}});roofPunch(cross.down,'down',{impact(){}});
    }
    roofD.events.length=0;
    w.place(p);boss.mode='exposed';boss.t=.5;boss.yaw=0;
    Object.assign(p,{x:O+boss.x,y:TOP,z:boss.z+4.4,face:Math.PI});
    w.devFinalBlowHold=true;w.fighting=true;
    return true;
  };
  // The park stop remains 'bank'. Leaving the climb gives it back control of
  // respawns. A defeat stays earned even when a different park stop is saved.
  w.retreat=()=>{
    if(!checkpoint)return false;
    checkpoint=false;
    return true;
  };
  w.snapshot=()=>!d.parkSave.testing&&enabled()&&(checkpoint||w.cleared)?
    {landing:checkpoint?w.reached:undefined,cleared:w.cleared||undefined}:undefined;
  w.restore=s=>{
    w.restart();
    if(!s||d.parkSave.testing||!enabled())return;
    if(s.cleared!==undefined&&typeof s.cleared!=='boolean')return;
    if(s.cleared&&s.landing!==undefined&&s.landing!==4)return;
    const landing=d.parkSave.stop==='bank'&&Number.isInteger(s.landing)&&s.landing>=1&&s.landing<=4?s.landing:0;
    w.cleared=s.cleared===true;
    checkpoint=!!landing;
    w.reached=w.cleared?4:landing;
    // A landing certifies only the flights below it. Partial cuts, hits and
    // dry-bank detail survive in-session retries, never a fresh load.
    for(const c of cannons)if(c.id<w.reached)c.off=c.act.done=true;
    if(w.cleared){
      boss.hits=boss.total;boss.mode='defeated';boss.t=w.clearT=8;
      for(const q of fixtures)Object.assign(q,{dead:true,t:8});
      Object.assign(F,{on:true,arm:true,quench:2,t:2});
      clearCinema(true);cinema.handedOff=true;cinema.tail=3;
    }
    settle();rooftop.restore(false);
  };
  const baseReset=d.reset,baseStart=d.placeTestStart;
  d.reset=function(p,active,clubRetry){
    baseReset.call(this,p,active,clubRetry);
    if(active&&!clubRetry&&w.ownsRetry){
      w.place(p);w.escape.retry(p,checkpoint&&w.cleared);
    }
  };
  d.placeTestStart=p=>{const yaw=baseStart(p);if(!testing())return yaw;w.place(p);return starts[w.reached].face+Math.PI};
  // Keep bearings but drop the objective pin throughout the playable
  // climb. Local controls are supplied independently by w.offer.
  const ascending=p=>!w.cleared&&p.z<=lay.flights[0].z0&&p.y>=RIDGE-.6&&lay.within(p.x-O,p.z)&&!riding(p);

  const [,,,,,,east,west,,pier]=lay.tiers;
  const baseGoal=d.majorObjective;let goal=null;
  d.majorObjective=(p,previous)=>{
    const x=p.x-O;
    if(d.sliding||p.y<RIDGE-.6||!lay.within(x,p.z)||riding(p))return baseGoal.call(d,p,previous);
    if(ascending(p))return null;
    const anchor=w.cleared?{x:O+lay.start[0],y:TOP,z:lay.start[1]}:lay.climbAnchor(p);
    if(!anchor)return null;
    if(!goal||goal.anchor.x!==anchor.x||goal.anchor.z!==anchor.z||goal.anchor.y!==anchor.y)goal={anchor};
    return goal;
  };

  const hurt=(env,x,z,by)=>{
    if(env.protection>0||hurtBy>0)return;
    hurtBy=.4;note('hurt by '+by);env.damage(O+x,z);
  };
  // Only actual falls outside the playing surface use a checkpoint return.
  function spot(c){
    return c===river&&w.dry?w.dry:{...c.mat,y:c.y};
  }
  function flood(c,env){
    Object.assign(c,{off:true,offT:0,mode:'off',warn:0,aim:null,beam:null,left:0});hinge(c,0);
    coolDeck();w.shots=[];w.buoys=[];w.lanes=null;laneTurn=0;throwIn=.18;sfx.cut?.('cannonSweep');cue('cannon_flood','splash');env.impact();env.heal();note('cannon '+c.id+' flooded by '+c.act.kind);
  }
  // Each control sends a pulse, then the machine floods and the stair can deploy.
  function releaseWater(c,env){
    signal(c,1);c.releaseAt=w.clock;c.act.done=true;c.act.flow=0;w.shots=[];env.impact();sfx.cut?.('cannonSweep');
    cue('water_release','splash');note('water released '+c.act.kind);
  }
  function aimAt(c,x,y,z){
    c.aim={x,y,z};c.yaw=Math.atan2(x-c.x,z-c.z);
    c.muzzle={x:c.x+.95*Math.sin(c.yaw),y:c.y+1.35,z:c.z+.95*Math.cos(c.yaw)};
    c.pitch=Math.atan2(c.muzzle.y-y,Math.max(.6,Math.hypot(x-c.muzzle.x,z-c.muzzle.z)));
  }
  // T1 bursts are finite travelling jets. Clip their centreline against
  // the radius-expanded glass cylinders, collars and solid slabs. Use one
  // nearest-contact query for the sight, carriage choice and each flown
  // segment. No dependence on an earlier highlight or the player's end of
  // the line: a shot can reach a window after a last-moment sidestep.
  function cylinderTime(x,y,z,dx,dy,dz,half,r){
    const [a,b]=slab(x,dx,half);
    const v=dy*dy+dz*dz,k=y*dy+z*dz,h=y*y+z*z-r*r;
    if(v<1e-12)return h<=0&&a<=1&&b>=Math.max(0,a)?Math.max(0,a):Infinity;
    const disc=k*k-v*h;
    if(disc<0)return Infinity;
    const root=Math.sqrt(disc),enter=Math.max(a,0,(-k-root)/v);
    return enter<=Math.min(b,1,(-k+root)/v)?enter:Infinity;
  }
  function trace(m,dx,dy,dz){
    // Match the outer visible aerated front (span radius * mesh tip), not the narrower core.
    const {x,y,z}=m,r=single.beat.impactRadius;
    let t=Infinity,kind='',bay=null;
    function test(u,type,b=null){
      if(u>=0&&u<=1&&u<t){t=u;kind=type;bay=b}
    }
    if(dy<0)test((T1+r-y)/dy,'floor');
    for(const h of furniture)if(!h.broken)test(blockTime(h,x,z,dx,dz,r,y,dy),'cover');
    const H=y-T1-magazine.rise,Z=z-magazine.z;
    for(const b of bays){
      for(const k of [-1,1])test(cylinderTime(x-b.x-k*(b.half+.2),H,Z,dx,dy,dz,.2+r,magazine.flange+r),'collar');
      if(!b.broken)test(cylinderTime(x-b.x,H,Z,dx,dy,dz,b.half+r,magazine.r+r),'glass',b);
    }
    return t===Infinity?null:{t,kind,bay,x:x+t*dx,y:y+t*dy,z:z+t*dz};
  }
  // Match the authored cannon's compensated exit plane, including scale.
  function bore(x,q){
    const yaw=Math.atan2(q.x-x,q.z-rail.z),reach=.95*rail.scale;
    const m={x:x+reach*Math.sin(yaw),y:T1+rail.base+1.35*rail.scale,z:rail.z+reach*Math.cos(yaw)};
    const dx=q.x-m.x,dy=q.y-m.y,dz=q.z-m.z,length=Math.max(.01,Math.hypot(dx,dy,dz));
    return {yaw,pitch:Math.atan2(-dy,Math.hypot(dx,dz)),m,dx:dx/length,dy:dy/length,dz:dz/length,length};
  }
  function preview(b){
    const l=single.beat.range;
    return trace(b.m,b.dx*l,b.dy*l,b.dz*l);
  }
  function railAim(q){
    const b=bore(single.x,q);
    Object.assign(single,{aim:q,yaw:b.yaw,pitch:b.pitch,muzzle:b.m});
    rail.preview=single.mode==='travel'?null:preview(b);
    for(const g of bays)g.aimed=rail.preview?.bay===g;
  }
  function clearLine(){
    single.aim=rail.preview=null;single.warn=0;
    for(const g of bays)g.aimed=false;
  }
  function station(q){
    // Prefer an alternating oblique view of the runner. Check the actual
    // geometry at each possible stop, without ever changing the aim point.
    const dir=rail.cycle%2?1:-1;
    let stop=single.x,best=-Infinity;
    for(const offset of [6,-6,3,-3,10,-10,0,15,-15]){
      const x=clamp(q.x+dir*offset,rail.min,rail.max);
      if(Math.hypot(x-q.x,rail.z-q.z)<3)continue;
      const b=bore(x,q),h=preview(b),clear=!h||h.t*single.beat.range>b.length+.05;
      const score=(h?.bay?40:clear?18:0)+Math.min(7,Math.abs(x-single.x))-.35*Math.abs(x-q.x-dir*6);
      if(score>best){best=score;stop=x}
    }
    return stop;
  }
  function carriage(to){
    const c=single,d=to-c.x;
    // Symmetric acceleration ramps around a constant-speed traverse.
    // Short shifts stay triangular, long ones reach 25 m/s.
    const acceleration=108,ramp=Math.min(.27,Math.sqrt(Math.abs(d)/acceleration)),v=ramp*acceleration;
    const time=ramp+Math.abs(d)/(v||1);
    rail.move={from:c.x,to,d,ramp,time,v,t:0,acceleration};
    if(Math.abs(d)>1)sound('rail');
  }
  function advanceRail(dt){
    const m=rail.move;
    if(!m)return;
    const t=m.t=Math.min(m.time,m.t+dt),left=m.time-t,k=Math.sign(m.d);
    single.x=t<m.ramp?m.from+k*m.acceleration*.5*t*t:left<m.ramp?m.to-k*m.acceleration*.5*left*left:m.from+k*m.v*(t-m.ramp/2);
    rail.velocity=k*m.acceleration*Math.min(t,left,m.ramp);
    if(left===0){
      single.x=m.to;rail.move=null;
      if(Math.abs(m.d)>1){rail.brake=1;sound('scrubGrip')}
    }
  }
  function stepRail(p,x,dt){
    const c=single,B=c.beat,opening=!glass.hits;
    const stair=lay.flights[0];
    const approach=Math.abs(p.x-stair.x)<stair.w/2+.25&&p.z<=stair.z0-2.65&&p.z>stair.z1-.1&&p.y>T1-4;
    const ready=first.on&&p.y>T1-.6;
    if(!ready&&!(opening&&approach)){
      clearLine();c.t=0;c.mode='rest';rail.move=null;rail.velocity=0;return;
    }
    // Start the traverse below the crest. The oblique bore clears the
    // west corner of the first baffle and hits beside the first round.
    const q=opening?{x:glass.x-1.52,y:T1+magazine.rise,z:glass.z}:{x,y:p.y+.68,z:p.z};
    const go=mode=>{c.mode=mode;c.t=0};
    rail.brake=Math.max(0,rail.brake-dt*4.8);
    c.t+=dt;
    if(c.mode==='rest'){
      if(opening&&w.shots.some(s=>s.opening))return;
      if(!opening&&c.t<B.rest)return;
      carriage(opening?-20.55:station(q));go('travel');
    }
    if(c.mode==='travel'||c.mode==='tell'){
      const parked=!rail.move;
      if(c.mode==='travel'){
        advanceRail(dt);
        if(!rail.move||opening){go('tell');sound('iceTap')}
      }else if(opening)advanceRail(dt);
      const tell=opening?.61:B.tell;
      c.warn=clamp(c.t/tell);
      // Freeze the previous visible sample. The carriage is at a hard stop
      // before lock, and the nozzle and all three releases use this sample.
      // Lock on the last tread. ~.19 s lock + .40 s of real flight
      // puts the strike just ahead of a sprint, laterally clear of F1.
      if(c.warn===1&&c.aim&&parked&&(!opening||p.z<=stair.z1+1&&p.y>T1-.6)){
        go('lock');sound('iceTap');note(opening?'entry lock':'rail lock');return;
      }
      // Follow smoothly *during* travel. Begin a new slew along the
      // previous bore instead of snapping the head on its first tell.
      const distance=Math.max(3,Math.hypot(q.x-c.x,q.z-c.z));
      const a=c.aim??{x:c.x+Math.sin(c.yaw)*distance,z:c.z+Math.cos(c.yaw)*distance,y:q.y};
      const k=1-Math.exp(-18*dt);
      railAim(opening?q:{x:a.x+(q.x-a.x)*k,y:a.y+(q.y-a.y)*k,z:a.z+(q.z-a.z)*k});
      return;
    }
    if(c.mode==='lock'){
      if(c.t<(opening?.19:B.lock))return;
      c.left=opening||rail.cycle%3!==2?1:3;
      if(!opening)rail.cycle++;
      go('fire');c.t=B.gap;
    }
    if(c.mode==='fire'&&c.t>=B.gap){
      if(!c.left){clearLine();go('rest');return}
      c.left--;c.t-=B.gap;fire(c,opening);
      if(!opening)note('rail burst');
    }
  }
  // Trace the actual length flown, stopping at the first surface. The
  // striped stair enclosure is open above the bars. Only its real framing
  // intercepts a jet, never the reserved space for the swinging flight.
  for(const c of [river,swivelDeck]){
    const g=c.gate,bar=(x,z,w,d)=>({x,z,w,d,h:c.y+1.01,thickness:.3});
    c.steel=[bar(g.x,c.front,g.w,.12),...[-1,1].map(k=>bar(g.x+k*(g.w/2+.08),g.z,.12,g.d))];
  }
  function upperTrace(c,m,dx,dy,dz,r=c.beat.jet){
    const {x,y,z}=m;
    let t=Infinity,kind,joint=null;
    function hit(v,what,q=null){
      if(v>=0&&v<=1&&v<t){t=v;kind=what;joint=q}
    }
    function stop(b){
      if(b===valveBody){
        const X=x+O-b.x,Z=z-b.z,u=uValve,v=vValve;
        hit(blockTime(b,valve.x+X*v-Z*u,b.z+X*u+Z*v-.14,dx*v-dz*u,dx*u+dz*v,r,y,dy),'steel');
      }else hit(blockTime(b,x,z,dx,dz,r,y,dy),'steel');
    }
    for(const b of c===river?furniture2:furniture3)stop(b);
    for(const b of c.steel)stop(b);
    const [l,h,n,s]=rect(c.deck);
    if(dx)hit(((dx>0?h:l)-x)/dx,'edge');
    if(dz)hit(((dz>0?s:n)-z)/dz,'edge');
    if(c===river){
      for(const b of [east,west,pier])stop(b);
      if(dy<0)hit((C.water+r-y)/dy,'water');
    }else{
      if(dy<0)hit((T3+r-y)/dy,'floor');
      for(const j of joints){
        for(const b of j.ends)stop(b);
        if(!j.dead)hit(cylinderTime(z-j.z,y-j.y,x-j.x,dz,dy,dx,j.half+r,j.r+r),'glass',j);
      }
    }
    return t===Infinity?null:{t,kind,joint,x:x+dx*t,y:y+dy*t,z:z+dz*t};
  }
  // The swivel needs an open bore up to the near side of the runner.
  // Check the live body as well as the lagging sight so ducking behind a
  // collar on the last tick drops the tell. Never retest after commitment.
  const upperBody=.72; // Water front plus player radius, shared with upperBurst.
  // Optical spot only. The idle barrel damps separately from the servo.
  // Trace its visible axis to the actual surface, without water clearance.
  w.swivelSearch=(p,m,dir)=>{
    const length=Math.hypot(p.x-O-m.x,p.y+.62-m.y,p.z-m.z)-upperBody;
    return length>0?upperTrace(swivelDeck,m,length*dir.x,length*dir.y,length*dir.z,0):null;
  };
  function swivelObscured(c,p,x){
    const m=c.muzzle,dx=x-m.x,dy=p.y+.62-m.y,dz=p.z-m.z;
    const k=1-upperBody/Math.hypot(dx,dy,dz);
    return k>0&&upperTrace(c,m,k*dx,k*dy,k*dz)!==null;
  }
  // The swivel holds fire at a runner hidden behind an intact glass. Hops
  // there must not stall the vent too. Return the floor under that pocket,
  // judged at standing height. The gun side and open jumps never count.
  function tankCover(c,p,x){
    const j=joints.find(q=>!q.dead&&Math.abs(p.z-q.z)<q.half+1&&(x-q.x)*Math.sign(q.x-c.x)>q.r);
    if(!j||!c.muzzle)return;
    // Project the boots onto the same footprint that catches a landing.
    // A hop at the lip must not drop the warning to the terrace below.
    const foot={x:p.x,y:j.deck.h,z:p.z,vy:0};
    if(!d.aboard(foot,j.deck))foot.y=T3;
    if(p.y>foot.y-.2&&swivelObscured(c,foot,x))return foot.y;
  }
  function train(c,p,x,dt){
    // Slew continuously in angle even if the player crosses behind the
    // post. The pose, sight and all pulses share the resulting exit plane.
    const dx=x-c.x,dz=p.z-c.z,k=1-Math.exp(-10*dt);
    c.yaw+=clamp(k*wrap(Math.atan2(dx,dz)-c.yaw),-5.8*dt,5.8*dt);
    const u=Math.sin(c.yaw),v=Math.cos(c.yaw),range=Math.max(.6,Math.hypot(dx,dz)-.95);
    const m=c.muzzle={x:c.x+.95*u,y:c.y+c.riser+1.35,z:c.z+.95*v};
    c.pitch+=k*(Math.atan2(m.y-p.y-.65,range)-c.pitch);
    if(c.mode!=='tell')return;
    c.aim={x:m.x+range*u,y:m.y-Math.tan(c.pitch)*range,z:m.z+range*v};
    const l=c.beat.range;
    c.preview=upperTrace(c,m,l*u*Math.cos(c.pitch),-l*Math.sin(c.pitch),l*v*Math.cos(c.pitch));
    if(c===swivelDeck&&c.preview)c.preview.blocked=c.preview.t*l<=range/Math.cos(c.pitch)-upperBody;
  }
  function upperFire(c,p,x,dt){
    const B=c.beat,weak=c===swivelDeck&&joints.some(j=>j.dead);
    const go=mode=>{c.mode=mode;c.t=0};
    if(w.deck!==c||c===river&&(valve.on||p.y<T2-.45)||Math.hypot(x-c.mat.x,p.z-c.mat.z)<1.58&&c.mode==='rest'){
      go('rest');c.warn=0;c.left=0;c.aim=c.preview=null;return;
    }
    c.t+=dt;
    if(c.mode==='rest'||c.mode==='tell'){
      const tracking=c.mode==='tell',ready=tracking||c.t>=B.rest+(weak?.42:0);
      const commit=tracking&&c.t>=B.tell&&c.aim;
      if(c===swivelDeck&&ready&&(swivelObscured(c,p,x)||commit&&c.preview?.blocked)){
        if(tracking){
          // Cover spoils the aim but the pump hasn't fired. Count time
          // tracking toward rest, leaving at least one pulse gap to settle.
          // A clear bore still starts a full tell, even on the last feed.
          c.mode='rest';c.t=Math.min(c.t,B.rest-B.gap);
          c.warn=0;c.aim=c.preview=null;
        }
        train(c,p,x,dt);return;
      }
      if(!tracking&&ready){go('tell');sound('iceTap')}
      if(commit){
        go('lock');c.warn=1;sound('iceTap');note('cannon '+c.id+' lock');return;
      }
      train(c,p,x,dt);c.warn=c.mode==='tell'?clamp(c.t/B.tell):0;
    }else if(c.mode==='lock'){
      if(c.t>=B.lock){go('fire');c.left=weak?1:B.pulses;c.t=B.gap}
    }
    if(c.mode==='fire'&&c.t>=B.gap){
      if(!c.left){go('rest');c.aim=c.preview=null;c.warn=0;return}
      c.t-=B.gap;c.left--;fire(c);note('cannon '+c.id+' burst');
      w.shots.at(-1).speed=weak?21:B.speed;
    }
  }
  function stepCannon(c,p,x,dt,env){
    if(c===river&&valve.on&&!valve.done){
      valve.turn=clamp(valve.turn+dt/.46);
      if(valve.turn===1)releaseWater(c,env);
    }
    if(c===swivelDeck&&atUpper(p)&&env.attack>.045)throwBreaker(upper);
    if(c.off){
      if(c===river)valve.t+=dt;
      c.offT+=dt;if(c.breaker?.on)c.breaker.t+=dt;
      if(c.open&&!c.gate.broken){
        hinge(c,clamp(c.openT/1.12));
        if(c.gate.broken){sound('slam');note('flight '+(c.id+1)+' docked')}
      }
      return false;
    }
    if(c!==cannons.find(q=>!q.off))return false;
    const a=c.act;
    a.rattle=Math.max(0,a.rattle-dt);
    if(a.done){
      // The machine chokes while its water is on the way down.
      Object.assign(c,{mode:'rest',t:0,warn:0,aim:null,beam:null,left:0});
      a.flow=Math.min(1,a.flow+dt/a.delay);
      if(a.flow>=1&&c.lit===1)flood(c,env);
      return false;
    }
    if(c===single)stepRail(p,x,dt);
    else upperFire(c,p,x,dt);
    return false;
  }
  function fire(c,opening=false){
    const m=c.muzzle,dx=c.aim.x-m.x,dy=c.aim.y-m.y,dz=c.aim.z-m.z,l=Math.max(.01,Math.hypot(dx,dy,dz));
    w.shots.push({c,opening,x:m.x,y:m.y,z:m.z,dx:dx/l,dy:dy/l,dz:dz/l,far:0});
    cue('cannon_jet','jet');
    if(opening)note('opening shot');
  }
  function stepBurst(s,p,x,dt,env){
    const l=Math.min(single.beat.speed*dt,single.beat.range-s.far);
    const dx=l*s.dx,dy=l*s.dy,dz=l*s.dz,h=trace(s,dx,dy,dz);
    // First contact with the player's body, in the same swept interval.
    // A wall or pane wins a tie. A stationary target cannot be hit through it.
    const X=s.x-x,Y=s.y-p.y-.61,Z=s.z-p.z,k=X*s.dx+Y*s.dy+Z*s.dz;
    const disc=k*k-X*X-Y*Y-Z*Z+.7*.7;
    const body=!s.opening&&env.protection<=0&&disc>=0&&Math.sqrt(disc)>=k?
      Math.max(0,-k-Math.sqrt(disc)):Infinity;
    const player=body<=l&&body<(h?.t??Infinity)*l;
    const step=player?body:h?h.t*l:l;
    s.x+=step*s.dx;s.y+=step*s.dy;s.z+=step*s.dz;s.far+=step;
    if(!player&&!h&&s.far<single.beat.range-1e-6)return false;
    s.gone=true;w.splash={x:s.x,y:s.y,z:s.z,id:(w.splash?.id??0)+1};
    if(player){
      // A short, non-damaging wash. Never drag someone back across the
      // terrace, through a window, or through a wall. Spin disperses it.
      if(env.spinStart){sound('shield');return false}
      let a=x,b=p.z;
      if(Math.abs(p.y-T1)<.4)for(let i=1;i<=14;i++){
        const X=x+s.dx*i*.18,Z=p.z+s.dz*i*.18;
        if(!inside(rect('t1'),X,Z,-.72)||!freeFloor(X,Z,.36))break;
        a=X;b=Z;
      }
      w.drop();w.wash={x:a,y:p.y,z:b,t:w.clock};
      env.knock({x:O+a,y:p.y,z:b});note('rail wash');return true;
    }
    if(h?.bay){
      // Only the swept front counts. Let the view drain the trailing
      // water down that exact bore after contact, without another hit.
      if(s.opening)w.splash.tail={dx:s.dx,dy:s.dy,dz:s.dz,far:s.far,at:w.clock};
      hitBay(h.bay,env);
    }
    else if(h)cue('water_hit','splash');
    return false;
  }
  function upperBurst(s,p,x,dt,env){
    const c=s.c,l=Math.min(s.speed*dt,c.beat.range-s.far);
    const dx=l*s.dx,dy=l*s.dy,dz=l*s.dz,h=upperTrace(c,s,dx,dy,dz);
    const X=s.x-x,Y=s.y-p.y-.62,Z=s.z-p.z,k=X*s.dx+Y*s.dy+Z*s.dz;
    const disc=k*k-X*X-Y*Y-Z*Z+upperBody*upperBody;
    const body=disc>=0&&k<=Math.sqrt(disc)?Math.max(0,-k-Math.sqrt(disc)):Infinity;
    const player=body<=l&&body<(h?.t??Infinity)*l;
    const d=player?body:h?h.t*l:l;
    s.x+=d*s.dx;s.y+=d*s.dy;s.z+=d*s.dz;s.far+=d;
    if(!player&&!h&&s.far<c.beat.range-1e-6)return;
    s.gone=true;w.splash={x:s.x,y:s.y,z:s.z,id:(w.splash?.id??0)+1};
    if(player){
      if(env.spinStart){sound('shield');return}
      if(c===river){
        // A shove inside the ordinary X/Z collision sweep. Even getting
        // washed off the edge leads to swimming and the return ladder.
        if(p.y>T2-.55&&env.protection<=0&&env.flight!=='float'&&env.flight!=='submerged'){
          // Refresh instead of stacking the three pulses. Walk traction acts only on player velocity.
          w.sluiceShove={x:s.dx*17,z:s.dz*17,left:.22};note('sluice wash');
        }
      }else hurt(env,c.x,c.z,'swivel');
    }else if(h?.joint){
      const j=h.joint;
      j.dead=j.body.broken=true;j.t=0;j.hit={x:s.x,y:s.y,z:s.z};
      cue('supply_break','slam');env.impact();note('joint '+(j.id+1)+' ruptured');
      // Loss of head collapses any trailing pulse. The remaining feed
      // has enough pressure for one slower shot per cycle.
      w.shots=[];Object.assign(c,{mode:'rest',t:0,left:0,warn:0,preview:null,aim:null});
      if(joints.every(q=>q.dead)){
        Object.assign(c.act,{x:j.x,y:j.y,z:j.z});releaseWater(c,env);
      }else cue('water_release','splash');
      return true;
    }
    cue('water_hit','splash');
  }
  function stepShots(p,x,dt,env){
    for(const s of w.shots){
      if(s.c===single){
        if(stepBurst(s,p,x,dt,env)){w.shots=w.shots.filter(q=>!q.gone);return true}
      }else if(upperBurst(s,p,x,dt,env))break;
    }
    w.shots=w.shots.filter(s=>!s.gone);return false;
  }

  // Floors under a rolling buoy: its flight, or the landing at either end.
  const stair=f=>z=>f.topAt(f.x,z);
  // The throwing hand, turned with the body as far as the rig turns.
  const handAt=()=>{
    const a=clamp(boss.yaw,-.45,.45),s=Math.sin(a),c=Math.cos(a),h=boss.palm;
    return {x:boss.x+h.side*c+h.out*s,y:TOP+h.y,z:boss.z-h.side*s+h.out*c};
  };
  function launchBuoy(lane){
    const from=handAt();
    w.buoys.push({...lane,from,id:++thrown,thrownAt:w.clock,t:0,air:lane.air??1.2,run:0,r:.7,...from,spin:0});
    sound('boost');
  }
  function stepBuoys(p,x,dt,env){
    for(const b of w.buoys){
      b.t+=dt;
      // Sent back up the hill. It rocks him, spoils the throw in his hand and buys a clear stretch of stair.
      if(b.back){
        const q=b.back,k=clamp((q.t+=dt)/q.air),to=boss.core;
        b.x=q.x+(to.x-q.x)*k;b.z=q.z+(to.z-q.z)*k;b.y=q.y+(to.y-q.y)*k+7*k*(1-k);b.spin+=dt*16;
        if(k===1){
          b.gone=true;boss.flash=1;throwIn=1.9;sound('slam');note('buoy returned');
          if(boss.mode==='windup'){w.lanes=null;mode('idle')}
        }
        continue;
      }
      if(b.t<b.air){
        const to={...b.land,y:b.land.y+b.r},u=b.t/b.air;
        b.x=b.from.x+(to.x-b.from.x)*u;b.z=b.from.z+(to.z-b.from.z)*u;
        b.y=b.from.y+(to.y-b.from.y)*u+4*(b.arc??1.5)*u*(1-u);
      }else{
        if(!b.run)sound('slam');
        b.run+=b.speed*dt;
        b.x=b.land.x+b.dir.x*b.run;b.z=b.land.z+b.dir.z*b.run;
        const hop=b.run/b.hop%1;b.y=b.floor(b.z)+b.r+b.bounce*4*hop*(1-hop);
        if(b.run>=b.length)b.gone=true;
      }
      b.spin+=dt*7;
      // Incoming rounds are harmless over the bank. Never hit a jet rider
      // or somebody on the arrival mat while the lane is still forming.
      if(b.t<b.air||env.flight==='jet'||p.z<b.f.z1+.4)continue;
      // The spin reaches further than the body, so an early swing is rewarded. Only from the stair itself, never through a rail.
      const far=Math.hypot(x-b.x,p.y+.55-b.y,p.z-b.z);
      if(b.gone||far>=b.r+.95)continue;
      if(env.spinStart&&spentSpin!==env.spinId&&Math.abs(x+O-b.f.x)<b.f.w/2){
        // One return per spin. The closely staggered F4 neighbours can
        // hit within that same swing, so deflect only a simultaneous contact.
        if(b.f===F4)for(const other of w.buoys){
          if(other!==b&&other.thrownAt===b.thrownAt)other.deflectUntil=w.clock+.23;
        }
        // f clears so the lane, the arrival hold and the exit marks all let go of it. run hides its floor shadow.
        spentSpin=env.spinId;b.batted=true;b.f=null;b.run=0;
        b.back={x:b.x,y:b.y,z:b.z,t:0,air:.45+.028*Math.hypot(boss.core.x-b.x,boss.core.z-b.z)};
        sound('pop');env.impact();note('buoy batted');
      }
      else if(far<b.r+.31&&env.protection<=0){
        b.gone=true;
        if(w.clock<=b.deflectUntil)note('buoy deflected');
        else hurt(env,b.x-b.dir.x*.5,b.z-b.dir.z*.5,'buoy');
      }
    }
    for(const b of w.buoys)if(b.gone)w.splash={x:b.x,y:b.y,z:b.z,id:(w.splash?.id??0)+1};
    w.buoys=w.buoys.filter(b=>!b.gone);
  }
  // The third flight's buoys come right over the arena's south rail and the terrace between.
  const stairLane=(f,side,speed)=>{
    const top=f.z1+1.35,x=f.x-O+side*(f.w/2-1.15),floor=z=>z<f.z1?f.h:z>f.z0?f.foot:stair(f)(z);
    return {f,land:{x,y:floor(top),z:top},dir:{x:0,z:1},speed,hop:2.5,bounce:.37,length:f.z0+.45-top,floor,...(f===F2?{air:2.35,arc:7}:f===F3?{air:1.52,arc:3.5}:{})};
  };
  // Only a committed third-flight lane can hold the mat reveal. Track
  // through touchdown until the rolling sphere has cleared the arrival lip.
  w.arrivalBuoy=p=>{
    const c=cannons[2],x=p.x-O;
    if(c.off||!cannons[1].off||p.y<T3-.6||Math.hypot(x-c.mat.x,p.z-c.mat.z)>3.2)return null;
    const crosses=b=>b.f===F3&&Math.abs(b.land.x-x)<2.6;
    return w.buoys.find(b=>crosses(b)&&b.z<=Math.max(F3.z1,p.z)+b.r+.35)??w.lanes?.find(crosses);
  };
  // Each throw is: raise the buoy and light its lane, then let go.
  function windUp(lanes,time){w.lanes=lanes;boss.wait=time;mode('windup')}
  function stepWindup(){
    boss.windup=clamp(boss.t/boss.wait);
    if(boss.t<boss.wait)return false;
    for(const l of w.lanes??[])launchBuoy(l);
    w.lanes=null;mode('throw');return true;
  }

  // Phase A. Angles are bearings from the boss: 0 is south, + is east. Seconds and metres.
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
  const SWING=w.swing={reach:11,far:13.55,elbow:5.6,armReach:3.05,armFar:3.5,west:-74*DEG,east:80*DEG,slam:92*DEG,coil:9*DEG,bar:.21,fist:.38,body:.22,
    time:{reach:1.35,turn:.95,haul:1.35,sweep:[0,2.3,2.05,1.7],stuck:.5,dazed:6.5,recover:.9}};
  SWING.inner=S.r+.04;SWING.outer=SWING.reach+.9;
  // step stays zero from a fresh placement until the first swing. A
  // missed striker, a return pass and the finale never replay this draw.
  const opening=()=>!boss.hits&&!arm.step;
  const armModes=new Set(['reach','sweep','turn','haul','stuck','dazed','jam']);
  // Distance covered at time u with a speed ramp of i at the start and o at the end.
  const glide=(u,i,o)=>{u=clamp(u);let s=u<i?u*u/(2*i):u-i/2;if(u>1-o)s-=(u-1+o)**2/(2*o);return s/(1-i/2-o/2)};
  function setArm(a,r,lift,bend=0){
    // The approved model's normal arm measures .895m shoulder to elbow,
    // .847m elbow to wrist. No extension or wrist scaling. The elbow sits
    // visibly outboard, and the forearm folds forward/downward.
    const hard=clamp((r-SWING.reach)/(SWING.far-SWING.reach)),raise=clamp(lift/3.6);
    const unit=(x,y,z,l)=>{const f=l/Math.hypot(x,y,z);return {x:x*f,y:y*f,z:z*f}};
    const up=unit(.82+.13*hard,-.52+.9*raise+.15*hard,.21+.12*hard,.89553852);
    const fore=unit(.14+.43*hard,-.57+.85*raise,.78,.84531942);
    const tip=unit(fore.x,fore.y,fore.z,.50);
    const shoulder={x:1.013,y:4.195,z:.004};
    const elbow={x:shoulder.x+up.x,y:shoulder.y+up.y,z:shoulder.z+up.z};
    const wrist={x:elbow.x+fore.x,y:elbow.y+fore.y,z:elbow.z+fore.z};
    const fist={x:wrist.x+tip.x,y:wrist.y+tip.y,z:wrist.z+tip.z};
    // Use the torso swivel to point the normal arm. At the west extreme
    // the directed jet fans out farther than its already bent elbow.
    const angle=Math.atan2(fist.x,fist.z);
    const turn=clamp(a-angle+bend,-78*DEG,78*DEG),c=Math.cos(turn),sn=Math.sin(turn);
    const at=p=>({x:p.x*c+p.z*sn,y:p.y,z:p.z*c-p.x*sn});
    const w=at(wrist),aim={x:Math.sin(a),z:Math.cos(a)},impact=r-1.38;
    // Main pressure nozzle: one direct slightly ballistic stream to the
    // deck. A separate smaller underside fan irrigates the guard at close range.
    const endpoint={x:aim.x*impact,y:.045,z:aim.z*impact};
    const direction=unit(endpoint.x-w.x,endpoint.y-w.y+.2,endpoint.z-w.z,.57);
    const h={x:w.x+direction.x,y:w.y+direction.y,z:w.z+direction.z};
    const nearEnd={x:aim.x*4.48,y:.045,z:aim.z*4.48};
    Object.assign(arm,{a,r,lift,turn,s:at(shoulder),e:at(elbow),w,h,endpoint,nearEnd,
      vent:{x:w.x+direction.x*.69,y:w.y+direction.y*.69-.23,z:w.z+direction.z*.69}});
    arm.f={...arm.h};
  }
  // A high stop mounted directly at the splash screen catches the normal
  // fist on the third lunge rather than requiring a telescoping arm.
  setArm(SWING.slam,SWING.far,0);
  const crashR=Math.max(S.r+.16,Math.hypot(arm.h.x,arm.h.z)+.32);
  SWING.crash={x:boss.x+Math.sin(SWING.slam)*crashR,z:boss.z+Math.cos(SWING.slam)*crashR,r:crashR,y:arm.h.y};
  const crashBumper=solid(SWING.crash.x,SWING.crash.z,.72,.84,TOP,SWING.crash.y+.35);d.platforms.unshift(crashBumper);
  // A spring-loaded striker kicks out of the stop onto the accessible side of the guard.
  // The light on its face uses the same contact check as a spin.
  const striker=SWING.striker={x:SWING.crash.x+.55,y:TOP+.86,z:SWING.crash.z+1.28,r:1.78};
  function foldArm(){
    jointFoot.broken=true;
    Object.assign(arm,{jammed:false,k:0,hot:false,passes:0,step:0,next:1,palm:0,retry:false});
    setArm(SWING.west,6,3);
  }
  // Closest distance between segments p-q and a-b.
  function gap(p,q,a,b){
    const sub=(m,n)=>[m.x-n.x,m.y-n.y,m.z-n.z],dot=(m,n)=>m[0]*n[0]+m[1]*n[1]+m[2]*n[2];
    const u=sub(q,p),v=sub(b,a),r=sub(p,a),A=dot(u,u),E=dot(v,v),F=dot(v,r),C=dot(u,r),B=dot(u,v),D=A*E-B*B;
    let s=D>1e-9?clamp((B*F-C*E)/D):0,t=(B*s+F)/E;
    if(t<0){t=0;s=clamp(-C/A)}else if(t>1){t=1;s=clamp((B-C)/A)}
    return Math.hypot(r[0]+u[0]*s-v[0]*t,r[1]+u[1]*s-v[1]*t,r[2]+u[2]*s-v[2]*t);
  }
  // Clear air between the player's body and the drawn arm. Negative is contact.
  const limbGap=(lo,hi)=>{
    return Math.min(gap(lo,hi,arm.s,arm.e)-SWING.bar,gap(lo,hi,arm.e,arm.w)-SWING.bar,gap(lo,hi,arm.w,arm.f)-SWING.fist)-SWING.body;
  };
  const armGap=w.armGap=(p,x)=>{
    const lx=x-boss.x,lz=p.z-boss.z,y=p.y-TOP,lo={x:lx,y:y+.25,z:lz},hi={x:lx,y:y+1.1,z:lz};
    return limbGap(lo,hi);
  };
  // Physical water paths: a primary high-pressure jet travels in a
  // shallow gravity arc to one impact at the deck, and a second, smaller
  // downward fan ends near the guard. Neither turns to follow the floor.
  // Render and collision use the same paths and independent splash fans.
  const localWater=(p)=>{const c=Math.cos(arm.a),s=Math.sin(arm.a);return {x:p.x*c-p.z*s,y:p.y,z:p.x*s+p.z*c}};
  w.waterProfile=(u,near=false)=>{
    const f=localWater(near?arm.vent:arm.h),g=localWater(near?arm.nearEnd:arm.endpoint),arc=near?.08:.20;
    const tail=smooth((u-.86)/.14),width=(near?.085:.19)+(near?.10:.075)*smooth(u/.40);
    return {x:f.x+(g.x-f.x)*u,y:f.y+(g.y-f.y)*u+arc*u*(1-u),z:f.z+(g.z-f.z)*u,
      width:width*(1-.45*tail),rise:width*(1-.55*tail)};
  };
  // The floor break travels away from the Warden to the actual arena
  // boundary. Keep the original ballistic contact and near wash exactly as
  // before; a separate foamy fan follows the deck, clipped against its rails.
  const [wx0,wx1,wz0,wz1]=lay.combatDeck;
  const edgeAlong=w.washEdge=(a)=>{
    const x=Math.sin(a),z=Math.cos(a),tx=Math.abs(x)<1e-6?Infinity:((x>0?wx1:wx0)-boss.x)/x,tz=Math.abs(z)<1e-6?Infinity:((z>0?wz1:wz0)-boss.z)/z;
    return Math.min(tx,tz)-.045;
  };
  w.backwashProfile=(u,a=arm.a)=>{
    const impact=arm.r-1.38,end=Math.max(impact,edgeAlong(a)),z=impact+(end-impact)*clamp(u);
    const width=.43+1.32*smooth(u)+.12*Math.sin(Math.PI*u),height=.29+.13*(1-u);
    // Clip each side of the sheet against the rectangular combat deck.
    const sn=Math.sin(a),c=Math.cos(a),px=boss.x+z*sn,pz=boss.z+z*c;
    let lo=-width,hi=width;
    const bound=(origin,dir,min,max)=>{if(Math.abs(dir)<1e-6)return;const a=(min-origin)/dir,b=(max-origin)/dir;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))};
    bound(px,c,wx0,wx1);bound(pz,-sn,wz0,wz1);
    return {z,left:Math.min(0,lo),right:Math.max(0,hi),width,height,end};
  };
  // Independent splashing water leaves each contact point, arcs up and
  // falls away. There is no connected surface beam. The near fan washes
  // back toward the guard; the far fan projects a short way past impact.
  w.sprayProfile=(u,near=false,back=false)=>{
    const z0=near?4.48:arm.r-1.38,span=near?(back?1.30:1.55):back?.72:1.60;
    return {x:0,z:z0+(back?-1:1)*span*u,y:.09+(near?.42:.36)*4*u*(1-u),
      width:(near?.29:.31)+.32*u,rise:.17+.11*4*u*(1-u)};
  };
  const waterGap=w.waterGap=(p,x,project=false)=>{
    const lx=x-boss.x,lz=p.z-boss.z,y=p.y-TOP,lo={x:lx,y:y+.25,z:lz},hi={x:lx,y:y+1.1,z:lz};
    const c=Math.cos(arm.a),s=Math.sin(arm.a),at=q=>({...q,x:q.x*c+q.z*s,z:q.z*c-q.x*s});
    // For pass credit only, extend the body vertically through both jets.
    // Keep the very same segment radii, splash paths and clipped sheet.
    if(project){lo.y=-1;hi.y=arm.s.y+1}
    let best=limbGap(lo,hi);
    const test=(profile,n)=>{let prev=at(profile(0));for(let i=1;i<=n;i++){const next=at(profile(i/n)),radius=Math.max(prev.width,prev.rise,next.width,next.rise);best=Math.min(best,gap(lo,hi,prev,next)-radius-SWING.body);prev=next;}};
    test(u=>w.waterProfile(u),6);test(u=>w.waterProfile(u,true),4);
    for(const near of [false,true])for(const back of [false,true])test(u=>w.sprayProfile(u,near,back),3);
    // Match a shallow sheet to its visible horizontal fan, not a sphere
    // with radius equal to fan width: a tall radius would forbid jumping.
    const along=lx*s+lz*c,side=lx*c-lz*s,impact=arm.r-1.38,end=edgeAlong(arm.a);
    if(end>impact&&along>=impact-SWING.body&&along<=end+SWING.body){
      const f=w.backwashProfile(clamp((along-impact)/(end-impact)));
      if(side>=f.left-SWING.body&&side<=f.right+SWING.body&&(project||y+.25<f.height+.12&&y+1.1>0))best=Math.min(best,-.1);
    }
    return best;
  };
  function thump(crash=false){
    const {h}=arm,at=arm.jammed?joint.hook:{x:boss.x+h.x,y:TOP+.2,z:boss.z+h.z};
    w.splash={...at,id:(w.splash?.id??0)+1};
    if(crash)cue('arm_crash','slam');else{rooftop.hit('sweep',.38);sound('slam')}
  }
  let sweepX,sweepZ,repeated=false;
  function faced(x,z){
    if(x<wx0||x>wx1||z<Math.max(wz0,boss.z)||z>wz1||Math.hypot(x-boss.x,z-boss.z)<=SWING.inner)return false;
    return waterGap({z,y:TOP},x,true)<=0;
  }
  function swing(step,x,z){
    sweepX=x;sweepZ=z;
    Object.assign(arm,{step,dir:step===2?-1:1,from:arm.a,swept:false});mode('sweep');note('sweep '+step);
    const time=SWING.time.sweep[step]*(step===2&&last()?(arm.from-LAST.jam)/(arm.from-SWING.west):1);
    cue('sweep_0'+step,'boost',{duration:time});if(step!==3)cue('effort_01');
  }
  // Latch the horizontal impulse on the accepting physics tick. The
  // station faces world +Z. Only its upper works rotate under this vector.
  function recoil(dx,dz){
    const n=Math.hypot(dx,dz);
    boss.recoil=n>1e-6?{x:dx/n,z:dz/n}:{x:0,z:-1};
    return true;
  }
  w.armContact=p=>{
    if(boss.mode!=='dazed'||!p)return false;
    const x=p.x-O,q=SWING.crash;
    return Math.abs(p.y+.55-striker.y)<1.5&&Math.hypot(x-striker.x,p.z-striker.z)<striker.r||
      Math.hypot(x-q.x,p.z-q.z)<1.45&&p.y<TOP+q.y+.9||armGap(p,x)<1;
  };
  function armStruck(p,x,env){
    if((env.attack>.045||env.flight==='dive')&&w.armContact(p))
      return recoil(boss.x+arm.h.x-x,boss.z+arm.h.z-p.z);
    const s=env.shot;if(!s||s===touchedShot||!(s.travel>.01))return false;
    const from={x:s.x-O-boss.x,y:s.y-TOP,z:s.z-boss.z},to={x:from.x+s.dx*s.travel,y:from.y+s.dy*s.travel,z:from.z+s.dz*s.travel};
    if(gap(from,to,arm.e,arm.h)>.6)return false;
    touchedShot=s;return recoil(s.dx,s.dz);
  }
  function roofVent(p,x,dt,env){
    const v=w.vent;
    v.t+=dt;
    if(!v.burst&&v.t>=v.lock){
      const by=v.wave?'wave vent':v.supply?'supply vent':'haul vent';
      v.burst=true;note(by+' burst');caught(v.x,v.z,v.r,'vent',env);
      if(v.wave)cue('water_hit','splash');
      if(Math.hypot(x-v.x,p.z-v.z)<v.r&&p.y<TOP+2.4)hurt(env,v.x,v.z-.01,by);
    }
    if(v.t>=v.lock+.52)w.vent=null;
  }
  const tug=u=>Math.sin(Math.PI*clamp(u/.53))**2;
  function stepArm(p,x,dt,env){
    const t=boss.t,m=boss.mode,T=SWING.time,C=SWING.coil,was=t-dt;arm.hot=false;
    if(w.vent&&(m==='haul'||w.vent.supply))roofVent(p,x,dt,env);
    if(m==='reach'){
      // Up and out to the west, down onto the floor, then a visible pull back against the swing.
      const first=opening(),drop=clamp((t-.55)/.35)**2;arm.k=first?1:smooth(t/.5);arm.palm=0;
      const turn=first?(arm.from-SWING.west)*(1-smooth(t/.79)):0;
      setArm(SWING.west+turn-C*smooth((t-.95)/.4),first?SWING.reach:6+(SWING.reach-6)*smooth((t-.3)/.55),3.6*(1-drop));
      if(was<.9&&t>=.9)thump();
      // He already committed both passes before the miss. Repeat the wind-up
      // and the full powered swing, including its jump and the actual crash.
      if(t>=T.reach){arm.passes=0;repeated=false;swing(arm.retry&&!last()?3:1,x,p.z);arm.retry=false}
    }else if(m==='sweep'){
      // In the finale the return swing keeps its learned speed but seizes part way, across the open floor.
      const n=arm.step,seize=n===2&&last(),end=n===1?SWING.east:seize?LAST.jam:n===2?SWING.west:SWING.slam,before=arm.a;
      const duration=T.sweep[n]*(seize?(arm.from-end)/(arm.from-SWING.west):1),u=t/duration;
      const angle=v=>arm.from+(end-arm.from)*glide(v,.25,n===3||seize?0:.15);
      const pose=v=>setArm(angle(v),n===3?SWING.reach+(SWING.far-SWING.reach)*smooth((v-.45)/.4):SWING.reach,0,
        arm.dir*.04*Math.sin(Math.PI*clamp(v)));
      const qualifying=!boss.hits&&n<3;
      if(qualifying&&!arm.swept){
        // Sample both motions together, roughly one body radius apart.
        // Only the final pose below participates in damage or rendering.
        const dx=x-sweepX,dz=p.z-sweepZ,r=Math.hypot(x-boss.x,p.z-boss.z);
        const steps=Math.ceil((Math.hypot(dx,dz)+r*Math.abs(angle(u)-before))/SWING.body);
        if(was<=1e-9)arm.swept=faced(sweepX,sweepZ);
        for(let i=1;i<steps&&!arm.swept;i++){
          const f=i/steps;
          pose((was+dt*f)/duration);
          arm.swept=faced(sweepX+dx*f,sweepZ+dz*f);
        }
        sweepX=x;sweepZ=p.z;
        pose(u);
        arm.swept ||= faced(x,p.z);
      }else pose(u);
      arm.hot=true;
      for(const e of raiders)if(!e.dead&&!e.entering&&waterGap({y:TOP,z:e.z},e.x-O)<0){note('arm caught raider');env.defeat(e)}
      // Preserve the original tracking for the finale and powered swing.
      if(!qualifying){
        const lx=x-boss.x,lz=p.z-boss.z,b=Math.atan2(lx,lz),far=Math.hypot(lx,lz);
        if((b-before)*(b-arm.a)<=0&&far>SWING.inner&&far<edgeAlong(b)+SWING.body)arm.swept=true;
      }
      if(waterGap(p,x)<0){
        // Thrown the way the arm is travelling.
        if(!qualifying)arm.swept=true;
        const tx=Math.cos(arm.a)*arm.dir,tz=-Math.sin(arm.a)*arm.dir;
        hurt(env,x-tx*1.2,p.z-tz*1.2,'sweep '+n);
      }
      if(u<1)return;
      if(arm.swept&&n<3)arm.passes++;
      arm.from=arm.a;
      if(seize){arm.hot=false;arm.jammed=true;thump(true);rooftop.hit('jam');note('arm seized');mode('jam');return}
      if(n===1&&last()){
        // The reversal kicks water back through one broken window. Its
        // position is fixed, so a player between pipes can hold their ground.
        const distance=q=>Math.hypot(q.x-x,q.z-p.z);
        const q=supplies.reduce((a,b)=>distance(a)<distance(b)?a:b);
        w.vent={x:q.x,y:TOP,z:q.z,r:2.35,fixed:true,t:0,track:0,lock:T.turn,supply:q.id+1};
        note('supply vent locked '+(q.id+1));
      }
      if(n===3){w.crash={id:(w.crash?.id??0)+1};thump(true);rooftop.hit('crash');env.impact();mode('stuck')}
      // One missed pair costs another full reversal cycle (~6.25 s).
      // Then commit to the crash without awarding any missed passes.
      else if(n===2&&(arm.passes===2||repeated)){
        // The same locked vent as the climb. Mark once while the nozzle
        // is raised, leaving the entire third sweep free for a jump.
        w.vent={x,y:TOP,z:p.z,r:2.1,fixed:true,t:0,track:0,lock:1.05};
        note('haul vent locked');mode('haul');
      }
      else{arm.next=n===1?2:1;if(n===2){repeated=true;arm.passes=0;note('out of reach')}mode('turn')}
    }else if(m==='jam'){
      // The stop holds the jacket still. Two failed pulls, then a
      // sustained wrench as the jaws close and the arm comes free.
      const pull=.83*tug(t-1.5)+1.12*tug(t-3.45)+2.4*smooth((t-joint.close+.48)/.86);
      setArm(LAST.jam+DEG*(4*Math.sin(t*33)*Math.exp(-6*t)+3*pull),SWING.reach,pull);
      // Don't enclose a player who was underneath when it came down.
      // The boot becomes solid as soon as they step clear.
      if(!w.jointOpen())jointFoot.broken=true;
      else if(jointFoot.broken)jointFoot.broken=p.y<jointFoot.h&&insideFoot(p.x,p.z);
      if(env.attack>.045&&w.jointContact(p)){sever(env);return}
      if(t>=joint.close+joint.withdraw){arm.jammed=false;note('arm dragged free');mode('recover')}
    }else if(m==='turn'){
      // Follow through past the end, which is also the pull back for the return.
      const f=smooth(t/.6);
      // A fruitless sweep snatches back at the shoulder, then resets at
      // exactly the usual coil point. Only the harmless turn changes.
      const recoil=!last()&&(!arm.swept||arm.step===2)?Math.sin(Math.PI*clamp(t/.88))**2:0;
      setArm(arm.from+arm.dir*C*f,SWING.reach-2.55*recoil,.45*Math.sin(Math.PI*clamp(t/.7))+1.05*recoil);
      arm.palm=Math.PI*(arm.next===2?f:1-f);
      if(t>=T.turn)swing(arm.next,x,p.z);
    }else if(m==='haul'){
      // The big one: heaves the fist overhead, drops it, and strains before letting go.
      const drop=clamp((t-.65)/.3)**2;arm.palm=Math.PI*(1-smooth(t/.6));
      setArm(arm.from-C*smooth(t/.9),SWING.reach,3.3*smooth(t/.5)*(1-drop));
      if(was<.75&&t>=.75)cue('effort_02');
      if(was<.95&&t>=.95)thump();
      if(t>=T.haul){w.vent=null;swing(3,x,p.z)}
    }else if(m==='stuck'){
      const ring=Math.abs(Math.sin(t*13))*Math.exp(-6*t);setArm(SWING.slam-5*DEG*ring,SWING.far,.35*ring);
      if(t>=T.stuck){setArm(SWING.slam,SWING.far,0);sound('pop');mode('dazed')}
    }else if(armStruck(p,x,env)){
      dropRaiders(env);boss.hits++;boss.flash=1;cue('damage_0'+boss.hits,'slam');env.impact();note('arm hit');mode('hit');
    }else if(t>T.dazed){arm.retry=true;note('window missed');mode('recover')}
  }
  // Folding after a hit, a miss, or when the player has left. Never harmful.
  function stowArm(dt){
    if(!arm.k||arm.jammed)return;
    const q=1-Math.exp(-6*dt);arm.hot=false;arm.k=Math.max(0,arm.k-dt/.7);
    setArm(arm.a+(20*DEG-arm.a)*q*.5,arm.r+(5-arm.r)*q,arm.lift+(3-arm.lift)*q);
  }

  // Retaliation. Only the grenade burst hurts, and its ring is on the floor the whole time.
  //   load: he raises the grenade. The ring follows the player, then locks where it is for the rest of the throw.
  //   toss: it drops into the ring, sits hissing for the length of its fuse, then bursts as wide as the ring.
  //   Commit a single receiver on release. Intermission bottles belong to the squad.
  const LOB=w.lob={load:1.1,again:.86,follow:.5,air:1.25,arc:1,fuse:.6,r:.45,blast:1.5,reach:2,tall:1.5,jolt:1.15};
  function dropGrenades(){w.grenades=[];w.mark=null;volley=0;CORE.aimed=F.aimed=false;for(const q of fixtures)q.aimed=false}
  const burstAt=(x,y,z,kind,r)=>{w.bursts.push({id:(w.bursts.at(-1)?.id??0)+1,x,y,z,kind,r});if(w.bursts.length>6)w.bursts.shift()};
  // Just in front of the player, on the Warden's side, so it is never hidden under them. Always on open floor.
  function markAt(x,z){
    const r=rect('top');let lx=x-boss.x,lz=z-boss.z,l=Math.max(.01,Math.hypot(lx,lz)),k=Math.max(S.r+.85,l-.8)/l;
    return {x:clamp(boss.x+lx*k,r[0]+.8,r[1]-.8),z:clamp(boss.z+lz*k,r[2]+.8,r[3]-.8)};
  }
  function load(wait){boss.wait=wait;w.mark={x:0,z:0,set:false,k:0};mode('load');sound('iceTap')}
  function stepLoad(p,x){
    const m=w.mark;boss.windup=clamp(boss.t/boss.wait);m.k=boss.windup;
    if(m.k<LOB.follow||!m.x)Object.assign(m,markAt(x,p.z));else m.set=true;
    if(boss.t<boss.wait)return;
    const from=handAt();
    const receiver=waves.on?null:last()&&F.arm?CORE:w.returnTarget();
    w.grenades.push({id:++thrown,from,land:{x:m.x,z:m.z},...from,t:0,r:LOB.r,spin:0,down:false,panel:null,receiver,squad:waves.on});
    w.mark=null;mode('toss');cue('grenade_toss','boost');
  }
  function sendBack(g,env){
    let q=g.receiver;
    if(g.squad&&waves.on){
      // Lead the closest grounded pursuer by part of one stride. Commit
      // the point on contact, so a later defeat cannot redirect the arc.
      const range=e=>Math.hypot(e.x-O-g.x,e.z-g.z);
      const e=waves.units.filter(e=>!e.dead&&!e.entering).sort((a,b)=>range(a)-range(b))[0];
      const k=e?Math.min(1,1.28/Math.max(.01,range(e))):1;
      q={squad:true,x:g.x+((e?.x??O)-O-g.x)*(1-k)-boss.x,y:.43,z:g.z+((e?.z??0)-g.z)*(1-k)-boss.z};
    }else if(!q||q.dead||q.aimed||waves.on||boss.mode!=='toss'||
      (q===CORE?(!last()||!F.arm||F.quench>=2):q!==w.returnTarget()))return false;
    const from={x:g.x,y:g.y,z:g.z},far=Math.hypot(boss.x+q.x-g.x,boss.z+q.z-g.z);
    // High enough to come down over the splash screen from any distance.
    Object.assign(g,{panel:q,from,t:0,air:.5+.045*far,arc:1.95+.165*far});q.aimed=true;
    if(q.squad){g.air=.29+.025*far;g.arc=.66+.087*far}
    if(!q.squad)spentSpin=env.spinId;
    burstAt(g.x,g.y,g.z,'bat',.9);cue('grenade_reflect','shield');env.impact();note('grenade reflected');
  }
  function fry(q,env){
    if(q.squad){
      const x=boss.x+q.x,z=boss.z+q.z;
      burstAt(x,TOP+.2,z,'floor',2.25);cue('grenade_burst','splash');caught(x,z,2.55,'return',env);
      return;
    }
    q.aimed=false;
    if(q===CORE){
      if(last()&&F.arm&&!waves.on&&boss.mode==='toss'){
        burstAt(boss.x+q.x,TOP+q.y,boss.z+q.z,'panel',1.3);quench(env);
      }
      return;
    }
    const reply=q===w.returnTarget()&&boss.mode==='toss';
    // The east throw can land while the west gauge is still staggering him.
    const side=flankLive()&&(boss.mode==='flank'&&(q===port.panel||q===swivel.panel)||
      boss.mode==='jolt'&&swivel.panel.dead&&q===port.panel);
    if(q.dead||!(reply||side))return;
    if(q.shoulder)rooftop.hit('relief',.72);
    else{rooftop.hit('panel'+q.id);burstAt(boss.x+q.x,TOP+q.y,boss.z+q.z,'panel',1.3)}
    cue('panel_fry','splash');note(q.shoulder?'shoulder '+q.id+' blown':'panel '+(q.id+1)+' fried');
    Object.assign(q,{dead:true,t:0});boss.side=Math.sign(q.x);boss.flash=.9;volley=0;w.mark=null;
    if(q.shoulder)env.impact();
    if(released())dropRaiders(env);
    // A thrown round can arrive during the independent wheel return.
    // Finish both physical impacts before the stagger in that case.
    if(!flank.redirect)mode('jolt');
  }
  // The centre short wakes two guns. One targeting line at a time, alternating
  // sides even if the player camps at the pedestal or behind the east pipe.
  const guns=[-1,1].map(side=>{
    const x=boss.x+side*7.45,z=boss.z-.52,panel=panels[side+1];
    const c={id:side<0?'west':'east',side,roof:true,kind:'single',x,z,y:TOP+1.32,face:0,panel,
      get pressure(){return panels[1].dead?smooth((panels[1].t-.1)/.84)*(this.off?1-smooth((this.offT-.05)/.73):1):0},
      act:{x,y:TOP+1.03,z:z+.79,kind:'port',far:17.8,cone:.77},
      gauge:{x:boss.x+side*4.22,y:TOP+5.45,z:boss.z-.46}};
    if(side<0)c.wheel={x,y:TOP+.36,z:-166.3,r:1.75};
    else{
      c.bait={x,y:TOP,z:-159.55};
      c.bay={x,y:TOP,z:-162.8,c,half:1.05,need:1,toward:1};
    }
    return c;
  });
  // The cast clears the plinth. Keep the same footprint for walking and pursuit.
  const gunClearance=[];
  for(const {x,z,side} of guns){
    for(const [a,h,r] of [[x,z+.08,.89],[x+side*2.05,z-.44,.68]]){
      d.platforms.unshift(solid(a,h,r*2,r*2,TOP,2.9,{kind:'wardenRail',camera:false}));
      gunClearance.push([a,h,r+.53]);
    }
  }
  const [swivel,port]=guns;
  const flank=w.flank={guns,gun:null,redirect:null,next:null,rest:0,fire:.38,lock:.8,tell:1.18,turn:.83,flush:.27};
  function restGun(){
    const c=flank.gun;
    if(c){
      Object.assign(c,{mode:'rest',t:0,aim:null,warn:0});
      if(c.bay)c.bay.aimed=false;
    }
    flank.gun=null;flank.rest=.48;
  }
  function cancelGun(){
    restGun();flank.next=flank.redirect=null;
    for(const c of guns)Object.assign(c,{mode:'rest',t:0,yaw:0,pitch:0,aim:null,warn:0});
  }
  function resetGuns(full){
    cancelGun();
    for(const c of guns){
      c.off=c.act.done=c.panel.dead;c.offT=c.off?2:0;
      if(c.bay){
        if(full)Object.assign(c.bay,{broken:false,hits:0});
        Object.assign(c.bay,{t:2,shake:0,aimed:false});c.refill=.25;
      }
    }
  }
  function dispense(c){
    // The arc runs inboard to clear the firing line. Use the terrace
    // kit for the carry, aiming dots, throw arc, fuse and refill.
    const b=c.bay;
    kit.loose.push({id:++kit.serial,c,t:0,from:{x:b.x+(b.t?b.half-.08:0),y:TOP+.28,z:b.z},
      x:b.x-3.8*c.side,y:TOP,z:b.z-1.05});
    c.refill=1.15;sound('boost');note('ammo '+c.id);
  }
  w.atSwivel=p=>{
    const q=swivel.wheel;
    return flankLive()&&boss.mode==='flank'&&!swivel.off&&!flank.redirect&&!!p&&
      Math.abs(p.y+.55-q.y)<1.42&&Math.hypot(p.x-O-q.x,p.z-q.z)<q.r;
  };
  function turnGun(p,dt,env){
    const c=swivel,to=c.gauge;
    if(!flank.redirect){
      if(!(env.attack>.045&&w.atSwivel(p)))return;
      spentSpin=env.spinId;
      // The rack is under pressure even between shots. Catch a live stream
      // at its last aim, or open straight onto the wheel from rest.
      const from=c.aim??c.wheel;
      if(flank.gun===c)restGun();
      flank.redirect={from,t:0};c.mode='sweep';c.warn=1;
      cue('cannon_jet','jet');note('west wheel spun');
    }
    const q=flank.redirect,a=q.from;
    q.t+=dt;
    const k=smooth((q.t-.12)/(flank.turn-.12));
    aimAt(c,a.x+(to.x-a.x)*k,a.y+(to.y-a.y)*k,a.z+(to.z-a.z)*k);
    if(q.t<flank.turn+flank.flush)return;
    burstAt(to.x,to.y,to.z,'panel',1.1);env.impact();note('west gauge flooded');
    flank.redirect=null;restGun();c.mode='off';c.aim=null;c.off=c.act.done=true;c.offT=0;
    fry(c.panel,env);
  }
  function stepFlank(p,x,dt,env){
    if(port.bay.broken&&!port.off){
      port.bay.t+=dt;
      if(!kit.held&&!kit.cast&&!kit.loose.length&&(port.refill-=dt)<=0)dispense(port);
    }
    turnGun(p,dt,env);
    if(boss.mode!=='flank')return;
    if(!flank.gun){
      if(flank.redirect||(flank.rest-=dt)>0)return;
      const c=flank.next&&!flank.next.off?flank.next:
        guns.filter(q=>!q.off).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];
      if(!c){mode('jolt');return}
      flank.gun=c;flank.next=c===swivel?port:swivel;c.mode='tell';c.t=0;sound('iceTap');
    }
    const c=flank.gun,b=c.bay;
    c.t+=dt;
    if(c.mode==='tell'){
      c.warn=clamp(c.t/flank.tell);
      // Use the projected centreline anywhere behind the glass.
      if(b){
        const dz=p.z-c.z,k=(b.z-c.z)/Math.max(.01,dz);
        b.aimed=!b.broken&&dz>0&&k<=1&&Math.abs(x-c.x)*k<b.half+.29;
      }
      aimAt(c,b?.aimed?b.x:x,TOP+(b?.aimed?.28:.12),b?.aimed?b.z:p.z);
      if(c.t>=flank.tell){
        c.mode='lock';c.t=0;cue('column','jet');note('gun lock '+c.id+(b?.aimed?' glass':' floor'));
      }
      return;
    }
    if(c.mode==='lock'&&c.t>=flank.lock){
      c.mode='fire';c.t=0;cue('cannon_jet','jet');return;
    }
    if(c.mode!=='fire'||c.t<flank.fire)return;
    const q=c.aim;
    burstAt(q.x,q.y,q.z,'floor',1.48);caught(q.x,q.z,1.75,'cannon',env);
    if(b?.aimed){
      b.broken=true;b.hits=1;b.t=0;env.impact();cue('supply_break','slam');
      note('gun broke '+c.id);dispense(c);
    }else{
      if(Math.hypot(x-q.x,p.z-q.z)<1.48&&p.y<TOP+1.18)hurt(env,q.x,q.z-.2,'gun '+c.id);
      cue('water_hit','splash');
    }
    restGun();
  }
  function stepGrenades(p,x,dt,env){
    for(const g of w.grenades){
      if(g.gone)continue;
      g.t+=dt;
      const air=g.panel?g.air:LOB.air,u=Math.min(1,g.t/air),q=g.panel;
      const to=q?{x:boss.x+q.x,y:TOP+q.y,z:boss.z+q.z}:{x:g.land.x,y:TOP+g.r,z:g.land.z};
      g.x=g.from.x+(to.x-g.from.x)*u;g.z=g.from.z+(to.z-g.from.z)*u;
      g.y=g.from.y+(to.y-g.from.y)*u+4*(q?g.arc:LOB.arc)*u*(1-u);
      if(u<1||q)g.spin+=dt*(q?16:7);
      if(q){if(u>=1){g.gone=true;fry(q,env)}continue}
      if(u>=1&&!g.down){g.down=true;cue('grenade_land','iceTap')}
      const far=Math.hypot(x-g.x,p.z-g.z);
      if(g.t<LOB.air+LOB.fuse){
        if(env.attack>.045&&far<LOB.reach&&Math.abs(p.y+.55-g.y)<LOB.tall)sendBack(g,env);
        continue;
      }
      g.gone=true;burstAt(g.x,TOP+.2,g.z,'floor',LOB.blast);cue('grenade_burst','splash');caught(g.x,g.z,LOB.blast+.3,'grenade',env);
      if(far<LOB.blast&&p.y>TOP-1&&p.y<TOP+1.3)hurt(env,g.x,g.z,'grenade');
    }
    w.grenades=w.grenades.filter(g=>!g.gone);
  }

  // Finale. Seconds and metres; every attack keeps its learned warning, ring, reach and speed.
  // The return sweep catches on the rail. Its lower coupling kicks
  // out over the apron. After sever, resume the two rain/lob volleys.
  const LAST=w.last={overload:2.2,jam:-31*DEG,sever:1.7,lobAt:1.1,quench:1.35,spent:1.8,volleys:[['rain','lob'],['rain','rain','lob']]};
  const atJam=(r,y)=>({x:boss.x+r*Math.sin(LAST.jam),y:TOP+y,z:boss.z+r*Math.cos(LAST.jam)});
  const joint=w.coupling={...atJam(S.r+1.5,1),hook:atJam(S.r-.08,2.08),
    r:striker.r,open:.42,close:5.62,withdraw:.48};
  const insideFoot=(X,z)=>Math.hypot(X-O-joint.x,z-joint.z)<.84;
  const jointFoot=solid(joint.x,joint.z,1.68,1.68,TOP,1.94,{kind:'wardenRail',camera:false,
    footprintBox:true,broken:true,contains:insideFoot});
  d.platforms.unshift(jointFoot);
  w.jointOpen=()=>boss.mode==='jam'&&boss.t>=joint.open&&boss.t<joint.close;
  // Same spin reach as the first ram, measured at the exposed
  // spindle only. A spin crossing the gap counts until its active end.
  w.jointContact=p=>w.jointOpen()&&!!p&&Math.abs(p.y+.55-joint.y)<1.5&&Math.hypot(p.x-O-joint.x,p.z-joint.z)<joint.r;
  function follow(first){volley=0;if(queue.shift()==='rain')charge(first?RAIN.charge:RAIN.again);else load(LOB.load-.1)}
  function sever(env){
    arm.jammed=false;F.arm=true;F.t=0;boss.side=1;boss.flash=1;
    note('arm sheared');rooftop.hit('sever');cue('arm_crash','slam');env.impact();
    mode('sever');
  }
  function quench(env){
    if(!last()||F.quench>=2||boss.mode==='exposed')return;
    F.quench++;F.t=0;queue=[];w.mark=w.target=null;boss.side=0;boss.flash=1;note('core quenched '+F.quench);rooftop.hit('quench'+F.quench);cue('panel_fry','overload');env.impact();
    for(const g of w.grenades)if(!g.panel&&!g.gone){g.gone=true;burstAt(g.x,g.y,g.z,'fizz',.6)}
    mode('quench');
  }
  // Falling strikes. Only the landing ever hurts, and its ring is on the floor the whole time.
  //   charge: water climbs his pipes into the raised hand. The ring follows the player, then locks for good.
  //   surge: the shot punches through the rafters, hangs over the ring, then drops.
  //   A window breaks when the ring covers its glass by at least blast - touch. choke: he loses that supply.
  //   dry: every supply is gone and the last slump was missed. He tries to charge, gets nothing and slumps again.
  const RAIN=w.rain={charge:1.35,again:1,follow:.5,rise:.8,hang:.35,fall:.35,high:roof.ridge-TOP+2.5,blast:1.7,tall:2.6,touch:1.4,volleys:[1,2,2],gap:.55,choke:1.3,dry:1.5,tail:.45};
  RAIN.lands=RAIN.rise+RAIN.hang+RAIN.fall;
  function dropRain(){w.strikes=[];w.target=null;volley=0;for(const q of supplies)q.aimed=false}
  const glassGap=w.glassGap=(q,x,z)=>{
    const dx=x-q.x,dz=z-q.z,s=Math.sin(q.a),c=Math.cos(q.a);
    return Math.hypot(Math.max(0,Math.abs(dx*s+dz*c)-q.l/2),Math.max(0,Math.abs(dx*c-dz*s)-q.w/2));
  };
  // Right under the player, but always on open floor in front of the screen.
  function under(x,z){
    const r=rect('top'),lx=x-boss.x,lz=z-boss.z,l=Math.max(.01,Math.hypot(lx,lz)),k=Math.max(S.r+.9,l)/l;
    return {x:clamp(boss.x+lx*k,r[0]+.8,r[1]-.8),z:clamp(boss.z+lz*k,r[2]+.8,r[3]-.8)};
  }
  function charge(wait){boss.wait=wait;w.target={x:0,z:0,set:false,k:0};mode('charge');sound('iceTap')}
  function roofCrossings(from,land){
    // Intersect the exact ascending visual parabola/arc with the sloped
    // roof; the descent crosses at the real vertical target, never the
    // former floor-only apex. All existing time windows remain identical.
    const at=u=>({x:from.x+(land.x-from.x)*u,z:from.z+(land.z-from.z)*u,y:from.y+(TOP+RAIN.high-from.y)*Math.sin(u*Math.PI/2)});
    let lo=0,hi=1;
    for(let i=0;i<24;i++){const mid=(lo+hi)/2,p=at(mid);if(p.y<roofHeight(p.z))lo=mid;else hi=mid}
    const u=(lo+hi)/2,p=at(u),up=underRoof(p.x,p.z)?{...p,t:u*RAIN.rise}:null;
    const y=roofHeight(land.z),down=underRoof(land.x,land.z)?{x:land.x,y,z:land.z,t:RAIN.rise+RAIN.hang+RAIN.fall*Math.sqrt(clamp((TOP+RAIN.high-y)/RAIN.high))}:null;
    return {up,down};
  }
  function stepCharge(p,x){
    const m=w.target;boss.windup=m.k=clamp(boss.t/boss.wait);
    if(m.k<RAIN.follow||!m.x)Object.assign(m,under(x,p.z));else m.set=true;
    if(boss.t<boss.wait)return;
    const from=handAt();
    const land={x:m.x,z:m.z};
    const feed=w.drawing();
    w.strikes.push({id:++thrown,from,land,...from,t:0,feed,landed:false,roof:roofCrossings(from,land),roofUp:false,roofDown:false});
    // Don't paint a second aim that will be cancelled mid-tell by a
    // guaranteed glass break. A miss still gets the full follow-up.
    w.target=null;volley--;
    if(feed&&supplies.some(q=>!q.dead&&glassGap(q,land.x,land.z)<RAIN.touch))volley=0;
    mode('surge');cue('column','jet');
  }
  function shatter(q,env){
    w.emptyVolleys=0;rooftop.hit('supply'+q.id);
    const reply=boss.hits===1?panels[1]:reliefs.find(r=>!r.dead);
    Object.assign(q,{dead:true,t:0,aimed:false,reply});note('supply '+(q.id+1)+' broken');
    boss.side=Math.sign(Math.round(q.x-boss.x));boss.flash=.9;volley=0;w.target=null;cue('supply_break','slam');env.impact();
    // The last pane still owes a return. Let the splash finish under
    // the recoil, without granting a free opening on glass contact.
    if(supplies.every(q=>q.dead))dropRaiders(env);
    mode('choke');
  }
  function stepRain(p,x,dt,env){
    for(const s of w.strikes){
      if(s.gone)continue;
      s.t+=dt;const u=clamp(s.t/RAIN.rise),v=clamp((s.t-RAIN.rise-RAIN.hang)/RAIN.fall);
      s.x=s.from.x+(s.land.x-s.from.x)*u;s.z=s.from.z+(s.land.z-s.from.z)*u;
      s.y=s.from.y+(TOP+RAIN.high-s.from.y)*Math.sin(u*Math.PI/2)-RAIN.high*v*v;
      if(s.roof?.up&&!s.roofUp&&s.t>=s.roof.up.t){s.roofUp=true;roofPunch(s.roof.up,'up',env)}
      if(s.roof?.down&&!s.roofDown&&s.t>=s.roof.down.t){s.roofDown=true;roofPunch(s.roof.down,'down',env)}
      if(!s.landed&&s.t>=RAIN.lands){
        s.landed=true;burstAt(s.land.x,TOP+.2,s.land.z,'rain',RAIN.blast);caught(s.land.x,s.land.z,RAIN.blast+.3,'water',env);
        if(Math.hypot(x-s.land.x,p.z-s.land.z)<RAIN.blast&&p.y>TOP-1&&p.y<TOP+RAIN.tall)hurt(env,s.land.x,s.land.z-.01,'falling water');
        const q=s.feed&&w.drawing()&&supplies.find(q=>!q.dead&&glassGap(q,s.land.x,s.land.z)<RAIN.touch);
        if(q)shatter(q,env);else cue('downpour','splash');
      }
      if(s.t>RAIN.lands+RAIN.tail)s.gone=true;
    }
    w.strikes=w.strikes.filter(s=>!s.gone);
    const due=w.strikes.filter(s=>s.feed&&!s.landed).map(s=>s.land);
    if(w.target?.set&&w.drawing())due.push(w.target);
    for(const q of supplies)q.aimed=!q.dead&&due.some(m=>glassGap(q,m.x,m.z)<RAIN.touch);
  }

  // All durable progress is in the damaged machinery. Use the same
  // decision after a miss, a retry, and a live impact.
  function released(){
    switch(PHASES[boss.hits]){
      case 'bypass':return panels.every(q=>q.dead)&&supplies.some(q=>q.dead);
      case 'pressure':return supplies.every(q=>q.dead)&&reliefs.every(q=>q.dead);
      case 'finale':return F.arm&&F.quench===2;
      default:return false;
    }
  }
  function resumePressure(){
    if(pending()){load(boss.hits===1?LOB.load:LOB.again);return}
    if(released()){
      if(boss.hits===2){mode('dry');sound('iceTap')}
      else mode('exposed');
      return;
    }
    if(flankLive()){mode('flank');return}
    volley=RAIN.volleys[supplies.filter(q=>q.dead).length];
    charge(RAIN.charge);
  }
  // Share the opening with the guard lamps, including the initial brace.
  w.open=()=>boss.mode==='exposed'&&boss.t>.25&&released();
  function struck(p,x,env){
    const c=boss.core;
    // Anywhere along the front of the screen.
    const spin=env.attack>.045&&(env.spinId==null||env.spinId!==spentSpin);
    if(Math.hypot(x-boss.x,p.z-boss.z)<boss.reach&&p.y>TOP-.3&&p.y<TOP+4&&(spin||env.flight==='dive'))return recoil(c.x-x,c.z-p.z);
    const s=env.shot;
    if(!s||s===touchedShot||!Number.isFinite(s.travel)||s.travel<=0)return false;
    const along=clamp((O+c.x-s.x)*s.dx+(c.y-s.y)*s.dy+(c.z-s.z)*s.dz,0,s.travel);
    if(Math.hypot(s.x+s.dx*along-O-c.x,s.y+s.dy*along-c.y,s.z+s.dz*along-c.z)>1.7)return false;
    touchedShot=s;return recoil(s.dx,s.dz);
  }
  // Along the back rail the radial follow can sit behind a carriage.
  // Keep the automatic eye on the apron side of that bank. The manual
  // orbit, the pedestal clearance test and the gun cutaway stay live.
  function bankLook(yaw,dx,dz){
    const side=Math.sign(dx),near=smooth((6-dz)/3)*smooth((Math.abs(dx)-2.8)/1.6);
    return yaw-side*near*Math.max(0,side*yaw-1.18);
  }
  function stepBoss(p,x,dt,env){
    boss.t+=dt;boss.flash=Math.max(0,boss.flash-dt*1.8);
    const face=Math.atan2(x-boss.x,p.z-boss.z),m=boss.mode;
    if(!armModes.has(m)&&!(m==='rest'&&opening()))stowArm(dt);
    if(m!=='exposed'&&m!=='hit'&&m!=='dazed'&&m!=='stuck')boss.yaw+=wrap(face-boss.yaw)*(1-Math.exp(-4*dt));
    boss.lean+=(clamp((TOP-p.y)/16)-boss.lean)*(1-Math.exp(-3*dt));
    const lead=bearing(p,x,env);
    if(lead!==null)env.look(lead,dt);
    const ready=cannons.every(c=>c.gate.broken),onTop=rooftop.arrived&&inside(rect('top'),x,p.z,.3)&&p.y>TOP-.4;
    // A soft lean of the camera toward him. Any look input from the player overrides it.
    // Once the arm is down for good, toward its middle instead.
    const down=m==='dazed'||m==='stuck',port=kit.held?.c;
    const lookX=port?.roof?port.x:boss.x+(down?arm.h.x*.55:0),lookZ=port?.roof?port.z:boss.z+(down?arm.h.z*.55:0);
    if(onTop&&ready&&m!=='idle'&&!waves.on&&Math.hypot(x-lookX,p.z-lookZ)>1.5){
      const yaw=Math.atan2(x-lookX,p.z-lookZ);
      env.look(port?.roof||down?yaw:bankLook(yaw,x-boss.x,p.z-boss.z),dt);
    }
    // The grounded shutter trigger owns the handoff, even mid-draw.
    // Released buoys finish rolling down the flight as usual.
    if(m==='windup'&&!onTop){stepWindup();return}
    if(onTop&&ready){
      if(m==='idle'||m==='throw'||m==='windup'){w.lanes=null;w.fighting=true;mode('rest');return}
      if(waves.on){stepWave(p,x,dt,env);return}
      stepRaid(p,x,dt);
      if(armModes.has(m)){stepArm(p,x,dt,env);return}
      if(m==='flank'){stepFlank(p,x,dt,env);return}
      if(m==='recover'){if(boss.t>SWING.time.recover)mode('rest');return}
      if(m==='rest'&&opening()){
        // Raise the nozzle towards the moving player as the shutters
        // descend, then peel away to the west. A retry is already sealed.
        const draw=rooftop.start===-Infinity?1.45:2;
        arm.k=smooth(boss.t/.72);
        arm.from=clamp(boss.yaw,SWING.west,SWING.east);
        setArm(arm.from,SWING.reach,1.2+2.4*smooth((boss.t-.6)/(draw-.6)));
        if(boss.t<draw)return;
      }
      if(m==='rest'&&boss.t>(boss.hits?.7:1)){
        if(boss.hits>waves.done&&WAVE.list[waves.done]){callWave();return}
        if(last()){
          if(!F.on){F.on=true;F.t=0;note('core overload');cue('overload','overload');mode('overload')}
          else if(!F.arm){mode('reach');sound('iceTap')}
          else if(F.quench>=2)mode('spent');
          else{queue=[...LAST.volleys[F.quench]];follow(true)}
          return;
        }
        if(PHASES[boss.hits]==='sweeps'){mode('reach');sound('iceTap');return}
        resumePressure();return;
      }
      if(m==='charge'){stepCharge(p,x);return}
      if(m==='overload'){if(boss.t>=LAST.overload)mode('rest');return}
      if(m==='sever'){if(boss.t>=LAST.sever)mode('rest');return}
      if(m==='quench'){if(boss.t>=LAST.quench)mode(F.quench>=2?'spent':'rest');return}
      if(m==='spent'){if(boss.t>=LAST.spent){dropGrenades();dropRain();sound('pop');mode('exposed')}return}
      if(m==='surge'&&last()){
        if(queue.length&&boss.t>(queue[0]==='rain'?RAIN.gap:LAST.lobAt))follow(false);
        return;
      }
      if(m==='surge'){
        if(volley>0){if(boss.t>RAIN.gap)charge(RAIN.again)}
        else if(boss.t>RAIN.gap&&!w.strikes.length){w.emptyVolleys++;mode('rest')}
        return;
      }
      if(m==='choke'&&boss.t>=RAIN.choke){dropRain();resumePressure();return}
      if(m==='dry'&&boss.t>=RAIN.dry){sound('pop');mode('exposed');return}
      if(m==='load'){stepLoad(p,x);return}
      if(m==='toss'){if(!w.grenades.length)mode('rest');return}
      if(m==='jolt'){
        if(boss.t<LOB.jolt)return;
        if(!released()){resumePressure();return}
        dropGrenades();sound('pop');mode('exposed');return;
      }
      if(m==='exposed'){
        if(w.open()&&struck(p,x,env)){
          dropRaiders(env);boss.hits++;boss.flash=1;cue('damage_0'+boss.hits,'slam');env.impact();
          if(boss.hits<boss.total){mode('hit');return}
          w.cleared=true;w.devFinalBlowHold=false;w.clearT=0;w.buoys=[];w.strikes=[];w.target=null;mode('defeated');rooftop.hit('final');beginCinema(p);
          if(!d.parkSave.testing)d.parkSave.save();
        }else if(boss.t>6.5&&!w.devFinalBlowHold){if(last()){F.quench=1;F.t=0;note('core relit')}mode('rest')} // long enough to cross the whole floor
        return;
      }
      if(m==='hit'&&boss.t>(boss.hits===1?1.5:.9))mode('rest');
      return;
    }
    if(w.fighting){w.fighting=false;cancelGun();coolDeck();dropGrenades();dropRain();recall();queue=[];arm.jammed=false;mode('idle');return}
    // Down the stairs: once that flight is open, while someone is on it or anywhere on the landing below,
    // so the pattern is already running when they reach the first step.
    const on=(f,k)=>inside(rect(k),x,p.z)&&Math.abs(p.y-f.foot)<2.5||x>f.x-O-f.w/2-.9&&x<f.x-O+f.w/2+.9&&p.z<f.z0+2.4&&p.z>f.z1+1.3&&p.y>f.foot-.4&&p.y<f.h+2.5;
    const f=cannons[0].open&&!cannons[1].off&&on(F2,'t1')?F2:river.gate.broken&&!cannons[2].off&&on(F3,'t2')?F3:swivelDeck.open&&on(F4,'t3')?F4:null;
    if(!f){throwIn=Math.min(throwIn,.3);if(m!=='idle')mode('idle');return}
    const away=Math.hypot(x+O-f.x,p.z-f.z0);
    if(f===F2?away>10.5:laneTurn===0&&away>6.1)return;
    if((throwIn-=dt)>0)return;
    laneTurn++;
    // He throws at the side the player is on when he raises his hand, and the marks lock there. Holding one line up
    // the whole flight no longer works, and neither does learning a fixed left, right, left.
    const side=x+O>=f.x?1:-1;
    if(f===F2){
      throwIn=2.65;windUp([stairLane(f,clamp((x+O-f.x)/(f.w/2-1.15),-1,1),5.8)],.84);
    }else{
      // Leave the far side open. Offset the inner threat down the stair so
      // it meets a runner first. Every third volley takes both rails and leaves the middle.
      const last=f===F4;
      const lanes=(laneTurn%3===0?[1,-1]:last?[1,.3,-.36]:[1,.04]).map((k,i)=>{
        const l=stairLane(f,k*side,last?6.9:6.2);
        l.air=last?.89:1.08;
        l.land.z+=i*1.32;l.length-=i*1.32;l.land.y=l.floor(l.land.z);
        return l;
      });
      throwIn=last?1.08:1.42;windUp(lanes,last?.71:.8);
    }
  }

  // Headings, radians: 0 looks north, negative turns east. Across a terrace the view runs along it with the uphill cliff
  // on one side. Near the outgoing stair, and on it, it swings back until the Warden stands over the way up.
  // It only pulls while the player is going roughly that way, so walking back or looking around is never fought.
  const easeBearing=(h,goal,limit)=>h+clamp(wrap(goal-h),-limit,limit);
  function bearing(p,x,env){
    const z=p.z,[a,b,c]=cannons,at=(q,y)=>inside(rect(q),x,z,.3)&&p.y>y-.6&&p.y<y+6;
    const climbing=f=>Math.abs(x+O-f.x)<f.w/2+.3&&z<f.z0+.6&&z>f.z1-.6&&p.y>f.foot+.3&&p.y<f.h+2;
    let yaw=null,limit=0;
    if(climbing(F2))yaw=.34;
    else if(climbing(F3))yaw=-.08;
    else if(climbing(F4))yaw=c.open?.24*smooth((F4.z0-z)/F4.d):.26;
    // Face the moving carriage and wall. Keep the bearing stable while
    // aiming a throw, and turn towards the stair only once it is powered.
    else if(at('t1',T1)){
      if(kit.held)return null;
      if(!a.off)return -.32+.50*clamp((x+27)/38);
      yaw=x>8?a.open?.3:-.1:-1.05;
    }else if(env.airborne&&(at('t2',T2)||at('t3',T3))){
      // The race and the galleries steer from the live orbit. In particular
      // the return view starts in the gap between the two highest blocks.
      env.holdLaunchBearing();
      return null;
    }else if(at('t2',T2)){
      if(env.flight!=='ordinary')return null;
      const h=env.heading,eastward=Math.sin(h)<-.35,entry=x>C.x1&&z>-116.5;
      if(entry||(x>=C.x0&&x<C.x1+2.3)){
        // Follow the end of the race already in view. Braking on the
        // pier, strafing and the return current must never pick a new end.
        const across=1.55+clamp((-122.5-z)*.04,-.24,.24);
        const goal=eastward?-across:entry?.83:across;
        // Bound the pull through env.look's 1.7/s ease, especially on touchdown.
        return easeBearing(h,goal,.32);
      }
      // Don't let a braking step on either bank reengage the westward lead.
      if(eastward&&x>=-27)return null;
      yaw=x<-27?b.open?0:.55:x<C.x0?.97:1.23;
      if(x>C.x1)limit=.32;
    }else if(at('t3',T3)){
      if(w.arrivalBuoy(p))return -.7;
      // A real press (including a spin) can happen at rest. Look
      // along the centre of the flight during deployment, through the
      // same capped, manually interruptible ease as the terrace.
      if(c.open&&c.openT<1.45&&Math.hypot(p.x-F4.x,z-F4.z0)<8)
        return easeBearing(env.heading,Math.atan2(p.x-F4.x,z-F4.z1),.55);
      // Let the view come around on the east landing at up to ~50°/s,
      // even if the new heading is nearly opposite the launch direction.
      if(x>-7)limit=.52;
      if(!c.off){
        if(x<-26)return -1.07-.65*clamp((-139-z)/7);
        if(x>5.45&&z<=-142)return easeBearing(env.heading,1.36+.39*clamp((-142-z)/6),limit);
        if(x>-7&&z>-142)return easeBearing(env.heading,-1.18+.96*smooth((x-3.8)/5.6),limit);
        yaw=p.vx<0?1.2:-1.18;
      }else yaw=x>-11?1.39:x<-22?-1.18:.1;
    }
    if(yaw===null||env.flight==='jet')return yaw;
    const v=Math.hypot(p.vx,p.vz);
    // Test travel against the route first, then ease at the same rate on
    // both sides of the east bank seam and on landing beside the swivel.
    if(v>1&&-(p.vx*Math.sin(yaw)+p.vz*Math.cos(yaw))>.15*v)
      return limit?easeBearing(env.heading,yaw,limit):yaw;
    return null;
  }
  const tower=[...lay.tiers],shoulders=lay.rocks.filter(q=>q.shelf).map(q=>q.r);
  // One fixed 1/120 step before horizontal collision. True means the player was moved outright.
  w.step=(p,dt,env)=>{
    if(!d.active||!enabled())return false;
    const shove=w.sluiceShove;
    if(shove){
      shove.left-=dt;
      if(shove.left<=0||p.y<=T2-.55||env.flight==='float'||env.flight==='submerged')w.sluiceShove=null;
    }
    calmWheel(p);
    w.clock+=dt;hurtBy=Math.max(0,hurtBy-dt);F.t+=dt;F.aimed=w.grenades.some(g=>g.panel===CORE);
    for(const q of fixtures)q.t+=dt;
    for(const g of guns)if(g.off)g.offT+=dt;
    for(const j of joints)if(j.dead)j.t+=dt;
    const x=p.x-O;
    if(rooftop.step(p,env))return true;
    // Beyond the tower's own footprint, including the flume's final launch, nothing here owns the player.
    // A high jump onto the bank cannot energise the physical breaker.
    // Recover only an illegal ascent to this bank, without firing a homing shot.
    if(!single.gate.broken&&w.reached<2&&inside(rect('t2'),x,p.z,.2)&&single.stop(x,p.y,p.z)){
      env.recover(()=>w.place(p));return true;
    }
    // Charged jumps can clear a retaining wall. Require an actual dock,
    // including the breaker and the last tick of the hinge, on both rises.
    for(const c of [river,swivelDeck]){
      if(!c.gate.broken&&p.z<=c.flight.z1&&p.y>=c.flight.h-.08&&
         inside(rect(c===river?'t3':'top'),x,p.z,.19)){
        note('closed flight '+(c.id+1));env.recover(()=>w.place(p));return true;
      }
    }
    const home=lay.within(x,p.z);
    // He stands on the skyline from the ridge onward.
    w.sight=home&&p.y>RIDGE-4||w.cleared;
    if(!home&&(support===null||!lay.near(x,p.z)))support=null;
    else if(!env.airborne){
      const b=tower.find(b=>d.aboard(p,b));
      support=b?p.y:null;
      if(b){
        const k=['t1','t2','t3','top'].findIndex((k,i)=>Math.abs(p.y-lay.H[i+1])<.1&&inside(rect(k),x,p.z,.05));
        if(!w.cleared&&k>=0&&(k!==3||rooftop.arrived)&&cannons.slice(0,k).every(c=>c.gate.broken)){
          if(k+1>w.reached||!checkpoint){
            w.reached=Math.max(w.reached,k+1);checkpoint=true;note('checkpoint '+w.reached);
            if(!d.parkSave.testing)d.parkSave.save();
          }
        }
      }
    }else if(support!==null&&p.y<support-4.5&&!(p.y>=C.bed-.3&&C.pool.contains(p.x,p.z))){
      // A deliberate drop back from the gantry can enter the same swim volume.
      // Off the tower: straight back to the last landing, with no heart taken.
      // On a live terrace use its last landing, keeping earned progress.
      const c=cannons.find(c=>Math.abs(c.y-support)<.1);note('recovered fall');support=null;
      if(!c||c.off||c===single)env.recover(()=>w.place(p));
      else{
        const q=spot(c);withdraw();coolDeck();w.shots=[];
        env.recover(()=>Object.assign(p,{x:O+q.x,y:q.y,z:q.z,vx:0,vy:0,vz:0,face:Math.PI}));
      }
      return true;
    }
    // The planted shoulders beside the terraces lead nowhere. Same return, no heart taken.
    if(home&&shoulders.some(([x0,x1,z0,z1,h])=>x>x0&&x<x1&&p.z>z0&&p.z<z1&&p.y<h+.4&&p.y>h-3)){
      note('recovered from a shoulder');support=null;env.recover(()=>w.place(p));return true;
    }
    // Record only stable dry land for a later death retry. Entering the
    // race never moves the player, costs a heart or invokes recovery.
    if(!env.airborne&&p.y===T2){
      if(d.aboard(p,pier))w.dry={x:-7.2,y:T2,z:-122.5};
      else if(d.aboard(p,east))w.dry={...starts[2]};
      else if(d.aboard(p,west))w.dry={x:-28.25,y:T2,z:-116.7};
    }
    if(w.cleared){
      // The dry route back to the open slide still uses both moving decks.
      if(home&&p.y>=RIDGE-.6)stepRafts(p,env);
      w.clearT+=dt;boss.t+=dt;boss.flash=Math.max(0,boss.flash-dt);return false;
    }
    if(p.y<RIDGE-.6||!lay.within(x,p.z)){withdraw();if(w.deck)coolDeck();if(w.buoys.length)w.buoys=[];w.shots=[];dropGrenades();dropRain();recall();return false}
    stepRafts(p,env);
    stepDeck(p,x,dt,env);
    if(env.spinStart&&w.deck===river)spinValve(p);
    stepBreaker(p,env);stepFirst(p,x,dt,env);
    stepKit(p,dt,env);
    for(const c of cannons)stepSignals(c,dt);
    for(const c of cannons)if(stepCannon(c,p,x,dt,env))return true;
    if(stepShots(p,x,dt,env))return true;
    stepBoss(p,x,dt,env);stepBuoys(p,x,dt,env);stepGrenades(p,x,dt,env);stepRain(p,x,dt,env);
    return false;
  };
  for(const b of floats)floatAt(b);
  w.restart();
  return w;
};
