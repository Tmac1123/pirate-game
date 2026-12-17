'use strict';
/* Each island gets its own character on top of the shared terrain: what grows there, what was left behind, what you can see from the sea. */
(function(){
 if(SEA>0)return;
 const BONE='#d9d2bd',ROCKC=['#8d857a','#7a736a','#9a9184'],CORAL=['#e7d3c0','#d9a58f','#c9798a','#e8b86a','#dcb9a6'];
 const spot=(is,r,a,b,minY=1.2,maxY=1e9)=>{for(let k=0;k<80;k++){const s=islandSpot(is,r,a,b);if(s.y>minY&&s.y<maxY&&!colliders.some(c=>Math.hypot(c.x-s.x,c.z-s.z)<c.r+1.2))return s;}return null;};
 const add=(p,m=mat)=>{if(p.length)scene.add(mesh(merge(p),m));};
 const dead=(p,s,r,sc=1)=>{ /* a leafless, wind-bent tree */
  const h=(3.6+r()*3.2)*sc,lx=(r()-.5)*2.2,lz=(r()-.5)*2.2;let prev=new V(s.x,s.y-.2,s.z),top=prev;
  for(let n=1;n<=5;n++){const t=n/5,q=new V(s.x+lx*t*t+Math.sin(n*1.7+s.x)*.2,s.y+h*t,s.z+lz*t*t);p.push(rod(prev,q,.3*sc-t*.2*sc,'#4b4038',.28*sc-t*.2*sc));prev=q;if(n===3)top=q;}
  for(let b=0;b<4;b++){const a=b*1.7+r(),st=b<2?top:prev,e=new V(st.x+Math.cos(a)*(1.2+r()),st.y+.8+r()*1.2,st.z+Math.sin(a)*(1.2+r()));p.push(rod(st,e,.09*sc,'#4b4038',.03));
   const e2=new V(e.x+Math.cos(a+.5)*.8,e.y+.5,e.z+Math.sin(a+.5)*.8);p.push(rod(e,e2,.05*sc,'#4b4038',.02));}
 };
 /* ---- Skull Rock: bare, steep, and shaped like what it is called ---- */
 {
  const is=ISLANDS[1],r=seeded(71),p=[];
  let best={y:-1};for(let a=0;a<Math.PI*2;a+=.2)for(let u=0;u<.4;u+=.04){const x=is.x+Math.cos(a)*coast(is,a)*u,z=is.z+Math.sin(a)*coast(is,a)*u,y=groundHeight(is,x,z);if(y>best.y)best={x,z,y};}
  const yaw=Math.atan2(ISLANDS[0].x-best.x,ISLANDS[0].z-best.z),g=new THREE.Group();g.position.set(best.x,best.y-2.4,best.z);g.rotation.y=yaw;
  const q=[],bone=(c,k)=>shade(c,k);
  q.push([ball(1,24),bone(BONE,.96),M(0,5.4,0,0,0,0,6.3,5.3,5.6)],[box(1,1,1),bone(BONE,.9),M(0,1.9,.9,0,0,0,7,2.6,4.4)],[box(1,1,1),bone('#cfc8b2',.9),M(0,.4,.5,0,0,0,6.1,1.7,4.2)]);
  for(let i=-3;i<=3;i++){q.push([box(.78,1.25,.55),bone('#ece6d0',1),M(i*.95,.95,2.72)]);q.push([box(.7,1.1,.5),bone('#e4ddc6',1),M(i*.9,1.05,2.5)]);}
  for(const s of [-1,1]){q.push([ball(1,16),'#0c0e10',M(s*2.2,5.4,4.1,0,0,0,1.85,2.1,1.3)]);q.push([ball(1,10),'#14181b',M(s*2.2,5.4,4.55,0,0,0,1.2,1.4,.7)]);}
  q.push([new THREE.ConeGeometry(.75,1.7,3),'#0c0e10',M(0,3.2,4.85,Math.PI/2.4,0,0)]);
  for(const [ax,ay] of [[-4.2,5.7],[4.2,5.7]])q.push([ball(1,10),bone(BONE,.88),M(ax,ay-1.3,1.2,0,0,0,1.6,1.9,1.9)]);
  g.add(mesh(merge(q),mat));scene.add(g);
  const eyeG=[];for(const s of [-1,1]){const c=new THREE.Vector3(s*2.2,5.4,4.3).applyAxisAngle(new V(0,1,0),yaw);glow(scene,best.x+c.x,best.y-2.4+c.y,best.z+c.z,'#ff6a3a',5,.9);}
  colliders.push({x:best.x,z:best.z,r:6.2});
  /* rib arches half-buried along the slope */
  for(let k=0;k<4;k++){const s=spot(is,r,.45,.75,3,22);if(!s)continue;const ang=r()*3,R=2.4+r()*.8,tor=new THREE.TorusGeometry(R,.28,7,16,Math.PI);
   p.push([tor,BONE,M(s.x,s.y-.6,s.z,0,ang,0)]);colliders.push({x:s.x+Math.cos(ang)*R,z:s.z-Math.sin(ang)*R,r:.45},{x:s.x-Math.cos(ang)*R,z:s.z+Math.sin(ang)*R,r:.45});}
  /* scattered bones and a few skulls on the lower ground */
  for(let k=0;k<26;k++){const s=spot(is,r,.55,.93,1.3,16);if(!s)continue;
   if(k%4===0)p.push([ball(.22,10),BONE,M(s.x,s.y+.16,s.z,0,r()*6,0,1,.9,1.1)]);else p.push([box(.7,.1,.14),BONE,M(s.x,s.y+.05,s.z,0,r()*3,(r()-.5)*.3)]);}
  /* dead scrub */
  for(let k=0;k<12;k++){const s=spot(is,r,.4,.9,1.5,20);if(s)dead(p,s,r,.8);}
  /* sea stacks standing in the shallows */
  for(let k=0;k<7;k++){const a=k*.9+.3,R=coast(is,a)*(1.07+r()*.08),x=is.x+Math.cos(a)*R,z=is.z+Math.sin(a)*R,h=5+r()*9,w=1.1+r()*1.1;
   p.push([new THREE.CylinderGeometry(w*.55,w*1.2,h,7),shade(ROCKC[k%3],.92),M(x,h/2-1,z,0,r()*3,(r()-.5)*.08)]);
   p.push([new THREE.CylinderGeometry(w*.3,w*.5,h*.4,7),'#6f685f',M(x+.2,h*.8,z,0,0,0.1)]);}
  add(p);
 }
 /* ---- Gull Cay: soft and green, with a castaway's camp and a boat left on the sand ---- */
 {
  const is=ISLANDS[2],r=seeded(72),p=[];
  const c=spot(is,r,.5,.78,2.2,6.5);
  if(c){
   const x=c.x,z=c.z,y=c.y;
   for(let k=0;k<9;k++){const a=k/9*6.283;p.push([ball(.2,8),'#8d857a',M(x+Math.cos(a)*.75,y+.1,z+Math.sin(a)*.75,0,0,0,1,.7,1)]);}
   p.push([cyl(.07,.08,1.5,8),'#5d3a1f',M(x-.2,y+.15,z,0,0,Math.PI/2.2)],[cyl(.07,.08,1.4,8),'#5d3a1f',M(x+.25,y+.15,z+.15,0,1.3,Math.PI/2.2)],[cyl(.06,.07,1.3,8),'#4a2c17',M(x,y+.25,z-.25,0,2.4,Math.PI/2.4)]);
   glow(scene,x,y+.5,z,'#ff9a3a',4,.9);lamp(scene,x,y+.45,z,.45);
   const lx=x+3.2,lz=z-1;
   p.push([cyl(.06,.06,2.1,8),'#5d3a1f',M(lx-1.1,y+1.0,lz-.9,0,0,-.18)],[cyl(.06,.06,2.1,8),'#5d3a1f',M(lx+1.1,y+1.0,lz-.9,0,0,.18)],[cyl(.06,.06,1.1,8),'#5d3a1f',M(lx-1.1,y+.5,lz+.9)],[cyl(.06,.06,1.1,8),'#5d3a1f',M(lx+1.1,y+.5,lz+.9)]);
   p.push([box(2.7,.07,2.2),'#4f8a3a',M(lx,y+1.2,lz,.38,0,0)],[box(2.5,.05,2.0),'#3f7a31',M(lx,y+1.26,lz,.38,0,0)]);
   p.push(...barrelParts(x-2,y,z+1.6,.34,.82),...barrelParts(x-2.7,y,z+1.2,.3,.7));
   p.push([box(.9,.6,.7),'#7a5530',M(x-1.2,y+.3,z+2.4,0,.4,0)],[box(.8,.5,.6),'#6a4725',M(x-1.4,y+.85,z+2.35,0,.7,0)]);
   colliders.push({x:x,z:z,r:.9},{x:x-2.3,z:z+1.4,r:.6},{x:x-1.2,z:z+2.4,r:.7},{x:lx-1,z:lz-.9,r:.3},{x:lx+1,z:lz-.9,r:.3});
   /* a hammock slung between two palms is too fussy; a bedroll will do */
   p.push([cyl(.22,.22,1.5,10),'#9a7a55',M(lx,y+.22,lz+.5,0,0.5,Math.PI/2)]);
  }
  /* an upturned rowboat on the beach */
  const b=spot(is,r,.9,.97,.4,1.6);
  if(b){const a=Math.atan2(b.z-is.z,b.x-is.x);
   p.push([new THREE.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI/2),'#6b4423',M(b.x,b.y+.1,b.z,0,-a,0,2.1,1,.85)],[box(3.8,.1,.12),'#3b2212',M(b.x,b.y+.95,b.z,0,-a,0)]);
   p.push([cyl(.03,.03,2.6,6),'#8a6a44',M(b.x+Math.cos(a+1.2)*1.5,b.y+.15,b.z+Math.sin(a+1.2)*1.5,Math.PI/2.1,-a,.2)]);
   colliders.push({x:b.x,z:b.z,r:1.4});}
  /* driftwood along the tide line, and washed-up crates */
  for(let k=0;k<14;k++){const s=spot(is,r,.86,.97,.35,1.8);if(!s)continue;p.push([cyl(.09,.12,1.2+r()*1.6,7),'#a9906c',M(s.x,s.y+.1,s.z,(r()-.5)*.3,r()*3,Math.PI/2)]);}
  add(p);
 }
 /* ---- Dead Man's Reach: dead trees, a burying ground and a gallows over the water ---- */
 {
  const is=ISLANDS[3],r=seeded(73),p=[];
  for(let k=0;k<46;k++){const s=spot(is,r,.3,.9,1.8,18);if(s){dead(p,s,r,1);if(r()<.5)colliders.push({x:s.x,z:s.z,r:.4});}}
  /* the burying ground, below the crypt terrace */
  const f=is.flat,gx=f.x+16,gz=f.z-4;
  let n=0;for(let k=0;k<60&&n<18;k++){const a=r()*6.283,R=3+r()*11,x=gx+Math.cos(a)*R,z=gz+Math.sin(a)*R,y=landY(is,x,z);
   if(y<1.6||Math.hypot(x-f.x,z-f.z)<f.rOut-6||Math.hypot(x-is.x,z-is.z)>coast(is,Math.atan2(z-is.z,x-is.x))*.9)continue;n++;
   const lean=(r()-.5)*.3,yaw=r()*.6-.3;
   if(r()<.5){p.push([box(.16,1.4,.16),'#6f6556',M(x,y+.7,z,lean,yaw,0)],[box(.8,.15,.16),'#6f6556',M(x,y+1.1,z,lean,yaw,0)]);}
   else p.push([box(.85,1.05,.22),shade(ROCKC[k%3],.9),M(x,y+.5,z,lean*.5,yaw,lean)],[ball(.43,10),shade(ROCKC[k%3],.9),M(x,y+1.0,z,0,yaw,0,1,.5,.26)]);
   p.push([box(.9,.12,1.8),'#4d4636',M(x,y+.04,z+.1,0,yaw,0)]);colliders.push({x,z,r:.4});}
  /* gallows */
  const g=spot(is,r,.78,.9,1.8,7);
  if(g){const ang=Math.atan2(g.z-is.z,g.x-is.x),x=g.x,z=g.z,y=g.y;
   p.push([box(.3,4.6,.3),'#3b2a1d',M(x,y+2.3,z)],[box(.3,.3,2.6),'#3b2a1d',M(x,y+4.4,z+1.1)],rod(new V(x,y+4.3,z+.2),new V(x,y+4.1,z+1.6),.18,'#2e2016'),[box(2.4,.4,2.4),'#4a3828',M(x,y+.2,z+.2)]);
   p.push([cyl(.025,.025,1.6,6),'#a89260',M(x,y+3.6,z+1.9)],[new THREE.TorusGeometry(.17,.03,6,12),'#a89260',M(x,y+2.7,z+1.9,Math.PI/2,0,0)]);
   colliders.push({x,z,r:.5});}
  /* half a hull rotting in the shallows off the east shore */
  add(p);
 }
 /* ---- Coral Teeth: pale spires, branching coral and a tide arch ---- */
 {
  const is=ISLANDS[4],r=seeded(74),p=[];
  for(let k=0;k<22;k++){const s=spot(is,r,.55,.97,.9,14);if(!s)continue;const n=3+((r()*3)|0),col=CORAL[k%5];
   for(let j=0;j<n;j++){const h=3+r()*(k%3?5:10),w=.5+r()*.8,ox=(r()-.5)*2.4,oz=(r()-.5)*2.4;
    p.push([new THREE.ConeGeometry(w,h,7),shade(CORAL[(k+j)%5],.92+r()*.1),M(s.x+ox,s.y+h/2-.4,s.z+oz,(r()-.5)*.12,r()*3,(r()-.5)*.12)]);}
   colliders.push({x:s.x,z:s.z,r:1.3});}
  /* branching coral at the waterline */
  for(let k=0;k<70;k++){const a=r()*6.283,R=coast(is,a)*(.9+r()*.12),x=is.x+Math.cos(a)*R,z=is.z+Math.sin(a)*R,y=landY(is,x,z);if(y<-.9||y>1.4)continue;
   const col=pick(['#d9786a','#e8a15a','#c9798a','#e8c4a8']),base=new V(x,y-.1,z);
   for(let b=0;b<3+((r()*3)|0);b++){const ang=b*2.1+r(),top=new V(x+Math.cos(ang)*.45,y+.7+r()*.6,z+Math.sin(ang)*.45);p.push(rod(base,top,.09,col,.03));
    p.push(rod(top,new V(top.x+Math.cos(ang+.7)*.25,top.y+.35,top.z+Math.sin(ang+.7)*.25),.05,col,.02));}}
  /* the tide arch */
  const s=spot(is,r,.82,.9,1.2,4);
  if(s){const ang=Math.atan2(s.z-is.z,s.x-is.x),px=-Math.sin(ang),pz=Math.cos(ang);
   for(const sg of [-1,1]){p.push([new THREE.CylinderGeometry(.9,1.5,6,8),'#cdbf9f',M(s.x+px*sg*2.6,s.y+2.8,s.z+pz*sg*2.6)]);colliders.push({x:s.x+px*sg*2.6,z:s.z+pz*sg*2.6,r:1.3});}
   p.push([box(7.2,1.5,2.2),'#d6c9ab',M(s.x,s.y+6,s.z,0,-ang+Math.PI/2,0)]);}
  /* sea stacks, pale and pitted */
  for(let k=0;k<6;k++){const a=k*1.05+.5,R=coast(is,a)*(1.08+r()*.07),x=is.x+Math.cos(a)*R,z=is.z+Math.sin(a)*R,h=4+r()*7,w=.9+r()*.9;
   p.push([new THREE.CylinderGeometry(w*.5,w*1.15,h,7),shade(CORAL[k%5],.95),M(x,h/2-1,z,0,r()*3,0)]);}
  add(p);
 }
})();
