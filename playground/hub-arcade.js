import {serviceHoist,installClub} from './club-room.js?v=0.1517.0-dev&npc=1';
import * as T from './vendor/three.module.min.js';
import {group,box,part,bake} from './models.js?v=0.1611.0-dev';

// The shop display is the shutter. Its bottom rail lifts with the collider.
// The closed display occludes all of the interior, including the lit floor.
export function arcadeView(parent,room,y,contact){
  const {site,throat}=room,root=group(parent,site.x,y,site.z);
  root.rotation.y=site.angle;root.name='Souvenirs service bay';
  const leaf=group(root,0,0,-5.95);
  box(leaf,0x0a354a,0,2.28,0,throat*2,4.56,.28);
  for(let i=0;i<15;i++)box(leaf,i%2?0x186272:0x195c6d,0,.35+i*.28,.16,throat*2,.254,.055);
  for(const h of [.15,4.33])box(leaf,0xb7783e,0,h,.19,throat*2,.18,.095);
  // A single life ring on a pair of brass hooks, like the ones next door.
  part(leaf,new T.TorusGeometry(.62,.136,7,28),0xf68435,0,2,.33);
  for(const s of [-1,1]){
    box(leaf,0xffebbf,s*.62,2,.33,.29,.24,.28);
    box(leaf,0xffebbf,0,2+s*.62,.33,.24,.29,.28);
    box(leaf,0xe7ab53,s*.33,2.65,.23,.088,.35,.21);
    box(leaf,0x18364c,s*.51,.62,.28,.11,.19,.23);
  }
  box(leaf,0xe7ab53,0,.62,.4,1.15,.08,.09);
  // A worn foot rail and a thread of light under the blind. The outer
  // and inner shoes travel together when the shop display rolls up.
  box(leaf,0x70fff9,0,.061,.248,3.66,.071,.024);
  box(leaf,0xffc36a,0,.111,.247,3.77,.029,.022);
  box(leaf,0x162438,0,.12,-.15,3.92,.24,.14);
  for(let i=1;i<15;i++)box(leaf,0x316077,0,.21+i*.28,-.144,3.9,.04,.035);
  for(const s of [-1,1]){
    box(leaf,0xd0944f,s*1.77,.16,.25,.23,.16,.066);
    box(leaf,0x152b40,s*1.77,.16,.295,.067,.067,.032);
    box(leaf,0xda9954,s*1.84,.132,-.22,.14,.15,.048);
  }
  const shutter=bake(leaf);shutter.name='Souvenirs rolling display';shutter.castShadow=false;
  shutter.material.emissive.setHex(0x021420);
  let inside,hoist,hall,car,perform,build;
  return (time,eye,player)=>{
    const lift=room.lift;
    leaf.position.y=lift;
    leaf.visible=!site.shutter.broken;
    if(lift>0&&!inside){
      inside=serviceBay(room);root.add(inside.mesh);
      car=group(root);hoist=serviceHoist(car,room.club);
      hall=group(root,0,room.club.floor-y,0);
      hall.name='Substation';
    }
    if(inside){
      const s=room.club;
      car.visible=lift>0;
      inside.mesh.visible=car.visible&&!s.buried;
      if(car.visible)hoist();
      if(inside.mesh.visible)inside.rotor.rotation.z=-time*.82;
      // Install behind closed car doors. Detach when leaving to avoid
      // matrix traversals in the ordinary park even after a visit.
      hall.visible=s.buried;
      if(s.inside&&!perform){
        build??=installClub(hall,s,contact);
        do{
          const next=build.next();
          if(next.done){perform=next.value;build=null}
        }while(s.buried&&!perform);
      }
      if(hall.visible)perform(eye,player,time);
      if(!lift&&car.parent){root.remove(car,hall,inside.mesh)}
      else if(lift&&!car.parent)root.add(car,hall,inside.mesh);
    }
  };
}

const cyan='#39ecfc',rose='#ff508b',ice='#ccffff',warm='#ffda94',steel='#283454',ink='#10142d',
  rubber='#070d1c',white='#ffffff',tau=2*Math.PI;

