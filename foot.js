'use strict';
/* foot: your pirate on deck, in the water and ashore; weapons, skeletons, sharks */
const me=person({shirt:'#efe6d2',hat:'#1b1b1f',coat:'#8f2630',legs:'#2c3444',joints:true,beard:true,hair:'#3b2314'});
const pc={mode:'helm',x:0,z:HELM_SPOT.z,pos:new V(),vel:new V(),lift:0,face:0,weapon:0,cool:0,swing:0,swimT:0,sinceHurt:99,stepT:0,zoom:false};
player.add(me.g);
const WEAPONS=[
 {id:'cutlass',name:'Cutlass',hint:'Click to slash'},
 {id:'pistol',name:'Flintlock pistol',hint:'Click to shoot'},
 {id:'musket',name:'Musket',hint:'Right-click or V to aim, click to shoot'},
 {id:'shovel',name:'Shovel',hint:'Click on a red X to dig'},
 {id:'planks',name:'Repair planks',hint:'Click aboard to patch the hull'},
 {id:'spyglass',name:'Spyglass',hint:'Click or V to look far'}];
const held=[
 cutlassGeo,
 merge([[box(.08,.2,.14),'#5a3218',M(0,-.06,0,.4,0,0)],[cyl(.045,.055,.5,8),'#2c2f34',M(0,.06,.26,Math.PI/2)]]),
 merge([[box(.1,.16,.6),'#5a3218',M(0,0,-.05)],[cyl(.035,.04,1.2,8),'#2c2f34',M(0,.08,.6,Math.PI/2)]]),
 merge([[cyl(.035,.035,1.1,6),'#7a5a32',M(0,0,.35,Math.PI/2)],[box(.3,.05,.36),'#6d7278',M(0,0,1.02)]]),
 merge([[box(.2,.06,.9),'#b98a52',M(0,0,.25)],[box(.2,.06,.9),'#9c7040',M(0,.08,.3,0,.15,0)]]),
 merge([[cyl(.09,.07,.3,10),'#d9a648',M(0,0,.1,Math.PI/2)],[cyl(.07,.055,.28,10),'#5a3218',M(0,0,.38,Math.PI/2)]])
].map(g=>{const o=mesh(g,charMat);o.position.set(0,0,.02);o.visible=false;me.handR.add(o);return o;});
function setWeapon(i){pc.weapon=i;held.forEach((o,k)=>o.visible=k===i);pc.zoom=false;}
setWeapon(0);

const shipVel=()=>new V(Math.sin(state.heading)*state.speed,0,Math.cos(state.heading)*state.speed);
function deckWorld(x,z){player.updateMatrixWorld();return player.localToWorld(new V(x,deckY(z),z));}
function pcWorld(){return pc.mode==='helm'||pc.mode==='deck'?deckWorld(pc.x,pc.z):pc.mode==='board'?enemyWorld(pc.e,pc.x,pc.z):pc.pos.clone();}
const aboard=()=>pc.mode==='helm'||pc.mode==='deck';
function toDeck(x,z){pc.mode='deck';pc.x=x;pc.z=z;player.add(me.g);me.g.scale.setScalar(1/shipScale);pc.swimT=0;}
function toWorld(mode,pos){pc.mode=mode;pc.pos.copy(pos);scene.add(me.g);me.g.scale.setScalar(1);}
function takeHelm(){unlock();pc.zoom=false;toDeck(0,HELM_SPOT.z);pc.mode='helm';cam.yaw=0;cam.idle=9;sfx.wood();toast('You have the wheel. W raises the sails');}
function leaveHelm(){toDeck(.95,-4.2);cam.fyaw=state.heading;cam.fpitch=.25;pc.face=state.heading;sfx.wood();
 state.sail=0;toast('Anchor dropped. Space to jump');}
function climbAboard(side){toDeck(side*1.45,.4);cam.fyaw=state.heading;sfx.wood();toast('Welcome aboard');}
function jump(mx,mz){
 const p=pcWorld(),sv=aboard()?shipVel():new V();
 toWorld('air',p);pc.vel.set(mx*5.8+sv.x,7.4,mz*5.8+sv.z);sfx.step();
}

