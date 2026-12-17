'use strict';
/* village: Port Haven's street, three buildings you can walk into, and the dock bell */
const GY=1.5;                 /* level village ground */
const walls=[],houses=[];     /* walls are axis-aligned boxes the pirate and camera respect */
const WALL=.32,DOOR_H=3.2;
const windowMat=new THREE.MeshLambertMaterial({color:'#a8cbdc',emissive:'#4a2c08'});
const panes=[];
function signBoard(text,w=4.2){
 const c=document.createElement('canvas');c.width=512;c.height=112;const x=c.getContext('2d');
 x.fillStyle='#4a2c17';x.fillRect(0,0,512,112);x.strokeStyle='#d9a648';x.lineWidth=8;x.strokeRect(8,8,496,96);
 x.fillStyle='#f4dfa8';x.font='700 54px Cinzel,Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,256,60,460);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 return new THREE.Mesh(new THREE.PlaneGeometry(w,w*112/512),new THREE.MeshLambertMaterial({map:t,emissive:'#221608'}));
}
function roofMesh(w,d,h,roof,wallC){
 const over=.55,rise=Math.min(w,d)*.33,a=Math.atan(rise/(d/2)),run=d/2+over,L=run/Math.cos(a),p=[];
 for(const s of [1,-1]){
  p.push([box(w+over*2,.16,L),roof,M(0,h+rise-run/2*Math.tan(a),s*run/2,s*a,0,0)]);
  const rows=DT.dress>=2?7+DT.dress*5:7;
  for(let i=1;i<rows;i++){const f=i/rows;p.push([box(w+over*2+.04,.07,.12),shade(roof,.72),M(0,h+rise-run*f*Math.tan(a)+.11,s*run*f,s*a,0,0)]);}
  if(DT.dress>=3){const tw=DT.dress>=4?.34:.5,nr=rows,rl=L/nr;
   for(let i=0;i<nr;i++){const f=(i+.5)/nr;for(let x=-(w+over*2)/2+tw/2,j=0;x<(w+over*2)/2;x+=tw,j++){
    const k=.86+((i*7+j*13)%9)/9*.3;p.push([box(tw*.9,.05,rl*.92),shade(roof,k),M(x+(i%2)*tw*.5-tw*.25,h+rise-run*f*Math.tan(a)+.13,s*run*f,s*a,0,0)]);}}}
 }
 p.push([cyl(.16,.16,w+over*2+.1,10),'#3a2416',M(0,h+rise+.06,0,0,0,Math.PI/2)]);
 if(DT.dress>=1){const cx=w*.26,cy=h+rise*.62;
  p.push([box(.95,rise*.75+1.3,.95),'#8a7a68',M(cx,cy+.45,-d*.12)],[box(1.15,.18,1.15),'#5f554a',M(cx,cy+rise*.37+1.15,-d*.12)],[box(.7,.06,.7),'#2a2420',M(cx,cy+rise*.37+1.26,-d*.12)]);
  if(DT.dress>=2)for(let k=0;k<5;k++)p.push([box(1.0,.05,1.0),k%2?'#9a8a76':'#7a6c5a',M(cx,cy-.2+k*.42,-d*.12)]);}
 for(const x of [-w/2,w/2]){
  const g=new THREE.BufferGeometry(),A=[x,h,-d/2],B=[x,h,d/2],C_=[x,h+rise,0];
  g.setAttribute('position',new THREE.Float32BufferAttribute([...A,...B,...C_,...B,...A,...C_],3));g.computeVertexNormals();
  p.push([g,wallC,null],[box(.14,rise,.16),'#4a2c17',M(x,h+rise/2,0)]);
 }
 const m=mesh(merge(p),wood);scene.add(m);return {m,rise};
}
/* door sides: s = -z, n = +z, w = -x */
function building(o){
 const {x,z,w,d,h,wall,door,doorW}=o,p=[],win=[],gy=o.gy!==undefined?o.gy:GY,dh=o.doorH||DOOR_H;
 const solid=(x0,x1,z0,z1,y0=gy-.2,y1=gy+h,c=wall,block=true)=>{
  p.push([box(x1-x0,y1-y0,z1-z0),c,M((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)]);if(block)walls.push({x0,x1,z0,z1,top:y1});};
 const W0=x-w/2,W1=x+w/2,Z0=z-d/2,Z1=z+d/2;
 const sides={s:{axis:'x',at:Z0,a:W0,b:W1,out:-1},n:{axis:'x',at:Z1,a:W0,b:W1,out:1},w:{axis:'z',at:W0,a:Z0,b:Z1,out:-1},e:{axis:'z',at:W1,a:Z0,b:Z1,out:1}};
 for(const k in sides){const S=sides[k];const blind=(o.blind||'').includes(k);
  const piece=(a,b,y0,y1,block)=>S.axis==='x'?solid(a,b,S.at-WALL/2,S.at+WALL/2,y0,y1,wall,block):solid(S.at-WALL/2,S.at+WALL/2,a,b,y0,y1,wall,block);
  const mid=(S.a+S.b)/2;
  if(k===door){piece(S.a,mid-doorW/2,undefined,undefined,true);piece(mid+doorW/2,S.b,undefined,undefined,true);piece(mid-doorW/2,mid+doorW/2,gy+dh,gy+h,false);}
  else piece(S.a,S.b,undefined,undefined,true);
  /* windows, frames and timber trim */
  const along=(t,y,len,hh,depth,c,list=p,off=0)=>list.push([S.axis==='x'?box(len,hh,depth):box(depth,hh,len),c,S.axis==='x'?M(t,y,S.at+off*S.out):M(S.at+off*S.out,y,t)]);
  const span=S.b-S.a,spots=k===door?[S.a+(span-doorW)/4,S.b-(span-doorW)/4]:[S.a+span*.27,S.b-span*.27];
  for(const t of blind?[]:spots){along(t,gy+2.2,1.3,1.3,WALL+.06,'#4a2c17');along(t,gy+2.2,1.04,1.04,WALL+.09,'#a8cbdc',win);
   along(t,gy+2.2,.07,1.04,WALL+.12,'#4a2c17');along(t,gy+2.2,1.04,.07,WALL+.12,'#4a2c17');along(t,gy+1.48,1.5,.12,.24,'#6b4123',p,WALL/2+.1);}
  if(DT.dress>=1&&!blind)for(const t of spots){
   const sc=pick(['#3f6f66','#6a3a2a','#27415f','#4f5a3a']);
   for(const sd of [-1,1])along(t+sd*.86,gy+2.2,.44,1.34,.07,sc,p,WALL/2+.12);
   if(DT.dress>=2){along(t,gy+1.42,1.6,.2,.4,'#6b4123',p,WALL/2+.2);
    for(let q=0;q<(DT.dress>=3?9:5);q++){const tt=t-.62+q*(1.24/(DT.dress>=3?8:4)),yy=gy+1.66+rand(0,.08),oo=S.at+S.out*(WALL/2+.3);
     p.push([ball(.075,8),pick(['#d94a52','#f0b640','#e88fc0','#fff2d0']),S.axis==='x'?M(tt,yy,oo):M(oo,yy,tt)],[cyl(.012,.012,.14,4),'#3f8a36',S.axis==='x'?M(tt,yy-.1,oo):M(oo,yy-.1,tt)]);}
    along(t,gy+2.9,1.6,.14,.14,'#6b4123',p,WALL/2+.12);}}
  if(k===door){for(const t of [mid-doorW/2-.08,mid+doorW/2+.08])along(t,gy+dh/2,.2,dh,WALL+.1,'#4a2c17');along(mid,gy+dh+.08,doorW+.4,.22,WALL+.12,'#4a2c17');}
  else along(mid,gy+1.05,span,.14,.08,'#4a2c17',p,WALL/2+.02);
  along(mid,gy+h-.12,span+.1,.24,.1,'#4a2c17',p,WALL/2+.02);
 }
 for(const cx of [W0,W1])for(const cz of [Z0,Z1])p.push([box(.42,h+.2,.42),'#4a2c17',M(cx,gy+h/2-.1,cz)]);
 if(DT.dress>=1){ /* a stone plinth round the foot, and cut quoins at the corners */
  if(door!=='s')p.push([box(w+.3,.5,.22),'#7d776c',M(x,gy+.05,Z0-.1)]);if(door!=='n')p.push([box(w+.3,.5,.22),'#7d776c',M(x,gy+.05,Z1+.1)]);
  if(door!=='w')p.push([box(.22,.5,d+.3),'#7d776c',M(W0-.1,gy+.05,z)]);if(door!=='e')p.push([box(.22,.5,d+.3),'#7d776c',M(W1+.1,gy+.05,z)]);
  if(DT.dress>=2)for(const cx of [W0,W1])for(const cz of [Z0,Z1])for(let q=0;q<Math.floor(h/.5);q++)p.push([box(q%2?.58:.46,.34,q%2?.46:.58),q%2?'#d9d0bc':'#bdb39c',M(cx,gy+.6+q*.5,cz)]);}
 /* floorboards */
 for(let fx=W0+.16,i=0;fx<W1-.2;fx+=.5,i++)p.push([box(.5,.08,d-.2),i%3?'#8a6038':'#7a5230',M(Math.min(fx+.25,W1-.42),gy+(i%2)*.002,z)]);
 scene.add(mesh(merge(p),wood));
 const wm=new THREE.Mesh(merge(win),windowMat);scene.add(wm);
 const roof=roofMesh(w,d,h,o.roof,wall);roof.m.position.set(x,gy,z);
 const H={id:o.id,name:o.name,x,z,w,d,h,door,doorW,blind:o.blind||'',roof:roof.m,top:gy+h+roof.rise,fy:o.gy};houses.push(H);
 if(o.sign){const s=signBoard(o.sign),S=sides[door],mid=(S.a+S.b)/2,off=S.at+S.out*(WALL/2+.14);
  if(S.axis==='x'){s.position.set(mid,gy+h-.55,off);s.rotation.y=S.out>0?0:Math.PI;}else{s.position.set(off,gy+h-.55,mid);s.rotation.y=S.out*Math.PI/2;}scene.add(s);
  const lx=S.axis==='x'?mid+doorW/2+.5:off,lz=S.axis==='x'?off:mid+doorW/2+.5;lamp(scene,lx,gy+2.7,lz,.07);}
 return H;
}
const blockBox=(x,z,w,d,top=GY+1.2)=>walls.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,top});
function npc(o,x,z,ry){const p=person(Object.assign({joints:true},o));p.g.position.set(x,GY+.04,z);p.g.rotation.y=ry;p.home=ry;scene.add(p.g);return p;}
function tableParts(p,x,z,r){
 p.push([cyl(r,r,.1,24),'#8a5a32',M(x,GY+1.02,z)],[cyl(.1,.14,1,10),'#4f341f',M(x,GY+.5,z)],[cyl(.42,.46,.08,16),'#4f341f',M(x,GY+.08,z)]);
 for(const a of [.6,2.7,4.8]){const sx=x+Math.cos(a)*(r+.45),sz=z+Math.sin(a)*(r+.45);p.push([cyl(.28,.28,.09,14),'#7a4a24',M(sx,GY+.6,sz)],[cyl(.07,.09,.56,8),'#4f341f',M(sx,GY+.3,sz)]);blockBox(sx,sz,.62,.62,GY+.65);}
 for(const a of [1.2,3.9])p.push([cyl(.09,.08,.22,12),'#b98a52',M(x+Math.cos(a)*r*.55,GY+1.18,z+Math.sin(a)*r*.55)]);
 blockBox(x,z,r*1.6,r*1.6);
}

