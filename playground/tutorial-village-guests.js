import * as T from './vendor/three.module.min.js';
import {part,box} from './models.js?v=0.1573.0-dev';
import {guest} from './plaza-guests.js?v=0.1517.0-dev&npc=1';
import {detailRadius,detailed,FAR} from './crowd.js?v=0.1517.0-dev&npc=1';
import {advanceWalk,plantSteps,reactRig,resetReactionRig} from './guest-walk.js?v=0.479.0-dev';
import {visitorLook,visitorShoulders,resetVisitorShoulders} from './crowd-personality.js?v=0.1513.0-dev-style1161-hull1162';

const pi=Math.PI;
function ease(u){u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}

// Ticket-court boaters. Bake the ribbon, little visor badge and bow
// into the guest's existing head and hull batches.
function uniform({head,body,mould,shell,boot},ribbon){
  const brass=0xffb43c;
  function band(color,y,r,h,open=false){
    part(head,new T.CylinderGeometry(r,r,h,20,1,open),color,0,y,0).scale.z=.91;
  }
  band(boot,.221,.452,.024);
  band(shell,.246,.45,.026);
  band(shell,.334,.322,.15);
  band(ribbon,.313,.325,.104,true);
  band(brass,.37,.325,.01,true);
  mould(head,brass,0,.318,.295,.166,.113,.034,.016);
  mould(head,boot,0,.318,.312,.136,.086,.02,.01);
  for(const side of [-1,1]){
    box(head,0x72fff5,side*.029,.318,.324,.016,.047,.008);
    mould(body,boot,side*.117,.476,.148,.098,.204,.078,.035).rotation.z=-side*.2;
    mould(body,ribbon,side*.059,.587,.208,.09,.075,.048,.02).rotation.z=side*.24;
  }
  mould(body,brass,0,.587,.223,.056,.056,.045,.02);
}

function serve(b,time,a,look,react){
  const toy=a.trade==='toys',phase=(time+a.seed)%(toy?10:11);
  // Glance along the counter, then wave at the door or present the cap.
  const check=ease(phase/.8)*ease((2.5-phase)/.9);
  const greet=ease((phase-3)/.64)*ease((5.2-phase)/.76);
  const wave=toy?greet:0,offer=toy?0:greet;
  // Shared anchored brace. Blend out the gesture even on a second hit.
  const brace=Math.min(1,react?.stagger||0),idle=1-brace;
  b.body.rotation.set(.05*check*idle-.21*brace,(-.26*check-.06*offer)*idle,0);
  b.head.rotation.set((look.pitch-.08*check+.09*wave-.06*offer)*idle+.2*brace,
    (look.yaw+.2-.85*check+.16*wave-.32*offer)*idle,.06*greet*idle+.12*brace*(react?.side||1));
  b.arms[0].rotation.set(-.23-.5*brace-.18*offer*idle,.68*offer*idle,-.12-.32*brace-1.48*offer*idle,'YXZ');
  b.arms[1].rotation.set(-.14-.57*brace,0,.12+(1.96+.18*Math.sin((phase-3.64)*8))*wave*idle+.38*brace);
}

// Like the plaza walker, integrate the speed ramps and turn only at rest.
// Pause facing the window/flowers, then pivot back before transferring weight.
function stroll(x,z,X,Z,speed,wait,offset,view){
  const dx=X-x,dz=Z-z,length=Math.hypot(dx,dz),heading=Math.atan2(dx,dz);
  const ramp=.46,travel=length/speed+ramp,half=travel+wait;
  return (q,time)=>{
    const t=(time+offset)%(2*half),back=t>=half,u=t%half;
    const distance=u<ramp ? .5*speed*u*u/ramp : u<travel-ramp?speed*(u-ramp/2):
      u<travel?length-.5*speed*(travel-u)**2/ramp:length;
    const f=back?1-distance/length:distance/length;
    q.x=x+dx*f;q.z=z+dz*f;
    q.v=Math.max(0,Math.min(1,u/ramp,(travel-u)/ramp));
    // On the return leg, break the turn to take in the fountain.
    const glance=back&&view!==undefined?heading+pi-view:0;
    const turn=glance*ease((u-travel-.22)/.86)+(pi-glance)*ease((u-half+1.55)/1.32);
    q.h=heading+(back?pi-turn:turn);
  };
}

