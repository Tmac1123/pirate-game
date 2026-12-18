'use strict';
/* Party play, the game side.
 *  CREW  : up to three captains on one ship. The first captain (the host) runs the ship, the waves and every enemy.
 *          The others get a snapshot ten times a second, walk the deck, steer and man cannons by sending small inputs.
 *  DUEL  : free-for-all, one ship each. Every game checks hits against its own ship and tells the shooter.
 */
const PLAN_COOP=[[R,R],[U,R],[U,U],[CO,R],[W,R],[CO,U,R],[W,U],[W,CO,U],[DR,U],[D,W,U]];
const COOP_FINAL=10,PVP_DMG=20,PVP_TARGET=5;
const CREW={has:0,x:0,z:0,h:0,sp:0,sail:0,hm:0,puppets:new Map(),avatars:new Map(),sendT:0,inT:0,lastSnap:0};
const PVP={score:{},names:{},dead:0,inv:0,lastBy:0,over:false,sendT:0};
const r1=v=>Math.round(v*10)/10;
const num=v=>(typeof v==='number'&&isFinite(v))?v:0;

/* ---------- starting and ending a voyage ---------- */
function beginParty(m){
 clearLobbyWorld();clearInterval(LOBBY.timer);
 PARTY.on=true;PARTY.mode=m.mode;PARTY.coop=m.mode==='crew';PARTY.pvp=!PARTY.coop;PARTY.hostId=m.host;
 PARTY.role=PARTY.coop?(m.host===NET.id?'host':'crew'):'duel';PARTY.slot=(m.slots&&m.slots[NET.id])||0;
 newGame(false);
 state.tut=-1;state.tier=5;state.fleet={5:1};state.up={};state.crew={};state.won=false;state.quest=null;state.wave=0;state.sea=0;
 state.coins=PARTY.coop?100:0;state.pistol=24;state.musket=12;setShip();state.hull=maxHull();
 CREW.has=0;CREW.puppets.clear();clearAvatars();Object.keys(MANNED).forEach(k=>delete MANNED[k]);
 Object.assign(REMOTE,{helm:0,turn:0,sail:0});
 if(PARTY.coop){
  state.x=-40;state.z=60;state.heading=0;state.speed=0;state.sail=0;
  if(PARTY.role==='crew'){leaveHelm();state.sail=0;toast('You are crew on '+((NET.peers.get(m.host)||{}).name||'the host')+'’s ship. Walk the deck, man a cannon or take the wheel');}
  else banner('Crew voyage',COOP_FINAL+' waves. Take the wheel, press G to call the first. Crew can man the cannons');
 }else{
  PVP.score={};PVP.names={};PVP.dead=0;PVP.inv=4;PVP.over=false;PVP.lastBy=0;
  PVP.score[NET.id]=0;PVP.names[NET.id]=NET.name;for(const p of NET.peers.values()){PVP.score[p.id]=0;PVP.names[p.id]=p.name;}
  pvpSpawn();banner('Free-for-all','First captain to sink '+PVP_TARGET+' ships wins. Q and E fire your broadsides, or man a cannon');
  renderBoard();
 }
 setMode('play');
}
function partyEnd(){
 if(!PARTY.on)return;
 PARTY.on=false;PARTY.coop=PARTY.pvp=false;PARTY.role=null;
 leaveGun();clearAvatars();for(const e of CREW.puppets.values())removeEnemy(e);CREW.puppets.clear();
 player.visible=true;const b=$('pvpBoard');if(b)b.hidden=true;
 for(const k of Object.keys(MANNED))delete MANNED[k];
}
const partyOn=()=>PARTY.on;
const seatTaken=()=>PARTY.on&&PARTY.coop&&(PARTY.role==='host'?!!REMOTE.helm:!!(CREW.hm&&CREW.hm!==NET.id));
/* called by gameOver(); true means the party handled it */
function partyOver(){
 if(!PARTY.on)return false;
 if(PARTY.pvp){if(PVP.dead<=0&&!PVP.over)pvpSunk();return true;}
 if(PARTY.role==='host'){netSend({t:'over',win:0});}
 overScreen('broadside');$('overText')&&0;sfx.horn();setMode('over');
 return true;
}
function partyWin(){
 const bonus=!WARD.claimed.coopwin;if(bonus){WARD.claimed.coopwin=1;addGems(40);}
 if(PARTY.role==='host')netSend({t:'over',win:1});
 $('winText').textContent='The crew sank every ship the sea could throw at them. '+state.sunk+(state.sunk===1?' foe':' foes')+' sunk together'+(bonus?'. +40 gems for the whole crew':'')+'.';
 sfx.chest();sfx.horn();setMode('win');
}

