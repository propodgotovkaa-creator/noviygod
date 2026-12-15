'use strict';
const $ = selector => document.querySelector(selector);
const stage = $('main'), scene = $('#scene'), art = $('#square'), nav = $('nav');
const visit = $('#visit'), back = $('#back'), full = $('#full'), hint = $('#hint');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const W = 1672, H = 941;
const canvas = $('canvas'), ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;
document.body.style.setProperty('--backdrop', 'url("' + art.src + '")');

// Coordinates in the original painting. Camera = source left, top and magnification.
const homes = [
  {
    name:'Запутанная гирлянда',
    camera:[87,0,2], door:[443,327], center:[390,230,265],
    edge:[[183,220],[271,136],[269,33],[340,32],[346,95],[440,12],[577,239],[556,387],[222,406],[222,302]],
    windows:[[278,313,46],[433,154,70],[441,311,43]], path:[[424,540],[443,489],[492,443],[493,414],[452,390]],
    details:[[326,277],[355,252],[371,226],[405,240],[439,245],[472,238],[501,225],[522,259],[552,276]]
  },
  {
    name:'Новогодние венки', tip:'Рассмотри венок и укрась второй точно так же.',
    camera:[608,0,2.13], door:[840,321], center:[838,216,230],
    edge:[[648,185],[831,5],[883,49],[884,13],[945,12],[940,106],[1028,182],[1001,206],[998,385],[860,384],[825,349],[800,382],[671,380],[674,203]],
    windows:[[735,301,65],[941,301,65],[839,299,51]],path:[[922,557],[933,496],[923,448],[887,414],[866,391]],
    details:[[781,192],[802,222],[848,236],[879,216],[894,168],[840,134],[800,149]]
  },
  {
    name:'Упакуй подарки', tip:'Разложи подарки по коробкам. Смотри на форму каждого предмета.',
    camera:[732,0,1.78], door:[1397,336], center:[1375,236,275],
    edge:[[1122,226],[1186,119],[1323,33],[1397,52],[1396,14],[1499,13],[1495,115],[1628,191],[1616,238],[1603,374],[1419,411],[1270,383],[1162,404],[1138,370]],
    windows:[[1296,269,127],[1399,316,48],[1503,288,43],[1573,279,44]],path:[[1135,525],[1151,472],[1208,439],[1253,415],[1370,396]],
    details:[[1193,329],[1244,346],[1520,315],[1327,119],[1285,234]]
  },
  {
    name:'Ледяной лабиринт', tip:'Проведи снеговика по дорожкам к домику. Обходи ледяные стены.',
    camera:[0,197,1.3], door:[340,763], center:[261,610,345],
    edge:[[7,653],[115,518],[119,425],[161,311],[136,243],[193,214],[234,272],[204,314],[257,470],[342,429],[508,633],[478,846],[295,866],[28,846]],
    windows:[[89,761,65],[206,754,91],[439,743,70],[331,602,50],[183,488,72]],path:[[622,935],[547,916],[444,899],[402,875],[344,852]],
    details:[[183,265],[153,486],[321,523],[420,647],[255,672],[337,734],[55,674]]
  },
  {
    name:'Найди отличия', tip:'Сравни две картинки. Нажми на то, чем они отличаются.',
    camera:[642,348,1.63], door:[1314,768], center:[1400,632,318],
    edge:[[1141,644],[1160,590],[1282,487],[1210,486],[1210,421],[1273,379],[1371,391],[1618,532],[1666,622],[1642,803],[1280,856],[1186,821]],
    windows:[[1329,600,98],[1223,724,51],[1515,696,74],[1595,720,52]],path:[[1072,934],[1158,908],[1230,878],[1325,846]],
    details:[[1515,700],[1314,750],[1434,550],[1534,594],[1388,491],[1251,458]]
  }
];

let hovered = null, focused = null, active = null, closeTimer;
const selected = () => active || hovered || focused;
function refresh() {
  hint.textContent = selected()?.name || ($('#tree').hidden?'Выбери домик':'Все задания выполнены! Нажми на ёлку, чтобы повторить салют');
  if (reduced.matches) render(0,0);
}
for (const h of homes) {
  const button = document.createElement('button');
  h.button = button;
  h.light = 0;
  const xs = h.edge.map(p=>p[0]), ys = h.edge.map(p=>p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  const w = Math.max(...xs)-x, height = Math.max(...ys)-y;
  Object.assign(button.style, {
    left:x/W*100+'%', top:y/H*100+'%', width:w/W*100+'%', height:height/H*100+'%',
    clipPath:'polygon('+ h.edge.map(([a,b])=> (a-x)/w*100+'% '+(b-y)/height*100+'%').join(',') + ')'
  });
  button.setAttribute('aria-label',h.name);
  button.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'touch' && !active) { hovered=h; refresh(); }
  });
  button.onpointerleave = () => { if (hovered===h) {hovered=null;refresh();} };
  button.onfocus = () => { if(button.matches(':focus-visible')) {focused=h;refresh();} };
  button.onblur = () => {focused=null;refresh();};
  button.onclick = e => openHouse(h,e.detail===0);
  nav.append(button);
}