// Registration wraps the route sampler. Both tiers and the simulation
// must ask for the same time, including when repaying a stopped walk.
export function villageGuests(parent,village){
  const cast=[];
  let active=false;
  function add(accent,seed,x,y,z,h,walk,kid=false,seated=false){
    const rest={x,y,z,h,v:0,s:0,seated,tiltScale:seated?.39:.68};
    // The table's single round collision includes both chairs. Its top
    // is .97 above the court, .50 above the seated origin.
    if(seated)rest.seatH=.50;
    const a={zone:'hub',role:'guest',accent,kid,seated,seed,walk,near:false,anchored:!walk,
      pose(time){
        if(!walk)return rest;
        const q={y,s:1.6*(a.cycle||0),look:a.look||0,villageWalk:true};
        walk(q,time);
        return q;
      },shown:()=>active,
      hasDetail:()=>a.near};
    cast.push(a);
    return a;
  }
  if(village){
    const toys=village.shops.find(b=>b.trade==='toys'),gifts=village.shops.find(b=>b.trade==='gifts');
    const table=village.furniture.find(b=>b.type==='table');
    // Stay against the east return and the south flower tub, clear of the
    // stairs and the straight walk in from the ticket reader.
    add(0xf2a33a,17,88.1,toys.h,138.55,0,stroll(88.1,138.55,88.1,144.35,1.19,3.2,2.1),true);
    add(0x147fae,31,60,table.h,147.25,0,stroll(60,147.25,66.75,148.45,1.04,4.35,14.1,pi));
    // The chairs are .93 out with a .49 seat. Sit slightly forward of
    // the slats. The park's folded legs begin .02 above the rig origin.
    for(const side of [-1,1])add(side<0?0xe2563a:0x2fb38a,side<0?8:22,
      table.x+side*.86,table.h+.47,table.z,-side*pi/2,null,false,true);
    add(0xb464cf,12,gifts.l+2.05,gifts.h,134.78,pi-.19);
    // The solid worktop meets the shelving. Staff stand just outside
    // its right-hand till, off the cap lane, on the same floor as guests.
    for(const [shop,offset,accent,ribbon,seed] of [
      [toys,1.88,0x1cbdb2,0xd73534,41],
      [gifts,2.4,0xff7045,0x008c91,54]
    ]){
      const a=add(accent,seed,shop.x+offset,shop.h,134.54,-.68);
      a.role='attendant';
      a.trade=shop.trade;
      a.dress=parts=>uniform(parts,ribbon);
      a.wardrobe='village-'+shop.trade;
    }
  }

  const frustum=new T.Frustum(),projection=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),3);
  function step(time,camera,enabled){
    const eye=camera.position,cx=eye.x-parent.position.x;
    if(!cast.length||!enabled||globalThis.crowdOff||eye.z<134-FAR||eye.z>149+FAR||cx<49-FAR||cx>89+FAR){
      if(active)for(const a of cast){
        if(a.bot)a.bot.root.visible=false;
        a.near=false;
      }
      active=false;return;
    }
    active=true;
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const radius=detailRadius();
    let built=false;
    for(const a of cast){
      const q=a.framePose=a.pose(time);
      if(a.walk){
        advanceWalk(a,q.x,q.z,time,a.kid,1,a.seed*.17);
        q.s=1.6*a.cycle;
      }
      const dist=Math.hypot(q.x-cx,q.y+.6-eye.y,q.z-eye.z);
      if(!a.bot&&!built&&dist<radius+10){
        a.bot=guest(parent,a.accent,a.seated,a.dress,!!a.dress,{kid:a.kid,wardrobe:a.wardrobe});
        a.bot.root.name=a.wardrobe||'Ticket village guest';
        // As in crowdView, skip the entire hidden joint hierarchy.
        a.bot.root.updateMatrixWorld=function(force){if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force)};
        built=true;
      }
      const b=a.bot;
      if(!b)continue;
      a.near=detailed(dist,a.near,radius);
      bounds.center.set(q.x+parent.position.x,q.y+.7,q.z);
      b.root.visible=a.near&&(dist<=9||frustum.intersectsSphere(bounds));
      if(!b.root.visible)continue;
      b.root.position.set(q.x,q.y,q.z);
      b.root.rotation.set(0,q.h,0);
      if(a.walk){
        resetVisitorShoulders(b);
        if(!q.react?.motion)resetReactionRig(b);
        if(q.react){
          a.reacting=true;
          reactRig(b,q,q.h);
          continue;
        }
        if(a.reacting){
          a.reacting=false;
          for(const leg of b.legs)leg.rotation.set(0,0,0);
        }
      }
      const look=visitorLook(time,a.seed,q.v>.42,false);
      if(a.trade){
        serve(b,time,a,look,q.react);
        q.look=b.head.rotation.y;
        continue;
      }
      if(a.walk){
        plantSteps(b,a);
        if(dist<23&&a.weight>.01){
          visitorShoulders(b,2*pi*a.cycle,0,look,a.seed);
          for(const arm of b.personalityArms||[])arm.rotation.x*=a.weight;
        }
        b.head.rotation.set(look.pitch,look.yaw,0);
      }else if(a.seated){
        // A small nod from across the table, with independent glances.
        const phase=(time+a.seed)%9.8,nod=ease((phase-2.1)/.31)*ease((2.9-phase)/.45);
        b.body.rotation.x=.135;
        b.head.position.y=.70;
        b.head.rotation.set(-.12+.09*nod+.3*look.pitch,.56*look.yaw,.04*nod);
      }else{
        // Browse the wrapped gifts on the counter and the higher shelf.
        const shelf=ease((Math.sin(time*.68)+.55)/1.1);
        b.head.rotation.set(.13-.53*shelf,.23*shelf+look.yaw,0);
      }
      // Keep the chair and the gift-shop threshold clear. Fold the
      // scripted glance into the shared flinch/brace, feet still planted.
      if(q.react){
        const k=Math.min(1,Math.abs(q.react.tilt)*2.5);
        b.body.rotation.x=(a.seated?.135:0)+q.react.tilt*q.tiltScale;
        b.head.rotation.set((1-k)*b.head.rotation.x+.23*k,(1-k)*b.head.rotation.y,.12*k*q.react.side);
      }else if(!a.walk&&!a.seated)b.body.rotation.x=0;
      a.look=q.look=b.head.rotation.y;
    }
  }
  step.far=cast;
  return step;
}
