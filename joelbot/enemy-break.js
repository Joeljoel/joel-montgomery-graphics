import * as T from './vendor/three.module.min.js';

const BURSTS=4, PARTS=7, GRAVITY=17.2, LIFE=1.28, RANGE2=36*36;
const fallbackGeom=new T.BoxGeometry(1,1,1),chipGeom=new T.IcosahedronGeometry(1,0);
const dark=new T.MeshStandardMaterial({color:0x23404b,roughness:.65,metalness:.38});
const lit=new T.MeshStandardMaterial({color:0xffbe65,roughness:.48,metalness:.40});
const shell=new T.MeshStandardMaterial({color:0x6b9396,roughness:.52,metalness:.30});
const clamp=T.MathUtils.clamp;
const fade=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
// Visual-only pooled objects. Tokens originate solely at actual gameplay defeat sites.
export function enemyBreaks(scene,{cinematic=false}={}){
  const lifeSpan=cinematic?2.18:LIFE;
  const host=new T.Group();host.name='Enemy defeat pieces';scene.add(host);
  const meshPool=Array.from({length:BURSTS*PARTS},()=>{
    const mesh=new T.Mesh(chipGeom,dark);mesh.visible=false;host.add(mesh);return mesh;
  });
  const active=Array.from({length:BURSTS},()=>null),seen=new WeakMap();
  const shadowAlpha=new T.InstancedBufferAttribute(new Float32Array(BURSTS*PARTS),1).setUsage(T.DynamicDrawUsage);
  const shadowGeo=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);
  shadowGeo.setAttribute('shade',shadowAlpha);
  const shadowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`attribute float shade; varying vec2 spot; varying float opacity; void main(){
      spot=position.xz; opacity=shade; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 spot; varying float opacity; void main(){
      float q=1.-smoothstep(.08,1.,length(spot)); gl_FragColor=vec4(.027,.039,.061,opacity*q*q);
    }`});
  const contact=new T.InstancedMesh(shadowGeo,shadowMat,BURSTS*PARTS);
  contact.name='Enemy defeat contact shadows';contact.frustumCulled=false;contact.count=0;contact.visible=false;host.add(contact);
  const contactPose=new T.Object3D();
  const rootPosition=new T.Vector3(),world=new T.Vector3(),out=new T.Vector3();
  const q=new T.Quaternion(),tumble=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4();
  let reset,serial=0;
  function clear(i){
    active[i]=null;
    for(let j=0;j<PARTS;j++){
      const m=meshPool[i*PARTS+j];m.visible=false;m.userData.breakRole=null;
      m.geometry=chipGeom;m.material=dark;
    }
  }
  function begin(s){
    if(reset===s.resetId)return;
    reset=s.resetId;
    for(let i=0;i<BURSTS;i++)clear(i);
  }
  function capture(e,mark,root){
    // Actual already loaded GLB/static mesh geometry and materials are borrowed,
    // never cloned or mutated. Capture the latest visible animation transforms.
    const choices=[];
    if(root?.visible){
      root.updateWorldMatrix(true,true);root.getWorldPosition(rootPosition);
      // A never-rendered actor can still die from collateral. Don't scatter art from the origin.
      if(Math.hypot(rootPosition.x-mark.x,rootPosition.z-mark.z)<2.45&&Math.abs(rootPosition.y-mark.y)<2.3)
        root.traverseVisible(o=>{
          if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.geometry?.attributes.position||Array.isArray(o.material))return;
          const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();
          matrix.copy(o.matrixWorld);matrix.decompose(world,q,scale);
          const radius=g.boundingSphere.radius*Math.max(Math.abs(scale.x),Math.abs(scale.y),Math.abs(scale.z));
          if(!Number.isFinite(radius)||radius<.115||radius>1.42)return;
          // Do not borrow telegraph/face sprites, projectiles or transient glow overlays.
          if(o.material.isMeshBasicMaterial||o.material.transparent||/warn|flash|shadow|eye|tick|projectile/i.test(o.name))return;
          const centre=g.boundingSphere.center.clone().applyMatrix4(matrix);
          if(centre.y-mark.y>2.3)return;
          choices.push({geometry:g,material:o.material,centre,origin:world.clone(),orientation:q.clone(),scale:scale.clone(),radius});
        });
    }
    choices.sort((a,b)=>b.radius-a.radius);
    const selected=[];let triBudget=18000;
    // Select spatially separate shell / limb / attachments, not every tiny
    // primitive around the same torso. Preserve enough hardware slots.
    for(const p of choices){
      const triangles=(p.geometry.index?.count??p.geometry.attributes.position.count)/3;
      if(triangles>triBudget||selected.some(v=>v.centre.distanceToSquared(p.centre)<.05))continue;
      triBudget-=triangles;selected.push(p);if(selected.length===5)break;
    }
    if(!selected.length){
      for(const [x,y,z,a,b,c,m] of [[0,.65,0,.58,.38,.43,shell],[-.35,.28,.06,.24,.20,.34,dark],[.35,.28,-.03,.24,.20,.34,dark]]){
        const centre=new T.Vector3(mark.x+x,mark.y+y,mark.z+z);
        selected.push({geometry:fallbackGeom,material:m,centre,origin:centre.clone(),orientation:new T.Quaternion(),scale:new T.Vector3(a,b,c),radius:.25});
      }
    }
    return Array.from({length:PARTS},(_,j)=>{
      const art=selected[j],rng=n=>((Math.sin((serial*37+j*19+n*71)*7.13)*17283.142)%1+1)%1;
      const a=(j+rng(2)*.52)*Math.PI*2/PARTS+.2*serial;
      const centre=art?.centre??new T.Vector3(mark.x+.23*Math.cos(a),mark.y+.48+.23*rng(3),mark.z+.23*Math.sin(a));
      const origin=art?.origin??centre.clone(),orientation=art?.orientation??new T.Quaternion();
      const radius=clamp((art?.radius??.16)*.52,.06,.36);
      const aim=(j<3?1.25:.8)*(mark.spun?1.38:1);
      const vx=(1.45+rng(2)*1.75)*Math.cos(a)*aim+mark.dx*(mark.spun?1.3:.34);
      const vz=(1.45+rng(2)*1.75)*Math.sin(a)*aim+mark.dz*(mark.spun?1.3:.34);
      const vy=(art?2.6:3.4)+rng(4)*2.1;
      const pivot=origin.clone().sub(centre).applyQuaternion(orientation.clone().invert());
      const floor=mark.floor+radius, y=Math.max(centre.y,floor+.035);
      const land=(vy+Math.sqrt(vy*vy+2*GRAVITY*(y-floor)))/GRAVITY;
      const bounce=clamp((GRAVITY*land-vy)*.23,.55,1.4);
      const geometry=art?.geometry??chipGeom;if(!geometry.boundingBox)geometry.computeBoundingBox();
      const mid=geometry.boundingBox.getCenter(new T.Vector3()), half=geometry.boundingBox.getSize(new T.Vector3()).multiplyScalar(.5);
      return {geometry,mid,half,material:art?.material??(j%2?lit:dark),centre,orientation,pivot,radius,
        sc:art?.scale??new T.Vector3(.084+j*.009,.075+j*.004,.094),art:!!art, vx,vz,vy,floor,y,land,bounce,
        axis:new T.Vector3(rng(1)-.54,.4+rng(5),rng(7)-.46).normalize(),speed:(5+rng(6)*9)*(j%2?1:-1)};
    });
  }
  function observe(e,s,camera,root,layer){
    const m=e.defeatBreak;
    if(!m||m.reset!==s.resetId||m.t!==e.defeatedAt||!e.dead)return false;
    if(seen.get(e)!==m){
      seen.set(e,m);
      if(s.time>=m.t&&s.time-m.t<.32&&(camera.position.x-m.x)**2+(camera.position.y-m.y)**2+(camera.position.z-m.z)**2<=RANGE2){
        let i=active.indexOf(null);
        if(i<0){i=active.reduce((j,b,k)=>b.start<active[j].start?k:j,0);clear(i)}
        serial++;
        active[i]={layer,start:m.t,parts:capture(e,m,root)};
      }
    }
    return true;
  }
  function draw(s){
    let contactN=0;
    for(let i=0;i<BURSTS;i++){
      const b=active[i];if(!b)continue;
      const t=s.time-b.start;
      if(t<0||t>=lifeSpan||!b.layer.visible){clear(i);continue}
      for(let j=0;j<PARTS;j++){
        const p=b.parts[j],m=meshPool[i*PARTS+j];
        const after=Math.max(0,t-p.land),hit=after>0;
        const hop=clamp(after,0,2*p.bounce/GRAVITY);
        const y=hit?p.floor+Math.max(0,(p.bounce-.5*GRAVITY*hop)*hop):p.y+(p.vy-.5*GRAVITY*t)*t;
        const spread=hit?p.land+.19*(1-Math.exp(-after*9)):t;
        const spin=hit?p.land+.14*(1-Math.exp(-after*9)):t;
        const life=1-fade(cinematic?1.77:.88,lifeSpan,t);
        tumble.setFromAxisAngle(p.axis,p.speed*spin);
        m.quaternion.copy(tumble).multiply(p.orientation);
        // The Tidal intro's second claw motion knocks just the nearer subset.
        // Standard gameplay bursts never supply this option and stay unchanged.
        const swipe=cinematic&&s.swipe&&j%3!==2?Math.max(0,t-s.swipe.at):0;
        const shove=swipe>0?Math.min(1,swipe/.66):0;
        const travel=shove*(2-shove)*(1.55+(j%3)*.58);
        const hop2=swipe>0?Math.max(0,3.4*swipe-8.6*swipe*swipe):0;
        if(shove>0)m.quaternion.premultiply(tumble.setFromAxisAngle(p.axis,shove*2.1));
        m.position.set(p.centre.x+p.vx*spread+(s.swipe?.dx||0)*travel,y+hop2,p.centre.z+p.vz*spread+(s.swipe?.dz||0)*travel);
        out.copy(p.pivot).multiplyScalar(life).applyQuaternion(m.quaternion);m.position.add(out);
        m.scale.copy(p.sc).multiplyScalar(life);
        // One oriented-box projection, only while pieces are visible. At rest
        // the real part meets the floor; no terrain collision solver or hover.
        const {x,y:qy,z,w}=m.quaternion;
        const ax=2*(x*qy+w*z)*m.scale.x, ay=(1-2*(x*x+z*z))*m.scale.y, az=2*(qy*z-w*x)*m.scale.z;
        const bottom=m.position.y+ax*p.mid.x+ay*p.mid.y+az*p.mid.z
          -Math.abs(ax)*p.half.x-Math.abs(ay)*p.half.y-Math.abs(az)*p.half.z;
        const lift=p.floor-p.radius+(hit?Math.max(0,(p.bounce-.5*GRAVITY*hop)*hop):0)-bottom;
        if(lift>0||(hit&&!hop2))m.position.y+=lift>0?lift:lift*fade(0,.095,after);
        m.geometry=p.geometry;m.material=p.material;m.visible=true;m.userData.breakRole=p.art?'model':'hardware';
        if(p.art){
          const rise=Math.max(0,bottom-(p.floor-p.radius));
          const width=life*(.09+p.radius*(1.75+.48*rise));
          contactPose.position.set(m.position.x,p.floor-p.radius+.019,m.position.z);
          contactPose.scale.set(width,1,width*.74);contactPose.updateMatrix();
          contact.setMatrixAt(contactN,contactPose.matrix);
          shadowAlpha.setX(contactN++,life*.5/(1+rise*4));
        }
      }
    }
    contact.count=contactN;contact.visible=contactN>0;
    if(contactN){contact.instanceMatrix.needsUpdate=true;shadowAlpha.needsUpdate=true}
  }
  return {begin,observe,draw};
}
