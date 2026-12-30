'use strict';
// Shootin' Gallery, south-east of the Canyon pad. Layout, collision and the
// round. canyon-gallery-view.js draws it, pop-star.js still chooses the hits.
// Local metres: u along the counter, v out towards the player, y above grade.
{
  const SITE={x:-88.198328,z:90.258221,yaw:2.32965205};
  // The reward is Joel's to tune. Its land id in the shared purse is the
  // receipt, so changing the amount never pays an old save again.
  const LAND='canyon-gallery',REWARD=12;
  // y is the aiming centre. [ax,ay,av] is the bulb, from the authored pivot.
  const TARGETS=[
    {id:'bottle',u:-3.1,v:-1.06,y:2.19,size:1,pivot:1.68,bulb:[0,.375,.29]},
    {id:'can',u:-1.85,v:-.98,y:1.755,size:.78,pivot:1.38,bulb:[0,.375,.334]},
    {id:'disc',u:-.7,v:-2.02,y:2.525,size:1,pivot:3.3,bulb:[0,-.775,.071]},
    {id:'lid',u:.75,v:-1.98,y:2.01,size:1.1,pivot:1.45,bulb:[0,.5625,.088]},
    {id:'wheel',u:2.02,v:-2.9,y:2.6,size:1.5,pivot:2.6,bulb:[0,0,.169]},
    {id:'hat',u:3.12,v:-1.24,y:2.41,size:.76,pivot:2.2,bulb:[0,.2125,.338]}
  ];
  // Side offset, distance out, width, depth, underside, top, extras.
  const POSTS=[-4.05,4.05];
  const roof=v=>4.62+.045*v,awning=v=>4.5-.24*(v-.1);
  const crest=u=>{
    const r=Math.abs(u);
    return r<3.5?Math.sqrt(9.2*9.2-u*u)-9.2+7.25:r<3.98?6.2:5.6;
  };
  const SOLIDS=[
    ['deck',0,1.0,8.72,2.62,0,.34,{step:true}],['step',0,2.47,5.2,.36,0,.17,{step:true}],
    ['counter',0,0,8,.62,0,1.07],['front',0,-.95,8,1.32,0,.86],['back',0,-2.45,8,1.72,0,1.26],
    ...POSTS.map(u=>['side',u,-1.72,.3,3.44,0,4.5]),['rear',0,-3.42,8.4,.28,0,4.5],
    ['roof',0,-1.75,8.7,3.8,4.36,4.63,{top:(u,v)=>roof(v)}],
    ['face',0,-.03,8.4,.42,3.36,7.25,{top:u=>crest(u)}],
    ['awning',0,1.36,8.9,2.56,3.76,4.53,{top:(u,v)=>awning(v)}],
    ...POSTS.map(u=>['post',u,2.06,.3,.3,0,3.92]),...POSTS.map(u=>['rail',u,1.16,.16,1.6,0,1.3]),
    ...[-3.74,3.74].map(u=>['horn',u,.17,.34,.42,0,1.6]),
    // Standing props that a hop over the counter could meet.
    ['barrel',-3.1,-1.06,.74,.74,0,1.66,{round:true}],['crate',-1.85,-.98,.78,.62,0,1.36],
    ['keg',.75,-2.02,.72,.72,0,1.45,{round:true}],['stand',3.12,-1.24,.24,.24,0,2.16,{round:true}],
    ['bales',-2.55,-2.7,1.5,.8,0,2.14],['sacks',3.3,-2.6,1.05,.8,0,1.9],
    ['set',0,-2.88,8,.84,0,1.72],
    ['tank',6.05,-1.75,2.36,2.36,0,5.16,{round:true,top:(u,v)=>5.16-.48*Math.hypot(u-6.05,v+1.75)}],
    ['trough',5.6,.12,1.5,.66,0,.62],['spout',5.6,-.32,.2,.76,1.12,2.7]
  ];
  const PLAY={half:4.7,near:.42,far:6.2};
  const FALL=.62,CHEER=3.4,RAISE=.5;

  function install(d,shape){
    const {x:X,z:Z,yaw}=SITE,c=Math.cos(yaw),s=Math.sin(yaw),Y=d.orange.pad.h,O=d.origin;
    const place=(u,v,y=0)=>({x:O+X+u*c+v*s,y:Y+y,z:Z-u*s+v*c});
    const local=p=>{const a=p.x-O-X,b=p.z-Z;return {u:a*c-b*s,v:a*s+b*c,y:p.y-Y}};
    const solids=SOLIDS.map(([name,u,v,w,l,base,top,{round,step,top:profile}={}])=>{
      const at=place(u,v),e=round?0:.32;
      // Match the .16 m contact margin of the unrotated boxes.
      const near=(x,z)=>round?Math.hypot(x+O-at.x,z-at.z)<w/2:
        Math.abs((x+O-at.x)*c-(z-at.z)*s)<w/2+.16&&Math.abs((x+O-at.x)*s+(z-at.z)*c)<l/2+.16;
      const b=shape(at.x-O,at.z,round?w:(w+e)*Math.abs(c)+(l+e)*Math.abs(s),
        round?w:(w+e)*Math.abs(s)+(l+e)*Math.abs(c),Y+top,'canyon',near,top-base+(base?0:.16));
      b.camera=true;b.booth=name;
      if(base){b.riverPart=true;b.base=Y+base}
      if(step){b.timberStair=true;b.topAt=()=>b.h}
      if(profile)b.topAt=(x,z)=>{const q=local({x,z,y:Y});return Math.min(b.h,Y+profile(q.u,q.v))};
      return b;
    });
    // guest marks a Pop Star visitor outside the combat roster. dead hides its badge.
    const targets=TARGETS.map((t,i)=>({...t,index:i,guest:true,booth:null,dead:false,age:Infinity,
      ...place(t.u,t.v,t.y-.59*t.size),height:t.size}));
    const G=d.canyon.gallery={id:LAND,reward:REWARD,site:SITE,solids,targets,play:PLAY,FALL,CHEER,RAISE,
      // The view arms this after the authored booth is really there.
      ready:false,cheer:null,rounds:0,place,local,
      get down(){return targets.reduce((n,t)=>n+t.dead,0)},
      // Cups already in flight keep a short allowance when Joelbot steps away.
      inPlay(p,slack=0){
        const q=local(p);
        return Math.abs(q.u)<PLAY.half+slack&&q.v>PLAY.near-slack&&q.v<PLAY.far+slack&&q.y>-.2-slack&&q.y<2.4+slack;
      },
      open(p,slack){return this.ready&&d.active&&this.cheer===null&&this.inPlay(p,slack)},
      visit(p,see){if(this.open(p))for(const t of targets)if(!t.dead&&t.age>=RAISE)see(t)},
      valid(t,p){return targets.includes(t)&&!t.dead&&this.open(p,.8)},
      hit(t,p){
        if(!this.valid(t,p))return false;
        t.dead=true;t.age=0;
        if(targets.some(q=>!q.dead))return true;
        this.cheer=0;this.rounds++;
        globalThis.sound?.('heart');
        // Later rounds keep the show. Only the first in this save pays.
        d.landCoins?.(LAND,REWARD,place(0,.12,1.45),p);
        return true;
      },
      step(dt){
        for(const t of targets)if(t.age<9)t.age+=dt;
        if(this.cheer===null||(this.cheer+=dt)<CHEER)return;
        this.cheer=null;
        for(const t of targets){t.dead=false;t.age=0}
      },
      reset(){this.cheer=null;for(const t of targets){t.dead=false;t.age=Infinity}}
    };
    for(const t of targets)t.booth=G;
    return G;
  }
  globalThis.CanyonGallery={install,SITE,TARGETS,SOLIDS,LAND,REWARD,crest,roof,awning};
}
