'use strict';
/* leviathan: the last wave. It circles and spits, dives and rams, and ends in a fury */
const LEVI_HP=215,LR=84,LS=14,LSEG=1.18,LFIN=LR*3,HS=1.5;
const levi={active:false,hp:0,max:LEVI_HP,x:0,z:0,y:-14,heading:0,speed:0,state:'rise',t:0,a:0,cool:5,phase:1,depth:1,dying:0,
 trail:[],pts:Array.from({length:LR+1},()=>new V()),ram:null,jaw:0};

/* ---------- the body: one tube rebuilt along the path the head has swum ---------- */
const leviBody=(()=>{
 const g=new THREE.BufferGeometry(),n=(LR+1)*LS,col=new Float32Array((n+LFIN)*3),ind=[];
 const top=C('#12463f'),stripe=C('#1d6a5a'),side=C('#2a7f6a'),belly=C('#d9d3a0'),fin=C('#c9482f'),finTip=C('#ffb24a');
 for(let i=0;i<=LR;i++)for(let j=0;j<LS;j++){
  /* j=0 is the underside */
  const f=Math.cos(j/LS*Math.PI*2),c=f>.6?belly:f>0?side:(i%5<2?stripe:top);col.set([c.r,c.g,c.b],(i*LS+j)*3);
  if(i<LR){const a=i*LS+j,b=i*LS+(j+1)%LS,d=a+LS,e=b+LS;ind.push(a,b,d,b,e,d);}
 }
 for(let i=0;i<LR;i++){const at=n+i*3;col.set([fin.r,fin.g,fin.b,finTip.r,finTip.g,finTip.b,fin.r,fin.g,fin.b],at*3);ind.push(at,at+1,at+2);}
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array((n+LFIN)*3),3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(ind);
 const o=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:'#04211c'}));
 o.castShadow=true;o.frustumCulled=false;o.visible=false;scene.add(o);return o;
})();
const leviRadius=i=>{const s=i/LR;return s<.12?lerp(2.9,3.8,s/.12):lerp(3.8,.25,Math.pow((s-.12)/.88,1.15));};

