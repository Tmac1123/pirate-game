'use strict';
/* living decks: every crew walks the deck, steers, loads and fires, on enemy ships and on your own */
let steerNow=0;                       /* -1..1 from updateShip, spins your own wheel */
const fireFx={q:0,e:0};               /* set by fire(): the gunner recoils on that side */

/* a ship's wheel, built once and spun by whoever is steering */
function makeWheel(post){
 const g=new THREE.Group(),p=[post?[box(.2,.62,.2),'#3b2212',M(0,-.63,0)]:null,[new THREE.TorusGeometry(.6,.065,10,32),'#3b2212',M(0,0,0)],[cyl(.12,.12,.16),'#d9a648',M(0,0,0,Math.PI/2,0,0)]];
 for(let i=0;i<4;i++)p.push([cyl(.035,.035,1.5,8),'#4a2a15',M(0,0,0,0,0,i*Math.PI/4)]);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;p.push([cyl(.04,.04,.34,6),'#4a2a15',M(Math.cos(a)*.74,Math.sin(a)*.74,0,0,0,a-Math.PI/2)]);}
 g.add(mesh(merge(p.filter(Boolean)),wood));return g;
}

/* ---------- poses on top of walkPose ---------- */
const elbows=(p,v)=>{if(p.elbowL){p.elbowL.rotation.x=v;p.elbowR.rotation.x=v;}};
function poseWheel(p,steer,t){
 p.armL.rotation.x=-1.12+Math.sin(t*1.7)*.03-steer*.12;p.armR.rotation.x=-1.12+Math.sin(t*1.7+1)*.03+steer*.12;
 p.armL.rotation.z=.2;p.armR.rotation.z=-.2;elbows(p,-.5);p.body.rotation.x=.05;
}
function poseRam(p,t,ph){            /* ramming or swabbing a cannon */
 const s=Math.sin(t*8+ph)*.5;p.armL.rotation.x=-1.15+s;p.armR.rotation.x=-1.15+s;p.armL.rotation.z=.08;p.armR.rotation.z=-.08;elbows(p,-.45+s*.5);p.body.rotation.x=.24;
}
function poseLoad(p,t){              /* lifting a ball into the muzzle */
 const k=Math.sin(t*5)*.5+.5;p.armL.rotation.x=-.5-k*.9;p.armR.rotation.x=-.5-k*.9;elbows(p,-.9);p.body.rotation.x=.3-k*.12;
}
function poseReady(p,t){             /* match in hand, waiting for the order */
 p.armR.rotation.x=-1.35;p.armL.rotation.x=-.35;elbows(p,-.6);p.armR.rotation.z=-.05;p.body.rotation.x=.08+Math.sin(t*2.2)*.01;
}
function poseRecoil(p,k){            /* hands over ears, stepping back from the blast */
 p.armL.rotation.x=-2.5*k-.2;p.armR.rotation.x=-2.5*k-.2;p.armL.rotation.z=.5*k;p.armR.rotation.z=-.5*k;elbows(p,-1.9*k);p.body.rotation.x=-.18*k;
}
function poseHeave(p,t,ph){          /* hauling a rope hand over hand */
 const s=Math.sin(t*4.2+ph);p.armL.rotation.x=-1.75+s*.55;p.armR.rotation.x=-1.75-s*.55;p.armL.rotation.z=.12;p.armR.rotation.z=-.12;elbows(p,-.5+s*.3);p.body.rotation.x=.14+s*.07;
}
function poseLook(p,t,ph){           /* a hand to the brow, scanning the sea */
 p.armL.rotation.x=-.5;elbows(p,-.4);p.armR.rotation.x=-2.45;if(p.elbowR)p.elbowR.rotation.x=-1.25;p.body.rotation.y=Math.sin(t*.7+ph)*.25;
}
function poseLean(p,t){              /* resting on the rail */
 p.armL.rotation.x=-.95;p.armR.rotation.x=-.95;elbows(p,-.5);p.body.rotation.x=.12;
}
function poseAim(p){
 p.armL.rotation.x=-1.42;p.armR.rotation.x=-1.5;p.armL.rotation.z=-.05;p.armR.rotation.z=.05;elbows(p,-.22);p.body.rotation.x=.04;
}
function poseHammer(p,t){
 p.armL.rotation.x=-.9;p.armR.rotation.x=-1.25+Math.sin(t*11)*.65;elbows(p,-.6);p.body.rotation.x=.28;
}
function clearPose(p){p.body.rotation.x=0;p.body.rotation.y=0;}

