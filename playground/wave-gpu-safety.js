// Opt-in full-wave rendering. A failed wave shader is abandoned once and the
// current CPU mesh is rebuilt before resubmitting the same presentation frame.
export function installWaveGPU(renderer,getWave,enabled){
  if(!enabled)return;
  const gl=renderer.getContext();
  const supported=renderer.capabilities?.isWebGL2!==false&&gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)>=2;
  if(!supported)return;
  globalThis.__waveGPU=true;globalThis.__waveFullGPU=true;
  let pending=false,failed=false;
  const raw=renderer.render,oldError=renderer.debug.onShaderError;
  renderer.debug.onShaderError=function(context,program,vs,fs){
    let source='';try{source=context.getShaderSource(vs)||''}catch(_){}
    if(source.includes('waveFullNormal')&&source.includes('waveHeightPack')){
      if(!failed){failed=pending=true;globalThis.__waveGPUFailed=true;globalThis.__waveFullGPUFailed=true;globalThis.__waveGPU=false;globalThis.__waveFullGPU=false;console.warn('Wave GPU shader unavailable; restoring the CPU surface.')}
      return;
    }
    if(typeof oldError==='function')oldError.call(this,context,program,vs,fs);
    else console.error('WebGL shader error',context.getProgramInfoLog(program),context.getShaderInfoLog(vs),context.getShaderInfoLog(fs));
  };
  renderer.render=function(scene,camera){
    let thrown=false,error,value;
    try{value=raw.call(this,scene,camera)}catch(e){thrown=true;error=e}
    if(pending){
      pending=false;
      // No material swap alone: the CPU position and normal buffers may be
      // stale after GPU-only updates. Restore the current clock first.
      getWave()?.opticsPilot?.recover();
      return raw.call(this,scene,camera);
    }
    if(thrown)throw error;
    return value;
  };
}
