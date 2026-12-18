'use strict';
/* game: state, sailing, waves, crew, menus, camera and the main loop */
const START={x:DOCK.x0-5.7,z:DOCK.z};
const state={x:START.x,z:START.z,heading:0,speed:0,sail:0,hull:100,hp:100,coins:50,wave:0,sunk:0,chests:0,pistol:24,musket:12,
 up:{},crew:{},tier:0,fleet:{0:1},ammo:'round',tut:0,quest:null,loot:{got:{}},losses:0,won:false,sea:0,cleared:{},waves:{}};
/* the charted seas: each one tougher, and you bring your ship, gear and purse with you */
const SEAS=[
 {name:'The Sunlit Reach',final:20,off:0,mul:1,storm:0,boss:'The Leviathan',blurb:'Calm water and clear skies, until the Leviathan.'},
 {name:'The Ashen Deep',final:15,off:12,mul:1.4,storm:.2,boss:'The Ashen Drake',blurb:'A sea of volcanoes and lava. Ember fleets, new islands and two monsters of fire.'},
 {name:'The Black Tide',final:15,off:16,mul:1.8,storm:1,boss:'The Hollow Admiral',blurb:'A permanent storm and a fleet of the drowned. Something waits at the eye.'}];
const finalWave=()=>PARTY.coop?10:SEAS[state.sea||0].final;
/* how hard wave n is: tougher ships, heavier shot, quicker and truer gunners, climbing faster after wave 10 */
const hardness=n=>{n+=SEAS[state.sea||0].off+(HUNT.on?HUNT.off:0);const late=Math.max(0,n-10),mid=Math.max(0,n-7);return {hp:(1+.045*(n-1)+.026*late+.008*mid)*(PARTY.coop?1.5:1),dmg:1+.018*(n-1)+.015*late+.005*mid,reload:Math.max(.68,1-.014*(n-1)-.0015*mid),scatter:Math.max(5,15-.6*n)};};
const inFight=()=>waveActive||bossUp();
const PLANKS=8;let planks=PLANKS,restockDue=false;
const wind={a:.6};
let mode='title',time=0,toastT=0,warnT=0,bannerT=0,shake=0,hurtA=0,waveActive=false;
const keys={};
const cam={yaw:0,pitch:.38,dist:26,fyaw:0,fpitch:.25,drag:false,idle:9,x:0,y:0,moved:0,lastH:0};
const maxHull=()=>Math.round(TIERS[state.tier].hull*(state.up.plating?1.7:1));

/* ---------- save ---------- */
function save(){if(PARTY.on||TUTW.on||LOBBY.on)return;try{localStorage.setItem('bb-save',JSON.stringify({coins:state.coins,wave:state.wave,sunk:state.sunk,chests:state.chests,up:state.up,crew:state.crew,tier:state.tier,fleet:state.fleet,sea:state.sea,cleared:state.cleared,waves:state.waves,ammo:state.ammo,tut:state.tut,quest:state.quest,loot:state.loot,losses:state.losses,won:state.won,egg:state.egg}));}catch(e){}}
function loadSave(){try{const s=JSON.parse(localStorage.getItem('bb-save'));if(!s||typeof s.coins!=='number')return null;
 /* saves from before lessons existed belong to captains who know the ropes */
 if(s.tut===undefined)s.tut=-1;if(s.won&&!s.cleared)s.cleared={0:1};return s;}catch(e){return null;}}

/* islands stay picked clean, even across reloads, until they restock every fifth wave */
function applyLoot(){
 const got=state.loot.got,shut=c=>{c.open=1;c.o.userData.lid.rotation.x=-1.9;};
 for(const c of chests)if(got[c.id])shut(c);
 for(const c of coins)if(got[c.id]){c.taken=true;c.o.visible=false;}
 for(const d of digs)if(d.id&&got[d.id]){d.done=true;d.o.visible=false;}
 if(got.home)shut(homeChest);
}
function restockIslands(){placeTreasure();refreshHome();applyLoot();if(typeof cryptSpawn==='function')cryptSpawn();if(typeof fortSpawn==='function')fortSpawn();}
function toast(t){$('toast').textContent=t;$('toast').style.opacity=1;toastT=2.6;}
function banner(title,sub){$('banner').firstElementChild.textContent=title;$('banner').lastElementChild.textContent=sub;$('banner').style.opacity=1;bannerT=3.4;}
const LOSS=.7;/* share of your coins lost when you are knocked out or sunk */
function hurtPlayer(d){
 if(typeof CINE!=='undefined'&&CINE.on)return;
 if(pc.mode==='swing')return;
 state.hp-=d;pc.sinceHurt=0;hurtA=.8;sfx.hurt();shake=.5;
 if(state.hp<=0){const lost=(TUTW.on||LOBBY.on)?0:Math.floor(state.coins*LOSS);state.coins-=lost;state.hp=100;if(LOBBY.on){lobbySpawn();banner('Knocked out','Back on the beach');return;}toDeck(.9,-4.2);cam.fyaw=state.heading;pc.zoom=false;
  banner('You were knocked out','Your crew hauled you aboard. Lost '+lost+' coins');}
}

