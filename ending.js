'use strict';
/* The ending: the Hollow Admiral goes down, the Black Tide lets go, dawn breaks over the three seas.
   A scripted camera over the live world, with captions, then the end card. It cannot be skipped: while it plays, every key, click and menu is held back. */
var CINE={on:false,calm:false,look:null,t:0,fov0:62,flashed:false,pod:false,skipOk:0,heading:0};
(function(){
 const LEN=50;
 const el=id=>document.getElementById(id);
 const CAPS=[[1,6.5,'The Hollow Admiral is gone.','The Black Tide has no master now.'],
  [8,14,'The drowned let go.','For the first time in a hundred years, they are quiet.'],
  [15.4,22,'Dawn.','The storm breaks over the Black Tide.'],
  [24,32,'Three seas. Three monsters of the deep.','One captain.'],
  [33.5,40.5,'They will tell it in every port,','from Port Haven to the edge of the chart.']];
 const clearHeading=()=>{let best=state.heading,bs=-1;for(let i=0;i<24;i++){const h=i/24*Math.PI*2;let m=1e9;for(let d=20;d<=190;d+=20){m=Math.min(m,shoreGap(state.x+Math.sin(h)*d,state.z+Math.cos(h)*d).gap);}
   const s=Math.min(m,60)-Math.abs(angDiff(h,state.heading))*3;if(s>bs){bs=s;best=h;}}return best;};
 const ease=t=>t*t*(3-2*t);
 let wreck=null,camBase=null,hudWas=false;

 window.startEnding=function(){
  if(CINE.on)return;
  state.won=true;state.cleared[state.sea]=1;state.wave=finalWave();waveActive=false;
  if(!WARD.claimed.ending){WARD.claimed.ending=1;WARD.owned.storm=1;addGems(100);CINE.firstTime=true;}else CINE.firstTime=false;
  if(!WARD.claimed['boss2']){WARD.claimed['boss2']=1;addGems(300);}
  saveWard();save();
  /* whatever is left of the fleet goes down with its Admiral, and nothing more can hurt the ship */
  for(const q of enemies)if(alive(q)){q.hp=0;q.sink=.01;}
  if(typeof showWheel==='function')showWheel(false);if(typeof GUN!=='undefined'&&GUN.on)leaveGun();
  Object.assign(CINE,{on:true,calm:false,look:null,t:0,flashed:false,pod:false,skipOk:0});
  const e=enemies.find(q=>q.t.admiral);wreck=e?{x:e.x,z:e.z}:{x:state.x+Math.sin(state.heading)*110,z:state.z+Math.cos(state.heading)*110};
  CINE.heading=clearHeading();
  CINE.fov0=camera.fov;
  hudWas=$('hud').hidden;$('hud').hidden=true;
  for(const k in keys)keys[k]=false;unlock();
  if(pc.mode!=='helm'&&(pc.mode==='deck'))takeHelm();
  el('cine').hidden=false;el('cine').classList.remove('out');requestAnimationFrame(()=>el('cine').classList.add('in'));
  el('cineText').textContent='';el('cineSub').textContent='';el('cineTitle').style.opacity=0;el('cineFlash').style.opacity=0;
  sfx.horn();
 };
 function finish(){
  if(!CINE.on)return;
  CINE.on=false;CINE.calm=false;CINE.look=null;
  el('cine').classList.remove('in');el('cine').hidden=true;
  camera.fov=CINE.fov0;camera.updateProjectionMatrix();$('hud').hidden=hudWas;
  state.sail=0;
  $('winTitle').textContent='Marrowtide';
  $('winText').innerHTML='';
  const L=(t,c)=>{const d=document.createElement('div');d.textContent=t;if(c)d.className=c;$('winText').append(d);};
  L('All three seas are yours, Captain. '+state.sunk+(state.sunk===1?' foe':' foes')+' sunk and '+state.chests+' chests opened'+(state.losses?', '+state.losses+(state.losses===1?' ship':' ships')+' lost on the way.':', and you never lost your ship.'));
  if(CINE.firstTime){L('Your reward','endHead');L('+100 gems, and 300 more for the Hollow Admiral');L('The Stormcaller, a full ship skin, is in your wardrobe');}
  L('Unlocked','endHead');L('The Hunter’s Board on the Port Haven dock: far harder ships, far better rewards');
  L('Start a new story to sail it all again with your wardrobe and gems, or keep sailing here.','endNote');
  $('winNew').hidden=false;if(window.huntRefresh)huntRefresh();
  sfx.chest();setMode('win');
 }
 window.endingSkip=finish;

 window.CINE_update=function(real){
  if(!CINE.on)return;
  const C=CINE;C.t+=real;const t=C.t;
  for(const k in keys)keys[k]=false;
  /* the ship holds a clear course and sails away once the sky opens */
  state.heading=C.heading;
  if(t>22){state.sail=2;}else state.sail=0;
  /* captions */
  let cap=null;for(const c of CAPS)if(t>=c[0]&&t<=c[1])cap=c;
  const ct=el('cineText'),cs=el('cineSub');
  if(cap){const u=Math.min(1,(t-cap[0])/.8,(cap[1]-t)/.8);ct.textContent=cap[2];cs.textContent=cap[3];ct.style.opacity=cs.style.opacity=Math.max(0,u);}else{ct.style.opacity=cs.style.opacity=0;}
  /* the Black Tide lets go: a flash, and the sea changes colour */
  if(t>=16&&!C.flashed){C.flashed=true;C.calm=true;C.look=0;env.day=.955;env.flash=1;sfx.thunder();el('cineFlash').style.transition='none';el('cineFlash').style.opacity=1;requestAnimationFrame(()=>{el('cineFlash').style.transition='opacity 2.2s';el('cineFlash').style.opacity=0;});}
  if(t>=16&&!C.pod&&t>26){C.pod=true;if(window.LIFE)for(let i=0;i<3;i++)LIFE.spawnPod(true);}
  /* drowned souls rise from the water until the flash */
  if(t<16&&Math.random()<real*30){const a=rand(0,6.28),d=rand(12,90);spark(new V(state.x+Math.cos(a)*d,seaHeight(state.x,state.z,time)+.5,state.z+Math.sin(a)*d),new V(rand(-.4,.4),rand(5,10),rand(-.4,.4)),pick(['#46ffc0','#9fffe0']),rand(3,5),.9,.2,-.6,.9,.2);}
  /* the camera */
  const fx=Math.sin(state.heading),fz=Math.cos(state.heading),rx=Math.cos(state.heading),rz=-Math.sin(state.heading);
  const sy=seaHeight(state.x,state.z,time);
  let px,py,pz,lx,ly,lz,fov=58;
  if(t<8){const u=t/8,a=Math.atan2(state.x-wreck.x,state.z-wreck.z)+u*.5-.35,R=lerp(95,70,u);
   px=wreck.x+Math.sin(a)*R;pz=wreck.z+Math.cos(a)*R;py=lerp(26,14,u);lx=wreck.x;lz=wreck.z;ly=7;}
  else if(t<16){const u=(t-8)/8;px=state.x-fx*26+rx*4;pz=state.z-fz*26+rz*4;py=sy+lerp(11,14,u);lx=state.x+fx*70;lz=state.z+fz*70;ly=lerp(10,38,ease(u));fov=lerp(60,66,u);}
  else if(t<24){const u=(t-16)/8;px=state.x+rx*16-fx*6;pz=state.z+rz*16-fz*6;py=sy+lerp(3,6,u);lx=state.x+fx*30;lz=state.z+fz*30;ly=lerp(40,8,ease(u));fov=lerp(70,56,u);}
  else if(t<34){const u=(t-24)/10;px=state.x+rx*lerp(30,24,u)+fx*lerp(26,6,u);pz=state.z+rz*lerp(30,24,u)+fz*lerp(26,6,u);py=sy+lerp(5,8,u);lx=state.x+fx*4;lz=state.z+fz*4;ly=sy+4;fov=54;}
  else if(t<42){const u=ease((t-34)/8);px=state.x-fx*lerp(10,70,u)+rx*lerp(18,40,u);pz=state.z-fz*lerp(10,70,u)+rz*lerp(18,40,u);py=sy+lerp(8,95,u);lx=state.x+fx*10;lz=state.z+fz*10;ly=sy+2;fov=lerp(54,60,u);}
  else{px=state.x-fx*70+rx*40;pz=state.z-fz*70+rz*40;py=sy+95;lx=state.x+fx*10;lz=state.z+fz*10;ly=sy+2;fov=60;}
  camera.position.set(px,Math.max(py,seaHeight(px,pz,time)+1.5),pz);camera.lookAt(lx,ly,lz);
  if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix();}
  /* title card */
  const ti=el('cineTitle');
  if(t>=42){ti.style.opacity=Math.min(1,(t-42)/1.6);}
  if(t>=LEN)finish();
 };
 /* swallow every input while it plays, so nothing (Escape included) can open a menu or skip it */
 const block=e=>{if(!CINE.on)return;if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();};
 for(const ev of ['keydown','keyup','keypress','mousedown','mouseup','click','dblclick','contextmenu','wheel','pointerdown','pointerup','touchstart'])addEventListener(ev,block,{capture:true,passive:false});
 /* a new story keeps your gems and wardrobe; the old voyage is told */
 const nb=document.getElementById('winNew');
 if(nb)nb.onclick=()=>{if(typeof WARD!=='undefined'){/* keep skins, gems and the board */}try{localStorage.removeItem('bb-save');}catch(e){}if(SEA!==0){reloadInto('new',0);return;}freshDuck();newGame(false);startTutorial('new');};
})();