let fromKeys = false;
function openHouse(h,keyboard) {
  if (active) return;
  holiday.stop();
  $('#credits').open=false;
  clearTimeout(closeTimer);
  active=h;
  hovered=focused=null;
  fromKeys=keyboard;
  const [x,y,z] = h.camera;
  scene.style.setProperty('--zoom',z);
  scene.style.setProperty('--x',-Math.min(x*z,W*(z-1))/W*100+'%');
  scene.style.setProperty('--y',-Math.min(y*z,H*(z-1))/H*100+'%');
  visit.classList.toggle('left',(h.center[0]-x)*z>W/2);
  $('#name').textContent=h.name;
  $('#tip').textContent=h.tip||'';
  visit.hidden=!!h.game;
  visit.inert=visit.hidden;
  visit.getBoundingClientRect();
  stage.classList.add('inside');
  if(h.game) openWorkshop(h.game);
  else back.focus({preventScroll:true});
  nav.inert=true;
  refresh();
}
function leaveHouse() {
  if (!active) return;
  if (!$('#workshop').hidden) closeWorkshop();
  const old=active;
  active=hovered=focused=null;
  stage.classList.remove('inside');
  nav.inert=false;
  visit.inert=true;
  closeTimer=setTimeout(()=>visit.hidden=true,reduced.matches?0:460);
  if (fromKeys) old.button.focus({preventScroll:true});
  holiday.square();
  refresh();
}
back.onclick=leaveHouse;
document.addEventListener('keydown', e=>{
  if ($('#rules').open) return;
  if (e.key==='Escape') leaveHouse();
  if (!active && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
    e.preventDefault();
    const i=homes.indexOf(focused||hovered);
    const delta=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
    homes[i<0?0:(i+delta+homes.length)%homes.length].button.focus({preventScroll:true});
  }
});
const root = document.documentElement;
if (document.fullscreenEnabled || document.webkitFullscreenEnabled) {
  full.hidden=false;
  const isFull=()=>document.fullscreenElement||document.webkitFullscreenElement;
  full.onclick=async()=>{
    try {
      if (isFull()) await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
    } catch { full.hidden=true; }
  };
  for(const event of ['fullscreenchange','webkitfullscreenchange']) document.addEventListener(event,()=>{
    full.classList.toggle('exit',!!isFull());
    full.setAttribute('aria-label',isFull()?'Выйти из полного экрана':'На весь экран');
  });
}

// Draw the changing light in the same coordinate system as the porcelain.
function softSpot(color, falloff) {
  const tile=document.createElement('canvas');
  tile.width=tile.height=128;
  const brush=tile.getContext('2d'), gradient=brush.createRadialGradient(64,64,0,64,64,64);
  for(const [r,a] of falloff) gradient.addColorStop(r,'rgba('+color+','+a+')');
  brush.fillStyle=gradient;
  brush.fillRect(0,0,128,128);
  return tile;
}
const light=softSpot('255,181,84',[[0,1],[.28,.62],[.68,.17],[1,0]]);
const white=softSpot('255,248,218',[[0,1],[.22,.9],[.55,.28],[1,0]]);
const flake=softSpot('245,249,255',[[0,1],[.39,.94],[.65,.55],[1,0]]);
const mist=softSpot('231,228,232',[[0,.72],[.45,.5],[1,0]]);
const snow=Array.from({length:178},()=>{
  const depth=Math.random()**2;
  return {x:Math.random()*W,y:Math.random()*H,r:1.4+depth*3.1,
    speed:17+depth*41,alpha:.35+.44*Math.random(),phase:Math.random()*6.28};
});
function spot(tile,x,y,r,alpha,ry=r){
  ctx.globalAlpha=Math.max(0,Math.min(1,alpha));
  ctx.drawImage(tile,x-r,y-ry,2*r,2*ry);
}
function atmosphere(t) {
  for(const [x,y] of [[307,39],[910,18],[1447,25]]) {
    for(let i=0;i<26;i++) {
      const k=(t*.38+i/26+x)%1;
      const drift=(24+13*Math.sin(t*1.2+x-k*4))*k;
      spot(mist,x+drift+Math.sin(i*27)*4,y-2-65*k,5+k*20,.074*(1-k),7+k*17);
    }
  }
  for(const s of snow) {
    const y=(s.y+s.speed*t)%(H+20)-10;
    const x=(s.x+t*s.speed*.15+17*Math.sin(s.phase+t*.72)+W)%W;
    spot(flake,x,y,s.r,s.alpha*(.8+.18*Math.cos(t+s.phase))*(y>810?.46:1));
  }
}

// The little sprigs in the snow bend at their stems. Keep the ceramic fir rigid.
const twigs=[
  [521,625,10,'M518 631L488 576L503 536L530 520L565 570L530 634Z'],
  [1045,679,-10,'M1038 677L1019 639L1036 613L1064 631L1072 675Z'],
  [504,842,4,'M496 842L484 803L522 770L544 801L524 846Z']
];
for(const b of twigs) b[3]=new Path2D(b[3]);
function sway(t) {
  for (const [x,y,p,outline] of twigs) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(.018*Math.sin(t*1.32+p)+.008*Math.sin(t*2.27+p));
    ctx.translate(-x,-y);
    ctx.clip(outline);
    ctx.drawImage(art,x-50,y-112,100,126,x-50,y-112,100,126);
    ctx.restore();
  }
}