/* ---------- the head ---------- */
const leviHead=new THREE.Group();leviHead.rotation.order='YXZ';leviHead.scale.setScalar(HS);leviHead.visible=false;scene.add(leviHead);
const leviJaw=new THREE.Group();leviJaw.position.set(0,-.5,-.6);leviHead.add(leviJaw);
{
 const skin='#17564c',dark='#0f3b35',pale='#d9d3a0',horn='#e8dcb8',red='#c9482f';
 const p=[[ball(2.5,28),skin,M(0,.35,0,0,0,0,1,.85,1.2)],[ball(1.8,24),skin,M(0,.3,3,0,0,0,.95,.55,1.75)],[ball(1,20),dark,M(0,.55,5.2,0,0,0,1.15,.6,1.2)]];
 for(const s of [1,-1]){
  p.push([ball(.9,18),dark,M(s*1.45,1.5,1.3,0,0,0,.9,.6,1.3)]);
  p.push([new THREE.ConeGeometry(.55,3.6,10),horn,M(s*1.35,2.5,-1.6,-1.15,0,-s*.3)],[new THREE.ConeGeometry(.32,2.2,8),horn,M(s*2.15,1.3,-1.5,-1.35,0,-s*.75)]);
  for(let k=0;k<4;k++)p.push([new THREE.ConeGeometry(.16,1.15-k*.1,8),horn,M(s*(1.35-k*.2),-.45,2.6+k*.95,Math.PI,0,0)]);
  for(let k=0;k<3;k++)p.push([new THREE.ConeGeometry(.9,2.8-k*.5,3),red,M(s*(2.3-k*.1),.5-k*.55,-.7-k*.4,-1.7,0,-s*(1.1+k*.3),.14,1,1)]);
  p.push([ball(.2,10),'#06201c',M(s*.55,.95,5.9)]);
 }
 for(let k=0;k<4;k++)p.push([new THREE.ConeGeometry(.5,1.8-k*.25,4),red,M(0,2.5-k*.3,.6-k*.9,-.6,0,0,.2,1,1)]);
 leviHead.add(mesh(merge(p)));
 const j=[[ball(1.55,22),dark,M(0,-.55,2.7,0,0,0,.95,.36,2)],[ball(1.35,18),'#7a1f26',M(0,-.28,2.6,0,0,0,.85,.15,1.9)],[ball(1.2,16),pale,M(0,-.9,1.2,0,0,0,1.2,.5,1.4)]];
 for(const s of [1,-1])for(let k=0;k<4;k++)j.push([new THREE.ConeGeometry(.14,.9,8),horn,M(s*(1.1-k*.18),.05,2.9+k*.8)]);
 leviJaw.add(mesh(merge(j)));
 const eye=new THREE.MeshBasicMaterial({color:'#ffb01e'}),slit=new THREE.MeshBasicMaterial({color:'#1a0300'});
 for(const s of [1,-1]){const e=new THREE.Mesh(ball(.55,20),eye);e.position.set(s*1.75,1.05,2.1);e.scale.set(.75,.7,1);const i=new THREE.Mesh(ball(.16,12),slit);i.position.set(s*2.15,1.05,2.3);i.scale.set(.5,2.2,.8);leviHead.add(e,i);}
}
const leviCharge=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTexture(),color:'#59ff9a',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));
leviCharge.position.set(0,-.4,6);leviHead.add(leviCharge);
/* the red water that shows where it will ram */
const RAM_LEN=104,RAM_W=13;
const leviLane=new THREE.Mesh(new THREE.PlaneGeometry(RAM_W,RAM_LEN,6,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ff3b22',transparent:true,opacity:.4,depthWrite:false}));
const leviLaneBase=leviLane.geometry.attributes.position.array.slice();
leviLane.visible=false;leviLane.frustumCulled=false;scene.add(leviLane);
function shapeLane(r){
 const p=leviLane.geometry.attributes.position,s=Math.sin(r.a),c=Math.cos(r.a),mx=(r.x0+r.x1)/2,mz=(r.z0+r.z1)/2;
 for(let i=0;i<p.count;i++){const lx=leviLaneBase[i*3],lz=leviLaneBase[i*3+2],x=mx+lx*c+lz*s,z=mz-lx*s+lz*c;p.setXYZ(i,x,seaHeight(x,z,time)+.35,z);}
 p.needsUpdate=true;
}

/* ---------- coming and going ---------- */
const leviAngleFromShip=()=>Math.atan2(levi.x-state.x,levi.z-state.z);
function spawnLevi(){
 const a=state.heading+1.2,x=state.x+Math.sin(a)*46,z=state.z+Math.cos(a)*46;
 const lhp=Math.round(LEVI_HP*SEAS[state.sea||0].mul);Object.assign(levi,{active:true,hp:lhp,max:lhp,x,z,y:-14,heading:a+Math.PI/2,speed:11,state:'rise',t:0,a,cool:4,phase:1,depth:1,dying:0,ram:null,jaw:0});
 levi.trail=[];for(let i=0;i<=140;i++){const b=a-i/46;levi.trail.push([state.x+Math.sin(b)*46,state.z+Math.cos(b)*46]);}
 leviBody.visible=leviHead.visible=true;shapeLevi();
 sfx.horn();sfx.thunder();banner(state.sea?'The Elder Leviathan':'The Leviathan','Wave '+finalWave()+'. Strike its head when it rears up');shake=1.4;
}
function clearLevi(){if(window.clearBoss2)clearBoss2();levi.active=false;levi.state='rise';leviBody.visible=leviHead.visible=leviLane.visible=false;}
function leviHint(){
 return levi.state==='warn'?'It is about to ram. Get out of the red water!':levi.state==='stun'?'Dazed! Hit its head now for double damage.':
  levi.state==='dive'||levi.state==='charge'?'It has gone under. Keep moving.':'Shoot the raised head. Body shots only half count.';
}

/* ---------- damage ---------- */
function hurtLevi(d,at,head){
 if(!levi.active||levi.dying)return;
 const mult=head?(levi.state==='stun'?2:levi.state==='rise'?.5:1):.5,dmg=d*mult;
 levi.hp-=dmg;sfx.hit(head?1:.6);debris(at,head?18:8,head?'#8a1f26':'#1d6a5a');feelHit(at,String(Math.round(dmg*10)),levi.hp<=0?'kill':'');
 if(levi.hp<=0){state.sunk++;levi.hp=0;levi.dying=.01;levi.state='dying';leviLane.visible=false;sinkSlow=2.2;sfx.horn();
  for(const e of enemies)if(alive(e)){e.hp=0;e.sink=.01;}
  banner('The Leviathan falls','The sea is yours');}
}
function leviTargets(list){
 if(!levi.active||levi.dying)return;
 if(levi.y>-.5){const p=leviHead.position.clone().add(new V(0,.4,0));list.push({pos:p,hit:d=>hurtLevi(d/70,p.clone(),true)});}
 for(let i=14;i<52;i+=8){const q=levi.pts[i];if(q.y>0){const p=q.clone();list.push({pos:p,hit:d=>hurtLevi(d/70,p.clone(),false)});}}
}
function leviBallHit(p,dmg){
 if(!levi.active||levi.dying)return false;
 if(levi.y>-1.2){
  const f=new V(Math.sin(leviHead.rotation.y),0,Math.cos(leviHead.rotation.y));
  for(const [o,r] of [[0,3.1],[3.4,2.4]])if(p.distanceTo(leviHead.position.clone().addScaledVector(f,o*HS))<r*HS){hurtLevi(dmg,p.clone(),true);explode(p.clone(),1.1);return true;}
 }
 for(let i=5;i<=LR;i+=2){const q=levi.pts[i];if(q.y>-1&&p.distanceTo(q)<leviRadius(i)+.7){hurtLevi(dmg,p.clone(),false);explode(p.clone(),.7);return true;}}
 return false;
}

/* ---------- shape ---------- */
function shapeLevi(){
 const k=levi,pos=leviBody.geometry.attributes.position,tr=k.trail,n=(LR+1)*LS;
 let seg=0,walked=0,px=k.x,pz=k.z,nx=tr[0][0],nz=tr[0][1],len=Math.hypot(nx-px,nz-pz);
 for(let i=0;i<=LR;i++){
  const s=i*LSEG;
  while(s>walked+len&&seg<tr.length-1){walked+=len;px=nx;pz=nz;seg++;nx=tr[seg][0];nz=tr[seg][1];len=Math.hypot(nx-px,nz-pz);}
  const u=len>0?clamp((s-walked)/len,0,1):0,x=lerp(px,nx,u),z=lerp(pz,nz,u);
  /* humps roll down the body; the neck carries them up to the head */
  const hump=-1.2+4.2*Math.sin(s*.16-time*2.3)*smooth(0,20,s),neck=smooth(0,23,s);
  const tail=smooth(LR*LSEG*.7,LR*LSEG,s);
  k.pts[i].set(x,lerp(k.y-.4,hump,neck)-k.depth*14*neck-tail*.8,z);
 }
 const up=new V(0,1,0),dir=new V(),side=new V(),n_=new V();
 for(let i=0;i<=LR;i++){
  dir.subVectors(k.pts[Math.max(0,i-1)],k.pts[Math.min(LR,i+1)]).normalize();
  side.crossVectors(up,dir).normalize();n_.crossVectors(dir,side);
  const c=k.pts[i],r=leviRadius(i);
  for(let j=0;j<LS;j++){const q=j/LS*Math.PI*2,cs=-Math.cos(q)*r,sn=Math.sin(q)*r*.9;pos.setXYZ(i*LS+j,c.x+n_.x*cs+side.x*sn,c.y+n_.y*cs+side.y*sn,c.z+n_.z*cs+side.z*sn);}
  if(i<LR){const h=i%2?0:r*(.95+.35*Math.sin(i*1.7)),at=n+i*3,l=LSEG*.95;
   pos.setXYZ(at,c.x+n_.x*r*.85+dir.x*l,c.y+n_.y*r*.85+dir.y*l,c.z+n_.z*r*.85+dir.z*l);
   pos.setXYZ(at+1,c.x+n_.x*(r+h)-dir.x*l,c.y+n_.y*(r+h)-dir.y*l,c.z+n_.z*(r+h)-dir.z*l);
   pos.setXYZ(at+2,c.x+n_.x*r*.85-dir.x*l,c.y+n_.y*r*.85-dir.y*l,c.z+n_.z*r*.85-dir.z*l);}
 }
 pos.needsUpdate=true;leviBody.geometry.computeVertexNormals();
}

/* ---------- behaviour ---------- */
function leviSwim(tx,tz,speed,dt,turn=2.2){
 const k=levi,want=Math.atan2(tx-k.x,tz-k.z),d=Math.hypot(tx-k.x,tz-k.z);
 k.heading+=clamp(angDiff(want,k.heading),-turn*dt,turn*dt);
 k.speed+=(Math.min(speed,d*1.6)-k.speed)*Math.min(1,dt*2);
 k.x+=Math.sin(k.heading)*k.speed*dt;k.z+=Math.cos(k.heading)*k.speed*dt;
}
function leviTrail(){
 const tr=levi.trail,last=tr[0];
 if(Math.hypot(levi.x-last[0],levi.z-last[1])>.7){tr.unshift([levi.x,levi.z]);if(tr.length>170)tr.pop();}
}
function leviSpit(){
 const k=levi,from=leviHead.position.clone().add(new V(Math.sin(leviHead.rotation.y)*5.5*HS,-.3,Math.cos(leviHead.rotation.y)*5.5*HS));
 const v=SPEED*.75,sv=shipVel(),dist=Math.hypot(state.x-from.x,state.z-from.z),lead=dist/v*.8;
 const tx=state.x+sv.x*lead,tz=state.z+sv.z*lead,ad=Math.hypot(tx-from.x,tz-from.z),el=solveElev(ad,1.4-from.y,v),base=Math.atan2(tx-from.x,tz-from.z);
 const n=k.phase===3?7:5;
 for(let i=0;i<n;i++){const a=base+(i-(n-1)/2)*.085+rand(-.02,.02);
  addBall(from,new V(Math.sin(a)*Math.cos(el)*v,Math.sin(el)*v,Math.cos(a)*Math.cos(el)*v),'foe',5.5,true);}
 for(let i=0;i<24;i++)spark(from,new V(rand(-4,4),rand(-1,5),rand(-4,4)),pick(['#59ff9a','#c8ffd0']),rand(.6,1.6),.6,.2,5,.9);
 sfx.cannon(.9);shake=Math.max(shake,.4);
}
function startDive(){levi.state='dive';levi.t=0;tone(60,1.6,.3,'sawtooth',0,sfxBus,.5);}
function aimRam(){
 /* it aims where you will be if you hold your course */
 const sv=shipVel(),x=state.x+sv.x*2.6,z=state.z+sv.z*2.6,a=rand(0,6.28),h=RAM_LEN/2;
 levi.ram={a,x0:x-Math.sin(a)*h,z0:z-Math.cos(a)*h,x1:x+Math.sin(a)*h,z1:z+Math.cos(a)*h,hit:false};
 levi.state='warn';levi.t=0;shapeLane(levi.ram);leviLane.visible=true;sfx.horn();toast('It is charging! Turn out of the red water');
}
function leviPhase(){
 const k=levi,f=k.hp/k.max,p=f>.66?1:f>.33?2:3;
 if(p<=k.phase)return;
 k.phase=p;planks=PLANKS;sfx.thunder();shake=1.2;
 if(p===2){banner('It is angry now','It will dive and ram you. Watch for red water. Planks restocked');k.cool=1.5;}
 else{banner('The Leviathan’s fury','Its raiders answer the call. Planks restocked');k.cool=2;
  for(const s of [1,-1]){const a=state.heading+s*1.9;const e=spawnEnemy('raider',state.x+Math.sin(a)*115,state.z+Math.cos(a)*115,a+Math.PI);e.hp=e.max=Math.round(e.max*hardness(finalWave()).hp);e.name='Drowned raider';}}
}
function updateLevi(dt){
 if(!levi.active)return;
 const k=levi;k.t+=dt;
 const sx=state.x-k.x,sz=state.z-k.z,sd=Math.hypot(sx,sz)||1,face=Math.atan2(sx,sz);
 let headY=2,look=k.heading,pitch=0,jaw=.12,charge=0;
 const circle=(radius,speed)=>{k.a=leviAngleFromShip()+speed/radius*1.3;leviSwim(state.x+Math.sin(k.a)*radius,state.z+Math.cos(k.a)*radius,speed,dt);};
 if(k.state!=='dying')leviPhase();
 if(k.state==='rise'){circle(40,11);k.depth=Math.max(0,1-k.t/3);headY=lerp(-14,8,Math.min(1,k.t/3));jaw=.6;if(k.t>3.4){k.state='swim';k.t=0;}}
 else if(k.state==='swim'){
  circle(k.phase===3?36:42,9+k.phase*2);k.depth=Math.max(0,k.depth-dt*.8);headY=2.4+Math.sin(time*1.7)*.6;k.cool-=dt;
  if(k.cool<=0){
   if(k.phase>1&&Math.random()<(k.phase===3?.5:.4))startDive();else{k.state='rear';k.t=0;k.shots=k.phase===3?2:1;tone(110,1.1,.25,'sawtooth',0,sfxBus,1.8);}
  }
 }
 else if(k.state==='rear'){
  leviSwim(k.x+Math.sin(k.heading)*10,k.z+Math.cos(k.heading)*10,3,dt);headY=11.5;look=face;pitch=.12;
  const wind=clamp(k.t/1.4,0,1);jaw=.12+wind*.75;charge=wind;
  if(k.t>1.5&&k.shots>0){k.shots--;leviSpit();k.t=.8;}
  if(k.shots<=0&&k.t>2.6){k.state='swim';k.t=0;k.cool=[0,4.2,3.4,2.4][k.phase];}
 }
 else if(k.state==='dive'){circle(40,14);headY=-13;pitch=.5;k.depth=Math.min(1,k.t/1.6);if(k.t>1.9)aimRam();}
 else if(k.state==='warn'){
  headY=-16;k.depth=1;shapeLane(k.ram);leviLane.material.opacity=.25+.25*Math.abs(Math.sin(k.t*9));
  const u=rand(0,1);splash(lerp(k.ram.x0,k.ram.x1,u)+rand(-3,3),.2,lerp(k.ram.z0,k.ram.z1,u)+rand(-3,3),.5);
  if(k.t>(k.phase===3?2:2.5)){k.state='charge';k.t=0;k.heading=k.ram.a;
   /* it comes up at the far end of the lane, body strung out behind */
   k.x=k.ram.x0;k.z=k.ram.z0;k.trail=[];for(let i=0;i<=140;i++)k.trail.push([k.x-Math.sin(k.ram.a)*i*.8,k.z-Math.cos(k.ram.a)*i*.8]);
   sfx.thunder();splash(k.x,0,k.z,2);}
 }
 else if(k.state==='charge'){
  const u=k.t/1.7,r=k.ram;k.x=lerp(r.x0,r.x1,u);k.z=lerp(r.z0,r.z1,u);
  headY=Math.sin(clamp(u,0,1)*Math.PI)*8.5-.5;k.depth=Math.max(0,1-k.t*2.2);look=r.a;pitch=-.35*Math.cos(clamp(u,0,1)*Math.PI);jaw=.8;
  splash(k.x+rand(-3,3),.2,k.z+rand(-3,3),1.1);leviLane.material.opacity=.3*(1-u);
  /* the hull is a line from bow to stern, so a long ship is easier to clip */
  if(!r.hit)for(const s of [-5,0,5]){const hx=state.x+Math.sin(state.heading)*s*shipScale,hz=state.z+Math.cos(state.heading)*s*shipScale;
   if(Math.hypot(k.x-hx,k.z-hz)<4.2+1.6*shipScale){r.hit=true;hitShip({dmg:42,cause:'levi'},new V(hx,2,hz));shake=2;sfx.thunder();toast('Rammed!');break;}}
  if(u>=1){leviLane.visible=false;k.state=r.hit?'swim':'stun';k.t=0;k.cool=2.5;if(!r.hit)toast('It missed and dazed itself. Hit the head!');}
 }
 else if(k.state==='stun'){
  /* slumps beside you, where a broadside can reach */
  const l=new V(Math.cos(state.heading),0,-Math.sin(state.heading)),s=Math.sign(-sx*l.x-sz*l.z)||1,dist=26+4*shipScale;
  leviSwim(state.x+l.x*s*dist,state.z+l.z*s*dist,16,dt,4);
  headY=2.2+Math.sin(time*6)*.4;look=face+Math.sin(time*2.2)*.5;pitch=.18;jaw=.55;k.depth=Math.max(0,k.depth-dt);
  if(Math.random()<dt*10)spark(leviHead.position.clone().add(new V(rand(-3,3),rand(2,4),rand(-3,3))),new V(0,1,0),'#ffe070',.7,.6,.2,0,1);
  if(k.t>5.5){k.state='swim';k.t=0;k.cool=1.5;}
 }
 else if(k.state==='dying'){
  k.dying+=dt;headY=Math.max(-16,9-k.dying*3);pitch=-.5+k.dying*.15;jaw=.9;k.depth=clamp((k.dying-2.5)/3.5,0,1);look=k.heading+Math.sin(k.dying*5)*.3;
  if(Math.random()<dt*14){const q=k.pts[Math.floor(rand(0,LR*.8))];explode(q.clone().add(new V(rand(-2,2),rand(0,3),rand(-2,2))),rand(.8,1.8));}
  if(k.dying>6.5){clearLevi();winGame();return;}
 }
 /* never swims through the ship except when ramming */
 if(k.state!=='charge'&&k.state!=='warn'&&k.state!=='dive'){const min=23+3*shipScale,d=Math.hypot(state.x-k.x,state.z-k.z);if(d<min&&d>0){k.x-=(state.x-k.x)/d*(min-d)*Math.min(1,dt*3);k.z-=(state.z-k.z)/d*(min-d)*Math.min(1,dt*3);}}
 k.y+=(headY-k.y)*Math.min(1,dt*(k.state==='charge'?14:3));k.jaw+=(jaw-k.jaw)*Math.min(1,dt*6);
 leviTrail();shapeLevi();
 leviHead.position.set(k.x,k.y,k.z);
 leviHead.rotation.y+=angDiff(look,leviHead.rotation.y)*Math.min(1,dt*(k.state==='charge'?20:5));
 leviHead.rotation.x+=(pitch-leviHead.rotation.x)*Math.min(1,dt*5);
 leviJaw.rotation.x=k.jaw;
 leviCharge.material.opacity=charge*.9;leviCharge.scale.setScalar(1+charge*6);
 if(k.y>-3&&Math.random()<dt*9)addWake(k.x+rand(-3,3),k.z+rand(-3,3),0,0,2,2.5);
 if(Math.random()<dt*14){const i=Math.floor(rand(6,LR*.7)),q=k.pts[i];if(Math.abs(q.y)<1)splash(q.x+rand(-2,2),.1,q.z+rand(-2,2),.6);}
}
const bossUp=()=>kraken.active||levi.active||B2.active;
function bossTargets(list){krakenTargets(list);leviTargets(list);boss2Targets(list);}