/* the pirate is wider at the shoulders than at the feet, so he keeps this far from walls and props */
const PBODY=.56;
/* ground under a point: the drawn island, the dock planks, the village floors and cobbles */
const terrainY=(x,z)=>{const g=shoreGap(x,z);return g.gap<0?landY(g.is,x,z):-20;};
function villageFloor(x,z){
 {const h=insideOf(x,z);if(h)return (h.fy===undefined?GY:h.fy)+.045;}
 if(x>VX&&x<VX+22.6&&Math.abs(z-VZ)<3.4)return GY+.035;
 return -99;
}
/* how far to raise the model so neither boot is buried on a slope, a cobble or a floorboard */
function footLift(x,z,face,base){
 let y=base;const sn=Math.sin(face),cs=Math.cos(face),onD=base>DOCK.y-.9;
 for(const [a,b] of [[0,0],[.34,0],[-.22,0],[0,.24],[0,-.24]]){
  const sx=x+sn*a+cs*b,sz=z+cs*a-sn*b;
  y=Math.max(y,terrainY(sx,sz));
  if(onD&&onDock(sx,sz))y=Math.max(y,DOCK.y);
  {const h=insideOf(x,z),fl=h&&h.fy!==undefined?h.fy:GY;if(Math.abs(base-fl)<.5)y=Math.max(y,villageFloor(sx,sz));}
 }
 return Math.min(.5,y-base);
}
/* walk or fly from one point to another in small steps, so no frame rate or ship speed can carry the pirate through a wall or a trunk.
   Airborne, walls only stop you below their top edge; trees and rocks always do. */