const VX=DOCK.x1,VZ=DOCK.z;
const tavern=building({id:'tavern',name:'The Salty Gull',sign:'THE SALTY GULL',x:VX+14,z:VZ+10,w:12,d:9,h:4.8,wall:'#d8c49a',roof:'#8c3b2c',door:'s',doorW:2.8,blind:'n'});
const yardHouse=building({id:'yard',name:'Shipwright',sign:'SHIPWRIGHT',x:VX+13.5,z:VZ-10,w:11,d:8.5,h:4.8,wall:'#a98c66',roof:'#4f5a62',door:'n',doorW:4});
const homeHouse=building({id:'home',name:'Old Bosun’s house',x:VX+27.5,z:VZ,w:8.5,d:8.5,h:4.4,wall:'#cdb48a',roof:'#6a4a32',door:'w',doorW:2.4,blind:'e'});

/* what F can do in town, and where */
const SPOTS={
 hire:{x:tavern.x-2.2,z:tavern.z+1.3},board:{x:tavern.x+3.6,z:tavern.z+3.3},
 yard:{x:yardHouse.x+2.4,z:yardHouse.z+.5},bell:{x:DOCK.x0+9,z:DOCK.z+1.45}};
const keeper=npc({shirt:'#7c4a62',hat:'#5a2a22',apron:'#d8cbb0',style:'bandana',beard:true,hair:'#8a5a32'},tavern.x-2.2,tavern.z+3.35,Math.PI);
const wright=npc({shirt:'#5a6a72',hat:'#3a2a1a',apron:'#7a5230',style:'bandana',skin:'#8d5a3a',beard:true,hair:'#2a1a10'},yardHouse.x+2.4,yardHouse.z-1.9,0);
const npcs=[keeper,wright];
{ /* tavern */
 const {x,z}=tavern,p=[];
 p.push([box(5.2,1.1,.75),'#6b3f22',M(x-2.2,GY+.55,z+2.4)],[box(5.5,.12,1),'#a8743f',M(x-2.2,GY+1.16,z+2.4)]);blockBox(x-2.2,z+2.4,5.4,1,GY+1.2);
 for(let i=0;i<4;i++)p.push([box(.9,.85,.06),'#553018',M(x-4.2+i*1.33,GY+.55,z+2)]);
 for(const y of [1.9,2.7]){p.push([box(5,.1,.4),'#5a3218',M(x-2.2,GY+y,z+4.14)]);
  for(let i=0;i<15;i++){const c=pick(['#2f6a44','#7a2f28','#c9a15a','#35507a']),bx=x-4.5+i*.33+rand(-.05,.05);p.push([cyl(.07,.09,.3,10),c,M(bx,GY+y+.2,z+4.14)],[cyl(.03,.03,.14,8),c,M(bx,GY+y+.42,z+4.14)]);}}
 p.push(...barrelParts(x-5.3,GY,z+3.6,.45,1.15),...barrelParts(x+.9,GY,z+3.8,.45,1.15));blockBox(x-5.3,z+3.6,1,1,GY+1.2);blockBox(x+.9,z+3.8,1,1,GY+1.2);
 for(let i=0;i<3;i++)p.push([cyl(.07,.06,.2,10),'#c9a227',M(x-3.4+i*.7,GY+1.32,z+2.35)]);
 tableParts(p,x+3.1,z-1.5,.85);tableParts(p,x-3.4,z-1.9,.85);
 /* hearth */
 p.push([box(.9,2.6,2.6),'#8d857a',M(x-5.5,GY+1.3,z+.3)],[box(.3,1.3,1.5),'#1a1210',M(x-5.1,GY+.7,z+.3)],[box(1.1,.16,2.9),'#5a3218',M(x-5.45,GY+2.2,z+.3)]);
 for(let i=0;i<3;i++)p.push([cyl(.1,.1,1,8),'#3a2416',M(x-5.05,GY+.18,z+.3,Math.PI/2+i*.2,0,i*.3)]);blockBox(x-5.5,z+.3,1,2.6,GY+2.6);
 glow(scene,x-4.9,GY+.6,z+.3,'#ff7a20',2.4,.55);glow(scene,x-4.9,GY+.9,z+.3,'#ffc060',1.1,.5);
 /* job board */
 p.push([box(2.5,1.7,.12),'#5a3218',M(x+3.6,GY+2.1,z+4.3)],[box(2.3,1.5,.06),'#8a6a44',M(x+3.6,GY+2.1,z+4.22)]);
 for(const [dx,dy,r] of [[-.65,.25,.05],[.1,.3,-.08],[.75,.15,.1],[-.3,-.35,-.05],[.5,-.38,.06]])p.push([box(.5,.55,.02),'#efe1b8',M(x+3.6+dx,GY+2.1+dy,z+4.18,0,0,r)],[box(.3,.035,.02),'#5a3a1a',M(x+3.6+dx,GY+2.22+dy,z+4.165,0,0,r)],[box(.34,.035,.02),'#5a3a1a',M(x+3.6+dx,GY+2.08+dy,z+4.165,0,0,r)],[ball(.035,8),'#a3201c',M(x+3.6+dx,GY+2.34+dy,z+4.16)]);
 scene.add(mesh(merge(p),wood));
}
{ /* shipwright */
 const {x,z}=yardHouse,p=[];
 p.push([box(3.2,.16,1.1),'#a8743f',M(x+2.4,GY+1.05,z-.8)]);for(const dx of [-1.4,1.4])for(const dz of [-.4,.4])p.push([box(.14,1,.14),'#5a3218',M(x+2.4+dx,GY+.5,z-.8+dz)]);blockBox(x+2.4,z-.8,3.2,1.1);
 p.push([box(.7,.07,.14),'#8a9096',M(x+1.8,GY+1.17,z-.7,0,.4,0)],[cyl(.05,.05,.5,8),'#5a3218',M(x+3,GY+1.17,z-.9,0,0,Math.PI/2)],[box(.18,.14,.26),'#4a4f55',M(x+3.25,GY+1.18,z-.9)],[box(.5,.02,.7),'#efe1b8',M(x+2.4,GY+1.14,z-.75,0,.15,0)]);
 for(let i=0;i<5;i++)for(let j=0;j<3;j++)p.push([box(3.4,.13,.3),j%2?'#b98a52':'#a8743f',M(x-2.8,GY+.12+i*.15,z-3.75+j*.32)]);blockBox(x-2.8,z-3.43,3.4,1,GY+.9);
 /* a model of the next ship */
 p.push([box(1.9,.9,.9),'#5a3218',M(x-3.2,GY+.45,z-.6)]);blockBox(x-3.2,z-.6,1.9,.9);
 p.push([new THREE.SphereGeometry(.6,20,12,0,Math.PI*2,Math.PI/2,Math.PI/2),'#70391f',M(x-3.2,GY+1.42,z-.6,0,0,0,1.3,.75,.55)],[box(1.5,.05,.6),'#b08052',M(x-3.2,GY+1.42,z-.6)]);
 for(const [dx,h] of [[-.28,1.15],[.3,.95]])p.push([cyl(.022,.03,h,8),'#3a2416',M(x-3.2+dx,GY+1.44+h/2,z-.6)],[box(.03,h*.4,.46),'#efe1b8',M(x-3.17+dx,GY+1.44+h*.66,z-.6)],[box(.03,h*.28,.34),'#efe1b8',M(x-3.17+dx,GY+1.44+h*.3,z-.6)]);
 p.push([cyl(.3,.36,.6,14),'#4f341f',M(x+4.4,GY+.3,z+1.6)],[box(.9,.3,.4),'#4a4f55',M(x+4.4,GY+.76,z+1.6)],[new THREE.ConeGeometry(.16,.5,12),'#4a4f55',M(x+3.75,GY+.78,z+1.6,0,0,Math.PI/2)]);blockBox(x+4.4,z+1.6,.9,.6);
 p.push(...barrelParts(x+4.6,GY,z-3.4,.45,1.15),...barrelParts(x+3.6,GY,z-3.6,.4,1));blockBox(x+4.2,z-3.5,2,1);
 for(let i=0;i<4;i++)p.push([new THREE.TorusGeometry(.34-i*.02,.05,8,20),'#c9a86a',M(x+.4,GY+.1+i*.08,z-3.4,Math.PI/2,0,0)]);
 scene.add(mesh(merge(p),wood));
 const c=cannon(-1);c.position.set(x-3.6,GY+.55,z+2);c.rotation.y=.5;scene.add(c);blockBox(x-3.6,z+2,1.8,1.2);
}
const homeChest={o:chestModel(true),x:homeHouse.x+2.8,z:homeHouse.z-2.9,open:0};
{ /* the old bosun's house */
 const {x,z}=homeHouse,p=[];
 p.push([box(2.9,.5,1.5),'#5a3218',M(x+2.4,GY+.3,z+2.9)],[box(2.7,.22,1.4),'#d8cbb0',M(x+2.4,GY+.64,z+2.9)],[box(1.8,.1,1.45),'#8f2f28',M(x+1.9,GY+.78,z+2.9)],[box(.55,.18,1.1),'#f0e8d8',M(x+3.45,GY+.84,z+2.9)],[box(.14,1.3,1.6),'#4a2c17',M(x+3.95,GY+.65,z+2.9)]);blockBox(x+2.4,z+2.9,3,1.6);
 tableParts(p,x+.6,z-.3,.8);
 p.push([cyl(1.9,1.9,.02,30),'#7a2f34',M(x+.3,GY+.06,z-.2)],[cyl(1.5,1.5,.02,30),'#c9a15a',M(x+.3,GY+.068,z-.2)],[cyl(1.2,1.2,.02,30),'#2f4a5a',M(x+.3,GY+.076,z-.2)]);
 p.push([box(.45,2.6,2.2),'#5a3218',M(x+3.85,GY+1.3,z-.3)]);for(let i=0;i<3;i++)for(let k=0;k<7;k++)p.push([box(.2,.4,.13),pick(['#7a2f28','#35507a','#2f6a44','#c9a15a']),M(x+3.62,GY+.7+i*.7,z-1.1+k*.26)]);blockBox(x+3.85,z-.3,.5,2.2,GY+2.6);
 p.push([box(1.9,2.4,.7),'#4a2c17',M(x-1.8,GY+1.2,z-3.75)],[box(.86,2.2,.04),'#5a3a20',M(x-2.25,GY+1.2,z-3.38)],[box(.86,2.2,.04),'#5a3a20',M(x-1.35,GY+1.2,z-3.38)],[box(1.96,.12,.76),'#3a2212',M(x-1.8,GY+2.44,z-3.75)],[ball(.05,8),'#d9a648',M(x-1.58,GY+1.2,z-3.35)],[ball(.05,8),'#d9a648',M(x-2.02,GY+1.2,z-3.35)]);blockBox(x-1.8,z-3.75,2,.8,GY+2.5);
 p.push([cyl(.04,.04,.3,8),'#f0e8d8',M(x+.6,GY+1.22,z-.3)]);glow(scene,x+.6,GY+1.45,z-.3,'#ffc060',.9,.5);
 scene.add(mesh(merge(p),wood));
 homeChest.o.position.set(homeChest.x,GY+.04,homeChest.z);homeChest.o.rotation.y=.25;scene.add(homeChest.o);blockBox(homeChest.x,homeChest.z,1.3,.9);
 glow(homeChest.o,0,1,0,'#ffc040',2,.2);
}
function refreshHome(){homeChest.open=0;homeChest.o.userData.lid.rotation.x=0;}
{ /* the street, a well, crates, lamps and the dock bell */
 const p=[],r=seeded(9),stones=[];
 for(let x=VX;x<VX+22.6;x+=.42)for(let z=-3.3;z<3.4;z+=.42){if(Math.abs(z)>2.7&&r()<.55)continue;const s=.19+r()*.05;
  stones.push([cyl(s*.85,s,.09,9),pick(['#b3a68c','#a49880','#968b76','#aa9d84']),M(x+(r()-.5)*.14,GY-.012+r()*.014,VZ+z+(r()-.5)*.14,0,r()*3,0,1,1,.8+r()*.3)]);}
 for(const [zz,x] of [[1,VX+14],[-1,VX+13.5]])for(let i=0;i<16;i++)stones.push([cyl(.2,.23,.09,9),'#a89c86',M(x+(r()-.5)*1.8,GY,VZ+zz*(3+i*.17))]);
 scene.add(mesh(merge(stones)));
 const wx=VX+5.5,wz=VZ-5.6;
 p.push([new THREE.LatheGeometry([[.85,0],[1.15,0],[1.15,1],[.85,1],[.85,0]].map(a=>new THREE.Vector2(a[0],a[1])),24),'#9a9184',M(wx,GY,wz)],[cyl(.85,.85,.05,24),'#1d5a68',M(wx,GY+.55,wz)]);
 for(const s of [1,-1])p.push([cyl(.09,.09,2.5,10),'#4f341f',M(wx+s,GY+1.25,wz)]);
 p.push([cyl(.08,.08,2.1,10),'#4f341f',M(wx,GY+2.3,wz,0,0,Math.PI/2)],[new THREE.ConeGeometry(1.5,.8,4),'#8c3b2c',M(wx,GY+2.95,wz,0,Math.PI/4,0)]);
 colliders.push({x:wx,z:wz,r:1.25});
 for(const [dx,dz] of [[1.4,-3.9],[2.6,-3.6],[2,4.2],[21.6,5.2],[21,-5.4]]){p.push(...barrelParts(VX+dx,GY,VZ+dz,.55,1.3));colliders.push({x:VX+dx,z:VZ+dz,r:.65,h:1.3,y:GY});}
 for(const [dx,dz,s] of [[3.6,4.3,1.1],[3.4,5.5,.8],[22.2,-4.2,1]]){p.push([box(s,s,s),'#a8743f',M(VX+dx,GY+s/2,VZ+dz,0,.3,0)],[box(s+.06,.1,s+.06),'#6b4123',M(VX+dx,GY+s*.8,VZ+dz,0,.3,0)]);colliders.push({x:VX+dx,z:VZ+dz,r:s*.65,h:s,y:GY});}
 scene.add(mesh(merge(p),wood));
 const post=(x,y,z)=>{colliders.push({x,z,r:.22});scene.add(mesh(merge([[cyl(.09,.12,3,12),'#33291f',M(x,y+1.5,z)]])));lamp(scene,x,y+3.1,z,.07);};
 post(DOCK.x0+.4,DOCK.y,DOCK.z+1.8);post(VX+.8,GY,VZ+3.4);post(VX+7,GY,VZ-3.6);post(VX+22,GY,VZ+3.6);
 const f=flag('#2d5f8a',3,1.8);f.position.set(VX+1.2,GY+7.2,VZ-4.2);scene.add(f);
 scene.add(mesh(merge([[cyl(.1,.14,8.4,12),'#3a2416',M(VX+1.2,GY+4.2,VZ-4.2)]])));colliders.push({x:VX+1.2,z:VZ-4.2,r:.25});
 /* bell */
 const b=SPOTS.bell,bp=[[cyl(.12,.15,2.6,12),'#4f341f',M(b.x,DOCK.y+1.3,b.z+.25)],[box(.14,.14,.9),'#4f341f',M(b.x,DOCK.y+2.55,b.z-.1)]];
 bp.push([new THREE.LatheGeometry([[0,.56],[.14,.54],[.2,.42],[.22,.16],[.34,0],[.28,0],[.18,.14],[0,.4]].reverse().map(a=>new THREE.Vector2(a[0],a[1])),24),'#e0b040',M(b.x,DOCK.y+1.9,b.z-.4)],[ball(.07,10),'#5a3a10',M(b.x,DOCK.y+1.9,b.z-.4)],[cyl(.02,.02,.5,6),'#c9a86a',M(b.x,DOCK.y+1.65,b.z-.4)]);
 scene.add(mesh(merge(bp),mat2));colliders.push({x:b.x,z:b.z+.25,r:.25});
}