/* ---------- cannons ---------- */
const reload={q:1,e:1},recoil={q:0,e:0};
function muzzle(k,i=0){
 const side=k==='q'?1:-1,g=guns[k][i];player.updateMatrixWorld();
 const pos=player.localToWorld(g.position.clone().add(new V(side*1.4,0,0)));
 const h=state.heading,dir=new V(Math.cos(h)*side,0,-Math.sin(h)*side);
 /* aim help: if something is lined up off this side, set the barrel height to reach it */
 let elev=ELEV,best=95;
 const aim=(x,y,z,slack)=>{const dx=x-pos.x,dz=z-pos.z,d=dx*dir.x+dz*dir.z,off=Math.abs(dx*dir.z-dz*dir.x);
  if(d<6||d>=best||off>Math.max(slack,d*.14))return;best=d;elev=solveElev(d,y-pos.y,SPEED);};
 for(const e of enemies)if(alive(e)){const lead=Math.hypot(e.x-pos.x,e.z-pos.z)/SPEED;aim(e.x+Math.sin(e.heading)*e.speed*lead,2.4*e.t.scale,e.z+Math.cos(e.heading)*e.speed*lead,7*e.t.scale);}
 for(const b of barrels)if(!b.dead)aim(b.x,.4,b.z,3);
 if(bossUp()){const list=[];bossTargets(list);for(const t of list)aim(t.pos.x,t.pos.y,t.pos.z,6);}
 const sv=shipVel();
 return {pos,dir,vel:new V(dir.x*Math.cos(elev)*SPEED,Math.sin(elev)*SPEED,dir.z*Math.cos(elev)*SPEED).add(sv.multiplyScalar(.35))};
}
function fire(k){
 if(reload[k]<1)return;
 if(PARTY.on&&PARTY.role==='crew'){reload[k]=0;recoil[k]=1;netSend({t:'hf',k});sfx.cannon(.9);shake=.5;return;}
 reload[k]=0;recoil[k]=1;fireFx[k]=1;if(typeof duckStartle==='function')duckStartle();shake=.6;tut.fired=true;const fb=[];
 const ammo=state.ammo,dmg=(state.up.power?2:1)*(ammo==='chain'?.5:ammo==='fire'?.75:1);
 for(let i=0;i<gunCount();i++){if(MANNED[k+i])continue;const m=muzzle(k,i);addBall(m.pos,m.vel,'me',dmg,false,ammo);fb.push([+m.pos.x.toFixed(2),+m.pos.y.toFixed(2),+m.pos.z.toFixed(2),+m.vel.x.toFixed(2),+m.vel.y.toFixed(2),+m.vel.z.toFixed(2)]);muzzleFlash(m.pos,m.dir,1);ripple(m.pos.x+m.dir.x*3,m.pos.z+m.dir.z*3,4);}
 if(typeof netSend==='function'&&!PARTY.coop)netSend({t:'fire',side:k,n:gunCount(),b:fb});
 sfx.cannon(1);
}
const arcs={};
for(const k of ['q','e']){
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(41*3),3));
 const line=new THREE.Line(g,new THREE.LineDashedMaterial({color:'#fff6da',dashSize:1.2,gapSize:1.6,transparent:true,opacity:.6}));
 const ring=new THREE.Mesh(new THREE.RingGeometry(1.5,1.9,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#fff6da',transparent:true,opacity:.65,depthWrite:false}));
 line.frustumCulled=false;scene.add(line,ring);arcs[k]={line,ring};
}
function drawArc(k){
 if(typeof GUN!=='undefined'&&GUN.on){if(k!==GUN.k)arcs[k].line.visible=arcs[k].ring.visible=false;return;} /* the manned gun draws its own aim line */
 const a=arcs[k],show=mode==='play'&&pc.mode==='helm'&&reload[k]>=1;a.line.visible=a.ring.visible=show;if(!show)return;
 const m=muzzle(k),p=a.line.geometry.attributes.position,y=m.pos.y,vy=m.vel.y;
 const T=(vy+Math.sqrt(vy*vy+2*G*Math.max(y,0)))/G;
 for(let i=0;i<=40;i++){const t=T*i/40;p.setXYZ(i,m.pos.x+m.vel.x*t,y+vy*t-.5*G*t*t,m.pos.z+m.vel.z*t);}
 p.needsUpdate=true;a.line.computeLineDistances();
 const ex=m.pos.x+m.vel.x*T,ez=m.pos.z+m.vel.z*T;a.ring.position.set(ex,seaHeight(ex,ez,time)+.25,ez);
}

/* ---------- damage ---------- */
function damageEnemy(e,d){
 if(!alive(e))return;if(!e.tut)e.idle=false;
 const was=crippled(e);e.hp-=d;if(e.boarded)e.hp=Math.max(e.hp,.1);
 if(e.hp<=0)sinkEnemy(e,'Ship sunk!',e.reward||e.t.reward);else if(!was&&crippled(e))toast(e.name+' is crippled. Get close and press B to board for double loot');
}
function sinkEnemy(e,text,reward){
 e.hp=0;e.sink=.01;state.sunk++;if(typeof dayBounty==='function')dayBounty('sink');state.coins+=reward;sfx.coin();toast(text+'  +'+reward+' coins');sfx.cannon(.8);sinkSlow=1.1;questShip(e);
 for(let i=0;i<3;i++)explode(e.g.localToWorld(new V(rand(-1.5,1.5),2.5,rand(-4,4))),1.2);
 debris(new V(e.x,3,e.z),40,'#4a3020');
}
function killCrew(e,c){
 if(c.dead||!alive(e))return;c.dead=1;if(!e.tut)e.idle=false;sfx.hit(.3);debris(c.p.g.localToWorld(new V(0,1.2,0)),6,'#8a2a24');
 const n=crewLeft(e);
 if(n)toast('Crew down. '+n+' left aboard the '+e.name);
 else if(e.boarded)captureShip(e);
 else sinkEnemy(e,'Crew defeated, ship taken!',Math.round((e.reward||e.t.reward)*1.15));
}
function hitShip(b,p){
 if(typeof CINE!=='undefined'&&CINE.on)return;
 state.cause=b.cause||'broadside';const ashore=!aboard(),d=b.dmg*(state.up.plating?.8:1)*(ashore?.65:1);state.hull-=d;shake=1;sfx.hit(1);debris(p,20,'#8a5530');explode(p,.5);
 const l=player.worldToLocal(p.clone());addHole(player,holes,l.x,l.y,clamp(l.z,-5,4.5));
 if(aboard()&&pcWorld().distanceTo(p)<3.2)hurtPlayer(10);else hurtA=Math.max(hurtA,.3);
 if(ashore)shipAlarm();
 if(state.hull<=0){state.hull=0;gameOver();}
}
function updateShots(dt){
 updateGun(dt);
 for(const k of ['q','e']){
  reload[k]=Math.min(1,reload[k]+dt/((state.up.reload?1.6:2.4)*(state.ammo==='fire'?1.35:1)*TIERS[state.tier].rel));recoil[k]=Math.max(0,recoil[k]-dt*2.5);
  guns[k].forEach((g,i)=>g.position.x=(k==='q'?1:-1)*(halfW(GUN_Z[i])-.65/Math.sqrt(shipScale)-recoil[k]*.45));
 }
 if(mode==='play'&&pc.mode==='helm'){if(keys.KeyQ)fire('q');if(keys.KeyE)fire('e');}
 for(const e of enemies)e.g.updateMatrixWorld();
 player.updateMatrixWorld();
 for(let i=balls.length-1;i>=0;i--){
  const b=balls[i];let gone=false;if(b.kind==='chain')b.o.rotation.y+=dt*14;
  for(let s=0;s<4&&!gone;s++){
   const h=dt/4;b.v.y-=G*h;b.o.position.addScaledVector(b.v,h);b.life-=h;
   const p=b.o.position;
   if(b.owner==='me'){
    for(const e of enemies){if(gone||!alive(e))continue;
     const l=e.g.worldToLocal(p.clone());
     if((Math.abs(l.x)<2.8&&l.z>-6.2&&l.z<7&&l.y>-.5&&l.y<5.5)||(Math.abs(l.x)<3.2&&l.y>=5.5&&l.y<11&&(Math.abs(l.z-2.4)<1.2||Math.abs(l.z+2.3)<1.2))){
      gone=true;debris(p,24,'#4a3020');explode(p.clone(),.8);sfx.hit(.9);
      if(l.y<3)addHole(e.g,e.holes,l.x,l.y,clamp(l.z,-5,4.5));
      if(b.kind==='chain'){if(!(e.slowT>0))toast('Rigging torn! '+e.name+' is slowed');e.slowT=14;}
      if(b.kind==='fire'){if(!(e.burnT>0)){e.burnTick=0;toast(e.name+' is ablaze!');}e.burnT=10;}
      feelHit(p.clone(),String(Math.round(b.dmg*10)),e.hp<=b.dmg?'kill':'');damageEnemy(e,b.dmg);
     }
    }
    /* free-for-all: you hit what you see. The shot is checked against the other captain's ship as it is drawn on your screen */
    if(!gone&&PARTY.on&&PARTY.pvp&&!PVP.over)for(const q of NET.peers.values()){
     if(gone||!q.seen||q.dead||q.inv)continue;
     q.g.updateMatrixWorld();const l=q.g.worldToLocal(p.clone());
     if(Math.abs(l.x)<3.6&&l.z>-7&&l.z<7.8&&l.y>-1&&l.y<5.5){
      gone=true;debris(p,20,'#4a3020');explode(p.clone(),.8);sfx.hit(.9);feelHit(p.clone(),String(PVP_DMG),'');
      netSend({t:'hit',to:q.id,k:'d',x:+p.x.toFixed(1),y:+p.y.toFixed(1),z:+p.z.toFixed(1)});
     }
    }
    if(!gone&&(krakenBallHit(p,b.dmg)||leviBallHit(p,b.dmg)||boss2BallHit(p,b.dmg)))gone=true;
    for(const br of barrels)if(!gone&&!br.dead&&p.distanceTo(br.o.position)<2.3){br.dead=25;br.o.visible=false;if(br.tut)TUTW.smashed++;debris(p,18,'#8a552a');explode(p.clone(),.5);splash(br.x,0,br.z,.7);const pay=(state.loot.barrels=(state.loot.barrels||0)+1)<=10?4:0;state.coins+=pay;sfx.coin();toast(pay?'Barrel smashed  +4 coins':'Barrel smashed. Empty');gone=true;}
   }else if(b.owner==='peer'){/* a friend's shot: for show, unless this is a duel */
    /* in a duel the shooter's game decides hits; here the ball just stops at the hull instead of flying through it */
    if(PARTY.pvp&&player.visible){const l=player.worldToLocal(p.clone());if(Math.abs(l.x)<2.5&&l.z>-6.2&&l.z<6.8&&l.y>-.4&&l.y<3.6){gone=true;debris(p,8,'#8a5530');}}
   }else{
    const l=player.worldToLocal(p.clone());
    if(Math.abs(l.x)<2.5&&l.z>-6.2&&l.z<6.8&&l.y>-.4&&l.y<3.6){gone=true;hitShip(b,p.clone());}
   }
   if(!gone){const g=shoreGap(p.x,p.z);
    if(g.gap<0&&p.y<landY(g.is,p.x,p.z)){debris(p,12,'#d7bb7c');explode(p.clone(),.3);gone=true;}
    else if(p.y<seaHeight(p.x,p.z,time)){splash(p.x,seaHeight(p.x,p.z,time),p.z,1.15);sfx.splash(clamp(30/p.distanceTo(camera.position),.1,.8));gone=true;}
   }
   if(b.life<=0)gone=true;
  }
  b.trail-=dt;
  if(!gone&&b.trail<=0){b.trail=.03;if(b.kind==='fire')spark(b.o.position,new V(rand(-.5,.5),rand(0,1),rand(-.5,.5)),pick(['#ff8a28','#ffd060']),.35,1.4,.2,0,.9);else if(b.ghost)spark(b.o.position,new V(),'#40ffb0',.4,1.3,.1,0,.8);else emit(b.o.position,new V(),'#cfcac0',.35,.35,.9,0,.35);}
  if(gone){scene.remove(b.o);balls.splice(i,1);}
 }
}

/* ---------- waves ---------- */
const R='raider',U='gunship',W='manowar',D='ghost',CO='corsair',DR='dread';
const PLAN_ASHEN=[['eraider','eraider'],['egunship','eraider'],['ecorsair','egunship'],['egunship','egunship'],['emanowar','eraider'],['golem'],['ecorsair','ecorsair','egunship'],['emanowar','egunship'],['edread'],['emanowar','emanowar'],['edread','egunship'],['ecorsair','ecorsair','ecorsair'],['edread','emanowar'],['edread','edread'],['drake']];
const PLAN_TIDE=[['braider','braider'],['bgunship','braider'],['bcorsair','bgunship'],['bgunship','bgunship','braider'],['bmanowar','braider'],['reaper'],['bcorsair','bcorsair','bgunship'],['bmanowar','bgunship'],['bdread'],['bmanowar','bmanowar'],['bdread','bgunship'],['bcorsair','bcorsair','bcorsair'],['bdread','bmanowar'],['bdread','bdread'],['admiral']];
const WAVE_PLAN=[[R],[R,R],[R,R,R],[U],[U,R],
 [U,R],[D,R],[U,U],[U,U,R],['kraken'],
 [W,R],[W,U],[U,U,U],[W,U,U],[D,U,U],
 [W,U,R],[W,U,U],[W,W,R],[W,W,U],['leviathan']];
const composition=n=>PARTY.coop?PLAN_COOP[Math.min(n,COOP_FINAL)-1]:(state.sea===2?PLAN_TIDE:state.sea?PLAN_ASHEN:WAVE_PLAN)[Math.min(n,finalWave())-1];
function startWave(){
 if(PARTY.on&&PARTY.pvp)return toast('No waves in a free-for-all. Sink the other captains');
 if(PARTY.on&&PARTY.role==='crew'){netSend({t:'hf',k:'g'});return;}
 if(inFight())return;
 if(state.won)return toast('The sea is yours, captain. Start a new game to fight again');
 const n=state.wave+1,list=composition(n),base=rand(-1.2,1.2)+state.heading,k_=hardness(n);
 planks=PLANKS;
 if(list[0]==='kraken'){waveActive=true;sfx.bell();spawnKraken();return;}
 if(list[0]==='leviathan'){waveActive=true;sfx.bell();spawnLevi();return;}
 if(list[0]==='golem'||list[0]==='drake'){waveActive=true;sfx.bell();spawnBoss2(list[0]);return;}
 list.forEach((type,i)=>{
  let x=0,z=0;
  for(let k=0;k<60;k++){const a=base+(i-(list.length-1)/2)*.5+rand(-.3,.3)+(k>20?k*.4:0),d=rand(105,140);x=state.x+Math.sin(a)*d;z=state.z+Math.cos(a)*d;
   if(shoreGap(x,z).gap>26&&Math.hypot(x,z)<400)break;}
  const e=spawnEnemy(type,x,z,Math.atan2(state.x-x,state.z-z));
  e.hp=e.max=Math.round(e.max*k_.hp);
 });
 waveActive=true;sfx.bell();sfx.horn();
 const boss=list.includes('ghost')||list.includes('reaper')||list.includes('admiral');
 banner('Wave '+n+' of '+finalWave(),boss?(list.includes('admiral')?'The Hollow Admiral has come for you':list.includes('reaper')?'The Reaper’s Bride rides the storm':'The Drowned King rises with the storm'):list.includes('manowar')&&n===11?'Men-of-war have joined the hunt':list.length+(list.length>1?' enemy ships':' enemy ship')+' on the horizon');
}
function endWave(){
 if(HUNT.on){huntDone();return;}
 waveActive=false;state.wave++;
 if(!PARTY.on&&state.sea===2&&state.wave>=finalWave()){winGame();return;}if(typeof dayBounty==='function')dayBounty('wave');planks=PLANKS;const bonus=14+state.wave*4;state.hull=Math.min(maxHull(),state.hull+Math.round(maxHull()*.2));state.coins+=bonus;sfx.chest();
 const restock=state.wave%5===0;if(restock){state.loot={got:{}};restockDue=true;}
 const ck=state.sea+':'+state.wave,gem=PARTY.on||WARD.claimed[ck]?0:gemsFor(state.wave)+(state.wave===10?20:0)+state.sea*state.wave;if(gem){WARD.claimed[ck]=1;addGems(gem);}const nu=unlockedAt(state.wave);
 banner('Wave '+state.wave+' cleared','+'+bonus+' coins'+(gem?', +'+gem+' gems.':'.')+(nu.length?' New in port: '+nu.join(', '):restock?' Fresh treasure has washed up on the islands':' Spend them at Port Haven'));
 if(!PARTY.on&&pc.mode!=='land'&&pc.mode!=='swim')placeSkeletons();
 if(PARTY.coop&&state.wave>=COOP_FINAL)partyWin();
 save();
}
function updateEnemies(dt){
 for(let i=enemies.length-1;i>=0;i--){
  const e=enemies[i],t=e.t;
  if(!alive(e)){
   e.sink+=dt;
   floatShip(e.g,e.x,e.z,e.heading,6,2.4,Math.min(e.sink*.12,.7),-e.sink*e.sink*.17,time);e.g.rotation.x-=Math.min(e.sink*.06,.35);
   if(Math.random()<dt*14)splash(e.x+rand(-5,5),.3,e.z+rand(-5,5),.5);
   if(e.sink<3&&Math.random()<dt*6)explode(new V(e.x+rand(-3,3),2,e.z+rand(-3,3)),.7);
   if(e.sink>9)removeEnemy(e);
   continue;
  }
  if(e.captured){floatShip(e.g,e.x,e.z,e.heading,6,2.4,0,0,time);continue;}
  const dx=state.x-e.x,dz=state.z-e.z,d=Math.hypot(dx,dz),b=Math.atan2(dx,dz),weak=crippled(e);
  e.slowT-=dt;
  if(e.idle&&!e.tut&&d<110){e.idle=false;sfx.horn();toast(e.name+' has spotted you!');}
  let want=b;
  if(e.idle){const h=Math.atan2(e.home.x-e.x,e.home.z-e.z);want=Math.hypot(e.home.x-e.x,e.home.z-e.z)>22?h:h+Math.PI/2;}
  else if(d<52){const a=b+Math.PI/2,c=b-Math.PI/2;want=Math.abs(angDiff(a,e.heading))<Math.abs(angDiff(c,e.heading))?a:c;if(d<24)want=weak?e.heading:b+Math.PI*.7;}
  const ahead=shoreGap(e.x+Math.sin(e.heading)*24,e.z+Math.cos(e.heading)*24);
  if(ahead.gap<9)want=e.heading+1.4;
  /* with nobody at the wheel she holds her course and her speed until a hand takes it */
  const helmed=e.idle||e.boarded||!e.rolesSet||helmManned(e);
  if(helmed)e.heading+=clamp(angDiff(want,e.heading),-1,1)*(ahead.gap<9?.8:.42)*(e.slowT>0?.4:1)*(e.boarded?0:1)*dt;
  const pace=e.boarded?0:(e.idle?t.speed*.45:d<60?t.speed*.7:t.speed*1.15)*(e.slowT>0?.3:1)*(weak?.3:1);
  if(helmed||e.slowT>0)e.speed+=(pace-e.speed)*dt*(e.boarded?2:e.slowT>0?.9:.5);
  e.sails.forEach(s=>{s.scale.y+=((e.slowT>0?.62:1)-s.scale.y)*Math.min(1,dt*2);});
  e.x+=Math.sin(e.heading)*e.speed*dt;e.z+=Math.cos(e.heading)*e.speed*dt;
  const g=shoreGap(e.x,e.z);if(g.gap<7){e.x+=Math.cos(g.a)*(7-g.gap);e.z+=Math.sin(g.a)*(7-g.gap);}
  for(const o of enemies)if(o!==e&&alive(o)&&!e.boarded){const ox=e.x-o.x,oz=e.z-o.z,od=Math.hypot(ox,oz);if(od<22&&od>0){e.x+=ox/od*dt*4;e.z+=oz/od*dt*4;}}
  floatShip(e.g,e.x,e.z,e.heading,6,2.4,0,0,time);
  for(const c of e.crew){if(c.dead){c.dead=Math.min(1.6,c.dead+dt*5);c.p.g.rotation.z=Math.min(1.55,c.dead-1+dt*5);c.sword.visible=false;}else if(e.boarded)c.sword.visible=true;}
  if(!e.boarded)animateCrew(e,dt);
  /* broadside */
  e.cool-=dt;
  /* no captain at the wheel, no broadside: the guns fall quiet until someone takes command */
  const gm=[];if(!e.rolesSet||helmManned(e))for(let n=0;n<t.guns;n++)if(!e.rolesSet||gunManned(e,n))gm.push(n);
  if(e.cool<=0&&d<72&&!e.idle&&!e.boarded&&gm.length){
   const lx=Math.cos(e.heading),lz=-Math.sin(e.heading),lat=dx*lx+dz*lz,along=dx*Math.sin(e.heading)+dz*Math.cos(e.heading);
   if(Math.abs(along)<Math.abs(lat)*.6+7){
    const side=Math.sign(lat),sv=shipVel(),k_=hardness(state.wave+1),scatter=k_.scatter;
    for(const n of gm){
     const zz=t.guns===1?-.6:[-2.8,-.6,1.6][n];
     const pos=e.g.localToWorld(new V(side*(halfW(zz)+.8),1.3,zz)),lead=d/SPEED;
     const ax=state.x+sv.x*lead+rand(-scatter,scatter),az=state.z+sv.z*lead+rand(-scatter,scatter),ad=Math.hypot(ax-pos.x,az-pos.z),el=solveElev(ad,1.2-pos.y,SPEED);
     const dir=new V((ax-pos.x)/ad,0,(az-pos.z)/ad);
     addBall(pos,new V(dir.x*Math.cos(el)*SPEED,Math.sin(el)*SPEED,dir.z*Math.cos(el)*SPEED),'foe',(t.dmg||(t.ghost||e.type==='manowar'?6:5))*k_.dmg,t.ghost,t.ember?'fire':'round');
     muzzleFlash(pos,dir,.9);
    }
    sfx.cannon(clamp(30/d,.15,.8));
    e.cool=t.reload*k_.reload*(1+(1-crewLeft(e)/t.crew))*(weak?1.8:1)*rand(.85,1.2);e.cool0=e.cool;e.fireT=.7;
   }
  }
  /* burning from fire shot */
  if(e.burnT>0){e.burnT-=dt;e.burnTick+=dt;
   if(Math.random()<dt*22)spark(e.g.localToWorld(new V(rand(-1.5,1.5),rand(1.5,5),rand(-4,4))),new V(rand(-.5,.5),rand(1,4),rand(-.5,.5)),pick(['#ff8a28','#ffc040']),rand(.3,.8),1.8,.3,-1,.9);
   if(e.burnTick>2){e.burnTick=0;const d_=state.up.power?.8:.5;feelHit(e.g.localToWorld(new V(0,3,0)),String(Math.round(d_*10)),'burn');damageEnemy(e,d_);if(!alive(e))continue;}}
  /* smoke and fire as it takes damage */
  const hurt=1-e.hp/e.max;
  if(hurt>0&&Math.random()<dt*hurt*14){const p=e.g.localToWorld(new V(rand(-1,1),1.8,rand(-3,3)));
   emit(p,new V(rand(-.5,.5),rand(2,4),rand(-.5,.5)),'#3f3d3c',rand(1.5,2.8),1,4.5,-.3,.75);
   if(hurt>.45)spark(p,new V(rand(-.4,.4),rand(1,3),rand(-.4,.4)),t.ghost?'#40ffb0':'#ff8a28',rand(.3,.8),1.8,.3,-1,.9);}
 }
 if(waveActive&&!bossUp()&&!enemies.some(e=>alive(e)&&!e.quest))endWave();
}

/* ---------- your ship and crew ---------- */
let sailAmt=.1,bulgeAmt=.9,wakeT=0,gunnerT=0,musketT=3,patchT=0;
const nearestEnemy=()=>enemies.filter(e=>alive(e)&&!e.idle).sort((a,b)=>Math.hypot(a.x-state.x,a.z-state.z)-Math.hypot(b.x-state.x,b.z-state.z))[0];
function updateShip(dt){
 const windVec=[Math.sin(wind.a),Math.cos(wind.a)],fwd=[Math.sin(state.heading),Math.cos(state.heading)],left=[fwd[1],-fwd[0]];
 let turn=0,auto=false;
 if(pc.mode==='helm'&&mode==='play')turn=(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0);
 else if(REMOTE.helm)turn=REMOTE.turn;
 steerNow=turn;
 const anchored=pc.mode!=='helm'&&!REMOTE.helm&&!auto;
 if(REMOTE.helm&&pc.mode!=='helm')state.sail=REMOTE.sail;
 if(anchored)state.sail=0;
 const turnD=turn*TIERS[state.tier].trn*(.4+.6*Math.min(state.speed/6,1))*dt;
 state.heading+=turnD;
 const along=fwd[0]*windVec[0]+fwd[1]*windVec[1];
 const target=anchored?0:[0,7.5,13.5][state.sail]*(.72+.28*along)*(state.up.sails?1.18:1)*TIERS[state.tier].spd*(kraken.active?.55:1);
 state.speed+=(target-state.speed)*Math.min(1,dt*(anchored?1.6:.55));
 state.x+=fwd[0]*state.speed*dt;state.z+=fwd[1]*state.speed*dt;
 warnT-=dt;
 const g=shoreGap(state.x,state.z);
 const hullR=6*shipScale;
 if(g.gap<hullR){
  state.x+=Math.cos(g.a)*(hullR-g.gap);state.z+=Math.sin(g.a)*(hullR-g.gap);
  if(state.speed>5&&warnT<=0){state.cause='aground';state.hull=Math.max(10,state.hull-8);toast('Run aground! Steer clear');sfx.hit(.7);shake=1;warnT=1.5;}
  state.speed=Math.min(state.speed,2);
 }
 /* dock */
 const nx=clamp(state.x,DOCK.x0,DOCK.x1),nz=clamp(state.z,DOCK.z-DOCK.half,DOCK.z+DOCK.half),dd=Math.hypot(state.x-nx,state.z-nz);
 const dockR=1.2+2.2*shipScale;
 if(dd<dockR&&dd>0){state.x+=(state.x-nx)/dd*(dockR-dd);state.z+=(state.z-nz)/dd*(dockR-dd);state.speed=Math.min(state.speed,2.5);}
 for(const e of enemies){if(!alive(e)&&!e.captured)continue;const ex=state.x-e.x,ez=state.z-e.z,ed=Math.hypot(ex,ez),min=5*e.t.scale+5*shipScale;
  if(ed<min&&ed>0){state.x=e.x+ex/ed*min;state.z=e.z+ez/ed*min;state.speed=Math.min(state.speed,3);}}
 const far=TUTW.on||LOBBY.on,cx=far?ISLANDS[5].x:0,cz=far?ISLANDS[5].z:0,lim=far?300:420,R=Math.hypot(state.x-cx,state.z-cz);
 if(R>lim){state.x=cx+(state.x-cx)*lim/R;state.z=cz+(state.z-cz)*lim/R;if(warnT<=0){toast('Turn back, captain. Nothing but fog out here');warnT=2.5;}}
 const windLeft=left[0]*windVec[0]+left[1]*windVec[1];
 floatShip(player,state.x,state.z,state.heading,5*shipScale,2*shipScale,-windLeft*.035*state.sail-turn*.025*Math.min(state.speed/8,1),0,time);
 const side=windLeft>=0?1:-1;
 boom.rotation.y+=(-side*(.3+.35*Math.abs(windLeft))-boom.rotation.y)*Math.min(1,dt*2);
 sailAmt+=([.1,.58,1][state.sail]-sailAmt)*Math.min(1,dt*3);
 bulgeAmt+=(side*.95-bulgeAmt)*Math.min(1,dt*2);
 shapeSails(sailAmt,bulgeAmt+Math.sin(time*3.1)*.05);
 for(const r of [foreRig,mizzenRig]){const s=r.userData.sail;s.scale.y=.12+.88*sailAmt;s.position.y=(r===foreRig?9.6:8.4)*(.96-.2*sailAmt);s.scale.z=side;}
 rigMat.opacity+=((pc.mode==='helm'?.38:1)-rigMat.opacity)*Math.min(1,dt*5);
 wakeT-=dt;
 if(state.speed>1.5&&wakeT<=0){
  wakeT=.09;
  const S=shipScale;
  for(const s of [1,-1])addWake(state.x-fwd[0]*6*S+left[0]*s*1.3*S,state.z-fwd[1]*6*S+left[1]*s*1.3*S,left[0]*s*1.3,left[1]*s*1.3,S);
  addWake(state.x-fwd[0]*7*S,state.z-fwd[1]*7*S,0,0,1.3*S,2.5);
  for(const s of [1,-1])emit(new V(state.x+fwd[0]*5*S+left[0]*s*1.4*S,player.position.y+.2,state.z+fwd[1]*5*S+left[1]*s*1.4*S),
   new V(left[0]*s*rand(1,3),rand(.8,2.8)*state.speed/10,left[1]*s*rand(1,3)),'#eaf7fa',.85,.6,1.9,7,.7);
 }
}
function updateCrew(dt){
 for(const k in crewModels)crewModels[k].g.visible=!!state.crew[k]&&!inParty();
 animateAllies(dt);
 const k=crewModels.carpenter;
 if(state.crew.carpenter&&!inParty()&&state.hull<maxHull()){
  state.hull=Math.min(maxHull(),state.hull+.7*dt);
  patchT+=dt;if(patchT>5){patchT=0;const h=holes.pop();if(h)h.parent.remove(h);sfx.wood();}
 }
 if(state.crew.gunner&&!inParty()){
  let ready=null;
  for(const side of ['q','e']){
   if(reload[side]<1)continue;const s=side==='q'?1:-1,dx=Math.cos(state.heading)*s,dz=-Math.sin(state.heading)*s;
   const lined=(x,z)=>{const ex=x-state.x,ez=z-state.z,d=ex*dx+ez*dz,off=Math.abs(ex*dz-ez*dx);if(d>8&&d<75&&off<Math.max(5,d*.11))ready=side;};
   for(const e of enemies)if(alive(e)&&!e.boarded&&!e.idle)lined(e.x,e.z);
   if(bossUp()){const list=[];bossTargets(list);for(const t of list)lined(t.pos.x,t.pos.z);}
  }
  if(ready){gunnerT+=dt;if(gunnerT>.9){gunnerT=0;fire(ready);}}else gunnerT=0;
 }
 if(state.crew.musket&&!inParty()){
  musketT-=dt;
  if(musketT<=0&&bossUp()){const list=[];bossTargets(list);const m=crewModels.musket;player.updateMatrixWorld();
   const from=m.g.localToWorld(new V(0,1.6,.8)),t=list.length&&pick(list);
   if(t&&from.distanceTo(t.pos)<60){musketT=rand(4.5,6.5);muzzleFlash(from,t.pos.clone().sub(from).normalize(),.3);tracer(from,t.pos);sfx.gun(.5);if(Math.random()<.6)t.hit(70);}}
  const e=nearestEnemy();
  if(musketT<=0&&e&&Math.hypot(e.x-state.x,e.z-state.z)<70){
   musketT=rand(6,8);const m=crewModels.musket;e.g.updateMatrixWorld();player.updateMatrixWorld();
   const c=pick(e.crew.filter(c=>!c.dead)),from=m.g.localToWorld(new V(0,1.5,.8)),to=c.p.g.localToWorld(new V(0,1.2,0));
   m.g.rotation.y=Math.atan2(e.x-state.x,e.z-state.z)-state.heading;
   muzzleFlash(from,to.clone().sub(from).normalize(),.3);tracer(from,to);sfx.gun(.5);
   if(Math.random()<.45)killCrew(e,c);
  }
 }
}
/* click an enemy sailor from the wheel to fire your musket at him */
function helmShot(cx,cy){
 if(pc.cool>0||state.musket<=0)return;
 let best=null,bd=55;
 for(const e of enemies)if(alive(e)){e.g.updateMatrixWorld();if(Math.hypot(e.x-state.x,e.z-state.z)>120)continue;
  for(const c of e.crew)if(!c.dead){const w=c.p.g.localToWorld(new V(0,1.4,0)),p=w.clone().project(camera);if(p.z>1)continue;
   const d=Math.hypot((p.x+1)/2*innerWidth-cx,(1-p.y)/2*innerHeight-cy);if(d<bd){bd=d;best={e,c,w};}}}
 if(!best)return;
 state.musket--;pc.cool=2.6;const from=pcWorld().add(new V(0,1.6,0));
 muzzleFlash(from,best.w.clone().sub(from).normalize(),.3);tracer(from,best.w);sfx.gun(1);feelHit(best.w,'110','kill');killCrew(best.e,best.c);
}

/* ---------- screens ---------- */
const SCREENS=['title','pause','how','shop','over','chart','settings','jobs','hunt','win','wardrobe','charter','party','vote','feedback','duckname'];
let back='title';
function setMode(m){
 if(typeof CINE!=='undefined'&&CINE.on&&m!=='play'&&m!=='win')return; /* the ending cannot be interrupted */
 mode=m;SCREENS.forEach(s=>$(s).hidden=s!==m);$('hud').hidden=m==='title'||(m==='wardrobe'&&typeof wTailor!=='undefined'&&wTailor)||(m==='how'&&back==='title')||(m==='settings'&&setBack==='title')||(m==='wardrobe'&&wBack==='title')||(m==='party'&&partyBack==='title');
 $('wheel').hidden=true;wheelOn=false;for(const k in keys)keys[k]=false;cam.drag=false;focus.held={};
 if(m!=='play'){unlock();$('prompt').style.opacity=0;$('banner').style.opacity=0;bannerT=0;$('mark').hidden=true;$('warn').hidden=true;$('focusTint').style.opacity=0;}
 else if(document.activeElement)document.activeElement.blur();
 if(m==='over'||m==='win'){$('overNew').textContent=PARTY.on?'Back to the lobby':'Start over';$('winMenu').textContent=PARTY.on?'Back to the lobby':'Main menu';}
 if(typeof renderLobby==='function')renderLobby();
}
function newGame(keep){
 const s=keep&&loadSave();
 if(boarded){freeBoarded();swing=null;rope.visible=false;}
 toDeck(0,HELM_SPOT.z);
 Object.assign(state,{x:START.x,z:START.z,heading:0,speed:0,sail:0,hull:100,hp:100,coins:50,wave:0,sunk:0,chests:0,pistol:24,musket:12,up:{},crew:{},tier:0,fleet:{0:1},ammo:'round',tut:-1,quest:null,loot:{got:{}},losses:0,won:false,sea:0,cleared:{},waves:{},egg:{}},s||{});state.tut=-1;if(!state.egg)state.egg={};EGG.openT=0;
 if(!state.fleet)state.fleet={};if(state.tier<=2)for(let i=0;i<=state.tier;i++)state.fleet[i]=1;state.fleet[state.tier]=1;
 /* saves from the endless version meet the Leviathan next */
 if(!state.won&&state.wave>=finalWave())state.wave=finalWave()-1;
 delete state.crew.helm;
 planks=PLANKS;restockDue=false;if(typeof DUCK!=='undefined')DUCK.where=null;
 setShip();state.hull=maxHull();state.x=berth().x;
 clearKraken();clearLevi();bounty=null;HUNT.on=false;
 while(enemies.length)removeEnemy(enemies[0]);
 balls.forEach(b=>scene.remove(b.o));balls.length=0;waveActive=false;reload.q=reload.e=1;recallT=alarmT=0;Object.assign(focus,{meter:1,amt:0,on:false,lock:false});Object.assign(tut,{turn:0,fired:false,slow:0,shop:false});
 holes.forEach(h=>h.parent.remove(h));holes.length=0;
 barrels.forEach(b=>{b.dead=0;b.o.visible=true;});
 while(skeletons.length)scene.remove(skeletons.pop().p.g);
 placeTreasure();placeSkeletons();refreshHome();applyLoot();restoreQuest();
 shark.active=false;shark.g.visible=false;setWeapon(0);
 env.day=.08;env.storm=0;
 initSound();applyOpts();takeHelm();cam.pitch=.38;setMode('play');
 banner(s?'Welcome back, captain':'Port Haven',state.won?'The sea is yours':s?'Press G at the wheel for wave '+(state.wave+1)+' of '+finalWave():'Survive '+finalWave()+' waves. W to set sail, G to call the first');
}
function gameOver(){
 if(partyOver())return;
 state.losses++;
 overScreen(state.cause);
 sfx.horn();setMode('over');
}
function winGame(){
 state.won=true;state.cleared[state.sea]=1;state.wave=finalWave();waveActive=false;if(!WARD.claimed['boss'+state.sea]){WARD.claimed['boss'+state.sea]=1;addGems(100+state.sea*100);}save();
 if(state.sea===2&&typeof startEnding==='function'){startEnding();return;}
 $('winNew').hidden=true;$('winTitle').textContent='The sea is yours';
 $('winText').textContent=SEAS[state.sea].boss+' is dead and all '+finalWave()+' waves of '+SEAS[state.sea].name+' are beaten. '+state.sunk+(state.sunk===1?' foe':' foes')+' sunk, '+state.chests+' chests opened, '+(state.losses?state.losses+(state.losses===1?' ship':' ships')+' lost on the way.':'and you never lost your ship.');
 sfx.chest();sfx.horn();setMode('win');
}
function recover(){
 state.coins-=Math.floor(state.coins*LOSS);save();newGame(true);
}
const SHOP={
 crew:[['carpenter','Carpenter',450,'The ship fixer. Slowly repairs your hull and patches holes',4],
  ['gunner','Gunner',650,'Fires your cannons when an enemy lines up',8],
  ['musket','Musketeer',800,'Picks off enemy sailors',12]],
 ships:[[0,'Sloop','Your first ship. Handy and cheap to run',0],
  [3,'Swiftwind Cutter','Light and very fast, with a tight turn. Two cannons a side, a thin hull',3],
  [1,'Brigantine','Two cannons a side, a second mast, a tougher hull and two more hands',5],
  [2,'Galleon','Three cannons a side, three masts, a great hull and four more hands',12],
  [4,"Man-o'-War",'A ship of the line. Four cannons a side, a huge hull, slow to turn',17]],
 up:[['sails','Silk sails',650,'Sail about a fifth faster',3],
  ['chain','Chain shot',450,'Tears rigging and slows a ship. Press X to load',4],
  ['reload','Quick reload',900,'Cannons reload a third faster',5],
  ['power','Heavy cannons',1200,'Each cannonball does double damage',6],
  ['plating','Iron plating',1200,'A much tougher hull',7],
  ['twin','Extra cannon each side',1800,'One more ball in every broadside',9],
  ['fireshot','Fire shot',800,'Sets ships ablaze. Press X to load',10]]};
const unlocked=n=>state.sea>0||state.cleared[0]||state.wave>=n;
function unlockedAt(n){const r=[];for(const [,name,,,w] of SHOP.crew)if(w===n)r.push(name+' (tavern)');for(const [,name,,w] of SHOP.ships)if(w===n)r.push(name+' (shipwright)');for(const [,name,,,w] of SHOP.up)if(w===n)r.push(name+' (shipwright)');return r;}
let shopKind='tavern',shopTab='all';
function openShop(kind){shopKind=kind;tut.shop=true;renderShop();setMode('shop');sfx.wood();}
function shopRow(host,name,desc,price,off,buy,nw){
 if(shopTab==='new'&&!nw)return;
 const b=document.createElement('button');b.className='item';b.disabled=off;if(nw)b.classList.add('fresh');
 const t=document.createElement('span'),n=document.createElement('b'),d=document.createElement('small'),c=document.createElement('em');
 n.textContent=name;d.textContent=desc;c.textContent=nw?'New · '+price:price;t.append(n,d);b.append(t,c);
 b.onclick=()=>{buy();sfx.coin();save();renderShop();};host.append(b);
}
function renderShop(){
 const tavern_=shopKind==='tavern',L=$('shopCrew'),R=$('shopUp');L.textContent=R.textContent='';
 $('shopCoins').textContent=state.coins;
 {const T=$('shopTabs');T.textContent='';for(const [k,n] of [['all','Everything'],['new','New']]){const b=document.createElement('button');b.textContent=n;b.className=shopTab===k?'main':'';b.onclick=()=>{shopTab=k;renderShop();};T.append(b);}}
 $('shopTitle').textContent=tavern_?'The Salty Gull':'Shipwright';
 $('shopH1').textContent=tavern_?'Hire crew':'Ships and repairs';
 $('shopH2').textContent=tavern_?'':'Fittings';$('shopColB').hidden=tavern_;
 $('shopLeave').textContent=tavern_?'Leave the bar':'Leave the workshop';
 const pay=c=>state.coins>=c;
 if(tavern_){
  for(const [id,name,cost,desc,need] of SHOP.crew){const own=state.crew[id],lock=!unlocked(need);
   shopRow(L,name,lock?'Unlocks after you clear wave '+need+'. '+desc:desc,own?'Hired':lock?'Wave '+need:cost+' coins',own||lock||!pay(cost),()=>{state.coins-=cost;state.crew[id]=true;},isNewItem('c'+id,need)&&!own);}
  if(state.cleared[0]||state.sea){const b=document.createElement('button');b.className='item';b.innerHTML='<span><b>Charter map</b><small>Chart a course to another sea</small></span><em>Open</em>';b.onclick=openCharter;L.append(b);}
  return;
 }
 for(const [tier,name,desc,need] of SHOP.ships){const own=!!state.fleet[tier],cur=state.tier===tier,lock=!own&&!unlocked(need),cost=TIERS[tier].price;
  shopRow(L,name,lock?'Unlocks after you clear wave '+need+'. '+desc:desc,cur?'Sailing':own?'Sail her':lock?'Wave '+need:cost+' coins',cur||lock||(!own&&!pay(cost)),()=>{
   const was=maxHull(),frac=state.hull/was;if(!own){state.coins-=cost;state.fleet[tier]=1;}state.tier=tier;setShip();state.hull=own?Math.max(1,Math.round(maxHull()*frac)):maxHull();if(!own){holes.forEach(h=>h.parent.remove(h));holes.length=0;}state.x=berth().x;state.z=DOCK.z;toast(own?'You take the helm of the '+name:'The '+name+' is yours. She is waiting at the dock');save();},isNewItem('s'+tier,need)&&!own);}
 const sound_=state.hull>=maxHull()&&!holes.length,fix=50+6*state.wave;
 shopRow(L,'Repair the hull','Restore your hull to full',sound_?'No damage':fix+' coins',sound_||!pay(fix),()=>{state.coins-=fix;state.hull=maxHull();holes.forEach(h=>h.parent.remove(h));holes.length=0;});
 for(const [id,name,cost,desc,need] of SHOP.up){const own=state.up[id],lock=!unlocked(need);
  shopRow(R,name,lock?'Unlocks after you clear wave '+need+'. '+desc:desc,own?'Fitted':lock?'Wave '+need:cost+' coins',own||lock||!pay(cost),()=>{state.coins-=cost;state.up[id]=true;if(id==='plating')state.hull=maxHull();if(id==='twin')setShip();if(id==='chain')state.ammo='chain';if(id==='fireshot')state.ammo='fire';},isNewItem('u'+id,need)&&!own);}
}

/* ---------- input ---------- */
const view=$('view');
let ignoreUnlock=false,locked=false,wheelOn=false,wheelX=0,wheelY=0,wheelPick=0;
function unlock(){if(document.pointerLockElement){ignoreUnlock=true;document.exitPointerLock();}}
document.addEventListener('pointerlockchange',()=>{
 locked=document.pointerLockElement===view;
 if(!locked){if(!ignoreUnlock&&mode==='play')setMode('pause');ignoreUnlock=false;}
});
function lockMouse(){try{const r=view.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}}
function showWheel(on){
 wheelOn=on;$('wheel').hidden=!on;
 if(on){wheelX=wheelY=0;wheelPick=pc.weapon;markWheel();}else{setWeapon(wheelPick);toast(WEAPONS[pc.weapon].name+'. '+WEAPONS[pc.weapon].hint);}
}
function markWheel(){[...$('wheel').querySelectorAll('button')].forEach((b,i)=>b.classList.toggle('on',i===wheelPick));$('wheelName').textContent=WEAPONS[wheelPick].name;}
function aimWheel(x,y){if(Math.hypot(x,y)<30)return;wheelPick=(Math.round(Math.atan2(x,-y)/(Math.PI/3))+6)%6;markWheel();}
[...$('wheel').querySelectorAll('button')].forEach((b,i)=>{b.onclick=()=>{wheelPick=i;markWheel();showWheel(false);};});
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey)return;
 if(e.code.startsWith('Arrow')||e.code==='Space'&&mode==='play'||e.code==='Tab'&&mode==='play')e.preventDefault();
 if(e.code==='Escape'||e.code==='KeyP'){
  if(mode==='play')setMode('pause');else if(mode==='pause'||mode==='shop'||mode==='chart'||mode==='jobs'||mode==='hunt'||mode==='win')setMode('play');else if(mode==='wardrobe'){if(typeof wTailor!=='undefined'&&wTailor)leaveTailor();setMode(wBack);}else if(mode==='feedback')$('fbBack').onclick();else if(mode==='charter')setMode(charterBack);else if(mode==='party')setMode(partyBack);else if(mode==='how')setMode(back);else if(mode==='settings')setMode(setBack);return;}
 if(e.code==='KeyM'&&!e.repeat){if(mode==='play'){drawChart();setMode('chart');}else if(mode==='chart')setMode('play');return;}
 if((mode==='shop'||mode==='jobs')&&e.code==='KeyF'){setMode('play');return;}
 if(mode!=='play')return;
 keys[e.code]=true;
 if(e.repeat)return;
 if(e.code==='Tab'||e.code==='KeyR'){showWheel(true);return;}
 const n=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6'].indexOf(e.code);
 if(n>=0){setWeapon(n);toast(WEAPONS[n].name+'. '+WEAPONS[n].hint);return;}
 if(e.code==='KeyC'){focus.held.key=true;return;}
 if(e.code==='KeyF'){const i=interaction();if(i)i.act();return;}
 if(e.code==='KeyB'){if(PARTY.on)return toast('There is no boarding in a party');const t=boardTarget();if(t)startBoard(t);else toast(enemies.some(crippled)?'Get closer to the crippled ship':'Cripple a ship first, then board her');return;}
 if(e.code==='KeyX'){cycleAmmo();return;}
 if(e.code==='KeyV'){if(pc.mode!=='helm'&&(pc.weapon===2||pc.weapon===5))pc.zoom=!pc.zoom;return;}
 if(pc.mode==='helm'){
  if(e.code==='KeyW'||e.code==='ArrowUp')state.sail=Math.min(2,state.sail+1);
  if(e.code==='KeyS'||e.code==='ArrowDown')state.sail=Math.max(0,state.sail-1);
  if(e.code==='KeyG')startWave();
  if(e.code==='Space'){leaveHelm();}
 }else if(e.code==='Space'&&!PARTY.on&&(pc.mode==='deck'||pc.mode==='land')){const [x,z]=moveInput();jump(x,z);}
 else if(e.code==='KeyG')toast('Take the wheel to raise the black flag');
});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyC')focus.held.key=false;if((e.code==='Tab'||e.code==='KeyR')&&wheelOn)showWheel(false);});
addEventListener('blur',()=>{if(mode==='play')setMode('pause');});
view.addEventListener('contextmenu',e=>e.preventDefault());
view.addEventListener('pointerdown',e=>{
 if(mode!=='play')return;
 if(e.button===1){e.preventDefault();focus.held.mouse=true;return;}
 if(e.button===2){if(pc.mode!=='helm'&&(pc.weapon===2||pc.weapon===5))pc.zoom=true;return;}
 cam.drag=true;cam.x=e.clientX;cam.y=e.clientY;cam.moved=0;
 if(pc.mode!=='helm'&&!locked)lockMouse();
});
addEventListener('pointermove',e=>{
 if(mode!=='play')return;
 /* some browsers report a huge jump just after the mouse is captured */
 const dx=clamp(locked?e.movementX:e.clientX-cam.x,-160,160),dy=clamp(locked?e.movementY:e.clientY-cam.y,-160,160);cam.x=e.clientX;cam.y=e.clientY;
 if(wheelOn){if(locked){wheelX=clamp(wheelX+dx,-90,90);wheelY=clamp(wheelY+dy,-90,90);aimWheel(wheelX,wheelY);}else aimWheel(e.clientX-innerWidth/2,e.clientY-innerHeight/2);return;}
 if(!cam.drag&&!locked)return;
 cam.moved+=Math.abs(dx)+Math.abs(dy);
 const m=opts.sens*(focus.on?.6:1);
 if(pc.mode==='helm'){if(!cam.drag)return;cam.yaw-=dx*.006*m;cam.pitch=clamp(cam.pitch+dy*.004*m,.1,1.15);cam.idle=0;}
 else if(GUN.on){gunLook(dx,dy,m);}
 else{const s=(pc.zoom?.0007:.0032)*m;cam.fyaw-=dx*s;cam.fpitch=clamp(cam.fpitch+dy*s*.8,-.6,1.15);}
});
addEventListener('pointerup',e=>{
 if(e.button===1){focus.held.mouse=false;return;}
 if(e.button===2){if(pc.weapon===2)pc.zoom=false;else if(pc.weapon===5)pc.zoom=false;return;}
 if(!cam.drag)return;cam.drag=false;
 if(mode!=='play'||(cam.moved>7&&!GUN.on)||wheelOn)return;
 if(pc.mode==='helm')helmShot(e.clientX,e.clientY);else attack();
});
view.addEventListener('wheel',e=>{e.preventDefault();cam.dist=clamp(cam.dist+e.deltaY*.03,16,55);},{passive:false});