// One opaque sheet for the tile, enamel wall lining, spills, marquees
// and four original games. All of the light in this pocket is local colour.
function finishes(){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=768;
  const g=canvas.getContext('2d',{alpha:false});
  function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function pool(c,x,y,w,h,alpha){
    g.save();g.translate(x,y);g.scale(w,h);
    const grad=g.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,c);grad.addColorStop(1,c+'00');
    g.globalAlpha=alpha;rect(grad,-1,-1,2,2);g.restore();
  }
  function stroke(c,line,x,y,...points){
    g.strokeStyle=c;g.lineWidth=line;g.lineCap='round';g.beginPath();g.moveTo(x,y);
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.stroke();
  }
  function tile(x,y,w,h,fn){
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
    fn(w,h);g.restore();return [x,y,w,h];
  }
  rect(ink,0,0,canvas.width,canvas.height);
  const floor=tile(4,4,504,420,(w,h)=>{
    rect('#1c203b',0,0,w,h);
    pool('#5767a3',w/2,h*.5,275,237,.51);
    pool(cyan,w/2,0,102,206,.49);
    pool(cyan,w/2,0,59,84,.34);
    pool('#ffb976',w/2,h,76,115,.4);
    for(const side of [0,1]){
      const x=side*w,c=side?rose:cyan;
      for(const y of side?[111,177,302]:[90,155,320]){
        pool(c,x,y,175,80,.34);pool(c,x,y,87,32,.4);
      }
      for(const u of side?[383,426]:[81,140]){
        pool(c,u,0,60,167,.34);
        for(let i=1;i<30;i++)rect(c+'18',u-28+i*13%33,i*i%77,5+i*7%25,1);
      }
    }
    // Broken enamel highlights. Keep the middle quiet under the fighters.
    for(let j=0;j<10;j++)for(let i=0;i<12;i++){
      const x=i*42,y=j*42,k=(i*13+j*17+i*j*3)%11;
      g.globalAlpha=.016*k;rect('#090f26',x,y,42,42);g.globalAlpha=1;
      rect('#0b10276b',x,y,42,1);rect('#0b10276b',x,y,1,42);
      rect('#b9f8ff36',x+2,y+1,34-k*2,1);
      rect('#050c2880',x+3,y+3,2,2);
    }
    for(let i=0;i<156;i++)rect('#b7e8ff13',(i*83)%w,i*i*23%h,i%28+2,1);
    for(const x of [0,w-9])rect('#03092066',x,0,9,h);
    rect('#040d2277',0,0,w,7);
  });
  // A ceramic pool surround running behind the conduit and games.
  function wall(w,h,light,rear=false){
    rect('#101327',0,0,w,h);
    for(let i=0;i<7;i++){
      const x=i*72;
      rect(i%2?'#19223d':'#161d36',x+1,9,70,h-18);
      rect('#3a4865',x+1,10,1,h-19);
      if(i%3===1)for(let k=0;k<5;k++)rect('#0a1026',x+10,35+k*5,52,3);
      for(const y of [22,h-28])rect('#7b81a3',x+7,y,2,2);
    }
    for(let x=0;x<w;x+=9){
      const edge=2*Math.sin(x/34)+.65*Math.sin(x/12);
      for(let j=0;j<10;j++){
        const c=['#163353','#1b3857','#284965','#1d4464'][(x*31+13*j+j*x)%4];
        rect(Math.round(7+edge)===j?'#447093':c,x,h-11-j*9,8,8);
      }
    }
    for(const y of [12,h-8])rect(rubber,0,y,w,6);
    if(rear){
      pool(cyan,w*.5,h*.51,147,140,.57);
      pool(cyan,w*.23,h*.63,80,118,.35);
      pool(rose,w*.762,h*.37,102,133,.54);
      pool(cyan,w*.24,87,82,51,.32);
      rect('#13223c',75,67,94,9);
      g.shadowBlur=7;g.shadowColor=cyan;
      rect(cyan,79,69,86,4);rect(ice,83,70,78,2);g.shadowBlur=0;
      // Neon reflected off the lacquer around the rear wave, with its
      // service brackets and leads painted back into the lining.
      g.save();g.translate(331,39);g.scale(.428,.485);
      for(const x of [53,184])rect(ink,x,16,6,72);
      g.shadowColor=rose;g.shadowBlur=7;surf(rose,248,94);g.restore();
    }else{
      for(const x of [100,266,394])pool(light,x,146,102,114,.29);
      pool(light,268,77,192,66,.31);
    }
    for(const x of [0,w])pool('#040920',x,h*.6,83,h,.77);
    pool('#020815',w*.5,h,w*.83,h*.19,.77);
  }
  const rear=tile(4,432,504,224,(w,h)=>wall(w,h,cyan,true));
  const sides=[cyan,rose].map((c,i)=>tile(516,4+i*220,504,212,(w,h)=>wall(w,h,c)));
  const roof=tile(364,664,144,96,(w,h)=>{
    rect('#090d20',0,0,w,h);
    for(let i=0;i<6;i++)rect('#1b2239',0,i*18,w,2);
    for(const x of [21,w-21]){
      const c=x<w/2?cyan:rose;
      for(const y of [19,64]){
        pool(c,x,y,25,27,.24);
        rect('#050921',x-12,y-3,24,7);
        rect(c,x-10,y-1,20,3);rect(ice,x-9,y,18,1);
      }
    }
  });
  // The ball and breaking waves repeat on the cabinet headers.
  function surf(c,w,h){
    g.lineJoin='round';
    const x=w*.61,y=h*.49,r=h*.36;
    for(let j=-r;j<r;j+=4){
      const dx=Math.sqrt(r*r-j*j);rect(warm,x-dx,y+j,dx*2,3);
    }
    for(let i=0;i<2;i++){
      g.strokeStyle=i?ice:c;g.lineWidth=i?h*.065:h*.14;g.lineCap='round';
      g.beginPath();g.moveTo(.06*w,.73*h);
      g.bezierCurveTo(w*.24,h*.73,w*.24,h*.05,w*.49,h*.26);
      g.bezierCurveTo(w*.31,h*.32,w*.46,h*.91,w*.64,h*.7);
      g.bezierCurveTo(w*.78,h*.43,w*.8,h*.89,w*.94,h*.58);
      g.stroke();
    }
  }
  const kick=tile(900,454,120,52,(w,h)=>{
    rect('#050b18',0,0,w,h);
    pool('#7790ae',w*.5,h*.8,w*.96,h*.7,.47);
    for(let i=3;i<w;i+=4)rect('#060d1f67',i,14,2,36);
    rect('#658096',0,h-7,w,3);
  });
  const marquees=[cyan,rose,warm,'#9c8aff'].map((c,i)=>tile(4+i%2*180,664+(i>>1)*54,172,46,(w,h)=>{
    rect(ink,0,0,w,h);pool(c,w*.5,h*.62,99,52,.45);
    for(const x of [5,146])for(let j=0;j<3;j++)rect(c,x,9+j*11,20,4);
    if(i===0){g.translate(23,0);surf(c,w-46,h)}
    if(i===1){
      // A row of bubbles and a little jelly.
      for(const x of [49,123])for(const y of [14,33]){
        rect(c,x-5,y-5,10,10);rect(ink,x-2,y-2,4,4);
      }
      rect(c,65,16,42,13);rect(c,70,10,32,8);rect(ice,78,6,16,5);
      for(const x of [65,77,89,101])rect(c,x,28,6,x%5?11:6);
      for(const x of [78,90])rect(ink,x,18,5,7);
    }
    if(i===2){
      for(let j=0;j<4;j++){
        rect(rose,32+j*4,13+j*6,22,3);rect(rose,118-j*4,13+j*6,22,3);
      }
      rect(c,70,10,32,27);rect(rose,66,14,40,19);rect(ink,71,16,30,15);
      for(const x of [79,90])rect(cyan,x,20,4,7);
    }
    if(i===3){
      for(let j=0;j<3;j++){
        rect(c,34,13+j*8,32-j*6,4);rect(cyan,106+j*7,10+j*9,6,6);
      }
      rect(c,60,17,39,18);rect(warm,66,13,26,24);rect(ink,76,18,11,12);rect(cyan,79,20,6,7);
    }
  }));
  const screens=[cyan,rose,warm,'#9581ff'].map((c,i)=>tile(516+i%2*192,450+(i>>1)*156,184,144,(w,h)=>{
    rect('#0a1130',0,0,w,h);pool(c,100,74,112,116,.42);
    const pixel=(x,y,art,colors)=>art.forEach((row,j)=>{
      for(let k=0;k<row.length;k++)if(row[k]!=='.')rect(colors[+row[k]],x+k*5,y+j*5,5,5);
    });
    if(i===0||i===2){
      for(let j=0;j<16;j++){
        const r=Math.sqrt(64-(j-8)**2)*4;
        rect(i?rose:warm,128-r,21+j*4,r*2,3);
      }
      for(let x=0;x<w;x+=4){
        const y=90+Math.floor(2*Math.sin(x*.1+i)+Math.cos(x*.21))*4;
        rect('#191944',x,y,4,h-y);rect(i?rose:cyan,x,y,4,4);
      }
      for(let j=0;j<5;j++)rect(cyan,3+j*31,105+j*5,44,2);
      if(i===0)pixel(26,43,['...1111...','..111121..','..101111..','22111111..','...1111..1','..11111111','..11222111','...111111.'],[ink,'#ffdf4f','#ff7842']);
      else pixel(25,41,['..11111..','.1222221.','120000021','120303021','120303021','.1222221.','..11111..','...121...'],[rubber,warm,rose,cyan]);
    }else{
      for(let j=0;j<21;j++)rect('#89f6ff88',7+j*41%167,10+j*j*11%119,4,4);
      for(let j=0;j<4;j++)rect('#2981ac',12+j*39,h-8-j%2*8,24,8+j%2*8);
      if(i===1)pixel(57,39,['....11111....','..111111111..','.11211111211.','1110211120111','1111111111111','.11..111..11.','11.11...11.11','.11.11.11.11.'],[ink,rose,ice]);
      else pixel(44,47,['.....111111...','.....1....1..2','..1111111111.2','.1122101221112','11122101221111','.11111111111.2','..111111111..2','...11...11....'],[ink,warm,cyan]);
    }
    for(let j=1;j<h;j+=4)rect('#07102645',0,j,w,1);
    stroke('#dcffff1c',16,37,4,5,61);stroke('#dcffff18',5,57,4,11,84);
    for(let j=0;j<7;j++)rect('#05041d30',1,j,w,1);
  }));
  rect(white,902,626,116,132);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return {floor,rear,sides,roof,screens,marquees,kick,map,white:[956,690,4,4]};
}

