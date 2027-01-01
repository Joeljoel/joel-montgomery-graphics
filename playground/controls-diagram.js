// Diagram selection is presentation only; it never remaps an input.
// Every device is drawn once in its own coordinate space, then placed in a wide
// sheet and a tall (portrait phone) sheet. pause-menu.css shows one of the two.
(function(){
 'use strict';
 const devices=['auto','dualsense','xbox','deck','generic','keyboard','touch'];
 const titles={auto:'Automatic',dualsense:'DualSense',xbox:'Xbox-style',deck:'Steam Deck',generic:'Generic controller',keyboard:'Keyboard & mouse',touch:'Touch controls'};
 const identify=id=>{
   const raw=String(id||'').toLowerCase();
   if(/steam\s*deck/.test(raw))return 'deck';
   if(/dualsense|054c[^\n]*(0ce6|0df2)/.test(raw))return 'dualsense';
   if(/xbox|xinput|045e/.test(raw))return 'xbox';
   return 'generic';
 };
 function inputNames(type,prefs){
   const ps=type==='dualsense',xbox=type==='xbox'||type==='deck';
   const a=ps?'Cross':xbox?'A':'Bottom face',b=ps?'Circle':xbox?'B':'Right face',x=ps?'Square':xbox?'X':'Left face',y=ps?'Triangle':xbox?'Y':'Top face';
   const sl=ps||type==='deck',L1=sl?'L1':xbox?'LB':'Left bumper',R1=sl?'R1':xbox?'RB':'Right bumper',L2=sl?'L2':xbox?'LT':'Left trigger',R2=sl?'R2':xbox?'RT':'Right trigger';
   const own=[a,b,x,y,L1,R1,L2,R2,ps?'Create':xbox?'View':'Select',ps?'Options':xbox?'Menu':'Start / Options','L3','R3','D-pad ↑','D-pad ↓','D-pad ←','D-pad →','','Touchpad'];
   const names=Object.fromEntries(Object.entries(JoelBindings.pad(prefs)).map(([action,list])=>[action,list.map(i=>own[i]).join(' / ')||'Not set']));
   return {...names,move:'Left stick',look:'Right stick'+(names.center==='Not set'?'':' / '+names.center)};
 }
 // Standard gamepad index -> the slot names used by controlNames and the artwork.
 const SLOTS=['bottom','right','left','top','l1','r1','l2','r2','share','pause','l3','r3','dup','ddown','dleft','dright','','touch'];
 const buttonName=(type,i)=>controlNames(type)[SLOTS[i]]||'Button '+(i+1);
 function moveNames(){
   const lists=['forward','left','back','right'].map(k=>JoelBindings.keyboard[k]),sets=[];
   for(let i=0;i<Math.max(...lists.map(l=>l.length));i++)sets.push(lists.map(l=>l[i]?JoelBindings.keyName(l[i]):'–').join(' '));
   return sets.map(s=>s==='W A S D'?'WASD':s==='↑ ← ↓ →'?'arrow keys':s).join(' / ')||'Not set';
 }

 /* ---------- ink, light and small drawing helpers ---------- */
 const ink='#1b3546',cream='#fffaf0';
 // Movement and camera are teal, actions are orange, everything unbound stays quiet.
 const tones={act:{line:'#c24f0b',cap:'or',skirt:'#a9470d',text:'#2a1405'},move:{line:'#08798b',cap:'te',skirt:'#07505d',text:'#fffaf0'},menu:{line:'#617c89',cap:'cr',skirt:'#a49a87',text:'#274858'}};
 const toneOf=k=>k==='move'||k==='look'?tones.move:k==='menus'?tones.menu:tones.act;
 const labels={wheel:'Ability wheel',move:'Move',look:'Look',dash:'Sprint / dash',pulse:'Pulse charge',jump:'Jump',spin:'Spin / hover',dive:'Crouch / slide / dive',use:'Interact',pause:'Pause',menus:'Menus',center:'Centre camera'};
 let uid='c';
 const url=n=>`url(#${uid}-${n})`;
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const n1=v=>Math.round(v*10)/10;
 const rect=(x,y,w,h,r,fill,stroke=ink,sw=2,extra='')=>`<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
 const circ=(x,y,r,fill,stroke=ink,sw=2,extra='')=>`<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
 const path=(d,fill='none',stroke=ink,sw=2,extra='')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
 const text=(x,y,s,size,fill=ink,anchor='middle',weight=800,extra='')=>`<text x="${n1(x)}" y="${n1(y)}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}" ${extra}>${esc(s)}</text>`;
 const grad=(id,...stops)=>`<linearGradient id="${uid}-${id}" x1=".25" y1="0" x2=".5" y2="1">${stops.map((c,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
 const radial=(id,...stops)=>`<radialGradient id="${uid}-${id}" cx=".42" cy=".34" r=".72">${stops.map((c,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="${c}"/>`).join('')}</radialGradient>`;
 const defs=()=>grad('cr','#fffef8','#e9dfcd')+grad('or','#ffab69','#f8761f')+grad('te','#36aebb','#0c7889')+
   grad('white','#ffffff','#f1ede3','#cfc8b9')+grad('dark','#4b6576','#2a4354','#1a2f3d')+grad('mid','#a9c4c6','#7fa3aa','#5b828d')+
   grad('black','#33495a','#152733')+grad('trig','#5a7383','#22394a')+grad('screen','#7fd0d8','#bfe6d8','#f6dca4')+radial('stick','#587283','#2c4555','#172a37')+radial('well','#0d1c27','#22394a');
 function rounded(pts,r=9){
   let d=`M${n1(pts[0][0])} ${n1(pts[0][1])}`;
   for(let i=1;i<pts.length;i++){
     const [x,y]=pts[i],next=pts[i+1];
     if(!next){d+=` L${n1(x)} ${n1(y)}`;break}
     const [px,py]=pts[i-1],a=Math.hypot(x-px,y-py),b=Math.hypot(next[0]-x,next[1]-y),k=Math.min(r,a/2,b/2);
     if(!k)continue;
     d+=` L${n1(x-(x-px)/a*k)} ${n1(y-(y-py)/a*k)} Q${n1(x)} ${n1(y)} ${n1(x+(next[0]-x)/b*k)} ${n1(y+(next[1]-y)/b*k)}`;
   }
   return d;
 }
 // A light casing keeps each line legible where it crosses the artwork.
 // The dot sits on the exact control the label describes.
 function leader(pts,tone,small){
   const d=rounded(pts,small?6:9),[x,y]=pts[pts.length-1];
   return path(d,'none',cream,small?4.6:6,'opacity=".92"')+path(d,'none',tone.line,small?1.8:2.4)+circ(x,y,small?3.4:5,tone.line,cream,small?1.4:2);
 }
 const caption=(x,y,anchor,title,sub,small)=>text(x,y,title,small?15.5:21,'#153348',anchor,small?800:850)+text(x,y+(small?14.5:21),sub,small?12.5:16.5,'#2b5c70',anchor,650);
 const width=(s,size)=>String(s).length*size*.56;
 const sheet=(cls,w,h,label,body)=>`<svg class="${cls}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg"><defs>${defs()}</defs><g font-family="Avenir Next,system-ui,sans-serif">${body}</g></svg>`;
 const place=(s,ox,oy,art)=>`<g transform="translate(${n1(ox)} ${n1(oy)}) scale(${s})">${art}</g>`;

 /* ---------- controllers (600 x 400 device space, centred on x=300) ---------- */
 function mirrored(start,segs){
   const m=([x,y])=>`${600-x} ${y}`,p=([x,y])=>`${x} ${y}`;
   let d='M'+p(start);
   for(const [a,b,c] of segs)d+=` C${p(a)} ${p(b)} ${p(c)}`;
   const ends=[start,...segs.map(s=>s[2])];
   d+=` L${m(ends[ends.length-1])}`;
   for(let i=segs.length-1;i>=0;i--)d+=` C${m(segs[i][1])} ${m(segs[i][0])} ${m(ends[i])}`;
   return d+'Z';
 }
 const flip=art=>`<g transform="matrix(-1 0 0 1 600 0)">${art}</g>`;
 function shell(d,fill,inner='',rim='#fff',glow=.55){
   const id=uid+'-body';
   return `<path d="${d}" transform="translate(0 9)" fill="#5f523c" opacity=".26"/><clipPath id="${id}"><path d="${d}"/></clipPath>`+path(d,url(fill),'none',0)+
     `<g clip-path="url(#${id})">${inner}<path d="${d}" transform="translate(0 3)" fill="none" stroke="${rim}" stroke-width="7" opacity="${glow}"/></g>`+path(d,'none',ink,3);
 }
 function stick(x,y,r,on){
   const teeth=`stroke-dasharray="${n1(r*.09)} ${n1(r*.09)}"`;
   return circ(x,y,r+4,url('well'),on?'#0c8c9e':ink,on?4:2)+circ(x,y,r-3,url('stick'),'#0e1e29',1.6)+circ(x,y,r-6,'none','#8ba3af',1.8,teeth+' opacity=".6"')+
     circ(x,y+1,r*.56,url('well'),'#6f8a98',1.3)+path(`M${n1(x-r*.42)} ${n1(y-r*.62)} Q${n1(x-r*.1)} ${n1(y-r*.86)} ${n1(x+r*.28)} ${n1(y-r*.7)}`,'none','#d5e4ea',2,'opacity=".5"');
 }
 function dpad(x,y,a,style='cross'){
   const w=a*.36,arrow=(dx,dy)=>{const cx=x+dx*a*.7,cy=y+dy*a*.7,t=a*.13;return `<path d="M${n1(cx+dx*t)} ${n1(cy+dy*t)} L${n1(cx-dx*t+dy*t*1.3)} ${n1(cy-dy*t+dx*t*1.3)} L${n1(cx-dx*t-dy*t*1.3)} ${n1(cy-dy*t-dx*t*1.3)}Z" fill="${style==='split'?'#7b8d97':'#9db4bf'}"/>`};
   const arrows=arrow(0,-1)+arrow(1,0)+arrow(0,1)+arrow(-1,0);
   if(style==='split'){ // Four separate pentagonal keys with an open centre.
     const one=`M${n1(x-w)} ${n1(y-a+4)} q0 -4 4 -4 h${n1(2*w-8)} q4 0 4 4 V${n1(y-w*1.25)} L${x} ${n1(y-w*.35)} L${n1(x-w)} ${n1(y-w*1.25)}Z`;
     return [0,90,180,270].map(r=>`<g transform="rotate(${r} ${x} ${y})">${path(one,url('cr'),'#5c717d',1.8)}</g>`).join('')+arrows;
   }
   const d=`M${n1(x-w)} ${n1(y-a+4)} q0 -4 4 -4 h${n1(2*w-8)} q4 0 4 4 V${n1(y-w)} H${n1(x+a-4)} q4 0 4 4 v${n1(2*w-8)} q0 4 -4 4 H${n1(x+w)} V${n1(y+a-4)} q0 4 -4 4 h${n1(8-2*w)} q-4 0 -4 -4 V${n1(y+w)} H${n1(x-a+4)} q-4 0 -4 -4 v${n1(8-2*w)} q0 -4 4 -4 H${n1(x-w)}Z`;
   return (style==='dish'?circ(x,y,a+7,url('well'),'#0e1e29',2):'')+path(d,url('trig'),'#0e1e29',1.8)+circ(x,y,w*.62,'#1a2f3d','#4b6576',1.2)+arrows;
 }
 const shapes={
   top:(x,y,t)=>path(`M${x} ${n1(y-t*1.05)} L${n1(x+t)} ${n1(y+t*.7)} H${n1(x-t)}Z`,'none','#25866f',2.4),
   right:(x,y,t)=>circ(x,y,n1(t*.92),'none','#c13f4d',2.4),
   bottom:(x,y,t)=>path(`M${n1(x-t*.78)} ${n1(y-t*.78)} l${n1(t*1.56)} ${n1(t*1.56)} m0 ${n1(-t*1.56)} l${n1(-t*1.56)} ${n1(t*1.56)}`,'none','#3b6fb5',2.6),
   left:(x,y,t)=>rect(x-t*.8,y-t*.8,t*1.6,t*1.6,1,'none','#a8568f',2.4)
 };
 const faceAt=(D,k)=>{const o=D.off;return {top:[D.face[0],D.face[1]-o],right:[D.face[0]+o,D.face[1]],bottom:[D.face[0],D.face[1]+o],left:[D.face[0]-o,D.face[1]]}[k]};
 function faces(D,type,bound){
   const letter={top:['Y','#f5c84d'],right:['B','#ff8d85'],bottom:['A','#8fdf9f'],left:['X','#86c8f5']};
   return ['top','right','bottom','left'].map(k=>{
     const [x,y]=faceAt(D,k),r=D.fr,on=!!bound[k];
     let art=circ(x,y+1.5,r+(on?3:1),on?'#f27a20':'#0e1e2955','none',0)+circ(x,y,r,url(type==='dualsense'?'cr':'black'),type==='dualsense'?'#5c717d':'#0e1e29',1.6);
     if(type==='dualsense')art+=shapes[k](x,y,r*.48);
     else if(type==='generic')art+=['top','right','bottom','left'].map(j=>{const q={top:[0,-1],right:[1,0],bottom:[0,1],left:[-1,0]}[j],s=j===k;return circ(x+q[0]*r*.46,y+q[1]*r*.46,s?r*.25:r*.14,s?'#ffb272':'#7f98a5','none',0)}).join('');
     else art+=text(x,y+r*.4,letter[k][0],n1(r*1.12),letter[k][1],'middle',850);
     return on?art:`<g opacity=".62">${art}</g>`;
   }).join('');
 }
 const plate=(d,x,y,label,key,size=13)=>path(d,url(key?'or':'trig'),ink,2.4)+text(x,y,label,size,key?'#2a1405':'#b9cad2','middle',850);
 function pill(x,y,w,h,on,rot=0){return `<g transform="rotate(${rot} ${x} ${y})">${rect(x-w/2,y-h/2,w,h,Math.min(w,h)/2,on?url('or'):url('black'),ink,1.8)}</g>`}
 const burger=(x,y,w,c)=>path(`M${x-w} ${y-w*.8} h${2*w} M${x-w} ${y} h${2*w} M${x-w} ${y+w*.8} h${2*w}`,'none',c,1.7);

 const pads={
   dualsense:{ls:[217,234],rs:[383,234],sr:33,dpad:[129,158],da:33,face:[471,158],off:31,fr:16,start:[423,92],
     art(b){
       const D=this,body=mirrored([300,63],[[[345,63],[390,63],[425,61]],[[468,56],[512,62],[529,98]],[[549,150],[570,232],[578,300]],[[584,350],[566,385],[535,385]],[[508,385],[497,358],[484,330]],[[470,300],[458,286],[426,286]],[[390,287],[345,287],[300,287]]]);
       const panel=mirrored([300,60],[[[340,60],[380,60],[404,60]],[[408,120],[408,160],[424,180]],[[446,200],[446,236],[455,262]],[[466,300],[486,345],[512,390]]]);
       const pad=mirrored([300,65],[[[340,65],[375,65],[397,66]],[[405,66],[407,72],[406,80]],[[404,112],[400,140],[395,160]],[[392,172],[385,175],[374,175]],[[350,176],[325,176],[300,176]]]);
       const trigL='M94 46 C92 26 102 12 124 11 C148 10 166 20 168 46Z',bumpL='M72 72 C74 50 92 43 124 42 C156 42 174 46 180 62 Q150 57 124 59 Q96 60 72 72Z';
       return plate(trigL,133,33,'L2',b.l2)+flip(plate(trigL,133,33,'',b.r2))+text(467,33,'R2',13,b.r2?'#2a1405':'#b9cad2')+
         plate(bumpL,128,55,'L1',b.l1,12)+flip(plate(bumpL,128,55,'',b.r1))+text(472,55,'R1',12,b.r1?'#2a1405':'#b9cad2')+
         shell(body,'white',path(panel,url('black'),'#0e1e29',2))+
         path(pad,url('white'),'#5c717d',2)+path('M196 82 C198 122 203 150 209 166 M404 82 C402 122 397 150 391 166','none','#36b7d6',3)+
         path('M222 72 H378','none','#fff',2.5,'opacity=".9"')+
         pill(177,92,9,22,false,-8)+pill(D.start[0],D.start[1],10,24,b.pause,8)+
         path('M284 205 h32','none','#5a7383',3)+circ(300,226,11,'#22394a','#5a7383',1.6)+path('M294 227 l6 -6 6 6 M296 226 v6 h8 v-6','none','#c9d8de',1.7)+pill(300,256,20,6,false)+
         dpad(...D.dpad,D.da,'split')+faces(D,'dualsense',b)+stick(...D.ls,D.sr,true)+stick(...D.rs,D.sr,true);
     }},
   xbox:{ls:[156,154],rs:[379,240],sr:32,dpad:[221,240],da:28,face:[446,154],off:32,fr:16.5,start:[334,152],
     art(b){
       const D=this,body=mirrored([300,74],[[[330,74],[350,66],[380,62]],[[430,56],[482,60],[508,88]],[[540,128],[566,230],[577,296]],[[587,354],[566,388],[532,386]],[[502,384],[486,354],[465,328]],[[448,306],[434,300],[408,300]],[[372,300],[336,300],[300,300]]]);
       const bridge=mirrored([300,60],[[[325,60],[345,60],[362,62]],[[356,92],[338,126],[300,126]]]);
       const trigL='M108 50 C106 24 118 9 140 8 C164 7 180 20 182 48Z',bumpL='M84 86 C88 60 112 46 146 43 C184 40 222 46 240 62 C216 58 184 58 154 62 C124 66 102 72 84 86Z';
       return plate(trigL,146,32,'LT',b.l2)+flip(plate(trigL,146,32,'',b.r2))+text(454,32,'RT',13,b.r2?'#2a1405':'#b9cad2')+
         plate(bumpL,156,57,'LB',b.l1,12)+flip(plate(bumpL,156,57,'',b.r1))+text(444,57,'RB',12,b.r1?'#2a1405':'#b9cad2')+
         shell(body,'dark',path(bridge,url('black'),'#0e1e29',2)+path('M70 210 C90 270 100 320 96 390 M530 210 C510 270 500 320 504 390','none','#0e1e29',2,'opacity=".35"'),'#c6dae3',.34)+
         circ(300,100,19,'#f3f7f5','#0e1e29',2)+path('M291 91 Q300 97 309 91 M289 110 Q295 101 300 98 Q305 101 311 110','none','#3b5568',3)+
         circ(266,152,10,url('black'),'#0e1e29',1.8)+rect(261,149,6,5,1,'none','#c9d8de',1.3)+rect(265,152,6,5,1,'#22394a','#c9d8de',1.3)+
         circ(D.start[0],D.start[1],b.pause?11:10,b.pause?url('or'):url('black'),'#0e1e29',1.8)+burger(...D.start,5,b.pause?'#2a1405':'#c9d8de')+pill(300,178,20,9,false)+
         dpad(...D.dpad,D.da,'dish')+faces(D,'xbox',b)+stick(...D.ls,D.sr,true)+stick(...D.rs,D.sr,true);
     }},
   generic:{ls:[219,236],rs:[381,236],sr:32,dpad:[139,156],da:30,face:[461,156],off:31,fr:16,start:[336,146],
     art(b){
       const D=this,body=mirrored([300,80],[[[330,80],[355,78],[380,70]],[[420,56],[476,56],[506,88]],[[542,130],[562,214],[573,284]],[[584,352],[566,382],[536,382]],[[506,382],[492,350],[472,322]],[[456,300],[440,294],[414,294]],[[376,294],[336,294],[300,294]]]);
       const trigL='M100 50 C98 26 110 11 134 10 C158 10 174 22 176 50Z',bumpL='M78 84 C82 58 104 46 138 44 C168 43 192 48 204 66 Q170 58 138 62 Q104 64 78 84Z';
       return plate(trigL,139,34,'L2',b.l2)+flip(plate(trigL,139,34,'',b.r2))+text(461,34,'R2',13,b.r2?'#2a1405':'#b9cad2')+
         plate(bumpL,140,58,'L1',b.l1,12)+flip(plate(bumpL,140,58,'',b.r1))+text(460,58,'R1',12,b.r1?'#2a1405':'#b9cad2')+
         shell(body,'mid','','#fff',.4)+circ(...D.dpad,48,'#ffffff24','#3f6470',1.5)+circ(...D.face,56,'#ffffff24','#3f6470',1.5)+
         path('M270 110 H330','none','#3f6470',4,'opacity=".7"')+pill(264,146,26,13,false)+pill(D.start[0],D.start[1],28,14,b.pause)+
         dpad(...D.dpad,D.da)+faces(D,'generic',b)+stick(...D.ls,D.sr,true)+stick(...D.rs,D.sr,true);
     }},
   deck:{ls:[111,149],rs:[489,149],sr:20,dpad:[49,149],da:21,face:[550,149],off:17,fr:10,start:[463,111],
     art(b){
       const D=this,body=mirrored([300,92],[[[370,92],[440,92],[510,92]],[[560,92],[587,108],[589,150]],[[591,190],[592,220],[587,262]],[[583,304],[566,320],[532,320]],[[500,320],[480,313],[452,313]],[[400,313],[350,313],[300,313]]]);
       const trigL='M30 82 C32 64 44 57 62 57 H92 Q101 58 102 82Z',bumpL='M13 104 C16 84 32 77 58 77 H112 Q124 78 126 94 H60 Q30 94 13 104Z';
       const track=x=>rect(x-29,206,58,58,9,url('black'),'#0e1e29',2)+rect(x-24,211,48,48,6,'none','#5a7383',1.2);
       return plate(trigL,68,74,'L2',b.l2,12)+flip(plate(trigL,68,74,'',b.r2))+text(532,74,'R2',12,b.r2?'#2a1405':'#b9cad2')+
         plate(bumpL,70,90,'L1',b.l1,10.5)+flip(plate(bumpL,70,90,'',b.r1))+text(530,90,'R1',10.5,b.r1?'#2a1405':'#b9cad2')+
         shell(body,'dark','','#c6dae3',.32)+
         rect(150,103,300,200,8,'#0c1821','#0e1e29',2)+rect(160,115,280,175,3,url('screen'),'none',0)+
         `<svg x="160" y="115" width="280" height="175" viewBox="0 0 280 175"><circle cx="240" cy="46" r="19" fill="#fff4cf"/><path d="M0 118 L48 78 88 104 140 62 196 108 238 84 280 112 V175 H0Z" fill="#3f98a2"/><path d="M0 146 Q70 112 150 140 T280 132 V175 H0Z" fill="#17606f"/><path d="M0 0 H120 L40 175 H0Z" fill="#fff" opacity=".13"/></svg>`+
         text(300,156,'STEAM DECK',17,'#123c4b','middle',850,'letter-spacing="2.4"')+
         track(102)+track(498)+pill(137,111,15,9,false)+pill(D.start[0],D.start[1],17,11,b.pause)+burger(D.start[0],D.start[1],3.2,b.pause?'#2a1405':'#c9d8de')+
         pill(84,284,32,10,false)+pill(516,284,22,10,false)+[511,516,521].map(x=>circ(x,284,1.3,'#c9d8de','none',0)).join('')+
         dpad(...D.dpad,D.da)+faces(D,'deck',b)+stick(...D.ls,D.sr,true)+stick(...D.rs,D.sr,true);
     }}
 };
 // One entry per physical control, resolved from the live controller preferences.
 const bindings=p=>{
   const b={ls:'move',rs:'look',dpad:'menus'};
   for(const [action,list] of Object.entries(JoelBindings.pad(p)))for(const i of list)b[SLOTS[i]]=action;
   return b;
 };
 const brief={wheel:'Wheel',pause:'Pause',jump:'Jump',spin:'Spin',pulse:'Pulse',dive:'Dive',dash:'Dash',use:'Use',center:'Center'};
 // Buttons the artwork has no label for are written out instead of drawn in a wrong place.
 function extras(type,prefs){
   const b=bindings(prefs),names=controlNames(type),out=['share','dup','ddown','dleft','dright','touch'].filter(s=>b[s]).map(s=>names[s]+': '+brief[b[s]]);
   return out.length?' · '+out.join(', '):'';
 }
 function controlNames(type){
   const ps=type==='dualsense',lt=type==='xbox',g=type==='generic';
   const f=ps?['Triangle','Circle','Cross','Square']:g?['Top button','Right button','Bottom button','Left button']:['Y','B','A','X'];
   return {l2:lt?'LT':g?'Left trigger':'L2',l1:lt?'LB':g?'Left bumper':'L1',r2:lt?'RT':g?'Right trigger':'R2',r1:lt?'RB':g?'Right bumper':'R1',top:f[0],right:f[1],bottom:f[2],left:f[3],pause:ps?'Options':g?'Start':'Menu',ls:'Left stick',rs:'Right stick',dpad:'D-pad',
     share:ps?'Create':g?'Select':'View',l3:'L3',r3:'R3',dup:'D-pad ↑',ddown:'D-pad ↓',dleft:'D-pad ←',dright:'D-pad →',touch:'Touchpad'};
 }
 const edges={dualsense:{l2:[96,30],l1:[78,60],in2:161},xbox:{l2:[110,30],l1:[91,72],in2:166},generic:{l2:[102,32],l1:[85,69],in2:165},deck:{l2:[34,68],l1:[19,91],in2:88}};
 function spread(ys,gap,lo,hi){
   const out=ys.slice();
   for(let i=0;i<out.length;i++)out[i]=Math.max(out[i],i?out[i-1]+gap:lo);
   for(let i=out.length-1;i>=0;i--)out[i]=Math.min(out[i],i===out.length-1?hi:out[i+1]-gap);
   return out;
 }
 function padWide(type,prefs){
   const D=pads[type],b=bindings(prefs),names=controlNames(type),deck=type==='deck',E=edges[type];
   const s=deck?1.17:1.04,ox=600-300*s,oy=deck?0:18,X=x=>ox+x*s,Y=y=>oy+y*s,P=([x,y])=>[X(x),Y(y)];
   if(b.dup==='wheel'){b.dpad='wheel';names.dpad='Hold D-pad ↑ + right stick'}
   const press=c=>b[c]?' · press: '+brief[b[c]]:'';
   const sub=c=>c==='l1'&&b.l3==='dash'&&b.l1==='dash'?names.l1+' or press left stick':c==='rs'?'Right stick'+(b.r3==='center'?' · press to center':press('r3')):c==='ls'&&!(b.l3==='dash'&&b.l1==='dash')?names.ls+press('l3'):names[c];
   let out='';
   const column=(items,side)=>{
     const list=items.filter(([c])=>b[c]).sort((p,q)=>p[1][p[1].length-1][1]-q[1][q[1].length-1][1]);
     const ys=spread(list.map(([,p])=>Y(p[p.length-1][1])),62,34,402),lx=side?(deck?978:948):(deck?222:252),bend=side?(deck?950:912):(deck?250:288);
     list.forEach(([c,p],i)=>{
       const far=P(p[p.length-1]);
       out+=leader([[lx+(side?-8:8),ys[i]],[bend+(side?16:-16),ys[i]],[bend-(side?14:-14),far[1]],...p.slice().reverse().map(P)].filter((q,j,a)=>!j||Math.hypot(q[0]-a[j-1][0],q[1]-a[j-1][1])>1),toneOf(b[c]))+caption(lx,ys[i]-3,side?'start':'end',labels[b[c]],sub(c));
     });
   };
   const f=k=>faceAt(D,k),r=D.fr+2,sr=D.sr+4,lt=f('left'),low=f('bottom')[1]+D.fr+(deck?7:11);
   // Each path is listed from the control outwards.
   const L=[['l2',[E.l2]],['l1',[E.l1]],['dpad',[[D.dpad[0]-D.da,D.dpad[1]]]]];
   if(!deck)L.push(['ls',[[D.ls[0]-sr,D.ls[1]]]]);
   column(L,0);
   column([['r2',[[600-E.l2[0],E.l2[1]]]],['r1',[[600-E.l1[0],E.l1[1]]]],['top',[[f('top')[0]+r,f('top')[1]]]],['right',[[f('right')[0]+r,f('right')[1]]]],['bottom',[[f('bottom')[0]+r,f('bottom')[1]]]],['left',[[lt[0],lt[1]+r],[lt[0],low]]]],1);
   const [px,py]=P(D.start),top=deck?40:20;
   if(b.pause)out+=leader([[px,top-12],[px,py-(deck?7:12)]],tones.act)+caption(px-11,top+3,'end',labels[b.pause],names.pause);
   if(deck){
     for(const [c,vx,ex,anchor] of [['ls',142,D.ls[0]+sr,'end'],['rs',458,D.rs[0]-sr,'start']])
       out+=leader([[X(vx),418],[X(vx),Y(D.ls[1])],[X(ex),Y(D.ls[1])]],tones.move)+caption(X(vx)+(anchor==='end'?-11:11),401,anchor,labels[b[c]],sub(c));
   }else{
     const [rx,ry]=P([D.rs[0],D.rs[1]+sr]);
     out+=leader([[rx,378],[rx,ry]],tones.move)+caption(rx-11,358,'end','Look',sub('rs'));
   }
   return sheet('diagram-wide',1200,440,`${titles[type]} controls diagram`,place(s,ox,oy,D.art(b))+out);
 }
 function padTall(type,prefs){
   const D=pads[type],b=bindings(prefs),names=controlNames(type),deck=type==='deck',E=edges[type];
   const s=deck?.66:.6,ox=200-300*s,oy=deck?46:70,X=x=>ox+x*s,Y=y=>oy+y*s,S=true;
   let out='';
   const top=(c,row,side)=>{
     if(!b[c])return;
     const t=labels[b[c]],w=Math.max(width(t,17.5),width(names[c],12.5)),step=deck&&row&&!side,y=16+row*36,tx=side?392:step?70:8,inner=side?392-w-5:8+w+5;
     const dx=step?117:row?E.l1[0]+3:E.in2,vx=X(side?600-dx:dx),ay=Y(step?E.l1[1]-8:row?E.l1[1]-(deck?3:5):E.l2[1]-(deck?8:16)),beyond=side?vx<inner:vx>inner;
     out+=leader([...(beyond?[[inner,y-4]]:[]),[vx,beyond?y-4:y+20],[vx,ay]],tones.act,S)+caption(tx,y,side?'end':'start',t,names[c],S);
   };
   top('l2',0,0);top('l1',1,0);top('r2',0,1);top('r1',1,1);
   const px=X(D.start[0]);
   const jog=deck?30:0; // The Deck's menu button sits directly under the R2 label.
   if(b.pause)out+=leader([[px-jog,6],...(deck?[[px-jog,42],[px,42]]:[]),[px,Y(D.start[1])-5]],tones.act,S)+caption(px-jog-6,16,'end',brief[b.pause],names.pause,S);
   const f=k=>faceAt(D,k),r=D.fr+2,sr=D.sr+4,first=deck?282:316,step=36;
   const stairs=items=>items.filter(([c])=>b[c]).sort((p,q)=>p[1]-q[1]).forEach(([c,vx,pts],i)=>{
     const y=first+i*step;
     out+=leader([[X(vx),y+13],...pts.map(([x,yy])=>[X(x),Y(yy)])],toneOf(b[c]),S)+caption(X(vx)-6,y,'end',labels[b[c]],names[c],S);
   });
   const right=['left','bottom','right'].map(k=>[k,f(k)[0],[[f(k)[0],f(k)[1]+r]]]),tx=f('top')[0]+(deck?32:62);
   right.push(['top',tx,[[tx,f('top')[1]],[f('top')[0]+r,f('top')[1]]]]);
   if(deck){
     right.push(['rs',458,[[458,D.rs[1]],[D.rs[0]-sr,D.rs[1]]]]);
     stairs([['ls',142,[[142,D.ls[1]],[D.ls[0]+sr,D.ls[1]]]]]);
   }else{
     stairs([['ls',D.ls[0],[[D.ls[0],D.ls[1]+sr]]],['dpad',D.dpad[0],[[D.dpad[0],D.dpad[1]+D.da]]]]);
     const rx=X(D.rs[0]);
     out+=leader([[rx,278],[rx,Y(D.rs[1]+sr)]],tones.move,S)+caption(rx-6,265,'end','Look',names.rs,S);
   }
   stairs(right);
   const wheel=inputNames(type,prefs).wheel;
   if(wheel!=='Not set'){
     out+=text(8,407,'Ability wheel',15.5,ink,'start')+
       text(8,423,'Hold '+wheel,Math.min(12.5,240/wheel.length),'#2b5c70','start')+
       text(8,438,'Aim with right stick',12.5,'#2b5c70','start');
   }
   return sheet('diagram-tall',400,446,`${titles[type]} controls diagram`,place(s,ox,oy,D.art(b))+out);
 }

 /* ---------- a complete 60% keyboard and a mouse ---------- */
 const board=[
   [['Esc',1,'pause'],...'1234567890-='.split('').map(k=>[k,1]),['Bksp',2]],
   [['Tab',1.5],['Q',1,'wheel'],['W',1,'move'],['E',1,'use'],...'RTYUIOP[]'.split('').map(k=>[k,1]),['\\',1.5]],
   [['Caps',1.75],['A',1,'move'],['S',1,'move'],['D',1,'move'],['F',1,'spin'],...'GHJKL;\''.split('').map(k=>[k,1]),['Enter',2.25]],
   [['Shift',2.25,'dash'],...'ZXCVBNM,./'.split('').map(k=>[k,1]),['Shift',2.75,'dash']],
   [['Ctrl',1.25,'dive'],['Meta',1.25],['Alt',1.25],['Space',6.25,'jump'],['Alt',1.25],['Fn',1.25],['Menu',1.25],['Ctrl',1.25,'dive']]
 ];
 const codes=[
   ['Escape',...'1234567890'.split('').map(k=>'Digit'+k),'Minus','Equal','Backspace'],
   ['Tab',...'QWERTYUIOP'.split('').map(k=>'Key'+k),'BracketLeft','BracketRight','Backslash'],
   ['CapsLock',...'ASDFGHJKL'.split('').map(k=>'Key'+k),'Semicolon','Quote','Enter'],
   ['ShiftLeft',...'ZXCVBNM'.split('').map(k=>'Key'+k),'Comma','Period','Slash','ShiftRight'],
   ['ControlLeft','','','Space','','','','ControlRight']
 ];
 const moving=new Set(['forward','left','back','right']);
 const keyRole=code=>{const a=JoelBindings.actionOf(code);return moving.has(a)?'move':a};
 function keyboardArt(x0,y0,u,custom=false){
   const g=u*.045,pad=u*.22,big=u>40;
   let art=`<rect x="${n1(x0-pad)}" y="${n1(y0-pad+u*.16)}" width="${n1(15*u+2*pad)}" height="${n1(5*u+2*pad)}" rx="${n1(u*.3)}" fill="#5f523c" opacity=".28"/>`+
     rect(x0-pad,y0-pad,15*u+2*pad,5*u+2*pad,n1(u*.28),url('dark'),ink,big?3:2)+rect(x0-pad+2.5,y0-pad+2.5,15*u+2*pad-5,5*u+2*pad-5,n1(u*.24),'none','#9fb8c4',1.2,'opacity=".55"')+rect(x0-g,y0-g,15*u+2*g,5*u+2*g,n1(u*.12),'#0f202c','none',0);
   board.forEach((row,j)=>{let x=x0;for(const [i,[name,w,fixed]] of row.entries()){
     const k=custom?keyRole(codes[j][i]):fixed,t=k?toneOf(k):null,kx=x+g,ky=y0+j*u+g,kw=w*u-2*g,kh=u-2*g,side=u*.075,lip=u*.15,word=name.length>1;
     art+=rect(kx,ky,kw,kh,n1(u*.13),t?t.skirt:'#9d9482','#0b1922',big?1.2:.8)+rect(kx+side,ky+u*.03,kw-2*side,kh-lip,n1(u*.11),t?url(t.cap):url('cr'),'none',0)+
       path(`M${n1(kx+side+u*.12)} ${n1(ky+u*.075)} H${n1(kx+kw-side-u*.12)}`,'none','#fff',big?1.5:.9,`opacity="${t?.5:.95}"`)+
       text(kx+kw/2,ky+(kh-lip)/2+u*(word?.12:.15),name,n1(u*(t?(word?.3:.42):(word?.25:.33))),t?t.text:'#4b606c','middle',t?850:700);
     x+=w*u;
   }});
   return art;
 }
 // 150 x 270 mouse centred on x=0, top at y=0.
 function mouseArt(custom=false){
   const on=i=>!custom&&i!==1?i<3:!!JoelBindings.actionOf('Mouse'+i),side=i=>custom&&on(i)?rect(-83,i===4?92:122,14,26,6,url('or'),'#0b1922',1.8):'';
   const body='M0 0 C46 0 70 26 73 84 C75 122 77 152 75 186 C72 240 44 270 0 270 C-44 270 -72 240 -75 186 C-77 152 -75 122 -73 84 C-70 26 -46 0 0 0Z';
   const right='M4 3 C44 4 66 28 69 84 L70 112 Q36 122 4 122Z';
   return `<path d="${body}" transform="translate(0 9)" fill="#5f523c" opacity=".28"/>`+path(body,url('white'),ink,3)+
     side(3)+side(4)+path(right,url(on(2)?'or':'white'),'#0b1922',1.8)+`<g transform="scale(-1 1)">${path(right,url(on(0)?'or':'white'),'#0b1922',1.8)}</g>`+
     path('M14 12 C40 15 55 34 59 66 M-14 12 C-40 15 -55 34 -59 66','none','#fff',2.4,'opacity=".55"')+
     rect(-11,34,22,50,11,url(custom&&on(1)?'or':'black'),'#0b1922',2)+rect(-6,42,12,34,6,url('trig'),'#0b1922',1.2)+[50,57,64,71].map(y=>path(`M-4 ${y} h8`,'none','#a9bfca',1.4)).join('')+
     path('M-75 150 C-60 156 -60 196 -71 212 M75 150 C60 156 60 196 71 212','none','#8f8878',1.8)+path('M-34 250 Q0 262 34 250','none','#fff',3,'opacity=".8"')+
     // Four-way movement mark: the whole mouse steers the camera.
     circ(0,190,31,url('te'),'#07505d',2)+path('M0 170 V210 M-20 190 H20 M-5.500 175 L0 169.500 5.500 175 M-5.500 205 L0 210.500 5.500 205 M-15 184.500 L-20.500 190 -15 195.500 M15 184.500 L20.500 190 15 195.500','none','#fffaf0',2.8);
 }
 // Changed bindings can be anywhere, so the lit keys are matched to a list instead of leader lines.
 function keyList(){
   const n=a=>JoelBindings.keyNames(a).join(' or ')||'Not set';
   return [['Pause',n('pause')],['Jump / double jump',n('jump')],['Spin / hover',n('spin')],['Pulse charge',n('pulse')==='Not set'?'Not set':'Hold '+n('pulse')],
     ['Crouch / slide / dive',n('dive')],['Sprint / dash',n('dash')],['Interact',n('use')],['Move',moveNames().replace(/ \/ /g,' or ')],
     ['Look','Move mouse'],['Ability wheel',n('wheel')==='Not set'?'Not set':'Hold '+n('wheel')+' + mouse'],['Restart area',n('restart')]];
 }
 function customSheet(tall){
   const cols=tall?2:4,x0=tall?12:32,y0=tall?172:308,cw=tall?192:290,step=tall?31:48,size=tall?12.5:17.5;
   const list=keyList().map(([title,keys],i)=>{
     const x=x0+(i%cols)*cw,y=y0+Math.floor(i/cols)*step;
     return text(x,y,title,tall?15:20,'#153348','start',850)+text(x,y+(tall?13.5:20),keys,n1(Math.min(size,(cw-14)/(keys.length*.56))),'#2b5c70','start',700);
   }).join('');
   const art=tall?keyboardArt(12.5,16,25,true)+place(.27,366,344,mouseArt(true)):keyboardArt(32,14,50,true)+place(1,1000,4,mouseArt(true));
   return sheet(tall?'diagram-tall':'diagram-wide',tall?400:1200,tall?446:440,'Keyboard and mouse controls: '+keyList().map(p=>p.join(' ')).join(', '),art+list);
 }
 function keyboardWide(){
   if(!JoelBindings.isDefaultKeys())return customSheet(false);
   const u=50,x0=32,y0=106,K=x=>x0+x*u,R=y=>y0+y*u,edge=u*.09,by=R(5)+24,A=tones.act,cy=412;
   // Lines travel through the gaps between keys, never across another legend.
   let out=leader([[K(.5),64],[K(.5),R(0)+edge]],A)+caption(K(0),30,'start','Pause','Esc')+
     leader([[K(2),64],[K(2),R(1)+edge]],A)+caption(K(1.55),30,'start','Ability wheel','Hold Q + mouse')+
     leader([[K(5.4),64],[K(5.4),71],[K(3),71],[K(3),R(1)+edge]],tones.move)+caption(K(5.4),30,'middle','Move','WASD / arrows')+
     leader([[K(7.6),64],[K(7.6),82],[K(4),82],[K(4),R(1)+edge]],A)+caption(K(7.1),30,'start','Interact','E')+
     leader([[K(10),64],[K(10),94],[K(5),94],[K(5),R(1)],[K(5.5),R(1)],[K(5.5),R(2)+edge]],A)+caption(K(9.6),30,'start','Spin / hover','F or left click')+
     leader([[K(.625),cy-20],[K(.625),R(5)-edge*1.8]],A)+caption(K(0),cy,'start','Crouch / slide / dive','Ctrl')+
     leader([[K(5.4),cy-20],[K(5.4),by-6],[K(1.25),by-6],[K(1.25),R(4)-edge*1.8]],A)+caption(K(5.1),cy,'start','Sprint / dash','Shift')+
     leader([[K(9.2),cy-20],[K(9.2),R(5)-edge*1.8]],A)+caption(K(8.9),cy,'start','Jump / double jump','Space');
   const mx=1000,my=92;
   out+=leader([[mx-44,64],[mx-44,my+40]],A)+caption(mx-22,30,'end','Spin / hover','Left click')+
     leader([[mx+44,64],[mx+44,my+40]],A)+caption(mx+22,30,'start','Pulse charge','Hold right click')+
     leader([[mx,cy-20],[mx,my+226]],tones.move)+caption(mx,cy,'middle','Look','Move mouse');
   return sheet('diagram-wide',1200,440,'Keyboard and mouse controls',keyboardArt(x0,y0,u)+place(1,mx,my,mouseArt())+out);
 }
 function keyboardTall(){
   if(!JoelBindings.isDefaultKeys())return customSheet(true);
   const u=25,x0=12.5,y0=72,K=x=>x0+x*u,R=y=>y0+y*u,e=2.5,A=tones.act,S=true,cy=238;
   let out=leader([[K(.5),38],[K(.5),R(0)+e]],A,S)+caption(8,18,'start','Pause','Esc',S)+
     leader([[K(2),38],[K(2),R(1)+e]],A,S)+caption(58,18,'start','Ability wheel','Hold Q + mouse',S)+
     leader([[172,38],[172,43],[K(3),43],[K(3),R(1)+e]],tones.move,S)+caption(164,18,'start','Move','WASD',S)+
     leader([[231,38],[231,52],[K(4),52],[K(4),R(1)+e]],A,S)+caption(218,18,'start','Interact','E',S)+
     leader([[306,38],[306,57],[K(5),57],[K(5),R(1)],[K(5.5),R(1)],[K(5.5),R(2)+e]],A,S)+caption(286,18,'start','Spin / hover','F or left click',S)+
     leader([[K(.625),cy-14],[K(.625),R(5)-5]],A,S)+caption(8,cy,'start','Crouch / slide / dive','Ctrl',S)+
     leader([[200,cy-14],[200,R(5)+13],[K(1.25),R(5)+13],[K(1.25),R(4)-5]],A,S)+caption(188,cy,'start','Sprint / dash','Shift',S)+
     leader([[324,cy-14],[324,R(5)+13],[K(9.5),R(5)+13],[K(9.5),R(5)-5]],A,S)+caption(312,cy,'start','Jump','Space',S);
   const mx=200,my=272,s=.6;
   out+=leader([[132,300],[mx-26,300]],A,S)+caption(126,299,'end','Spin / hover','Left click',S)+
     leader([[268,300],[mx+26,300]],A,S)+caption(274,299,'start','Pulse charge','Hold right click',S)+
     leader([[268,my+190*s],[mx+19,my+190*s]],tones.move,S)+caption(274,my+190*s-1,'start','Look','Move mouse',S);
   return sheet('diagram-tall',400,446,'Keyboard and mouse controls',keyboardArt(x0,y0,u)+place(s,mx,my,mouseArt())+out);
 }

 /* ---------- touch: a phone showing the game's own on-screen layout ---------- */
 const T={stick:[88,217],pause:[583,46],cols:[456,515,574],rows:[186,245],r:25};
 function phoneArt(){
   const knob=(x,y,label,fill,color='#fff')=>circ(x,y+3,T.r,'#07385999','none',0)+circ(x,y,T.r,fill,'#fff',2.6)+text(x,y+4.5,label,13,color,'middle',850);
   const [a,b,c]=T.cols,[r1,r2]=T.rows;
   return `<rect x="0" y="9" width="640" height="300" rx="42" fill="#5f523c" opacity=".28"/>`+rect(0,0,640,300,42,url('dark'),ink,3)+rect(4,4,632,292,38,'none','#9fb8c4',1.4,'opacity=".6"')+
     `<svg x="13" y="13" width="614" height="274" viewBox="13 13 614 274"><rect x="13" y="13" width="614" height="274" rx="30" fill="${url('screen')}"/><clipPath id="${uid}-scr"><rect x="13" y="13" width="614" height="274" rx="30"/></clipPath><g clip-path="url(#${uid}-scr)"><circle cx="398" cy="72" r="26" fill="#fff4cf"/><path d="M0 190 L92 120 168 168 262 98 372 178 470 128 640 196 V300 H0Z" fill="#5fb0b4"/><path d="M0 232 Q160 176 330 220 T640 206 V300 H0Z" fill="#2b7f8a"/></g></svg>`+
     rect(20,112,8,76,4,'#0b1922','none',0)+
     circ(...T.stick,49,'#0a3559b0','#fff',3)+circ(...T.stick,40,'none','#ffffff40',6)+circ(T.stick[0],T.stick[1]+3,23,'#1278a9','none',0)+circ(...T.stick,23,url('cr'),'#fff',1.5)+
     circ(a,131,19,'#103c67','#ff972d',3)+circ(a,131,11,'none','#fff',5,'stroke-dasharray="14 3"')+circ(a,131,4,'#ff972d')+
     knob(a,r1,'Use','#103c67')+knob(b,r1,'Dive','#103c67')+knob(c,r1,'Dash','#103c67')+knob(a,r2,'Pulse','#103c67')+knob(b,r2,'Spin','#007597')+knob(c,r2,'Jump','#ffbc21','#18365a')+
     circ(...T.pause,17,'#113c63','#fff',2.6)+path(`M${T.pause[0]-4} ${T.pause[1]-6} v12 M${T.pause[0]+4} ${T.pause[1]-6} v12`,'none','#fff',3.4)+
     rect(182,122,212,62,31,'#0b3040d9','#fff',2)+path('M203 153 h-9 m4 -5 l-5 5 5 5 M373 153 h9 m-4 -5 l5 5 -5 5','none','#8ee6ee',2.6)+text(288,150,'Swipe to look',17,'#fff','middle',850)+text(288,169,'anywhere on screen',12.5,'#c9e8ec','middle',650);
 }
 function touchWide(){
   const s=1,ox=272,oy=70,X=x=>ox+x*s,Y=y=>oy+y*s,A=tones.act,[a,b,c]=T.cols,[r1,r2]=T.rows,r=T.r+1;
   const out=leader([[240,Y(217)],[X(T.stick[0]-49),Y(217)]],tones.move)+caption(232,Y(214),'end','Move','Left joystick')+
     leader([[X(a),20],[X(a),Y(111)]],A)+caption(X(a)-11,31,'end','Ability wheel','Drag, release')+
     leader([[X(a-149),20],[X(a-149),Y(66)],[X(a-42),Y(66)],[X(a-42),Y(r1)],[X(a-r),Y(r1)]],A)+caption(X(a-160),31,'end','Interact','Use')+
     leader([[X(b),20],[X(b),Y(r1-r)]],A)+caption(X(b)+11,31,'start','Crouch / slide / dive','Dive')+
     leader([[944,Y(46)],[X(T.pause[0]+18),Y(46)]],A)+caption(952,Y(43),'start','Pause','Pause button')+
     leader([[944,Y(r1)],[X(c+r),Y(r1)]],A)+caption(952,Y(r1-3),'start','Sprint / dash','Dash')+
     leader([[944,Y(r2)],[X(c+r),Y(r2)]],A)+caption(952,Y(r2-3),'start','Jump / double jump','Jump')+
     leader([[X(a),424],[X(a),Y(r2+r)]],A)+caption(X(a)-11,405,'end','Pulse charge','Hold Pulse, release to fire')+
     leader([[X(b),424],[X(b),Y(r2+r)]],A)+caption(X(b)+11,405,'start','Spin / hover','Spin');
   return sheet('diagram-wide',1200,440,'Touch controls diagram',place(s,ox,oy,phoneArt())+out);
 }
 function touchTall(){
   const s=.605,ox=6,oy=112,X=x=>ox+x*s,Y=y=>oy+y*s,A=tones.act,[a,b,c]=T.cols,[r1,r2]=T.rows,r=T.r+1,S=true;
   const up=(x,row,y,t,n)=>leader([[X(x),6+row*34],[X(x),Y(y)]],A,S)+caption(X(x)-6,17+row*34,'end',t,n,S);
   const down=(row,pts,t,n)=>leader([[X(pts[0][0]),335+row*32],...pts.map(([x,y])=>[X(x),Y(y)])],A,S)+caption(X(pts[0][0])-6,322+row*32,'end',t,n,S);
   const out=up(T.pause[0],0,T.pause[1]-18,'Pause','Pause button')+up(b,1,r1-r,'Crouch / slide / dive','Dive')+up(a,2,111,'Ability wheel','Drag, release')+
     leader([[X(214),74],[X(214),Y(70)],[X(a-42),Y(70)],[X(a-42),Y(r1)],[X(a-r),Y(r1)]],A,S)+caption(X(214)-6,85,'end','Interact','Use',S)+
     down(0,[[a,r2+r]],'Pulse charge','Hold, release')+down(1,[[b,r2+r]],'Spin / hover','Spin')+down(2,[[c,r2+r]],'Jump / double jump','Jump')+down(3,[[608,r2+r],[608,r1],[c+r,r1]],'Sprint / dash','Dash')+
     leader([[X(88),335],[X(88),Y(217+50)]],tones.move,S)+caption(X(88)+6,322,'start','Move','Left joystick',S);
   return sheet('diagram-tall',400,446,'Touch controls diagram',place(s,ox,oy,phoneArt())+out);
 }
 function render(type,prefs){
   const pair=type==='keyboard'?[keyboardWide,keyboardTall]:type==='touch'?[touchWide,touchTall]:[()=>padWide(pads[type]?type:'generic',prefs),()=>padTall(pads[type]?type:'generic',prefs)];
   return pair.map((draw,i)=>{uid='controls-'+'wt'[i];return draw()}).join('');
 }
 window.JoelControls={controlNames,buttonName,moveNames,extras,devices,titles,identify,inputNames,render};
})();
