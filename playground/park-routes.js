// Which approved track belongs to this moment. No audio here: readScene() turns live map, encounter
// and ride state into a few plain facts, and createRouter() turns those into a track with its holds.
const THROWERS=new Set(['timber','tidal','stone']);
export const EXPLORE={tutorial:['tutorial'],hub:['hub-main','hub-open-lanes'],palm:['palm'],food:['food-court'],
  filter:['filter'],pond:['pond'],canopy:['canopy','canopy-water'],village:['fernlight'],summit:['summit']};
// Each new fight in an area takes the next entry, so the shared pair adds variety without replacing the local theme.
export const COMBAT={tutorial:['tutorial-combat'],hub:['hub-combat','shared-a','hub-combat','shared-b'],
  palm:['palm-combat','shared-b','palm-combat','shared-a'],food:['shared-a','shared-b'],
  filter:['filter-combat','shared-a','filter-combat','shared-b'],pond:['pond-combat','shared-b','pond-combat','shared-a'],
  canopy:['canopy-combat','shared-a','canopy-combat','shared-b'],village:['shared-b','shared-a'],
  summit:['summit-combat','shared-b','summit-combat','shared-a']};
export const WATER=['canopy-dry','canopy-mid','canopy-full'];
// Bosses whose theme changes gear mid-fight, one entry per stage.
export const STAGES={bruiser:['bruiser','bruiser-2','bruiser-3'],crawler:['crawler','crawler-arena']};
export const WARDEN=['summit-warden','summit-warden-arm-sweep','summit-warden-grenades','summit-warden-water-supply','summit-warden-overload'];
export const CANYON='canyon-ride-the-long-canyon';
export const ESCAPE='summit-escape';
const ARENA=new Set(['wake','prowl','tobay','bay','slam','freeze','retrieve','frozen']);

