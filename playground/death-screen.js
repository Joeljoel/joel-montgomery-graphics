'use strict';
// Death screen controller. game.js starts it once the last hit (and any fall or throw that came with it)
// has played out, and feeds it real time. This file owns the two buttons and nothing in the simulation.
globalThis.createDeathScreen=({retry,menu,canMenu})=>{
  const dialog=document.querySelector('#death-screen'),note=document.querySelector('#death-note');
  const first=document.querySelector('#death-retry'),second=document.querySelector('#death-menu');
  // Seconds after the screen opens before it can answer, and how long a stray press holds it shut.
  const ARM=.45,QUIET=.35;
  let state='',time=0,openAt=0,quiet=0,latched=true,timer=0;
  const held=new Set();
  const cap=b=>b.closest('.pause-cap');
  const chosen=()=>document.activeElement===second?second:first;
  function mark(){
    for(const b of [first,second])cap(b).classList.toggle('selected',b===document.activeElement);
  }
  function fit(){
    const w=innerWidth,h=innerHeight,tall=h>w;
    dialog.style.setProperty('--death-scale',String(tall?
      Math.max(.6,Math.min(1.5,w*.8/330,h*.34/250)):
      Math.max(.5,Math.min(1.6,(h-36)/330,w*.36/330))));
  }
  function open(){
    state='reveal';openAt=time;latched=true;note.hidden=true;
    cap(second).hidden=!canMenu();
    fit();dialog.classList.remove('leaving','ready');
    if(!dialog.open)dialog.showModal();
    first.focus({preventScroll:true});mark();
  }
  function choose(b){
    if(state!=='ready')return;
    state='leaving';note.hidden=true;b.focus({preventScroll:true});mark();
    cap(b).classList.add('pressing');
    timer=setTimeout(()=>{
      timer=0;cap(b).classList.remove('pressing');
      if(b===first){dialog.classList.add('leaving');retry();return}
      const problem=menu();
      if(problem){note.textContent=problem;note.hidden=false;state='ready'}
    },110);
  }
  // A press that arrives early is gameplay left over from the fight. It never counts, and it keeps
  // the screen closed to input until the mashing stops.
  function confirm(){
    if(state==='ready')choose(chosen());
    else if(state!=='leaving')quiet=QUIET;
  }
  function move(step){
    if(state!=='ready'&&state!=='reveal')return;
    const list=[first,second].filter(b=>!cap(b).hidden);
    list[(list.indexOf(chosen())+step+list.length)%list.length].focus({preventScroll:true});mark();
  }
  dialog.addEventListener('focusin',mark);
  dialog.addEventListener('pointerover',e=>{
    const b=e.target.closest('button');if(b&&e.pointerType==='mouse'&&state==='ready')b.focus({preventScroll:true});
  });
  dialog.addEventListener('click',e=>{const b=e.target.closest('button');if(b)choose(b)});
  dialog.addEventListener('cancel',e=>e.preventDefault());
  addEventListener('resize',()=>{if(dialog.open)fit()});
  return {
    get state(){return state},
    begin(codes){
      state='collapse';time=quiet=0;held.clear();for(const c of codes)held.add(c);
    },
    // `ready` is the moment the collapse has settled.
    tick(dt,ready){
      if(!state)return;
      time+=dt;quiet=Math.max(0,quiet-dt);
      if(state==='collapse'&&time>=ready)open();
      else if(state==='reveal'&&time>=openAt+ARM&&!quiet){state='ready';dialog.classList.add('ready')}
    },
    key(e){
      if(e.metaKey||e.altKey||e.ctrlKey&&!e.code.startsWith('Control'))return;
      if(e.code==='Tab'&&dialog.open)return;
      // The buttons never see Space or Enter, so releasing a held key can't click one.
      e.preventDefault();
      if(e.repeat||held.has(e.code))return;
      if(['ArrowUp','ArrowLeft','KeyW','KeyA'].includes(e.code))move(-1);
      else if(['ArrowDown','ArrowRight','KeyS','KeyD'].includes(e.code))move(1);
      else if(['Enter','NumpadEnter','Space','KeyE'].includes(e.code))confirm();
    },
    keyup(e){held.delete(e.code);if(e.code==='Space'||e.code==='Enter')e.preventDefault()},
    // Button edges only; a stick held over from play must centre before it can move the choice.
    pad(step,tilt,cross){
      if(!tilt)latched=false;
      else if(!latched){latched=true;step=step||tilt}
      if(step)move(step);
      if(cross)confirm();
    },
    clear(){
      clearTimeout(timer);timer=0;state='';held.clear();
      if(dialog.open)dialog.close();
      dialog.classList.remove('ready','leaving');
      for(const b of [first,second])cap(b).classList.remove('pressing','selected');
    }
  };
};