const inWall=(x,z,y)=>walls.some(b=>wallHits(b,y)&&x>b.x0+.02&&x<b.x1-.02&&z>b.z0+.02&&z<b.z1-.02);
const SAFE={x:0,z:0,ok:false};
function walkSolid(x0,z0,x1,z1,y,air){
 const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/.2)),dx=(x1-x0)/n,dz=(z1-z0)/n,yy=air?y:undefined;let x=x0,z=z0;
 if(!inWall(x0,z0,yy)){SAFE.x=x0;SAFE.z=z0;SAFE.ok=true;}
 for(let k=0;k<n;k++){
  x+=dx;z+=dz;
  for(let pass=0;pass<3;pass++){
   for(const c of colliders){
    let R=c.r+PBODY;
    /* low props (barrels, crates, rocks) can be jumped: as the feet rise past their top the body no longer counts */
    if(air&&c.h){const rel=(y-(c.y===undefined?terrainY(c.x,c.z):c.y))/c.h;if(rel>=.82)continue;R=c.r+PBODY*(1-Math.max(0,rel)/.82);}
    const d=Math.hypot(x-c.x,z-c.z);if(d<R&&d>0){x=c.x+(x-c.x)/d*R;z=c.z+(z-c.z)/d*R;}}
   [x,z]=collideWalls(x,z,PBODY,yy);
  }
  /* squeezed between solids and left inside one: go back to the last open spot */
  if(inWall(x,z,yy)){if(SAFE.ok&&Math.hypot(SAFE.x-x0,SAFE.z-z0)<4){x=SAFE.x;z=SAFE.z;}else{x=x0;z=z0;}break;}
  SAFE.x=x;SAFE.z=z;SAFE.ok=true;
 }
 return [x,z];
}
/* movement input relative to where the camera looks */
function moveInput(){
 if(GUN.on)return [0,0];
 const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
 if(!f&&!r)return [0,0];
 const s=Math.sin(cam.fyaw),c=Math.cos(cam.fyaw),x=s*f-c*r,z=c*f+s*r,l=Math.hypot(x,z);return [x/l,z/l];
}
const deckBlocks=()=>{const b=[[0,.8,.5],[0,AMMO_SPOT.z,.95],[0,-3.7,.6]];const L_=TIERS[state.tier].lay;if(L_>0)b.push([0,3.9,.4]);if(L_>1)b.push([0,-2.3,.4]);return b;};
function walkShip(mx,mz,speed,h,scale,blocks,zMin,dt){
 const dx=mx*speed*dt/scale,dz=mz*speed*dt/scale;
 let x=pc.x+dx*Math.cos(h)-dz*Math.sin(h),z=pc.z+dx*Math.sin(h)+dz*Math.cos(h);
 for(const [bx,bz,r] of blocks){const d=Math.hypot(x-bx,z-bz);if(d<r&&d>0){x=bx+(x-bx)/d*r;z=bz+(z-bz)/d*r;}}
 z=clamp(z,zMin,5.2);const w=Math.max(.1,halfW(z)-.5);pc.z=z;pc.x=clamp(x,-w,w);
}
function updateFoot(dt){
 const [mx,mz]=moveInput(),run=keys.ShiftLeft||keys.ShiftRight;
 let speed=0;
 pc.cool-=dt;pc.swing=Math.max(0,pc.swing-dt*3.2);
 if(pc.mode==='helm'){
  pc.x=0;pc.z=HELM_SPOT.z;pc.face=state.heading;
 }else if(pc.mode==='deck'){
  speed=mx||mz?(run?6.8:4.8):0;
  walkShip(mx,mz,speed,state.heading,shipScale,deckBlocks(),-5.55,dt);
 }else if(pc.mode==='board'){
  speed=mx||mz?(run?7:5):0;
  walkShip(mx,mz,speed,pc.e.heading,pc.e.t.scale,[[0,1.8,.45],[0,-2.6,.45]],-3.7,dt);
 }else if(pc.mode==='air'){
  pc.vel.y-=18*dt;const px0=pc.pos.x,pz0=pc.pos.z;pc.pos.addScaledVector(pc.vel,dt);
  {const [wx,wz]=walkSolid(px0,pz0,pc.pos.x,pc.pos.z,pc.pos.y,true);pc.pos.x=wx;pc.pos.z=wz;}
  player.updateMatrixWorld();
  const l=player.worldToLocal(pc.pos.clone()),gy=terrainY(pc.pos.x,pc.pos.z);
  if(pc.vel.y<0&&l.z>-5.9&&l.z<5.6&&Math.abs(l.x)<halfW(l.z)-.2&&l.y<=deckY(l.z)&&l.y>deckY(l.z)-1.3){pc.lift=0;toDeck(l.x,l.z);sfx.step();}
  else if(pc.vel.y<0&&onDock(pc.pos.x,pc.pos.z)&&pc.pos.y<=DOCK.y&&pc.pos.y>DOCK.y-1.1){pc.mode='land';pc.pos.y=DOCK.y;sfx.step();}
  else if(pc.pos.y<=gy&&gy>-.6){pc.mode='land';pc.pos.y=gy;sfx.step();}
  else if(pc.pos.y<=seaHeight(pc.pos.x,pc.pos.z,time)-.8){pc.mode='swim';splash(pc.pos.x,seaHeight(pc.pos.x,pc.pos.z,time),pc.pos.z,.8);sfx.splash(1);}
  if(mx||mz)pc.face=Math.atan2(mx,mz);
 }else if(pc.mode==='swim'){
  speed=mx||mz?(run?6.8:4.4):0;
  pc.pos.x+=mx*speed*dt;pc.pos.z+=mz*speed*dt;
  player.updateMatrixWorld();
  const l=player.worldToLocal(pc.pos.clone());
  if(l.z>-6.4&&l.z<7&&Math.abs(l.x)<halfW(l.z)+.45){
   l.x=(l.x>=0?1:-1)*(halfW(l.z)+.45);const w=player.localToWorld(l);pc.pos.x=w.x;pc.pos.z=w.z;}
  {const far=TUTW.on||LOBBY.on,cx=far?ISLANDS[5].x:0,cz=far?ISLANDS[5].z:0,R=Math.hypot(pc.pos.x-cx,pc.pos.z-cz),lim=far?320:440;if(R>lim){pc.pos.x=cx+(pc.pos.x-cx)*lim/R;pc.pos.z=cz+(pc.pos.z-cz)*lim/R;}}
  const sea=seaHeight(pc.pos.x,pc.pos.z,time),gy=terrainY(pc.pos.x,pc.pos.z);
  pc.pos.y+=(sea-1.25-pc.pos.y)*Math.min(1,dt*7);
  if(gy>sea-1.05){pc.mode='land';pc.pos.y=gy;}
  if(speed&&Math.random()<dt*9)addWake(pc.pos.x,pc.pos.z,-mx*.6,-mz*.6,.45,2);
  if(Math.random()<dt*1.5)ripple(pc.pos.x,pc.pos.z,1.6);
 }else if(pc.mode==='land'){
  speed=mx||mz?(run?8.2:5.4):0;
  let [x,z]=walkSolid(pc.pos.x,pc.pos.z,pc.pos.x+mx*speed*dt,pc.pos.z+mz*speed*dt,pc.pos.y,false);
  pc.pos.x=x;pc.pos.z=z;
  const dock=onDock(x,z)&&pc.pos.y>DOCK.y-.9;
  let gy=terrainY(x,z);if(dock)gy=Math.max(gy,DOCK.y);
  const sea=seaHeight(x,z,time);
  if(pc.pos.y-gy>.75){pc.mode='air';pc.vel.set(mx*speed,0,mz*speed);}
  else{pc.pos.y=gy;if(gy<sea-1.15){pc.mode='swim';}}
 }
 if(speed&&pc.mode!=='swim'){pc.stepT-=dt*speed;if(pc.stepT<=0){pc.stepT=1.9;sfx.step();}}
 /* place and animate the model */
 if((mx||mz)&&pc.mode!=='helm'&&pc.cool<=0)pc.face+=angDiff(Math.atan2(mx,mz),pc.face)*Math.min(1,dt*14);
 if(aboard()){me.g.position.set(pc.x,deckY(pc.z),pc.z);me.g.rotation.set(0,angDiff(pc.face,state.heading),0);}
 else if(pc.mode==='board'){me.g.position.set(pc.x,deckY(pc.z),pc.z);me.g.rotation.set(0,angDiff(pc.face,pc.e.heading),0);me.g.scale.setScalar(1/pc.e.t.scale);}
 else{
  const want=pc.mode==='land'?footLift(pc.pos.x,pc.pos.z,pc.face,pc.pos.y):0;
  pc.lift+=(want-pc.lift)*Math.min(1,dt*20);
  me.g.position.set(pc.pos.x,pc.pos.y+pc.lift,pc.pos.z);me.g.rotation.set(0,pc.face,0);}
 walkPose(me,speed,dt);
 me.body.rotation.x=0;
 if(pc.mode==='helm'){me.armL.rotation.x=me.armR.rotation.x=-1.05;me.elbowL.rotation.x=me.elbowR.rotation.x=-.45;}
 else if(pc.mode==='swim'){me.body.rotation.x=speed?.75:.1;me.armL.rotation.x=-1.6+Math.sin(time*7)*(speed?1.3:.25);me.armR.rotation.x=-1.6-Math.sin(time*7)*(speed?1.3:.25);}
 else if(pc.mode==='air'||pc.mode==='swing'){me.armL.rotation.x=me.armR.rotation.x=-2.5;me.legL.rotation.x=-.5;me.legR.rotation.x=.35;me.kneeL.rotation.x=.9;me.kneeR.rotation.x=.5;}
 else if(pc.weapon===1||pc.weapon===2){me.armR.rotation.x=-1.5-pc.swing*.5;me.elbowR.rotation.x=-.05;if(pc.weapon===2){me.armL.rotation.x=-1.1;me.elbowL.rotation.x=-.5;me.armL.rotation.z=-.3;}}
 else if(pc.weapon===0&&pc.swing>0){me.armR.rotation.x=-2.6+(1-pc.swing)*2.4;me.elbowR.rotation.x=-.3;}
 else if(pc.swing>0){me.armR.rotation.x=me.armL.rotation.x=-1.6+pc.swing;}
 held[pc.weapon].visible=pc.mode!=='helm'&&pc.mode!=='swim'&&pc.mode!=='swing';
 if(GUN.on){me.armL.rotation.x=me.armR.rotation.x=-1.25;me.elbowL.rotation.x=me.elbowR.rotation.x=-.4;me.body.rotation.x=.12;}
 me.g.visible=!(pc.zoom&&pc.mode!=='helm')&&!GUN.on;
 /* coins underfoot */
 if(pc.mode==='land')for(const c of coins)if(!c.taken&&Math.hypot(c.o.position.x-pc.pos.x,c.o.position.z-pc.pos.z)<1.3){
  c.taken=true;c.o.visible=false;state.coins+=c.value;state.loot.got[c.id]=1;sfx.coin();for(let i=0;i<6;i++)spark(c.o.position,new V(rand(-2,2),rand(1,5),rand(-2,2)),'#ffd860',.5,.5,.1,6,1);}
 pc.sinceHurt+=dt;if(pc.sinceHurt>5&&state.hp<100)state.hp=Math.min(100,state.hp+10*dt);
 updateSkeletons(dt);updateShark(dt);
}

