// Terminal civil works. All static faces use the existing sector materials,
// including the sandstone atlas, timber grain and baked lantern pools.
const {min,max,sin}=Math;
const oak=0x835c41,wood=0xa7794f,iron=0x344052,dark=0x472d32;
export function throat(R,s){
  return R.ease((s-(R.approach-20))/28);
}
export function excavation(R,s,pts){
  const k=throat(R,s);
  if(!k)return pts;
  const bay=R.ease((s-R.station+26)/14)*R.ease((R.station+27-s)/14);
  // Keep the gable visible under the convex shoulder of the descent.
  const lift=7.6*R.ease((s-R.approach+10)/23)*R.ease((R.station-4-s)/19);
  const side=v=>{
    const w=4.88+.24*sin(s*.32+v)+(v>0?2.27*bay:0);
    return [[.76*w,-1.42],[w,-.72],[w+.14,1.03],[w,2.91],
      [w-.16,4.41+.5*lift],[.81*w,5.37+lift],[.5*w,5.96+lift]].map(([x,y])=>[v*x,y]);
  };
  const bore=[...side(-1),[0,6.32+lift+.26*sin(.26*s)],...side(1).reverse()];
  return pts.map(([x,y],j)=>[R.mix(x,bore[j][0],k),R.mix(y,bore[j][1],k)]);
}

export function terminal(R,line,b,from,to,slab,hash){
  const {end,station}=R,{quad,beam,lamp}=b;
  if(to<=R.approach-16||from>=end+20)return;
  // Rise out of the abutment. The compacted strip overlaps the stringers
  // under every sleeper. Shoulders extend through the cleft wall.
  const at=(s,x,y)=>line.point(s,x,y);
  if(!b.dry)for(let s=max(from,R.approach-16);s<min(end+20,to);s++){
    const apron=t=>1-R.ease((t-R.approach+16)/12);
    const grade=t=>-.45-45*apron(t);
    const p=(t,x,h)=>at(t,x*(1+4*apron(t)),t>end?-.14:grade(t)+h);
    for(const v of [-1,1]){
      for(const [a,h,c,k,color] of [[0,.186,1.04,.186,0x644648],
        [1.04,.186,1.38,0,0x725048],[1.38,0,10,0,0x845647]]){
        quad(color,p(s,v*a,h),p(s,v*c,k),p(s+1,v*c,k),p(s+1,v*a,h),false,
          {shade:.66+.12*hash(s,v,a)});
      }
      if(s>=end||s%2)continue;
      // Broken ballast along the toes, flush in the grade.
      for(let i=0;i<4;i++){
        const j=hash(s,v,i),x=v*(1.08+.29*j),t=s+.5*i;
        const top=p(t,x,.21-.14*j),a=p(t-.11,x-.13,.045),c=p(t+.17,x+.18,0);
        for(const u of [-1,1]){
          const d=p(t+.17*u,x-.12*u,.05);
          quad(i%2?0x684748:0x996655,a,d,top,top);
          quad(0x906558,top,d,c,c);
        }
      }
    }
  }
  // Leave the bay open behind the gated deck. The receding sets and
  // alternating lamps give strong parallax on the last brake pulls.
  for(let s=station+12;s<end;s+=12){
    const back=end-s;
    if(s<from||s>=to)continue;
    const p=(x,y,z=0)=>line.point(s-z,x,y);
    const side=back%24?1:-1;
    lamp(p(3.13*side,2.37),1.12);
    if(b.dry)continue;
    beam(oak,p(-5.35,5.1),p(5.35,5.1),.48,.5);
    for(const v of [-1,1]){
      const x=3.96*v;
      beam(oak,p(x,-.58),p(x,5.22),.44);
      beam(wood,p(x,3.38),p(v*2.39,5),.29);
      for(const h of [.02,3.31,4.77])beam(iron,p(x,h-.11),p(x,h+.11),.49);
      beam(dark,p(x,5.25),p(x,6.85),.42);
      slab(b,p,4.95*v,-.28,.33,.98,.93,1.94,s+v);
    }
    beam(iron,p(side*3.91,2.99),p(side*3.13,2.99),.098);
    beam(iron,p(side*3.13,2.99),p(side*3.13,2.81),.056);
  }
  // A stopped drift. Only the bonded infill is dynamic. The jambs,
  // header and rough rock remain around the hole after the hit.
  if(from>end||to<=end)return;
  const p=(x,y,z=0)=>line.point(end-z,x,y);
  for(const v of [-1,1]){
    lamp(p(2.77*v,2.91,.94),1.21);
    if(b.dry)continue;
    beam(0x4f3336,p(5.27*v,-1.3,-.68),p(5.27*v,7.84,-.68),6.18,1.4);
    for(let i=0;i<9;i++){
      const h=i*.76-.11;
      for(let j=0;j<3;j++){
        const x=2.35+j*1.27+.46*(i%2);
        slab(b,p,v*(x+.58),h,-.45,.88,.54,.69,91+i*6+j+v,true);
      }
    }
    const x=v*2.45;
    beam(oak,p(x,-.52,.28),p(x,5.16,.28),.52);
    beam(wood,p(x,3.61,.53),p(v*3.85,5.04,.53),.28);
    for(const y of [.21,2.55,3.46,4.66]){
      beam(iron,p(x,y-.14,.28),p(x,y+.14,.28),.58);
      for(const u of [-1,1])b.rivet(p(x+.16*u,y,.58),.086);
    }
    beam(iron,p(x,3.46,.49),p(v*2.77,3.46,.94),.09);
    slab(b,p,v*3.99,.08,.17,1.21,.81,1.31,73+v,true);
  }
  if(b.dry)return;
  beam(0x553337,p(-4,6.48,-.73),p(4,6.48,-.73),1.55,3.4);
  for(let i=-3;i<=3;i++)slab(b,p,1.2*i,5.91,-.3,1.18,1.02,1.07,i+203,true);
  beam(wood,p(-4.04,5.01,.35),p(4.04,5.01,.35),.67,.54);
  beam(iron,p(-2.81,5.32,.36),p(2.81,5.32,.36),.71,.14);
}
