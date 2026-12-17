'use strict';
/* Bosses of the later seas.
   Ashen Deep, wave 6:  the Cinder Colossus, a lava giant that wades, hurls burning boulders and slams the sea.
   Ashen Deep, wave 15: the Ashen Drake, which circles, spits fire, breathes along a lane and slumps beside you when it misses.
   Black Tide, the flagships: lightning that is called down on your ship while the Hollow Admiral's fleet closes in. */
var B2={active:false,kind:null,name:'',hp:0,max:1,dying:0,state:'',t:0,x:0,z:0,y:0,heading:0,hint:()=>'',fraction:()=>0};
(function(){
 const bm=new THREE.MeshLambertMaterial({vertexColors:true,emissive:'#4a1608'});
 const bm2=new THREE.MeshLambertMaterial({vertexColors:true,emissive:'#3a1008',side:THREE.DoubleSide});
 const hot=new THREE.MeshBasicMaterial({color:new THREE.Color(2.4,1,.25)});
 const hotDim=new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,.5,.12)});
 const RC=['#2b211d','#3b2a22','#241a17','#4a3228'];
 const sc3=(c)=>new THREE.Mesh(c,hot);
 const _v=new V(),_w=new V();
 const dk=()=>hardness(Math.max(1,state.wave+1)).dmg;

 /* ================= the Cinder Colossus ================= */
 const G=new THREE.Group();G.rotation.order='YXZ';G.visible=false;scene.add(G);
 const gArm=[],gCore=new V(0,8.6,5.6);
 {
  const p=[];
  p.push([ball(5.2,18),RC[0],M(0,-1,0,0,0,0,1.15,.9,1)],[ball(6.6,22),RC[1],M(0,8,0,0,0,0,1.1,1.2,.95)]);
  for(let i=0;i<5;i++)p.push([box(3.6,1.3,2.2),RC[i%4],M((i-2)*2.2,12.2-Math.abs(i-2)*.9,-2.4,.4,0,(i-2)*.1)]);
  for(let i=0;i<7;i++)p.push([new THREE.ConeGeometry(1,4,5),RC[2],M((i-3)*1.9,12-Math.abs(i-3)*1.2,-5,-.7,0,0)]);
  for(const s of [1,-1])p.push([ball(3.8,14),RC[3],M(s*8,13.2,0)]);
  p.push([ball(3.4,16),RC[1],M(0,19,.4,0,0,0,1,.95,1.05)],[box(4.6,1.4,2.4),RC[0],M(0,17.4,2.1)]);
  for(const s of [1,-1])p.push([new THREE.ConeGeometry(.6,4.2,6),'#171110',M(s*2.6,21.8,0,0,0,-s*.5)]);
  for(let i=0;i<9;i++)p.push([ball(1.2+(i%3)*.5,6),RC[(i+1)%4],M(Math.cos(i*.7)*5.4,-1.5+(i%2)*.8,Math.sin(i*.7)*5.4,i,i*2,0,1.3,.7,1)]); /* rocks round the waist */
  G.add(mesh(merge(p),bm));
  for(const s of [1,-1]){const e=sc3(ball(.62,10));e.position.set(s*1.35,19.3,3.4);G.add(e);}
  const mouth=sc3(box(3.2,.28,.2));mouth.position.set(0,17.95,3.35);G.add(mouth);
  const core=sc3(ball(2.1,14));core.position.copy(gCore);G.add(core);G.userData.core=core;
  const cg=new THREE.Sprite(new THREE.SpriteMaterial({map:puff,color:'#ff7a28',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.8}));cg.position.copy(gCore);cg.scale.setScalar(11);G.add(cg);G.userData.cg=cg;
  const r=seeded(88);
  for(let i=0;i<26;i++){const x=(r()-.5)*13,y=3+r()*11,q=1-(x/7.4)**2-((y-8)/9.4)**2;if(q<.08)continue;
   const z=6*Math.sqrt(q)*.95+.15,v=new THREE.Mesh(box(.3+r()*.2,1.4+r()*3,.3),hot);v.position.set(x,y,z);v.rotation.set(0,x*.04,r()*3.1);G.add(v);}
  for(const s of [1,-1]){
   const arm=new THREE.Group();arm.position.set(s*8,13.2,0);G.add(arm);
   arm.add(mesh(merge([[cyl(1.6,1.3,6,10),RC[1],M(0,-3,0)]]),bm));
   const el=new THREE.Group();el.position.set(0,-6,0);arm.add(el);
   el.add(mesh(merge([[cyl(1.35,1.8,6,10),RC[0],M(0,-3,0)],[ball(2.7,12),RC[3],M(0,-6.6,0)],[new THREE.ConeGeometry(.5,1.6,5),'#171110',M(0,-8.6,0,Math.PI,0,0)]]),bm));
   const fist=sc3(ball(1.1,8));fist.position.set(0,-6.8,1.8);el.add(fist);
   gArm.push({arm,el,s,tx:.1,tel:.5});
  }
 }
 /* the red ring that shows where the slam will land, and the wave that follows */
 const slamWarn=new THREE.Mesh(new THREE.RingGeometry(.9,1,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ff3b22',transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide}));
 slamWarn.visible=false;slamWarn.frustumCulled=false;scene.add(slamWarn);
 const slamDisc=new THREE.Mesh(new THREE.CircleGeometry(1,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ff3b22',transparent:true,opacity:.14,depthWrite:false}));
 slamDisc.visible=false;slamDisc.frustumCulled=false;scene.add(slamDisc);
 const wave=new THREE.Mesh(new THREE.RingGeometry(.93,1,56).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,1.2,.5),transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide}));
 wave.visible=false;wave.frustumCulled=false;scene.add(wave);
 const SLAM_R=46;

 /* ================= the Ashen Drake ================= */
 const D=new THREE.Group();D.rotation.order='YXZ';D.visible=false;scene.add(D);B2.drakeMesh=D;
 const dWings=[],dTail=[];let dHead,dJaw,dFlame;
 {
  const SC=['#3b0f0a','#4a140d','#2e0b08','#5a1a10'],belly='#c4561f',p=[];
  p.push([ball(3,20),SC[0],M(0,0,0,0,0,0,1,.82,2.5)],[ball(2.4,14),belly,M(0,-.9,.5,0,0,0,.8,.55,2.2)]);
  for(let i=0;i<10;i++)p.push([new THREE.ConeGeometry(.45,1.6,5),SC[2],M(0,2.2,5.6-i*1.3)]);
  for(let i=0;i<5;i++){const t=i/4;p.push([ball(1.7-t*.4,12),SC[i%4],M(0,1.2+t*3.2,6.5+t*4.2,0,0,0,.9,1,1.3)]);}
  for(const s of [1,-1])p.push([cyl(.5,.4,3,6),SC[2],M(s*1.8,-2.2,2.6,0,0,s*.25)],[cyl(.5,.4,3,6),SC[2],M(s*1.8,-2.2,-3.2,0,0,s*.25)]);
  D.add(mesh(merge(p),bm));
  dHead=new THREE.Group();dHead.position.set(0,5.2,11.2);D.add(dHead);
  const hp=[[ball(1.6,14),SC[1],M(0,0,0,0,0,0,.9,.85,1.4)],[ball(1,10),SC[0],M(0,-.15,2,0,0,0,.8,.6,1.3)]];
  for(const s of [1,-1]){hp.push([new THREE.ConeGeometry(.3,2.6,6),'#d8c8a0',M(s*1.1,.9,-1.1,-1.1,0,-s*.35)],[new THREE.ConeGeometry(.2,1.5,6),'#d8c8a0',M(s*1.5,.2,-.6,-1.3,0,-s*.8)],[box(.7,.35,1.4),SC[2],M(s*.8,.75,.8)]);}
  dHead.add(mesh(merge(hp),bm));
  dJaw=new THREE.Group();dJaw.position.set(0,-.55,.9);dHead.add(dJaw);
  const jp=[[ball(1,10),SC[0],M(0,-.1,1.4,0,0,0,.7,.35,1.6)]];for(let k=0;k<4;k++)for(const s of [1,-1])jp.push([new THREE.ConeGeometry(.1,.55,5),'#e8dcc0',M(s*.45,.35,.8+k*.5)]);
  dJaw.add(mesh(merge(jp),bm));
  for(const s of [1,-1]){const e=sc3(ball(.28,8));e.position.set(s*.9,.35,1.1);dHead.add(e);}
  dFlame=new THREE.Sprite(new THREE.SpriteMaterial({map:puff,color:'#ff7a28',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));dFlame.position.set(0,-.4,3.4);dHead.add(dFlame);
  /* tail: a chain of segments that sway */
  let parent=D;for(let i=0;i<10;i++){const g=new THREE.Group();g.position.set(0,i?0:0,i?-2.5:-6.8);parent.add(g);
   const cg=new THREE.ConeGeometry(1.5-i*.13,2.8,7).rotateX(-Math.PI/2);cg.translate(0,0,-1.3);
   g.add(mesh(merge([[cg,SC[i%4],new THREE.Matrix4()]]),bm));
   if(i<9){const sp=new THREE.ConeGeometry(.3,1,4);g.add(mesh(merge([[sp,SC[2],M(0,1.1-i*.07,-1.2)]]),bm));}
   dTail.push(g);parent=g;}
  const tb=new THREE.Mesh(new THREE.ConeGeometry(1.1,2.6,3).rotateX(-Math.PI/2).translate(0,0,-2.4),hotDim);dTail[9].add(tb);
  /* wings */
  for(const s of [1,-1]){
   const W=new THREE.Group();W.position.set(s*2.4,1.4,1.2);D.add(W);
   const P=[[0,0,0],[s*11,3.5,-1.5],[s*22,.5,-6],[s*21,-3,-9],[s*17,-5,-12],[s*12,-6,-12],[s*3,-1.2,-8]];
   const pos=[],col=[],c1=new THREE.Color('#2a0c0a'),c2=new THREE.Color('#7a2a12');
   for(let i=1;i<P.length-1;i++){for(const q of [P[0],P[i],P[i+1]]){pos.push(...q);const c=q===P[0]?c2:c1;col.push(c.r,c.g,c.b);}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
   W.add(new THREE.Mesh(g,bm2));
   const bp=[rod(new V(0,0,0),new V(...P[1]),.4,SC[0],.3),rod(new V(...P[1]),new V(...P[2]),.28,SC[0],.16)];
   for(const k of [3,4,5])bp.push(rod(new V(...P[1]),new V(...P[k]),.16,SC[2],.08));
   W.add(mesh(merge(bp),bm));
   dWings.push({W,s});
  }
 }
 const lane=new THREE.Mesh(new THREE.PlaneGeometry(16,150).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ff3b22',transparent:true,opacity:.35,depthWrite:false}));
 lane.visible=false;lane.frustumCulled=false;scene.add(lane);

 /* ================= lightning for the Hollow Admiral ================= */
 const marks=[0,1,2].map(()=>{const m=new THREE.Mesh(new THREE.RingGeometry(.86,1,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#bff8ff',transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));
  m.visible=false;m.frustumCulled=false;scene.add(m);
  const fill=new THREE.Mesh(new THREE.CircleGeometry(1,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#bff8ff',transparent:true,opacity:.18,depthWrite:false,side:THREE.DoubleSide}));
  fill.position.y=-.02;m.add(fill);return {m,fill,t:0,on:false,x:0,z:0,hit:false};});
 const BOLT_WARN=2.7,boltR=()=>8+shipScale*3;
 const boltMat=new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,2.6,3),transparent:true,opacity:1,depthWrite:false});
 const bolts=[];
 const AD={t:4,ph:1,ev:null};
 function strike(x,z){
  const pts=[[x,0,z]];let cx=x,cz=z;for(let i=1;i<=9;i++){cx+=rand(-3,3);cz+=rand(-3,3);pts.push([cx,i*10,cz]);}
  const ps=[];for(let i=0;i<pts.length-1;i++){const a=new V(...pts[i]),b=new V(...pts[i+1]);ps.push([cyl(.35,.35,a.distanceTo(b),5),'#ffffff',new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),b.clone().sub(a).normalize()),new V(1,1,1))]);}
  const m=new THREE.Mesh(merge(ps),boltMat);m.frustumCulled=false;scene.add(m);bolts.push({m,life:.22});
  env.flash=1;sfx.thunder();splash(x,0,z,3);explode(new V(x,2,z),1.2);
  const d=Math.hypot(state.x-x,state.z-z);shake=Math.max(shake,clamp(1-d/90,0,1)*1.1);
 }

 /* ================= shared ================= */
 const mk=(kind,name,hp)=>{const m=SEAS[state.sea||0].mul;Object.assign(B2,{active:true,kind,name,hp:Math.round(hp*m),max:Math.round(hp*m),dying:0,state:'rise',t:0,phase:1,cool:3,hit:false});};
 B2.fraction=()=>clamp(B2.hp/B2.max,0,1);
 function hurt(d,at,mult){
  if(!B2.active||B2.dying)return;
  const dmg=d*mult;B2.hp-=dmg;sfx.hit(mult>=1?1:.6);debris(at,mult>=1?18:8,'#ff7a28');feelHit(at,String(Math.round(dmg*10)),B2.hp<=0?'kill':'');
  if(B2.hp<=0){B2.hp=0;state.sunk++;B2.dying=.01;B2.state='dying';B2.t=0;slamWarn.visible=slamDisc.visible=wave.visible=lane.visible=false;sinkSlow=2.2;sfx.horn();
   for(const e of enemies)if(alive(e)){e.hp=0;e.sink=.01;}
   banner(B2.kind==='golem'?'The Cinder Colossus falls':'The Ashen Drake falls',B2.kind==='golem'?'The fire in the sea dims':'The sky is quiet');}
 }
 const corePos=()=>{G.updateMatrixWorld();return G.localToWorld(gCore.clone());};
 const headPos=()=>{D.updateMatrixWorld();return dHead.getWorldPosition(new V());};
 window.clearBoss2=function(){B2.active=false;B2.kind=null;G.visible=D.visible=slamWarn.visible=slamDisc.visible=wave.visible=lane.visible=false;dFlame.material.opacity=0;
  for(const m of marks){m.on=false;m.m.visible=false;}for(const b of bolts)scene.remove(b.m);bolts.length=0;AD.t=4;AD.ph=1;};
 window.spawnBoss2=function(kind){
  let a=state.heading+1.2,x=0,z=0;const far=kind==='golem'?70:200;
  for(let i=0;i<14;i++){a=state.heading+1.2+i*.45*(i%2?1:-1);x=state.x+Math.sin(a)*far;z=state.z+Math.cos(a)*far;if(kind!=='golem'||shoreGap(x,z).gap>34)break;}
  if(kind==='golem'){mk('golem','The Cinder Colossus',78);Object.assign(B2,{x,z,y:-30,heading:a+Math.PI,speed:0,slamT:0,throwT:2});G.visible=true;
   banner('The Cinder Colossus','Wave '+finalWave()+'. Shoot the glowing core. Sail out of the red ring when it slams');}
  else{mk('drake','The Ashen Drake',125);Object.assign(B2,{x,z,y:40,heading:a+Math.PI,speed:22,a,ram:null});D.visible=true;
   banner('The Ashen Drake','Wave '+finalWave()+'. Shoot its head. Keep out of the red lane when it dives');}
  sfx.horn();sfx.thunder();shake=1.4;
 };
 B2.hint=()=>B2.kind==='golem'?(B2.state==='warn'?'It is about to slam. Get out of the red ring!':B2.state==='kneel'?'It is kneeling! Hit the glowing core for double damage.':'Shoot the glowing core in its chest. The body takes little.'):
  (B2.state==='warn'?'It is diving. Get out of the red lane!':B2.state==='perch'?'It has landed beside you. Hit its head for double damage!':B2.state==='breath'?'Keep out of the flames.':'Shoot the head when it passes. Body and wing hits count for less.');
 window.boss2Targets=function(list){
  if(!B2.active||B2.dying)return;
  if(B2.kind==='golem'){const c=corePos();list.push({pos:c,hit:d=>hurt(d/70,c.clone(),B2.state==='kneel'?2:1)});}
  else{const h=headPos(),t=Math.hypot(h.x-state.x,h.z-state.z)/SPEED,sp=B2.state==='perch'?0:(B2.speed||0)*.85;D.updateMatrixWorld();const c=D.localToWorld(new V(0,0,0));const ap=c.clone().lerp(h,.5);ap.x+=Math.sin(B2.heading)*sp*t;ap.z+=Math.cos(B2.heading)*sp*t;list.push({pos:ap,hit:d=>hurt(d/70,h.clone(),B2.state==='perch'?2:1)});}
 };
 window.boss2BallHit=function(p,dmg){
  if(!B2.active||B2.dying)return false;
  if(B2.kind==='golem'){
   const c=corePos();if(p.distanceTo(c)<3.6){hurt(dmg,p.clone(),B2.state==='kneel'?2:1);explode(p.clone(),1);return true;}
   const t=G.localToWorld(new V(0,8,0)),hd=G.localToWorld(new V(0,19,.4));
   if(p.distanceTo(hd)<3.8||p.distanceTo(t)<8.2){hurt(dmg,p.clone(),.35);explode(p.clone(),.7);return true;}
  }else{
   const h=headPos();if(p.distanceTo(h)<5.2){hurt(dmg,p.clone(),B2.state==='perch'?2:1);explode(p.clone(),1);return true;}
   D.updateMatrixWorld();const b=D.localToWorld(new V(0,0,0)),wl=D.localToWorld(new V(9,1,0)),wr=D.localToWorld(new V(-9,1,0));if(p.distanceTo(b)<9.5||p.distanceTo(wl)<6||p.distanceTo(wr)<6){hurt(dmg,p.clone(),.6);explode(p.clone(),.8);return true;}
  }
  return false;
 };

 /* ---- fire thrown at the ship ---- */
 function lob(from,scale,dmg){
  const v=SPEED*.72,sv=shipVel(),dist=Math.hypot(state.x-from.x,state.z-from.z),lead=dist/v*.8;
  const tx=state.x+sv.x*lead,tz=state.z+sv.z*lead,ad=Math.hypot(tx-from.x,tz-from.z),el=solveElev(ad,1.4-from.y,v),base=Math.atan2(tx-from.x,tz-from.z)+rand(-.03,.03);
  const b=addBall(from,new V(Math.sin(base)*Math.cos(el)*v,Math.sin(el)*v,Math.cos(base)*Math.cos(el)*v),'foe',dmg*dk(),false,'fire');b.cause='fire';b.o.scale.setScalar(scale);b.life=8;
 }

 /* ================= behaviour ================= */
 function updateGolem(dt){
  const k=B2,sx=state.x-k.x,sz=state.z-k.z,sd=Math.hypot(sx,sz)||1,face=Math.atan2(sx,sz);
  const f=k.hp/k.max,ph=f>.6?1:f>.3?2:3;
  if(ph>k.phase){k.phase=ph;shake=1.2;sfx.thunder();banner(ph===2?'The Colossus roars':'The Colossus burns white','It throws faster'+(ph===3?' and slams harder':''));}
  let bob=0,arms=[.1,.1];const walk=(tx,tz,sp)=>{const d=Math.hypot(tx-k.x,tz-k.z)||1;k.speed+=(Math.min(sp,d*.8)-k.speed)*Math.min(1,dt*2);k.x+=(tx-k.x)/d*k.speed*dt;k.z+=(tz-k.z)/d*k.speed*dt;};
  const keep=(r)=>{const a=Math.atan2(k.x-state.x,k.z-state.z);walk(state.x+Math.sin(a+.25)*r,state.z+Math.cos(a+.25)*r,7);};
  if(k.state==='rise'){k.y=lerp(-30,0,smooth(0,3.2,k.t));arms=[1.2,1.2];if(k.t>3.4){k.state='wade';k.t=0;k.slamT=7;k.throwT=1.5;}}
  else if(k.state==='wade'){
   k.y=Math.sin(time*1.4)*.4;keep(62);k.throwT-=dt;k.slamT-=dt;bob=Math.sin(time*2.2)*.5;
   if(k.throwT<=0&&sd<130){k.throwT=[0,3.6,2.8,2.2][k.phase];k.shots=k.phase;k.shotT=0;k.armT=.7;}
   if(k.shots>0){k.shotT-=dt;arms=[-2.4,-2.2];if(k.shotT<=0){k.shots--;k.shotT=.5;const i=Math.floor(Math.random()*2);G.updateMatrixWorld();lob(G.localToWorld(new V(gArm[i].s*8,24,4)),3.6,6.5);sfx.cannon(.9);}}
   else arms=[.2+Math.sin(time*2)*.2,.2-Math.sin(time*2)*.2];
   if(k.slamT<=0&&!k.shots){k.state='close';k.t=0;}
  }
  else if(k.state==='close'){k.y=Math.sin(time*1.4)*.4;walk(state.x-Math.sin(face)*30,state.z-Math.cos(face)*30,12);arms=[-1.6,-1.6];if(k.t>3||sd<42){k.state='warn';k.t=0;k.speed=0;sfx.horn();toast('It is about to slam! Sail out of the red ring');}}
  else if(k.state==='warn'){
   k.y=Math.sin(time*1.4)*.2;const u=clamp(k.t/2.4,0,1);arms=[-3.0*smooth(0,1,u),-3.0*smooth(0,1,u)];
   slamWarn.visible=slamDisc.visible=true;slamWarn.position.set(k.x,.5,k.z);slamDisc.position.set(k.x,.45,k.z);slamWarn.scale.setScalar(SLAM_R);slamDisc.scale.setScalar(SLAM_R);
   slamWarn.material.opacity=.3+.3*Math.abs(Math.sin(k.t*8));
   if(k.t>2.4){k.state='slam';k.t=0;k.hit=false;slamWarn.visible=slamDisc.visible=false;wave.visible=true;sfx.thunder();shake=2;for(let i=0;i<30;i++)splash(k.x+rand(-18,18),0,k.z+rand(-18,18),2);}
  }
  else if(k.state==='slam'){
   k.y=0;arms=[.9,.9];const R=6+k.t*30;wave.position.set(k.x,.6,k.z);wave.scale.setScalar(R);wave.material.opacity=Math.max(0,.9*(1-R/(SLAM_R+14)));
   if(!k.hit){const d=Math.hypot(state.x-k.x,state.z-k.z);if(Math.abs(d-R)<7&&d<SLAM_R+8){k.hit=true;hitShip({dmg:26*dk(),cause:'shockwave'},new V(state.x,2,state.z));shake=2;toast('The wave struck your ship!');}}
   for(let i=0;i<3;i++){const a=rand(0,6.28);splash(k.x+Math.cos(a)*R,.2,k.z+Math.sin(a)*R,.8);}
   if(R>SLAM_R+14){wave.visible=false;k.state='kneel';k.t=0;toast('It is kneeling. Hit the glowing core!');}
  }
  else if(k.state==='kneel'){k.y=-4+Math.sin(time*5)*.2;arms=[.5,.5];if(Math.random()<dt*9)spark(G.localToWorld(new V(rand(-3,3),12,6)),new V(0,2,0),'#ffe070',.7,.6,.2,0,1);if(k.t>5.2){k.state='wade';k.t=0;k.slamT=[0,9,7,5.5][k.phase];k.throwT=1.2;}}
  else if(k.state==='dying'){k.dying+=dt;k.y=-k.dying*6;arms=[1.2,1.2];if(Math.random()<dt*12)explode(G.localToWorld(new V(rand(-6,6),rand(2,18),rand(-4,4))),rand(.8,1.8));
   if(k.dying>5){banner('The Colossus is gone','The sea is quiet');clearBoss2();return;}}
  {const g=shoreGap(k.x,k.z);if(g.gap<24){const dx=k.x-g.is.x,dz=k.z-g.is.z,l=Math.hypot(dx,dz)||1,m=(24-g.gap)*Math.min(1,dt*5);k.x+=dx/l*m;k.z+=dz/l*m;}}
  /* never wade through the ship */
  if(k.state!=='dying'){const min=26,d=Math.hypot(state.x-k.x,state.z-k.z);if(d<min&&d>0){k.x-=(state.x-k.x)/d*(min-d)*Math.min(1,dt*3);k.z-=(state.z-k.z)/d*(min-d)*Math.min(1,dt*3);}}
  G.position.set(k.x,seaHeight(k.x,k.z,time)+k.y+bob,k.z);
  G.rotation.y+=angDiff(face,G.rotation.y)*Math.min(1,dt*(k.state==='warn'?2:2.5));
  gArm.forEach((a,i)=>{a.tx=arms[i]??arms[0];a.arm.rotation.x+=(-a.tx-a.arm.rotation.x)*Math.min(1,dt*6)*(a.tx<0?1:1);a.el.rotation.x+=((a.tx<-1?-.6:-.3)-a.el.rotation.x)*Math.min(1,dt*5);});
  /* the core pulses; it shines whiter when exposed */
  const e=k.state==='kneel'?1:.5+.25*Math.sin(time*4);G.userData.cg.material.opacity=.5+e*.5;G.userData.cg.scale.setScalar(9+e*6);
  if(k.speed>1&&k.y>-3&&Math.random()<dt*10)addWake(k.x+rand(-5,5),k.z+rand(-5,5),0,0,2,2.5);
  if(Math.random()<dt*7)spark(G.localToWorld(new V(rand(-5,5),rand(2,14),rand(-4,5))),new V(rand(-1,1),rand(1,4),rand(-1,1)),'#ff8a28',rand(.6,1.4),.5,.1,1,1);
  if(Math.random()<dt*2.4)emit(G.localToWorld(new V(rand(-3,3),21,0)),new V(rand(-1,1),rand(3,6),rand(-1,1)),'#2b2320',5,3,14,-.3,.6);
 }

 function updateDrake(dt){
  const k=B2,sx=state.x-k.x,sz=state.z-k.z,sd=Math.hypot(sx,sz)||1;
  const f=k.hp/k.max,ph=f>.66?1:f>.33?2:3;
  if(ph>k.phase&&k.state!=='dying'){k.phase=ph;shake=1.2;sfx.thunder();planks=PLANKS;
   if(ph===2)banner('The Drake is enraged','It will dive and breathe fire. Watch for the red lane. Planks restocked');
   else{banner('The Drake’s fury','Cinder raiders answer its roar. Planks restocked');
    for(const s of [1,-1]){const a=state.heading+s*1.9,e=spawnEnemy('eraider',state.x+Math.sin(a)*115,state.z+Math.cos(a)*115,a+Math.PI);e.hp=e.max=Math.round(e.max*hardness(finalWave()).hp);e.name='Cinder raider';}}
   k.cool=1.5;}
  const fwd=()=>_v.set(Math.sin(k.heading),0,Math.cos(k.heading));
  let alt=20,wing=3.2,pitch=0,roll=0,jaw=.1,flame=0;
  const fly=(tx,tz,sp,dt,turn=1.6)=>{const want=Math.atan2(tx-k.x,tz-k.z),dif=angDiff(want,k.heading);k.heading+=clamp(dif,-turn*dt,turn*dt);k.speed+=(sp-k.speed)*Math.min(1,dt*1.5);k.x+=Math.sin(k.heading)*k.speed*dt;k.z+=Math.cos(k.heading)*k.speed*dt;roll=clamp(-dif*.9,-.6,.6);};
  const circle=(R,sp)=>{const a=Math.atan2(k.x-state.x,k.z-state.z)+sp/R*1.3;fly(state.x+Math.sin(a)*R,state.z+Math.cos(a)*R,sp,dt);};
  if(k.state==='rise'){ /* comes in high from far off */
   alt=lerp(40,13,smooth(0,4,k.t));circle(54,22);wing=2.6;if(k.t>4.2){k.state='circle';k.t=0;k.cool=2.5;}}
  else if(k.state==='circle'){
   alt=11+Math.sin(time*.9)*2;circle(50,[0,17,20,23][k.phase]);k.cool-=dt;
   if(k.cool<=0){const r=Math.random();if(k.phase>1&&r<(k.phase===3?.55:.42))aimLane();else{k.state='spit';k.t=0;k.shots=2+k.phase;k.shotT=1.1;}}}
  else if(k.state==='spit'){
   alt=8.5;circle(44,9);pitch=-.18;jaw=.7;flame=clamp(k.t/1.1,0,1);
   k.shotT-=dt;if(k.shotT<=0&&k.shots>0){k.shots--;k.shotT=.5;lob(headPos(),1.8,5.8);sfx.cannon(.9);for(let i=0;i<10;i++)spark(headPos(),new V(rand(-3,3),rand(-1,4),rand(-3,3)),pick(['#ff8a28','#ffd060']),rand(.4,.9),.8,.2,2,1);}
   if(k.shots<=0&&k.t>3.2){k.t=0;if(Math.random()<(k.phase===1?.55:.3)){k.state='perch';k.cool=2.5;toast('The Drake lands to rest! Hit its head!');}else{k.state='circle';k.cool=[0,3.8,3,2.4][k.phase];}}}
  else if(k.state==='warn'){
   alt=15;circle(58,16);jaw=.5;flame=.4+.4*Math.abs(Math.sin(k.t*9));lane.visible=true;lane.material.opacity=.22+.2*Math.abs(Math.sin(k.t*9));
   if(k.t>(k.phase===3?1.8:2.3)){k.state='breath';k.t=0;const r=k.ram;k.x=r.x0;k.z=r.z0;k.heading=r.a;k.speed=40;k.hit=false;k.fireT=0;sfx.thunder();}}
  else if(k.state==='breath'){
   const r=k.ram,u=clamp(k.t/3.4,0,1);k.x=lerp(r.x0,r.x1,u);k.z=lerp(r.z0,r.z1,u);k.heading=r.a;
   alt=lerp(18,10,smooth(0,.3,u));pitch=.22;jaw=.9;flame=1;lane.material.opacity=.3*(1-u);wing=1.4;
   const h=headPos(),F=fwd();
   for(let i=0;i<6;i++){const sp=rand(18,34),spread=.17;spark(h,new V(F.x*sp+rand(-1,1)*sp*spread,rand(-5,-1)-sp*.12,F.z*sp+rand(-1,1)*sp*spread),pick(['#ff8a28','#ffd060','#ff4a18']),rand(.5,.9),1.4,.5,0,.9,.1);}
   k.fireT-=dt;
   if(k.fireT<=0){const rx=state.x-k.x,rz=state.z-k.z,along=rx*F.x+rz*F.z,lat=Math.abs(rx*F.z-rz*F.x);
    if(along>2&&along<52&&lat<3+along*.22+shipScale*1.5){k.fireT=.45;hitShip({dmg:6*dk(),cause:'dragonfire'},new V(state.x,2.5,state.z));hurtA=Math.max(hurtA,.4);if(aboard())hurtPlayer(4);}}
   if(u>=1){lane.visible=false;k.state='perch';k.t=0;k.cool=2.5;if(!k.hit)toast('It overshot and landed! Hit its head!');}}
  else if(k.state==='perch'){
   const l=new V(Math.cos(state.heading),0,-Math.sin(state.heading)),s=Math.sign(-sx*l.x-sz*l.z)||1,dist=27+4*shipScale;
   {const tx=state.x+l.x*s*dist,tz=state.z+l.z*s*dist,dd=Math.hypot(tx-k.x,tz-k.z);fly(tx,tz,Math.min(46,Math.abs(state.speed||0)+dd*.9),dt,2.6);} /* keeps pace beside the ship */alt=lerp(alt,4,.1)+0;alt=4+Math.sin(time*5)*.5;wing=1.1;jaw=.55;pitch=.12;
   if(Math.random()<dt*10)spark(headPos().clone().add(new V(rand(-2,2),rand(1,3),rand(-2,2))),new V(0,1,0),'#ffe070',.7,.6,.2,0,1);
   if(k.t>7.5){k.state='circle';k.t=0;k.cool=1.8;}}
  else if(k.state==='dying'){
   k.dying+=dt;alt=Math.max(1.5,20-k.dying*6);roll=Math.sin(k.dying*3)*.9;pitch=.5;wing=5;fly(k.x+Math.sin(k.heading)*30,k.z+Math.cos(k.heading)*30,14,dt,.5);
   if(Math.random()<dt*16)explode(D.localToWorld(new V(rand(-8,8),rand(-1,3),rand(-6,6))),rand(.7,1.6));
   if(k.dying>3.5){k.y=-(k.dying-3.5)*5;}
   if(k.dying>6){explode(new V(k.x,2,k.z),2.5);clearBoss2();winGame();return;}}
  if(k.state!=='dying'&&k.state!=='breath'){const min=22+3*shipScale,d=Math.hypot(state.x-k.x,state.z-k.z);if(d<min&&d>0&&k.state!=='perch'){k.x-=(state.x-k.x)/d*(min-d)*Math.min(1,dt*3);k.z-=(state.z-k.z)/d*(min-d)*Math.min(1,dt*3);}}
  /* fly over islands rather than through them */
  if(k.state!=='dying'){const sg=shoreGap(k.x,k.z);if(sg.gap<6&&!sg.is.ph){const gy=groundHeight(sg.is,k.x,k.z);alt=Math.max(alt,gy+9);}}
  k.y+=((k.state==='dying'&&k.dying>3.5?k.y:alt)-k.y)*Math.min(1,dt*(k.state==='breath'?10:2.2));
  D.position.set(k.x,(k.state==='dying'&&k.dying>3.5?k.y:seaHeight(k.x,k.z,time)+k.y),k.z);
  D.rotation.y=k.heading;D.rotation.x+=(pitch-D.rotation.x)*Math.min(1,dt*3);D.rotation.z+=(roll-D.rotation.z)*Math.min(1,dt*3);
  const flap=Math.sin(time*wing*2.2);dWings.forEach(w=>{w.W.rotation.z=w.s*(.15+flap*.55);w.W.rotation.x=-flap*.1;});
  dTail.forEach((g,i)=>{g.rotation.y=Math.sin(time*2.2-i*.55)*.16;g.rotation.x=Math.sin(time*1.7-i*.4)*.05;});
  dJaw.rotation.x+=(jaw-dJaw.rotation.x)*Math.min(1,dt*6);dFlame.material.opacity=flame*.55;dFlame.scale.setScalar(2+flame*4);
  if(k.y<8&&Math.random()<dt*8)addWake(k.x+rand(-4,4),k.z+rand(-4,4),0,0,2,2.5);
 }
 function aimLane(){
  const k=B2,sv=shipVel(),x=state.x+sv.x*2.8,z=state.z+sv.z*2.8,a=Math.atan2(x-k.x,z-k.z)+rand(-.5,.5),h=70;
  k.ram={a,x0:x-Math.sin(a)*h,z0:z-Math.cos(a)*h,x1:x+Math.sin(a)*h,z1:z+Math.cos(a)*h};
  const r=k.ram;lane.position.set((r.x0+r.x1)/2,.5,(r.z0+r.z1)/2);lane.rotation.y=a;
  k.state='warn';k.t=0;sfx.horn();toast('It is diving! Turn out of the red lane');
 }

 /* ================= the Hollow Admiral and the Reaper's Bride ================= */
 function updateAdmiral(dt){
  const e=enemies.find(q=>alive(q)&&q.t.admiral);
  for(const b of bolts)b.life-=dt;
  for(let i=bolts.length-1;i>=0;i--)if(bolts[i].life<=0){scene.remove(bolts[i].m);bolts.splice(i,1);}
  for(const m of marks)if(m.on){m.t+=dt;const u=Math.min(1,m.t/BOLT_WARN),R=boltR();m.m.position.set(m.x,.5,m.z);m.m.scale.setScalar(R);
   m.fill.scale.setScalar(Math.max(.01,u));m.m.material.opacity=.45+.45*Math.abs(Math.sin(m.t*(4+u*14)));
   if(m.t>BOLT_WARN){m.on=false;m.m.visible=false;strike(m.x,m.z);if(Math.hypot(state.x-m.x,state.z-m.z)<R){hitShip({dmg:11*dk(),cause:'lightning'},new V(state.x,3,state.z));toast('Struck by lightning!');}}}
  if(!e)return;
  const f=e.hp/e.max,ph=f>.66?1:f>.33?2:3;
  if(ph>AD.ph){AD.ph=ph;sfx.thunder();shake=1.2;planks=PLANKS;
   banner(ph===2?'The Admiral calls his fleet':'The Admiral rages','Skeleton raiders rise from the deep. Planks restocked');
   for(const s of [1,-1]){const a=state.heading+s*1.9,q=spawnEnemy('braider',state.x+Math.sin(a)*115,state.z+Math.cos(a)*115,a+Math.PI);q.hp=q.max=Math.round(q.max*hardness(finalWave()).hp);q.name='Drowned crew';}}
  AD.t-=dt;
  if(AD.t<=0){AD.t=[0,7,5.6,4.4][AD.ph];const n=AD.ph;
   /* one ring on the ship's current spot (keep sailing to leave it), the rest scattered around but never stacked on it */
   for(let i=0;i<n;i++){const m=marks.find(q=>!q.on);if(!m)break;
    if(!i){m.x=state.x;m.z=state.z;}else{const a=rand(0,Math.PI*2),d=rand(26,46);m.x=state.x+Math.sin(a)*d;m.z=state.z+Math.cos(a)*d;}
    m.t=0;m.on=true;m.m.visible=true;}
   if(Math.random()<.5)toast('Lightning! Keep moving');sfx.horn();}
 }
 window.updateBoss2=function(dt){
  updateAdmiral(dt);
  if(!B2.active)return;
  B2.t+=dt;
  if(B2.kind==='golem')updateGolem(dt);else updateDrake(dt);
 };
})();