/* ---------- other people on the deck ---------- */
const CREW_SHIRTS=['#2f6b8f','#6b8f2f','#8f2f6b','#c28f2f'];
function avatarFor(id){
 let a=CREW.avatars.get(id);if(a)return a;
 const peer=NET.peers.get(id),slot=(peer&&peer.slot)||CREW.avatars.size+1;
 const p=person({shirt:CREW_SHIRTS[slot%4],hat:'#1b1b1f',coat:CREW_SHIRTS[slot%4],legs:'#2c3444',joints:true,beard:slot%2===0,hair:'#3b2314'});
 const tag=nameTag(peer?peer.name:'Crew');tag.scale.set(1.9,.48,1);tag.position.set(0,2.75,0);p.g.add(tag);
 player.add(p.g);p.g.scale.setScalar(1/shipScale);
 a={p,x:0,z:0,r:0,m:0,g:null,tx:0,tz:0,tr:0,sp:0};CREW.avatars.set(id,a);return a;
}
function clearAvatars(){for(const a of CREW.avatars.values())player.remove(a.p.g);CREW.avatars.clear();}
function updateAvatars(dt){
 for(const [id,a] of CREW.avatars){
  const dx=a.tx-a.x,dz=a.tz-a.z,k=Math.min(1,dt*10);a.sp=Math.hypot(dx,dz)/Math.max(dt,.001)*.4;
  a.x+=dx*k;a.z+=dz*k;a.r+=angDiff(a.tr,a.r)*k;
  a.p.g.scale.setScalar(1/shipScale);
  a.p.g.position.set(a.x,deckY(a.z),a.z);a.p.g.rotation.set(0,a.r,0);
  walkPose(a.p,a.m?0:Math.min(a.sp,6),dt);a.p.body.rotation.x=0;
  if(a.m===1){a.p.armL.rotation.x=a.p.armR.rotation.x=-1.05;a.p.elbowL.rotation.x=a.p.elbowR.rotation.x=-.45;}
  else if(a.m===2){a.p.armL.rotation.x=a.p.armR.rotation.x=-1.25;a.p.elbowL.rotation.x=a.p.elbowR.rotation.x=-.4;a.p.body.rotation.x=.12;}
 }
}
function sendAvatar(dt){
 CREW.sendT-=dt;if(CREW.sendT>0)return;CREW.sendT=.1;
 const m=GUN.on?2:pc.mode==='helm'?1:0;
 netSend({t:'cp',x:r1(pc.x*10)/10,z:+pc.z.toFixed(2),r:+angDiff(pc.face,state.heading).toFixed(2),m,g:GUN.on?GUN.k+GUN.i:null});
}

