import * as T from './vendor/three.module.min.js';
import {patrol} from './models.js?v=0.1572.0-dev';

// The Canyon Basic has one armoured hull and two articulated tread pods.
// Keep their shared art out of the streamed vegetation and wagon disposal.
export function railRaider(){
  const slot=new T.Group();
  const animate=patrol(slot,'basic',false,'canyon',true,'purple');
  const [root]=slot.children,[hull,port,starboard]=root.children;
  root.visible=false;
  const state={x:0,y:0,z:0,heading:0,travel:0,stun:0,generation:null};
  function reset(time,generation,travel=0){
    state.generation=generation;state.travel=travel;
    animate(state,time);
  }
  return {root,hull,treads:[port,starboard],reset};
}
