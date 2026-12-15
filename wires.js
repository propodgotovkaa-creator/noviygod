'use strict';
// Each row lists disjoint neighbouring pairs that exchange places.
// All curves share a strictly increasing vertical parameter within each row.
function wirePlan(round) {
  const rounds=[
    [3, [[0],[1]],                      [0,2,1]],
    [3, [[1],[0],[1]],                  [1,0,2]],
    [4, [[0,2],[1]],                    [2,0,3,1]],
    [4, [[1],[0,2],[1],[0]],            [3,1,0,2]],
    [5, [[0,2],[1,3],[0,2]],            [2,3,0,4,1]],
    [5, [[1,3],[0,2],[1,3],[0,2]],      [1,4,2,0,3]],
    [6, [[0,2,4],[1,3],[0,2,4],[1,3]],  [4,1,3,0,5,2]],
    [7, [[1,3,5],[0,2,4],[1,3,5],[0,2,4],[1,5]], [3,5,1,4,6,0,2]]
  ];
  const [count,rows,order]=rounds[round];
  const pitch=[0,0,0,322,278,238,200,174][count];
  const x=lane=>836+(lane-(count-1)/2)*pitch;
  const heights=[226,...rows.slice(1).map((_,i)=>226+(i+1)*467/rows.length+12*Math.sin(3*round+i*2)),693];
  const wires=order.map((_,start)=>{
    let lane=start;
    const points=[{x:x(lane),y:heights[0]}];
    rows.forEach((pairs,k)=>{
      const next=lane+(pairs.includes(lane)?1:pairs.includes(lane-1)?-1:0);
      const y=heights[k], dy=heights[k+1]-y;
      const shift=j=>j===0||j===rows.length?0:pitch*.115*Math.sin(j*2+round);
      const a=x(lane)+shift(k), b=x(next)+shift(k+1);
      // Give unpaired cables room to curve out to the sides.
      const bow=next===lane?Math.min(pitch*.29,76)*(lane===0?-1:1):0;
      points.push({x:(a+b)/2+bow,y:y+dy/2},{x:b,y:y+dy});
      lane=next;
    });
    // Interpolate with a shared tangent through each point. Keep vertical
    // tangents only at the ends and at a genuine reversal of direction.
    const slopes=points.map((p,i)=>{
      const a=points[i-1], b=points[i+1];
      if(!a||!b||(p.x-a.x)*(b.x-p.x)<=0) return 0;
      return 2/((p.y-a.y)/(p.x-a.x)+(b.y-p.y)/(b.x-p.x));
    });
    let d='M '+x(start)+' 195 L '+x(start)+' 226';
    for (let j=1;j<points.length;j++){
      const a=points[j-1], b=points[j], h=(b.y-a.y)/3;
      d+=' C '+[a.x+h*slopes[j-1],a.y+h,b.x-h*slopes[j],b.y-h,b.x,b.y].join(' ');
    }
    return {d:d+' L '+x(lane)+' 736',end:lane,x:x(start)};
  });
  return {wires,order};
}
if(typeof module!=='undefined') module.exports=wirePlan;