/* ---------- quality and settings ---------- */
let quality='high';try{if(localStorage.getItem('bb-quality')==='low')quality='low';}catch(e){}
let renderScale=1,fastT=0;
function resize(){
 renderer.setPixelRatio((quality==='high'?Math.min(devicePixelRatio,DT.pr):1)*renderScale);
 renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 if(quality==='high'){const s=renderer.getDrawingBufferSize(new THREE.Vector2());post.resize(s.x,s.y);}
}
function applyQuality(){
 renderer.shadowMap.enabled=quality==='high';sun.castShadow=quality==='high';
 scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});
 water.geometry.dispose();water.geometry=makeGrid(quality==='high'?DT.water:130,1400);
 resize();label();
}
function label(){
 document.querySelectorAll('[data-set=quality]').forEach(b=>b.textContent='Glow and colour effects: '+(quality==='high'?'on':'off (faster)'));
}
document.querySelectorAll('[data-set=detail]').forEach(b=>{b.textContent='Detail: '+DETAIL+' of 6 (tap to change)';b.onclick=()=>{try{localStorage.setItem('gt-detail',DETAIL%6+1);}catch(e){}try{save();}catch(e){}b.textContent='Reloading...';setTimeout(()=>location.reload(),150);};});
/* ready-made saves for playtesting: they replace the current save, so the first tap only asks */
const PRESETS={
 ashen:{coins:6000,wave:0,sunk:60,chests:14,up:{sails:1,chain:1,reload:1,power:1,plating:1,twin:1,fireshot:1},crew:{carpenter:1,gunner:1,musket:1},tier:2,fleet:{0:1,1:1,2:1},sea:1,cleared:{0:1},waves:{0:20},ammo:'round',tut:-1,quest:null,loot:{got:{}},losses:0,won:false,egg:{},gems:400},
 tide:{coins:9000,wave:0,sunk:120,chests:30,up:{sails:1,chain:1,reload:1,power:1,plating:1,twin:1,fireshot:1},crew:{carpenter:1,gunner:1,musket:1},tier:4,fleet:{0:1,1:1,2:1,3:1,4:1},sea:2,cleared:{0:1,1:1},waves:{0:20,1:15},ammo:'round',tut:-1,quest:null,loot:{got:{}},losses:0,won:false,egg:{},gems:600},
 mid:{coins:2500,wave:9,sunk:30,chests:7,up:{sails:1,chain:1,reload:1},crew:{carpenter:1,gunner:1},tier:1,fleet:{0:1,1:1},sea:0,cleared:{},waves:{},ammo:'round',tut:-1,quest:null,loot:{got:{}},losses:0,won:false,egg:{},gems:150}};