// Build the rigid surfaces straight into an indexed batch. Each wall uses
// local +u to the right and +v into the room. Only the rotor needs a pivot.
function batch(atlas){
  const positions=[],colors=[],uv=[],indices=[],tint=new T.Color();
  function quad(a,b,c,d,color,rect=atlas.white,shade=1){
    const i=positions.length/3,[x,y,w,h]=rect;
    tint.set(color).multiplyScalar(shade);
    for(const p of [a,b,c,d]){positions.push(...p);colors.push(tint.r,tint.g,tint.b)}
    const l=(x+1)/1024,r=(x+w-1)/1024,t=1-(y+1)/768,f=1-(y+h-1)/768;
    uv.push(l,f,r,f,r,t,l,t);
    if(a!==b)indices.push(i,i+1,i+2);
    if(c!==d)indices.push(i,i+2,i+3);
  }
  function wall(x,z,c=1,s=0){
    const at=(u,y,v)=>[x+c*u+s*v,y,z+c*v-s*u];
    function panel(l,b,r,t,v,color,tile,tilt=0){
      quad(at(l,b,v),at(r,b,v),at(r,t,v+tilt),at(l,t,v+tilt),color,tile);
    }
    function casing(u,y,w,h,d,color,v=0){
      const l=u-w/2,r=u+w/2,b=y-h/2,t=y+h/2,f=v+d;
      panel(l,b,r,t,f,color);
      for(const a of [l,r])quad(at(a,b,v),at(a,b,f),at(a,t,f),at(a,t,v),color,undefined,.44);
      quad(at(l,t,v),at(r,t,v),at(r,t,f),at(l,t,f),color,undefined,1.65);
      quad(at(l,b,v),at(r,b,v),at(r,b,f),at(l,b,f),rubber);
    }
    // Surface of revolution, including the bevels on the turned hardware.
    function lathe(u,y,v,n,profile,vertical=false){
      const p=([r,d],a)=>vertical?at(u+r*Math.cos(a),y+d,v+r*Math.sin(a)):at(u+r*Math.cos(a),y+r*Math.sin(a),v+d);
      for(let j=1;j<profile.length;j++){
        const a=profile[j-1],b=profile[j],col=b[2];
        for(let i=0;i<n;i++){
          const t=tau*i/n,t1=tau*(i+1)/n;
          const light=a[1]===b[1]?1:1+.57*Math.sin(t+.51);
          const start=p(a,t),end=p(b,t);
          quad(start,a[0]?p(a,t1):start,b[0]?p(b,t1):end,end,col,undefined,light);
        }
      }
    }
    function bolt(u,y,v,r=.065){
      lathe(u,y,v,6,[[r,0],[r,.036,'#3e4f67'],[0,.036,'#abbccc']]);
    }
    // Bend the pipe round radiused corners, keeping its colour bands
    // continuous around each bend. Both ends terminate inside a fitting.
    function pipe(path,v,r,col){
      const rings=[];
      for(let i=0;i<path.length;i++){
        const [u,y]=path[i],prev=path[i-1],next=path[i+1];
        const a=prev?Math.atan2(y-prev[1],u-prev[0]):Math.atan2(next[1]-y,next[0]-u);
        const b=next?Math.atan2(next[1]-y,next[0]-u):a;
        const bend=Math.atan2(Math.sin(b-a),Math.cos(b-a)),k=Math.abs(bend)>.01?4:0;
        for(let j=0;j<=k;j++){
          const angle=k?a+bend*j/k:a,rad=Math.sign(bend)*1.65*r;
          const x=u-Math.cos(a)*Math.abs(rad)+rad*(Math.sin(angle)-Math.sin(a));
          const h=y-Math.sin(a)*Math.abs(rad)+rad*(Math.cos(a)-Math.cos(angle));
          const ring=[];
          for(let q=0;q<=8;q++){
            const t=q<=6?q*Math.PI/6:(q-4)*Math.PI/2,off=r*Math.cos(t);
            ring.push(at(x-Math.sin(angle)*off,h+Math.cos(angle)*off,v+r*Math.sin(t)));
          }
          rings.push(ring);
        }
      }
      for(let j=1;j<rings.length;j++)for(let i=0;i<8;i++){
        const a=rings[j-1],b=rings[j];
        quad(a[i],a[i+1],b[i+1],b[i],col,undefined,[.46,1.29,1,.72,.39,.23,.17,.22][i]);
      }
    }
    return {at,panel,casing,lathe,bolt,pipe,quad};
  }
  function mesh(name,material){
    const geo=new T.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const m=new T.Mesh(geo,material);m.name=name;return m;
  }
  return {quad,wall,mesh};
}

