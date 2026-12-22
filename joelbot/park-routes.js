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
const boards=new WeakMap();
function rideNear(d,p){
  if(!d.palm?.courses||!d.orange?.summit)return null;
  let list=boards.get(d);
  if(!list){
    list=[...d.palm.courses.map(c=>({id:'palm-ride',...c.path(0)})),{id:'summit-ride',x:d.orange.summit.deck.x,y:d.orange.summit.deck.h,z:d.orange.summit.deck.z}];
    boards.set(d,list);
  }
  return list.find(b=>Math.hypot(b.x-p.x,b.z-p.z)<34&&Math.abs(b.y-p.y)<18)?.id??null;
}
// info: play, west, danger, riding, bossStation, chaseStation, crawler (works-chase scoreLevel). current: latched boss id.
export function readScene(d,p,info,current=null){
  const s={play:!!info.play,west:!!info.west,danger:!!info.danger,region:regionOf(d,p),boss:null,cleared:null,
    level:1,ride:null,starters:false,water:0,warm:[]};
  const grey=!!d?.greybox;
  if(info.riding)s.ride=grey?(d.sliding?.orange?'summit-ride':d.sliding?'palm-ride':null):
    d?.sliding&&!d.sliding.orange||d?.ride?'palm-ride':'summit-ride';
  const demo=info.chaseStation;
  if(info.crawler>=0||demo?.active&&['countdown','chasing','closing','slam','freeze'].includes(demo.state)){
    s.boss='crawler';s.level=info.crawler>=0&&info.crawler<.5&&info.crawler>0?.55:1;return s;
  }
  if(grey){
    const B=d.bruiser,over=B&&(B.phase==='won'||B.phase==='explode')&&!B.remaining;
    if(over)s.cleared='bruiser';
    else if(B&&(B.pending||B.cleanup)){s.boss='bruiser';return s}
    s.starters=!!d.evac?.startersPending;
    if(d.evac?.pending&&d.evac.mask)s.warm.push('bruiser','victory');
  }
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
    const ride=rideNear(d,p);
    if(ride)s.warm.push(ride,...(ride==='summit-ride'?['summit-launch']:[]));
    if(next&&(s.region==='canopy'||s.region==='village'))s.warm.push(next,'victory');
  }
  return s;
}

const FIGHT_IN=.18,FIGHT_OUT=2.4,BOSS_OUT=3,SETTLE=.6;
export function createRouter(){
  let area,pending,settle,boss,lost,due,dueFor,wait,fight,danger,calm,riding,clears;
  const variant={},turn={},left={};
  let clock=0;
  function reset(){area=pending=boss=due=dueFor=fight=riding=null;settle=lost=wait=danger=calm=0;clears=null}
  reset();
  const peek=r=>{const a=COMBAT[r];return a[(turn[r]||0)%a.length]};
  const explore=r=>{const a=EXPLORE[r];return a[(variant[r]||0)%a.length]};
  // The Crawler raises its own finish; the others are read from their phase.
  function finish(id){due=id;dueFor=0}
  function step(s,dt=0){
    if(!s.play)return null;            // opening, defeat and photo flight keep whatever is sounding
    clock+=dt;
    if(s.region!==pending){pending=s.region;settle=0}else settle+=dt;
    if(area==null||settle>=SETTLE&&area!==pending){
      if(area)left[area]=clock;
      area=pending;
      if(left[area]!=null&&clock-left[area]>60)variant[area]=(variant[area]||0)+1;
    }
    // New water plays as soon as the court is calm again.
    if(s.clears!=null){if(clears!=null&&s.clears>clears)variant.canopy=1;clears=s.clears}
    const out={kind:'explore',track:null,victory:false,rideOut:null,level:1,region:area,water:s.water,warm:s.warm};
    if(s.cleared&&s.cleared===boss&&!due)finish(boss);
    if(due){
      dueFor+=dt;
      const other=s.boss&&s.boss!==due;
      if(other||dueFor>20){due=null;if(boss!==s.boss)boss=null}
      else if(!s.danger){due=null;boss=fight=null;danger=calm=0;out.victory=true}
      else return {...out,kind:'boss',track:due};   // the last enemies keep the boss theme; no early sting
    }
    if(s.boss){boss=s.boss;lost=0}
    else if(boss&&(lost+=dt)>BOSS_OUT)boss=null;
    const scripted=boss==='crawler'||boss==='bruiser';
    if(s.ride&&!scripted){riding=s.ride;fight=null;danger=0;return {...out,kind:'ride',track:s.ride}}
    if(riding){out.rideOut=riding;riding=null}
    if(s.west){fight=null;danger=0;return {...out,kind:'legacy'}}
    if(boss){fight=null;return {...out,kind:'boss',track:boss,level:s.level}}
    danger=s.danger?danger+dt:0;calm=s.danger?0:calm+dt;
    if(s.starters&&area==='hub'){fight='hub-combat';calm=0;return {...out,kind:'combat',track:fight}}
    if(!fight&&danger>FIGHT_IN&&!out.victory){fight=peek(area);turn[area]=(turn[area]||0)+1}
    else if(fight&&calm>FIGHT_OUT)fight=null;
    if(fight)return {...out,kind:'combat',track:fight};
    out.warm=[...s.warm,peek(area)];
    const set=EXPLORE[area];
    return {...out,track:explore(area),next:set.length>1?set[((variant[area]||0)+1)%set.length]:null};
  }
  return {step,reset,finish,rotated(r){variant[r]=(variant[r]||0)+1},get boss(){return boss}};
}