/* ---------- host: what everyone else needs to see ---------- */
let enemyIds=1;
function hostSnapshot(dt){
 CREW.sendT2=(CREW.sendT2||0)-dt;if(CREW.sendT2>0)return;CREW.sendT2=.07;
 const en=[];for(const e of enemies){if(!e.nid)e.nid=enemyIds++;en.push([e.nid,e.type,r1(e.x),r1(e.z),+e.heading.toFixed(2),Math.round(e.hp),Math.round(e.max),+e.sink.toFixed(1),e.captured?1:0]);}
 const hm=pc.mode==='helm'?-1:REMOTE.helm||0;
 netSend({t:'w',x:r1(state.x),z:r1(state.z),h:+state.heading.toFixed(3),sp:+state.speed.toFixed(2),sl:state.sail,hu:Math.round(state.hull),mh:maxHull(),wv:state.wave,wa:waveActive?1:0,co:state.coins,wd:+wind.a.toFixed(2),hm,en,sk:state.sunk,tm:+time.toFixed(1)});
}
/* effects are sent as they happen, so guests see and hear the same battle */
{
 const _explode=explode,_muzzle=muzzleFlash,_ball=addBall,_banner=banner;
 explode=function(pos,size){_explode(pos,size);if(PARTY.on&&PARTY.role==='host')netSend({t:'fx',k:'e',x:r1(pos.x),y:r1(pos.y),z:r1(pos.z),s:+(size||1).toFixed(2)});};
 muzzleFlash=function(pos,dir,size){_muzzle(pos,dir,size);if(PARTY.on&&PARTY.role==='host')netSend({t:'fx',k:'m',x:r1(pos.x),y:r1(pos.y),z:r1(pos.z),dx:+dir.x.toFixed(2),dz:+dir.z.toFixed(2),s:size||1});};
 addBall=function(pos,vel,owner,dmg,ghost,kind){
  const b=_ball(pos,vel,owner,dmg,ghost,kind);
  if(PARTY.on&&PARTY.role==='host'&&owner!=='peer')netSend({t:'bf',x:r1(pos.x),y:r1(pos.y),z:r1(pos.z),vx:r1(vel.x),vy:r1(vel.y),vz:r1(vel.z),g:ghost?1:0,k:kind||'round'});
  return b;
 };
 banner=function(a,b){_banner(a,b);if(PARTY.on&&PARTY.role==='host')netSend({t:'ev',k:'b',a,b});};
 window._origExplode=_explode;window._origMuzzle=_muzzle;window._origBall=_ball;
}
/* a crew mate's input: the wheel and a broadside */
function hostInput(from,m){
 if(m.t==='in'){
  const free=!REMOTE.helm||REMOTE.helm===from;
  if(m.helm&&free&&pc.mode!=='helm'){REMOTE.helm=from;REMOTE.turn=clamp(num(m.turn),-1,1);REMOTE.sail=clamp(num(m.sail)|0,0,2);}
  else if(!m.helm&&REMOTE.helm===from){REMOTE.helm=0;REMOTE.turn=0;}
 }else if(m.t==='hf'){
  if(m.k==='g'){startWave();}
  else if(m.k==='q'||m.k==='e')fire(m.k);
 }else if(m.t==='gf'){
  const g=String(m.g||''),k=g[0],i=+g[1];
  if(!(k==='q'||k==='e')||!(i>=0&&i<gunCount())||MANNED[g]!==from)return;
  if((GR[g]===undefined?1:GR[g])<1)return;GR[g]=0;
  shootGun(gunPose(k,i,clamp(num(m.yaw),-GUN_YAW,GUN_YAW),clamp(num(m.pitch),GUN_P0,GUN_P1)));
 }
}