/* ---------- movement around masts and rails ---------- */
function walkTo(c,tx,tz,spd,dt,env){
 const gx=tx,gz=tz;
 /* if a mast or crate is in the way, aim for a point just beside it */
 let best=null,bd=1e9;
 for(const o of env.obst){if(o.you)continue;
  const sx=gx-c.x,sz=gz-c.z,L2=sx*sx+sz*sz;if(L2<1e-4)break;
  const t=clamp(((o.x-c.x)*sx+(o.z-c.z)*sz)/L2,0,1),px=c.x+sx*t,pz=c.z+sz*t,dd=Math.hypot(px-o.x,pz-o.z);
  if(t>0&&t<1&&dd<o.r*.98&&Math.hypot(o.x-c.x,o.z-c.z)<bd){bd=Math.hypot(o.x-c.x,o.z-c.z);
   /* try going round either side, and take the one that stays on deck */
   const sl=Math.sqrt(L2),qx=-sz/sl,qz=sx/sl,cand=[1,-1].map(s=>({x:o.x+qx*s*(o.r+.2),z:o.z+qz*s*(o.r+.2)}));
   const ok=q=>q.z>env.zmin-.05&&q.z<env.zmax+.05,cost=q=>Math.hypot(q.x-c.x,q.z-c.z)+Math.hypot(gx-q.x,gz-q.z)+(ok(q)?0:50);
   best=cost(cand[0])<=cost(cand[1])?cand[0]:cand[1];}}
 if(best){tx=best.x;tz=best.z;}
 const dx=tx-c.x,dz=tz-c.z,d=Math.hypot(dx,dz);let mv=0;
 if(Math.hypot(gx-c.x,gz-c.z)>.09&&d>.02){
  const ux=dx/d,uz=dz/d,v=Math.min(spd/env.sc*dt,d);c.x+=ux*v;c.z+=uz*v;mv=spd;c.face=Math.atan2(ux,uz);
 }
 return mv;
}
function settle(c,env,all){
 for(const o of env.obst){const ox=c.x-o.x,oz=c.z-o.z,od=Math.hypot(ox,oz);if(od<o.r&&od>1e-4){c.x=o.x+ox/od*o.r;c.z=o.z+oz/od*o.r;}}
 const sep=.95/env.sc;
 for(const q of all)if(q!==c){const ox=c.x-q.x,oz=c.z-q.z,od=Math.hypot(ox,oz);if(od<sep&&od>1e-4){const k=(sep-od)*.5;c.x+=ox/od*k;c.z+=oz/od*k;}}
 if(!c.free){c.z=clamp(c.z,env.zmin,env.zmax);const w=Math.max(.1,halfW(c.z)-.3-.35/env.sc);c.x=clamp(c.x,-w,w);}
}
const turnFace=(g,face,dt)=>{g.rotation.y+=angDiff(face,g.rotation.y)*Math.min(1,dt*9);};

