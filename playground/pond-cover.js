// Dormant adapter for the *existing* first Continue loop. No production
// caller or chosen key until Duo confirms one and certifies a device budget.
// Only finish a program already linked by the normal checkpoint capture.
// In particular, don't call compile to discover which key it would select.
const attempted=new WeakSet();
export function terraceCover({optIn,deviceApproved,budgetMs=0,renderer:R,candidate,read}={}){
  if(optIn!==true||deviceApproved!==true||!Number.isFinite(budgetMs)||!(budgetMs>0&&budgetMs<=2)||
     !R||attempted.has(R)||!candidate||typeof read!=='function'||typeof requestIdleCallback!=='function'||
     typeof cancelIdleCallback!=='function')return null;
  const {mesh,scene,camera,program,key,material,geometry,version}=candidate;
  if(!mesh?.isMesh||!scene?.isScene||!camera||!geometry||!material||Array.isArray(material)||
     !Number.isInteger(version)||!program?.program||typeof program.getUniforms!=='function'||
     typeof key!=='string'||!key||candidate.pass!=='main')return null;
  const handle=program.program,programs=R.info.programs,gl=R.getContext();
  const start=performance.now();
  let initial,khr;
  let token=null,last=-Infinity,finished=false,ready=false;
  const result={polls:0,uniformCalls:0,cpuMs:0,outcome:'pending'};
  function cancel(reason='cancelled'){
    if(finished)return;
    finished=true;result.outcome=reason;
    if(token)cancelIdleCallback(token.id);
    token=null;
  }
  // read() must come from the cover owner and revalidate the installed
  // variant, pose, inputs, asset/warmer activity and untouched lazy state.
  // Invalidate synchronously on input, blur, swap or reveal, even between ticks.
  function valid(){
    const s=read(),t=performance.now();
    if(finished||t-start>=600||!Number.isFinite(s.minUntil)||s.minUntil-t<50||s.minUntil!==initial.minUntil||
       s.firstContinue!==true||s.covered!==true||s.savedStop!=='terrace'||s.stop!=='terrace'||
       s.testing!==false||s.poweredRoute!==true||s.neutral!==true||s.busy!==false||
       s.generation==null||s.generation!==initial.generation||!Number.isInteger(s.done)||s.done!==initial.done||
       (!result.uniformCalls&&s.uninitialized!==true)||s.exact!==candidate||s.renderer!==R||s.camera!==camera||s.scene!==scene||
       document.hidden||!document.hasFocus()||navigator.scheduling?.isInputPending?.({includeContinuous:true})||
       R.info.programs!==programs||R.getContext()!==gl||gl.isContextLost()||R.getRenderTarget()||
       mesh.geometry!==geometry||mesh.material!==material||material.version!==version||
       program.program!==handle||program.cacheKey!==key||!programs.includes(program))return false;
    let root=mesh;while(root.parent)root=root.parent;
    if(root!==scene)return false;
    const props=R.properties.get(material);
    return props.currentProgram===program&&props.programs?.get(key)===program;
  }
  try{
    initial={...read()};
    if(!valid()||!R.extensions.has('KHR_parallel_shader_compile'))return null;
    khr=R.extensions.get('KHR_parallel_shader_compile');
  }catch{return null}
  if(!khr?.COMPLETION_STATUS_KHR)return null;
  attempted.add(R);
  function tick(){
    if(finished)return;
    try{
      const t=performance.now();
      if(!valid())return cancel();
      if(token||t-last<200)return;
      last=t;
      const job=token={};
      job.id=requestIdleCallback(deadline=>{
        if(finished||token!==job)return;
        token=null;
        const before=performance.now();
        try{
          if(!valid())return cancel();
          if(before-t>=200||deadline.didTimeout||!(deadline.timeRemaining()>=4))return;
          if(!ready){
            result.polls++;
            ready=gl.getProgramParameter(handle,khr.COMPLETION_STATUS_KHR)===true;
          }else{
            result.uniformCalls++;
            program.getUniforms();
          }
          const cost=performance.now()-before;result.cpuMs+=cost;
          if(cost>1||result.cpuMs>=budgetMs)return cancel('budget');
          if(!valid())return cancel();
          if(result.uniformCalls)return cancel('uniforms returned');
          if(!ready&&result.polls===2)cancel('not ready');
        }catch{cancel('error')}
      });
    }catch{cancel('error')}
  }
  return {tick,cancel,result};
}
