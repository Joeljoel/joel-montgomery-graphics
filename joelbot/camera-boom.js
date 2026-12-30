// Only gameplay collision shapes. Test the whole segment anew on each draw,
// including after a teleport or a long frame. No dependency on rendered LOD.
export function lensRadius(near,aspect,fov){
  // Enclose eye and all four near-plane corners even when the final framing
  // tilts off the arm. Allow a little extra for paving relief and the probes.
  return near*Math.hypot(1,Math.tan(fov*Math.PI/360)*Math.hypot(1,aspect))+.048;
}

// The Canopy reservation extends over the wave pool. Index its actual
// polygon by metre of Z so an underwater probe only visits nearby edges.
// This is the same odd/even crossing rule as the map's plateau footprint.
let rows,firstRow;
function indexPlateau(plateau){
  firstRow=Math.floor(plateau.z0);
  rows=Array.from({length:Math.floor(plateau.z1)-firstRow+1},()=>[]);
  const poly=plateau.poly;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j];
    for(let k=Math.floor(Math.min(a[1],b[1]));k<=Math.floor(Math.max(a[1],b[1]));k++)
      rows[k-firstRow].push(a,b);
  }
}
function onPlateau(x,z){
  const edges=rows[Math.floor(z)-firstRow];
  let inside=false;
  if(edges)for(let i=0;i<edges.length;i+=2){
    const a=edges[i],b=edges[i+1];
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
}

function solid(d,b,x,y,z,pad){
  const fit=d.waveWestFit;
  if(fit&&fit.owns(b)){
    const room=fit.sample(x,z,y);
    if(room!=null)return !room;
  }
  if(b===d.canopy.floor){
    // Collision for feet combines boards with the ground. The camera needs
    // the air between them. Use the same tread polygons as the board mesh.
    const deck=y+pad>=deckBottom?b.deckAt(x,z):null;
    if(deck!=null&&y<=deck+pad&&y>=deck-.41-pad)return true;
    return onPlateau(x-d.origin,z)&&y<=d.canopy.terrainAt(x,z)+pad;
  }
  // Reject open water before the more expensive perimeter polygon.
  if(b===d.recess.path&&d.wave.contains(x,z))return false;
  if(b===d.berm&&d.openings.wave(x-d.origin,z))return false;
  if(b.kind==='waveFloor'&&y>b.topAt(x,z)+pad)return false;
  if(b===d.entryHeadlandFit?.wall)return d.entryHeadlandFit.inside(x,z);
  if(b.contains){
    if(!b.contains(x,z))return false;
  }else if(b.radius){
    if((x-b.x)**2+(z-b.z)**2>b.radius*b.radius)return false;
  }else if(Math.abs(x-b.x)>b.w/2||Math.abs(z-b.z)>b.d/2)return false;
  if(!b.topAt)return true;
  const top=b.topAt(x,z);
  if(b.kind==='canopyRockFit')return y<=top+pad&&y>=b.bottomAt(x,z)-pad;
  return y<=top+pad&&(!b.flight||y>=top-b.thickness-pad);
}

function touches(d,b,x,y,z,p){
  // The four side probes extend beyond the lens diagonal, including
  // diagonal approaches. The centre also picks up narrow vertical faces.
  if(solid(d,b,x,y,z,p))return true;
  return solid(d,b,x+p,y,z,p)||solid(d,b,x-p,y,z,p)||
    solid(d,b,x,y,z+p,p)||solid(d,b,x,y,z-p,p);
}

let lastFloor,deckTop,deckBottom;
export function clearArm(d,a,e,p,candidates=null){
  const x=a.x,y=a.y,z=a.z,dx=e.x-x,dy=e.y-y,dz=e.z-z;
  const length=Math.hypot(dx,dy,dz);
  const xmin=Math.min(x,e.x)-p,xmax=Math.max(x,e.x)+p;
  const zmin=Math.min(z,e.z)-p,zmax=Math.max(z,e.z)+p;
  const ymin=Math.min(y,e.y)-p,ymax=Math.max(y,e.y)+p;
  // The service lift has a see-through front. Only the rider can look
  // through it. The roof, guides, upper terrace and all other solids stay.
  const lift=d.hillside?.lift;
  const inCage=lift?.frontScreen&&dz>0&&Math.abs(x-lift.x)<1.92&&Math.abs(z-lift.z)<2&&
    y>=lift.h&&y<lift.h+2.95;
  let end=1;
  for(const b of candidates?candidates(d,xmin,xmax,zmin,zmax):d.platforms){
    if(inCage&&(b===lift.frontScreen||b===lift.frontGuard||b===lift.gates[0]))continue;
    if(b.broken||b.car!==undefined||b.kind==='tutorialSlideFence'||b.kind==='tutorialFence'||
       b.kind==='tutorialFront'||b.kind==='wardenRail')continue; // Spinning wheel cars use the existing rim test.
    const w=b.w*.5,h=b.d*.5;
    if(b.x+w<xmin||b.x-w>xmax||b.z+h<zmin||b.z-h>zmax)continue;
    // The runout and other ramps can rise above their nominal bed height.
    const floor=b.flight?-Infinity:b.h-(b.thickness??1.6);
    if(floor>ymax||(!b.topAt&&b.h<ymin))continue;
    // Explicit static island bound from its analytic height profile. Never infer from an arbitrary platform h.
    if(b.cameraCeiling!==undefined&&ymin>b.cameraCeiling+1e-9)continue;
    // Cache the actual highest board, which can be above the terrain box.
    if(b===d.canopy.floor){
      if(lastFloor!==b){
        lastFloor=b;deckTop=b.h;indexPlateau(d.canopy.geom.plateau);
        deckBottom=Infinity;
        const walks=d.canopy.walks;
        for(const route of [...walks.routes,...walks.links,walks.spur])for(const bay of route.bays){
          deckTop=Math.max(deckTop,bay.height);
          deckBottom=Math.min(deckBottom,bay.height-.41);
        }
      }
      if(ymin>deckTop)continue;
    }
    // The wave basin is convex. If the padded bounds lie completely
    // inside it, the arm cannot cross its surrounding plaza.
    if(b.kind==='hub'&&d.wave.contains(xmin,zmin)&&d.wave.contains(xmax,zmin)&&
      d.wave.contains(xmin,zmax)&&d.wave.contains(xmax,zmax))continue;
    if(b===d.berm){
      // The outer berm is outside the plaza's inscribed circle.
      const r=d.round.r-p;
      if((x-b.x)**2+(z-b.z)**2<r*r&&(e.x-b.x)**2+(e.z-b.z)**2<r*r)continue;
    }
    // Slab intersection is exact for boxes. For the other shapes restrict
    // work to the part of the arm inside their padded bounds.
    let lo=0,hi=end;
    if(dx){
      const t=(b.x-x)/dx,r=(w+p)/Math.abs(dx);
      lo=Math.max(lo,t-r);hi=Math.min(hi,t+r);
    }
    if(dz){
      const t=(b.z-z)/dz,r=(h+p)/Math.abs(dz);
      lo=Math.max(lo,t-r);hi=Math.min(hi,t+r);
    }
    if(dy){
      const bottom=(floor-p-y)/dy,top=b.topAt?(dy>0?Infinity:-Infinity):(b.h+p-y)/dy;
      lo=Math.max(lo,Math.min(bottom,top));hi=Math.min(hi,Math.max(bottom,top));
    }
    if(lo>hi)continue;
    if(!b.contains&&!b.topAt&&!b.radius&&b!==d.entryHeadlandFit?.wall){
      end=lo;
    }else if(b.kind==='rocker'&&b.radius&&!b.contains&&!b.topAt){
      // The two circular Pump/Staff switch bases are true cylinders, not
      // arbitrary outlines. Intersect their padded radius analytically.
      // Four axial probes can miss a lens grazing the rounded 45° edge.
      const u=x-b.x,v=z-b.z,R=b.radius+p;
      const A=dx*dx+dz*dz,B=u*dx+v*dz,C=u*u+v*v-R*R;
      if(A){
        const D=B*B-A*C;
        if(D<0)continue;
        const root=Math.sqrt(D),hit=Math.max(lo,(-B-root)/A);
        if(hit<=Math.min(hi,(-B+root)/A))end=hit;
      }else if(C<=0)end=lo;
    }else{
      // Fixed world spacing, independent of zoom and frame time. Refine the
      // first contact so moving along a curved wall doesn't step by a sample.
      const n=Math.max(1,Math.ceil((hi-lo)*length/.068)),step=(hi-lo)/n;
      for(let i=0;i<=n;i++){
        let t=lo+step*i;
        if(!touches(d,b,x+dx*t,y+dy*t,z+dz*t,p))continue;
        let free=i?t-step:lo;
        for(let j=0;i&&j<6;j++){
          const m=(free+t)*.5;
          if(touches(d,b,x+dx*m,y+dy*m,z+dz*m,p))t=m;
          else free=m;
        }
        end=free;break;
      }
    }
    if(end<=0)return 0;
  }
  return end;
}

// Some curved contacts are defined for the player's centre, without the
// rectangular wall skin. When touching one, find room for the lens on the
// player's side instead of pinning the arm to zero even while looking away.
export function freePivot(d,a,p,candidates=null){
  const q=a.clone();
  for(let i=0;i<10;i++){
    const turn=i*Math.PI/4;
    if(i<8)q.set(a.x+Math.cos(turn)*p*1.5,a.y,a.z+Math.sin(turn)*p*1.5);
    else q.set(a.x,a.y+(i===8?.24:-.24),a.z);
    if(clearArm(d,q,q,p,candidates)){
      let lo=0,hi=1;
      const probe=a.clone();
      for(let j=0;j<5;j++){
        const m=(lo+hi)/2;
        probe.lerpVectors(a,q,m);
        if(clearArm(d,probe,probe,p,candidates))hi=m;
        else lo=m;
      }
      a.lerp(q,hi);
      return true;
    }
  }
  return false;
}
