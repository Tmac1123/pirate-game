'use strict';
/* The Ashen Deep: volcano islands with lava lakes and rivers, smoking craters, eruptions, ash and drifting embers,
   obsidian spires, a ruined forge, sulphur vents and a burnt-out wreck. Only built when this sea is loaded. */
var EMBER=null;
(function(){
 if(SEA!==1)return;
 /* a lava skin: dark crust broken by glowing cracks */
 const lavaTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  const r=seeded(555);const px=x.createImageData(256,256);
  const vn=(u,v,f,s)=>{const a=u*f,b=v*f,i=Math.floor(a),j=Math.floor(b),fa=a-i,fb=b-j,h=(p,q)=>{const t=Math.sin(((p%f+f)%f)*127.1+((q%f+f)%f)*311.7+s)*43758.5453;return t-Math.floor(t);};
   const sm=t=>t*t*(3-2*t);return (h(i,j)*(1-sm(fa))+h(i+1,j)*sm(fa))*(1-sm(fb))+(h(i,j+1)*(1-sm(fa))+h(i+1,j+1)*sm(fa))*sm(fb);};
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){const u=i/256,v=j/256;
   const n=vn(u,v,4,1)*.5+vn(u,v,8,7)*.3+vn(u,v,16,3)*.2,cr=Math.abs(n-.5)*2; /* thin bright seams where the noise crosses .5 */
   const hot=Math.pow(1-Math.min(1,cr*3.2),2),base=.25+.35*vn(u,v,6,9);
   const R=Math.min(255,(base*60+hot*255)),G=Math.min(255,(base*14+hot*150)),B=Math.min(255,(base*6+hot*30));
   const k=(j*256+i)*4;px.data[k]=R;px.data[k+1]=G;px.data[k+2]=B;px.data[k+3]=255;}
  x.putImageData(px,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t;})();
 const lavaMat=new THREE.MeshBasicMaterial({map:lavaTex,color:new THREE.Color(2.2,1.5,1.1),side:THREE.DoubleSide});
 const riverTex=lavaTex.clone();riverTex.needsUpdate=true;
 const riverMat=new THREE.MeshBasicMaterial({map:riverTex,color:new THREE.Color(2.2,1.5,1.1),side:THREE.DoubleSide});
 const rockCols=['#241d1b','#30261f','#3d2d25','#171214'];
 const VOLS=[],SPOTS=[];
 const add=(p,m=mat)=>{if(p.length)scene.add(mesh(merge(p),m));};

 ISLANDS.forEach((is,idx)=>{
  if(is.ph||!is.th)return;
  const r=seeded(900+idx),p=[];
  if(is.v){
   const fy=groundHeight(is,is.x,is.z),R=is.r*.088;
   /* the lake */
   const lake=new THREE.Mesh(new THREE.CircleGeometry(R,40).rotateX(-Math.PI/2),lavaMat);lake.position.set(is.x,fy+.14,is.z);scene.add(lake);
   glow(scene,is.x,fy+2.5,is.z,'#ff6a1c',R*4,.5);glow(scene,is.x,fy+9,is.z,'#ff4a10',R*6,.22);
   /* a ring of black rocks around the rim of the lake */
   for(let k=0;k<22;k++){const a=k/22*Math.PI*2+r()*.2,rr=R*(1.05+r()*.18),sc=.7+r()*1.1;
    p.push([ball(sc,7),rockCols[k%4],M(is.x+Math.cos(a)*rr,fy+.1,is.z+Math.sin(a)*rr,r()*3,r()*3,0,1.2,.7,1)]);}
   /* rivers of lava running down the flanks */
   const nR=is.r>45?6:3;
   for(let k=0;k<nR;k++){
    const a0=k/nR*Math.PI*2+r()*.7,pts=[];
    for(let s=0;s<=46;s++){const u=.13+s/46*.9,a=a0+.32*Math.sin(u*9+a0*3)+.12*Math.sin(u*21+k),Rr=coast(is,a)*u,x=is.x+Math.cos(a)*Rr,z=is.z+Math.sin(a)*Rr,y=groundHeight(is,x,z);
     if(y<.45)break;pts.push([x,y+.1,z,u]);}
    if(pts.length<4)continue;
    const pos=[],uv=[],ind=[];let len=0;
    pts.forEach((q,i)=>{const n=pts[Math.min(i+1,pts.length-1)],b=pts[Math.max(i-1,0)],dx=n[0]-b[0],dz=n[2]-b[2],l=Math.hypot(dx,dz)||1,w=(1.9-1.0*(q[3]-.13))*(1+.25*Math.sin(i*1.3+k)),px=-dz/l*w,pz=dx/l*w;
     if(i)len+=Math.hypot(q[0]-pts[i-1][0],q[2]-pts[i-1][2]);
     pos.push(q[0]+px,q[1],q[2]+pz,q[0]-px,q[1]+.02,q[2]-pz);uv.push(0,len/6,1,len/6);
     if(i<pts.length-1){const o=i*2;ind.push(o,o+1,o+2,o+1,o+3,o+2);}});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ind);
    const m=new THREE.Mesh(g,riverMat);m.frustumCulled=false;scene.add(m);
    /* where the river meets the sea it hisses */
    const e=pts[pts.length-1];SPOTS.push({x:e[0],y:e[1],z:e[2],steam:true});
    glow(scene,e[0],e[1]+1,e[2],'#ff7a28',7,.4);
   }
   VOLS.push({is,x:is.x,z:is.z,y:fy,R,t:rand(8,24),smoke:0,big:is.r>45});
  }
  /* dark glass rocks on every island of this sea */
  for(let k=0;k<Math.round(is.r*.5);k++){const s=islandSpot(is,r,.3,.95),sc=.5+r()*1.7;
   if(s.y<1)continue;p.push([ball(sc,6),rockCols[k%4],M(s.x,s.y+sc*.2,s.z,r()*3,r()*3,0,1,.8+r()*.8,1)]);if(sc>1)colliders.push({x:s.x,z:s.z,r:sc*.8,h:sc*.9,y:s.y});}
  /* charred, bent trees */
  const nT=Math.round(is.r*.35);
  for(let k=0;k<nT;k++){const s=islandSpot(is,r,.3,.9);if(s.y<1.6||s.y>is.h*.7)continue;
   const h=2.5+r()*3.5,lx=(r()-.5)*1.6,lz=(r()-.5)*1.6;let prev=new V(s.x,s.y-.2,s.z);
   for(let n=1;n<=4;n++){const t=n/4,q=new V(s.x+lx*t*t,s.y+h*t,s.z+lz*t*t);p.push(rod(prev,q,.26-t*.18,'#1d1512',.24-t*.2));prev=q;}
   for(let b=0;b<3;b++){const a=b*2.1+r(),e=new V(prev.x+Math.cos(a)*(.9+r()),prev.y+.4+r()*.8,prev.z+Math.sin(a)*(.9+r()));p.push(rod(prev,e,.07,'#1d1512',.02));}
   colliders.push({x:s.x,z:s.z,r:.45});}
  add(p);
 });

 /* ---- The Obsidian Spires (island 3): glass spikes and a ruined forge ---- */
 {
  const is=ISLANDS[3],r=seeded(931),p=[],glass=MAT({color:'#241a2c'});
  for(let k=0;k<20;k++){const s=islandSpot(is,r,.15,.82);if(s.y<2)continue;const h=5+r()*14,w=.9+r()*1.6;
   const lean=(r()-.5)*.35;p.push([new THREE.ConeGeometry(w,h,5+(k%3)),'#2b2034',M(s.x,s.y+h/2-.5,s.z,lean,r()*3,(r()-.5)*.3)]);colliders.push({x:s.x,z:s.z,r:w*.9});}
  scene.add(mesh(merge(p),glass));
  /* the forge: a roofless stone shell with a glowing furnace */
  const spot=(()=>{for(let k=0;k<200;k++){const s=islandSpot(is,r,.1,.5);if(s.y>3&&s.y<is.h*.6&&!colliders.some(c=>Math.hypot(c.x-s.x,c.z-s.z)<c.r+7))return s;}return islandSpot(is,r,.3,.4);})();
  const fp=[],gy=spot.y,x0=spot.x,z0=spot.z,S=['#4a423d','#3d3631','#544b45'];
  for(const [dx,dz,w,d] of [[0,-3.2,6.4,.7],[-3.2,0,.7,6.4],[3.2,0,.7,5.4]]){fp.push([box(w,2.6+Math.abs(dx)*.1,d),S[(dx+dz+9|0)%3],M(x0+dx,gy+1.3,z0+dz)]);colliders.push({x:x0+dx,z:z0+dz,r:Math.max(w,d)*.5});}
  fp.push([box(2.2,2.8,1.8),'#2c2522',M(x0,gy+1.4,z0-2.2)],[cyl(.5,.7,4,10),'#2c2522',M(x0,gy+4.2,z0-2.4)]);colliders.push({x:x0,z:z0-2.2,r:1.4});
  fp.push([box(1.1,.55,.7),'#1c1c1f',M(x0+1.2,gy+.9,z0+.6)],[box(.5,.35,.5),'#1c1c1f',M(x0+1.2,gy+1.3,z0+.6)]);
  for(let k=0;k<6;k++)fp.push([box(.3,.9,.3),'#3a3430',M(x0+(r()-.5)*5,gy+.45,z0+.5+r()*2.4,0,r()*3,0)]);
  scene.add(mesh(merge(fp)));
  const fur=new THREE.Mesh(box(1.3,.9,.2),lavaMat);fur.position.set(x0,gy+.9,z0-1.25);scene.add(fur);
  glow(scene,x0,gy+1.4,z0-.8,'#ff7a28',6,.5);
  /* lava pools between the spires */
  for(let k=0;k<4;k++){const s=islandSpot(is,r,.3,.8);if(s.y<2)continue;const L=new THREE.Mesh(new THREE.CircleGeometry(1.6+r()*1.8,24).rotateX(-Math.PI/2),lavaMat);L.position.set(s.x,s.y+.08,s.z);scene.add(L);glow(scene,s.x,s.y+1,s.z,'#ff6a1c',7,.35);SPOTS.push({x:s.x,y:s.y,z:s.z,pool:true,R:1.4});}
  window.EMBER_FORGE={x:x0,z:z0,y:gy};
 }

 /* ---- Brimstone Cay (island 2): sulphur vents ---- */
 {
  const is=ISLANDS[2],r=seeded(932),p=[];
  for(let k=0;k<7;k++){const s=islandSpot(is,r,.2,.8);if(s.y<1.5)continue;
   const d=new THREE.Mesh(new THREE.CircleGeometry(1.2+r()*1.4,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,1.45,.25)}));d.position.set(s.x,s.y+.07,s.z);scene.add(d);
   p.push([cyl(.7,1.2,.5,10),'#c9b83a',M(s.x,s.y+.15,s.z)]);SPOTS.push({x:s.x,y:s.y+.5,z:s.z,steam:true,vent:true});}
  add(p);
 }
 /* ---- Slagwind Reef (island 4): the burnt-out wreck ---- */
 {
  const is=ISLANDS[4],r=seeded(933),p=[],x=is.x+coast(is,3.9)*.7*Math.cos(3.9),z=is.z+coast(is,3.9)*.7*Math.sin(3.9),y=groundHeight(is,x,z);
  for(let k=-4;k<=4;k++)p.push([new THREE.TorusGeometry(2.8-Math.abs(k)*.22,.16,6,10,Math.PI),'#1b1411',M(x,y+.3,z+k*1.25,.1,0,Math.PI)]);
  p.push([box(.4,.4,11),'#171110',M(x,y-.1,z)],[cyl(.2,.28,8,7),'#171110',M(x-1.2,y+1.8,z+1.2,.4,0,1.15)]);
  add(p);glow(scene,x,y+1.2,z,'#ff6a1c',9,.45);SPOTS.push({x,y:y+1.4,z,steam:true,fire:true});
 }

 /* ---- ash and drifting embers around the camera ---- */
 const EN=170,ePos=new Float32Array(EN*3),eSeed=Array.from({length:EN},()=>[Math.random()*60-30,Math.random()*30,Math.random()*60-30,.4+Math.random()]);
 const eGeo=new THREE.BufferGeometry();eGeo.setAttribute('position',new THREE.BufferAttribute(ePos,3));
 const embers=new THREE.Points(eGeo,new THREE.PointsMaterial({size:.22,color:new THREE.Color(2,.8,.25),transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));embers.frustumCulled=false;scene.add(embers);

 let tt=0,burnT=0;
 EMBER={VOLS,SPOTS,lavaTex,riverTex,
  erupt(v,big){
   const n=big?30:14;sfx.thunder&&sfx.thunder();
   for(let i=0;i<n;i++){const a=Math.random()*6.28,s=rand(5,12);spark(new V(v.x,v.y+2,v.z),new V(Math.cos(a)*s*.7,rand(20,40),Math.sin(a)*s*.7),pick(['#ff9a30','#ffd060','#ff5a18']),rand(3.5,5.5),2.2,.4,13,1,.15);}
   for(let i=0;i<10;i++)emit(new V(v.x+rand(-3,3),v.y+4,v.z+rand(-3,3)),new V(rand(-3,3),rand(9,15),rand(-3,3)),'#2b2320',9,5,34,-.4,.7);
   const d=Math.hypot(state.x-v.x,state.z-v.z);if(d<260)shake=Math.max(shake,clamp(1-d/260,0,1)*.9);
  },
  update(dt){
   tt+=dt;
   lavaTex.offset.set(tt*.012,tt*.02);riverTex.offset.y=-tt*.045;
   const pulse=1.05+Math.sin(tt*1.6)*.12;lavaMat.color.setRGB(2.2*pulse,1.5*pulse,1.1*pulse);
   const cp=camera.position;
   for(const v of VOLS){
    const d=Math.hypot(cp.x-v.x,cp.z-v.z);if(d>520)continue;
    v.smoke-=dt;if(v.smoke<=0){v.smoke=d<220?.16:.5;emit(new V(v.x+rand(-2,2),v.y+3,v.z+rand(-2,2)),new V(rand(-1.5,1.5)+3,rand(5,9),rand(-1.5,1.5)),'#3a302c',rand(6,9),v.R*.7,v.R*3.2,-.35,.5,.6);
     if(Math.random()<.6)spark(new V(v.x+rand(-v.R,v.R),v.y+1,v.z+rand(-v.R,v.R)),new V(rand(-2,2),rand(7,14),rand(-2,2)),'#ff8a28',rand(1.5,2.6),.5,.1,2,1,.3);}
    v.t-=dt;if(v.t<=0){v.t=rand(26,50)*(v.big?.7:1);if(d<480)EMBER.erupt(v,v.big);}
   }
   for(const s of SPOTS){if(!s.steam)continue;const d=Math.hypot(cp.x-s.x,cp.z-s.z);if(d>140)continue;
    s.t=(s.t||0)-dt;if(s.t<=0){s.t=s.vent?.5:.35;emit(new V(s.x+rand(-.6,.6),s.y+.4,s.z+rand(-.6,.6)),new V(rand(-.5,.5),rand(1.6,3),rand(-.5,.5)),s.vent?'#e6e0a0':s.fire?'#40362e':'#d8d0c8',rand(2,3.4),.8,s.fire?4:3,-.15,.45,.5);}}
   /* embers drift upward through the air around you */
   for(let i=0;i<EN;i++){const s=eSeed[i],y=((s[1]+tt*s[3]*2.6)%30+30)%30;
    ePos[i*3]=cp.x+s[0]+Math.sin(tt*.6+i)*1.8;ePos[i*3+1]=cp.y-6+y;ePos[i*3+2]=cp.z+s[2]+Math.cos(tt*.5+i*1.3)*1.8;}
   eGeo.attributes.position.needsUpdate=true;
   /* walking into lava burns */
   burnT-=dt;
   if(burnT<=0&&typeof pc!=='undefined'&&(pc.mode==='land'||pc.mode==='air')){
    for(const v of VOLS)if(Math.hypot(pc.pos.x-v.x,pc.pos.z-v.z)<v.R*.96&&pc.pos.y<v.y+1.4){burnT=.5;hurtPlayer(9);toast('The lava burns! Climb out');break;}
    if(burnT<=0)for(const s of SPOTS)if(s.pool&&Math.hypot(pc.pos.x-s.x,pc.pos.z-s.z)<s.R&&pc.pos.y<s.y+1){burnT=.5;hurtPlayer(9);toast('The lava burns!');break;}
   }
  }};
})();
