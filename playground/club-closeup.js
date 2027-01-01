import {ease} from './club-kit.js?v=0.1350.0-dev';

// A cut over the unoccupied shoulder, above the mixer and inside the
// speaker stacks. Never orbit through the booth to get back to follow.
export function clubCloseup(camera,s,player){
  const t=s.cheer,wide=ease((t-1.68)/.51)*(1-ease((t-2.86)/.59)),close=ease((t-2.94)/.56)*(1-ease((t-4.08)/.55));
  const portrait=Math.max(0,1-Math.min(1,camera.aspect));
  const d=5.35+1.17*wide-2.09*close+portrait*2.55;
  const angle=s.shotSide*(.56-.27*close-.06*ease(t/2));
  const eye=s.point(d*Math.sin(angle),s.dj+d*Math.cos(angle));
  const aim=s.point(0,s.dj+.57),base=s.floor+s.stage;
  const y=base+3.01+.45*wide-.61*close;
  // Preserve the already collision-checked follow shot for a jump directly
  // into this lens. The camera never translates through the avatar.
  if(player&&player.y+1.8>y&&Math.hypot(eye.x-player.x,eye.z-player.z)<.84)return;
  camera.position.set(eye.x,y,eye.z);
  camera.lookAt(aim.x,base+1.9+.27*close+.19*wide,aim.z);
  camera.fov=48-12*close+portrait*23;
  if(camera.view?.enabled)camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
