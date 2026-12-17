'use strict';
/* ---------- party: create or join, wait on a quiet island, vote, sail ---------- */
const LOBBY_ISLE=ISLANDS[5];
Object.assign(LOBBY,{on:false,avs:new Map(),mobT:0,sendT:0,votes:{},mine:null,voteEnd:0,timer:0,retry:0,code:''});
let partyBack='title';
const LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ';
const newCode=()=>Array.from({length:5},()=>LETTERS[Math.floor(Math.random()*LETTERS.length)]).join('');

/* ----- the party card: two choices ----- */
function openParty(){
 if(SEA!==0){if(mode==='pause')save();toast('Heading to the Sunlit Reach for the party');reloadInto('party',0);return;}
 partyBack=mode;$('partyUrl').value=NET.url;$('partyName').value=NET.name;$('partyJoinRow').hidden=true;
 $('partyStatus').textContent=inParty()?'':NET.status==='Not in a party'?'':NET.status;
 setMode('party');
}
function partyReady(){
 return !!$('partyUrl').value.trim();
}
function partyGo(code,create){
 LOBBY.offline=false;
 if(!partyReady()){
  if(!create){$('partySetup').open=true;$('partyStatus').textContent='No party server is set up yet, so there is nowhere to look for that code.';return;}
  /* no server yet: still hand out a code and open the island, friends just cannot reach it */
  NET.name=($('partyName').value||'Captain').trim().slice(0,16);NET.id=0;NET.host=0;NET.room=code;LOBBY.code=code;LOBBY.offline=true;enterLobby(true);return;
 }
 LOBBY.code=code;LOBBY.create=create;
 netJoin($('partyUrl').value,$('partyName').value,code,create);
}
$('partyMake').onclick=()=>{LOBBY.retry=0;partyGo(newCode(),true);};
$('partyJoinOpen').onclick=()=>{$('partyJoinRow').hidden=false;$('partyCode').focus();};
$('partyJoin').onclick=()=>{const c=$('partyCode').value.toUpperCase().replace(/[^A-Z]/g,'');if(c.length!==5){$('partyStatus').textContent='A party code is five letters.';return;}partyGo(c,false);};
$('partyCode').oninput=e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,5);};
$('partyCode').onkeydown=e=>{if(e.key==='Enter')$('partyJoin').onclick();e.stopPropagation();};
$('partyDone').onclick=()=>setMode(partyBack);
document.querySelectorAll('[data-party]').forEach(b=>b.onclick=openParty);
function renderParty(){}   /* the old lobby list lived on the party card; the lobby panel does that now */

