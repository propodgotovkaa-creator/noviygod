// Check the actual SVG geometry. The wires can double back, so checking x
// at a single height cannot tell whether two wires touch or cross twice.
const assert=require('node:assert/strict');
const wirePlan=require('./wires.js');
const answers=[[2,0,1],[1,2,0],[2,3,1,0],[3,4,1,2,0],[0,3,5,4,2,1],[4,6,1,0,2,5,3]];
const minus=(p,q)=>[p[0]-q[0],p[1]-q[1]];
const cross=(a,b)=>a[0]*b[1]-b[0]*a[1];
const distance=(p,q)=>Math.hypot(...minus(p,q));
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function sample(path) {
  const [start,...parts]=path.slice(2).split(/ (?=[LC] )/);
  const points=[start.split(' ').map(Number)];
  for(const part of parts){
    const a=points.at(-1), coords=part.slice(2).split(' ').map(Number);
    const p=[a];
    for(let i=0;i<coords.length;i+=2) p.push(coords.slice(i,i+2));
    const count=Math.ceil(p.slice(1).reduce((n,v,i)=>n+distance(v,p[i]),0)/3);
    for(let j=1;j<=count;j++){
      let q=p;
      while(q.length>1) q=q.slice(1).map((v,i)=>lerp(q[i],v,j/count));
      points.push(q[0]);
    }
  }
  return points;
}
function intersections(a,b,same) {
  const hits=[];
  for(let i=1;i<a.length;i++){
    const p=a[i-1],u=minus(a[i],p);
    for(let j=same?i+2:1;j<b.length;j++){
      const q=b[j-1];
      if(Math.abs(q[0]-p[0])>9||Math.abs(q[1]-p[1])>9)continue;
      const v=minus(b[j],q), det=cross(u,v);
      if(!det) continue;
      const w=minus(q,p), t=cross(w,v)/det, s=cross(w,u)/det;
      if(t<0||s<0||t>=1||s>=1)continue;
      const sine=Math.abs(det)/(Math.hypot(...u)*Math.hypot(...v));
      hits.push({point:lerp(p,a[i],t),angle:Math.asin(Math.min(1,sine))*180/Math.PI});
    }
  }
  return hits;
}
let total=0;
answers.forEach((expected,r)=>{
  const {order,wires}=wirePlan(r);
  assert.deepEqual([...order].sort(),expected.map((_,i)=>i));
  assert.deepEqual(wires.map(w=>w.end),expected);
  const lines=wires.map(w=>sample(w.d));
  const crossings=[],hits=wires.map(()=>0);
  let angle=90,clearance=Infinity,spacing=Infinity,gap=Infinity;
  for(const [i,line] of lines.entries()) {
    assert.equal(line[0][0],wires[i].x);
    assert.equal(line.at(-1)[0],wires[expected[i]].x);
    assert(line[0][1]<=220 && line.at(-1)[1]>=710);
    assert(line.every(([x,y])=>x>=210&&x<=1462&&y>=195&&y<=736));
    assert.equal(intersections(line,line,true).length,0);
    for(let j=0;j<i;j++){
      const joint=intersections(line,lines[j],false);
      for(const hit of joint) {
        hits[i]++;hits[j]++;
        angle=Math.min(angle,hit.angle);
        for(const p of crossings) spacing=Math.min(spacing,distance(p,hit.point));
        crossings.push(hit.point);
        lines.forEach((other,k)=>{
          if(k!==i&&k!==j)for(const p of other) clearance=Math.min(clearance,distance(p,hit.point));
        });
      }
      // Reject near misses outside a small neighbourhood of each crossing.
      for (const p of line) {
        if(joint.some(h=>distance(h.point,p)<48)) continue;
        for(const q of lines[j]) {
          if(Math.abs(p[0]-q[0])<42&&Math.abs(p[1]-q[1])<42) gap=Math.min(gap,distance(p,q));
        }
      }
    }
  }
  console.log('Round',r+1,'crossings',crossings.length,'hits',hits.join('/'),'angle',angle.toFixed(1),'third wire',clearance.toFixed(1),'spacing',spacing.toFixed(1),'gap',gap.toFixed(1));
  assert.equal(crossings.length,[2,6,11,14,20,23][r]);
  assert(angle>35 && clearance>36 && spacing>40 && gap>24);
  if(r>0)assert(Math.min(...hits)>=3);
  total+=order.length;
});
assert.equal(total,28);
assert.equal(wirePlan.count,6);