/* the test saves are for the developer: add ?dev to the address, or click the Settings heading five times */
{let n=0,dev=/[?&]dev\b/.test(location.search);try{dev=dev||localStorage.getItem('gt-dev')==='1';}catch(e){}$('devSaves').hidden=!dev;
 $('setHead').onclick=()=>{if(++n>=5){$('devSaves').hidden=false;try{localStorage.setItem('gt-dev','1');}catch(e){}}};}
document.querySelectorAll('[data-set=preset]').forEach(b=>{b.onclick=()=>{
 const cur=loadSave();if(cur&&cur.coins>60&&!b.dataset.sure){b.dataset.sure=1;b.textContent='Replace your save? Tap again';return;}
 const p=JSON.parse(JSON.stringify(PRESETS[b.dataset.p]));try{WARD.gems=Math.max(WARD.gems||0,p.gems);delete p.gems;saveWard();localStorage.setItem('bb-save',JSON.stringify(p));}catch(e){}
 b.textContent='Loaded. Reloading...';setTimeout(()=>location.reload(),200);};});
document.querySelectorAll('[data-set=quality]').forEach(b=>b.onclick=()=>{
 quality=quality==='high'?'low':'high';try{localStorage.setItem('bb-quality',quality);}catch(e){}applyQuality();
});
addEventListener('resize',resize);
/* each sea has its own islands, so changing sea (or going to the party world, which is always the Sunlit Reach) reloads the page into it */
function reloadInto(act,sea){try{sessionStorage.setItem('gt-boot',act);if(sea!==undefined)sessionStorage.setItem('gt-sea',String(sea));}catch(e){}location.reload();}
$('new').onclick=()=>{
 if(mode==='title'&&loadSave()&&!$('new').dataset.sure){$('new').dataset.sure=1;$('new').textContent='Erase your save? Click again';setTimeout(()=>{delete $('new').dataset.sure;$('new').textContent='New game';},4000);return;}
 delete $('new').dataset.sure;$('new').textContent='New game';
 try{localStorage.removeItem('bb-save');}catch(e){}
 if(SEA!==0){reloadInto('new',0);return;}
 freshDuck();newGame(false);startTutorial('new');};
