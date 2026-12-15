'use strict';
(() => {
  const board=$('#maze'),ice=$('#iceBoard'),texture=$('#frost');
  const figure=$('#snowman'),cottage=$('#cottage'),tracks=$('#tracks');
  const key='noviygod.maze.v1';
  const {count,plan}=winterMaze;
  const initial=(round,won)=>({round,won,cell:plan(round).start,version:2});
  function restore(){
    try{
      const s=JSON.parse(localStorage.getItem(key));
      if(s&&Number.isInteger(s.round)&&s.round>=0&&s.round<count&&typeof s.won==='boolean'){
        const map=plan(s.round);
        if(!s.version&&s.round!==0)return initial(s.round,s.won);
        if(Number.isInteger(s.cell)&&map.cells[s.cell]&&!map.cells[s.cell].outside&&s.cell!==map.goal)return s;
      }
    }catch{}
    return initial(0,false);
  }
  let state=restore(),layout;
  let pointer=null,raf=0,lastTime=0,distance=0,step=0,timer=0,home=false;
  const route=[];
  function award(){
    $('#iceAward').hidden=!state.won;
    if(state.won)homes[3].button.setAttribute('aria-label',homes[3].name+' — пройдено');
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify(state));}catch{}
    award();
  }
  award();

  // Stroke the same segments that separate the movement cells. Each
  // translucent layer runs through all junctions before the next bevel.
  function paint(){
    if(!layout||!texture.naturalWidth)return;
    const c=ice.getContext('2d'),path=new Path2D();
    const {width,walls}=layout;
    c.clearRect(0,0,W,H);
    c.lineCap='round';
    for(const [x,y,u,v] of walls){
      path.moveTo(x,y);path.lineTo(u,v);
    }
    for(const [x,y,r,from,to] of layout.arcs||[]){
      path.moveTo(x+r*Math.cos(from),y+r*Math.sin(from));
      path.arc(x,y,r,from,to);
    }
    function layer(w,offset,color,alpha=1,dx=0){
      c.save();
      c.translate(dx,offset*width);
      c.globalAlpha=alpha;
      c.lineWidth=w*width;
      c.strokeStyle=color;
      c.stroke(path);
      c.restore();
    }
    c.shadowColor='rgba(13,52,102,.38)';
    c.shadowOffsetX=width*.12;c.shadowOffsetY=width*.17;c.shadowBlur=width*.28;
    layer(1,.095,'#355a8a');
    c.shadowColor='transparent';
    const pattern=c.createPattern(texture,'repeat');
    layer(.98,.06,pattern,.51);
    layer(.98,-.03,'#214c85',.52);
    layer(.98,-.115,'#3b78a6');
    layer(.945,-.14,'#ecffff');
    layer(.88,-.14,'#7fcee2');
    layer(.80,-.125,'#3574a6');
    layer(.775,-.15,pattern,.92);
    layer(.74,-.155,'#3067a0',.34);
    layer(.69,-.158,pattern,.68);
    layer(.64,-.16,'#dbfaff',.23);
    // Frost gathers on the lit rim and fractures catch the light.
    let seed=state.round+189;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    c.save();
    for(const [x,y,u,v] of walls){
      const length=Math.hypot(u-x,v-y);
      c.save();c.translate(x,y-width*.14);
      c.rotate(Math.atan2(v-y,u-x));
      const side=y===v?-1:1;
      for(let k=0;k<length;k+=2+random()*5){
        const px=x+(y===v?k:-.41*width),py=y+(y===v?-.41*width:k);
        if(!layout.arcs&&walls.some(([a,b,d,e])=>Math.hypot(px-Math.min(d,Math.max(a,px)),
          py-Math.min(e,Math.max(b,py)))<width*.37))continue;
        const r=width*(.02+.064*random());
        c.fillStyle='rgba(241,253,255,'+(.28+.6*random())+')';
        c.beginPath();c.ellipse(k,side*width*(.406+.03*random()),r*1.8,r,0,0,Math.PI*2);c.fill();
      }
      for(let k=width*(.65+random());k<length-width*.45;k+=width*(1.35+random()*1.5)){
        const d=width*(.2+random()*.45)*(random()>.5?1:-1);
        c.beginPath();c.moveTo(k-d*.65,-width*.385);
        c.lineTo(k,-width*.12);c.lineTo(k-d*.25,width*.04);
        c.lineTo(k+d*.5,width*.35);
        c.strokeStyle='rgba(234,255,255,.56)';c.lineWidth=width*.024;c.stroke();
      }
      c.restore();
    }
    for(const [x,y,r,from,to] of layout.arcs||[]){
      for(let a=from;a<to;a+=(2+5*random())/r){
        const rim=r+(Math.sin(a)<0?1:-1)*width*(.37+random()*.07);
        c.fillStyle='rgba(250,255,255,'+(.3+.57*random())+')';
        c.beginPath();c.arc(x+rim*Math.cos(a),y+rim*Math.sin(a)-width*.14,
          width*(.04+random()*.075),0,Math.PI*2);c.fill();
      }
    }
    c.restore();
  }
  texture.addEventListener('load',paint);
  const position=(el,x,y)=>{
    el.style.left=x/W*100+'%';
    el.style.top=y/H*100+'%';
  };
  function look(angle){
    const dirs=['east','south','west','north'];
    figure.dataset.look=dirs[(Math.round(angle/(Math.PI/2))+4)%4];
  }
  function idle(){
    figure.classList.remove('walking');
    figure.style.removeProperty('--lift');
    figure.style.removeProperty('--lean');
    const p=layout.cells[state.cell];
    position(figure,p.x,p.y-3);
    figure.dataset.cell=state.cell;
  }
  function landscape(){
    const groves=[[],[],
      [[283,332,196],[370,695,122],[1355,676,195],[1264,267,118]],
      [[344,277,180],[1285,263,154]],
      [[836,291,182],[836,718,157]],
      [[265,211,115],[1407,211,115],[261,805,117],[1411,805,117]]
    ];
    const trees=$('#firbank');
    trees.replaceChildren();
    groves[state.round].forEach(([x,y,size],i)=>{
      const grove=document.createElement('i');
      position(grove,x,y);
      grove.style.width=size/W*100+'%';
      if(i%2)grove.style.setProperty('--mirror',-1);
      trees.append(grove);
    });
  }
  function release(){
    const id=pointer;
    pointer=null;
    board.classList.remove('guiding');
    if(id!==null&&board.hasPointerCapture(id))board.releasePointerCapture(id);
  }
  function stop(){
    release();
    cancelAnimationFrame(raf);
    raf=distance=lastTime=0;
    route.length=0;
    if(layout&&!home)idle();
  }
  function close(){
    stop();clearTimeout(timer);
    tracks.replaceChildren();
  }
  function draw(){
    close();
    layout=plan(state.round);
    home=false;
    board.inert=false;
    board.classList.remove('arrived','inside-home');
    reward.hidden=true;
    help.disabled=false;
    $('#round').textContent='Раунд '+(state.round+1)+' из '+count;
    const size=layout.unit-layout.width;
    figure.style.width=Math.min(154,size*.925)/W*100+'%';
    cottage.style.width=(layout.arcs?117:Math.min(171,size*.986))/W*100+'%';
    const target=layout.cells[layout.goal];
    position(cottage,target.x,target.y-3);
    step=0;
    landscape();
    const a=layout.cells[state.cell],b=layout.cells[a.links[0]];
    look(layout.motion?.(a,b)?.tangent(0)??Math.atan2(b.y-a.y,b.x-a.x));
    if(!state.round)figure.dataset.look='south';
    idle();
    paint();
  }
  function arrive(){
    home=true;
    release();
    route.length=0;
    help.disabled=true;
    board.inert=true;
    const end=state.round===count-1;
    state=initial(end?0:state.round+1,state.won||end);
    save();
    $('#feedback').textContent='Снеговик добрался до дома!';
    figure.dataset.look='north';
    board.classList.add('arrived');
    timer=setTimeout(()=>{
      board.classList.add('inside-home');
      timer=setTimeout(()=>showReward(end),reduced.matches?0:1040);
    },reduced.matches?0:400);
  }
  function footprint(x,y,angle){
    const mark=document.createElement('i');
    const size=Math.min(14,layout.unit*.082);
    mark.style.width=size/W*100+'%';
    mark.style.rotate=angle+'rad';
    position(mark,x,y+size*1.35);
    tracks.append(mark);
    mark.onanimationend=()=>mark.remove();
    if(tracks.children.length>16)tracks.firstChild.remove();
  }
  function update(now){
    raf=0;
    if(home||!route.length)return;
    const a=layout.cells[state.cell],b=layout.cells[route[0]];
    const arc=layout.motion?.(a,b);
    const dx=b.x-a.x,dy=b.y-a.y,length=arc?.length??Math.hypot(dx,dy);
    const speed=Math.max(425,layout.unit*2.1)*Math.min(1.75,1+.18*(route.length-1));
    const elapsed=Math.min(45,lastTime?now-lastTime:16);
    lastTime=now;
    distance=Math.min(length,distance+elapsed*speed/1000);
    const t=distance/length;
    const {x,y}=arc?arc.point(t):{x:a.x+dx*t,y:a.y+dy*t};
    const angle=arc?arc.tangent(t):Math.atan2(dy,dx);
    look(angle);
    const stride=Math.min(54,layout.unit*.31);
    const before=step;
    step+=elapsed*speed/1000/stride;
    if(!reduced.matches){
      const lean=Math.sin(step*Math.PI);
      figure.classList.add('walking');
      figure.style.setProperty('--lift',(-Math.abs(lean)*5)+'%');
      figure.style.setProperty('--lean',(lean*5)+'deg');
      if(Math.floor(before)!==Math.floor(step)){
        const lateral=(Math.floor(step)%2===0?1:-1)*stride*.18;
        footprint(x-Math.sin(angle)*lateral,y+Math.cos(angle)*lateral,angle);
      }
    }
    position(figure,x,y-3);
    if(t===1){
      state.cell=route.shift();
      figure.dataset.cell=state.cell;
      distance=0;
      if(state.cell===layout.goal){
        idle();arrive();return;
      }
      save();
    }
    if(route.length)raf=requestAnimationFrame(update);
    else{lastTime=0;idle();}
  }
  function enqueue(path){
    for(const k of path){
      // Backtracking cancels steps that have not yet begun.
      if(route.length>1&&route.at(-2)===k)route.pop();
      else route.push(k);
    }
    if(route.length&&!raf)raf=requestAnimationFrame(update);
  }
  function point(e){
    const rect=board.getBoundingClientRect();
    const end=route.at(-1)??state.cell;
    if(end!==layout.goal)enqueue(layout.trace(end,(e.clientX-rect.left)*W/rect.width,(e.clientY-rect.top)*H/rect.height));
  }
  board.onpointerdown=e=>{
    if(home||rules.open||e.button!==0||!e.isPrimary||pointer!==null)return;
    e.preventDefault();
    board.setPointerCapture(e.pointerId);
    pointer=e.pointerId;
    board.classList.add('guiding');
    if(!figure.contains(e.target))point(e);
  };
  board.onpointermove=e=>{
    if(e.pointerId!==pointer)return;
    for(const sample of e.getCoalescedEvents?.()||[])point(sample);
    point(e);
  };
  board.onpointerup=e=>{if(e.pointerId===pointer){point(e);release();}};
  board.onpointercancel=board.onlostpointercapture=e=>{
    if(e.pointerId===pointer)pointer=null;
    board.classList.remove('guiding');
  };
  document.addEventListener('keydown',e=>{
    if(workshop.hidden||board.hidden||board.inert||rules.open||home||e.metaKey||e.ctrlKey||e.altKey)return;
    const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(!Object.hasOwn(dirs,e.key))return;
    e.preventDefault();
    if(e.repeat&&route.length>=2)return;
    const end=route.at(-1)??state.cell;
    if(end===layout.goal)return;
    const a=layout.cells[end],[dx,dy]=dirs[e.key];
    enqueue(layout.arrow?layout.arrow(end,dx,dy):layout.trace(end,a.x+dx*layout.stepX,a.y+dy*layout.stepY));
  });
  window.addEventListener('blur',()=>{if(!board.hidden&&!workshop.hidden&&!home)release();});
  homes[3].game={
    field:board,background:$('#snowfield'),draw,pause:stop,close,
    steps:[
      'Помоги снеговику дойти до домика с красной дверью.',
      'Веди снеговика пальцем или мышкой. Можно нажимать на дорожку перед ним.',
      'Попал в тупик? Вернись к развилке и попробуй другой путь.',
      'Хочешь усложнить игру? Чтобы лучше ориентироваться в пространстве, перед каждым шагом говори вслух, куда идёшь — вправо, влево, вверх или вниз.'
    ],
    resume:()=>state.round||state.cell!==layout.start,
    message:end=>end?'Снеговик дома!':'Путь найден!'
  };
})();
