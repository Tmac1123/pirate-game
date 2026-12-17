'use strict';
/* life: things that live in the world. Fish and sharks under the sea, gulls overhead, dolphins that leap, geckos and crabs ashore. None of it can hurt you. */
(function(){
 const LIFE={};window.LIFE=LIFE;
 const R=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2;
 const camP=()=>camera.position;
 /* the sea is opaque; to let things swim under it, it is drawn last and stops hiding what is drawn after it */
 gulls.forEach(g=>g.o.visible=false);
 water.renderOrder=1;water.material.depthWrite=false;
 const ghost=(col,op)=>new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,vertexColors:true});
 const solid=(o)=>{const m=new THREE.MeshLambertMaterial({vertexColors:true,...o});return m;};
 const sea=(x,z)=>seaHeight(x,z,time);
 const dryAt=(x,z)=>terrainY(x,z)>-4;           /* land or shallows */
 const islandsNear=(x,z,pad)=>ISLANDS.some(is=>Math.hypot(x-is.x,z-is.z)<is.r*1.5+pad);

 /* ---------------- fish schools ---------------- */
 const fishGeo=(()=>{const p=[[ball(.5,8),'#ffffff',M(0,0,0,0,0,0,.2,.34,.95)],[new THREE.ConeGeometry(.3,.5,4),'#ffffff',M(0,0,-.62,Math.PI/2,0,0,.25,1,1.3)],[new THREE.ConeGeometry(.2,.4,3),'#ffffff',M(0,.2,.05,0,0,0,.2,1,.9)]];return merge(p);})();
 const SCH=[],FISH_PER=16,palette=['#d6e6ea','#e8c860','#5f93cf','#ef9a58','#9ac4a8','#f4f4f4'];
 const anchors=[];
 for(const is of ISLANDS){if(is.ph)continue;for(let k=0;k<2;k++){const a=R(0,TAU),d=is.r*1.55+R(2,14);anchors.push({x:is.x+Math.cos(a)*d,z:is.z+Math.sin(a)*d,R:R(6,13)});}}
 for(let i=0;i<5;i++){let x,z,k=0;do{const a=R(0,TAU),d=R(70,360);x=Math.cos(a)*d;z=Math.sin(a)*d;k++;}while(islandsNear(x,z,24)&&k<40);anchors.push({x,z,R:R(10,22)});}
 for(const a of anchors){const col=palette[Math.floor(Math.random()*palette.length)];
  SCH.push({ax:a.x,az:a.z,R:a.R,p:R(0,TAU),s:R(.05,.1),col:new THREE.Color(col),depth:R(.9,2.1),fish:Array.from({length:FISH_PER},()=>({ox:R(-2.4,2.4),oz:R(-3.2,3.2),oy:R(-.5,.5),ph:R(0,TAU),sp:R(.8,1.2)}))});}
 const FN=SCH.length*FISH_PER,fm=new THREE.InstancedMesh(fishGeo,ghost('#ffffff',.62),FN);
 fm.frustumCulled=false;fm.renderOrder=3;fm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(fm);
 SCH.forEach((s,i)=>{for(let k=0;k<FISH_PER;k++)fm.setColorAt(i*FISH_PER+k,s.col.clone().multiplyScalar(.85+Math.random()*.3));});
 const _m=new THREE.Matrix4(),_p=new V(),_q2=new THREE.Quaternion(),_s=new V(),_e2=new THREE.Euler();
 function updateFish(dt){
  let n=0;
  for(const s of SCH){
   const t=time*s.s+s.p,cx=s.ax+Math.cos(t)*s.R,cz=s.az+Math.sin(t*1.31)*s.R*.8;
   const hx=-Math.sin(t)*s.R*s.s,hz=Math.cos(t*1.31)*s.R*.8*1.31*s.s,h=Math.atan2(hx,hz),cs=Math.cos(h),sn=Math.sin(h);
   const near=Math.hypot(cx-camP().x,cz-camP().z)<170;
   for(const f of s.fish){
    if(!near){_m.makeScale(0,0,0);fm.setMatrixAt(n++,_m);continue;}
    const sway=Math.sin(time*2.2*f.sp+f.ph),x=cx+f.ox*cs+f.oz*sn+Math.sin(time*.7+f.ph)*.5,z=cz-f.ox*sn+f.oz*cs+Math.cos(time*.6+f.ph)*.5;
    const y=sea(x,z)-s.depth-f.oy*.8+Math.sin(time*.5+f.ph)*.15;
    _p.set(x,y,z);_q2.setFromEuler(_e2.set(0,h+sway*.22,0));_s.set(1,1,1);_m.compose(_p,_q2,_s);fm.setMatrixAt(n++,_m);}
  }
  fm.instanceMatrix.needsUpdate=true;
 }

 /* ---------------- sharks: cruising, never hostile ---------------- */
 const sharkBody=merge([[ball(.5,12),'#ffffff',M(0,0,0,0,0,0,.62,.55,2.6)],[new THREE.ConeGeometry(.3,.9,6),'#ffffff',M(.0,0,2.2,Math.PI/2,0,0,.85,1,.7)],[new THREE.ConeGeometry(.25,.9,4),'#ffffff',M(.62,-.05,.45,0,0,-1.1,1,1,.4)],[new THREE.ConeGeometry(.25,.9,4),'#ffffff',M(-.62,-.05,.45,0,0,1.1,1,1,.4)]]);
 const sharkTail=merge([[new THREE.ConeGeometry(.35,1.3,4),'#ffffff',M(0,.28,-.25,-.55,0,0,.2,1,.8)],[new THREE.ConeGeometry(.25,.9,4),'#ffffff',M(0,-.22,-.2,.65,0,0,.2,1,.8)]]);
 const finGeo=merge([[new THREE.ConeGeometry(.3,1.35,4),'#35424b',M(0,.1,0,-.32,0,0,.2,1,1.4)]]);
 const SH=[];
 for(let i=0;i<4;i++){let x,z,k=0;do{const a=R(0,TAU),d=R(60,380);x=Math.cos(a)*d;z=Math.sin(a)*d;k++;}while(islandsNear(x,z,30)&&k<60);
  const g=new THREE.Group(),body=new THREE.Mesh(sharkBody,ghost('#6f8794',.7)),tail=new THREE.Group(),tm=new THREE.Mesh(sharkTail,ghost('#6f8794',.7)),fin=new THREE.Mesh(finGeo,new THREE.MeshLambertMaterial({color:'#4a5963'}));
  body.renderOrder=3;tm.renderOrder=3;tail.add(tm);tail.position.z=-1.35;tail.scale.setScalar(1);g.add(body,tail,fin);fin.position.set(0,.38,.15);g.scale.setScalar(R(.9,1.35));
  /* the body is drawn just under the surface and the tail is the same ghost; the fin is solid and breaks the surface */
  scene.add(g);SH.push({g,tail,fin,x,z,a:R(0,TAU),wp:null,v:R(1.6,2.4),t:R(0,10)});}
 function steer(o,dt,speed){
  if(!o.wp||Math.hypot(o.wp.x-o.x,o.wp.z-o.z)<8){let k=0,x,z;do{const a=R(0,TAU),d=R(40,110);x=o.x+Math.cos(a)*d;z=o.z+Math.sin(a)*d;k++;}while((islandsNear(x,z,18)||Math.hypot(x,z)>420)&&k<40);o.wp={x,z};}
  const want=Math.atan2(o.wp.x-o.x,o.wp.z-o.z);let d=angDiff(want,o.a);o.a+=clamp(d,-dt*.5,dt*.5);
  /* shore ahead: turn away */
  const ax=o.x+Math.sin(o.a)*14,az=o.z+Math.cos(o.a)*14;if(dryAt(ax,az)){o.a+=dt*1.2;o.wp=null;}
  o.x+=Math.sin(o.a)*speed*dt;o.z+=Math.cos(o.a)*speed*dt;
 }
 function updateSharks(dt){
  for(const s of SH){
   const near=Math.hypot(s.x-camP().x,s.z-camP().z)<190;s.g.visible=near;steer(s,dt,s.v*(near?1:0));if(!near)continue;
   s.t+=dt;const y=sea(s.x,s.z);
   s.g.position.set(s.x,y-.5,s.z);s.g.rotation.y=s.a;
   s.g.rotation.z=Math.sin(s.t*.8)*.03;s.tail.rotation.y=Math.sin(s.t*2.6)*.5;s.g.rotation.x=0;
   s.fin.position.y=.3+Math.max(0,(y-(y-.5)))*0+.18;
  }
 }

 /* ---------------- birds ---------------- */
 const wingGeo=merge([[box(.34,.025,.26),'#f4f4f0',M(.17,0,0)],[box(.34,.025,.2),'#f1f1ec',M(.5,0,-.02)],[box(.3,.025,.15),'#464b52',M(.82,0,-.06)]]);
 const bodyGeo=merge([[ball(.12,8),'#f6f6f2',M(0,0,0,0,0,0,.9,.8,2.1)],[ball(.075,8),'#f6f6f2',M(0,.05,.27)],[new THREE.ConeGeometry(.025,.12,5),'#e8a838',M(0,.04,.37,Math.PI/2,0,0)],[new THREE.ConeGeometry(.04,.22,4),'#e4e4de',M(0,0,-.3,-Math.PI/2,0,0,1,1,.4)],[ball(.012,5),'#111',M(.04,.08,.31)],[ball(.012,5),'#111',M(-.04,.08,.31)]]);
 const wingMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),bodyMat=new THREE.MeshLambertMaterial({vertexColors:true});
 function makeBird(sc=1){const g=new THREE.Group(),b=new THREE.Mesh(bodyGeo,bodyMat),wl=new THREE.Group(),wr=new THREE.Group();
  const a=new THREE.Mesh(wingGeo,wingMat),c=new THREE.Mesh(wingGeo,wingMat);c.scale.x=-1;wr.add(a);wl.add(c);wl.position.set(-.05,.03,.04);wr.position.set(.05,.03,.04);
  g.add(b,wl,wr);g.scale.setScalar(sc);g.userData={wl,wr};scene.add(g);return g;}
 const flap=(g,t,amp)=>{g.userData.wr.rotation.z=Math.sin(t)*amp;g.userData.wl.rotation.z=-Math.sin(t)*amp;};
 const BIRDS=[];
 /* orbiting gulls that circle the islands, now with wings that beat and bank */
 for(let i=0;i<14;i++)BIRDS.push({k:'orbit',g:makeBird(R(1.3,1.8)),c:ISLANDS[i%5],r:R(16,55),y:R(18,38),s:R(.12,.26)*(Math.random()<.5?1:-1),p:R(0,TAU),fp:R(0,TAU)});
 /* flocks crossing the sea */
 const FL=[];
 for(let f=0;f<4;f++){const fl={x:0,z:0,h:0,sp:R(8,12),y:R(24,48),n:5+Math.floor(Math.random()*3),b:[]};
  for(let i=0;i<fl.n;i++){const g=makeBird(R(1.2,1.6));BIRDS.push({k:'flock',g,fl,i,fp:R(0,TAU)});}
  FL.push(fl);respawnFlock(fl,true);}
 function respawnFlock(fl,first){const a=R(0,TAU),d=first?R(60,320):R(300,380);fl.x=camP().x+Math.cos(a)*d;fl.z=camP().z+Math.sin(a)*d;fl.h=Math.atan2(camP().x-fl.x+R(-90,90),camP().z-fl.z+R(-90,90));fl.y=R(24,48);}
 /* gulls stay in the sky */
 const perch=[];for(let x=DOCK.x0+4;x<DOCK.x1-2;x+=6)perch.push({x,y:DOCK.y+.42,z:DOCK.z+(Math.random()<.5?-1:1)*2.05});
 function updateBirds(dt){
  const night=env.night>.55||env.storm>.6;
  for(const b of BIRDS){const g=b.g;
   if(b.k==='orbit'){const a=b.p+time*b.s;g.position.set(b.c.x+Math.cos(a)*b.r,b.y+Math.sin(a*3)*2,b.c.z+Math.sin(a)*b.r);
    g.rotation.set(0,Math.atan2(-Math.sin(a)*b.s,Math.cos(a)*b.s)+Math.PI/2*0+(b.s<0?Math.PI:0),Math.sign(b.s)*-.35);
    g.rotation.y=Math.atan2(-Math.sin(a)*Math.sign(b.s),Math.cos(a)*Math.sign(b.s));g.rotation.order='YXZ';
    flap(g,(Math.sin(time*.9+b.fp)>.3?time*13:time*1.5)+b.fp,Math.sin(time*.9+b.fp)>.3?.6:.12);g.visible=!night;}
   else if(b.k==='flock'){const fl=b.fl;
    if(b.i===0){fl.x+=Math.sin(fl.h)*fl.sp*dt;fl.z+=Math.cos(fl.h)*fl.sp*dt;if(Math.hypot(fl.x-camP().x,fl.z-camP().z)>420)respawnFlock(fl);}
    const row=Math.ceil(b.i/2),side=b.i%2?1:-1,ox=side*row*2.4,oz=-row*2.2,cs=Math.cos(fl.h),sn=Math.sin(fl.h);
    g.position.set(fl.x+ox*cs+oz*sn,fl.y+Math.sin(time*.8+b.i)*.6+row*.3,fl.z-ox*sn+oz*cs);g.rotation.set(0,fl.h,Math.sin(time*.4+b.i)*.1);
    const fl2=Math.sin(time*.35+b.fp)>-.2;flap(g,time*(fl2?11:1.2)+b.fp,fl2?.55:.1);g.visible=!night;}
   else{ /* perched */
    const d=Math.hypot(camP().x-b.pp.x,camP().z-b.pp.z);b.t+=dt;
    if(b.st==='rest'){b.rest=(b.rest||0)+dt;g.position.set(b.pp.x,b.pp.y,b.pp.z);g.rotation.set(0,b.yaw+Math.sin(b.t*.5)*.4*(Math.sin(b.t*.17)>.6?1:0),0);flap(g,0,.05);g.visible=!night;
     if(d<6&&b.rest>8){b.st='fly';b.t=0;b.rest=0;b.a=R(0,TAU);b.cx=b.pp.x+Math.cos(b.a)*14;b.cz=b.pp.z+Math.sin(b.a)*14;if(typeof sfx!=='undefined'&&sfx.gull)sfx.gull();}}
    else if(b.st==='fly'){const k=b.t,a=b.a+k*.35,r=Math.min(14+k*.6,k*5.5),y=b.pp.y+Math.min(k*3.2,12);g.position.set(b.pp.x+Math.cos(a)*r,y,b.pp.z+Math.sin(a)*r);
     g.rotation.set(0,Math.atan2(-Math.sin(a),Math.cos(a)),-.3);g.rotation.order='YXZ';flap(g,time*12+b.fp,.6);
     if(k>16&&d>10){b.st='land';b.t=0;b.from=g.position.clone();}}
    else{const k=Math.min(1,b.t/3.2),e=k*k*(3-2*k);g.position.set(lerp(b.from.x,b.pp.x,e),lerp(b.from.y,b.pp.y,e)+Math.sin(k*Math.PI)*1.2,lerp(b.from.z,b.pp.z,e));
     g.rotation.set(0,Math.atan2(b.pp.x-b.from.x,b.pp.z-b.from.z),0);flap(g,time*10,.5*(1-k)+.05);if(k>=1)b.st='rest';}
   }
  }
 }

 /* ---------------- dolphins, now and then ---------------- */
 const dolGeo=merge([[ball(.5,12),'#ffffff',M(0,0,0,0,0,0,.42,.4,1.5)],[new THREE.ConeGeometry(.08,.4,6),'#ffffff',M(0,-.02,.88,Math.PI/2,0,0)],[new THREE.ConeGeometry(.16,.5,4),'#ffffff',M(0,.4,-.05,-.35,0,0,.2,1,1)],[new THREE.ConeGeometry(.22,.5,4),'#ffffff',M(0,0,-.95,Math.PI/2,0,0,2.2,1,.25)]]);
 const dolMat=new THREE.MeshLambertMaterial({vertexColors:true,color:'#7e93a3'});
 const DOL=[];let dolT=R(25,45);
 function spawnPod(force){
  if(SEA>0&&force!==true)return;
  const a=R(0,TAU),d=R(30,60),cx=camP().x+Math.cos(a)*d,cz=camP().z+Math.sin(a)*d;if(dryAt(cx,cz)||islandsNear(cx,cz,6))return;
  const h=R(0,TAU);for(let i=0;i<3;i++){const g=new THREE.Mesh(dolGeo,dolMat);g.castShadow=false;g.scale.setScalar(R(1.1,1.5));g.rotation.order='YXZ';scene.add(g);
   DOL.push({g,x:cx+Math.cos(h+1.57)*i*3,z:cz+Math.sin(h+1.57)*i*3,h,t:-i*.45,life:0,hit:false});}
 }
 function updateDolphins(dt){
  dolT-=dt;if(dolT<=0&&typeof mode!=='undefined'&&mode==='play'&&DOL.length===0){spawnPod();dolT=R(60,110);}
  for(let i=DOL.length-1;i>=0;i--){const d=DOL[i];d.t+=dt;const T=1.9,k=d.t/T;
   if(d.t<0){d.g.visible=false;continue;}
   const cyc=Math.floor(k),ph=k-cyc,sp=9;d.x+=Math.sin(d.h)*sp*dt;d.z+=Math.cos(d.h)*sp*dt;
   const arc=Math.sin(ph*Math.PI),y=sea(d.x,d.z)+arc*2.4-.6,vy=Math.cos(ph*Math.PI)*Math.PI/T*2.4;
   d.g.visible=true;d.g.position.set(d.x,y,d.z);d.g.rotation.set(-Math.atan2(vy,sp),d.h,0);
   const out=ph>.12&&ph<.88;if(out&&!d.up){d.up=true;splash(d.x,sea(d.x,d.z),d.z,.7);}if(!out&&d.up){d.up=false;splash(d.x,sea(d.x,d.z),d.z,.5);if(typeof sfx!=='undefined'&&sfx.splash&&Math.hypot(d.x-camP().x,d.z-camP().z)<60)sfx.splash(.4);}
   if(cyc>=3){scene.remove(d.g);DOL.splice(i,1);}
  }
 }

 /* ---------------- geckos and crabs on the islands ---------------- */
 const geckoBody=merge([[ball(.045,8),'#ffffff',M(0,.035,0,0,0,0,.72,.42,2)],[ball(.03,8),'#ffffff',M(0,.04,.125,0,0,0,.85,.65,1.35)],[ball(.009,5),'#101010',M(.022,.06,.14)],[ball(.009,5),'#101010',M(-.022,.06,.14)],
  [cyl(.007,.007,.05,5),'#ffffff',M(.05,.02,.05,0,0,1.0)],[cyl(.007,.007,.05,5),'#ffffff',M(-.05,.02,.05,0,0,-1.0)],[cyl(.007,.007,.05,5),'#ffffff',M(.05,.02,-.05,0,0,1.0)],[cyl(.007,.007,.05,5),'#ffffff',M(-.05,.02,-.05,0,0,-1.0)]]);
 const geckoTail=merge([[new THREE.ConeGeometry(.02,.3,6),'#ffffff',M(0,0,-.15,-Math.PI/2,0,0)]]);
 const gMats=['#7a9a46','#a8a24a','#6b8a58','#9a7e4a'].map(c=>new THREE.MeshLambertMaterial({vertexColors:true,color:c}));
 const crabBody=merge([[ball(.07,8),'#ffffff',M(0,.04,0,0,0,0,1.3,.55,1)],[ball(.03,6),'#ffffff',M(.1,.06,.06)],[ball(.03,6),'#ffffff',M(-.1,.06,.06)],[ball(.012,5),'#101010',M(.03,.09,.06)],[ball(.012,5),'#101010',M(-.03,.09,.06)],
  [cyl(.006,.006,.08,4),'#ffffff',M(.1,.02,-.03,0,0,1.2)],[cyl(.006,.006,.08,4),'#ffffff',M(-.1,.02,-.03,0,0,-1.2)],[cyl(.006,.006,.08,4),'#ffffff',M(.09,.02,-.08,0,0,1.2)],[cyl(.006,.006,.08,4),'#ffffff',M(-.09,.02,-.08,0,0,-1.2)]]);
 const cMat=new THREE.MeshLambertMaterial({vertexColors:true,color:'#d8573b'});
 const CRE=[];
 for(const is of ISLANDS){if(is.ph)continue;
  const nG=Math.round(is.r*.2),nC=Math.round(is.r*.12);
  const addG=(k)=>{let s,t=0;do{s=islandSpot(is,Math.random,.3,.82);t++;}while((s.y<2.4||(is.port&&s.x>VX-6&&s.x<VX+34&&Math.abs(s.z-VZ)<17)||inWall(s.x,s.z,s.y+.3))&&t<30);if(t>=30)return;
   const g=new THREE.Group(),m=new THREE.Mesh(geckoBody,gMats[k%4]),tl=new THREE.Group(),tm=new THREE.Mesh(geckoTail,gMats[k%4]);tl.position.z=-.1;tl.add(tm);tm.position.z=.15;
   m.castShadow=false;tm.castShadow=false;g.add(m,tl);g.scale.setScalar(R(.9,1.7));scene.add(g);g.visible=false;
   CRE.push({k:'gecko',g,tl,is,x:s.x,z:s.z,a:R(0,TAU),st:'idle',t:R(0,3),sp:0,lo:2.4});};
  const addC=()=>{let s,t=0;do{s=islandSpot(is,Math.random,.9,1.0);t++;}while((s.y<.45||s.y>1.6||(is.port&&s.x<DOCK.x1+6&&Math.abs(s.z-DOCK.z)<4))&&t<40);if(t>=40)return;
   const g=new THREE.Group(),m=new THREE.Mesh(crabBody,cMat);m.castShadow=false;g.add(m);g.scale.setScalar(R(.9,1.5));scene.add(g);g.visible=false;
   CRE.push({k:'crab',g,is,x:s.x,z:s.z,a:R(0,TAU),st:'idle',t:R(0,3),sp:0,lo:.45,hi:1.6});};
  for(let i=0;i<nG;i++)addG(i);for(let i=0;i<nC;i++)addC();
 }
 function updateCreatures(dt){
  const me=pc.mode==='land'?pc.pos:camP();
  for(const c of CRE){
   const dx=c.x-camP().x,dz=c.z-camP().z;if(dx*dx+dz*dz>85*85){c.g.visible=false;continue;}
   c.g.visible=true;c.t-=dt;
   const dpx=c.x-me.x,dpz=c.z-me.z,dp=Math.hypot(dpx,dpz),scared=dp<(c.k==='gecko'?3.6:3);
   if(scared&&c.st!=='flee'){c.st='flee';c.t=R(.7,1.5);c.a=Math.atan2(dpx,dpz)+R(-.5,.5);c.sp=c.k==='gecko'?2.8:2.2;}
   else if(c.t<=0){if(c.st==='idle'){c.st='move';c.t=R(.3,1.1);c.a+=R(-1.2,1.2);c.sp=c.k==='gecko'?1.3:.9;}else{c.st='idle';c.t=R(1.2,4.5);c.sp=0;}}
   if(c.sp>0){const dir=c.k==='crab'?c.a+Math.PI/2:c.a,nx=c.x+Math.sin(dir)*c.sp*dt,nz=c.z+Math.cos(dir)*c.sp*dt,ny=terrainY(nx,nz);
    const ok=c.k==='gecko'?(ny>=c.lo&&!inWall(nx,nz,ny+.3)):(ny>=c.lo&&ny<=c.hi);
    if(ok){c.x=nx;c.z=nz;}else{c.a+=Math.PI*.6+R(-.4,.4);c.t=Math.min(c.t,.25);}}
   const y=terrainY(c.x,c.z);if(y<-3){c.g.visible=false;continue;}
   c.g.position.set(c.x,y,c.z);
   if(c.k==='gecko'){c.g.rotation.y=c.a+Math.sin(time*(c.sp>0?14:0)+c.x)*.18*(c.sp>0?1:0);c.tl.rotation.y=Math.sin(time*(c.sp>0?12:2.5)+c.z)*(c.sp>0?.5:.15);
    c.g.rotation.x=c.st==='idle'&&Math.sin(time*.6+c.x*3)>.7?-.18:0;}  /* now and then it lifts its head to look around */
   else{c.g.rotation.y=c.a;c.g.rotation.z=Math.sin(time*(c.sp>0?18:0)+c.x)*.06;}
  }
 }

 LIFE.SCH=SCH;LIFE.SH=SH;LIFE.CRE=CRE;LIFE.BIRDS=BIRDS;LIFE.DOL=DOL;LIFE.spawnPod=spawnPod;
 LIFE.update=function(dt){
  if(typeof mode!=='undefined'&&(mode==='title'&&false))return;
  updateFish(dt);updateSharks(dt);updateBirds(dt);updateDolphins(dt);updateCreatures(dt);
 };
})();
