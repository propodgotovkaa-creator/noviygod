'use strict';
(() => {
  const board=$('#wreath'),model=$('#model'),copy=$('#copy'),shelf=$('#shelf');
  const names=['Красный шар','Синий шар','Золотой шар','Мятный шар',
    'Красный бант','Синий бант','Золотой бант','Шишка',
    'Золотой колокольчик','Белый колокольчик','Золотая звезда','Белая звезда',
    'Ягоды','Леденец','Лошадка','Паровозик'];
  // Each pair gives the ornament and clockwise degrees from twelve o'clock.
  const patterns=[
    [[4,0],[10,120],[1,240]],
    [[8,0],[12,90],[14,180],[7,270]],
    [[0,42],[13,137],[1,225],[11,317]],
    [[5,0],[7,68],[9,141],[12,202],[4,277]],
    [[3,20],[0,76],[6,137],[15,195],[1,250],[10,305]],
    [[8,335],[5,32],[13,88],[9,156],[4,218],[7,281]],
    [[14,0],[11,49],[0,101],[6,154],[12,207],[10,257],[2,312]],
    [[4,339],[1,24],[9,69],[3,114],[5,159],[0,204],[8,249],[2,294]]
  ];
  const key='noviygod.wreath.v1';
  let state={round:0,placed:[],won:false};
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if (saved && Number.isInteger(saved.round) && patterns[saved.round] &&
      typeof saved.won==='boolean' && Array.isArray(saved.placed) &&
      saved.placed.length<patterns[saved.round].length &&
      new Set(saved.placed).size===saved.placed.length &&
      saved.placed.every(id=>patterns[saved.round].some(([n])=>n===id))) state=saved;
  } catch {}
  function award(){
    $('#wreathAward').hidden=!state.won;
    if(state.won) homes[1].button.setAttribute('aria-label',homes[1].name+' — пройдено');
  }
  award();
  const diameter=612, center=diameter/2;
  const percent=n=>n*100/diameter+'%';
  const status=message=>$('#feedback').textContent=message;
  let slots,drag,chosen,completeTimer,done=false;
  function toy(id,tag='span'){
    const el=document.createElement(tag);
    el.className='toy';
    el.dataset.toy=id;
    el.style.backgroundPosition=(id%4)*100/3+'% '+Math.floor(id/4)*100/3+'%';
    el.setAttribute('aria-label',names[id]);
    if(tag==='span')el.setAttribute('role','img');
    return el;
  }
  function mount(parent,slot){
    const item=toy(slot.id);
    item.style.left=percent(slot.x);
    item.style.top=percent(slot.y);
    parent.append(item);
    return item;
  }
  function choose(button){
    if(chosen) chosen.setAttribute('aria-pressed','false');
    chosen=button;
    board.classList.toggle('choosing',!!chosen);
    if(chosen){
      chosen.setAttribute('aria-pressed','true');
      status(names[+button.dataset.toy]+'. Выбери место на правом венке.');
    }
  }
  function resetDrag(){
    if(drag){
      const {button,pointer,ghost}=drag;
      drag=null;
      if(button.hasPointerCapture(pointer))button.releasePointerCapture(pointer);
      button.classList.remove('moving');
      ghost?.remove();
    }
    choose(null);
    board.querySelectorAll('.floating').forEach(el=>el.remove());
  }
  function draw(){
    resetDrag();
    done=false;
    board.inert=false;
    help.disabled=false;
    reward.hidden=true;
    copy.classList.remove('complete');
    model.replaceChildren();
    copy.replaceChildren();
    shelf.replaceChildren();
    const r=state.round;
    $('#round').textContent='Раунд '+(r+1)+' из '+patterns.length;
    slots=patterns[r].map(([id,angle])=>{
      const a=angle*Math.PI/180;
      return {id,x:center+214*Math.sin(a),y:center-207*Math.cos(a)};
    });
    const size=slots.length>=7?126:slots.length>=5?134:142;
    board.style.setProperty('--size',size/16.72+'');
    for(const slot of slots){
      mount(model,slot);
      if(state.placed.includes(slot.id))mount(copy,slot);
      else {
        const target=document.createElement('button');
        target.className='spot';
        target.style.left=percent(slot.x);
        target.style.top=percent(slot.y);
        target.setAttribute('aria-label','Место на венке, как на циферблате часов, '+
          (Math.round(patterns[r].find(([id])=>slot.id===id)[1]/30)%12||12));
        target.onclick=e=>{
          if(!chosen) return;
          if(e.detail===0) drop(chosen,slot.x,slot.y);
          else dropAt(chosen,e.clientX,e.clientY);
        };
        slot.target=target;
        copy.append(target);
      }
    }
    // Fixed mixed order also keeps the shelf stable after re-entering a round.
    const order=[[2,0,1],[1,3,0,2],[2,1,3,0],[1,4,2,0,3],[3,0,4,2,1,5],
      [4,3,2,0,5,1],[2,6,0,4,1,5,3],[3,6,4,1,7,0,5,2]][r];
    for(const index of order){
      const id=slots[index].id;
      const button=toy(id,'button');
      button.disabled=state.placed.includes(id);
      button.setAttribute('aria-pressed','false');
      button.onpointerdown=begin;
      button.onpointermove=move;
      button.onpointerup=release;
      button.onpointercancel=button.onlostpointercapture=e=>{
        if(drag?.pointer===e.pointerId)resetDrag();
      };
      button.onclick=e=>{
        if(e.detail===0)choose(chosen===button?null:button);
      };
      shelf.append(button);
    }
    if(!reduced.matches)model.animate([{opacity:0},{opacity:1}],{duration:320});
  }
  function begin(e){
    if(drag||done||e.button!==0||!e.isPrimary)return;
    const button=e.currentTarget;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    drag={button,pointer:e.pointerId,x:e.clientX,y:e.clientY,previous:chosen};
    choose(button);
  }
  function move(e){
    if(!drag||drag.pointer!==e.pointerId)return;
    if(!drag.ghost){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
      drag.button.classList.add('moving');
      drag.ghost=toy(+drag.button.dataset.toy);
      drag.ghost.classList.add('floating');
      board.append(drag.ghost);
    }
    const box=board.getBoundingClientRect();
    drag.ghost.style.left=(e.clientX-box.left)+'px';
    drag.ghost.style.top=(e.clientY-box.top)+'px';
  }
  function release(e){
    if(!drag||drag.pointer!==e.pointerId)return;
    move(e);
    const {button,previous,ghost}=drag;
    drag=null;
    if(!ghost){
      if(previous===button)choose(null);
      return;
    }
    button.classList.remove('moving');
    if(dropAt(button,e.clientX,e.clientY)||reduced.matches){
      ghost.remove();
    } else {
      const box=button.getBoundingClientRect();
      const dx=box.left+box.width/2-e.clientX,dy=box.top+box.height/2-e.clientY;
      const anim=ghost.animate([{transform:'translate(-50%,-50%)'},
        {transform:'translate(-50%,-50%) translate('+dx+'px,'+dy+'px)',opacity:.2}],
        {duration:310,easing:'ease-out',fill:'forwards'});
      anim.onfinish=()=>ghost.remove();
    }
  }
  function dropAt(button,x,y){
    const box=copy.getBoundingClientRect();
    return drop(button,(x-box.left)*diameter/box.width,(y-box.top)*diameter/box.height);
  }
  copy.onclick=e=>{
    if(e.target===copy && chosen && !drag)dropAt(chosen,e.clientX,e.clientY);
  };
  function drop(button,x,y){
    if(done||button.disabled||rules.open)return false;
    const id=+button.dataset.toy,slot=slots.find(s=>s.id===id);
    const distance=s=>Math.hypot(x-s.x,y-s.y);
    const focus=button.matches(':focus-visible')||document.activeElement?.classList.contains('spot');
    choose(null);
    if(distance(slot)>104 || slots.some(s=>s!==slot && distance(s)<distance(slot))){
      status('Посмотри, где это украшение на левом венке. Попробуй ещё раз.');
      if(!reduced.matches)button.animate([{rotate:'0deg'},{rotate:'-10deg'},{rotate:'9deg'},{rotate:'0deg'}],{duration:380});
      if(focus)button.focus({preventScroll:true});
      return false;
    }
    button.disabled=true;
    slot.target.remove();
    const item=mount(copy,slot);
    if(!reduced.matches)item.animate([{scale:.72},{scale:1.12},{scale:1}],{duration:300});
    state.placed.push(id);
    status('Верно! Украшений на венке '+state.placed.length+' из '+slots.length+'.');
    if(state.placed.length===slots.length){
      done=true;
      help.disabled=true;
      copy.classList.add('complete');
      const finished=state.round===patterns.length-1;
      state={round:finished?0:state.round+1,placed:[],won:state.won||finished};
      award();
      completeTimer=setTimeout(()=>showReward(finished),reduced.matches?160:1250);
    } else if(focus)shelf.querySelector('button:enabled').focus({preventScroll:true});
    try{localStorage.setItem(key,JSON.stringify(state));}catch{}
    return true;
  }
  window.addEventListener('blur',resetDrag);
  homes[1].game={
    field:board,background:$('#doors'),draw,
    steps:['Рассмотри венок слева. Сделай такой же справа.',
      'Перетащи украшение с полки на правый венок. Можно нажать на украшение, а потом на его место.',
      'Проверь, совпадают ли цвет и место каждого украшения.'],
    resume:()=>state.round||state.placed.length,
    message:finished=>finished?'Все венки украшены!':'Венки одинаковые!',
    pause:resetDrag,
    close(){clearTimeout(completeTimer);resetDrag();}
  };
})();
