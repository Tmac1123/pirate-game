/* ---------- the tutorial: a little cay of its own, far from your real world ---------- */
const TUT_ISLE=ISLANDS[5];
Object.assign(TUTW,{on:false,kind:'new',i:0,hold:0,props:[],gates:[],raider:null,skel:null,chest:null,target:null,smashed:0,turnT:0,slowT:0,done:false,steps:[]});
const TUT_BEACON=(()=>{
 const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:'#ffd870',transparent:true,opacity:.28,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
 g.add(new THREE.Mesh(new THREE.CylinderGeometry(.6,.6,60,12,1,true),m).translateY(30));
 const r=new THREE.Mesh(new THREE.RingGeometry(3.4,4.1,36).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffe6a0',transparent:true,opacity:.75,depthWrite:false,side:THREE.DoubleSide}));r.position.y=.35;g.add(r);
 g.visible=false;scene.add(g);return g;
})();
const tutSea=(x,z)=>seaHeight(x,z,time);
function tutSpot(dist,side,safe){ /* open water relative to the ship: dist ahead-ish, side -1/1 abeam */
 for(let k=0;k<12;k++){const a=state.heading+side*(1.1+k*.12),x=state.x+Math.sin(a)*dist,z=state.z+Math.cos(a)*dist;
  if(shoreGap(x,z).gap>(safe||24))return {x,z};}
 return {x:state.x-Math.sin(state.heading)*dist,z:state.z-Math.cos(state.heading)*dist};
}
function tutAdd(o){scene.add(o);TUTW.props.push(o);return o;}
function tutGate(x,z){
 const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:'#ffd870',transparent:true,opacity:.9,depthWrite:false});
 const ring=new THREE.Mesh(new THREE.TorusGeometry(6,.35,8,40).rotateX(Math.PI/2),m);ring.position.y=.4;g.add(ring);
 for(const s of [-1,1]){const post=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,7,8),new THREE.MeshLambertMaterial({color:'#c8231c'}));post.position.set(s*6,3,0);g.add(post);}
 g.position.set(x,0,z);tutAdd(g);return {g,x,z,hit:false};
}
const TUT_STEPS=[
 {t:'Raise your sails',d:'You have the wheel. Press W to set sail.',ok:()=>state.sail>0},
 {t:'Steer through the gates',d:'Hold A or D to turn. Sail through the three gold rings.',
  on(){const h=state.heading,f=[Math.sin(h),Math.cos(h)],l=[f[1],-f[0]];
   TUTW.gates=[[50,0],[95,-14],[140,-34]].map(([a,s])=>tutGate(state.x+f[0]*a+l[0]*s,state.z+f[1]*a+l[1]*s));},
  ok:()=>TUTW.gates.every(g=>g.hit),tgt:()=>TUTW.gates.find(g=>!g.hit)},
 {t:'Smash the barrels',d:'Q fires the left side, E the right. Turn your side to a barrel and fire. Smash two.',
  on(){TUTW.smashed=0;for(const [d,s] of [[46,-1],[58,-1],[52,1],[66,1]]){const p=tutSpot(d,s,26),o=mesh(barrelGeo,wood);tutAdd(o);const b={o,x:p.x,z:p.z,dead:0,tut:1};barrels.push(b);TUTW.props.push({tutBarrel:b});}},
  ok:()=>TUTW.smashed>=2,tgt:()=>barrels.find(b=>b.tut&&!b.dead)},
 {t:'Take focus',d:'Hold C or the middle mouse button to slow time and line up a shot.',ok:()=>TUTW.slowT>.7},
 {t:'Sink the raider',d:'An old raider drifts nearby. She will not fire back. Turn your side to her and fire until she sinks.',
  on(){const p=tutSpot(75,-1,34),e=spawnEnemy('raider',p.x,p.z,rand(0,6));e.hp=e.max=4;e.idle=true;e.tut=true;e.home={x:p.x,z:p.z};e.reward=0;TUTW.raider=e;},
  ok:()=>TUTW.raider&&!alive(TUTW.raider),tgt:()=>TUTW.raider&&alive(TUTW.raider)?TUTW.raider:null},
 {t:'Make for the beach',d:'Steer to the gold marker on the island. When you are close, press F to leave the wheel. She drops anchor.',
  on(){const a=Math.atan2(state.z-TUT_ISLE.z,state.x-TUT_ISLE.x),R=coast(TUT_ISLE,a)+22;TUTW.beach={x:TUT_ISLE.x+Math.cos(a)*R,z:TUT_ISLE.z+Math.sin(a)*R,a};},
  ok:()=>pc.mode==='deck'&&shoreGap(state.x,state.z).gap<42,tgt:()=>TUTW.beach},
 {t:'Swim ashore',d:'Press Space to jump overboard, then swim to the beach and walk out of the water.',ok:()=>pc.mode==='land'&&shoreGap(pc.pos.x,pc.pos.z).gap<-4,
  tgt:()=>({x:TUT_ISLE.x+Math.cos(TUTW.beach.a)*(coast(TUT_ISLE,TUTW.beach.a)-7),z:TUT_ISLE.z+Math.sin(TUTW.beach.a)*(coast(TUT_ISLE,TUTW.beach.a)-7)})},
 {t:'Open the chest',d:'Walk to the chest and press F.',on(){tutIsland();},ok:()=>TUTW.chest&&TUTW.chest.open>0,tgt:()=>TUTW.chest&&!TUTW.chest.open?TUTW.chest:null},
 {t:'Win a sword fight',d:'A skeleton guards the hill. Click to slash with your cutlass. Keep moving and it will miss more.',on(){setWeapon(0);},ok:()=>TUTW.skel&&TUTW.skel.dead,tgt:()=>TUTW.skel&&!TUTW.skel.dead?TUTW.skel:null},
];
function tutIsland(){
 const is=TUT_ISLE,a=TUTW.beach.a;
 const cs={x:is.x+Math.cos(a)*coast(is,a)*.58,z:is.z+Math.sin(a)*coast(is,a)*.58};cs.y=landY(is,cs.x,cs.z);
 const o=chestModel(false);o.position.set(cs.x,cs.y,cs.z);scene.add(o);TUTW.props.push(o);
 TUTW.chest={o,x:cs.x,z:cs.z,open:0,value:25,island:5,id:null};chests.push(TUTW.chest);
 const sa=a+.7,sx=is.x+Math.cos(sa)*coast(is,sa)*.42,sz=is.z+Math.sin(sa)*coast(is,sa)*.42;
 const p=makeSkeleton();p.g.position.set(sx,landY(is,sx,sz),sz);scene.add(p.g);
 const s={p,island:5,x:sx,y:landY(is,sx,sz),z:sz,hp:40,cool:1.5,dead:false,face:rand(0,6),wanderT:0,flash:0,dmg:3,rate:1.8,sight:12,tut:true};skeletons.push(s);TUTW.skel=s;
}
function startTutorial(kind){
 if(PARTY.on)return;
 const T=TUTW;endTutorialProps();
 Object.assign(T,{on:true,kind,i:-1,hold:0,done:false,smashed:0,turnT:0,slowT:0,raider:null,skel:null,chest:null,target:null,beach:null});
 if(boarded){freeBoarded();swing=null;rope.visible=false;}
 Object.assign(state,{coins:0,wave:0,sunk:0,chests:0,tier:0,fleet:{0:1},up:{},crew:{},ammo:'round',quest:null,loot:{got:{}},pistol:24,musket:12,won:false,sea:0,tut:-1});
 const cx=TUT_ISLE.x,cz=TUT_ISLE.z;
 setShip();state.hull=maxHull();state.hp=100;state.x=cx-230;state.z=cz+8;state.heading=Math.PI/2;state.speed=0;state.sail=0;
 clearKraken();clearLevi();while(enemies.length)removeEnemy(enemies[0]);
 balls.forEach(b=>scene.remove(b.o));balls.length=0;waveActive=false;reload.q=reload.e=1;
 while(skeletons.length)scene.remove(skeletons.pop().p.g);
 holes.forEach(h=>h.parent.remove(h));holes.length=0;
 if(typeof DUCK!=='undefined')DUCK.where=null;
 env.day=.3;env.storm=0;takeHelm();cam.pitch=.38;cam.yaw=0;setWeapon(0);setMode('play');
 banner('Cutlass Cay','A quiet corner of the sea to learn the ropes. Hold T to skip');
 tutNext();
}
function tutNext(){
 const T=TUTW;T.i++;T.target=null;TUT_BEACON.visible=false;
 if(T.i>=TUT_STEPS.length){T.done=true;sfx.chest();banner('You know the ropes','Off to Port Haven, captain');setTimeout(()=>endTutorial(false),2600);return;}
 const s=TUT_STEPS[T.i];if(s.on)s.on();
}
function endTutorialProps(){
 const T=TUTW;
 for(const o of T.props){if(o.tutBarrel){const i=barrels.indexOf(o.tutBarrel);if(i>=0)barrels.splice(i,1);}else scene.remove(o);}
 T.props=[];T.gates=[];
 for(let i=barrels.length-1;i>=0;i--)if(barrels[i].tut)barrels.splice(i,1);
 const ci=chests.indexOf(T.chest);if(ci>=0)chests.splice(ci,1);
 if(T.raider&&enemies.includes(T.raider))removeEnemy(T.raider);
 for(let i=skeletons.length-1;i>=0;i--)if(skeletons[i].tut){scene.remove(skeletons[i].p.g);skeletons.splice(i,1);}
 T.raider=T.skel=T.chest=null;TUT_BEACON.visible=false;
}
function endTutorial(skipped){
 const T=TUTW;if(!T.on)return;T.on=false;endTutorialProps();
 const fresh=T.kind==='new';
 balls.forEach(b=>scene.remove(b.o));balls.length=0;
 newGame(!fresh);
 if(fresh){state.coins+=skipped?0:30;if(!skipped){save();}}
 toast(skipped?'Tutorial skipped. How to play is in the pause menu':fresh?'+30 coins for finishing the tutorial':'Welcome back, captain');
 if(fresh)save();
}
function updateTutorial(dt){
 const T=TUTW;if(!T.on||mode!=='play')return;
 /* hold T to skip */
 const bar=$('skipHold');
 if(keys.KeyT){T.hold+=dt;bar.hidden=false;$('skipFill').style.width=Math.min(100,T.hold/1.2*100)+'%';if(T.hold>=1.2){bar.hidden=true;T.hold=0;endTutorial(true);return;}}
 else{T.hold=0;bar.hidden=true;}
 state.hp=Math.max(state.hp,40);state.hull=Math.max(state.hull,40);
 if(pc.mode==='helm'&&(keys.KeyA||keys.KeyD||keys.ArrowLeft||keys.ArrowRight))T.turnT+=dt;
 if(focus.on)T.slowT+=dt;
 if(T.done)return;
 const s=TUT_STEPS[T.i];if(!s)return;
 for(const g of T.gates)if(!g.hit&&Math.hypot(g.x-state.x,g.z-state.z)<7.5){g.hit=true;sfx.coin();toast('Gate '+T.gates.filter(q=>q.hit).length+' of '+T.gates.length);}
 for(const g of T.gates){g.g.position.y=tutSea(g.x,g.z)*.6;g.g.children[0].material.opacity=g.hit?.25:.9;}
 const tg=s.tgt&&s.tgt();T.target=tg?{x:tg.x,z:tg.z}:null;
 if(tg){const y=tg.y!==undefined?tg.y:(tg.o&&tg.o.position.y)||tutSea(tg.x,tg.z);TUT_BEACON.position.set(tg.x,Math.max(y,tutSea(tg.x,tg.z)),tg.z);TUT_BEACON.rotation.y+=dt;TUT_BEACON.visible=true;TUT_BEACON.scale.setScalar(tg===T.raider||tg===T.skel?.6:1);}
 else TUT_BEACON.visible=false;
 if(s.ok()){sfx.coin();tutNext();}
}
/* what the goal panel shows */
TUTW.lesson=()=>{const s=TUT_STEPS[TUTW.i];return s?[s.t,s.d]:['Well done','You know the ropes'];};
TUTW.extra=()=>'Step '+Math.min(TUTW.i+1,TUT_STEPS.length)+' of '+TUT_STEPS.length+' · hold T to skip';