/* ---------- guest: showing the host's world ---------- */
function crewSnapshot(m){
 CREW.has=1;CREW.x=num(m.x);CREW.z=num(m.z);CREW.h=num(m.h);CREW.sp=num(m.sp);CREW.hm=m.hm||0;
 state.hull=num(m.hu);state.wave=num(m.wv);state.coins=num(m.co);state.sunk=num(m.sk);waveActive=!!m.wa;wind.a=num(m.wd);
 CREW.maxHull=num(m.mh)||340;
 if(!(pc.mode==='helm'))state.sail=num(m.sl)|0;
 if(!CREW.init){CREW.init=1;state.x=CREW.x;state.z=CREW.z;state.heading=CREW.h;}
 const seen=new Set();
 for(const a of (m.en||[])){
  const [id,type,x,z,hd,hp,mx,sink,cap]=a;seen.add(id);
  let e=CREW.puppets.get(id);
  if(!e){if(!TYPES[type])continue;e=spawnEnemy(type,num(x),num(z),num(hd));e.puppet=true;e.nid=id;e.idle=false;CREW.puppets.set(id,e);}
  const now=performance.now()/1000;if(e.lt&&now-e.lt>.03){e.vx=clamp((num(x)-e.tx0)/(now-e.lt),-40,40);e.vz=clamp((num(z)-e.tz0)/(now-e.lt),-40,40);}e.lt=now;e.tx0=num(x);e.tz0=num(z);
  if(Math.hypot(num(x)-e.x,num(z)-e.z)>30){e.x=num(x);e.z=num(z);}
  e.tx=num(x);e.tz=num(z);e.th=num(hd);e.hp=num(hp);e.max=num(mx)||1;e.captured=!!cap;
  if(sink>0&&e.sink===0)e.sink=.01;
 }
 for(const [id,e] of CREW.puppets)if(!seen.has(id)){removeEnemy(e);CREW.puppets.delete(id);}
}
function crewShip(dt){
 if(CREW.has){
  CREW.x+=Math.sin(CREW.h)*CREW.sp*dt;CREW.z+=Math.cos(CREW.h)*CREW.sp*dt;
  const k=Math.min(1,dt*6);state.x+=(CREW.x-state.x)*k;state.z+=(CREW.z-state.z)*k;state.heading+=angDiff(CREW.h,state.heading)*k;
 }
 state.speed=CREW.sp;steerNow=pc.mode==='helm'?(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0):0;
 floatShip(player,state.x,state.z,state.heading,5*shipScale,2*shipScale,0,0,time);
 if(state.speed>1.5&&Math.random()<dt*6){const b=new V(-Math.sin(state.heading)*6*shipScale,0,-Math.cos(state.heading)*6*shipScale);addWake&&addWake(state.x+b.x,state.z+b.z,0,0,1.5,3);}
}
function updatePuppets(dt){
 for(const [id,e] of CREW.puppets){
  if(e.sink>0&&!e.sunkFx){e.sunkFx=1;for(let i=0;i<3;i++)_origExplode(e.g.localToWorld(new V(rand(-1.5,1.5),2.5,rand(-4,4))),1.2);debris(new V(e.x,3,e.z),40,'#4a3020');}
  if(e.sink>0){
   e.sink+=dt;e.speed=0;
   floatShip(e.g,e.x,e.z,e.heading,6,2.4,Math.min(e.sink*.12,.7),-e.sink*e.sink*.17,time);e.g.rotation.x-=Math.min(e.sink*.06,.35);
   if(Math.random()<dt*14)splash(e.x+rand(-5,5),.3,e.z+rand(-5,5),.5);
   continue;
  }
  e.tx+=(e.vx||0)*dt;e.tz+=(e.vz||0)*dt;
  const k=Math.min(1,dt*8);e.x+=(e.tx-e.x)*k;e.z+=(e.tz-e.z)*k;e.heading+=angDiff(e.th,e.heading)*k;
  floatShip(e.g,e.x,e.z,e.heading,6,2.4,0,0,time);
 }
}
function crewFx(m){
 const d=Math.hypot(num(m.x)-state.x,num(m.z)-state.z);
 if(m.k==='e'){_origExplode(new V(m.x,m.y,m.z),num(m.s)||1);sfx.hit(clamp(40/Math.max(d,1),.1,.9));if(d<14)shake=Math.max(shake,.8);}
 else if(m.k==='m'){_origMuzzle(new V(m.x,m.y,m.z),new V(num(m.dx),0,num(m.dz)),num(m.s)||1);sfx.cannon(clamp(45/Math.max(d,1),.1,1));}
}

