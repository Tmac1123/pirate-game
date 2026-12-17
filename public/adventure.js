'use strict';
/* adventure: special shot, boarding enemy ships, and jobs from the tavern board */

/* ---------- ammunition ---------- */
const AMMO={round:{name:'Round shot'},chain:{name:'Chain shot'},fire:{name:'Fire shot'}};
const hasAmmo=k=>k==='round'||(k==='chain'?state.up.chain:state.up.fireshot);
function cycleAmmo(){
 const list=Object.keys(AMMO).filter(hasAmmo);
 if(list.length<2)return toast('The shipwright sells chain shot and fire shot');
 state.ammo=list[(list.indexOf(state.ammo)+1)%list.length];sfx.wood();toast(AMMO[state.ammo].name+' loaded');
}

/* ---------- boarding ---------- */
let boardSide=1,swing=null,boarded=null;
const crippled=e=>alive(e)&&e.hp<=e.max*.4;
const enemyWorld=(e,x,z)=>{e.g.updateMatrixWorld();return e.g.localToWorld(new V(x,deckY(z),z));};
const boardRange=e=>15+6*(shipScale+e.t.scale);
function boardTarget(){
 if(pc.mode!=='helm'&&pc.mode!=='deck')return null;
 return enemies.find(e=>crippled(e)&&Math.hypot(e.x-state.x,e.z-state.z)<boardRange(e))||null;
}
function swingTo(to,done){
 const from=pcWorld();toWorld('swing',from);swing={t:0,from,to,done};pc.zoom=false;sfx.swish();
}
function startBoard(e){
 if(!e)return;
 boarded=e;e.boarded=true;e.burnT=0;state.sail=0;
 boardSide=Math.sign((state.x-e.x)*Math.cos(e.heading)-(state.z-e.z)*Math.sin(e.heading))||1;
 e.sails.forEach(s=>s.visible=false); /* brailed up, so you can see the fight */
 swingTo(()=>enemyWorld(e,boardSide*1.1,.2),()=>{
  pc.mode='board';pc.e=e;pc.x=boardSide*1.1;pc.z=.2;e.g.add(me.g);
  cam.fyaw=e.heading-boardSide*Math.PI/2;cam.fpitch=.42;pc.face=cam.fyaw;sfx.wood();setWeapon(0);
  toast('Boarders! Cut down her crew');for(const c of e.crew)c.cool=rand(.8,1.8);
 });
}
function freeBoarded(){
 const e=boarded;if(!e)return;boarded=null;e.boarded=false;
 e.sails.forEach(s=>s.visible=true);
 if(e.captured){e.captured=false;e.hp=0;e.sink=.01;sfx.cannon(.6);explode(e.g.localToWorld(new V(0,2,0)),1.4);}
}
function leaveBoard(){
 const side=boardSide;
 swingTo(()=>deckWorld(0,.4),()=>{toDeck(1.2,.4);cam.fyaw=state.heading;sfx.wood();freeBoarded();});
}
function captureShip(e){
 e.captured=true;e.hp=0;const gold=Math.round((e.reward||e.t.reward)*1.4);
 state.coins+=gold;state.sunk++;if(typeof dayBounty==='function')dayBounty('sink');sfx.chest();banner('Ship captured','+'+gold+' coins. Her captain’s chest is by the mast');
 const o=chestModel(true);o.scale.setScalar(1/e.t.scale);o.position.set(0,deckY(.3),.3);o.rotation.y=boardSide>0?-Math.PI/2:Math.PI/2;e.g.add(o);
 e.loot={o,open:0,value:Math.round(e.t.reward*.4)};questShip(e);
}
function openLoot(e){
 e.loot.open=.01;state.coins+=e.loot.value;state.pistol=24;state.musket=12;sfx.chest();toast('+'+e.loot.value+' coins and fresh ammunition');
 const p=enemyWorld(e,0,.3);for(let i=0;i<30;i++)spark(p,new V(rand(-2,2),rand(2,7),rand(-2,2)),pick(['#ffd860','#fff0b0']),rand(.5,1.1),.45,.1,9,1);
}
function boardInteraction(){
 const e=pc.e;
 if(e.loot&&!e.loot.open&&Math.hypot(pc.x,pc.z-.3)<1.8)return {text:'Open the captain’s chest',act:()=>openLoot(e)};
 return {text:'Swing back to your ship',act:leaveBoard};
}
function hurtCrew(e,c,d){
 if(c.dead)return;c.hp-=d;c.cool=Math.max(c.cool,.55);
 const at=c.p.g.localToWorld(new V(0,1.4,0));feelHit(at,String(Math.round(d)),c.hp<=0?'kill':'');
 if(c.hp<=0)killCrew(e,c);else{sfx.wood();debris(at,4,'#8a2a24');}
}
function updateBoarding(dt){
 if(swing){
  swing.t+=dt/.85;const k=Math.min(1,swing.t),to=swing.to();
  pc.pos.lerpVectors(swing.from,to,smooth(0,1,k));pc.pos.y+=Math.sin(k*Math.PI)*4.5;
  pc.face=Math.atan2(to.x-swing.from.x,to.z-swing.from.z);
  const hi=swing.from.clone().add(to).multiplyScalar(.5);hi.y+=13;
  tracerRope(hi,pc.pos.clone().add(new V(0,2,0)));
  if(k>=1){const s=swing;swing=null;rope.visible=false;s.done();}
  return;
 }
 const e=boarded;if(!e)return;
 /* knocked out or somehow off her deck */
 if(pc.mode!=='board'){freeBoarded();return;}
 const s=e.t.scale,living=e.crew.filter(c=>!c.dead);
 for(const c of living){
  const dx=pc.x-c.x,dz=pc.z-c.z,d=Math.hypot(dx,dz),dw=d*s;
  let moving=0;c.cool-=dt;
  if(dw>1.5){moving=2.7;c.x+=dx/d*moving/s*dt;c.z+=dz/d*moving/s*dt;}
  else if(c.cool<=0){c.cool=rand(1.3,2);c.swing=1;sfx.swish();hurtPlayer(e.t.ghost?9:7);if(pc.mode!=='board')return;}
  for(const o of living)if(o!==c){const ox=c.x-o.x,oz=c.z-o.z,od=Math.hypot(ox,oz);if(od<.75&&od>0){c.x+=ox/od*(.75-od)*.5;c.z+=oz/od*(.75-od)*.5;}}
  c.z=clamp(c.z,-4.5,5);const w=Math.max(.1,halfW(c.z)-.4);c.x=clamp(c.x,-w,w);
  c.p.g.position.set(c.x,deckY(c.z)+(c.z<-3.9?1.35:0),c.z);c.p.g.rotation.y=Math.atan2(dx,dz);
  walkPose(c.p,moving,dt);c.swing=Math.max(0,(c.swing||0)-dt*2.6);
  c.p.armR.rotation.x=c.swing>0?-2.5+(1-c.swing)*2.2:-.75;c.p.elbowR&&(c.p.elbowR.rotation.x=-.2);
 }
 if(e.loot&&e.loot.open&&e.loot.open<1){e.loot.open=Math.min(1,e.loot.open+dt*2);e.loot.o.userData.lid.rotation.x=-e.loot.open*1.9;}
}
const rope=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3)),new THREE.LineBasicMaterial({color:'#c9a86a'}));
rope.frustumCulled=false;rope.visible=false;scene.add(rope);
function tracerRope(a,b){const p=rope.geometry.attributes.position;p.setXYZ(0,a.x,a.y,a.z);p.setXYZ(1,b.x,b.y,b.z);p.needsUpdate=true;rope.visible=true;}

