'use strict';

// The local recording is already mastered at background volume, including
// for tablets that use a fixed system media volume.
(() => {
  const melody=$('#melody'),controls=[...document.querySelectorAll('.music')];
  const key='noviygod.music.v1';
  let enabled=false,request=0;
  try{enabled=localStorage.getItem(key)==='on';}catch{}
  function sync(){
    const label=enabled?'Выключить музыку':'Включить музыку';
    for(const button of controls){
      button.setAttribute('aria-pressed',String(enabled));
      button.setAttribute('aria-label',label);
      button.title=label;
      button.querySelector('span').textContent=enabled?'Музыка вкл.':'Музыка выкл.';
    }
  }
  async function startMusic(){
    if(!enabled||document.hidden||!melody.paused)return;
    const token=++request;
    try{await melody.play();}
    catch(e){
      if(token!==request||document.hidden||e.name==='AbortError')return;
      if(e.name==='NotAllowedError')return;
      enabled=false;
      sync();
      $('#feedback').textContent='Не удалось включить музыку.';
    }
  }
  for(const button of controls){
    button.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M11 7 27 4v17a5 4 -20 1 1-2.6-3.4V10l-10.8 2v12a5 4 -20 1 1-2.6-3.3z"/><path class="mute" d="M5 4 28 28" stroke="#172947" stroke-width="5.5" stroke-linecap="round"/><path class="mute" d="M5 4 28 28" stroke="currentColor" stroke-width="2.7" stroke-linecap="round"/></svg><span></span>';
    button.onclick=()=>{
      enabled=!enabled;
      try{localStorage.setItem(key,enabled?'on':'off');}catch{}
      sync();
      if(enabled)startMusic();
      else{request++;melody.pause();}
    };
  }
  sync();
  // Browsers may need a fresh gesture after each reload.
  document.addEventListener('click',e=>{
    if(!e.target.closest('.music'))startMusic();
    if(!e.target.closest('#credits'))$('#credits').open=false;
  },true);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){request++;melody.pause();}else startMusic();
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#credits').open=false;});
})();

// Coordinates follow the three sculpted tiers in the square painting.
const treeLights=[
  [792,441],[813,450],[835,454],[858,449],[880,441],
  [764,500],[785,506],[807,511],[832,515],[858,512],[884,508],[905,499],
  [734,581],[760,591],[784,585],[809,575],[834,569],[859,576],[886,586],[910,591],[934,581],
  [693,646],[721,658],[747,660],[775,652],[800,642],[831,638],[864,644],[892,654],[920,660],[947,654],[970,642],
  [656,739],[683,752],[714,757],[746,749],[776,738],[807,730],[834,729],[862,733],[893,743],[926,753],[957,753],[985,745]
];
let treeSince=-10;
function lightTree(t){
  const age=reduced.matches?10:t-treeSince;
  ctx.save();ctx.globalCompositeOperation='screen';
  const onset=Math.min(1,Math.max(0,age-.5));
  spot(light,829,577,270,.19*onset,300);
  treeLights.forEach(([x,y],i)=>{
    const strength=Math.max(0,Math.min(1,(age-.22-(765-y)/240)*4));
    const alpha=strength*(.81+.18*Math.sin(t*2.5+i*2.38));
    spot(light,x,y,28,alpha*.8);
    spot(i%4===0?flake:white,x,y,9,alpha);
    spot(white,x,y,4,alpha);
  });
  const star=Math.max(0,Math.min(1,(age-1.6)*3));
  spot(light,826,398,100,star*(.77+.18*Math.cos(t*3)));
  spot(white,826,398,37,star*.88);
  spot(white,826,398,86,star*.78,5);
  spot(white,826,398,5,star*.78,82);
  ctx.restore();
}

const holiday=(()=>{
  const tree=$('#tree'),overlay=$('#festivity'),g=overlay.getContext('2d');
  let raf=0;
  function stop(){
    cancelAnimationFrame(raf);
    overlay.hidden=true;
    g.clearRect(0,0,W,H);
  }
  function celebrate(final){
    stop();
    if(reduced.matches)return;
    const begin=performance.now();
    const sequence=final?
      [[.9,310,199],[1.45,1320,226],[2.05,840,187],[2.8,521,240],[3.18,1156,207],[4,238,168],[4.22,1425,254]]:
      [[.08,375,307],[.36,1297,300],[.85,830,221]];
    const colors=['#ffd585','#fff3cf','#cbefff','#ffe9a7'];
    const sparks=[];
    for(const [delay,x,y] of sequence){
      const shift=Math.random()*Math.PI;
      for(let i=0;i<54;i++){
        const a=shift+Math.PI*2*i/54;
        const speed=(115+Math.random()*125)*(final?1.15:.88);
        sparks.push({delay,x,y,vx:speed*Math.cos(a),vy:speed*Math.sin(a),duration:1.2+Math.random()*.68,color:colors[i%4]});
      }
    }
    const snow=Array.from({length:final?175:120},()=>({
      x:Math.random()*W,delay:Math.random()*1.7,r:2.8+Math.random()*7,
      speed:192+Math.random()*260,phase:Math.random()*6.28
    }));
    overlay.hidden=false;
    const duration=final?6.6:4.1;
    function fireworks(now){
      const t=(now-begin)/1000;
      if(t>=duration){stop();return;}
      g.clearRect(0,0,W,H);
      g.globalCompositeOperation='lighter';
      for(const [delay,x,y] of sequence){
        const a=t-delay;
        if(a<0||a>.55)continue;
        g.globalAlpha=.74*(1-a/.55);
        const r=35+a*150;
        g.drawImage(light,x-r,y-r,r*2,r*2);
      }
      for(const s of sparks){
        const a=t-s.delay;
        if(a<0||a>s.duration)continue;
        const d=1-Math.exp(-2.25*a),tail=1-Math.exp(-2.25*Math.max(0,a-.075));
        const x=s.x+s.vx*d,y=s.y+s.vy*d+52*a*a;
        g.globalAlpha=(1-a/s.duration)**1.22;
        g.strokeStyle=s.color;
        g.lineWidth=2.6;
        g.beginPath();g.moveTo(s.x+s.vx*tail,s.y+s.vy*tail+52*(a-.075)**2);g.lineTo(x,y);g.stroke();
        g.drawImage(white,x-8,y-8,16,16);
      }
      g.globalCompositeOperation='source-over';
      for(const f of snow){
        if(t<f.delay)continue;
        const y=(t-f.delay)*f.speed%(H+40)-16,x=f.x+24*Math.sin(2*t+f.phase);
        g.globalAlpha=Math.min(1,(duration-t)/1.3)*.93;
        g.drawImage(flake,x-f.r,y-f.r,2*f.r,2*f.r);
      }
      raf=requestAnimationFrame(fireworks);
    }
    raf=requestAnimationFrame(fireworks);
  }
  function square(){
    if(!tree.hidden||['award','wreathAward','giftAward','iceAward','albumAward'].some(id=>$('#'+id).hidden))return;
    tree.hidden=false;
    treeSince=clock;
    celebrate(true);
    refresh();
  }
  tree.onclick=()=>celebrate(true);
  square();
  return {stop,square,celebrate};
})();