function cabinet({at,panel,casing,quad,lathe},atlas,x,id){
  const accent=[cyan,rose,warm,'#a6a0ff'][id],paint=['#116777','#903553','#96503d','#514692'][id];
  const edge=['#5fb1c8','#ef779d','#f2ae68','#8a8ada'][id];
  const H=[2.86,2.75,2.98,2.84][id],w=.9;
  // Cut the waist back under the hood and kick the tray forward. The
  // coloured edge moulding follows the whole contour of both cheeks.
  const profile=[[0,.925],[.146,.925],[.18,1.04],[.755,1.09],[.86,1.43],[1.05,1.43],
    [1.14,1.34],[1.2,.96],[1.39,.85],[H-.86,.71],[H-.72,.79],
    [H-.61,1.04],[H-.53,1.25],[H-.14,1.25],[H-.035,1.18],[H,1.06]];
  for(const side of [-1,1]){
    const u=x+side*w,a=u-side*.078;
    for(let i=1;i<profile.length;i++){
      const [b,v]=profile[i-1],[t,f]=profile[i];
      for(const p of [u,a])quad(at(p,b,.07),at(p,b,v),at(p,t,f),at(p,t,.07),p===a?ink:paint);
      quad(at(u,b,v),at(a,b,v),at(a,t,f),at(u,t,f),edge);
    }
    quad(at(u,H,.07),at(u,H,1.06),at(a,H,1.06),at(a,H,.07),edge);
  }
  casing(x,.072,1.668,.144,.875,ink);
  panel(x-.82,.013,x+.82,.144,.891,white,atlas.kick);
  casing(x,.509,1.65,.696,1.01,steel);
  panel(x-.8,.19,x+.8,.233,1.016,paint);
  casing(x,.521,.57,.511,.042,rubber,1.01);
  panel(x-.236,.306,x+.236,.736,1.06,'#25324a');
  for(const s of [-1,1]){
    casing(x+s*.126,.618,.165,.167,.035,paint,1.06);
    panel(x+s*.126-.023,.575,x+s*.126+.023,.659,1.1,warm);
  }
  casing(x,.414,.23,.091,.025,rubber,1.06);
  panel(x-.085,.38,x+.085,.396,1.091,'#586478');
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const u=x+side*.57;
    panel(u-.114,.354+i*.062,u+.114,.385+i*.062,1.018,'#111a31');
  }
  // Recessed glass, rubber gasket and shaded speaker panel below the lip.
  panel(x-.83,1.07,x+.83,H-.45,.815,rubber,undefined,-.34);
  panel(x-.719,1.27,x+.719,H-.71,.807,white,atlas.screens[id],-.21);
  panel(x-.719,1.229,x+.719,1.247,.827,paint);
  for(const s of [-1,1]){
    const a=x+s*.719,b=x+s*.79;
    quad(at(a,1.27,.807),at(b,1.2,.88),at(b,H-.66,.658),at(a,H-.71,.597),'#1b243a');
  }
  casing(x,H-.57,1.65,.17,.61,'#26334d');
  for(let j=-3;j<=3;j++)panel(x+j*.187-.056,H-.604,x+j*.187+.056,H-.533,.62,ink);
  casing(x,H-.255,1.67,.5,1.16,paint);
  panel(x-.78,H-.463,x+.78,H-.061,1.168,white,atlas.marquees[id]);
  panel(x-.74,H-.497,x+.74,H-.474,1.183,accent);
  // The control deck pitches toward the player.
  casing(x,.949,1.66,.21,1.418,paint);
  quad(at(x-.824,1.05,1.42),at(x+.824,1.05,1.42),at(x+.824,1.18,.76),at(x-.824,1.18,.76),'#485777');
  panel(x-.814,.986,x+.814,1.027,1.43,edge);
  lathe(x-.45,1.1,1.116,9,[[.137,-.03],[.14,.039,rubber],[.036,.064,'#768ca9'],[.036,.155,'#a4b9c7'],
    [.082,.179,'#8d2444'],[.109,.25,'#e13458'],[.079,.321,'#ff6582'],[0,.345,'#ffb0b3']],true);
  for(let j=0;j<3;j++){
    const v=j===1?1.051:1.135;
    lathe(x+.082+j*.239,1.11,v,8,[[.105,-.05],[.105,.037,rubber],[.081,.044,steel],[.081,.081,edge],[0,.081,[accent,warm,rose][j]]],true);
  }
}