/* what F does right now */
function interaction(){
 if(GUN.on)return {text:'Step away from the cannon',act:leaveGun};
 if(pc.mode==='helm')return {text:'Leave the wheel',act:leaveHelm};
 if(pc.mode==='air'||pc.mode==='swing')return null;
 if(pc.mode==='board')return boardInteraction();
 if(pc.mode==='deck'){
  if(Math.hypot(pc.x,pc.z-HELM_SPOT.z)<1.4)return seatTaken()?null:{text:'Take the wheel',act:takeHelm};
  if(Math.hypot(pc.x,pc.z-AMMO_SPOT.z)<1.7)return {text:'Refill ammunition',act:()=>{state.pistol=24;state.musket=12;sfx.wood();toast('Ammunition refilled');}};
  for(const k of ['q','e'])for(const g of guns[k])if(g.visible&&Math.hypot(pc.x-g.position.x,pc.z-g.position.z)<1.25){const gi=guns[k].indexOf(g);return MANNED[k+gi]?null:{text:'Man the cannon',act:()=>mannGun(k,gi)};}
  return null;
 }
 const p=pc.pos;
 for(const s of LADDERS){const l=deckWorld(s.x,s.z);if(Math.hypot(l.x-p.x,l.z-p.z)<(pc.mode==='swim'?3.4:4.2))return {text:'Climb aboard',act:()=>climbAboard(Math.sign(s.x))};}
 if(pc.mode==='swim'){
  if(p.x>DOCK.x0-1.8&&p.x<DOCK.x1&&Math.abs(p.z-DOCK.z)<DOCK.half+1.8)return {text:'Climb onto the dock',act:()=>{pc.mode='land';p.x=clamp(p.x,DOCK.x0+.5,DOCK.x1);p.z=clamp(p.z,DOCK.z-1.4,DOCK.z+1.4);p.y=DOCK.y;sfx.wood();}};
  return null;
 }
 for(const c of chests)if(!c.open&&Math.hypot(c.x-p.x,c.z-p.z)<2&&Math.abs((c.o.position.y)-p.y)<2.5)return {text:'Open treasure chest',act:()=>openChest(c)};
 if(typeof graveInteraction==='function'){const gv=graveInteraction(p);if(gv)return gv;}
 if(typeof eggInteraction==='function'){const eg=eggInteraction(p);if(eg)return eg;}
 if(typeof pegInteraction==='function'){const pg=pegInteraction(p);if(pg)return pg;}
 const town=villageInteraction(p);if(town)return town;
 for(const d of digs)if(!d.done&&Math.hypot(d.x-p.x,d.z-p.z)<1.8)return {text:pc.weapon===3?'Click to dig':'Equip the shovel (4) to dig',act:()=>setWeapon(3)};
 return null;
}
function openChest(c){
 c.open=.01;if(c.egg)eggChestOpened();state.coins+=c.value;state.chests++;if(typeof dayBounty==='function')dayBounty('chest');if(c.id)state.loot.got[c.id]=1;sfx.chest();toast('+'+c.value+' coins');
 const p=new V(c.x,c.o.position.y+.9,c.z);
 for(let i=0;i<45;i++)spark(p,new V(rand(-3,3),rand(2,9),rand(-3,3)),pick(['#ffd860','#fff0b0','#ffb830']),rand(.6,1.4),.55,.12,9,1);
 save();
}

