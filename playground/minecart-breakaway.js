// Loose posts and boards of the rail buffers. Pure picture: minecart.js owns the fall.
// Pieces burst from the cart's own crossing and rebuild whenever the run is
// behind them again, so retry and death leave nothing stale.
import * as T from './vendor/three.module.min.js';

export function breakaway(R,line,train,materials,mount,{batch,boardPiece,boards,bufferPost,bufferTop,hash,stud}){
  const root=new T.Group();
  root.name='Rail buffers';train.add(root);
  const cuts=[-1.52,-.44,.5,1.52],P=(x,y,z)=>({x,y,z:-z}),pieces=[];
  let run,last=-1,hit=null;
  function add(b,x,y,seed,heavy){
    const L=b.layers[0],g=mount(root,materials,b),glow=g.children[0].geometry.attributes.glow;
    // Flat warm fill, standing in for the baked lamps beside the posts.
    for(let k=0;k<L.c.length;k++)glow.setXYZ(k,.62,.36,.15);
    pieces.push({g,x,y,heavy,a:hash(seed,1,4),c:hash(seed,2,4),d:hash(seed,3,4)});
  }
  function build(){
    for(const v of [-1,1]){
      const b=batch();
      bufferPost(b,P,v,{stud,hash});add(b,v*1.24,0,40+v,.55);
    }
    boards.forEach(([y,h],row)=>{
      for(let i=1;i<cuts.length;i++){
        const b=batch(),mid=(cuts[i-1]+cuts[i])/2,seed=row*7+i;
        boardPiece(b,(x,Y,z)=>P(x-mid,Y-y,z),y,h,cuts[i-1],cuts[i],seed,hash);
        add(b,mid,y,seed,1);
      }
    });
  }
  function update(r){
    root.visible=false;
    if(!r){run=null;hit=null;return}
    if(run!==r||r.s<last-1){run=r;hit=null}
    const before=last;last=r.s;
    const site=R.buffers.find(s=>r.s>s-120&&r.s<s+24);
    if(site==null){hit=null;return}
    // Front bumper reaches the boards on the condemned road.
    if(!hit&&before<site-1&&r.s>=site-1&&!r.lane&&r.lift<bufferTop)
      hit={at:r.elapsed,speed:r.speed};
    if(!pieces.length)build();
    const f=line.frame(site,0),t=hit?r.elapsed-hit.at:0;
    if(t>1.7)return;
    root.visible=true;root.position.set(f.x,f.y,f.z);root.rotation.set(f.pitch,f.yaw,f.bank,'YXZ');
    for(const {g,x,y,heavy,a,c,d} of pieces){
      const push=hit?hit.speed*(.5+.45*a)*heavy:0;
      g.position.set(x+t*(x*2.6+(c-.5)*5),y+t*heavy*(2.2+5*d)-10*t*t,-push*(1-Math.exp(-1.6*t))/1.6);
      g.rotation.set(-t*heavy*(5+9*a),t*(c-.5)*11*heavy,t*(d-.5)*13*heavy);
    }
  }
  function dispose(){
    root.removeFromParent();
    root.traverse(o=>o.geometry?.dispose());
  }
  return {update,dispose,get state(){return {hit,visible:root.visible,pieces:pieces.length}}};
}
