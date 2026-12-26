import assert from 'node:assert/strict';
import * as T from '../joelbot/vendor/three.module.min.js';
import {lightPark} from '../joelbot/lighting.js';

// Follow the ground shadow of the high orange traverse toward the pontoons.
// A receiver inside the map must not lose its caster through the near plane.
for(const compact of [false,true]){
  globalThis.matchMedia=()=>({matches:compact});
  const scene=new T.Scene(),follow=lightPark(scene);
  const sun=scene.children.find(m=>m.isDirectionalLight&&m.castShadow);
  const cam=sun.shadow.camera;
  const caster=new T.Vector3(320-14.65,34.5,-27.1);
  const ground=caster.clone().addScaledVector(new T.Vector3(10,-17,-6),(caster.y-8)/17);
  const player=new T.Vector3();
  for(let i=0;i<=80;i++){
    player.copy(ground).addScaledVector(new T.Vector3(10,0,-6),(i-40)/40);
    follow(player);
    scene.updateMatrixWorld(true);
    sun.shadow.updateMatrices(sun);
    const a=ground.clone().project(cam),b=caster.clone().project(cam);
    assert(Math.max(Math.abs(a.x),Math.abs(a.y),Math.abs(a.z))<1);
    assert(Math.abs(b.x-a.x)<1e-6&&Math.abs(b.y-a.y)<1e-6);
    assert(b.z>-1&&b.z<a.z,'overhead slide clipped at '+player.toArray());
  }
}
console.log('Overhead shadow stays inside both sun frusta across the projected landing.');
