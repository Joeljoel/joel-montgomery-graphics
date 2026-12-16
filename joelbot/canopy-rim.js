import * as T from './vendor/three.module.min.js';
import {group,part,bake} from './models.js?v=0.10.0';

// Keep the bluff beyond the low handrail. The taller east wall gets a
// shallow rock facing on its landward side.
export function canopyRim(parent,d){
  const c=d.canopy,stone=new T.CylinderGeometry(.88,1,2,8),
    mass=new T.DodecahedronGeometry(1),leaf=new T.IcosahedronGeometry(1);
  const shale=[0x856850,0x967658,0x92715a],sand=[0xbb936c,0xc69f78,0xb08c67],
    green=[0x33804a,0x4a903b,0x79aa39,0x9bbd43];
  for(const sector of ['south','east','northwest']){
    const east=sector!=='south',nw=sector==='northwest';
    const bed=group(parent);
    let i=0;
    for(const {a,b} of east?c.rim:c.edgeRails){
      // Stop before the concrete inlet. The north-east tunnel has its own bluffs.
      if(nw ? Math.max(a[0],b[0])>108 : Math.min(a[0],b[0])<(east?188:69))continue;
      const shortcut=nw&&a[0]<40;
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),
        yaw=-Math.atan2(dz,dx),count=Math.ceil(len/5.4);
      for(let j=0;j<count;j++,i++){
        const t=(j+(nw&&!shortcut ? .5 : 0))/count,x=a[0]+dx*t,z=a[1]+dz*t,
          wobble=Math.sin(i*2.73),back=shortcut?1.94:nw?1.8:east?2:3.3,
          top=shortcut?29.7+.65*Math.sin(i*.79)+.4*wobble:30.7+1.55*Math.sin(i*.79)+wobble,step=24.7+.9*Math.cos(i*1.47);
        function layer(geo,col,u,v,y,w,h,r){
          const m=part(bed,geo,col,x+(dx*u-dz*v)/len,y,z+(dz*u+dx*v)/len);
          m.scale.set(w,h,r);
          m.rotation.set(.038*wobble,yaw,.065*Math.cos(i*2),'YXZ');
        }
        // Long buried toes overlap neighbouring columns, even on the bends.
        // Keep the cross-wall turbine pipe clear, including tilted block corners.
        const foot=nw&&x===47&&Math.abs(z+105)<7.2?22.5:step-20;
        layer(stone,shale[i%3],0,back,(step+foot)/2,4.95,(step-foot)/2,3.14);
        layer(stone,sand[(i+1)%3],0,back,(step+top)/2-.4,4.7,(top-step)/2+.4,3.08);
        layer(mass,0x527d36,0,back,top-.18,4.8,1.05,3.16);
        layer(mass,green[i%3],.6,back+.1,top+1.1,3.45,shortcut?1.7+.45*wobble:2.3+wobble,2.9);
        layer(leaf,green[1+i%3],-1.5,back-1.32,top+.35,2.4,1.66,1.6);
        if(i%3!==1&&!shortcut){
          layer(mass,sand[i%3],1.15,back-1.82,step-.65,2.38,1.24,1.53);
          layer(leaf,green[i%3],.94,back-2,step+.13,2.07,.85,1.28);
        }
      }
    }
    const mesh=bake(bed);
    if(mesh)mesh.castShadow=false;
  }
}