const inside=(b,x,z)=>!!b&&(b.contains?b.contains(x,z):Math.abs(x-b.x)<=b.w/2&&Math.abs(z-b.z)<=b.d/2);
export function regionOf(d,p){
  if(!d?.greybox)return 'hub';
  const x=p.x-d.origin,{y,z}=p,C=d.canopy,court=d.palm?.court?.floor,site=d.works?.site;
  if(z>69&&x>-30)return 'tutorial';
  // The market terrace above the plaza: shop fronts and Rivet's store, one storey over the Works corridor.
  if(y>18.9&&y<27&&(inside(C?.terrace,p.x,p.z)||d.shop?.terrace?.inside?.(p)))return 'village';
  if(y>16&&inside(C?.floor,p.x,p.z))return 'canopy';
  if(site&&x>=site.dx+51&&x<=site.dx+178&&z>=site.dz-36&&z<=site.dz+30&&y<33)return 'filter';
  if(y>=18.45&&x<-39&&z<-49)return 'pond';
  if(court&&Math.abs(y-court.h)<2&&inside(court,p.x,p.z))return 'food';
  if(y>8.9&&Math.abs(x)<39&&z<-64&&z>-121)return 'summit';
  if(x<-50||inside(d.runout,p.x,p.z)||[[0,0],[5,0],[-5,0],[0,5],[0,-5]].some(([a,b])=>inside(d.wave,p.x+a,p.z+b)))return 'palm';
  return 'hub';
}
// Palm River's three slides, in the order of d.palm.courses. Each has its own theme, written to that slide's length.
export const LANES=['palm-ride-blue','palm-ride-green','palm-ride-teal'];
const laneOf=(d,course)=>LANES[d.palm?.courses?.indexOf(course)]??'palm-ride';
// Seconds until this rider reaches the pool: the same speed curve as d.conduit in greybox.js, read ahead. If that curve
// changes, the music still lands on the real splash; it just has further to correct.
export function rideLeft(r){
  const L=r.course.length,top=r.course.speed,h=1/120;let s=r.s,v=r.v,t=0;
  while(s<22&&s<L&&t<20){v+=(top*(.42+.58*Math.max(0,Math.min(1,s/22)))-v)*(1-Math.exp(-h*4.2));s+=v*h;t+=h}
  return s>=L?t:t+Math.max(0,(L-s-(v-top)/4.2)/top);
}
const boards=new WeakMap();
function rideNear(d,p){
  if(!d.palm?.courses||!d.orange?.summit)return [];
  let list=boards.get(d);
  if(!list){
    list=[...d.palm.courses.map(c=>({id:laneOf(d,c),...c.path(0)})),{id:'summit-ride',x:d.orange.summit.deck.x,y:d.orange.summit.deck.h,z:d.orange.summit.deck.z}];
    boards.set(d,list);
  }
  const far=b=>Math.hypot(b.x-p.x,b.z-p.z);
  return list.filter(b=>far(b)<34&&Math.abs(b.y-p.y)<18).sort((a,b)=>far(a)-far(b)).map(b=>b.id);
}
// info: play, west, danger, riding, bossStation, chaseStation, crawler (works-chase scoreLevel). current: latched boss id.
export function readScene(d,p,info,current=null){
  const s={play:!!info.play,west:!!info.west,danger:!!info.danger,region:regionOf(d,p),boss:null,stage:null,cleared:null,
    level:1,ride:null,starters:false,ambush:false,drop:false,water:0,warm:[]};
  const grey=!!d?.greybox;
  if(grey&&d.active&&d.sliding?.orange&&d.sliding.escape){
    s.ride=ESCAPE;s.escape=d.sliding.escape;s.leg=d.sliding.leg;
    s.warm.push('summit-launch','completion');return s;
  }
  if(info.riding)s.ride=grey?(d.sliding?.orange?'summit-ride':d.sliding?laneOf(d,d.sliding.course):null):
    d?.sliding&&!d.sliding.orange||d?.ride?'palm-ride':'summit-ride';
  if(LANES.includes(s.ride))s.left=rideLeft(d.sliding);
  // Only the private climb. Checkpoints and main hits survive retries. The last
  // hit sets cleared before the escape, while the slide still has to take over.
  const w=d?.summitAscent,lay=d?.summitLayout;
  if(grey&&d.active&&w?.pilot&&lay){
    if(d.sliding?.orange)s.ride='summit-ride';
    const film=w.cinematic,finale=film?.active||film?.done&&!film.handedOff;
    if(!s.ride&&!s.west&&(!w.cleared||finale)&&lay.within(p.x-d.origin,p.z)&&p.y>=lay.H[0]-.6){
      s.warden=finale?4:w.reached>=4?1+Math.min(3,w.boss.hits):0;
      s.escapeFinale=!!w.escape;
    }
  }
  const demo=info.chaseStation;
  if(info.crawler>=0||demo?.active&&['countdown','chasing','closing','slam','freeze'].includes(demo.state)){
    s.boss='crawler';s.level=info.crawler>=0&&info.crawler<.5&&info.crawler>0?.55:1;
    // Stage 2 is the arena fight itself: straight into 'prowl' from the haul through the wall, or 'wake' on a return visit.
    s.stage=info.crawler>=0&&ARENA.has(d?.works?.chase?.arena?.state)?1:0;
    s.warm.push('crawler','crawler-breach','crawler-arena','freeze');return s;
  }
  if(grey){
    const B=d.bruiser,over=B&&(B.phase==='won'||B.phase==='explode')&&!B.remaining;
    if(over)s.cleared='bruiser';
    else if(B?.introInAir){s.drop=true;s.warm.push('bruiser','bruiser-lift','bruiser-2','victory');return s} // still falling: his theme waits for the landing
    else if(B&&(B.pending||B.cleanup)){
      // One stage per landed hit. The third hit is the defeat, not another gear: whatever is playing carries it.
      s.boss='bruiser';s.stage=B.hits<3?B.hits:null;
      if(B.hits<3)s.warm.push(STAGES.bruiser[B.hits+1],'bruiser-lift');
      s.warm.push('victory');return s;
    }
    s.starters=!!d.evac?.startersPending;
    if(d.evac?.pending&&d.evac.mask)s.warm.push('bruiser','victory');
    // Palm River's scripted gate ambush: its own progress, not distance to an enemy.
    // The food court floor lies beside the same path, so a fight that spills onto it keeps the battle.
    if(['hub','palm','food'].includes(s.region)){
      const crew=d.roster?.ambushScore?.(p);
      s.ambush=crew==='live';if(crew)s.warm.push('palm-combat');
    }
  }
  // The breach can come at any step once the guard room is live, so its music has to be decoded well before the doorway.
  if(grey&&s.region==='filter'&&d.works?.tripped&&!d.works.cleared)s.warm.push('crawler','crawler-breach');
  // Named Throwers by the station actually engaged, including its entrance shot, its collapse and its bay bots.
  const found=[],stations=grey&&d.works?.online?(d.canopy.outlets||[]).map(o=>({name:o.name.toLowerCase(),st:o.station,intro:d.canopy.intro?.o===o})):[];
  if(info.bossStation?.active)stations.push({name:info.bossStation.boss.variant,st:info.bossStation});
  let next=null,near=80;
  for(const {name,st,intro} of stations){
    if(!st||!THROWERS.has(name))continue;
    const b=st.boss,dist=Math.hypot(p.x-b.x,p.z-b.z),bots=st.units.some(u=>!u.dead&&!u.cleared&&Math.hypot(p.x-u.x,p.z-u.z)<45);
    if(st.active&&b.state!=='dead'){
      if(dist<near){near=dist;next=name}
      if(intro||dist<62&&(b.tracking||b.state!=='idle'||st.live()||st.onPad(p)||b.hits>0&&dist<34))found.push({name,dist:intro?-1:dist});
    }else if(st.active||st.retired){
      // Collapse and any bots already out of the bay still belong to this fight.
      if(name!==current)continue;
      if(st.active&&b.stateT<2.4||bots)found.push({name,dist:0});else s.cleared=name;
    }
  }
  if(found.length){
    found.sort((a,b)=>a.dist-b.dist);
    const mine=found.find(f=>f.name===current);
    s.boss=(mine&&mine.dist<found[0].dist+12?mine:found[0]).name;
  }
  if(grey){
    const C=d.canopy,n=(C.mask&1)+(C.mask>>1&1)+(C.mask>>2&1);
    s.water=C.fill>=1?2:n?1:0;s.clears=n;
    const rides=rideNear(d,p);
    s.warm.push(...rides);if(rides.includes('summit-ride'))s.warm.push('summit-launch',CANYON);
    if(next&&(s.region==='canopy'||s.region==='village'))s.warm.push(next,'victory');
  }
  return s;
}

