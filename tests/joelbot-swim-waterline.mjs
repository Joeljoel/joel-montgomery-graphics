// Visual-only swim draft. Run from the repo root with node tests/swim-waterline.mjs.
import assert from 'node:assert/strict';
import {robot} from '../joelbot/models.js';
import {Scene,Vector3} from '../joelbot/vendor/three.module.min.js';

const scene=new Scene(),pose=robot(scene);
const flip=scene.getObjectByName('Flip'),head=scene.getObjectByName('Helmet');
const p={x:0,y:-.58,z:0,vx:0,vy:0,vz:0,face:0};
const point=new Vector3();
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const s={time:0,flight:'float',health:3,gait:0,landingAge:1,landingForce:0,
  attack:0,slide:0,skim:0,brakeTime:0,hero:0,fitAmount:0,flipTime:0,
  dashDuration:.2,dashTime:0,diveTime:0,moveAge:0,approach:0,canDash:true,canDouble:true};
function sample(n){
  let low=Infinity,high=-Infinity,headY=Infinity;
  while(n--){
    s.time+=1/60;
    pose(p,s,ease);
    low=Math.min(low,flip.position.y);high=Math.max(high,flip.position.y);
    headY=Math.min(headY,head.getWorldPosition(point).y);
    assert.equal(p.y,-.58);
  }
  return {low,high,headY};
}
const rest=sample(100);
assert(rest.low>.35&&rest.high<.48&&rest.high-rest.low>.08,'chest low with idle bob');
p.vz=4.45;sample(45);
const crawl=sample(128);
assert(crawl.low>.40&&crawl.high<.76&&crawl.headY>.1,'pitch leaves head above water');
p.vz=0;s.raft={mounted:true,seat:1,ringFit:1};
const last=flip.position.y;sample(1);
assert(Math.abs(flip.position.y-last)<.08,'no step up on boarding');
sample(42);assert(Math.abs(flip.position.y-.65)<.002,'no residual draft on ring');
s.raft=null;s.flight='ordinary';sample(48);
assert(Math.abs(flip.position.y-.65)<.002,'no residual draft on land');
console.log('Free swim, ring and shore passed',rest,crawl);
