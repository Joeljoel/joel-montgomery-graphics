import * as T from './vendor/three.module.min.js';

// Local shell anchors with the Filter Works blue ribbons, hot cores and warm sparks.
export function bossDischarge(room,anchors){

  const GROUP=5,MAX=GROUP*24*12,N=GROUP*24;
  const positions=new Float32Array(MAX*3),colors=new Float32Array(MAX*3);
  const specks=new Float32Array(N*3),sparkColors=new Float32Array(N*3);
  const make=(p,c)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('color',new T.BufferAttribute(c,3).setUsage(T.DynamicDrawUsage));
    g.setDrawRange(0,0);return g;
  };
  const trails=make(positions,colors),dust=make(specks,sparkColors);
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,opacity:.8});
  const texels=new Uint8Array(16*16*4);
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const r=Math.hypot(i-7.5,j-7.5)/7.5,k=(j*16+i)*4;
    texels[k]=texels[k+1]=texels[k+2]=255;
    texels[k+3]=Math.round(255*Math.max(0,1-r)**1.65);
  }
  const ember=new T.DataTexture(texels,16,16,T.RGBAFormat);
  ember.magFilter=ember.minFilter=T.LinearFilter;ember.needsUpdate=true;
  const points=new T.PointsMaterial({map:ember,vertexColors:true,transparent:true,size:.152,
    depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,opacity:.92});
  const bolts=new T.Mesh(trails,mat),sparks=new T.Points(dust,points);
  bolts.name='Boss branching arcs';sparks.name='Boss electrical sparks';
  bolts.visible=sparks.visible=false;bolts.frustumCulled=sparks.frustumCulled=false;
  room.add(bolts,sparks);
  const R=(n)=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return ((n^n>>>15)>>>0)/4294967296};
  const sat=x=>Math.max(0,Math.min(1,x));
  const update=(g,n)=>{g.setDrawRange(0,n);g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true};
  let vertices=0,motes=0,last=-1;
  const point=(a,b,c,k)=>{positions[vertices]=a;colors[vertices++]=k[0];positions[vertices]=b;colors[vertices++]=k[1];positions[vertices]=c;colors[vertices++]=k[2]};
  const ribbon=(a,b,width,col)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],norm=Math.hypot(dx,dy,dz)||1;
    let ux=dy/norm,uy=-dx/norm,uz=0;
    if(Math.abs(dx)+Math.abs(dy)<.35*norm){ux=dz/norm;uy=0;uz=-dx/norm}
    ux*=width;uy*=width;uz*=width;
    point(a[0]+ux,a[1]+uy,a[2]+uz,col);point(a[0]-ux,a[1]-uy,a[2]-uz,col);
    point(b[0]-ux,b[1]-uy,b[2]-uz,col);point(a[0]+ux,a[1]+uy,a[2]+uz,col);
    point(b[0]-ux,b[1]-uy,b[2]-uz,col);point(b[0]+ux,b[1]+uy,b[2]+uz,col);
  };
  return (age,duration)=>{
    if(age<0||age>=duration){bolts.visible=sparks.visible=false;last=-1;return}
    const frame=Math.floor(age*27),faded=sat((duration-age)/.22);
    if(last!==frame){
      last=frame;vertices=0;
      anchors.forEach(([a,b],i)=>{
        const t=age-i*.027,seed=frame*829+i*413;
        if(t<0||t>.17&&R(seed+1)>(.78-.31*age/duration))return;
        let previous=a;
        for(let k=1;k<=8;k++){
          const f=k/8,jitter=Math.sin(Math.PI*f);
          const next=a.map((v,j)=>v+(b[j]-v)*f+(R(seed+k*19+j*137)-.5)*jitter*.68);
          ribbon(previous,next,.043,[.12,.32,.95]);
          ribbon(previous,next,.016,[.78,.92,1]);
          previous=next;
          if(k!==3&&k!==5)continue;
          const side=k===3?-1:1;
          let branch=next;
          for(let j=1;j<=3;j++){
            const u=j/3,tip=[next[0]+side*u*.65,next[1]+u*.66,next[2]+u*.39+(R(seed+j*31)-.5)*.19];
            ribbon(branch,tip,.017,[.18,.50,1]);
            ribbon(branch,tip,.006,[.61,.84,1]);
            branch=tip;
          }
        }
      });
      update(trails,vertices/3);
    }
    mat.opacity=.83*faded;
    bolts.visible=trails.drawRange.count>0;
    motes=0;
    anchors.forEach(([a,b],i)=>{
      for(let k=0;k<18;k++){
        const seed=i*997+k*47,life=.24+.32*R(seed+1);
        const delay=R(seed+2)*Math.max(.05,duration-.2),t=age-delay;
        if(t<0||t>life)continue;
        const v=1.6+2.4*R(seed+4),theta=R(seed+6)*Math.PI*2,lum=(1-t/life)*faded;
        const o=k%2?a:b,hot=k%4===0;
        specks[motes]=o[0]+Math.cos(theta)*v*t;sparkColors[motes++]=lum*(hot?.68:1);
        specks[motes]=o[1]+2.4*t-6*t*t;sparkColors[motes++]=lum*(hot?.93:.54);
        specks[motes]=o[2]+Math.sin(theta)*v*t;sparkColors[motes++]=lum*(hot?1:.22);
      }
    });
    update(dust,motes/3);
    sparks.visible=motes>0;
  };
}
