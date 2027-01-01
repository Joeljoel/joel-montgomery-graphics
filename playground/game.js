'use strict';
function sound(name){globalThis.joelAudio?.play(name)}
const buildVersion='0.1731.0-dev';
document.querySelector('#version').textContent='v'+buildVersion;
const canvas = document.querySelector('canvas');
// Splash Heights completion screen (completion.js). Null when the module is absent; the launch then plays as before.
let finale=globalThis.createCompletion?.()??null;
const keys = new Set();
const dock={x:0,z:-23,w:9,d:6,h:.35,runway:true};
const pool={x:0,z:-33,w:10,d:14,h:0};
const wall={noClimb:true,x:0,z:pool.z,w:12,d:1.2,h:4.4};
let floatY=-.58;
let waterClock=0, plunge=null;
const drops=[], ripples=[];
const platforms = [
  {x:0,z:1,w:7,d:7,h:0,runway:true}, {x:-1.6,z:-7,w:4,d:5,h:0,turf:"#81c6b4"},
  {x:2.7,z:-6.7,w:4,d:4.8,h:2,turf:"#f1c074"}, {x:6.25,z:1,w:5.5,d:4,h:0},
  {x:12,z:-54,w:6,d:117,h:0,track:true,turf:'#e8ab80'},
  {x:0,z:-13,w:6,d:4,h:.65},
  {x:-1,z:-17.5,w:5,d:3,h:1.55,turf:'#f1c074'},
  dock,
  {x:0,z:-42.5,w:10,d:5,h:.24,turf:'#81c6b4'},
  {x:1,z:-49,w:5,d:4,h:1.05},
  {x:2,z:-55,w:5,d:4.6,h:2.95,turf:'#f1c074'},
  {x:-.5,z:-61,w:4,d:3,h:1.6},
  {x:-2,z:-66,w:5,d:4,h:2.25},
  {x:0,z:-73,w:8,d:6,h:3.15,turf:'#81c6b4'},
  {x:-6,z:1,w:2,d:6,h:8,thickness:10,turf:'#f1c074'},
  {x:-1,z:-86.5,w:7,d:7,h:3.5,turf:'#f1c074'},
  {x:0,z:-100,w:8,d:7,h:3.15,turf:'#81c6b4'},
  {x:-12.2,z:1,w:2,d:6,h:9,thickness:11,turf:'#f1c074'},
  {x:-9.1,z:1,w:4.2,d:6,h:0},
  {x:-4,z:-24.5,w:2.6,d:4,h:8,turf:'#f1c074'},
  {x:-6.5,z:-20,w:3.5,d:4,h:4.2},
  {x:-5.5,z:-15.5,w:3.5,d:3,h:2.1},
  {x:-7.25,z:5.5,w:7.5,d:3,h:0}
];
// The second stretch starts flush with the last deck of the dash course.
const launchDeck={x:0,z:-107,w:8,d:7,h:3.15,runway:true};
const lagoon={x:0,z:-143.5,w:10,d:15,h:0};
const jet={x:0,z:-148,r:1.64};
const cracked={x:0,z:-159,w:6,d:5,h:3.35,thickness:.42,fragile:true};
cracked.tiles=Array.from({length:20},(_,i)=>({
  x:(i%5-2)*1.2,z:cracked.z+(Math.floor(i/5)-1.5)*1.25,
  w:1.2,d:1.25,h:cracked.h,thickness:.42,fragile:true,noClimb:true,broken:false
}));
function restoreFloor(){
  if(!cracked.broken)return;
  cracked.broken=false;
  for(const tile of cracked.tiles)tile.broken=false;
}
function fracture(x,z){
  cracked.broken=true;
  for(const tile of cracked.tiles){
    if(tile.broken||Math.hypot(tile.x-x,tile.z-z)>(corkscrew?2.36:1.46))continue;
    tile.broken=true;tile.brokeAt=waterClock;tile.dx=tile.x-x;tile.dz=tile.z-z;
  }
}
const arena={x:0,z:-167,w:12,d:21,h:.2,turf:'#81c6b4'};
const ramp={from:-110.5,to:-122,top:3.15,bottom:.35,width:6};
// Grade is height gained per unit of +Z travel. Speed on the rail is signed.
const rail={x:0,from:ramp.to,to:-136,h:ramp.bottom,grade:0};
const incline={x:6,from:ramp.from,to:-130,h:ramp.top};
incline.grade=(incline.h-ramp.bottom)/(incline.from-incline.to);
const rails=[rail,incline];
const ride={ramp,rails,lagoon,jet,cracked};
function railHeight(r,z){return r.h+(z-r.from)*r.grade}
const upperStop={x:6,z:-108,w:4,d:5,h:ramp.top};
const lowerStop={x:6,z:-133,w:4,d:6,h:ramp.bottom};
platforms.push(launchDeck,{x:0,z:-153.75,w:8,d:5.5,h:3.35},...cracked.tiles,arena,upperStop,lowerStop);
const player = {};
const practicePark=globalThis.createSlidePark?.(),lands=globalThis.createLands?.();
// Only the open pause counter can make a remote claim, never a runner or a world shop.
const greybox=globalThis.createGreybox?.(()=>devCounter&&upgradeMenu.open&&inConversation());
// Guest reaction checks keep the original greybox-only body order and
// exact support/wall predicates; reuse the conservative player grid.
if(greybox)greybox.contactFootprints=(x,z)=>crowdContactFootprints(greybox,x,z);
if(greybox&&typeof spareFleet==='function')greybox.spares=spareFleet(greybox,(cx,cz,rx,rz)=>{const pad=1e-7;return footprintCameraBounds(greybox,cx-rx-pad,cx+rx+pad,cz-rz-pad,cz+rz+pad)});
const bowlLab=globalThis.createBowlLab?.();
// v0.430 Audio Lab: an opt-in listening hall east of the practice decks. Its module, manifest and audio are
// fetched only when the lab is chosen (Jump to > Audio Lab or ?map=audio-lab). This floor lets the player stand
// there before the module arrives; the module adds the booth walls. No enemies, health, progress or save writes.
const labFloor={x:240,z:-10,w:72,d:48,h:0,lab:true};
let audioLab=null,labLoading=null,labOn=false,labDeck=[];
function openAudioLab(){
  labLoading??=import('./audio-lab.js?v=0.1534.0-dev&audioOptions=1').then(m=>{
    audioLab=m.createAudioLab();
    if(labOn){labDeck.push(...audioLab.walls);platforms.push(...audioLab.walls);audioLab.enter()}
  }).catch(e=>{labLoading=null;console.error(e);});
}
const selector=document.querySelector('#practice');
const replayRequest=new URLSearchParams(location.search).get('openingReplay');
const openingReplay=window.parent!==window&&/^[a-z0-9-]{6,60}$/.test(replayRequest||'');
const outfitBenchRunner=window.parent===window&&new URLSearchParams(location.search).get('outfitBench')==='1';
const playMode=(()=>{
  const q=new URLSearchParams(location.search);
  if(window.parent===window&&q.get('dev')==='1'&&!outfitBenchRunner)return q.get('playbench');
})();
const playHub=playMode==='hub';
const canyonMode=globalThis.canyonPreviewMode;
const isolatedGame=!!canyonMode||openingReplay||outfitBenchRunner||playHub;
const devAccess=!isolatedGame;
// The replay iframe owns a disposable park. Keep persistence, title and
// map navigation isolated while running normal park controllers inside it.
const playablePark=devAccess||openingReplay&&!canyonMode;
let abilityTest=null,wardenStart=false;
// An explicit preview is unsaved. The layout itself is shared with the saved park.
const orangePreview=new URLSearchParams(location.search).get('summitlayout')==='wide';
const summitAscent=playablePark&&greybox?.summitLayout?.wide?globalThis.createSummitAscent?.(greybox,sound,{
  play:(id,opt)=>globalThis.joelAudio?.wardenCue?.(id,opt),
  cut:group=>globalThis.joelAudio?.wardenCut?.(group),
  stop:()=>globalThis.joelAudio?.wardenStop?.(true)
})??null:null;
let replayPreview=null,pauseSavePending=false;
const replayModal=document.querySelector('#opening-replay-modal');
function openOpeningReplay(){
  if(openingReplay||replayPreview)return;
  if(!paused)pauseGame();
  // A disposable game instance owns the cut, fight and the gate response.
  // The original game and its pause menu stay suspended beneath the dialog.
  const frame=document.createElement('iframe');
  frame.title='Splash Heights opening playtest';
  frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-pointer-lock');
  frame.setAttribute('allow','autoplay; gamepad');
  const token=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const url=new URL(location.pathname,location.origin);
  if(new URLSearchParams(location.search).get('dev')==='1')url.searchParams.set('dev','1');
  url.searchParams.set('openingReplay',token);url.searchParams.set('v',buildVersion);
  replayPreview={frame,token};frame.src=url.href;replayModal.append(frame);
  replayModal.showModal();document.querySelector('#opening-replay-exit').focus();
}
function closeOpeningReplay(){
  if(!replayPreview)return;
  const {frame,token}=replayPreview;replayPreview=null;
  // On touch/parent Escape we own the close; silence the child before removal.
  try{frame.contentWindow?.stopOpeningPlaytest?.(token)}catch{}
  frame.remove();replayModal.close();padLostFocus();
  syncJumpLocation();
  selector.focus({preventScroll:true});
}
let replayStarted=false,replayLeaving=false;
const replayStart=document.querySelector('#opening-replay-play');
const replaySkip=document.querySelector('#opening-replay-skip');
function haltOpeningPlaytest(){
  if(replayLeaving)return;
  replayLeaving=true;paused=true;globalThis.joelAudio?.openingStop?.();
  physicalKeys.clear();keys.clear();clearTouches();endLook();padReleaseAll();releaseMouse();mouseSpin=false;
  globalThis.joelAudio?.pause?.(true);
}
if(openingReplay)window.stopOpeningPlaytest=token=>{if(token===replayRequest)haltOpeningPlaytest()};
function leaveOpeningReplay(){
  haltOpeningPlaytest();
  window.parent.postMessage({type:'joelbot-opening-replay-end',token:replayRequest},location.origin);
}
document.querySelector('#opening-replay-menu-exit').onclick=leaveOpeningReplay;
document.querySelector('#opening-replay-exit').onclick=closeOpeningReplay;
replayModal.addEventListener('cancel',e=>{e.preventDefault();closeOpeningReplay()});
addEventListener('message',e=>{
  if(!replayPreview||e.origin!==location.origin||e.source!==replayPreview.frame.contentWindow||
    e.data?.type!=='joelbot-opening-replay-end'||e.data.token!==replayPreview.token)return;
  closeOpeningReplay();
});
let demo=practicePark;
if(lands)platforms.push(...lands.platforms);
if(demo)platforms.push(...demo.buttons,demo.lift,demo.stair,demo.deck);
const enemies=[
  {home:platforms[5],range:1.65,phase:0},
  {home:platforms[8],range:2.5,phase:0},
  {home:platforms[10],range:1.34,phase:1,kind:'spring'},
  {home:arena,range:2.5,phase:1,kind:'spring',lane:3},
  {home:arena,range:3.55,phase:2,kind:'flyer',lane:-1},
  {home:arena,range:2.24,phase:0,hunts:true,lane:-6},
  {home:arena,range:1.45,phase:.25,kind:'helmet',dx:-3.6,lane:-4},
  {home:arena,range:1.45,phase:2,kind:'armour',hunts:true,dx:3.6,lane:-4},
  // COMBAT-02 prototype: shielded and head-spiked. Spin and stomp fail; slide and a corkscrew dive work.
  {home:arena,range:1.6,phase:.6,kind:'bulwark',lane:-9}
];
if(lands)enemies.push(...lands.sentries);
// The greybox meadow patrol idles far from the other maps when they are selected.
if(greybox?.sentries)enemies.push(...greybox.sentries);
// COMBAT-TEST 01 (thrower.js): one opt-in test pad and its stationary thrower, east of the Playground course.
// Inert and invisible outside the legacy Thrower test; it touches no other map or enemy.
const throwPad={x:30,z:-30,w:12,d:16,h:.24,turf:'#f1c074'};
const throwerStation=globalThis.createThrower?.(throwPad);
if(throwerStation){platforms.push(throwPad);enemies.push(throwerStation.enemy)}
const throwerEnv={get player(){return player},get time(){return waterClock},damage:(x,z)=>damage(x,z,false,shieldSource('thrower',x,z)),sound:(k,q,token=q)=>q?globalThis.joelAudio?.throwerCue?.(k,q,player,token):sound(k),health:()=>health,
  // A small bomb batted home bursts on whoever stands there, shields included.
  returned:b=>bossEnv.blastEnemies(b.x,b.y,b.z,1.55)};
// COMBAT-TEST 02 (boss.js): the Canopy boss prototype arena, another opt-in pad east of the thrower pad. Inert unless chosen.
const bossPad={x:70,z:-30,w:22,d:24,h:.24,turf:'#a6d59a'};
const bossStation=globalThis.createBoss?.(bossPad,enemies);
if(bossStation)platforms.push(bossPad);
const bossEnv={
  // The visor centre drops with the helmet. Never use a standing sample
  // for a low slide, dive, tumble or swimmer.
  get canopySightHeight(){
    if(slide||flight!=='ordinary'||dazed||bodySurf.age||corkscrew)return .61;
    return crouching()||hero||grip||vault ? .91:1.30;
  },
  pulseHit:o=>pulseContacts.has(o),
  scrubStrike:()=>strike(1.1),
  scrubCrush:(e,yaw)=>defeat(e,true,yaw),
  dropBearing:()=>angle+Math.PI,
  blastEnemies(x,y,z,r){
    // Only ordinary actors are registered in enemies. Carriers take reflected hits only.
    for(const e of enemies){
      if(e.dead||(e.tutorial&&e.entering)||Math.abs(e.y-y)>1.4||Math.hypot(e.x-x,e.z-z)>r)continue;
      // A bot caught on the deploy ramp must also release its bay slot.
      if(e.escort&&e.entering){e.entering=false;e.route=null}
      defeat(e);
    }
  },
  carrierContact,carrierGrab,consumeCarrierSpin:st=>{st.boss.grabSpin=npcSpinId},
  get grounded(){return !airborne},get player(){return player},get time(){return waterClock},damage:(x,z)=>damage(x,z,false,shieldSource('boss',x,z)),sound:(k,q,token=q)=>q?globalThis.joelAudio?.throwerCue?.(k,q,player,token):sound(k),health:()=>health,
  attacking:()=>attack>=.045,sliding:()=>slide>0,diving:()=>flight==='dive'};
// COMBAT-TEST 03 (chase.js): a long straight corridor pad for the Filter Works chase prototype, east of the boss pad. Opt-in only.
const chasePad={x:110,z:-70,w:9,d:130,h:.24,get testing(){return !!abilityTest},turf:'#c9b99a',...(isolatedGame?{saveKey:null}:{})};
const chaseStation=globalThis.createChase?.(chasePad);
if(chaseStation)platforms.push(chasePad);
const chaseEnv={get player(){return player},get time(){return waterClock},damage:(x,z)=>damage(x,z),sound:k=>sound(k),health:()=>health};
// v0.414 Filter Works campaign breach and catwalk chase (works-chase.js through greybox works.chaseTick).
// knock: the scripted burst bump, never a health loss. pain: exactly one hit from the hydraulic catch.
const worksEnv={get gravity(){return gravity},
  deckHit(){airborne=false;flight='ordinary';strike(.69);puff()},get player(){return player},get time(){return waterClock},damage:(x,z)=>damage(x,z),sound:k=>sound(k),health:()=>health,
  get grounded(){return !airborne},
  // The wall strike resolves in updateEnemies, before spinHits. Use the same
  // contact frames, but a held rotor from a previous patrol isn't a new blow.
  clawSpin(x,y,z){
    if(!health||dazed||corkscrew||flight!=='ordinary'||!spinContact()||spinHeld+rotorTime>spinDuration-.045)return false;
    const a={x:player.x,y:player.y+.63,z:player.z},dx=x-a.x,dy=y-a.y,dz=z-a.z,d=Math.hypot(dx,dz);
    if(d>=1.93||Math.abs(dy)>=1.08)return false;
    const blocks=pulseCandidates(a.x,a.z,2,2).filter(b=>b.kind!=='arenaClaw');
    return d<.01||pulseWall(a,dx/d,dy/d,dz/d,d,.04,blocks)>=d;
  },
  knock(vx,vz,up=3.4){if(!health)return;protection=Math.max(protection,3.4);launch(up,'hurt');player.vx=vx;player.vz=vz;daze(tumbleDuration)},
  capture(){
    resetMoves();stopPadSprint();plunge=impact=null;cancelPulse(true);daze(0);
    player.vx=player.vy=player.vz=0;flight='ordinary';airborne=false;grinding=false;
    edgeTurn=manualLook=0;targetAngle=angle;targetPitch=pitch;
  },
  spinFree(){
    attack=spinDuration;rotorTime=spinHeld=extraTurns=0;strike(.8);sound('spin');
  },
  down(){
    daze(tumbleDuration);tumble=false;player.face=-Math.PI/2;strike(.82);puff();
    angle=targetAngle=1.765;pitch=targetPitch=.115;
  },
  land(arena){
    resetMoves();daze(0);flight='ordinary';grace=.11;airborne=false;
    player.vx=player.vy=player.vz=0;player.face=-Math.PI/2;
    protection=arena?1.15:.32;
    edgeTurn=manualLook=0;targetAngle=angle;targetPitch=pitch;
  },
  pain(x,z){if(!health)return;protection=0;damage(x,z)},
  // A heavy landing nearby: lens kick and controller rumble only.
  rumble(force){if(health&&force>.12)strike(Math.max(hitPulse,force))},
  defeat:e=>defeat(e)};
let maxHealth=3;
let health=maxHealth, protection=0, collected=0, checkpoint=false;
const pickups=[];
function trail(home,points){
  for(const [x,y,z,move] of points)pickups.push({home,x,y,z,move,taken:false});
}
trail(platforms[0],[[-.85,.7,-1],[-.8,2.2,-3.6]]);
trail(platforms[1],[[-1.6,.7,-7]]);
trail(platforms[2],[[2,2.45,-4.55,'vault'],[2.7,2.7,-6.7],[2.7,4.9,-8,'doubleJump']]);
trail(platforms[5],[[0,1.4,-12],[0,4,-13,'stomp']]);
trail(platforms[6],[[-1,2.25,-17.5]]);
trail(platforms[18],[[-9.1,1.9,1],[-9.1,4,1,'wallKick'],[-9.1,6.4,1,'wallKick']]);
trail(platforms[17],[[-12,9.7,1]]);
trail(platforms[4],[[12,.7,0],[12,2.25,-4],[12,2.9,-11.5],[12,3.6,-21,'tripleJump'],
  [12,.7,-30,'sprint'],[12,3.8,-37,'megaJump'],[12,3.8,-47,'megaJump']]);
trail(platforms[21],[[-5.5,2.8,-15.5]]);
trail(platforms[20],[[-6.5,4.9,-20]]);
trail(platforms[19],[[-3.6,8.7,-26.2]]);
trail(pool,[[-3.6,-4.1,-31,'highDive'],[0,-2.25,-33,'dive'],[0,.1,-38]]);
trail(platforms[8],[[0,1,-44]]);
for(const b of platforms.slice(9,14))trail(b,[[b.x,b.h+.7,b.z]]);
trail(platforms[13],[[0,6.4,-79.5,'dash']]);
trail(platforms[15],[[-1,4.2,-86.5],[0,6.8,-93,'dash']]);
trail(platforms[16],[[0,3.85,-100]]);
trail(launchDeck,[[0,2.65,-116,'slide'],[0,1.1,-125,'grind'],[0,1.1,-132,'grind']]);
trail(lagoon,[[0,.74,-140,'skim'],[0,.74,-145,'skim'],[0,4.8,-151,'jet']]);
trail(arena,[[0,1,-159],[0,1,-165],[0,2.3,-169],[0,1,-175]]);
const total=pickups.length;
for(const [home,x,z] of [[platforms[6],.6,-17.5],[dock,2,-24],[platforms[8],3,-44]]){
  pickups.push({home,x,y:home.h+.8,z,heart:true,taken:false});
}
const healthMeter=document.querySelector('#health'), score=document.querySelector('#coins');
const healthArcs=healthMeter.querySelector('g');
let compassGoal=null,compassInZone=false;
function objectiveHud(){ 
  const next=demo.majorObjective?.(player,compassGoal)||null;
  const held=next===compassGoal&&compassInZone;
  compassInZone=(held||!airborne)&&!!next?.contains?.(player,held);
  compassGoal=next;
}
function clearObjectiveHud(){
  compassGoal=null;compassInZone=false;
  globalThis.joelObjectiveCompass?.clear();
}
// Health capacity is derived on entry and purchase. Only the park's claim is saved.
function syncVitality(inPark,lab=false){
  const limit=inPark&&greybox?.shop?.upgraded?4:3;
  if(!health||limit!==maxHealth)health=limit;
  maxHealth=limit;
  score.hidden=inPark||lab;
  updateHud();
}
const chat=document.querySelector('#shop-chat');
let devCounter=false;
let speaker=null,lines=[],lineIndex=0,upgradePage='capacity';
const upgradeMenu=document.querySelector('#upgrades'),upgradeRows=['capacity','regen','pulse'];
const regenRow=document.querySelector('#page-regen');
let upgradeList=[];
let storeBlend=0,storeHeading=0,waitForNeutral=false,storeAxis=false;
function clearShopInput(){
  // Preserve the current pad edge set. Clearing it would turn a held
  // Triangle into a second press and claim the selected offer on entry.
  physicalKeys.clear();keys.clear();padStop();gamepad.repeat=0;clearTouches();endLook();
  mouseSpin=false;jumpBuffer=0;
  cancelPulse();sprinting=running=false;sprintKick=0;
  player.vx=player.vz=0;
}
function showCoins(el,amount){
  el.textContent=String(amount);
  el.setAttribute('aria-label',amount+' coins');
}
function addPrice(el,amount){
  const price=document.createElement('span');
  price.className='shop-price';
  showCoins(price,amount);
  el.append(price);
}
function shopGuide(nav,action){
  const device=promptDevice();
  if(device==='touch')return '';
  const pad=device==='keyboard'?null:JoelControls.controlNames(device);
  const keys=JoelBindings.list('keyboard').use;
  const confirm=pad?.bottom||JoelBindings.keyName(keys.find(code=>!code.startsWith('Mouse'))||'Enter');
  return [nav,action&&confirm+' '+action,(pad?.right||'Esc')+' Back'].filter(Boolean).join('   ·   ');
}
function upgradeStatus(shop){
  return {
    capacity:shop.upgraded?'Owned':'Free',
    regen:shop.regen?'Owned':devCounter?'Free':!shop.regenAvailable||!shop.upgraded?'Locked':
      demo.wallet.regenPrice?'Buy':'Free',
    pulse:'Owned'
  };
}
function selectUpgrade(offer,focus=false){
  if(speaker!=='counter'||!upgradeList.includes(offer))return;
  const shop=demo.shop;
  upgradePage=offer;
  const status=upgradeStatus(shop);
  for(const id of upgradeList){
    const row=document.querySelector('#page-'+id);
    row.setAttribute('aria-pressed',String(id===offer));
    const badge=row.querySelector('b');
    badge.classList.toggle('shop-price',status[id]==='Buy');
    if(status[id]==='Buy')showCoins(badge,demo.wallet.regenPrice);
    else {badge.removeAttribute('aria-label');badge.textContent=status[id]}
  }
  const claim=document.querySelector('#up-claim');
  const price=offer==='regen'&&!devCounter?demo.wallet.regenPrice:0;
  const locked=['Locked','Owned'].includes(status[offer]);
  const missing=price-demo.wallet.balance;
  claim.disabled=locked||missing>0;
  claim.classList.toggle('short',!locked&&missing>0);
  claim.textContent=locked?status[offer]:missing>0?'Need '+missing+' more coins':price?'Buy':'Claim free';
  if(!claim.disabled&&price)addPrice(claim,price);
  showCoins(upgradeMenu.querySelector('.shop-wallet'),demo.wallet.balance);
  document.querySelector('#up-detail').textContent=offer==='pulse'?'Hold and release to fire a jet. Charge it for a stronger push.':
    offer==='capacity'?shop.upgraded?'Four health segments installed.':'Add a fourth health segment and refill your health.':
    status.regen!=='Locked'?'Restore one segment after 5 seconds out of combat, then one every 3 seconds.':'Claim your free health segment first.';
  document.querySelector('#up-guide').textContent=shopGuide('↑ ↓ Select',claim.disabled?'':price?'Buy':'Claim');
  if(focus){
    const row=document.querySelector('#page-'+offer);
    row.focus({preventScroll:true});
    if(upgradeMenu.scrollHeight>upgradeMenu.clientHeight)row.scrollIntoView({block:'nearest'});
  }
}
function moveUpgrade(dir){
  selectUpgrade(upgradeList[(upgradeList.indexOf(upgradePage)+dir+upgradeList.length)%upgradeList.length],true);
}
function closeChat(relock=false){
  if(!speaker)return;
  const counter=speaker==='counter';
  demo.shop.talking=speaker=null;
  chat.hidden=true;
  if(counter){
    upgradeMenu.close();
    if(devCounter){
      devCounter=false;gamepad.repeat=.28;devTools.open=true;devUpgrades.focus({preventScroll:true});return;
    }
    clearShopInput();waitForNeutral=true;
    if(relock)captureMouse();
  }
}
function canTalk(){
  return health&&!scout&&!paused&&!fitting&&!airborne&&!attack&&!slide&&!hero&&!dazed&&flight==='ordinary'&&demo?.shop?.at?.(player);
}
function inConversation(){
  if(devCounter)return playablePark&&paused&&pauseMenu.open&&demo===greybox&&!!health&&!deathRun;
  const near=canTalk();
  return speaker==='Pip'||speaker==='Bolt'?near==='Pip'||near==='Bolt':!!near&&speaker===near;
}
// Preserve the saved merchant ID and the shared conversation's turn order.
function shopName(id){return id}
function showLine(){
  const [who,text]=lines[lineIndex];
  demo.shop.talking=who;
  chat.classList.toggle('pip',who==='Pip');
  document.querySelector('#shop-label').textContent=who==='Pip'?'SWIM SUPPLIES':'UPGRADES';
  document.querySelector('#shop-who').textContent=shopName(who);
  document.querySelector('#shop-line').textContent=text;
  document.querySelector('#shop-next').textContent=lineIndex+1<lines.length?'Next':'Got it';
  chat.hidden=false;
}
function showChat(id){
  const shop=demo.shop;
  speaker=id;lineIndex=0;
  if(id==='counter'){
    storeAxis=true;shop.talking=id;
    if(!devCounter){
      clearShopInput();releaseMouse();
      storeHeading=player.y>19?shop.terrace.room.yaw:shop.row[1].angle;
    }
    const showRegen=devCounter||shop.regenAvailable||shop.regen;
    upgradeList=upgradeRows.filter(id=>id!=='regen'||showRegen);
    if(showRegen)document.querySelector('#page-capacity').after(regenRow);
    else regenRow.remove();
    upgradeMenu.showModal();
    const preferRegen=shop.upgraded||(!devCounter&&player.y>19&&shop.terrace.inside(player));
    upgradePage=showRegen&&preferRegen&&!['Owned','Locked'].includes(upgradeStatus(shop).regen)?'regen':'capacity';
    selectUpgrade(upgradePage,true);return;
  }else if(id==='Rivet'){
    lines=[['Rivet',shop.terraceGreeted?'Come on in!':
      'Thanks for the rescue! I’m Rivet. Step inside for an upgrade.']];
    if(!shop.greet(player))lines.push(['Rivet','I couldn’t save our introduction.']);
  }else{
    const first=!shop.greeted;
    const pip=['Pip',first?'Thanks for getting us out, Joelbot! Step onto the mat in Swim Supplies to try on a new outfit.':'Step onto the mat inside Swim Supplies to change your outfit.'];
    const bolt=['Bolt',shop.upgraded?'Your fourth health segment is looking good, Joelbot!':'Head inside Upgrades to claim your free fourth health segment at the counter!'];
    lines=id==='Pip'?[pip,bolt]:[bolt,pip];
    if(!shop.greet(player))lines.push(['Bolt','We couldn’t save this visit. You can still use both shops.']);
  }
  clearTouches();padStop();jumpBuffer=0;showLine();releaseMouse();
}
function answerChat(){
  if(!speaker||!inConversation()){closeChat();return}
  if(speaker!=='counter'){
    if(++lineIndex<lines.length)showLine();else closeChat();
    return;
  }
  const before=demo.wallet.balance;
  if(['Owned','Locked'].includes(upgradeStatus(demo.shop)[upgradePage])||
     upgradePage==='regen'&&!devCounter&&before<demo.wallet.regenPrice)return;
  if(!demo.shop.claim(player,upgradePage,devCounter)){
    document.querySelector('#up-detail').textContent='Couldn’t save your upgrade. Please try again.';
    return;
  }
  if(upgradePage==='capacity')syncVitality(true);
  coinBalanceChanged('park',demo.wallet.balance,demo.wallet.balance-before);
  sound('heart');selectUpgrade(upgradePage,true);
}
if(chat){
  for(const key of upgradeRows){
    const row=document.querySelector('#page-'+key);
    row.onclick=()=>selectUpgrade(key,true);
    row.onfocus=()=>{if(key!==upgradePage)selectUpgrade(key)};
  }
  regenRow.remove();
  upgradeMenu.oncancel=e=>{e.preventDefault();if(upgradeMenu.open)dismissShop()};
  document.querySelector('#up-back').onclick=document.querySelector('#up-exit').onclick=()=>closeChat(true);
  document.querySelector('#up-claim').onclick=answerChat;
  document.querySelector('#shop-next').onclick=answerChat;
}
// Offset each cut half a gap from its radial axis. A corner centre is
// one fillet radius inside that cut and one radius from the circular edge.
function healthWedge(count){
  const outer=114.5,inner=59.5,halfGap=9.3,fillet=10;
  const angle=2*Math.PI/count,c=Math.cos(angle),s=Math.sin(angle);
  function corner(radius,centreRadius){
    const y=halfGap+fillet,x=Math.sqrt(centreRadius*centreRadius-y*y);
    return {cut:[x,halfGap],rim:[radius*x/centreRadius,radius*y/centreRadius]};
  }
  const a=corner(outer,outer-fillet),b=corner(inner,inner+fillet);
  const opposite=([x,y])=>[c*x+s*y,s*x-c*y];
  const round=' A'+fillet+' '+fillet+' 0 0 1 ';
  return 'M'+a.rim+' A'+outer+' '+outer+' 0 0 1 '+opposite(a.rim)+
    round+opposite(a.cut)+' L'+opposite(b.cut)+round+opposite(b.rim)+
    ' A'+inner+' '+inner+' 0 0 0 '+b.rim+round+b.cut+' L'+a.cut+round+a.rim+' Z';
}
function updateHud(){
  // Upper right empties first. Only rebuild geometry on a capacity change.
  if(healthArcs.childElementCount!==maxHealth){
    const arc=healthWedge(maxHealth);
    healthArcs.replaceChildren();
    for(let i=0;i<maxHealth;i++){
      const path=document.createElementNS(healthMeter.namespaceURI,'path');
      path.setAttribute('d',arc);
      path.setAttribute('transform','rotate('+i*360/maxHealth+')');
      healthArcs.append(path);
    }
  }
  for(let i=0;i<maxHealth;i++)healthArcs.children[i].classList.toggle('lit',i<health);
  healthMeter.setAttribute('aria-label',health+' of '+maxHealth+' health');
  if(!score.hidden)score.textContent=collected+' / '+total+' coins';
}
// Remember moves through their follow-through, even after landing.
const recentMoves=new Map();
function mark(move){recentMoves.set(move,waterClock+1.4)}
function trackMoves(){
  if(slide>0)mark('slide');
  if(grinding)mark('grind');
  if(skim>0)mark('skim');
  if(sprinting&&!airborne&&Math.hypot(player.vx,player.vz)>6)mark('sprint');
  if(vault)mark('vault');
  if(flight==='kick')mark('wallKick');
  if(flight==='double')mark('doubleJump');
  if(flight==='dash')mark('dash');
  if(combo===3&&airborne)mark('tripleJump');
  if(mega&&flight==='rebound')mark('megaJump');
  if(plunge){
    mark('dive');
    if(plunge.depth>5)mark('highDive');
  }
}
function pickupGap(item){
  const dy=item.y-player.y;
  return Math.hypot(item.x-player.x,Math.max(0,.32-dy,dy-1.24),item.z-player.z);
}
// Presentation only. Report a committed change with its resulting balance.
// Loads, checkpoint restores and scope changes are never transactions.
let coinChange=null;
function coinBalanceChanged(scope,balance,delta){
  if(!Number.isSafeInteger(delta)||!delta||!Number.isSafeInteger(balance)||balance<0)return;
  coinChange={scope,balance,delta};
}
function takeToken(token){
  if(token.taken)return;
  token.taken=true;token.pickedAt=waterClock;
  if(!token.tutorial&&!token.land)demo.count++; // Another land's bonus is purse only.
  if(demo.greybox){
    // Read the same physical bits as the tutorial completion tally, only
    // on pickup. The park counter already includes arriving boss coins.
    if(token.tutorial){
      let earned=0;
      for(const c of demo.tokens)if(c.tutorial&&c.taken)earned++;
      coinBalanceChanged('tutorial',earned,1);
    }else coinBalanceChanged('park',demo.wallet.balance,1);
    // Flights were committed at launch. Summit rides already batch saves.
    if(!token.summit&&demo.tokens.includes(token))demo.parkSave.save();
  }
  sound('coin');
}
function rideTokens(r){
  const hop=r.hop;
  if(!r.prevLift&&r.lift){sound('jump');splash(.36,player.y)}
  // Helmet meets the roof, then the seat meets the water.
  if(hop?.bumped&&!hop.rang){hop.rang=true;hitPulse=.42;sound('land');sound('shield')}
  if(r.prevLift&&!r.lift){
    splash(hop?.bumped?1.15:.72,player.y);
    if(hop?.bumped){hitPulse=.3;sound('splash')}
  }
  if(r.leg!=='a'&&r.leg!=='b'||!(r.s>r.prevS))return;
  for(const c of demo.orange.coins){
    if(c.taken||c.summit!==r.leg||c.s<=r.prevS||c.s>r.s)continue;
    const t=(c.s-r.prevS)/(r.s-r.prevS);
    const lane=r.prevLane+(r.lane-r.prevLane)*t;
    const lift=r.prevLift+((r.lift||0)-r.prevLift)*t;
    if(Math.abs(lane-c.lane)<.48&&Math.abs(lift-(c.high?1.22:0))<.56){
      takeToken(c);r.bankCoins=true;
    }
  }
}
// These nodes are fixed in the page; MediaQueryList.matches remains live
// across orientation and viewport changes without allocating a query per step.
const collectLandTitle=document.querySelector('#land-title'),collectSplashTitle=document.querySelector('#splash-title');
// The lossless Canyon-only artwork is 1.9 MB. Warm it on the long Summit
// ride, with the original PNG retained as a decode/network fallback.
const canyonTitleArt=collectLandTitle?.querySelector('img');
let canyonTitleWarmed=false;
function warmCanyonTitle(){
  if(!canyonTitleArt||canyonTitleWarmed)return;
  canyonTitleWarmed=true;
  canyonTitleArt.addEventListener('error',()=>{if(canyonTitleArt.dataset.fallback)canyonTitleArt.src=canyonTitleArt.dataset.fallback},{once:true});
  canyonTitleArt.src=canyonTitleArt.dataset.src;
}

// Snacks are transient. Never share a slot or a timer with puzzle cargo.
const snacks={held:null,drops:[]};
const foodCounters=['burger','ice cream','drink'].map((kind,i)=>({kind,x:-80+i*11.3}));
function snackTarget(){
  if(!demo?.greybox||!demo.active||demo.carrying||demo.transfer||demo.buttonPress||demo.opening?.playing||
     flight!=='ordinary'||onLadder||grinding||grip||vault||!health||pulse.source)return;
  const x=player.x-demo.origin,z=player.z;
  if(snacks.held){
    const bin=demo.bins.find(b=>Math.abs(player.y-b.y)<.45&&Math.hypot(b.x-player.x,b.z-z)<1.7);
    if(bin)return {action:'use',label:'Discard '+snacks.held.kind,kind:snacks.held.kind,anchor:bin,bin};
  }else if(Math.abs(player.y-8)<.28&&z>=-53.81&&z< -52.02){
    const stall=foodCounters.find(q=>Math.abs(x-q.x)<2.38);
    if(stall)return {action:'use',label:'Grab '+(stall.kind==='ice cream'?'an ':'a ')+stall.kind,kind:stall.kind,
      anchor:{x:demo.origin+stall.x,y:8,z:-53.97,promptLift:1.72}};
  }
}
function useSnack(){
  const q=snackTarget();
  if(!q||!useOffer?.snack||q.kind!==useOffer.kind||!!q.bin!==!!useOffer.bin)return false;
  if(q.bin)dropSnack(q.bin);
  else snacks.held={kind:q.kind,age:0,bites:0,lift:0};
  useOffer=null;useChip.hide(performance.now(),true);
  return true;
}
function clearSnacks(){snacks.held=null;snacks.finish=null;snacks.drops.length=0}
function dropSnack(bin){
  const f=snacks.held;if(!f)return;
  snacks.held=null;
  const a=player.face+.68,start=f.hand||{x:player.x,y:player.y+.72,z:player.z};
  let end=bin&&{x:bin.x,y:bin.y+.91,z:bin.z};
  if(!end){
    // Shorten the throw at solid walls. Query the actual deck only on release.
    for(const d of [1.58,1.05,.55,0]){
      const x=player.x+d*Math.sin(a),z=player.z+d*Math.cos(a);
      if(d&&(!throwRoom(x,player.y+.12,z)||!throwRoom((x+player.x)/2,player.y+.12,(z+player.z)/2)))continue;
      end=deathFloor(x,z,player.y,7);
      if(end)break;
    }
    if(end)end.y+=f.kind==='drink'?.094:f.kind==='burger'?.127:.074;
    else end={x:start.x,y:player.y-5,z:start.z,water:true};
  }
  const v=bin?4.4:3.25,t=(v+Math.sqrt(Math.max(0,v*v+36*(start.y-end.y))))/18;
  if(snacks.drops.length>=3)snacks.drops.shift();
  snacks.drops.push({kind:f.kind,bites:f.bites,start,end,t,age:0,bin:!!bin,life:t+((bin||end.water) ? .12 : 3.2)});
}
function tickSnacks(dt){
  if(!demo?.greybox||!demo.active||!health){clearSnacks();return}
  if(speaker||fitting||scout||paused)return;
  for(let i=snacks.drops.length-1;i>=0;i--){
    const d=snacks.drops[i];if((d.age+=dt)>=d.life)snacks.drops.splice(i,1);
  }
  if(snacks.finish){
    const end=snacks.finish;
    end.release-=dt;
    if(end.release<=0||attack||dazed||demo.carrying||demo.transfer||flight!=='ordinary'||onLadder||grip||vault||grinding||demo.sliding||demo.ride||pulse.source||snacks.held)snacks.finish=null;
  }
  const f=snacks.held;if(!f)return;
  if(demo.carrying||demo.transfer||demo.sliding||demo.spares?.rider||demo.palm?.raft?.mounted||demo.ride||demo.launch||demo.transit||
     demo.wing?.ride||demo.ascent||demo.buttonPress||onLadder||grip||vault||chute||grinding||clawOwnsPlayer()||
     flight==='float'||flight==='submerged'||flight==='dive'||demo.opening?.playing){dropSnack();return}
  f.age+=dt;
  const phase=f.age%3.9;
  f.lift=smooth((phase-2.61)/.48)*smooth((3.86-phase)/.47);
  f.bites=Math.floor((f.age+.55)/3.9);
  if(f.bites>=3){snacks.finish={kind:f.kind,lift:f.lift,release:.32};snacks.held=null}
}

// Loose park equipment, never part of a token mask, a checkpoint or the collision grid.
// Coordinates are local to Splash Heights. The case origin is the centre of its heart.
const repairKits=greybox?[
  [-101.7,greybox.heights.plaza,-4.25,.48],     // Public landing before the staff grille
  [-107.5,greybox.hillside.serviceApron[1].h,-47,-.42], // East of the lower lift
  [57.25,greybox.corridor.court.h,21.25,-.85]   // North plate at the Works turn
].map(([x,floor,z,kitYaw])=>({x:greybox.origin+x,y:floor+.34,z,floor,kitYaw,park:true,heart:true,taken:false})):[];
function resetRepairKits(){
  for(const kit of repairKits){kit.taken=false;kit.cooldown=0;kit.pickedAt=undefined}
}
function takeHeart(item){
  if(health<=0||health>=maxHealth)return false;
  health++;sound('heart');item.cooldown=15;
  return true;
}
function collectRepairs(dt){
  for(const kit of repairKits){
    if(kit.taken){
      if((kit.cooldown-=dt)<=0)kit.taken=false;
      continue;
    }
    const dx=player.x-kit.x,dz=player.z-kit.z;
    if(dx*dx+dz*dz>=1||Math.abs(player.y-kit.floor)>.12)continue;
    if(airborne||flight!=='ordinary'||scout||fitting||speaker||padInTransit()||
       demo.canyon.inside||demo.evac.pending||demo.tutorial?.arenaControl.active||demo.spares?.rider)continue;
    if(takeHeart(kit)){
      kit.taken=true;kit.pickedAt=waterClock;updateHud();
    }
  }
}
function souvenirTarget(){
  if(isolatedGame||demo!==greybox||!health||paused||scout||fitting||speaker||airborne||
     attack||slide||hero||dazed||flight!=='ordinary')return null;
  return demo?.souvenir.target(player);
}
function collect(dt){
  useOffer=null;
  if(demo?.club?.inside){
    if(compassGoal)clearObjectiveHud();
    if(flight==='ordinary'){
      const stall=!demo.carrying&&demo.club.stallTarget(player);
      const anchor=stall||demo.club.deckTarget(player);
      if(anchor)useOffer={action:'use',label:stall?'Wardrobe':'Change track',anchor};
    }
    return;
  }
  if(labOn||bowlLab?.active)return;
  if(demo?.active){
    if(demo?.mine?.station){useOffer=mineOffer();return}
    if(demo===greybox)collectRepairs(dt);
    if(demo.land)for(const token of demo.tokens){
      if(!token.summit&&!token.taken&&Math.abs(token.x-player.x)<=1.2&&Math.abs(token.z-player.z)<=1.2&&pickupGap(token)<1.19)takeToken(token);
    }
    const title=demo.greybox?'':demo.count+' / '+(demo.total??demo.coins.length);
    if(score.textContent!==title)score.textContent=title;
    const fleet=demo.spares;
    const ringEligible=fleet&&(flight==='ordinary'||flight==='float')&&!airborne&&!scout&&!demo.opening?.playing;
    const nearbyRing=ringEligible&&!fleet.rider?fleet.nearest(player,waterClock,flight==='float'):null;
    const rafting=ringEligible&&(fleet.rider||nearbyRing);
    objectiveHud();
    if(!speaker&&!demo.opening?.playing){
      const shopTarget=demo.shop?.at?.(player);
      const service=demo.service;
      let offer=shopTarget?{action:'use',ready:true,label:shopTarget==='counter'?'Upgrades':'Talk to '+shopName(shopTarget)}:
        nearbyRing?{action:'use',ready:true,label:'Board raft',ring:nearbyRing}:
        rafting?null:demo.interaction?.(player);
      if(service&&!shopTarget&&!rafting){
        if(service.ownsPlug()){
          const socket=service.outlet;
          const near=Math.abs(player.y-service.cableFloor)<.65&&Math.hypot(player.x-socket.x,player.z-socket.z)<1.85;
          offer={action:'use',label:'Plug in the short cable',ready:near&&!!service.reaches,anchor:socket};
        }else if(!demo.carrying&&service.canTake(player)){
          const anchor=service.plugAt()||service.bank;
          offer={action:'use',label:'Take the short cable',ready:true,anchor};
        }
      }
      if(!offer?.ready&&!shopTarget&&!rafting){
        const snack=snackTarget();
        if(snack)offer={...snack,ready:true,snack:true};
      }
      if(demo.summitAscent&&!demo.carrying&&!snacks.held)offer=demo.summitAscent.offer(player)??offer;
      const gift=souvenirTarget();
      if(gift)offer={action:'use',label:demo.parkSave.robotopiaCap?'Wardrobe':'Claim Robotopia cap',anchor:gift,ready:true};
      if(demo.mine&&demo.canyon.inside)offer=mineOffer()??offer;
      if(offer?.ready){
        const merchant=shopTarget&&shopTarget!=='counter'?demo.shop?.merchants?.find(m=>m.name===shopTarget):null;
        if(offer.ring){
          // The board action and glyph refer to the same selected ring.
          const q=fleet.position(nearbyRing,waterClock);
          offer.anchor={x:demo.origin+q.x,y:q.y,z:q.z,promptLift:.75};
        }else if(merchant){
          const q=merchant.pose?.()||merchant;
          offer.anchor={x:demo.origin+q.x,y:q.y??player.y,z:q.z,promptLift:1.75};
        }else if(shopTarget==='counter'){
          const upper=demo.shop.terrace?.open(player)&&demo.shop.terrace.inside(player);
          const q=upper?demo.shop.terrace.point(0,-3.32):demo.shop.row[1].point(0,-4.57);
          offer.anchor={x:demo.origin+(upper?q.x:q[0]),y:upper?20:8,z:upper?q.z:q[1],promptLift:upper?1.75:2.0};
        }else if(offer.wardrobe&&demo.shop?.target){
          offer.anchor={...demo.shop.target,y:player.y,promptLift:.65};
        }
        useOffer=offer;
      }
    }
    if(demo.land){
      const titleCard=collectLandTitle,splashCard=collectSplashTitle;
      if(titleCard){
        const show=demo.arrival>0&&demo.banner==='canyon';
        if(show||!demo.greybox||demo.sliding?.orange||demo.parkSave?.testing==='orange')warmCanyonTitle();

        if(show&&titleCard.hidden)titleCard.setAttribute('data-park',demo.greybox?'greybox':'legacy');
        if(titleCard.hidden===show)titleCard.hidden=!show;
      }
      if(splashCard){
        const show=demo.arrival>0&&demo.banner==='splash';
        if(splashCard.hidden===show)splashCard.hidden=!show;
      }
    }
    return;
  }
  trackMoves();
  for(const item of pickups){
    if(item.taken){
      if(item.heart&&(item.cooldown-=dt)<=0)item.taken=false;
      continue;
    }
    const distance=Math.hypot(player.x-item.x,player.y+.68-item.y,player.z-item.z);
    const ready=!item.move||recentMoves.get(item.move)>=waterClock;
    // A vertical capsule covers glancing contact with the boots or helmet.
    const gap=pickupGap(item);
    const inReach=item.heart?distance<1:gap<(item.move||item.home===pool?1.49:1.19);
    if(ready&&inReach){
      if(item.heart){
        if(!takeHeart(item))continue;
      }else{
        collected++;sound('coin');
        score.animate?.([{transform:'scale(1.14)',color:'#ffda45'},{transform:'scale(1)',color:'#fff'}],
          {duration:205,easing:'ease-out'});
      }
      item.pickedAt=waterClock;
      item.taken=true;
      updateHud();
    }
  }
}
// Only ordinary pursuers use this leash. Escorts and stationary throwers
// have their own targeting and firing rules.
const noticeRange=12,releaseRange=16;
const sightRooms=new WeakMap();
function clearPursuit(e,d){
  const h=e.home,eye=e.y+.55;
  let room=sightRooms.get(h);
  // The opening ring can be assembled around a new centre on a replay.
  // Cache local solids, but always read door state and shape live.
  if(!room||room.x!==h.x||room.z!==h.z||room.count!==platforms.length){
    const blocks=platforms.filter(b=>!b.oneWay&&!b.radius&&b.car===undefined&&
      Math.abs(b.x-h.x)<=(h.w+b.w)/2+.2&&Math.abs(b.z-h.z)<=(h.d+b.d)/2+.2&&
      (b.topAt||b.h>eye)&&b.h-(b.thickness||1.6)<eye);
    room={x:h.x,z:h.z,count:platforms.length,blocks};
    sightRooms.set(h,room);
  }
  const dx=player.x-e.x,dz=player.z-e.z;
  for(const b of room.blocks){
    if(b.broken||eye<=b.h-(b.thickness||1.6)||(!b.topAt&&eye>=b.h))continue;
    // Intersect the whole pursuit segment, including thin shutters.
    const x=b.x-e.x,z=b.z-e.z,w=b.w/2+.16,l=b.d/2+.16;
    if((!dx&&Math.abs(x)>w)||(!dz&&Math.abs(z)>l))continue;
    const lo=Math.max(0,dx?x/dx-w/Math.abs(dx):0,dz?z/dz-l/Math.abs(dz):0);
    const hi=Math.min(1,dx?x/dx+w/Math.abs(dx):1,dz?z/dz+l/Math.abs(dz):1);
    if(lo>hi)continue;
    if(!b.contains&&!b.topAt)return false;
    const steps=Math.max(1,Math.ceil((hi-lo)*d/.14));
    for(let i=0;i<=steps;i++){
      const t=lo+(hi-lo)*i/steps,X=e.x+dx*t,Z=e.z+dz*t;
      if(inBounds(b,X,Z)&&(!b.topAt||b.topAt(X,Z)>eye))return false;
    }
  }
  return true;
}

function starterGrace(e){
  return (e.ring?.46:.62)+e.delay;
}

// Plaza flyers ride above a grounded Spin. They stop, flash the usual alert ring, then dive along a fixed
// line. The dive and a Pulse both bring the hull down into reach.
const starterHover=1.55;
function hoverStarter(e,dt){
  const low=e.swoop>0;
  const y=e.home.h+(low?.04:starterHover+.15*Math.sin(waterClock*3.4+e.delay*9));
  e.y+=(y-e.y)*(1-Math.exp(-(low?9:3.4)*dt));
}
function flyStarter(e,dt,range,walk,crew=greybox.starters){
  e.rest=Math.max(0,e.rest-dt);
  if(!e.hunting){e.swoop=0;e.windup=false;return false}
  if(e.swoop>0){
    const x=e.x+6.3*dt*e.diveX,z=e.z+6.3*dt*e.diveZ;
    e.swoop-=dt;
    if(walk(e.x,e.z,x,z)){e.x=x;e.z=z;e.travel+=6.3*dt}else e.swoop=0;
    if(e.swoop<=0){e.swoop=0;e.rest=2.1}
    return true;
  }
  const dx=player.x-e.x,dz=player.z-e.z;
  if(e.windup){
    e.heading=Math.atan2(dx,dz);e.alert=Math.max(0,e.alert-dt);
    if(!e.alert){e.windup=false;e.swoop=.95;e.diveX=Math.sin(e.heading);e.diveZ=Math.cos(e.heading)}
    return true;
  }
  if(e.alert||e.starterIndirect)return false;
  if(!e.rest&&range<4.6&&player.y<e.home.h+1.3&&
    !crew.some(q=>q!==e&&!q.dead&&(q.windup||q.swoop>0))){
    e.windup=true;e.alert=.56;sound('rail');return true;
  }
  // Hang back between dives instead of parking overhead.
  if(range<3.4){e.heading=Math.atan2(dx,dz);return true}
  return false;
}
// Only one plaza thrower winds up at a time. It holds its ground in range and backs off when crowded.
function lobStarter(e,dt,range,walk){
  const gun=e.escortGun,evac=greybox.evac,idle=e.state==='idle';
  gun.active=true;
  if(idle&&!gun.projectiles.length){gun.pad.x=player.x;gun.pad.z=player.z}
  e.shotClear=e.hunting&&e.sight&&range<15&&waterClock>=evac.nextLob;
  gun.update(e,dt,throwerEnv);
  if(idle&&e.state==='aim')evac.nextLob=waterClock+1.6;
  if(e.stun||e.state!=='idle')return true;
  if(!e.hunting||e.alert||!e.sight||range>=13)return false;
  if(range<3.6&&range>.01){
    const s=2*dt/range,x=e.x+(e.x-player.x)*s,z=e.z+(e.z-player.z)*s;
    if(walk(e.x,e.z,x,z)){e.travel+=2*dt;e.x=x;e.z=z}
  }
  return true;
}
const specialStarter=e=>e.kind==='flyer'||e.kind==='thrower';
const starterPace={thrower:3.2,armour:4,flyer:4.6};

// One plaza group is always on its way. It keeps the call until its last bot falls. Then the call passes to
// whichever group is already chasing, or after a short beat to the nearest one left, however far away it is.
// Called bots walk in from where they stand, under the same limits as any other chase.
let plazaCall={group:-1,at:0,reset:-1};
function calledGroup(){
  const evac=greybox.evac;
  if(plazaCall.reset!==resetId)plazaCall={group:-1,at:0,reset:resetId};
  if(greybox.opening?.playing||!greybox.inPlaza(player))return -1;
  return chooseCalledGroup(greybox.starters,evac,plazaCall,player,waterClock);
}
// Keep the live call without allocating two filtered arrays.
// If the existing call survives, the other distances are irrelevant.
function chooseCalledGroup(starters,evac,call,player,clock){
  for(const e of starters)if(e.group===call.group&&evac.remaining(e))return call.group;
  let anyChasing=false,bestAny=Infinity,bestChasing=Infinity,nearest=-1,nearestChasing=-1;
  for(const e of starters){
    if(!evac.remaining(e))continue;
    const x=e.dead?e.home.x+e.dx:e.x,z=e.dead?e.home.z+e.lane:e.z,gap=(player.x-x)**2+(player.z-z)**2;
    if(gap<bestAny){bestAny=gap;nearest=e.group}
    if(e.hunting&&!e.dead){
      anyChasing=true;
      if(gap<bestChasing){bestChasing=gap;nearestChasing=e.group}
    }
  }
  if(call.group>=0){call.group=-1;call.at=clock+.6}
  if(!anyChasing&&clock<call.at)return -1;
  const next=anyChasing?nearestChasing:nearest;
  if(next>=0)call.group=next;
  return call.group;
}

function updatePlazaStarter(e,dt,pack){
  if(!dt){retireStarter(e);return}
  const evac=greybox.evac;
  if(!pack||greybox.opening?.playing||!evac.remaining(e)){greybox.bruiser.cancelRoute(e);return}
  if(e.dead){
    placeStarter(e,e.ring?greybox.origin:e.home.x,e.ring?46.71:e.home.z);
    e.wakeAt=e.safeUntil=waterClock+starterGrace(e);
  }
  // A thrower's controller runs its own stagger clocks.
  if(!e.escortGun){
    e.brace=Math.max(0,e.brace-dt);
    e.laugh=Math.max(0,e.laugh-dt);
    e.stun=Math.max(0,e.stun-dt);
  }
  if(e.stun&&(e.swoop>0||e.windup)){e.swoop=0;e.windup=false;e.rest=2.1}
  if(waterClock<e.wakeAt||!e.escortGun&&(e.brace||e.laugh||e.stun))return;
  if(e.kind==='flyer')hoverStarter(e,dt);

  const homeX=e.home.x+e.dx,homeZ=e.home.z+e.lane;
  const range=Math.hypot(player.x-e.x,player.z-e.z);
  const height=player.y-e.home.h;
  const {starterWalk:walk,starterRoute:route,cancelRoute,routePending}=greybox.bruiser;
  const eligible=range<(e.hunting?33:22)&&Math.hypot(player.x-homeX,player.z-homeZ)<29&&
    height>=-.18&&height<(airborne?2.7:.48);
  e.routeAt-=dt;
  if(e.routeAt<=0){
    // Reserve the small remote summons budget for offscreen groups. A bot Joelbot actually
    // approaches can join immediately, even if another group is already on its way.
    // Local sight, vertical and home-area limits, individual alert cues and the shared path
    // budget still apply; there is no numerical cap on nearby pursuers.
    const remoteRoom=pack.hunting<5&&(specialStarter(e)?pack.special<2:pack.hunting-pack.special<(e.ring?4:3));
    const canEngage=e.hunting||eligible||waterClock>=evac.nextAlert&&remoteRoom;
    const summoned=pack.regroup||e.group===pack.called;
    const sight=(summoned||eligible)&&canEngage&&clearPursuit(e,range);
    const visible=sight&&walk(e.x,e.z,player.x,player.z);
    // The sight cache only covers the home area. Beyond it a called thrower needs a clear walk before it stops to aim.
    e.sight=visible||sight&&(eligible||inBounds(e.home,player.x,player.z)&&inBounds(e.home,e.x,e.z));
    e.routeAt=e.hunting?.19:.24;
    if(visible||eligible&&sight||summoned&&canEngage){
      if(!e.hunting){
        e.hunting=true;e.returning=false;e.trail=[];e.goal=null;cancelRoute(e);
        e.alert=e.ring?.40:.46;
        e.safeUntil=waterClock+e.alert;
        pack.hunting++;if(specialStarter(e))pack.special++;
        evac.nextAlert=waterClock+(e.ring?.16:.31);
      }
      e.followUntil=waterClock+1.95;
      e.lastSeenX=player.x;e.lastSeenZ=player.z;
      if(visible){e.trail=[];e.goal=null;cancelRoute(e)}
      else if(!e.goal||Math.hypot(e.goal.x-player.x,e.goal.z-player.z)>1.45){
        // Share a search budget so a whole group cannot rebuild paths
        // on the same frame. Keep following any still-valid waypoints.
        if(waterClock>=evac.nextRoute){
          const goal={x:player.x,z:player.z};
          if(route(e,goal)){e.goal=goal;evac.nextRoute=waterClock+.095}
        }
      }
      e.starterIndirect=!visible;
    }else if(e.hunting&&waterClock>=e.followUntil){
      e.hunting=false;e.returning=true;e.trail=[];e.goal=null;cancelRoute(e);pack.hunting--;if(specialStarter(e))pack.special--;
    }
  }
  if(e.kind==='flyer'&&flyStarter(e,dt,range,walk)||e.escortGun&&lobStarter(e,dt,range,walk))return;
  if(!e.hunting&&!e.returning)return;
  const next=e.trail.at(-1);
  if(e.hunting&&e.starterIndirect&&!next&&!routePending(e))return;
  const targetX=next?.[0]??(e.hunting?e.lastSeenX:homeX);
  const targetZ=next?.[1]??(e.hunting?e.lastSeenZ:homeZ);
  const dx=targetX-e.x,dz=targetZ-e.z,distance=Math.hypot(dx,dz);
  if(distance<.025){
    if(next)e.trail.pop();
    else if(e.returning)e.returning=false;
    return;
  }
  e.heading=Math.atan2(dx,dz);
  e.alert=Math.max(0,e.alert-dt);
  if(e.alert)return;
  const stride=Math.min(distance,dt*(e.hunting?starterPace[e.kind]??5.1:3.05));
  let nx=e.x+dx*stride/distance,nz=e.z+dz*stride/distance;
  let sideClear=false;
  if(e.hunting&&!next&&range>1.3){
    // Pass on open ground, with a deterministic choice of side. Narrow
    // walkways continue to use the same fitted route and step clearance.
    const neighbor=greybox.starters.find(q=>q!==e&&!q.dead&&Math.abs(q.x-nx)<=1.06&&Math.abs(q.z-nz)<=1.06&&Math.hypot(q.x-nx,q.z-nz)<1.06);
    if(neighbor){
      const side=(e.group-neighbor.group||e.bit-neighbor.bit)<0?-1:1;
      const x=nx+side*dz/distance*dt*1.45,z=nz-side*dx/distance*dt*1.45;
      if(walk(e.x,e.z,x,z)){nx=x;nz=z;sideClear=true}
    }
  }
  if(!sideClear&&!walk(e.x,e.z,nx,nz)){
    if(e.returning&&waterClock>=evac.nextRoute){
      if(route(e,{x:homeX,z:homeZ},'return'))evac.nextRoute=waterClock+.095;
    }else if(e.hunting&&e.starterIndirect)e.goal=null;
    return;
  }
  e.travel+=Math.hypot(nx-e.x,nz-e.z);e.x=nx;e.z=nz;
}

function updateEnemies(dt){
  let starters=null;
  if(dt&&greybox.active&&greybox.evac.startersPending){
    starters={regroup:greybox.inPlaza(player)&&greybox.evac.lastStand(),called:calledGroup(),hunting:0,special:0};
    for(const e of greybox.starters)if(e.hunting&&!e.dead){
      starters.hunting++;if(specialStarter(e))starters.special++;
    }
  }
  const roster=greybox?.active&&greybox.roster;
  if(roster&&dt)roster.tick(dt,rosterEnv);
  for(const e of enemies){
    // Seated tutorial actors already have a pose. Only sample their path on
    // reset or release, and never advance a yard bomb on a different map.
    if(e.tutorial&&(!greybox.active||e.dead||dt&&!e.entrance.released))continue;
    if(e.roster){
      if(!roster)continue;
      if(!dt){roster.place(e,resetId,waterClock);continue}
      // Far away costs one distance test. The bot keeps its place and its state.
      if(!e.escortGun?.projectiles.length&&(e.dead||!roster.awake(e,player)&&!pulseShove.has(e)))continue;
    }
    if(e.escortGun?.active){
      e.escortGun.stepProjectiles(dt,throwerEnv);
      if((e.dead||!e.station)&&!e.escortGun.projectiles.length)e.escortGun.active=false;
    }
    if(pulseShove.size&&staggerPulse(e,dt))continue;
    if(dt&&!e.dead&&!e.cleared&&!e.entering&&
      (e!==throwerStation?.enemy||throwerStation.active)&&updateWaterDefeat(e))continue;
    if(e.roster){roster.update(e,dt,player,rosterEnv);continue}
    if(!e.escort&&!e.starter&&e.kind==='thrower'){throwerStation.update(e,dt,throwerEnv);continue}
    if(e.tankCrew&&e.entering)continue; // claw, arc and roll own the pose until grounded
    if(e.scrubDrop){
      if(!dt||!health||!greybox.active||!(greybox.bruiser.pending||greybox.bruiser.cleanup))continue;
      if(e.dead)continue;
      if(e.entering){
        e.dropAge+=dt;
        const t=e.entrance.progress(e);
        e.y=e.home.h+6.4*(1-t*t);
        if(t>=1){
          if(!greybox.bruiser.clearPad(e.x,e.z,true)||
            greybox.bruiser.hits<3&&Math.hypot(e.x-greybox.origin-greybox.bruiser.x,e.z-greybox.bruiser.z)<2.9||
            enemies.some(q=>q!==e&&!q.dead&&Math.abs(q.x-e.x)<=1.25&&Math.abs(q.z-e.z)<=1.25&&Math.hypot(q.x-e.x,q.z-e.z)<1.25)){
            if(!greybox.bruiser.redeploy(e,player))e.dropAge=.15;continue;
          }
          e.entering=false;e.safeUntil=waterClock+.95;e.stun=.26;sound('scrubGrip');
        }
        continue;
      }

    }
    if(e.starter){
      updatePlazaStarter(e,dt,starters);
      continue;
    }
    if(e.cleared||e.entrance&&e.dead)continue;
    if(e.respawn){
      const x=e.home.x+e.dx,z=e.home.z+e.lane;
      if(!e.dead&&dt&&(!Number.isFinite(e.x+e.y+e.z)||Math.hypot(e.x-x,e.z-z)>2||Math.abs(e.y-e.home.h)>1)){
        e.dead=true;e.defeatedAt=waterClock;
      }
      if(e.dead){
        const occupied=Math.abs(player.y-e.home.h)<1.25&&Math.hypot(player.x-x,player.z-z)<1.4;
        if(dt&&(waterClock-e.defeatedAt<e.respawn||occupied))continue;
        e.path=e.phase;e.safeUntil=waterClock+.8;
      }
    }else if(e.dead&&(!(Math.hypot(player.x-e.home.x,player.z-e.home.z)>24)||dt&&greybox?.active&&greybox.sentries.includes(e)))continue;
    if(e.dead){e.dead=false;e.generation++;e.travel=0;e.stun=0}
    if(!dt){
      e.brace=e.laugh=e.alert=0;e.hunting=e.returning=false;
      e.path=e.phase;
      e.travel=0;
      e.generation=resetId;
    }
    e.stun=Math.max(0,(e.stun||0)-dt);
    e.brace=Math.max(0,e.brace-dt);e.laugh=Math.max(0,e.laugh-dt);
    if(dt&&e.laugh){
      const delta=Math.atan2(player.x-e.x,player.z-e.z)-e.heading;
      e.heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-9*dt));
    }
    if(dt&&(e.brace||e.laugh||e.stun))continue;
    if(e.tankCrew&&(dt||e.deckCrew)&&e.trackDeck?.(player,dt))continue;
    if(dt&&e.escort&&!e.entering){e.escort(e,dt,throwerEnv);continue}
    if(dt&&e.scrubDrop&&e.hunts){greybox.bruiser.follow(e,player,dt);continue}
    if(dt&&e.hunts&&!(e.escort&&e.entering)){
      const d=Math.hypot(player.x-e.x,player.z-e.z);
      const dy=player.y-e.y;
      const nearby=(e.hunting?d<=releaseRange:d<noticeRange)&&
        inBounds(e.home,player.x,player.z,-.1)&&
        (Math.abs(dy)<.4||(airborne&&dy>0&&dy<2.7))&&clearPursuit(e,d);
      if(!e.hunting&&nearby){
        if(!e.returning)e.returnPoint={x:e.x,z:e.z};
        e.hunting=true;e.returning=false;e.alert=.32;
      }
      if(e.hunting&&!nearby){e.hunting=false;e.returning=true}
      if(e.hunting||e.returning){
        const target=e.hunting?player:e.returnPoint;
        const dx=target.x-e.x,dz=target.z-e.z,length=Math.hypot(dx,dz);
        e.heading=Math.atan2(dx,dz);
        e.alert=Math.max(0,e.alert-dt);
        const stride=e.alert?0:Math.min(length,dt*(e.hunting?3.15:2));
        const clamp=(v,c,size)=>Math.max(c-size/2+.56,Math.min(c+size/2-.56,v));
        const x=clamp(e.x+dx*stride/Math.max(.001,length),e.home.x,e.home.w);
        const z=clamp(e.z+dz*stride/Math.max(.001,length),e.home.z,e.home.d);
        if(e.scrubDrop&&!greybox.bruiser.clearPad(x,z))continue;
        e.travel+=Math.hypot(x-e.x,z-e.z);e.x=x;e.z=z;
        if(e.returning&&length<.03)e.returning=false;
        continue;
      }
    }
    const radius=e.range*.39;
    const straight=2*(e.range-radius);
    const bend=Math.PI*radius,half=straight+bend;
    const local=e.path%half;
    const toEnd=local<straight?Math.min(local,straight-local):0;
    const speed=(1.32+.97*smooth(toEnd/.68))*(e.kind==='flyer'?1.32:1);
    const distance=e.stun||e.entering?0:dt*speed;
    const oldX=e.x,oldZ=e.z;
    e.path=(e.path+distance)%(2*half);
    const u=e.path%half,sign=e.path<half?1:-1;
    const angle=Math.max(0,u-straight)/radius;
    e.x=e.home.x+(e.dx||0)+sign*(Math.min(u,straight)-straight/2+radius*Math.sin(angle));
    e.z=e.home.z+(e.lane||0)-sign*radius*Math.cos(angle);
    if(e.eastPatrol){
      const across=e.x-e.home.x;
      e.x=e.home.x-(e.z-e.home.z);e.z=e.home.z+across;
    }
    e.y=e.floorAt?e.floorAt(e.x,e.z):e.home.h+(e.kind==='flyer'?1.04+.32*Math.sin(waterClock*3.6):0);
    e.heading=Math.atan2(sign*Math.cos(angle),sign*Math.sin(angle))-(e.eastPatrol?Math.PI/2:0);
    if(e.entering){
      if(e.entrance.launch(e,dt,throwerEnv))e.safeUntil=waterClock+.85;
    }else if(dt)e.travel+=Math.hypot(e.x-oldX,e.z-oldZ);
  }
  if(demo?.greybox&&demo.active&&demo.bruiser)
    demo.bruiser.tick(dt,bossEnv,attack>=.045&&!corkscrew&&flight==='ordinary',npcSpinId);
  if(throwerStation?.active)throwerStation.stepProjectiles(dt,throwerEnv);
  if(bossStation?.active)bossStation.update(dt,bossEnv);
  if(demo?.greybox&&demo.active)demo.canopy.fight?.(dt,bossEnv);
  if(demo?.greybox&&demo.active)demo.works.chaseTick?.(dt,worksEnv);
  if(chaseStation?.active)chaseStation.update(dt,chaseEnv);
}
// Park roster hooks. Cutscenes, rides and scripted holds never start or keep a chase.
const rosterEnv={get time(){return waterClock},get player(){return player},damage:throwerEnv.damage,sound:throwerEnv.sound,health:throwerEnv.health,
  get quiet(){const d=demo;return !health||!!(d.opening?.playing||d.canopy.intro||d.sliding||d.transit||d.washing||d.zapping||d.works.pipe||d.works.shot>0||d.works.chase?.holding)},
  // Lose power in place. No hit-stop: nobody struck this one.
  shortOut(e,near){
    if(!near){e.dead=true;e.defeatedAt=waterClock;if(e.escortGun)e.escortGun.projectiles.length=0;return}
    const f={age:0,duration:.43+.3*Math.random(),power:1,gen:e.generation,stationary:true,splash:0,sink:{surface:e.y+.25},spark:true,short:true};
    e.pulseFall=f;pulseShove.set(e,f);sound('zap');
  }};
let attack=0,slide=0,skim=0,grinding=false,jetDelay=0;
const spinDuration=.33,tumbleDuration=.82,spinHoldLimit=2.5;
let npcSpinId=0;
let rotorTime=0,overheated=false,tumble=false,tumbleSpeed=0;
let mouseSpin=false,spinHeld=0,extraTurns=0,dazed=0,corkscrew=false,hero=0;
let saveJump=false;
let touchSprint=false,touchSprintKick=false,touchSprintStarted=false,touchSpinUntil=0,touchCrouchUntil=0,touchChargedJump=false;
const touchComboGrace=320;
let touchJumpTap=null;
let jumpTrace=null; // Installed only by Pause → Dev Tools → Performance.
function clearTouchCombos(){touchSpinUntil=touchCrouchUntil=0;touchChargedJump=false;touchJumpTap=null}
function setTouchSprint(on){touchSprint=!!on;touchSprintKick=!!on;touchSprintStarted=false;const b=document.querySelector('.controls [data-key=ShiftLeft]');if(b){b.toggleAttribute('data-latched',touchSprint);b.setAttribute('aria-pressed',String(touchSprint))}}

function daze(duration=.55){
  slideHold=null;
  clearTouchCombos();setTouchSprint(false);
  if(!overheated||attack)globalThis.joelAudio?.rotor?.('cancel');
  tumble=duration===tumbleDuration;
  tumbleSpeed=tumble?Math.hypot(player.vx,player.vz):0;
  if(tumbleSpeed>.3)player.face=Math.atan2(player.vx,player.vz);
  overheated=false;saveJump=false;dazed=duration;attack=spinHeld=extraTurns=hero=slide=jumpBuffer=0;
  corkscrew=false;mouseSpin=false;
}
function updateAttack(dt){
  dazed=Math.max(0,dazed-dt);hero=Math.max(0,hero-dt);
  if(!attack)return;
  if(corkscrew){attack=.16;extraTurns+=dt*10;return}
  const held=(!demo?.mine?.run||spinHeld<1.2)&&(mouseSpin||keys.has('KeyF'))&&!grinding&&!crawlerLock();
  if(airborne)rotorTime+=dt;
  else spinHeld+=dt;
  if(held&&!airborne&&spinHeld>=spinHoldLimit)overheated=true;
  // Finish the spin's usual deceleration before tipping over.
  if(held&&!overheated&&(!airborne||rotorTime<2.2)&&attack<=.17&&attack>.15){
    globalThis.joelAudio?.rotor?.('hold');
    extraTurns+=dt*(airborne?6:8);
    return;
  }
  if(attack>.15&&attack-dt<=.15)globalThis.joelAudio?.rotor?.(overheated?'brake':'release');
  attack=Math.max(0,attack-dt);
  if(attack===0){
    if(overheated)globalThis.joelAudio?.rotor?.(airborne?'release':'dizzy');
    extraTurns=0;
    if(overheated&&!airborne)daze(tumbleDuration);
    overheated=false;
  }
}
const wardenFollowThrough=.12;
function coolantShot(){
  const state=demo?.active&&demo.greybox&&demo.works.chase?.arena?.state;
  return chaseStation?.state==='freeze'||state==='freeze'||state==='unlock';
}
// Only shots that suspend the action clock need a substitute base pose.
// Keep scripted travel, airborne entrances and the Warden's own follow-through.
function shotPose(){
  const hold=demo?.canopy?.intro||demo?.works?.shot;
  const warden=demo?.summitAscent?.cinematic;
  // The final hit can render before the first cinematicStep. Match its scripted spin.
  const impactFrame=warden?.active&&!warden.started;
  if(!hold&&!coolantShot()&&!impactFrame)return;
  return {shotBase:!impactFrame,stillShot:!!hold,attack:impactFrame?wardenFollowThrough:0,corkscrew:false,extraTurns:0,overheated:false,
    pulse:null,crouch:false,dazed:0,hero:0,tumble:0,slide:0,skim:0,grinding:false,
    flight:'ordinary',dashTime:0,flipTime:0,brakeTime:0,landingForce:0,grip:null,vault:null,
    plunge:null,impact:null,sprinting:false,waterJet:0,hitPulse:0,protection:0,rareAllowed:null};
}
function crawlerLock(){return demo?.active&&demo.greybox&&demo.works.chase?.holding&&health}
function spinAttack(){
  if(coolantShot()||demo?.works?.shot||demo?.summitAscent?.cinematic?.active)return;
  if(crawlerLock()){demo.works.chase.escape();return}
  if(demo?.opening?.playing||demo?.canopy?.intro)return;
  if(demo?.wing?.ride||demo?.transfer||demo?.carrying||demo?.ascent||demo?.ride||demo?.launch)return;
  if(dazed||hero||chute||flight==='dive'||throwCounter)return;
  if(!health||attack>0||grip||vault||flight==='submerged')return;
  if(pulse.toy)cancelPulse();
  slideHold=null;touchSpinUntil=0;
  demo?.finishPress?.();
  dropSnack();
  npcSpinId++;
  rotorTime=spinHeld=extraTurns=0;overheated=false;attack=spinDuration;if(!globalThis.joelAudio?.rotor?.('start'))sound('spin');
}
let hitPulse=0;
function strike(force){
  hitPulse=force;contact(force);
}
// Holo Shield. Only enemy and boss paths pass a source, so void, hazard,
// crush and scripted damage can never be absorbed. Env attacks are one-shot
// per strike; key them by kind and impact point so simultaneous bombs count.
function shieldSource(kind,x,z){return kind+'@'+Math.round(x*4)+','+Math.round(z*4)}
function damage(x,z,cartImpact=false,source=null){
  if(demo?.mine?.run?.crash)return;
  if(protection>0||!health||clawOwnsPlayer())return;
  if(demo?.club?.inside&&demo.club.clear)return;
  // A committed Works fall ends on the machinery. Nothing else may take the last heart on the way down.
  if(health===1&&demo?.greybox&&demo.works.perimeter?.fall&&!demo.works.perimeter.fall.hit)return;
  if(source!=null&&pulse.gear===secondaryGear.shield){
    const before=secondaryGear.shield.hits;
    if(secondaryGear.shield.absorb(source,waterClock,x,z,player.x,player.z)){
      if(secondaryGear.shield.hits!==before)strike(.45);
      return 'shield';
    }
  }
  regenWait=5;rechargeFlash=0;
  dropSnack();demo?.summitAscent?.drop();
  if(health===1&&pulse.toy){
    globalThis.joelAudio?.stopPopStar?.();
    popStar.clearLodged();
  }
  cancelPulse();pulse.kick=0;health--;if(!cartImpact)sound('hurt');globalThis.joelAudio?.pain?.();protection=1.5;
  if(demo?.mine?.run){
    // Retry owns the handoff. Keep the struck carriage and chase camera
    // alive while the death screen runs on its own clock.
    protection=.72;
    updateHud();strike(.7);
    return;
  }
  // Stay in the flume. The seat owns position and the next input, including
  // on the last heart where the normal death screen will offer Retry.
  if(demo?.sliding?.escape){
    demo.sliding.daze=.6;
    updateHud();strike(.75);splash(1,player.y);
    return;
  }
  if(demo?.greybox&&demo.carrying){
    const ground=demo.carrying==='battery'&&throwGround(player.x,player.z,player.y);
    demo.dropOnDamage(player,ground);
  }
  updateHud();resetMoves();daze(.145);impact=null;plunge=null;
  launch(4.2,'hurt');puff();strike(.7);
  const dx=player.x-x,dz=player.z-z,d=Math.hypot(dx,dz);
  player.vx=5*dx/Math.max(.01,d);
  player.vz=d<.01?5:5*dz/d;
  if(demo?.club?.mode==='fight')demo.club.limitRecoil(player);
}
function defeat(e,spun=false,impactYaw=null,cue='pop',openingStrike=false){
  if(e.dead)return;
  if(!e.pulseFall?.short)strike(.62);
  if(e.pulseFall)endShove(e);
  const angle=impactYaw??Math.atan2(e.x-player.x,e.z-player.z);
  e.launchX=spun?Math.sin(angle):0;
  e.launchZ=spun?Math.cos(angle):0;
  sound(cue);e.dead=true;e.defeatedAt=waterClock;
  // Only a real combat defeat owns this read-only visual event; retirement
  // and respawn may set dead/defeatedAt without leaving a shatter.
  if(!demo?.opening?.playing||openingStrike){
    const floor=e.floorAt?.(e.x,e.z)??e.home?.h??e.y;
    e.defeatBreak={reset:resetId,t:waterClock,x:e.x,y:e.y,z:e.z,spun,
      floor:Number.isFinite(floor)?Math.min(e.y+.04,floor):e.y,dx:Math.sin(angle),dz:Math.cos(angle)};
  }
  // Only persistent combat actors. Their defeat callbacks save the
  // reward alongside the encounter, even if death later revives them.
  // The opening has not committed the plaza encounter yet. Its scripted strike
  // commits the same enemy bit and coin atomically with the opening handoff.
  if(!openingStrike){
    if(demo?.greybox&&demo.wallet.reward(e))coinBalanceChanged('park',demo.wallet.balance,1);
    e.onDefeat?.();
  }
  // A spin can clear the patrol before the player gets its stomp coin.
  for(const item of pickups){
    if(item.home===e.home&&item.move==='stomp'&&!item.taken){
      item.y=e.home.h+.86;item.move=null;
    }
  }
}
// One input owner. Pressure Pulse is standard equipment until the Canyon
// picture hands back control. Transient charges and volleys are never saved.
const pulse={source:null,held:0,lock:0,shot:null,kick:0,airUsed:false,hover:0,wave:null,waves:[],serial:0,gear:null};
// Holo Shield and Water Jetpack (secondary-gear.js). pulse.gear is the
// equipped one or null; the Pulse and Pop Star paths run unchanged when null.
const secondaryGear=createSecondaryGear({cue(kind,event){
  const sfx={absorb:'rail',break:'snap',start:'spray',kick:'boost'}[event];
  if(sfx)sound(sfx);
  globalThis.joelAudio?.secondary?.(kind,event);
}});
const popStarCrowd=()=>demo?.greybox&&demo.active?demo.crowd?.contact:null;
const popStarBooth=()=>demo?.greybox&&demo.active?demo.canyon.gallery:null;
const popStar=createPopStar({
  player,enemies,aim:aimPad,clock:()=>waterClock,
  boothPresent:booth=>popStarBooth()===booth&&booth.ready,
  heading(e){
    const yaw=e.guest?.entry?.pose(waterClock)?.h??e.heading;
    return Number.isFinite(yaw)?yaw:0;
  },
  wall(a,dx,dy,dz,max,r,surface){return pulseWall(a,dx,dy,dz,max,r,platforms,null,surface)},
  guests(visit,range){
    popStarBooth()?.visit(player,visit);
    const crowd=popStarCrowd();
    if(!crowd)return;
    for(const pair of crowd.pulseNear(player.x,player.z,range,waterClock)){
      const target=crowd.cupTarget(pair,waterClock);
      if(target)visit(target);
    }
  },
  refreshGuest(e){
    if(e.booth)return popStarBooth()===e.booth&&e.booth.valid(e,player);
    const crowd=popStarCrowd();
    return crowd?.all.includes(e.guest)&&crowd.cupTarget(e.guest,waterClock)===e;
  },
  blocked(e){return isPulseShield(e)&&!e.pulseFall?.guard},
  eligible(e){
    if(!pulseTarget(e)||(e.pulseFall&&!(isPulseShield(e)&&e.pulseFall.guard))||e.leap||e.safeUntil>waterClock||
       e.starter&&e.wakeAt>waterClock||e===throwerStation?.enemy&&!throwerStation.active)return false;
    if(greybox?.sentries.includes(e))return greybox.active;
    if(lands?.sentries.includes(e))return lands.active;
    return !demo?.land;
  },
  cue(event,level,index=0){globalThis.joelAudio?.popStar?.(event,level,index)},
  launch(){pulse.serial++},
  hit(e,yaw){
    if(e.booth)return e.booth.hit(e,player);
    if(!e.guest)return defeat(e,true,yaw);
    // One tap-strength reaction on this actor only, with no jet, wave or defeat.
    const tap={x:player.x,z:player.z,q:0,guests:[e.guest],touched:new Set()};
    popStarCrowd().pulseGuests(tap,waterClock,()=>({ux:Math.sin(yaw),uz:Math.cos(yaw),force:.38}));
  }
});
const pulseShove=new Map();
const pulseCue=(cue,q=0)=>globalThis.joelAudio?.pulse?.(cue,q);
function canPulse(){
  if(abilityWheel.open)return false;
  return !((pulse.toy||pulse.gear===secondaryGear.shield)&&attack)&&!paused&&!fitting&&!speaker&&!outfitBenchRunner&&!gamepad.away&&!document.hidden&&
    !replayPreview&&!replayLeaving&&(!openingReplay||replayStarted)&&!labOn&&!scout&&!padInTransit()&&
    !grinding&&!onLadder&&!chute&&!grip&&!vault&&!demo?.ascent&&!demo?.carrying&&!demo?.opening?.assembled&&
    !scrubFramesDrop()&&!slide&&!skim&&flight!=='dive'&&flight!=='hurt';
}
function cancelPulse(clear=false){
  if(pulse.toy){
    if(clear){
      globalThis.joelAudio?.stopPopStar?.();
      popStar.clearLodged();
    }
    if(pulse.source!==null||popStar.active)popStar.cancel();
  }else if(pulse.gear)pulse.gear.cancel(clear);
  else if(pulse.source!==null||clear)pulseCue('cancel');
  pulse.source=null;pulse.held=0;
  if(clear){pulse.shot=null;pulse.kick=pulse.lock=0;pulse.airUsed=false;pulse.hover=0;pulse.wave=null;pulse.waves.length=0;
    for(const e of pulseShove.keys())endShove(e);
    pulseContacts.clear()}
}
function primePulse(source){
  if(pulse.source!==null||pulse.lock>0||popStar.active||!canPulse())return;
  pulse.source=source;pulse.held=0;
  if(pulse.toy)popStar.prime();else if(pulse.gear)pressGear();else pulseCue('prime');
}
function pressGear(){
  const g=pulse.gear;
  if(g===secondaryGear.shield){g.press();return}
  // No launches from water: swimming and plunges keep their own lifts.
  if(flight==='float'||flight==='submerged')return;
  // One activation per airborne cycle, shared with the Pulse air boost.
  const r=g.press(!airborne||grace>0,pulse.airUsed);
  if(!r)return;
  pulse.airUsed=true;
  if(r.launch){
    demo?.spares?.leave(player,false);demo?.palm?.leaveRaft?.(player,false);
    mega=false;launch(r.launch,'ordinary','boost');hitPulse=Math.max(hitPulse,.36);
  }else{
    if(dashTime>0){dashTime=0;flight='ordinary'}
    player.vy=Math.max(player.vy,r.boost);grace=0;
  }
}
function releaseGear(){
  const g=pulse.gear;
  if(g===secondaryGear.shield){g.release();return}
  const r=g.release();
  if(!r||!airborne)return;
  if(dashTime>0){dashTime=0;flight='ordinary'}
  player.vy=Math.max(player.vy,r.kick);grace=0;hitPulse=Math.max(hitPulse,.3);
}
function pulseTarget(e){
  return !e.dead&&!e.entering&&!e.cleared&&Number.isFinite(e.x+e.y+e.z);
}
// Clip the whole segment against live solid volumes. For box colliders keep
// the entry distance even for a thin gate. Refine shaped decks on their span.
function pulseWall(a,dx,dy,dz,max,r,blocks=platforms,impact=null,surface=null){
  let limit=max;
  function test(b){
    if(b.broken||b.car!==undefined||b.oneWay&&!b.topAt)return;
    const w=(b.w/2||b.radius||0)+r,d=(b.d/2||b.radius||0)+r;
    const x=b.x-a.x,z=b.z-a.z;
    if(Math.abs(x)>w+limit*Math.abs(dx)||Math.abs(z)>d+limit*Math.abs(dz))return;
    const lo=Math.max(0,dx?x/dx-w/Math.abs(dx):0,dz?z/dz-d/Math.abs(dz):0);
    const hi=Math.min(limit,dx?x/dx+w/Math.abs(dx):limit,dz?z/dz+d/Math.abs(dz):limit);
    if(lo>hi)return;
    const floor=b===wall?-1.55:b.h-(b.thickness||1.6);
    if(!b.topAt&&(Math.max(a.y+lo*dy,a.y+hi*dy)<floor-r||Math.min(a.y+lo*dy,a.y+hi*dy)>b.h+r))return;
    const fit=demo?.entryHeadlandFit;
    if(!b.contains&&!b.radius&&!b.topAt&&fit?.wall!==b){
      const start=dy?(dy>0?floor-r-a.y:b.h+r-a.y)/dy:0;
      limit=Math.min(limit,Math.max(lo,start));return;
    }
    const samples=Math.max(1,Math.ceil((hi-lo)/.055));
    for(let j=0;j<=samples;j++){
      const t=lo+(hi-lo)*j/samples,X=a.x+dx*t,Z=a.z+dz*t,Y=a.y+dy*t;
      if(!(fit?.wall===b?fit.inside(X,Z):inBounds(b,X,Z,r)))continue;
      if(Y+r>undersideAt(b,X,Z)&&Y-r<(b.topAt?b.topAt(X,Z):b.h)){limit=t;break}
    }
  }
  test(wall);
  let body=surface&&limit<max?wall:null;
  for(const b of blocks===platforms?pulseCandidates(a.x,a.z,max*Math.abs(dx)+r,max*Math.abs(dz)+r):blocks){
    const before=limit;
    test(b);
    if(before>limit){
      if(impact)impact.first=b;
      if(surface)body=b;
    }
  }
  if(body)popStarSurface(surface,body,a,dx,dy,dz,limit,r);
  return limit;
}
// Place the cosmetic rim against the winning collider. The sweep still
// returns its original padded distance for flight, occlusion and hit cues.
function popStarSurface(out,b,a,dx,dy,dz,t,r){
  const fit=demo?.entryHeadlandFit,custom=fit?.wall===b;
  const inside=(x,z,pad)=>custom?fit.inside(x,z):inBounds(b,x,z,pad);
  const floor=(x,z)=>b===wall?-1.55:undersideAt(b,x,z);
  const top=(x,z)=>b.topAt?b.topAt(x,z):b.h;
  const shaped=custom||b.contains||b.radius||b.topAt;
  let side=false;
  if(shaped){
    // Refine the last sampled span for the visual only.
    let lo=Math.max(0,t-.055),hi=t;
    for(let j=0;j<10;j++){
      const m=(lo+hi)/2,x=a.x+dx*m,z=a.z+dz*m,y=a.y+dy*m;
      if(inside(x,z,r)&&y+r>floor(x,z)&&y-r<top(x,z))hi=m;else lo=m;
    }
    side=!inside(a.x+dx*lo,a.z+dz*lo,r);
    t=hi;
  }
  let x=a.x+dx*t,y=a.y+dy*t,z=a.z+dz*t,nx=0,ny=0,nz=0;
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
  if(!custom&&!b.contains&&!b.radius){
    const X=clamp(x,b.x-b.w/2,b.x+b.w/2),Z=clamp(z,b.z-b.d/2,b.z+b.d/2);
    const Y=clamp(y,floor(X,Z),top(X,Z));
    nx=x-X;ny=y-Y;nz=z-Z;x=X;y=Y;z=Z;
  }else if(side||!inside(x,z,0)){
    if(b.radius&&!custom&&!b.contains){
      nx=x-b.x;nz=z-b.z;
      const k=b.radius/(Math.hypot(nx,nz)||1);
      x=b.x+nx*k;z=b.z+nz*k;
    }else{
      // Estimate the outward normal of authored footprints with no
      // analytic side normals (including rotated walls and polygon decks).
      const sample=.024;
      for(let j=0;j<8;j++){
        const angle=j*Math.PI/4,u=Math.cos(angle),v=Math.sin(angle);
        if(!inside(x+u*sample,z+v*sample,0)){nx+=u;nz+=v}
      }
      if(Math.hypot(nx,nz)<1e-7){nx=-dx;nz=-dz}
    }
    y=clamp(y,floor(x,z),top(x,z));
  }
  if(Math.hypot(nx,ny,nz)<1e-7){
    const upper=top(x,z)-y<=y-floor(x,z),height=upper?top:floor,e=.01;
    const Y=height(x,z);
    // An origin already deep inside a solid has no swept entry face.
    if(!t&&Math.abs(Y-y)>r)return;
    y=Y;ny=upper?1:-1;
    nx=-ny*(height(x+e,z)-height(x-e,z))/(2*e);
    nz=-ny*(height(x,z+e)-height(x,z-e))/(2*e);
  }else if(ny&&b.topAt&&!nx&&!nz){
    const height=ny>0?top:floor,e=.01;
    nx=-ny*(height(x+e,z)-height(x-e,z))/(2*e);
    nz=-ny*(height(x,z+e)-height(x,z-e))/(2*e);
  }
  const n=Math.hypot(nx,ny,nz);
  if(!Number.isFinite(x+y+z+n)||!n)return;
  out.body=b;out.x=x;out.y=y;out.z=z;out.dx=-nx/n;out.dy=-ny/n;out.dz=-nz/n;
}
function releasePulse(source){
  if(pulse.source!==source)return;
  if(!canPulse()){cancelPulse();return}
  if(pulse.gear){pulse.source=null;pulse.held=0;releaseGear();return}
  if(pulse.toy){
    pulse.lock=popStar.release(source,pulse.held) ? .56 : .09;
    pulse.source=null;pulse.held=0;
    return;
  }
  const q=Math.min(1,pulse.held/.75),wet=flight==='float'||flight==='submerged';
  pulse.source=null;pulse.held=0;pulse.lock=.34;
  const yaw=aimPad(),fx=Math.sin(yaw),fz=Math.cos(yaw);
  if(airborne&&!wet){airPressure(q,fx,fz);return}
  const a={x:player.x,y:player.y+(wet?.63:.84),z:player.z};
  // Keep the jet visible beside the helmet. Sweep from the centre to the
  // right palm first so a shoulder against a thin shutter cannot reach through.
  const offset=Math.max(0,pulseWall(a,-fz,0,fx,.48,.085)-.02);
  a.x-=fz*offset;a.z+=fx*offset;
  const range=5.4+5.6*q,r=.12+.16*q;
  // Narrow assist compensates for the difference between wrist and bot
  // heights. Select an angle once, then travel straight with no homing.
  let dx=fx,dy=0,dz=fz,best=Infinity;
  for(const e of enemies){
    if(!pulseTarget(e))continue;
    const x=e.x-player.x,z=e.z-player.z,y=e.y+(e.height||.9)*.55-a.y;
    const along=x*fx+z*fz,side=Math.abs(x*fz-z*fx);
    if(along<.32||along>range+.4||side>.19+along*.17||Math.abs(y)>.55+along*.22)continue;
    const d=Math.hypot(x,z),score=side/(d+.01)*9+d;
    if(score>=best||side>d*.36)continue;
    best=score;
    const horizontalDistance=Math.max(1.8,d),vx=fx+(e.x-a.x-fx*d)/horizontalDistance,vz=fz+(e.z-a.z-fz*d)/horizontalDistance;
    const span=Math.hypot(vx,vz);
    dx=vx/span;dz=vz/span;dy=Math.max(-.23,Math.min(.23,y/d));
  }
  const impact={},stop=pulseWall(a,dx,dy,dz,range,.075,platforms,impact);
  pulse.shot={...a,dx,dy,dz,r,range,stop,q,age:0,travel:0,end:null,fade:0,wet,touched:new Set()};
  if(demo?.greybox&&impact.first&&[demo.staff.rocker,demo.canyon.rocker,demo.works.switch].includes(impact.first))
    Object.defineProperty(pulse.shot,'rocker',{value:impact.first});
  if(!wet&&!Number.isFinite(best)&&!pulse.shot.rocker)bankAim(pulse.shot);
  guestCandidates(pulse.shot,pulse.shot.stop);
  pulse.serial++;
  if(!wet&&q===1)launchWave(pulse.shot,player.x,player.y,player.z,false);
  pulse.kick=1;pulse.duration=wet?.46:.31;
  pulse.impulse=(wet?.78:1)*(2.6+9.4*q);
  pulse.rx=-dx;pulse.rz=-dz;
  pulseCue(wet?'deep':'fire',q);
}
// Use the local surface profile, including decks over water. An empty drop
// is not water. The pulse may not retire a bot just because a path ends.
let pulseGridDisabled=false;
function pulseRegion(x,z,r){
  const allowed=pulseCandidates(x,z,r,r);
  return allowed.filter(b=>!b.broken&&Math.abs(b.x-x)<r+(b.w/2||b.radius||0)&&
    Math.abs(b.z-z)<r+(b.d/2||b.radius||0));
}
function pulseCandidates(x,z,rx,rz){
  if(pulseGridDisabled)return platforms;
  try{return pulseIndexed(x,z,rx,rz)}catch(error){
    pulseGridDisabled=true;console.warn('Pulse grid unavailable; using original bodies',error);return platforms;
  }
}
function pulseIndexed(x,z,rx,rz){
  if(pulseGridDisabled||!demo?.greybox||footprintMode!=='grid'||footprintFailed||
    ![x,z,rx,rz].every(Number.isFinite)||rx<0||rz<0)return platforms;
  const special=demo.entryHeadlandFit?.wall;
  if(footprintDirty||!footprintGrid||footprintGrid.reset!==resetId||footprintGrid.count!==platforms.length||footprintGrid.special!==special)footprintGrid=buildFootprintGrid(special);
  // The wall solver adds the body radius before travel. Expand the query
  // slightly so floating-point reassociation at exact edges cannot omit a hit.
  const pad=1e-7+Number.EPSILON*8*Math.max(Math.abs(x),Math.abs(z),rx,rz);
  rx+=pad;rz+=pad;
  const G=footprintGrid,u0=Math.floor((x-rx)/footprintCell),u1=Math.floor((x+rx)/footprintCell),
    v0=Math.floor((z-rz)/footprintCell),v1=Math.floor((z+rz)/footprintCell);
  if(![u0,u1,v0,v1].every(Number.isSafeInteger)||(u1-u0+1)*(v1-v0+1)>64)return platforms;
  const marks=G.pulseMarks??=new Uint32Array(platforms.length),id=G.pulseStamp=(G.pulseStamp||0)+1;
  if(id>=0xffffffff){marks.fill(0);G.pulseStamp=0;return platforms}
  // The wall solver uses radius when a dimension is zero. Include such
  // unusual static bodies independently, alongside all dynamic bodies.
  const extras=G.pulseExtras??=G.fixed.filter(({b})=>b.radius&&(!b.w||!b.d)).map(({i})=>i);
  const indices=[];
  const possible=b=>!(Math.abs(b.x-x)>rx+(b.w/2||b.radius||0)||Math.abs(b.z-z)>rz+(b.d/2||b.radius||0));
  const include=k=>{if(marks[k]===id)return;marks[k]=id;if(possible(platforms[k]))indices.push(k)};
  for(const k of G.fresh)include(k);
  for(const k of extras)include(k);
  for(let u=u0;u<=u1;u++)for(let v=v0;v<=v1;v++){const list=G.bins.get(u+','+v);if(list)for(const k of list)include(k)}
  indices.sort((a,b)=>a-b);const result=indices.map(k=>platforms[k]);
  // Check ordered candidate membership against the original body array
  // after each rebuild and periodically in normal play. Fail open immediately.
  const check=G.pulseChecks=(G.pulseChecks||0)+1;
  if(footprintAudit||check<=4||check%120===0){
    const original=platforms.filter(possible);
    if(original.length!==result.length||original.some((b,i)=>b!==result[i])){
      pulseGridDisabled=true;console.warn('Pulse grid mismatch; using original bodies');return platforms;
    }
  }
  return result;
}
function pulseBed(blocks,x,z,ceiling){
  let h=-Infinity;
  for(const b of blocks){
    if(b.broken||!inBounds(b,x,z,0))continue;
    const top=b.topAt?b.topAt(x,z):b.h;
    if(top<=ceiling+.055&&top>h)h=top;
  }
  const pocket=demo?.waveWestFit?.ground(x,z);
  if(pocket!=null&&pocket<=ceiling+.055)h=Math.max(h,pocket);
  const water=demo?.land?demo.waterAt({x,y:ceiling,z}):[pool,lagoon].find(b=>inBounds(b,x,z,0));
  const surface=water?.surface??(water?0:-Infinity);
  if(water)h=Math.max(h,water.floorAt?.(x,z)??water.h??-Infinity);
  return {h,surface,deep:lethalEnemyDepth(water,surface,h)&&surface<=ceiling+.55};
}
function isPulseShield(e){return e.kind==='armour'||e.kind==='bulwark'}
function hitPatrol(e,s,dx,dz,power){
  const shield=isPulseShield(e);
  if(s.touched.has(e))return shield&&s.q<1?'shield':'push';
  s.touched.add(e);
  if(shield){
    // The ring inherits charge, not jet force. A partial shot cannot close
    // an open guard or extend its recovery. Keep these heavy boots planted.
    if(s.q!==1){
      if(!e.pulseFall?.guard){e.brace=.84;e.heading=Math.atan2(-dx,-dz)}
      return 'shield';
    }
    const f={stationary:true,guard:true,age:0,power,duration:1.8,gen:e.generation,
      brace:e.brace||0};
    e.stun=e.laugh=e.alert=e.brace=0;
    e.pulseFall=f;pulseShove.set(e,f);return 'push';
  }
  if(e.kind==='thrower'){
    // A plaza thrower fumbles the bomb it was winding up.
    if(e.starter&&e.state==='aim'){e.state='recover';e.stateT=0}
    const f={stationary:true,age:0,power,duration:.25+.39*power,gen:e.generation};
    pulseShove.set(e,f);e.pulseFall=f;return 'push';
  }
  const old=pulseShove.get(e);
  if(old?.sink)return 'push';
  const aerial=e.kind==='flyer',swimmer=enemySwims(e);
  const reach=.8+2.55*power,blocks=pulseRegion(e.x,e.z,reach+1);
  const limit=Math.max(0,pulseWall({x:e.x,y:e.y+.43,z:e.z},dx,0,dz,reach,.33,blocks)-.018);
  let travel=0,drop=null,ground=e.y,legal=0;
  const start=pulseBed(blocks,e.x,e.z,e.y+.12);
  const native=swimmer||aerial||start.deep&&e.y<start.surface+.16;
  for(let i=1,n=Math.ceil(limit/.105);i<=n;i++){
    const t=limit*i/n,x=e.x+dx*t,z=e.z+dz*t;
    if(demo?.bruiser?.blocks(e,x,z))break;
    if(e.carrierBlocks?.(x,z))break;
    const b=pulseBed(blocks,x,z,e.y+.19);
    if(!native&&b.deep){
      if(!drop)drop={lip:t,surface:b.surface};
      travel=t;if(t-drop.lip>1.13)break;
      continue;
    }
    if(drop)break;
    if(!native&&(!Number.isFinite(b.h)||Math.abs(b.h-ground)>.34||Math.abs(b.h-e.y)>.75))break;
    travel=t;ground=native?e.y:b.h;
    if(!e.scrubDrop||greybox.bruiser.clearPad(x,z))legal=t;
  }
  if(drop&&travel-drop.lip<.19){drop=null;travel=legal}
  const heavy=power>=.71&&!aerial;
  const duration=heavy?1.69:.58+.49*power;
  const pushTime=.21+.17*power;
  const beyondHome=e.hunts&&!e.roster&&!e.escort&&!e.scrubDrop&&
    (!inBounds(e.home,e.x+travel*dx,e.z+travel*dz,-.56)||Math.abs(ground-e.y)>.08);
  const back=e.starter||!(e.roster||e.hunting||e.returning||e.scrubDrop||e.escort)||travel!==legal||e.respawn||beyondHome;
  const f={x:e.x,z:e.z,y:e.y,bx:old?.bx??e.x,bz:old?.bz??e.z,by:old?.by??e.y,
    dx:travel*dx,dz:travel*dz,ground,age:0,gen:e.generation,heading:e.heading||0,
    face:Math.atan2(-dx,-dz),power,heavy,pushTime,duration,back,sink:drop};
  if(drop){
    f.fallAt=pushTime*(1-Math.cbrt(1-drop.lip/travel));
    f.splash=f.fallAt+Math.sqrt(2*Math.max(.07,e.y-drop.surface+.19)/19);
  }
  // Pressure knocks a plaza flyer down to Spin height for as long as it reels.
  if(aerial&&e.starter){f.ground=f.by=e.home.h+.3;e.swoop=0;e.windup=false;e.rest=1.6}
  e.stun=e.laugh=e.alert=0;e.pulseFall=f;pulseShove.set(e,f);
  return 'push';
}
function endShove(e){
  pulseShove.delete(e);e.pulseFall=null;
}
function enemySwims(e){
  return e.aquatic||e.swimmer||e.waterNative||e.kind==='fish';
}
function lethalEnemyDepth(body,surface,support){
  const court=demo?.canopy;
  return !!body&&(body!==court?.river||court.mask===7&&court.fill>=1)&&surface-support>.62;
}
function submergedEnemySurface(e){
  if(enemySwims(e)||!Number.isFinite(e.x+e.y+e.z))return null;
  if(demo?.greybox&&demo.enemyWaterPossible&&!demo.enemyWaterPossible(e))return null;
  const body=pulsePool(e.x,e.y,e.z);
  if(!body)return null;
  const surface=pulseLevel(body,e.x,e.z);
  if(e.y>surface-.12)return null;
  const {h}=pulseBed(pulseRegion(e.x,e.z,.4),e.x,e.z,e.y+.05);
  return lethalEnemyDepth(body,surface,h)?surface:null;
}
function updateWaterDefeat(e){
  const surface=submergedEnemySurface(e);
  if(surface===null)return false;
  // Use the same spark pose and defeat path for falls, flooding and Pulse.
  const f={age:0,duration:.43,power:1,gen:e.generation,stationary:true,splash:0,
    sink:{surface},spark:true};
  e.pulseFall=f;
  pulseShove.set(e,f);
  ripples.push({x:e.x,y:surface+.02,z:e.z,age:0,strength:.85});
  sound('waterImpact');
  return true;
}
function staggerPulse(e,dt){
  const f=pulseShove.get(e);
  if(!f)return false;
  if(!dt||e.dead||e.generation!==f.gen){endShove(e);return false}
  f.age+=dt;
  if(f.short){if(f.age>=f.duration)defeat(e);return true}
  if(f.spark){
    const surface=submergedEnemySurface(e);
    if(surface===null){endShove(e);return false}
    f.sink.surface=surface;
    if(f.age>=f.duration)defeat(e,false,f.impactYaw,'waterPop');
    return true;
  }
  if(f.stationary){
    if(updateWaterDefeat(e))return true;
    if(f.age<f.duration)return true;
    endShove(e);return false;
  }
  const t=f.age,push=1-(1-Math.min(1,t/f.pushTime))**3;
  if(e.club)greybox.club.pushCrew(e,f,push);
  else{e.x=f.x+push*f.dx;e.z=f.z+push*f.dz}
  const turn=Math.atan2(Math.sin(f.face-f.heading),Math.cos(f.face-f.heading));
  e.heading=f.heading+turn*smooth(t/.16);
  if(f.sink){
    const fall=Math.max(0,t-f.fallAt);
    e.y=Math.max(f.sink.surface-.19,f.y-9.5*fall*fall);
    if(t>=f.splash){
      if(updateWaterDefeat(e))e.pulseFall.impactYaw=f.face+Math.PI;
      else if(t>=f.splash+.43){endShove(e);return false}
    }
    return true;
  }
  if(!e.club)e.y=f.y+push*(f.ground-f.y);
  if(updateWaterDefeat(e))return true;
  if(t<f.duration)return true;
  // Patrol motion is parametric. Walk the actor back to its interrupted
  // mark after it gets up, rather than teleporting on the next patrol tick.
  if(f.back){
    const dx=f.bx-e.x,dz=f.bz-e.z,d=Math.hypot(dx,dz);
    const k=Math.min(1,(t-f.duration)*3.35/Math.max(.001,d));
    e.x+=k*dx;e.z+=k*dz;e.y+=k*(f.by-e.y);
    if(d>.01)e.heading=Math.atan2(dx,dz);
    e.travel=(e.travel||0)+3.35*dt;
    if(k<1)return true;
  }
  endShove(e);return false;
}
// The pool surface can move independently of the player. Sample the same
// triangles as the floating rings, including the sloping dry beach.
function pulseLevel(body,x,z){
  if(demo?.greybox&&body===demo.wave)
    return demo.pools.wave.waves.contact(x-demo.origin,z,waterClock);
  return body.surface??0;
}
function pulsePool(x,y,z){
  const body=demo?.land?demo.waterAt({x,y,z}):
    inBounds(pool,x,z,0)?pool:inBounds(lagoon,x,z,0)?lagoon:null;
  if(!body)return null;
  if(body.floorAt){
    const bed=body.floorAt(x,z);
    if(bed>=body.surface-.015&&bed>=pulseLevel(body,x,z)-.015)return null;
  }
  return body;
}
function jetY(s,u){return s.y+s.dy*Math.max(0,u-(s.dip||0))}
// No vertical stick axis on the grounded jet. Let an unassisted stream
// fall once clear of the lip, never through the approach paving or a deck.
function bankAim(s){
  const blocks=pulseRegion(s.x,s.z,s.stop+.4);
  for(let t=0;t<s.stop-.28;t+=.12){
    const x=s.x+t*s.dx,z=s.z+t*s.dz,body=pulsePool(x,s.y,z);
    if(!body)continue;
    const y=pulseLevel(body,x,z),gap=s.y-y;
    if(gap<.08||gap>3.4||pulseBed(blocks,x,z,s.y).h>=y)continue;
    const span=Math.min(s.stop-t,1.62+1.46*s.q);
    // A legal direct switch, bomb or boss shot retains its original path.
    if(gap>span*1.65||pulseTravel(s,0,true))return;
    s.dip=t;s.dy=-gap/span;
    s.stop=t+pulseWall({x,y:s.y,z},s.dx,s.dy,s.dz,s.stop-t,.035,blocks);
    return;
  }
}
// Find the first crossing on this simulation step, before resolving hits.
// A surface behind a solid can never extend the jet beyond its original stop.
function poolContact(s,next){
  if(s.wet)return null;
  function below(u){
    const x=s.x+s.dx*u,z=s.z+s.dz*u,y=jetY(s,u);
    const body=pulsePool(x,s.y,z);
    return body&&y<=pulseLevel(body,x,z)+.00001?body:null;
  }
  const n=Math.max(1,Math.ceil((next-s.travel)/.07));
  let lo=s.travel;
  for(let i=1;i<=n;i++){
    let hi=s.travel+(next-s.travel)*i/n;
    const body=below(hi);
    if(body){
      for(let j=0;j<9;j++){
        const mid=(lo+hi)*.5;
        if(below(mid))hi=mid;else lo=mid;
      }
      const x=s.x+s.dx*hi,z=s.z+s.dz*hi,y=pulseLevel(body,x,z);
      if(Math.abs(y-jetY(s,hi))>.3)return null;
      return {body,x,y,z,t:hi};
    }
    lo=hi;
  }
  return null;
}
function waterReach(w,dx,dz,max){
  const body=w.body;
  // A bank below a moving crest still divides the two sides. Test the
  // still-water line for thin colliders as well as the local wet footprint.
  const limit=pulseWall({x:w.x,y:(body.surface??0)+.09,z:w.z},dx,0,dz,max,.036,w.blocks);
  const n=Math.max(1,Math.ceil(limit/.125));
  for(let j=1;j<=n;j++){
    const t=limit*j/n,x=w.x+t*dx,z=w.z+t*dz;
    if(pulsePool(x,w.y+.6,z)!==body)return (j-1)*limit/n;
  }
  return limit;
}
function guestCandidates(s,range){
  const c=demo?.greybox&&demo.crowd?.contact;
  if(c)Object.defineProperty(s,'guests',{value:c.pulseNear(s.x,s.z,range,waterClock)});
}
function jetGuests(s,until){
  if(!s.guests)return;
  demo.crowd.contact.pulseGuests(s,waterClock,(x,y,z,foot,st,height)=>{
    const X=x-s.x,Z=z-s.z,t=X*s.dx+Z*s.dz;
    if(!s.down&&t<0)return;
    const u=s.down?Math.max(s.travel,s.y-y-height):Math.max(s.travel,Math.min(until,t));
    if(s.down&&y+height<s.ground-.01)return;
    const Y=jetY(s,u),lx=s.x+s.dx*u,lz=s.z+s.dz*u;
    const gap=Math.hypot(x-lx,z-lz);
    if(u>until||gap>.36+s.r||Y<y-s.r||Y>y+Math.max(.78,height)+s.r)return;
    // Check the lateral part of a grazing hit too. A generous radius
    // must not select a guest on the far side of a partition.
    if(gap>.01&&pulseWall({x:lx,y:Y,z:lz},(x-lx)/gap,0,(z-lz)/gap,gap,.024)<gap-.005)return;
    const d=Math.hypot(X,Z);
    return {ux:s.down?(d?X/d:0):s.dx,uz:s.down?(d?Z/d:1):s.dz,force:.38+.62*s.q};
  });
}
function waveBearing(w,old,x,y,z){
  const X=x-w.x,Z=z-w.z,d=Math.hypot(X,Z);
  if(d>w.r+.17||d<old-.45)return;
  if(w.water){
    if(pulsePool(x,w.y+.6,z)!==w.body)return;
    const surface=w.surfaceAt(x,z);
    if(y>surface+.38||y<surface-1.12)return;
    // Exclude supported feet on an overlying walkway, including one-way decks.
    for(const b of w.blocks){
      if(b.broken||!inBounds(b,x,z,0))continue;
      const top=b.topAt?b.topAt(x,z):b.h;
      if(top>surface+.015&&top<=y+.07)return;
    }
  }else if(Math.abs(y-w.y)>.43)return;
  const ux=d?X/d:0,uz=d?Z/d:1;
  if(waveReach(w,ux,uz,d)<d-.005)return;
  return {ux,uz,force:(w.water?.29+.66*w.q:w.down?.92:.44)*(1-.22*d/w.max)};
}
function launchWave(s,x,y,z,down,body=null){
  const max=body?2.15+3.3*s.q:down?4.7:2.92;
  const blocks=pulseRegion(x,z,max+.7);
  const wave={x,y,z,age:0,r:0,max,down,q:s.q,touched:s.touched,arcs:[],water:!!body,life:body?.59:.5};
  if(body){
    Object.defineProperty(wave,'body',{value:body});
    wave.surfaceAt=(x,z)=>pulseLevel(body,x,z);
  }
  guestCandidates(wave,max);
  Object.defineProperty(wave,"blocks",{value:blocks});
  // Clip each strip of the water front against the first obstruction or
  // unsupported edge. Collision repeats this on the exact target bearing.
  for(let i=0;i<56;i++){
    const a=Math.PI*2*i/56,dx=Math.sin(a),dz=Math.cos(a);
    wave.arcs.push(waveReach(wave,dx,dz,max));
  }
  // A full shot can still have its weaker dry front when the stream lands.
  if(pulse.waves.length>=4)pulse.waves.shift();
  pulse.waves.push(wave);
  pulse.wave=wave;
}
function waveReach(w,dx,dz,max){
  if(w.water)return waterReach(w,dx,dz,max);
  const limit=pulseWall({x:w.x,y:w.y+.26,z:w.z},dx,0,dz,max,.055,w.blocks);
  for(let t=.18;t<limit;t+=.18){
    const b=pulseBed(w.blocks,w.x+dx*t,w.z+dz*t,w.y+.24);
    if(b.deep||Math.abs(b.h-w.y)>.28)return t-.18;
  }
  return limit;
}
function advanceWave(dt){
  for(let i=pulse.waves.length-1;i>=0;i--){
    const w=pulse.waves[i],old=w.r;
    w.age+=dt;
    if(w.age>w.life){pulse.waves.splice(i,1);continue}
    w.r=Math.min(w.max,Math.max(0,w.age-.028)*(w.water?8.7+4.3*w.q:14.7));
    if(w.r===old)continue;
    for(const e of enemies){
      if(!pulseTarget(e)||w.touched.has(e))continue;
      const ray=waveBearing(w,old,e.x,e.y,e.z);
      if(!ray)continue;
      const result=hitPatrol(e,w,ray.ux,ray.uz,ray.force);
      if(result==='shield')pulseCue('shield',.5);
    }
    if(w.guests)demo.crowd.contact.pulseGuests(w,waterClock,(x,y,z,foot,st)=>{
      const afloat=st==='water'||st==='ring';
      if(w.water?!afloat&&st!=='moving':afloat)return;
      return waveBearing(w,old,x,foot,z);
    });
  }
  pulse.wave=pulse.waves[pulse.waves.length-1]||null;
}
// Objects resolve through their original interaction owner. The expanding
// wave affects patrols and guests only. Only the narrow jet can request a switch or boss hit.
const pulseContacts=new Set();
function pulseDevices(touch,s){
  const d=demo;
  if(d?.active){
    if(d.greybox){
      // A horizontal shot must actually end on the solid housing. Never
      // expand a switch through a thinner shutter in front of it.
      if(s.down){
        touch(d.staff.switch,.97,p=>d.spin(p));
        touch(d.canyon.switch,.79,p=>d.spin(p));
        // Let a downward jet touch the top of the cap before hitting its solid.
        const cap=d.works.switch;
        if(s.z>=cap.z-cap.d/2&&Math.abs(s.x-cap.x)<=cap.w/2)
          touch(cap,.53,()=>d.works.spin(d.works.button,true),cap.h-.35,.4);
      }
      for(const v of d.valves)touch(v,.95,p=>d.spin(p));
      const chase=d.works.chase;
      if(chase?.canRupture()){
        const drum=chase.st.oil;
        touch({x:d.origin+d.works.site.dx+drum.z,y:chase.frame.H,z:d.works.site.dz+chase.frame.ZC-drum.x},
          .99,p=>chase.spin(p));
      }
    }else if(d.land){
      for(const b of [d.controls[0],d.controls[3],d.controls[4],d.staff,d.spillSwitch,
        ...d.wing.valves,...d.wing.targets,...d.sluices.map(v=>v.deck)]){
        touch(b,.83,()=>d.spin(player,b),b.y??b.h);
      }
    }else for(const b of [d.power,d.gate])touch(b,.77,p=>{
      if(b===d.gate&&player.z>=d.fence)return;
      d.spin(p);
    });
  }
  if(chaseStation?.active)for(const drum of [chaseStation.oil,chaseStation.amber])
    if(drum.phase==='ready')touch(drum,.63,p=>chaseStation.spin(p,chaseEnv),chasePad.h);
}
function airPressure(q,fx,fz){
  const a={x:player.x,y:player.y+.56,z:player.z};
  const offset=Math.max(0,pulseWall(a,-fz,0,fx,.33,.09)-.035);
  a.x-=fz*offset;a.z+=fx*offset;
  const bed=pulseBed(pulseRegion(a.x,a.z,.6),a.x,a.z,player.y);
  const body=pulsePool(a.x,a.y,a.z),surface=body?pulseLevel(body,a.x,a.z):-Infinity;
  const h=bed.h,range=5+q*3;
  const stop=Math.max(0,Math.min(range,a.y-h));
  pulse.shot={...a,dx:0,dy:-1,dz:0,down:true,ground:h,range,stop,q,r:.19+.2*q,
    crash:q===1&&player.y-h<=3.45&&h>=surface-.01,travel:0,age:0,end:null,fade:0,touched:new Set()};
  guestCandidates(pulse.shot,.8);
  pulse.serial++;pulse.kick=0;
  // Spend the same single allowance even on a tap. Never reset jump or dash.
  if(!pulse.airUsed){
    pulse.airUsed=true;
    if(dashTime>0){dashTime=0;flight='ordinary'}
    player.vy=Math.max(player.vy,1.25+q*7.25);
    grace=0;
  }
  pulseCue('fire',q);
}
function pulseTravel(s,dt,probe=false){
  const next=probe?s.stop:Math.min(s.stop,s.travel+dt*(30+13*s.q));
  const surface=probe?null:poolContact(s,next);
  let hit=null,at=surface?.t??Infinity;
  function test(x,y,z,r,h,apply){
    const X=x-s.x,Z=z-s.z,a=r+s.r;
    let u;
    if(s.down){
      if(X*X+Z*Z>a*a||s.y<y||s.y-s.travel<y-.01)return;
      u=Math.max(s.travel,s.y-y-h);
    }else{
      const t=X*s.dx+Z*s.dz,cross=X*s.dz-Z*s.dx;
      if(t<0||Math.abs(cross)>a)return;
      const edge=Math.sqrt(a*a-cross*cross);
      u=Math.max(0,s.travel,t-edge);
      if(t+edge<s.travel)return;
      const Y=jetY(s,u);
      if(Y<y-s.r||Y>y+h+s.r)return;
    }
    if(u>next||u>=at||u>=s.stop&&s.stop<s.range)return;
    hit=apply;at=u;
  }
  function station(st){
    if(!st?.active)return;
    for(const bomb of st.bombs){
      if(bomb.state!=='ground'||bomb.fuse>=st.t.FUSE)continue;
      const r=st.t.BOMB_R;
      test(bomb.x,bomb.y-r,bomb.z,r,2*r,()=>{pulseContacts.add(bomb);return 'return'});
    }
    const e=st.boss;
    test(e.x,e.y,e.z,e.r,e.height,()=>'shield');
  }
  station(bossStation);
  for(const o of demo?.canopy?.outlets||[])station(o.station);
  const b=demo?.bruiser;
  if(b?.pending&&b.phase!=='explode'){
    const x=demo.origin+b.x,z=b.z;
    // The physical panel is a plane across the back. A shot from the side
    // or front cannot score even if it overlaps the body bounding circle.
    const ux=Math.sin(b.yaw),uz=Math.cos(b.yaw),forward=s.dx*ux+s.dz*uz;
    const along=(s.x-x)*ux+(s.z-z)*uz;
    const t=(-b.rearOffset-along)/forward;
    const side=(s.x+s.dx*t-x)*uz-(s.z+s.dz*t-z)*ux;
    const panel=!s.down&&b.phase==='caught'&&b.age<=b.openFor&&forward>.34&&t>=-.08&&
      Math.abs(side)<.74+s.r*.5&&Math.abs(jetY(s,t)-b.y-1.04)<.67;
    if(panel){
      const u=Math.max(0,t-s.r);
      if(u>=s.travel&&u<=next&&u<at&&u<s.stop){at=u;hit=()=>{pulseContacts.add(b);return 'panel'}}
    }else test(x,b.y,z,1.79,2.48,()=>'shield');
  }
  if(!s.down&&s.rocker&&next===s.stop&&s.stop<at){
    const d=demo,works=s.rocker===d.works.switch;
    const sw=works?d.works.button:s.rocker===d.staff.rocker?d.staff.switch:d.canyon.switch;
    const y=sw.y,Y=jetY(s,s.stop);
    // Front face only. A glancing shot across the counter must not trip it.
    const contact=works
      ? s.dz<0&&s.z+s.dz*s.stop>=sw.z&&Math.hypot(s.x+s.dx*s.stop-sw.x,Y-y-sw.height)<.72
      : Math.abs(Y-y-.85)<1.19;
    if(contact){
      at=s.stop;
      hit=()=>{
        const p={x:sw.x,z:sw.z,y,vy:0};
        if(works)d.works.spin(p,true);else d.spin(p);
        return 'switch';
      };
    }
  }
  pulseDevices((b,r,apply,y=b.y,height=1.7)=>{
    test(b.x,y,b.z,r,height,()=>{
      apply({x:b.x,z:b.z,y,vy:0});return 'switch';
    });
  },s);
  for(const e of enemies){
    if(!pulseTarget(e))continue;
    test(e.x,e.y,e.z,.45,e.height||.95,()=>{
      if(s.down){
        const x=e.x-s.x,z=e.z-s.z,d=Math.hypot(x,z);
        return hitPatrol(e,s,d?x/d:0,d?z/d:1,s.q);
      }
      return hitPatrol(e,s,s.dx,s.dz,s.q);
    });
  }
  if(demo?.active&&demo.lockers)for(const c of demo.lockers){
    if(!c.broken)test(c.x,c.y,c.z,.57,1.09,()=>{
      demo.openLocker(c,player);return 'impact';
    });
  }
  if(probe)return !!hit;
  jetGuests(s,Math.min(at,next));
  s.travel=Math.min(at,next);
  if(hit){
    s.end=hit();
    // A bot below the palm absorbs the jet, but the pressure still reaches
    // the floor at its feet. Shared contact ownership prevents a second shove.
    if(s.down&&s.crash&&s.end==='push'&&s.stop-at<1.52)s.travel=s.stop;
  }else if(surface){
    s.end='water';s.stop=surface.t;s.ground=surface.y;
    launchWave(s,surface.x,surface.y,surface.z,!!s.down,surface.body);
  }else if(next>=s.stop)s.end=s.stop<s.range?'wall':'mist';
  if(s.end){
    if(s.crash&&s.end!=='water'&&s.travel===s.stop)launchWave(s,s.x,s.ground,s.z,true);
    if(s.end!=='mist')pulseCue(s.end==='shield'?'shield':'impact',s.q);
  }
}
function advancePulse(dt){
  pulseContacts.clear();

  pulse.lock=Math.max(0,pulse.lock-dt);
  if(pulse.kick)pulse.kick=Math.max(0,pulse.kick-dt/pulse.duration);
  if(pulse.source!==null){
    if(!canPulse())cancelPulse();
    else{
      const t=pulse.held;
      pulse.held=Math.min(6,pulse.held+dt);
      if(Math.abs(pulse.held-.75)<1e-7)pulse.held=.75;
      if(!pulse.toy&&!pulse.gear&&t<.75&&pulse.held>=.75)pulseCue('ready');
    }
  }
  if(pulse.toy&&(pulse.source||popStar.active))popStar.tick(dt,!!pulse.source,pulse.held);
  // Backstop: no gear stays active without its held input.
  const gearShield=secondaryGear.shield,gearJet=secondaryGear.jet;
  if(gearShield.up&&(pulse.source===null||pulse.gear!==gearShield))gearShield.cancel();
  if(gearJet.thrusting&&(pulse.source===null||pulse.gear!==gearJet))gearJet.cancel();
  secondaryGear.tick(dt);
  // The spray and wash land on the real floor under the boots.
  if(pulse.gear===gearJet&&gearJet.visible)gearJet.ground=pulseBed(pulseRegion(player.x,player.z,.5),player.x,player.z,player.y+.1).h;
  advanceWave(dt);
  const s=pulse.shot;
  if(!s)return;
  s.age+=dt;
  if(s.end){s.fade+=dt;if(s.fade>.32)pulse.shot=null;return}
  pulseTravel(s,dt);
}

function strikeLockers(radius){
  if(!health||!demo?.active||!demo.lockers)return;
  for(const c of demo.lockers){
    if(c.broken||Math.abs(c.y-player.y)>1.02)continue;
    const x=c.x-player.x,z=c.z-player.z,d=Math.hypot(x,z);
    if(d>radius)continue;
    if(d>.01&&pulseWall({x:player.x,y:player.y+.62,z:player.z},x/d,(c.y-player.y)/d,z/d,d,.04)<d)continue;
    demo.openLocker(c,player);
  }
}
function spinContact(){return attack>=.045&&attack<spinDuration-.045}
function spinHits(){
  if(attack<.045)return;
  if(demo?.club?.vulnerable&&health&&!corkscrew&&attack<spinDuration-.045&&demo.club.spin(player)){
    strike(1);puff();protection=Math.max(protection,1.15);
    const yaw=demo.club.site.angle;
    player.vx=5*Math.sin(yaw);player.vz=5*Math.cos(yaw);kickTime=.27;
    launch(5.6,'rebound');finishTwist();
    return;
  }
  if(demo?.active&&spinContact()){
    // The same live contact frames as a sentry hit. Never dispatch a
    // remote pulse, dive or armoured drill as a hand on the red switch.
    if(!corkscrew&&demo.works?.chase?.arena?.rail.on&&useCoolantAccess(true))return;
    demo.spin(player);strikeLockers(1.93);
  }
  for(const e of enemies){
    if(e.escortGun?.active)e.escortGun.spin(player);
    if(!e.dead&&!e.entering&&Math.abs(player.y+.63-e.y-.46)<1.08&&Math.abs(player.x-e.x)<=1.93&&Math.abs(player.z-e.z)<=1.93&&Math.hypot(player.x-e.x,player.z-e.z)<1.93){
      // Shields (armour, and the shielded-and-spiked bulwark) brace against a spin.
      if(isPulseShield(e)&&!e.pulseFall?.guard){
        if(!e.brace){e.brace=.84;e.heading=Math.atan2(player.x-e.x,player.z-e.z);sound('shield')}
        continue;
      }
      defeat(e,true);
      if(e.kind==='flyer')refreshMoves();
    }
  }
  if(throwerStation?.active)throwerStation.spin(player);
  if(chaseStation?.active&&attack<spinDuration-.045)chaseStation.spin(player,chaseEnv);
}
// COMBAT-03: hopping onto a bounce (spring) enemy is a little forgiving. While Joelbot is already
// descending from above its head and only just outside the bounce radius (.82 to 1.3), a tiny nudge
// toward the head (at most 1.2 u/s, .35 in total per descent) goes through the normal movement step,
// so walls still stop it. Never when steering away (a deliberate miss), never from the side or below,
// never toward other enemy kinds (spiked helmets included), and the bounce itself is unchanged.
let bounceAssistUsed=0;
function bounceAssist(dt){
  const p=player;
  if(!airborne||p.vy>0){bounceAssistUsed=0;return null}
  if(p.vy===0||bounceAssistUsed>=.35||grip||vault||flight==='dive'||flight==='float'||flight==='submerged'||!dt)return null;
  const mx=horizontal(),mz=vertical(),s=Math.sin(angle),c=Math.cos(angle),wx=mx*c+mz*s,wz=mz*c-mx*s;
  for(const e of enemies){
    if(e.kind!=='spring'||e.dead||e.entering||e.stun>0)continue;
    const above=p.y-(e.y+.87),dx=e.x-p.x,dz=e.z-p.z;
    if(above<=.05||above>1.6||Math.abs(dx)>1.3||Math.abs(dz)>1.3)continue;
    const dist=Math.hypot(dx,dz);if(dist<=.8||dist>1.3)continue;
    if(wx*dx+wz*dz<0)continue;
    const step=Math.min(1.2*dt,dist-.8,.35-bounceAssistUsed);
    bounceAssistUsed+=step;
    return {x:dx/dist*step/dt,z:dz/dist*step/dt};
  }
  return null;
}
// Only the full-size Canopy bomb Carrier can catch a direct attack.
const CLAW_READY=.47,CLAW_TIMEOUT=1.78,CLAW_ESCAPE_COMMIT=.22,THROW_GETUP=.66;
const clawPrompt=document.querySelector('#carrier-escape'),clawWord=clawPrompt.querySelector('.prompt-glyph');
let clawPromptMode='';
function clawOwnsPlayer(){return throwCounter?.phase==='hold'}
function escapeClaw(){
  const a=throwCounter;
  if(paused||document.hidden||!a||a.phase!=='hold'||a.age<CLAW_READY||a.escapeAt!=null)return;
  a.escapeAt=a.age; // The fresh input is accepted now; the clang is on the spin's contact beat.
  if(!globalThis.joelAudio?.rotor?.('start'))sound('spin');
}
function syncClawCue(show){
  const mode=show?actionGlyph('spin'):'';
  if(mode===clawPromptMode)return;
  clawPromptMode=mode;clawPrompt.hidden=!mode;if(mode)clawWord.innerHTML=mode;
}
let throwCounter=null;
function throwRoom(x,y,z,solids){
  const hits=b=>!b.broken&&!b.oneWay&&b.car===undefined&&
    y+.96>undersideAt(b,x,z)&&y<(b.topAt?b.topAt(x,z):b.h)-.018&&inBounds(b,x,z,.24);
  // Explicit local carrier-plan lists keep their original order and cost.
  if(solids!==undefined)return !solids.some(hits);
  // Footprint candidates retain every custom/moving body and all boxes
  // that might meet a .24 clearance, in their original order. Preserve
  // the independent wall and exact vertical/horizontal test.
  if(!demo?.greybox)return !hits(wall)&&!platforms.some(hits);
  return !hits(wall)&&!footprintCandidates(x,z,demo.entryHeadlandFit?.wall).some(hits);
}
function throwGround(x,z,y,local=platforms,solids){
  if(local===platforms&&solids===undefined)local=localProbeFootprints(x,z);
  let floor=null;
  for(const b of local){
    // Plain platforms outside the bounded landing height cannot qualify.
    // Retain original shaped-height and clearance/water checks.
    if(b.broken||b.car!==undefined||(!b.topAt&&(b.h>y+.45||b.h<y-1.55||floor!==null&&b.h<floor))||!inBounds(b,x,z,-.19))continue;
    const top=b.topAt?b.topAt(x,z):b.h;
    // Canopy escorts step out above the dry bed. A bounded drop to an
    // actual dry surface is safe; a ledge, water or deep void is not.
    if(top>y+.45||top<y-1.55||floor!==null&&top<floor||!throwRoom(x,top+.055,z,solids))continue;
    const water=demo?.land?demo.waterAt?.({x,y:top,z}):null;
    if(!water||water.surface<=top+.08)floor=top;
  }
  return floor;
}
function throwFloor(x,z,y){return throwGround(x,z,y)!==null}
function carrierContact(st,d,dx,dz){
  const e=st.boss,p=player,relative=p.y-e.y;
  if(throwCounter||protection>0||!health||dazed||grip||vault||corkscrew||scout||fitting||labOn||
    demo?.opening?.playing||demo?.opening&&!demo.opening.armed||demo?.canopy?.intro||
    demo?.carrying||demo?.transfer||demo?.sliding||relative<-.24||relative>e.height+.045||
    d<.05)return null;
  // The existing rotor hardware reaches to r + SPIN_R, not the boot-contact
  // shell. Use that same envelope for a verified grounded or airborne strike.
  if(attack>=.045&&flight!=='dive'&&flight!=='submerged'&&flight!=='float'&&e.grabSpin!==npcSpinId){
    if(d<=e.r+st.t.SPIN_R&&relative+.70>=.16&&relative+.30<=e.height+.10){
      const gap=Math.max(0,d-e.r-.37);
      for(let i=1;i<=5&&gap>.025;i++){
        const f=1-gap*i/(5*d);
        if(!throwRoom(e.x+dx*f,p.y+.25,e.z+dz*f))return null;
      }
      return 'spin';
    }
  }
  if(d>e.r+.43)return null;
  return airborne&&['ordinary','double','rebound','dash','kick'].includes(flight)&&
    (-(p.vx*dx+p.vz*dz)/d>.55||d<e.r+.015&&p.vy<-.55)?'jump':null;
}
// Fit the existing hurt-flight integrator to a real dry direction:
// predict its heights and .4/s air friction, then use ordinary physics
// and its collision/capped endpoint to do the actual work at runtime.
const LONG_CARRIER_THROW=13.86;
function carrierArc(Y,ground,distance){
  const lift=distance<=.02?-1.2:2.8+4.45*smooth((distance-.60)/11.5);
  let y=Y,v=lift,travel=0,speed=1;const hops=[];
  for(let i=0;i<165;i++){
    speed*=Math.exp(-.4/120);travel+=speed/120;
    v-=gravity/120*(1-.34*(1-smooth(Math.abs(v)/2.3))+.28*smooth(-v/6));
    y+=v/120;hops.push([travel,y]);
    if(v<0&&y<=ground)break;
  }
  return {lift,pace:distance/Math.max(.001,travel),hops};
}
function carrierGrab(st,dx,dz,kind){
  const e=st.boss,p=player,direction=Math.atan2(dx,dz),radius=e.r+.43;
  const span=LONG_CARRIER_THROW+radius+2.1;
  const local=platforms.filter(b=>Math.abs(e.x-b.x)<=span+b.w/2&&Math.abs(e.z-b.z)<=span+b.d/2);
  const solids=[wall,...local],Y=e.y+2.96;
  const floor=(x,z)=>throwGround(x,z,e.y,local,solids);
  let plan=null,score=-Infinity;
  for(const bend of [0,.19,-.19,.38,-.38,.60,-.60,.86,-.86]){
    const h=direction+bend,dx=Math.sin(h),dz=Math.cos(h),X=e.x+dx*radius,Z=e.z+dz*radius;
    const drop=floor(X,Z);
    if(drop===null||floor(X+.25*dz,Z-.25*dx)===null||floor(X-.25*dz,Z+.25*dx)===null)continue;
    let valid=true;
    for(let i=1;i<=10;i++){
      const k=i/10,x=p.x+(X-p.x)*k,z=p.z+(Z-p.z)*k,y=p.y+(Y-p.y)*k+.075*Math.sin(Math.PI*k);
      if(Math.hypot(x-e.x,z-e.z)<e.r+.32||!throwRoom(x,y,z,solids)){valid=false;break}
    }
    if(!valid)continue;
    // Never jump over water, a sheer ledge or a gap just because the
    // far endpoint looks dry. Scan centre and both feet/shoulders.
    const bounds=[];
    let d=0,prev=drop;
    do{
      const xx=X+dx*d,zz=Z+dz*d,a=floor(xx,zz),b=floor(xx+.33*dz,zz-.33*dx),c=floor(xx-.33*dz,zz+.33*dx);
      if(a===null||b===null||c===null||Math.abs(a-prev)>.38||Math.abs(a-b)>.41||Math.abs(a-c)>.41)break;
      bounds.push([d,a]);prev=a;
      if(d>=LONG_CARRIER_THROW)break;
      d=Math.min(LONG_CARRIER_THROW,d+.34);
    }while(true);
    for(let j=bounds.length-1;j>=0;j--){
      const [distance,ground]=bounds[j],rank=distance-Math.abs(bend)*5.7;
      if(rank<=score)break;
      const arc=carrierArc(Y,ground,distance);
      let clear=true;
      // Every third physics step (~.45m at maximum impulse). Finer
      // ground samples above plus normal collision catch thin boundaries.
      for(let i=0;i<arc.hops.length;i+=2){
        const [q,y]=arc.hops[i],s=Math.min(distance,q*arc.pace),xx=X+dx*s,zz=Z+dz*s;
        if(![-.33,0,.33].every(w=>throwRoom(xx+dz*w,y,zz-dx*w,solids))){clear=false;break}
      }
      if(clear){
        score=rank;plan={dx,dz,h,X,Y,Z,distance,ground,drop,lift:arc.lift,pace:arc.pace};
        if(bend===0&&distance>=LONG_CARRIER_THROW-.01)break;
        break;
      }
    }
    if(bend===0&&plan?.distance>=LONG_CARRIER_THROW-.01)break;
  }
  if(!plan)return false;
  const start={x:p.x,y:p.y,z:p.z},face=plan.h+Math.PI;
  const a={e,st,...plan,start,kind,phase:'hold',age:0,face,generation:e.generation,startTime:waterClock,
    x:p.x,y:p.y,z:p.z,released:null,escapeAt:null,hit:false,side:0};
  const old=Math.atan2(Math.sin(angle-plan.h),Math.cos(angle-plan.h));
  a.side=old<-.10?-1:1;
  throwCounter=e.clawCounter=a;if(kind==='spin')e.grabSpin=npcSpinId;
  // The committed scoop continues its original aim/flight and timers. Use a
  // separate visual facing for the receiving claw, without altering its launch.
  a.yaw=plan.h-.34;
  p.vx=p.vy=p.vz=0;p.face=face;flight='hurt';airborne=true;
  daze(.24);
  return true;
}
function clearThrowCounter(){
  if(throwCounter?.e?.clawCounter===throwCounter)throwCounter.e.clawCounter=null;
  throwCounter=null;
  syncClawCue(false);
}
function releaseCarrier(a,escaped){
  a.phase=escaped?'drop':'air';a.released=waterClock;a.age=0;
  const p=player;
  if(!escaped){
    damage(a.e.x,a.e.z); // Only the missed escape deals one ordinary point.
    if(!health){clearThrowCounter();return}
  }
  const pace=escaped?0:a.pace;
  p.vx=a.dx*pace;p.vz=a.dz*pace;p.vy=escaped?-1.2:a.lift;
  p.face=a.face;flight='hurt';airborne=true;moveAge=0;daze(escaped?.76:1.12);
}
function stepThrowCounter(dt){
  const a=throwCounter;
  if(!a)return false;
  if(!health){clearThrowCounter();return false}
  if(a.phase==='hold'){
    if(!a.st.active||a.e.generation!==a.generation||a.e.state==='dead'||a.e.state==='hurt'||
       scout||labOn||fitting||demo?.opening?.playing||demo?.canopy?.intro){
      releaseCarrier(a,true);return false;
    }
    waterClock+=dt;protection=Math.max(0,protection-dt);
    a.age+=dt;
    const u=smooth(a.age/.57),p=player;
    p.x=a.x=a.start.x+(a.X-a.start.x)*u;
    p.z=a.z=a.start.z+(a.Z-a.start.z)*u;
    p.y=a.y=a.start.y+(a.Y-a.start.y)*u+.075*Math.sin(Math.PI*u);
    p.face=a.face;
    const follow=1-Math.exp(-14*dt);
    cx+=(p.x-cx)*follow;cy+=(p.y+.76-cy)*follow;cz+=(p.z-cz)*follow;
    if(bossStation?.active)bossStation.update(dt,bossEnv);
    if(demo?.greybox&&demo.active)demo.canopy.fight?.(dt,bossEnv);
    // Run the committed bomb simulation through the inspection, including
    // a returned bomb that actually knocks the carrier out of the grab.
    if(!a.st.active||a.e.state==='hurt'||a.e.state==='dead'){releaseCarrier(a,true);return true}
    if(a.escapeAt!=null){
      const spin=a.age-a.escapeAt;
      if(!a.hit&&spin>=.105){
        a.hit=true;a.e.clawClang=waterClock;strike(.56);sound('rail');
      }
      if(spin>=CLAW_ESCAPE_COMMIT)releaseCarrier(a,true);
    }else if(a.age>=CLAW_TIMEOUT)releaseCarrier(a,false);
    return true;
  }
  if(flight==='float'||flight==='submerged'||demo?.sliding||demo?.transfer){
    dazed=0;clearThrowCounter();return false;
  }
  if(a.phase==='drop'){
    a.age+=dt;
    if(!airborne||a.age>1.35){dazed=0;clearThrowCounter()}
    return false;
  }
  if(a.phase==='air'&&airborne){
    // Do not coast beyond the last checked landing point, including on a
    // lower bed with more hang-time than the centre apron.
    const used=(player.x-a.X)*a.dx+(player.z-a.Z)*a.dz;
    const speed=Math.max(0,a.dx*player.vx+a.dz*player.vz);
    const cap=Math.max(0,a.distance-used)/dt;
    if(cap<speed){player.vx=a.dx*cap;player.vz=a.dz*cap}
  }
  if(a.phase==='air'&&!airborne){
    a.phase='down';a.age=0;daze(THROW_GETUP);
    player.vx*=.23;player.vz*=.23;
  }else{
    a.age+=dt;
    if(a.phase==='down'&&a.age>=THROW_GETUP||a.phase==='air'&&a.age>1.55){dazed=0;clearThrowCounter()}
  }
  return false;
}
function touchEnemy(oldY){
  const p=player;
  for(const e of enemies){
    if(e.dead||e.entering||e.stun>0||e.pulseFall&&e.pulseFall.age<e.pulseFall.duration)continue;
    const dx=p.x-e.x,dz=p.z-e.z;
    // Neither a regular body nor a slide attack can reach outside this
    // rectangle. Keep the original circular checks for all possible hits.
    if(Math.abs(dx)>1.23||Math.abs(dz)>1.23)continue;
    const distance=Math.hypot(dx,dz);
    // A low sweeping hit reaches the feet before body contact.
    if(slide>0&&e.kind!=='flyer'&&Math.abs(p.y-e.y)<.52&&distance<1.23){
      if(e.kind!=='armour'){defeat(e,true);continue}
      e.brace=.84;e.heading=Math.atan2(p.x-e.x,p.z-e.z);
      slide=0;p.vx*=-.45;p.vz*=-.45;sound('rail');return false;
    }
    const top=e.y+(e.height||.87);
    if(distance>.82||p.y>top||p.y<e.y-.1)continue;
    if(oldY>=top-.2&&p.vy<0){
      if(throwCounter)continue;
      // Spiked heads hurt a stomp. The bulwark's spikes give way only to a corkscrew dive.
      if(e.kind==='helmet'||e.kind==='bulwark'&&!corkscrew){
        if(protection<=0&&!(e.tutorial&&e.safeUntil>waterClock)){
          // A raised Holo Shield turns the spikes into a short bounce.
          if(damage(e.x,e.z,false,e)==='shield'){e.stun=.4;p.y=top;p.vy=Math.max(p.vy,6.2);return true}
          e.laugh=1;e.heading=Math.atan2(p.x-e.x,p.z-e.z);return true;
        }
        continue;
      }
      mark('stomp');
      if(e===demo?.works?.spring)demo.works.bounced=true;
      if(e.kind==='spring'){e.stun=.19;strike(.62)}
      else defeat(e);
      contact(.85);
      p.y=top;
      if(e.kind!=='spring'&&(corkscrew||flight==='dive'&&ctrlHeld()))continue;
      if(flight==='dive')mega=true;
      refreshMoves();
      grip=null;
      launch(e.kind==='spring'?(mega?16.5:14.3):mega?11.7:10.4,'rebound',e.kind==='spring'?'throwerSpring':undefined);
      puff();
      return true;
    }
    if(!(e.safeUntil>waterClock)&&!e.brace&&distance<.65&&oldY<top-.2&&protection<=0){
      const shielded=damage(e.x,e.z,false,e)==='shield';e.stun=.4;
      // Absorbed: the bot staggers and Joelbot is nudged clear. Movement continues.
      if(shielded){const d=distance||1;p.vx=4.2*dx/d;p.vz=4.2*dz/d;continue}
      return true;
    }
  }
  return false;
}
let mega=false,sprinting=false,chargedLaunch=false;
function runSpeed(){
  return (sprinting?8.3:5.7)+Math.max(0,combo-1)*.7;
}
let angle, targetAngle, cx, cy, cz, width, height;
let jumpBuffer=0, grace=0, airborne=false, gait=0, clock=0;
let moveAge=0,flight="ordinary", diveTime=0, impact=null;
let npcDiveId=0;
const hangDuration=.18;
const dashDuration=.21;
let landingAge=1,landingForce=0,brakeTime=0;
function contact(force){
  landingAge=0;
  landingForce=Math.min(1,force);
}
function smooth(t){
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}
let combo=0, chainTime=0, flipTime=0, dashTime=0, kickTime=0;
let canDouble=true, canDash=true;
let grip=null, lastWall=null, vault=null, waveHop=false;
const vaultReach=.62;
// Ladders (v0.57): a map lists demo.ladders = [{x,z,nx,nz,half,y0,y1}] in world space, where (nx,nz)
// points out from the rungs toward the climber. Push toward the rungs to grab on, forward climbs
// and back descends, the top steps off onto the platform behind, and a jump lets go backwards.
let onLadder=null;
function ladderStep(p,mx,mz,dt){
  const into=l=>-(mx*l.nx+mz*l.nz);
  if(onLadder&&jumpBuffer>0){
    // A jump on the rungs: let go, push away from them, and let this step's normal jump launch.
    const l=onLadder;onLadder=null;p.vx=l.nx*3.6;p.vz=l.nz*3.6;grace=.12;airborne=false;return false;
  }
  if(onLadder&&(p.vy>.01||flight!=='ordinary'||demo.carrying)){
    // A jump (or anything else) took over: push away from the rungs and let physics run.
    const l=onLadder;onLadder=null;p.vx=l.nx*3.6;p.vz=l.nz*3.6;airborne=true;return false;
  }
  if(!onLadder){
    // Walkers and swimmers (a ladder out of the water) can grab on.
    // The gap's surface spring may settle with a tiny positive residual.
    // Accept a settled swimmer at either wall without grabbing during a jump.
    const settled=flight==='float'&&demo.greybox&&p.vy<.001&&
      (basin()===demo.water||summitAscent&&basin()===summitAscent.pool);
    if(flight!=='ordinary'&&flight!=='float'||demo.carrying||p.vy>0&&!settled)return false;
    const found=demo.ladders.find(l=>{
      const dx=p.x-l.x,dz=p.z-l.z,out=dx*l.nx+dz*l.nz,side=Math.abs(-dx*l.nz+dz*l.nx);
      if(l.enabled===false)return false;
      if(l.lip&&side<l.half&&Math.abs(p.y-l.y1)<.01&&out>=-.55&&out<=.16&&into(l)<-.5)return true;
      return out>-.05&&out<.8&&side<l.half&&p.y>=l.y0-.15&&p.y<l.y1-.3&&into(l)>.5;
    });
    if(!found)return false;
    if(found.lip){
      const out=(p.x-found.x)*found.nx+(p.z-found.z)*found.nz;
      found.travel=p.y>=found.y1-.01?found.y1+.64-out:p.y;
    }
    resetMoves();onLadder=found;flight='ordinary';sound('step');
  }
  const l=onLadder,side=-(p.x-l.x)*l.nz+(p.z-l.z)*l.nx,climb=Math.max(-1,Math.min(1,into(l)*1.4));
  p.vx=p.vy=p.vz=0;airborne=false;grace=.12;
  p.face=Math.atan2(-l.nx,-l.nz);
  if(l.lip){
    // Trace the lip at walking speed in either direction. Reversing never
    // snaps the rider onto the floor or through the retaining wall.
    l.travel=Math.max(l.y0,Math.min(l.y1+l.lip,l.travel+climb*dt*4.4));
    const out=.64-Math.max(0,l.travel-l.y1);
    const normal=(p.x-l.x)*l.nx+(p.z-l.z)*l.nz;
    const offset=normal+Math.max(-dt*6,Math.min(dt*6,out-normal));
    p.x=l.x+l.nx*offset-l.nz*side;p.z=l.z+l.nz*offset+l.nx*side;
    p.y=Math.min(l.y1,l.travel);gait+=Math.abs(climb)*dt*7;
    if(l.travel===l.y1+l.lip||l.travel===l.y0&&climb<0){onLadder=null;land()}
  }else{
    p.x=l.x+l.nx*.38-l.nz*side;p.z=l.z+l.nz*.38+l.nx*side;
    const before=p.y;p.y=Math.max(l.y0,p.y+climb*3.2*dt);gait+=Math.abs(p.y-before)*1.6;
    if(p.y>=l.y1){
      // Over the top: step onto the platform behind the rungs.
      p.y=l.y1;p.x-=l.nx*1;p.z-=l.nz*1;onLadder=null;land();
    }else if(p.y<=l.y0&&climb<0){onLadder=null;land()}
  }
  const follow=1-Math.exp(-4*dt);
  cx+=(p.x-cx)*follow;cz+=(p.z-cz)*follow;cy+=(p.y+.85-cy)*(1-Math.exp(-8*dt));
  return true;
}
// Food Court mini slides. A ground pound over the upper chute sits Joelbot on
// its fitted floor. The rider owns movement until the lip, like a ladder does.
let chute=null,chuteCameraMix=0,chuteCameraYaw=0;
function enterChute(b){
  const c=b.chute,p=player,length=c.to-c.from;
  if(demo?.carrying||p.vy>=0||Math.abs(p.x-c.x)>c.half||p.z>c.from+c.entry*length)return false;
  resetMoves();finishTwist();
  flight='ordinary';airborne=false;impact=null;mega=false;grace=jumpBuffer=slide=skim=0;
  p.vx=p.vy=p.vz=0;
  chute={b,c,z:p.z,off:p.x-c.x,v:1.9,pitch:0,spray:0};
  chuteCameraYaw=c.label==='yellow'?-1.05:1.05;
  strike(.42);sound('skim');
  return true;
}
function chuteStep(dt,steer){
  const r=chute,c=r.c,p=player,film=demo?.palm?.court?.splash;
  if(!health||r.b.broken||flight!=='ordinary'||airborne){chute=null;return false}
  const grade=(c.topAt(r.z-.05)-c.topAt(r.z+.05))/.1,slope=Math.atan(grade),wet=!!film?.powered();
  // Gravity along the moulded curve, with less drag on running water.
  r.v=Math.max(1.8,Math.min(5.2,r.v+(gravity*.32*Math.sin(slope)-(wet?.26:.40)*r.v)*dt));
  r.z+=r.v*Math.cos(slope)*dt;
  // The chute gathers an off-centre rider in; a little steering stays on its flat floor.
  r.off+=(.17*Math.max(-1,Math.min(1,steer))-r.off)*(1-Math.exp(-7*dt));
  r.pitch+=(slope-r.pitch)*(1-Math.exp(-20*dt));
  const past=Math.max(0,Math.min(1,(r.z-c.to)/.32));
  p.x=c.x+r.off;p.z=r.z;
  p.y=c.topAt(r.z)+1.25*Math.max(0,Math.abs(r.off)-.45)**1.3;
  p.y+=(c.floor-p.y)*past;
  p.face=0;p.vx=p.vy=0;p.vz=r.v*Math.cos(slope);
  running=sprinting=false;sprintKick=jumpBuffer=slide=0;
  if(wet&&(r.spray-=dt)<=0){
    r.spray=.075;r.side=-(r.side||1);
    film.step(waterClock,p.x+.24*r.side,p.y,p.z+.1,.62,0);
  }
  if(past>=1){
    // Ordinary footing again, carrying the last of the glide into the shallows.
    chute=null;p.y=c.floor;land();grace=.12;
    p.vz=Math.min(4.6,r.v);kickTime=.16;
    if(wet){sound('splash');film.step(waterClock,p.x,p.y,p.z+.25,2.1,0)}
  }
  const follow=1-Math.exp(-7*dt);
  cx+=(p.x-cx)*follow;cz+=(p.z+p.vz*.12-cz)*follow;cy+=(p.y+.85-cy)*(1-Math.exp(-10*dt));
  return true;
}
const dust=[];
function refreshMoves(){
  waveHop=false;
  canDouble=true;
  canDash=true;
  lastWall=null;
}
function resetMoves(){
  slideHold=null;
  clearTouchCombos();setTouchSprint(false);
  refreshMoves();
  chargedLaunch=mega=sprinting=false;
  landingAge=1;landingForce=brakeTime=0;
  combo=chainTime=flipTime=dashTime=kickTime=0;
  grip=vault=null;onLadder=null;chute=null;chuteCameraMix=0;
}
function puff(){
  for(let i=0;i<18;i++){
    const angle=i*2.4, speed=1.6+Math.random()*2.4;
    dust.push({x:player.x,y:player.y+.06,z:player.z,age:0,
      vx:Math.sin(angle)*speed,vz:Math.cos(angle)*speed,vy:.5+Math.random()*1.2});
  }
}
// World-space exhaust lingers behind the launch, even as the robot turns.
function exhaust(direction,force=1){
  const {x,y,z,face}=player,back=direction==='back',radial=direction==='ground';
  const dx=-Math.sin(face),dz=-Math.cos(face);
  for(let i=0;i<(radial?24:13);i++){
    const a=i*2.4,r=(radial?2.7:1.25)*(.65+.55*Math.random())*force;
    const v=back?(3+Math.random()*3)*force:0;
    dust.push({x:x+.21*Math.cos(a),y:y+(back?.55:direction==='up'?1.1:.11),z:z+.21*Math.sin(a),
      age:0,smoke:force*(.7+Math.random()*.5),vx:Math.cos(a)*r+dx*v,vz:Math.sin(a)*r+dz*v,
      vy:back?Math.sin(i)*1.6:radial?.15+Math.random():direction==='up'?4:-4});
  }
}
// Visual only. Sample jump intent at ignition so inertia and
// Photo Flight's key release cannot change the kind of exhaust.
let combinedBoost=false;
function launch(speed,kind,sfx){
  slideHold=null;
  // The same bank can be reached while swimming or standing on the
  // shelf as a wave passes. A fall from the deck never arms a pull-up.
  waveHop=kind==='ordinary'&&!airborne&&demo?.greybox&&basin()===demo.wave;
  combinedBoost=(kind==='double'||kind==='rebound')&&Math.hypot(horizontal(),vertical())>.15;
  if(kind==='double'||kind==='dash')exhaust(kind==='dash'?'back':'down');
  grinding=false;slide=skim=0;
  chargedLaunch=false;player.vy=speed;
  moveAge=0;flight=kind;
  sound(sfx??(kind==='ordinary'?'jump':kind));
  airborne=true;
  grace=jumpBuffer=flipTime=0;
  jumpTrace?.launch(kind,speed);
}
function wallJump(){
  const {nx,nz}=grip;
  player.vx=nx*7;
  player.vz=nz*7;
  player.face=Math.atan2(nx,nz);
  grip=null;
  kickTime=.19;
  canDouble=true;
  launch(9.8,'kick');
}
function nearLanding(){
  if(player.vy>=0)return false;
  // The club slab's h is the maximum possible bank height, not the
  // current tile's contact plane. Use the same local surfaces as the
  // actual underground landing sweep, including the animated top.
  if(demo?.club?.buried)return demo.club.playerShapes.some(b=>{
    if(b.broken||!inBounds(b,player.x,player.z))return false;
    const h=b.topAt?b.topAt(player.x,player.z):b.h;
    return player.y>=h&&player.y-h<.6;
  });
  return localProbeFootprints(player.x,player.z).some(b=>{
    if(b.broken)return false;
    // Only the Sun Wheel well and low tread replace the former bank datum.
    const h=b.sunBay?b.topAt(player.x,player.z):b.h;
    return player.y>=h&&player.y-h<.6&&inBounds(b,player.x,player.z);
  });
}
function jumpInput(fromTouch=false){
  const trace=fromTouch?jumpTrace:null;
  if(throwCounter)return trace?.input('throw counter');
  if(flight==='submerged'){
    trace?.input(plunge.lift?'already lifting':'lift');
    if(!plunge.lift){
      // Preserve the depth already earned, with a bonus for timing the ascent.
      const rising=smooth((plunge.age/plunge.duration-.48)/.24);
      plunge.lift=9+Math.sqrt(plunge.deepest)*2.2+4*rising;
      plunge.bonus=3.1+1.85*rising;
      plunge.liftAge=0;
      sound('boost');exhaust('down',1.35);
    }
    return;
  }
  if(grip){trace?.input('wall kick');wallJump();return}
  if(flight==='dive')return trace?.input('dive');
  const interrupt=attack>0;
  if(interrupt)finishTwist();
  if(vault||grace>0||!airborne||(!interrupt&&flight!=='hurt'&&nearLanding())){
    const touchCharge=fromTouch&&touchCrouchUntil>=performance.now()&&!airborne&&!demo?.carrying&&!chute&&!grinding&&!slide&&flight==='ordinary'&&Math.hypot(player.vx,player.vz)<.9;
    if(crouching()||touchCharge)mega=true;
    // Latch only this touch jump's crouched intent until the buffered launch.
    touchChargedJump=fromTouch&&(crouching()||touchCharge);touchCrouchUntil=0;
    // A stalled frame can receive two taps before the first step. Only pair
    // ordinary ground taps, never repeated requests while waiting to land.
    if(fromTouch&&!airborne&&grace>0&&flight==='ordinary'&&!mega&&!slide&&!grinding&&!onLadder&&!demo?.carrying){
      touchJumpTap=jumpBuffer>0&&(touchJumpTap==='released'||touchJumpTap==='double')?'double':'down';
    }else touchJumpTap=null;
    jumpBuffer=.21;
    trace?.input(vault?'vault':!airborne?'ground':grace>0?'grace':'near landing',true);
  // Holding the battery or cable allows one jump from the ground per airtime: no air jump.
  }else if(canDouble&&!demo?.carrying){
    canDouble=false;
    dashTime=0;
    trace?.input('double');
    launch(8.6,'double');
  }else{
    jumpBuffer=.21;
    trace?.input(demo?.carrying?'carrying':'double spent',true);
  }
}
let sprintKick=0,sprintLock=0,running=false,waterBurst=0,waterHeading=0;
let sprintSoundDrive=0;
function beginSkim(runout){
  resetMoves();
  skim=runout?.skimTime??1.18;sound('spray');
  flight='skim';airborne=false;grace=.12;
  if(runout)floatY=basin().surface-.58;
  player.y=runout?floatY+.63:.05;player.vy=0;
  const pace=runout?.speed??11.5;
  player.vx=Math.sin(player.face)*pace;player.vz=Math.cos(player.face)*pace;
  splash(runout?1.35:.55);
}
function startDash(fromPad=false){
  if(demo?.carrying)return;
  if(flight==='submerged'||flight==='float'){
    if(waterBurst>0||plunge?.used)return;
    if(plunge){plunge.used=true;plunge.burst=.115}
    else waterBurst=.24;
    const x=horizontal();
    const z=vertical();
    const profile=demo?.active&&demo.tutorial?.gallery(player)?.lock===1;
    waterHeading=fromPad||profile?aimPad():x||z?angle+Math.atan2(x,z):player.face;
    player.face=waterHeading;globalThis.joelAudio?.waterDash(flight==='submerged');splash(.45);return;
  }
  if(!airborne||!canDash||grip||vault||flight==='dive')return;
  if(attack)finishTwist();
  canDash=false;
  canDouble=true;
  dashTime=dashDuration;
  kickTime=0;
  if(fromPad)player.face=aimPad();
  launch(0,'dash');
  player.vx=Math.sin(player.face)*13;
  player.vz=Math.cos(player.face)*13;
}
function ctrlHeld(){return keys.has('ControlLeft')||keys.has('ControlRight')}
// Only a continuous Dive press through a ground slide can override the speed gate.
let slideHold=null;
function canHoldSlide(){
  return ctrlHeld()&&!airborne&&flight==='ordinary'&&!grinding&&!skim&&!chute&&!onLadder&&
    !grip&&!vault&&!attack&&!demo?.carrying&&!demo?.palm?.raft?.mounted&&!demo?.spares?.rider&&!padInTransit();
}
function crouching(){
  return !demo?.carrying&&!chute&&ctrlHeld()&&!airborne&&!grinding&&!slide&&flight==='ordinary'&&
    (Math.hypot(player.vx,player.vz)<.65||slideHold==='crouch'&&canHoldSlide());
}
function ridingGantry(){
  const c=demo?.active&&demo.greybox&&demo.works.perimeter.carriage;
  return c&&Math.abs(c.v)>.1&&demo.aboard(player,c)?c:null;
}
function startDive(fromPad=false,fromTouch=false){
  if(demo?.carrying)return;
  if(demo?.spares?.rider){
    demo.spares.leave(player,flight==='float');
    if(flight!=='float'&&!airborne)return;
  }
  if(demo?.palm?.raft?.mounted){
    const wet=flight==='float'||skim>0;
    demo.palm.leaveRaft(player,wet);
    if(!wet&&!airborne)return;
  }
  if(!airborne&&flight==='ordinary'&&!grinding&&slide<=0){
    // The moving deck supplies forward motion even with the stick centred.
    const ride=ridingGantry();
    if(!ride&&Math.hypot(player.vx,player.vz)<.65&&!stick.x&&!stick.z&&!padMoving()&&
      !['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].some(k=>keys.has(k)))return;
    slideHold='slide';
    if(ride){player.face=ride.v>0?0:Math.PI;slide=.83;sound('skim');puff();return}
    if(fromPad&&padMoving())player.face=aimPad();
    slide=.83;sound('skim');
    const speed=Math.max(9,Math.hypot(player.vx,player.vz)+1.3);
    player.vx=Math.sin(player.face)*speed;player.vz=Math.cos(player.face)*speed;
    puff();return;
  }
  if(skim>0){skim=0;flight='float'}
  if(vault||flight==='dive'||(!airborne&&flight!=='float'))return;
  const surface=flight==='float';
  const bufferedSpin=fromTouch&&airborne&&touchSpinUntil>=performance.now()&&!dazed&&!hero;
  corkscrew=airborne&&(attack>0||bufferedSpin);touchSpinUntil=touchCrouchUntil=0;if(corkscrew&&attack<=0)attack=.16;
  npcDiveId++;
  grip=null;
  dashTime=kickTime=flipTime=0;
  diveTime=surface?hangDuration:0;
  flight='dive';sound(corkscrew?'diveCorkscrew':'dive');
  grace=jumpBuffer=0;
  player.vy=Math.min(player.vy,-10);
}
const gravity=21;
let cameraDistance=9;
const distanceSlider=document.querySelector('#distance');
distanceSlider.oninput=()=>{
  cameraDistance=Number(distanceSlider.value);
  document.querySelector('#distance-value').textContent=cameraDistance.toFixed(1);
};
distanceSlider.onchange=()=>{if(!pauseMenu.open)distanceSlider.blur()};
const framingSlider=document.querySelector('#framing'),framingValue=document.querySelector('#framing-value');
let cameraFraming=8;const framingStore='joelbot.cameraFraming';
try{const saved=localStorage.getItem(framingStore);if(saved!==null&&Number.isFinite(Number(saved)))cameraFraming=Math.max(-20,Math.min(20,Number(saved)))}catch{}
function labelFraming(){
  framingSlider.value=cameraFraming;framingValue.textContent=cameraFraming===0?'Centered':Math.abs(cameraFraming)+'% '+(cameraFraming>0?'lower':'higher');
}
if(framingSlider){labelFraming();framingSlider.oninput=()=>{cameraFraming=Math.max(-20,Math.min(20,Number(framingSlider.value)||0));labelFraming();if(!isolatedGame)try{localStorage.setItem(framingStore,String(cameraFraming))}catch{}};framingSlider.onchange=()=>{if(!pauseMenu.open)framingSlider.blur()}}

let pitch, targetPitch;
let manualLook=0;
let apronTurn=null,millTurn=null,millHold=null;
const stick={id:null,x:0,z:0},pad=document.querySelector('#stick'),padMove={x:0,z:0};
function horizontal(){return stick.x+padMove.x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))}
function vertical(){return stick.z+padMove.z+Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))}
// One pointer owns a hold until it ends, even outside the original target.
// Window listeners also handle WebKit losing the ability to capture on down.
// physicalKeys: held key or mouse button -> the action token it pressed, so a release always matches its press.
const fingers=new Map(),physicalKeys=new Map();
let swipe=null;
const followButton=document.querySelector('#touch-follow');
let followTouch=true;
try{followTouch=localStorage.getItem('joelbot.touchFollow')!=='off'}catch{}
function labelFollow(){
  followButton.setAttribute('aria-pressed',String(followTouch));
  followButton.textContent='Touch camera follow · '+(followTouch?'On':'Off');
}
if(followButton){
  labelFollow();
  followButton.onclick=()=>{
    followTouch=!followTouch;labelFollow();
    if(!isolatedGame)try{localStorage.setItem('joelbot.touchFollow',followTouch?'on':'off')}catch{}
  };
}
function projectStick(){
  const co=Math.cos(stick.offset),si=Math.sin(stick.offset);
  stick.x=stick.rawX*co-stick.rawZ*si;
  stick.z=stick.rawZ*co+stick.rawX*si;
}
function releaseStick(){
  if(stick.id!==null)apronTurn=null;
  stick.x=stick.z=stick.rawX=stick.rawZ=stick.offset=stick.time=stick.rate=0;
  stick.id=null;
  if(pad?.firstElementChild)pad.firstElementChild.style.transform='';
  if(pad){pad.removeAttribute('data-floating');pad.style.left=pad.style.top=''}
}
function steer(e){
  const dx=e.clientX-stick.cx,dz=e.clientY-stick.cy;
  const len=Math.hypot(dx,dz),radius=stick.radius,scale=Math.min(1,radius/Math.max(len,.01));
  const strength=Math.max(0,Math.min(1,(len/radius-.085)/.915))/Math.max(.01,len);
  const x=dx*strength,z=dz*strength;
  // A deliberate change of thumb direction starts a new camera-relative line.
  if(!strength||Math.hypot(x-stick.anchorX,z-stick.anchorZ)>.32){
    stick.anchorX=x;stick.anchorZ=z;stick.offset=stick.time=stick.rate=0;
  }
  stick.rawX=x;stick.rawZ=z;projectStick();
  pad.firstElementChild.style.transform='translate('+dx*scale+'px,'+dz*scale+'px)';
}
// Numeric pointer IDs and Touch identifiers are independent. Keep the first
// stream as owner for the entire hold, even if capture is unavailable.
const jumpButton=document.querySelector('.touch.controls [data-key=Space]');
const touchButtons=new Set(document.querySelectorAll('.touch.controls button'));
const byControl=new Map(),byTouch=new Map(),previousContact=new Map();
const orphanMoves=new Map(),rejectedStarts=[];
function startPoint(e,p){
  return {x:p.clientX,y:p.clientY,stamp:e.timeStamp,at:performance.now()};
}
function nearbyStart(c,e,p,ms=80,radius=16){
  return performance.now()-c.at<=ms&&Math.abs(e.timeStamp-c.stamp)<=ms&&
    Math.hypot(p.clientX-c.x,p.clientY-c.y)<=radius;
}
// A rejected thumb's other stream must not retry after the owner lifts.
function rejectContact(e,p,node,reason){
  if(e.isTrusted&&(p!==e||e.pointerType==='touch')){
    if(rejectedStarts.length===16)rejectedStarts.shift();
    rejectedStarts.push({...startPoint(e,p),node,active:byControl.get(node),raw:p!==e,id:p===e?e.pointerId:p.identifier});
  }
  jumpTrace?.route(p,node,reason);
}
function endRejected(raw,id,stamp){
  for(const r of rejectedStarts)if(r.raw===raw&&r.id===id&&r.end==null)r.end=stamp;
}
// A later paired touchstart can postdate the owning pointerdown.
function touchStarted(c){return Math.max(c.stamp,c.touchStamp??c.stamp)}
function bindTouch(c,e,p){
  c.touchId=p.identifier;c.touchTarget=p.target;c.touchStamp=e.timeStamp;
  byTouch.set(c.touchId,c);
}
function duplicateStart(e,p,node){
  const raw=p!==e,prev=previousContact.get(node);
  // Only suppress counterparts stamped DURING a closed hold. Fresh taps
  // after release may immediately reuse both the position and the ID.
  if(prev&&e.timeStamp<prev.end&&e.timeStamp>=prev.stamp&&nearbyStart(prev,e,p)&&
     (raw?prev.touchId==null:prev.raw)){
    jumpTrace?.route(p,node,raw?'delayed touchstart':'delayed pointerdown');
    return true;
  }
  const rejected=rejectedStarts.findIndex(r=>r.node===node&&r.raw!==raw&&
    (r.end==null||e.timeStamp<r.end)&&(r.active?.end==null||e.timeStamp<r.active.end)&&nearbyStart(r,e,p));
  if(rejected>=0){
    rejectedStarts.splice(rejected,1);
    jumpTrace?.route(p,node,'counterpart rejected');
    return true;
  }
  const c=byControl.get(node);
  if(!c)return false;
  if(raw&&c.touchId==null&&nearbyStart(c,e,p)){
    bindTouch(c,e,p);
    jumpTrace?.route(p,node,'pointer already routed',c);
    return true;
  }
  if(!raw&&c.raw&&!c.overlap&&nearbyStart(c,e,p)&&
     (c.pointerId==null||c.pointerId===e.pointerId)){
    c.pointerId=e.pointerId;c.pointerStamp=e.timeStamp;c.orphan=false;
    jumpTrace?.route(p,node,'touchstart already routed',c);
    return true;
  }
  if(raw?c.touchId!==p.identifier:c.raw&&c.pointerId==null)c.overlap=true;
  return false;
}
function rememberContact(e,p,node,owner){
  const raw=p!==e;
  const c={...startPoint(e,p),owner,node,raw,target:p.target,
    touchId:null,pointerId:raw?null:e.pointerId};
  if(raw){
    bindTouch(c,e,p);
    // Duo sometimes delivers the first pointermove at the exact start
    // before touchstart. It can corroborate an end, never initiate input.
    const matches=[];
    for(const [id,m] of orphanMoves){
      if(m.target===p.target&&nearbyStart(m,e,p,8,2))matches.push(id);
    }
    if(matches.length===1){
      c.pointerId=matches[0];c.orphan=true;orphanMoves.delete(c.pointerId);
    }
  }
  byControl.set(node,c);
  return c;
}
function visibleControl(node){
  return node&&!node.disabled&&node.getClientRects().length&&getComputedStyle(node).visibility==='visible';
}
window.addEventListener('touchstart',e=>{
  if(!e.isTrusted)return;
  // The all-touches-ended safety net may never run with a stick held.
  const live=Array.from(e.touches);
  for(const c of byTouch.values()){
    if(e.timeStamp>=touchStarted(c)&&!live.some(t=>t.identifier===c.touchId))
      finishFinger(c.owner,false,'touch absent',e.timeStamp);
  }
  for(let i=0;i<e.changedTouches.length;i++){
    const t=e.changedTouches[i],node=t.target;
    jumpTrace?.touchStart(e,t);
    // A Touch keeps its original target through a drag. A newer start on a
    // different target proves ID reuse even if the old end never arrived.
    const old=byTouch.get(t.identifier);
    if(old&&node!==old.touchTarget&&e.timeStamp>touchStarted(old))
      finishFinger(old.owner,false,'touch id reused',e.timeStamp);
    if(node!==canvas&&node!==pad&&!touchButtons.has(node))continue;
    if(paused||document.hidden||fitting||deathRun||
       globalThis.joelTitle?.active||globalThis.joelTitle?.settling)continue;
    if(byTouch.has(t.identifier)){jumpTrace?.route(t,node,'touch busy');continue}
    if(!visibleControl(node)){jumpTrace?.route(t,node,'unavailable');continue}
    if(node!==jumpButton){
      // #stick::before extends 11px from the padding edge, 8px past its 3px border.
      const r=node.getBoundingClientRect(),extra=node===pad?8:0;
      if(t.clientX<r.left-extra||t.clientX>r.right+extra||t.clientY<r.top-extra||t.clientY>r.top+r.height+extra){
        jumpTrace?.route(t,node,'outside target');continue;
      }
    }
    startControl(e,t,node);
  }
},{capture:true,passive:true});
function claim(e,p,node,key){
  const raw=p!==e,touch=raw||e.pointerType==='touch',id=raw?'touch:'+p.identifier:e.pointerId;
  if(paused||fitting||finale?.active||speaker==='counter'||fingers.has(id)){
    rejectContact(e,p,node,paused?'pause':fitting?'fitting':finale?.active?'finale':speaker==='counter'?'counter':'pointer busy');
    return;
  }
  if(!raw)e.preventDefault();
  const active=byControl.get(node);
  if(touch&&e.isTrusted&&duplicateStart(e,p,node))return;
  if(node===pad&&stick.id!==null){rejectContact(e,p,node,'stick busy');return}
  if(node===jetButton&&pulse.source!==null){rejectContact(e,p,node,'pulse busy');return}
  if(node===canvas&&swipe!==null){
    // Only the old pointer-only stale capture recovery may replace an owner.
    if(raw||!touch||active?.touchId!=null||canvas.hasPointerCapture?.(swipe)){
      rejectContact(e,p,node,'camera busy');return;
    }
    finishFinger(swipe);
  }
  if(node!==canvas&&node.hasAttribute('data-held')){
    if(raw||!touch||active?.touchId!=null){rejectContact(e,p,node,'owner busy');return}
    const owners=[...fingers].filter(([,h])=>h.node===node);
    if(owners.some(([id])=>node.hasPointerCapture?.(id))){rejectContact(e,p,node,'owner captured');return}
    for(const [id] of owners)finishFinger(id,false,'stale owner');
    node.removeAttribute('data-held');
  }
  const contact=touch&&e.isTrusted?rememberContact(e,p,node,id):null;
  fingers.set(id,{node,key,touch,contact});
  if(node!==canvas)node.setAttribute('data-held','');
  if(!raw)try{node.setPointerCapture(id)}catch{}
  jumpTrace?.route(p,node,'claimed',contact);
  return id;
}
function finishFinger(id,fire=false,reason='cleanup',stamp){
  const hold=fingers.get(id);
  if(!hold)return;
  const {node,key,touch,contact}=hold;
  const pulseBefore=jumpTrace&&node===jetButton?pulse.serial:null;
  if(contact){
    contact.end=stamp;
    contact.endedByTouch=reason==='touchend'||reason==='touchcancel';
    byControl.delete(node);
    if(contact.touchId!=null)byTouch.delete(contact.touchId);
    previousContact.set(node,contact);
  }
  // A genuine release (not cancellation) arms a brief touch-only combo.
  if(touch&&key==='Space'&&touchJumpTap==='down')touchJumpTap=fire?'released':null;
  if(touch&&fire){
    if(key==='KeyF'&&!abilityWheel.open&&airborne&&attack>0&&!overheated&&!dazed)touchSpinUntil=performance.now()+touchComboGrace;
    if(key==='ControlLeft'&&crouching())touchCrouchUntil=performance.now()+touchComboGrace;
  }
  fingers.delete(id);node.removeAttribute('data-held');
  if(node===pad){releaseStick();if(touchSprintStarted)setTouchSprint(false)}
  else if(node===canvas){swipe=null;endLook()}
  else if(node===wheelButton){
    if(fire)abilityWheel.end('touch:'+id);
    else if(abilityWheel.owner==='touch:'+id)abilityWheel.cancel();
  }
  else if(key&&key!=='TouchDash')release(key);
  else if(pulse.source==='touch:'+id){
    if(fire)releasePulse(pulse.source);else cancelPulse();
  }
  if(!contact?.raw)try{if(node.hasPointerCapture?.(id))node.releasePointerCapture(id)}catch{}
  if(touch)jumpTrace?.release(contact?contact.pointerId:id,node,reason,contact?.touchId,contact?.raw,pulseBefore);
}
// iOS can promote rapid taps to native page zoom even when the
// pointer-down is already claimed. These surfaces are pointer-driven;
// cancel their native touch-end/double-click default, never ordinary
// button clicks or scroll gestures in the pause/title/shop menus.
function preventGameplayTapZoom(e){
  if(e.cancelable&&e.target instanceof Element&&e.target.closest('canvas,#stick,.touch.controls button'))
    e.preventDefault();
}
document.addEventListener('touchend',preventGameplayTapZoom,{capture:true,passive:false});
document.addEventListener('dblclick',preventGameplayTapZoom,{capture:true});
function clearTouches(event){
  abilityWheel.cancel();
  jumpTrace?.clear(event?.type);
  for(const id of fingers.keys())finishFinger(id,false,event?.type);
  previousContact.clear();orphanMoves.clear();rejectedStarts.length=0;
  clearTouchCombos();setTouchSprint(false);
}
function fallbackEnd(e){
  if(!e.isTrusted||e.pointerType!=='touch'||fingers.has(e.pointerId))return;
  for(const c of byTouch.values()){
    if(!c.raw||c.overlap||e.timeStamp<c.stamp)continue;
    if(c.pointerId!=null){
      if(c.pointerId!==e.pointerId||e.timeStamp<c.pointerStamp)continue;
      if(!c.orphan)return c;
      // An orphan stream never obtained capture. Check its last position
      // against the raw drag, including a release across the centre.
      if(e.type==='lostpointercapture'||e.target!==c.target||
         Math.hypot(e.clientX-(c.lastX??c.x),e.clientY-(c.lastY??c.y))>24)continue;
    }else{
      // Preserve Jump's proven up-only fallback. Other controls require
      // corroboration by a matching start sample or a delayed down.
      if(c.node!==jumpButton||e.type==='lostpointercapture'||e.target!==jumpButton||
         !nearbyStart(c,e,e,500,24))continue;
    }
    const prev=previousContact.get(c.node);
    if(prev?.endedByTouch&&e.timeStamp-prev.end<500&&
       (prev.pointerId===e.pointerId||c.node===jumpButton&&prev.pointerId==null&&prev.touchId===e.pointerId&&c.touchId!==e.pointerId))continue;
    c.pointerId=e.pointerId;
    return c;
  }
}
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  window.addEventListener(event,e=>{
    jumpTrace?.pointer(e);
    if(e.timeStamp<fingers.get(e.pointerId)?.contact?.stamp)return;
    orphanMoves.delete(e.pointerId);
    endRejected(false,e.pointerId,e.timeStamp);
    const id=fallbackEnd(e)?.owner??e.pointerId;
    if(event==='lostpointercapture'&&e.target!==fingers.get(id)?.node)return;
    if(event==='pointerup')abilityWheel.touch(id,e);
    finishFinger(id,event==='pointerup',event,e.timeStamp);
  },true);
}
function stalePointerMove(e){
  return e.timeStamp>0&&e.timeStamp<fingers.get(e.pointerId)?.contact?.stamp;
}
window.addEventListener('pointermove',e=>{
  if(stalePointerMove(e))return;
  const id=e.pointerId;
  if(e.isTrusted&&e.pointerType==='touch'&&!fingers.has(id)&&!paused&&!document.hidden&&
     (e.target===canvas||e.target===pad||touchButtons.has(e.target))){
    for(const c of byTouch.values())if(c.raw&&c.pointerId===id){
      // Wheel aim is absolute. A paired down can supply the only drag
      // samples without taking ownership from the original touch.
      if(c.node===wheelButton&&!c.orphan&&!c.overlap&&e.timeStamp>=c.stamp)
        abilityWheel.touch(c.owner,e);
      jumpTrace?.pointerMove(e,c);return;
    }
    if(!orphanMoves.has(id)){
      if(orphanMoves.size===16)orphanMoves.delete(orphanMoves.keys().next().value);
      orphanMoves.set(id,{...startPoint(e,e),target:e.target});
    }
  }
  jumpTrace?.pointerMove(e);
  if(abilityWheel.open)abilityWheel.touch(id,e);
  if(id===stick.id){steer(e);jumpTrace?.steered(e)}
  else if(id===swipe&&e.target!==canvas)moveLook(e,id);
},true);
window.addEventListener('touchmove',e=>{
  if(!e.isTrusted)return;
  for(let i=0;i<e.changedTouches.length;i++){
    const t=e.changedTouches[i],c=byTouch.get(t.identifier);
    jumpTrace?.touchMove(e,t,c);
    if(!c||e.timeStamp<c.stamp||paused||document.hidden)continue;
    if(!c.raw){
      if(c.node===wheelButton&&!c.overlap&&e.timeStamp>=c.touchStamp)abilityWheel.touch(c.owner,t);
      continue;
    }
    if(c.orphan){c.lastX=t.clientX;c.lastY=t.clientY}
    if(abilityWheel.open)abilityWheel.touch(c.owner,t);
    if(c.owner===stick.id){steer(t);jumpTrace?.steered(t)}
    else if(c.owner===swipe)moveLook(t,c.owner);
  }
},{capture:true,passive:true});
for(const event of ['pagehide','orientationchange'])window.addEventListener(event,clearTouches);
for(const event of ['touchend','touchcancel'])window.addEventListener(event,e=>{
  if(!e.isTrusted)return;
  jumpTrace?.touchEnd(e);
  for(let i=0;i<e.changedTouches.length;i++){
    const id=e.changedTouches[i].identifier,c=byTouch.get(id);
    endRejected(true,id,e.timeStamp);
    if(c&&e.timeStamp>=touchStarted(c)){
      if(event==='touchend')abilityWheel.touch(c.owner,e.changedTouches[i]);
      finishFinger(c.owner,event==='touchend',event,e.timeStamp);
    }
  }
  // Some mobile browsers lose a pointer-up during a native gesture. When no
  // physical touches remain, release any retained touch owners as a fallback.
  if(!e.touches.length){
    const ended=[...fingers].filter(([,h])=>h.touch&&(!h.contact||e.timeStamp>=touchStarted(h.contact)));
    if(ended.length)setTimeout(()=>{for(const [id,h] of ended)if(fingers.get(id)===h)finishFinger(id,false,event)},0);
  }
},{capture:true,passive:true});
matchMedia('(orientation: portrait)').addEventListener?.('change',clearTouches);
// First touch in the left movement zone owns a normal-sized floating stick.
// A second left finger cannot steal movement or accidentally rotate the camera.
function touchMovementZone(e){
  if(!pad?.getClientRects().length)return false;
  const r=canvas.getBoundingClientRect(),footer=pad.parentElement?.getBoundingClientRect();
  const left=Math.max(r.left,footer?.left??r.left),right=Math.min(r.right,footer?.right??r.right);
  return e.clientX<=left+(right-left)*.48;
}
function beginStick(e,id,floating){
  releaseStick();
  const r=pad.getBoundingClientRect(),cx=floating?e.clientX:r.left+r.width/2,cy=floating?e.clientY:r.top+r.height/2;
  if(floating){pad.style.left=cx+'px';pad.style.top=cy+'px';pad.setAttribute('data-floating','')}
  Object.assign(stick,{id,cx,cy,radius:floating?Math.max(34,Math.min(64,.38*r.width)):.32*r.width,
    anchorX:0,anchorZ:0,touch:floating});
  steer(e);jumpTrace?.steered(e);
}
if(pad)pad.onpointerdown=e=>startControl(e,e,pad);
function followTravel(dt,p){
  if(stick.id===null)return;
  if(!followTouch||!stick.touch||labOn||crawlerLock()||manualLook||lookPointer!==null||scout||!padLookAllowed()||
     airborne||flight!=='ordinary'||attack||slide||grinding||grip||vault||skim||pulse.source||
     keys.size||padMoving()||stick.rawZ>.06||Math.hypot(stick.x,stick.z)<.46||
     Math.hypot(p.vx,p.vz)<2||demo?.greybox&&underPressure(demo)){
    stick.time=stick.rate=0;return;
  }
  stick.time+=dt;
  if(stick.time<.45)return;
  const heading=Math.atan2(-p.vx,-p.vz)-angle;
  const delta=Math.atan2(Math.sin(heading),Math.cos(heading));
  const speed=Math.sign(delta)*Math.min(.58,Math.max(0,Math.abs(delta)-.19)*1.2);
  stick.rate+=(speed-stick.rate)*(1-Math.exp(-6*dt));
  const turn=stick.rate*dt;
  // Counter-rotate just the touch vector. Manual look still steers normally.
  angle+=turn;targetAngle+=turn;stick.offset+=turn;projectStick();
}
// The guest stairs meet the northbound apron side-on. Only pick up a
// west-facing camera on the last step, with both intent and travel north.
function followApron(p){
  const atJoin=p.z<=141.7&&p.z>=140.5;
  if(!apronTurn&&!atJoin)return;
  const arena=demo?.active&&demo.tutorial?.arenaControl;
  if(!arena?.active||scout||p.z>141.7||p.z<93||p.x-demo.origin< -4||p.x-demo.origin>7||
     stick.id!==null&&!followTouch){
    apronTurn=null;return;
  }
  const x=horizontal(),z=vertical(),length=Math.hypot(x,z);
  // A new direction uses the displayed camera. Allow small stick drift.
  if(apronTurn&&(length<.12||x*apronTurn.x+z*apronTurn.z<.96*length)){
    apronTurn=null;return;
  }
  if(apronTurn?.done)return;
  // Mouse hover alone sets lookPointer. Check pending rotation instead,
  // including pointer-lock deltas that don't set the touch/pad timer.
  const manual=manualLook||swipe!==null||edgeTurn||abilityWheel.open||
    Math.abs(targetAngle-angle)>.0001||Math.abs(targetPitch-pitch)>.0001;
  // Manual look ends the assist for this hold. Keep its steering basis
  // through the last coin and arena trigger, even after the ease finishes.
  if(manual||arena.entered){
    if(apronTurn)apronTurn.done=true;
    return;
  }
  if(!apronTurn){
    const s=Math.sin(angle),c=Math.cos(angle);
    if(p.y<7.5||p.vz> -2||Math.abs(p.vx)>-p.vz*.5||length<.4||s<.94||x*s-z*c<.94*length)return;
    apronTurn={x:x/length,z:z/length,bearing:angle,start:p.z,yaw:Math.atan2(s,c),done:false};
  }
  const turn=apronTurn;
  const t=smooth((turn.start-p.z)/(turn.start-134));
  angle=targetAngle=turn.bearing-turn.yaw*t;
  if(t===1)turn.done=true;
}
let lookPointer=null, labLookPointer=null, lastX=0, lastY=0, edgeTurn=0;
let resetId=0,admission=null;
// Photo flight (v0.71; v0.83: offered on every build and host): a free camera for scouting screenshots.
// Client-side only. While it is on, step() never runs, so the player, enemies,
// water, triggers, saves and progression are frozen; inputs move only this camera. Turning it off,
// a map change or a reload returns the ordinary follow camera exactly as it was.
let hideSlides=false; // Session-only photo setting. No save or physics changes.
let scout=null;const scoutKeys=new Set();
function setScout(on){
  if(on&&demo?.parkSave?.testing&&(demo.opening?.playing||demo.summitAscent?.cinematic?.active))return;
  if(!!on===!!scout||on&&(finale?.active||demo?.mine?.run||demo?.mine?.station))return;
  if(on&&admission)endAdmission(true);
  clearTouches();cancelPulse();scoutKeys.clear();physicalKeys.clear();keys.clear();jumpBuffer=0;mouseSpin=false;
  if(on){
    if(demo?.greybox&&demo.opening&&demo.parkSave.testing!=='entrance'){
      secretBanner.hidden=true;
      demo.opening=null;globalThis.joelAudio?.openingStop?.();
      demo.starters.forEach(retireStarter);
    }
    const r=cameraDistance;
    scout={x:cx+r*Math.sin(angle)*Math.cos(pitch),y:cy+r*Math.sin(pitch),z:cz+r*Math.cos(angle)*Math.cos(pitch),yaw:angle,pitch:-pitch,
      keep:{cx,cy,cz,angle,targetAngle,pitch,targetPitch}};
  }else{
    ({cx,cy,cz,angle,targetAngle,pitch,targetPitch}=scout.keep);scout=null;
  }
  previous=0;accumulator=0;
  document.body.classList.toggle('scouting',!!scout);
  if(!scout)document.body.classList.remove('scout-clean');
  const b=document.querySelector('#scout');
  if(b){b.setAttribute('aria-pressed',String(!!scout));b.textContent=scout?'Photo flight on':'Photo flight off'}
  document.querySelector('#scout-hint').hidden=!scout;
}
function scoutStep(dt){
  const k=c=>scoutKeys.has(c);
  const mx=padMove.x+stick.x+(k('KeyD')||k('ArrowRight'))-(k('KeyA')||k('ArrowLeft'));
  const mz=padMove.z+stick.z+(k('KeyS')||k('ArrowDown'))-(k('KeyW')||k('ArrowUp'));
  const up=(k('Space'))-(k('ControlLeft')||k('ControlRight')||k('KeyC'));
  const speed=(gamepad.fast||k('ShiftLeft')||k('ShiftRight'))?24:8,s=scout,cp=Math.cos(s.pitch);
  // Forward follows the view (including pitch); strafe stays level; Space and Ctrl/C are world up and down.
  const fx=-Math.sin(s.yaw)*cp,fy=Math.sin(s.pitch),fz=-Math.cos(s.yaw)*cp,rx=Math.cos(s.yaw),rz=-Math.sin(s.yaw);
  s.x+=(fx*-mz+rx*mx)*speed*dt;s.y+=(fy*-mz+up)*speed*dt;s.z+=(fz*-mz+rz*mx)*speed*dt;
}
function reset(area=false,djStart=false){
  globalThis.joelAudio?.minecartStop?.();
  if(admission)endAdmission(true);
  const retryClub=djStart||!!(deathRun&&area==='greybox'&&demo===greybox&&demo?.club?.checkpoint);
  if(greybox?.club.inside&&area!=='greybox')greybox.shop.arcade.reset(false);
  clubScope(retryClub);
  document.body.classList.remove("warden-cinematic");
  clearSnacks();
  resetRepairKits();
  endDeath();endKnock();
  finale?.cancel();
  canyonAward=false;clearPopReward();
  if(pulse.toy)globalThis.joelAudio?.stopPopStar?.(); // clearTouches may cancel a held cup first
  clearTouches();
  storeBlend=0;regenWait=5;rechargeFlash=0;
  cancelPulse(true);
  padStop();
  closeChat();
  globalThis.joelAudio?.openingStop?.();
  clearThrowCounter();
  clearObjectiveHud();
  openingBattleOwned=false;
  globalThis.joelAudio?.resetScore?.();
  clearSurf();
  greybox?.spares?.reset();
  if(demo?.greybox&&area!=="greybox")for(const o of demo.canopy.outlets||[])o.station.stop();
  fitAmount=0;
  setScout(false);
  tumble=overheated=false;rotorTime=0;
  waterBurst=sprintKick=sprintLock=sprintSoundDrive=0;running=saveJump=false;
  apronTurn=millTurn=millHold=null;
  coinChange=null;
  resetId++;railHit=null;hitPulse=0;mouseSpin=corkscrew=false;spinHeld=extraTurns=dazed=hero=0;
  attack=slide=skim=jetDelay=0;grinding=false;
  recentMoves.clear();
  if(area!==checkpoint){
    if(demo===lands)lands?.parkSave.resumeAbility();
    if(!(area==='greybox'&&greybox?.parkSave.testing))abilityTest=null;
  }
  checkpoint=area;floatY=-.58;
  protection=0;
  Object.assign(player,{x:0,y:0,z:1.5,vx:0,vy:0,vz:0,face:Math.PI});
  for(const id of ['#land-title','#splash-title']){
    const card=document.querySelector(id);if(card)card.hidden=true;
  }
  if(!djStart&&demo?.land&&area!== (demo.greybox?'greybox':'park'))demo.parkSave.save();
  if(area!=='greybox')greybox?.parkSave.resumeSave();
  syncWardrobe();
  secretBanner.hidden=true;
  const labIndex=['bowl-lab-a','bowl-lab-b','bowl-lab-c'].indexOf(area);
  selector.value=area==='greybox'&&greybox.parkSave.testing?'skip:'+greybox.parkSave.testing:
    area==='park'||area==='greybox'||area==='thrower'||area==='chase'||(typeof area==='string'&&area.startsWith('boss-'))?area:'';
  syncVitality(area==='greybox',area==='audio-lab'||labIndex>=0);
  if(labOn&&area!=='audio-lab'){
    endLook();labOn=false;updateMouseHint();for(const p of labDeck)platforms.splice(platforms.indexOf(p),1);labDeck=[];
    audioLab?.leave();globalThis.joelAudio?.hush?.(false);
  }
  if(bowlLab?.active){
    platforms.splice(platforms.length-bowlLab.deck.length);
    bowlLab.ride=null;
    bowlLab.active=false;
  }
  // Keep the two bowls out of the shared camera and encounter geometry.
  if(greybox&&demo===greybox)platforms.splice(platforms.length-greybox.platforms.length-greybox.fountain.steps.length);
  if(area==='greybox')platforms.push(...greybox.fountain.steps,...greybox.platforms);
  const retried=area==='greybox'&&demo===greybox&&!!greybox?.active;
  if(demo)demo.active=false;
  demo=area==='greybox'?greybox:area==='park'?lands:practicePark;
  // Only a retry on the same map is a defeat. Loading or travelling back keeps every bot as it was.
  if(greybox)greybox.roster.fell=retried&&!retryClub;
  demo?.reset(player,area==='demo'||area==='park'||area==='greybox',retryClub);
  syncSpecial();
  resumeIntro=demo===greybox&&naturalCanyon()&&!greybox.parkSave.hasPopStar;
  if(resumeIntro&&!globalThis.joelTitle?.active)globalThis.joelAudio?.warmCanyon?.();
  if(demo===greybox&&summitAscent&&summitAscent.reached<4)resetAscentLook();
  if(area===true){player.y=dock.h;player.z=dock.z}
  if(area==='walls')Object.assign(player,{x:-9.1,z:1});
  if(area==='track')Object.assign(player,{x:12,z:2});
  if(area==='board')Object.assign(player,{x:-3.6,y:8,z:-25});
  if(area==='gap')Object.assign(player,{x:0,y:3.15,z:-73});
  if(area==='ride')Object.assign(player,{x:0,y:3.15,z:-106});
  if(area==='incline')Object.assign(player,{x:6,y:ramp.bottom,z:-135,face:0});
  if(area==='arena')Object.assign(player,{x:0,y:.2,z:-162});
  throwerStation?.stop();bossStation?.stop();chaseStation?.stop();
  if(typeof area==='string'&&area.startsWith('boss-')&&bossStation){bossStation.start(area.slice(5));Object.assign(player,{x:bossStation.spawn.x,y:bossPad.h,z:bossStation.spawn.z,face:Math.PI})}
  if(area==='chase'&&chaseStation){chaseStation.start();
    const done=chaseStation.state==='frozen';
    Object.assign(player,{x:chasePad.x,y:chasePad.h,z:done?chaseStation.exitZ+3:chaseStation.startZ,face:done?Math.PI:0})}
  if(area==='thrower'&&throwerStation){throwerStation.start();Object.assign(player,{x:throwerStation.spawn.x,y:throwPad.h,z:throwerStation.spawn.z,face:Math.PI})}
  if(Math.abs(player.z-cracked.z)>26)restoreFloor();
  for(const e of enemies)e.stun=0;
  updateEnemies(0);
  resetMoves();dust.length=0;
  plunge=null;drops.length=0;ripples.length=0;
  cx=player.x; cy=player.y+.85; cz=player.z; angle=targetAngle=area==='incline'?Math.PI:0;
  if(retryClub)angle=targetAngle=demo.club.site.angle;
  else if(demo===greybox&&greybox.parkSave.stop==='canyon')angle=targetAngle=player.face+Math.PI;
  if(demo?.active&&demo.tutorial?.arenaControl.active&&player.z>=98){
    // West along the training arm, or north through the arena from its checkpoint.
    const north=demo.tutorial.arenaControl.entered;
    angle=targetAngle=north?0:Math.PI/2;player.face=north?Math.PI:-Math.PI/2;
  }
  if(labIndex>=0&&bowlLab){
    bowlLab.active=true;
    platforms.push(...bowlLab.deck);
    angle=targetAngle=bowlLab.place(player,labIndex);
    cx=player.x;cy=player.y+.85;cz=player.z;
    selector.value=area;
  }
  if(area==='audio-lab'){
    // Re-entering (a fall or Reset) keeps the lab's audio running; only the first entry starts it.
    if(!labOn){
      labOn=true;endLook();mouseSpin=false;
      // Don't treat this intentional release like the browser's Escape-to-pause unlock.
      releaseMouse();
      updateMouseHint();
      labDeck=[labFloor,...(audioLab?.walls||[])];platforms.push(...labDeck);
      globalThis.joelAudio?.hush?.(true);
      if(audioLab)audioLab.enter();else openAudioLab();
    }
    Object.assign(player,{x:labFloor.x,y:0,z:labFloor.z+3,face:Math.PI});
    angle=targetAngle=0;cx=player.x;cy=player.y+.85;cz=player.z;
    selector.value=area;
  }
  pitch=targetPitch=area==='audio-lab'?.17:area==='board'?.78:area==='chase'?.215:area==='demo'||area==='park'||area==='greybox'?.13:.36; edgeTurn=0;
  grace=.11; jumpBuffer=0; airborne=false; gait=0; flight="ordinary"; impact=null; diveTime=0;
}
let view;
function resize(){
  width=canvas.clientWidth; height=canvas.clientHeight;
  view?.resize(width,height);
}
// Cosmetics are profile-wide. Checkpoint skips, map changes and level resets
// should never overwrite them. A blocked store still permits session play.
const outfitKey='joelbot.outfit.v1';
function loadOutfit(){
  const value={head:0,torso:0,feet:0};
  if(outfitBenchRunner)return value;
  try{
    const raw=JSON.parse(localStorage.getItem(outfitKey));
    const limits={head:8,torso:9,feet:8};
    for(const k of Object.keys(value))if(Number.isInteger(raw?.[k])&&raw[k]>=1&&raw[k]<=limits[k])value[k]=raw[k];
  }catch{}
  return value;
}
let equipped=loadOutfit(),outfit=equipped,fitting=false,wardrobe,fitAmount=0;
const secretBanner=document.querySelector('#secret-banner');
// The ceremony and both wardrobe lists share the live run's entitlement.
function discoAvailable(){
  return !isolatedGame&&(!!greybox?.discoGroove?.found||!!greybox?.parkSave.testing&&!!greybox.club.testGroove);
}
// Secret pieces never enter the paid catalogue.
function ownsPiece(slot,id){
  if(slot==='head'&&id===7)return !isolatedGame&&!!greybox?.parkSave.robotopiaCap;
  if(slot==='torso'&&id===7)return !isolatedGame&&!!greybox?.parkSave.surfTee;
  if((slot==='torso'&&id===8)||(slot==='feet'&&id===7))return discoAvailable();
  return greybox?.wallet.owns(slot,id)??id===0;
}
function showSecretReward(age,surf=false){
  if(!(age>=0&&age<3.1)){
    if(!secretBanner.hidden)secretBanner.hidden=true;
    return;
  }
  if(secretBanner.hidden){
    secretBanner.querySelector('.secret-icon').src='assets/wardrobe-icons/torso-'+(surf?'surf-tee':'disco-groove')+'.svg';
    secretBanner.querySelector('.secret-name').textContent=surf?'Vintage Surf Tee':'Disco Groove';
    secretBanner.hidden=false;
  }
  if(age>2.85)secretBanner.style.opacity=String((3.1-age)/.25);
  else if(secretBanner.style.opacity)secretBanner.style.opacity='';
}
function showDiscoReward(club){
  // Only live third contact runs the finale. Restore and retry enter dance
  // directly. Follow its clock so a pause can't eat the announcement.
  const age=club.cheer-club.finale.victory;
  if(club.inside&&club.mode==='finale'&&discoAvailable())showSecretReward(age);
  else if(!secretBanner.hidden)secretBanner.hidden=true;
}
let parkedOutfit=null;
function saveOutfit(value){
  equipped=value;
  if(!isolatedGame&&!parkedOutfit&&!greybox?.parkSave.testing)try{localStorage.setItem(outfitKey,JSON.stringify(value))}catch{return false}
  return true;
}
function syncWardrobe(){
  // Park once for the whole Jump To session, before masking any reward.
  // Retrying or jumping again must never park the temporary selection.
  const testing=isolatedGame||greybox?.parkSave.testing;
  if(testing&&!parkedOutfit)parkedOutfit={...equipped};
  if(parkedOutfit&&!testing){equipped=parkedOutfit;parkedOutfit=null}
  if(!ownsPiece('head',equipped.head)||!ownsPiece('torso',equipped.torso)||!ownsPiece('feet',equipped.feet)){
    // Retire a temporary selection together, then mask only unearned
    // pieces in the original outfit. Never write the test mask to disk.
    const base=parkedOutfit??equipped;
    saveOutfit({...base,head:ownsPiece('head',base.head)?base.head:0,
      torso:ownsPiece('torso',base.torso)?base.torso:0,
      feet:ownsPiece('feet',base.feet)?base.feet:0});
  }
  outfit=equipped;
}
let costumeUse=0,lastCostumeUse=0;
function releaseWardrobeInputs(){
  physicalKeys.clear();keys.clear();padStop();gamepad.repeat=0;clearTouches();endLook();
  mouseSpin=false;jumpBuffer=0;
}
let souvenirFit=false;
function openWardrobe(site='swim'){
  souvenirFit=site==='gifts';
  wardrobe??=wardrobeUI(value=>{outfit=value},value=>{
    if(!['head','torso','feet'].every(slot=>ownsPiece(slot,value[slot])))return false;
    const previous=equipped;
    if(!saveOutfit(value)){equipped=previous;return false}
    outfit=equipped;
    return true;
  },()=>{
    outfit=equipped;
    releaseWardrobeInputs();
    fitting=false;document.body.classList.remove('fitting');
    if(!shopBack.has('Escape'))captureMouse();
  },()=>dismissShop(),shopGuide);
  fitting=true;releaseWardrobeInputs();
  player.vx=player.vz=0;sprinting=false;
  releaseMouse();
  document.body.classList.add('fitting');
  // Using the counter banks the gift. Only Equip changes the saved outfit.
  if(souvenirFit)outfit={...equipped,head:7};
  const wallet=greybox.wallet;
  wardrobe.open(outfit,ownsPiece,site!=='swim',equipped,site==='swim'&&!isolatedGame?{
    get balance(){return wallet.balance},
    quote:(slot,id)=>wallet.quote(slot,id),
    buy(items){
      const before=wallet.balance;
      if(!wallet.buyPieces(items))return false;
      coinBalanceChanged('park',wallet.balance,wallet.balance-before);
      return true;
    }
  }:null);
}
function press(key,fromTouch=false,e){
  const trace=fromTouch?(key==='Space'?jumpTrace:jumpTrace?.actionPress(e)):null;
  if(globalThis.joelTitle?.active||globalThis.joelTitle?.settling)return trace?.gate('title');
  if(demo?.mine?.run?.crash){
    if(key==='Space'&&!paused&&!document.hidden&&health&&globalThis.CanyonCrash.skip(demo.mine.run)){
      globalThis.joelAudio?.minecartStop?.(.15);
    }
    return trace?.gate('mine crash');
  }
  if(abilityWheel.open&&key==='KeyF')return trace?.gate('wheel');
  if(admission&&key!=='KeyP'){
    if(key==='Space'&&!paused)endAdmission(true);
    return trace?.gate('admission');
  }
  if(outfitBenchRunner||finale?.active||demo?.summitAscent?.cinematic?.active)return trace?.gate(outfitBenchRunner?'outfit':finale?.active?'finale':'summit cinematic');
  // E can return without entering the held-key set: consume its edge for visuals too.
  if(key==='KeyE')costumeUse++;
  if(openingReplay&&(!replayStarted||replayLeaving||key==='KeyP'&&demo?.opening?.playing))return trace?.gate('replay');
  if(coolantShot()&&key!=='KeyP')return trace?.gate('chase freeze');
  if(fitting||speaker==='counter')return trace?.gate(fitting?'fitting':'counter');
  if(scout){if(key==='KeyH'&&!scoutKeys.has(key))document.body.classList.toggle('scout-clean');scoutKeys.add(key);return trace?.gate('scout')}
  if(demo?.works?.shot>0&&key!=='KeyP'&&!['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key))return trace?.gate('works shot');
  if(demo?.canopy?.intro&&key!=='KeyP'&&!['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key))return trace?.gate('canopy intro');
  if(bowlLab?.ride&&!['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(key))return trace?.gate('bowl ride');
  if(demo?.sliding?.orange&&key==='Space'){
    if(!keys.has(key))demo.orange.jump();
    keys.add(key);return trace?.gate('orange slide');
  }
  if(demo?.sliding?.orange&&['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key)){keys.add(key);return}
  if(demo?.transit?.finale||demo?.sliding||demo?.works?.pipe)return trace?.gate(demo.transit?.finale?'transit':demo.sliding?'slide':'pipe');
  if(demo?.washing||demo?.zapping)return trace?.gate(demo.washing?'washing':'zapping');
  if(!health)return trace?.gate('death'); // The death screen owns every choice from here.
  if(crawlerLock()&&key!=='KeyP'){
    if(key==='KeyF'&&!keys.has(key)){keys.add(key);demo.works.chase.escape()}
    return trace?.gate('crawler');
  }
  if(clawOwnsPlayer()&&key!=='KeyP'){
    if(key==='KeyF'&&!keys.has(key)){keys.add(key);escapeClaw()}
    return trace?.gate('claw');
  }
  if((throwCounter||chute)&&['Space','KeyF','ControlLeft','ControlRight'].includes(key))return trace?.gate(throwCounter?'throw counter':'chute');
  if(dazed&&flight==='hurt'&&key==='Space'){saveJump=true;return trace?.gate('hurt saved')}
  if(keys.has(key)||((dazed||hero||demo?.works?.breach?.lock)&&['KeyF','Space','ControlLeft','ControlRight','ShiftLeft','ShiftRight'].includes(key)))return trace?.gate(keys.has(key)?'held':dazed?'dazed':hero?'hero':'breach lock');
  if(demo?.opening?.playing&&key==='Space'){
    // A second jump in the same airborne approach isn't a request to skip.
    if(airborne)return trace?.gate('opening airborne');
    const shot=demo.opening;
    if(shot.age<1)return trace?.gate('opening first second');
    shot.skipped=true;shot.montage=shot.notice=null;globalThis.joelAudio?.openingStop?.('skip');
    if(shot.age<31.8){
      // Skip the walk as a cut to the same supported mark, never across
      // an on-screen blend. The normal playthrough never repositions.
      if(shot.age<4.5){
        Object.assign(player,{x:demo.origin,z:46.71,y:8,vx:0,vz:0,vy:0,face:Math.PI});
        cx=player.x;cy=8.85;cz=player.z;angle=targetAngle=0;pitch=targetPitch=.13;
      }
      shot.age=35.37; // Same .63 s to control as before, already inside the release.
    }else shot.fast=true;
    return trace?.gate('opening skip');
  }
  if(demo?.opening?.playing&&key!=='KeyP')return;
  if(demo?.wheelShot){demo.wheelShot=0;if(key==='Space')return trace?.gate('wheel skip')}
  if(demo?.basinShot){
    demo.basinShot=0;
    if(key==='Space')return trace?.gate('basin skip');
  }
  if(key==='KeyP'){
    // Match Return to checkpoint after the opening. Keep the existing
    // practice and Jump To routes, including the Summit test retry.
    const run=demo===greybox&&greybox?.parkSave;
    if(abilityTest){reset(checkpoint);return}
    const campaign=run&&(run.testing||run.stop!=='entry');
    const summit=run&&(run.stop==='canyon'||summitAscent&&(summitAscent.ownsRetry||run.stop==='bank'));
    // A checkpoint return can finish the sluice before flood() pays its heart.
    const sluice=summit&&summitAscent?.reached===2&&summitAscent.cannons[1];
    const pending=sluice?.valve?.on&&!sluice.off;
    reset(campaign||summit?'greybox':true);
    if(pending&&sluice.off)wardenEnv.heal();
    return;
  }
  if(demo?.ride&&key==='Space'){demo.jumpGap();return trace?.gate('gap ride')}
  if((demo?.wing?.ride||demo?.ride||demo?.launch)&&!['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(key))return trace?.gate(demo.launch?'launch':'wing ride');
  if(demo?.mine?.run){
    if(key==='Space')jumpBuffer=.21;
    else if(key==='KeyF')spinAttack();
    // Both actions use the normal binding and release ownership. Catch short taps too.
    else if(key==='ControlLeft'||key==='ControlRight'||key==='KeyS'||key==='ArrowDown')demo.mine.run.dip=!paused;
    else if(!['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(key))return;
    keys.add(key);return;
  }
  if(demo?.active&&key==='KeyE'){
    if(useMine())return;
    if(useCoolantAccess())return;
    if(demo.club?.inside){
      if(!airborne&&!attack&&!slide&&!hero&&!dazed&&!demo.transfer&&flight==='ordinary'){
        if(!demo.carrying&&demo.club.stallTarget(player))openWardrobe('stall');
        else demo.club.useDeck(player);
      }
      return;
    }
    if(speaker){answerChat();return}
    const target=canTalk();
    if(target){showChat(target);return}
    if(!airborne&&!attack&&!slide&&!hero&&!dazed){
      if(souvenirTarget()){
        if(demo.parkSave.robotopiaCap||demo.souvenir.claim(player))openWardrobe('gifts');
        return;
      }
      if(demo.summitAscent&&!demo.carrying&&!snacks.held&&demo.summitAscent.use(player))return;
      if((flight==='ordinary'||flight==='float')&&demo.spares?.board(player,waterClock,flight==='float'))return;
      if(demo.shop?.near(player)&&!demo.carrying&&!demo.transfer&&flight==='ordinary')openWardrobe();
      else if(!useSnack())demo.interact(player);
    }
    return;
  }
  if(demo?.transfer){
    // Preserve directional holds begun during the reach animation.
    if(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key))keys.add(key);
    return trace?.gate('transfer');
  }
  if(key==='KeyF')spinAttack();
  if(key==='Space'||key==='ControlLeft'||key==='ControlRight')demo?.finishPress?.();
  if(key==='Space'){trace?.gate('accepted');jumpInput(fromTouch)}
  if(key==='ControlLeft'||key==='ControlRight')startDive(gamepad.keys.has(key),fromTouch);
  if(key==='ShiftLeft'||key==='ShiftRight')startDash();
  keys.add(key);
  if((key==='ControlLeft'||key==='ControlRight')&&crouching())globalThis.joelAudio?.warmChargedJump?.();
}
function release(key){
  for(const held of physicalKeys.values())if(held===key)return;
  if(gamepad.keys.has(key))return;
  for(const h of fingers.values())if(h.key===key)return;
  if(scout){scoutKeys.delete(key);return}
  keys.delete(key);
  if(apronTurn&&!horizontal()&&!vertical())apronTurn=null;
  if(!ctrlHeld())slideHold=null;
  if(key==='Space'&&flight==='ordinary'&&combo<=1&&player.vy>6.7)player.vy=6.7;
}
// Keys the page never handles itself during play, bound or not.
const allowed=new Set(['KeyF','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ControlLeft','ControlRight','ShiftLeft','ShiftRight','KeyP','KeyE']);
// Action tokens carried by the touch buttons. Physical sources live in control-bindings.js.
const actionCodes={use:'KeyE',spin:'KeyF',jump:'Space',dive:'ControlLeft',dash:'ShiftLeft'};
JoelBindings.persist=!isolatedGame;
const pauseMenu=document.querySelector('#pause-menu'),pauseMain=document.querySelector('#pause-main');
const statsPage=document.querySelector('#stats-page'),statsButton=document.querySelector('#stats-disabled');
const creditPage=document.querySelector('#credit-page'),creditsButton=document.querySelector('#credits');
const optionsPage=document.querySelector('#pause-options'),cameraPage=document.querySelector('#pause-camera');
const optionsButton=document.querySelector('#options-open'),cameraButton=document.querySelector('#camera-open');
const audioPage=document.querySelector('#audio-page'),audioButton=document.querySelector('#audio-open');
const audioSliders={music:document.querySelector('#music-volume'),sound:document.querySelector('#sound-volume')};
const audioUnmute=document.querySelector('#audio-unmute');
function refreshAudioOptions(){
  const audio=globalThis.joelAudio;
  if(!audio)return;
  for(const [channel,slider] of Object.entries(audioSliders)){
    const value=audio.volumes[channel],percent=value+'%';
    slider.value=String(value);slider.setAttribute('aria-valuetext',percent);
    document.querySelector('#'+channel+'-percent').textContent=percent;
  }
  if(!audio.muted&&document.activeElement===audioUnmute)audioSliders.music.focus({preventScroll:true});
  audioUnmute.hidden=!audio.muted;
}
for(const [channel,slider] of Object.entries(audioSliders)){
  slider.onpointerdown=()=>slider.focus({preventScroll:true});
  slider.oninput=()=>globalThis.joelAudio?.setVolume(channel,slider.valueAsNumber,!isolatedGame);
}
audioUnmute.onclick=()=>globalThis.joelAudio?.toggleMute();
addEventListener('joelbot:audio-settings',refreshAudioOptions);
if(!isolatedGame)globalThis.joelAudio?.migrateVolumes();
const controlsPage=document.querySelector('#controls-page'),controlsButton=document.querySelector('#controls-disabled'),controlsDevice=document.querySelector('#controls-device'),controlsSettings=document.querySelector('#controls-settings');
const bindingsPage=document.querySelector('#bindings-page'),editButton=document.querySelector('#controls-edit'),controlsOpen=document.querySelector('#controls-open');
let controlsOrigin='main';
let diagramDevice='auto',lastControlInput='auto',controlDiagramKey='',padSettingsOrigin='options';
const diagramStore='joelbot.controls-diagram.v1';
try{const v=localStorage.getItem(diagramStore);if(JoelControls.devices.includes(v))diagramDevice=v}catch{}
// The Controls page and in-game prompts share one answer, including the manual choice.
function controlDevice(gp){
  if(diagramDevice!=='auto')return diagramDevice;
  return gp&&lastControlInput!=='keyboard'&&lastControlInput!=='touch'?JoelControls.identify(gp.id):lastControlInput==='touch'||lastControlInput==='auto'&&matchMedia('(pointer:coarse)').matches?'touch':'keyboard';
}
function promptDevice(){return controlDevice(gamepad.index===null?null:gamepad)}
// Resolve an action through the same tables that dispatch it.
function actionSource(action,type=promptDevice()){
  const code=actionCodes[action];
  if(type==='touch'){
    const button=document.querySelector(action==='pulse'?'#water-pulse':'[data-key="'+code+'"]');
    return {touch:button?.textContent.trim()||action};
  }
  if(type==='keyboard'){
    // Mouse buttons other than Pulse, Wheel and Pause only act while the pointer is captured.
    const list=JoelBindings.keyboard[action],s=list.find(s=>!s.startsWith('Mouse')||locked||action==='pulse')||list[0];
    return !s?{unset:true}:s.startsWith('Mouse')?{mouse:Number(s.slice(5))}:{key:s};
  }
  const pad=padBind[action][0];
  return pad===undefined?{unset:true}:{pad};
}
function actionGlyph(action){
  const type=promptDevice(),pad=type!=='keyboard'&&type!=='touch';
  return JoelPrompts.glyph(actionSource(action,type),type,pad?JoelControls.controlNames(type):null);
}
let useOffer=null;
const useNode=document.querySelector('#use-prompt'),useChip=JoelPrompts.chip(useNode);
function syncUsePrompt(){
  const now=performance.now();
  const off=paused||document.hidden||!health||speaker||fitting||scout||labOn||finale?.active||globalThis.joelTitle?.active||
    clawOwnsPlayer()||crawlerLock()||!demo?.active||demo.transfer||demo.opening?.playing||demo.summitAscent?.cinematic?.active;
  // Mirror the states in which press() and spinAttack() refuse the action.
  const busy=useOffer?.action==='spin'?dazed||hero||demo?.carrying:airborne||attack||slide||hero||dazed;
  if(off||!useOffer||busy){useChip.hide(now,!!off);return}
  // Project the actual target; a moving ring stays attached to its own world position.
  let a=useOffer.anchor;
  if(useOffer.ring&&demo.spares){
    const q=demo.spares.position(useOffer.ring,waterClock);
    a={x:demo.origin+q.x,y:q.y,z:q.z,promptLift:.75};
  }
  const spot=view?.screenPoint?.(a?a.x:player.x,(a?.y??player.y)+(a?.promptLift??1.3),a?a.z:player.z);
  if(!spot||spot.x<0||spot.x>1||spot.y<0||spot.y>1){useChip.hide(now,true);return}
  // A compound move can show both live bindings on the same small chip.
  const lead=useOffer.leadAction?actionGlyph(useOffer.leadAction)+'&#8239;›&#8239;':'';
  useChip.show(lead+actionGlyph(useOffer.action),useOffer.label,now);
  // Prevent only the chip itself from clipping, not the target moving across the screen.
  const half=useNode.offsetWidth/2+4,top=useNode.offsetHeight+4;
  const x=Math.max(half,Math.min(innerWidth-half,spot.x*innerWidth));
  const y=Math.max(top,Math.min(innerHeight-4,spot.y*innerHeight));
  useNode.style.transform='translate(-50%,-100%) translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';
}
function refreshControlDiagram(){
  if(controlsPage.hidden)return;
  const gp=readPads().find(g=>g.index===gamepad.index)||null;
  const type=controlDevice(gp);
  const key=[!!pulse.toy,type,diagramDevice,padPrefs.shoulder,padPrefs.square,JoelBindings.revision,gp?.id||'',gp?.mapping||''].join('/');
  if(key===controlDiagramKey)return;
  controlDiagramKey=key;
  document.querySelector('#controls-device-title').textContent=JoelControls.titles[type];
  controlsDevice.replaceChildren(document.createTextNode(JoelControls.titles[diagramDevice]+' '),Object.assign(document.createElement('b'),{textContent:'›'}));
  const pad=!['keyboard','touch'].includes(type),note=document.querySelector('#controls-device-note');
  note.textContent=pad?layoutName()+' layout'+(diagramDevice==='auto'?(gp&&gp.mapping!=='standard'?' · Browser reports a nonstandard mapping':type==='generic'?' · Controller family not reported':' · Device reported by browser'):' · Manual diagram')+JoelControls.extras(type,padPrefs):'';
  controlsSettings.hidden=!pad;editButton.hidden=type==='touch';
  const diagram=JoelControls.render(type,padPrefs);
  const secondaryWord=pulse.toy?'Cups':pulse.gear?secondaryGear.info[pulse.gear.kind].touch:null;
  document.querySelector('#controls-diagram').innerHTML=secondaryWord?diagram.replaceAll('Pulse',secondaryWord):diagram;
  const map=pad?JoelControls.inputNames(type,padPrefs):type==='keyboard'?{...keyboardNames(),look:'Mouse',pulse:keyboardNames().pulse+' (hold/release)'}:{move:'Left joystick',look:'Swipe / auto follow',dash:'Dash',pulse:'Pulse (hold/release)',jump:'Jump',spin:'Spin',dive:'Dive',use:'Use',pause:'Pause'};
  if(type==='touch')map.wheel='Drag the wheel button and release';
  else if(map.wheel!=='Not set')map.wheel='Hold '+map.wheel+', aim with '+(pad?'right stick':'mouse')+' and release';
  const actions={wheel:'Ability wheel',move:'Move',look:'Look / centre camera',dash:'Sprint / dash',pulse:'Pulse charge',jump:'Jump / double jump',spin:'Spin / hover',dive:'Crouch / slide / dive / pound',use:'Interact',pause:'Pause',...(type==='keyboard'?{restart:'Restart area'}:{})};
  if(pulse.toy){
    actions.pulse='Pop Star charge';
    if(type==='touch')map.pulse='Cups (hold/release)';
  }else if(pulse.gear){
    const info=secondaryGear.info[pulse.gear.kind];
    actions.pulse=info.action;
    if(type==='touch')map.pulse=info.touch+' (hold/release)';
  }
  const list=document.querySelector('#controls-readable');list.replaceChildren(...Object.entries(actions).flatMap(([k,label])=>[Object.assign(document.createElement('dt'),{textContent:label}),Object.assign(document.createElement('dd'),{textContent:map[k]})]));
}
function keyboardNames(){
  const names=Object.fromEntries(Object.keys(JoelBindings.keyboard).map(a=>[a,JoelBindings.keyNames(a).join(' / ')||'Not set']));
  names.move=JoelControls.moveNames();
  return names;
}
function layoutName(){return JoelBindings.padCustom?'Custom':padPrefs.shoulder?'Shoulder':'Classic'}
function cycleDiagram(step=1){
  const ds=JoelControls.devices;diagramDevice=ds[(ds.indexOf(diagramDevice)+step+ds.length)%ds.length];
  if(!isolatedGame)try{localStorage.setItem(diagramStore,diagramDevice)}catch{}
  refreshControlDiagram();
}
document.addEventListener('pointerdown',e=>{if(!paused)lastControlInput=e.pointerType==='touch'?'touch':'keyboard'},{capture:true,passive:true});
document.addEventListener('keydown',e=>{if(!paused&&!e.metaKey&&!e.ctrlKey&&!e.altKey)lastControlInput='keyboard'},{capture:true});
const devTools=document.querySelector('#pause-dev'),titleButton=document.querySelector('#return-title');
let returningToTitle=false,frameRequest=0;
let pausePressTimer=0,pressedMenuButton=null,allowMenuClick=false,pauseExitTimer=0;
function fitPause(){
  const w=innerWidth,h=innerHeight,portrait=w<640&&h>w;
  const left=portrait?14:Math.max(13,w*.055);
  // Fill a predictable portion of the viewport, with no arbitrary desktop cap.
  // Respect the actual stack height on short screens and width on portrait.
  const stats=pauseMenu.dataset.page==='stats',shortStats=stats&&h<=600&&w>h;
  const tallStack=pauseMenu.dataset.page==='main'&&!titleButton.hidden;
  const shellHeight=shortStats?400:tallStack?680:610;
  const responsive=stats
    ?Math.min((h-(shortStats?30:75))/(shellHeight+15),(w-left-16)/(shortStats?500:380))
    :Math.min(Math.max(.38,(h-(h<500?52:75))/(shellHeight+15)),(w-left-16)/352,portrait?Infinity:w/1140);
  const scale=responsive>1.2?1.2+(responsive-1.2)*.50:responsive;
  pauseMenu.style.setProperty('--pause-scale',String(scale));
  pauseMenu.style.setProperty('--pause-help-scale',String(Math.max(.85,Math.min(1.55,scale))));
  pauseMenu.style.setProperty('--pause-left',left+'px');
  pauseMenu.style.setProperty('--pause-top',Math.max(8,(h-shellHeight*scale)*.46-6*scale)+'px');
}
addEventListener('resize',fitPause);
function cancelMenuPress(){
  clearTimeout(pausePressTimer);pausePressTimer=0;
  pressedMenuButton?.closest('.pause-cap')?.classList.remove('pressing');
  pressedMenuButton?.classList.remove('pressing');pressedMenuButton=null;
}
function refreshStats(){
  // Jump To seeds the same objects as a real run. Never tally a test checkpoint.
  const testing=isolatedGame||demo.parkSave.testing;
  const land=demo.completion,cleared=!testing&&land.done,counts=testing?null:land.stats();
  const status=statsPage.querySelector('#stats-status');
  status.textContent=testing?'Testing':cleared?'Cleared':'In progress';
  status.classList.toggle('earned',cleared);
  statsPage.querySelector('#stats-checkpoint').textContent=testing
    ?'Progress at this checkpoint won’t be saved.'
    :'Checkpoint · '+demo.parkSave.label.replace(/^Greybox (.)/,(_,first)=>first.toUpperCase());
  statsPage.querySelector('#stats-counts').hidden=!!testing;
  for(const key of ['coins','upgrades','secrets']){
    const value=statsPage.querySelector('#stats-'+key),row=counts?.[key];
    value.textContent=row?row.got+' / '+row.total:'';
    value.classList.toggle('earned',!!row&&row.total>0&&row.got===row.total);
  }
  // The bonus set has one earned entitlement. A dev preview can also equip it.
  const outfit=statsPage.querySelector('#stats-outfit'),earned=!testing&&demo.discoGroove.found;
  outfit.textContent=testing?'':earned?'Unlocked':'Locked';
  outfit.classList.toggle('earned',earned);
}
function showPausePage(page,focus=true,target=null){
  cancelMenuPress();
  const pages={main:pauseMain,stats:statsPage,options:optionsPage,audio:audioPage,camera:cameraPage,controls:controlsPage,bindings:bindingsPage,controller:document.querySelector('#controller-page'),credits:creditPage};
  for(const [key,element] of Object.entries(pages))element.hidden=key!==page;
  bindEditor.cancel();
  pauseMenu.dataset.page=page;
  pauseMenu.setAttribute('aria-labelledby',({main:'menu-title',stats:'stats-title',options:'options-title',audio:'audio-title',camera:'camera-title',controls:'controls-title',bindings:'bindings-title',controller:'controller-title',credits:'credits-title'})[page]);
  if(page==='audio')refreshAudioOptions();
  if(page==='stats')refreshStats();
  if(page==='controls')refreshControlDiagram();
  fitPause();
  if(focus){(target||pages[page].querySelector('button:not(:disabled):not([hidden]),input')).focus({preventScroll:true});markMenuFocus()}
}
function markMenuFocus(){
  for(const e of pauseMenu.querySelectorAll('.pause-cap.selected,.pause-subpage>button.selected,.controls-top>button.selected'))e.classList.remove('selected');
  const b=document.activeElement;
  if(devTools.contains(b))b.scrollIntoView({block:'nearest'});
  else if(innerWidth<640&&innerHeight>innerWidth)devTools.open=false;
  if(b?.matches('button[data-cap],.pause-subpage>button,.controls-top>button')&&!b.disabled)(b.closest('.pause-cap')||b).classList.add('selected');
}
function focusByPointer(e){const b=e.target.closest('button[data-cap],.pause-subpage>button');if(e.pointerType==='mouse'&&b&&!b.disabled){b.focus({preventScroll:true});markMenuFocus()}}
pauseMenu.addEventListener('focusin',markMenuFocus);
pauseMenu.addEventListener('pointerover',focusByPointer);
// The pause dialog has its own real-time animation. Keep the pressed cap
// down for one discernible beat before using its existing click handler.
pauseMenu.addEventListener('click',e=>{
  const b=e.target.closest('button[data-cap],.pause-subpage>button');
  if(!b||b.disabled||allowMenuClick||!pauseMenu.open)return;
  if(pauseExitTimer){e.preventDefault();e.stopImmediatePropagation();return;}
  e.preventDefault();e.stopImmediatePropagation();if(pausePressTimer)return;
  b.focus({preventScroll:true});pressedMenuButton=b;
  (b.closest('.pause-cap')||b).classList.add('pressing');
  if(b.id==='resume'){beginPauseExit(true,true);return}
  pausePressTimer=setTimeout(()=>{
    const active=pressedMenuButton;cancelMenuPress();
    if(!paused||!pauseMenu.open||!active||active.closest('[hidden]'))return;
    allowMenuClick=true;try{active.click()}finally{allowMenuClick=false}
  },100);
},true);
let paused=false,locked=false,requesting=false,confirmingReset=false;
let unlocking=false,discardLock=false,restoreLockOnFocus=true;
function showCredits(open){
  showPausePage(open?'credits':'main',true,open?document.querySelector('#credits-back'):creditsButton);
}
function pauseGame(){
  if(globalThis.joelTitle?.active||globalThis.joelTitle?.settling||deathRun)return;
  closeChat();
  if(outfitBenchRunner||paused||openingReplay&&(!replayStarted||replayLeaving||demo?.opening?.playing))return;
  jumpTrace?.note('pause');
  if(pulse.toy)globalThis.joelAudio?.stopPopStar?.();
  padStop();gamepad.repeat=.28;paused=true;slideHold=null;apronTurn=null;
  demo?.club?.suspend(true);
  // Draw a single half-resolution still for the masked blur. The normal
  // game scene remains untouched on the right. No second renderer or frame loop.
  const still=document.querySelector('#pause-blurred-scene');
  still.hidden=true;
  if(view){
    render(0);
    try{
      still.width=Math.max(1,Math.min(1000,Math.round(innerWidth*.55)));
      still.height=Math.max(1,Math.round(still.width*innerHeight/innerWidth));
      const c=still.getContext('2d');c.drawImage(canvas,0,0,still.width,still.height);still.hidden=false;
    }catch{still.hidden=true}
  }
  releaseMouse();
  clearTouches();endLook();mouseSpin=false;physicalKeys.clear();keys.clear();scoutKeys.clear();jumpBuffer=0;
  jumpTrace?.check('pause');
  globalThis.joelAudio?.pause?.(true);audioLab?.pause(true);
  const label=document.querySelector('#checkpoint-name');
  label.hidden=document.querySelector('#recover').hidden=!demo?.land;
  if(demo?.land){
    if(demo.greybox)pauseSavePending=!demo.mine?.run?.crash;
    else demo.parkSave.save();
    label.textContent='Checkpoint · '+demo.parkSave.label;
  }
  const testing=demo?.greybox&&demo.parkSave.testing;
  if(testing)label.textContent='Testing · Progress won’t be saved';
  syncJumpLocation();
  document.querySelector('#reset').textContent=testing?'Restart test':'↺ Reset';
  confirmingReset=false;
  clearTimeout(pauseExitTimer);pauseExitTimer=0;pauseMenu.classList.remove('closing');
  titleButton.hidden=!demo?.greybox||isolatedGame||!globalThis.joelTitle?.allowed;
  statsButton.disabled=!demo?.greybox||!demo.completion;
  showPausePage('main',false);fitPause();
  showSpecialTest();
  if(devUpgrades)devUpgrades.hidden=demo!==greybox||!health||!!deathRun;
  devTools.open=!(innerWidth<640&&innerHeight>innerWidth);
  pauseMenu.showModal();
  if(devAccess)globalThis.joelDev?.onPause();
  document.querySelector('#resume').focus({preventScroll:true});markMenuFocus();
}
function beginPauseExit(relock=true,pressed=false){
  if(!paused||!pauseMenu.open||pauseExitTimer)return;
  if(!pressed)cancelMenuPress();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced){resumeGame(relock);return}
  // The return begins with the press, not after a delay. The selected cap
  // moves down while the background clears and the other caps peel away.
  pauseMenu.classList.add('closing');
  pauseExitTimer=setTimeout(()=>{pauseExitTimer=0;resumeGame(relock)},300);
}
function resumeGame(relock=true){
  if(globalThis.joelTitle?.active)return;
  if(outfitBenchRunner||!paused||replayPreview||openingReplay&&(!replayStarted||replayLeaving))return;
  flushPauseSave();
  clearTimeout(pauseExitTimer);pauseExitTimer=0;pauseMenu.classList.remove('closing');
  cancelMenuPress();
  demo?.club?.suspend(!!scout||document.hidden);
  paused=false;if(pauseMenu.open!==false)pauseMenu.close();previous=0;
  jumpTrace?.note('resume');
  const still=document.querySelector('#pause-blurred-scene');still.hidden=true;still.width=still.height=1;
  globalThis.joelAudio?.pause?.(false);audioLab?.pause(false);
  // Escape also belongs to the browser's pointer-lock exit gesture. Resume now,
  // but wait for the next gameplay input before trying to lock again.
  restoreLockOnFocus=!!relock;
  if(relock)captureMouse();
  document.querySelector('#pause').blur();
}
function flushPauseSave(){
  if(!pauseSavePending)return;
  pauseSavePending=false;
  if(!isolatedGame&&!replayPreview&&demo?.greybox)demo.parkSave.save();
}
document.querySelector('#pause').onclick=pauseGame;
// Same dev launch as the hub. Ordinary pause pages never mount a selector.
let specialPanel=null,testLocation=null;
function syncSpecial(switching=false){
  const choice=abilityTest||demo?.parkSave?.special;
  const id=['toy','shield','jet'].includes(choice)?choice:'pulse';
  const toy=id==='toy',gear=secondaryGear.of(id),info=gear&&secondaryGear.info[id];
  if(toy===!!pulse.toy&&gear===pulse.gear)return;
  // A normal switch must not refresh an air boost or erase a shot in flight.
  if(!switching)cancelPulse(true);
  else {if(pulse.toy)popStar.clearLodged();if(pulse.gear&&pulse.gear!==gear)pulse.gear.cancel();}
  pulse.toy=toy?popStar:null;pulse.gear=gear;
  globalThis.joelAudio?.popStarScope?.(toy&&!isolatedGame);
  if(jetButton){
    jetButton.textContent=toy?'Cups':info?info.touch:'Pulse';
    jetButton.setAttribute('aria-label',toy?'Hold to mark up to six robots, release Pop Star':info?info.aria:'Hold to charge Pressure Pulse, release to fire');
  }
  document.querySelector('#pad-pulse + dd').textContent=toy?'Hold and release Pop Star':info?info.pad:'Hold and release Pulse';
  document.querySelector('#pad-map + p').textContent='Tap while moving to sprint until the stick centers. Tap in air or water to dash. '+
    (toy?'Hold to mark up to six robots. Release to send the cups.':info?info.map:'Hold Pulse for a wave. Fire in air to boost up.');
  JoelBindings.ACTIONS.pulse.label=toy?'Pop Star charge':info?info.action:'Pulse charge';
  configurePad();updateMouseHint();
}
function showSpecialTest(){
  if(!specialPanel)return;
  specialPanel.hidden=!!(deathRun||finale?.active||speaker||!health||labOn||bowlLab?.active);
  specialPanel.parentElement.hidden=specialPanel.hidden;
  for(const button of specialPanel.children){
    if(button.dataset.choice==='auto')button.disabled=!abilityTest;
    else if(button.dataset.choice)button.setAttribute('aria-pressed',String(button.dataset.choice===abilityTest));
  }
  specialPanel.firstElementChild.textContent=abilityTest?'Testing · Progress won’t be saved':
    'Test special ability · Equipped '+(pulse.toy?'Pop Star':pulse.gear?secondaryGear.info[pulse.gear.kind].name:'Pulse Cannon');
  if(abilityTest&&demo===greybox&&demo.parkSave.testing==='ability'){
    selector.insertBefore(testLocation,selector.firstChild);
    selector.value=testLocation.value;
  }else testLocation.remove();
  if(abilityTest){
    if(demo?.land)document.querySelector('#reset').textContent='Restart test';
    document.querySelector('#checkpoint-name').textContent='Testing · Progress won’t be saved';
  }
}
function chooseSpecial(choice){
  if(!specialPanel||specialPanel.hidden||!paused||!pauseMenu.open||pauseExitTimer||speaker||finale?.active)return;
  if(choice===abilityTest||![null,'pulse','toy','shield','jet'].includes(choice))return;
  cancelPulse(true);
  if(choice){
    // Stay where the player paused. Park the campaign before any test
    // action, including incidental pickups, autosaves and robot defeats.
    pauseSavePending=false;
    demo?.parkSave?.testAbility?.();
    abilityTest=choice;
    syncWardrobe();syncSpecial();showSpecialTest();
  }else if(abilityTest){
    abilityTest=null;
    if((demo===greybox&&demo.parkSave.testing==='ability')||demo===lands){
      restoreAbilityRun();resumeGame();return;
    }
    syncSpecial();showSpecialTest();
  }
}
function restoreAbilityRun(){
  abilityTest=null;pauseSavePending=false;
  if(demo===lands)lands.parkSave.resumeAbility();
  if(demo===greybox){
    greybox.parkSave.resumeSave();
    greybox.active=false; // Re-entry, not a defeat in the parked roster.
  }
  health=maxHealth;reset(checkpoint);
}
function mountSpecialTest(){
  testLocation=document.createElement('option');
  testLocation.disabled=true;testLocation.value='skip:ability';testLocation.textContent='Current checkpoint · test';
  specialPanel=document.createElement('div');
  specialPanel.className='dev-stack';
  specialPanel.setAttribute('role','group');specialPanel.setAttribute('aria-label','Test special ability');
  const title=document.createElement('p');
  specialPanel.append(title);
  for(const [choice,label] of [['toy','Pop Star · Suction cups'],['pulse','Pulse Cannon'],['shield','Holo Shield'],['jet','Water Jetpack'],[null,'End override']]){
    const b=document.createElement('button');
    b.type='button';b.textContent=label;b.dataset.choice=choice||'auto';
    b.onclick=()=>chooseSpecial(choice);specialPanel.append(b);
  }
  const section=document.createElement('details'),summary=document.createElement('summary');
  summary.textContent='Special abilities';
  section.append(summary,specialPanel);devUpgrades.before(section);
}
const devUpgrades=playablePark?document.createElement('button'):null;
if(devUpgrades){
  devUpgrades.type='button';devUpgrades.textContent='Upgrades';
  document.querySelector('#skip-note').after(devUpgrades);
  devUpgrades.onclick=()=>{
    if(!paused||!pauseMenu.open||pauseExitTimer||demo!==greybox||!health||deathRun||speaker)return;
    devCounter=true;showChat('counter');
  };
}
{
  const toggle=document.querySelector('#hide-slides');
  toggle.onclick=()=>{
    hideSlides=!hideSlides;
    toggle.setAttribute('aria-pressed',String(hideSlides));
    toggle.textContent=hideSlides?'Show slides':'Hide slides';
  };
}
{const b=document.querySelector('#scout');b.hidden=false;b.onclick=()=>{setScout(!scout);resumeGame()}}
document.querySelector('#resume').onclick=()=>beginPauseExit(true);
function canLeaveForTitle(){return !!demo?.greybox&&!isolatedGame&&!!globalThis.joelTitle?.allowed}
// Shared by the pause menu and the death screen. Returns why it stayed put, or '' once the title is up.
function leaveForTitle(){
  const title=globalThis.joelTitle;
  if(!canLeaveForTitle())return 'unavailable';
  // Bank real checkpoint progress once. Developer test runs must not overwrite it.
  pauseSavePending=false;
  if(!demo.mine?.run?.crash&&!demo.parkSave.testing&&!demo.parkSave.save())return 'unsaved';
  globalThis.__playbench?.stop();
  returningToTitle=true;
  if(!title.enter()){returningToTitle=false;return 'unavailable'}
  globalThis.joelAudio?.minecartStop?.();
  if(abilityTest){abilityTest=null;cancelPulse(true)}
  if(admission)endAdmission(true);
  secretBanner.hidden=true;
  clearPopReward();
  if(demo.club.inside){demo.shop.arcade.reset(false);clubScope(false)}
  clearSnacks();
  paused=true;
  cancelAnimationFrame(frameRequest);frameRequest=0;fpsReset();cancelMenuPress();
  globalThis.joelAudio?.pause?.(true);audioLab?.pause(true);
  return '';
}
titleButton.onclick=()=>{
  if(!paused||!pauseMenu.open)return;
  const stay=leaveForTitle();
  if(stay==='unsaved')document.querySelector('#checkpoint-name').textContent='Could not save progress · Resume to keep playing';
  if(stay)return;
  pauseMenu.close();devTools.hidden=false;
  const still=document.querySelector('#pause-blurred-scene');still.hidden=true;still.width=still.height=1;
};
statsButton.onclick=()=>showPausePage('stats');
document.querySelector('#stats-back').onclick=()=>menuBack();
optionsButton.onclick=()=>showPausePage('options');
function openControls(origin){controlsOrigin=origin;showPausePage('controls')}
function leaveControls(){showPausePage(controlsOrigin,true,controlsOrigin==='options'?controlsOpen:controlsButton)}
controlsButton.onclick=()=>openControls('main');
controlsOpen.onclick=()=>openControls('options');
editButton.onclick=()=>{
  const type=controlDevice(gamepad.index===null?null:gamepad);
  bindEditor.open(type==='keyboard'||type==='touch'?'keyboard':'pad');showPausePage('bindings');
};
document.querySelector('#bind-back').onclick=()=>showPausePage('controls',true,editButton);
controlsDevice.onclick=()=>cycleDiagram(1);
controlsSettings.onclick=()=>padSetup(true,'controls');
document.querySelector('#controls-back').onclick=leaveControls;
document.querySelector('#options-back').onclick=()=>{if(!closeTitleSubmenu())showPausePage('main',true,optionsButton)};
audioButton.onclick=()=>showPausePage('audio');
document.querySelector('#audio-back').onclick=()=>menuBack();
cameraButton.onclick=()=>showPausePage('camera');
document.querySelector('#camera-back').onclick=()=>showPausePage('options',true,cameraButton);
creditsButton.onclick=()=>showCredits(true);
document.querySelector('#credits-back').onclick=()=>{if(!closeTitleSubmenu())showCredits(false)};
pauseMenu.oncancel=e=>{
  e.preventDefault();
  if(!shopBack.size&&pauseMenu.open)menuBack(false);
};
// A queued close from an earlier pause must not close a newly reopened dialog.
pauseMenu.onclose=()=>{if(!pauseMenu.open&&!globalThis.joelTitle?.active)resumeGame(false)};
// Keep physical boost edges separate from the held actions and from Shift.
const PAD={cross:0,circle:1,square:2,triangle:3,l1:4,r1:5,l2:6,r2:7,options:9,l3:10,r3:11,up:12,down:13,left:14,right:15};
const gamepad={id:'',index:null,down:new Set(),keys:new Set(),blocked:false,last:0,repeat:0,
  sprint:false,kick:false,fast:false,away:false,baseline:false,waitLook:false,lookX:0,lookY:0};
const padHint=document.querySelector('#pad-hint'),padMenu=document.querySelector('#pad-menu');
const padPage=document.querySelector('#controller-page'),padOpen=document.querySelector('#controller-open');
const layoutButton=document.querySelector('#pad-layout'),squareButton=document.querySelector('#pad-square');
const sensitivity=document.querySelector('#pad-speed'),invertButton=document.querySelector('#pad-invert');
const padStore='joelbot.controller.v1';
const padPrefs={shoulder:false,invert:false,square:false,speed:100};
try{
  const saved=JSON.parse(localStorage.getItem(padStore));
  if(saved){
    for(const name of ['shoulder','invert','square'])padPrefs[name]=saved[name]===true;
    if(Number.isInteger(saved.speed)&&saved.speed>=50&&saved.speed<=200)padPrefs.speed=saved.speed;
  }
}catch{}
let padBind,padKeys,boostButtons;
function popStarEquipped(){return !!pulse.toy}
function specialShort(){return pulse.toy?'Pop Star':pulse.gear?{shield:'Shield',jet:'Jetpack'}[pulse.gear.kind]:'Pulse'}
function specialHold(){return pulse.toy?'charge Pop Star':pulse.gear?{shield:'raise Shield',jet:'fly Jetpack'}[pulse.gear.kind]:'charge Pulse'}
function configurePad(save=false){
  const {invert,square,speed}=padPrefs,custom=JoelBindings.padCustom,shoulder=padPrefs.shoulder&&!custom;
  // The built-in layout, or the player's Custom one.
  padBind=JoelBindings.pad(padPrefs);
  // Order matters for a simultaneous R2 + Circle corkscrew.
  padKeys=new Map([['Space',padBind.jump],['KeyF',padBind.spin],['ControlLeft',padBind.dive]]);
  boostButtons=padBind.dash;
  const {jump,spin,dive,dash:boost,use,pulse,wheel,pause,center}=JoelControls.inputNames('dualsense',padPrefs);
  if(padHint)padHint.textContent='Left stick move · Right stick look · '+center+' center · '+jump+' jump · '+spin+' spin · '+dive+' slide / dive · '+use+' use · Tap '+boost+' sprint / dash · Hold '+pulse+' to '+specialHold()+(wheel==='Not set'?'':' · Hold '+wheel+' + right stick to equip')+' · '+pause+' pause';
  if(padMenu)padMenu.textContent='D-pad or stick to choose · Cross to confirm · Circle to go back · '+pause+' to resume';
  if(padPage){
    layoutButton.querySelector?.('b')?.replaceChildren(layoutName());
    squareButton.hidden=!shoulder;
    for(const [button,on] of [[squareButton,square],[invertButton,invert]]){
      button.setAttribute('aria-pressed',String(on));
      button.querySelector?.('b')?.replaceChildren(on?'On':'Off');
    }
    sensitivity.value=String(speed);
    for(const [id,label] of Object.entries({jump,spin,dive,boost,use,pulse,wheel,pause,center,value:speed+'%'}))document.querySelector('#pad-'+id).textContent=label;
  }
  if(save&&!isolatedGame)try{localStorage.setItem(padStore,JSON.stringify(padPrefs))}catch{}
  refreshControlDiagram();
}
// Sign glyphs derive from the existing active-input and controller bindings.
let tutorialSignKey='',tutorialSignBindings=null;
function tutorialBindings(){
  const gp=readPads().find(g=>g.index===gamepad.index)||null;
  const usingPad=gp&&lastControlInput!=='keyboard'&&lastControlInput!=='touch';
  const device=usingPad?(['dualsense','xbox','deck','generic'].includes(diagramDevice)?diagramDevice:JoelControls.identify(gp.id)):
    lastControlInput==='touch'||lastControlInput==='auto'&&matchMedia('(pointer:coarse)').matches?'touch':'keyboard';
  const key=device+'/'+padPrefs.shoulder+'/'+padPrefs.square+'/'+JoelBindings.revision;
  if(key===tutorialSignKey&&tutorialSignBindings)return tutorialSignBindings;
  tutorialSignKey=key;
  const controller=!['keyboard','touch'].includes(device);
  const names=controller?JoelControls.inputNames(device,padPrefs):device==='touch'?{jump:'JUMP',spin:'SPIN',dive:'DIVE',dash:'DASH'}:signKeys();
  const glyph=v=>v.replace(/Cross/g,'×').replace(/Square/g,'□').replace(/Circle/g,'○');
  tutorialSignBindings={key,jump:glyph(names.jump),spin:glyph(names.spin),dive:glyph(names.dive),dash:glyph(names.dash),tapSprint:device!=='keyboard'};
  return tutorialSignBindings;
}
// The sign painter turns MOUSE:n into a mouse picture. Two alternatives stay readable from the path.
function signKeys(){
  const sign=action=>[...new Set(JoelBindings.keyboard[action].map(s=>s.startsWith('Mouse')?'MOUSE:'+s.slice(5):JoelBindings.keyName(s).toUpperCase()))].slice(0,2).join(' / ')||'NOT SET';
  return {jump:sign('jump'),spin:sign('spin'),dive:sign('dive'),dash:sign('dash')};
}
function padSetup(open,origin='options'){
  if(open){padSettingsOrigin=origin;showPausePage('controller',true,layoutButton)}
  else showPausePage(padSettingsOrigin,true,padSettingsOrigin==='controls'?controlsSettings:padOpen);
}
if(padPage){
  padOpen.onclick=()=>padSetup(true);
  document.querySelector('#pad-back').onclick=()=>padSetup(false);
  // Classic, Shoulder, then Custom once one has been made on the Edit bindings page.
  layoutButton.onclick=()=>{
    if(JoelBindings.padCustom){JoelBindings.usePad(false);padPrefs.shoulder=false}
    else if(padPrefs.shoulder&&JoelBindings.hasCustomPad)JoelBindings.usePad(true);
    else padPrefs.shoulder=!padPrefs.shoulder;
    configurePad(true);
  };
  for(const [e,k] of [[squareButton,'square'],[invertButton,'invert']]){
    e.onclick=()=>{padPrefs[k]=!padPrefs[k];configurePad(true)};
  }
  sensitivity.oninput=()=>{padPrefs.speed=Number(sensitivity.value);configurePad(true)};
}
configurePad();
const bindEditor=bindingsEditor({page:bindingsPage,prefs:()=>padPrefs,
  padName:i=>{const t=controlDevice(gamepad.index===null?null:gamepad);return JoelControls.buttonName(t==='keyboard'||t==='touch'?JoelControls.identify(gamepad.id):t,i)},
  padConnected:()=>gamepad.index!==null,
  changed(){configurePad();syncControlText()}});
// Written help outside the diagram: pause button, menu footer, mouse hint and photo flight.
function syncControlText(){
  const n=keyboardNames(),first=a=>JoelBindings.keyNames(a)[0]||'Not set';
  const pauseKey=first('pause'),button=document.querySelector('#pause');
  button.title='Pause ('+pauseKey+')';
  document.querySelector('#pause-key-help').lastElementChild.textContent=pauseKey.toUpperCase();
  document.querySelector('#scout-hint').textContent='Photo flight · '+n.move+' move (where you look) · Mouse look · '+n.jump+' up · '+n.dive+(JoelBindings.actionOf('KeyC')?'':'/C')+' down · '+n.dash+' fast'+(JoelBindings.actionOf('KeyH')?'':' · H hide HUD')+' · '+pauseKey+' menu to turn off';
  const wheel=n.wheel==='Not set'?'':' Hold '+n.wheel+', point with the mouse and release to equip.';
  canvas.setAttribute('aria-label','Floating 3D playground. Move with '+n.move+', jump with '+n.jump+', double jump with '+n.jump+' again, sprint or dash with '+n.dash+', slide or dive with '+n.dive+', spin with '+n.spin+', interact with '+n.use+', and turn the camera with mouse movement or a touch swipe.'+wheel+' Press '+n.pause+' to pause.');
  updateMouseHint();
}
function stopPadSprint(){
  if(gamepad.sprint&&!keys.has('ShiftLeft')&&!keys.has('ShiftRight')){
    sprinting=false;sprintKick=0;running=false;
  }
  gamepad.sprint=gamepad.kick=false;
}
function padStop(padOnly=false){
  if(!padOnly||abilityWheel.owner==='pad')abilityWheel.cancel();
  const owner=pulse.source||(popStar.active&&popStar.owner);
  if(owner&&(!padOnly||owner==='pad'))cancelPulse();
  stopPadSprint();gamepad.fast=false;
  for(const k of gamepad.keys){gamepad.keys.delete(k);release(k)}
  gamepad.keys.clear();padMove.x=padMove.z=gamepad.lookX=gamepad.lookY=0;
}
function padReleaseAll(padOnly=false){
  padStop(padOnly);gamepad.down.clear();gamepad.repeat=0;
}
function padLostFocus(){
  padReleaseAll();gamepad.baseline=true;gamepad.last=0;
}
function padInTransit(){
  const d=demo,w=d?.works;
  return d?.mine?.run||admission||!health||finale?.active||d?.summitAscent?.cinematic?.active||dazed||hero||clawOwnsPlayer()||d?.opening?.playing||d?.canopy?.intro||
    d?.sliding||d?.ride||d?.wing?.ride||d?.transfer||d?.launch||d?.transit||d?.onRail||
    d?.palmEntryGate?.beat||d?.shop?.reveal!=null||d?.wheelShot||d?.basinShot||
    w?.shot||w?.pipe||w?.breach?.lock||w?.chase?.holding||w?.chase?.arena?.state==='freeze'||
    chaseStation?.state==='freeze'||d?.washing||d?.zapping||bowlLab?.ride||throwCounter;
}
function padLookAllowed(){
  if(abilityWheel.open)return false;
  return !paused&&!fitting&&!speaker&&!gamepad.away&&(scout||(!scrubFramesDrop()&&!corridorView()&&!nookFramesGate()&&!padInTransit()&&
    !demo?.opening?.weight&&!demo?.opening?.assembled&&!demo?.ascent&&!onLadder));
}
// Turn from the actual look direction. A short retreat retraces the turn.
// Once fully side-on, back out with that bearing instead.
function followMill(mill,dt){
  if(!millTurn&&mill.turn<1){
    millTurn={angle,pitch,yaw:Math.atan2(Math.sin(angle),Math.cos(angle)),progress:0};
  }
  const x=horizontal(),z=vertical(),length=Math.hypot(x,z);
  if(millHold&&!sameMillInput(x,z,length))millHold=null;
  if(millTurn&&length&&!millHold){
    // A manual orbit can make right travel west. On retreat, keep an
    // outward hold through the lip even as the camera turns back.
    const along=x*Math.cos(angle)+z*Math.sin(angle);
    const dir=Math.sign(Math.abs(along)>.5*length?along:millAxis(x,z));
    millHold={x:x/length,z:z/length,dir,lock:dir>0?mill.lock:0};
  }
  if(millTurn){
    // Follow distance at walking pace, but don't whip around on a dash.
    const step=dt*1.1;
    millTurn.progress+=Math.max(-step,Math.min(step,mill.turn-millTurn.progress));
    const t=smooth(millTurn.progress);
    angle=millTurn.angle-millTurn.yaw*t;
    pitch=millTurn.pitch+(.24-millTurn.pitch)*t;
    if(t===1)millTurn=null;
  }
}
function sameMillInput(x,z,length){
  return length>0&&millHold.x*x+millHold.z*z>=.96*length;
}
// A held approach continues left as the gallery comes into profile.
// Horizontal input takes priority at the walls, including on a diagonal.
function millAxis(x,z){
  const length=Math.hypot(x,z);
  if(millHold&&sameMillInput(x,z,length))return millHold.dir*length;
  return Math.sign(Math.abs(x)>.45*Math.abs(z)?x:z)*length;
}
function aimPad(){
  const x=horizontal(),z=vertical();
  if(!x&&!z)return player.face;
  if(demo?.active&&demo.tutorial?.gallery(player)?.lock===1)return Math.sign(millAxis(x,z))*Math.PI/2;
  const rail=demo?.active&&demo.works?.chase?.arena?.rail;
  if(rail?.on)return x?Math.sign(x)*Math.PI/2-rail.path.h:player.face;
  return steeringBearing()+Math.atan2(x,z);
}
function boostPad(overlap){
  if(padInTransit()||demo?.carrying)return;
  if(airborne||flight==='float'||flight==='submerged'){
    startDash(true);return;
  }
  if(overlap||!padMoving()||flight!=='ordinary'||grinding||slide||skim||grip||vault||onLadder||chute)return;
  gamepad.sprint=true;
  gamepad.kick=!sprintLock;
}
function padMoving(){return !!(padMove.x||padMove.z)}
function updatePadLook(dt){
  if(!(gamepad.lookX||gamepad.lookY)||!padLookAllowed())return;
  rotateView(gamepad.lookX*430*dt,gamepad.lookY*300*dt);
  manualLook=Math.max(manualLook,.5);
}
function padAim(x,y,recenter,dt){
  gamepad.lookX=gamepad.lookY=0;
  if(!padLookAllowed())return;
  if(recenter&&!scout){
    const delta=player.face+Math.PI-angle;
    targetAngle=angle+Math.atan2(Math.sin(delta),Math.cos(delta));
    targetPitch=.13;manualLook=.5;edgeTurn=0;return;
  }
  const [u,v]=deadzone(x,y),r=Math.hypot(u,v);
  // Radial response retains the old peak rates at 100%. Integrate on the
  // same clock as camera smoothing, even when several steps share a frame.
  const gain=(.34+.66*r)*padPrefs.speed/100;
  gamepad.lookX=u*gain;gamepad.lookY=v*gain*(padPrefs.invert?-1:1);
  if(scout)updatePadLook(dt);
}
// A controller focus move need not count as keyboard input to WebKit.
pauseMenu.addEventListener?.('focusin',e=>{
  pauseMenu.querySelector?.('.pad-cursor')?.classList.remove('pad-cursor');
  if(gamepad.index!==null)e.target.classList.add('pad-cursor');
});
function deadzone(x,y,dz=.18){
  const m=Math.hypot(x,y);if(m<dz)return [0,0];
  const s=Math.min(1,(m-dz)/(1-dz))/m;return [x*s,y*s];
}
function padShow(on){
  // While a pad is connected its hint replaces the keyboard legend and the on-screen touch controls
  // (keyboard and touch input still work; the touch controls return when the pad disconnects).
  // A touch-stick hold in progress is let go so it can't stay pushed while hidden.
  if(on)clearTouches();
  document.body?.classList?.toggle('pad',on);
  if(padHint)padHint.hidden=!on;
  if(padMenu)padMenu.hidden=!on;
}
function readPads(){
  try{return [...(navigator.getGamepads?.()||[])].filter(g=>g&&g.connected!==false)}
  catch{gamepad.blocked=true;return []}
}
function menuItems(){
  const page=devTools.contains(document.activeElement)?devTools:document.querySelector('#pause-shell section:not([hidden])');
  return [...(page||pauseMenu).querySelectorAll('button,select,input,summary')].filter(e=>!e.disabled&&!e.hidden&&!e.closest('[hidden]')&&e.getClientRects().length);
}
function menuMove(step){
  // Bindings are a grid: up and down change action, left and right change slot.
  const row=document.activeElement?.closest?.('.bind-row');
  if(row){
    const rows=[...bindingsPage.querySelectorAll('.bind-row')],next=rows[rows.indexOf(row)+step];
    const at=[...row.querySelectorAll('button')].indexOf(document.activeElement),chips=next&&[...next.querySelectorAll('button')];
    (chips?chips[Math.min(at,chips.length-1)]:document.querySelector(step<0?'#bindings-page [aria-pressed=true]':'#bind-reset')).focus();
    return;
  }
  const items=menuItems();if(!items.length)return;
  const i=items.indexOf(document.activeElement);
  items[((i<0?(step>0?-1:0):i)+step+items.length)%items.length].focus();
}
function menuAdjust(step){
  const e=document.activeElement;
  if(pauseMenu.dataset.page==='main'&&!devTools.contains(e)&&step>0){devTools.open=true;(openingReplay?devTools.querySelector('summary'):selector).focus();return}
  if(devTools.contains(e)&&step<0&&e?.tagName!=='SELECT'){document.querySelector('#resume').focus();return}
  if(e===controlsDevice){cycleDiagram(step);return}
  if(e?.closest?.('#bindings-page')&&e.tagName==='BUTTON'){
    const near=[...e.parentElement.querySelectorAll('button')].filter(b=>!b.hidden),to=near[near.indexOf(e)+step];
    if(to){to.focus();if(to.parentElement.id==='bind-tabs')to.click()}
    return;
  }
  if(e===layoutButton||e===squareButton||e===invertButton)e.click();
  else if(e?.tagName==='SELECT'){
    let i=e.selectedIndex+step;
    while(e.options[i]?.disabled)i+=step;
    if(e.options[i]){e.selectedIndex=i;if(e.id==='benchmark-mode')e.oninput?.()}
  }else if(e?.tagName==='INPUT'&&e.type==='range'){
    e.value=String(Math.max(+e.min,Math.min(+e.max,+e.value+step*(+e.step||1)*(e===sensitivity?1:5))));e.oninput?.({target:e});
  }
}
function closeTitleSubmenu(){
  const title=globalThis.joelTitle;
  if(!title?.active||!title.submenu)return false;
  cancelMenuPress();if(pauseMenu.open)pauseMenu.close();
  devTools.hidden=false;showPausePage('main',false);title.returnFromSubmenu();return true;
}
function menuBack(relock=true){
  if(pauseExitTimer)return;
  if(globalThis.joelTitle?.active&&(!optionsPage.hidden||!creditPage.hidden)){closeTitleSubmenu();return}
  if(bindEditor.busy){bindEditor.cancel();return}
  cancelMenuPress();
  if(padPage&&!padPage.hidden)padSetup(false);
  else if(!bindingsPage.hidden)showPausePage('controls',true,editButton);
  else if(!audioPage.hidden)showPausePage('options',true,audioButton);
  else if(!cameraPage.hidden)showPausePage('options',true,cameraButton);
  else if(!controlsPage.hidden)leaveControls();
  else if(!statsPage.hidden)showPausePage('main',true,statsButton);
  else if(!creditPage.hidden)showCredits(false);
  else if(!optionsPage.hidden)showPausePage('main',true,optionsButton);
  else if(confirmingReset){
    confirmingReset=false;
    document.querySelector('#reset').textContent='↺ Reset';
  }else beginPauseExit(relock);
}
function pollGamepads(dt){
  if(document.hidden||gamepad.away)return;
  const pads=readPads();
  const gp=pads.find(g=>g.index===gamepad.index)||pads.find(g=>g.mapping==='standard')||pads[0]||null;
  if(!gp){if(gamepad.index!==null){padReleaseAll(true);gamepad.index=null;padShow(false);refreshControlDiagram()}return}
  const now=new Set();
  for(let i=0;i<gp.buttons.length;i++){
    const b=gp.buttons[i],trigger=i===PAD.l2||i===PAD.r2;
    if(b&&(b.pressed||b.value>(trigger?(gamepad.down.has(i)?.20:.30):.5)))now.add(i);
  }
  if(now.size||gp.axes.some(a=>Math.abs(a)>.28)){lastControlInput='pad'}
  if(gp.index!==gamepad.index||gamepad.baseline){
    padReleaseAll(true);gamepad.index=gp.index;gamepad.id=gp.id;gamepad.down=now;gamepad.baseline=false;padShow(true);refreshControlDiagram();return;
  }
  refreshControlDiagram();
  const was=gamepad.down;
  gamepad.down=now;
  const went=i=>now.has(i)&&!was.has(i),ax=i=>Number(gp.axes[i])||0;
  const hit=action=>padBind[action].some(went),held=action=>padBind[action].some(i=>now.has(i));
  // Menus keep fixed confirm, back and D-pad buttons, whatever those do in play.
  const menuPause=()=>went(PAD.options)||padBind.pause.some(i=>i>PAD.circle&&(i<PAD.up||i>PAD.right)&&went(i));
  if(bindEditor.listening){padStop();bindEditor.padPress([...now].filter(went));return}
  if(deathRun){
    padStop();
    const [sx,sy]=deadzone(ax(0),ax(1),.5);
    deathScreen.pad(went(PAD.down)||went(PAD.right)?1:went(PAD.up)||went(PAD.left)?-1:0,Math.sign(sy||sx),went(PAD.cross));
    return;
  }
  if(openingReplay&&!replayStarted){
    if(went(PAD.circle))leaveOpeningReplay();
    else if(went(PAD.cross)&&!replayStart.hidden)replayStart.click();
    return;
  }
  if(speaker==='counter'){
    padStop();
    const tilt=Math.abs(ax(1))>.52?ax(1):Math.abs(ax(0))>.52?ax(0):0;
    const dir=went(PAD.up)||went(PAD.left)?-1:went(PAD.down)||went(PAD.right)?1:!storeAxis?Math.sign(tilt):0;
    storeAxis=!!tilt;
    if(went(PAD.circle)||menuPause())closeChat(true);
    else if(dir)moveUpgrade(dir);
    else if(went(PAD.cross))answerChat();
    return;
  }
  if(speaker){
    padStop();
    if(menuPause())pauseGame();
    else if(went(PAD.circle))closeChat();
    else if(went(PAD.cross)||hit('use'))answerChat();
    return;
  }
  if(paused||fitting){
    padStop();
    const [sx,sy]=deadzone(ax(0),ax(1),.5);
    const v=went(PAD.down)?1:went(PAD.up)?-1:0,h=went(PAD.right)?1:went(PAD.left)?-1:0;
    gamepad.repeat=Math.max(0,gamepad.repeat-dt);
    const sv=!gamepad.repeat&&Math.abs(sy)>Math.abs(sx)?Math.sign(sy):0,sh=!gamepad.repeat&&Math.abs(sx)>Math.abs(sy)?Math.sign(sx):0;
    if(sv||sh)gamepad.repeat=.28;else if(!sy&&!sx)gamepad.repeat=0;
    const back=went(PAD.circle)||menuPause();
    if(fitting){
      if(back)wardrobe.cancel();
      else if(went(PAD.cross))wardrobe.apply();
      else if(v||sv||h||sh)wardrobe.move(h||sh,v||sv);
      return;
    }
    if(pauseExitTimer)return;
    if(back){menuBack();return}
    if(v||sv)menuMove(v||sv);
    if(h||sh)menuAdjust(h||sh);
    if(went(PAD.cross)){
      const e=document.activeElement;
      if(e===selector)selector.onchange({target:e});
      else if(e===sensitivity||e?.type==='range'&&audioPage.contains(e)||e?.id==='benchmark-mode')menuMove(1);
      else if((e?.tagName==='BUTTON'||e?.tagName==='SUMMARY')&&pauseMenu.contains(e))e.click();
    }
    return;
  }
  if(finale?.active?menuPause():hit('pause')){pauseGame();return}
  if(admission||demo?.mine?.run?.crash){if(hit('jump'))press('Space');return}
  if(finale?.active){padStop();if(went(PAD.cross))finale.confirm();return}
  if(openingReplay&&demo?.opening?.playing&&went(PAD.circle)){leaveOpeningReplay();return}
  if(waitForNeutral){
    if([0,1,2,3].some(i=>Math.abs(ax(i))>.23)){padStop();return}
    waitForNeutral=false;
  }
  const [mx,mz]=deadzone(ax(0),ax(1));
  padMove.x=mx;padMove.z=mz;
  if(!padMoving()||padInTransit())stopPadSprint();
  // Menu ownership above takes precedence, even for custom D-pad layouts.
  // Let the selection stick return to centre before it can rotate the camera.
  if(hit('wheel'))openWheel('pad');
  if(abilityWheel.open){
    abilityWheel.stick(ax(2),ax(3));
    gamepad.waitLook=Math.hypot(ax(2),ax(3))>.18;
  }else{
    if(gamepad.waitLook&&Math.hypot(ax(2),ax(3))<=.18)gamepad.waitLook=false;
    if(!gamepad.waitLook)padAim(ax(2),ax(3),hit('center'),dt);
  }
  // Consume an interaction that opens a panel before dispatching any
  // simultaneous gameplay buttons, including jump and boost.
  if(hit('use')){
    gamepad.keys.add('KeyE');press('KeyE');
    if(speaker||fitting){padStop();gamepad.down=now;return}
  }else if(!held('use')&&gamepad.keys.delete('KeyE'))release('KeyE');
  for(const [k,sources] of padKeys){
    const on=sources.some(i=>now.has(i)),held=gamepad.keys.has(k);
    if(on&&!held&&sources.some(went)){gamepad.keys.add(k);press(k)}
    else if(!on&&held){gamepad.keys.delete(k);release(k)}
  }
  if(hit('pulse'))primePulse('pad');
  if(!held('pulse')&&padBind.pulse.some(i=>was.has(i)))releasePulse('pad');
  if(scout){
    gamepad.fast=boostButtons.some(i=>now.has(i));
  }else if(boostButtons.some(went))boostPad(boostButtons.some(i=>was.has(i)&&now.has(i)));
  // Keep charge/spin and camera suppressed through the release sample.
  if(abilityWheel.owner==='pad'&&!held('wheel'))abilityWheel.end('pad');
}
{const note=document.querySelector('#pad-insecure');if(note&&globalThis.isSecureContext===false){note.hidden=false;devTools.querySelector('.pause-dev-body').append(note)}}
addEventListener('gamepaddisconnected',e=>{if(e.gamepad?.index===gamepad.index){padReleaseAll(true);gamepad.index=null;padShow(false);refreshControlDiagram()}});
// When a pointer-locked Esc pauses through the unlock, that same press may still arrive as
// a keydown; it must not also resume.
let lockPauseAt=-1e9;
// Modal teardown clears gameplay keys. Keep this physical edge until release,
// including a native dialog cancel delivered before the window keydown.
const shopBack=new Map();
function dismissShop(code){
  if(code)shopBack.set(code,true);
  else {
    // Browser Back can cancel a dialog without producing any keyup.
    // Only promote this task's cancel to a held key if a keydown arrives.
    code='Escape';
    const pending={};
    shopBack.set(code,pending);
    setTimeout(()=>{if(shopBack.get(code)===pending)shopBack.delete(code)},0);
  }
  if(code==='Escape'){
    restoreLockOnFocus=false;
    releaseMouse();
  }
  if(fitting)wardrobe.cancel();
  else if(speaker==='counter')closeChat(code!=='Escape');
}
function isBackKey(e){
  return e.code==='Escape'||JoelBindings.is('pause',e.code)&&!e.metaKey&&!e.altKey;
}
// Take the edge before dialog controls or window gameplay shortcuts can see it.
addEventListener('keydown',e=>{
  const held=shopBack.has(e.code);
  if(!held&&(!(fitting||speaker==='counter')||!isBackKey(e)))return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if(held)shopBack.set(e.code,true);
  else if(!e.repeat)dismissShop(e.code);
},true);
addEventListener('keyup',e=>{
  shopBack.delete(e.code);
  if(e.code==='Escape')lockPauseAt=-1e9;
},true);
addEventListener('blur',()=>{shopBack.clear();lockPauseAt=-1e9});

onkeydown=e=>{
  if(playHub||canyonMode)return;
  if(globalThis.joelTitle?.settling||globalThis.joelTitle?.active&&!globalThis.joelTitle.submenu)return;
  if(deathRun){deathScreen.key(e);return}
  if(e.code==='Escape'&&abilityWheel.open){e.preventDefault();abilityWheel.cancel();return}
  // Esc always goes back: the browser itself uses it to release the mouse. A bound Pause key does the same.
  const back=isBackKey(e),use=JoelBindings.is('use',e.code);
  if(speaker==='counter'){
    if(e.code==='Tab')return;
    e.preventDefault();
    if(e.repeat)return;
    if(use)answerChat();
    else if(['KeyW','KeyA','ArrowLeft','ArrowUp'].includes(e.code))moveUpgrade(-1);
    else if(['KeyS','KeyD','ArrowDown','ArrowRight'].includes(e.code))moveUpgrade(1);
    else if(e.code==='Enter'||e.code==='Space'){
      if(e.target?.id==='up-back'||e.target?.id==='up-exit')closeChat(true);
      else answerChat();
    }
    return;
  }
  if(speaker&&(back||e.code==='Enter')){
    e.preventDefault();
    if(!e.repeat){
      if(back)closeChat();
      else answerChat();
    }
    return;
  }
  if(outfitBenchRunner)return;
  if(back&&!e.repeat&&(replayPreview||openingReplay&&(!replayStarted||demo?.opening?.playing))){
    e.preventDefault();openingReplay?leaveOpeningReplay():closeOpeningReplay();return;
  }
  if(fitting){
    if(e.code==='Tab')return;
    e.preventDefault();
    if(e.repeat)return;
    if(use)wardrobe.apply();
    else if(e.code==='Enter'||e.code==='Space'){
      if(e.target?.tagName==='BUTTON')e.target.click();else wardrobe.apply();
    }else if(['KeyW','ArrowUp'].includes(e.code))wardrobe.move(0,-1);
    else if(['KeyS','ArrowDown'].includes(e.code))wardrobe.move(0,1);
    else if(['KeyA','ArrowLeft'].includes(e.code))wardrobe.move(-1,0);
    else if(['KeyD','ArrowRight'].includes(e.code))wardrobe.move(1,0);
    return;
  }
  // The completion screen owns every key but Escape. A held key never counts as a press.
  if(finale?.active&&!paused&&!back){
    if(e.metaKey||e.ctrlKey&&!e.code.startsWith('Control')||e.altKey)return;
    e.preventDefault();
    if(e.code==='Tab')finale.focus();
    else if(!e.repeat&&(use||e.code==='KeyE'||['Enter','NumpadEnter','Space'].includes(e.code)))finale.confirm();
    return;
  }
  // Pause toggles once per press and ignores key repeat. Its default (the browser's
  // own dialog close) is suppressed so a press can't toggle twice.
  if(back){
    e.preventDefault();
    if(e.repeat)return;
    if(!paused)pauseGame();
    // The browser refuses a new mouse capture straight after its own Esc release, but not after other keys.
    else if(e.code!=='Escape')menuBack(true);
    else if(!(e.timeStamp-lockPauseAt<350)){menuBack(false)}
    return;
  }
  if(paused){
    if(pauseExitTimer){e.preventDefault();return}
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    const active=document.activeElement,native=['INPUT','SELECT'].includes(active?.tagName);
    if(['KeyW','KeyS'].includes(e.code)||(!native||active?.type==='range'&&audioPage.contains(active))&&['ArrowUp','ArrowDown'].includes(e.code)){
      e.preventDefault();menuMove(['KeyW','ArrowUp'].includes(e.code)?-1:1);
    }else if(['KeyA','KeyD'].includes(e.code)||!native&&['ArrowLeft','ArrowRight'].includes(e.code)){
      e.preventDefault();menuAdjust(['KeyA','ArrowLeft'].includes(e.code)?-1:1);
    }else if(e.code==='KeyE'){
      e.preventDefault();if(!e.repeat){if(active===selector)selector.onchange({target:active});else if(active?.tagName==='BUTTON'||active?.tagName==='SUMMARY')active.click();else if(active?.tagName==='INPUT'||active?.id==='benchmark-mode')menuMove(1)}
    }
    return;
  }
  if(e.target===distanceSlider&&e.code.startsWith('Arrow'))return;
  if(e.metaKey||e.target.tagName==='BUTTON'&&e.code==='Space')return;
  const key=JoelBindings.token(e.code)||(scout&&(e.code==='KeyC'||e.code==='KeyH')?e.code:null);
  if(!key||key==='Pause'){if(allowed.has(e.code))e.preventDefault();return}
  e.preventDefault();if(!e.repeat){
    if(key==='AbilityWheel'){wheelKey(e.code);return}
    // An interact key opening a menu must not request a new canvas lock.
    if(key!=='KeyE'||!canTalk()&&!souvenirTarget())captureMouse();
    physicalKeys.set(e.code,key);
    if(key==='Pulse')primePulse('key:'+e.code);else press(key);
  }
};
onkeyup=e=>{if(playHub||globalThis.joelTitle?.active)return;if(deathRun)deathScreen.keyup(e);if(finale?.active&&!paused&&e.code==='Space')e.preventDefault();if(!outfitBenchRunner)letGo(e.code)};
// Ends exactly the action this source began, even if its binding has changed since.
function letGo(source){
  const key=physicalKeys.get(source)||JoelBindings.token(source)||(scout?source:null);
  physicalKeys.delete(source);
  if(key==='AbilityWheel')abilityWheel.end('key:'+source);
  else if(key==='Pulse')releasePulse('key:'+source);else if(key)release(key);
}
function tapTouchDash(){
  if(globalThis.joelTitle?.active||globalThis.joelTitle?.settling||padInTransit()||demo?.carrying||fitting||speaker)return;
  if(scout){press('ShiftLeft',true);return}
  if(airborne||flight==='float'||flight==='submerged'){startDash();return}
  if(flight!=='ordinary'||grinding||slide||skim||grip||vault||onLadder||chute)return;
  setTouchSprint(!touchSprint);
}
document.querySelectorAll('[data-key]').forEach(b=>{
  b.onpointerdown=e=>startControl(e,e,b);
});
function beginLook(e,id=e.pointerId){
  lookPointer=id;lastX=e.clientX;lastY=e.clientY;
}
canvas.onpointerenter=e=>{if(swipe===null&&!labOn&&e.pointerType==='mouse')beginLook(e)};
const mouseHint=document.querySelector('#mouse-hint');
function updateMouseHint(){
  const pulse=JoelBindings.keyNames('pulse')[0]||'Not set',end=(JoelBindings.keyNames('pause')[0])+' to pause';
  if(mouseHint)mouseHint.textContent=labOn?'Drag to look · '+end:locked?'Hold '+(/mouse$/.test(pulse)?pulse.toLowerCase():pulse)+' · Release '+specialShort()+' · '+end:'Click to capture · '+pulse+' '+specialShort()+' · '+end;
}
syncControlText();
function lockFailed(){
  requesting=false;discardLock=false;
  if(!locked)updateMouseHint();
}
function releaseMouse(){
  if(requesting)discardLock=true;
  // Change our state before queuing the native unlock event. It can arrive
  // after the menu has been dismissed and must not count as an Escape unlock.
  locked=false;
  if(!unlocking&&document.pointerLockElement===canvas){
    unlocking=true;
    document.exitPointerLock();
  }
}
function captureMouse(){
  if(shopBack.has('Escape')||abilityWheel.open)return;
  if(globalThis.joelTitle?.active||globalThis.joelTitle?.settling)return;
  if(deathRun||speaker||labOn||fitting||finale?.waiting||paused||locked||requesting||unlocking||!canvas.requestPointerLock||document.hidden||
     document.hasFocus?.()===false||globalThis.matchMedia?.('(pointer:coarse)').matches)return;
  restoreLockOnFocus=true;
  requesting=true;
  try{canvas.requestPointerLock()?.catch(lockFailed)}catch{lockFailed()}
}
document.addEventListener('pointerlockerror',lockFailed);
document.addEventListener('pointerlockchange',ev=>{
  const hadLock=locked,discard=discardLock;
  locked=document.pointerLockElement===canvas;requesting=false;discardLock=false;
  if(!locked){unlocking=false;abilityWheel.cancel()}
  endLook();mouseSpin=false;if(!locked)cancelPulse();
  // Reject a grant made obsolete by pause, wardrobe or lab entry, even if
  // the game resumed before that grant was delivered.
  if(locked&&(unlocking||discard||shopBack.has('Escape')||speaker||labOn||paused||fitting||deathRun))releaseMouse();
  // Some browsers consume Escape themselves and only deliver the unlock.
  else if(hadLock&&!locked&&!shopBack.has('Escape')&&speaker!=='counter'&&!labOn&&!fitting&&!paused&&!document.hidden&&document.hasFocus?.()!==false){
    pauseGame();lockPauseAt=ev?.timeStamp??-1e9;
  }
  updateMouseHint();
});
addEventListener('focus',()=>{if(restoreLockOnFocus)captureMouse()});
function corridorView(){
  return !scout&&demo?.active&&demo.greybox&&(demo.works.chase?.state==='chase'||demo.works.chase?.state==='grab'&&!demo.works.chase.leash)&&health>0;
}
function nookFramesGate(){
  return !scout&&demo?.greybox&&view?.nookActive(resetId);
}
function steeringBearing(){
  const bearing=corridorView()?Math.PI/2:nookFramesGate()?-view.compassHeading():demo?.active&&demo.bruiser?.pending?view?.scrubBearing():NaN;
  return Number.isFinite(bearing)?bearing:apronTurn?.bearing??angle;
}
function scrubFramesDrop(){
  return !scout&&health&&demo?.active&&demo.bruiser?.introInAir;
}
function rotateView(dx,dy){
  if(demo?.mine?.run)return;
  if(abilityWheel.open||admission||deathRun||fitting||finale?.active||speaker==='counter'||paused||clawOwnsPlayer())return;
  if(scout){scout.yaw-=dx*.006;scout.pitch=Math.max(-1.5,Math.min(1.5,scout.pitch-dy*.004));return}
  if(crawlerLock()||scrubFramesDrop()||corridorView()||nookFramesGate())return;
  targetAngle-=dx*.006;
  targetPitch=Math.max(-.105,Math.min(.87,targetPitch+dy*.004));
}
document.addEventListener('mousemove',e=>{
  if(abilityWheel.open){abilityWheel.mouse(e.movementX,e.movementY);return}
  if(!labOn&&document.pointerLockElement===canvas)rotateView(e.movementX,e.movementY);
});
document.addEventListener('pointerup',e=>{if(e.pointerType==='mouse'&&e.button===mouseSpinButton)mouseSpin=false;if(e.pointerId===labLookPointer)endLook()});
document.addEventListener('pointercancel',e=>{
  if(e.pointerType==='mouse'){
    if(abilityWheel.owner?.startsWith('key:Mouse')){
      physicalKeys.delete(abilityWheel.owner.slice(4));abilityWheel.cancel();
    }
    mouseSpin=false;if(pulse.source==='mouse')cancelPulse();
  }
  if(e.pointerId===labLookPointer)endLook();
});
// Pointer events only bracket the first and last button of a mouse chord.
// Compatibility mouse events supply the two independent intermediate edges.
let mouseSpinButton=0,mousePulseButton=2;
function useCoolantAccess(spinContact=false){
  if(!demo?.active||!demo.greybox||paused||!health||scout||airborne||(attack&&!spinContact)||slide||hero||dazed||
     fitting||speaker||abilityWheel.open||flight!=='ordinary'||!demo.works.chase?.arena.use(player))return false;
  mouseSpin=running=saveJump=false;jumpBuffer=0;finishTwist();return true;
}
function spinMouseDown(button){
  if(demo?.mine?.run?.crash)return;
  if(coolantShot()||demo?.works?.shot>0)return;
  if(abilityWheel.open||admission||mouseSpin||paused||finale?.active||demo?.summitAscent?.cinematic?.active||speaker||fitting||scout||labOn||demo?.opening?.playing||
     document.pointerLockElement!==canvas||gamepad.away)return;
  mouseSpin=true;mouseSpinButton=button;
  if(clawOwnsPlayer())escapeClaw();else spinAttack();
}
canvas.addEventListener('mousedown',e=>{
  if(e.button===0&&useCoolantAccess()){e.preventDefault();return}
  const source='Mouse'+e.button,key=JoelBindings.token(source);
  // Middle and side buttons would otherwise scroll the page or leave it.
  if(e.button===1||e.button>2)e.preventDefault();
  if(key==='AbilityWheel'){e.preventDefault();wheelKey(source)}
  else if(key==='KeyF')spinMouseDown(e.button);
  else if(key==='Pulse'){
    if(!labOn&&!scout){e.preventDefault();if(pulse.source===null)mousePulseButton=e.button;primePulse('mouse')}
  }else if(key==='Pause'){
    e.preventDefault();if(speaker)closeChat(speaker==='counter');else pauseGame();
  }else if(key&&!paused&&!labOn&&!fitting&&!gamepad.away&&(locked||speaker)){
    physicalKeys.set(source,key);press(key);
  }
});
document.addEventListener('mouseup',e=>{
  const source='Mouse'+e.button;
  if(e.button>2)e.preventDefault();
  if(e.button===mouseSpinButton)mouseSpin=false;
  if(e.button===mousePulseButton)releasePulse('mouse');
  if(physicalKeys.has(source))letGo(source);
});
// A mouse button bound to Pause also closes the menu, like a Pause key.
pauseMenu.addEventListener('mousedown',e=>{
  if(e.button&&!bindEditor.busy&&JoelBindings.is('pause','Mouse'+e.button)){e.preventDefault();menuBack(true)}
});
pauseMenu.addEventListener('contextmenu',e=>{if(JoelBindings.is('pause','Mouse2'))e.preventDefault()});
canvas.addEventListener('contextmenu',e=>{if(!labOn)e.preventDefault()});
// Recheck the live run at release as well as each frame. Tests, previews,
// scripted cameras and menus never take part in a campaign selection.
function wheelRun(){
  if(!playablePark||abilityTest||demo!==greybox||!demo?.active||!demo.parkSave.checkpointRun||
     globalThis.joelTitle?.active||globalThis.joelTitle?.settling||bindEditor.busy||
     paused||gamepad.away||document.hidden||deathRun||fitting||speaker||scout||labOn||
     replayPreview||replayLeaving||resumeIntro||padInTransit()||demo.opening?.weight||
     demo.opening?.assembled||demo.ascent||scrubFramesDrop()||knock||
     demo.club?.mode==='finale'&&demo.club.shotSide)return null;
  return demo.parkSave;
}
const wheelButton=document.querySelector('#ability-select');
const abilityWheel=createAbilityWheel(document.querySelector('#ability-wheel'),wheelButton,wheelRun,
  (run,id)=>{if(run.equipSpecial(id))syncSpecial(true)});
wheelButton.onpointerdown=e=>startControl(e,e,wheelButton);
wheelButton.oncontextmenu=e=>e.preventDefault();
function openWheel(owner,point){
  if(!abilityWheel.begin(owner,point))return false;
  cancelPulse();mouseSpin=false;keys.delete('KeyF');touchSpinUntil=0;
  endLook();gamepad.lookX=gamepad.lookY=0;targetPitch=pitch;targetAngle=angle;
  return true;
}
function wheelKey(source){
  if(openWheel('key:'+source))physicalKeys.set(source,'AbilityWheel');
}
const jetButton=document.querySelector('#water-pulse');
if(jetButton){
  jetButton.oncontextmenu=e=>e.preventDefault();
  jetButton.onpointerdown=e=>startControl(e,e,jetButton);
}
let lastPointerType;
function nearbyTouchAction(e){
  if(e.clientX<innerWidth*.48)return null;
  let best=null,distance=Infinity;
  for(const b of document.querySelectorAll('.touch.controls button')){
    if(b.disabled||!b.getClientRects().length)continue;
    const r=b.getBoundingClientRect(),d=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
    const edge=d-Math.min(r.width,r.height)/2;
    if(edge<=12&&edge<distance){best=b;distance=edge}
  }
  return best;
}
// Pass the native event plus its actual coordinate source (the PointerEvent
// itself or one changed Touch). Only pointers can prevent default or capture.
function startControl(e,p,node){
  const raw=p!==e,touch=raw||e.pointerType==='touch';
  if(!raw)orphanMoves.delete(e.pointerId);
  if(node===canvas){
    if(admission){jumpTrace?.route(p,canvas,'admission');return}
    const near=touch&&nearbyTouchAction(p);
    if(near){
      // Preserve existing pointer near-miss routing. A raw canvas start
      // can pair with that decision, but cannot press a nearby button.
      if(raw){
        if(byControl.get(near)?.target!==canvas||!duplicateStart(e,p,near))
          jumpTrace?.route(p,canvas,'near action');
        return;
      }
      node=near;
    }else if(touch&&touchMovementZone(p)){
      if(raw&&!visibleControl(pad)){jumpTrace?.route(p,pad,'unavailable');return}
      node=pad;
    }
  }
  if(node===canvas&&e.pointerType==='mouse'){
    if(swipe!==null)return;
    if(labOn){
      if(paused||e.button!==0)return;
      labLookPointer=e.pointerId;beginLook(e);
      return;
    }
    if(abilityWheel.open||JoelBindings.is('wheel','Mouse'+e.button)){lastPointerType=null;return}
    if(JoelBindings.is('spin','Mouse'+e.button))spinMouseDown(e.button);
    if(e.button===2)return;
    lastPointerType='mouse';beginLook(e);
    return;
  }
  if(demo?.mine?.run?.crash&&node.dataset.key!=='Space')return;
  const key=node===canvas||node===pad?undefined:node.dataset.key,dash=touch&&key==='ShiftLeft'&&!scout;
  const id=claim(e,p,node,dash?'TouchDash':key);
  if(id==null)return;
  if(node===pad){beginStick(p,id,touch);return}
  if(node===canvas){
    swipe=id;edgeTurn=0;lastPointerType=touch?'touch':e.pointerType;
    beginLook(p,id);
    return;
  }
  if(node===wheelButton)openWheel('touch:'+id,p);
  else if(node===jetButton)primePulse('touch:'+id);
  else if(dash)tapTouchDash();
  else press(key,touch,p);
  jumpTrace?.action(p,id);
}
canvas.onpointerdown=e=>startControl(e,e,canvas);
canvas.onclick=async e=>{
  if(abilityWheel.open||labOn||lastPointerType!=='mouse'||e.button!==0||document.pointerLockElement===canvas)return;
  captureMouse();
};
canvas.onpointermove=e=>{if(!stalePointerMove(e))moveLook(e,e.pointerId)};
function moveLook(e,id){
  if(abilityWheel.open){endLook();return}
  if(paused||admission){jumpTrace?.look(e,paused?'pause':'admission');return}
  if(document.pointerLockElement===canvas){jumpTrace?.look(e,'pointer lock');return}
  if(labOn&&e.pointerType==='mouse'){
    if(id!==labLookPointer)return;
    if(!(e.buttons&1)){endLook();return}
  }
  if(id!==lookPointer){
    if(id===swipe&&fingers.has(swipe)){beginLook(e,id);jumpTrace?.look(e,'reanchored');return}
    if(swipe===null&&e.pointerType==='mouse')beginLook(e,id);
    return;
  }
  // Consume absolute coordinates even while the camera owns the drop.
  // The first move after impact must cover only the fresh pointer delta.
  if(crawlerLock()||scrubFramesDrop()||corridorView()||nookFramesGate()){
    lastX=e.clientX;lastY=e.clientY;edgeTurn=0;
    jumpTrace?.look(e,'camera locked');return;
  }
  if(e.pointerType!=='mouse')manualLook=1.8;
  rotateView(e.clientX-lastX,e.clientY-lastY);
  jumpTrace?.look(e);
  lastX=e.clientX;lastY=e.clientY;
  // Continue a turn at the edge of the window without capturing the mouse.
  const edge=2*lastX/width-1;
  edgeTurn=!labOn&&e.pointerType==='mouse'?-Math.sign(edge)*Math.max(0,(Math.abs(edge)-.90)/.10):0;
}
function endLook(){labLookPointer=lookPointer=null;edgeTurn=0}
canvas.onpointerleave=canvas.onlostpointercapture=e=>{
  if(e.pointerId===lookPointer&&swipe===null)endLook();
};
function startTest(id){
  const djTest=id==='dj'||id==='dj-final';
  if((djTest||id==='club')&&!devAccess)return;
  pauseSavePending=false;abilityTest=null;wardenStart=false;
  greybox.parkSave.skip(id,playablePark);
  greybox.active=false; // Entering a new fixture is not a defeat.
  health=maxHealth;
  reset('greybox',djTest);
  if(id==='canyon-intro')return; // Keep the Canyon checkpoint pose.
  angle=targetAngle=greybox.placeTestStart(player);
  if(id==='dj-final'&&greybox.club.devFinalBlow(player)){
    angle=targetAngle=greybox.club.site.angle;pitch=targetPitch=.1;
  }
  cx=player.x;cy=player.y+.85;cz=player.z;
  player.face=angle+Math.PI;
}
function startWardenFinalBlow(){
  if(!devAccess)return false;
  if(!greybox?.summitLayout?.wide){
    const u=new URL(location.href);u.search='?map=greybox&dev=1&summitlayout=wide&menu=0&wardenfinal=1';location.assign(u.href);return false;
  }
  startTest('orange');
  if(!greybox.summitAscent?.devFinalBlow(player))return false;
  wardenStart=true;
  angle=targetAngle=0;pitch=targetPitch=.29;cx=player.x;cy=player.y+.85;cz=player.z;
  return true;
}
function syncJumpLocation(){
  const test=demo?.greybox&&demo.parkSave.testing;
  selector.value=labOn?'audio-lab':wardenStart&&test==='orange'?'warden:final-blow':
    test?'skip:'+test:demo?.greybox?'greybox':'';
}
selector.onchange=e=>{
  if(isolatedGame)return;
  const value=e.target.value;
  if(!value||value===testLocation?.value)return;
  if(value==='warden:final-blow'){if(startWardenFinalBlow()){resumeGame();e.target.blur()}return}
  if(value==='replay:opening'){openOpeningReplay();e.target.blur();return}
  if(value.startsWith('skip:'))startTest(value.slice(5));
  else{
    flushPauseSave();
    if(value==='greybox'){
      // Re-enter the parked run without applying death recovery to its roster.
      if(abilityTest||greybox.parkSave.testing)greybox.active=false;
      abilityTest=null;
      greybox.parkSave.resumeSave();
    }
    reset(value==='pool'?true:value);
  }
  resumeGame();
  e.target.blur();
};

document.querySelector('#recover').onclick=()=>{
  if(!demo?.land)return;
  reset(checkpoint);resumeGame();
};
document.querySelector('#reset').onclick=e=>{
  if(outfitBenchRunner)return;
  if(openingReplay){
    abilityTest=null;health=maxHealth;greybox.parkSave.skip('opening-replay');reset('greybox');
    startOpeningPlaytest();return;
  }
  if(checkpoint==='chase'&&chaseStation?.active){chaseStation.replay();health=maxHealth;reset('chase');resumeGame();e.currentTarget.blur();return}
  if(typeof checkpoint==='string'&&checkpoint.startsWith('boss-')&&bossStation?.active){health=maxHealth;reset(checkpoint);resumeGame();e.currentTarget.blur();return}
  if(checkpoint==='thrower'&&throwerStation?.active){health=maxHealth;reset('thrower');resumeGame();e.currentTarget.blur();return}
  if(bowlLab?.active||labOn){reset(checkpoint);resumeGame();e.currentTarget.blur();return}
  if(abilityTest&&(demo===lands||demo===greybox&&demo.parkSave.testing==='ability')){
    const again=abilityTest;
    restoreAbilityRun();chooseSpecial(again);resumeGame();return;
  }
  if(demo?.greybox&&demo.parkSave.testing){
    if(wardenStart&&demo.parkSave.testing==='orange')startWardenFinalBlow();
    else startTest(demo.parkSave.testing);
    resumeGame();e.currentTarget.blur();return;
  }
  if(demo?.land&&!confirmingReset){
    confirmingReset=true;
    e.currentTarget.textContent='Erase save?';return;
  }
  health=maxHealth;
  if(demo?.greybox){demo.clear();reset('greybox');resumeGame();e.currentTarget.blur();return}
  collected=0;
  for(const e of enemies)if(!e.entrance)e.dead=false;
  restoreFloor();
  for(const item of pickups){
    item.taken=false;
    if(item.home===platforms[5]&&item.z===-13){item.y=4;item.move='stomp'}
  }
  if(demo?.active){demo.clear();reset(demo.land?'park':'demo')}else reset();
  resumeGame();e.currentTarget.blur()};
function inBounds(p,x,z,r=.16){return p.contains?p.contains(x,z):p.radius?Math.hypot(x-p.x,z-p.z)<p.radius+r:Math.abs(x-p.x)<p.w/2+r&&Math.abs(z-p.z)<p.d/2+r}
// v0.373 solid-surface semantics, shared by barrier() (sides) and moveVertically() (floors):
// - Slack: how far below the local top a body may be admitted sideways. The floor search
//   lands a descending body anywhere in that same band, so an admitted position can't sink.
//   Flat tops keep .001. Slopes allow .05. Thin stair flights give grounded walkers a .14 step.
// - Underside: a thin flight (b.flight, a 0.4 slab) has an underside that follows its own
//   surface, so its sides stay solid at the low end. Other sloped terrain keeps a solid base at
//   h - thickness. oneWay pieces never block sideways, and none of this applies to them.
// Pond shelves have exact shore or ridge footprints. Give them the same
// solid sides and crossing test as the adjoining hills, even when a radius
// is supplied for layout. Other round supports keep their walk-up behavior.
function radiusWalkUp(b){
  return b.kind==='arenaShutter'||b.radius&&!(b.pondPart&&(b.kind==='isle'||b.kind==='stone'));
}
function surfaceSlack(b,air,x,z){
  if(!b.topAt)return .001;
  // At the inner switchback edge, never step up into the flight overhead.
  // Without room for the full body, keep the lower flight's side solid.
  const above=b.nextFlight;
  if(above&&inBounds(above,x,z)&&b.topAt(x,z)+1>undersideAt(above,x,z))return 0;
  if(!air&&(b.timberStair||b.deckAt?.(x,z)!=null||b.atSill?.(x,z)))return .255; // Timber nosings and dry approach sills only.
  return b.flight&&!air ? .14 : .05;
}
function undersideAt(b,x,z){
  if(b.bottomAt)return b.bottomAt(x,z);
  return b.flight&&b.topAt?b.topAt(x,z)-b.thickness:b.h-(b.thickness||1.6);
}
// A ring of droplets around the inflatable rim, using the water particle pool.
function raftSplash(r){
  const surface=demo.hillside.chute.surface;
  ripples.push({x:r.x,z:r.z,y:surface,age:0,strength:1});
  for(let i=0;i<32;i++){
    const a=i*2.4,c=Math.cos(a),s=Math.sin(a),v=.55+Math.random()*1.4;
    drops.push({x:r.x+c*r.radius,z:r.z+s*r.radius,surface,y:surface+.06,
      vx:r.lane.v+c*v,vz:s*v,vy:6+Math.random()*3.5,radius:.045+Math.random()*.055});
  }
  sound('splash');
}
function splash(strength,surface=floatY+.58){
  const {x,z,vx,vz}=player;
  ripples.push({x,z,y:surface,age:0,strength});
  for(let i=0;i<Math.round(24*strength);i++){
    const direction=i*2.4, speed=(1+Math.random()*2.3)*strength;
    drops.push({x,z,surface,y:surface+.04,vx:vx*.18+Math.cos(direction)*speed,
      vz:vz*.18+Math.sin(direction)*speed,vy:(2+Math.random()*5)*strength,
      radius:.022+Math.random()*.045});
  }
}
function updateSplashes(dt){
  for(let i=drops.length-1;i>=0;i--){
    const d=drops[i];
    d.vy-=24*dt;
    d.y+=d.vy*dt;d.x+=d.vx*dt;d.z+=d.vz*dt;
    if(d.y<(d.surface||0))drops.splice(i,1);
  }
  for(let i=ripples.length-1;i>=0;i--){
    ripples[i].age+=dt;
    if(ripples[i].age>.8)ripples.splice(i,1);
  }
}
function finishTwist(){
  touchSpinUntil=0;
  if(attack)globalThis.joelAudio?.rotor?.('cancel');
  overheated=corkscrew=false;rotorTime=attack=extraTurns=spinHeld=0;
}
function enterWater(){
  const drilling=corkscrew;
  finishTwist();
  if(flight!=='float')sound(flight==='dive'?'plunge':'splash');
  const p=player;
  airborne=false;
  jumpBuffer=0;
  p.y=floatY;
  demo?.land&&demo.landedInWater(p);

  if(flight!=='float')resetMoves();
  if(flight==='dive'){
    const speed=Math.abs(p.vy);
    // Compress the extra depth of very long falls while preserving their energy.
    const energyDepth=2.35+12*(1-Math.exp(-Math.max(0,speed*speed-100)/1220));
    const depth=demo?.land?Math.min(energyDepth,floatY-(basin().floorAt?.(p.x,p.z)??basin().h)-.18):energyDepth;
    plunge={depth,duration:1.03+.065*(depth-2.35),burst:0,age:0,deepest:0};
    if(drilling){
      plunge.rollTime=diveTime;
      const carry=Math.min(10,Math.max(4,Math.hypot(p.vx,p.vz)));
      p.vx=carry*Math.sin(p.face);p.vz=carry*Math.cos(p.face);
    }
    flight='submerged';
    grace=0;
    impact=null;
    splash(Math.min(1.65,speed/10));
  }else{
    if(flight!=='float')splash(Math.min(1.3,.45+Math.abs(p.vy)*.055));
    flight='float';
    grace=.11;
  }
  // Preserve entry momentum. A damped heave settles at the waterline.
  p.vy=plunge?0:Math.max(-6.8,Math.min(0,p.vy*.58));
}
// A free swimmer can plane down the shore-facing slope of a real crest.
// U decreases toward the beach. Keep using the ordinary X/Z collision pass.
const bodySurf={stroke:0,age:0,skid:0,lift:0,wet:0,sample:{}};
function clearSurf(){
  const b=bodySurf;
  b.stroke=b.age=b.skid=b.lift=b.wet=0;
}
function followBreaker(dt,pool,ix,iz){
  const b=bodySurf,p=player,o=demo?.greybox&&demo.pools.wave,W=o?.waves;
  if(!W||(!b.skid&&pool!==demo.wave)||!W.on()||demo.spares?.rider||demo.palm.raft?.mounted||
     airborne||
     (b.skid?flight!=='ordinary':flight!=='float')||!demo.wave.contains(p.x,p.z)){
    clearSurf();return false;
  }
  if(dazed||attack||slide||skim||waterBurst||demo.carrying){
    b.stroke=b.age=b.skid=0;return false;
  }
  const [dx,dz]=o.waveDir,x=p.x-demo.origin,u=o.along(x,p.z),v=W.cross(u,p.z);
  const forward=(ix*dx+iz*dz)/Math.max(1,Math.hypot(ix,iz));
  if(!b.skid){
    b.stroke=forward>.72?b.stroke+dt:0;
    // Paddle away or across to peel off. Letting go rides out the wave.
    if(b.age&&forward<.35&&Math.hypot(ix,iz)>.45){b.age=0;return false}
    if(!b.age&&b.stroke<.19)return false;
    W.sample(u,v,waterClock,1,Math.min(v-o.edge(u,1),o.edge(u,2)-v),b.sample);
    if(!b.age){
      if(Math.abs(b.sample.d)>.72||b.sample.envelope<.8)return false;
      // Convex basin: reserve a body-width either side all the way to
      // dry sand. No steering the player around a bank or over a rail.
      const end=o.waterU-4;
      if(v<Math.max(o.edge(u,1),o.edge(end,1))+1||v>Math.min(o.edge(u,2),o.edge(end,2))-1)return false;
      sound('foam');splash(.45);
    }
  }
  b.age+=dt;
  let speed;
  if(b.skid){
    b.skid+=dt;
    if(b.skid>=.67){
      clearSurf();launch(4.4,'ordinary');return false;
    }
    speed=4.8*(1-smooth(b.skid/.72));
  }else{
    // Match the local curved crest velocity and ease onto its forward lip.
    // As it collapses, accelerate out onto the thin run-up sheet.
    const bend=(W.bend(v,waterClock)-W.bend(v,waterClock-dt))/dt;
    const track=W.speed+bend+Math.max(-1,Math.min(1,3*(b.sample.d+.19)));
    speed=track+(4.8-track)*smooth((W.end+2-u)/2);
  }
  p.vx=dx*speed;p.vz=dz*speed;p.face=Math.atan2(dx,dz);
  return true;
}
function floatAtSurface(dt,pool){
  const b=bodySurf,p=player;
  // Integrate entry heave relative to the local moving waterline. Keep
  // floatY at still-water datum for diving, dismounts and all other basins.
  const o=demo?.greybox&&pool===demo.wave&&demo.pools.wave;
  const riding=o&&o.waves.on()&&!demo.spares?.rider&&!demo.palm.raft?.mounted;
  if(riding)p.y-=b.lift;
  p.vy+=((floatY-p.y)*66-p.vy*9)*dt;
  p.y+=p.vy*dt;
  if(riding){
    b.wet=Math.min(1,b.wet+dt*4);
    b.lift=(o.waves.contact(p.x-demo.origin,p.z,waterClock)-o.surface)*smooth(b.wet);
    p.y=Math.max(p.y+b.lift,pool.floorAt(p.x,p.z));
  }else clearSurf();
  grace=.11;
}
function advancePlunge(dt){
  const p=player;
  plunge.age+=dt;
  const t=Math.min(1,plunge.age/plunge.duration);
  const u=t<.12?t*smooth(t/.12):t;
  let depth=4*plunge.depth*u*(1-u);
  const bed=demo?.greybox?basin():null;
  if(bed?.solidBed==='raftRollers')depth=Math.min(depth,Math.max(0,floatY-bed.floorAt(p.x,p.z)-.18));
  if(!plunge.lift)plunge.deepest=Math.max(plunge.deepest,depth);
  if(plunge.lift){
    plunge.liftAge+=dt;
    p.y=Math.min(floatY,p.y+dt*plunge.lift*(.6+.4*smooth(plunge.liftAge/.055)));
  }else p.y=floatY-depth;
  if(bed?.solidBed==='raftRollers')p.y=Math.max(p.y,bed.floorAt(p.x,p.z)+.18);
  const panel=demo?.tutorial?.fence??(demo?.entry&&p.z>100?demo.entry.fence:demo?.wing?.partition);
  if(panel&&inBounds(panel,p.x,p.z)&&p.y>panel.base-1.13){
    p.y=panel.base-1.13;p.vz=p.z>=panel.z?4:-4;
    return;
  }
  if(inBounds(wall,p.x,p.z)&&p.y> -1.55){
    // Slide to the nearest opening when buoyancy pushes against the underside.
    p.y=-1.55;
    p.vz=p.z>=wall.z?3:-3;
    return;
  }
  if(plunge.lift?p.y<floatY:t<1)return;
  p.y=floatY;
  p.vy=Math.sqrt(2*gravity*plunge.deepest*.9)+(plunge.bonus||0);
  flight='rebound';sound('rebound');
  airborne=true;
  splash(Math.min(1.7,.76+plunge.deepest*.12));
  plunge=null;
}
function handleFace(b,nx,nz,toward){
  if(demo?.carrying||!airborne||flight==='dive'||flight==='submerged'||grip||vault||kickTime>0)return;
  if(b.wallGripNX!==undefined&&(nx!==b.wallGripNX||nz!==0))return;
  const wallKey=b.wallGripGroup??b;
  const gap=b.h-player.y;
  const poolLip=b.noClimb&&waveHop&&flight==='ordinary'&&b===demo.plaza;
  if(b.noClimb){
    // A swim tap peaks just below normal grab height at the recessed
    // Wave Pool. Allow the existing pull-up only onto open plaza paving.
    if(!poolLip||toward<.15||
       player.vy>2||gap>1.5||!demo.wave.contains(player.x,player.z))return;
    const x=player.x-nx*vaultReach,z=player.z-nz*vaultReach;
    if(!b.contains(x,z))return;
    // The guard rails are set back from the lip. Check the whole reach
    // at intervals shorter than their radius, not just the landing point.
    for(const {rail} of demo.pools.wave.rails)for(let i=1;i<=6;i++){
      const d=vaultReach*i/6;
      if(rail.contains(player.x-nx*d,player.z-nz*d))return;
    }
    // The vault pose measures from the contacted face. At this curved
    // cutout the plane is here, not at the plaza's outer bounding box.
    b={x:player.x,z:player.z,w:0,d:0,h:b.h};
  }
  if(poolLip||(gap<=1.12&&b!==wall&&player.vy<=3)){
    vault={x:player.x,y:player.y,z:player.z,b,nx,nz,age:0};
    dashTime=flipTime=0;
    return;
  }
  if(wallKey===lastWall||gap<=1.12||player.vy>2)return;
  grip={b,nx,nz,time:1,away:0};
  lastWall=wallKey;
  dashTime=flipTime=0;
  player.face=Math.atan2(-nx,-nz);
  player.vx=player.vz=player.vy=0;
  if(jumpBuffer>0)wallJump();
}
function climb(dt){
  const v=vault;
  v.age+=dt;
  const t=Math.min(1,v.age/.18);
  const forward=vaultReach*t*t;
  player.x=v.x-v.nx*forward;
  player.z=v.z-v.nz*forward;
  player.y=v.y+(v.b.h-v.y)*(1-(1-t)**3)+.12*Math.sin(t*Math.PI);
  if(t===1){
    vault=null;
    player.y=v.b.h;
    land();
  }
}
function land(){
  touchSpinUntil=0;
  pulse.airUsed=false;pulse.hover=0;secondaryGear.jet.land();
  if(demo?.launch){
    demo.launch=0;demo.across=player.z<demo.fence;
    if(demo.across){
      if(demo.land)demo.visitedCanyon=true;
      if(!demo.land)targetAngle=Math.PI;
      else targetPitch=.23;
      if(!demo.land)sound('heart');
    }
  }
  if(airborne){
    if(player.vy< -5&&flight!=='dive')sound('land');
    chainTime=.36;
    contact(Math.max(.22,-player.vy/16));
    if(player.vy< -13&&!finale?.picture)puff();
  }
  refreshMoves();
  grip=null;
  dashTime=kickTime=flipTime=0;
  flight='ordinary';
  player.vy=0;
  airborne=false;
  grace=.13;
}
function basin(){
  if(demo?.land)return demo.waterAt(player);
  return player.z< -100?lagoon:pool;
}
function rampHeight(z){
  return ramp.top+(ramp.bottom-ramp.top)*(z-ramp.from)/(ramp.to-ramp.from);
}
let reverseTime=0,railHit=null;
function catchRail(r,inputZ,pound=false){
  const p=player;
  const direction=Math.sign(Math.abs(p.vz)>.3?p.vz:inputZ||Math.cos(p.face))||-1;
  const speed=Math.hypot(p.vx,p.vz);
  const entry=r.grade?speed/Math.hypot(1,r.grade):Math.max(8.3,speed);
  // The full catch width is forgiving. The inner band converts fall speed
  // into grind speed, even for a stationary pound aimed up the slope.
  const precision=1-smooth((Math.abs(p.x-r.x)-.24)/.98);
  const boost=pound?precision*Math.min(9,4-p.vy*.19):0;
  p.y=railHeight(r,p.z);
  land();slide=0;reverseTime=0;grinding=r;
  p.vx=0;
  p.vz=direction*(pound?Math.min(21,Math.max(7,entry)+boost):entry);
  p.face=direction<0?Math.PI:0;
  if(pound){
    finishTwist();
    jumpBuffer=0;impact=null;
    contact(.95);
    railHit={x:r.x,y:p.y,z:p.z,time:waterClock,boost};
  }
  sound(boost>3?'boost':'rail');
}
function rideRail(p,inputZ,dt){
  const r=grinding;
  p.vx=0;
  if(r.grade){
    // Project gravity onto the rail. The speed passes through zero naturally.
    p.vz-=gravity*r.grade/(1+r.grade*r.grade)*dt;
  }else{
    reverseTime=inputZ*p.vz< -2?reverseTime+dt:0;
    if(reverseTime>=.16){p.vz=-p.vz;reverseTime=0}
  }
  if(Math.abs(p.vz)>.06)p.face=p.vz<0?Math.PI:0;
}
function disarmStarter(e,active){
  const gun=e.escortGun;
  if(!gun)return;
  gun.projectiles.length=gun.blasts.length=0;gun.active=active;
  Object.assign(e,{state:'idle',stateT:0,released:false,shotClear:false});
}
function retireStarter(e){
  greybox?.bruiser?.cancelRoute(e);
  disarmStarter(e,false);
  Object.assign(e,{dead:true,defeatedAt:-100,hunting:false,returning:false,alert:0,stun:0});
}
function assembleRing(shot){
  shot.assembled=true;
  for(const e of demo.starters)if(e.ring)placeStarter(e,player.x,player.z);
  // Use the real unshielded front-left ring member, not an extra cinematic double.
  const e=demo.starters.find(e=>e.ring&&e.kind==='basic'&&e.dx<0&&e.lane<0);
  if(e)shot.lunger={enemy:e,x:e.x,z:e.z,done:false,sounded:false};
}
function openingLunge(shot){
  const a=shot.lunger;if(!a||a.done||shot.age<35.15)return;
  const e=a.enemy,dx=a.x-player.x,dz=a.z-player.z,r=Math.hypot(dx,dz);
  const t=Math.max(0,Math.min(1,(shot.age-35.15)/.35));
  // Crouch for a few frames, then spring into the already-spinning arms.
  const u=Math.max(0,(t-.12)/.88),w=u*u*(2-u);
  const radius=r+(1.32-r)*w,oldX=e.x,oldZ=e.z;
  e.x=player.x+dx/r*radius;e.z=player.z+dz/r*radius;
  e.travel+=Math.hypot(e.x-oldX,e.z-oldZ);
  e.y=e.home.h+.34*Math.sin(Math.PI*u);
  e.heading=Math.atan2(player.x-e.x,player.z-e.z);
  e.stun=t<.12?.10*(1-t/.12):0;
  if(shot.age>=35.22&&!a.sounded){
    a.sounded=true;if(!shot.skipped&&!shot.fast)sound('spin');
  }
  if(t>=1){
    a.done=true;
    // Real standard shatter and knockback exactly at apparent spin contact.
    defeat(e,true,null,'pop',true);
  }
}
function placeStarter(e,cx,cz){
    greybox?.bruiser?.cancelRoute(e);
    if(e.ring){e.home.x=cx;e.home.z=cz}
    const x=cx+e.dx,z=cz+e.lane;
    disarmStarter(e,true);
    Object.assign(e,{x,y:8+(e.kind==='flyer'?starterHover:0),z,swoop:0,windup:false,rest:.6,sight:false,heading:Math.atan2(-e.dx,-e.lane),dead:false,generation:resetId,
      travel:0,stun:0,brace:0,laugh:0,alert:0,hunting:false,returning:false,trail:[],goal:null,routeAt:0,
      safeUntil:Infinity,wakeAt:Infinity});
}
// Clip the resolved fixed-step segment to the entrance strip. Use the
// paved lane's actual width, excluding the channel and the east wall.
function crossesEntry(lane,x0,z0,x1,z1){
  if(z1>=z0||z0<61||z1>69)return false;
  const dx=x1-x0,dz=z0-z1;
  const a=x0+dx*Math.max(0,(z0-69)/dz);
  const b=x0+dx*Math.min(1,(z0-61)/dz);
  return Math.min(a,b)<lane.x+lane.w/2&&Math.max(a,b)>lane.x-lane.w/2;
}
function beginWalkIn(x,z,replay=false){
  const lane=demo.entryLane,p=player;
  if(scout||(demo.parkSave.testing&&demo.parkSave.testing!=='entrance'&&!replay)||demo.parkSave.stop!=='entry'||p.y<lane.h-.01||
      !crossesEntry(lane,x,z,p.x,p.z))return;
  // Take over steering without snapping an airborne entrant to the floor.
  // Release special moves so a pound can't rebound or a dash cross the parapet.
  padStop();physicalKeys.clear();keys.clear();mouseSpin=false;
  resetMoves();finishTwist();
  dazed=hero=slide=jumpBuffer=0;saveJump=false;impact=null;
  flight='ordinary';
  if((p.x-lane.x)*p.vx>0)p.vx=0;
  secretBanner.hidden=true;
  demo.opening.armed=false;demo.opening.playing=true;globalThis.joelAudio?.openingWarm?.();
}
// The SPLASH HEIGHTS sign, shared with its post collision and its mesh. The
// score's downbeat belongs to this plane, not to the start of the walk.
const SIGN_Z=54.5,BUILDUP=7.29,WALK_TO_SIGN=2.12;
// Ground left before the walk begins: arena, gate, then straight up the lane.
function entryDistance(p){
  let x=p.x-demo.origin,z=p.z,d=0;
  if(z>94){d=Math.hypot(Math.max(0,Math.abs(x)-3.4),z-94);z=94}
  return d+z-69;
}
// The buildup starts where an uninterrupted run reaches the sign as it ends.
// Afterwards the same clock keeps running and the score holds for a late player.
function cueApproach(startX,startZ,dt){
  const shot=demo.opening,save=demo.parkSave;
  if(scout||(save.testing&&save.testing!=='entrance')||save.stop!=='entry')return;
  // Waiting on the gate isn't an uninterrupted run yet.
  if(shot.approach==null&&player.z>93&&demo.tutorial&&!demo.tutorial.gate.passable)return;
  if(shot.approach!=null){shot.approach+=dt;globalThis.joelAudio?.openingApproach?.(shot.approach);return}
  globalThis.joelAudio?.openingPrefetch?.();
  const left=entryDistance(player),pace=(entryDistance({x:startX,z:startZ})-left)/dt;
  if(pace<2.5)return;
  const lead=left/Math.max(5.7,Math.min(8.3,pace))+WALK_TO_SIGN;
  if(lead>BUILDUP)return;
  shot.approach=BUILDUP+.0427-lead;
  globalThis.joelAudio?.openingApproach?.(shot.approach);
}
// Roll the scripted walk's own steering forward to the sign.
function secondsToSign(age){
  const h=1/120,k=1-Math.exp(-(airborne?6.7:14)*h);
  let {x,z,vx,vz}=player,t=0;
  while(z>SIGN_Z&&t<3.4){
    t+=h;
    const side=Math.max(-.55,Math.min(.55,(demo.origin-x)*.42)),a=age+t;
    const speed=(runSpeed()+2.025*smooth(a/1.4)*smooth((3.16-a)/.65))/Math.hypot(1,side);
    vx+=(side*speed-vx)*k;vz+=(-speed-vz)*k;x+=vx*h;z+=vz*h;
  }
  return t;
}
function crossSign(startZ){
  const shot=demo.opening;
  if(shot.signAt!=null||shot.skipped||shot.fast||startZ<=SIGN_Z||player.z>SIGN_Z)return;
  shot.signAt=shot.elapsed||0;
  globalThis.joelAudio?.openingSign?.(shot.signAt);
}
function openingShotId(age){
  if(age<6.6)return 1;if(age<8.46)return 2;if(age<10.98)return 3;
  if(age<12.68)return 4;if(age<14.8)return 5;if(age<18.86)return 6;
  if(age<21.6)return 7;if(age<23.25)return 8;if(age<27.1)return 9;
  return age<31.8?10:12;
}
let openingBattleOwned=false;
// Five happy park shots and Joelbot's look round follow the first one on their own clock. The story clock waits at
// the flyout cut, so every later pose, camera, sound and callback keeps its own age.
const MONTAGE=8.440;
// Then his close-up holds the story clock at its first frame: content, he notices, his eyes widen. The dread starts after.
const NOTICE=1.266;
function touring(shot,dt){
  const tour=shot.montage??={time:0};
  if(shot.fast||shot.skipped)return MONTAGE;
  tour.time+=dt;
  if(tour.time>=MONTAGE)return tour.time;
  shot.elapsed=3.30+tour.time;
  globalThis.joelAudio?.openingStep?.(shot.elapsed,13,shot.elapsed-dt,shot.elapsed,null);
  return 0;
}
function noticing(shot,dt){
  const beat=shot.notice;
  beat.time+=dt;
  if(shot.fast||shot.skipped)return NOTICE;
  if(beat.time>=NOTICE)return beat.time;
  shot.elapsed=3.30+MONTAGE+beat.time;
  globalThis.joelAudio?.openingStep?.(shot.elapsed,13,shot.elapsed-dt,shot.elapsed,null);
  return 0;
}
function walkIn(dt){
  const shot=demo?.opening;
  if(!shot||shot.armed)return false;
  // Preserve the edit points for shots 02–12. Cut straight from the
  // flyout to the reverse at 6.6 on the original storyboard clock.
  let previous=shot.age,held=dt;
  shot.age+=dt*(shot.fast?5:1);
  const flyoutCut=3.30;
  if(previous<flyoutCut&&shot.age>=flyoutCut){
    const over=touring(shot,shot.montage?dt:shot.age-flyoutCut);
    if(!over){shot.age=flyoutCut-1e-6;return true}
    shot.montage=null;shot.notice={time:0};held=over-MONTAGE;
  }
  if(shot.notice){
    const over=noticing(shot,held);
    if(!over){shot.age=6.6;return true}
    previous=6.6;shot.age=6.6+over-NOTICE;shot.notice=null;shot.toured=MONTAGE+NOTICE;
  }
  if(previous<26.52&&shot.age>=26.52)shot.age+=.82;
  if(previous<30.98&&shot.age>=30.98)shot.age+=.82;
  if(!shot.fast&&!shot.skipped&&shot.age<35.15){
    const age=shot.age,elapsed=age-(age>=6.6?3.30:0)-(age>=27.34?.82:0)-(age>=31.8?.82:0)+(shot.toured||0);
    shot.elapsed=elapsed;
    // The walk is on screen only until the flyout cut. Never hold past it.
    if(shot.signAt==null&&elapsed>=3.28)shot.signAt=elapsed;
    if(shot.signAt==null&&!(elapsed<shot.signCheck)){shot.signCheck=elapsed+.25;shot.signDue=elapsed+secondsToSign(age)}
    globalThis.joelAudio?.openingStep?.(age,openingShotId(age),previous,elapsed,{at:shot.signAt??null,lead:shot.signDue-elapsed},shot.toured||0);
  }
  shot.weight=smooth(shot.age/1.65);
  if(shot.age>=31.8&&!shot.assembled)assembleRing(shot);
  if(shot.assembled)openingLunge(shot);
  // The cue and its booked battle downbeat still end at 35.15. That downbeat
  // thaws the picture; .85 s of release plays before control returns.
  if(shot.age<36)return true;
  // Give the player time to read the ring after camera and input
  // ownership return. Existing hunter alerts, stomps and spins take over.
  for(const e of demo.starters)e.safeUntil=e.wakeAt=waterClock+starterGrace(e);
  const struck=shot.lunger?.done?shot.lunger.enemy:null;
  const credited=!!struck&&demo.wallet.reward(struck);
  demo.parkSave.finishOpening(struck?.bit??0);
  if(credited)coinBalanceChanged('park',demo.wallet.balance,1);
  openingBattleOwned=true;
  globalThis.joelAudio?.openingStop?.('battle');
  demo.opening=null;
  mouseSpin=false;jumpBuffer=0;physicalKeys.clear();keys.clear();
  if(openingReplay){replaySkip.hidden=true;document.body.classList.replace('opening-playtest-intro','replay-gameplay')}
  return false;
}
let regenWait=5,rechargeFlash=0;
function underPressure(d){
  const c=d.works.chase,a=c?.arena;
  if(d.club?.active||d.bruiser?.pending||d.bruiser?.cleanup||d.canopy.intro||
    c&&!d.works.cleared&&(c.state!=='idle'&&c.state!=='parked'||a&&a.state!=='off'&&a.state!=='frozen'&&!(c.state==='parked'&&a.state==='wait')))return true;
  for(const outlet of d.canopy.outlets){
    const st=outlet.station,b=st?.boss;
    if(st?.active&&b.state!=='dead'&&(b.tracking||b.state!=='idle'||st.live()))return true;
  }
  for(const e of enemies){
    if(e.escortGun?.active&&e.escortGun.projectiles.length)return true;
    if(e.dead||e.cleared||e.entering||e.starter&&waterClock<e.wakeAt)continue;
    if(e.hunting||(player.x-e.x)**2+(player.y-e.y)**2+(player.z-e.z)**2<5.2**2)return true;
  }
  return false;
}
function tickUpgrades(dt){
  if(paused)return;
  rechargeFlash=Math.max(0,rechargeFlash-dt);
  if(!demo?.greybox||!demo.active||!health||scout||demo.opening?.playing){regenWait=5;return}
  const store=demo.shop;
  if(!store.regenAvailable&&!airborne&&flight==='ordinary'&&player.y>19)store.terrace.visit(player);
  if(!store.regen||health>=maxHealth||underPressure(demo)){regenWait=5;return}
  regenWait-=dt;
  if(regenWait<=1e-8){
    health++;updateHud();rechargeFlash=.42;regenWait=health===maxHealth?5:3;
  }
}
// Only the picture controller owns picture and resumeCanyon. The baseline
// completion board, checkpoints, previews and reset/cancel never award a toy.
let canyonAward=false,resumeIntro=false;
function naturalCanyon(){
  return playablePark&&!abilityTest&&demo===greybox&&greybox?.active&&greybox.parkSave.checkpointRun&&
    greybox.parkSave.stop==='canyon'&&greybox.completion.done&&greybox.pumps===2;
}
function resumeCanyonIntro(){
  if(!finale?.resumeCanyon||finale.active||!naturalCanyon()||greybox.parkSave.hasPopStar||
     airborne||flight!=='ordinary'||scout||speaker||fitting||greybox.club.inside||padInTransit()||
     !(greybox.aboard(player,greybox.orange.pad)||greybox.aboard(player,greybox.canyon.ground)))return false;
  warmCanyonTitle();cancelPulse(true);clearTouches();padStop();endLook();
  physicalKeys.clear();keys.clear();mouseSpin=false;jumpBuffer=0;
  if(greybox.parkSave.testing==='canyon-intro'){
    // The checkpoint already owns the landing. Arm the normal reveal at black.
    canyonAward=finale.start({canyonReveal:true},()=>{});
    if(canyonAward)finale.touchdown();
  }else canyonAward=finale.resumeCanyon();
  return canyonAward;
}
// Only the live grant arms this clock. Keep the outfit ceremony independent.
let popReward=null;
function clearPopReward(){
  popReward?.banner?.remove();
  popReward=null;
}
function popSwitchHint(){
  const device=promptDevice();
  if(device==='touch')return 'Drag the wheel button to switch';
  const key=device==='keyboard'?JoelBindings.keyNames('wheel')[0]:JoelControls.inputNames(device,padPrefs).wheel;
  return key&&key!=='Not set'?'Hold '+key+' to switch':'';
}
function tickPopReward(elapsed){
  if(!popReward)return;
  if(demo!==greybox||!demo.active||!demo.parkSave.hasPopStar||abilityTest||replayPreview||replayLeaving)
    return clearPopReward();
  if(!wheelRun()||abilityWheel.open||!secretBanner.hidden){
    if(popReward.banner)return clearPopReward();
    popReward.age=-2;
    return;
  }
  popReward.age+=Math.min(.1,Math.max(0,elapsed));
  const age=popReward.age;
  if(age<0)return;
  if(age>=3.1)return clearPopReward();
  if(!popReward.banner){
    const banner=popReward.banner=secretBanner.cloneNode(true);
    banner.id='pop-reward';
    banner.querySelector('.secret-icon').src='./wheel-pop-star.png';
    banner.querySelector('.secret-name').textContent='Pop Star';
    const hint=banner.querySelector('small');
    hint.textContent=popSwitchHint();
    hint.parentNode.append(hint);
    banner.hidden=false;
    secretBanner.after(banner);
  }
  popReward.banner.style.opacity=age>2.85?String((3.1-age)/.25):'';
}
function tickFinale(elapsed){
  if(resumeIntro){
    resumeIntro=false;
    if(resumeCanyonIntro()){
      greybox.canyon.locate(player);greybox.arrival=0;
      elapsed=0;
    }
  }
  const picture=finale?.picture;
  finale?.tick(elapsed);
  if(finale?.picture&&!canyonMode)globalThis.joelAudio?.canyonStep?.(finale.picture.t);
  // The controller ends only on the last tick or an accepted skip after
  // landing. cancel() can also hide the picture, but is outside this edge.
  if(picture&&!finale.picture&&canyonAward){
    canyonAward=false;
    if(naturalCanyon()&&greybox.parkSave.finishCanyonIntro()){
      syncSpecial();
      popReward={age:-2,banner:null};
    }
  }
}
// The first legitimate exit off the Summit lip. The flight above is already set; from here only the rate at
// which its fixed steps are played changes, so Continue resumes the same arc onto the Canyon pad.
function beginFinale(){
  const land=demo?.greybox&&demo.completion;
  if(!finale||!land||land.done||!playablePark||scout||!health)return false;
  if(!finale.start(land.stats(),()=>{
    canyonAward=land.finish()&&naturalCanyon()&&'picture' in finale;
    captureMouse();
  }))return false;
  cancelPulse();clearTouches();endLook();releaseMouse();padStop();
  physicalKeys.clear();keys.clear();mouseSpin=false;jumpBuffer=0;
  // One cue only: the completion track replaces the launch sting, which returns if the track can't play.
  globalThis.joelAudio?.warmCanyon?.();
  if(!globalThis.joelAudio?.completion?.())globalThis.joelAudio?.launch?.();
  return true;
}
// Filter Works hits. A press or steam jet throws Joelbot along one continuous
// arc back to its own release point. The pit bounces him off the machinery
// behind a short fade. Bounded by its own clock, and cleared by reset().
let knock=null;
const pitFade=document.createElement('div');
pitFade.id='pit-fade';pitFade.setAttribute('aria-hidden','true');
pitFade.style.cssText='position:fixed;inset:0;background:#0b0d12;opacity:0;pointer-events:none;transition:opacity .15s linear';
document.querySelector('canvas').after(pitFade);
const worksGhost={ghost:true,x:-1e6,y:1e6,z:-1e6,vx:0,vy:0,vz:0};
function endKnock(){knock=null;pitFade.style.opacity=0}
// Death presentation. It starts on the first frame with no health once any fall or throw has finished, and
// runs on its own clock. The simulation, enemies and regeneration stay stopped until reset() clears it.
const DEATH_FLOP=.72; // Touchdown to back on the floor. Must match FLOP in death-view.js.
let deathRun=null,deathCount=0,deathCut=false,safeSpot=null;
const deathScreen=globalThis.createDeathScreen({
  canMenu:canLeaveForTitle,
  retry(){
    const run=deathRun;pitFade.style.transition='opacity .15s linear';pitFade.style.opacity=1;
    setTimeout(()=>{if(run&&deathRun===run){reset(checkpoint);captureMouse()}},170);
  },
  menu(){
    const stay=leaveForTitle();
    if(stay)return stay==='unsaved'?'Could not save progress':'Main menu unavailable';
    endDeath();return '';
  }
});
function endDeath(){
  deathRun=null;deathCut=false;deathScreen.clear();document.body.classList.remove('joel-down');
}
// Highest open floor under a point, or the water over it.
function deathFloor(x,z,y,drop=9){
  let best=null;
  for(const b of localProbeFootprints(x,z)){
    if(b.broken||b.car!==undefined||(!b.topAt&&(b.h>y+.5||b.h<y-drop||best&&b.h<=best.y))||!inBounds(b,x,z,-.12))continue;
    const top=b.topAt?b.topAt(x,z):b.h;
    if(top>y+.5||top<y-drop||best&&top<=best.y||!throwRoom(x,top+.055,z))continue;
    best={x,y:top,z,water:false};
  }
  const water=demo?.land?demo.waterAt?.({x,y,z}):[pool,lagoon].find(b=>inBounds(b,x,z,0)),level=water?.surface??0;
  if(water&&level<=y+1.4&&level>y-drop&&(!best||level>best.y+.5))return {x,y:level-.5,z,water:true};
  return best;
}
function beginDeath(){
  globalThis.joelAudio?.minecartStop?.();
  demo?.club?.suspend(true);
  clearSnacks();
  const p=player,g=20,pace=Math.hypot(p.vx,p.vz),ux=pace?p.vx/pace:0,uz=pace?p.vz/pace:0;
  const seat=demo?.mine?.run?{lift:0}:demo?.sliding?.escape?demo.sliding:null;
  if(demo?.mine?.run?.phase==='run'&&demo.mine.run.hitKind)globalThis.CanyonRail.knockout(demo.mine.run);
  let cut=deathCut,rest=seat?{x:p.x,y:p.y-seat.lift,z:p.z,water:false}:null,vy=p.vy>0?Math.min(p.vy,3.6):0;
  for(const r of seat?[]:pace>.5?[1.1,.75,.4,0]:[0]){
    const x=p.x+ux*r,z=p.z+uz*r,spot=deathFloor(x,z,p.y);
    if(spot&&(!r||throwRoom(p.x+ux*r/2,Math.max(p.y,spot.y)+.12,p.z+uz*r/2))){rest=spot;break}
  }
  if(!rest&&safeSpot?.reset===resetId){
    // Nothing below him: collapse where he last stood instead of in mid-air.
    rest=deathFloor(safeSpot.x,safeSpot.z,safeSpot.y+1)||{...safeSpot,water:false};
    cut=true;vy=0;Object.assign(p,{x:rest.x,y:rest.y,z:rest.z});
    pitFade.style.transition='none';pitFade.style.opacity=1;
  }
  rest??={x:p.x,y:p.y,z:p.z,water:false};
  const drop=Math.max(0,p.y-rest.y),land=drop<.06&&!vy?0:(vy+Math.sqrt(vy*vy+2*g*drop))/g;
  deathRun={id:++deathCount,t:0,land,rest,cut,water:rest.water,x:p.x,y:p.y,z:p.z,vy,g,
    support(x,z){if(seat)return true;const f=deathFloor(x,z,rest.y+.1,.4);return !!f&&!f.water}};
  closeChat();cancelPulse(true);clearTouches();padStop();endLook();releaseMouse();
  deathScreen.begin(physicalKeys.keys());
  physicalKeys.clear();keys.clear();scoutKeys.clear();mouseSpin=false;jumpBuffer=0;
  protection=dazed=0;p.vx=p.vy=p.vz=0;
  cx=p.x;cy=p.y+.85;cz=p.z;
  document.body.classList.add('joel-down');
}
function deathTick(dt){
  const d=deathRun,p=player,before=d.t;d.t+=dt;
  if(before&&deathScreen.state==='collapse'){pitFade.style.transition='opacity .3s linear';pitFade.style.opacity=0}
  hitPulse=Math.max(0,hitPulse-dt*6.8);
  updateSplashes(dt);ageDust(dt);
  if(demo?.mine?.run?.phase==='knockout'){
    const m=demo.mine;
    if(globalThis.CanyonRail.rollOn(m.run,d.t))
      Object.assign(p,globalThis.CanyonRail.rider(m,m.run));
    cx=p.x;cy=p.y+.85;cz=p.z;
    deathScreen.tick(dt,1.08);
    return;
  }
  const u=d.land?Math.min(1,d.t/d.land):1,t=u*d.land;
  p.x=d.x+(d.rest.x-d.x)*u;p.z=d.z+(d.rest.z-d.z)*u;
  p.y=u<1?d.y+d.vy*t-.5*d.g*t*t:d.rest.y;
  cx=p.x;cy=p.y+.85;cz=p.z;
  const passed=at=>before<at&&d.t>=at;
  if(d.water){if(passed(Math.max(.01,d.land))){sound('splash');splash(1,d.rest.y+.5)}}
  else if(passed(d.land+DEATH_FLOP))puff();
  deathScreen.tick(dt,d.land+DEATH_FLOP+.95);
}
function ageDust(dt){
  for(let i=dust.length-1;i>=0;i--){
    const d=dust[i];d.age+=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;
    if(d.age>.42)dust.splice(i,1);
  }
}
function startKnock(kind,at){
  const p=player;
  resetMoves();finishTwist();slide=skim=jumpBuffer=0;grinding=false;impact=plunge=null;
  airborne=true;flight='hurt';moveAge=0;tumble=false;dazed=.3;
  if(kind!=='pit'&&Math.hypot(p.x-at.x,p.z-at.z)>.2)p.face=Math.atan2(p.x-at.x,p.z-at.z);
  knock={kind,at,t:0,x:p.x,y:p.y,z:p.z,roll:0,
    T:kind==='pit'?.56:kind==='steam'?.78:.7,rise:kind==='steam'?2.15:kind==='pit'?1.7:1.35};
  if(kind==='steam')exhaust('ground',1);
}
function stepKnock(dt){
  const k=knock,p=player,x=p.x,y=p.y,z=p.z;
  k.t+=dt;waterClock+=dt;moveAge+=dt;
  hitPulse=Math.max(0,hitPulse-dt*6.8);dazed=.3;
  // Presses, lifts and vents keep time. They cannot touch the thrown body.
  demo.works.moveLine(worksGhost,dt);
  updateSplashes(dt);ageDust(dt);
  const u=Math.min(1,k.t/k.T);
  if(k.kind==='pit'){
    p.y=k.y+k.rise*4*u*(1-u);p.x=k.x-.9*u*Math.sin(p.face);p.z=k.z-.9*u*Math.cos(p.face);
    k.roll=-Math.PI*1.5*u;
    if(k.t>.36)pitFade.style.opacity=1;
  }else{
    // Leave the hazard fast and low, then ease onto the safe spot. A press
    // squirts him out from under its foot before the arc can lift him into it.
    const steam=k.kind==='steam',go=1-(1-u)**(steam?1.9:3.4),v=u**(steam?1.2:1.9);
    p.x=k.x+(k.at.x-k.x)*go;p.z=k.z+(k.at.z-k.z)*go;
    p.y=k.y+(k.at.y-k.y)*go+k.rise*4*v*(1-v);
    k.roll=k.kind==='steam'?-Math.PI*2*smooth(u):-1.05*Math.sin(Math.PI*u);
  }
  p.vx=(p.x-x)/dt;p.vy=(p.y-y)/dt;p.vz=(p.z-z)/dt;
  if(u===1){
    const pit=k.kind==='pit';
    Object.assign(p,{x:k.at.x,y:k.at.y,z:k.at.z,vx:0,vy:-6,vz:0});
    resetMoves();land();jumpBuffer=0;puff();
    dazed=.3; // A short stagger under the stars, then full control.
    if(pit)demo.works.perimeter.endFall(p);
    endKnock();
    if(pit){cx=p.x;cy=p.y+.85;cz=p.z;deathCut=!health}
  }
  const lane=demo.works.perimeter.sample(p),follow=1-Math.exp(-14*dt);
  if(lane)angle+=Math.atan2(Math.sin(lane.yaw-angle),Math.cos(lane.yaw-angle))*(1-Math.exp(-dt*7));
  targetAngle=angle;targetPitch=pitch;
  cx+=(p.x-cx)*follow;cy+=(p.y+.85-cy)*follow;cz+=(p.z-cz)*follow;
}
// Conservative ordered broadphase for the existing greybox footprint
// predicate. The actual barrier and landing collision tests stay unchanged.
const footprintMargin=1.17,footprintCell=8;
let footprintGrid=null,footprintDirty=false,footprintFailed=false,footprintChecks=0;
const footprintWatched=new WeakSet();
const footprintMetrics={queries:0,builds:0,mismatches:0,oldMs:0,gridMs:0,invalidations:0,staticCount:0,dynamicCount:0};
const footprintFlags=new URLSearchParams(location.search);
const footprintPilot=footprintFlags.get('collision')!=='original';
const footprintTiming=footprintFlags.has('perf')||footprintFlags.get('collisionAudit')==='1';
const footprintAudit=footprintFlags.get('collisionAudit')==='1';
let footprintMode=footprintPilot?'grid':'original';
function footprintAlways(b,special){
  return ((b.contains||b.radius)&&!b.footprintBox)||b.previousH!==undefined||b.car!==undefined||b.side!==undefined||b===special||
    !Number.isFinite(b.x)||!Number.isFinite(b.z)||!Number.isFinite(b.w)||!Number.isFinite(b.d);
}
function footprintEligible(b,special,x,z){
  return footprintAlways(b,special)||Math.abs(b.x-x)<=b.w/2+footprintMargin&&Math.abs(b.z-z)<=b.d/2+footprintMargin;
}
function footprintOriginal(x,z,special){
  const result=[];
  for(const b of platforms)if(footprintEligible(b,special,x,z))result.push(b);
  return result;
}
// Watch only own, ordinary data properties on statically binned bodies.
// Any later positional/size assignment invalidates the index immediately;
// descriptors preserve enumeration and ordinary read/write semantics.
function watchFootprint(b){
  if(footprintWatched.has(b))return true;
  const names=['x','z','w','d'];
  // Also watch existing footprint classification data. Absent flags stay
  // absent (no change to object shape); authored movers are excluded above.
  for(const n of ['contains','radius','footprintBox','previousH','car','side'])
    if(Object.hasOwn(b,n))names.push(n);
  const descriptors=names.map(n=>Object.getOwnPropertyDescriptor(b,n));
  if(descriptors.some(d=>!d||!('value' in d)||!d.configurable||!d.writable))return false;
  names.forEach((name,i)=>{
    const d=descriptors[i];let value=d.value;
    Object.defineProperty(b,name,{enumerable:d.enumerable,configurable:true,get:()=>value,set:next=>{
      if(!Object.is(value,next)){value=next;footprintDirty=true;footprintMetrics.invalidations++}
    }});
  });
  footprintWatched.add(b);return true;
}
function footprintDynamic(b,special){
  // Moving or dynamically reshaped pieces are considered fresh. The newly
  // added Filter Works cradle moves in both height and depth.
  const per=demo?.works?.perimeter;
  return footprintAlways(b,special)||b.w<0||b.d<0||
    b.kind==='gondola'||b.kind==='serviceFrame'||b.kind==='cooler'||b.kind==='pumpWalk'||
    b===per?.shuttle||per?.lifts?.includes(b);
}
function buildFootprintGrid(special){
  const bins=new Map(),fresh=[],fixed=[],key=(u,v)=>u+','+v;
  for(let i=0;i<platforms.length;i++){
    const b=platforms[i];
    if(footprintDynamic(b,special)||!watchFootprint(b)){fresh.push(i);continue;}
    const u0=Math.floor((b.x-b.w/2-footprintMargin-1e-7)/footprintCell),u1=Math.floor((b.x+b.w/2+footprintMargin+1e-7)/footprintCell);
    const v0=Math.floor((b.z-b.d/2-footprintMargin-1e-7)/footprintCell),v1=Math.floor((b.z+b.d/2+footprintMargin+1e-7)/footprintCell);
    if((u1-u0+1)*(v1-v0+1)>4096){fresh.push(i);continue;}
    fixed.push({b,i,x:b.x,z:b.z,w:b.w,d:b.d});
    for(let u=u0;u<=u1;u++)for(let v=v0;v<=v1;v++){
      const id=key(u,v),a=bins.get(id)??[];a.push(i);bins.set(id,a);
    }
  }
  footprintDirty=false;footprintChecks=0;footprintMetrics.builds++;footprintMetrics.staticCount=fixed.length;footprintMetrics.dynamicCount=fresh.length;
  return {reset:resetId,count:platforms.length,special,bins,fresh,fixed};
}
function footprintIndexed(x,z,special){
  if(footprintDirty||!footprintGrid||footprintGrid.reset!==resetId||footprintGrid.count!==platforms.length||footprintGrid.special!==special)footprintGrid=buildFootprintGrid(special);
  const {bins,fresh}=footprintGrid,list=bins.get(Math.floor(x/footprintCell)+','+Math.floor(z/footprintCell))??[],result=[];
  let i=0,j=0;
  // Merge by original platform array indices. Order is significant at joins.
  while(i<fresh.length||j<list.length){
    const k=j>=list.length||i<fresh.length&&fresh[i]<list[j]?fresh[i++]:list[j++],b=platforms[k];
    if(footprintEligible(b,special,x,z))result.push(b);
  }
  return result;
}
function footprintCandidates(x,z,special){
  if(footprintMode!=='grid'||footprintFailed)return footprintOriginal(x,z,special);
  let indexed;
  try{
    const t=footprintTiming?performance.now():0;indexed=footprintIndexed(x,z,special);
    if(footprintTiming)footprintMetrics.gridMs+=performance.now()-t;
  }catch(error){
    footprintFailed=true;console.warn('Collision grid unavailable; reverting to original candidates',error);
    return footprintOriginal(x,z,special);
  }
  footprintMetrics.queries++;
  // Verify the first few queries after every rebuild and sample frequently
  // in ordinary play. Debug audit compares absolutely every query. A failed
  // comparison uses the original list immediately and disables indexing.
  const check=++footprintChecks;
  if(footprintAudit||check<=4||check%120===0){
    const t=footprintTiming?performance.now():0,original=footprintOriginal(x,z,special);
    if(footprintTiming)footprintMetrics.oldMs+=performance.now()-t;
    if(original.length!==indexed.length||original.some((p,i)=>p!==indexed[i])){
      footprintMetrics.mismatches++;footprintFailed=true;console.warn('Collision grid mismatch; reverting to original candidates');
      return original;
    }
  }
  return indexed;
}
// Short input/ground probes use the already-certified ordered broadphase.
// Their margins are all within the existing 1.17 footprint envelope.
function localProbeFootprints(x,z){
  return demo?.active&&demo.greybox&&footprintMode==='grid'&&!footprintFailed?footprintCandidates(x,z,demo.entryHeadlandFit?.wall):platforms;
}
function crowdContactFootprints(d,x,z){
  if(d!==demo||!d?.greybox||footprintMode!=='grid'||footprintFailed)return d.platforms;
  const candidates=footprintCandidates(x,z,d.entryHeadlandFit?.wall),G=footprintGrid;
  if(!G||footprintFailed)return d.platforms;
  const base=platforms.length-d.platforms.length;
  if(G.contactMap!==d||G.contactBase!==base){
    G.contactMap=d;G.contactBase=base;
    G.contactSuffix=base>=0&&d.platforms.every((b,i)=>platforms[base+i]===b);
    G.contactSet=G.contactSuffix?new Set(d.platforms):null;
  }
  return G.contactSuffix?candidates.filter(b=>G.contactSet.has(b)):d.platforms;
}
// Camera broadphase uses the existing watched conservative footprint bins.
// The camera iterates only the greybox suffix, not unrelated game platforms.
let cameraGridDisabled=false;
function footprintCameraBounds(d,xmin,xmax,zmin,zmax){
  if(cameraGridDisabled)return d.platforms;
  try{return footprintCameraIndexed(d,xmin,xmax,zmin,zmax)}catch(error){cameraGridDisabled=true;console.warn('Camera broadphase unavailable; using original arm checks',error);return d.platforms}
}
function footprintCameraIndexed(d,xmin,xmax,zmin,zmax){
  if(d!==demo||!d?.greybox||footprintMode!=='grid'||footprintFailed||![xmin,xmax,zmin,zmax].every(Number.isFinite))return d.platforms;
  const special=d.entryHeadlandFit?.wall;
  if(footprintDirty||!footprintGrid||footprintGrid.reset!==resetId||footprintGrid.count!==platforms.length||footprintGrid.special!==special)footprintGrid=buildFootprintGrid(special);
  const G=footprintGrid,base=platforms.length-d.platforms.length;
  if(G.cameraMap!==d){G.cameraMap=d;G.cameraBase=base;G.cameraSuffix=base>=0&&d.platforms.every((b,i)=>platforms[base+i]===b)}
  if(!G.cameraSuffix||G.cameraBase!==base)return d.platforms;
  const u0=Math.floor(xmin/footprintCell),u1=Math.floor(xmax/footprintCell),v0=Math.floor(zmin/footprintCell),v1=Math.floor(zmax/footprintCell);
  if((u1-u0+1)*(v1-v0+1)>64)return d.platforms;
  const marks=G.cameraMarks??=new Uint32Array(platforms.length),id=G.cameraStamp=(G.cameraStamp||0)+1;
  if(id>=0xffffffff){marks.fill(0);G.cameraStamp=0;return d.platforms}
  const indices=[];
  const include=k=>{if(k<base||marks[k]===id)return;marks[k]=id;const b=platforms[k],w=b.w*.5,h=b.d*.5;if(b.x+w<xmin||b.x-w>xmax||b.z+h<zmin||b.z-h>zmax)return;indices.push(k)};
  for(const k of G.fresh)include(k);
  for(let u=u0;u<=u1;u++)for(let v=v0;v<=v1;v++){const list=G.bins.get(u+','+v);if(list)for(const k of list)include(k)}
  indices.sort((a,b)=>a-b);const result=indices.map(k=>platforms[k]);
  // Audit after rebuild and periodically thereafter, with the same nominal
  // arm bounds used by the untouched exact collision solver. Fail open.
  const check=G.cameraChecks=(G.cameraChecks||0)+1;
  if(footprintAudit||check<=4||check%120===0){
    const original=d.platforms.filter(b=>!(b.x+b.w*.5<xmin||b.x-b.w*.5>xmax||b.z+b.d*.5<zmin||b.z-b.d*.5>zmax));
    if(original.length!==result.length||original.some((b,i)=>b!==result[i])){cameraGridDisabled=true;console.warn('Camera broadphase mismatch; using original arm checks');return d.platforms}
  }
  return result;
}
let wardenLook=null,wardenLookHold=0;
function resetAscentLook(){
  // A checkpoint bearing is not a manual turn from the previous attempt.
  wardenLook=null;wardenLookHold=0;
}
const wardenEnv={
  gravity,get protection(){return protection},get airborne(){return airborne},get flight(){return flight},
  get heading(){return targetAngle},
  get attack(){return attack},get shot(){return pulse.shot},damage,defeat,
  get spinStart(){return attack>.045&&!corkscrew&&spinHeld+rotorTime<.23},
  get spinId(){return npcSpinId},
  heal(){if(health&&health<maxHealth){health++;updateHud()}},
  impact(){strike(1);puff();hitPulse=.5},
  jet(vy,vx,vz,travel){
    resetMoves();finishTwist();slide=skim=0;impact=plunge=null;
    player.vx=vx;player.vz=vz;player.face=Math.atan2(vx,vz);kickTime=travel;
    launch(vy,'jet');sound('boost');exhaust('down');hitPulse=.36;
  },
  recover(place,keepHeading=false){
    place();resetMoves();finishTwist();clearSurf();slide=skim=jumpBuffer=0;impact=plunge=null;
    airborne=false;flight='ordinary';grace=.11;protection=Math.max(protection,1.2);
    if(!keepHeading){
      angle=targetAngle=0;
      if(summitAscent.reached<4)resetAscentLook();
    }
    cx=player.x;cy=player.y+.85;cz=player.z;
    pitFade.style.transition='none';pitFade.style.opacity=keepHeading ? .38 : 1;
    setTimeout(()=>{pitFade.style.transition='opacity .35s linear';pitFade.style.opacity=0},140);
  },
  // The Works throw arc, onto a landing's mat. No heart is taken.
  knock(at){startKnock('press',at);strike(.7);puff();sound('splash');protection=Math.max(protection,.9)},
  holdLaunchBearing(){
    // Steering uses angle, one ease behind the Warden's target. Discard
    // only our own unfinished turn. Even a new look this tick takes priority.
    if(targetAngle===wardenLook&&!wardenLookHold&&!manualLook&&lookPointer===null)
      wardenLook=targetAngle=angle;
  },
  look(yaw,dt){
    // Any other change to the heading is the player's (mouse, pad, keys or touch), so stand back.
    if(wardenLook!==null&&Math.abs(targetAngle-wardenLook)>1e-6)wardenLookHold=1.6;
    wardenLookHold=Math.max(0,wardenLookHold-dt);
    if(!wardenLookHold&&!manualLook&&lookPointer===null)
      targetAngle+=Math.atan2(Math.sin(yaw-targetAngle),Math.cos(yaw-targetAngle))*(1-Math.exp(-1.7*dt));
    wardenLook=targetAngle;
  }
};
// Only the title's New Game transition can start this walk. The exterior
// uses a presentation offset. Keep the simulation on the dry spawn slab,
// then walk the last few metres there without ticking pickups or the yard.
const admissionSkip=document.querySelector('#admission-skip');
admissionSkip.onclick=()=>{if(admission&&!paused)press('Space')};
function beginAdmission(){
  const spawn=demo.tutorial?.spawn;
  if(!spawn||demo.parkSave.testing||!demo.tutorial.arenaControl.active||
     player.x!==spawn.x||player.y!==spawn.y||player.z!==spawn.z)return;
  // Thirteen steps to the reader, ten more to the spawn mark. Cut at
  // mid-stance five steps in, then three steps before the gate.
  const speed=1.96,beat=.30,start=.30,stop=.54;
  const at=steps=>start/2+steps*beat;
  admission={age:0,spawn,speed,start,stop,stepLength:speed*beat,
    reverseAt:at(5),insideAt:at(10),readerAt:at(13),stopAt:at(23)+stop/2,
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
  document.body.classList.add('admitting');
  advanceAdmission(0);
}
function advanceAdmission(dt){
  const a=admission,t=a.age+=dt;
  // Integrate the smoothstep ramps once for the street, feet and slab.
  // Only the presentation moves before the cut. The reader stays fixed
  // relative to spawn throughout the walk into the playable court.
  const ramp=(v,w)=>v<=0?0:v>=w?v-w/2:w*((v/w)**3-.5*(v/w)**4);
  const {speed,start,stop,stopAt,readerAt,insideAt}=a;
  const end=stopAt-stop/2;
  gait=speed*(ramp(t,start)-ramp(t-stopAt+stop,stop));
  a.streetZ=speed*(readerAt-start/2)-gait;
  const remaining=speed*(end-readerAt)+a.streetZ;
  player.x=cx=a.spawn.x+(t<insideAt?speed*(end-insideAt):Math.max(0,remaining));
  player.vx=-speed*smooth(t/start)*smooth((stopAt-t)/stop);
  const scanAt=insideAt+.14;
  if(t-dt<scanAt&&t>=scanAt)sound('plug');
  a.scan=t-scanAt;
  waterClock+=dt;
  if(t>=stopAt+.18)endAdmission(false);
}
function endAdmission(cut){
  Object.assign(player,admission.spawn,{face:-Math.PI/2,vx:0,vy:0,vz:0});
  cx=player.x;cy=player.y+.85;cz=player.z;
  angle=targetAngle=Math.PI/2;pitch=targetPitch=.13;manualLook=0;
  admission=null;
  if(cut)gait=0; // discard the outgoing leg swing without resetting the world
  clearTouches();endLook();padStop();physicalKeys.clear();keys.clear();jumpBuffer=0;
  document.body.classList.remove('admitting');
}
function step(dt){
  // Both spin contacts and remote shots can throw the Works switch.
  // Retire the attack on that tick, but let the suspended trajectory resume.
  const works=demo?.greybox&&demo.active&&demo.works,showing=works?.shot;
  stepPlayer(dt);
  if(pulse.toy)popStar.updateLodged(waterClock);
  if(!showing&&works?.shot){
    finishTwist();mouseSpin=false;cancelPulse();
  }
}
// A regular landing and the accessible Use arc share the same campaign
// and movement gates. Only the surface landing accepts airborne input.
function mineReady(landing){
  if(!demo?.mine||!demo.active||!playablePark||speaker||scout||paused||!health||
     !!airborne!==landing||finale?.active||demo.opening?.playing||
     flight!=='ordinary'||attack||slide||dazed||hero||dashTime||knock||grip||vault||onLadder||
     fitting||abilityWheel.open||snacks.held||snacks.finish||demo.carrying||demo.buttonPress||
     padInTransit()||popReward||demo.spares?.rider||demo.palm?.raft?.mounted)return;
  return true;
}
function mineOffer(){
  if(mineReady(false))return demo.mine.offer(player);
}
function mineHandoff(at){
  resetMoves();finishTwist();clearSurf();cancelPulse(true);endLook();
  jumpBuffer=slide=skim=sprintKick=hitPulse=edgeTurn=manualLook=sprintSoundDrive=0;
  running=sprinting=grinding=airborne=mouseSpin=saveJump=false;
  stopPadSprint();physicalKeys.clear();keys.clear();
  flight='ordinary';impact=plunge=apronTurn=null;grace=.11;
  landingAge=1;landingForce=brakeTime=0;
  clearObjectiveHud();useOffer=null;useChip.hide(performance.now(),true);
  Object.assign(player,{vx:0,vy:0,vz:0},at);
  cx=player.x;cy=player.y+.85;cz=player.z;
  angle=targetAngle=player.face+Math.PI;pitch=targetPitch=.34;
}
function useMine(){
  if(!mineOffer())return false;
  const m=demo.mine;
  if(m.station){
    mineHandoff({x:demo.origin-84,y:m.cart.y,z:56,face:Math.PI/2});
    demo.parkSave.station(false);
    demo.canyon.locate(player);
  }else{
    boardMine(false);
  }
  return true;
}
function boardMine(landed){
  const m=demo.mine;
  if(landed)player.y=m.bin.h;
  else sound('jump');
  m.run=globalThis.CanyonRail.board(player,landed);
  mineHandoff({});
  demo.arrival=0;
}
function mineAudioFrame(){
  const m=demo?.active&&health&&!deathRun&&!scout&&!admission&&demo.mine;
  const run=m?.run;
  const near=!!(m&&!run&&!m.station&&demo.canyon.inside&&m.accessible()&&
    Math.hypot(player.x-m.cart.x,player.y-m.cart.y,player.z-m.cart.z)<55);
  globalThis.joelAudio?.minecartScope?.(near,run);
}
function mineStep(dt,m){
  // A frame can contain several physics ticks before beginDeath.
  if(paused||document.hidden||!health)return;
  // The ride bypasses stepPlayer's ordinary movement clocks; recover from hit squash here.
  landingAge+=dt;brakeTime=Math.max(0,brakeTime-dt);
  const audio=globalThis.joelAudio;
  if(m.run.crash){
    waterClock+=dt;moveAge+=dt;
    const arrived=globalThis.CanyonCrash.tick(m,dt);
    audio?.minecartTick?.(m.run);
    if(arrived){
      audio?.minecartStop?.(0);
      clearTouches();padStop();mineHandoff(m.spawn);
      demo.canyon.resetLocation();
      demo.parkSave.station(true);
    }
    return;
  }
  if(stick.id!==null){stick.offset=stick.time=stick.rate=0;projectStick()}
  waterClock+=dt;moveAge+=dt;
  updateAttack(dt);
  protection=Math.max(0,protection-dt);
  hitPulse=Math.max(0,hitPulse-4*dt);
  // Read each projected stick separately so lateral steering and simultaneous
  // sources still work. Both sticks have already passed their radial deadzone.
  const duck=ctrlHeld()||keys.has('KeyS')||keys.has('ArrowDown')||padMove.z>=.38||stick.z>=.38;
  const signal=globalThis.CanyonRail.advance(m.run,dt,horizontal(),jumpBuffer>0,
    attack>0&&attack<spinDuration-.045,duck);
  jumpBuffer=0;
  const at=globalThis.CanyonRail.rider(m,m.run);
  player.vy=m.run.phase==='board'?(at.y-player.y)/dt:0;
  Object.assign(player,at);
  if(m.run.phase==='board'&&m.run.age>=m.run.board.contact&&m.run.age-dt<m.run.board.contact)sound('land');
  const cartImpact=audio?.minecartTick?.(m.run,signal,health>1);
  if(signal==='hit')damage(player.x,player.z,cartImpact);
  if(signal==='retry')finishTwist();
  // A mismatched route that never grants the clear approach must not
  // strand controls in "done" or grant a station without its wake.
  if(signal==='arrived'){
    audio?.minecartStop?.(.8);
    mineHandoff({x:demo.origin-84,y:m.cart.y,z:56,face:Math.PI/2});
    m.reset();demo.canyon.locate(player);
  }else if(!signal&&health&&globalThis.CanyonCrash.begin(m,globalThis.CanyonRail)){
    audio?.minecartScore?.(false,m.run);
    clearTouches();padStop();mineHandoff({});protection=0;
  }
}
function stepPlayer(dt){
  const doubleTap=touchJumpTap==='double';
  touchJumpTap=null;
  if(admission){advanceAdmission(dt);return}
  if(demo?.mine?.run)return mineStep(dt,demo.mine);
  if(slideHold&&(!canHoldSlide()||slideHold==='slide'&&!slide))slideHold=null;
  const wc=demo===greybox?summitAscent?.cinematic:null;
  if(wc?.active&&health){
    if(!wc.started){wc.started=true;cancelPulse(true);clearTouches();padStop();endLook();mouseSpin=false;physicalKeys.clear();keys.clear();jumpBuffer=0;resetMoves();finishTwist();clearSurf();slide=skim=dazed=hero=0;knock=null;grinding=false;protection=0}
    const beforeX=player.x,beforeZ=player.z,out=summitAscent.cinematicStep(player,dt);
    waterClock+=dt;moveAge+=dt;running=wc.running;sprinting=wc.running;airborne=wc.airborne;flight='ordinary';grace=airborne?0:.12;
    if(!airborne)gait+=Math.hypot(player.x-beforeX,player.z-beforeZ);
    if(wc.t<.42){updateAttack(dt);if(attack<.04&&wc.t<.19)attack=wardenFollowThrough}
    else attack=spinHeld=extraTurns=0;
    hitPulse=Math.max(0,hitPulse-dt*3);cx=player.x;cy=player.y+.85;cz=player.z;
    if(out==='handoff'){
      // The normal conduit owns the actual ride from this same position.
      // No fabricated ride object, no duplicate completion/save path.
      resetMoves();finishTwist();running=sprinting=airborne=false;player.vy=0;flight='ordinary';attack=spinHeld=extraTurns=0;
      physicalKeys.clear();keys.clear();clearTouches();jumpBuffer=slide=skim=0;angle=targetAngle=player.face+Math.PI;pitch=targetPitch=.29;
      const entered=demo.conduit(player,dt,0,false);wc.handedOff=!!(entered&&demo.sliding?.orange);
      if(wc.handedOff){
        summitAscent.escape?.start(demo.sliding);
        player.vx=player.vz=0;cx=player.x;cy=player.y+.85;cz=player.z;
      }
    }
    return;
  }
  if(speaker==='counter')return;
  tickSnacks(dt);
  tickUpgrades(dt);
  if(knock){stepKnock(dt);return}
  if((pulse.source||popStar.active)&&!canPulse())cancelPulse();
  sprintSoundDrive=0; // Default to silent on movement-owner early returns, e.g. cutscenes.
  if(gamepad.sprint&&(padInTransit()||onLadder||grinding||demo?.carrying))stopPadSprint();
  if(touchSprint){
    if(padInTransit()||onLadder||grinding||demo?.carrying||(!airborne&&flight!=='ordinary')||(touchSprintStarted&&!horizontal()&&!vertical()))setTouchSprint(false);
    else if(horizontal()||vertical())touchSprintStarted=true;
  }
  if(!airborne)touchSpinUntil=0;
  if(jumpBuffer<=0)touchChargedJump=false;
  if(stepThrowCounter(dt))return;
  // Hydraulic catch and throw use the station clock, including attack/recovery poses.
  if(demo?.greybox&&demo.active&&demo.works.chase?.holding&&health){
    waterClock+=dt;demo.works.chaseTick(dt,worksEnv);updateAttack(dt);
    protection=Math.max(0,protection-dt);
    const m=demo.works.chase;
    if(m.state==='breakout'&&m.landed)dazed=0;
    if(m.state==='breach'&&m.knock&&m.t<1.88)dazed=Math.max(dazed,.43);
    cx=player.x;cy=player.y+.85;cz=player.z;
    return;
  }
  // v0.415 campaign freeze finale: the protected cinematic owns the clock (no enemies, no damage).
  const works2=demo?.greybox&&demo.active?demo.works.chase?.arena:null;
  if(works2?.state==='unlock'&&health){
    waterClock+=dt;demo.works.chaseTick(dt,worksEnv);
    cx=player.x;cy=player.y+.85;cz=player.z;
    const k=1-Math.exp(-dt*6);
    angle+=Math.atan2(Math.sin(1.24-angle),Math.cos(1.24-angle))*k;
    pitch+=(.39-pitch)*k;targetAngle=angle;targetPitch=pitch;
    return;
  }
  if(works2?.state==='freeze'&&health){
    waterClock+=dt;demo.works.chaseTick(dt,worksEnv);
    cx=player.x;cy=player.y+.85;cz=player.z;
    if(works2.state==='frozen'){airborne=false;grace=.11;landingAge=1;player.vx=player.vy=player.vz=0}
    return;
  }
  if(chaseStation?.state==='freeze'){
    waterClock+=dt;chaseStation.update(dt,chaseEnv);
    cx=player.x;cy=player.y+.85;cz=player.z;
    if(chaseStation.state==='frozen'){airborne=false;grace=.11;landingAge=1}
    return;
  }
  if(!health)return;
  // Freeze the simulation (including bombs, timers and other enemies)
  // while the entrance owns the camera. Only its own shot clock runs.
  if(demo?.greybox&&demo.active&&demo.canopy.entrance?.(player,dt,
      flight==='ordinary'&&!attack&&!dazed&&!slide&&!dashTime&&
      !grip&&!vault&&!fitting&&!scout&&Math.hypot(player.vx,player.vz)>.1)){
    // A normal running jump can cross the trigger. Resume its trajectory.
    if(!airborne){player.vx=player.vz=0;running=false}
    jumpBuffer=0;mouseSpin=false;
    jumpTrace?.check('canopy entrance');
    return;
  }
  if(demo?.bossCoins?.flights.length)demo.bossCoins.step(dt,player,takeToken);
  popStarBooth()?.step(dt);
  if(demo?.greybox&&demo.arrival>0)demo.arrival=Math.max(0,demo.arrival-dt);
  if(bowlLab?.active&&bowlLab.advance(player,dt,horizontal())){
    resetMoves();finishTwist();airborne=false;flight='ordinary';
    jumpBuffer=slide=skim=0;waterClock+=dt;
    cx=player.x;cy=player.y+.85;cz=player.z;
    angle=targetAngle=player.face+Math.PI;pitch=targetPitch=.29;
    return;
  }
  if(demo?.greybox&&demo.works.shot>0){
    demo.advance(player,dt);waterClock+=dt;
    return;
  }
  const express=demo?.transit?.finale;
  const run=demo?.sliding;
  const conduit=demo?.land&&demo.conduit(player,dt,horizontal(),keys.has('Space'));
  if(run?.orange&&conduit){
    warmCanyonTitle();
    hitPulse=Math.max(0,hitPulse-dt*6.8);
    rideTokens(run);
    if(run.escape){
      protection=Math.max(0,protection-dt);
      if(run.escape.advance(run,dt))damage(player.x,player.z);
    }
    if(conduit==='orangeLaunch'&&run.bankCoins)demo.parkSave.save();
  }
  if(conduit){
    const p=player;
    resetMoves();finishTwist();airborne=false;flight='ordinary';
    p.vx=p.vy=p.vz=jumpBuffer=slide=skim=0;
    if(conduit==='orangeLaunch'){
      angle=targetAngle=p.face+Math.PI;pitch=targetPitch=.26;
      // v0.106: the lip's jets fire a fixed south-west arc onto the Canyon pad (solved in greybox.js).
      const L=demo.orange.launch;launch(L.vy,'jet');p.vx=L.vx;p.vz=L.vz;kickTime=L.t+.1;
      if(!beginFinale())globalThis.joelAudio?.launch?.();
      return;
    }
    if(conduit==='pipe'||conduit==='eject'||conduit==='pour'){
      attack=spinHeld=extraTurns=0;waterClock+=dt;
      cx=p.x;cy=p.y+.8;cz=p.z;
      // Out of a down-facing nozzle: fall with the water onto whatever is below, steering as normal.
      if(conduit==='pour'){
        airborne=true;grace=0;p.vy=-3.2;canDouble=false;splash(.6);
        // Keep the oblique heading the pipe lens has already reached.
        angle=targetAngle=demo.works.outletYaw;pitch=targetPitch=.36;
      }
      if(conduit==='eject'){
        angle=targetAngle=0;pitch=targetPitch=.29;
        launch(11.8,'jet');p.vz=-12.6;kickTime=1.02;exhaust('down',1.25);
      }
      return;
    }
    if(conduit==='rescue'){
      // Recover position only. Keep mouse, touch and keyboard camera input live.
      const recovering=demo.washing||demo.zapping;
      airborne=!!recovering;grace=recovering?0:.12;
      if(demo.washing&&demo.washing.t<=dt){
        floatY=demo.hillside.chute.surface-.58;splash(.8);
      }
      waterClock+=dt;updateSplashes(dt);
      targetAngle+=edgeTurn*2*dt;
      const follow=1-Math.exp(-14*dt);
      angle+=(targetAngle-angle)*follow;pitch+=(targetPitch-pitch)*follow;
      cx+=(p.x-cx)*follow;cy+=(p.y+.85-cy)*follow;cz+=(p.z-cz)*follow;
    }else if(demo.sliding||conduit==='skim'){
      cx=p.x;cy=p.y+.85;cz=p.z;
      angle=targetAngle=p.face+Math.PI;pitch=targetPitch=.29;
      waterClock+=dt;updateSplashes(dt);
      if(conduit==='skim')beginSkim(demo.palm?.run??demo.slide);
    }else if(express){
      cx=p.x;cy=p.y+.85;cz=p.z;
      if(!demo.transit||demo.transit.arrived){
        angle=targetAngle=Math.PI;pitch=targetPitch=.28;p.face=0;
      }
      if(!demo.transit){launch(5.8,'jet');hitPulse=.48}
    }else if(demo.transit?.arrived){
      const spilling=demo.transit.spill;
      cx=p.x;cy=p.y+.85;cz=p.z;angle=targetAngle=spilling?Math.PI:0;
      pitch=targetPitch=spilling?.52:.13;
    }else if(!demo.transit){
      // Clear the lip and let normal pool entry take over.
      p.vz=5;airborne=true;targetPitch=.18;
      if(!demo.liftLock())targetAngle=Math.PI*1.74;
    }
    return;
  }
  protection=Math.max(0,protection-dt);
  updateAttack(dt);
  if(saveJump&&!dazed){
    saveJump=false;
    if(flight==='hurt'&&airborne&&canDouble&&!demo?.carrying){canDouble=false;launch(8.6,'double')}
  }
  hitPulse=Math.max(0,hitPulse-dt*6.8);
  const wasSliding=slide>0;
  slide=Math.max(0,slide-dt);
  // Complete the low tutorial grille crossing before standing up, even if
  // the normal slide timer expires while the helmet is beneath the bar.
  const tutorialSlide=demo?.tutorial?.slideFence;
  if(wasSliding&&tutorialSlide&&!airborne&&flight==='ordinary'&&player.y<tutorialSlide.base&&inBounds(tutorialSlide,player.x,player.z,.24))
    slide=Math.max(slide,.10);
  // Same rule under the intake shaft baffle. A jump waits until he is clear
  // of it, and nothing that ends a slide can leave him standing inside.
  const baffle=demo?.greybox&&(player.y>44?demo.works.perimeter.duct:demo.works.perimeter.baffle);
  if(baffle&&!airborne&&flight==='ordinary'&&player.y<baffle.base&&player.y>baffle.base-1.5&&
     inBounds(baffle,player.x,player.z,wasSliding?.24:0)){
    slide=Math.max(slide,.10);jumpBuffer=0;
    jumpTrace?.check('low baffle');
  }
  // Both low-clearance extensions take precedence over the handoff.
  if(wasSliding&&!slide&&slideHold==='slide')slideHold='crouch';
  jetDelay=Math.max(0,jetDelay-dt);
  if(Math.abs(player.z-cracked.z)>26)restoreFloor();
  if(skim>0){
    skim=Math.max(0,skim-dt);
    if(!skim){flight='float';enterWater()}
  }
  collect(dt);
  moveAge+=dt;waterClock+=dt;
  if(demo?.active){
    if(demo.wheelShot&&(horizontal()||vertical()))demo.wheelShot=0;
    if(demo.basinShot){
      const button=demo.buttons[0];
      if(horizontal()||vertical()||attack||Math.hypot(player.x-button.x,player.z-button.z)>2)demo.basinShot=0;
    }
    const before=demo.transfer?.approach||demo.buttonPress?.approach||0;
    if(demo.tutorial?.arenaControl.active&&demo.tutorial.arenaControl.entered)globalThis.joelAudio?.openingPrefetch?.();
    if(demo.tutorial?.arenaControl.tick(player,dt)){
      health=maxHealth;updateHud();
      demo.opening={armed:true,age:0,weight:0};
      // Only the live gate swing has this timestamp. Continue never replays it.
      if(ownsPiece('torso',7))demo.opening.surfAt=waterClock;
    }
    if(demo.opening?.armed&&demo.opening.surfAt!=null)
      showSecretReward(waterClock-demo.opening.surfAt,true);
    const mode=demo.advance(player,dt,Math.max(-1,Math.min(1,horizontal())),!airborne&&flight==='ordinary',slide>0);
    if(demo.club&&demo.shop.arcade.lift>0&&health){
      const grounded=!airborne&&flight==='ordinary';
      demo.club.advance(player,dt,grounded,damage,grounded&&slide>0?.61:crouching()?.91:1.30);
      clubScope(demo.club.inside);
      showDiscoReward(demo.club);
    }
    if(demo.land){
      const water=basin();
      if(water)floatY=water.surface-.58;
    }
    gait+=before-(demo.transfer?.approach||demo.buttonPress?.approach||0);
    if(mode==='crush'){
      // Released just behind whatever closed on Joelbot (the jaws' or a ram's own release point).
      const deck=demo.works.runway,at=demo.works.crushAt||{x:deck.x,y:deck.h,z:deck.z+5.3};demo.works.crushAt=null;
      damage(at.x,at.z);strike(1);sound('slam');puff();
      startKnock(demo.works.crushKind||'jaws',at);demo.works.crushKind=null;
      return;
    }
    if(mode==='pressureJet'){
      // Normal gravity and shared air steering take over immediately.
      resetMoves();finishTwist();slide=0;
      player.vx*=.2;player.vz*=.2;
      launch(18.6,'jet');sound('splash');splash(1.24,player.y+.09);
    }
    if(mode==='waterChain'){
      // Each jet replaces most of the old momentum with its own. A short
      // push, then the same gravity, steering and second jump as any arc.
      const o=demo.works.perimeter.cascade.out,p=player;
      resetMoves();finishTwist();slide=0;
      p.vx=p.vx*o.keep+o.vx;p.vz=p.vz*o.keep+o.vz;
      launch(o.vy,'jet');kickTime=o.kick;sound('splash');
      if(o.kick){p.face=Math.atan2(p.vx,p.vz);hitPulse=.36;splash(.9,p.y+.7)}
      else splash(1.24,p.y+.09);
    }
    if(mode==='liftToss'){
      // The express lift stops, Joelbot does not. Ordinary gravity and air
      // steering from here, over the deck he left or the one beside it.
      resetMoves();finishTwist();
      launch(demo.works.perimeter.express.out,'jet');puff();hitPulse=.36;
    }
    if(mode==='brake'){
      finishTwist();refreshMoves();launch(5.8,'jet');hitPulse=.48;
    }
    if(mode==='runout'){
      launch(1.7,'jet');player.vx=5;player.vz=0;kickTime=.28;
      targetAngle=angle=-Math.PI/2;
    }
    if(mode==='slide'){
      const u=demo.ride;
      const yaw=player.face+Math.PI;
      const incline=.35+.57*Math.sin(Math.PI*Math.min(1,u/.49));
      const follow=1-Math.exp(-17*dt);
      cx+=(player.x-cx)*follow;cy+=(player.y+.8-cy)*follow;cz+=(player.z-cz)*follow;
      // Keep the view tangent to the track so left always reads as screen left.
      targetAngle=angle+=Math.atan2(Math.sin(yaw-angle),Math.cos(yaw-angle))*(1-Math.exp(-32*dt));
      targetPitch=pitch+=(incline-pitch)*follow;
      updateSplashes(dt);
      return;
    }
    if(mode==='launch'){if(demo.land)globalThis.joelAudio?.launch?.();angle=targetAngle=0;launch(19.5,'jet');kickTime=2.5}
  }
  landingAge+=dt;
  brakeTime=Math.max(0,brakeTime-dt);
  advancePulse(dt);
  updateEnemies(dt);
  if(throwCounter?.phase==='hold')return;
  // Both slams enter here. Stop before spinHits or movement can overwrite
  // the start recorded by rupture. The finale supplies its own velocities.
  if(coolantShot()){
    resetMoves();finishTwist();cancelPulse(true);
    if(chaseStation?.state==='freeze'){physicalKeys.clear();keys.clear();protection=0}
    mouseSpin=running=grinding=saveJump=false;
    jumpBuffer=slide=skim=dazed=hero=hitPulse=0;
    flight='ordinary';airborne=false;plunge=impact=null;
    player.vx=player.vy=player.vz=0;
    return;
  }
  spinHits();
  if(works2?.state==='unlock')return; // Spin just handed control to the press.
  const entering=walkIn(dt);
  // Joelbot holds the last frame of his walk while the camera is away.
  if(demo?.opening?.montage||demo?.opening?.notice)return;
  const relayLoad=demo?.greybox&&(demo.carrying==='battery'||demo.plugFrom?.startsWith('pond'));
  const braking=slideHold==='crouch'&&!slide&&canHoldSlide();
  if(relayLoad||braking){sprinting=false;sprintKick=0}
  else if(!airborne)sprinting=!entering&&flight==='ordinary'&&(touchSprint||gamepad.sprint||keys.has('ShiftLeft')||keys.has('ShiftRight'));
  updateSplashes(dt);
  for(let i=dust.length-1;i>=0;i--){
    const d=dust[i];
    d.age+=dt;d.x+=d.vx*dt;d.z+=d.vz*dt;d.y+=d.vy*dt;
    if(d.age>.42)dust.splice(i,1);
  }
  flipTime=Math.max(0,flipTime-dt);
  kickTime=Math.max(0,kickTime-dt);
  if(dashTime>0){
    dashTime=Math.max(0,dashTime-dt);
    // Front-load the same travel, easing into the current run pace with zero end slope.
    // The burst scales down for faster approaches to preserve sprint and chain reach.
    const pace=runSpeed(),remaining=dashTime/dashDuration;
    const dashSpeed=pace+(15.5-pace)*1.7*remaining**1.4;
    const scale=dashSpeed/Math.max(.01,Math.hypot(player.vx,player.vz));
    player.vx*=scale;
    player.vz*=scale;
  }
  if(!airborne){
    chainTime-=dt;
    if(chainTime<=0){combo=0;if(jumpBuffer<=0)mega=false}
  }
  const p=player;
  updatePadLook(dt);
  const nook=nookFramesGate();
  const mill=demo?.active&&!scout&&demo.tutorial?.gallery(p);
  const lane=mill||demo?.greybox&&!scout&&demo.active&&demo.works.perimeter.sample(p);
  const upper=works2?.rail,sideView=upper?.on&&!scout;
  const corridor=corridorView(),framingDrop=scrubFramesDrop()||nook||corridor||lane||sideView;
  if(sideView){
    const k=1-Math.exp(-dt*7);
    const turn=-upper.path.h-angle;
    angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*k;
    pitch+=(.32-pitch)*k;apronTurn=null;
  }
  if(mill)followMill(mill,dt);
  else millTurn=millHold=null;
  if(lane&&!millTurn){
    const k=1-Math.exp(-dt*(mill?10:7));
    angle+=Math.atan2(Math.sin(lane.yaw-angle),Math.cos(lane.yaw-angle))*k;
    pitch+=(.24-pitch)*k;
  }
  if(corridor){angle=Math.PI/2;pitch=.558}
  // Leave in the displayed direction, even after a backwards entry.
  if(nook&&view.nookSettled())angle=-view.compassHeading();
  if(framingDrop){
    // Let the rendered boom steer movement. Discard pending look easing
    // and edge scroll, leaving walk, attack and Escape with the player.
    targetAngle=angle;targetPitch=pitch;edgeTurn=manualLook=0;
  }else{
    targetAngle+=edgeTurn*2*dt;
    manualLook=Math.max(0,manualLook-dt);
  }
  // Keep the projected thumb through the mill turn. A new direction
  // already clears the follow offset in steer().
  if(stick.id!==null&&!mill&&(framingDrop||entering||demo?.ascent||demo?.sliding||demo?.onRail)){
    stick.time=stick.rate=stick.offset=0;projectStick();
  }
  if(entering){
    targetAngle=angle-Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-2.7*dt));
    targetPitch=pitch+(.13-pitch)*(1-Math.exp(-3*dt));
  }else if(demo?.ascent&&demo.aboard(p)){
    targetAngle+=Math.atan2(Math.sin(Math.PI-targetAngle),Math.cos(Math.PI-targetAngle))*(1-Math.exp(-4*dt));
    targetPitch+= (.46-targetPitch)*(1-Math.exp(-4*dt));
  }else if(!framingDrop){
    followApron(p);
    if(!apronTurn)followTravel(dt,p);
  }
  pitch+=(targetPitch-pitch)*(1-Math.exp(-14*dt));
  angle+=(targetAngle-angle)*(1-Math.exp(-14*dt));
  const steering=steeringBearing();
  const s=Math.sin(steering),c=Math.cos(steering);
  let x=horizontal();
  let z=vertical();
  if(entering){
    const side=Math.max(-.55,Math.min(.55,(demo.origin-p.x)*.42));
    x=side*c+s;z=side*s-c;
    if(p.z<=47||demo.opening.age>4.2)x=z=0;
  }
  if(braking){x=z=0;touchSprintKick=false}
  if(dazed||hero||demo?.launch||demo?.transfer||demo?.works?.breach?.lock)x=z=0;
  // A breaker press holds his feet only until the hand lands.
  if(demo?.buttonPress&&!demo.buttonPress.fired){x=z=0;p.vx=p.vz=0}
  if(demo?.transfer)p.vx=p.vz=0;
  if(chute&&chuteStep(dt,x*c+z*s))return;
  if(demo?.ladders&&ladderStep(p,x*c+z*s,z*c-x*s,dt))return;
  let inputX=x*c+z*s,inputZ=-x*s+z*c;
  if(sideView){
    const route=demo.works.arena413.route,local=p.x-demo.origin-demo.works.site.dx;
    // Discard the approach stick's orbit compensation. Positive tangent is
    // screen right. Down at the open stair head walks back off the rail.
    if(z<.2)upper.canExit=true;
    if(upper.canExit&&upper.blend>.8&&local<route.entry+1.4&&z>.64)upper.exit=1;
    if(z<.2||local>route.entry+1.55)upper.exit=0;
    const along=x*smooth(upper.blend);
    inputX=along*upper.path.tx;inputZ=upper.exit?z:along*upper.path.tz;
  }
  if(mill){
    // Grip, dash and slide all read the same blended world direction.
    const lock=Math.max(mill.lock,millHold?.lock??0);
    inputX=inputX*(1-lock)+millAxis(x,z)*lock;
    inputZ*=1-lock;
  }
  if(grip){
    grip.time-=dt;
    const away=inputX*grip.nx+inputZ*grip.nz;
    // Even a reversal at the end of the slide gets one full jump window.
    if(away>.5&&grip.away===0&&!grip.extended){
      grip.time=Math.max(grip.time,.2);
      grip.extended=true;
    }
    grip.away=away>.5?grip.away+dt:0;
    if(grip.time<=0||grip.away>=.2)grip=null;
  }
  const startRun=!!(sprinting&&(x||z)&&!slide&&!grinding&&!skim);
  sprintLock=Math.max(0,sprintLock-dt);
  // Pad boosts need an edge. Landing, leaving a slide or leaving neutral
  // with a button held must never manufacture another ignition.
  const ignite=touchSprintKick||gamepad.kick||(!running&&(keys.has('ShiftLeft')||keys.has('ShiftRight')));
  gamepad.kick=false;if(startRun)touchSprintKick=false;
  if(startRun&&!airborne&&ignite&&!sprintLock){
    sprintKick=.30;sprintLock=.85;sound('sprint');exhaust('back',.86);
  }
  // Keep a held keyboard sprint consumed while braking, including the release frame.
  running=startRun||!!(braking&&(keys.has('ShiftLeft')||keys.has('ShiftRight')));
  sprintKick=running&&!airborne?Math.max(0,sprintKick-dt):0;
  // Briefly pick up pace under the sign, easing back to normal before
  // braking at the same plaza mark. This only runs in the scripted walk.
  const openingPace=entering?2.025*smooth(demo.opening.age/1.4)*smooth((3.16-demo.opening.age)/.65):0;
  const runningSpeed=flight==='float'?4.5:runSpeed()+openingPace+3.65*smooth(sprintKick/.30);
  const speed=runningSpeed/Math.max(1,Math.hypot(x,z));
  if(lane&&!mill){
    // Left travels along the gallery. Preserve a held approach direction
    // while the entry camera eases into its side view.
    const forward=(inputX*lane.tx+inputZ*lane.tz)*(1-lane.blend)-x*lane.blend;
    inputX=forward*lane.tx;inputZ=forward*lane.tz;
  }
  const reversing=p.vx*inputX+p.vz*inputZ< -2;
  let response=sprintKick>.20?31:x||z?14:21;
  if(airborne)response=x||z?(reversing?9:6.7):.4;
  else if(reversing&&!grinding&&flight==='ordinary'){
    response=23;
    brakeTime=.14;
  }
  if(flight==='float')response=x||z?(reversing?9:4.6):2.8;
  if(flight==='submerged')response=x||z?2.3:.16;
  if(flight==='dive'){
    if(diveTime<hangDuration&&diveTime+dt>=hangDuration)exhaust('up');
    diveTime+=dt;
    response=0;
  }
  if(overheated&&!airborne)response=1.25;
  if(tumble&&dazed)response=1.7+12*smooth((tumbleDuration-dazed-.26)/.32);
  if(grip||vault||kickTime>0||dashTime>0)response=0;
  if(impact){
    impact.age+=dt;
    if(impact.age>.32)impact=null;
  }
  const downhill=(demo?.sky?.onSlope(p)||p.z<=ramp.from&&p.z>=ramp.to&&Math.abs(p.x)<=3)&&!airborne&&p.vz<0;
  if(downhill&&slide>0)slide=Math.max(slide,.18);
  if(slide>0||skim>0){
    response=0;
    let pace;
    if(skim>0&&demo?.greybox){
      const runout=demo.palm.run??demo.slide,remaining=skim/runout.skimTime;
      // Allow a shallow carve across the lane without letting a held approach
      // direction turn the rider around at the lip. Swim steering returns below.
      const heading=runout.track.at(-1).face;
      const lateral=inputX*Math.cos(heading)-inputZ*Math.sin(heading);
      const margin=demo.runout.d/2-1.02;
      const room=margin-(p.z-demo.runout.z)*Math.sign(-lateral);
      const arc=.22*Math.max(-1,Math.min(1,lateral))*smooth((1-remaining)*2)*smooth(Math.max(0,Math.min(1,room/1.35)));
      p.face+=(heading+arc-p.face)*(1-Math.exp(-dt*6));
      p.y=floatY+.63*smooth(remaining/.65);
      pace=2.8+(runout.speed-2.8)*smooth(remaining);
    }else{
      const steer=x||z?1-Math.exp(-dt*5):0;
      const goal=Math.atan2(inputX,inputZ);
      p.face+=Math.atan2(Math.sin(goal-p.face),Math.cos(goal-p.face))*steer;
      const ride=slide>0&&ridingGantry();
      if(ride)p.face=ride.v>0?0:Math.PI;
      pace=ride?1.6*slide:skim>0?11.5:downhill?Math.min(15,Math.hypot(p.vx,p.vz)+10*dt):6+4*slide;
    }
    p.vx=Math.sin(p.face)*pace;p.vz=Math.cos(p.face)*pace;
  }
  let jetSpeed=0;
  if(flight!=='float')waterBurst=0;
  if(waterBurst){
    waterBurst=Math.max(0,waterBurst-dt);
    jetSpeed=12*smooth((.24-waterBurst)/.034)*smooth(waterBurst/.19);
  }
  if(plunge?.burst>0){
    plunge.burst=Math.max(0,plunge.burst-dt);
    jetSpeed=10*smooth((.115-plunge.burst)/.026)*smooth(plunge.burst/.089);
  }
  if(grinding){
    response=0;rideRail(p,inputZ,dt);
  }
  const accel=1-Math.exp(-response*dt);
  p.vx+=(inputX*speed-p.vx)*accel;
  p.vz+=(inputZ*speed-p.vz)*accel;
  if((x||z)&&response>0)p.face=Math.atan2(p.vx,p.vz);
  let followUp=false;
  if(jumpBuffer>0&&grace>0){
    jumpTrace?.consume();
    demo?.spares?.leave(p,flight==='float');
    demo?.palm?.leaveRaft?.(p,flight==='float'||skim>0);
    if(flight==='float'||skim>0)splash(.78);
    if(crouching())mega=true;
    const boosted=grinding||slide>0||skim>0;
    grinding=false;slide=skim=0;
    if(boosted)kickTime=.26;
    combo=chainTime>0?Math.min(5,combo+1):1;
    const power=combo===1&&(doubleTap||!keys.has('Space'))?6.7:[0,8.4,9.65,11.1,12,13][combo];
    if(demo?.carrying){combo=1;mega=false;launch(6.4,'ordinary')}
    else if(mega){
      const charged=crouching()||touchChargedJump;touchChargedJump=false;
      launch((charged?16.4:11.7)+.52*(combo-1),'rebound',charged?'chargedJump':undefined);
      if(charged){chargedLaunch=true;exhaust('ground',1.38);hitPulse=.68}
      else puff();
    }
    else{
      launch(boosted?Math.max(9.9,power):power,'ordinary');
      followUp=doubleTap&&!boosted;
    }
    if(demo?.boarded){
      // Retain a little station momentum without overpowering jump steering.
      p.vx+=demo.boarded.vx*.55;
      p.vy+=Math.max(-1.2,Math.min(1.8,demo.boarded.vy*.55));
    }
    if(combo>=3)flipTime=.72;
  }
  jumpBuffer-=dt;grace-=dt;
  jumpTrace?.decay(dt);
  const swimming=flight==='float'||flight==='submerged'||skim>0;
  const currentPool=swimming?basin():null;
  const planing=followBreaker(dt,currentPool,inputX,inputZ);
  if(summitAscent&&demo===greybox&&!demo.sliding&&summitAscent.step(p,dt,wardenEnv))return;
  // The horizontal axis sweeps and floor search occur in the same fixed
  // step, after the park has advanced its moving platforms. Reuse an
  // ordered list of rectangular footprints near those probes. Custom
  // polygons, round bodies, moving/height-changing pieces and special
  // headland fits always remain in the list; exact collision is unchanged.
  let footprintList=null,footprintX=0,footprintZ=0;
  function collisionCandidates(x,z){
    if(!demo?.greybox)return platforms;
    // The park's circular seats admit a grounded step at any height.
    // Below the closed car doors only the club can support the rider.
    if(demo.club.buried)return demo.club.playerShapes;
    if(!footprintList||Math.abs(x-footprintX)>1||Math.abs(z-footprintZ)>1){
      footprintX=x;footprintZ=z;
      footprintList=footprintCandidates(x,z,demo.entryHeadlandFit?.wall);
    }
    return footprintList;
  }
  function barrier(x,z){
    if(inBounds(wall,x,z)&&p.y> -1.55&&p.y<wall.h)return wall;
    if(currentPool&&!inBounds(currentPool,x,z,0))return currentPool;
    if(currentPool&&flight==='submerged'&&Math.abs(z-currentPool.z)>currentPool.d/2-.18)return currentPool;
    const fit=demo?.waveWestFit, recessed=fit?.sample(x,z,p.y);
    const entryFit=demo?.entryHeadlandFit;
    if(recessed===false)return fit.blocker;
    // Reject non-overlapping footprints before sampling sloping surfaces.
    // Keep the same authored order, exact footprint predicate and vertical
    // tolerances; only move the inexpensive rejection in front of height work.
    for(const b of collisionCandidates(x,z)){
      if((recessed===true&&fit.owns(b))||b.oneWay||radiusWalkUp(b)||b.car!==undefined||
        b===upperStop&&grinding===incline||b===launchDeck&&z<=ramp.from+.16&&Math.abs(x)<=3&&p.z<=ramp.from||b.broken)continue;
      const stand=(b===demo?.tutorial?.slideFence||b===demo?.works?.perimeter?.baffle||b===demo?.works?.perimeter?.duct)&&slide>0&&!airborne&&flight==='ordinary'?.61:b.stand||(b.arrival||b.riverPart?1.12:1);
      // Plain vertical bounds can reject before a custom footprint test.
      // Keep all authored dynamic surface and underside predicates below.
      if((!b.topAt&&!(p.y<b.h-.001))||(!b.bottomAt&&!(b.flight&&b.topAt)&&!(p.y+stand>b.h-(b.thickness||1.6))))continue;
      if(!(entryFit?.wall===b?entryFit.inside(x,z):inBounds(b,x,z)))continue;
      if(b.club==='floor'&&demo.club.bankWall(p,x,z,airborne))return b;
      if(p.y<(b.topAt?b.topAt(x,z):b.h)-surfaceSlack(b,airborne,x,z)&&p.y+stand>undersideAt(b,x,z))return b;
    }
    return undefined;
  }
  const startX=p.x,startZ=p.z,startY=p.y;
  const npcDive=flight==='dive',npcDrill=npcDive&&corkscrew;
  const hanging=flight==='dive'&&diveTime<hangDuration;
  const compressing=impact&&impact.age<.042&&flight==='rebound';
  if(!vault&&!grip&&!hanging){
    const wing=demo?.wing;
    if(wing&&currentPool===wing.river&&(flight==='float'||flight==='submerged')){
      const yaw=wing.flow(p,dt);
      if(!framingDrop&&!manualLook&&lookPointer===null){

        targetAngle+=Math.atan2(Math.sin(yaw-targetAngle),Math.cos(yaw-targetAngle))*(1-Math.exp(-3*dt));
      }
    }
    const assist=bounceAssist(dt);
    // v0.75: a capped, mild shoreward wave drift, only while floating in the greybox wave pool.
    const surf=planing?null:flight==='float'&&currentPool&&currentPool===demo?.wave&&demo.wave.drift?demo.wave.drift(p.x,p.z,waterClock):
      // v0.83: a gentle up-and-back push for a grounded wader standing in the beach wash (never the paving).
      flight==='ordinary'&&!airborne&&demo?.wave?.wash&&p.y<demo.wave.surface+1.7?demo.wave.wash(p.x,p.z,waterClock):null;
    // v0.86: the Canopy current carries swimmers as well as waders round the loop (capped well under swim speed).
    // The wide Summit race also entrains a diver. Keep both components inside
    // the normal swept wall tests, independent of stored swim / launch speed.
    const flow=summitAscent&&currentPool===summitAscent.pool?summitAscent.current(p):
      !surf&&!airborne&&demo?.canopy?.flow&&(flight==='ordinary'||flight==='float'&&currentPool===demo.canopy.river)?demo.canopy.flow(p.x,p.z,p.y):null;
    // Moving floor displacement, never stored in launch or walk velocity.
    const belt=demo?.palm?.queue?.belt;
    const carry=belt&&!airborne&&flight==='ordinary'&&Math.abs(p.y-belt.height)<.001&&
      belt.onDrums(p.x,p.z)&&demo.slide.ready()?belt.speed:0;
    // Add to this step's normal X/Z sweep. No stored velocity, lift or ability refresh.
    const recoil=pulse.kick?pulse.impulse*pulse.kick:0;
    if(mill){
      // Steer into the throat over the entire run-in. The same constraint
      // applies to kicks, slide momentum, and a swim beneath the wheel.
      const guide=Math.min(10,Math.max(Math.abs(p.vx)*1.4,x||z?4:0));
      p.vz+=(Math.max(-guide,Math.min(guide,mill.error*9))-p.vz)*mill.lock;
    }else if(lane){
      const {tx,tz,error}=lane,along=p.vx*tx+p.vz*tz;
      const inward=Math.max(-5,Math.min(5,-error*9));
      p.vx=tx*along-tz*inward;p.vz=tz*along+tx*inward;
    }
    // Terrace 2 water pressure tapers inside the usual wall tests, independent of traction.
    const wash=summitAscent&&demo===greybox&&!demo.sliding&&summitAscent.sluiceShove;
    const pressure=wash?Math.min(1,wash.left/.08):0;
    const nx=p.x+(p.vx-carry+(pressure?wash.x*pressure:0)+(recoil?pulse.rx*recoil:0)+Math.sin(waterHeading)*jetSpeed+(assist?.x||0)+(surf?.x||flow?.x||0))*dt;
    const nz=p.z+(p.vz+(pressure?wash.z*pressure:0)+(recoil?pulse.rz*recoil:0)+Math.cos(waterHeading)*jetSpeed+(assist?.z||0)+(surf?.z||flow?.z||0))*dt;
    const frozen=chaseStation?.state==='frozen'&&chaseStation;
    const side=frozen&&frozen.frozenTop(nx,p.z)>Math.max(0,p.y+.08)?frozen.end:barrier(nx,p.z);
    if(!side){if(!demo?.bruiser?.blocks(p,nx,p.z))p.x=nx}
    // At the hood, let counterwalking build up against the belt.
    else if(p.vx&&!(carry>p.vx&&p.vx>0)){const normal=-Math.sign(p.vx);p.vx=0;handleFace(side,normal,0,-normal*inputX)}
    const front=frozen&&frozen.frozenTop(p.x,nz)>Math.max(0,p.y+.08)?frozen.end:barrier(p.x,nz);
    if(!front){if(!demo?.bruiser?.blocks(p,p.x,nz))p.z=nz}
    else if(p.vz){const normal=-Math.sign(p.vz);p.vz=0;handleFace(front,0,normal,-normal*inputZ)}
  }
  if(sideView&&!upper.exit)demo.works.arena413.route.advance(p,startX,startZ,barrier);
  if(!airborne&&flight==='ordinary'&&demo?.greybox)demo.fountain.guide(p,dt);
  // A last-socket startle adds a short, non-inertial step without taking input.
  // Keep feet on the same floor and sweep the normal collision shell, or brace in place.
  const surge=demo?.works?.surge;
  if(surge&&!airborne&&flight==='ordinary'&&!vault&&!grip&&!onLadder&&!demo.transfer&&
     Math.abs(p.y-surge.y)<.12&&Math.hypot(p.x-surge.x,p.z-surge.z)<1.2){
    const age=1.45-demo.works.fault,step=.42*(smooth((age-.065)/.35)-smooth((age-dt-.065)/.35));
    if(step>0){
      const dry=(x,z)=>{
        if(barrier(x,z))return false;
        const water=demo.waterAt?.({x,y:p.y,z});
        if(water&&water.surface>p.y+.06)return false;
        return crowdContactFootprints(demo,x,z).some(b=>!b.broken&&inBounds(b,x,z,0)&&
          Math.abs((b.topAt?b.topAt(x,z):b.h)-p.y)<.085);
      };
      for(const turn of [0,.68,-.68]){
        const back=surge.face+turn,dx=-Math.sin(back)*step,dz=-Math.cos(back)*step,x=p.x+dx,z=p.z+dz;
        // Validate both a shoulder-width footprint and the next little stretch, not just this tiny step.
        const u=dx/step,v=dz/step;
        if(!dry(x,z)||!dry(x+u*.20,z+v*.20)||!dry(x+v*.22,z-u*.22)||!dry(x-v*.22,z+u*.22))continue;
        p.x=x;p.z=z;break;
      }
    }
  }
  if(demo?.mine?.station)demo.mine.contain(p);
  if(chaseStation?.active)chaseStation.contain(p);
  // A shelving floor (Palm runout): the swimmer stands once it reaches float depth, no step.
  const shelf=flight==='float'&&currentPool?.floorAt?.(p.x,p.z);
  if(planing&&!bodySurf.skid&&shelf>=demo.wave.surface){
    bodySurf.skid=dt;bodySurf.lift=0;splash(.52);
    flight='ordinary';airborne=false;p.y=shelf;p.vy=0;grace=.11;resetMoves();
  }else if(!planing&&shelf!==undefined&&shelf!==false&&shelf>=floatY+bodySurf.lift+.01){
    clearSurf();
    flight='ordinary';airborne=false;p.y=shelf;p.vy=0;grace=.11;resetMoves();
  }
  if(demo?.active&&demo.constrain(p,startZ,dt,startX)){
    resetMoves();finishTwist();jumpBuffer=slide=0;airborne=true;
    p.vx=p.vz=p.vy=0;flight='flume';angle=targetAngle=Math.atan2(Math.sin(angle),Math.cos(angle));
    return;
  }
  const onRail=rails.find(r=>p.z<=r.from&&p.z>=r.to&&Math.abs(p.x-r.x)<1.32&&
    p.y>=railHeight(r,p.z)-.23&&p.y<=railHeight(r,p.z)+.15&&p.vy<=0);
  const onRamp=p.z<=ramp.from&&p.z>ramp.to&&Math.abs(p.x)<=3&&p.y>=rampHeight(p.z)-.19&&p.y<=rampHeight(p.z)+.19&&p.vy<=0;
  const vent=demo?.wing?.launchers.find(j=>(!j.enabled||j.enabled())&&!jetDelay&&p.y>=j.y-.05&&p.y<=j.y+.65&&p.vy<=0&&Math.hypot(p.x-j.x,p.z-j.z)<j.r);
  if(vent){
    resetMoves();finishTwist();slide=0;jetDelay=.8;vent.pulse=1;
    const travel=vent.travel||1.22;
    p.vx=(vent.tx-p.x)/travel;p.vz=(vent.tz-p.z)/travel;
    p.face=Math.atan2(p.vx,p.vz);kickTime=travel;
    launch(vent.speed,'jet');sound('boost');exhaust('down');hitPulse=.36;
  }else if(!jetDelay&&p.y<.6&&p.y> -1.6&&Math.hypot(p.x-jet.x,p.z-jet.z)<jet.r){
    plunge=null;resetMoves();splash(1.4);mark('jet');jetDelay=1.4;
    const carry=Math.min(8.1,Math.max(4.8,Math.hypot(p.vx,p.vz)*.59));
    p.vx=carry*Math.sin(p.face);p.vz=carry*Math.cos(p.face);kickTime=.4;launch(14.8,'jet');
  }else if(grinding&&!onRail){
    const r=grinding;
    grinding=false;
    if(r===rail&&p.z<r.to)beginSkim();
    else{
      p.y=r===rail?rampHeight(p.z):p.z>r.from?upperStop.h:lowerStop.h;
      land();
    }
  }else if(onRail&&!vault&&!grip&&flight!=='dive'){
    if(!grinding)catchRail(onRail,inputZ);
    p.x+=(onRail.x-p.x)*(1-Math.exp(-26*dt));
    p.y=railHeight(onRail,p.z);p.vy=0;grace=.13;
  }else if(onRamp&&!vault&&!grip&&flight!=='dive'){
    p.y=rampHeight(p.z);land();
  }else if(skim>0){
    grace=.13;
    if(!demo?.palm?.raft?.mounted&&Math.floor(waterClock*13)!==Math.floor((waterClock-dt)*13))splash(.24);
  }else if(vault)climb(dt);
  else if(flight==='float')floatAtSurface(dt,currentPool);
  else if(flight==='submerged')advancePlunge(dt);
  else if(dashTime<=0&&!hanging&&!compressing)moveVertically(dt,inputX,inputZ,startX,startZ,collisionCandidates);
  if(demo?.mine?.run)return;
  // The Filter Works pit is deeper than the world's catch-all and ends in its own hit.
  const fallLimit=demo?.mine?.station?demo.mine.platform.h-5:
    demo?.works?.perimeter?.fall?demo.works.perimeter.pit.floor-3:(demo?.club?.catchY??-5);
  if(p.y<fallLimit&&flight!=='submerged'){reset(labOn?'audio-lab':bowlLab?.active?checkpoint:demo?.land?checkpoint:p.z< -102?(p.z< -161?'arena':checkpoint==='incline'?'incline':'ride'):checkpoint||p.z< -20);return}

  if(!hanging&&!vault&&!grip&&!onLadder&&demo?.greybox&&
     demo.palm.enter(p,{x:startX,y:startY,z:startZ},waterClock)){
    resetMoves();finishTwist();airborne=false;flight='ordinary';
    p.vx=p.vy=p.vz=jumpBuffer=slide=skim=0;
    cx=p.x;cy=p.y+.85;cz=p.z;
    angle=targetAngle=demo.sliding.course.path(demo.sliding.s/demo.sliding.course.length).face+Math.PI;pitch=targetPitch=.29;
    return;
  }
  // A descending dive can touch a guest before the floor. The sweep
  // and any eventual ground impact share the same per-guest attack ID.
  if(npcDive&&!hanging&&demo?.greybox&&(npcDrill||flight==='dive'&&p.y<startY))
    demo.crowd?.contact.special(npcDrill?'cork':'dive',p,waterClock,npcDiveId,{x:startX,y:startY,z:startZ});
  demo?.spares?.tick(p,dt,flight==='float',airborne);
  // v0.428 forgiving guest contact: reactions only; never blocks, slows or hurts Joelbot. A worn (dry) ring widens his reach.
  if(demo?.greybox&&demo.crowd?.contact){const worn=demo.spares?.rider;demo.crowd.contact.tick(p,dt,{time:waterClock,attack,spinId:npcSpinId,busy:npcDive,ringR:worn&&worn.seat<.5?.8*demo.palm.ringScale(false):0})}
  if(demo?.greybox)demo.palm.updateRaft(p,dt,flight==='float'||skim>0);
  const tube=demo?.spares?.rider||(demo?.palm?.raft?.mounted?demo.palm.raft:null);
  if(tube&&!demo.sliding&&!skim){
    // Palm hands off only once its authored ride and skim have ended.
    tube.ringFit=Math.min(1,(tube.ringFit||0)+dt/.43);
    // Use input, not the current's displacement or the crest velocity.
    const resting=flight==='float'&&!airborne&&!attack&&!dazed&&!plunge&&!x&&!z;
    tube.rest=resting?Math.min(3,(tube.rest||0)+dt):0;
    tube.doze=Math.max(0,Math.min(1,(tube.doze||0)+dt*(tube.rest>2.25?1/.48:-1/.25)));
  }
  if(demo?.greybox&&!demo.club.inside&&!airborne&&flight==='ordinary'&&!scout)demo.canyon.locate(p);
  if(demo?.greybox&&demo.opening?.armed){
    beginWalkIn(startX,startZ);
    if(demo.opening.armed)cueApproach(startX,startZ,dt);
  }else if(demo?.greybox&&demo.opening?.playing)crossSign(startZ);
  if(demo?.land&&!demo.club?.inside)demo.parkSave.tick(p,dt);
  // Older clears bypass the results board. Start on real Canyon footing
  // after banking the checkpoint, then settle the same landing as Continue.
  if(demo?.canyon?.inside&&!airborne)resumeCanyonIntro();
  if(finale?.picture&&demo?.canyon?.inside&&!airborne){
    // The real first contact still owns gate visitation and the checkpoint.
    // Settle the flight before freezing, so skip cannot restore jet velocity.
    p.vx=p.vz=0;cx=p.x;cy=p.y+.85;cz=p.z;
    p.face=demo.canyon.arrivalYaw;angle=targetAngle=p.face+Math.PI;
    landingAge=1;demo.arrival=0;finale.touchdown();
  }
  if(airborne){slide=0;slideHold=null}
  // Presentation reads completed displacement, not the held modifier or pre-collision velocity.
  if(running&&!entering&&!airborne&&flight==='ordinary'&&!dashTime&&!grip&&!vault&&!grinding&&
     !slide&&!skim&&!kickTime&&!dazed&&!hero&&!overheated&&!demo?.transfer&&!demo?.opening?.playing){
    const input=Math.hypot(inputX,inputZ);
    const forward=input?((p.x-startX)*inputX+(p.z-startZ)*inputZ)/(dt*input):0;
    // Let the original big ignition speak first; bring the quiet motor in behind it.
    sprintSoundDrive=smooth((forward-2.6)/5.0)*smooth((.18-sprintKick)/.17);
  }
  if(!airborne&&!dazed)gait+=Math.hypot(p.x-startX,p.z-startZ);
  const follow=1-Math.exp(-4*dt);
  cx+=(p.x+p.vx*.19-cx)*follow;cz+=(p.z+p.vz*.19-cz)*follow;
  const targetY=flight==='submerged'?p.y+.95:p.y+.85-.095*landingForce*(1-smooth(landingAge/.16));
  const tracking=bodySurf.wet?3:demo?.ascent?24:flight==='submerged'?12:airborne?5:8;
  cy+=(targetY-cy)*(1-Math.exp(-tracking*dt));
  // Only after a successful first step, with the usual air jump still legal.
  if(followUp&&airborne&&flight==='ordinary'&&p.vy>0&&canDouble&&!grip&&!vault&&
     !attack&&!demo?.carrying&&!padInTransit())jumpInput(true);
}
function groundImpact(wasAirborne,floor,inputX){
  const p=player;
  chargedLaunch=false;
  if(flight==='dive'){
    // Fire only at the real solid impact (not wind-up, a water splash or a rail catch).
    if(!corkscrew&&demo?.greybox)demo.crowd?.contact.special('pound',p,waterClock,npcDiveId);
    if(demo?.active)demo.press(p);
    strikeLockers(corkscrew?2.7:2.25);
    contact(1);
    strike(corkscrew?1.45:1);sound('slam');
    impact={x:p.x,y:p.y,z:p.z,age:0};
    if(corkscrew){
      finishTwist();land();contact(1);hero=.39;
      p.vx=p.vz=jumpBuffer=0;mega=false;
      puff();puff();return;
    }
    if(ctrlHeld()){
      land();contact(1);puff();jumpBuffer=0;
      if(demo?.sky?.onSlope(p)||p.z<=ramp.from&&p.z>ramp.to&&Math.abs(p.x)<=3&&Math.abs(p.y-rampHeight(p.z))<.01){
        slide=.83;p.face=Math.PI;p.vx=0;p.vz=-9;
      }else if(wasAirborne&&floor&&floor===demo?.works?.perimeter?.pocket&&
               inputX<-.25&&p.x>demo.works.perimeter.baffle.x&&demo.works.perimeter.express.phase==='ready'){
        // Intake drop: holding toward the lift carries the pound into a normal slide.
        slide=.83;slideHold='slide';p.face=-Math.PI/2;p.vx=-9;p.vz=0;
      }else p.vx=p.vz=0;
      return;
    }
    mega=true;
    refreshMoves();
    puff();
    launch(11.7,'rebound');
  }else{
    airborne=wasAirborne;
    land();
    // Cinematic escape never pretends to be a landing while in the air.
    // Trigger the established superhero pose only on real solid contact
    // from a successful visor strike, not a forced interrupt or timeout.
    if(wasAirborne&&throwCounter?.phase==='drop'&&throwCounter.hit){
      clearThrowCounter();dazed=0;hero=.29;saveJump=false;impact=null;
      player.vx=player.vz=0;contact(.53);puff();
    }
  }
}
function moveVertically(dt,inputX,inputZ,startX,startZ,collisionCandidates){
  const p=player,oldY=p.y;
  if(grip)p.vy=-.72*smooth((1-grip.time)/.16);
  else if(flight==='dive'){
    p.vy-=gravity*dt*(1+1.35*smooth((diveTime-hangDuration)/.1));
  }else{
    // A squat launch spends its extra impulse in the first tenth of a second.
    if(chargedLaunch&&flight==='rebound'&&moveAge<.115)p.vy-=dt*31;
    // Soften the apex for steering, then accelerate into a decisive landing.
    const apex=1-smooth(Math.abs(p.vy)/2.3);
    const falling=smooth(-p.vy/6);
    // A rotor only affects the descending half of the arc.
    if(attack>0&&p.vy<=0&&airborne&&flight!=="hurt"){
      p.vy=Math.max(-2.45,p.vy-gravity*.21*dt);
    }else p.vy-=gravity*(1-.34*apex+.28*falling)*dt;
  }
  // Shared descending-time budget per landing. Re-presses, double jumps,
  // enemy bounces and dash refreshes do not refill it.
  if(airborne&&!pulse.toy&&!pulse.gear&&pulse.source&&p.vy<0&&!pulse.airUsed&&pulse.hover<.72&&canPulse()){
    pulse.hover+=dt;
    p.vy=Math.max(p.vy,-.18-1.06*smooth((pulse.hover-.46)/.26));
  }
  // Water Jetpack hover: a bounded thrust budget, only while held.
  if(airborne&&pulse.gear===secondaryGear.jet&&pulse.source!==null&&canPulse())secondaryGear.jet.fly(p,dt);
  p.y+=p.vy*dt;
  if(p.vy>0){const head=demo?.waveWestFit?.head(p.x,p.z,oldY,p.y);if(head!=null){p.y=head;p.vy=0;return}}
  const wasAirborne=airborne;
  airborne=true;
  spinHits();
  if(touchEnemy(oldY)){slide=0;return}
  if(wasAirborne&&demo?.mine?.landing(p,oldY)&&mineReady(true)){
    boardMine(true);
    return;
  }
  if(flight==='dive'){
    // Test the whole descent step against the rail plane to catch fast falls.
    for(const r of rails){
      const before=oldY-railHeight(r,startZ),after=p.y-railHeight(r,p.z);
      if(before<0||after>0||before<=after)continue;
      const u=before/(before-after);
      const x=startX+(p.x-startX)*u,z=startZ+(p.z-startZ)*u;
      if(z>r.from||z<r.to||Math.abs(x-r.x)>=1.32)continue;
      p.x=x;p.z=z;
      catchRail(r,inputZ,true);
      return;
    }
  }
  if(p.z<=ramp.from&&p.z>ramp.to&&Math.abs(p.x)<=3){
    const h=rampHeight(p.z);
    if(oldY>=h-.19&&p.y<=h&&p.vy<=0){
      p.y=h;
      groundImpact(wasAirborne);
      return;
    }
  }
  if(chaseStation?.state==='frozen'&&p.vy<=0){
    const top=chaseStation.frozenTop(p.x,p.z);
    if(top&&oldY>=top-.08&&p.y<=top){p.y=top;groundImpact(wasAirborne);return}
  }
  // The continuous plaza below the return wins the normal first-floor
  // search. Resolve this low walk-on surface first, even without power.
  const belt=demo?.palm?.queue?.belt;
  if(belt&&p.vy<=0&&p.y<=belt.height&&oldY>=belt.height-.15&&belt.onDrums(p.x,p.z)){
    p.y=belt.height;
    groundImpact(wasAirborne);
    return;
  }
  const pocketGround=p.vy<=0?demo?.waveWestFit?.ground(p.x,p.z):null;
  if(pocketGround!=null&&p.y<=pocketGround&&oldY>=pocketGround-(wasAirborne?.001:.158)){
    p.y=pocketGround;groundImpact(wasAirborne);return;
  }
  for(const b of collisionCandidates?collisionCandidates(p.x,p.z):platforms){
    if(b.broken)continue;
    if(b.kind==='fountainStep'){
      if(p.vy>0||!b.contains(p.x,p.z))continue;
      const h=b.topAt(p.x,p.z);
      // Follow a cup already underfoot. In flight the feet must cross
      // its surface from above, even while travelling across a slope.
      const following=!wasAirborne&&b.contains(startX,startZ)&&Math.abs(oldY-b.topAt(startX,startZ))<.001;
      if(!following&&(oldY<h-.0001||p.y>h))continue;
      p.y=h;groundImpact(wasAirborne);return;
    }
    // Every remaining landing and ceiling branch ultimately requires the
    // same exact footprint. Do that first so a distant slope, curved stair
    // or bowl never runs its height solver for this player step.
    // A plain top that cannot meet the boot has no landing or slope-follow
    // branch. Preserve every possible upward head hit and authored special.
    if(!b.topAt&&b.kind!=='bowlGuard'&&!(p.vy>0&&((!b.oneWay&&(b.arrival||b.riverPart)&&b.base>0)||(b.flight||b.bottomAt)))&&
      (!(p.y<=b.h)||!(oldY>=(wasAirborne&&b.previousH!==undefined?b.previousH:b.h)-.001||radiusWalkUp(b)&&!wasAirborne)))continue;
    if(!inBounds(b,p.x,p.z))continue;
    // Low canopies must stop upward motion without snapping onto the roof.
    if(!b.oneWay&&(b.arrival||b.riverPart)&&b.base>0&&p.vy>0&&oldY+1.12<=b.base&&p.y+1.12>b.base){
      p.y=b.base-1.12;p.vy=0;return;
    }
    // Thin flights and fitted rails stop a rising head at the local underside.
    if((b.flight||b.bottomAt)&&p.vy>0){
      const under=undersideAt(b,p.x,p.z);
      if(oldY+1<=under+.001&&p.y+1>under){p.y=under-1;p.vy=0;return}
    }
    const top=b.topAt?b.topAt(p.x,p.z):b.h;
    // The roller lip admits a boot within the same .05 slope tolerance
    // as barrier(). Catch it as the grate rises under a descending jump.
    const timberStep=b.timberStair||b.deckAt&&!wasAirborne&&(b.deckAt(startX,startZ)!=null||b.deckAt(p.x,p.z)!=null||b.atSill?.(p.x,p.z));
    const followSlope=b.kind==='bowlGuard'? !wasAirborne&&Math.abs(oldY-b.topAt(startX,startZ))<.05 : b.topAt&&(!wasAirborne||b.kind==='rollerCover'&&p.vy<=0)&&Math.abs(oldY-top)<(timberStep ? .255 : b.flight ? .14 : .05);
    // A rising raft can meet a descending boot between simulation ticks.
    const oldTop=wasAirborne&&b.previousH!==undefined?b.previousH:top;
    // v0.373: catch every descending body that barrier() admitted beside a slope, so it can't sink through.
    const admitted=b.topAt&&!b.oneWay&&p.vy<=0&&oldY>=top-surfaceSlack(b,wasAirborne,p.x,p.z);
    // A roof lookup outside the mesh returns -Infinity. Never let that
    // count as a crossing; an entering jump must start above the new edge.
    const bowlBefore=b.kind==='bowlGuard'?b.topAt(startX,startZ):0;
    const lands=b.kind==='bowlGuard'
      ? p.vy<=0&&oldY>=(Number.isFinite(bowlBefore)?bowlBefore:top)-.001&&p.y<=top
      : (admitted||oldY>=oldTop-.001||radiusWalkUp(b)&&!wasAirborne)&&p.y<=top;
    if(followSlope||lands){
      if(b===demo?.works?.hatch&&flight==='dive'&&demo.works.crack()){
        strike(1);sound('slam');puff();continue;
      }
      if(b.fragile&&flight==='dive'){
        strike(corkscrew?1.45:1);sound('slam');fracture(p.x,p.z);puff();continue;
      }
      p.y=top;
      if(b.chute&&flight==='dive'&&wasAirborne&&enterChute(b))return;
      if(b.kind==='cablePillar'){
        // Slide off the rounded service post without a landing or a fresh jump.
        const dx=p.x-b.x,dz=p.z-b.z,r=Math.hypot(dx,dz);
        const nx=r>.001?dx/r:Math.sin(p.face),nz=r>.001?dz/r:Math.cos(p.face);
        const out=Math.max(0,3.5-p.vx*nx-p.vz*nz);
        p.vx+=out*nx;p.vz+=out*nz;p.vy=0;
        return;
      }
      if(flight==='dive'&&wasAirborne&&b.strikePlate)b.strikePlate();
      if(flight==='dive'&&b.pound){b.pound();raftSplash(b)}
      groundImpact(wasAirborne,b,inputX);
      break;
    }
  }
  const water=basin();
  if(water&&demo?.land)floatY=water.surface-.58;
  // A descending boot can meet a floating tube before it reaches the
  // still-water swim datum. Keep the usual water entry and fitted rider.
  if(wasAirborne&&airborne&&water&&flight!=='dive'&&flight!=='hurt'&&
     demo?.spares&&(water===demo.wave||water===demo.canopy.river||water===demo.runout)&&
     demo.spares.catchLanding(p,waterClock,dt,oldY,(water.floorAt?.(p.x,p.z)??water.h)<floatY)){
    if(demo.spares.rider.seat){enterWater();p.vy=0;return}
  }
  if(water&&inBounds(water,p.x,p.z,0)&&p.y<=floatY&&p.vy<=0){
    enterWater();
  }
}
function blocksCamera(node,eye){
  let enter=0,exit=1;
  const target={x:player.x,y:player.y+.65,z:player.z};
  for(const axis of ['x','y','z']){
    const delta=eye[axis]-target[axis];
    const low=node.min[axis]-target[axis],high=node.max[axis]-target[axis];
    if(Math.abs(delta)<.00001){
      if(low>0||high<0)return false;
      continue;
    }
    enter=Math.max(enter,Math.min(low/delta,high/delta));
    exit=Math.min(exit,Math.max(low/delta,high/delta));
    if(exit<=enter)return false;
  }
  return true;
}
const surfaces=[...platforms,wall];
function approachingWall(){
  if(grip||vault||flight==='submerged')return null;
  const p=player;
  for(const b of surfaces){
    if(b.noClimb||b.broken||p.y>=b.h-.01||p.y+1<b.h-(b.thickness||1.6))continue;
    const x=p.x-b.x,z=p.z-b.z;
    const dx=Math.abs(x)-b.w/2,dz=Math.abs(z)-b.d/2;
    const catchable=airborne&&flight!=='dive'&&p.vy<=3&&b.h-p.y>1.12&&(b.wallGripGroup??b)!==lastWall;
    if(dz<=.16&&dx>=.15&&dx<.91&&(b.wallGripNX===undefined||Math.sign(x)===b.wallGripNX))return {b,nx:Math.sign(x),nz:0,catchable:catchable&&p.vx*x<=0};
    if(dx<=.16&&dz>=.15&&dz<.91&&b.wallGripNX===undefined)return {b,nx:0,nz:Math.sign(z),catchable:catchable&&p.vz*z<=0};
  }
  return null;
}
// Presentation input only. A current or wave can drift a resting swimmer.
function swimmerRest(raft){
  if(flight!=='float'||airborne||raft||!health||attack||mouseSpin||dazed||hero||hitPulse||waterBurst||dashTime||
     slide||skim||bodySurf.age||grinding||onLadder||grip||vault||plunge||jumpBuffer>0||
     bowlLab?.ride||demo?.carrying||demo?.transfer||demo?.sliding||demo?.launch||demo?.transit||
     demo?.wing?.ride||demo?.onRail||demo?.ride||demo?.washing||demo?.zapping||demo?.opening?.playing||
     demo?.canopy?.intro||demo?.works?.pipe||demo?.works?.shot||demo?.works?.breach?.lock||
     demo?.works?.chase?.holding||demo?.works?.chase?.arena?.state==='freeze'||chaseStation?.state==='freeze')return '';
  const water=basin(),p=player;
  if(!water||!inBounds(water,p.x,p.z,0))return '';
  // Practice water has no walk-out shelf; campaign pools have an authored floor.
  const floor=water.floorAt?.(p.x,p.z)??water.h;
  if(demo?.land&&(!Number.isFinite(floor)||water.surface-floor<1.15))return '';
  if(keys.has('Space')||ctrlHeld())return '';
  return horizontal()||vertical()?'moving':'idle';
}
// Cosmetic eligibility only; this never changes locomotion, combat or saved equipment.
function rareIdleAllowed(raft,kind){
  if(pulse.source||pulse.shot||popStar.active)return false;
  const d=demo,p=player,w=d?.works;
  if(paused||document.hidden||labOn||scout||fitting||fitAmount||!health||keys.size||mouseSpin||horizontal()||vertical()||
    raft||flight!=='ordinary'||airborne||attack||crouching()||dazed||hero||hitPulse||waterBurst||dashTime||
    slide||skim||bodySurf.age||grinding||onLadder||chute||grip||vault||plunge||jumpBuffer>0||
    bowlLab?.ride||d?.carrying||d?.transfer||d?.buttonPress||d?.sliding||d?.launch||d?.transit||d?.wing?.ride||
    d?.onRail||d?.ride||d?.hop||d?.washing||d?.zapping||d?.opening?.playing||d?.palmEntryGate?.beat||d?.canopy?.intro||
    w?.pipe||w?.shot||w?.breach?.lock||w?.chase?.holding||w?.chase?.arena?.state==='freeze'||
    chaseStation?.active&&['countdown','chasing','slam','freeze','closing'].includes(chaseStation.state))
    return false;
  if(Math.hypot(p.vx,p.vz)>.20)return false;
  const wet=(x,z)=>{
    const water=d?.land?d.waterAt?.({x,y:p.y,z}):p.z< -100?lagoon:pool;
    const level=water?.surface??water?.h;
    return !!water&&level!=null&&inBounds(water,x,z,0)&&level>=p.y-.10;
  };
  if(wet(p.x,p.z))return false;
  const near=(e,r)=>Math.abs(e.y-p.y)<3.2&&(e.x-p.x)**2+(e.z-p.z)**2<r*r;
  if(enemies.some(e=>!e.dead&&!e.cleared&&!e.entering&&near(e,e.hunting?10:6.5)))return false;
  if([bossStation,...(d?.canopy?.outlets||[]).map(o=>o.station)].some(st=>st?.active&&st.boss.state!=='dead'&&near(st.boss,11)))return false;
  if(w?.chase?.arena?.active&&!w.cleared&&p.y>=17&&p.x>d.origin+68&&
    p.z>w.site.dz-24&&p.z<w.site.dz+35)return false;
  if(kind==='swimmer'){
    // A false start never plays at a real pool, ledge, drop-off or steep step.
    for(const [dx,dz] of [[1.15,0],[-1.15,0],[0,1.15],[0,-1.15]]){
      const x=p.x+dx,z=p.z+dz;
      if(wet(x,z)||!localProbeFootprints(x,z).some(b=>!b.broken&&(b.topAt||Math.abs(b.h-p.y)<.24)&&inBounds(b,x,z,0)&&Math.abs((b.topAt?b.topAt(x,z):b.h)-p.y)<.24))return false;
    }
  }
  return true;
}
function drawObjectiveCompass(benchPose){
  const ui=globalThis.joelObjectiveCompass;
  if(!ui)return;
  const d=demo,works=d?.works,arena=works?.chase?.arena;
  const hidden=paused||finale?.active||d?.summitAscent?.cinematic?.active||scout||fitting||fitAmount||!health||labOn||bowlLab?.active||
    replayPreview||outfitBenchRunner||benchPose||((perfSearch.has('bench')||perfSearch.get('analytics')==='true')&&perfSearch.get('trace')!=='1')||
    d?.tutorial?.arenaControl.active&&player.z>131||d?.opening?.playing||d?.opening?.weight||d?.opening?.assembled||d?.canopy?.intro||
    d?.palmEntryGate?.beat||d?.shop?.reveal!=null||speaker||d?.transit||d?.wheelShot||d?.basinShot||works?.shot||works?.pipe||
    works?.chase?.holding||works?.breach?.lock||arena?.state==='freeze'||chaseStation?.state==='freeze'||d?.sliding;
  if(hidden||!d?.active||d.club?.inside||d.mine?.run||d.mine?.station){ui.clear();return}
  ui.draw(true,view.compassHeading(),compassInZone?null:compassGoal?.anchor,player.x,player.y,player.z,airborne,resetId,compassInZone);
}
const gripPrompt=document.getElementById('crawler-escape'),gripGlyph=gripPrompt.querySelector('.prompt-glyph'),gripBar=gripPrompt.querySelector('i');
let gripMode='';
function showGrip(){
  const g=crawlerLock()&&demo.works.chase.grab,active=g?.stage==='hold';
  gripPrompt.hidden=!active||paused;
  if(!gripPrompt.hidden){const mode=actionGlyph('spin');if(mode!==gripMode)gripGlyph.innerHTML=gripMode=mode}
  if(!gripPrompt.hidden)gripBar.style.transform='scaleX('+Math.max(0,1-g.age/1.66)+')';
}
// The pause still is drawn *before* showModal(). Keep both representations
// out of that capture, including when a film or a shop is already open.
function showHealth(){
  return !(demo?.mine?.run?.crash||paused||globalThis.joelTitle?.active||admission||fitting||upgradeMenu.open||
    finale?.active||demo===greybox&&summitAscent?.cinematic?.active||
    demo?.opening?.playing||demo?.canopy?.intro||outfitBenchRunner||
    openingReplay&&(!replayStarted||replayLeaving)||
    document.body.classList.contains('joel-down')||document.body.classList.contains('scout-clean'));
}
let healthShown=true;
function render(elapsed,benchPose){
  if(admission){
    const glyph=promptDevice()==='touch'?'':actionGlyph('jump');
    if(glyph!==admission.glyph){
      admission.glyph=glyph;admissionSkip.innerHTML=glyph+' Skip';
    }
  }
  document.body.classList.toggle("warden-cinematic",!!(demo===greybox&&summitAscent?.cinematic?.active));
  const showMeter=showHealth();
  if(coinChange?.scope==='tutorial'&&(player.z<=93||demo?.opening?.playing))coinChange=null;
  if(healthShown!==showMeter){
    healthShown=showMeter;
    healthMeter.style.visibility=showMeter?'':'hidden';
  }
  showGrip();
  // Scripted carry has zero world velocity. Keep the ordinary idle timer
  // out of it, and reuse the articulated counter hold only in the pose.
  const carry=crawlerLock()?demo.works.chase:null;
  const claw=carry?.grab;
  // A thrown Joelbot reuses the counter-throw's fall, deck hit and get-up.
  const tossed=claw&&(claw.stage==='cast'?'air':claw.stage==='impact'?'down':null);
  const raised=claw&&!tossed&&claw.stage!=='floor'&&claw.stage!=='reach';
  const brace=raised?{phase:'hold',age:claw.stage==='hoist'?claw.age:.6}:tossed?{phase:tossed,age:claw.age}:null;
  const offDeck=raised||tossed==='air'||(carry?.state==='breakout'||carry?.state==='return')&&!carry.landed;
  if(speaker&&!inConversation())closeChat();
  const costumeInterrupted=lastCostumeUse!==costumeUse;lastCostumeUse=costumeUse;
  const spare=demo?.spares?.rider;
  const raft=spare||(demo?.palm?.raft?.mounted?demo.palm.raft:null);
  if(spare)raft.lift=raft.seat*(demo.spares.position(raft,waterClock).y-player.y+.30);
  else if(raft){
    const localY=!demo.sliding&&raft.seat>0?demo.palm.waveHull(player,waterClock):null;
    raft.lift=raft.seat*(localY!==null?localY+.30-player.y:
      .22+(demo.sliding?0:Math.max(0,demo.runout.surface-player.y-.08)));
  }
  // Display only: wake on current controls rather than wait for the doze pose to fade.
  const raftResting=!!raft&&flight==='float'&&!airborne&&!attack&&!mouseSpin&&!dazed&&!plunge&&
    !horizontal()&&!vertical()&&!keys.has('KeyF')&&!keys.has('Space')&&!ctrlHeld();
  const clawView=!paused&&!document.hidden&&!fitting&&!scout&&!labOn&&!benchPose&&health?throwCounter:null;
  syncClawCue(clawView?.phase==='hold'&&clawView.age>=CLAW_READY&&clawView.escapeAt==null);
  storeBlend=demo?.greybox&&!scout&&!fitting&&health?Math.min(1,Math.max(0,storeBlend+Math.min(elapsed,.06)*(speaker==='counter'?2.45:-3.4))):0;
  // The small play-tower deck sits immediately behind the rider. A short
  // switched three-quarter view keeps the descending pose clear of it;
  // preserve the player's chosen orbit and ease back at the exit.
  chuteCameraMix+=(+(!!chute)-chuteCameraMix)*(1-Math.exp(-Math.min(elapsed,.1)*22));
  if(!chute&&chuteCameraMix<.002)chuteCameraMix=0;
  const chuteYaw=angle+Math.atan2(Math.sin(chuteCameraYaw-angle),Math.cos(chuteCameraYaw-angle))*chuteCameraMix;
  const chutePitch=pitch+(.48-pitch)*chuteCameraMix,chuteDistance=cameraDistance+(4.35-cameraDistance)*chuteCameraMix;
  view.draw({snacks,bins:demo?.active&&demo.greybox?demo.bins:null,storeBlend,storeHeading,pulse,clawView,raftResting,breaker:bodySurf.age,beachBlend:bodySurf.age?smooth((player.y-floatY-bodySurf.lift)/.58):0,running,combinedBoost,outfit,equippedHead:equipped.head,equippedOutfit:equipped,rareAllowed:kind=>!snacks.held&&!costumeInterrupted&&rareIdleAllowed(raft,kind),fitAmount,souvenirFit,raft,canyonCut:finale?.picture,finale:finale?.active?finale.view:null,
    palmBody:!!demo?.sliding?.body||!!chute,chutePitch:chute?chute.pitch:null,
    worksStartle:demo?.works?.surge&&!airborne&&flight==='ordinary'&&!demo.transfer?1.45-demo.works.fault:0,
    sluiceLadder:!!onLadder&&onLadder===demo?.summitLayout?.channel?.ladder,
    ladderY:onLadder?.lip?onLadder.travel:null,pipeAge:demo?.works?.pipe?.age||0,rideLean:demo?.wing?.lean||demo?.lean||0,rideHop:demo?.hop||0,
    transfer:demo?.transfer,buttonPress:demo?.buttonPress||demo?.works?.chase?.arena?.rail.press,carrying:demo?.carrying,flume:bowlLab?.ride?bowlLab.ride.course.ride:demo?.sliding?.orange?demo.orange.current().ride:demo?.sliding?(demo.sliding.course??demo.slide).ride:demo?.transit?.spill ? .5 : demo?.wing?.ride||(demo?.onRail||demo?.hop?0:demo?.ride),bankAngle:demo?.sliding?.orange?demo.orange.current().path(demo.orange.current().ride).bank:demo?.sliding?(demo.sliding.course??demo.slide).path((demo.sliding.course??demo.slide).ride).bank:demo?.wing?.ride?demo.wing.path(demo.wing.ride).bank:demo?.ride?demo.path(demo.ride).bank:0,soaring:demo?.launch,
    admission,tutorialBindings:demo?.tutorial&&player.z>93?tutorialBindings():null,
    free:scout,hideSlides,approach:approachingWall(),elapsed:finale?.active?Math.max(1e-4,elapsed*finale.scale):elapsed, resetId, time:waterClock, cx,cy,cz,angle:chuteYaw,pitch:chutePitch,cameraDistance:chuteDistance,cameraFraming,
    wardenManual:!!(manualLook||lookPointer!==null||wardenLookHold||wardenLook!==null&&Math.abs(targetAngle-wardenLook)>1e-6),
    waterJet:waterBurst?waterBurst/.24:plunge?.burst?plunge.burst/.115:0,
    wake:skim>0&&demo?.greybox?demo.runout:null,
    flight,floatRest:swimmerRest(raft),swimPropelling:!!((horizontal()||vertical())&&health&&!scout&&
      !attack&&!mouseSpin&&!dazed&&!waterBurst&&!plunge&&!onLadder&&!bodySurf.age&&!demo?.sliding&&!demo?.transfer&&
      !demo?.opening?.playing&&!demo?.canopy?.intro),
    knockRoll:knock?.roll||0,pitFall:!!(demo?.greybox&&demo.works.perimeter.fall),
    moveAge,grip,vault,airborne:airborne||offDeck||!!(demo?.active&&demo.works?.chase?.arena?.rail.air),plunge,impact,protection,landingForce,landingAge,
    crouch:crouching(),combo,mega,chargedLaunch,canDash,canDouble,sprintKick,sprinting,gait,brakeTime,flipTime,dashTime,dashDuration,
    tumbleAge:tumble&&dazed?tumbleDuration-dazed:0,
    tumbleSpeed:tumble&&dazed?tumbleSpeed:0,
    tumble:tumble&&dazed?smooth((tumbleDuration-dazed)/.37)*smooth(dazed/.28):0,
    coinChange,hideCoins:!!(speaker||fitAmount||benchPose||demo?.works?.chase?.holding),
    health,maxHealth,showMeter,regen:!!(demo?.greybox&&demo.shop.regen),rechargeFlash,hitPulse,dazed,hero,corkscrew,extraTurns,attack,spinDuration,overheated:overheated&&!airborne,npcLean:demo?.crowd?.contact?.lean||0,
    coolantLook:demo?.active&&demo.works?.chase?.arena?.rail.look||0,
    worksSeat:carry?.landed&&carry.state==='breakout'?smooth((carry.t-carry.landed)/.18)*(1-smooth((carry.t-1.64)/.49)):0,
    throwCounter:brace||throwCounter,slamLimp:claw?.stage==='floor'?claw.age:null,
    slide:bowlLab?.ride?1:demo?.sliding?.orange?Math.max(.01,slide):slide,skim,grinding:grinding||demo?.onRail,railHit,diveTime,hangDuration,death:deathRun,...shotPose(),...benchPose
  });
  syncUsePrompt();drawObjectiveCompass(benchPose);
}
const meter=document.querySelector('output'), samples=[];
const perfSearch=new URLSearchParams(location.search);
meter.hidden=!(perfSearch.has('perf')||perfSearch.get('analytics')==='true');
let previous=0,accumulator=0;
// Frame-rate readout beside Pause: cadence of presented frames from the rAF time stamps of this
// one loop (every callback renders once). Averaged over windows of at least 500 ms, then eased.
// Paused, hidden and stalled gaps are discarded so resuming never shows a stale spike.
const fpsEl=document.querySelector('#fps');
let fpsLast=0,fpsFrames=0,fpsSpan=0,fpsShown=0;
function fpsReset(){fpsLast=fpsFrames=fpsSpan=fpsShown=0;if(fpsEl&&!fpsEl.hidden&&fpsEl.textContent!=='-- fps')fpsEl.textContent='-- fps'}
function fpsTick(now){
  if(fpsLast){const dt=now-fpsLast;if(dt>0&&dt<1000){fpsFrames++;fpsSpan+=dt}else fpsFrames=fpsSpan=0}
  fpsLast=now;
  if(fpsSpan>=500){
    const rate=fpsFrames*1000/fpsSpan;fpsShown=fpsShown?fpsShown*.5+rate*.5:rate;
    fpsFrames=fpsSpan=0;if(fpsEl)fpsEl.textContent=Math.round(fpsShown)+' fps';
  }
}
// Read the same encounter and ride state as the controller. No music
// trigger volumes, saved flags or extra timers on the simulation clock.
// Hold park routing while the car blends the two music streams.
let clubMuted=false;
function clubScope(on){
  if(clubMuted===on)return;
  clubMuted=on;globalThis.joelAudio?.clubScope?.(on);
}
function updateScore(elapsed){
  // Warm only as Joelbot approaches the secret lift; no global startup fetches.
  if(demo?.club&&!demo.club.inside&&demo.shop?.arcade?.lift>0&&Math.abs(demo.club.U(player))<9&&demo.club.V(player)<4&&demo.club.V(player)>demo.club.shaft.near-3)globalThis.joelClubScore?.prewarm?.(demo.club.clear,demo.club.deck);
  if(demo?.club?.inside){demo.club.suspend(!!(document.hidden||paused||deathRun||scout));demo.club.sync();return}
  if(labOn){audioLab?.update(player,elapsed);return}
  const audio=globalThis.joelAudio;
  if(!audio?.score)return;
  const play=health&&!admission&&!demo?.opening?.playing&&!scout;
  const west=demo?.greybox?(play?demo.canyon.musicAt(player):demo.canyon.inside):!!(demo?.land&&player.z<demo.fence);
  const riding=demo?.sliding||demo?.ride||demo?.wing?.ride||bowlLab?.ride;
  let scene='park',phase=0;
  if(!play)scene='quiet';
  else if(!west){
    if(chaseStation?.active&&(['countdown','chasing','closing','slam'].includes(chaseStation.state))){
      scene='chase';
      phase=chaseStation.state==='countdown'?0:chaseStation.gap(player)<10?2:1;
    }else if(riding)scene='ride';
    else if(flight==='skim')scene='splash';
    else{
      let st=bossStation?.active?bossStation:null;
      if(demo?.greybox){
        if(demo.works.online)for(const o of demo.canopy.outlets||[]){
          const b=o.station;
          if(!b.active||b.boss.state==='dead')continue;
          // Keep a committed throw audible through a dodge above the bank.
          if(b.onPad(player)||(b.boss.state!=='idle'&&
              Math.hypot(player.x-b.boss.x,player.z-b.boss.z)<14)){st=b;break}
        }
        const x=player.x-demo.origin,{dx,dz}=demo.works.site;
        if(x>=dx+51&&x<=dx+145&&player.z>=dz-22&&player.z<=dz+30&&player.y<31)scene='works';
        else if(x< -50||demo.runout.contains(player.x,player.z))scene='palm';
      }
      if(st&&st.boss.state!=='dead'){scene='canopy';phase=st.boss.hits}
    }
  }
  if(openingBattleOwned&&!demo?.evac?.pending)openingBattleOwned=false;
  const handoff=!!(play&&openingBattleOwned&&scene==='park'&&demo.evac.startersPending);
  if(handoff)scene='opening-fight';
  const danger=play&&(demo?.bruiser?.cleanup||demo?.bruiser?.fighting||enemies.some(e=>!e.dead&&!e.cleared&&!e.entering&&
    (!e.starter||waterClock>=e.wakeAt)&&(e.hunting||Math.hypot(e.x-player.x,e.y-player.y,e.z-player.z)<5.2)));
  const pace=riding?14:Math.hypot(player.vx,player.vz,player.vy*.46)+(waterBurst||plunge?.burst?7:0);
  audio.sprintExhaust?.(play&&!paused&&!fitting&&!riding&&!airborne&&flight==='ordinary'&&
    (touchSprint||gamepad.sprint||keys.has('ShiftLeft')||keys.has('ShiftRight'))&&(horizontal()||vertical())?sprintSoundDrive:0);
  if(demo?.greybox&&demo.sliding?.orange&&finale&&!demo.completion.done)audio.warmFinale?.();
  if(summitAscent)audio.wardenScope?.(demo===greybox?summitAscent:null,player,!!play&&(!riding||!!summitAscent.d?.summitLayout?.wide&&!!demo?.sliding?.escape));
  audio.soundtrack?.(demo,player,{play:!!play,west,danger:!!danger,riding:!!riding,bossStation,chaseStation},elapsed);
  audio.score(pace,danger,elapsed,west,scene,phase);
  audio.location?.(demo,player,flight,chaseStation?.active?chaseStation.state:'',attack>0&&!corkscrew&&health,play,waterClock,handoff);
  audio.throwers?.(bossStation,demo?.active&&demo.greybox&&demo.works.online?demo.canopy.outlets:null,player,play&&!!health);
}
// West Battery Pond and its approach, ending before the Ridge turn.
// Use only spare time on an existing play or open-pause frame.
const ridgePlay=!isolatedGame&&!playMode&&!perfSearch.has('bench')&&!perfSearch.has('analytics');
let ridgeSlice,ridgeLast=0,ridgeNext=0;
function prepareRidge(raf){
  if(!ridgePlay||ridgeSlice===null||!demo?.greybox||!demo.active||
     document.hidden||deathRun||scout||speaker||fitting||!health||demo.transit||demo.sliding)return;
  const x=player.x-demo.origin;
  if(x< -125||x>= -95||player.z< -115||player.z> -55||player.y<18||player.y>30)return;
  const gap=raf-ridgeLast;
  ridgeLast=raf;
  if(gap<=0||gap>20||raf<ridgeNext||performance.now()-raf>10)return;
  ridgeNext=raf+32;
  try{
    if(ridgeSlice===undefined)ridgeSlice=view.ridgeWarmup();
    if(!ridgeSlice?.())ridgeSlice=null;
  }catch(error){ridgeSlice=null;console.warn('Optional Ridge shader warmup',error)}
}
function frame(now){
  if(outfitBenchRunner||globalThis.joelTitle?.active)return;
  if(!playHub&&!replayPreview&&!replayLeaving)pollGamepads(Math.min(.05,Math.max(0,(now-(gamepad.last||now))/1000)));gamepad.last=now;
  if(paused){if(pauseMenu.open)prepareRidge(now);fpsReset();frameRequest=requestAnimationFrame(frame);return}
  if(document.hidden&&(admission||demo?.club?.inside||demo?.mine?.run)){previous=accumulator=0;frameRequest=requestAnimationFrame(frame);return}
  mineAudioFrame();
  if(!fpsEl.hidden)fpsTick(now);
  jumpTrace?.frame(previous?now-previous:null);
  const elapsed=previous?(now-previous)/1000:0;previous=now;
  // The screen keeps real time. The park and the flight slow with it, down to a complete stop.
  const pictureWasActive=!!finale?.picture;
  tickFinale(elapsed);
  accumulator+=Math.min(elapsed,.08)*(finale?.scale??1);
  fitAmount=Math.max(0,Math.min(1,fitAmount+Math.min(elapsed,.06)*(fitting?2.1:-3.6)));
  if(deathRun){deathTick(Math.min(elapsed,.05));accumulator=0}
  else if(speaker==='counter')accumulator=0;
  else if(fitting){waterClock+=Math.min(elapsed,.05);accumulator=0}
  else if(scout){scoutStep(Math.min(elapsed,.05));accumulator=0}
  else while(accumulator>=1/120&&!paused){
    step(1/120);jumpTrace?.check('step reset');accumulator-=1/120;
    if(finale?.picture&&!finale.scale){accumulator=0;break}
  }
  jumpTrace?.endFrame();
  if(paused){frameRequest=requestAnimationFrame(frame);return}
  const mineRun=demo?.mine?.run;
  if(mineRun)globalThis.joelAudio?.minecartSync?.(mineRun);
  abilityWheel.update();
  if(popReward)tickPopReward(pictureWasActive?0:elapsed);
  if(!health){if(!deathRun&&!knock&&!scout&&!fitting)beginDeath()}
  else if(!demo?.mine?.run&&!airborne&&flight==='ordinary'&&!knock)safeSpot={x:player.x,y:player.y,z:player.z,reset:resetId};
  if(demo?.greybox&&demo.active&&!fitting&&!scout&&!speaker&&!deathRun)demo.bruiser.advanceRoutes();
  globalThis.joelAudio?.grind(!document.hidden&&demo?.onRail?14:health&&grinding&&!document.hidden?Math.abs(player.vz):0);
  if(!finale?.picture)updateScore(elapsed);
  render(elapsed);
  prepareRidge(now);
  if(!meter.hidden&&elapsed){
    samples.push(elapsed*1000);if(samples.length>240)samples.shift();
    if(now-clock>500){const sorted=[...samples].sort((a,b)=>a-b);meter.textContent='p95 frame '+sorted[Math.floor(sorted.length*.95)].toFixed(1)+' ms';clock=now}
  }
  frameRequest=requestAnimationFrame(frame);
}
addEventListener('focus',()=>{gamepad.away=false});
onblur=()=>{slideHold=apronTurn=null;
  jumpTrace?.note('blur');
  gamepad.away=true;padLostFocus();clearTouches();mouseSpin=false;physicalKeys.clear();keys.clear();scoutKeys.clear();jumpBuffer=0;endLook();padMove.x=padMove.z=0;
  jumpTrace?.check('blur');
};
document.addEventListener('visibilitychange',()=>{jumpTrace?.note(document.hidden?'hidden':'visible');demo?.club?.suspend(!!(document.hidden||paused||deathRun||scout));if(document.hidden){slideHold=null;clearTouches();padLostFocus();syncClawCue(false)}previous=0;accumulator=0;samples.length=0;fpsReset();globalThis.joelAudio?.grind(0)});
if(canyonMode){
  greybox.parkSave.skip('plaza',false);
  greybox.parkSave.load(JSON.stringify({stop:'canyon',pumps:2,splashComplete:true,canyonVisited:true,openingComplete:true}));
}else if(playHub){
  // Enter testing BEFORE loading the post-opening checkpoint. Never load or resume a personal run.
  greybox.parkSave.skip('plaza',false);
  greybox.parkSave.load(JSON.stringify({stop:'hub',pumps:0,openingComplete:true,plazaDefeats:0,plazaGroups:0,plazaRoster:3}));
}else if(outfitBenchRunner)greybox.parkSave.skip('plaza',false);
else if(openingReplay)greybox.parkSave.skip('opening-replay');
else {lands?.parkSave.load();greybox?.parkSave.load()}
const saveRealRun=()=>{if(demo?.mine?.run?.crash||globalThis.joelTitle?.active||globalThis.joelTitle?.settling)return;if(!isolatedGame&&!replayPreview&&demo?.land)demo.parkSave.save({existingOnly:!!demo.greybox})};
addEventListener('pagehide',saveRealRun);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveRealRun()});
const params=new URLSearchParams(location.search);
// Splash Heights (Greybox) is the default. An explicit choice wins: ?map=park, greybox or
// playground, or the older ?demo and ?practice. Each map keeps its own save.
const maps={park:'park',greybox:'greybox','audio-lab':'audio-lab',playground:['basic-art','bounce-art'].includes(params.get('patrolPreview'))?'arena':false};
reset(isolatedGame?'greybox':params.has('demo')?'demo':params.has('practice')?false:Object.hasOwn(maps,params.get('map')??'')?maps[params.get('map')]:'greybox');
if(devAccess&&orangePreview&&summitAscent&&demo===greybox){
  if(params.get('dev')==='1'&&params.get('wardenfinal')==='1')startWardenFinalBlow();
  else startTest('orange');
}
if(devAccess){
  const opt=document.createElement('option');opt.value='warden:final-blow';opt.textContent='Summit Warden · Final blow';
  (selector.querySelector('optgroup[label="Basin Plaza · Return"]')??selector).append(opt);
  const disco=document.createElement('optgroup');disco.label='Secret disco';selector.insertBefore(disco,selector.querySelector('optgroup[label="Audio"]'));
  for(const [id,name] of [['club','Secret disco · Entrance'],['dj','DJ fight'],['dj-final','DJ · Final blow']]){
    const item=document.createElement('option');item.value='skip:'+id;item.textContent=name;disco.append(item);
  }
  if(params.get('dev')==='1')mountSpecialTest();
  globalThis.joelDev?.mount();
  // Preserve the opt-in semantics of automatic test starts on old bookmarks.
  if(params.get('dev')==='1'&&demo===greybox){
    if(params.get('canyonintro')==='1')startTest('canyon-intro');
    else if(params.get('djfinal')==='1')startTest('dj-final');
    else if(params.get('dj')==='1')startTest('dj');
    else if(params.get('club')==='1')startTest('club');
  }
}
if(openingReplay&&playablePark&&params.get('dev')==='1')mountSpecialTest();
// Dev camera comparison shortcuts never write the normal save.
const cameraTest=params.get('camtest');
if(!isolatedGame&&params.get('camera')==='expanded'&&demo===greybox&&['staff','rafts','works','canopy'].includes(cameraTest))startTest(cameraTest);
if(playHub||canyonMode)paused=true;
else if(isolatedGame){paused=true;document.body.classList.add('opening-replay');if(outfitBenchRunner)document.body.classList.add('outfit-bench-runner')}
if(!playHub&&globalThis.joelTitle?.allowed){
  if(globalThis.joelTitle.active){paused=true;globalThis.joelAudio?.pause?.(true)}
  globalThis.joelTitle.bindSubmenus({
    open(page){
      gamepad.baseline=true;
      devTools.open=false;devTools.hidden=true;showPausePage(page,false);fitPause();
      if(!pauseMenu.open)pauseMenu.showModal();
      showPausePage(page,true);
    },
    poll(dt){if(paused&&pauseMenu.open)pollGamepads(dt)}
  });
}
// Embedded or occluded WebKit views can suspend animation frames. Yield to
// paint when possible, but never depend on a paint to build the scene.
function startupFrame(){
  return new Promise(resolve=>{
    const id=requestAnimationFrame(now=>{clearTimeout(timer);resolve(now)});
    const timer=setTimeout(()=>{cancelAnimationFrame(id);resolve(performance.now())},100);
  });
}
async function startGame(createView,sceneReady){
  globalThis.__loadingBenchMark?.('createView begin');
  view=createView({get demo(){return demo},get audioLab(){return labOn?audioLab:null},throwerStation,bossStation,chaseStation,bowlLab,ride,canvas,platforms,deckCandidates:(x,z)=>demo?.greybox&&demo.active?footprintCandidates(x,z,demo.entryHeadlandFit?.wall):platforms,cameraCandidates:footprintCameraBounds,pool,wall,player,enemies,sentryMaps:[lands,greybox].filter(m=>m?.sentries),pickups:[...pickups,...(lands?.tokens||[]),...(greybox?.tokens||[]),...repairKits],drops,ripples,dust,blocksCamera,smooth});
  if(finale&&view.canyonBoard)finale=view.canyonBoard(finale,canyonTitleArt,on=>{
    document.body.classList.toggle('canyon-picture',on);
    if(!canyonMode){
      const audio=globalThis.joelAudio;
      if(on)audio?.hush?.(true);
      audio?.canyonShow?.(on);
      if(!on)audio?.hush?.(false);
    }
  });
  canvas.addEventListener('pointerdown',e=>{
    if(!paused&&finale?.picture&&e.pointerType==='touch')finale.confirm();
  });
  resize();
  addEventListener('resize',resize);
  globalThis.__loadingBenchMark?.('createView end');
  sceneReady();
  await startupFrame();
  globalThis.__loadingBenchMark?.('world build begin');
  if(demo?.greybox)await view.prepareWorld?.();
  globalThis.__loadingBenchMark?.('world build end');
  if(view.warmPool&&!demo?.active){
    // Run the complete pool render path while the loading card covers the
    // canvas. This includes the splash instances and transmission pass.
    const area=checkpoint;
    reset(true);player.z=cz=-29;player.y=floatY;flight='float';
    splash(.5);render(0);
    reset(area);
  }
  const earlyHubContinue=globalThis.joelTitle?.requestedChoice==='continue'&&globalThis.joelTitle?.savedStop==='hub'&&demo?.greybox;
  if(demo?.land&&!earlyHubContinue){
    globalThis.__loadingBenchMark?.('hub warmup begin');
    // Basin Plaza is first seen after the entry path. Render it once under the
    // loading card so its shaders link now, not as a long frame on first arrival.
    const keep={x:player.x,y:player.y,z:player.z,cx,cy,cz,angle};
    if(demo.greybox){
      player.x=cx=demo.origin;player.y=8;cy=8.85;player.z=cz=20;angle=0;
    }else{player.x=cx=-80;player.y=0;cy=.85;player.z=cz=60;angle=0;}
    if(demo.greybox&&globalThis.joelTitle?.active){
      try{
        if(view.captureStartupPose?.(()=>render(0))){
          await startupFrame();
          await view.compileStartupPose?.();
        }
      }catch(error){console.warn('Optional first-view shader warmup',error)}
    }
    render(0);
    Object.assign(player,{x:keep.x,y:keep.y,z:keep.z});cx=keep.cx;cy=keep.cy;cz=keep.cz;angle=keep.angle;
    globalThis.__loadingBenchMark?.('hub warmup end');
  }
  if(canyonMode){
    const pad=greybox.orange.pad;
    Object.assign(player,{x:pad.x,y:pad.h,z:pad.z,face:greybox.canyon.arrivalYaw,vx:0,vy:0,vz:0});
    greybox.canyon.locate(player);
    cx=player.x;cy=player.y+.85;cz=player.z;
    angle=targetAngle=player.face+Math.PI;pitch=targetPitch=.26;
    warmCanyonTitle();
    const draw=()=>render(0,{time:1,rareAllowed:()=>false});
    const api=finale.preview(draw,canvas,'frame');
    await canyonTitleArt.decode();
    const deadline=performance.now()+30000;
    while(globalThis.joelParkAssets?.pending&&performance.now()<deadline)await startupFrame();
    if(globalThis.joelParkAssets?.pending)throw Error('Canyon capture assets still pending');
    api.seek(0);
    if(!finale.actors.ready)throw Error('Missing Joelbot or Basic rig for capture');
    globalThis.canyonPicture=api;
    if(canyonMode==='play')api.play();
    return;
  }
  const now=await startupFrame();
  const title=globalThis.joelTitle;
  const bootTitle=!!title?.active;
  if(playHub||playMode==='manual'){
    if(bootTitle||!perfSearch.has('perf')||perfSearch.has('bench')||perfSearch.has('analytics'))
      throw Error('Open live tracing or hub replay separately from Pause → Dev Tools → Performance');
    await globalThis.joelDev.installRecorder(playHub);
    if(playHub)return;
  }
  if(title?.allowed){
    // The menu backdrop is this park through its own camera, once it is ready.
    title.bindStage?.(async()=>(await import('./title-scene.js?v=0.828.0-dev-hub1')).titleStage({view,clock:()=>waterClock,allowed:()=>!demo?.opening?.playing}));
    title.ready(async (choice,transition)=>{
      globalThis.__loadingBenchMark?.('checkpoint begin');
      const firstCheckpoint=!returningToTitle;
      if(returningToTitle){
        // Re-enter through the real saved checkpoint, with no stale combat or
        // test state; retain current options and the already-warmed renderer.
        if(greybox.parkSave.testing)greybox.parkSave.resumeSave();
        greybox.parkSave.load();greybox.active=false;
      }
      if(choice==='new'){greybox.clear();reset('greybox')}
      else if(returningToTitle)reset('greybox');
      returningToTitle=false;
      if(resumeIntro)globalThis.joelAudio?.warmCanyon?.();
      // Warm the exact checkpoint before gameplay. Keep the simulation, music and
      // controls stopped under the cover; render only, using zero elapsed time.
      paused=true;previous=accumulator=0;
      clearTouches();keys.clear();physicalKeys.clear();padStop();gamepad.baseline=true;
      const readyAt=performance.now(),minUntil=Math.max((transition?.clickedAt??readyAt)+1500,readyAt+900),maxUntil=Math.max(minUntil,readyAt+2200);
      // A return from Pause or defeat reuses the built park. Confirm the
      // checkpoint stayed settled across two covered draws before skipping
      // the startup floor. Drawing can itself request art (e.g. TutorialEntry).
      const assets=globalThis.joelParkAssets;
      let resumeDone=!firstCheckpoint&&choice==='continue'&&assets?.pending===0?assets.done:null;
      let lastDone=-1,quietAt=readyAt,warmCheckpoint=firstCheckpoint&&demo?.greybox;
      let warmTurn=warmCheckpoint&&choice==='continue'&&demo.parkSave.stop==='hub'&&!demo.parkSave.testing&&
        !demo.pumps&&demo.evac.mask===0&&demo.evac.groups===0 ? view.hubTurnWarmup?.() : null;
      for(;;){
        await startupFrame();
        if(warmCheckpoint){
          warmCheckpoint=false;
          try{if(view.captureStartupPose?.(()=>render(0)))await view.compileStartupPose?.()}
          catch(error){console.warn('Optional checkpoint shader warmup',error)}
        }
        if(choice==='new'&&lastDone===-1){
          render(0); // warm the actual corridor before covering it with the exterior
          beginAdmission();
        }
        render(0);
        const now=performance.now(),loads=globalThis.joelParkAssets,done=loads?.done??0;
        if(resumeDone!=null){
          if(loads?.pending!==0||loads.done!==resumeDone)resumeDone=null;
          else if(lastDone===done)break;
        }
        if(done!==lastDone){quietAt=now;lastDone=done}
        if(now>=maxUntil||now>=minUntil&&(!loads?.pending||now-quietAt>=350))break;
        // Only use an interval the covered checkpoint already needs. Never
        // hold the reveal for shaders or leave work scheduled in gameplay.
        const nextCheck=new Promise(resolve=>setTimeout(resolve,200));
        try{warmTurn?.()}catch(error){warmTurn=null;console.warn('Optional hub turn warmup',error)}
        await nextCheck;
      }
      globalThis.__loadingBenchMark?.('checkpoint ready');
      if(transition?.reveal&&!(await transition.reveal()))return;
      // clear() was under the title's save guard. Persist the ordinary
      // entry checkpoint now, never a cinematic pose or a new save field.
      if(admission)greybox.parkSave.save();
      globalThis.__loadingBenchMark?.('revealed');
      clearTouches();keys.clear();physicalKeys.clear();padStop();gamepad.baseline=true;
      paused=false;previous=accumulator=0;
      globalThis.joelAudio?.pause?.(false);audioLab?.pause(false);
      frame(performance.now());captureMouse();
    });
  }
  if(bootTitle){
    // Asset installers continue in the background. At most two idle draws
    // warm newly arrived first-view buffers and shaders, not simulation.
    for(const delay of [1700,4200])setTimeout(()=>{
      const warm=()=>{if(title.idle&&view){render(0);title.redraw?.()}};
      if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:800});else warm();
    },delay);
    return;
  }
  frame(now);
  if(outfitBenchRunner){
    const {installOutfitRunner}=await import('./perf-outfit.js?v=0.1520.0-dev&pause=1');
    startTest('plaza');globalThis.joelAudio?.pause?.(true);
    installOutfitRunner((choice,stride,time,reset)=>{
      const keep=player.vz;
      player.vz=stride?-5.7:0;
      try{render(1/60,{time,gait:stride?(time-12)*5.7:0,resetId:reset,outfit:choice,equippedHead:0,
        equippedOutfit:choice,rareAllowed:()=>false,running:stride,flight:'ordinary',airborne:false})}finally{player.vz=keep}
    });
    return;
  }
  if(!openingReplay){captureMouse();return}
  // Match the parent session's options, but subsequent input is child-only.
  try{
    const audio=globalThis.joelAudio,parentAudio=parent.joelAudio;
    if(audio&&parentAudio){
      for(const channel of ['music','sound'])audio.setVolume(channel,parentAudio.volumes[channel],false);
      if(parentAudio.muted)audio.toggleMute();
    }
    const distance=parent.document.querySelector('#distance');
    if(distance){distanceSlider.value=distance.value;distanceSlider.oninput()}
  }catch{}
  replayStart.hidden=false;replayStart.focus();
  replaySkip.onclick=()=>{if(demo?.opening?.playing)press('Space');canvas.focus({preventScroll:true})};
  replayStart.onclick=startOpeningPlaytest;
}
function startOpeningPlaytest(){
  if(replayLeaving||(!replayStarted&&replayStart.hidden))return;
  replayStarted=true;replayStart.hidden=true;replaySkip.hidden=false;
  globalThis.joelAudio?.openingWarm?.(true);
  document.body.classList.remove('replay-gameplay');document.body.classList.add('opening-playtest-intro');
  const lane=greybox.entryLane;
  Object.assign(player,{x:lane.x,y:lane.h,z:68.99,vx:0,vy:0,vz:-2.02,face:Math.PI});
  angle=targetAngle=0;pitch=targetPitch=.13;cx=player.x;cy=player.y+.85;cz=player.z;
  greybox.opening={armed:true,age:0,weight:0};
  beginWalkIn(player.x,69.01,true);
  if(paused)resumeGame(false);
  previous=accumulator=0;
  canvas.tabIndex=-1;canvas.focus({preventScroll:true});
}