/* ---------- jobs ---------- */
const JOBS=[
 {id:'map',name:'The captain’s map',desc:'Dig up a hoard marked on an old chart.',reward:120},
 {id:'bounty',name:'Bounty: Red Mary',desc:'A pirate captain haunts these waters. Sink or board her.',reward:240},
 {id:'bones',name:'Bone collector',desc:'Put six island skeletons back to rest.',reward:100},
 {id:'kraken',name:'Hunt the Kraken',desc:'Something vast stirs in the deep. Bring plenty of powder.',reward:500,need:8}];
const questMark=new THREE.Group();
{const bar=box(2.6,.12,.45),m=new THREE.MeshBasicMaterial({color:'#ffcf3a'});for(const a of [.785,-.785]){const o=new THREE.Mesh(bar,m);o.rotation.y=a;o.position.y=.18;questMark.add(o);}
 glow(questMark,0,1.2,0,'#ffd040',3,.35);}
scene.add(questMark);questMark.visible=false;
let questDig=null,bounty=null;
const jobInfo=()=>state.quest&&JOBS.find(j=>j.id===state.quest.id);
function takeJob(id){
 const q={id,n:0};
 if(id==='map'){const i=1+Math.floor(Math.random()*4),is=ISLANDS[i];let s;
  for(let k=0;k<60;k++){s=islandSpot(is,Math.random,.45,.8);if(s.y>.9&&!colliders.some(c=>Math.hypot(c.x-s.x,c.z-s.z)<c.r+1.4))break;}
  Object.assign(q,{x:s.x,z:s.z,island:i});}
 else if(id==='bounty')Object.assign(q,pick([{x:-120,z:60},{x:190,z:40},{x:-40,z:-160},{x:40,z:110}]));
 else if(id==='kraken')Object.assign(q,pick([{x:-90,z:-120},{x:-30,z:150},{x:180,z:-130}]));
 state.quest=q;restoreQuest();save();sfx.bell();
}
function dropJob(){state.quest=null;restoreQuest();save();}
/* put the job's marker or quarry back into the world */
function restoreQuest(){
 if(questDig){const i=digs.indexOf(questDig);if(i>=0)digs.splice(i,1);questDig=null;}
 questMark.visible=false;
 if(bounty&&enemies.includes(bounty)&&alive(bounty)&&!bounty.boarded)removeEnemy(bounty);bounty=null;
 const q=state.quest;if(!q)return;
 if(q.id==='map'){const y=landY(ISLANDS[q.island],q.x,q.z);questMark.position.set(q.x,y,q.z);questMark.visible=true;
  questDig={o:questMark,x:q.x,z:q.z,y,progress:0,done:false,island:q.island,quest:true};digs.push(questDig);}
 if(q.id==='bounty'){bounty=spawnEnemy('gunship',q.x,q.z,rand(-3,3));Object.assign(bounty,{quest:true,idle:true,name:'Red Mary',hp:24,max:24,reward:70,home:{x:q.x,z:q.z}});}
}
function finishJob(){
 const j=jobInfo();if(!j)return;state.coins+=j.reward;state.loot.got['job_'+j.id]=1;state.quest=null;questMark.visible=false;bounty=null;sfx.chest();
 banner('Job done',j.name+'  +'+j.reward+' coins');save();
}
function questShip(e){if(e.quest&&state.quest&&state.quest.id==='bounty')finishJob();}
function questDug(){questDig=null;if(state.quest&&state.quest.id==='map')finishJob();}
function questSkeleton(){if(typeof dayBounty==='function')dayBounty('skel');const q=state.quest;if(q&&q.id==='bones'&&++q.n>=6)finishJob();}
function questTarget(){
 if(TUTW.on&&TUTW.target)return TUTW.target;
 const q=state.quest;if(!q)return null;
 if(q.id==='bounty'&&bounty)return {x:bounty.x,z:bounty.z};
 return q.x===undefined?null:{x:q.x,z:q.z};
}
function questLine(){
 const q=state.quest,j=jobInfo();if(!j)return '';
 return j.name+(q.id==='bones'?' ('+q.n+'/6)':q.id==='map'?': dig at the gold X on '+ISLANDS[q.island].name:': follow the purple marker');
}
const restockAt=()=>(Math.floor(state.wave/5)+1)*5;
function updateQuests(){
 if(restockDue&&aboard()){restockDue=false;restockIslands();}
 const q=state.quest;if(!q)return;
 if(q.id==='kraken'&&!bossUp()&&pc.mode!=='land'&&Math.hypot(state.x-q.x,state.z-q.z)<55)spawnKraken();
}
function openJobs(){renderJobs();setMode('jobs');sfx.wood();}
function renderJobs(){
 const box_=$('jobList');box_.textContent='';
 if(typeof renderBounties==='function')renderBounties();
 for(const j of JOBS){
  const mine=state.quest&&state.quest.id===j.id,locked=j.need&&state.wave<j.need,busy=state.quest&&!mine,done=!!state.loot.got['job_'+j.id];
  const b=document.createElement('button');b.className='item';b.disabled=locked||busy||done;
  const t=document.createElement('span'),n=document.createElement('b'),d=document.createElement('small'),c=document.createElement('em');
  n.textContent=j.name;d.textContent=locked?'Clear wave '+j.need+' first.':done?(restockAt()<20?'Done. Posted again after wave '+restockAt()+'.':'Done.'):j.desc;
  c.textContent=mine?'Abandon':locked?'Locked':done?'Done':j.reward+' coins';
  t.append(n,d);b.append(t,c);b.onclick=()=>{mine?dropJob():takeJob(j.id);renderJobs();};box_.append(b);
 }
 $('jobNote').textContent=state.quest?'You have a job. Finish or abandon it to take another.':'Take one job at a time.';
}
$('jobsLeave').onclick=()=>setMode('play');
