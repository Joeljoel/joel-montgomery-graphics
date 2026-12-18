// The visitor rigs have one rigid shin/boot per hip. During stance, move
// the sole back by the ground distance travelled, then lift it for the return.
// The cubic swing matches stance velocity at toe-off and at heel strike.
export function advanceWalk(state,x,z,time,kid,stride=1,seed=0){
  const dt=time-state.walkTime, ds=Math.hypot(x-state.walkX,z-state.walkZ);
  const length=(kid ? .282 : .35)/(1+.45*(stride-1));
  if(!(dt>=0&&dt<.35)||ds>1.2){
    state.cycle=state.cycle??(seed%1);
    state.weight=0;
  }else if(dt>0){
    state.cycle=(state.cycle+ds/(2*length))%1;
    const target=Math.min(1,ds/dt/.47);
    state.weight+=(target-state.weight)*(1-Math.exp(-dt*21));
  }
  state.walkTime=time;state.walkX=x;state.walkZ=z;state.halfStride=length;
}

export function plantSteps(b,state){
  const w=state.weight,scale=b.root.scale.y;
  const span=state.halfStride/scale;
  for(let j=0;j<2;j++){
    const leg=b.legs[j],phase=(state.cycle*2+j)%2,u=Math.max(0,phase-1);
    const reach=span*(.5-phase+2*u*u*(3-2*u))*w;
    const lift=.09*w*16*u*u*(1-u)*(1-u);
    const pitch=-2.3*reach;
    const sn=Math.sin(pitch),cs=Math.cos(pitch);
    // Solve the hip translation around the boot's contact patch. Compensate
    // for the rounded heel and toe when the boot is pitched.
    leg.rotation.x=pitch;
    leg.position.z=reach+.038*(1-cs)+.37*sn;
    leg.position.y=.37*cs+.038*sn+.058*Math.abs(sn)+lift;
  }
  const beat=Math.PI*2*state.cycle;
  b.body.position.y=w*(.022*Math.sin(beat)**2-.009);
  b.body.rotation.y=.138*w*Math.cos(beat);
  b.body.rotation.z=.029*w*Math.sin(beat);
}
