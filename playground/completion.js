'use strict';
// Splash Heights completion screen. game.js starts it from the Summit launch. This file owns the real-time
// clock, the board and its particles. It never touches the player: game.js only reads `scale` to slow the
// fixed simulation steps to a stop, so the flight resumes on the exact step it paused on.
(()=>{
  // Beats of "One Last Cannonball" v2, seconds from the title. Must match COMPLETION in park-score.js.
  const STAMP=2.51,COUNT=3.34,BAR=1.6675,TALLIED=10.01,CELEBRATE=11.68,CHORD=15.01;
  const SKIP_FROM=2.95,READY=TALLIED+.2,EXTRA=.60,FADE=1.08+EXTRA,BLACK=1.25+EXTRA,BLACK_HOLD=.30,CLEAR=1.45+EXTRA+BLACK_HOLD,HOLD=1.20;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const glide=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10)};
  const back=x=>{x=clamp(x)-1;return 1+x*x*(2.9*x+1.9)};
  const ICON={
    coins:'<circle cx="16" cy="16" r="13" fill="#ffb009" stroke="#fff3b0" stroke-width="2.5"/><path d="M16 7.5l2.5 5.6 6 .6-4.5 4 1.3 6L16 20.6l-5.300 3.100 1.300-6-4.500-4 6-.6z" fill="#fff6bd"/>',
    upgrades:'<path d="M16 2.500l11.500 6.700v13.600L16 29.500 4.500 22.800V9.200z" fill="#00a7a0" stroke="#c4fff2" stroke-width="2.500" stroke-linejoin="round"/><path d="M13.300 9h5.400v4.300H23v5.400h-4.300V23h-5.400v-4.300H9v-5.400h4.300z" fill="#fff"/>',
    secrets:'<path d="M16 2l4.200 9.800L30 16l-9.800 4.200L16 30l-4.200-9.800L2 16l9.800-4.200z" fill="#ff6fa3" stroke="#ffe3ee" stroke-width="2.200" stroke-linejoin="round"/><circle cx="16" cy="16" r="3.200" fill="#fff"/>'
  };
  const ROWS=[
    {id:'coins',label:'Coins collected',from:COUNT,to:COUNT+2*BAR},
    {id:'upgrades',label:'Upgrades unlocked',from:COUNT+2*BAR,to:COUNT+3*BAR},
    {id:'secrets',label:'Secrets found',from:COUNT+3*BAR,to:TALLIED}
  ];
  const STYLE=`
body.finale :is(header,footer,#pause,#fps,#version,#pad-hint,#camera-control,#land-title,#splash-title,#scout-hint,#objective-compass,.touch,output){display:none!important}
#finale{position:fixed;inset:0;z-index:9;overflow:hidden;outline:0;color:#fff;font-family:"Avenir Next",system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent;
  --u:min(1vw,1.78dvh);--safe-r:max(3.6vw,env(safe-area-inset-right));--safe-b:max(4.5dvh,env(safe-area-inset-bottom))}
#finale[hidden]{display:none}
#finale.leaving{pointer-events:none}
#finale.leaving::after{content:"";position:absolute;inset:0;z-index:1;background:black;opacity:var(--black,0)}
#finale canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;cursor:default}
#finale .board{position:absolute;right:var(--safe-r);top:max(5dvh,env(safe-area-inset-top));bottom:var(--safe-b);width:50vw;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:1.6dvh}
#finale h2{position:relative;margin:auto 0;font:italic 1000 calc(10.4*var(--u))/.84 "Avenir Next",system-ui,sans-serif;letter-spacing:-.045em;text-align:center;text-transform:uppercase;rotate:-4deg}
#finale h2 .line{display:block;white-space:nowrap;position:relative;padding-right:.07em}
#finale h2 .line b{display:inline-block;font-weight:inherit;color:#ffed65;-webkit-text-stroke:.09em #043b74;paint-order:stroke fill;text-shadow:0 .07em #0473be,0 .13em #043b74;will-change:transform}
#finale h2 .low b{color:#fff}#finale h2 .low b:nth-child(6){margin-left:.05em}
#finale .wash{position:absolute;inset:4% -9% 24%;background:linear-gradient(172deg,#3ff7f0,#00aed8 58%,#076bd1);border:.035em solid #fff;border-radius:58% 42% 52% 48%/62% 44% 56% 38%;transform-origin:0 60%;box-shadow:0 .06em #043b74,-.34em -.2em 0 -.3em #65f9ff,.36em -.33em 0 -.36em #fff}
#finale .stamp{position:relative;display:inline-block;margin-top:.1em;padding:.1em .3em .13em .24em;font:italic 1000 .72em/.86 Impact,Haettenschweiler,"Arial Black",sans-serif;letter-spacing:-.015em;color:#fff7dd;-webkit-text-stroke:.07em #3a1310;paint-order:stroke fill;text-shadow:.045em .07em #3a1310;will-change:transform}
#finale .stamp::before{content:"";position:absolute;inset:0;z-index:-1;clip-path:polygon(0 9%,95% 0,100% 47%,96% 93%,4% 100%,1.500% 55%);background:linear-gradient(#c92a14,#ff5a1b 62%,#ffb02a)}
#finale ul{list-style:none;margin:0;padding:0;width:100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:calc(1.1*var(--u))}
#finale li{position:relative;text-align:center;padding:calc(2.500*var(--u)) .3em calc(1.200*var(--u));border-radius:calc(1.900*var(--u));border:2px solid #fff6;background:linear-gradient(#17507ee0,#082645ec);box-shadow:0 4px 0 #04213f99;will-change:transform}
#finale li svg{position:absolute;left:50%;top:calc(-2*var(--u));width:calc(4.200*var(--u));height:calc(4.200*var(--u));translate:-50% 0;overflow:visible;filter:drop-shadow(0 2px 0 #052342)}
#finale .num{display:block;font-weight:900;font-size:calc(4.500*var(--u));line-height:1;letter-spacing:-.045em;font-variant-numeric:tabular-nums;white-space:nowrap;will-change:transform}
#finale .num i{font-style:normal;font-size:.62em;color:#a9d8ea;letter-spacing:-.02em}
#finale .label{display:block;margin-top:.35em;font-weight:750;font-size:max(11px,calc(1.260*var(--u)));line-height:1.15;color:#e4f7ff}
#finale .note{display:block;min-height:1.200em;margin-top:.15em;font-weight:700;font-size:max(10.500px,calc(1.050*var(--u)));line-height:1.200;color:#8fd3e4}
#finale li.full{border-color:#ffe07a;background:linear-gradient(#94620fe8,#3e2a12f0);box-shadow:0 4px 0 #2a1905aa,0 0 calc(2.400*var(--u)) #ffc93c70}
#finale li.full .num{color:#ffe15c}#finale li.full .num i{color:#ffe9a8}#finale li.full .note{color:#ffe9a8}
#finale .foot{position:relative;width:100%;min-height:max(48px,calc(5.400*var(--u)));display:flex;align-items:center;justify-content:flex-end;gap:14px}
#finale .all{margin-right:auto;font:italic 1000 calc(2.200*var(--u))/1 "Avenir Next",system-ui,sans-serif;letter-spacing:-.03em;color:#ffe15c;-webkit-text-stroke:.14em #3e2408;paint-order:stroke fill}
#finale .skip{position:absolute;right:4px;font:700 max(13px,calc(1.400*var(--u)))/1 system-ui;color:#d5f2fb;text-shadow:0 1px 3px #021a33}
#finale button{position:relative;min-height:max(48px,calc(5.400*var(--u)));padding:0 1.150em;border-radius:99px;border:3px solid #fff;background:#ffd255;color:#0a3052;font:900 max(18px,calc(2.300*var(--u)))/1 "Avenir Next",system-ui,sans-serif;letter-spacing:-.02em;box-shadow:0 5px 0 #b06a08,0 10px 22px #02152d80;cursor:pointer;touch-action:manipulation}
#finale button:hover{background:#ffe07a}
#finale button:active{transform:translateY(3px)!important;box-shadow:0 2px 0 #b06a08}
#finale button:focus-visible,body.pad #finale button:focus{outline:4px solid #46f3f0;outline-offset:4px}
#finale button kbd{display:inline-block;margin:0 0 0 .55em;padding:.24em .5em;border:0;border-radius:.5em;background:#0a3052;color:#ffe9a8;box-shadow:none;font:800 .56em/1 system-ui;vertical-align:.16em}
#finale button[hidden],#finale .all[hidden]{display:none}
@media(pointer:coarse){body:not(.pad) #finale button kbd{display:none}}
#finale .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media(max-aspect-ratio:1/1){
  #finale{--u:min(1.780vw,1dvh)}
  #finale .board{left:4vw;right:4vw;width:auto;top:46dvh;gap:1.200dvh}
  #finale h2{font-size:calc(8.800*var(--u))}
  #finale ul{gap:2vw}
  #finale li{padding:calc(3*var(--u)) 2px calc(1.300*var(--u));border-radius:14px}
  #finale .num{font-size:calc(4.500*var(--u))}
  #finale .foot{justify-content:center}#finale .skip{right:auto}
  #finale .foot:has(.all:not([hidden])){justify-content:space-between}
}`;

  globalThis.createCompletion=()=>{
    if(!document.body||typeof document.createElement!=='function')return null;
    const calm=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
    const compact=globalThis.matchMedia?.('(pointer:coarse),(max-width:720px)').matches;
    let ui=null,phase='idle',t=0,age=0,out=0,armed=0,hooks=null,rows=[],everything=false,done=new Set();
    const bits=[],LIMIT=compact?110:200;
    const view={t:0,cam:0,side:0,dim:0,pose:0,thrust:0,hit:0,cheer:0,
      get departing(){return phase==='leave'},get out(){return out},get revealing(){return out>=BLACK}};
    const sfx=(name,q)=>globalThis.joelAudio?.finale?.(name,q);
    const put=(e,key,value)=>{const c=e._c??={};if(c[key]!==value){c[key]=value;e.style[key]=value}};

    function build(){
      const style=document.createElement('style');style.textContent=STYLE;document.head.append(style);
      const root=document.createElement('section');
      root.id='finale';root.hidden=true;root.tabIndex=-1;
      root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Splash Heights complete');
      const word=(text,cls)=>'<span class="line '+cls+'">'+[...text].map(c=>'<b>'+c+'</b>').join('')+'</span>';
      root.innerHTML='<canvas aria-hidden="true"></canvas><div class="board"><h2 aria-hidden="true"><span class="wash"></span>'+
        word('Splash','top')+word('Heights','low')+'<span class="stamp">Complete!</span></h2><ul aria-hidden="true">'+
        ROWS.map(r=>'<li><svg viewBox="0 0 32 32">'+ICON[r.id]+'</svg><span class="num"><b>0</b><i>/0</i></span><span class="label">'+r.label+'</span><span class="note"></span></li>').join('')+
        '</ul><div class="foot"><span class="all" hidden>Everything found!</span><span class="skip" aria-hidden="true"></span><button type="button" hidden>Continue?<kbd></kbd></button></div></div><p class="sr" role="status"></p>';
      document.body.append(root);
      const $=q=>root.querySelector(q);
      ui={root,canvas:$('canvas'),wash:$('.wash'),letters:[...root.querySelectorAll('h2 .line b')],stamp:$('.stamp'),board:$('.board'),
        cards:[...root.querySelectorAll('li')].map(li=>({li,num:li.querySelector('.num'),got:li.querySelector('.num b'),of:li.querySelector('.num i'),note:li.querySelector('.note')})),
        all:$('.all'),skip:$('.skip'),go:$('button'),key:$('kbd'),said:$('.sr')};
      ui.pen=ui.canvas.getContext('2d');
      ui.go.onclick=e=>{e.stopPropagation();api.confirm()};
      root.addEventListener('pointerdown',e=>{if(!ui.go.contains(e.target)){e.preventDefault();api.skip()}});
      root.addEventListener('contextmenu',e=>e.preventDefault());
    }
    // Layout centre, unaffected by the animated transforms.
    function spot(e){
      let x=e.offsetWidth/2,y=e.offsetHeight/2;
      for(let n=e;n&&n!==ui.root;n=n.offsetParent){x+=n.offsetLeft;y+=n.offsetTop}
      return [x,y];
    }
    function burst(kind,x,y,n,{speed=260,up=0,spread=Math.PI*2,aim=-Math.PI/2,size=6,life=.9,colors=['#fff']}={}){
      if(calm)n=Math.ceil(n/4);
      const unit=Math.min(innerWidth,innerHeight*1.78)/1280;
      for(let i=0;i<n&&bits.length<LIMIT;i++){
        const a=aim+(Math.random()-.5)*spread,v=speed*unit*(.45+.75*Math.random());
        bits.push({kind,x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-up*unit,g:(kind==='spark'?240:980)*unit,age:0,
          life:life*(.7+.6*Math.random()),size:Math.max(2.5,size*unit*(.7+.7*Math.random())),turn:Math.random()*6.3,spin:(Math.random()-.5)*14,color:colors[i%colors.length]});
      }
    }
    function ring(x,y,size,color,life=.55){if(bits.length<LIMIT)bits.push({kind:'ring',x,y,vx:0,vy:0,g:0,age:0,life,size,turn:0,spin:0,color})}
    function paint(dt){
      const {canvas,pen}=ui,ratio=Math.min(devicePixelRatio||1,1.5),w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      else if(bits.length||ui.dirty)pen.clearRect(0,0,w,h);
      ui.dirty=bits.length>0;
      for(let i=bits.length-1;i>=0;i--){
        const b=bits[i];b.age+=dt;
        if(b.age>=b.life||b.y>innerHeight+30){bits[i]=bits[bits.length-1];bits.pop();continue}
        b.vy+=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.turn+=b.spin*dt;
        const u=b.age/b.life,r=b.size*(b.kind==='ring'?.25+Math.sqrt(u):1-.55*u*u);
        pen.setTransform(ratio,0,0,ratio,b.x*ratio,b.y*ratio);
        pen.globalAlpha=b.kind==='ring'?(1-u)*(1-u):1-u*u*u;
        if(b.kind==='ring'){
          pen.strokeStyle=b.color;pen.lineWidth=Math.max(1.500,7*(1-u));pen.beginPath();pen.arc(0,0,r,0,6.2832);pen.stroke();
        }else if(b.kind==='coin'){
          const flat=Math.max(.16,Math.abs(Math.cos(b.turn)));
          pen.fillStyle='#c97500';pen.beginPath();pen.ellipse(0,0,r*flat+1.200,r+1.200,0,0,6.2832);pen.fill();
          pen.fillStyle=flat>.8?'#fff0a0':'#ffc21f';pen.beginPath();pen.ellipse(0,0,r*flat,r,0,0,6.2832);pen.fill();
        }else if(b.kind==='drop'){
          pen.rotate(Math.atan2(b.vy,b.vx));pen.fillStyle=b.color;pen.beginPath();pen.ellipse(0,0,r*1.500,r*.8,0,0,6.2832);pen.fill();
        }else{
          pen.rotate(b.turn);pen.fillStyle=b.color;pen.beginPath();
          if(b.kind==='plus'){const q=r*.34;pen.rect(-q,-r,2*q,2*r);pen.rect(-r,-q,2*r,2*q)}
          else if(b.kind==='chip')pen.rect(-r,-r*.45,2*r,r*.9);
          else for(let k=0;k<8;k++){const a=k*Math.PI/4,d=k%2?r*.36:r*1.300;pen[k?'lineTo':'moveTo'](d*Math.cos(a),d*Math.sin(a))}
          pen.fill();
        }
      }
      pen.setTransform(1,0,0,1,0,0);pen.globalAlpha=1;
    }
    const WATER=['#fff','#9ef6ff','#2fd3f0','#ffed65'];
    // One-shots on the board clock. A skipped beat is marked as played, so nothing arrives late.
    function beat(id,at,play){
      if(t<at||done.has(id))return;
      done.add(id);if(t-at<.3)play();
    }
    function tally(r,card,i){
      const u=clamp((t-r.from)/(r.to-r.from-.42));
      const value=r.got<=3?Math.floor(r.got*u+1e-6):Math.floor(r.got*(1-(1-u)**1.350)+1e-6);
      if(value!==r.shown){
        const grew=value>r.shown;r.shown=value;card.got.textContent=value;
        if(grew&&u<1.01&&t<r.to){
          r.bump=t;
          // A big step can cover several coins. One sound and one small batch per window, whatever the total.
          if(t-r.rang>.085){
            r.rang=t;
            const [x,y]=spot(card.li);
            if(r.id==='coins'){burst('coin',x,y-10,compact?2:4,{speed:330,up:240,spread:2.300,size:9,life:1.250});sfx('coin',value/Math.max(1,r.got))}
            else if(r.id==='upgrades'){burst('plus',x,y,compact?9:16,{speed:300,size:9,life:.9,colors:['#c4fff2','#1fd8c8','#fff']});ring(x,y,card.li.offsetWidth*.6,'#7dfff0');sfx('upgrade',value)}
            else{burst('spark',x,y,compact?9:16,{speed:230,size:9,life:1.250,colors:['#ffe3ee','#ff6fa3','#c79bff']});ring(x,y,card.li.offsetWidth*.6,'#ffa9ca');sfx('secret',value)}
          }
        }
      }
      const jump=Math.exp(-11*Math.max(0,t-r.bump)),land=t>=r.to-.38?Math.exp(-9*(t-r.to+.38)):0;
      const enter=back((t-COUNT+.62-i*.13)/.42);
      put(card.li,'opacity',String(clamp((t-COUNT+.62-i*.13)/.16)));
      put(card.li,'transform','translateY('+((1-enter)*46).toFixed(1)+'px) scale('+(1+.045*land).toFixed(3)+')');
      put(card.num,'transform','translateY('+(-5*jump).toFixed(1)+'px) scale('+(1+.2*jump+.13*land).toFixed(3)+')');
      beat('sum'+r.id,r.to-.38,()=>{
        if(!r.full){sfx('settle',i);return}
        const [x,y]=spot(card.li);
        ring(x,y,card.li.offsetWidth*.95,'#ffe15c',.7);burst('spark',x,y,compact?10:20,{speed:380,size:9,life:1.050,colors:['#ffe15c','#fff','#ffb02a']});sfx('full',i);
      });
      if(t>=r.to-.38){
        if(r.full&&!card.li.classList.contains('full'))card.li.classList.add('full');
        if(card.note.textContent!==r.note)card.note.textContent=r.note;
      }
    }
    function board(){
      const {letters,wash,stamp}=ui;
      const flow=glide((t-.05)/.62);
      put(wash,'transform','scale('+flow.toFixed(3)+','+(.35+.65*back((t-.12)/.7)).toFixed(3)+')');
      letters.forEach((b,i)=>{
        const at=i<6?.16+i*.065:.68+(i-6)*.06,u=clamp((t-at)/.4),v=back(u);
        // After landing a slow swell runs through the word, and a taller one on the last chord.
        const swell=calm||u<1?0:1.600*Math.sin(t*2.100-i*.42)+9*Math.exp(-5*Math.abs(t-CHORD-.045*i));
        put(b,'opacity',u>0?'1':'0');
        put(b,'transform','translateY('+((1-v)*150-swell).toFixed(1)+'%) scale('+(.35+.65*v).toFixed(3)+') rotate('+((1-v)*(i%2?26:-22)).toFixed(1)+'deg)');
      });
      const hit=(t-STAMP)/.13;
      put(stamp,'opacity',hit>-1?'1':'0');
      // It arrives fast and large, meets the board on the beat, then rocks to rest.
      const over=t<STAMP?3.300*(1-clamp(hit+1))**1.400:-.16*Math.exp(-13*(t-STAMP))*Math.cos(34*(t-STAMP));
      put(stamp,'transform','scale('+(1+over).toFixed(3)+') rotate('+(t<STAMP?-9*(1-clamp(hit+1)):2.600*Math.exp(-9*(t-STAMP))*Math.sin(30*(t-STAMP))).toFixed(2)+'deg)');
      const knock=t>=STAMP&&!calm?Math.exp(-10*(t-STAMP)):0;
      put(ui.board,'transform',knock>.01?'translate('+(7*knock*Math.sin(71*t)).toFixed(1)+'px,'+(9*knock*Math.cos(58*t)).toFixed(1)+'px)':'none');
      beat('open',.02,()=>sfx('open'));
      beat('splash',.36,()=>{const [x,y]=spot(letters[2]);burst('drop',x,y,compact?16:30,{speed:470,up:160,size:8,life:1,colors:WATER});sfx('splash',0)});
      beat('heights',.92,()=>{const [x,y]=spot(letters[9]);burst('drop',x,y,compact?16:30,{speed:470,up:160,size:8,life:1,colors:WATER});sfx('splash',1)});
      beat('stamp',STAMP,()=>{
        const [x,y]=spot(stamp),w=stamp.offsetWidth;
        ring(x,y,w*.85,'#fff');ring(x,y,w*.6,'#ffb02a',.4);
        for(const side of [-1,1])burst('chip',x+side*w*.42,y,compact?9:18,{speed:560,aim:side<0?Math.PI*1.080:-.08*Math.PI,spread:1.500,size:8,life:.85,colors:['#ff5a1b','#ffb02a','#fff7dd']});
        burst('drop',x,y+8,compact?8:18,{speed:520,up:120,size:8,life:.9,colors:WATER});sfx('stamp');
      });
      rows.forEach((r,i)=>tally(r,ui.cards[i],i));
      beat('party',CELEBRATE,()=>{
        const [x,y]=spot(ui.stamp),gold=everything?['#ffe15c','#fff','#ffb02a']:WATER;
        for(const side of [-1,1])burst(everything?'coin':'drop',x+side*innerWidth*.2,innerHeight*.98,compact?18:34,{speed:820,up:330,spread:.95,size:9,life:1.700,colors:gold});
        burst('spark',x,y,compact?8:16,{speed:430,size:10,life:1.200,colors:gold});sfx('finish',everything?1:0);
      });
      beat('chord',CHORD,()=>{const [x,y]=spot(letters[3]);ring(x,y,ui.board.offsetWidth*.6,'#ffed65',.9);burst('spark',x,y+20,compact?10:20,{speed:520,size:10,life:1.400,colors:['#fff','#ffed65','#46f3f0']})});
      const pad=document.body.classList.contains('pad'),touch=!pad&&globalThis.matchMedia?.('(pointer:coarse)').matches;
      const words=t>=SKIP_FROM&&t<READY?(pad?'Cross':touch?'Tap':'Enter')+' · Skip count':'';
      if(ui.skip.textContent!==words)ui.skip.textContent=words;
      if(t>=READY){
        const key=pad?'Cross':'Enter';if(ui.key.textContent!==key)ui.key.textContent=key;
        if(ui.go.hidden){
          ui.go.hidden=false;ui.all.hidden=!everything;armed=Math.max(armed,age+.4);
          ui.said.textContent='Splash Heights complete. '+rows.map(r=>r.total?r.label+' '+r.got+' of '+r.total+'.':r.label+' 0 of 0. '+r.note+'.').join(' ')+' Continue?';
          ui.go.focus({preventScroll:true});
        }
        const pop=back((t-READY)/.36),pulse=calm?0:.024*Math.sin((t-CELEBRATE)*Math.PI*2/(BAR/2));
        put(ui.go,'transform','scale('+(pop*(1+(t>CELEBRATE?pulse:0))).toFixed(3)+')');
        put(ui.all,'transform','scale('+pop.toFixed(3)+') rotate(-3deg)');
      }
    }
    // Unskipped board age, never the tally or simulation clock. A weak
    // nozzle coughs twice, then relights just before the bottom of the dip.
    function hover(dt){
      const u=(age-15)%47;
      const h=view.hover;
      if(phase==='leave'){
        if(h)h.weight=1-ease(out/.32);
        return;
      }
      if(calm||age<15||u>=1.65){view.hover=null;return}
      const pulse=(a,b,c,d)=>ease((u-a)/(b-a))*(1-ease((u-c)/(d-c)));
      const v=view.hover??={weight:1};
      v.side=Math.floor((age-15)/47)%2?1:-1;
      v.cut=.64*pulse(0,.046,.09,.15)+.94*pulse(.15,.22,.50,.61);
      v.fire=pulse(.51,.60,.7,.95);
      v.dip=pulse(.13,.64,.64,1.03)-.23*pulse(.82,1.05,1.05,1.43);
      v.roll=pulse(.11,.55,.56,.98)-.54*pulse(.75,1.02,1.03,1.47);
      v.brace=pulse(.22,.48,.65,1.14);
      v.look=pulse(.09,.33,.54,.89);
      if(u-dt<.035&&u>=.035&&u<.17)sfx('sputter');
      if(u-dt<.54&&u>=.54&&u<.74)sfx('relight');
    }
    function close(){
      view.hover=null;
      phase='idle';hooks=null;bits.length=0;out=0;
      Object.assign(view,{cam:0,side:0,dim:0,pose:0,thrust:0,hit:0,cheer:0});
      document.body.classList.remove('finale');
      if(!ui)return;
      if(ui.root.contains(document.activeElement))document.activeElement.blur();
      ui.root.hidden=true;ui.root.classList.remove('leaving');
      ui.root.style.removeProperty('--black');
    }
    const api={
      // Keep input through the reveal and the extra clear view of the toy.
      get active(){return phase!=='idle'},
      get waiting(){return phase==='show'},
      get ready(){return phase==='show'&&t>=READY&&age>=armed},
      get time(){return t},
      view,
      // Multiplier for simulated time. Exactly zero while the board is up.
      get scale(){
        if(phase==='show')return (1-clamp((t-.2)/.9))**2.200;
        // Defer the ramp through the extra takeoff time. The world is already
        // moving under the reveal, with the same flight budget at picture zero.
        return phase==='leave'?ease((out-EXTRA-HOLD-.4)/(CLEAR-EXTRA-.45)):1;
      },
      start(stats,onContinue){
        if(phase!=='idle')return false;
        if(!ui)build();
        // Jump To starts at the opaque sample before wind and the clear hold.
        if(stats.canyonReveal){
          phase='leave';t=age=0;out=BLACK;view.fromCheer=0;
          put(ui.canvas,'opacity','0');put(ui.board,'opacity','0');
          ui.go.hidden=true;ui.said.textContent='';
          ui.root.classList.add('leaving');ui.root.style.setProperty('--black','1');
          document.body.classList.add('finale');ui.root.hidden=false;
          onContinue();return true;
        }
        phase='show';t=age=out=armed=0;hooks={onContinue};done=new Set();bits.length=0;
        rows=ROWS.map(r=>{
          const {got,total}=stats[r.id],full=total>0&&got>=total;
          return {...r,got,total,full,shown:0,bump:-9,rang:-9,note:full?'All found!':!total?'None in this area yet':total-got+' to find'};
        });
        for(const r of rows)if(r.id==='upgrades'&&r.total)r.note=r.full?'All unlocked!':r.total-r.got+' to unlock';
        everything=rows.some(r=>r.total)&&rows.every(r=>!r.total||r.full);
        rows.forEach((r,i)=>{const c=ui.cards[i];c.li.classList.remove('full');c.got.textContent='0';c.of.textContent='/'+r.total;c.note.textContent=''});
        ui.go.hidden=ui.all.hidden=true;ui.said.textContent=ui.skip.textContent='';
        put(ui.canvas,'opacity','1');put(ui.board,'opacity','1');ui.root.classList.remove('leaving');
        document.body.classList.add('finale');ui.root.hidden=false;ui.root.focus({preventScroll:true});
        board();return true;
      },
      // Real seconds. game.js stops calling this while paused, which also suspends the music clock.
      tick(dt){
        if(phase==='idle'||!(dt>0))return;
        // Don't let stage construction or a slow frame swallow the launch or the cut.
        if(phase==='leave')dt=Math.min(.05,dt);
        age+=dt;t+=dt;hover(dt);
        const swing=glide((t-.1)/2.050);
        view.t=age;view.hit=t>=STAMP&&!calm?Math.exp(-9*(t-STAMP)):0;
        view.cheer=ease((t-CELEBRATE+.12)/.3)*(1-ease((t-CELEBRATE-.75)/.7))+ease((t-CHORD+.12)/.3)*(1-ease((t-CHORD-.9)/.8));
        if(phase==='show'){
          view.cam=swing;view.side=glide(t/.62);view.dim=ease((t-.35)/1.300);view.pose=ease((t-.3)/1.100);view.thrust=ease(t/.12)*(1-.42*ease((t-1.100)/1.200));
          board();
        }else{
          // Present frame zero under exactly one opaque sample, even at uneven rates.
          out=out<BLACK&&out+dt>=BLACK-1e-9?BLACK:out+dt;
          const gone=ease(out/.32);
          put(ui.canvas,'opacity',(1-gone).toFixed(3));
          put(ui.board,'opacity',(1-gone).toFixed(3));put(ui.board,'transform','translateX('+(gone*gone*60).toFixed(1)+'px) scale('+(1-.05*gone).toFixed(3)+')');
          view.cheer=view.fromCheer*(1-ease(out/.24));
          // Quench the results hover, then one short kick on the Continue beat.
          view.thrust=.58*(1-ease(out/.18))+2.85*ease((out-.40)/.055)*(1-ease((out-.61)/.16));
          if(out+1e-9>=CLEAR+HOLD){close();return}
          if(out>BLACK)globalThis.joelAudio?.canyonWind?.(CLEAR+HOLD-out);
          const black=out<BLACK?ease((out-FADE)/(BLACK-FADE)):1-ease((out-BLACK-BLACK_HOLD)/(CLEAR-BLACK-BLACK_HOLD));
          ui.root.style.setProperty('--black',black.toFixed(5));
        }
        paint(Math.min(dt,.05));
      },
      // Finish the count now. Never continues, even when pressed twice in a row.
      skip(){
        if(phase!=='show'||t<SKIP_FROM||t>=READY)return false;
        t=READY;armed=age+.55;
        for(const r of rows)done.add('sum'+r.id);
        board();sfx(everything?'full':'settle',2);return true;
      },
      confirm(){
        if(api.skip()||!api.ready)return false;
        phase='leave';out=0;view.fromCheer=view.cheer;ui.root.classList.add('leaving');
        globalThis.joelAudio?.departure?.();
        sfx('go');hooks.onContinue?.();return true;
      },
      focus(){(ui.go.hidden?ui.root:ui.go).focus({preventScroll:true})},
      cancel(){if(phase!=='idle')close()}
    };
    return api;
  };
})();
