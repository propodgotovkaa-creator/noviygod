'use strict';
const assert=require('node:assert/strict'),maze=require('./ice.js');
let previous=0;
for(let r=0;r<maze.count;r++){
  const {cells,nx,ny,start,goal,stepX,stepY,walls,trace,arcs,motion,arrow,unit}=maze.plan(r);
  const playable=cells.filter(c=>!c.outside);
  const queue=[start],parents=new Map([[start,null]]);
  for(const k of queue){
    const c=cells[k];
    for(const j of c.links)if(!parents.has(j)){
      parents.set(j,k);
      queue.push(j);
    }
    for(let j=0;j<cells.length;j++){
      const target=cells[j];
      const seen=trace(k,target.x,target.y);
      let at=k;
      for(const step of seen){
        assert(cells[at].links.includes(step));
        const a=cells[at],b=cells[step];
        if(!arcs)assert.equal(+(a.x===b.x)+ +(a.y===b.y),1);
        at=step;
      }
      if(k!==goal&&c.links.includes(j))assert.deepEqual(seen,[j]);
    }
    const dirs=[[-1,0],[1,0],[0,-1],[0,1]];
    if(arcs){
      if(k===goal)continue;
      assert.deepEqual(dirs.flatMap(([dx,dy])=>arrow(k,dx,dy)).sort(),c.links.slice().sort());
      for(const j of c.links){
        const arc=motion(c,cells[j]);
        if(!arc)continue;
        for(let frame=0;frame<=20;frame++){
          const p=arc.point(frame/20);
          assert(Math.abs(Math.hypot(p.x-cells[goal].x,p.y-cells[goal].y)-c.r)<1e-6);
          assert.equal(Math.round(c.r/unit-.5),Math.round(cells[j].r/unit-.5));
        }
      }
      const inner=k>=16?goal:k+8;
      const edge=arcs.some(([x,y,r,a,b])=>Math.abs(c.r-unit/2-r)<1e-6&&a<c.a&&c.a<b);
      assert.equal(c.links.includes(inner),!edge);
      const next=k-k%8+(k+1)%8;
      const px=cells[goal].x+(c.r-unit/2)*Math.cos(c.a+Math.PI/8);
      const py=cells[goal].y+(c.r-unit/2)*Math.sin(c.a+Math.PI/8);
      assert.equal(c.links.includes(next),!walls.some(([x,y])=>Math.hypot(px-x,py-y)<1e-6));
      continue;
    }
    for(const [dx,dy] of dirs){
      const x=c.x+stepX*dx/2,y=c.y+stepY*dy/2;
      const eps=1e-6;
      const wall=walls.some(([a,b,d,e])=>x>=a-eps&&x<=d+eps&&y>=b-eps&&y<=e+eps);
      const neighbor=k+dx+nx*dy;
      assert.equal(c.links.includes(neighbor),!wall);
      if(wall)assert.deepEqual(trace(k,c.x+dx*5000,c.y+dy*5000),[]);
    }
  }
  assert.equal(parents.size,playable.length);
  assert.equal(cells.reduce((n,c)=>n+c.links.length,0),2*(playable.length-1));
  const path=[];
  for(let j=goal;j!==null;j=parents.get(j))path.unshift(j);
  const bends=path.filter((k,i)=>i&&i+1<path.length&&k-path[i-1]!==path[i+1]-k).length;
  assert(path.length>previous);
  previous=path.length;
  console.log('Round',r+1,'steps',path.length-1,arcs?'curved path':'turns '+bends,'dead ends',cells.filter((c,i)=>c.links.length===1&&i!==start&&i!==goal).length);
}
