// Diagram selection is presentation only; it never remaps an input.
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
 const fill='#18364d',stroke='#496479',cream='#fff0d9',accent='#087f94',orange='#fc812c';
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const rect=(x,y,w,h,r=9,col=fill,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${col}" stroke="${stroke}" stroke-width="1.6" ${extra}/>`;
 const dot=(x,y,r,col=fill,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="${stroke}" stroke-width="1.7" ${extra}/>`;
 const text=(x,y,s,size=16,col=cream,anchor='middle',weight=750)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${col}" font-weight="${weight}" text-anchor="${anchor}" dominant-baseline="middle">${esc(s)}</text>`;
 const line=(d,col=stroke,w=2)=>`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
 const stick=(x,y)=>dot(x,y,29,'#122c3e')+dot(x,y,22,'#254c64')+dot(x,y,14,'#365c72','stroke-dasharray="2 2"');
 const dpad=(x,y)=>`<path d="M${x-10} ${y-27} h20 v17 h17 v20 h-17 v17 h-20 v-17 h-17 v-20 h17Z" fill="#17374c" stroke="#59768a" stroke-width="2" stroke-linejoin="round"/>`+dot(x,y,4,'#4a687e');
 const small=(x,y,label,w=50)=>rect(x-w/2,y-11,w,22,9,'#18364d')+text(x,y+1,label,12);
 function face(cx,cy,ps,generic=false){
   const p=[[0,-28,ps?'△':generic?'↑':'Y'],[28,0,ps?'○':generic?'→':'B'],[0,28,ps?'×':generic?'↓':'A'],[-28,0,ps?'□':generic?'←':'X']];
   return p.map(([x,y,t],i)=>dot(cx+x,cy+y,16,'#17364b')+text(cx+x,cy+y+1,t,ps?21:16,ps?'#e9f2f1':['#edc85a','#ee8b87','#91d2ad','#8ccae5'][i])).join('');
 }
 function shell(type){
   const ps=type==='dualsense',deck=type==='deck',xbox=type==='xbox',generic=type==='generic';
   if(deck){
     const A={move:[311,199],look:[689,165],dash:[307,104],pulse:[310,86],jump:[690,257],shoulderJump:[693,104],spin:[693,86],faceSpin:[662,228],dive:[718,229],use:[690,201],pause:[721,150]};
     let art=rect(255,92,490,274,38,'#162d40')+rect(272,108,456,241,30,'#203e55')+rect(355,119,290,189,12,'#102639')+rect(366,130,268,166,5,'#1f5a68')+
       `<path d="M366 272 L470 182 L535 247 L634 155 L634 296 L366 296Z" fill="#4c8b95" opacity=".55"/>`+text(500,212,'JOELBOT',29,'#fff0d9')+
       rect(274,76,77,21,8,'#233b50')+rect(649,76,77,21,8,'#233b50')+small(307,104,'L1',54)+small(693,104,'R1',54)+stick(311,199)+stick(689,165)+dpad(306,265)+face(690,228,false)+rect(287,309,42,39,7,'#142b3b')+rect(671,309,42,39,7,'#142b3b')+small(721,150,'≡',25)+small(280,150,'≡',25)+text(500,330,'STEAM DECK',14,'#99b6c4');
     A.look=[689,165];A.use=[690,200];return {art,A};
   }
   const move=xbox?[369,191]:[430,260],look=[570,260],faceXY=[633,191],dpadXY=xbox?[431,260]:[367,191];
   const col=ps?'#e9e2d1':xbox?'#233d53':'#c4cfcc';
   const outline=`<path d="M407 109 Q447 91 500 106 Q553 91 593 109 L652 118 Q685 125 697 164 L722 269 Q746 344 721 362 Q690 384 663 352 L602 291 Q560 310 500 310 Q440 310 398 291 L337 352 Q310 384 279 362 Q254 344 278 269 L303 164 Q315 125 348 118 Z" fill="${col}" stroke="#567180" stroke-width="3"/>`;
   let art=rect(329,90,90,29,14,'#203f55')+rect(581,90,90,29,14,'#203f55')+
     rect(338,110,71,21,7,'#214559')+rect(591,110,71,21,7,'#214559')+outline+
     (ps?`<path d="M419 119 L455 128 L545 128 L581 119 Q574 184 543 211 L543 301 L457 301 L457 211 Q426 184 419 119Z" fill="#20394b"/>`+rect(452,135,96,51,10,'#344d60')+
       line('M452 134 H548','#3db3c6',3)+line('M452 187 H548','#3db3c6',3):rect(468,137,64,27,14,'#1b3b50')+text(500,150,xbox?'X':'●',14,cream))+
     small(373,124,ps?'L1':'LB',58)+small(627,124,ps?'R1':'RB',58)+small(373,97,ps?'L2':'LT',58)+small(627,97,ps?'R2':'RT',58)+
     stick(...move)+stick(...look)+dpad(...dpadXY)+face(...faceXY,ps,generic)+small(550,192,ps?'≡':'≡',32)+small(450,192,ps?'⋮':'□',32);
   return {art,A:{move,look,dash:[373,124],pulse:[373,97],jump:[633,219],shoulderJump:[627,124],spin:[627,97],faceSpin:[605,191],dive:[661,191],use:[633,163],pause:[550,192]}};
 }
 function inputNames(type,prefs){
   const ps=type==='dualsense',xbox=type==='xbox'||type==='deck';
   const a=ps?'Cross':xbox?'A':'Bottom face',b=ps?'Circle':xbox?'B':'Right face',x=ps?'Square':xbox?'X':'Left face',y=ps?'Triangle':xbox?'Y':'Top face';
   const sl=ps||type==='deck',L1=sl?'L1':xbox?'LB':'Left bumper',R1=sl?'R1':xbox?'RB':'Right bumper',L2=sl?'L2':xbox?'LT':'Left trigger',R2=sl?'R2':xbox?'RT':'Right trigger';
   return {move:'Left stick',look:'Right stick / R3',dash:L1+' / L3'+(prefs.shoulder&&prefs.square?' / '+x:''),pulse:L2,jump:prefs.shoulder?R1+' / '+a:a,spin:prefs.shoulder?R2:x+' / '+R2,dive:b,use:y,pause:ps?'Options':xbox?'Menu':'Pause'};
 }
 const items=[['move','Move'],['dash','Sprint / dash'],['pulse','Hold & release pulse'],['pause','Pause'],['jump','Jump / double jump'],['spin','Spin / hover'],['dive','Crouch / slide / dive'],['use','Interact'],['look','Look / centre camera']];
 function diagram(type,prefs){
   const {art,A}=shell(type),keys=inputNames(type,prefs),left=['move','dash','pulse','pause'],right=['jump','spin','dive','use','look'];
   const actions=Object.fromEntries(items);
   const anchor=k=>k==='jump'&&prefs.shoulder&&A.shoulderJump?A.shoulderJump:k==='spin'&&!prefs.shoulder&&A.faceSpin?A.faceSpin:A[k];
   // Sort by actual physical anchor height so individual leader lines do not
   // share one trunk or needlessly cross. A drawn dot marks each endpoint.
   const marker=(k,y,side)=>{
     const [ax,ay]=anchor(k),lx=side===0?220:780,mid=side===0?246:754,end=side===0?ax-13:ax+13;
     const path=`M${lx} ${y} H${mid} L${end} ${ay} H${ax}`;
     return line(path,'#307c8e',1.7)+dot(ax,ay,4,orange)+text(side===0?18:790,y-10,actions[k],15,'#153348','start',800)+text(side===0?18:790,y+9,keys[k],13,'#326578','start',650);
   };
   const order=ks=>ks.slice().sort((a,b)=>anchor(a)[1]-anchor(b)[1]);
   let callouts=order(left).map((k,i)=>marker(k,92+i*82,0)).join('')+order(right).map((k,i)=>marker(k,64+i*70,1)).join('');
   return `<svg viewBox="0 0 1000 410" role="img" aria-label="${esc(titles[type]||type)} controls diagram" xmlns="http://www.w3.org/2000/svg"><g font-family="Avenir Next,system-ui,sans-serif">${art}${callouts}</g></svg>`;
 }
 function keycap(x,y,w,label){return rect(x,y,w,39,7,'#21465c')+text(x+w/2,y+20,label,14)}
 function keyboard(){
   let k='';
   for(let i=0;i<4;i++)k+=keycap(38+i*44,48,40,['W','A','S','D'][i]);
   const rows=[['SPACE','Jump / double jump'],['SHIFT','Sprint / dash'],['CTRL','Crouch / slide / dive / pound'],['F','Spin / hover'],['E','Interact'],['ESC','Pause']];
   rows.forEach(([name,label],i)=>{const y=102+i*47;k+=keycap(38,y,176,name)+text(232,y+20,label,16,'#143b4f','start')});
   k+=text(232,68,'Move (or arrow keys)',16,'#143b4f','start');
   let mouse=`<rect x="610" y="112" width="120" height="210" rx="60" fill="#e1e5d9" stroke="#49697b" stroke-width="3"/>`+line('M670 112 V184 H730 M610 184 H670','#537686',2)+rect(661,133,18,41,9,'#28495d')+text(670,350,'Mouse look',18,'#143c50')+line('M708 155 H757 V130 H770','#267a8b',2)+text(780,128,'Right click: Pulse',17,'#153348','start')+text(780,150,'Hold, release to fire',13,'#326578','start')+line('M632 155 H573 V101 H554','#267a8b',2)+text(550,99,'Left click: Spin',16,'#153348','end');
   return `<svg viewBox="0 0 1000 410" role="img" aria-label="Keyboard and mouse controls" xmlns="http://www.w3.org/2000/svg"><g font-family="Avenir Next,system-ui,sans-serif">${k}${mouse}</g></svg>`;
 }
 function touch(){
   let art=rect(250,69,500,270,32,'#18384a')+rect(270,86,460,236,12,'#d5e7d9')+dot(342,251,47,'#9fb7b2')+dot(342,251,24,'#416a76')+text(342,251,'⇄',20)+dot(680,211,30,orange)+text(680,211,'Jump',13)+dot(616,240,29,'#23758b')+text(616,240,'Spin',13)+dot(688,277,27,'#2f6479')+text(688,277,'Dive',13)+dot(558,280,26,'#386d7e')+text(558,280,'Dash',12)+dot(615,308,24,'#487283')+text(615,308,'Use',12)+dot(685,149,27,'#287894')+text(685,149,'Pulse',12)+small(700,106,'Ⅱ',30)+text(480,164,'Swipe to look',19,'#21465b')+line('M445 174 H520','#4b7987',3)+text(174,239,'Move',17,'#153348')+line('M199 239 H288','#267a8b',2)+text(795,149,'Hold pulse',16,'#153348','start')+line('M716 149 H784','#267a8b',2)+text(795,210,'Jump / double',16,'#153348','start')+line('M712 210 H784','#267a8b',2);
   return `<svg viewBox="0 0 1000 410" role="img" aria-label="Mobile touch controls" xmlns="http://www.w3.org/2000/svg"><g font-family="Avenir Next,system-ui,sans-serif">${art}</g></svg>`;
 }
 window.JoelControls={devices,titles,identify,inputNames,render(type,prefs){return type==='keyboard'?keyboard():type==='touch'?touch():diagram(type,prefs)}};
})();