// A stationary slatted guard over a deep extractor barrel. Use the same
// bolted steel, dark gasket and amber details as the Gap outlet.
function extractor({at,quad,lathe,bolt},moving){
  const h=3.27;
  const arc=(a,r,v)=>at(r*Math.cos(a),h+r*Math.sin(a),v);
  lathe(0,h,0,48,[[0,.03],[1.66,.03,'#041320'],[1.66,.32,'#11273d'],
    [1.66,.396,'#36a6bb'],[1.66,.48,cyan],[1.66,.99,'#15506a'],
    [1.71,1.077,'#387690'],[1.76,1.112,ice],[1.836,1.112,cyan],
    [1.88,1.18,'#5c8ea6'],[2.07,1.18,'#2d4d65'],[2.18,1.06,'#658093'],
    [2.18,.256,'#20364e'],[2.271,.256,steel],[2.323,.194,'#496579'],[2.323,0,ink]]);
  for(let i=0;i<12;i++){
    const a=(i+.5)*tau/12;
    bolt(1.972*Math.cos(a),h+1.972*Math.sin(a),1.181,.072);
    if(i%3===1){
      const p=(j,r)=>arc(a+j*.056,r,1.227);
      quad(p(-1,1.72),p(1,1.72),p(1,1.91),p(-1,1.91),'#a67943');
    }
  }
  // The guard is slightly conical. Four cast stays carry the bearing.
  for(let i=0;i<4;i++){
    const a=tau*(i+.5)/4;
    const p=(s,r,v)=>at(r*Math.cos(a)-s*Math.sin(a),h+r*Math.sin(a)+s*Math.cos(a),v);
    for(const s of [-1,1])quad(p(s*.068,.44,1.34),p(s*.09,1.86,1.213),
      p(s*.09,1.86,1.113),p(s*.068,.44,1.25),'#0d1a2b');
    quad(p(-.068,.44,1.34),p(.068,.44,1.34),p(.09,1.86,1.213),p(-.09,1.86,1.213),'#18273a');
    quad(p(.068,.44,1.34),p(.04,.44,1.355),p(.06,1.86,1.228),p(.09,1.86,1.213),'#6b8b98');
  }
  for(const r of [.86,1.294,1.596]){
    const v=1.36-r*.092;
    lathe(0,h,v,40,[[r-.02,-.033],[r-.02,0,ink],[r+.016,0,'#182a41'],[r+.024,-.012,'#577184']]);
  }
  lathe(0,h,0,24,[[.506,.09],[.506,1.318,ink],[.464,1.377,'#829499'],[.37,1.377,'#ac6542'],
    [.338,1.41,warm],[.27,1.41,'#df8740'],[.27,1.43,rubber],[0,1.438,'#193954']]);
  for(let i=0;i<6;i++)bolt(.421*Math.cos(tau*i/6),h+.421*Math.sin(tau*i/6),1.379,.036);
  // The twin wave stamp is the same one as the rider's helmet.
  for(const v of [-.049,.049])for(let j=0;j<9;j++){
    const p=(i,y)=>at(.04*i-.18,h+v+.032*Math.sin(i*.714)+y,1.448);
    quad(p(j,-.016),p(j+1,-.016),p(j+1,.016),p(j,.016),ice);
  }
  // Swept blades pitched across the shaft. A raised leading edge catches
  // the cyan light and a darker trailing edge turns into the duct.
  for(let i=0;i<5;i++){
    const a=tau*i/5,profile=[[.43,0,.54],[.75,.008,.65],[1.19,.14,.61],[1.51,.334,.48],[1.579,.47,.32]];
    const blade=([r,t,w],f,z=0)=>[r*Math.cos(a+t+w*f),r*Math.sin(a+t+w*f),.801-.206*f+z];
    for(let j=1;j<profile.length;j++){
      const l=profile[j-1],r=profile[j];
      const strip=(u,v,col)=>moving.quad(blade(l,u),blade(r,u),blade(r,v),blade(l,v),col);
      strip(0,.092,'#70d1de');strip(.092,.63,'#296983');strip(.63,1,'#17435d');
      for(const f of [0,1])moving.quad(blade(l,f),blade(r,f),blade(r,f,-.081),blade(l,f,-.081),'#152837');
      moving.quad(blade(l,0,-.081),blade(r,0,-.081),blade(r,1,-.081),blade(l,1,-.081),ink);
    }
    const tip=profile.at(-1);
    moving.quad(blade(tip,0),blade(tip,1),blade(tip,1,-.081),blade(tip,0,-.081),steel);
  }
}

