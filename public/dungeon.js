'use strict';
/* the Drowned Crypt: a walled hall cut into the hill on Dead Man's Reach, guarded by bone guards and the Warden, with a vault behind an iron gate */
const CRYPT=(()=>{
 const is=ISLANDS[PH.c],f=is.flat;
 return {is,i:PH.c,x:f.x,z:f.z,y:f.y,W:17,D:15,H:5.4,T:.6,DW:3.4,GW:2.8,
  vz:-4.0,                       /* the vault wall sits this far behind the middle of the hall */
  guards:[[-5.4,0.6],[5.4,0.6],[-2.6,-1.2],[2.6,-1.2],[0,1.8]],
  warden:[0,-2.6],
  chests:[[-4,-6.2,70],[0,-6.5,120],[4,-6.2,70]]};
})();
const crypt={gate:null,gateY:0,walls:null,gateWall:null,chestsBuilt:false};
{
 const C0=CRYPT,cx=C0.x,cz=C0.z,fy=C0.y,W=C0.W,D=C0.D,H=C0.H,T=C0.T,rr=seeded(404),p=[],dark=[],X0=cx-W/2,X1=cx+W/2,Z0=cz-D/2,Z1=cz+D/2,top=fy+H;
 const STONE=['#8c887e','#827e75','#938f84','#7a766d','#989388'],MOSS='#5d6b46';
 /* a wall built the way a mason would: courses of uneven blocks with the joints staggered */
 const course=(x0,x1,z0,z1,y0,y1,rough=.03)=>{
  const alongX=(x1-x0)>=(z1-z0),len=alongX?x1-x0:z1-z0;let yy=y0,row=0;
  while(yy<y1-.01){
   const hh=Math.min(y1-yy,.46+rr()*.14);let pos=row%2?-(.4+rr()*.9):0;
   while(pos<len){
    const bl=.9+rr()*1.4,a=Math.max(0,pos),b=Math.min(len,pos+bl);pos+=bl;if(b-a<.18)continue;
    const g=.03,c=(yy<y0+1.4&&rr()<.14)?MOSS:shade(STONE[(rr()*STONE.length)|0],.88+rr()*.22);
    if(alongX)p.push([box(b-a-g,hh-g,z1-z0+(rr()-.5)*rough*2),c,M(x0+(a+b)/2,yy+hh/2,(z0+z1)/2)]);
    else p.push([box(x1-x0+(rr()-.5)*rough*2,hh-g,b-a-g),c,M((x0+x1)/2,yy+hh/2,z0+(a+b)/2)]);
   }
   yy+=hh;row++;
  }
 };
 const wallBox=(x0,x1,z0,z1,y1=top,block=true)=>{course(x0,x1,z0,z1,fy-.3,y1);if(block)walls.push({x0,x1,z0,z1,top:y1});};
 /* outer shell */
 wallBox(X0,X1,Z0,Z0+T);
 wallBox(X0,X0+T,Z0+T,Z1-T);wallBox(X1-T,X1,Z0+T,Z1-T);
 wallBox(X0,cx-C0.DW/2,Z1-T,Z1);wallBox(cx+C0.DW/2,X1,Z1-T,Z1);
 course(cx-C0.DW/2,cx+C0.DW/2,Z1-T,Z1,fy+3.6,top);
 /* the vault wall, with the gate gap in the middle */
 const vz=cz+C0.vz;
 wallBox(X0+T,cx-C0.GW/2,vz-.25,vz+.25,fy+5);wallBox(cx+C0.GW/2,X1-T,vz-.25,vz+.25,fy+5);
 course(cx-C0.GW/2,cx+C0.GW/2,vz-.25,vz+.25,fy+3.7,fy+5);
 /* corner buttresses, a cornice, door jambs */
 for(const sx of [X0,X1])for(const sz of [Z0,Z1]){
  p.push([box(1.05,H+.5,1.05),'#6f6b63',M(sx,fy+H/2-.05,sz)],[box(1.25,.3,1.25),'#605c55',M(sx,top+.2,sz)],[box(1.2,.35,1.2),'#605c55',M(sx,fy+.1,sz)]);
  walls.push({x0:sx-.52,x1:sx+.52,z0:sz-.52,z1:sz+.52,top:top});
 }
 for(const [a,b,c,d] of [[X0,X1,Z0-.12,Z0+.1],[X0,X1,Z1-.1,Z1+.12]])p.push([box(b-a,.28,d-c+.3),'#6f6b63',M((a+b)/2,top-.1,(c+d)/2)]);
 for(const [a,b,c,d] of [[X0-.12,X0+.1,Z0,Z1],[X1-.1,X1+.12,Z0,Z1]])p.push([box(b-a+.3,.28,d-c),'#6f6b63',M((a+b)/2,top-.1,(c+d)/2)]);
 for(const s of [-1,1]){
  p.push([box(.55,3.7,.95),'#6f6b63',M(cx+s*(C0.DW/2+.05),fy+1.55,Z1+.12)],[box(.75,.3,1.15),'#605c55',M(cx+s*(C0.DW/2+.05),fy+3.55,Z1+.12)]);
  walls.push({x0:cx+s*(C0.DW/2+.05)-.28,x1:cx+s*(C0.DW/2+.05)+.28,z0:Z1-.35,z1:Z1+.6,top:fy+3.7});
 }
 p.push([box(C0.DW+1.3,.4,1.05),'#605c55',M(cx,fy+3.82,Z1+.12)]);
 /* narrow slits in the side walls, glowing faintly teal from within */
 for(const s of [X0,X1])for(const z of [cz-4.4,cz-.2,cz+4]){const o=s===X0?-1:1;dark.push([box(.12,1.7,.42),'#2f8f86',M(s+o*.04,fy+3.1,z)]);p.push([box(.18,.14,.7),'#5b574f',M(s+o*.04,fy+4.04,z)],[box(.18,.14,.7),'#5b574f',M(s+o*.04,fy+2.14,z)]);}
 /* floor of flagstones with a ragged carpet down the aisle */
 for(let x=X0+T;x<X1-T-.3;x+=1.0)for(let z=Z0+T;z<Z1-T-.3;z+=1.0)
  p.push([box(.97,.05,.97),shade(rr()<.5?'#6c6a64':'#77746c',.9+rr()*.18),M(x+.5,fy+.02,z+.5)]);
 p.push([box(2.2,.025,Z1-vz-.4),'#5a2528',M(cx,fy+.055,(Z1+vz)/2)],[box(.14,.03,Z1-vz-.4),'#c29a4a',M(cx-1.1,fy+.062,(Z1+vz)/2)],[box(.14,.03,Z1-vz-.4),'#c29a4a',M(cx+1.1,fy+.062,(Z1+vz)/2)]);
 /* pillars */
 const pillars=[[-3.7,3.4],[3.7,3.4],[-3.7,-.4],[3.7,-.4]];
 for(const [dx,dz] of pillars){const x=cx+dx,z=cz+dz;
  p.push([cyl(.5,.58,H-.2,16),'#8a867c',M(x,fy+H/2,z)],[box(1.25,.35,1.25),'#6f6b63',M(x,fy+.18,z)],[box(1.3,.38,1.3),'#6f6b63',M(x,top-.2,z)]);
  colliders.push({x,z,r:.62});
 }
 /* stone coffins along the side walls, one with its lid slid aside */
 const cof=[[-6.6,3.0,0],[6.6,3.0,0],[-6.6,-1.0,1],[6.6,-1.0,0]];
 for(const [dx,dz,open] of cof){const x=cx+dx,z=cz+dz;
  p.push([box(1.5,.8,2.7),'#7d796f',M(x,fy+.4,z)],[box(1.62,.12,2.82),'#6f6b63',M(x,fy+.84,z)]);
  if(open){p.push([box(1.4,.34,2.6),'#8c887e',M(x+.45,fy+1.05,z+.35,0,.5,.12)],[box(1.1,.05,2.3),'#16130f',M(x,fy+.9,z)]);}
  else{p.push([box(1.4,.34,2.6),'#8c887e',M(x,fy+1.04,z)],[box(.14,.05,1.8),'#6a665e',M(x,fy+1.23,z)],[box(.9,.05,.14),'#6a665e',M(x,fy+1.23,z-.2)]);}
  walls.push({x0:x-.8,x1:x+.8,z0:z-1.4,z1:z+1.4,top:fy+1.2});
 }
 /* plinths for the vault chests, bones and gold */
 for(const [dx,dz] of C0.chests){p.push([box(1.7,.32,1.3),'#6f6b63',M(cx+dx,fy+.16,cz+dz)]);}
 for(const [dx,dz,s] of [[-2.6,-6.8,1],[2.6,-6.9,1.2],[-6.1,-5.3,.8],[6.2,-5.5,.9],[1.9,-5.6,.7]]){
  p.push([new THREE.ConeGeometry(.55*s,.4*s,10),'#d9ab3c',M(cx+dx,fy+.2*s,cz+dz)],[new THREE.ConeGeometry(.34*s,.3*s,9),'#e8c25a',M(cx+dx+.3*s,fy+.15*s,cz+dz+.2*s)]);
  for(let k=0;k<7;k++)p.push([cyl(.09,.09,.025,10),'#f0cf62',M(cx+dx+(rr()-.5)*1.3*s,fy+.03+rr()*.04,cz+dz+(rr()-.5)*1.1*s,rr()*.3,0,rr()*.3)]);
 }
 /* a toppled column and bones on the apron outside */
 p.push([cyl(.5,.5,3.6,12),'#8a867c',M(cx+8.2,fy+.45,Z1+4.2,0,.5,Math.PI/2)],[cyl(.62,.62,.25,12),'#6f6b63',M(cx+6.35,fy+.45,Z1+4.95,0,.5,Math.PI/2)]);
 colliders.push({x:cx+8.2,z:Z1+4.2,r:.9},{x:cx+7.2,z:Z1+4.6,r:.8},{x:cx+9.2,z:Z1+3.8,r:.8});
 for(const [dx,dz] of [[-2.2,2.6],[2.8,3.4],[-4.6,1.9]]){p.push([ball(.17,10),'#d6d0bd',M(cx+dx,fy+.18,Z1+dz,0,rr()*6,0,1,.9,1.1)],[box(.3,.08,.16),'#cfc8b4',M(cx+dx+.2,fy+.05,Z1+dz+.2,0,rr()*3,0)]);}
 scene.add(mesh(merge(p),mat));
 scene.add(mesh(merge(dark),new THREE.MeshBasicMaterial({vertexColors:true}),false));
 /* roof; it lifts away while you are inside, like the village houses */
 const roof=roofMesh(W+.4,D+.4,H,'#4b535a','#8c887e');roof.m.position.set(cx,fy,cz);
 houses.push({id:'crypt',name:'The Drowned Crypt',x:cx,z:cz,w:W,d:D,h:H,door:'n',roof:roof.m,top:fy+H+roof.rise,fy});
 /* wooden doors flung back against the front wall, a skull over the lintel, the sign beneath */
 {
  const q=[];
  for(const s of [-1,1]){
   q.push([box(1.75,3.3,.14),'#4a2c17',M(cx+s*(C0.DW/2+.95),fy+1.65,Z1+.62)]);
   for(const y of [.6,1.65,2.7])q.push([box(1.8,.14,.18),'#2d2f33',M(cx+s*(C0.DW/2+.95),fy+y,Z1+.62)]);
   for(const x of [-.6,0,.6])for(const y of [.6,1.65,2.7])q.push([ball(.05,6),'#55575c',M(cx+s*(C0.DW/2+.95)+x,fy+y,Z1+.72)]);
  }
  scene.add(mesh(merge(q),wood));
  const sk=[[ball(.4,16),'#d6d0bd',M(cx,fy+5.0,Z1+.36,0,0,0,1,1.08,.85)],[box(.42,.2,.3),'#cfc8b4',M(cx,fy+4.58,Z1+.5)],[ball(.1,8),'#14110e',M(cx-.16,fy+5.04,Z1+.66)],[ball(.1,8),'#14110e',M(cx+.16,fy+5.04,Z1+.66)],[new THREE.ConeGeometry(.05,.14,4),'#14110e',M(cx,fy+4.87,Z1+.72,Math.PI,0,0)]];
  for(const s of [-1,1])sk.push([box(.1,.1,.55),'#d6d0bd',M(cx+s*.6,fy+4.55,Z1+.3,0,0,s*.5)]);
  scene.add(mesh(merge(sk),mat));
  const sign=signBoard('DROWNED CRYPT',4.2);sign.position.set(cx,fy+3.95,Z1+.7);scene.add(sign);
 }
 /* light: braziers at the door, torches inside */
 for(const s of [-1,1]){
  const bx=cx+s*(C0.DW/2+2.6),bz=Z1+2.2;
  scene.add(mesh(merge([[cyl(.06,.09,1.1,8),'#2d2f33',M(bx,fy+.55,bz)],[new THREE.CylinderGeometry(.34,.16,.3,12),'#2d2f33',M(bx,fy+1.2,bz)],[cyl(.3,.3,.04,12),'#3a1a0e',M(bx,fy+1.34,bz)]]),mat));
  lamp(scene,bx,fy+1.55,bz,.5);colliders.push({x:bx,z:bz,r:.42});
 }
 for(const [dx,dz] of pillars){lamp(scene,cx+dx+(dx>0?-.72:.72),fy+2.7,cz+dz,.3);}
 for(const s of [X0+T+.3,X1-T-.3])for(const z of [cz-5.2,cz+5.4])lamp(scene,s,fy+2.9,z,.3);
 for(const dx of [-2.2,2.2])lamp(scene,cx+dx,fy+2.4,cz+C0.vz+.8,.35);
 /* iron gate for the vault; it rises when the Warden falls */
 {
  const g=new THREE.Group(),q=[],n=Math.round(C0.GW/.28);
  for(let i=0;i<=n;i++){const x=-C0.GW/2+.1+i*(C0.GW-.2)/n;q.push([cyl(.05,.05,3.6,8),'#34363b',M(x,1.8,0)],[new THREE.ConeGeometry(.08,.22,6),'#34363b',M(x,3.7,0)]);}
  for(const y of [.5,1.7,2.9])q.push([box(C0.GW,.1,.1),'#2b2d31',M(0,y,0)]);
  g.add(mesh(merge(q),mat));g.position.set(cx,fy,vz);scene.add(g);crypt.gate=g;
  crypt.gateWall={x0:cx-C0.GW/2,x1:cx+C0.GW/2,z0:vz-.18,z1:vz+.18,top:fy+3.6};walls.push(crypt.gateWall);
 }
}