/* ---------- walking and seeing around buildings ---------- */
const insideOf=(x,z)=>houses.find(h=>Math.abs(x-h.x)<h.w/2-.1&&Math.abs(z-h.z)<h.d/2-.1);
/* airborne, a wall only stops you below its top edge. Low furniture (under about 1.7 m) always does, so nobody can drop into it from above */
/* what stops a jumping pirate: tables, benches, crates and counters under about a metre can be hopped; the middling ones (shelves, bars) cannot; anything taller is a wall */
function wallHits(b,y){
 if(y===undefined)return true;
 if(b.h===undefined)b.h=b.top-terrainY((b.x0+b.x1)/2,(b.z0+b.z1)/2);
 if(b.h<=1.15)return y<b.top-.18;
 if(b.h<1.7)return true;
 return y<b.top;
}
function collideWalls(x,z,r,y){
 for(const b of walls){
  if(!wallHits(b,y))continue;
  const nx=clamp(x,b.x0,b.x1),nz=clamp(z,b.z0,b.z1),dx=x-nx,dz=z-nz,d=Math.hypot(dx,dz);
  if(d>=r)continue;
  if(d>0){x=nx+dx/d*r;z=nz+dz/d*r;}
  else{const o=[[b.x0-r-x,0],[b.x1+r-x,0],[0,b.z0-r-z],[0,b.z1+r-z]].sort((p,q)=>Math.abs(p[0]+p[1])-Math.abs(q[0]+q[1]))[0];x+=o[0];z+=o[1];}
 }
 return [x,z];
}
const sightBlocked=(q)=>walls.some(b=>q.y<b.top&&q.x>b.x0-.25&&q.x<b.x1+.25&&q.z>b.z0-.25&&q.z<b.z1+.25)||houses.some(h=>q.y<h.top+.3&&Math.abs(q.x-h.x)<h.w/2+.3&&Math.abs(q.z-h.z)<h.d/2+.3);

