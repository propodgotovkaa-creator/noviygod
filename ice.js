'use strict';
const winterMaze = (() => {
  // Bit 1 opens a passage to the right, bit 2 opens one below.
  // Dots are outside the ice. All open edges work in both directions.
  const maps=[
    {start:12,goal:5,rows:["310302","112330","111010"]},
    {start:6,goal:21,rows:["2332230","1021032","1232220","1101110"]},
    null,
    {start:4,goal:44,rows:["...222...","..31012..",".3031302.","123023110","111101110"]},
    {start:49,goal:0,rows:["2312..1122","2230..2232","1031111222","2232..3302","1100..0100"]},
    {start:22,goal:32,rows:["..3033230..",".322222132.","10212012230","12311030210",".133303030.","..0001110.."]}
  ];
  function connect(cells,a,b){
    cells[a].links.push(b);
    cells[b].links.push(a);
  }
  function plan(index){
    if(index===2)return rings();
    const {rows,start,goal}=maps[index],nx=rows[0].length,ny=rows.length;
    const stepX=1380/nx,stepY=718/ny;
    const unit=Math.min(stepX,stepY);
    const width=Math.min(52,unit*.265);
    const x=i=>146+stepX*i,y=j=>151+stepY*j;
    const cells=Array.from({length:nx*ny},(_,i)=>({
      x:x(i%nx+.5),y:y(Math.floor(i/nx)+.5),links:[],outside:rows[Math.floor(i/nx)][i%nx]==='.'
    }));
    const walls=[];
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const k=j*nx+i,mask=Number(rows[j][i]);
      if(cells[k].outside)continue;
      if(!i||cells[k-1].outside)walls.push([x(i),y(j),x(i),y(j+1)]);
      if(!j||cells[k-nx].outside)walls.push([x(i),y(j),x(i+1),y(j)]);
      if(mask&1)connect(cells,k,k+1);
      else walls.push([x(i+1),y(j),x(i+1),y(j+1)]);
      if(mask&2)connect(cells,k,k+nx);
      else walls.push([x(i),y(j+1),x(i+1),y(j+1)]);
    }
    function trace(origin,px,py){
      const dx=(px-cells[origin].x)/stepX,dy=(py-cells[origin].y)/stepY;
      const horizontal=Math.abs(dx)>Math.abs(dy);
      const offset=horizontal?dx:dy,across=horizontal?dy:dx;
      if(Math.abs(across)>.56)return [];
      const stride=Math.sign(offset)*(horizontal?1:nx);
      const result=[];
      for(let i=0;i<Math.round(Math.abs(offset));i++){
        if(!cells[origin].links.includes(origin+stride))break;
        origin+=stride;
        result.push(origin);
      }
      return result;
    }
    return {nx,ny,start,goal,stepX,stepY,unit,width,cells,walls,trace};
  }

  // Three concentric tracks, each divided into eight sectors. Distances
  // are measured along the ice-free arc, including at the angle seam.
  function rings(){
    const cx=836,cy=514,unit=92,width=22,angle=Math.PI/4,start=0,goal=24;
    const polar=(r,a)=>({x:cx+r*Math.cos(a),y:cy+r*Math.sin(a)});
    const cells=Array.from({length:24},(_,i)=>{
      const r=(3.5-Math.floor(i/8))*unit,a=Math.PI+(i%8)*angle;
      return {r,a,...polar(r,a),links:[]};
    });
    cells.push({r:0,x:cx,y:cy,links:[]});
    for(const branch of [
      [0,7,6,5,13,14,15,8,9,10,18,19,20,21,22,24],
      [0,1,2,3,11],[5,4],[13,12],[18,17,16,23]
    ]){
      for(let i=1;i<branch.length;i++)connect(cells,branch[i-1],branch[i]);
    }
    const arcs=[[cx,cy,4*unit,0,2*Math.PI]],walls=[];
    const around=(i,dir)=>i-i%8+(i%8+dir+8)%8;
    const inward=i=>i>=16?goal:i+8;
    for(let i=0;i<goal;i++){
      const {a,r,links}=cells[i],left=a-angle/2,right=a+angle/2;
      if(!links.includes(around(i,1))){
        const p=polar(r-unit/2,right),q=polar(r+unit/2,right);
        walls.push([p.x,p.y,q.x,q.y]);
      }
      if(!links.includes(inward(i)))arcs.push([cx,cy,r-unit/2,left,right]);
    }
    function trace(origin,px,py){
      if(origin===goal)return [];
      const radius=Math.hypot(px-cx,py-cy),{a,r}=cells[origin];
      const raw=Math.atan2(py-cy,px-cx)-a;
      const da=Math.atan2(Math.sin(raw),Math.cos(raw))/angle;
      const result=[];
      if(Math.abs(radius-r)<unit*.5){
        for(let i=0;i<Math.round(Math.abs(da));i++){
          const k=around(origin,Math.sign(da));
          if(!cells[origin].links.includes(k))break;
          result.push(k);origin=k;
        }
      }else if(Math.abs(da)<.54||radius<unit){
        const inside=radius<r;
        for(let i=0;i<Math.round(Math.abs(radius-r)/unit)&&origin!==goal;i++){
          const k=inside?inward(origin):origin-8;
          if(!cells[origin].links.includes(k))break;
          result.push(k);origin=k;
        }
      }
      return result;
    }
    function arrow(i,dx,dy){
      const {a,links}=cells[i];
      const d=Math.round((Math.atan2(dy,dx)-a)/(2*angle)+1e-7);
      const k=[i-8,around(i,1),inward(i),around(i,-1)][(d+8)%4];
      return links.includes(k)?[k]:[];
    }
    function motion(a,b){
      if(a.r!==b.r)return null;
      const delta=Math.atan2(Math.sin(b.a-a.a),Math.cos(b.a-a.a));
      return {length:a.r*Math.abs(delta),point:t=>polar(a.r,a.a+delta*t),
        tangent:t=>a.a+delta*t+Math.sign(delta)*Math.PI/2};
    }
    return {unit,width,cells,start,goal,trace,arcs,walls,arrow,motion};
  }
  return {count:maps.length,plan};
})();
if(typeof module!=='undefined')module.exports=winterMaze;