/* ---------- vault chests ---------- */
function placeCryptChests(){
 for(let i=chests.length-1;i>=0;i--)if(String(chests[i].id).startsWith('cr')){scene.remove(chests[i].o);chests.splice(i,1);}
 const C0=CRYPT;
 C0.chests.forEach(([dx,dz,value],k)=>{
  const o=chestModel(true);o.position.set(C0.x+dx,C0.y+.32,C0.z+dz);o.rotation.y=Math.PI;scene.add(o);
  const gl=glow(o,0,1,0,'#ffb030',3,0);gl.material.opacity=.35;glows.find(q=>q.s===gl).base=.3;
  chests.push({o,x:C0.x+dx,z:C0.z+dz,open:0,value,island:C0.i,id:'cr'+k,vault:true});
 });
}
placeCryptChests();

/* ---------- guards and the Warden ---------- */
const cryptEye=new THREE.MeshBasicMaterial({color:'#8cf0ff'});
function cryptSpawn(){
 const C0=CRYPT,got=state.loot.got;
 C0.guards.forEach(([dx,dz],k)=>{
  if(got['cg'+k]||skeletons.some(s=>s.crypt&&!s.fort&&s.slot===k&&!s.dead))return;
  const p=makeSkeleton('guard'),x=C0.x+dx,z=C0.z+dz;p.g.position.set(x,C0.y,z);scene.add(p.g);
  skeletons.push({p,island:C0.i,x,y:C0.y,z,hx:x,hz:z,hp:120,max:120,cool:1,dead:false,face:rand(0,6),wanderT:rand(0,3),flash:0,crypt:true,slot:k,sight:6.8,dmg:8,rate:1.35,reach:1.55,spd:3.1,h:1.35});
 });
 if(!got.warden&&!skeletons.some(s=>s.boss&&!s.fort&&!s.dead)){
  const p=makeSkeleton('warden'),x=C0.x+C0.warden[0],z=C0.z+C0.warden[1];p.g.position.set(x,C0.y,z);p.g.scale.setScalar(1.5);scene.add(p.g);
  skeletons.push({p,island:C0.i,x,y:C0.y,z,hx:x,hz:z,hp:520,max:520,cool:1.5,dead:false,face:Math.PI,wanderT:rand(0,3),flash:0,crypt:true,boss:true,slot:'w',sight:8.5,dmg:12,rate:1.6,reach:2.7,spd:2.9,h:2.1});
 }
}
function cryptDown(s){
 const got=state.loot.got;
 if(s.boss){
  got.warden=1;state.coins+=100;dayBounty('dungeon');sfx.chest();shake=1.2;
  banner('The Drowned Warden falls','+100 coins. The vault gate groans open');save();
 }else{
  got['cg'+s.slot]=1;
  const left=skeletons.filter(q=>q.crypt&&!q.fort&&!q.boss&&!q.dead).length;
  toast(left?'Crypt guard down. '+left+' left in the hall':'The hall is quiet. Only the Warden remains');
 }
}
const wardenBar=()=>{const w=skeletons.find(s=>s.boss&&!s.fort&&!s.dead&&s.aggro)||(typeof fortBar==='function'&&fortBar());if(w&&w.name)return w;return w?{name:'The Drowned Warden',frac:clamp(w.hp/w.max,0,1)}:null;};
const inVault=(x,z)=>Math.abs(x-CRYPT.x)<CRYPT.W/2-CRYPT.T&&z<CRYPT.z+CRYPT.vz+.4&&z>CRYPT.z-CRYPT.D/2;
function updateCrypt(dt){
 const C0=CRYPT;if(!crypt.gate)return;
 /* a restock closes the gate again, but never on top of you */
 const want=!!state.loot.got.warden||(pc.mode==='land'&&inVault(pc.pos.x,pc.pos.z));
 const target=want?3.9:0;crypt.gateY+=(target-crypt.gateY)*Math.min(1,dt*(want?1.6:3));
 crypt.gate.position.y=C0.y+crypt.gateY;
 const shut=crypt.gateY<3.0,has=walls.includes(crypt.gateWall);
 if(shut&&!has)walls.push(crypt.gateWall);else if(!shut&&has)walls.splice(walls.indexOf(crypt.gateWall),1);
}