$('continue').onclick=()=>{const s=loadSave();if(s&&(s.sea||0)!==SEA){reloadInto('continue');return;}newGame(true);};
$('resume').onclick=()=>setMode('play');
$('quit').onclick=()=>{if(LOBBY.on){leaveLobby();return;}if(PARTY.on){partyEnd();netLeave();netStatus('Not in a party');}$('continue').hidden=!loadSave();setMode('title');};
document.querySelectorAll('[data-how]').forEach(b=>b.onclick=()=>{back=mode;setMode('how');});
$('howBack').onclick=()=>setMode(back);
$('shopLeave').onclick=()=>{const ids=[];for(const [id,,,,w] of SHOP.crew)if(unlocked(w))ids.push('c'+id);for(const [t,,,w] of SHOP.ships)if(unlocked(w))ids.push('s'+t);for(const [id,,,,w] of SHOP.up)if(unlocked(w))ids.push('u'+id);markSeen(ids);shopTab='all';setMode('play');};
$('chartClose').onclick=()=>setMode('play');
$('winStay').onclick=()=>setMode('play');
$('winMenu').onclick=()=>{if(PARTY.on){netSend({t:'end'});return;}$('quit').onclick();};
$('recover').onclick=recover;
$('overNew').onclick=()=>{if(PARTY.on){netSend({t:'end'});toast('Back to the lobby');return;}$('new').onclick();};

