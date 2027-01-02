import * as T from 'three';

/** Open navigation ribbon, not a collision surface. Uses the same world-space
 * waypoints as the flight objective. Resources belong to the calling scene. */
export function makeFlightGuide(points, {color=0x69d9e8, width=5.6, name='FlightGuide'}={}) {
  if(!Array.isArray(points)||points.length<2||points.some((p,i)=>!p||![p.x,p.y,p.s].every(Number.isFinite)||(i>0&&p.s<=points[i-1].s))||!Number.isFinite(width)||width<=0)throw Error('Invalid flight guide route');
  const root=new T.Group();root.name=name;
  const owned=[];
  const material=new T.MeshBasicMaterial({color,transparent:true,opacity:.65,depthWrite:false});owned.push(material);
  // Linear segments avoid a smoothing spline cutting across a moon or obstacle.
  for(const side of [-1,1]){
    const curve=new T.CurvePath();
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      curve.add(new T.LineCurve3(new T.Vector3(a.x+side*width,a.y-3,-a.s),new T.Vector3(b.x+side*width,b.y-3,-b.s)));
    }
    const geometry=new T.TubeGeometry(curve,Math.max(24,points.length*16),.065,3,false);owned.push(geometry);
    root.add(new T.Mesh(geometry,material));
  }
  const positions=[];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],count=Math.max(1,Math.floor((b.s-a.s)/10));
    for(let k=1;k<=count;k++){
      const t=k/(count+1),x=T.MathUtils.lerp(a.x,b.x,t),y=T.MathUtils.lerp(a.y,b.y,t)-3,s=T.MathUtils.lerp(a.s,b.s,t);
      positions.push(x-1,y,-s+1.3,x,y,-s,x,y,-s,x+1,y,-s+1.3);
    }
  }
  const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const arrows=new T.LineBasicMaterial({color,transparent:true,opacity:.8});owned.push(geometry,arrows);
  root.add(new T.LineSegments(geometry,arrows));
  let closed=false;
  return {root,resources:owned,dispose(){if(closed)return;closed=true;root.removeFromParent();for(const r of owned){try{r.dispose();}catch{}}root.clear();}};
}
