// Local presentation only; target ownership stays with the existing objective HUD.
(() => {
  const ns='http://www.w3.org/2000/svg',px=3.5,tau=2*Math.PI,r2d=180/Math.PI;
  const compass=document.querySelector('#objective-compass'),strip=compass.querySelector('.compass-strip'),
    pin=compass.querySelector('.compass-marker'),header=document.querySelector('header');
  const word=['N','E','S','W'];
  // Build the palette once, then write only when its quantised step changes.
  // Half-fill runs from the same base gold to the old strongest dark gold.
  const shadeSteps=64,shadePalette=[];
  for(let i=0;i<=shadeSteps;i++){
    const k=i/shadeSteps;
    shadePalette.push('rgb('+Math.round(255-80*k)+','+Math.round(197-82*k)+','+Math.round(88-68*k)+')');
  }
  // North is -Z, east +X; the same bearing convention as the objective HUD arrow.
  const mod=(a,n)=>(a%n+n)%n;
  const get=(name,attrs)=>{
    const elem=document.createElementNS(ns,name);
    for(const k in attrs)elem.setAttribute(k,attrs[k]);
    return elem;
  };
  for(let degrees=-65;degrees<=425;degrees+=5){
    const cardinal=degrees%90===0;
    const x=degrees*px;
    strip.append(get('path',{d:'M'+x+' 5v'+(cardinal?7:degrees%30===0?15:10),class:degrees%10!==0?'minor':'major'}));
    if(cardinal){
      const label=get('text',{x,y:26});label.textContent=word[mod(degrees/90,4)];strip.append(label);
    }
  }
  let seen=-1,shown=false,pinned=false,lastHeading=NaN,lastMarker=NaN,lastAlt='',lastShade=-1,inZone=false,side=0,level=0;
  let standing=NaN,lastX=NaN,lastZ=NaN,offset=0;
  // Observe only HUD/layout changes, never force layout from the render loop.
  function layout(){
    const h=header.getBoundingClientRect(),w=innerWidth,c=Math.min(420,w*.89);
    // Reserve the expanded visor through its last pixel and recoil. Keep
    // heading and marker positions stable through a run of pickups.
    const top=h.left+2.16*h.width+12>(w-c)/2?Math.ceil(h.bottom+8):0;
    if(top!==offset){offset=top;compass.style.setProperty('--compass-clear',top+'px')}
  }
  addEventListener('resize',layout,{passive:true});
  if(globalThis.ResizeObserver)new ResizeObserver(layout).observe(header);
  layout();
  function clear(){
    seen=-1;lastX=lastZ=standing=NaN;level=side=0;
    if(shown){shown=false;compass.setAttribute('hidden','')}
    if(inZone){inZone=false;compass.removeAttribute('data-zone')}
  }
  globalThis.joelObjectiveCompass = {
    clear,
    draw(enabled,heading,target,x,y,z,airborne,reset,zone=false){
      if(!enabled){if(shown)clear();return}
      if(!shown){compass.removeAttribute('hidden');shown=true}
      if(zone!==inZone){inZone=zone;compass.toggleAttribute('data-zone',zone)}
      if(reset!==seen){standing=y;seen=reset;lastX=lastZ=NaN;level=side=0}
      if(!airborne||!Number.isFinite(standing))standing=y;
      if(Number.isFinite(heading)){
        const low=Math.round(mod(heading*r2d,360)*px*4)/4;
        if(low!==lastHeading){lastHeading=low;strip.setAttribute('transform','translate('+(-low)+' 0)')}
      }
      if(!target||!Number.isFinite(target.x)||!Number.isFinite(target.z)||!Number.isFinite(heading)){
        if(pinned){pin.style.display='none';pinned=false;lastX=lastZ=NaN;level=side=0}
        return;
      }
      if(!pinned){pin.style.display='';pinned=true}
      if(!Number.isFinite(lastX)||Math.abs(target.x-lastX)+Math.abs(target.z-lastZ)>1.4){
        level=side=0;lastX=target.x;lastZ=target.z;
      }
      const dx=target.x-x,dz=target.z-z;
      // At the target itself keep the marker centred instead of letting
      // small position noise make an ill-defined bearing spin behind you.
      const delta=dx*dx+dz*dz<.32*.32?0:mod(Math.atan2(dx,-dz)-heading+Math.PI,tau)-Math.PI;
      const degrees=delta*r2d;
      // Choose the nearer edge behind the player; keep the selected side
      // inside a narrow rear seam deadband so it doesn't chatter at 180°.
      if(Math.abs(degrees)<173||!side)side=Math.sign(degrees);
      const edge=Math.abs(degrees)>56;
      const marker=Math.round((edge?side*196:degrees*px)*4)/4;
      if(marker!==lastMarker){pin.setAttribute('transform','translate('+marker+' 0)');lastMarker=marker}
      // A sloped platform's authored topAt uses world coordinates; h is
      // the flat-platform top. A bare x/z coordinate has *no* height.
      const floor=target.topAt ? target.topAt(target.x,target.z) :
        (Number.isFinite(target.y)?target.y:target.h);
      const known=Number.isFinite(floor);
      const diff=known?floor-standing:0,magnitude=Math.abs(diff);
      // A small supported-height dead band avoids seam/stair chatter;
      // altitude stays measured from the last support throughout a jump.
      if(!known||magnitude<.19)level=0;
      else if(magnitude>.34)level=Math.sign(diff);
      else if(level*diff<0)level=0;
      const t=level?Math.max(0,Math.min(1,(magnitude-.26)/7.24)):0;
      const shade=Math.round(shadeSteps*t*t*(3-2*t));
      if(shade!==lastShade){lastShade=shade;pin.style.setProperty('--compass-low',shadePalette[shade])}
      const alt=level===1?'above':level===-1?'below':known?'level':'unknown';
      if(alt!==lastAlt){lastAlt=alt;pin.setAttribute('data-alt',alt)}
    }
  };
})();
