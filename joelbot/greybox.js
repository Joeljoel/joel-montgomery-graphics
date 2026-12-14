'use strict';
// Splash Heights (Greybox) v2 · Basin Plaza crossing slice.
// Seed coordinates are local (north is -z). The shell sits clear of both existing maps.
// Two pumps fill the gap in two stages. Floats ride the water. Stage one is visibly
// part-full but leaves the far bank out of reach; stage two lines the floats up.
function createGreybox(){
  const key='joelbot.greybox-v2.splash.v1',origin=320;
  const platforms=[];
  const clamp=t=>Math.max(0,Math.min(1,t));
  function bed(x,z,w,d,h,kind,thickness=h+8){
    const b={x:x+origin,z,w,d,h,kind,thickness,noClimb:true,demo:true};
    platforms.push(b);return b;
  }
  // Heights. The plaza walk is 8. Max controller reach is about 5.04 up (double jump,
  // dash, jump), so the bank lip at 9 is 6 above part-full floats and unreachable.
  const PLAZA=8,BANK=9,FLOAT=1.2;
  const LEVELS=[0,2.9,7.9]; // dry, pump 1, pump 2 water surface over the gap floor (0)
  const spawn=bed(0,38,28,28,PLAZA,'entry');
  const plaza=bed(0,1,66,46,PLAZA,'hub');
  bed(0,0,7,7,9,'fountain');
  const floor=bed(0,-36.25,66,28.5,0,'gap');
  // The last gap is 1.5 so a single jump climbs the 1.0 lip at full water.
  const bank=bed(0,-68.25,66,35.5,BANK,'bank');
  // Recovery steps along the near edge, far from the bank. Flat tops only: one sits just
  // above the part-full waterline (3.0) and the plaza edge sits just above full water (8),
  // so a swimmer always has a hop-out. Each rise is an ordinary jump.
  const steps=[1.2,2.1,3,4.25,5.5,6.75].map((h,i)=>bed(15.3+2.6*i,-24,2.6,4,h,'step'));
  // The top step runs to the side wall so an overshoot can't drop into a corner.
  steps.push(bed(31.5,-24,3,4,PLAZA,'step'));
  // Side walls, with closed mouths for Palm River (west) and Filter Works (east).
  bed(-36,-45,6,82,24,'wall');bed(-36,15,6,18,24,'wall');
  bed(36,-45,6,82,24,'wall');bed(36,19,6,10,24,'wall');
  const mouths=[bed(-36,1,6,10,PLAZA,'mouth'),bed(36,9,6,10,PLAZA,'mouth')];
  const shutters=[bed(-38.5,1,1,10,PLAZA+8,'shutter'),bed(38.5,9,1,10,PLAZA+8,'shutter')];
  // Entry: east wall solid; west side is a low parapet with the flume channel behind it.
  bed(23.5,38,19,28,21,'wall');
  bed(-28,38,10,28,21,'wall');bed(-15,38,2,28,9.2,'parapet');bed(-19.5,38,7,28,PLAZA,'channel');
  bed(-21.5,21,11,6,21,'wall');
  bed(0,55,66,6,23,'wall');
  bed(0,-89,78,6,28,'wall');
  // Floats: zig-zag pontoons, 3 apart (an ordinary single jump), level with the plaza at full water.
  const floats=[[-2,-28],[2,-37],[-2,-46]].map(([x,z])=>{
    const b=bed(x,z,6,6,FLOAT,'float',FLOAT);b.rest=FLOAT;return b;
  });
  const water={x:origin,z:floor.z,w:floor.w,d:floor.d,h:0,surface:0,kind:'gapWater'};
  // Readable control diagram on the near edge. These two valves stand in for the
  // Palm River and Canopy pumps until those loops are built; d.pump(n) is the hook.
  const valves=[{x:origin-24,y:PLAZA,z:-17,n:1,name:'Pump 1 · Palm River'},{x:origin-16,y:PLAZA,z:-17,n:2,name:'Pump 2 · Canopy'}];
  // Flume corridor reserved in the blockout (no ride yet). Local points, tube radius 1.75.
  const flume={radius:1.75,
    tunnel:{x:-47,y:23,z:-16},
    under:[[-48,25,-24],[-47,23,-16],[-44,19.5,1],[-42,18,16]],
    alongside:[[-21.5,11.5,19],[-19.5,10,30],[-19.5,9.5,44],[-17,9,56]]};
  // The alongside run is in a closed channel, so it gets collision. Sample its centreline.
  const curve=pts=>{
    const out=[];
    for(let i=0;i<pts.length-1;i++)for(let t=0;t<1;t+=.125){
      const [a,b]=[pts[i],pts[i+1]];out.push(a.map((v,k)=>v+(b[k]-v)*t));
    }
    out.push(pts[pts.length-1]);return out;
  };
  flume.samples={under:curve(flume.under),alongside:curve(flume.alongside)};
  for(const [x,y,z] of flume.samples.alongside)if(z>24&&z<52)bed(x,z,3.4,2.2,y+flume.radius,'flume',3.4);

  const d={greybox:true,land:true,origin,platforms,floats,water,valves,flume,steps,bank,plaza,floor,mouths,shutters,
    levels:LEVELS,heights:{plaza:PLAZA,bank:BANK,float:FLOAT},posts:[],tokens:[],count:0,total:0,
    pumps:0,level:0,notice:0,message:'',reject:0};
  let stop='entry',available=true;
  const spawns={entry:{x:origin,y:PLAZA,z:spawn.z},hub:{x:origin,y:PLAZA,z:14},bank:{x:origin,y:BANK,z:-60}};
  d.aboard=(p,b)=>Math.abs(p.x-b.x)<b.w/2+.16&&Math.abs(p.z-b.z)<b.d/2+.16&&
    Math.abs(p.y-(b.topAt?b.topAt(p.x,p.z):b.h))<.012&&p.vy===0;
  function settle(level){
    d.level=level;water.surface=level;
    for(const b of floats)b.h=Math.max(b.rest,level+.1);
  }
  d.target=()=>LEVELS[d.pumps];
  function snapshot(){return JSON.stringify({stop,pumps:d.pumps})}
  const parkSave=d.parkSave={
    load(){
      let raw;
      try{raw=localStorage.getItem(key)}catch{available=false;return}
      // Earlier selector checkpoints stored a bare string.
      if(raw==='hub'||raw==='entry'){stop=raw;d.pumps=0}
      else{
        let s;try{s=JSON.parse(raw)}catch{s=null}
        if(s&&spawns[s.stop]&&[0,1,2].includes(s.pumps)&&!(s.stop==='bank'&&s.pumps<2)){stop=s.stop;d.pumps=s.pumps}
      }
      settle(d.target());
    },
    save(){try{localStorage.setItem(key,snapshot())}catch{available=false}},
    mark(id){if(stop!==id){stop=id;this.save()}},
    tick(p){
      if(p.vy!==0)return;
      if(stop==='entry'&&p.y===PLAZA&&p.z<20&&Math.abs(p.x-origin)<33&&p.z> -22)this.mark('hub');
      if(stop!=='bank'&&d.aboard(p,bank))this.mark('bank');
    },
    get stop(){return stop},
    get label(){return {entry:'Greybox entrance',hub:'Greybox plaza',bank:'Greybox far bank'}[stop]+(available?'':' · Session only')}
  };
  d.clear=()=>{stop='entry';d.pumps=0;d.notice=0;settle(0);parkSave.save()};
  d.reset=function(p,active){
    this.active=active;settle(d.target());d.notice=0;
    if(active)Object.assign(p,spawns[stop]);
  };
  // Pumps fill in order. Pump 2 before pump 1 is refused with a readable message.
  d.pump=n=>{
    if(n<=d.pumps)return false;
    if(n===2&&d.pumps<1){d.reject=1.2;d.notice=2;d.message='Pump 1 at Palm River first';return false}
    d.pumps=n;d.notice=3;
    d.message=n===1?'Pump 1 on · Gap part-filling · Floats still too low':'Pump 2 on · Floats rising · Cross the gap';
    globalThis.sound?.('heart');parkSave.save();return true;
  };
  function useValve(p){
    const v=valves.find(v=>Math.hypot(p.x-v.x,p.z-v.z)<2.4&&Math.abs(p.y-v.y)<1.2);
    if(v)d.pump(v.n);
  }
  d.spin=useValve;d.interact=useValve;
  d.waterAt=p=>water.surface>.05&&Math.abs(p.x-water.x)<=water.w/2&&Math.abs(p.z-water.z)<=water.d/2&&p.y>=water.h-.001?water:null;
  d.advance=(p,dt)=>{
    d.notice=Math.max(0,d.notice-dt);d.reject=Math.max(0,d.reject-dt);
    const goal=d.target();
    if(d.level!==goal){
      const next=d.level<goal?Math.min(goal,d.level+dt*1.6):Math.max(goal,d.level-dt*1.6);
      const carried=floats.filter(b=>d.aboard(p,b));
      settle(next);
      for(const b of carried)p.y=b.h;
    }
  };
  d.objective=p=>{
    if(d.notice)return [d.message,null];
    const inGap=p.y<PLAZA-.5&&p.z< -22&&p.z> -50.5;
    if(inGap){
      if(d.pumps===2)return ['Hop onto a float',floats[0]];
      const riding=floats.some(b=>d.aboard(p,b));
      const text=riding?'Floats too low · Back via the yellow steps':d.level>.05?'Swim to the yellow steps · Hop out':'Climb the yellow steps';
      return [text,{x:origin+20.5,z:-24}];
    }
    if(d.aboard(p,bank)||p.z< -50.5)return ['Far bank · Aqueduct path is the next slice',null];
    if(d.pumps===0)return ['Dry gap · Start pump 1 (test valve)',valves[0]];
    if(d.pumps===1)return d.level<LEVELS[1]-.01?['Gap filling…',null]:['Part full · Floats too low · Pump 2 (test valve)',valves[1]];
    return ['Floats up · Cross the gap',floats[0]];
  };
  function idle(){}
  Object.assign(d,{conduit:idle,constrain:idle,press:idle,landedInWater:idle});
  settle(0);
  return d;
}
