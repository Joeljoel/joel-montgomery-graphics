import * as T from './vendor/three.module.min.js';
import {part,box} from './models.js?v=0.1614.0-dev';

// South header bypass beyond compressor 01, included in the hall bake.
export function bayDetail(g){
  const navy=0x193754,steel=0x94adbe;
  const cylinder=new T.CylinderGeometry(1,1,1,10);
  function pipe(c,x,y,z,r,len){
    const m=part(g,cylinder,c,x,y,z);
    m.scale.set(r,len,r);
    return m;
  }
  for(const y of [12,22]){
    pipe(steel,118.6,y,29,.36,3.4).rotation.z=Math.PI/2;
    pipe(navy,120,y,29,.52,.68).rotation.z=Math.PI/2;
    pipe(steel,120,y,29,.54,.26).rotation.z=Math.PI/2;
  }
  pipe(0x208c9c,120,17,29,.35,10);
  for(const y of [13.6,20.4]){
    box(g,navy,120,y,29.61,2.3,.55,.65);
    pipe(steel,120,y,29,.46,.32);
    for(const dx of [-.87,.87])box(g,steel,120+dx,y,29.24,.19,.19,.17);
  }
  pipe(navy,120,17,29,.59,1.72);
  for(const y of [16.13,17.87])pipe(steel,120,y,29,.69,.23);
  pipe(steel,120,17,28.35,.28,.83).rotation.x=Math.PI/2;
  part(g,new T.TorusGeometry(1,.13,5,16),0xed672b,120,17,27.93);
  for(let i=0;i<3;i++)box(g,0xed672b,120,17,27.93,.13,2,.14).rotation.z=i*Math.PI/3;
  pipe(navy,120,17,27.85,.22,.26).rotation.x=Math.PI/2;
}
