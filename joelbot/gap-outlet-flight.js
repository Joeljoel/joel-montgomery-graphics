// Shared outlet geometry for the simulation and the stream shader's uniforms.
// Measured from PalmOutlet.glb, relative to the kit's wall socket.
export const BORE={out:1.9805,up:-.2783,radius:1.35,depth:1.83,lean:.14,source:6.7};
export const GRAVITY=9.8,WORKS_FRONT_RATE=1.85;
const SPEED=3.2,RISE=.7,WORKS_RELEASE_SHOT=3.25;

export function outletFlight(heading,face,lip){
  const scale=face.scale??1,speed=SPEED*scale,join=Math.tan(BORE.lean)*speed/GRAVITY;
  const from={x:lip.x,y:lip.y+RISE*scale,z:lip.z};
  // Where the fall's tangent equals the bore's slope, in the bore's own frame.
  const x=heading*(from.x-face.x)-BORE.out*scale+speed*join;
  const y=from.y-face.y-BORE.up*scale-GRAVITY*join*join/2;
  const cos=Math.cos(BORE.lean),sin=Math.sin(BORE.lean),pace=Math.hypot(speed,GRAVITY*join);
  const behind=x*cos-y*sin+BORE.depth*scale;
  const start=join-behind/pace,mouth=start+BORE.depth*scale/pace;
  return {scale,speed,join,from,start,mouth,inner:(BORE.source-BORE.depth)*scale/pace,
    offset:-(x*sin+y*cos),landAt:base=>Math.sqrt(2*Math.max(.1,from.y-base)/GRAVITY)};
}

export const worksImpactAge=(mouth,land)=>(land-mouth)/WORKS_FRONT_RATE;

export function worksGapOutlet(z){
  const face={x:31.84,y:11.65,z,scale:.76,heading:-1};
  // The release point is tucked just inside the sloping bore.
  const lip={x:face.x-1.7*face.scale,y:face.y-1.51*face.scale,z};
  const flight=outletFlight(face.heading,face,lip);
  return {face,lip,age:shot=>shot?WORKS_RELEASE_SHOT-shot:Infinity,
    impactAge:base=>worksImpactAge(flight.mouth,flight.landAt(base))};
}