/* ---------- camera ---------- */
let fov=55;
function updateCamera(dt){
 cam.idle+=dt;
 const dh=angDiff(state.heading,cam.lastH);cam.lastH=state.heading;
 if(pc.mode==='board'){if(cam.lastE!==undefined)cam.fyaw+=angDiff(pc.e.heading,cam.lastE);cam.lastE=pc.e.heading;}else cam.lastE=undefined;
 let wantFov=55+(pc.mode==='helm'?state.speed*.45:0);
 const squeeze=1-.3*focus.amt;
 camera.clearViewOffset();
 if((mode==='title'||(mode==='how'&&back==='title')||(mode==='wardrobe'&&wBack==='title')||(mode==='feedback'&&fbBack==='title')||(mode==='party'&&partyBack==='title'))&&!(mode==='wardrobe'&&wTailor)){
  const a=time*.06+3.6;
  camera.position.set(state.x+Math.sin(a)*28*shipScale,9.5*shipScale,state.z+Math.cos(a)*28*shipScale);camera.lookAt(state.x,4.2*shipScale,state.z);
  if(innerWidth>800)camera.setViewOffset(innerWidth,innerHeight,-innerWidth*.14,0,innerWidth,innerHeight);
 }else if(mode==='wardrobe'&&typeof wTailor!=='undefined'&&wTailor){
  tailorCamera(dt);
 }else if(GUN.on){
  gunCamera(dt);wantFov=56;
 }else if(pc.mode==='helm'){
  if(!cam.drag&&cam.idle>3.5){cam.yaw=Math.atan2(Math.sin(cam.yaw),Math.cos(cam.yaw))*Math.pow(.25,dt);cam.pitch+=(.38-cam.pitch)*dt;}
  const a=state.heading+cam.yaw,dist=cam.dist*(.55+.45*shipScale),flat=Math.cos(cam.pitch)*dist;
  const want=new V(state.x-Math.sin(a)*flat,3+Math.sin(cam.pitch)*dist,state.z-Math.cos(a)*flat);
  camera.position.lerp(want,1-Math.pow(.002,dt));
  camera.lookAt(state.x+Math.sin(a)*7,3.2*shipScale,state.z+Math.cos(a)*7);
 }else{
  if(pc.mode==='deck')cam.fyaw+=dh;
  const room=pc.mode==='land'&&insideOf(pc.pos.x,pc.pos.z);
  const p=pcWorld(),f=new V(Math.sin(cam.fyaw)*Math.cos(cam.fpitch),-Math.sin(cam.fpitch),Math.cos(cam.fyaw)*Math.cos(cam.fpitch));
  const right=new V(-Math.cos(cam.fyaw),0,Math.sin(cam.fyaw));
  const head=p.clone().add(new V(0,2.15,0));
  if(pc.zoom){camera.position.copy(head).addScaledVector(f,.7);wantFov=pc.weapon===5?11:18;}
  else{
   const dist=pc.mode==='swim'?8:pc.mode==='deck'?7.2:pc.mode==='board'?8:room?5:6.8;
   const want=head.clone().addScaledVector(f,-dist).addScaledVector(right,room?.45:.8).add(new V(0,.4,0));
   if(room){
    /* indoors the roof comes off and the camera stays within the walls */
    const x=clamp(want.x,room.x-room.w/2+.55,room.x+room.w/2-.55),z=clamp(want.z,room.z-room.d/2+.55,room.z+room.d/2-.55);
    const lost=Math.hypot(want.x-x,want.z-z);want.x=x;want.z=z;want.y+=.9+lost*.6;
   }else if(pc.mode==='land'||pc.mode==='swim'||pc.mode==='air'){
    /* pull the camera in when a hillside or wall is in the way */
    let ok=1;for(let i=1;i<=14;i++){const q=head.clone().lerp(want,i/14),g=shoreGap(q.x,q.z);
     if((g.gap<0&&q.y<landY(g.is,q.x,q.z)+.45)||colliders.some(c=>Math.hypot(c.x-q.x,c.z-q.z)<c.r*.8&&q.y<landY(g.is,c.x,c.z)+5)||sightBlocked(q)){ok=(i-1)/14;break;}}
    if(ok<1)want.lerp(head,1-Math.max(ok,.28)).y+=(1-ok)*1.6;}
   const g=shoreGap(want.x,want.z);
   want.y=Math.max(want.y,seaHeight(want.x,want.z,time)+.7,g.gap<0?landY(g.is,want.x,want.z)+.6:-9);
   if(camera.position.distanceTo(want)>15||pc.mode==='swing')camera.position.copy(want);else camera.position.lerp(want,1-Math.pow(.00002,dt));
  }
  /* keep the pirate in frame even when the camera had to move */
  if(pc.zoom)camera.lookAt(camera.position.clone().add(f));
  else camera.lookAt(head.clone().addScaledVector(right,room?.45:.8).add(new V(0,.4,0)).addScaledVector(f,room?4:8));
 }
 fov+=(wantFov*squeeze-fov)*Math.min(1,dt*9);camera.fov=fov;camera.updateProjectionMatrix();
 if(shake>0){shake=Math.max(0,shake-dt*2.5);const k=pc.mode==='helm'?.14:.05;camera.position.x+=rand(-1,1)*shake*k;camera.position.y+=rand(-1,1)*shake*k;}
 sky.position.copy(camera.position);
 water.position.set(Math.round(camera.position.x/2)*2,0,Math.round(camera.position.z/2)*2);
 const lit=aboard()?player.position:pc.mode==='board'?pc.e.g.position:pc.pos;
 sun.target.position.set(lit.x,0,lit.z);sun.position.copy(sunDir).multiplyScalar(70).add(sun.target.position);
}