/* ---------- attacking ---------- */
function targets(){
 const list=[];
 for(const s of skeletons)if(!s.dead&&s.p.g.visible)list.push({pos:new V(s.x,s.y+(s.h||1.35),s.z),hit:d=>hurtSkeleton(s,d),mark:true});
 if(shark.active)list.push({pos:shark.g.position.clone().add(new V(0,.4,0)),hit:d=>hurtShark(d),mark:true});
 for(const e of enemies)if(alive(e)){e.g.updateMatrixWorld();for(const c of e.crew)if(!c.dead)list.push({pos:c.p.g.localToWorld(new V(0,1.4,0)),hit:d=>e.boarded?hurtCrew(e,c,d):killCrew(e,c)});}
 bossTargets(list);
 return list;
}
function tracer(a,b){
 const n=Math.min(30,a.distanceTo(b)*.7);
 for(let i=1;i<n;i++)spark(new V().lerpVectors(a,b,i/n),new V(),'#ffd090',.12+i/n*.08,.28,.05,0,.8);
}
function shoot(range,cone,dmg,origin){
 const dir=new V();camera.getWorldDirection(dir);
 let best=null,ba=cone;
 for(const t of targets()){const v=t.pos.clone().sub(camera.position),d=t.pos.distanceTo(origin);if(d>range)continue;const a=v.angleTo(dir)-Math.min(.03,.6/v.length());if(a<ba){ba=a;best=t;}}
 const end=best?best.pos:camera.position.clone().addScaledVector(dir,range*.6);
 pc.face=Math.atan2(end.x-origin.x,end.z-origin.z);
 const muzzle=origin.clone().add(end.clone().sub(origin).normalize().multiplyScalar(1.1));
 muzzleFlash(muzzle,end.clone().sub(origin).normalize(),.28);tracer(muzzle,end);sfx.gun(1);shake=.3;
 if(best){const at=best.pos.clone();best.hit(dmg);if(best.mark)feelHit(at,String(dmg));}
 else{const y=seaHeight(end.x,end.z,time);if(end.y<y+1)splash(end.x,y,end.z,.25);}
}
function attack(){
 if(GUN.on){fireGun();return;}
 if(pc.mode==='helm'||pc.cool>0)return;
 const w=WEAPONS[pc.weapon].id;
 if(pc.mode==='swim'&&w!=='cutlass')return toast('Too wet to use that');
 if(w==='cutlass'){
  pc.cool=.5;pc.swing=1;sfx.swish();pc.face=cam.fyaw;
  const p=pcWorld();let best=null,bd=3.6;
  for(const t of targets()){const dx=t.pos.x-p.x,dz=t.pos.z-p.z,d=Math.hypot(dx,dz);if(d<bd&&Math.abs(t.pos.y-p.y-1.2)<2.4&&(d<1.5||Math.abs(angDiff(Math.atan2(dx,dz),cam.fyaw))<1.3)){bd=d;best=t;}}
  if(best){pc.face=Math.atan2(best.pos.x-p.x,best.pos.z-p.z);const at=best.pos.clone();best.hit(38);if(best.mark)feelHit(at,'38');}
 }else if(w==='pistol'){
  if(state.pistol<=0)return toast('Out of pistol shot. Refill at the green crate aboard');
  state.pistol--;pc.cool=1.3;pc.swing=1;shoot(45,.1,55,pcWorld().add(new V(0,1.4,0)));
 }else if(w==='musket'){
  if(state.musket<=0)return toast('Out of musket shot. Refill at the green crate aboard');
  state.musket--;pc.cool=2.6;pc.swing=1;shoot(150,pc.zoom?.03:.07,110,pcWorld().add(new V(0,1.5,0)));
 }else if(w==='shovel'){
  pc.cool=.55;pc.swing=1;pc.face=cam.fyaw;
  const d=digs.find(d=>!d.done&&pc.mode==='land'&&Math.hypot(d.x-pc.pos.x,d.z-pc.pos.z)<1.9);
  if(!d){sfx.step();return toast('Nothing buried here. Look for a red X');}
  sfx.dig();d.progress++;debris(new V(d.x,d.y+.2,d.z),12,'#d7bb7c',d.y);
  if(d.progress>=4){d.done=true;d.o.visible=false;const o=chestModel(true);o.position.set(d.x,d.y,d.z);o.scale.setScalar(1.25);scene.add(o);
   chests.push({o,x:d.x,z:d.z,open:0,value:d.quest?30:80,island:d.island,id:d.quest?null:d.id});toast('You unearthed a captain’s chest!');sfx.chest();if(d.quest)questDug();}
 }else if(w==='planks'){
  if(!aboard())return toast('Use planks aboard your ship');
  if(state.hull>=maxHull()&&!holes.length)return toast('The hull is sound');
  if(inFight()){if(planks<=0)return toast('Out of planks until this fight is over');planks--;}
  pc.cool=.8;pc.swing=1;state.hull=Math.min(maxHull(),state.hull+8);const h=holes.pop();if(h)h.parent.remove(h);sfx.wood();debris(pcWorld().add(new V(0,.3,0)),5,'#c99a62');
 }else if(w==='spyglass'){pc.zoom=!pc.zoom;}
}