// Side-valve inspection hatch, with the park's amber handwheel.
function valve({panel,casing,lathe,bolt,at,quad},x,y){
  casing(x,y,1.48,1.93,.18,steel);
  casing(x,y,1.32,1.79,.08,'#324360',.18);
  for(const s of [-1,1]){
    for(const j of [-1,1])bolt(x+s*.54,y+j*.78,.262,.048);
    for(let j=0;j<3;j++)panel(x-.294,y+s*(.568+j*.106)-.023,x+.294,y+s*(.568+j*.106)+.023,.268,ink);
  }
  lathe(x,y,.27,16,[[.341,0],[.326,.152,ink],[.23,.218,'#76879a'],[0,.218,steel]]);
  lathe(x,y,.58,20,[[.348,0],[.373,.091,'#ad4840'],[.451,.091,'#ff8a52'],[.48,.038,'#aa433f'],[.448,0,'#5b2938']]);
  for(let i=0;i<3;i++){
    const a=i*tau/3+.46;
    const p=(r,t)=>at(x+r*Math.cos(a)-t*Math.sin(a),y+r*Math.sin(a)+t*Math.cos(a),.624);
    quad(p(.024,-.044),p(.024,.044),p(.42,.044),p(.42,-.044),'#cb5a48');
  }
  lathe(x,y,.471,8,[[.126,0],[.126,.201,'#975642'],[0,.201,warm]]);
  bolt(x,y,.674);
}

