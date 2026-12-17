'use strict';
/* detail: the dressing that only the higher detail levels add to Port Haven: bunting, planters, hay, rope, nets, gulls, moss and more stones */
(function(){
 if(!DT.dress)return;
 const L=DT.dress,p=[],q=[],r=seeded(77),ty=(x,z)=>terrainY(x,z);
 const flagCols=['#c0392b','#e0b040','#2d5f8a','#f4ead2','#3f6f66','#8a4a7a'];
 const rope=(a,b,rad,col)=>p.push(rod(a,b,rad,col));
 /* bunting strung across the street between the tavern and the shipwright */
 for(const X of L>=3?[VX+10.4,VX+13.8,VX+17.2]:[VX+11.5,VX+16]){
  const z0=VZ+5.35,z1=VZ-5.6,yE=GY+4.25,sag=.95;let prev=null;const N=22;
  for(let i=0;i<=N;i++){const t=i/N,pt=new V(X,yE-sag*4*t*(1-t),z0+(z1-z0)*t);
   if(prev)rope(prev,pt,.02,'#3a2e22');
   if(i>0&&i<N&&i%2===0){const c=flagCols[(i/2+Math.floor(X))%flagCols.length|0];
    q.push([flagTri,c,M(pt.x,pt.y-.02,pt.z,0,0,0)]);}
   prev=pt;}
  p.push([ball(.06,8),'#2b2b2e',M(X,yE,z0)],[ball(.06,8),'#2b2b2e',M(X,yE,z1)]);
 }
 /* planters by every door: a tub, soil, and a mound of flowers */
 const tub=(x,z)=>{const y=ty(x,z);colliders.push({x,z,r:.4,h:.5,y:ty(x,z)});p.push([cyl(.38,.3,.42,14),'#6b4123',M(x,y+.21,z)],[cyl(.34,.34,.05,14),'#3a2a1a',M(x,y+.42,z)],[cyl(.4,.4,.05,14),'#2f2a26',M(x,y+.08,z)],[cyl(.4,.4,.05,14),'#2f2a26',M(x,y+.34,z)]);
  for(let i=0;i<(L>=3?16:9);i++){const a=r()*6.28,d=r()*.28,c=pick(['#d94a52','#f0b640','#e88fc0','#ffffff','#9a7fd4']);
   q.push([cyl(.01,.01,.3,4),'#3f8a36',M(x+Math.cos(a)*d,y+.58,z+Math.sin(a)*d)],[ball(.075,8),c,M(x+Math.cos(a)*d,y+.74+r()*.1,z+Math.sin(a)*d)]);
   q.push([tuftBlade,'#4a8f35',M(x+Math.cos(a)*d,y+.44,z+Math.sin(a)*d,0,r()*6,0,1.3,1.4,1.3)]);}};
 for(const h of houses){
  if(h.id==='crypt')continue;
  const m=h.door==='s'?[0,-1]:h.door==='n'?[0,1]:h.door==='w'?[-1,0]:[1,0],side=[Math.abs(m[1]),Math.abs(m[0])];
  const off=(h.door==='s'||h.door==='n'?h.d:h.w)/2+.55,half=(h.doorW||2.4)/2+.85;
  for(const s of [-1,1])tub(h.x+m[0]*off+side[0]*s*half,h.z+m[1]*off+side[1]*s*half);
 }
 /* hay bales, a stacked pile of crates, nets and rope on the dock */
 const hay=(x,z,ry)=>{const y=ty(x,z);p.push([box(1.0,.55,.6),'#d4b45a',M(x,y+.28,z,0,ry,0)],[box(1.03,.05,.04),'#8a6b2a',M(x,y+.28,z,0,ry,0)]);
  for(let i=0;i<10;i++)q.push([box(.5,.012,.012),'#e6c96a',M(x+(r()-.5)*1.3,y+.01+r()*.02,z+(r()-.5)*1.3,0,r()*3,0)]);};
 if(L>=2){hay(VX+2.6,VZ-4.8,.2);hay(VX+3.5,VZ-5.2,-.1);colliders.push({x:VX+3,z:VZ-5,r:1,h:.55,y:GY});
  /* dock cleats and coiled rope */
  for(let x=DOCK.x0+3;x<DOCK.x1-1;x+=4.2)for(const s of [-1,1]){const z=DOCK.z+s*1.75;
   p.push([box(.34,.1,.1),'#2b2b2e',M(x,DOCK.y+.1,z)],[box(.08,.1,.1),'#2b2b2e',M(x-.12,DOCK.y+.05,z)],[box(.08,.1,.1),'#2b2b2e',M(x+.12,DOCK.y+.05,z)]);}
  for(const [x,z] of [[DOCK.x0+7,DOCK.z-1.4],[DOCK.x0+13,DOCK.z+1.3]]){for(let k=0;k<4;k++)p.push([new THREE.TorusGeometry(.26-k*.03,.04,6,Math.round(18*Math.min(DT.seg,2))),'#b59a62',M(x,DOCK.y+.06+k*.05,z,Math.PI/2,0,0)]);}
  /* pilings with a weathered cap */
  for(let x=DOCK.x0+1;x<DOCK.x1;x+=3)for(const s of [-1,1])p.push([cyl(.16,.18,1.4,10),'#4a3a28',M(x,DOCK.y-.4,DOCK.z+s*2.05)],[cyl(.2,.2,.05,10),'#2f2418',M(x,DOCK.y+.3,DOCK.z+s*2.05)]);
 }
 if(L>=3){ /* a fishing net over a rack, drying fish, lobster pots */
  const nx=VX+1.5,nz=VZ+6.4,y=ty(nx,nz);
  for(const s of [-1,1])p.push([cyl(.07,.08,2.1,8),'#4f341f',M(nx+s*1.4,y+1.05,nz)]);
  p.push([cyl(.05,.05,2.9,8),'#4f341f',M(nx,y+2.05,nz,0,0,Math.PI/2)]);
  for(let i=0;i<=14;i++)for(let j=0;j<4;j++)q.push([box(.012,.5-j*.06,.012),'#9a8a62',M(nx-1.3+i*.186,y+1.78-j*.05,nz+(j%2)*.02)]);
  for(let i=0;i<5;i++)q.push([ball(.1,8),'#b9c4c6',M(nx-.9+i*.45,y+1.5,nz+.04,0,0,0,2.2,.7,.5)]);
  for(const [dx,dz] of [[2.6,-.4],[3.4,.3]]){const px=nx+dx,pz=nz+dz,py=ty(px,pz);
   for(let a=0;a<6;a++)p.push([box(.04,.5,.04),'#7a5230',M(px+Math.cos(a)*.3,py+.25,pz+Math.sin(a)*.3)]);p.push([cyl(.34,.34,.04,12),'#7a5230',M(px,py+.5,pz)],[cyl(.1,.1,.02,10),'#4a3a28',M(px,py+.51,pz)]);}
 }
 if(L>=2){ /* grass and moss where stone meets earth */
  for(const h of houses){if(h.id==='crypt')continue;
   for(let i=0;i<L*14;i++){const sd=Math.floor(r()*4),t=(r()-.5),x=sd<2?h.x+t*h.w:h.x+(sd===2?-1:1)*(h.w/2+.25+r()*.3),z=sd<2?h.z+(sd===0?-1:1)*(h.d/2+.25+r()*.3):h.z+t*h.d;
    if(h.door==='s'&&sd===0&&Math.abs(x-h.x)<(h.doorW||2)/2+.8)continue;if(h.door==='n'&&sd===1&&Math.abs(x-h.x)<(h.doorW||2)/2+.8)continue;
    if(h.door==='w'&&sd===2&&Math.abs(z-h.z)<(h.doorW||2)/2+.8)continue;if(h.door==='e'&&sd===3&&Math.abs(z-h.z)<(h.doorW||2)/2+.8)continue;
    const y=ty(x,z);for(let n=0;n<4;n++)q.push([tuftBlade,pick(['#4a8f35','#5aa03c','#3a7a30']),M(x+(r()-.5)*.3,y,z+(r()-.5)*.3,(r()-.5)*.4,r()*6,(r()-.5)*.4,1.2,1.3,1.2)]);}}
 }
 if(L>=3){ /* extra loose stones and straw over the street, so the cobbles are not a clean sheet */
  for(let i=0;i<L*90;i++){const x=VX+r()*22.6,z=VZ+(r()-.5)*7.2,s=.03+r()*.07;q.push([pebble,pick(['#c4b79c','#a39a88','#b8ad94','#968c7a']),M(x,GY+.05,z,r()*3,r()*3,0,s*1.5,s*.8,s)]);}
  for(let i=0;i<L*30;i++){const x=VX+r()*22.6,z=VZ+(r()-.5)*6.6;q.push([box(.3,.01,.012),'#d8bd6a',M(x,GY+.055,z,0,r()*3,0)]);}
 }
 if(L>=4){ /* gulls on the ridges, and moss on the plinths */
  const gull=(x,y,z,ry)=>{q.push([ball(.17,8),'#f2f2ee',M(x,y+.16,z,0,ry,0,1.7,.85,.9)],[ball(.09,8),'#f2f2ee',M(x+Math.cos(ry)*.27,y+.3,z-Math.sin(ry)*.27)],
   [new THREE.ConeGeometry(.025,.1,5),'#e8a838',M(x+Math.cos(ry)*.37,y+.29,z-Math.sin(ry)*.37,0,0,-Math.PI/2+ry*0)],[box(.34,.03,.16),'#8d949c',M(x-Math.cos(ry)*.12,y+.24,z+Math.sin(ry)*.12,0,ry,0)]);};
  for(let i=0;i<260;i++){const x=VX+r()*30,z=VZ+(r()-.5)*28;if(Math.abs(z-VZ)<3.6)continue;const y=ty(x,z);q.push([pebble,pick(['#5f7f3a','#6a8a40','#4d6e34']),M(x,y+.01,z,0,r()*3,0,.16+r()*.2,.025,.16+r()*.2)]);}
 }
 if(p.length)scene.add(mesh(merge(p),mat2));
 if(q.length){const m=mesh(merge(q),mat2);m.castShadow=false;scene.add(m);}
})();