// FIGHT_OUT rides out the walk to the next group; AGAIN keeps one theme for a string of fights in the same area.
// SETTLE is the time across a border before the music follows, longer (RECENT) if it only just changed.
const FIGHT_IN=.4,FIGHT_OUT=6.5,BOSS_OUT=6,SETTLE=1.6,RECENT=3.2,AGAIN=45;
export function createRouter(){
  let area,pending,settle,boss,lost,due,dueFor,wait,fight,danger,calm,riding,clears,since,latest,stage;
  const variant={},turn={},left={};
  let clock=0;
  function reset(){area=pending=boss=due=dueFor=fight=riding=null;settle=lost=wait=danger=calm=stage=0;clears=latest=null;since=-99}
  reset();
  const theme=id=>STAGES[id]?.[stage]??id;
  const again=r=>latest?.area===r&&clock-latest.at<AGAIN;
  const peek=r=>{const a=COMBAT[r];return again(r)?latest.id:a[(turn[r]||0)%a.length]};
  const explore=r=>{const a=EXPLORE[r];return a[(variant[r]||0)%a.length]};
  // The Crawler raises its own finish; the others are read from their phase.
  function finish(id){due=id;dueFor=0}
  function step(s,dt=0){
    if(!s.play)return null;            // opening, defeat and photo flight keep whatever is sounding
    clock+=dt;
    if(s.region!==pending){pending=s.region;settle=0}else settle+=dt;
    if(area==null||settle>=(clock-since<8?RECENT:SETTLE)&&area!==pending){
      if(area)left[area]=clock;
      if(area!=null)since=clock;
      area=pending;
      if(left[area]!=null&&clock-left[area]>60)variant[area]=(variant[area]||0)+1;
    }
    // New water plays as soon as the court is calm again.
    if(s.clears!=null){if(clears!=null&&s.clears>clears)variant.canopy=1;clears=s.clears}
    const out={kind:'explore',track:null,victory:false,rideOut:null,level:1,region:area,water:s.water,warm:s.warm,freezeEnd:false};
    if(s.cleared&&s.cleared===boss&&!due)finish(boss);
    if(due){
      dueFor+=dt;
      const other=s.boss&&s.boss!==due;
      if(other||dueFor>20){due=null;if(boss!==s.boss)boss=null}
      else if(!s.danger){const frozen=due==='crawler';due=null;boss=fight=null;danger=calm=0;out.victory=!frozen;out.freezeEnd=frozen}
      else return {...out,kind:'boss',track:theme(due)};   // the last enemies keep the boss theme; no early sting
    }
    if(s.boss){if(s.boss!==boss)stage=0;boss=s.boss;lost=0;if(s.stage!=null)stage=s.stage}
    else if(boss&&(lost+=dt)>BOSS_OUT)boss=null;
    const scripted=boss==='crawler'||boss==='bruiser';
    // From the opening until the Bruiser lands, the plaza battle owns the music: by progress, not distance or danger.
    if(!boss&&(s.starters||s.drop&&fight)){fight=s.starters?'opening-battle':fight;danger=calm=0;return {...out,kind:'combat',track:fight}}
    if(s.drop)return {...out,kind:'combat'};
    if(s.warden!=null&&!s.ride&&!boss&&!s.west){
      fight=null;danger=calm=0;
      const next=WARDEN[s.warden+1];
      return {...out,kind:'boss',track:WARDEN[s.warden],cut:true,warm:next?[next]:[s.escapeFinale?ESCAPE:'summit-ride','summit-launch']};
    }
    if(s.escape){out.escape=s.escape;out.leg=s.leg}
    if(s.ride&&!scripted){riding=s.ride;fight=null;danger=0;return {...out,kind:'ride',track:s.ride,left:s.left}}
    if(riding){out.rideOut=riding;riding=null}
    if(s.west){fight=null;danger=0;return {...out,kind:'explore',track:CANYON,region:'canyon',warm:[]}}
    if(boss){fight=null;return {...out,kind:'boss',track:theme(boss),level:s.level,cut:scripted}}
    // The gate ambush brings in Palm River's battle as it is cued and keeps it between attackers. Once it ends,
    // the ordinary fight hold below takes over from zero.
    if(s.ambush&&!out.victory){
      if(fight!=='palm-combat'&&!again('palm'))turn.palm=(turn.palm||0)+1;
      fight='palm-combat';latest={area:'palm',id:fight,at:clock};danger=calm=0;
      return {...out,kind:'combat',track:fight,warm:[...s.warm,explore('palm')]};
    }
    danger=s.danger?danger+dt:0;calm=s.danger?0:calm+dt;
    if(!fight&&danger>FIGHT_IN&&!out.victory){if(!again(area))turn[area]=(turn[area]||0)+1,latest={area,id:COMBAT[area][(turn[area]-1)%COMBAT[area].length]};fight=latest.id}
    else if(fight&&calm>FIGHT_OUT)fight=null;
    if(fight){if(latest)latest.at=clock;return {...out,kind:'combat',track:fight,warm:[...s.warm,explore(area)]}}
    out.warm=[...s.warm,peek(area)];
    const set=EXPLORE[area];
    return {...out,track:explore(area),next:set.length>1?set[((variant[area]||0)+1)%set.length]:null};
  }
  return {step,reset,finish,rotated(r){variant[r]=(variant[r]||0)+1},get boss(){return boss}};
}
