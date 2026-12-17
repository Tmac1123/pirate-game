'use strict';
/* The Black Tide: dead islands under a storm that never ends. Gallows, graveyards, drowned wrecks, a rotted pier,
   a whirlpool and pale wisps over the water. Only built when this sea is loaded. */
var TIDE=null;
(function(){
 if(SEA!==2)return;
 const BONE='#cfc8b0',DEAD='#3a3a36',WOOD='#3b2f26',GL='#46ffc0';
 const add=(p,m=mat)=>{if(p.length)scene.add(mesh(merge(p),m));};
 const gl=(x,y,z,s,b=.35)=>glow(scene,x,y,z,'#46ffb0',s,b);
 const lantern=(p,x,y,z)=>{p.push([cyl(.04,.04,.5,5),'#222',M(x,y+.35,z)]);const o=new THREE.Mesh(ball(.16,8),lampMat);o.material=new THREE.MeshBasicMaterial({color:new THREE.Color(.5,2,1.4)});o.position.set(x,y,z);scene.add(o);gl(x,y,z,2.8,.35);};
 const deadTree=(p,s,r,sc=1)=>{const h=(3+r()*3.4)*sc,lx=(r()-.5)*2,lz=(r()-.5)*2;let prev=new V(s.x,s.y-.2,s.z),top=prev;
  for(let n=1;n<=5;n++){const t=n/5,q=new V(s.x+lx*t*t+Math.sin(n*1.7+s.x)*.2,s.y+h*t,s.z+lz*t*t);p.push(rod(prev,q,.3*sc-t*.2*sc,DEAD,.28*sc-t*.2*sc));prev=q;if(n===3)top=q;}
  for(let b=0;b<5;b++){const a=b*1.4+r(),st=b<2?top:prev,e=new V(st.x+Math.cos(a)*(1.2+r()*1.2),st.y+.7+r()*1.2,st.z+Math.sin(a)*(1.2+r()*1.2));p.push(rod(st,e,.09*sc,DEAD,.03));
   const e2=new V(e.x+Math.cos(a+.5)*.9,e.y+.6,e.z+Math.sin(a+.5)*.9);p.push(rod(e,e2,.05*sc,DEAD,.02));}};
 const spot=(is,r,a,b,minY=1.4)=>{for(let k=0;k<80;k++){const s=islandSpot(is,r,a,b);if(s.y>minY&&!colliders.some(c=>Math.hypot(c.x-s.x,c.z-s.z)<c.r+1.4))return s;}return null;};

 /* every island: bare trees, bones, dark rock */
 ISLANDS.forEach((is,idx)=>{
  if(is.ph||is.th!=='tide')return;const r=seeded(1200+idx),p=[];
  for(let k=0;k<Math.round(is.r*.45);k++){const s=spot(is,r,.25,.9,1.8);if(!s||s.y>is.h*.75)continue;deadTree(p,s,r);colliders.push({x:s.x,z:s.z,r:.45});}
  for(let k=0;k<Math.round(is.r*.35);k++){const s=spot(is,r,.3,.95,1);if(!s)continue;const sc=.35+r()*.5;p.push([ball(sc,6),BONE,M(s.x,s.y+sc*.4,s.z,r()*3,r()*3,0,1,.7,1)],[ball(sc*.3,6),'#111',M(s.x+sc*.25,s.y+sc*.5,s.z+sc*.5)]); /* skulls */}
  for(let k=0;k<Math.round(is.r*.3);k++){const s=spot(is,r,.35,.9,1.2);if(!s)continue;const a=r()*3;p.push([cyl(.07,.07,1.6,5),BONE,M(s.x,s.y+.6,s.z,.15,a,.12)],[cyl(.06,.06,1.1,5),BONE,M(s.x+.25,s.y+.4,s.z,.1,a,.9)]);} /* bones */
  add(p);
 });

 /* ---- Gallows Hollow (1): gallows, a giant ribcage, lanterns ---- */
 {
  const is=ISLANDS[1],r=seeded(1301),p=[];
  for(let n=0;n<3;n++){const s=spot(is,r,.18,.5,3);if(!s)continue;const yaw=r()*3,gy=s.y;
   const ax=Math.cos(yaw),az=Math.sin(yaw);
   p.push([box(.5,7,.5),WOOD,M(s.x,gy+3.5,s.z)],[box(.5,7,.5),WOOD,M(s.x+ax*5,gy+3.5,s.z+az*5)],[box(.6,.6,5.8),WOOD,M(s.x+ax*2.5,gy+7.1,s.z+az*2.5,0,-yaw,0)],[box(1.6,.3,1.6),'#2a2420',M(s.x+ax*2.5,gy+.15,s.z+az*2.5)]);
   p.push([cyl(.04,.04,2.4,5),'#8a7a5a',M(s.x+ax*2.5,gy+5.8,s.z+az*2.5)],[new THREE.TorusGeometry(.35,.05,5,12),'#8a7a5a',M(s.x+ax*2.5,gy+4.5,s.z+az*2.5,Math.PI/2,0,0)]);
   lantern(p,s.x+ax*.1,gy+6.2,s.z+az*.1);colliders.push({x:s.x,z:s.z,r:.5},{x:s.x+ax*5,z:s.z+az*5,r:.5});}
  /* ribs of something enormous */
  const s=spot(is,r,.4,.8,2)||spot(is,r,.3,.9,1);
  if(s){const yaw=r()*3;for(let k=-6;k<=6;k++){const t=1-Math.abs(k)/7,R=2.2+6*t;const ax=Math.cos(yaw),az=Math.sin(yaw);
    p.push([new THREE.TorusGeometry(R,.34,6,14,Math.PI),BONE,M(s.x-az*k*1.6,s.y-.4,s.z+ax*k*1.6,0,-yaw+Math.PI/2,0)]);}
   p.push([box(.8,.8,22),BONE,M(s.x,s.y+.2,s.z,0,-yaw+Math.PI/2+Math.PI/2,0)]);colliders.push({x:s.x,z:s.z,r:2});}
  add(p);
 }
 /* ---- Widow's Rest (2): a graveyard and a ruined chapel ---- */
 {
  const is=ISLANDS[2],r=seeded(1302),p=[],c=spot(is,r,.1,.4,2.2)||{x:is.x,z:is.z,y:groundHeight(is,is.x,is.z)};
  for(let row=0;row<4;row++)for(let col=0;col<5;col++){const x=c.x-9+col*3+(r()-.5),z=c.z-6+row*3.4+(r()-.5),y=landY(is,x,z);if(y<1.4)continue;
   p.push([box(.9,1.3+r()*.5,.22),'#6a7378',M(x,y+.6,z,(r()-.5)*.25,r()*.3,(r()-.5)*.2)]);if(r()<.4)p.push([box(.18,1,.18),'#6a7378',M(x,y+1.7,z),],[box(.7,.18,.18),'#6a7378',M(x,y+1.9,z)]);colliders.push({x,z,r:.5,h:1.2,y});}
  const y0=landY(is,c.x+10,c.z);
  for(const [dx,dz,w,d,h] of [[10,-3,.7,6,5],[10,3,.7,4,3.2],[13.2,0,6.4,.7,4.4],[7,-3,.7,2,2]]){p.push([box(w,h,d),'#555d60',M(c.x+dx,y0+h/2,c.z+dz)]);colliders.push({x:c.x+dx,z:c.z+dz,r:Math.max(w,d)*.55});}
  lantern(p,c.x+8,y0+2.2,c.z+1.5);lantern(p,c.x-9.5,landY(is,c.x-9.5,c.z)+1.2,c.z-6);
  add(p);
 }
 /* ---- Bone Harbor (3): a rotten pier, drowned wrecks, skull heaps ---- */
 {
  const is=ISLANDS[3],r=seeded(1303),p=[];
  const a=1.15,R0=coast(is,a),x0=is.x+Math.cos(a)*R0*.78,z0=is.z+Math.sin(a)*R0*.78,dx=Math.cos(a),dz=Math.sin(a);
  for(let k=0;k<26;k++){const x=x0+dx*k*.75,z=z0+dz*k*.75;p.push([box(.62,.14,2.6),WOOD,M(x,.95+Math.sin(k)*.02,z,0,-a+Math.PI/2,0)]);if(k%4===0)for(const s of [-1,1])p.push([cyl(.14,.17,4,6),'#2a211b',M(x-dz*s*1.2,-.9,z+dx*s*1.2)]);}
  lantern(p,x0+dx*10,2.2,z0+dz*10);lantern(p,x0+dx*17,2.2,z0+dz*17);
  for(let n=0;n<4;n++){const aa=r()*6.28,RR=coast(is,aa)*(1.3+r()*.5),x=is.x+Math.cos(aa)*RR,z=is.z+Math.sin(aa)*RR,yaw=r()*3,sc=.8+r()*.6;
   for(let k=-4;k<=4;k++)p.push([new THREE.TorusGeometry((2.4-Math.abs(k)*.2)*sc,.14,6,10,Math.PI),'#2d2620',M(x+Math.cos(yaw)*k*1.2*sc,.5,z+Math.sin(yaw)*k*1.2*sc,.12,-yaw,Math.PI)]);
   p.push([box(.3,.3,10*sc),'#2d2620',M(x,.3,z,0,-yaw+Math.PI/2,0)],[cyl(.18,.24,6,6),'#2d2620',M(x,2.8,z,.25,0,.5)]);lantern(p,x,3.6,z);}
  for(let n=0;n<4;n++){const s=spot(is,r,.3,.7,2);if(!s)continue;for(let k=0;k<14;k++)p.push([ball(.22,6),BONE,M(s.x+(r()-.5)*1.6,s.y+.15+r()*.5,s.z+(r()-.5)*1.6,r()*3,0,0,1,.85,1)]);colliders.push({x:s.x,z:s.z,r:1});}
  add(p);
 }
 /* ---- The Maelstrom Teeth (4): black spires and the whirlpool beside them ---- */
 let whirl=null;
 {
  const is=ISLANDS[4],r=seeded(1304),p=[],spire=MAT({color:'#1a2024'});
  for(let k=0;k<22;k++){const s=spot(is,r,.05,.95,.6);if(!s)continue;const h=4+r()*15,w=.8+r()*1.6;
   p.push([new THREE.ConeGeometry(w,h,5),'#222a30',M(s.x,s.y+h/2-.6,s.z,(r()-.5)*.3,r()*3,(r()-.5)*.3)]);colliders.push({x:s.x,z:s.z,r:w*.9});}
  scene.add(mesh(merge(p),spire));
  const wx=is.x+is.r*1.9,wz=is.z-is.r*1.1;
  /* the whirlpool: dark rings that spin and a pale core, kept near the water surface */
  const g=new THREE.Group();g.position.set(wx,.35,wz);scene.add(g);
  const tex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='rgba(0,0,0,0)';x.clearRect(0,0,256,256);
   for(let a=0;a<4;a++){x.beginPath();for(let t=0;t<=60;t++){const u=t/60,rr=8+u*118,an=a*Math.PI/2+u*9;x.lineTo(128+Math.cos(an)*rr,128+Math.sin(an)*rr);}x.strokeStyle='rgba(170,235,225,.32)';x.lineWidth=5;x.stroke();}
   const gr=x.createRadialGradient(128,128,0,128,128,128);gr.addColorStop(0,'rgba(0,0,0,.95)');gr.addColorStop(.35,'rgba(2,10,14,.6)');gr.addColorStop(1,'rgba(0,0,0,0)');x.globalCompositeOperation='destination-over';x.fillStyle=gr;x.fillRect(0,0,256,256);
   const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
  const disc=new THREE.Mesh(new THREE.CircleGeometry(60,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:.8}));g.add(disc);
  whirl={g,disc,x:wx,z:wz,R:60};
 }

 /* pale wisps over the water */
 const WN=140,wPos=new Float32Array(WN*3),wSeed=Array.from({length:WN},()=>[Math.random()*120-60,Math.random()*4,Math.random()*120-60,.3+Math.random()]);
 const wGeo=new THREE.BufferGeometry();wGeo.setAttribute('position',new THREE.BufferAttribute(wPos,3));
 const wisps=new THREE.Points(wGeo,new THREE.PointsMaterial({size:.5,color:new THREE.Color(.4,1.6,1.1),transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false}));wisps.frustumCulled=false;scene.add(wisps);
 let tt=0,pullT=0;
 TIDE={whirl,
  update(dt){
   tt+=dt;const cp=camera.position;
   for(let i=0;i<WN;i++){const s=wSeed[i];wPos[i*3]=cp.x+s[0]+Math.sin(tt*.4*s[3]+i)*4;wPos[i*3+1]=seaHeight(cp.x+s[0],cp.z+s[2],time)+1+s[1]+Math.sin(tt*s[3]+i)*.8;wPos[i*3+2]=cp.z+s[2]+Math.cos(tt*.35*s[3]+i*1.3)*4;}
   wGeo.attributes.position.needsUpdate=true;
   if(whirl){whirl.disc.rotation.y-=dt*.9;
    /* a gentle pull toward the eye: keep your distance, or sail out with the wind */
    const dx=whirl.x-state.x,dz=whirl.z-state.z,d=Math.hypot(dx,dz);
    if(d<whirl.R*.9&&d>1&&typeof PARTY!=='undefined'&&!PARTY.on){const f=(1-d/(whirl.R*.9))*5.5;state.x+=dx/d*f*dt;state.z+=dz/d*f*dt;
     if(d<14){pullT-=dt;if(pullT<=0){pullT=1;hurtShipDirect(6);}}}}
  }};
 function hurtShipDirect(d){if(CINE.on)return;state.hull-=d;shake=Math.max(shake,.6);sfx.hit(.8);toast('The whirlpool is tearing at your hull! Sail away');state.cause='whirlpool';if(state.hull<=0){state.hull=0;gameOver();}}
})();