/* ---------- duel ---------- */
function pvpSpawn(){
 const slot=PARTY.slot||0,a=slot*Math.PI/2+Math.random()*.4,R=85;
 state.x=-40+Math.cos(a)*R;state.z=60+Math.sin(a)*R;state.heading=Math.atan2(-Math.cos(a),-Math.sin(a));state.speed=0;state.sail=1;
 state.hull=maxHull();PVP.inv=4;player.visible=true;takeHelm();state.sail=1;
}
function pvpHit(b,p){
 if(PVP.dead>0||PVP.inv>0||PVP.over)return;
 state.hull-=PVP_DMG;PVP.lastBy=b.from||0;shake=1;sfx.hit(1);debris(p,20,'#8a5530');explode(p,.5);hurtA=Math.max(hurtA,.3);
 const l=player.worldToLocal(p.clone());addHole(player,holes,l.x,l.y,clamp(l.z,-5,4.5));
 if(state.hull<=0){state.hull=0;pvpSunk();}
}
function pvpSunk(){
 PVP.dead=5;state.hull=0;player.visible=false;state.speed=0;state.sail=0;
 for(let i=0;i<5;i++)explode(new V(state.x+rand(-4,4),3,state.z+rand(-6,6)),1.3);debris(new V(state.x,3,state.z),50,'#4a3020');
 const by=PVP.lastBy,who=PVP.names[by]||'a rival';
 netSend({t:'kill',by});if(by&&PVP.score[by]!==undefined)PVP.score[by]++;renderBoard();checkPvpEnd();
 banner('Sunk by '+who,'You are back in five seconds');sfx.horn();
 pc.mode==='helm'||toDeck(0,-4.2);
}
function updatePvp(dt){
 if(enemies.length){while(enemies.length)removeEnemy(enemies[0]);}waveActive=false;
 if(PVP.inv>0)PVP.inv-=dt;
 if(PVP.dead>0){PVP.dead-=dt;state.speed=0;if(PVP.dead<=0&&!PVP.over){holes.forEach(h=>h.parent.remove(h));holes.length=0;pvpSpawn();}}
 PVP.sendT-=dt;
}
function renderBoard(){
 const b=$('pvpBoard');if(!b)return;b.hidden=!(PARTY.on&&PARTY.pvp);if(b.hidden)return;b.textContent='';
 const rows=Object.keys(PVP.score).map(id=>[PVP.names[id]||'Captain',PVP.score[id],+id===NET.id]).sort((a,c)=>c[1]-a[1]);
 for(const [n,s,me] of rows){const d=document.createElement('div');if(me)d.className='me';d.textContent=n+'  '+s;b.append(d);}
}
function checkPvpEnd(){
 if(PVP.over)return;
 const top=Object.entries(PVP.score).sort((a,b)=>b[1]-a[1])[0];if(!top||top[1]<PVP_TARGET)return;
 PVP.over=true;const win=+top[0]===NET.id,name=PVP.names[top[0]]||'A rival';
 const rows=Object.keys(PVP.score).map(id=>[PVP.names[id]||'Captain',PVP.score[id]]).sort((a,b)=>b[1]-a[1]).map(r=>r[0]+' '+r[1]).join(', ');
 if(win&&!WARD.claimed['duel'+dayKey()]){WARD.claimed['duel'+dayKey()]=1;addGems(15);}
 $('winText').textContent=(win?'You win the free-for-all. ':name+' wins the free-for-all. ')+'Final tally: '+rows+(win?'. +15 gems for the first win today':'')+'.';
 sfx.chest();sfx.horn();setTimeout(()=>{if(PARTY.on&&PARTY.pvp)setMode('win');},1200);
}