/* deckhands: walk to a mast and haul, stand at the rail and look out, or just stroll */
function chooseJob(c,env){
 const r=Math.random();
 if(r<.5&&env.masts.length){const m=pick(env.masts),a=pick([.9,2.3,-.9,-2.3,0,Math.PI]),d=m.r+.38;
  c.tx=m.x+Math.sin(a)*d;c.tz=m.z+Math.cos(a)*d;c.tf=Math.atan2(m.x-c.tx,m.z-c.tz);c.act='rope';}
 else if(r<.8){const z=rand(env.zmin+.4,env.zmax-1),s=Math.random()<.5?1:-1;c.tx=s*(halfW(z)-.6-.2/env.sc);c.tz=z;c.tf=s*Math.PI/2;c.act=Math.random()<.5?'look':'lean';}
 else{c.tz=rand(env.zmin+.3,env.zmax-.8);c.tx=rand(-1,1)*(halfW(c.tz)-1.1);c.tf=rand(-3,3);c.act='idle';}
 c.mode='go';
}
function handStep(c,dt,env,all){
 if(!c.mode)chooseJob(c,env);
 let mv=0;
 if(c.mode==='go'){mv=walkTo(c,c.tx,c.tz,1.55,dt,env);if(!mv){c.mode='work';c.t=rand(3,6.5);}}
 else{c.t-=dt;if(c.t<=0)chooseJob(c,env);}
 settle(c,env,all);
 return mv;
}
function handPose(c,p,t){
 if(c.mode!=='work'){return;}
 if(c.act==='rope')poseHeave(p,t,c.ph||0);else if(c.act==='look')poseLook(p,t,c.ph||0);else if(c.act==='lean')poseLean(p,t);
}

/* ---------- enemy ships ---------- */
const HELM_Z=-5.1,E_MASTS=[{x:0,z:1.8,r:.35},{x:0,z:-2.6,r:.35}],POOP_Y=2.38;
const enemyY=z=>z<-3.9?POOP_Y:z<-3.5?deckY(z)+(POOP_Y-deckY(z))*(-3.5-z)/.4:deckY(z);
const gunZ=(t,k)=>t.guns===1?-.6:[-2.8,-.6,1.6][k];
/* a post counts only once someone is standing at it */
const helmManned=e=>e.crew.some(c=>!c.dead&&c.role==='helm'&&c.post);
const gunManned=(e,k)=>e.crew.some(c=>!c.dead&&c.role==='gun'&&c.k===k&&c.post);
function enemyRoles(e){
 const t=e.t,live=e.crew.filter(c=>!c.dead),nG=t.guns;
 if(!e.rolesSet){e.crew.forEach((c,i)=>{c.role=i===0?'helm':i<=nG?'gun':'hand';c.k=i-1;c.ph=rand(0,6);c.post=c.role!=='hand';});e.rolesSet=1;}
 if(!live.some(c=>c.role==='helm')){
  /* only a spare hand takes the wheel. Gunners stay at their guns */
  const c=live.find(c=>c.role==='hand');
  if(c){c.role='helm';c.k=-1;c.mode=null;c.post=false;}
 }
 for(let k=0;k<nG;k++)if(!live.some(c=>c.role==='gun'&&c.k===k)){const c=live.find(c=>c.role==='hand');if(c){c.role='gun';c.k=k;c.mode=null;c.post=false;}}
}
function animateCrew(e,dt){
 const t=e.t,ts=t.scale,live=e.crew.filter(c=>!c.dead);
 if(!e.wheel){e.wheel=makeWheel(true);e.wheel.scale.setScalar(1/ts);e.wheel.position.set(0,POOP_Y+.94/ts,HELM_Z+.75/ts);e.g.add(e.wheel);}
 enemyRoles(e);
 const env=e.env||(e.env={sc:ts,obst:E_MASTS.map(m=>({x:m.x,z:m.z,r:m.r+.2+.5/ts})),masts:E_MASTS,zmin:-3.15,zmax:4.3});
 /* the wheel follows the turn of the ship */
 const dH=angDiff(e.heading,e.pH===undefined?e.heading:e.pH)/Math.max(dt,1e-3);e.pH=e.heading;
 e.wheelA=(e.wheelA||0)+(clamp(dH*5,-2.4,2.4)-(e.wheelA||0))*Math.min(1,dt*3);e.wheel.rotation.z=e.wheelA;
 /* which side the guns are working */
 const dx=state.x-e.x,dz=state.z-e.z,lat=dx*Math.cos(e.heading)-dz*Math.sin(e.heading);
 if(Math.abs(lat)>2.5)e.side=Math.sign(lat);else if(!e.side)e.side=1;
 e.fireT=Math.max(0,(e.fireT||0)-dt);
 const phase=clamp(1-e.cool/(e.cool0||5),0,1),t_=time,armed=!e.idle;
 for(const c of live){
  const p=c.p;clearPose(p);let mv=0,act=null;
  if(!c.placed){c.placed=1;
   if(c.role==='helm'){c.x=0;c.z=HELM_Z;}
   else if(c.role==='gun'&&armed){c.z=gunZ(t,c.k);c.x=e.side*(halfW(c.z)-.9);}}
  if(c.role==='helm'){
   mv=walkTo(c,0,HELM_Z,1.7,dt,env);if(!mv)c.face=0;c.post=!mv;
  }else if(c.role==='gun'&&armed){
   const z=gunZ(t,c.k),tx=e.side*(halfW(z)-.9);
   mv=walkTo(c,tx,z,2.1,dt,env);settle(c,env,live);c.post=!mv;
   if(!mv){c.face=e.side*Math.PI/2;
    if(e.fireT>0)act='recoil';else act=phase<.5?'ram':phase<.78?'load':phase<.97?'prime':'ready';}
  }else{mv=handStep(c,dt,env,live);}
  /* put the sailor on the deck, or on the poop beside the wheel */
  p.g.position.set(c.x,enemyY(c.z),c.z);
  if(c.face===undefined)c.face=p.g.rotation.y;
  const hand=!(c.role==='helm'||(c.role==='gun'&&armed));
  turnFace(p.g,hand&&!mv&&c.mode==='work'&&c.tf!==undefined?c.tf:c.face,dt);
  walkPose(p,mv,dt);
  if(!mv){
   if(c.role==='helm')poseWheel(p,e.wheelA,t_);
   else if(act==='ram')poseRam(p,t_,c.ph);else if(act==='load')poseLoad(p,t_);else if(act==='prime'||act==='ready')poseReady(p,t_);
   else if(act==='recoil'){const k=e.fireT/.7;poseRecoil(p,k);p.g.position.x-=e.side*.28*k;}
   else if(hand)handPose(c,p,t_);
  }
 }
}

