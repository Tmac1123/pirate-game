'use strict';
/* Barnacle Fort: a ruined sea-fort on the hilltop of Coral Teeth. Open to the sky, six bone guards in the yard,
   the Barnacle King on his throne, and a treasury behind an iron gate that lifts when he falls. */
const FORT=(()=>{
 const is=ISLANDS[PH.f],f=is.flat;
 return {is,i:PH.f,x:f.x,z:f.z,y:f.y,W:20,D:20,H:4.4,T:.9,DW:4.2,GW:2.8,
  tz:-5.4,                                   /* the treasury wall sits this far behind the middle of the yard */
  guards:[[-6,2.4],[6,2.4],[-6.4,-2.2],[6.4,-2.2],[-3,6],[3,6]],
  king:[-4.6,-1.2],
  chests:[[-4.2,-8.1,120],[0,-8.4,160],[4.2,-8.1,90]]};
})();
const fort={gate:null,gateY:0,gateWall:null,ring:null,ringT:0};
{
 const F=FORT,cx=F.x,cz=F.z,fy=F.y,W=F.W,D=F.D,H=F.H,T=F.T,rr=seeded(515),p=[],dark=[],X0=cx-W/2,X1=cx+W/2,Z0=cz-D/2,Z1=cz+D/2,top=fy+H;
 const SAND=['#cdbf9f','#bfb08f','#d8ccaf','#b3a585','#c6b898'],KELP='#4f6b44';
 const course=(x0,x1,z0,z1,y0,y1)=>{
  const alongX=(x1-x0)>=(z1-z0),len=alongX?x1-x0:z1-z0;let yy=y0,row=0;
  while(yy<y1-.01){
   const hh=Math.min(y1-yy,.5+rr()*.16);let pos=row%2?-(.4+rr()*1):0;
   while(pos<len){
    const bl=1+rr()*1.5,a=Math.max(0,pos),b=Math.min(len,pos+bl);pos+=bl;if(b-a<.2)continue;
    const g=.035,c=(yy<y0+1.2&&rr()<.18)?KELP:shade(SAND[(rr()*SAND.length)|0],.86+rr()*.22);
    if(alongX)p.push([box(b-a-g,hh-g,z1-z0+(rr()-.5)*.06),c,M(x0+(a+b)/2,yy+hh/2,(z0+z1)/2)]);
    else p.push([box(x1-x0+(rr()-.5)*.06,hh-g,b-a-g),c,M((x0+x1)/2,yy+hh/2,z0+(a+b)/2)]);
   }
   yy+=hh;row++;
  }
 };
 const wallBox=(x0,x1,z0,z1,y1=top,block=true)=>{course(x0,x1,z0,z1,fy-.4,y1);if(block)walls.push({x0,x1,z0,z1,top:y1});};
 /* the curtain wall: back, sides, and the front with a wide gate gap */
 wallBox(X0,X1,Z0,Z0+T);wallBox(X0,X0+T,Z0+T,Z1-T);wallBox(X1-T,X1,Z0+T,Z1-T);
 wallBox(X0,cx-F.DW/2,Z1-T,Z1);wallBox(cx+F.DW/2,X1,Z1-T,Z1);
 /* a broken stretch of wall: the right side has fallen in, leaving a low heap you cannot climb */
 /* merlons along the tops */
 const mer=(x,z,alongX)=>{p.push([box(alongX?.95:T+.1,.8,alongX?T+.1:.95),shade(SAND[(rr()*5)|0],.9+rr()*.15),M(x,top+.4,z)]);};
 for(let x=X0+1;x<X1-.5;x+=1.9){if(Math.abs(x-cx)>F.DW/2+.3)mer(x,Z1-T/2,true);mer(x,Z0+T/2,true);}
 for(let z=Z0+2.4;z<Z1-1.2;z+=1.9){mer(X0+T/2,z,false);mer(X1-T/2,z,false);}
 /* corner towers */
 for(const sx of [X0,X1])for(const sz of [Z0,Z1]){
  const tx=sx+(sx===X0?.2:-.2),tz=sz+(sz===Z0?.2:-.2);
  course(tx-1.7,tx+1.7,tz-1.7,tz+1.7,fy-.4,top+2.6);walls.push({x0:tx-1.7,x1:tx+1.7,z0:tz-1.7,z1:tz+1.7,top:top+2.6});
  p.push([box(4.1,.35,4.1),'#8c7f66',M(tx,top+2.75,tz)]);
  for(const [ax,az] of [[-1.7,-1.7],[1.7,-1.7],[-1.7,1.7],[1.7,1.7],[0,-1.8],[0,1.8],[-1.8,0],[1.8,0]])p.push([box(.8,.8,.8),'#b3a585',M(tx+ax,top+3.3,tz+az)]);
  dark.push([box(.14,1.5,.5),'#2f8f86',M(tx+(sx===X0?1.72:-1.72),top+.3,tz)]);
  lamp(scene,tx,top+3.4,tz,.5);
 }
 /* the treasury wall with its gate gap */
 const tzw=cz+F.tz;
 wallBox(X0+T,cx-F.GW/2,tzw-.3,tzw+.3,fy+4.3);wallBox(cx+F.GW/2,X1-T,tzw-.3,tzw+.3,fy+4.3);
 course(cx-F.GW/2,cx+F.GW/2,tzw-.3,tzw+.3,fy+3.7,fy+4.3);
 /* flagstones with sand drifted in */
 for(let x=X0+T;x<X1-T-.4;x+=1.9)for(let z=Z0+T;z<Z1-T-.4;z+=1.9){
  if(rr()<.2)continue;
  p.push([box(1.84,.05,1.84),shade(rr()<.5?'#8f8a7c':'#9c968a',.88+rr()*.2),M(x+.95,fy+.02,z+.95)]);}
 for(let k=0;k<26;k++)p.push([cyl(.5+rr()*.9,.6+rr()*.9,.04,10),'#dccd9e',M(X0+T+1+rr()*(W-2*T-2),fy+.04,Z0+T+1+rr()*(D-2*T-2))]);
 /* barnacle crust on the outer faces */
 const crust=(x,z,nx,nz)=>{p.push([new THREE.ConeGeometry(.07+rr()*.07,.12+rr()*.1,6),'#e9e4d4',M(x+nx*.05,fy+.1+rr()*2.2,z+nz*.05,nz?Math.PI/2*nz:0,0,nx?-Math.PI/2*nx:0)]);};
 for(let k=0;k<150;k++){const t=rr();crust(X0+1+t*(W-2),Z0,0,-1);}
 for(let k=0;k<150;k++){const t=rr();if(Math.abs(X0+1+t*(W-2)-cx)>F.DW/2+.3)crust(X0+1+t*(W-2),Z1,0,1);}
 for(let k=0;k<110;k++){crust(X0,Z0+1+rr()*(D-2),-1,0);crust(X1,Z0+1+rr()*(D-2),1,0);}
 /* ship's cannon barrels set into the front wall, muzzles out */
 for(const dx of [-6.5,-3.2,3.2,6.5]){p.push([cyl(.22,.3,1.6,12),'#2c2f34',M(cx+dx,fy+2.5,Z1+.8,Math.PI/2,0,0)],[ball(.28,10),'#2c2f34',M(cx+dx,fy+2.5,Z1+1.6)]);}
 /* great anchors flanking the gate */
 for(const s of [-1,1]){
  const ax=cx+s*(F.DW/2+2.6),az=Z1+1.4,q=[];
  q.push([cyl(.14,.16,3.4,10),'#3b3d41',M(0,1.7,0)],[cyl(.1,.1,1.5,8),'#3b3d41',M(0,3.0,0,0,0,Math.PI/2)],[new THREE.TorusGeometry(.7,.13,8,18,Math.PI),'#3b3d41',M(0,.55,0,0,0,Math.PI)],[new THREE.TorusGeometry(.22,.06,8,12),'#4a4c51',M(0,3.55,0)]);
  for(let k=0;k<14;k++)q.push([new THREE.ConeGeometry(.07,.12,6),'#e9e4d4',M((rr()-.5)*.6,.2+rr()*1.7,(rr()-.5)*.3)]);
  const g=mesh(merge(q),mat);g.position.set(ax,fy,az);g.rotation.y=s*.4;g.rotation.z=s*.07;scene.add(g);colliders.push({x:ax,z:az,r:.7});
 }
 /* the throne: a stack of anchors and driftwood, in front of the treasury wall */
 {
  const tx=cx-4.6,tzz=cz+F.tz+1.5;   /* off to one side so the gate stays clear once he falls */
  p.push([box(2.2,.5,1.7),'#6f6554',M(tx,fy+.25,tzz)],[box(1.5,1.0,1.1),'#7d7260',M(tx,fy+1.0,tzz+.1)],[box(1.7,2.3,.4),'#5b5040',M(tx,fy+2.1,tzz-.55)],[box(.35,.7,1.1),'#6a5f4e',M(tx-.9,fy+1.0,tzz+.1)],[box(.35,.7,1.1),'#6a5f4e',M(tx+.9,fy+1.0,tzz+.1)]);
  for(const s of [-1,1])p.push([new THREE.ConeGeometry(.2,1.1,6),'#e9e4d4',M(tx+s*.7,fy+3.5,tzz-.55)],[new THREE.ConeGeometry(.13,.7,6),'#e9e4d4',M(tx+s*1.1,fy+3.1,tzz-.55)]);
  walls.push({x0:tx-1.2,x1:tx+1.2,z0:tzz-.9,z1:tzz+.9,top:fy+.6});
  lamp(scene,tx-1.8,fy+1.4,tzz+.6,.4);lamp(scene,tx+1.8,fy+1.4,tzz+.6,.4);
 }
 /* a fallen mast across the yard: a low obstacle made of circles, with rope and a tangle of canvas */
 {
  const mx0=cx-8.4,mz=cz+5.4,len=7.2;
  p.push([cyl(.28,.34,len,12),'#5d3a1f',M(mx0+len/2,fy+.34,mz,0,0,Math.PI/2)],[box(3.4,.05,1.7),'#d8cca4',M(mx0+2.2,fy+.12,mz+.9,0,.15,0)]);
  for(let k=0;k<6;k++)colliders.push({x:mx0+.5+k*1.2,z:mz,r:.55});
 }
 /* barrels, crates, a coil of rope and heaps of bones */
 for(const [dx,dz] of [[8,7.4],[7.2,8],[-8.6,-1.4],[-8.6,-.4]])p.push(...barrelParts(cx+dx,fy,cz+dz,.34,.85)),colliders.push({x:cx+dx,z:cz+dz,r:.45,h:.85,y:fy});
 for(const [dx,dz] of [[-3.4,2.2],[4.2,-1.6],[-1.2,6.8],[2.6,3.6],[7.6,-3.6],[-7.6,3.4]]){for(let k=0;k<5;k++)p.push([ball(.1+rr()*.08,8),'#d6d0bd',M(cx+dx+(rr()-.5),fy+.1,cz+dz+(rr()-.5),0,rr()*6,0,1,.8,1.2)],[box(.5,.07,.12),'#cfc8b4',M(cx+dx+(rr()-.5)*.8,fy+.06,cz+dz+(rr()-.5)*.8,0,rr()*3,0)]);}
 /* gold in the treasury */
 for(const [dx,dz,s] of [[-2.2,-9,1],[2.4,-9.1,1.2],[-7,-7.6,.9],[7.2,-7.8,.8]]){
  p.push([new THREE.ConeGeometry(.55*s,.4*s,10),'#d9ab3c',M(cx+dx,fy+.2*s,cz+dz)],[new THREE.ConeGeometry(.34*s,.3*s,9),'#e8c25a',M(cx+dx+.3*s,fy+.15*s,cz+dz+.2*s)]);
  for(let k=0;k<7;k++)p.push([cyl(.09,.09,.025,10),'#f0cf62',M(cx+dx+(rr()-.5)*1.3*s,fy+.03+rr()*.04,cz+dz+(rr()-.5)*1.1*s,rr()*.3,0,rr()*.3)]);
 }
 for(const [dx,dz] of F.chests)p.push([box(1.7,.32,1.3),'#8c7f66',M(cx+dx,fy+.16,cz+dz)]);
 scene.add(mesh(merge(p),mat));
 scene.add(mesh(merge(dark),new THREE.MeshBasicMaterial({vertexColors:true}),false));
 /* the great doors, flung back; skull over the arch; the sign */
 {
  const q=[];
  for(const s of [-1,1]){
   q.push([box(2.2,3.7,.16),'#4a2c17',M(cx+s*(F.DW/2+1.1),fy+1.85,Z1+.9,0,s*.0,0)]);
   for(const y of [.7,1.85,3.0])q.push([box(2.25,.15,.2),'#2d2f33',M(cx+s*(F.DW/2+1.1),fy+y,Z1+.9)]);
  }
  q.push([box(F.DW+1.4,.5,1.2),'#8c7f66',M(cx,fy+4.0,Z1-.45)]);
  scene.add(mesh(merge(q),wood));
  const sk=[[ball(.45,16),'#e9e4d4',M(cx,fy+4.6,Z1+.2,0,0,0,1,1.08,.85)],[box(.46,.22,.32),'#d8d2c0',M(cx,fy+4.12,Z1+.36)],[ball(.11,8),'#14110e',M(cx-.18,fy+4.65,Z1+.56)],[ball(.11,8),'#14110e',M(cx+.18,fy+4.65,Z1+.56)]];
  scene.add(mesh(merge(sk),mat));
  const sign=signBoard('BARNACLE FORT',4.6);sign.position.set(cx,fy+3.45,Z1+.55);scene.add(sign);
 }
 for(const s of [-1,1]){const bx=cx+s*(F.DW/2+.9),bz=Z1+3.2;
  scene.add(mesh(merge([[cyl(.06,.09,1.1,8),'#2d2f33',M(bx,fy+.55,bz)],[new THREE.CylinderGeometry(.34,.16,.3,12),'#2d2f33',M(bx,fy+1.2,bz)],[cyl(.3,.3,.04,12),'#3a1a0e',M(bx,fy+1.34,bz)]]),mat));
  lamp(scene,bx,fy+1.55,bz,.5);colliders.push({x:bx,z:bz,r:.42});}
 for(const [dx,dz] of [[-8.6,6],[8.6,6],[-8.6,-3],[8.6,-3]])lamp(scene,cx+dx,fy+3.2,cz+dz,.3);
 for(const dx of [-2.4,2.4])lamp(scene,cx+dx,fy+2.6,cz+F.tz+.9,.35);
 /* the treasury gate */
 {
  const g=new THREE.Group(),q=[],n=Math.round(F.GW/.28);
  for(let i=0;i<=n;i++){const x=-F.GW/2+.1+i*(F.GW-.2)/n;q.push([cyl(.05,.05,3.6,8),'#3a3633',M(x,1.8,0)],[new THREE.ConeGeometry(.08,.22,6),'#3a3633',M(x,3.7,0)]);}
  for(const y of [.5,1.7,2.9])q.push([box(F.GW,.1,.1),'#2e2a28',M(0,y,0)]);
  g.add(mesh(merge(q),mat));g.position.set(cx,fy,tzw);scene.add(g);fort.gate=g;
  fort.gateWall={x0:cx-F.GW/2,x1:cx+F.GW/2,z0:tzw-.18,z1:tzw+.18,top:fy+3.6};walls.push(fort.gateWall);
 }
}
function placeFortChests(){
 for(let i=chests.length-1;i>=0;i--)if(String(chests[i].id).startsWith('fr')){scene.remove(chests[i].o);chests.splice(i,1);}
 FORT.chests.forEach(([dx,dz,value],k)=>{
  const o=chestModel(true);o.position.set(FORT.x+dx,FORT.y+.32,FORT.z+dz);o.rotation.y=0;scene.add(o);
  const gl=glow(o,0,1,0,'#ffb030',3,0);gl.material.opacity=.35;glows.find(q=>q.s===gl).base=.3;
  chests.push({o,x:FORT.x+dx,z:FORT.z+dz,open:0,value,island:FORT.i,id:'fr'+k,vault:true});
 });
}
placeFortChests();
function fortSpawn(){
 const got=state.loot.got;
 FORT.guards.forEach(([dx,dz],k)=>{
  if(got['fg'+k]||skeletons.some(s=>s.fort&&s.slot==='f'+k&&!s.dead))return;
  const p=makeSkeleton('guard'),x=FORT.x+dx,z=FORT.z+dz;p.g.position.set(x,FORT.y,z);scene.add(p.g);
  skeletons.push({p,island:FORT.i,x,y:FORT.y,z,hx:x,hz:z,hp:115,max:115,cool:1,dead:false,face:rand(0,6),wanderT:rand(0,3),flash:0,crypt:true,fort:true,slot:'f'+k,sight:7,dmg:7,rate:1.4,reach:1.55,spd:3.2,h:1.35});
 });
 if(!got.king&&!skeletons.some(s=>s.fort&&s.boss&&!s.dead)){
  const p=makeSkeleton('king'),x=FORT.x+FORT.king[0],z=FORT.z+FORT.king[1];p.g.position.set(x,FORT.y,z);p.g.scale.setScalar(1.7);scene.add(p.g);
  skeletons.push({p,island:FORT.i,x,y:FORT.y,z,hx:x,hz:z,hp:700,max:700,cool:1.5,dead:false,face:Math.PI,wanderT:rand(0,3),flash:0,crypt:true,fort:true,boss:true,bossName:'The Barnacle King',slot:'k',sight:10.5,dmg:13,rate:1.9,reach:3.1,spd:2.7,h:2.4,slam:true,slamCd:4,wind:0,summoned:false});
 }
}
function fortDown(s){
 const got=state.loot.got;
 if(s.boss){
  got.king=1;state.coins+=150;dayBounty('dungeon');sfx.chest();shake=1.6;
  for(const q of skeletons.slice())if(q.fort&&q.summon&&!q.dead){q.dead=true;scene.remove(q.p.g);skeletons.splice(skeletons.indexOf(q),1);debris(new V(q.x,q.y+1,q.z),14,'#e8e2d0',q.y);}
  let extra='';if(!WARD.claimed.fort){WARD.claimed.fort=1;addGems(25);extra=' and 25 gems';}
  banner('The Barnacle King falls','+150 coins'+extra+'. The treasury gate lifts');save();
 }else if(s.summon){
  toast('A summoned guard crumbles');
 }else{
  got['fg'+s.slot.slice(1)]=1;
  const left=skeletons.filter(q=>q.fort&&!q.boss&&!q.summon&&!q.dead).length;
  toast(left?'Fort guard down. '+left+' left in the yard':'The yard is quiet. Only the King remains');
 }
}
/* the King's ground slam: a red ring blooms, then the ground jumps. Walk out of it. Past half health he calls up three more guards. */
const FORT_SLAM_R=5.6;
function kingSlam(s,dt,d,me_){
 if(!fort.ring){const m=new THREE.Mesh(new THREE.RingGeometry(.2,1,40),new THREE.MeshBasicMaterial({color:'#ff3a22',transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));m.rotation.x=-Math.PI/2;scene.add(m);fort.ring=m;}
 if(s.wind>0){
  s.wind-=dt;const k=1-s.wind/.95;fort.ring.visible=true;fort.ring.position.set(s.x,s.y+.12,s.z);fort.ring.scale.setScalar(FORT_SLAM_R*(.35+.65*k));fort.ring.material.opacity=.25+.45*k;
  s.p.armR.rotation.x=-2.9+k*.4;
  if(s.wind<=0){
   s.slamCd=4.5+Math.random()*1.6;fort.ringT=.3;fort.ring.scale.setScalar(FORT_SLAM_R);fort.ring.material.opacity=.8;
   shake=Math.max(shake,2.2);sfx.hit(1);sfx.thunder();explode(new V(s.x,s.y+.3,s.z),.7);debris(new V(s.x,s.y+.2,s.z),24,'#cdbf9f',s.y);
   const dd=Math.hypot(s.x-me_.x,s.z-me_.z);
   if(pc.mode==='land'&&dd<FORT_SLAM_R&&Math.abs(me_.y-s.y)<2.6){
    hurtPlayer(16);const ux=(me_.x-s.x)/(dd||1),uz=(me_.z-s.z)/(dd||1),[wx,wz]=collideWalls(pc.pos.x+ux*2.6,pc.pos.z+uz*2.6,.4);pc.pos.x=wx;pc.pos.z=wz;
   }
   return false;
  }
  return true;
 }
 s.slamCd-=dt;
 if(!s.summoned&&s.hp<s.max*.5){
  s.summoned=true;toast('The Barnacle King calls his guard');sfx.horn&&sfx.horn();
  [[-4,2],[4,2],[0,5]].forEach(([dx,dz],k)=>{
   const p=makeSkeleton('guard'),x=s.x+dx,z=s.z+dz;p.g.position.set(x,s.y,z);scene.add(p.g);
   skeletons.push({p,island:FORT.i,x,y:s.y,z,hx:x,hz:z,hp:80,max:80,cool:1,dead:false,face:rand(0,6),wanderT:1,flash:0,crypt:true,fort:true,summon:true,slot:'fs'+k,sight:14,dmg:6,rate:1.45,reach:1.55,spd:3.3,h:1.35,aggro:true,wakeT:.6});
   debris(new V(x,s.y+1,z),10,'#cdbf9f',s.y);
  });
 }
 if(s.slamCd<=0&&d<FORT_SLAM_R+1.6){s.wind=.95;sfx.creak();return true;}
 return false;
}
function fortBar(){const w=skeletons.find(s=>s.fort&&s.boss&&!s.dead&&s.aggro);return w?{name:w.bossName,frac:clamp(w.hp/w.max,0,1)}:null;}
const inTreasury=(x,z)=>Math.abs(x-FORT.x)<FORT.W/2-FORT.T&&z<FORT.z+FORT.tz+.5&&z>FORT.z-FORT.D/2;
function updateFort(dt){
 if(!fort.gate)return;
 const want=!!state.loot.got.king||(pc.mode==='land'&&inTreasury(pc.pos.x,pc.pos.z));
 fort.gateY+=((want?3.9:0)-fort.gateY)*Math.min(1,dt*(want?1.6:3));fort.gate.position.y=FORT.y+fort.gateY;
 const shut=fort.gateY<3.0,has=walls.includes(fort.gateWall);
 if(shut&&!has)walls.push(fort.gateWall);else if(!shut&&has)walls.splice(walls.indexOf(fort.gateWall),1);
 if(fort.ring&&fort.ringT>0){fort.ringT-=dt;fort.ring.material.opacity=Math.max(0,fort.ringT/.3*.8);if(fort.ringT<=0)fort.ring.visible=false;}
 else if(fort.ring&&!skeletons.some(s=>s.wind>0)&&fort.ringT<=0)fort.ring.visible=false;
}
