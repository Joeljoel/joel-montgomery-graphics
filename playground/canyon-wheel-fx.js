import * as T from './vendor/three.module.min.js';

// Contact patches match wagon() in minecart-geometry. Sample past
// crossings so the plume lingers in the station after the rear axle.
export function wheelFX(root,haze){
  const count=192,hot=new T.InstancedMesh(new T.BoxGeometry(),
    new T.MeshBasicMaterial({toneMapped:false}),count);
  root.add(hot);
  hot.name='Flange sparks';
  hot.frustumCulled=false;
  hot.instanceMatrix.setUsage(T.DynamicDrawUsage);
  haze.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const seed=i=>{const k=Math.sin(i*43.73+9)*8257.93;return k-Math.floor(k)};
  const streak=new T.Object3D(),axis=new T.Vector3(0,0,1),dir=new T.Vector3();
  const stationColors=[0xff9a22,0xfff8a1,0xff691d].map(c=>new T.Color(c).multiplyScalar(2));
  let braking=false;
  const motes=Array.from({length:count},(_,i)=>{
    hot.setColorAt(i,stationColors[i%3]);
    return {side:i%2?1:-1,axle:i%4<2?-.65:.65,phase:i<4?0:seed(i),a:seed(i+93),b:seed(i+347)};
  });
  // Reconstruct the ballistic fan from past axle positions on the
  // level terminal straight. No emitter clock or history survives a seek.
  const flame=[0xff7815,0xff4608,0xffad31,0xfff9df,0xff6811].map(c=>new T.Color(c));
  function grinding(b,load){
    braking=hot.visible=true;
    hot.count=0;
    for(let i=0;i<count;i++){
      const {side,axle,phase,a,b:k}=motes[i];
      const life=.105+.124*k,u=i<4?0:(b.t/life+phase)%1,age=u*life;
      // Spawn each group of four only if the brake was engaged at birth.
      const {effort:birth,tension}=b.lever.brakeAt(b.t-age);
      if(!birth||Math.floor(i/4)>47*Math.sqrt(birth))continue;
      const vy=4+5*a,vx=side*(.65+3*k),vz=1.4+4*phase;
      const z=globalThis.CanyonRail.end-b.travel(b.t-age).s+axle;
      // The tub rolls about the loaded (+X) wheel under brake torque.
      const roll=-.055*tension,arm=(side-1)*.61;
      streak.position.set(.61+arm*Math.cos(roll)+vx*age,arm*Math.sin(roll)+age*(vy-17*age),z+age*vz);
      streak.quaternion.setFromUnitVectors(axis,dir.set(vx,vy-34*age,vz).normalize());
      const r=(.013+.016*birth)*Math.min(1,load*6)*(1-u*u)*(.68+.48*a);
      streak.scale.set(r,r,r*(i%5===3?6:3+8*k));
      streak.updateMatrix();
      hot.setMatrixAt(hot.count,streak.matrix);
      hot.setColorAt(hot.count++,flame[u>.72?1:i%5]);
    }
    hot.instanceColor.needsUpdate=hot.instanceMatrix.needsUpdate=true;
    return true;
  }
  return function spray(b,rotation){
    hot.visible=false;
    if(b?.lever?.effort>0)return grinding(b,b.lever.effort);
    if(!b||b.t<2.18||b.t>3.34)return false;
    hot.count=96;
    if(braking){
      for(let i=0;i<hot.count;i++)hot.setColorAt(i,stationColors[i%3]);
      hot.instanceColor.needsUpdate=true;
      braking=false;
    }
    const {end}=globalThis.CanyonRail,{stationBack}=globalThis.CanyonCrash;
    for(const mesh of [hot,haze]){
      const spark=mesh===hot;
      mesh.visible=false;
      if(!spark)mesh.material.opacity=.41;
      for(let i=0;i<mesh.count;i++){
        const {side,axle,phase,a,b:k}=motes[i],life=spark?.085+.072*k:.24+.18*k;
        const u=i<4?0:(b.t/life+phase)%1,age=u*life;
        const z=end-b.travel(b.t-age).s+axle;
        const active=Math.abs(z-stationBack)<6.1;
        if(active)mesh.visible=true;
        const flare=1+.84*Math.exp(-4*Math.abs(z-stationBack));
        const vy=2.5+3.6*a,vx=side*(.73+1.7*k),vz=3+3*a;
        if(spark){
          const r=active?.021*flare*(1-u):0;
          streak.position.set(side*.61+age*vx,.03+age*(vy-15*age),z+vz*age);
          streak.quaternion.setFromUnitVectors(axis,dir.set(vx,vy-30*age,vz).normalize());
          streak.scale.set(r,r,r*(5+8*a));
        }else{
          streak.position.set(side*(.61+age*(.38+.84*a)),.064+age*(.46+1.19*k),z-2*age);
          streak.quaternion.copy(rotation);
          streak.scale.setScalar(active?(.23+u*1.73)*(1-u)*flare:0);
        }
        streak.updateMatrix();
        mesh.setMatrixAt(i,streak.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
    return true;
  };
}