/* ---------- skeletons guard the treasure ---------- */
const skeletons=[];
const eyeMat=new THREE.MeshBasicMaterial({color:'#ff5a30'});
function makeSkeleton(kind){
 const crypt=kind==='guard'||kind==='warden'||kind==='king';
 const p=person({skin:'#e8e2d0',shirt:crypt?'#8c8678':'#cfc6ae',legs:crypt?'#a9a393':'#d8d0ba',hat:crypt?'#2a2d33':pick(['#3a1f1c','#20242a']),style:crypt?'tricorn':pick(['tricorn','bandana','none'])});
 const ribs=mesh(merge([[box(.36,.045,.05),'#1c1814',M(0,1.34,.205)],[box(.32,.045,.05),'#1c1814',M(0,1.2,.19)],[box(.28,.045,.05),'#1c1814',M(0,1.07,.17)]]));p.body.add(ribs);
 for(const s of [1,-1]){const e=new THREE.Mesh(ball(.042,8),crypt&&typeof cryptEye!=='undefined'?cryptEye:eyeMat);e.position.set(s*.075,1.78,.205);p.body.add(e);}
 const blade=mesh(cutlassGeo,charMat);if(kind==='warden')blade.scale.setScalar(1.35);if(kind!=='king')p.handR.add(blade);
 if(kind==='king'){
  /* a king of the shallows: coral crown, barnacled shoulders, a kelp cape, and a ship's anchor for a weapon */
  const q=[];
  q.push([new THREE.TorusGeometry(.2,.045,6,18),'#d9786a',M(0,1.99,0,Math.PI/2,0,0)]);
  for(let i=0;i<7;i++){const a=i*.8976,h=.16+(i%2)*.1;q.push([new THREE.ConeGeometry(.045,h,5),i%2?'#e8b8a0':'#d9786a',M(Math.sin(a)*.2,2.04+h/2,Math.cos(a)*.2)]);}
  for(const s of [-1,1])for(let k=0;k<9;k++){const a=k*1.3;q.push([new THREE.ConeGeometry(.035+(k%3)*.012,.1+(k%2)*.05,6),'#eee9da',M(s*.3+Math.cos(a)*.08,1.52+Math.sin(a*1.7)*.08,Math.sin(a)*.1)]);}
  for(let k=0;k<12;k++)q.push([new THREE.ConeGeometry(.03,.08,6),'#eee9da',M(Math.sin(k*2.1)*.17,1.05+(k%4)*.12,.2,Math.PI/2,0,0)]);
  p.body.add(mesh(merge(q),charMat));
  p.body.add(mesh(merge([[box(.6,1.15,.05),'#2f5a3c',M(0,1.0,-.25,.1,0,0)],[box(.5,.5,.045),'#3d7048',M(0,.55,-.3,.14,0,0)]]),charMat));
  const a=[[cyl(.035,.035,1.1,8),'#3a3c40',M(0,.1,0)],[cyl(.025,.025,.5,8),'#3a3c40',M(0,.6,0,0,0,Math.PI/2)],[new THREE.TorusGeometry(.26,.04,8,14,Math.PI),'#3a3c40',M(0,-.42,0,0,0,Math.PI)],[new THREE.TorusGeometry(.07,.02,6,10),'#4a4c51',M(0,.66,0)]];
  for(let k=0;k<8;k++)a.push([new THREE.ConeGeometry(.025,.07,6),'#eee9da',M((k%2?-1:1)*.04,-.2+k*.09,.03)]);
  const anchor=mesh(merge(a),charMat);anchor.position.set(0,-.05,.05);anchor.rotation.x=Math.PI/2.4;anchor.scale.setScalar(1.35);p.handR.add(anchor);
 }
 if(kind==='warden'){
  /* a corroded gold crown and a rotted cape */
  p.body.add(mesh(merge([[new THREE.TorusGeometry(.2,.04,6,18),'#b8923a',M(0,1.99,0,Math.PI/2,0,0)],...[0,1,2,3,4].map(i=>{const a=i*1.2566;return [new THREE.ConeGeometry(.04,.14,5),'#b8923a',M(Math.sin(a)*.2,2.09,Math.cos(a)*.2)];})]),charMat));
  p.body.add(mesh(merge([[box(.52,1.0,.04),'#1f3a36',M(0,1.0,-.24,.08,0,0)]]),charMat));
 }
 return p;
}
function placeSkeletons(){
 ISLANDS.forEach((is,i)=>{
  if(is.port||is.tut)return;
  let n=skeletons.filter(s=>s.island===i&&!s.dead&&!s.crypt).length;
  while(n<(i===1?6:4)){
   let spot;for(let k=0;k<40;k++){spot=islandSpot(is,Math.random,.4,.8);if(spot.y>.9&&!colliders.some(c=>Math.hypot(c.x-spot.x,c.z-spot.z)<c.r+.6))break;}
   const p=makeSkeleton();p.g.position.set(spot.x,spot.y,spot.z);scene.add(p.g);
   skeletons.push({p,island:i,x:spot.x,y:spot.y,z:spot.z,hp:100,cool:1,dead:false,face:rand(0,6),wanderT:0,flash:0});n++;
  }
 });
 if(typeof cryptSpawn==='function')cryptSpawn();
 if(typeof fortSpawn==='function')fortSpawn();
}
function hurtSkeleton(s,d){
 s.hp-=d;sfx.bone();debris(new V(s.x,s.y+1.2*(s.h?s.h/1.35:1),s.z),5,'#e8e2d0',s.y);s.cool=Math.max(s.cool,s.boss?.9:.6);s.aggro=true;
 if(s.hp<=0){s.dead=true;debris(new V(s.x,s.y+1,s.z),s.boss?40:18,'#e8e2d0',s.y);explode(new V(s.x,s.y+1,s.z),s.boss?.9:.35);scene.remove(s.p.g);
  skeletons.splice(skeletons.indexOf(s),1);
  if(s.crypt)(s.fort?fortDown:cryptDown)(s);
  else if(s.tut||s.lobby){toast('Skeleton down');}
  else{const pay=(state.loot.skel=(state.loot.skel||0)+1)<=18?5:0;state.coins+=pay;sfx.coin();toast(pay?'Skeleton down  +5 coins':'Skeleton down. Their pockets are empty for now');}
  if(!s.tut&&!s.lobby)questSkeleton();}
}
function updateSkeletons(dt){
 const me_=pcWorld();
 for(const s of skeletons){
  const d=Math.hypot(s.x-me_.x,s.z-me_.z);
  s.p.g.visible=d<120;if(d>120)continue;
  const is=ISLANDS[s.island],sight=s.sight||17;
  /* crypt dwellers stay awake once roused, until you are well clear; they only notice you at their own level */
  const level=!s.crypt||Math.abs(me_.y-s.y)<3.2;
  const chase=pc.mode==='land'&&level&&d<(s.aggro&&s.crypt?sight*1.9:sight);
  if(chase&&!s.aggro){s.aggro=true;s.wakeT=s.crypt?rand(.15,1.1):0;}
  if(!chase&&s.aggro&&(!s.crypt||d>sight*2.2))s.aggro=false;
  let spd=0;
  const reach=s.reach||1.5,rate=s.rate||1.25;
  if(chase){
   s.face=Math.atan2(me_.x-s.x,me_.z-s.z);
   if(s.wakeT>0)s.wakeT-=dt;
   else if(s.slam&&kingSlam(s,dt,d,me_))spd=0;
   else if(d>reach)spd=s.spd||3.3;
   else{s.cool-=dt;if(s.cool<=0){s.cool=rate;hurtPlayer(s.dmg||9);if(s.boss){shake=Math.max(shake,.9);sfx.hit(1);}}}
  }else{
   s.wanderT-=dt;
   if(s.crypt&&Math.hypot(s.x-s.hx,s.z-s.hz)>4.5){s.face=Math.atan2(s.hx-s.x,s.hz-s.z);s.walking=true;s.wanderT=1;}
   else if(s.wanderT<=0){s.wanderT=rand(2,5);s.face=rand(-3.14,3.14);s.walking=Math.random()<.6;}
   if(s.walking)spd=s.crypt?.9:1.1;
  }
  if(spd){
   let nx=s.x+Math.sin(s.face)*spd*dt,nz=s.z+Math.cos(s.face)*spd*dt;
   /* slide around trunks, pillars and each other */
   for(const c of colliders){const dd=Math.hypot(nx-c.x,nz-c.z),R=c.r+.3;if(dd<R&&dd>0){nx=c.x+(nx-c.x)/dd*R;nz=c.z+(nz-c.z)/dd*R;}}
   if(s.crypt)for(const o of skeletons){if(o===s||!o.crypt)continue;const dd=Math.hypot(nx-o.x,nz-o.z);if(dd<.9&&dd>0){nx=o.x+(nx-o.x)/dd*.9;nz=o.z+(nz-o.z)/dd*.9;}}
   const [wx,wz]=collideWalls(nx,nz,.4);const hit=Math.hypot(wx-nx,wz-nz)>.02;nx=wx;nz=wz;
   if(landY(is,nx,nz)>.7){s.x=nx;s.z=nz;if(hit&&!chase)s.face+=2;}else s.face+=2.5;
  }
  s.y=landY(is,s.x,s.z);s.p.g.position.set(s.x,s.y,s.z);s.p.g.rotation.y=s.face;
  walkPose(s.p,spd,dt);
  s.p.armR.rotation.x=chase&&d<reach+.3?-2.2+Math.max(0,s.cool-rate+.45)*4:-.5;
 }
 if(typeof updateCrypt==='function')updateCrypt(dt);
 if(typeof updateFort==='function')updateFort(dt);
 if(typeof updateDuck==='function')updateDuck(dt);
}

