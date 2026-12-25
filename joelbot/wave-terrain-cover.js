// A certified heightfield cap, not a guess from camera angles. For all
// rays through a conservative wave patch box, require both ends of the
// ray segment between two horizontal planes inside cells of a continuous
// upward-wound terrain sheet, strictly below/above those planes.
export function waveTerrainCover(land,cells,{x0,z0,nx,nz,quads,gridPosition=null}){
  const g=land.geometry,p=g.attributes.position,ix=g.index,mat=land.material,pv=p.version,iv=ix.version,compile=mat.onBeforeCompile;
  // At reconstruction after exact compaction, gridPosition is the original
  // authored regular grid. It supplies only the same proof bands; runtime
  // identity checks below still certify the actual installed source and cells.
  let grid=gridPosition||p;gridPosition=null;
  const X=55,Z=-24,W=36,D=45,S=W+1,low=new Float32Array(W*D),high=new Float32Array(W*D);
  low.fill(-Infinity);high.fill(Infinity);
  for(let j=0;j<D;j++)for(let i=0;i<W;i++){
    const x=X+i,z=Z+j,r=x-x0,t=z-z0;if(r<0||t<0||r>=nx-1||t>=nz-1||!quads[t*(nx-1)+r])continue;
    const a=t*nx+r,b=a+1,c=a+nx,e=c+1;
    if(grid.getX(a)!==x||grid.getZ(a)!==z||grid.getX(b)!==x+1||grid.getZ(b)!==z||grid.getX(c)!==x||grid.getZ(c)!==z+1||grid.getX(e)!==x+1||grid.getZ(e)!==z+1)continue;
    low[j*W+i]=Math.min(grid.getY(a),grid.getY(b),grid.getY(c),grid.getY(e));
    high[j*W+i]=Math.max(grid.getY(a),grid.getY(b),grid.getY(c),grid.getY(e));
  }
  grid=null;
  const bands=[];
  for(let span=.5;span<=4.5;span+=.5)for(let l=16.5;l+span<=21.5;l+=.5){
    const h=l+span,table=new Uint16Array(S*(D+1));let count=0;
    for(let j=0;j<D;j++)for(let i=0;i<W;i++){
      const good=low[j*W+i]>l+.015&&high[j*W+i]<h-.015;
      const q=(j+1)*S+i+1;table[q]=table[q-1]+table[q-S]-table[q-S-1]+Number(!good);if(good)count++;
    }
    if(count)bands.push({l,h,table});
  }
  const children=cells?.children.map(o=>({o,g:o.geometry,index:o.geometry.index,version:o.geometry.index.version,mat:o.material,local:o.matrix.clone(),mask:o.layers.mask}))??[];
  const validMaterial=()=>land.material===mat&&mat.onBeforeCompile===compile&&!mat.transparent&&mat.opacity===1&&mat.depthWrite&&mat.depthTest&&mat.colorWrite&&!mat.alphaTest&&!mat.alphaHash&&!mat.wireframe&&!mat.clippingPlanes?.length&&!mat.displacementMap&&(mat.side===0||mat.side===2);
  const fullDraw=o=>o.geometry.drawRange.start===0&&o.geometry.drawRange.count===Infinity;
  let ex,ey,ez,allowed=false;
  function begin(camera,surface){
    allowed=false;
    if(!camera.isPerspectiveCamera||camera.near>.1||camera.fov>100||camera.aspect>3||!camera.layers.test(land.layers)||!validMaterial()||!fullDraw(land)||
       land.geometry!==g||g.attributes.position!==p||g.index!==ix||p.version!==pv||ix.version!==iv)return false;
    let parent=land.parent;for(;parent&&!parent.isScene;parent=parent.parent)if(!parent.visible)return false;
    if(!parent?.isScene||parent.overrideMaterial)return false;
    if(cells){
      if(cells.parent!==land.parent||cells.children.length!==children.length||!land.visible&&!cells.visible)return false;
      for(const q of children)if(!q.o.visible||q.o.parent!==cells||q.o.geometry!==q.g||q.g.attributes.position!==p||q.g.index!==q.index||q.index.version!==q.version||q.o.material!==q.mat||q.mat!==mat||!fullDraw(q.o)||q.o.matrixAutoUpdate||!q.o.matrix.equals(q.local)||q.o.layers.mask!==q.mask||q.mask!==land.layers.mask)return false;
    }else if(!land.visible)return false;
    land.updateWorldMatrix(true,false);surface.updateWorldMatrix(true,false);
    const m=land.matrixWorld.elements,k=surface.matrixWorld.elements;
    for(let i=0;i<16;i++)if(m[i]!==k[i]||i!==12&&m[i]!== (i%5===0?1:0))return false;
    if(cells){cells.updateWorldMatrix(true,false);if(!cells.matrixWorld.equals(land.matrixWorld))return false}
    ex=camera.position.x-m[12];ey=camera.position.y;ez=camera.position.z;
    if(!(ex>64&&ex<91&&ey>20&&ey<35&&ez>-20&&ez<18))return false;
    return allowed=true;
  }
  function hides(b){
    if(!allowed||b.max.y>=ey)return false;
    for(const {l,h,table} of bands){
      if(l<=b.max.y+.03||h>=ey-.65)continue;
      // At either plane, projection extrema of the box occur on its corners.
      const a=(ey-h)/(ey-b.min.y),c=(ey-l)/(ey-b.max.y);
      if(!(a>0&&c<1))continue;
      const xmin=ex+(b.min.x-ex)*(b.min.x>=ex?a:c),xmax=ex+(b.max.x-ex)*(b.max.x>=ex?c:a);
      const zmin=ez+(b.min.z-ez)*(b.min.z>=ez?a:c),zmax=ez+(b.max.z-ez)*(b.max.z>=ez?c:a);
      // Both projected planes, and hence the whole connecting ray segment,
      // lie in this rectangle of contiguous certified complete grid cells.
      let i=Math.floor(xmin-.01)-X,j=Math.floor(zmin-.01)-Z,u=Math.floor(xmax+.01)-X+1,v=Math.floor(zmax+.01)-Z+1;
      if(i<0||j<0||u>W||v>D||i>=u||j>=v)continue;
      if(table[v*S+u]-table[v*S+i]-table[j*S+u]+table[j*S+i]===0)return true;
    }
    return false;
  }
  return {begin,hides};
}