/* ---------- effects update ---------- */
function updateWorld(dt){
 swayU.value=time;
 for(const b of barrels){
  if(b.dead>0){b.dead-=dt;if(b.dead<=0){b.dead=0;b.o.visible=true;}continue;}
  b.o.position.set(b.x,seaHeight(b.x,b.z,time)+.25,b.z);b.o.rotation.set(Math.sin(time*1.3+b.x)*.25,0,Math.cos(time*1.1+b.z)*.25);
 }
 for(const pool of [smoke,fire_])for(const p of pool.list){if(p.life<=0)continue;p.life-=dt;if(p.life<=0){p.o.visible=false;continue;}
  p.v.y-=p.g*dt;p.v.multiplyScalar(Math.max(0,1-dt*p.drag));p.o.position.addScaledVector(p.v,dt);
  const k=1-p.life/p.max;p.o.scale.setScalar(lerp(p.s0,p.s1,k));p.o.material.opacity=p.a*(1-k);}
 for(const w of wakes.list){if(w.life<=0)continue;w.life-=dt;if(w.life<=0){w.o.visible=false;continue;}
  w.x+=w.vx*dt;w.z+=w.vz*dt;w.o.position.set(w.x,seaHeight(w.x,w.z,time)+.12,w.z);
  w.o.scale.setScalar((.8+(w.max-w.life)*.6)*w.k);w.o.material.opacity=.34*w.life/w.max;}
 for(const r of ripples.list){if(r.life<=0)continue;r.life-=dt;if(r.life<=0){r.o.visible=false;continue;}
  r.o.position.set(r.x,seaHeight(r.x,r.z,time)+.16,r.z);const k=1-r.life/r.max;r.o.scale.setScalar(.4+r.size*k);r.o.material.opacity=.55*(1-k);}
 for(const c of chips){if(c.life<=0)continue;c.life-=dt;if(c.life<=0){c.o.visible=false;continue;}
  c.v.y-=14*dt;c.o.position.addScaledVector(c.v,dt);c.o.rotation.x+=dt*6;c.o.rotation.z+=dt*4;
  if(c.o.position.y<c.floor){c.o.position.y=c.floor;c.v.set(0,0,0);}}
 for(const f of flagGeos){const p=f.g.attributes.position;
  for(let i=0;i<p.count;i++){const x=f.base[i*3];p.setZ(i,Math.sin(x*3-time*8)*.22*x/f.w);}
  p.needsUpdate=true;}
 pennant.rotation.y=wind.a-state.heading-Math.PI/2;
 if(!window.LIFE)for(const g of gulls){const a=g.p+time*g.s;g.o.position.set(g.c.x+Math.cos(a)*g.r,g.y+Math.sin(a*3)*2,g.c.z+Math.sin(a)*g.r);
  g.o.rotation.y=-a;g.o.scale.y=Math.sin(time*7+g.p)*2;g.o.visible=env.night<.5&&env.storm<.5;}
 for(const c of coins)if(!c.taken){c.o.rotation.y=time*2.4+c.o.position.x;}
 for(const c of chests)if(c.open){c.open=Math.min(1,c.open+dt*2);c.o.userData.lid.rotation.x=-c.open*1.9;}
 for(const g of glows){const n=Math.max(env.night,env.storm*.6);g.s.material.opacity=g.base+n*.6+Math.sin(time*5+g.p)*.03;}
 for(const g of glows)if(g.s.parent&&g.s.parent.userData.lid){const c=chests.find(c=>c.o===g.s.parent);if(c&&c.open)g.s.material.opacity=Math.max(0,.6*(1-c.open));}
 lampMat.color.set('#ffc066').multiplyScalar(1.1+Math.max(env.night,env.storm)*1.6);
 flashT-=dt;flashLight.intensity=flashT>0?130:0;
 rain.material.opacity=env.storm*.55;rain.visible=env.storm>.02;
 if(rain.visible){const c=camera.position;
  for(let i=0;i<RAIN;i++){const s=rainSeed[i];const y=((s[1]-time*34)%30+30)%30,x=c.x+s[0],yy=c.y-10+y,z=c.z+s[2];
   rainPos.set([x,yy,z,x+.12,yy+1.1,z+.05],i*6);}
  rainGeo.attributes.position.needsUpdate=true;}
 if(thunderT>0){thunderT-=dt;if(thunderT<=0)sfx.thunder();}
}