/* ---------- your own ship ---------- */
const ally={side:1,idx:0,env:null,ph:3,mt:0};
function allyEnv(){
 const ss=shipScale,pr=.5/ss,o=[],masts=[{x:0,z:.8,r:.4}];
 const lay_=TIERS[state.tier].lay;if(lay_>=1)masts.push({x:0,z:3.9,r:.4});if(lay_>=2)masts.push({x:0,z:-2.3,r:.4});
 for(const m of masts)o.push({x:m.x,z:m.z,r:m.r+.2+pr});
 for(const [x,z] of [[1.3,-5.1],[-1.3,-5.1],[-1.2,3.9],[1.15,3.6]])o.push({x,z,r:.5+pr});
 o.push({x:-.4,z:2.6,r:.8+pr},{x:.4,z:2.6,r:.8+pr});
 if(pc.mode==='deck')o.push({x:pc.x,z:pc.z,r:.55+pr,you:1});
 return {sc:ss,obst:o,masts,zmin:-3.1,zmax:lay_>=1?3.3:4.2};
}
const foeSpot=()=>{
 const e=nearestEnemy();if(e)return {x:e.x,z:e.z};
 if(levi.active&&!levi.dying)return {x:levi.x,z:levi.z};
 if(kraken.active){const l=[];krakenTargets(l);if(l.length)return {x:l[0].pos.x,z:l[0].pos.z};}
 return null;
};
const sideOf=f=>{const dx=f.x-state.x,dz=f.z-state.z;return (dx*Math.cos(state.heading)-dz*Math.sin(state.heading))>=0?1:-1;};
function animateAllies(dt){
 const ss=shipScale,t_=time,env=allyEnv(),all=[],list=[];
 for(const k in fireFx)fireFx[k]=Math.max(0,fireFx[k]-dt*1.6);
 /* your wheel turns with the helm */
 if(typeof playerWheel!=='undefined'){playerWheel.rotation.z+=(-steerNow*2.2-playerWheel.rotation.z)*Math.min(1,dt*4);}
 const foe=foeSpot();
 const who=[];
 for(const k in crewModels){const m=crewModels[k];if(!m.g.visible)continue;who.push([k,m]);}
 for(const m of deckhands)if(m.g.visible)who.push(['hand',m]);
 for(const [k,m] of who){
  if(m.x===undefined){m.x=m.g.position.x;m.z=m.g.position.z;m.ph=rand(0,6);}
  all.push(m);
 }
 for(const [k,m] of who){
  let mv=0,act=null,hand=false;clearPose(m);if(m.face===undefined)m.face=m.g.rotation.y;
  if(k==='gunner'){
   let side=ally.side;
   if(fireFx.q>.4)side=1;else if(fireFx.e>.4)side=-1;
   else if(reload.q<1&&reload.e>=1)side=1;else if(reload.e<1&&reload.q>=1)side=-1;
   else if(foe)side=sideOf(foe);
   ally.side=side;
   const kk=side===1?'q':'e',n=Math.max(1,gunCount()),order=[0,1,2,3].slice(0,n).sort((a,b)=>GUN_Z[b]-GUN_Z[a]),r=reload[kk];
   const pos=Math.min(n-1,Math.floor(r*n)),zi=GUN_Z[order[r>=1?n-1:pos]];
   const tx=side*(halfW(zi)-.65/Math.sqrt(ss)-1.0/ss);
   mv=walkTo(m,tx,zi,2.3,dt,env);
   if(!mv){m.face=side*Math.PI/2;
    if(fireFx[kk]>.15)act='recoil';else act=r<.55?'ram':r<.85?'load':r<1?'prime':'ready';}
  }else if(k==='carpenter'){
   const hurt=state.hull<maxHull()-.5,h=holes[holes.length-1];
   if(hurt&&h){const s=h.position.x>=0?1:-1,z=clamp(h.position.z,-3,3.4);
    mv=walkTo(m,s*(halfW(z)-.55-.8/ss),z,2.2,dt,env);
    if(!mv){m.face=s*Math.PI/2;act='hammer';}}
   else{mv=handStep(m,dt,env,all);hand=true;}
  }else if(k==='musket'){
   const T=foe&&Math.hypot(foe.x-state.x,foe.z-state.z)<75?foe:null;
   if(T){const s=sideOf(T),z=clamp(2.6,env.zmin,env.zmax)+(TIERS[state.tier].lay>=1?0:.4);
    mv=walkTo(m,s*(halfW(z)-.55-.9/ss),z,2.2,dt,env);
    const bear=Math.atan2(T.x-state.x,T.z-state.z)-state.heading;
    if(!mv){m.face=bear;act=musketT<1.4?'aim':'ready';}}
   else{mv=handStep(m,dt,env,all);hand=true;}
   if(musketT>(ally.mt||0)+1)ally.rec=1;ally.mt=musketT;ally.rec=Math.max(0,(ally.rec||0)-dt*3);
   if(ally.rec>0&&!mv)act='recoil';
  }else{
   mv=handStep(m,dt,env,all);hand=true;
  }
  settle(m,env,all);
  m.g.position.set(m.x,deckY(m.z),m.z);
  turnFace(m.g,hand&&!mv&&m.mode==='work'&&m.tf!==undefined?m.tf:m.face,dt);
  walkPose(m,mv,dt);
  if(!mv){
   if(act==='ram')poseRam(m,t_,m.ph);else if(act==='load')poseLoad(m,t_);else if(act==='prime'||act==='ready')poseReady(m,t_);
   else if(act==='recoil'){const kk=k==='musket'?ally.rec:fireFx[ally.side===1?'q':'e'];poseRecoil(m,clamp(kk*1.1,0,1));}
   else if(act==='aim')poseAim(m);else if(act==='hammer')poseHammer(m,t_);
   else if(hand)handPose(m,m,t_);
  }
 }
}
const playerWheel=makeWheel();playerWheel.position.set(0,2.25,-3.7);player.add(playerWheel);
