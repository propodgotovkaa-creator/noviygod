'use strict';
(() => {
  const field=$('#album'),gallery=$('#gallery'),stories=$('#stories'),pair=$('#comparison');
  const twins=$('#twins'),counter=$('#round'),finished=$('#compared'),menuButton=$('#storyMenu');
  const clue=$('#clue');
  let clueTimer,clueIndex=-1;
  function clearClue(){
    clearTimeout(clueTimer);
    twins.querySelectorAll('.clue-ring').forEach(el=>el.remove());
    clueIndex=-1;
  }
  clue.onclick=()=>{
    if(current===null||rules.open)return;
    const {spots}=scenes[current],s=state[current];
    const n=spots.findIndex((_,i)=>!s.found.includes(i));
    if(n<0)return;
    clearClue();
    clueIndex=n;
    const [x,y,d]=spots[n];
    for(const panel of twins.children){
      const marker=place(document.createElement('i'),x,y,d+32);
      marker.className='clue-ring';
      panel.append(marker);
    }
    $('#feedback').textContent='Посмотри на места в голубых кружках.';
    clueTimer=setTimeout(clearClue,4600);
  };
  const key='noviygod.differences.v1';
  // Coordinates are in thousandths of a square. Both sides share the same
  // painting. Only these individual objects can vary between the two views.
  const scenes=[
    {art:'hearth',title:'Уютный новогодний вечер',spots:[
      [117.5,117.5,112.5,"toy-10",null],
      [487.5,252.5,127.5,null,"toy-4"],
      [877.5,515,95,"toy-11",null],
      [136.25,877.5,193.75,null,"extra-5"],
      [762.5,798.75,141.25,"gift-0",null]
    ]},
    {art:'elves',title:'Мастерская Деда Мороза',spots:[
      [426.25,212.5,95,"extra-0",null],
      [790,191.25,97.5,null,"extra-1"],
      [296.25,335,83.75,null,"toy-10"],
      [908.75,323.75,131.25,"toy-15","extra-7"],
      [808.75,603.75,90,"toy-4",null],
      [356.25,791.25,153.75,null,"extra-4"],
      [643.75,832.5,158.75,"gift-6","gift-0"]
    ]},
    {art:'fair',title:'Новогодняя ярмарка',spots:[
      [147.5,80,95,null,"extra-1"],
      [365,76.25,102.5,"extra-0",null],
      [512.5,186.25,85,"gift-1",null],
      [876.25,162.5,86.25,null,"toy-10"],
      [193.75,416.25,93.75,"toy-8",null],
      [131.25,651.25,80,"toy-12",null],
      [625,765,108.75,null,"extra-3"],
      [422.5,891.25,181.25,"extra-6","extra-7"]
    ]}
  ];
  const groups={toy:4,gift:6,extra:3};
  let current=null;
  const empty=()=>({solved:false,found:[]});
  const state=scenes.map(empty);
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    scenes.forEach(({spots},index)=>{
      const s=saved?.[index];
      if(s&&Array.isArray(s.found)&&s.found.every(n=>Number.isInteger(n)&&n>=0&&n<spots.length)){
        const found=[...new Set(s.found)];
        state[index]={found,solved:s.solved===true||found.length===spots.length};
      }
    });
  }catch{}
  const won=()=>state.every(s=>s.solved);
  function award(){
    $('#albumAward').hidden=!won();
    if(won())homes[4].button.setAttribute('aria-label',homes[4].name+' — пройдено');
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify(state));}catch{}
    award();
  }
  award();
  function menu(){
    clearClue();
    holiday.stop();
    current=null;
    field.inert=false;
    help.disabled=false;
    reward.hidden=true;
    gallery.hidden=false;
    pair.hidden=true;
    twins.replaceChildren();
    stories.replaceChildren();
    $('.bar h2').textContent=homes[4].name;
    counter.textContent='Сюжеты '+state.filter(s=>s.solved).length+' из 3';
    scenes.forEach(({art,title,spots},i)=>{
      const b=document.createElement('button');
      b.className='story'+(state[i].solved?' solved':'');
      const frame=document.createElement('span');
      frame.className='painting '+art;
      const label=document.createElement('strong');
      label.textContent=title;
      const progress=document.createElement('span');
      const found=state[i].found.length;
      progress.textContent=found===spots.length?'Сыграть ещё':found?'Найдено '+found+' из '+spots.length:spots.length+' отличий';
      b.append(frame,label,progress);
      b.onclick=()=>openStory(i);
      stories.append(b);
    });
  }
  function openStory(i){
    current=i;
    if(state[i].found.length===scenes[i].spots.length)state[i].found=[];
    draw();
    showRules(true);
  }
  function backToStories(){
    const i=current;
    menu();
    stories.children[i]?.focus({preventScroll:true});
  }
  menuButton.onclick=$('#otherStory').onclick=backToStories;
  $('#retryStory').onclick=()=>{
    state[current].found=[];
    save();draw();
  };
  function place(el,x,y,d){
    el.style.left=x/10+'%';
    el.style.top=y/10+'%';
    el.style.width=d/10+'%';
    return el;
  }
  function object(panel,[x,y,d,left,right],side){
    const sprite=side?right:left;
    if(!sprite)return;
    const [group,id]=sprite.split('-'),columns=groups[group];
    const n=Number(id),rows=group==='gift'?4:columns;
    const el=place(document.createElement('i'),x,y,d);
    el.className='prop '+group+'-prop';
    el.style.backgroundPosition=n%columns*100/(columns-1)+'% '+Math.floor(n/columns)*100/(rows-1)+'%';
    panel.append(el);
  }
  function ring(n,animate){
    const [x,y,d]=scenes[current].spots[n];
    for(const panel of twins.children){
      const found=place(document.createElement('b'),x,y,d+24);
      found.className='found';
      panel.append(found);
      if(animate&&!reduced.matches)found.animate([{opacity:.2,scale:1.35},{opacity:1,scale:1}],{duration:300,easing:'ease-out'});
    }
  }
  function progress(){
    const {spots}=scenes[current],s=state[current],done=s.found.length===spots.length;
    counter.textContent='Найдено '+s.found.length+' из '+spots.length;
    finished.hidden=!done;
    $('#pictureTools').hidden=done;
    if(done){
      s.solved=true;
      clearClue();
      holiday.celebrate(false);
      $('#feedback').textContent='Все отличия найдены!';
      $('#otherStory').focus({preventScroll:true});
    }
  }
  function check(panel,x,y){
    const {spots}=scenes[current],s=state[current];
    if(rules.open||s.found.length===spots.length)return;
    const hit=spots.map(([a,b,d],i)=>({i,r:Math.hypot(a-x,b-y)/Math.max(62,d*.64)}))
      .filter(h=>h.r<=1).sort((a,b)=>a.r-b.r)[0];
    if(!hit){
      const miss=place(document.createElement('i'),x,y,64);
      miss.className='miss';
      panel.append(miss);
      setTimeout(()=>miss.remove(),420);
      $('#feedback').textContent='Посмотри ещё раз.';
      return;
    }
    if(s.found.includes(hit.i))return;
    if(hit.i===clueIndex)clearClue();
    s.found.push(hit.i);
    ring(hit.i,true);
    $('#feedback').textContent='Верно! Найдено '+s.found.length+' из '+spots.length;
    progress();
    save();
  }
  function draw(){
    clearClue();
    holiday.stop();
    const scene=scenes[current];
    gallery.hidden=true;
    pair.hidden=false;
    $('.bar h2').textContent=scene.title;
    twins.replaceChildren();
    for(let side=0;side<2;side++){
      const panel=document.createElement('button');
      panel.className='painting inspect '+scene.art;
      panel.setAttribute('aria-label',(side?'Правая':'Левая')+' картинка. Стрелками перемещай указатель, пробелом выбирай.');
      scene.spots.forEach(spot=>object(panel,spot,side));
      const cursor=place(document.createElement('i'),500,500,65);
      cursor.className='search-point';
      panel.append(cursor);
      let x=500,y=500;
      panel.onkeydown=e=>{
        const keys={ArrowRight:[50,0],ArrowLeft:[-50,0],ArrowUp:[0,-50],ArrowDown:[0,50]};
        if(!Object.hasOwn(keys,e.key))return;
        e.preventDefault();
        const [dx,dy]=keys[e.key];
        x=Math.min(975,Math.max(25,x+dx));y=Math.min(975,Math.max(25,y+dy));
        place(cursor,x,y,65);
      };
      panel.onclick=e=>{
        const b=panel.getBoundingClientRect();
        if(!e.detail)check(panel,x,y);
        else check(panel,(e.clientX-b.left)*1000/b.width,(e.clientY-b.top)*1000/b.height);
      };
      twins.append(panel);
    }
    state[current].found.forEach(n=>ring(n,false));
    progress();
  }
  homes[4].game={
    field,background:$('#albumBackdrop'),menu,draw,
    get steps(){
      return [
        current===null?'Выбери одну из трёх картинок.':'Рассмотри обе картинки. Найди '+scenes[current].spots.length+' отличий.',
        'Заметил отличие? Нажми на это место на любой картинке.',
        'Найденные отличия обведём золотом. Если трудно, нажми «Подсказка» и посмотри в голубые кружки.'
      ];
    },
    resume:()=>current!==null&&state[current].found.length>0,
    pause:clearClue,
    close(){clearClue();holiday.stop();current=null;twins.replaceChildren();}
  };
})();
