'use strict';

// The first weave is the original warm-up. Each later cable is laid out
// as a sequence of columns and the rows where it changes columns.
// A decreasing row number sends the cable back UP the board.
const layouts = [
  null,
  [
    [[3,12,7],[2,3]], [[7,1,11],[1,5]], [[11,14,5,3],[0,6,4]]
  ],
  [
    [[2,10,7,9],[0,2,5]], [[5,12],[3]],
    [[9,6,3,2],[1,6,3]], [[12,14,10,5],[2,6,4]]
  ],
  [
    [[2,8,9],[2,6]], [[5,14,12],[3,4]],
    [[9,13,5],[0,5]], [[12,6,4,0,2],[1,4,0,3]]
  ],
  [
    [[1,5,14,10],[3,0,4]], [[4,8,13],[1,5]], [[7,2,4],[2,6]],
    [[10,6,7],[3,5]], [[13,9,1],[1,4]]
  ],
  [
    [[1,9,13],[3,6]], [[4,5,1],[0,6]], [[7,13,3,10],[1,2,4]],
    [[10,14,7],[3,5]], [[13,6,4],[0,5]]
  ],
  [
    [[1,7,1],[0,3]], [[3,2,8],[2,4]], [[6,4,13],[2,6]],
    [[8,9,14,11],[3,2,4]], [[11,13,6],[3,5]], [[13,5,3],[1,5]]
  ],
  [
    [[1,2,12,9],[3,0,5]], [[3,13],[3]], [[5,0,3],[1,5]], [[7,8,1],[1,4]],
    [[9,4,5],[2,6]], [[11,14,11],[2,4]], [[13,10,7],[1,6]]
  ]
];
const sequence = [
  [0,2,1], [1,0,2], [2,3,0,1], [3,1,0,2],
  [0,4,2,1,3], [2,1,4,0,3], [2,5,3,0,4,1], [0,5,1,4,6,3,2]
];

// Keep the original board IDs for saved games and the exact shape of the curves.
const garlandRounds=[0,1,3,4,6,7];
function wirePlan(index) {
  const round=garlandRounds[index];
  const order=sequence[round];
  if(!round) return {order,wires:[
    {x:514,end:2,d:'M 514 195 L 514 226 C 514 265 633 304 692 343 C 751 382 817 421 870 460 C 923 498 966 537 1014 576 C 1062 615 1158 654 1158 693 L 1158 736'},
    {x:836,end:0,d:'M 836 195 L 836 226 C 836 265 740 304 692 343 C 644 382 585 421 548 460 C 510 498 455 537 455 576 C 455 615 514 654 514 693 L 514 736'},
    {x:1158,end:1,d:'M 1158 195 L 1158 226 C 1158 265 1251 304 1251 343 C 1251 382 1221 421 1192 460 C 1162 498 1073 537 1014 576 C 955 615 836 654 836 693 L 836 736'}
  ]};
  const routes=layouts[round];
  const x=c=>836+86*(c-7);
  const wires=routes.map(([cols,rows])=>{
    const points=[[x(cols[0]),210]];
    rows.forEach((row,i)=>{
      for (const col of [cols[i],cols[i+1]]) {
        const dx=13*Math.sin(row*1.65+round);
        const dy=10*Math.cos(col*1.12+round);
        points.push([x(col)+dx,271+row*64+dy]);
      }
    });
    const tail=cols[cols.length-1];
    points.push([x(tail),721]);
    return {x:x(cols[0]),end:routes.findIndex(([c])=>c[0]===tail),d:curve(points,round)};
  });
  return {order,wires};
}

// Round off corners with tangent cubic arcs. Use more slack on long runs.
function curve(points,round) {
  // Give the whole layout the same gentle sweep. Applying this to all
  // cables together keeps their relative positions at every crossing.
  const warp=([x,y])=>{
    const fade=Math.min(1,(y-210)/90,(721-y)/90);
    const dx=fade*19*Math.sin(y/59+round);
    return [x+dx, y+fade*17*Math.cos((x+dx)/86+round)];
  };
  const line=(a,b)=>{
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/95);
    const at=t=>warp(toward(a,b,t));
    let d='';
    for(let i=0;i<n;i++){
      const u=i/n,v=(i+1)/n,h=.001/n;
      const c1=toward(at(u),at(u+h),1/(3*n*h));
      const c2=toward(at(v),at(v-h),1/(3*n*h));
      d+=' C '+[c1,c2,at(v)].map(pair).join(' ');
    }
    return d;
  };
  const pair=p=>p.map(v=>Math.round(v*10)/10).join(' ');
  const toward=(p,q,f)=>p.map((v,i)=>v+(q[i]-v)*f);
  const edge=(p,q)=>toward(p,q,Math.min(.485,78/Math.hypot(p[0]-q[0],p[1]-q[1])));
  let last=points[0], d='M '+pair(last);
  for(let i=1;i<points.length-1;i++){
    const p=points[i], a=edge(p,points[i-1]), b=edge(p,points[i+1]);
    d+=line(last,a)+' C '+[toward(a,p,.57),toward(b,p,.57),b].map(warp).map(pair).join(' ');
    last=b;
  }
  return d+line(last,points[points.length-1]);
}
wirePlan.count=garlandRounds.length;
if(typeof module!=='undefined') module.exports=wirePlan;