/* ----- the island ----- */
function lobbySpawn(){
 const is=LOBBY_ISLE,R=coast(is,Math.PI),slot=((NET.id||0)%3)-1,x=is.x-R+7,z=is.z+slot*2.4;
 toWorld('land',new V(x,landY(is,x,z),z));pc.face=Math.PI/2;pc.lift=0;pc.vel.set(0,0,0);cam.fyaw=Math.PI/2;cam.fpitch=.22;setWeapon(0);
}
function lobbyMob(){
 const is=LOBBY_ISLE,me_=pcWorld();let spot;
 for(let k=0;k<50;k++){spot=islandSpot(is,Math.random,.15,.62);if(spot.y>1.3&&Math.hypot(spot.x-me_.x,spot.z-me_.z)>16)break;}
 const p=makeSkeleton();p.g.position.set(spot.x,spot.y,spot.z);scene.add(p.g);
 skeletons.push({p,island:5,x:spot.x,y:spot.y,z:spot.z,hp:70,cool:1.5,dead:false,face:rand(0,6),wanderT:0,flash:0,dmg:5,rate:1.5,sight:13,lobby:true});
}
function enterLobby(first){
 if(LOBBY.on){setMode('play');renderLobby();return;}
 if(first&&partyBack==='pause')save();      /* the lobby is a sandbox: keep the run you were on */
 if(boarded){freeBoarded();swing=null;rope.visible=false;}
 LOBBY.on=true;LOBBY.votes={};LOBBY.mine=null;LOBBY.mobT=2;
 Object.assign(state,{coins:0,wave:0,sunk:0,chests:0,tier:0,fleet:{0:1},up:{},crew:{},ammo:'round',quest:null,loot:{got:{}},pistol:24,musket:12,won:false,sea:0,tut:-1,hp:100});
 setShip();state.hull=maxHull();
 const is=LOBBY_ISLE;state.x=is.x-coast(is,Math.PI)-26;state.z=is.z;state.heading=Math.PI/2;state.speed=0;state.sail=0;
 clearKraken();clearLevi();while(enemies.length)removeEnemy(enemies[0]);
 balls.forEach(b=>scene.remove(b.o));balls.length=0;waveActive=false;reload.q=reload.e=1;
 while(skeletons.length)scene.remove(skeletons.pop().p.g);
 holes.forEach(h=>h.parent.remove(h));holes.length=0;
 if(typeof DUCK!=='undefined')DUCK.where=null;
 env.day=.3;env.storm=0;
 lobbySpawn();for(let i=0;i<4;i++)lobbyMob();
 setMode('play');banner('Party lobby','Wait for your crew. Skeletons roam the island if you want a fight');
 renderLobby();
}
/* take the island away again (a voyage is starting, or you are leaving) */
function clearLobbyWorld(){
 for(const a of LOBBY.avs.values())scene.remove(a.p.g);LOBBY.avs.clear();
 for(let i=skeletons.length-1;i>=0;i--)if(skeletons[i].lobby){scene.remove(skeletons[i].p.g);skeletons.splice(i,1);}
 LOBBY.on=false;$('lobbyBar').hidden=true;
}
function leaveLobby(){
 const had=LOBBY.on;LOBBY.offline=false;NET.id=null;clearLobbyWorld();netLeave();netStatus('Not in a party');
 if(had){const s=loadSave();newGame(!!s);}
 $('continue').hidden=!loadSave();setMode('title');
}
function lobbyAvatar(id){
 let a=LOBBY.avs.get(id);if(a)return a;
 const peer=NET.peers.get(id),sh=['#2f6b8f','#6b8f2f','#8f2f6b','#c28f2f'][id%4];
 const p=person({shirt:sh,hat:'#1b1b1f',coat:sh,legs:'#2c3444',joints:true,beard:id%2===0,hair:'#3b2314'});
 const tag=nameTag(peer?peer.name:'Captain');tag.scale.set(1.9,.48,1);tag.position.set(0,2.75,0);p.g.add(tag);
 scene.add(p.g);a={p,x:0,y:0,z:0,f:0,tx:0,ty:0,tz:0,tf:0,seen:0};LOBBY.avs.set(id,a);return a;
}
function lobbyNet(m){
 if(m.t==='go'&&LOBBY.on){openVote(m.ms||15000);return true;}
 if(m.t==='votes'){LOBBY.votes=m.votes||{};renderVote();return true;}
 if(m.t==='lp'&&LOBBY.on){
  const a=lobbyAvatar(m.id);a.tx=num(m.x);a.ty=num(m.y);a.tz=num(m.z);a.tf=num(m.f);if(!a.seen){a.seen=1;a.x=a.tx;a.y=a.ty;a.z=a.tz;a.f=a.tf;}return true;}
 if((m.t==='joined'||m.t==='left'||m.t==='host')&&LOBBY.on){
  if(m.t==='left'){const a=LOBBY.avs.get(m.id);if(a){scene.remove(a.p.g);LOBBY.avs.delete(m.id);}}
  setTimeout(renderLobby,0);return false;}
 return false;
}
function updateLobby(dt){
 if(!LOBBY.on||mode!=='play')return;
 state.speed=0;state.sail=0;
 LOBBY.mobT-=dt;
 if(LOBBY.mobT<=0&&skeletons.filter(s=>s.lobby&&!s.dead).length<4){lobbyMob();LOBBY.mobT=8;}
 for(const a of LOBBY.avs.values()){
  const dx=a.tx-a.x,dz=a.tz-a.z,k=Math.min(1,dt*9);a.sp=Math.hypot(dx,dz)/Math.max(dt,.001);
  a.x+=dx*k;a.y+=(a.ty-a.y)*k;a.z+=dz*k;a.f+=angDiff(a.tf,a.f)*k;
  a.p.g.position.set(a.x,a.y,a.z);a.p.g.rotation.y=a.f;walkPose(a.p,Math.min(a.sp,6)>.6?Math.min(a.sp,6):0,dt);
 }
 LOBBY.sendT-=dt;
 if(LOBBY.sendT<=0&&inParty()){LOBBY.sendT=.1;const w=pcWorld();netSend({t:'lp',x:+w.x.toFixed(2),y:+w.y.toFixed(2),z:+w.z.toFixed(2),f:+pc.face.toFixed(2)});}
}
LOBBY.lesson=()=>['Party lobby',LOBBY.code?'Code '+LOBBY.code+'. Wait for your crew. Skeletons roam the island if you want a fight.':'Wait for your crew.'];
LOBBY.extra=()=>NET.host===NET.id?'Enter starts the vote':'The host starts the vote';

