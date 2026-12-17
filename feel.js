'use strict';
/* feel: focus, hit feedback, lessons for new captains, alarms, the dock bell and settings */
const opts={sens:1,sfx:1,music:1,slow:true};
try{Object.assign(opts,JSON.parse(localStorage.getItem('bb-set'))||{});}catch(e){}
function saveOpts(){try{localStorage.setItem('bb-set',JSON.stringify(opts));}catch(e){}}
function applyOpts(){sound.music=opts.music>0;if(ac){sfxBus.gain.value=opts.sfx;musicBus.gain.value=opts.music*.5;}}

/* ---------- focus: hold to slow the world and close in on your aim ---------- */
const focus={meter:1,held:{},on:false,lock:false,amt:0};
let sinkSlow=0;
function timeScale(real){
 const want=mode==='play'&&(focus.held.key||focus.held.mouse)&&!focus.lock&&focus.meter>0&&pc.mode!=='swing';
 if(want){focus.meter-=real/6;if(focus.meter<=0){focus.meter=0;focus.lock=true;}}
 else if(mode==='play'){focus.meter=Math.min(1,focus.meter+real/10);if(focus.lock&&focus.meter>.3)focus.lock=false;}
 if(want!==focus.on){focus.on=want;tone(want?520:260,.3,.16,'sine',0,sfxBus,want?.45:1.9);}
 focus.amt+=((want?1:0)-focus.amt)*Math.min(1,real*11);
 sinkSlow=Math.max(0,sinkSlow-real);
 return Math.min(lerp(1,.3,focus.amt),sinkSlow>0&&opts.slow?.36:1);
}

/* ---------- hit markers and damage numbers ---------- */
const dmgPool=[],markPos=new V();let dmgI=0,markT=0;
for(let i=0;i<20;i++){const s=document.createElement('b');s.className='dmg';s.hidden=true;$('fx').append(s);dmgPool.push({s,life:0,pos:new V(),jx:0});}
function feelHit(pos,text,kind=''){
 const d=dmgPool[dmgI=(dmgI+1)%dmgPool.length];d.pos.copy(pos);d.life=1;d.jx=rand(-22,22);d.s.textContent=text;d.s.className='dmg '+kind;
 markT=.25;markPos.copy(pos);$('mark').className=kind==='kill'?'kill':'';tone(1500,.05,.12,'square');
}
function screenPos(p){const v=p.clone().project(camera);return v.z>1?null:[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight];}
function updateFeedback(real){
 for(const d of dmgPool){
  if(d.life<=0)continue;d.life-=real*1.1;const at=d.life>0&&screenPos(d.pos);d.s.hidden=!at;
  if(at){d.s.style.transform=`translate(-50%,-50%) translate(${at[0]+d.jx}px,${at[1]-(1-d.life)*56}px) scale(${1+Math.max(0,d.life-.8)*2.5})`;d.s.style.opacity=Math.min(1,d.life*2.2);}
 }
 markT-=real;const m=markT>0&&mode==='play'&&screenPos(markPos);$('mark').hidden=!m;
 if(m)$('mark').style.transform=`translate(${m[0]}px,${m[1]}px)`;
 $('focusTint').style.opacity=mode==='play'?focus.amt:0;
}

/* ---------- lessons ---------- */
const tut={turn:0,fired:false,slow:0,shop:false};
const LESSONS=[
 ['Raise your sails','At the wheel, press W.',()=>state.sail>0],
 ['Steer','Hold A or D to turn her.',()=>tut.turn>.8],
 ['Fire a broadside','Q fires the left side, E the right.',()=>tut.fired],
 ['Take focus','Hold C or the middle mouse button to slow time.',()=>tut.slow>.6],
 ['Leave the wheel','Press F. She drops anchor when you leave her.',()=>pc.mode==='deck'],
 ['Go ashore','Space jumps. Jump or swim to the dock and climb up.',()=>pc.mode==='land'],
 ['Find The Salty Gull','The tavern is just up the street. Walk in the door.',()=>pc.mode==='land'&&insideOf(pc.pos.x,pc.pos.z)===tavern],
 ['Meet the innkeeper','Press F at the bar to see who is for hire.',()=>tut.shop]];