function serviceBay({half,front,back,height,throat,club}){
  const atlas=finishes(),fixed=batch(atlas),moving=batch(atlas);
  const {quad,wall}=fixed,mid=(front+back)/2;
  function deck(l,r,a,b,y,c,tile){
    quad([l,y,b],[r,y,b],[r,y,a],[l,y,a],c,tile);
  }
  const recess=1.32,W=half+recess,B=back-recess,end=(front-back)/2;
  const rear=wall(0,B),entry=wall(0,front,-1,0);
  const {near,far,half:w}=club.shaft;
  const border=(l,r,a,b)=>{
    deck(l,r,a,b,.002,'#16233a');
    const [x,y,s,t]=atlas.floor;
    const lo=Math.max(l,-half),hi=Math.min(r,half),start=Math.max(a,back);
    deck(lo,hi,start,b,.009,white,[x+(lo+half)*s/(2*half),y+(start-back)*t/(front-back),
      (hi-lo)*s/(2*half),(b-start)*t/(front-back)]);
  };
  border(-W,W,near,front);border(-W,-w,B,near);border(w,W,B,near);border(-w,w,B,far);
  deck(-half,half,back-.21,back,.005,steel);
  deck(-W,W,B,front,height-.04,white,atlas.roof);
  rear.panel(-W,0,W,height,0,white,atlas.rear);
  extractor(rear,moving);
  cabinet(rear,atlas,-5.48,2);
  cabinet(rear,atlas,-3.54,0);
  cabinet(rear,atlas,3.73,1);
  valve(rear,5.84,2.03);
  rear.pipe([[5.82,1.4],[5.82,.68],[7.21,.68]],.181,.118,'#ba7748');
  rear.pipe([[5.82,2.88],[5.82,3.62],[7.21,3.62]],.181,.118,'#ba7748');
  for(const side of [-1,1]){
    const col=side>0?'#b44d62':'#28879c';
    // The supply riser feeds the extractor and branches over the games.
    rear.pipe([[side*7.2,0],[side*7.2,5.81],[side*1.41,5.81],[side*1.41,4.73]],.28,.23,col);
    rear.pipe([[side*.91,1.64],[side*.91,.65],[side*2.23,.65],[side*2.23,0]],.35,.16,'#4e7894');
    for(const u of [2.45,5.86]){
      rear.casing(side*u,5.81,.24,.564,.572,'#405271');
      rear.casing(side*u,5.81,.064,.59,.591,'#ac7952');
    }
    for(const y of [.42,2.91,5.02])rear.casing(side*7.2,y,.586,.226,.58,steel);
    for(let j=0;j<3;j++)rear.casing(side*7.2,.84+j*.116,.47,.054,.52,'#aaa291');
    // The return and side machines are sunk into the shell. Their
    // foremost edges finish short of the inner face of the collider.
    const right=side>0,accent=right?rose:cyan;
    const bank=wall(side*W,mid,0,-side);
    bank.panel(right?-end-recess:-end,0,right?end:end+recess,height,0,white,atlas.sides[+right]);
    for(const u of [-end,end]){
      bank.casing(u,3.3,.38,6.6,1.38,steel);
      for(const y of [.61,5.34])bank.casing(u,y,.48,.23,1.42,'#394863');
    }
    for(const y of [.19,4.35,6.29])bank.casing(0,y,end*2,.22,.29,steel);
    for(const u of [-4.85,4.85]){
      bank.pipe([[u,.16],[u,5.31],[Math.sign(u)*end,5.31]],.38,.225,right?'#924060':'#29869b');
      bank.casing(Math.sign(u)*(end-.195),5.31,.264,.62,.684,'#34465e');
      for(const y of [.47,3.57,4.76])bank.casing(u,y,.556,.162,.65,'#465771');
      bank.casing(u,4.026,.47,.094,.62,'#c9985a');
    }
    bank.casing(.28,4.35,5.54,.42,.657,'#324361');
    bank.panel(-2.18,4.25,2.74,4.44,.668,ink);
    bank.panel(-2.12,4.29,2.68,4.39,.672,accent);
    bank.panel(-2.06,4.32,2.62,4.36,.677,ice);
    cabinet(bank,atlas,right?-2.95:-3.38,right?3:1);
    cabinet(bank,atlas,right?-.96:1.63,right?2:3);
    cabinet(bank,atlas,right?2.73:3.57,0);
    const v=right?.98:-.74;
    valve(bank,v,2.17);
    bank.pipe([[v,3.09],[v,3.77],[4.85,3.77]],.162,.103,'#af7250');
    bank.pipe([[v,1.36],[v,0]],.15,.103,'#52819b');
    // Grated trenches and offset service plates, flush with the perimeter.
    for(const u of [-4.12,.08,4.32]){
      const x=side*(half-.36),z=mid+u;
      deck(x-.219,x+.219,z-1.46,z+1.46,.017,'#47506e');
      deck(x-.172,x+.172,z-1.41,z+1.41,.023,ink);
      for(let j=-8;j<=8;j++)deck(x-.155,x+.155,z+j*.16-.046,z+j*.16+.046,.028,'#323a56');
    }
    for(const [x,z] of [[side*5.85,back+.67],[side*3.67,front-.541]]){
      deck(x-.856,x+.856,z-.381,z+.381,.015,rubber);
      deck(x-.811,x+.811,z-.345,z+.345,.022,'#333c5c');
      for(const a of [-1,1])for(const b of [-1,1]){
        const u=x+a*.74,v=z+b*.26;
        deck(u-.04,u+.04,v-.04,v+.04,.029,ink);
      }
    }

    entry.panel(side*throat,0,side*W,height,0,white,atlas.sides[+right]);
    entry.pipe([[side*7.27,0],[side*7.27,5.55],[side*2,5.55],[side*2,4.56]],.056,.127,col);
    entry.casing(side*(throat+.16),2.28,.32,4.56,.14,'#395674');
    for(const y of [.5,3.89]){
      entry.casing(side*2.16,y,.42,.49,.18,steel);entry.bolt(side*2.16,y,.18);
    }
    const jamb=wall(side*throat,front,0,-side),span=-5.93-front;
    const a=right?0:-span,b=right?span:0;
    jamb.panel(a,0,b,4.78,0,'#162939');
    for(const y of [.22,4.21])jamb.casing(side*span/2,y,span,.166,.073,steel);
    for(const t of [.131,1.374,2.339]){
      jamb.casing(t*side,2.27,.19,4.54,.104,'#31425c');
      jamb.casing(t*side,.58,.24,1.15,.139,'#455776');
      for(const y of [.24,.86,3.9])jamb.bolt(t*side,y,.141);
    }
    jamb.panel(a+.15,.395,b-.15,.441,.078,'#438493');
    jamb.casing(side*2.392,2.27,.094,4.54,.134,'#b37c4a');
    jamb.casing(side*2.12,4.63,.36,.16,.136,steel);
  }
  // Spare flotation ring on the service hook. Keep the opening as the
  // brightest part of the reverse view and the hardware behind the jamb.
  entry.casing(4.08,2.84,.26,.56,.13,steel);
  entry.bolt(4.08,3.02,.136);
  entry.lathe(4.08,2.12,.03,32,[[.68,0],[.733,.064,'#933831'],[.684,.133,'#e8763a'],
    [.508,.133,'#eb7f46'],[.456,.065,'#bf4c2b'],[.505,0,'#5e2a2b']]);
  for(const s of [-1,1]){
    entry.casing(4.08+s*.593,2.12,.279,.212,.175,'#d6cabe');
    entry.casing(4.08,2.12+s*.593,.212,.279,.175,'#d6cabe');
  }
  entry.casing(-4.22,2.15,1.61,1.14,.113,'#384862');
  for(let i=0;i<5;i++)entry.casing(-4.22,1.85+i*.145,1.15,.081,.04,ink,.113);
  for(const a of [-1,1])for(const b of [-1,1])entry.bolt(-4.22+a*.683,2.15+b*.451,.116,.042);
  entry.panel(-throat,4.55,throat,height,0,steel);
  entry.casing(0,4.9,4.85,.72,.191,'#233754');
  entry.casing(0,4.66,4.45,.137,.206,'#a16b43');
  deck(-throat,throat,front,-5.93,.011,'#222c46');
  deck(-throat,throat,front,-6.56,4.55,ink);
  deck(-throat,throat,-6.21,-5.93,4.55,ink);
  deck(-throat,throat,-6.56,-6.21,4.77,rubber);
  // Journal and fluted roll behind the shutter head.
  for(let i=0;i<8;i++){
    const p=(u,k)=>[u,4.728-.174*Math.sin(k*Math.PI/8),-6.383-.174*Math.cos(k*Math.PI/8)];
    quad(p(-1.94,i),p(1.94,i),p(1.94,i+1),p(-1.94,i+1),i%2?'#44526b':'#364765');
  }
  for(const z of [-6.23,-7.214,-8.34]){
    deck(-1.879,1.879,z-.111,z+.111,.017,'#50627c');
    deck(-1.879,1.879,z-.063,z+.063,.024,rubber);
    for(let i=-8;i<=8;i++)deck(.21*i-.063,.21*i+.063,z-.044,z+.044,.029,'#414865');
  }
  for(const z of [-6.56,-6.21])wall(0,z).panel(-throat,4.55,throat,4.78,0,steel);
  const material=new T.MeshBasicMaterial({map:atlas.map,vertexColors:true,side:T.DoubleSide,toneMapped:false});
  const mesh=fixed.mesh('Arcade lining',material),rotor=moving.mesh('Arcade impeller',material);
  rotor.position.set(0,3.27,B);mesh.add(rotor);
  return {mesh,rotor};
}