/* ---------- sharks ---------- */
const shark={g:new THREE.Group(),active:false,hp:100,a:0,r:14,cool:0};
shark.g.add(mesh(merge([[ball(.7,12),'#53646f',M(0,-.55,0,0,0,0,.8,.75,3)],[new THREE.ConeGeometry(.55,1.15,4),'#46555f',M(0,.45,-.1,-.35,0,0,.18,1,1)],
 [new THREE.ConeGeometry(.5,1,4),'#46555f',M(0,-.2,-2.2,-.7,0,0,.18,1,1)]])));
shark.g.visible=false;scene.add(shark.g);
function hurtShark(d){shark.hp-=d;debris(shark.g.position.clone(),6,'#a3201c');shark.r=16;shark.cool=2;
 if(shark.hp<=0){shark.active=false;shark.g.visible=false;pc.swimT=-30;sfx.coin();toast('Shark driven off');}}
function updateShark(dt){
 if(pc.mode!=='swim'){pc.swimT=Math.min(pc.swimT,0)+(pc.swimT<0?dt:0);if(shark.active){shark.active=false;shark.g.visible=false;}return;}
 if(shoreGap(pc.pos.x,pc.pos.z).gap>14)pc.swimT+=dt;
 if(!shark.active){if(pc.swimT>7){shark.active=true;shark.hp=100;shark.r=18;shark.a=rand(0,6);shark.cool=3;shark.g.visible=true;toast('Shark in the water!');sfx.horn();}return;}
 shark.cool-=dt;
 shark.a+=dt*(.7+6/Math.max(shark.r,4)*.4);
 shark.r=shark.cool>0?Math.min(14,shark.r+dt*3):shark.r-dt*4.5;
 const x=pc.pos.x+Math.sin(shark.a)*shark.r,z=pc.pos.z+Math.cos(shark.a)*shark.r;
 shark.g.position.set(x,seaHeight(x,z,time)-.15,z);shark.g.rotation.y=shark.a+(shark.r<3?Math.PI:Math.PI/2);
 if(Math.random()<dt*10)addWake(x,z,0,0,.5,1.6);
 if(shark.r<1.6&&shark.cool<=0){hurtPlayer(24);shark.cool=4;splash(x,seaHeight(x,z,time),z,.6);sfx.splash(1);}
}
