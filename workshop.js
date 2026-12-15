'use strict';
// The houses share the instruction dialog, navigation and end-of-round controls.
const workshop=$('#workshop'),play=$('#play'),reward=$('#reward');
const rules=$('#rules'),help=$('#help');
let game;
function showReward(finished) {
  game.field.inert=true;
  help.disabled=true;
  $('#praise').textContent=game.message(finished);
  $('#feedback').textContent=$('#praise').textContent;
  $('#next').textContent=finished?'На площадь':'Дальше';
  $('#next').onclick=finished?leaveHouse:game.draw;
  $('#again').hidden=!finished;
  reward.hidden=false;
  $('#next').focus({preventScroll:true});
}
function openWorkshop(chosen){
  game=chosen;
  for (const h of homes) if(h.game){
    h.game.field.hidden=h.game!==game;
    h.game.background.hidden=h.game!==game;
  }
  workshop.hidden=false;
  workshop.setAttribute('aria-label',active.name);
  $('.bar h2').textContent=active.name;
  $('#feedback').textContent='';
  start();
  if(game.menu)game.menu();
  else prepareRound();
}
function prepareRound(){
  game.draw();
  showRules(true);
}
function showRules(initial){
  game.pause?.();
  const mode=game.mode;
  rules.classList.toggle('with-modes',!!mode);
  $('#ruleTitle').textContent=mode?'Как будешь украшать венок?':'Как играть';
  $('#modeChoice').hidden=!mode;
  play.hidden=!!mode;
  $('#steps').replaceChildren(...game.steps.map(text=>{
    const li=document.createElement('li');
    li.textContent=text;
    return li;
  }));
  play.textContent=initial?(game.resume()?'Продолжить игру':'Начать игру'):'Вернуться к игре';
  game.field.inert=true;
  rules.oncancel=e=>{e.preventDefault();if(initial)leaveHouse();else resumePlay();};
  rules.showModal();
  const first=mode?$(mode==='sample'?'#byExample':'#byMemory'):play;
  first.focus({preventScroll:true});
}
function resumePlay(mode){
  const keyboard=rules.querySelector(':focus-visible');
  if(mode)game.chooseMode(mode);
  rules.close();
  game.field.inert=false;
  if(keyboard) game.field.querySelector('button:enabled')?.focus({preventScroll:true});
}
play.onclick=()=>resumePlay();
$('#byMemory').onclick=()=>resumePlay('memory');
$('#byExample').onclick=()=>resumePlay('sample');
help.onclick=()=>showRules(false);
$('#return').onclick=leaveHouse;
$('#leave').onclick=leaveHouse;
$('#again').onclick=prepareRound;
function closeWorkshop(){
  game.close();
  if(rules.open) rules.close();
  workshop.hidden=true;
  start();
}