/* ---------- HUD ---------- */
const mini=$('map').getContext('2d'),compass=$('compass').getContext('2d'),chart=$('chartCanvas').getContext('2d');
function drawIsland(ctx,is,to){
 for(const [k,col] of [[1,'#d9bd82'],[.66,'#5c8c46']]){ctx.beginPath();for(let i=0;i<=40;i++){const a=i/40*Math.PI*2,R=coast(is,a)*k,p=to(is.x+Math.cos(a)*R,is.z+Math.sin(a)*R);i?ctx.lineTo(...p):ctx.moveTo(...p);}ctx.fillStyle=col;ctx.fill();}
}
const viewYaw=()=>pc.mode==='helm'?state.heading+cam.yaw:cam.fyaw;
function drawMap(){
 const c=168,s=.95,me_=pcWorld(),h=viewYaw();
 mini.clearRect(0,0,336,336);mini.save();mini.beginPath();mini.arc(c,c,166,0,7);mini.clip();
 const f=[Math.sin(h),Math.cos(h)],r=[-f[1],f[0]];
 const to=(x,z)=>{const dx=x-me_.x,dz=z-me_.z;return [c+(dx*r[0]+dz*r[1])*s,c-(dx*f[0]+dz*f[1])*s];};
 ISLANDS.forEach(is=>{if(!is.tut||TUTW.on||LOBBY.on)drawIsland(mini,is,to);});
 mini.strokeStyle='#a87b4a';mini.lineWidth=5;mini.beginPath();mini.moveTo(...to(DOCK.x0,DOCK.z));mini.lineTo(...to(DOCK.x1,DOCK.z));mini.stroke();
 for(const b of houses){mini.fillStyle=b.id==='tavern'?'#e0a040':b.id==='yard'?'#4fd0ff':'#c9b48c';mini.beginPath();for(const [i,[dx,dz]] of [[-1,-1],[1,-1],[1,1],[-1,1]].entries()){const q=to(b.x+dx*b.w/2,b.z+dz*b.d/2);i?mini.lineTo(...q):mini.moveTo(...q);}mini.fill();}
 const dot=(x,z,col,rad,edge)=>{let [px,py]=to(x,z);const dx=px-c,dy=py-c,d=Math.hypot(dx,dy);if(d>150){if(!edge)return;px=c+dx/d*150;py=c+dy/d*150;}
  mini.beginPath();mini.arc(px,py,rad,0,7);mini.fillStyle=col;mini.fill();};
 barrels.forEach(b=>{if(!b.dead)dot(b.x,b.z,'#c98a4a',4);});
 chests.forEach(q=>{if(!q.open)dot(q.x,q.z,'#ffd44a',5);});
 skeletons.forEach(q=>{if(!aboard())dot(q.x,q.z,'#f0ead8',4);});
 if(!TUTW.on&&!LOBBY.on)dot(DOCK.x1,DOCK.z,'#4fd0ff',9,true);
 const qt=questTarget();if(qt)dot(qt.x,qt.z,'#d77bff',11,true);
 if(levi.active)dot(levi.x,levi.z,'#3fe0b8',17,true);
 if(kraken.active){dot(kraken.x,kraken.z,'#d0407a',15,true);for(const a of kraken.arms)if(a.hp>0)dot(a.x,a.z,'#d0407a',6);}
 enemies.forEach(e=>{if(alive(e))dot(e.x,e.z,e.t.ghost?'#4fffb8':'#ff5f4d',e.t.ghost?14:10,true);});
 if(PARTY.on&&PARTY.pvp)for(const q of NET.peers.values())if(q.seen&&!q.dead)dot(q.x,q.z,'#ff3b6b',12,true);
 if(!aboard())dot(state.x,state.z,'#ffffff',9,true);
 mini.translate(c,c);mini.rotate(-angDiff(aboard()&&pc.mode==='helm'?state.heading:pc.face,h));
 mini.fillStyle=aboard()?'#fff':'#ff8a70';mini.beginPath();mini.moveTo(0,-15);mini.lineTo(10,12);mini.lineTo(0,6);mini.lineTo(-10,12);mini.fill();
 mini.restore();
}
function drawCompass(){
 const W=720,h=viewYaw(),me_=pcWorld();compass.clearRect(0,0,W,80);
 const X=bearing=>{const d=angDiff(bearing,h);return Math.abs(d)<1.57?W/2-d/1.57*W/2:null;};
 compass.textAlign='center';compass.textBaseline='middle';compass.fillStyle='#f4ead2';
 const names=['N','NW','W','SW','S','SE','E','NE'];
 for(let i=0;i<32;i++){const x=X(i*Math.PI/16);if(x===null)continue;
  if(i%4===0){compass.font=(i%8?'600 22px':'700 30px')+' Cinzel,Georgia,serif';compass.fillText(names[i/4],x,30);}
  else compass.fillRect(x-1,22,2,i%2?8:16);}
 const mark=(x,z,col)=>{const p=X(Math.atan2(x-me_.x,z-me_.z));if(p===null)return;compass.fillStyle=col;compass.beginPath();compass.moveTo(p,50);compass.lineTo(p+9,62);compass.lineTo(p,74);compass.lineTo(p-9,62);compass.fill();};
 if(!TUTW.on&&!LOBBY.on)mark(DOCK.x1,DOCK.z,'#4fd0ff');const qt=questTarget();if(qt)mark(qt.x,qt.z,'#d77bff');if(kraken.active)mark(kraken.x,kraken.z,'#d0407a');if(levi.active)mark(levi.x,levi.z,'#3fe0b8');enemies.forEach(e=>{if(alive(e))mark(e.x,e.z,'#ff5f4d');});if(!aboard())mark(state.x,state.z,'#ffffff');
}
function drawChart(){
 const S=800,k=S/900;chart.fillStyle='#d9c393';chart.fillRect(0,0,S,S);
 chart.strokeStyle='rgba(90,60,30,.25)';chart.lineWidth=1;for(let i=0;i<=S;i+=80){chart.beginPath();chart.moveTo(i,0);chart.lineTo(i,S);chart.moveTo(0,i);chart.lineTo(S,i);chart.stroke();}
 const to=(x,z)=>[S/2-x*k,S/2-z*k];
 chart.textAlign='center';chart.textBaseline='middle';
 ISLANDS.forEach((is,i)=>{if(is.tut)return;drawIsland(chart,is,to);const [x,y]=to(is.x,is.z);
  chart.fillStyle='#3a2412';chart.font='700 22px Cinzel,Georgia,serif';chart.fillText(is.name,x,y+is.r*k+20);
  const n=chests.filter(c=>c.island===i&&!c.open).length;if(!is.port){chart.font='600 15px Inter,sans-serif';chart.fillText(n+' chest'+(n===1?'':'s'),x,y+is.r*k+42);}
  if(i===FORT.i){const [sx,sy]=to(FORT.x,FORT.z),done=!!state.loot.got.king;chart.save();chart.fillStyle=done?'#9a9080':'#e8e2d0';chart.strokeStyle='#3a2412';chart.lineWidth=2.5;
   chart.beginPath();chart.rect(sx-11,sy-4,22,13);chart.fill();chart.stroke();for(const o of [-11,-3,5]){chart.beginPath();chart.rect(sx+o,sy-9,6,5);chart.fill();chart.stroke();}
   chart.fillStyle='#3a2412';chart.beginPath();chart.arc(sx,sy+9,4,Math.PI,0);chart.fill();chart.font='700 15px Cinzel,Georgia,serif';chart.textAlign='center';chart.fillText(done?'Fort, taken':'Barnacle Fort',sx,sy+30);chart.restore();}
  if(i===CRYPT.i){const [sx,sy]=to(CRYPT.x,CRYPT.z),done=!!state.loot.got.warden;chart.save();chart.fillStyle=done?'#9a9080':'#e8e2d0';chart.strokeStyle='#3a2412';chart.lineWidth=2.5;
   chart.beginPath();chart.arc(sx,sy-3,11,0,7);chart.fill();chart.stroke();chart.fillRect(sx-6,sy+6,12,7);chart.strokeRect(sx-6,sy+6,12,7);
   chart.fillStyle='#3a2412';chart.beginPath();chart.arc(sx-4.5,sy-4,2.6,0,7);chart.arc(sx+4.5,sy-4,2.6,0,7);chart.fill();chart.font='700 15px Cinzel,Georgia,serif';chart.fillText(done?'Crypt, raided':'Drowned Crypt',sx,sy+28);chart.restore();}});
 chart.strokeStyle='#a3201c';chart.lineWidth=5;for(const d of digs)if(!d.done){const [x,y]=to(d.x,d.z);chart.beginPath();chart.moveTo(x-6,y-6);chart.lineTo(x+6,y+6);chart.moveTo(x+6,y-6);chart.lineTo(x-6,y+6);chart.stroke();}
 const dot=(x,z,col,r)=>{const [a,b]=to(x,z);chart.beginPath();chart.arc(a,b,r,0,7);chart.fillStyle=col;chart.fill();};
 enemies.forEach(e=>{if(alive(e))dot(e.x,e.z,'#a3201c',9);});
 dot(DOCK.x1,DOCK.z,'#14607a',8);const qt=questTarget();if(qt)dot(qt.x,qt.z,'#8a2fc0',11);if(kraken.active)dot(kraken.x,kraken.z,'#7a1a48',14);if(levi.active)dot(levi.x,levi.z,'#0e6a58',18);dot(state.x,state.z,'#1d1108',9);if(!aboard())dot(pc.pos.x,pc.pos.z,'#c4452f',7);
 const [px,py]=to(state.x,state.z);chart.fillStyle='#1d1108';chart.font='600 16px Inter,sans-serif';chart.fillText('Your ship',px,py-18);
 chart.font='700 30px Cinzel,Georgia,serif';chart.fillText('N',S-40,40);chart.fillText('▲',S-40,70);
}
let hudT=0;
const set=(id,v)=>{const el=$(id);if(el.textContent!==v)el.textContent=v;};
function updateHud(dt){
 $('focusFill').style.width=(focus.meter*100)+'%';$('focusFill').style.background=focus.lock?'#8aa0ac':'#7fd4e8';
 toastT-=dt;if(toastT<=0)$('toast').style.opacity=0;
 bannerT-=dt;if(bannerT<=0)$('banner').style.opacity=0;
 const helm=pc.mode==='helm';
 $('cannons').hidden=!helm;$('weapon').hidden=helm;
 $('cross').hidden=helm||mode!=='play';
 for(const k of ['q','e']){$(k+'Fill').style.width=(reload[k]*100)+'%';$(k+'Fill').style.background=reload[k]>=1?'var(--gold)':'#8aa0ac';set(k+'Text',reload[k]>=1?'Ready':'Reloading');}
 hudT-=dt;if(hudT>0)return;hudT=.07;
 const i=mode==='play'?interaction():null;
 $('prompt').style.opacity=i?1:0;if(i)set('promptText',i.text);
 set('coins',state.coins+' coins');set('gemText',WARD.gems+' gems'+(state.egg&&state.egg.key?' · brass key':''));
 set('hpText',Math.ceil(state.hp)+'');$('hpFill').style.width=state.hp+'%';
 set('hullText',Math.ceil(state.hull/maxHull()*100)+'%');$('hullFill').style.width=(state.hull/maxHull()*100)+'%';
 set('sailText',(helm?['Sails furled','Half sail','Full sail'][state.sail]:state.speed<1?'At anchor':'Drifting')+' · '+TIERS[state.tier].name);
 set('speedText',Math.round(state.speed*1.94)+' knots');
 const w=WEAPONS[pc.weapon];set('weaponName',w.name);set('weaponHint',w.hint);
 set('ammoText',pc.weapon===1?state.pistol+' shots':pc.weapon===2?state.musket+' shots':pc.weapon===4&&inFight()?planks+' left':'');
 $('readyFill').style.width=(pc.cool<=0?100:clamp(100-pc.cool*40,0,95))+'%';
 set('musketText',state.musket+' musket shots');
 set('ammoType',AMMO[state.ammo].name);
 const left=enemies.filter(e=>alive(e)&&!e.quest),lesson=TUTW.on?TUTW.lesson():LOBBY.on?LOBBY.lesson():null,job=questLine();
 set('goalTitle',lesson?lesson[0]:(PARTY.on&&PARTY.pvp)?'Free-for-all':B2.active?B2.name:levi.active?(state.sea?'The Elder Leviathan':'The Leviathan'):kraken.active?'The Kraken':waveActive?(HUNT.on?'The hunt':'Wave '+(state.wave+1)+' of '+finalWave()):state.won?'The sea is yours':'Calm seas');
 set('goalText',lesson?lesson[1]:(PARTY.on&&PARTY.pvp)?'First captain to sink '+PVP_TARGET+' ships wins. Turn your side to the other captains and fire.':B2.active?B2.hint():levi.active?leviHint():kraken.active?'Shoot its arms and head. Cut any arm that lands on deck.':waveActive?left.length+' enemy ship'+(left.length===1?'':'s')+' left. '+(left.length?'Turn your side to them.':''):
  state.won?'Sail, loot and explore as you please.':state.wave?'Loot islands and upgrade at Port Haven. Press G at the wheel for wave '+(state.wave+1)+' of '+finalWave()+'.':'Survive '+finalWave()+' waves. Press G at the wheel to start wave 1.');
 set('goalExtra',lesson?(TUTW.on?TUTW.extra():LOBBY.extra()):job?'Job: '+job:'');
 const boss=left.find(e=>e.t.ghost||e.t.boss),wd=!boss&&!bossUp()&&typeof wardenBar==='function'?wardenBar():null;$('boss').hidden=!boss&&!bossUp()&&!wd;
 if(wd){set('bossName',wd.name);$('bossFill').style.width=(wd.frac*100)+'%';}
 else if(boss||bossUp()){set('bossName',B2.active?B2.name:levi.active?(state.sea?'The Elder Leviathan':'The Leviathan'):kraken.active?'The Kraken':boss.name);$('bossFill').style.width=(clamp(B2.active?B2.hp/B2.max:levi.active?levi.hp/levi.max:kraken.active?krakenFraction():boss.hp/boss.max,0,1)*100)+'%';}
 const bt=mode==='play'&&boardTarget();$('boardPrompt').hidden=!bt;
 drawMap();drawCompass();
}

/* ---------- loop ---------- */
let last=performance.now(),frames=0,fpsT=0,slow=0,autoLow=false;
function frame(now){
 requestAnimationFrame(frame);
 const real=(now-last)/1000,rdt=clamp(real,0,.05);last=now;
 if(mode==='play'){
  frames++;fpsT+=real;
  if(fpsT>=1){const fps=Math.round(frames/fpsT);$('fpsText').textContent=fps+' fps';
   slow=fps<40?slow+1:0;fastT=fps>=57?fastT+1:0;frames=0;fpsT=0;
   /* graphics are never lowered on their own: what you pick in Settings is what you get */
   if(fastT>=10&&renderScale<1){renderScale=Math.min(1,renderScale+.08);fastT=0;resize();}}
 }
 const live=mode==='play'||mode==='title'||(mode==='how'&&back==='title')||(mode==='settings'&&setBack==='title')||(mode==='wardrobe'&&(wBack==='title'||(typeof wTailor!=='undefined'&&wTailor)))||(mode==='feedback'&&fbBack==='title');
 if(live||mpSim())step(rdt*timeScale(rdt),rdt);
 else if(ac)ambGain.gain.value=windGain.gain.value=lapGain.gain.value=0;
 updateFeedback(rdt);
 if(quality==='high'){
  const u=post.u;u.uTime.value=time;u.uHurt.value=Math.max(hurtA,state.hp<30&&mode==='play'?.45:0);
  u.uUnder.value=camera.position.y<seaHeight(camera.position.x,camera.position.z,time)?1:0;
  u.uScope.value=pc.zoom&&mode==='play'?1:0;
  post.render();
 }else{renderer.setRenderTarget(null);renderer.render(scene,camera);}
}
/* in a party or the lobby the world never stops behind a menu: other captains are still out there */
const mpSim=()=>(PARTY.on||LOBBY.on)&&mode!=='title'&&mode!=='over'&&mode!=='win';
/* one tick: dt is game time (slowed by focus), real is wall time for the camera and HUD */
function step(dt,real){
 time+=dt;envU.uTime.value=time;if(!(PARTY.on&&PARTY.role==='crew'))wind.a=.6+Math.sin(time*.025)*.9;
 updateEnvironment(dt,bossUp()||enemies.some(e=>alive(e)&&e.t.ghost)?1:0);
 if(PARTY.on&&PARTY.role==='crew')crewShip(dt);else updateShip(dt);
 if(mode==='play'||mpSim()){updateBoarding(dt);updateFoot(dt);if(PARTY.on&&PARTY.role==='crew')updatePuppets(dt);else updateEnemies(dt);if(mode==='play'||mpSim()){updateKraken(dt);updateLevi(dt);updateBoss2(dt);updateCrew(dt);updateLook(dt);updateNet(dt);netSolid();updateQuests();updateTutorial(real);updateLobby(dt);if(window.updateRealism)updateRealism(dt);if(window.LIFE)LIFE.update(dt);if(window.EMBER)EMBER.update(dt);if(window.PEG)PEG.update(dt);if(window.TIDE)TIDE.update(dt);updateEgg(dt);}}
 updateShots(dt);updateWorld(dt);updateVillage(dt);updateCamera(real);if(CINE.on)CINE_update(real);updateAlarm(dt,real);
 drawArc('q');drawArc('e');updateHud(real);
 updateMusic(waveActive||bossUp());
 hurtA=Math.max(0,hurtA-dt*1.3);
 if(ac){ambGain.gain.value=.11+Math.sin(time*.7)*.04+env.storm*.12;windGain.gain.value=state.speed*.004+env.storm*.09;lapGain.gain.value=(pc.mode==='land'||pc.mode==='swim'?.08:.05)+Math.min(state.speed,12)*.004;}
}
