'use strict';
// Private wide Warden only. Distances are in the two original spline frames.
// The bowl owns its own distance and steering, including the optional high line.
globalThis.createSummitEscape=(w,sound,cue=(id,fallback)=>{if(fallback)sound(fallback)})=>{
  const {d,cinematic}=w,A=d.orange,B=A.next;
  // Use the same bank and lane offsets as greybox.line. Keep save bits 22–51.
  function place(c,s){
    const course=c.summit===A.leg?A:B,q=course.path(s/course.length),offset=-c.lane*1.03;
    Object.assign(c,{s,face:q.face,x:q.x+Math.cos(q.face)*offset,z:q.z-Math.sin(q.face)*offset,
      y:q.y+.26*q.bank*offset+(c.high?1.96:.74)});
  }
  place(A.coins[0],10);
  place(A.coins[1],12.1);
  // Keep the apron behind the opening row after the reverse shot. Move the
  // flyover and its approach off the crest so the shadow reads across the bed.
  const entry=4.6,flyoverLead=17;
  const [boost,runout]=A.spans.find(([,,tag])=>tag==='b');
  const flyover=runout+13-flyoverLead;
  const moves=[
    [0,entry],[1,entry],[2,entry],[3,entry],
    [20,5], // time to land before the second west tap
    [14,-flyoverLead],[15,-flyoverLead],[16,-flyoverLead],
    // Carry the left line through the falling pair. Keep the last coin
    // beyond the crest so the rider still has to cut back for the inlet.
    [21,flyover-7.5-A.coins[21].s],[22,flyover+2-A.coins[22].s],
    [24,6],[25,6],[26,6] // allow a turn right after the B crest
  ].map(([i,delta])=>[A.coins[i],A.coins[i].s,delta]);
  // Absolute stations prevent retry drift. Ordinary reboarding uses the old line.
  function positionCoins(escaping){
    for(const [c,s,delta] of moves)place(c,escaping?s+delta:s);
  }
  const [,netEnd]=A.spans.find(([,,tag])=>tag==='n');
  // Clear the wall on the first high coin. Leave the landing and second hop open.
  const west=A.coins.find(c=>c.summit===A.leg&&c.high&&c.s>netEnd);
  const crest=B.spans.at(-2)[0];
  const left=-1,middle=0,right=1;
  const station=(id,course,s,lanes,fall=0)=>({id,leg:course.leg,s,lanes,fall});
  const stations=[
    station('apron',A,A.sAtControl(4)+entry,[middle]),
    station('switchback',A,A.sAtControl(6)+5,[left,middle],30),
    station('west',A,west.s,[left,middle,right]),
    station('jets',A,boost+33,[right]),
    // Finish the centre row, dodge left onto the next row, then centre for the bowl.
    station('flyover',A,flyover,[middle,right],39),
    station('inlet',A,A.length-16,[left,right]),
    station('summit',B,crest-17,[left,middle,right]),
    station('descent',B,B.length-57,[left]),
    station('runoff',B,B.length-17,[left,right])
  ].map((h,seed)=>({...h,seed}));
  // These pieces settle *before* contact, so the same low clearance
  // applies whether the rider steers or jumps. Keep the original folds
  // (their mesh seeds follow the original nine stations).
  stations.splice(2,0,
    {...station('helix',A,A.sAtControl(17),[middle,right]),slam:32},
    station('pipe',A,A.sAtControl(29)+1.5,[left]),
    {...station('frame',A,netEnd-6,[left,right]),slam:13}
  );

  // Swept contact in station space. Restrict the interval to the folded
  // sheet and then to the part of the jump below its edge. The incoming
  // sheets sweep down through the jump arc, so steer out of their shadow.
  const depth=.92,height=.78;
  function touches(h,r){
    const ds=r.s-r.prevS;
    if(!(ds>0))return false;
    let lo=Math.max(0,(h.s-depth-r.prevS)/ds);
    let hi=Math.min(1,(h.s+depth-r.prevS)/ds);
    if(!h.fall){
      const dy=r.lift-r.prevLift;
      if(dy>0)hi=Math.min(hi,(height-r.prevLift)/dy);
      else if(dy<0)lo=Math.max(lo,(height-r.prevLift)/dy);
      else if(r.lift>height)return false;
    }
    if(lo>hi)return false;
    const dx=r.lane-r.prevLane,a=r.prevLane+dx*lo,b=r.prevLane+dx*hi;
    // Same signed cross-section as the 1.10 m seat travel. A little
    // forgiveness at the shoulders keeps an analogue centre line viable.
    for(const lane of h.lanes){
      const centre=lane*.98/1.1;
      if(Math.max(a,b)>=centre-.54&&Math.min(a,b)<=centre+.54)return true;
    }
    return false;
  }

  // One short-lived cursor per attempt. Only a completed cinematic can
  // create the first attempt. A Recover or death re-enters through the
  // original conduit at the exact cinematic touchdown, without another blast.
  let current=null,consumed=-1;
  function attach(r,opening=false){
    positionCoins(true);
    const ride=r.escape={serial:cinematic.serial,retry:!opening,age:0,index:0,hit:false,
      lastImpact:null,hits:0,landed:new Set(),opening,advance};
    current=ride;
  }
  function advance(r,dt){
    if(this!==current)return false;
    this.age+=dt;
    if(d.sliding!==r){positionCoins(false);current=null;return false}
    if(this.opening&&cinematic.tail<3)cinematic.tail=Math.min(3,this.age);
    const h=stations[this.index];
    if(!h||h.leg!==r.leg)return false;
    const hit=!this.hit&&touches(h,r);
    if(hit){this.hit=true;this.hits++}
    if(hit||h.fall&&r.s>=h.s&&this.lastImpact?.station!==h){
      this.lastImpact={station:h,at:this.age,hit};
    }
    if(hit){
      sound('shield');
      if(!h.fall)cue('escape_debris_contact');
    }
    if((h.fall||h.slam)&&r.s>=h.s-(h.slam||0)&&!this.landed.has(h.id)){
      this.landed.add(h.id);
      cue(h.id==='flyover'?'escape_debris_land_flyover':'escape_debris_land','slam');
    }
    if(r.s>=h.s+depth){this.index++;this.hit=false}
    return hit;
  }
  return {
    stations,
    start(r){
      if(!cinematic.handedOff||!cinematic.done||!cinematic.exploded||!w.cleared||
         cinematic.serial===consumed||r!==d.sliding||!r?.orange||r.leg!=='a')return;
      consumed=cinematic.serial;
      attach(r,true);
    },
    retry(p,restored=false){
      if(!w.cleared||d.sliding||(!restored&&current?.serial!==cinematic.serial))return;
      // A saved clear has no film cursor. Use the same authored touchdown.
      cinematic.tail=3;
      const [x,z]=d.orange.summit.start;
      Object.assign(p,{x:d.origin+x,y:w.boss.y,z,face:0,vx:0,vy:0,vz:0});
      if(d.conduit(p,1/120,0,false)&&d.sliding?.orange)attach(d.sliding);
    },
    reset(){positionCoins(false);current=null}
  };
};
