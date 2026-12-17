'use strict';
/* Manned cannons. Walk up to a gun and take it: the camera comes in behind the barrel, the mouse aims it,
   a click fires that gun alone. While someone has a gun, a broadside from the wheel skips it. */
const GUN={on:false,k:'q',i:0,yaw:0,pitch:.12,t:0,kick:0,lean:0};
const MANNED={};                       /* 'q0' -> 'me' or a peer's id */
const GR={};                           /* each gun's own reload, 0..1 */
const gunKey=(k,i)=>k+i;
const GUN_YAW=.62,GUN_P0=-.05,GUN_P1=.5;
const gunReloadTime=()=>(state.up.reload?1.6:2.4)*(state.ammo==='fire'?1.35:1)*TIERS[state.tier].rel;
function gunPose(k=GUN.k,i=GUN.i,yaw=GUN.yaw,pitch=GUN.pitch){
 const side=k==='q'?1:-1,g=guns[k][i];player.updateMatrixWorld();
 const pos=player.localToWorld(g.position.clone().add(new V(side*1.2,.08,0)));
 const h=state.heading,out=new V(Math.cos(h)*side,0,-Math.sin(h)*side),bow=new V(Math.sin(h),0,Math.cos(h));
 const dir=out.clone().multiplyScalar(Math.cos(yaw)).addScaledVector(bow,Math.sin(yaw)).normalize();
 const vel=new V(dir.x*Math.cos(pitch)*SPEED,Math.sin(pitch)*SPEED,dir.z*Math.cos(pitch)*SPEED).add(shipVel().multiplyScalar(.35));
 return {pos,dir,vel,out,bow};
}
function mannGun(k,i){
 if(MANNED[gunKey(k,i)])return toast('Someone is already on that cannon');
 const side=k==='q'?1:-1,g=guns[k][i];
 GUN.on=true;GUN.k=k;GUN.i=i;GUN.yaw=0;GUN.pitch=.12;GUN.t=0;GUN.kick=0;
 MANNED[gunKey(k,i)]='me';if(typeof netSend==='function')netSend({t:'man',g:gunKey(k,i)});
 pc.x=g.position.x-side*1.0;pc.z=g.position.z-.5;pc.face=Math.atan2(side*Math.cos(state.heading),-side*Math.sin(state.heading));
 sfx.wood();unlock&&unlock();
 const h=$('gunHud');if(h)h.hidden=false;
}
function leaveGun(){
 if(!GUN.on)return;
 delete MANNED[gunKey(GUN.k,GUN.i)];if(typeof netSend==='function')netSend({t:'man',g:null});
 const g=guns[GUN.k][GUN.i];g.rotation.z=0;g.rotation.y=GUN.k==='q'?0:Math.PI;
 GUN.on=false;hideAim();const h=$('gunHud');if(h)h.hidden=true;
 for(const k of ['q','e'])if(!(PARTY&&PARTY.role==='crew'))arcs[k].line.visible=arcs[k].ring.visible=false;
}
function gunLook(dx,dy,m){
 GUN.yaw=clamp(GUN.yaw-dx*.0022*m*(GUN.k==='q'?-1:1),-GUN_YAW,GUN_YAW);
 GUN.pitch=clamp(GUN.pitch-dy*.0016*m,GUN_P0,GUN_P1);
}
function fireGun(){
 if(!GUN.on)return;
 const id=gunKey(GUN.k,GUN.i);if((GR[id]===undefined?1:GR[id])<1)return;
 GR[id]=0;GUN.kick=1;
 const s=gunPose();
 if(PARTY&&PARTY.role==='crew'){netSend({t:'gf',g:id,yaw:+GUN.yaw.toFixed(3),pitch:+GUN.pitch.toFixed(3)});muzzleFlash(s.pos,s.dir,1);sfx.cannon(.9);shake=.5;return;}
 shootGun(s);
}
/* the shot itself (also used by the host when a crew mate fires) */
function shootGun(s,from){
 const ammo=state.ammo,dmg=(state.up.power?2:1)*(ammo==='chain'?.5:ammo==='fire'?.75:1);
 addBall(s.pos,s.vel,'me',dmg,false,ammo);muzzleFlash(s.pos,s.dir,1);ripple(s.pos.x+s.dir.x*3,s.pos.z+s.dir.z*3,4);
 if(typeof duckStartle==='function')duckStartle();shake=Math.max(shake,.5);sfx.cannon(1);tut.fired=true;
 if(typeof netSend==='function'&&!(PARTY&&PARTY.coop))netSend({t:'fire',side:'g',n:1,b:[[+s.pos.x.toFixed(2),+s.pos.y.toFixed(2),+s.pos.z.toFixed(2),+s.vel.x.toFixed(2),+s.vel.y.toFixed(2),+s.vel.z.toFixed(2)]]});
}
function updateGun(dt){
 for(const id in GR)GR[id]=Math.min(1,GR[id]+dt/gunReloadTime());
 if(GUN.on&&(mode!=='play'||pc.mode!=='deck'))leaveGun();
 if(!GUN.on)return;
 GUN.t=Math.min(1,GUN.t+dt*2.4);GUN.kick=Math.max(0,GUN.kick-dt*2.6);
 const side=GUN.k==='q'?1:-1,g=guns[GUN.k][GUN.i],base=GUN.k==='q'?0:Math.PI;
 g.rotation.y=base-side*GUN.yaw;g.rotation.z=GUN.pitch;
 g.position.x=side*(halfW(GUN_Z[GUN.i])-.65/Math.sqrt(shipScale)-GUN.kick*.5);
 pc.face=Math.atan2(Math.cos(state.heading)*side*Math.cos(GUN.yaw)+Math.sin(state.heading)*Math.sin(GUN.yaw),-Math.sin(state.heading)*side*Math.cos(GUN.yaw)+Math.cos(state.heading)*Math.sin(GUN.yaw));
 /* the aim guide: a trail of glowing beads along the shot's path, and a marker where it lands.
    If the path meets an enemy ship first, the guide turns red and ends on her. */
 for(const k of ['q','e'])arcs[k].line.visible=arcs[k].ring.visible=false;
 aimGuide(gunPose());
 const r=GR[gunKey(GUN.k,GUN.i)];const f=$('gunFill');if(f)f.style.width=((r===undefined?1:r)*100)+'%';
}
const AIM={beads:[],mark:null,beam:null,hot:new THREE.Color('#ff5a3a'),cool:new THREE.Color('#ffd76a')};
{
 const bm=new THREE.MeshBasicMaterial({color:'#ffd76a',transparent:true,opacity:.9,depthWrite:false});
 for(let i=0;i<26;i++){const b=new THREE.Mesh(ball(.11,8),bm);b.visible=false;b.frustumCulled=false;scene.add(b);AIM.beads.push(b);}
 AIM.mat=bm;
 AIM.mark=new THREE.Group();
 const rm=new THREE.MeshBasicMaterial({color:'#ffd76a',transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide});
 AIM.ring=new THREE.Mesh(new THREE.RingGeometry(2.1,2.6,40).rotateX(-Math.PI/2),rm);
 AIM.dot=new THREE.Mesh(new THREE.CircleGeometry(.7,24).rotateX(-Math.PI/2),rm);
 AIM.beam=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,7,6),new THREE.MeshBasicMaterial({color:'#ffd76a',transparent:true,opacity:.35,depthWrite:false}));AIM.beam.position.y=3.5;
 AIM.mark.add(AIM.ring,AIM.dot,AIM.beam);AIM.rm=rm;AIM.mark.visible=false;AIM.mark.traverse(o=>o.frustumCulled=false);scene.add(AIM.mark);
}
function aimGuide(s){
 const y0=s.pos.y,vy=s.vel.y,T=(vy+Math.sqrt(vy*vy+2*G*Math.max(y0,0)))/G;
 /* walk the path; stop early on an enemy hull */
 let end=T,hot=false;
 for(let n=1;n<=60&&!hot;n++){const t=T*n/60,x=s.pos.x+s.vel.x*t,yy=y0+vy*t-.5*G*t*t,z=s.pos.z+s.vel.z*t;
  for(const e of enemies)if(alive(e)&&!e.sink&&yy<7*e.t.scale&&Math.hypot(e.x-x,e.z-z)<3.6*e.t.scale){end=t;hot=true;break;}}
 const col=hot?AIM.hot:AIM.cool;AIM.mat.color.copy(col);AIM.rm.color.copy(col);AIM.beam.material.color.copy(col);
 const N=AIM.beads.length;
 for(let i=0;i<N;i++){const b=AIM.beads[i],t=end*(i+1.5)/(N+1);
  const x=s.pos.x+s.vel.x*t,yy=y0+vy*t-.5*G*t*t,z=s.pos.z+s.vel.z*t;
  b.position.set(x,yy,z);b.scale.setScalar(.7+Math.hypot(x-s.pos.x,z-s.pos.z)*.018);b.visible=true;}
 const ex=s.pos.x+s.vel.x*end,ez=s.pos.z+s.vel.z*end,ey=hot?y0+vy*end-.5*G*end*end:seaHeight(ex,ez,time)+.25;
 AIM.mark.position.set(ex,ey,ez);AIM.mark.visible=true;
 const d=Math.hypot(ex-s.pos.x,ez-s.pos.z),sc=.7+d*.012;AIM.mark.scale.setScalar(sc);
 const pu=.5+.5*Math.sin(time*6);AIM.dot.scale.setScalar(.6+pu*.5);AIM.rm.opacity=.7+pu*.25;
}
function hideAim(){for(const b of AIM.beads)b.visible=false;AIM.mark.visible=false;}
function gunCamera(dt){
 const s=gunPose();
 const want=s.pos.clone().addScaledVector(s.dir,-(2.5+GUN.kick*.12)*shipScale).addScaledVector(s.bow,-.9*shipScale).add(new V(0,.95*shipScale,0));
 camera.position.lerp(want,1-Math.pow(.0004,dt));
 camera.lookAt(s.pos.clone().addScaledVector(s.dir,30).add(new V(0,30*Math.tan(GUN.pitch)-1.0,0)));
}
/* mounted guns on someone else's ship: lean the barrel while a friend aims */
document.addEventListener('keydown',e=>{if(GUN.on&&e.code==='Space'&&!e.repeat){leaveGun();e.stopImmediatePropagation();}},true);
