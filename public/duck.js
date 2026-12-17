'use strict';
/* Perry's grave on Gull Cay. One coin of tribute and a duck waddles out and keeps you company, on land, in the water and on your ship. */

/* ---------- the grave ---------- */
const GRAVE=(()=>{
 const best=GRAVE_SITE,yaw=Math.atan2(Math.cos(best.a),Math.sin(best.a)),ox=Math.sin(yaw),oz=Math.cos(yaw);
 return {x:best.x,z:best.z,y:best.y,yaw,ox,oz,tx:best.x+ox*1.5,tz:best.z+oz*1.5};
})();
{
 const g=new THREE.Group(),p=[],r=seeded(1337);
 g.position.set(GRAVE.x,GRAVE.y-.03,GRAVE.z);g.rotation.y=GRAVE.yaw;
 /* the stone: a slab with a rounded head on a worn plinth, leaning a little */
 const st=new THREE.Group();st.rotation.set(-.03,0,.035);
 st.add(mesh(merge([[box(1.15,1.35,.26),'#9d9a92',M(0,.85,0)],[cyl(.575,.575,.26,26),'#9d9a92',M(0,1.525,0,Math.PI/2,0,0)],[box(1.45,.2,.62),'#85827a',M(0,.1,.02)],
  [ball(.13,8),'#5f7a46',M(.6,.12,.2,0,0,0,1.4,.7,1)],[ball(.1,8),'#5f7a46',M(-.62,.1,.22,0,0,0,1.3,.7,1)]]),mat));
 /* the lettering is carved: a pale lip above a dark cut */
 const c=document.createElement('canvas');c.width=256;c.height=320;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';
 const line=(t,y,size,w)=>{x.font='700 '+size+'px Cinzel,Georgia,serif';x.fillStyle='rgba(235,232,222,.55)';x.fillText(t,128-1,y-1.5,w);x.fillStyle='rgba(52,49,43,.92)';x.fillText(t,128,y,w);};
 x.strokeStyle='rgba(52,49,43,.8)';x.lineWidth=5;x.beginPath();x.moveTo(128,40);x.lineTo(128,78);x.moveTo(112,54);x.lineTo(144,54);x.stroke();
 line('HERE LIES',118,26,200);line('PERRY',178,50,214);line('HE DIED.',244,30,190);
 x.strokeStyle='rgba(52,49,43,.5)';x.lineWidth=3;x.beginPath();x.moveTo(60,272);x.lineTo(196,272);x.stroke();
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 const face=new THREE.Mesh(new THREE.PlaneGeometry(1.0,1.25),new THREE.MeshLambertMaterial({map:tex,transparent:true}));face.position.set(0,.98,.135);st.add(face);
 g.add(st);
 /* the mound in front, grassed over, with wildflowers */
 p.push([ball(1,16),'#55422c',M(0,.03,1.3,0,0,0,.62,.2,1.1)],[ball(1,14),'#4f7a38',M(0,.07,1.3,0,0,0,.68,.17,1.18)]);
 for(let i=0;i<14;i++){const a=r()*6.28,rd=r()*.6,fx=Math.cos(a)*rd*.9,fz=1.3+Math.sin(a)*rd*1.6,hgt=.2+r()*.2;
  p.push([cyl(.012,.012,hgt,5),'#4a7a35',M(fx,.1+hgt/2,fz)],[ball(.045,8),['#f2efe6','#e8c23a','#9a5fbf','#d96a6a','#f2efe6'][i%5],M(fx,.12+hgt,fz)]);}
 for(let i=0;i<9;i++){const a=r()*6.28;p.push([new THREE.ConeGeometry(.05,.3,4),'#5f8f40',M(Math.cos(a)*.95,.14,1.3+Math.sin(a)*1.5,(r()-.5)*.4,0,(r()-.5)*.4)]);}
 /* a lantern on a stake, for the nights */
 p.push([cyl(.03,.04,.9,6),'#3a2416',M(.85,.45,.55)],[box(.2,.04,.2),'#2d2a27',M(.85,.93,.55)],[box(.2,.04,.2),'#2d2a27',M(.85,1.15,.55)]);
 g.add(mesh(merge(p),mat));
 scene.add(g);
 lamp(g,.85,1.04,.55,.25);
 colliders.push({x:GRAVE.x,z:GRAVE.z,r:.75});
}
function graveInteraction(p){
 if(Math.hypot(p.x-GRAVE.tx,p.z-GRAVE.tz)>2.6||Math.abs(p.y-GRAVE.y)>3)return null;
 if(WARD.duck)return {text:'Rename your duck',act:openDuckName};
 return {text:'Pay tribute to Perry (1 coin)',act:payTribute};
}
function openDuckName(){$('dnInput').value=WARD.duckName||'';setMode('duckname');setTimeout(()=>$('dnInput').focus(),60);}
$('dnDone').onclick=()=>{const n=$('dnInput').value.replace(/[^\w '’-]/g,'').trim().slice(0,14);WARD.duckName=n||'Duck';saveWard();duckTag();setMode('play');toast(WARD.duckName+' quacks happily');duckQuack();};
$('dnInput').addEventListener('keydown',e=>{if(e.code==='Enter')$('dnDone').onclick();});
function duckTag(){
 const D=DUCK;if(!D.built)return;if(D.tag){D.g.remove(D.tag);D.tag.material.map.dispose();}
 const s=nameTag(WARD.duckName||'Duck');s.scale.set(1.5,.375,1);s.position.set(0,.95,0);D.tag=s;D.g.add(s);
}
function duckHat(){
 const D=DUCK;if(!D.built)return;if(D.hat){D.neck.remove(D.hat);}
 const id=WARD.eq.duck||'none';if(id==='none'){D.hat=null;return;}
 const p=[],hy=.43;
 if(id==='bandana')p.push([new THREE.TorusGeometry(.146,.03,6,18),'#a1312a',M(0,.345,.06,Math.PI/2+.25,0,0)],[box(.07,.05,.05),'#a1312a',M(0,.31,-.1,0,0,0)],[box(.03,.09,.03),'#a1312a',M(.03,.26,-.13,0,0,.4)]);
 else if(id==='flowers'){for(let i=0;i<9;i++){const a=i*.698;p.push([ball(.035,6),['#e8c23a','#d96a6a','#f2efe6'][i%3],M(Math.sin(a)*.14,.395,.06+Math.cos(a)*.14)],[ball(.022,5),'#5f8f40',M(Math.sin(a+.35)*.14,.39,.06+Math.cos(a+.35)*.14)]);}}
 else if(id==='tricorn')p.push([cyl(.21,.21,.022,3),'#1b1b1f',M(0,hy-.01,.06,0,.52,0,.75,.75,.75)],[cyl(.105,.12,.075,12),'#1b1b1f',M(0,hy+.04,.06)],[new THREE.TorusGeometry(.115,.012,5,14),'#d9b45a',M(0,hy+.02,.06,Math.PI/2,0,0)]);
 else if(id==='captain')p.push([cyl(.22,.22,.024,3),'#8f2630',M(0,hy-.01,.06,0,.52,0,.75,.75,.75)],[cyl(.11,.125,.085,12),'#8f2630',M(0,hy+.045,.06)],[new THREE.TorusGeometry(.12,.014,5,14),'#d9b45a',M(0,hy+.02,.06,Math.PI/2,0,0)],[ball(.04,6),'#efe6d2',M(.12,hy+.07,.04,0,0,0,.6,1.8,.6)]);
 else if(id==='hunter')p.push([cyl(.2,.2,.02,18),'#6b4a2c',M(0,hy-.015,.06)],[cyl(.105,.125,.1,14),'#7a5535',M(0,hy+.04,.06)],[cyl(.11,.13,.03,14),'#b8452c',M(0,hy+.015,.06)],[box(.012,.06,.1),'#e8e2d0',M(.1,hy+.09,.02,0,0,-.5)],[ball(.018,6),'#d9a648',M(-.12,hy+.01,.16)]);
 else if(id==='crown'){p.push([new THREE.TorusGeometry(.12,.022,6,18),'#b8923a',M(0,.41,.06,Math.PI/2,0,0)]);for(let i=0;i<5;i++){const a=i*1.2566;p.push([new THREE.ConeGeometry(.03,.09,5),'#b8923a',M(Math.sin(a)*.12,.46,.06+Math.cos(a)*.12)]);}}
 D.hat=mesh(merge(p),charMat);D.neck.add(D.hat);
}
function payTribute(){
 if(WARD.duck)return;
 if(state.coins<1)return toast('Perry asks for one coin, and your purse is empty');
 state.coins--;WARD.duck=1;saveWard();save();sfx.coin();
 const at=new V(GRAVE.tx,GRAVE.y+.3,GRAVE.tz);
 for(let i=0;i<26;i++)spark(at,new V(rand(-1.6,1.6),rand(1.5,4.5),rand(-1.6,1.6)),pick(['#f2efe6','#e8c23a','#9a5fbf','#d96a6a']),rand(.9,1.6),.4,.07,3,.9);
 banner('Tribute paid','A duck waddles out from behind the headstone');
 DUCK.g.visible=false;duckPlace(GRAVE.x-GRAVE.ox*.2,GRAVE.z-GRAVE.oz*.2);DUCK.emerge=1.1;setTimeout(openDuckName,1700);
 setTimeout(()=>{if(WARD.duck)duckQuack();},650);
}

/* ---------- the duck ---------- */
const DUCK={g:new THREE.Group(),built:false,where:null,x:0,y:0,z:0,face:0,ph:0,spd:0,t:0,act:'idle',actT:2,still:0,quackT:14,sit:0,sleep:0,findT:50,dig:false,nx:.1,ny:0,wing:0,bill:0,tailW:0,startle:0,emerge:0,stuck:0,swimming:false,hop:0,hopV:0};
const NEST={x:-1.25,z:-3.45};
const nest=new THREE.Group();
function buildDuck(){
 const g=DUCK.g,mk=(parts,parent)=>{const o=mesh(merge(parts),charMat);parent.add(o);return o;};
 const body=new THREE.Group();body.position.y=.3;g.add(body);DUCK.body=body;
 mk([[ball(.3,18),'#a39e92',M(0,0,0,0,0,0,.95,.76,1.6)],[ball(.22,14),'#7a4a33',M(0,-.01,.3,0,0,0,1,1,1.05)],[ball(.19,12),'#34343a',M(0,0,-.42,0,0,0,1,.8,1.1)],
  [ball(.27,14),'#8c8574',M(0,.09,-.05,0,0,0,.95,.42,1.35)],[ball(.2,12),'#ebe7da',M(0,-.09,-.08,0,0,0,1.2,.5,1.9)]],body);
 /* tail */
 const tail=new THREE.Group();tail.position.set(0,.05,-.5);body.add(tail);DUCK.tailG=tail;
 mk([[new THREE.ConeGeometry(.1,.3,6),'#2a2a30',M(0,.08,-.1,-1.25,0,0)],[new THREE.ConeGeometry(.07,.2,5),'#6a665c',M(0,.1,-.12,-1.5,0,0)],[ball(.05,8),'#2a2a30',M(0,.2,-.2,0,0,0,.6,1.4,1)]],tail);
 /* wings pivot at the shoulder */
 DUCK.wing_=[];
 for(const s of [1,-1]){
  const w=new THREE.Group();w.position.set(s*.2,.14,-.02);body.add(w);
  mk([[ball(1,12),'#8c8574',M(s*.05,-.06,-.1,.08,0,0,.04,.15,.32)],[ball(1,8),'#3d6fb5',M(s*.075,-.085,-.2,.08,0,0,.03,.04,.13)],[ball(1,8),'#f2efe6',M(s*.075,-.085,-.32,.08,0,0,.03,.035,.05)]],w);
  w.userData.s=s;DUCK.wing_.push(w);
 }
 /* neck and head */
 const neck=new THREE.Group();neck.position.set(0,.12,.38);body.add(neck);DUCK.neck=neck;
 mk([[cyl(.07,.1,.27,10),'#1f6b47',M(0,.14,.02,.1,0,0)],[new THREE.TorusGeometry(.1,.027,6,16),'#f2efe6',M(0,.04,.02,Math.PI/2,0,0)],
  [ball(.145,18),'#1f6b47',M(0,.3,.06,0,0,0,1,.95,1.1)],[ball(.03,8),'#0b0a09',M(.115,.325,.1)],[ball(.03,8),'#0b0a09',M(-.115,.325,.1)],
  [ball(.011,6),'#ffffff',M(.123,.335,.115)],[ball(.011,6),'#ffffff',M(-.123,.335,.115)],
  [ball(.075,12),'#d9ad2a',M(0,.285,.25,0,0,0,1.25,.34,2)],[ball(.014,6),'#7a5a14',M(.03,.3,.32)],[ball(.014,6),'#7a5a14',M(-.03,.3,.32)]],neck);
 const jaw=new THREE.Group();jaw.position.set(0,.27,.15);neck.add(jaw);DUCK.jaw=jaw;
 mk([[ball(.07,12),'#c89c22',M(0,-.005,.09,0,0,0,1.15,.25,1.7)]],jaw);
 /* legs */
 DUCK.legs=[];
 for(const s of [1,-1]){
  const l=new THREE.Group();l.position.set(s*.12,.13,.06);g.add(l);
  mk([[cyl(.022,.022,.13,6),'#d9852a',M(0,-.055,0)],[new THREE.ConeGeometry(.12,.28,3),'#d9852a',M(0,-.105,.1,Math.PI/2,0,0,1,1,.22)]],l);DUCK.legs.push(l);
 }
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;}});
 /* the nest beside the wheel: a straw ring and a folded cloth */
 mk([[new THREE.TorusGeometry(.42,.11,7,22),'#c9a45a',M(0,.1,0,Math.PI/2,0,0,1,1,1.1)],[new THREE.TorusGeometry(.36,.08,7,22),'#b8934a',M(0,.16,0,Math.PI/2,0,0,1,1,.8)],[cyl(.34,.34,.07,18),'#2f5266',M(0,.08,0)],[box(.3,.04,.22),'#d8cbb0',M(.12,.14,-.08,0,.4,0)]],nest);
 DUCK.built=true;duckTag();duckHat();
}
function duckGround(x,z){
 if(onDock(x,z)&&pc.mode==='land'&&pc.pos.y>DOCK.y-.9)return {y:DOCK.y,swim:false};
 const g=terrainY(x,z),sea=seaHeight(x,z,time);
 const h=insideOf(x,z);if(h&&g>-5)return {y:(h.fy===undefined?GY:h.fy)+.05,swim:false};
 if(g>sea-.25)return {y:g,swim:false};
 return {y:sea,swim:true};
}
/* put the duck on the ground at x,z, in the world */
function duckPlace(x,z){
 if(!DUCK.built)buildDuck();
 const D=DUCK;scene.add(D.g);D.g.scale.setScalar(1);D.where='world';D.x=x;D.z=z;D.y=duckGround(x,z).y;D.g.visible=true;D.stuck=0;
}
function duckQuack(){
 DUCK.act='quack';DUCK.actT=.9;DUCK.quackT=rand(16,30);
 const d=Math.hypot(DUCK.g.getWorldPosition(new V()).x-camera.position.x,DUCK.g.getWorldPosition(new V()).z-camera.position.z);
 sfx.quack(clamp(1.3-d/26,.25,1));
}
function duckStartle(){const D=DUCK;if(!WARD.duck||!D.built)return;D.startle=1;D.hopV=2.6;D.act='idle';D.actT=1;if(Math.random()<.35)setTimeout(()=>{if(mode==='play')duckQuack();},380);}
function updateDuck(dt){
 const D=DUCK;
 if(!WARD.duck){if(D.built){D.g.visible=false;nest.visible=false;}return;}
 if(!D.built)buildDuck();
 D.t+=dt;D.findT-=dt;
 const onShip=pc.mode==='deck'||pc.mode==='helm'||pc.mode==='board';
 if(nest.parent!==player){player.add(nest);}
 nest.visible=true;nest.scale.setScalar(.8/shipScale);nest.position.set(NEST.x,deckY(NEST.z)+.02,NEST.z);
 D.g.visible=true;
 /* moving between the ship and the world */
 if(D.where===null)duckPlace(pcWorld().x,pcWorld().z);
 if(onShip&&D.where!=='ship'){
  player.updateMatrixWorld();const l=player.worldToLocal(new V(D.x,D.y,D.z));
  const near=Math.hypot(l.x,l.z)<10&&D.where==='world'&&D.emerge<=0;
  player.add(D.g);D.g.scale.setScalar(1/shipScale);D.where='ship';
  if(!near||Math.abs(l.x)>4||l.z<-6||l.z>6){D.x=NEST.x;D.z=NEST.z;featherPuff(D.g,player.localToWorld(new V(NEST.x,deckY(NEST.z)+.3,NEST.z)));}
  else{D.x=clamp(l.x,-1.6,1.6);D.z=clamp(l.z,-5.2,5);D.hopV=3;}
  D.y=deckY(D.z);D.face=angDiff(D.face,state.heading);
 }else if(!onShip&&D.where==='ship'){
  player.updateMatrixWorld();const w=player.localToWorld(new V(D.x,D.y,D.z));
  scene.add(D.g);D.g.scale.setScalar(1);D.where='world';D.x=w.x;D.y=w.y;D.z=w.z;D.face+=state.heading;D.hopV=3.2;
 }
 /* where does it want to be */
 let tx,tz,close=.9,maxS=9;
 const ship=D.where==='ship',sc=ship?shipScale:1;
 if(ship){
  if(pc.mode==='deck'){const fl=angDiff(pc.face,state.heading);tx=pc.x-Math.sin(fl)*1.5-Math.cos(fl)*.6;tz=pc.z-Math.cos(fl)*1.5+Math.sin(fl)*.6;close=.7;}
  else{tx=NEST.x;tz=NEST.z;close=.12;}
  tz=clamp(tz,-5.2,5);const wd=Math.max(.2,halfW(tz)-.55);tx=clamp(tx,-wd,wd);maxS=5.5;
 }else{
  const P=pcWorld();tx=P.x-Math.sin(pc.face)*1.0-Math.cos(pc.face)*1.25;tz=P.z-Math.cos(pc.face)*1.0+Math.sin(pc.face)*1.25;
  if(Math.hypot(P.x-D.x,P.z-D.z)>38)duckPlace(P.x-Math.sin(pc.face)*2,P.z-Math.cos(pc.face)*2),featherPuff(D.g,D.g.position);
 }
 const dx=tx-D.x,dz=tz-D.z,dd=Math.hypot(dx,dz);
 let spd=0;
 if(D.emerge>0){D.emerge-=dt;D.g.scale.setScalar(ship?1/shipScale:(.35+.65*Math.min(1,(1.1-D.emerge)/.6)));spd=2.4;D.face+=angDiff(GRAVE.yaw,D.face)*Math.min(1,dt*5);}
 else if(dd>close+(D.moving?0:.5)){spd=Math.min(maxS*(ship?1:1),1.4+dd*2.4);D.moving=true;}
 else D.moving=false;
 if(D.emerge<=0&&spd>0.01){const want=Math.atan2(dx,dz);D.face+=angDiff(want,ship?D.face:D.face)*Math.min(1,dt*9);}
 D.spd+=(spd-D.spd)*Math.min(1,dt*8);
 /* step */
 if(D.spd>.02){
  let nx=D.x+Math.sin(D.face)*D.spd*dt/sc,nz=D.z+Math.cos(D.face)*D.spd*dt/sc;
  if(ship){
   for(const [bx,bz,r] of deckBlocks()){const d=Math.hypot(nx-bx,nz-bz);if(d<r+.12&&d>0){nx=bx+(nx-bx)/d*(r+.12);nz=bz+(nz-bz)/d*(r+.12);}}
   nz=clamp(nz,-5.4,5.1);const w=Math.max(.15,halfW(nz)-.4);nx=clamp(nx,-w,w);
  }else{
   for(const c of colliders){const d=Math.hypot(nx-c.x,nz-c.z),R=c.r+.22;if(d<R&&d>0){nx=c.x+(nx-c.x)/d*R;nz=c.z+(nz-c.z)/d*R;}}
   [nx,nz]=collideWalls(nx,nz,.24);
  }
  const moved=Math.hypot(nx-D.x,nz-D.z);D.stuck=moved<D.spd*dt*.2/sc?D.stuck+dt:0;D.x=nx;D.z=nz;
  if(D.stuck>2.6&&!ship){const P=pcWorld();duckPlace(P.x-Math.sin(pc.face)*2.2,P.z-Math.cos(pc.face)*2.2);featherPuff(D.g,D.g.position);}
 }
 /* height: dry land, water, or the deck */
 let swim=false,gy;
 if(ship)gy=deckY(D.z);
 else{const g=duckGround(D.x,D.z);gy=g.y;swim=g.swim;}
 if(D.hop>0||D.hopV>0){D.hopV-=dt*14;D.hop=Math.max(0,D.hop+D.hopV*dt);if(D.hop===0&&D.hopV<0)D.hopV=0;}
 D.y+= (gy-D.y)*Math.min(1,dt*(swim?6:16));
 D.swimming=swim;
 D.g.position.set(D.x,D.y+D.hop,D.z);
 if(ship&&D.emerge<=0)D.g.scale.setScalar(1/shipScale);
 D.g.rotation.set(0,D.face,0);
 /* ---- behaviour while it is not travelling ---- */
 const idle=D.spd<.3&&D.emerge<=0&&!D.startle;
 const playerStill=pc.mode==='land'||pc.mode==='deck'?!(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD):true;
 D.still=idle&&playerStill?D.still+dt:0;
 D.quackT-=dt;
 if(D.quackT<=0&&D.act!=='quack'&&mode==='play'){duckQuack();}
 D.actT-=dt;
 if(D.act==='quack'&&D.actT<=0){D.act='idle';D.actT=1.5;}
 else if(!idle||swim){if(D.act!=='quack'){D.act='idle';D.sit=Math.max(0,D.sit-dt*4);}}
 else if(D.actT<=0){
  if(D.dig){D.dig=false;duckFind();}
  if(D.still>9&&!swim&&!ship||(ship&&pc.mode==='helm'&&D.still>4)){D.act='sit';D.actT=rand(6,12);}
  else if(!ship&&!swim&&D.findT<=0&&(state.loot.duck||0)<3&&D.still>2&&pc.mode==='land'){D.act='peck';D.dig=true;D.actT=2.8;D.findT=rand(80,140);D.look=0;}
  else{const r=Math.random();D.act=r<.3?'look':r<.58?'peck':r<.74?'preen':r<.84?'flap':'idle';D.actT=D.act==='peck'?2.4:D.act==='preen'?3.2:D.act==='flap'?1.4:rand(1.4,3);D.look=rand(-1.1,1.1);}
 }
 if(D.act==='sit'&&!idle){D.act='idle';D.actT=1;}
 D.startle=Math.max(0,D.startle-dt*2);
 D.sit+=((D.act==='sit'?1:0)-D.sit)*Math.min(1,dt*3.5);
 D.sleep+=((D.act==='sit'&&D.sit>.9&&D.still>16?1:0)-D.sleep)*Math.min(1,dt*1.5);
 /* ---- pose ---- */
 const run=clamp((D.spd-3)/5,0,1),walk=clamp(D.spd/3,0,1);
 D.ph+=dt*(swim?5+D.spd*1.6:6+D.spd*3.1);
 const sp=Math.sin(D.ph),cp=Math.cos(D.ph);
 const body=D.body,k=Math.min(1,dt*12);
 let tn=.42+run*.5,ty=0,tw=0,tb=0,tt=0;
 const a=D.act,at=D.actT;
 if(a==='look'){ty=D.look;tn=.3;}
 else if(a==='peck'){const c=Math.max(0,Math.sin(D.t*9));tn=.45+c*1.15;}
 else if(a==='preen'){ty=2.5;tn=.9+Math.sin(D.t*7)*.12;}
 else if(a==='flap'){tw=1;tn=.05;tt=1;}
 else if(a==='quack'){tn=-.05;tb=Math.max(0,Math.sin(D.t*26))*1;tt=1;}
 else if(a==='sit'){tn=D.sleep>.5?1.0:.3;ty=D.sleep>.5?2.9:Math.sin(D.t*.7)*.5;}
 if(D.startle>0){tn=-.15;tw=Math.max(tw,D.startle*.8);}
 if(D.emerge>0){tw=Math.max(tw,.5+Math.sin(D.t*30)*.3);}
 if(run>.3||D.hop>.05)tw=Math.max(tw,run*.45+(D.hop>.05?.7:0));
 if(swim){tn=.2+Math.sin(D.t*1.6)*.06;}
 else tn+=sp*.1*walk;
 D.nx+=(tn-D.nx)*k;D.ny+=(ty-D.ny)*Math.min(1,dt*8);
 D.wing+=(tw-D.wing)*Math.min(1,dt*(tw>D.wing?14:6));D.bill+=(tb-D.bill)*Math.min(1,dt*30);D.tailW+=(tt-D.tailW)*Math.min(1,dt*10);
 D.neck.rotation.set(D.nx,D.ny,0);
 D.neck.position.y=.12-D.sit*.03;
 D.jaw.rotation.x=D.bill*.55;
 D.tailG.rotation.y=Math.sin(D.t*16)*.45*D.tailW;D.tailG.rotation.x=Math.sin(D.t*3)*.04+(swim?-.1:0);
 const flap=Math.sin(D.t*(D.act==='flap'||D.hop>.05||D.emerge>0?34:run>.3?22:10));
 for(const w of D.wing_){const s=w.userData.s;w.rotation.z=s*(.05+D.wing*(.75+flap*.5));w.rotation.x=-D.wing*.15;}
 /* body: waddle, bob, sit, and ride the swell when swimming */
 const lift=swim?.17:.3-D.sit*.14;
 body.position.y=lift+Math.abs(sp)*.03*walk*(1+run)+(swim?Math.sin(D.t*2.3)*.015:0);
 body.rotation.z=sp*.17*walk*(1-D.sit)+(swim?Math.sin(D.t*1.9)*.03:0);
 body.rotation.x=run*.12-D.sleep*.05;
 body.position.x=sp*.02*walk;
 if(swim&&!ship){
  const f=seaHeight(D.x+Math.sin(D.face)*.5,D.z+Math.cos(D.face)*.5,time),b=seaHeight(D.x-Math.sin(D.face)*.5,D.z-Math.cos(D.face)*.5,time);
  D.g.rotation.x=clamp(Math.atan2(b-f,1)*.9,-.4,.4);
  if(D.spd>.5&&Math.random()<dt*7)addWake(D.x,D.z,-Math.sin(D.face)*.3,-Math.cos(D.face)*.3,.28,1.4);
  else if(Math.random()<dt*.7)ripple(D.x,D.z,.5);
 }
 for(let i=0;i<2;i++){const l=D.legs[i],s=i?-1:1,ph=swim?Math.sin(D.ph*.8+i*Math.PI)*.5:sp*s*.95*walk;
  l.rotation.x=ph;l.position.y=.12+Math.max(0,cp*s*walk)*.045;l.scale.setScalar(Math.max(.01,1-D.sit));l.visible=D.sit<.92;}
}
function duckFind(){
 const n=1+(Math.random()<.4?1:0),at=DUCK.g.getWorldPosition(new V());
 state.loot.duck=(state.loot.duck||0)+1;state.coins+=n;sfx.coin();
 for(let i=0;i<8;i++)spark(at.clone().add(new V(0,.4,.5)),new V(rand(-1,1),rand(1.5,3),rand(-1,1)),'#ffd860',rand(.5,.9),.35,.07,3,.9);
 toast((WARD.duckName||'Your duck')+' dug up '+n+(n===1?' coin':' coins'));save();
}
function featherPuff(parent,pos){for(let i=0;i<8;i++)spark(pos.clone().add(new V(0,.3,0)),new V(rand(-1.2,1.2),rand(.6,2.2),rand(-1.2,1.2)),'#f2efe6',rand(.5,.9),.3,.06,3,.7);}
