'use strict';
/* the charter map: finish a sea and the next one opens. You carry your ship, gear and purse across; each sea keeps its own wave count. */
let charterBack='pause';
function openCharter(){charterBack=mode==='charter'?charterBack:mode;renderCharter();setMode('charter');sfx.wood();}
function renderCharter(){
 const L=$('charterList');L.textContent='';
 SEAS.forEach((s,i)=>{
  const open=i===0||!!state.cleared[i-1],here=(state.sea||0)===i,cleared=!!state.cleared[i],done=here?state.wave:(state.waves[i]||0);
  const b=document.createElement('button');b.className='item sea'+(here?' here':'');
  const t=document.createElement('span'),n=document.createElement('b'),d=document.createElement('small'),c=document.createElement('em');
  n.textContent=s.name;
  d.textContent=open?s.blurb+' '+(cleared?'Cleared.':done?done+' of '+s.final+' waves cleared.':s.final+' waves.'):'Locked. Defeat '+SEAS[i-1].boss+' in '+SEAS[i-1].name+' to open this sea.';
  c.textContent=!open?'Locked':here?'You are here':'Set sail';
  t.append(n,d);b.append(t,c);b.disabled=!open||here;b.onclick=()=>setSail(i);L.append(b);
 });
}
function setSail(i){
 if(inFight())return toast('Finish the fight first');
 state.waves[state.sea||0]=state.wave;
 state.sea=i;state.wave=state.cleared[i]?0:(state.waves[i]||0);state.won=false;state.loot={got:{}};
 save();toast('Setting sail for '+SEAS[i].name+'...');reloadInto('continue');
}
$('charterDone').onclick=()=>setMode(charterBack);
document.querySelectorAll('[data-charter]').forEach(b=>b.onclick=openCharter);