/* ---------- the net hooks ---------- */
function partyNet(m){
 if(m.t==='start'){beginParty(m);return true;}
 if(m.t==='lobby'){partyEnd();enterLobby();if(m.why)toast(m.why);return true;}
 if(m.t==='host'){NET.host=m.host;renderLobby();return true;}
 if(lobbyNet(m))return true;
 if(!PARTY.on)return false;
 if(m.t==='w'&&PARTY.role==='crew'){crewSnapshot(m);return true;}
 if(m.t==='bf'&&PARTY.role==='crew'){_origBall(new V(num(m.x),num(m.y),num(m.z)),new V(num(m.vx),num(m.vy),num(m.vz)),'peer',0,!!m.g,m.k==='chain'||m.k==='fire'?m.k:'round');return true;}
 if(m.t==='fx'&&PARTY.role==='crew'){crewFx(m);return true;}
 if(m.t==='ev'&&m.k==='b'&&PARTY.role==='crew'){banner(String(m.a||'').slice(0,60),String(m.b||'').slice(0,120));return true;}
 if(m.t==='over'&&PARTY.role==='crew'){if(m.win)partyWin();else{overScreen('broadside');sfx.horn();setMode('over');}return true;}
 if(PARTY.coop){
  if(m.t==='cp'){const a=avatarFor(m.id);a.tx=clamp(num(m.x),-3.5,3.5);a.tz=clamp(num(m.z),-6,6);a.tr=num(m.r);a.m=m.m|0;return true;}
  if(m.t==='man'){for(const k in MANNED)if(MANNED[k]===m.id)delete MANNED[k];if(m.g)MANNED[String(m.g).slice(0,2)]=m.id;return true;}
  if(PARTY.role==='host'&&(m.t==='in'||m.t==='hf'||m.t==='gf')){hostInput(m.id,m);return true;}
  if(m.t==='left'){const a=CREW.avatars.get(m.id);if(a){player.remove(a.p.g);CREW.avatars.delete(m.id);}for(const k in MANNED)if(MANNED[k]===m.id)delete MANNED[k];if(REMOTE.helm===m.id)REMOTE.helm=0;return false;}
 }
 if(PARTY.pvp){
  if(m.t==='kill'){const by=m.by;if(by&&PVP.score[by]!==undefined)PVP.score[by]++;const v=PVP.names[m.id]||'A captain',k=PVP.names[by]||'a rival';if(by!==NET.id&&m.id!==NET.id)toast(k+' sank '+v);if(by===NET.id){banner('You sank '+v,'');sfx.coin();}renderBoard();checkPvpEnd();return true;}
  if(m.t==='hit'){if(m.to===NET.id&&m.k==='d'&&PARTY.pvp&&NET.peers.has(m.id)){const q=NET.peers.get(m.id),ship=new V(state.x,2.2,state.z),at=new V(num(m.x),num(m.y),num(m.z));pvpHit({from:m.id},at.distanceTo(ship)<14?at:ship);}return true;}
  if(m.t==='man'){for(const k in MANNED)if(MANNED[k]===m.id)delete MANNED[k];return true;}
 }
 return false;
}
function feelHitMsg(){const c=document.getElementById('cross');if(c){c.style.borderColor='#ff6a5a';setTimeout(()=>c.style.borderColor='#fff',160);}toast('Hit!');}
/* a friend's broadside: exact balls where the sender has them */
function partyPeerBalls(p,m){
 if(!(PARTY.pvp&&Array.isArray(m.b)))return false;
 for(const b of m.b.slice(0,6)){if(!Array.isArray(b)||b.length<6)continue;const nb=_origBall(new V(num(b[0]),num(b[1]),num(b[2])),new V(num(b[3]),num(b[4]),num(b[5])),'peer',0,false,'round');nb.from=p.id; /* for show: the shooter's game decides what it hit */
  _origMuzzle(nb.o.position.clone(),nb.v.clone().setY(0).normalize(),1);}
 sfx.cannon(clamp(40/Math.max(Math.hypot(p.x-state.x,p.z-state.z),1),.1,.9));
 return true;
}
/* every frame */
function updateParty(dt){
 if(!PARTY.on)return;
 if(PARTY.coop){
  updateAvatars(dt);sendAvatar(dt);
  if(PARTY.role==='host')hostSnapshot(dt);
  else{
   if(pc.mode==='helm'){if(CREW.hm===NET.id)CREW.grace=.9;else{CREW.grace=(CREW.grace===undefined?.9:CREW.grace)-dt;if(CREW.grace<0){leaveHelm();toast('Someone else has the wheel');}}}else CREW.grace=.9;
   CREW.inT-=dt;
   if(CREW.inT<=0){CREW.inT=.1;const hel=pc.mode==='helm',t=hel?(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0):0;
    if(hel||CREW.wasHelm)netSend({t:'in',helm:hel?1:0,turn:t,sail:state.sail});CREW.wasHelm=hel;}
  }
 }else if(PARTY.pvp)updatePvp(dt);
}