/* ----- the lobby panel ----- */
function lobbyCount(){return inParty()?NET.peers.size+1:1;}
function renderLobby(){
 const bar=$('lobbyBar');bar.hidden=!(LOBBY.on&&mode==='play');if(!LOBBY.on)return;
 const n=lobbyCount(),host=NET.host===NET.id,hostName=host?'you':(NET.peers.get(NET.host)||{}).name||'the host';
 $('lobbyCode').textContent=LOBBY.code||NET.room||'';
 const L=$('lobbyList');L.textContent='';
 const add=(name,me,h)=>{const d=document.createElement('div');if(me)d.className='me';d.textContent=name+(me?' (you)':'')+(h?' · host':'');L.append(d);};
 add(NET.name||'Captain',true,host);for(const p of NET.peers.values())add(p.name,false,NET.host===p.id);
 for(let i=n;i<3;i++){const d=document.createElement('div');d.className='empty';d.textContent='Waiting for a captain…';L.append(d);}
 $('lobbyStatus').textContent=LOBBY.offline?'No party server is connected, so friends cannot join this code yet.':n<2?'Share the code. You need at least one more captain.':n<3?n+' of 3 here. Start now, or wait for a third.':'The party is full. Ready when you are.';
 const st=$('lobbyStart');st.hidden=!host;st.disabled=n<2;st.textContent=n<2?'Waiting for a captain…':'Start';
 $('lobbyWait').hidden=host;$('lobbyWait').textContent=n<2?'':'Waiting for '+hostName+' to start.';
}
function lobbyStart(){if(LOBBY.on&&NET.host===NET.id&&lobbyCount()>=2&&inParty())netSend({t:'go'});}
$('lobbyStart').onclick=lobbyStart;
$('lobbyCopy').onclick=()=>{try{navigator.clipboard.writeText(LOBBY.code);toast('Code copied');}catch(e){toast('Code: '+LOBBY.code);}};
$('lobbyWard').onclick=()=>{unlock();openWardrobe();};
$('lobbyLeave').onclick=leaveLobby;

/* ----- the vote ----- */
function openVote(ms){
 LOBBY.votes={};LOBBY.mine=null;LOBBY.voteEnd=performance.now()+ms;
 setMode('vote');renderVote();clearInterval(LOBBY.timer);
 LOBBY.timer=setInterval(()=>{if(mode!=='vote'){clearInterval(LOBBY.timer);return;}renderVote();},250);
}
function renderVote(){
 if(mode!=='vote')return;
 const names={};names[NET.id]=NET.name||'You';for(const p of NET.peers.values())names[p.id]=p.name;
 document.querySelectorAll('.voteBtn').forEach(b=>{
  const v=b.dataset.vote,who=Object.keys(LOBBY.votes).filter(id=>LOBBY.votes[id]===v).map(id=>names[id]||'Captain');
  b.classList.toggle('mine',LOBBY.mine===v);b.querySelector('.voters').textContent=who.length?who.join(', '):'No votes yet';b.querySelector('i').textContent=who.length;
 });
 const left=Math.max(0,Math.ceil((LOBBY.voteEnd-performance.now())/1000)),total=lobbyCount(),cast=Object.keys(LOBBY.votes).length;
 $('voteTimer').textContent=(LOBBY.mine?'Vote cast. ':'')+cast+' of '+total+' voted · setting sail in '+left+'s. A tie is decided by chance.';
}
document.querySelectorAll('.voteBtn').forEach(b=>b.onclick=()=>{LOBBY.mine=b.dataset.vote;netSend({t:'vote',v:LOBBY.mine});LOBBY.votes[NET.id]=LOBBY.mine;renderVote();sfx.wood();});
document.addEventListener('keydown',e=>{if(e.code==='Enter'&&LOBBY.on&&mode==='play'&&!e.repeat)lobbyStart();});
