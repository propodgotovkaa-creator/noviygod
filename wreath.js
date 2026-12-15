'use strict';
(() => {
  const board=$('#wreath'),model=$('#model'),copy=$('#copy'),shelf=$('#shelf');
  const names=['Красный шар','Синий шар','Золотой шар','Мятный шар',
    'Красный бант','Синий бант','Золотой бант','Шишка',
    'Золотой колокольчик','Белый колокольчик','Золотая звезда','Белая звезда',
    'Ягоды','Леденец','Лошадка','Паровозик'];
  // Each pair gives the ornament and clockwise degrees from twelve o'clock.
  const patterns=[
    [[4,0],[10,108],[2,180],[1,252]],
    [[8,0],[12,90],[14,180],[7,270]],
    [[0,42],[13,137],[1,225],[11,317]],
    [[5,0],[7,78],[9,164],[4,268]],
    [[3,20],[0,89],[6,155],[15,225],[10,299]],
    [[8,330],[5,38],[13,105],[9,171],[4,249]],
  ];
  const freeRound=patterns.length;
  const key='noviygod.wreath.memory.v1';
  const peek=$('#peek'), check=$('#check'), result=$('#result');
  const undo=$('#undo'),finish=$('#finish');
  const wreathSteps=[
    'Укрась правый венок так же, как левый. Перетащи игрушки на светящиеся кружки.',
    'Нажми «Проверить» и сравни венки. Если что-то перепуталось, поменяй игрушки местами.'
  ];
  const artSteps=[
    'Укрась венок по-своему! Выбери любые игрушки с полок.',
    'Перетащи украшение на ветку. Чтобы снять его, верни на полку.',
    'Когда тебе понравится твой венок, нажми «Готово».'
  ];
  const initial=won=>({round:0,won,mode:'memory',phase:'study',placed:[]});
  let state=initial(false);
  const free=()=>state.round===freeRound;
  const sample=()=>state.mode==='sample';
  function resume(){
    try {
      const saved=JSON.parse(localStorage.getItem(key));
      if(!saved){
        state.won=JSON.parse(localStorage.getItem('noviygod.wreath.v1'))?.won===true;
        return;
      }
      const {round,phase,won}=saved;
      const ids=round===freeRound?names.map((_,i)=>i):patterns[round].map(([id])=>id);
      if(!Number.isInteger(round)||typeof won!=='boolean'||!Array.isArray(saved.placed))return;
      if(!(round===freeRound?['art','finished']:['study','recall','match']).includes(phase))return;
      // Keep progress from the previous layouts, including already solved rounds.
      if(!saved.mode){
        saved.mode='memory';
        if([0,3,4,5].includes(round)){
          saved.placed=phase==='match'?makeSlots(round):saved.placed.filter(p=>ids.includes(p.id));
          if(phase==='recall')saved.phase='study';
        }
      }
      const {placed}=saved;
      if(new Set(placed.map(p=>p.id)).size!==placed.length)return;
      if(placed.some(p=>!ids.includes(p.id)||!Number.isFinite(p.x)||!Number.isFinite(p.y)||
        Math.hypot(p.x-306,p.y-306)>310))return;
      if(phase==='match'&&placed.length!==ids.length)return;
      state=saved;
    } catch { /* Local storage may be unavailable in private browsing. */ }
  }
  function award(){
    $('#wreathAward').hidden=!state.won;
    if(state.won) homes[1].button.setAttribute('aria-label',homes[1].name+' — пройдено');
  }
  function save(){
    // A hint or a comparison is transient. Resume at the child's own layout.
    const phase=['peek','review'].includes(state.phase)?'recall':state.phase;
    try{localStorage.setItem(key,JSON.stringify({...state,phase}));}catch{}
    award();
  }
  const diameter=612, center=306;
  resume();
  award();
  const percent=n=>n*100/diameter+'%';
  const status=message=>$('#feedback').textContent=message;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const editable=()=>['recall','art'].includes(state.phase);
  const history=[];
  let slots=[],drag,chosen;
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
    const item=parent===copy?control(slot.id):toy(slot.id);
    item.style.left=percent(slot.x);
    item.style.top=percent(slot.y);
    parent.append(item);
    return item;
  }
  function choose(button){
    if(chosen)chosen.setAttribute('aria-pressed','false');
    chosen=button;
    board.classList.toggle('choosing',!!chosen);
    if(button){
      button.setAttribute('aria-pressed','true');
      status(names[+button.dataset.toy]+(free()?'. Выбери место на венке.':'. Выбери светящийся кружок.'));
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
  function control(id){
    const button=toy(id,'button');
    button.setAttribute('aria-pressed','false');
    button.onpointerdown=begin;
    button.onpointermove=move;
    button.onpointerup=release;
    button.onpointercancel=button.onlostpointercapture=e=>{
      if(drag?.pointer===e.pointerId)resetDrag();
    };
    button.onclick=e=>{if(e.detail===0 && editable())select(button);};
    return button;
  }
  function makeSlots(round){
    return (patterns[round]||[]).map(([id,angle])=>{
      const a=angle*Math.PI/180;
      return {id,x:center+214*Math.sin(a),y:center-207*Math.cos(a)};
    });
  }
  function draw(){
    resetDrag();
    history.length=0;
    board.inert=false;
    help.disabled=false;
    reward.hidden=true;
    $('#round').textContent='Раунд '+(state.round+1)+' из '+(freeRound+1);
    board.classList.toggle('free',free());
    $('#freeDoor').hidden=!free();
    $('#memoryTools').hidden=free();
    $('#artTools').hidden=!free();
    copy.setAttribute('aria-label',free()?'Твой венок':'Правый венок');
    model.replaceChildren();
    shelf.replaceChildren();
    slots=makeSlots(state.round);
    if(!free())alignSavedPieces();
    board.style.setProperty('--size',(free()?115:slots.length>=5?134:142)/16.72);
    slots.forEach(slot=>mount(model,slot));
    const order=[[3,0,2,1],[1,3,0,2],[2,1,3,0],[1,3,2,0],[3,0,4,2,1],[4,3,2,0,1]][state.round];
    const ids=free()?names.map((_,i)=>i):order.map(i=>slots[i].id);
    ids.forEach((id,i)=>{
      const button=control(id);
      if(free()){
        button.style.left=[7.1,16.9,83.1,92.9][Math.floor(i/8)*2+i%2]+'%';
        button.style.top=[22.1,40.4,58.2,76.4][Math.floor(i/2)%4]+'%';
      }
      shelf.append(button);
    });
    renderBoard();
  }

  const samePlace=(a,b)=>a.x===b.x&&a.y===b.y;
  // Older saves allowed arbitrary angles. Keep each toy on a distinct mark,
  // settling the closest pairs first without consulting the solution.
  function alignSavedPieces(){
    const open=new Set(slots);
    const pending=new Set(state.placed);
    const pairs=slots.flatMap(s=>state.placed.map(p=>({s,p,d:distance(s,p)})));
    for(const {s,p} of pairs.sort((a,b)=>a.d-b.d)){
      if(!open.has(s)||!pending.has(p))continue;
      p.x=s.x;p.y=s.y;
      open.delete(s);pending.delete(p);
    }
  }
  function matches(p){
    return slots.some(s=>samePlace(p,s)&&p.id===s.id);
  }
  function showMarks(){
    slots.forEach((s,i)=>{
      if(state.placed.some(p=>samePlace(p,s)))return;
      const mark=document.createElement('button');
      mark.className='wreath-mark';
      mark.style.left=percent(s.x);
      mark.style.top=percent(s.y);
      mark.setAttribute('aria-label','Место для игрушки '+(i+1));
      mark.onclick=()=>{
        if(!chosen||drag)return;
        const box=mark.getBoundingClientRect();
        dropAt(chosen,box.left+box.width/2,box.top+box.height/2);
      };
      copy.append(mark);
    });
  }
  function renderBoard(movedId){
    const {phase,placed}=state;
    board.dataset.phase=phase;
    const hidden=phase==='recall'&&!sample();
    const review=phase==='review',success=phase==='match',finished=phase==='finished';
    model.hidden=free()||hidden;
    shelf.inert=copy.inert=!editable();
    for(const el of shelf.children)el.disabled=placed.some(p=>p.id===+el.dataset.toy);
    copy.replaceChildren();
    copy.classList.toggle('complete',success||finished);
    if(!free())showMarks();
    for(const p of placed){
      const item=mount(copy,p);
      if(review&&!matches(p))item.classList.add('misplaced');
      if(movedId===p.id&&!reduced.matches)item.animate(
        [.8,1.08,1].map(scale=>({transform:'translate(-50%,-50%) scale('+scale+')'})),{duration:260});
    }
    $('.bar h2').textContent=free()?(finished?'Твой праздничный венок':'Укрась венок по-своему'):'Новогодние венки';
    if(free()){
      undo.hidden=finish.hidden=finished;
      $('#editArt').hidden=$('#replay').hidden=!finished;
      undo.disabled=!history.length;
      finish.disabled=!placed.length;
      return;
    }
    $('#studyText').textContent=review?'Сравни':success||sample()?'Образец':hidden?'':phase==='peek'?'Подсказка':'Запомни';
    peek.hidden=review||success||sample();
    model.style.cursor=peek.hidden?'default':'pointer';
    peek.textContent=hidden?'Подсказка':'Спрятать';
    result.textContent=success?'Верно!':review?'Верно '+placed.filter(matches).length+' из '+slots.length:
      phase==='study'?'':placed.length+' из '+slots.length;
    check.hidden=phase==='study'||phase==='peek';
    check.disabled=phase==='recall'&&placed.length<slots.length;
    check.textContent=success?'Дальше':review?'Исправить':'Проверить';
  }
  function change(phase){
    resetDrag();
    state.phase=phase;
    save();
    renderBoard();
  }
  peek.onclick=()=>{
    const showing=state.phase==='recall';
    change(showing?'peek':'recall');
    if(showing&&!reduced.matches)model.animate([{opacity:0},{opacity:1}],{duration:250});
  };
  model.onclick=()=>{if(!peek.hidden)peek.click();};
  check.onclick=()=>{
    if(state.phase==='match'){
      state={...state,round:state.round+1,placed:[]};
      state.phase=free()?'art':sample()?'recall':'study';
      save();draw();
      if(free()) showRules(true);
      return;
    }
    if(state.phase==='review'){change('recall');return;}
    if(state.phase!=='recall'||state.placed.length!==slots.length)return;
    if(state.placed.every(matches)){
      state.placed=slots.map(s=>({...s}));
      change('match');
      status('Венки одинаковые!');
    }else{
      change('review');
      status('Сравни венки. Переставь украшения, отмеченные красным.');
    }
  };
  function replacePlacement(pieces,movedId){
    if(free()){
      history.push(state.placed);
      if(history.length>80)history.shift();
    }
    state.placed=pieces;
    choose(null);
    save();
    renderBoard(movedId);
  }
  undo.onclick=()=>{
    if(!history.length)return;
    resetDrag();
    state.placed=history.pop();
    save();renderBoard();
  };
  finish.onclick=()=>{
    if(!state.placed.length)return;
    state.won=true;
    change('finished');
    status('Венок готов! На домике появилась звезда.');
    leaveHouse();
  };
  $('#editArt').onclick=()=>change('art');
  $('#replay').onclick=()=>{state=initial(state.won);save();draw();showRules(true);};

  function begin(e){
    if(!editable()||drag||rules.open||e.button!==0||!e.isPrimary)return;
    const button=e.currentTarget;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    drag={button,pointer:e.pointerId,x:e.clientX,y:e.clientY};
  }
  function move(e){
    if(!drag||drag.pointer!==e.pointerId)return;
    if(!drag.ghost){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
      choose(null);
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
    const {button,ghost}=drag;
    drag=null;
    if(!ghost){select(button);return;}
    button.classList.remove('moving');
    const box=button.getBoundingClientRect();
    if(dropAt(button,e.clientX,e.clientY)||reduced.matches){
      ghost.remove();
    }else{
      const dx=box.left+box.width/2-e.clientX,dy=box.top+box.height/2-e.clientY;
      const anim=ghost.animate([{transform:'translate(-50%,-50%)'},
        {transform:'translate(-50%,-50%) translate('+dx+'px,'+dy+'px)',opacity:.2}],
        {duration:280,easing:'ease-out',fill:'forwards'});
      anim.onfinish=()=>ghost.remove();
    }
  }
  function select(button){
    if(chosen===button){
      if(copy.contains(button))remove(+button.dataset.toy);
      else choose(null);
    }else if(chosen&&copy.contains(button)){
      const box=button.getBoundingClientRect();
      dropAt(chosen,box.left+box.width/2,box.top+box.height/2);
    }else choose(button);
  }
  function remove(id){
    replacePlacement(state.placed.filter(p=>p.id!==id));
  }
  function dropAt(button,x,y){
    if(!editable()||rules.open||button.disabled)return false;
    const id=+button.dataset.toy;
    const box=copy.getBoundingClientRect();
    const p={id,x:(x-box.left)*diameter/box.width,y:(y-box.top)*diameter/box.height};
    const radius=Math.hypot(p.x-center,p.y-center);
    const old=state.placed.find(v=>v.id===id);
    if(old && (free()?Math.abs(p.x-center)>344:p.y>597)){
      remove(id);
      return true;
    }
    if(free()){
      if(radius<111||radius>310){choose(null);return false;}
    }else{
      // Snap by proximity only. The toy's identity matters only on «Проверить».
      const mark=slots.reduce((a,b)=>distance(p,a)<=distance(p,b)?a:b);
      if(distance(p,mark)>128){choose(null);return false;}
      p.x=mark.x;p.y=mark.y;
    }
    const near=state.placed.find(v=>v.id!==id&&(free()?distance(v,p)<33:samePlace(v,p)));
    let next=state.placed.filter(v=>v!==old&&v!==near);
    if(near){
      // Dropping on another toy swaps them, or returns the old one to the shelf.
      if(old)next.push({...old,id:near.id});
      p.x=near.x;p.y=near.y;
    }
    replacePlacement([...next,p],id);
    return true;
  }
  copy.onclick=e=>{
    if(e.target===copy&&chosen&&!drag)dropAt(chosen,e.clientX,e.clientY);
  };
  window.addEventListener('blur',resetDrag);
  homes[1].game={
    field:board,background:$('#doors'),draw,
    get steps(){return free()?artSteps:wreathSteps;},
    get mode(){return free()?null:state.mode;},
    chooseMode(mode){
      if(free()||mode===state.mode)return;
      state.mode=mode;
      change(state.phase==='match'?'match':sample()?'recall':'study');
    },
    resume:()=>free()?state.placed.length:state.round||state.phase!=="study",
    pause:resetDrag,close:resetDrag
  };
})();
