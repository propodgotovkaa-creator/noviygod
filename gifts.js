'use strict';
(() => {
  const field=$('#packing'),boxes=$('#boxes'),presents=$('#presents');
  const shapes=['Круг','Квадрат','Прямоугольник','Треугольник'];
  const objects=[
    'Мяч','Часы','Бубен','Печенье','Ёлочный шар','Колесо',
    'Кубик','Подушка','Рамка','Вафля','Пазл-вкладыш','Деревянный блок',
    'Книга','Шоколадка','Домино','Кирпичик','Настольная игра','Телефон',
    'Пирамидка','Деталь конструктора','Флажок','Музыкальный треугольник','Бутерброд','Сыр'
  ];
  // Each row of the atlas is one family. Order on the table is independent.
  const rounds=[
    [0,1,3,6,7,8],
    [12,13,14,18,19,22],
    [2,4,5,9,10,11,20,21,23],
    [1,2,4,7,8,10,15,16,17,18,21,22]
  ];
  const shape=id=>Math.floor(id/6);
  const key='noviygod.gifts.v1';
  const last=()=>state.round===rounds.length-1;
  const complete=()=>state.packed.length===state.order.length;
  const say=text=>$('#feedback').textContent=text;
  const shuffle=items=>{
    const out=items.slice();
    for(let i=out.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  };
  const fresh=(round,won)=>({round,won,order:shuffle(rounds[round]),packed:[]});
  function restore(){
    try{
      const s=JSON.parse(localStorage.getItem(key));
      // The former fifth round is now fourth. Preserve packed items by shape.
      if(s?.round===4){
        const update=id=>id===12?15:id===14?16:id;
        s.round=3;
        s.order=s.order.map(update);
        s.packed=s.packed.map(update);
      }else if(s?.round===3&&s.order.length===8){
        const final=fresh(3,!!s.won);
        if(s.packed.length<8)final.packed=final.order.filter(id=>s.packed.includes(id));
        return final;
      }
      if(s&&Number.isInteger(s.round)&&rounds[s.round]&&typeof s.won==='boolean'&&
        [s.order,s.packed].every(list=>Array.isArray(list)&&new Set(list).size===list.length&&
          list.every(id=>rounds[s.round].includes(id)))&&s.order.length===rounds[s.round].length)return s;
    }catch{}
    return fresh(0,false);
  }
  let state=restore();
  function award(){
    $('#giftAward').hidden=!state.won;
    if(state.won)homes[2].button.setAttribute('aria-label',homes[2].name+' — пройдено');
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify(state));}catch{}
    award();
  }
  award();
  let picked,drag,hover,busy=false,epoch=0;
  function select(item){
    picked?.setAttribute('aria-pressed','false');
    picked=item;
    if(item){
      item.setAttribute('aria-pressed','true');
      say(objects[+item.dataset.gift]+'. Выбери коробку.');
    }
  }
  function highlight(box){
    if(hover===box)return;
    hover?.classList.remove('aim');
    hover=box;
    box?.classList.add('aim');
  }
  function pause(){
    if(drag){
      const {item,pointer}=drag;
      drag=null;
      if(item.hasPointerCapture(pointer))item.releasePointerCapture(pointer);
      item.classList.remove('dragging');
      item.style.translate='';
    }
    select(null);
    highlight(null);
  }
  function close(){
    ++epoch;
    pause();
    for(const a of field.getAnimations({subtree:true}))a.cancel();
    busy=false;
    reward.classList.remove('packed-reward');
  }
  function makeBox(type){
    const box=document.createElement('button');
    box.className='gift-box';
    box.dataset.shape=type;
    box.setAttribute('aria-label','Коробка. '+shapes[type]);
    for(const name of ['carton','badge','lid','paper','ribbon-v','ribbon-h','bow']){
      const part=document.createElement('span');
      part.className=name;
      box.append(part);
    }
    box.onclick=()=>{
      if(busy)return;
      if(picked)place(picked,box);
      else say('Сначала выбери подарок.');
    };
    boxes.append(box);
  }
  function makeItem(id,index){
    const item=document.createElement('button');
    item.className='gift';
    item.dataset.gift=id;
    item.setAttribute('aria-label',objects[id]);
    item.setAttribute('aria-pressed','false');
    item.style.backgroundPosition=(id%6*20)+'% '+(shape(id)*100/3)+'%';
    const n=state.order.length,cols=Math.ceil(n/2),row=index>=cols;
    const count=row?n-cols:cols;
    item.style.left=(50+(index%cols-(count-1)/2)*Math.min(15.1,88/cols))+'%';
    item.style.top=(row?74:25)+'%';
    item.disabled=state.packed.includes(id);
    item.onpointerdown=begin;
    item.onpointermove=move;
    item.onpointerup=end;
    item.onpointercancel=item.onlostpointercapture=e=>{
      if(drag?.pointer===e.pointerId)pause();
    };
    item.onclick=e=>{if(!e.detail&&!busy)select(picked===item?null:item);};
    presents.append(item);
  }
  function draw(){
    close();
    if(complete()){
      state=fresh(last()?0:state.round+1,state.won);
      save();
    }
    field.classList.remove('wrapped');
    field.inert=false;
    help.disabled=false;
    reward.hidden=true;
    $('#round').textContent='Раунд '+(state.round+1)+' из '+rounds.length;
    boxes.replaceChildren();
    presents.replaceChildren();
    const types=[...new Set(rounds[state.round].map(shape))];
    types.forEach(makeBox);
    state.order.forEach(makeItem);
  }
  function finishRound(){
    busy=false;
    reward.classList.add('packed-reward');
    showReward(last());
  }
  function midpoint(el){
    const r=el.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};
  }
  function boxAt(x,y){
    let nearest,dist=Infinity;
    for(const box of boxes.children){
      const c=midpoint(box),dx=Math.abs(x-c.x),dy=Math.abs(y-c.y);
      if(dx<c.w*.59&&dy<c.h*.68&&dx<dist){nearest=box;dist=dx;}
    }
    return nearest;
  }
  function begin(e){
    if(busy||drag||e.button!==0||!e.isPrimary||rules.open)return;
    e.preventDefault();
    const item=e.currentTarget;
    item.setPointerCapture(e.pointerId);
    drag={item,pointer:e.pointerId,x:e.clientX,y:e.clientY,origin:midpoint(item)};
  }
  function move(e){
    if(!drag||drag.pointer!==e.pointerId)return;
    if(!drag.moving){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
      drag.moving=true;
      select(null);
      drag.item.classList.add('dragging');
    }
    const {item,origin}=drag;
    item.style.translate=(e.clientX-origin.x)+'px '+(e.clientY-origin.y)+'px';
    highlight(boxAt(e.clientX,e.clientY));
  }
  function end(e){
    if(!drag||drag.pointer!==e.pointerId)return;
    move(e);
    const {item,moving}=drag;
    drag=null;
    highlight(null);
    if(moving)place(item,boxAt(e.clientX,e.clientY));
    else select(picked===item?null:item);
  }
  function animate(el,frames,ms,delay=0,fill='none'){
    const a=el.animate(frames,{duration:ms,delay,fill,easing:'ease-in-out'});
    return a.finished.catch(()=>{});
  }
  // The rim stays still as the parcel sinks behind it. Clip the object at
  // the front lip, so a tall book disappears progressively just like a ball.
  async function place(item,box){
    if(busy||rules.open||item.disabled)return;
    const id=+item.dataset.gift,token=epoch;
    const ok=box&&shape(id)===+box.dataset.shape;
    const wasDragging=item.classList.contains('dragging');
    const start=midpoint(item);
    const keyboard=item.matches(':focus-visible')||box?.matches(':focus-visible');
    item.style.translate='';
    item.classList.remove('dragging');
    select(null);
    const from=midpoint(item);
    const vector=(x,y)=>(x-from.x)+'px '+(y-from.y)+'px';
    const dest=box&&midpoint(box);
    const dx=dest?.x,dy=dest&&dest.y-.24*dest.h;
    busy=true;
    help.disabled=true;
    item.classList.add('travelling');
    if(ok){
      state.packed.push(id);
      if(complete()&&last())state.won=true;
      save();
      say(objects[id]+' — верно!');
    }else say('Попробуй ещё раз.');
    if(!reduced.matches){
      const here=vector(start.x,start.y);
      if(ok){
        const lip=dest.y-.145*dest.h;
        const top=Math.max(dest.h*.33,dy-from.h*.5);
        const frames=[{translate:here,scale:1,clipPath:'inset(0)',offset:0},
          {translate:vector(dx,top),scale:.84,clipPath:'inset(0)',offset:.47}];
        for(let i=1;i<=12;i++){
          const t=i/12,scale=.84-.38*t;
          const y=top+(lip+from.h*.24-top)*t;
          const hidden=Math.max(0,Math.min(100,50+100*(y-lip)/(from.h*scale)));
          frames.push({translate:vector(dx,y),scale,clipPath:'inset(0 0 '+hidden+'% 0)',offset:.47+.53*t});
        }
        await animate(item,frames,wasDragging?550:715,0,'forwards');
        if(token!==epoch)return;
        animate(box,[{scale:1},{scale:1.045},{scale:1}],300);
      }else{
        if(box)animate(box,[{rotate:'0deg'},{rotate:'-3deg'},{rotate:'2deg'},{rotate:'0deg'}],350);
        const frames=[{translate:here}];
        if(box&&!wasDragging)frames.push({translate:vector(dx,dy),scale:.86});
        frames.push({translate:'0px 0px',scale:1});
        await animate(item,frames,wasDragging?350:610);
      }
    }else if(!ok){
      item.classList.add('retry');
      setTimeout(()=>item.classList.remove('retry'),420);
    }
    if(token!==epoch)return;
    item.classList.remove('travelling');
    if(ok)item.disabled=true;
    if(complete()){
      field.inert=true;
      if(!reduced.matches)await Promise.all([...boxes.children].map(wrap));
      else field.classList.add('wrapped');
      if(token===epoch)finishRound();
    }else{
      busy=false;
      help.disabled=false;
      if(keyboard)(ok?presents.querySelector(':enabled'):item)?.focus({preventScroll:true});
    }
  }
  function wrap(box,index){
    const run=(part,frames,duration,delay)=>animate(box.querySelector('.'+part),frames,duration,delay+index*130,'both');
    run('lid',[
      {opacity:0,translate:'0 -40%',rotate:'-6deg'},
      {opacity:1,translate:'0 -29%',offset:.3},
      {opacity:1,translate:'0 1%',rotate:'0deg',offset:.85},
      {opacity:1,translate:'0 0',rotate:'0deg'}],475,80);
    run('paper',[{opacity:1,clipPath:'inset(100% 0 0)'},{opacity:1,clipPath:'inset(0)'}],500,535);
    for(const part of ['carton','badge','lid']){
      // Leave the box intact until the wrapping reaches the top edge.
      animate(box.querySelector('.'+part),[{opacity:1},{opacity:0}],65,945+index*130,'forwards');
    }
    run('ribbon-v',[{opacity:1,scale:'1 0'},{opacity:1,scale:'1 1'}],330,1000);
    run('ribbon-h',[{opacity:1,scale:'0 1'},{opacity:1,scale:'1 1'}],350,1160);
    return run('bow',[{opacity:0,scale:.12,rotate:'-14deg'},{opacity:1,scale:1.14,rotate:'4deg',offset:.66},
      {opacity:1,scale:1,rotate:'0deg'}],470,1430);
  }
  window.addEventListener('blur',pause);
  homes[2].game={
    field,background:$('#giftRoom'),draw,pause,close,
    steps:[
      'Рассмотри подарок. На какую фигуру он похож?',
      'Найди коробку с такой фигурой. Перетащи туда подарок или нажми сначала на подарок, потом на коробку.',
      'Если подарок вернулся, попробуй ещё раз. Разложи все подарки по коробкам!'
    ],
    resume:()=>!complete()&&(state.round||state.packed.length),
    message:finished=>finished?'Все подарки упакованы!':'Подарки готовы!'
  };
})();