let lastSelection, since=0;
function render(t,dt) {
  if(!art.naturalWidth) return;
  const still=reduced.matches, target=selected();
  if (lastSelection!==target){lastSelection=target;since=t;}
  ctx.clearRect(0,0,W,H);
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-over';
  if (!still) sway(t);
  ctx.globalCompositeOperation='screen';
  for(const [x,y] of [[582,495],[1095,507]]) {
    const a=.32+.06*Math.sin(t*2.4+x)+.03*Math.cos(t*5+y);
    spot(light,x,y,123,a);
    spot(white,x,y,28,a+.1);
    spot(light,x,y+154,112,a*.48,42);
  }
  for(const [i,h] of homes.entries()) {
    const goal=target===h?1:0;
    h.light=still?goal:h.light+(goal-h.light)*(1-Math.exp(-dt*7.5));
    const a=h.light;
    for(const [x,y,r] of h.windows) spot(light,x,y,r,.1+.044*Math.sin(t*1.75+x)+.37*a);
    if (a>.005) {
      const [cx,cy,r]=h.center;
      spot(light,cx,cy,r,.18*a);
      const [dx,dy]=h.door;
      spot(light,dx,dy+57,87,.39*a,63);
      if(!active) h.path.forEach(([x,y],j)=>{
        const phase=(t-since)*3.9-j;
        const w=still?.6:Math.exp(-phase*phase*.55);
        spot(white,x,y,31,a*(.12+.51*w),22);
      });
    }
    if(a>.005 || i===0) h.details.forEach(([x,y],j)=>{
      const pulse=still?.65:(.5+.5*Math.cos(t*3-j*.81))**4;
      spot(i===3?flake:light,x,y,27,(a*.72+(i===0?.35:0))*pulse);
      spot(white,x,y,7,a*pulse*.94);
    });
  }
  ctx.globalCompositeOperation='source-over';
  if (!still) atmosphere(t);
  if (!$('#award').hidden) {
    ctx.globalCompositeOperation='screen';
    spot(white,433,151,53,.25+.11*Math.cos(t*2));
    homes[0].details.forEach(([x,y],i)=>spot(light,x,y,32,.55+.3*Math.sin(t*3+i)));
    ctx.globalCompositeOperation='source-over';
  }
  if (!$('#wreathAward').hidden) {
    ctx.globalCompositeOperation='screen';
    spot(white,836,92,52,.25+.11*Math.cos(t*2));
    homes[1].details.forEach(([x,y],i)=>spot(light,x,y,22,.56+.34*Math.sin(t*3+i)));
    ctx.globalCompositeOperation='source-over';
  }
  if (!$('#giftAward').hidden) {
    ctx.globalCompositeOperation='screen';
    spot(white,1328,117,52,.28+.11*Math.cos(t*2));
    homes[2].details.forEach(([x,y],i)=>spot(light,x,y,29,.62+.3*Math.sin(t*3+i)));
    ctx.globalCompositeOperation='source-over';
  }
  if (!$('#iceAward').hidden) {
    ctx.globalCompositeOperation='screen';
    spot(white,234,514,49,.3+.1*Math.cos(t*2));
    homes[3].details.forEach(([x,y],i)=>spot(white,x,y,28,.54+.24*Math.sin(t*3+i)));
    ctx.globalCompositeOperation='source-over';
  }
  if (!$('#albumAward').hidden) {
    ctx.globalCompositeOperation='screen';
    spot(white,1385,487,48,.28+.12*Math.cos(t*2));
    homes[4].details.forEach(([x,y],i)=>spot(white,x,y,20,.48+.25*Math.sin(t*3+i)));
    ctx.globalCompositeOperation='source-over';
  }
  if(!$('#tree').hidden)lightTree(t);
  if (target && !active && focused===target){
    ctx.globalAlpha=.96;
    ctx.strokeStyle='#142643';
    ctx.lineWidth=9;
    ctx.lineJoin='round';
    ctx.beginPath();
    target.edge.forEach(([x,y])=>ctx.lineTo(x,y));
    ctx.closePath();
    ctx.stroke();
    ctx.lineWidth=4;
    ctx.strokeStyle='#ffe9b9';
    ctx.stroke();
  }
}
let frame, previous=0, clock=0;
function tick(now){
  const dt=Math.min((now-previous)/1000,.06);
  if(dt>=1/61 || !previous) {
    previous=now;
    clock+=dt;
    render(clock,dt);
  }
  frame=requestAnimationFrame(tick);
}
function start(){
  cancelAnimationFrame(frame);
  if(!document.hidden && $('#workshop').hidden){
    if(reduced.matches) render(0,0);
    else frame=requestAnimationFrame(tick);
  }
}
document.addEventListener('visibilitychange',start);
reduced.addEventListener('change',start);
if(art.complete) start(); else art.onload=start;
