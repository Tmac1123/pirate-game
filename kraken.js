'use strict';
/* kraken: six arms that slam the ship, and a head that surfaces once half are gone */
const kraken={active:false,arms:[],head:new THREE.Group(),hp:0,x:0,z:0,y:-9,headHp:22,cool:4,regrow:12,sinking:0,flash:0};
const ARM_R=26,ARM_S=14,ARM_LEN=15;
const armMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:'#22060f'});
{ const p=[[ball(3,32),'#6e2946',M(0,0,0,0,0,0,1,1.35,1.15)],[ball(2.2,24),'#5d2240',M(0,3,-1.1,-.4,0,0,1,1.3,1)]];
 for(let i=0;i<26;i++){const a=i*2.4,h=.2+(i%7)*.6;p.push([ball(.22+(i%3)*.09,10),i%2?'#8a3c58':'#4a1a32',M(Math.sin(a)*2.85*Math.cos(h*.28),h,Math.cos(a)*3.25*Math.cos(h*.28))]);}
 for(const s of [1,-1])p.push([ball(.82,20),'#3a1020',M(s*1.55,.7,2.72,0,s*.35,0,1,.85,.6)]);
 kraken.head.add(mesh(merge(p)));
 const eye=new THREE.MeshBasicMaterial({color:'#ffd21e'}),slit=new THREE.MeshBasicMaterial({color:'#140204'});
 for(const s of [1,-1]){const e=new THREE.Mesh(ball(.55,20),eye);e.position.set(s*1.55,.7,3.0);e.scale.set(1,.8,.55);const i=new THREE.Mesh(ball(.16,12),slit);i.position.set(s*1.55,.7,3.3);i.scale.set(.7,2.4,.6);kraken.head.add(e,i);}
}
kraken.head.visible=false;scene.add(kraken.head);
function makeArm(angle,dist){
 const g=new THREE.BufferGeometry(),n=(ARM_R+1)*ARM_S,col=new Float32Array(n*3),ind=[];
 const top=C('#7a2c4c'),under=C('#e0a0a0'),spot=C('#f7d5c8');
 for(let i=0;i<=ARM_R;i++)for(let j=0;j<ARM_S;j++){
  const f=Math.cos(j/ARM_S*Math.PI*2),c=f>.75?(i%2?spot:under):f>.4?under:top;col.set([c.r,c.g,c.b],(i*ARM_S+j)*3);
  if(i<ARM_R){const a=i*ARM_S+j,b=i*ARM_S+(j+1)%ARM_S,d=a+ARM_S,e=b+ARM_S;ind.push(a,b,d,b,e,d);}
 }
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(ind);
 const o=new THREE.Mesh(g,armMat);o.castShadow=true;o.frustumCulled=false;scene.add(o);
 const x=state.x+Math.sin(angle)*dist,z=state.z+Math.cos(angle)*dist;
 return {o,angle,dist,x,z,hp:4,state:'rise',t:0,wait:rand(2,7),bend:.6,rise:0,phase:rand(0,6),pts:Array.from({length:ARM_R+1},()=>new V()),dead:0};
}
function armRadius(i){const s=i/ARM_R;return lerp(1.15,.13,Math.pow(s,.8));}
function shapeArm(a){
 let dx=state.x-a.x,dz=state.z-a.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
 const d=new V(dx,0,dz),side=new V(-dz,0,dx),p=new V(a.x,-2.2-(1-a.rise)*ARM_LEN,a.z),seg=ARM_LEN/ARM_R,pos=a.o.geometry.attributes.position;
 let prev=null;
 for(let i=0;i<=ARM_R;i++){
  const s=i/ARM_R,th=a.bend*Math.pow(s,1.5)+Math.sin(time*1.9-s*6+a.phase)*.3*s,ph=Math.sin(time*1.15+s*4.5+a.phase)*.45*s*(a.state==='slam'||a.state==='rest'?.3:1);
  const dir=d.clone().multiplyScalar(Math.sin(th)).add(new V(0,Math.cos(th),0)).addScaledVector(side,ph).normalize();
  a.pts[i].copy(p);p.addScaledVector(dir,seg);
  /* ring frame: "front" faces the ship so the suckers do */
  const u=d.clone().multiplyScalar(Math.cos(th)).add(new V(0,-Math.sin(th),0));u.addScaledVector(dir,-u.dot(dir)).normalize();
  const w=new V().crossVectors(dir,u),r=armRadius(i);
  for(let j=0;j<ARM_S;j++){const q=j/ARM_S*Math.PI*2,cs=Math.cos(q)*r,sn=Math.sin(q)*r;pos.setXYZ(i*ARM_S+j,a.pts[i].x+u.x*cs+w.x*sn,a.pts[i].y+u.y*cs+w.y*sn,a.pts[i].z+u.z*cs+w.z*sn);}
 }
 pos.needsUpdate=true;a.o.geometry.computeVertexNormals();
}
function spawnKraken(){
 if(kraken.active)return;
 Object.assign(kraken,{active:true,headHp:22,y:-9,cool:5,regrow:12,sinking:0});
 kraken.arms=[0,1,2,3,4,5].map(i=>makeArm(i*Math.PI/3+.5,11+shipScale*1.5+rand(-1,2)));
 kraken.x=state.x+Math.sin(state.heading+.9)*30;kraken.z=state.z+Math.cos(state.heading+.9)*30;
 for(const a of kraken.arms){splash(a.x,0,a.z,1.6);}
 sfx.horn();sfx.thunder();banner('The Kraken','Cut its arms away, then finish the head');shake=1;
}
function clearKraken(){for(const a of kraken.arms){scene.remove(a.o);a.o.geometry.dispose();}kraken.arms=[];kraken.active=false;kraken.head.visible=false;}
const headUp=()=>kraken.active&&kraken.y>.3;
const headPos=()=>new V(kraken.x,kraken.y+1,kraken.z);
const krakenFraction=()=>(kraken.headHp+kraken.arms.reduce((s,a)=>s+Math.max(0,a.hp),0)+Math.max(0,6-kraken.arms.length)*0)/(22+24);
function hurtArm(a,d,at){
 if(a.hp<=0)return;a.hp-=d;sfx.hit(.6);debris(at,10,'#7a2c4c');feelHit(at,String(Math.round(d*10)),a.hp<=0?'kill':'');
 if(a.hp<=0){a.dead=.01;explode(at,1);toast('Arm severed');state.coins+=10;sfx.coin();}
}
function hurtHead(d,at){
 if(!headUp()||kraken.sinking)return;kraken.headHp-=d;sfx.hit(.9);debris(at,14,'#6e2946');feelHit(at,String(Math.round(d*10)),kraken.headHp<=0?'kill':'');
 if(kraken.headHp<=0){kraken.headHp=0;kraken.sinking=.01;const gold=500;state.coins+=gold;state.sunk++;sfx.chest();sfx.horn();sinkSlow=1.6;
  banner('The Kraken is slain','+'+gold+' coins');for(const a of kraken.arms)if(a.hp>0){a.hp=0;a.dead=.01;}
  if(state.quest&&state.quest.id==='kraken')finishJob();save();}
}
/* what guns and blades can reach */
function krakenTargets(list){
 if(!kraken.active)return;
 for(const a of kraken.arms)if(a.hp>0&&a.rise>.6)for(const i of [6,13,20]){const p=a.pts[i];if(p.y>-.3)list.push({pos:p.clone(),hit:d=>hurtArm(a,d/70,p.clone())});}
 if(headUp())list.push({pos:headPos().add(new V(0,.6,0)),hit:d=>hurtHead(d/70,headPos())});
}
function krakenBallHit(p,dmg){
 if(!kraken.active)return false;
 for(const a of kraken.arms){if(a.hp<=0||a.rise<.5)continue;
  for(let i=1;i<=ARM_R;i+=2){if(a.pts[i].y>-.6&&p.distanceTo(a.pts[i])<armRadius(i)+.8){hurtArm(a,dmg,p.clone());explode(p.clone(),.6);return true;}}}
 if(headUp()&&p.distanceTo(headPos())<3.7){hurtHead(dmg,p.clone());explode(p.clone(),.8);return true;}
 return false;
}
function updateKraken(dt){
 if(!kraken.active)return;
 const k=kraken,living=k.arms.filter(a=>a.hp>0).length;
 for(let i=k.arms.length-1;i>=0;i--){
  const a=k.arms[i];
  if(a.dead){a.dead+=dt;a.rise-=dt*.7;a.bend+=dt*.8;shapeArm(a);if(a.rise<=0){scene.remove(a.o);a.o.geometry.dispose();k.arms.splice(i,1);}continue;}
  a.rise=Math.min(1,a.rise+dt*.7);
  if(a.state==='sway')a.angle+=dt*.09; /* they circle, so each one comes into your broadside */
  const tx=state.x+Math.sin(a.angle)*a.dist,tz=state.z+Math.cos(a.angle)*a.dist,dx=tx-a.x,dz=tz-a.z,d=Math.hypot(dx,dz);
  if(d>.3){const step=Math.min(d,(a.state==='slam'||a.state==='rest'?0:6)*dt);a.x+=dx/d*step;a.z+=dz/d*step;}
  a.t+=dt;
  if(a.state==='rise'){a.bend=.55;if(a.rise>=1){a.state='sway';a.t=0;}}
  else if(a.state==='sway'){a.bend+=(.65-a.bend)*dt*2;a.wait-=dt;
   if(a.wait<=0&&Math.hypot(state.x-a.x,state.z-a.z)<17&&k.arms.filter(o=>o.state==='wind'||o.state==='slam').length<2){a.state='wind';a.t=0;tone(90,.9,.25,'sawtooth',0,sfxBus,.6);}}
  else if(a.state==='wind'){a.bend+=(-.55-a.bend)*dt*3.5;if(a.t>1.15){a.state='slam';a.t=0;a.from=a.bend;sfx.swish();}}
  else if(a.state==='slam'){const s=Math.min(1,a.t/.38);a.bend=lerp(a.from,2.25,s*s);
   if(s>=1){a.state='rest';a.t=0;shapeArm(a);player.updateMatrixWorld();
    const hit=a.pts.slice(10).find(p=>{const l=player.worldToLocal(p.clone());return Math.abs(l.x)<3&&Math.abs(l.z)<6.6;});
    if(hit){const at=hit.clone();hitShip({dmg:5,cause:'kraken'},at);shake=1;}else{const t=a.pts[ARM_R];splash(t.x,0,t.z,1.4);sfx.splash(.7);}}}
  else if(a.state==='rest'){if(a.t>1.5){a.state='sway';a.t=0;a.wait=rand(3.5,8);}}
  shapeArm(a);
  if(Math.random()<dt*3)ripple(a.x,a.z,3);
 }
 /* the head */
 const up=k.sinking?false:living<=3;
 if(k.sinking){k.sinking+=dt;k.y-=dt*1.6;if(Math.random()<dt*9)explode(headPos().add(new V(rand(-3,3),rand(0,3),rand(-3,3))),.8);if(k.sinking>6&&!k.arms.length){clearKraken();return;}}
 else k.y+=((up?1.3+Math.sin(time*1.4)*.3:-9)-k.y)*Math.min(1,dt*.9);
 const hx=state.x-k.x,hz=state.z-k.z,hd=Math.hypot(hx,hz)||1;
 if(!k.sinking){const want=hd>34?5:hd<22?-4:0;k.x+=hx/hd*want*dt;k.z+=hz/hd*want*dt;}
 k.head.visible=k.y>-7;k.head.position.set(k.x,k.y,k.z);k.head.rotation.y=Math.atan2(hx,hz);k.head.rotation.x=Math.sin(time*.9)*.06-(k.sinking?k.sinking*.1:0);
 if(k.head.visible&&Math.random()<dt*6)addWake(k.x+rand(-3,3),k.z+rand(-3,3),0,0,1.6,2.5);
 if(headUp()&&!k.sinking){
  k.cool-=dt;
  if(k.cool<=0&&hd<75){k.cool=4.2;const from=headPos().add(new V(hx/hd*3.6,0,hz/hd*3.6)),ad=Math.hypot(state.x-from.x,state.z-from.z),el=solveElev(ad,1.2-from.y,SPEED*.7);
   for(let n=-1;n<=1;n++){const a=Math.atan2(state.x-from.x,state.z-from.z)+n*.07;addBall(from,new V(Math.sin(a)*Math.cos(el)*SPEED*.7,Math.sin(el)*SPEED*.7,Math.cos(a)*Math.cos(el)*SPEED*.7),'foe',3,false);}
   for(let i=0;i<20;i++)emit(from,new V(rand(-3,3),rand(0,5),rand(-3,3)),'#140a18',rand(.6,1.4),.8,3,6,.9);sfx.splash(1);}
  if(living<1){k.regrow-=dt;if(k.regrow<=0){k.regrow=16;const a=rand(0,6);k.arms.push(makeArm(a,12+shipScale*1.5));toast('Another arm breaks the surface');}}
 }
}
