import {indexStaticStone} from './exact-static-index.js?v=0.1295.0-dev-public';
import {ROCK,rockPart,bakeStone} from './splash-sandstone.js?v=0.685.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part} from './models.js?v=0.10.0';
import {ridgeLedges,tintLedges,TALL,LIFT,SHOULDER,BROAD} from './ridge-ledges.js?v=0.1006.0-dev';

// Local to the same origin as the staff crossing. Follow the outer radius of
// the netted turn, with a second row of green shoulders behind the saddles.
export function palmRidge(...args){const build=palmRidgeSteps(...args);for(;;){const q=build.next();if(q.done)return q.value}}
export function* palmRidgeSteps(parent,loadAsset,nursery){
  const fallback=group(parent);
  const formed=group(parent);
  const leaf=new T.IcosahedronGeometry(1,1);
  const rock=new T.DodecahedronGeometry(1);
  const p=rock.attributes.position;
  const round=v=>Math.sign(v)*Math.pow(Math.abs(v),.52);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    p.setXYZ(i,round(x)*(1-.07*y),round(y)+.09*x-.06*z,round(z));
  }
  rock.computeVertexNormals();
  const sand=[0xd2925c,0xe2ac73,0xc18656,0xe4a166];
  // Each row bakes separately to keep the west return out of the dock view.
  const rows=[
    [[-145,-108,28],[-149,-93,33],[-145,-79,26],[-149,-67,21],[-157,-61,28]],
    [[-168,-52,24],[-177,-41,20],[-182,-28,26],[-181,-14,30]],
    [[-187,0,23],[-185,14,18],[-177,26,25],[-164,38,19]]
  ];
  // A curved frond is two folded strips, so the feathered silhouettes
  // read from the gondola without any alpha cards.
  const frond=new T.BufferGeometry();
  frond.setAttribute('position',new T.Float32BufferAttribute([
    0,0,0, 1.6,.76,-.56, 1.6,1.04,0, 1.6,.76,.56,
    3.1,.52,-.43, 3.1,.74,0, 3.1,.52,.43, 4.1,-.28,0
  ],3));
  const faces=[0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,5,5,7,6];
  frond.setIndex(faces.slice().reverse());frond.computeVertexNormals();
  const underside=frond.clone();
  underside.setIndex(faces);underside.computeVertexNormals();
  let n=0;
  for(const [rowIndex,row] of rows.entries()){
    yield;
    const g=nursery.backup,stone=group(parent),old=rowIndex===2?fallback:stone;
    function lump(shape,c,x,y,z,w,h,b,a,target=g){
      const m=part(target,shape,c,x,y,z);
      if(shape===rock&&((c>>16)&255)>((c>>8)&255))rockPart(m,ROCK.high);
      m.scale.set(w,h,b);m.rotation.y=a;
    }
    function palm(x,y,z,h,a){
      const trunk=part(g,new T.CylinderGeometry(.18,.37,h,7),0x935133,x,y+h/2,z);
      trunk.rotation.z=.09;
      for(let i=0;i<10;i++){
        const m=part(g,frond,[0x80c337,0x268442,0x4fa937][i%3],x-.045*h,y+h-.08,z);
        m.rotation.order='YXZ';m.rotation.set(0,a+i*2.4,.31*Math.sin(3*i+a));
        m.scale.x=.84+.22*Math.sin(i*4.5);
        // Keep downward views on the upper faces and fold the
        // underside back on itself for the lower crossing.
        const under=part(g,underside,0x26714b,m.position.x,m.position.y-.035,z);
        under.rotation.copy(m.rotation);
        under.scale.x=m.scale.x;
      }
    }
    for(const [x,z,h] of row){
      yield;
      nursery.ridge('Ridge '+rowIndex,n,x,z,h);
      const k=n++,a=k*2.4,dx=Math.cos(a),dz=Math.sin(a);
      // Long-distance folds extend down under the water plane.
      lump(leaf,k%2?0x50885a:0x417c5e,x-35,h*.36,z-12,24,23+6*dx,28,a);
      lump(rock,0xa56949,x,h*.34-3,z,11,h*.46+3,11,a,old);
      lump(rock,sand[k%4],x+dx,h*.73,z+dz,10.5,h*.22,10,a+.37,old);
      lump(rock,sand[(k+1)%4],x+dx,h*.94,z+dz,8,.1*h,8.3,a-.14,old);
      // Green mats at the sunlit rim and a smaller crown on the front shelf.
      lump(leaf,0x478441,x,h,z,7.5,1.9,7.2,a);
      if([2,4,5,7,10,11].includes(k)){
        palm(x+4,h-.84,z-2,5.75+dx*1.55,a);
        if(k===4||k===7)palm(x+1,h-.55,z+2,4.1,a+1);
      }
      for(const side of [0,1]){
        const X=x+(side?7.8:dx*3),Y=h*(side?.69+.14*dz:1)+.8,Z=z+(side?4*dx:dz*3);
        const s=side?2.44+.77*dx:3.45+dx;
        lump(leaf,0x26714b,X,Y,Z,s*1.35,s*.75,s*1.2,a);
        if(side&&k%3!==2){
          for(let j=0;j<5;j++)lump(rock,j%2?0x6eaa30:0x378442,X+1.8,Y-.84*j,Z+j*.28,1.18-.14*j,.85,.68,a+j);
        }
        lump(leaf,k%3?0x68ab37:0x529c43,X+1,Y+s*.46,Z-1,s,s*.78,s,a);
        lump(leaf,k%2?0x97c638:0x81bb42,X+1.7,Y+s*.43,Z+2,s*.78,s*.6,s*.7,a);
      }
    }
    if(!stone.children.length)continue;
    // Fitted ledges on the tall stack facing the gondola terrace, the lower one beside it above the intake
    // pipe, and the two behind the river breaker, baked last in the same draw as their row.
    const ledges=[];
    for(const [stack,[lx,lz]] of [[[TALL,row[4]]],[[LIFT,row[0]],[SHOULDER,row[2]],[BROAD,row[3]]],[]][rowIndex]){
      for(const l of ridgeLedges(stack)){rockPart(part(stone,l.geometry,sand[l.tone],lx,0,lz),ROCK.high);ledges.push(l)}
    }
    yield;const mesh=bakeStone(stone,'Palm River west ridge');
    if(ledges.length)tintLedges(mesh,ledges);
    mesh.castShadow=mesh.receiveShadow=false;
    mesh.material.shininess=6;
    mesh.material.specular.setHex(0x101010);
    if(rowIndex<2){yield;indexStaticStone(mesh)}
  }
  yield;const old=bakeStone(fallback,'Palm River west return legacy fallback');
  old.castShadow=old.receiveShadow=false;
  old.material.shininess=6;old.material.specular.setHex(0x101010);
  loadAsset('PalmWestReturn',asset=>{
    const face=asset.getObjectByName('PalmWestReturn');
    if(!face?.isMesh||!face.material?.map)return;
    face.castShadow=false;face.receiveShadow=true;
    asset.name='Palm River west return · formed strata';
    formed.add(asset);fallback.visible=false;fallback.removeFromParent();old.geometry.dispose();fallback.clear();
  },'0.501.0-dev');
}
