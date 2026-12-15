// Verify the actual SVG curves as rendered, independently of the answer logic.
const assert=require('node:assert/strict');
const wirePlan=require('./wires.js');
const answers=[[2,0,1],[2,1,0],[2,0,3,1],[2,3,1,0],[3,1,4,0,2],[3,4,1,2,0],[4,2,5,0,3,1],[3,6,2,5,0,4,1]];
function samples(d) {
  const result=[];
  let [x,y]=d.split(' L ')[1].split(' ').map(Number);
  for (const segment of d.split(' C ').slice(1)) {
    const [x1,y1,x2,y2,endX,endY]=segment.split(' ').map(Number);
    assert(y<y1&&y1<y2&&y2<endY);
    for(let j=0;j<100;j++) {
      const t=j/100,s=1-t;
      const at=(a,b,c,d)=>s**3*a+3*s*s*t*b+3*s*t*t*c+t**3*d;
      result.push([at(x,x1,x2,endX),at(y,y1,y2,endY)]);
    }
    x=endX;y=endY;
  }
  result.push([x,y]);
  return result;
}
let total=0;
answers.forEach((expected,r)=>{
  const {order,wires}=wirePlan(r);
  assert.deepEqual([...order].sort(),wires.map((_,i)=>i));
  const lines=wires.map(w=>samples(w.d));
  const crossings=[];
  let angle=90,clearance=Infinity;
  lines.forEach((line,i)=>{
    assert.equal(wires[i].end,expected[i]);
    assert.equal(line[0][0],wires[i].x);
    assert.equal(line.at(-1)[0],wires[expected[i]].x);
    for(const [k,[x,y]] of line.entries()) {
      assert(x>=215&&x<=1457);
      if(!k)continue;
      for(let j=0;j<i;j++){
        const other=lines[j],dx=x-other[k][0],prev=line[k-1][0]-other[k-1][0];
        assert(Math.abs(y-other[k][1])<.001);
        if((prev<0)!==(dx<0)){
          const slope=pts=>Math.atan2(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);
          const diff=Math.abs(slope(line)-slope(other))*180/Math.PI;
          angle=Math.min(angle,diff,180-diff);
          crossings.push([x,y]);
          for(const [l,third] of lines.entries()) if(l!==i&&l!==j) {
            for (const [a,b] of third)clearance=Math.min(clearance,Math.hypot(a-x,b-y));
          }
        }
      }
    }
  });
  assert.equal(crossings.length,[2,3,3,5,6,8,10,14][r]);
  console.log('Round',r+1, 'crossings',crossings.length,'min angle',angle.toFixed(1),'degrees; closest third cable',clearance.toFixed(1));
  assert(angle>24 && clearance>38);
  total+=order.length;
});
assert.equal(total,37);
