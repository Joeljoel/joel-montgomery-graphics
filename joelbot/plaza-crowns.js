// Leaves and blossoms for the two low spreading trees above the Sun Wheel plaza.
// Each limb keeps its old crown's place, height, reach, seed values and corner count (380 triangles), but grows
// arching folded leaves from a twig on the limb's end. Every leaf is a closed, thin solid, so the walls' own
// single-sided material shows it from above and below. Plain numbers only; the shared bake gives one colour per part.
const GREENS=[0x126745,0x3d8d37,0x77ad38,0x94bb38],BARK=0x865936,BLOOM=[0xf15d2f,0xffb627];
const LEAVES=23,mix=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
const along=(p,...terms)=>terms.reduce((q,[d,s])=>q.map((v,i)=>v+d[i]*s),p);

// Origin: the end of the limb. turn: the limb's heading. lift: the old crown's seeded height, 0 to 1.
// sizes: its eleven seeded leaf sizes. blooms: its four seeded [x,z] flower offsets.
export function plazaCrown(limb,turn,lift,sizes,blooms){
  const parts=new Map(),centre=.4+lift;
  // Normals are smooth within a sheet and break between sheets: at the midrib and along the margins.
  function sheet(color,points,tris){
    if(!parts.has(color))parts.set(color,{color,position:[],normal:[]});
    const out=parts.get(color),normals=points.map(()=>[0,0,0]);
    for(const t of tris){
      const n=cross(sub(points[t[1]],points[t[0]]),sub(points[t[2]],points[t[0]]));
      for(const i of t)normals[i]=along(normals[i],[n,1]);
    }
    // At a very sharply folded corner, averaged normals can cross the face plane.
    // Keep a smooth vertex normal where valid; use its own geometric face normal
    // only for the exceptional opposing/near-tangent vertex, preserving topology.
    for(const t of tris){
      const face=unit(cross(sub(points[t[1]],points[t[0]]),sub(points[t[2]],points[t[0]])));
      for(const i of t){const n=unit(normals[i]),d=n.reduce((sum,v,j)=>sum+v*face[j],0);out.position.push(...points[i]);out.normal.push(...(d>.05?n:face))}
    }
  }
  const basis=d=>{const u=unit(cross(d,[1,0,0]));return [u,cross(d,u)]};
  // Three-sided stem through [point,radius] rings. Zero radius closes to a point.
  function stem(color,rings){
    const [u,v]=basis(unit(sub(rings[rings.length-1][0],rings[0][0]))),points=[],tris=[];
    rings.forEach(([p,r],i)=>{
      const a=i*3-3;
      if(!r){points.push(p);for(let k=0;k<3;k++)tris.push([a+k,a+(k+1)%3,i*3]);return}
      for(let k=0;k<3;k++){
        const q=k*Math.PI*2/3,next=(k+1)%3;
        points.push(along(p,[u,r*Math.cos(q)],[v,r*Math.sin(q)]));
        if(i)tris.push([a+k,a+next,a+3+next],[a+k,a+3+next,a+3+k]);
      }
    });
    sheet(color,points,tris);
  }
  // The twig that carries the whole rosette.
  stem(BARK,[[[0,-.06,0],.085],[[0,centre*.5,0],.06],[[0,centre+.38,0],.02]]);

  for(let n=0;n<LEAVES;n++){
    // Low leaves sweep out and nod, high ones close the dome. More of them face away from the trunk.
    const t=n/(LEAVES-1),phase=n*3.7+limb*1.9+sizes[0]*5,spin=n*2.399963+sizes[1]*3;
    let away=Math.atan2(Math.sin(spin),Math.cos(spin));away-=.45*Math.sin(away);
    const heading=turn+away,c=Math.cos(heading),s=Math.sin(heading);
    const rise=mix(-.5,.8,t),size=.84+.42*(sizes[n%sizes.length]/1.9-.68);
    // Tips end on the old crown's ellipsoid, 1.75 by 1.18 by 1.63 and turned with its limb.
    const edge=1/Math.hypot(Math.cos(heading+turn)/1.75,Math.sin(heading+turn)/1.63);
    const far=edge*Math.sqrt(1-rise*rise)*size*(1-.22*Math.max(0,-Math.cos(away)));
    const y0=mix(.1+.35*centre,centre+.35,t),y1=centre+1.18*rise*size,knee=mix(y0,y1,.6)+.34*far;
    const half=(.23+.07*Math.hypot(far,y1-y0))*(.94+.12*Math.sin(phase*2.3));
    const roll=.35*Math.sin(phase),curl=.2*Math.sin(phase*1.7);
    function at(k,width,e){
      const x=.9*k*(1-k)*far+k*k*far,y=(1-k)*(1-k)*y0+2*k*(1-k)*knee+k*k*y1;
      const dx=.9*(1-k)*far+1.1*k*far,dy=2*(1-k)*(knee-y0)+2*k*(y1-knee),l=Math.hypot(dx,dy);
      const w=width*half,raise=e?e*w*Math.sin(roll):.42*w,side=curl*k*k+e*w*Math.cos(roll);
      const out=x-raise*dy/l;
      return [out*c-side*s,y+raise*dx/l,out*s+side*c];
    }
    // Root, two rows of margin, rib, margin, then the tip.
    const p=[at(0,0,0)];
    for(const [k,w] of [[.34,1],[.7,.8]])for(const e of [-1,0,1])p.push(at(k,w,e));
    p.push(at(1,0,0));
    const tone=Math.max(0,Math.min(3,Math.round(.55+2.1*t+.65*Math.sin(phase)+.35*(limb%3-1))));
    const pick=(...ids)=>ids.map(i=>p[i]);
    sheet(GREENS[tone],pick(0,2,3,5,6,7),[[0,2,1],[1,2,4],[1,4,3],[3,4,5]]);
    sheet(GREENS[tone],pick(0,1,2,4,5,7),[[0,2,1],[1,2,4],[1,4,3],[3,4,5]]);
    sheet(GREENS[Math.max(0,tone-1)],pick(0,1,3,4,6,7),[[0,1,2],[1,3,4],[1,4,2],[3,5,4]]);
  }

  // Five-petalled stars on stalks, over the old flower positions and at the top of the leaves.
  blooms.forEach(([x,z],j)=>{
    const head=[x,centre+1.11*Math.sqrt(1-(x*x+z*z)/2.86),z];
    stem(GREENS[1],[[[0,centre+.3,0],.035],[head,0]]);
    const axis=unit([x*.5,1,z*.5]),[u,v]=basis(axis),R=.36*(.9+.1*Math.sin(limb*2+j*1.7)),rim=[];
    for(let k=0;k<10;k++){
      const a=k*Math.PI/5+j,r=R*(k%2?.56:1);
      rim.push(along(head,[u,r*Math.cos(a)],[v,r*Math.sin(a)],[axis,k%2?.05:.1]));
    }
    for(let k=0;k<10;k+=2)sheet(BLOOM[j%2],[head,rim[(k+9)%10],rim[k],rim[k+1]],[[0,1,2],[0,2,3]]);
    sheet(BLOOM[j%2],[along(head,[axis,-.13]),...rim],rim.map((_,k)=>[0,1+(k+1)%10,1+k]));
  });
  return [...parts.values()];
}