const inLight=new THREE.PointLight('#ffbe70',0,17,1.4);scene.add(inLight);
function updateVillage(dt){
 const p=pc.mode==='land'&&mode!=='title'?pc.pos:null,h=p?insideOf(p.x,p.z):null;
 for(const o of houses)o.roof.visible=o!==h;
 if(h)inLight.position.set(h.x,(h.fy===undefined?GY:h.fy)+3.6,h.z);
 inLight.intensity=h?11+Math.sin(time*9)*.6:0;
 windowMat.emissive.set('#ffb850').multiplyScalar(.18+Math.max(env.night,env.storm)*.75);
 if(p)for(const n of npcs){const g=n.g.position,near=Math.hypot(p.x-g.x,p.z-g.z)<6,want=near?Math.atan2(p.x-g.x,p.z-g.z):n.home;n.g.rotation.y+=angDiff(want,n.g.rotation.y)*Math.min(1,dt*4);walkPose(n,0,dt);}
 if(homeChest.open&&homeChest.open<1){homeChest.open=Math.min(1,homeChest.open+dt*2);homeChest.o.userData.lid.rotation.x=-homeChest.open*1.9;}
}
function villageInteraction(p){
 const near=(s,r)=>Math.hypot(s.x-p.x,s.z-p.z)<r;
 if(near(SPOTS.bell,2.1))return {text:'Ring the bell to call your ship',act:ringBell};
 if(WARD.claimed.ending&&!PARTY.on&&near(SPOTS.hunt,2.4))return {text:'Read the Hunter’s Board',act:openHunt};
 const h=insideOf(p.x,p.z);
 if(h===tavern){if(near(SPOTS.board,1.8))return {text:'Read the job board',act:openJobs};if(near(SPOTS.hire,2.4))return {text:'Talk to the innkeeper and hire crew',act:()=>openShop('tavern')};}
 if(h===yardHouse&&near(SPOTS.yard,3))return {text:'Talk to the shipwright',act:()=>openShop('yard')};
 if(typeof tailor!=='undefined'&&h===tailor&&near(STAGE,3.6))return {text:'Visit the tailor',act:openTailor};
 if(h===homeHouse&&near({x:homeHouse.x-1.8,z:homeHouse.z-3.0},1.6))return {text:'Open the wardrobe',act:openWardrobe};
 if(h===homeHouse&&!homeChest.open&&near(homeChest,2))return {text:'Open the sea chest',act:()=>{homeChest.open=.01;state.loot.got.home=1;state.coins+=30;state.pistol=24;state.musket=12;sfx.chest();toast('+30 coins and fresh ammunition');save();}};
 return null;
}