function updateLessons(dt){
 if(state.tut<0||mode!=='play')return;
 if(pc.mode==='helm'&&(keys.KeyA||keys.KeyD||keys.ArrowLeft||keys.ArrowRight))tut.turn+=dt;
 if(focus.on)tut.slow+=.016;
 const l=LESSONS[state.tut];
 if(l&&l[2]()){state.tut++;sfx.coin();
  if(state.tut>=LESSONS.length){state.tut=-1;state.coins+=30;sfx.chest();banner('Lessons done','+30 coins. Press G at the wheel when you want a fight');}
  save();}
}
function skipLessons(){if(state.tut<0)return;state.tut=-1;save();toast('Lessons skipped. How to play is in the pause menu');}

/* ---------- your ship in danger, and calling her home ---------- */
let alarmT=0,recallT=0;
const berth=()=>({x:DOCK.x0-3.4-2.3*shipScale,z:DOCK.z});
function shipAlarm(){if(alarmT<=0)sfx.horn();alarmT=5;}
function ringBell(){
 sfx.bell();const b=berth();
 if(Math.hypot(state.x-b.x,state.z-b.z)<9)return toast('Your ship is already at the dock');
 if(recallT<=0){recallT=1.8;toast('The bell rings out. Your crew brings her in');}
}
function updateAlarm(dt,real){
 alarmT-=dt;
 if(recallT>0){
  const before=recallT;recallT-=real;
  if(before>.9&&recallT<=.9){const b=berth();state.x=b.x;state.z=b.z;state.heading=0;state.speed=0;state.sail=0;alarmT=0;floatShip(player,state.x,state.z,0,5*shipScale,2*shipScale,0,0,time);}
 }
 $('fade').style.opacity=recallT>0?Math.max(0,1-Math.abs(recallT-.9)/.9):0;
 const away=mode==='play'&&!aboard()&&pc.mode!=='board'&&pc.mode!=='swing';
 const near=away&&enemies.some(e=>alive(e)&&!e.idle&&Math.hypot(e.x-state.x,e.z-state.z)<80);
 const show=away&&(alarmT>0||near),ram=mode==='play'&&levi.active&&levi.state==='warn';
 $('warn').hidden=!show&&!ram;
 if(ram){if($('warnTitle').textContent!=='The Leviathan is charging!'){$('warnTitle').textContent='The Leviathan is charging!';$('warnSub').textContent='Turn hard, or change speed, to get out of the red water';}}
 else if(show){const hull=Math.ceil(state.hull/maxHull()*100),d=Math.round(Math.hypot(pc.pos.x-state.x,pc.pos.z-state.z));
  const t=alarmT>0?'Your ship is under fire!':'Enemy ships are closing on your ship';
  if($('warnTitle').textContent!==t)$('warnTitle').textContent=t;
  $('warnSub').textContent='Hull '+hull+'% · '+d+' paces away · Ring the dock bell to call her in';}
}

/* ---------- settings screen ---------- */
let setBack='title';
function openSettings(){setBack=mode;$('optSens').value=opts.sens;$('optSfx').value=opts.sfx;$('optMusic').value=opts.music;$('optSlow').checked=opts.slow;setMode('settings');}
document.querySelectorAll('[data-settings]').forEach(b=>b.onclick=openSettings);
$('setDone').onclick=()=>setMode(setBack);
for(const [id,k] of [['optSens','sens'],['optSfx','sfx'],['optMusic','music']])$(id).oninput=e=>{opts[k]=+e.target.value;applyOpts();saveOpts();};
$('optSlow').onchange=e=>{opts.slow=e.target.checked;saveOpts();};
