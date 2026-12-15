'use strict';
const field=$('#field');
const cords=$('#cords'), switches=$('#switches'), lamps=$('#lamps');

const saveKey='noviygod.garland.v1';
let progress={round:0,step:0,won:false};
try {
  const p=JSON.parse(localStorage.getItem(saveKey));
  if(p && Number.isInteger(p.round) && p.round>=0) {
    const index=garlandRounds.findIndex(id=>id>=p.round);
    if(garlandRounds[index]!==p.round) p.step=0;
    p.round=index;
  }
  if(p && Number.isInteger(p.round) && p.round>=0 && p.round<wirePlan.count &&
      Number.isInteger(p.step) && p.step>=0 && p.step<wirePlan(p.round).order.length &&
      typeof p.won==='boolean') progress=p;
} catch { /* Private browsing may only allow in-memory progress. */ }

function syncProgress() {
  const {won}=progress;
  $('#award').hidden=!won;
  if (won) homes[0].button.setAttribute('aria-label',homes[0].name+' — пройдено');
}
function saveProgress(){
  syncProgress();
  try { localStorage.setItem(saveKey,JSON.stringify({...progress,round:garlandRounds[progress.round]})); } catch {}
}
syncProgress();
let plan,roundIndex,step,busy=false,animation=0,celebration=0;
const paths=[];
const svgNS='http://www.w3.org/2000/svg';
function shape(parent,name,attrs) {
  const node=document.createElementNS(svgNS,name);
  for (const [attr,value] of Object.entries(attrs)) node.setAttribute(attr,value);
  parent.append(node);
  return node;
}
function cord(wire) {
  // Lay each complete cable over earlier ones, including its edge and shadow.
  const group=shape(cords,'g',{'stroke-linecap':'round',fill:'none'});
  const draw=(width,color,dy=0)=>shape(group,'path',{d:wire.d,stroke:color,
    'stroke-width':width,transform:'translate(0 '+dy+')'});
  draw(24,'#efd3bd');
  draw(19,'#b99c88',3);
  const route=draw(16,'#111c39');
  draw(12,'#23375f',-1);
  draw(4,'#5c78a0',-3);
  const pulse=draw(10,'#ffcf51');
  pulse.setAttribute('visibility','hidden');
  paths.push({route,pulse});
}
function part(parent,tag,style,x) {
  const node=document.createElement(tag);
  node.className=style;
  node.style.left=(100*x/W)+'%';
  parent.append(node);
  return node;
}
function drawRound() {
  help.disabled=false;
  roundIndex=progress.round;
  step=progress.step;
  plan=wirePlan(roundIndex);
  busy=false;
  paths.length=0;
  reward.hidden=true;
  field.inert=false;
  $('#round').textContent='Раунд '+(roundIndex+1)+' из '+wirePlan.count;
  cords.replaceChildren();
  switches.replaceChildren();
  lamps.replaceChildren();
  plan.wires.forEach((w,i)=>{
    cord(w);
    part(switches,'div','socket',w.x);
    const bulb=part(lamps,'button','lamp',w.x);
    bulb.onclick=()=>answer(i);
  });
  for (let j=0;j<step;j++) markLit(plan.order[j]);
  promptSwitch();
  if(!reduced.matches) field.animate([{opacity:0},{opacity:1}],{duration:320});
}
function markLit(startIndex){
  switches.children[startIndex].className='socket used';
  const bulb=lamps.children[plan.wires[startIndex].end];
  bulb.className='lamp lit';
  bulb.disabled=true;
}
function promptSwitch(){
  const target=plan.order[step];
  switches.children[target].className='socket active';
  [...lamps.children].forEach((bulb,i)=>{
    bulb.setAttribute('aria-label','Лампочка '+(i+1)+(bulb.disabled?', горит':''));
  });
  $('#feedback').textContent='Найди лампочку для выключателя '+(target+1)+' слева.';
}
function sendLight(index,onFinish){
  if(reduced.matches) {onFinish();return;}
  const {route,pulse}=paths[index], length=route.getTotalLength();
  const halo=shape(cords,'circle',{r:25,fill:'#ffb42066'});
  const spark=shape(cords,'circle',{r:10,fill:'#fffbe0',stroke:'#ffd33f','stroke-width':4});
  pulse.setAttribute('stroke-dasharray',length+' '+length);
  pulse.setAttribute('stroke-dashoffset',length);
  pulse.setAttribute('visibility','visible');
  const startTime=performance.now();
  function travel(time){
    const fraction=Math.max(0,Math.min(1,(time-startTime)/Math.min(2100,560+length*.48)));
    const p=route.getPointAtLength(fraction*length);
    for (const node of [halo,spark]) {
      node.setAttribute('cx',p.x);
      node.setAttribute('cy',p.y);
    }
    pulse.setAttribute('stroke-dashoffset',(1-fraction)*length);
    if(fraction<1) animation=requestAnimationFrame(travel);
    else {
      halo.remove();
      spark.remove();
      pulse.setAttribute('visibility','hidden');
      onFinish();
    }
  }
  travel(startTime);
}
function answer(i) {
  if (busy || rules.open || workshop.hidden || lamps.children[i].disabled) return;
  const startIndex=plan.order[step], selectedLamp=lamps.children[i];
  if (plan.wires[startIndex].end!==i) {
    selectedLamp.classList.remove('wrong');
    void selectedLamp.offsetWidth;
    selectedLamp.classList.add('wrong');
    $('#feedback').textContent='Попробуй ещё раз.';
    return;
  }
  busy=true;
  help.disabled=true;
  const keyboard=selectedLamp.matches(':focus-visible');
  const last=step+1===plan.order.length;
  const finished=last && roundIndex===wirePlan.count-1;
  // Save before the light starts, so leaving mid-animation never loses a hit.
  progress={round:last?(roundIndex+1)%wirePlan.count:roundIndex,step:last?0:step+1,won:finished||progress.won};
  saveProgress();
  sendLight(startIndex,()=>{
    markLit(startIndex);
    step++;
    if(last){
      celebration=setTimeout(()=>showReward(finished),reduced.matches?0:740);
    } else {
      busy=false;
      help.disabled=false;
      promptSwitch();
      if(keyboard) lamps.querySelector(':enabled').focus({preventScroll:true});
    }
  });
}
lamps.addEventListener('animationend',e=>e.target.classList.remove('wrong'));
lamps.addEventListener('click',e=>{
  if(reduced.matches && e.target.classList.contains('wrong')){
    const bulb=e.target;
    setTimeout(()=>bulb.classList.remove('wrong'),480);
  }
});

homes[0].game={
  field, background:$('#atelier'), draw:drawRound,
  steps:[...document.querySelectorAll('#steps li')].map(li=>li.textContent),
  resume:()=>progress.round||progress.step,
  message:finished=>finished?'Гирлянда зажглась!':'Все лампочки горят!',
  close(){
    cancelAnimationFrame(animation);
    clearTimeout(celebration);
  }
};
