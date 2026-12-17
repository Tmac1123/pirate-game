'use strict';
/* ships: hulls, people, the player's ship, enemy ships, cannonballs */
const PROFILE=[[-6,1.55],[-4.5,1.95],[-2,2.2],[0.5,2.22],[2.5,1.95],[4.5,1.25],[6,.45],[6.8,.03]];
function halfW(z){
 const n=PROFILE.length;if(z<-6)return 0;
 for(let i=1;i<n;i++)if(z<=PROFILE[i][0]){
  const [a,wa]=PROFILE[i-1],[b,wb]=PROFILE[i],h=b-a,t=(z-a)/h,t2=t*t,t3=t2*t;
  const slope=k=>{const p=PROFILE[Math.max(0,k-1)],q=PROFILE[Math.min(n-1,k+1)];return (q[1]-p[1])/(q[0]-p[0]);};
  return Math.max(.03,(2*t3-3*t2+1)*wa+(t3-2*t2+t)*h*slope(i-1)+(-2*t3+3*t2)*wb+(t3-t2)*h*slope(i));
 }
 return .03;
}
const deckY=z=>1.05+0.55*Math.pow(z/6.5,2);

/* smooth-shaded hull: one welded surface, then split into coloured strakes */
function hullParts(col){
 const parts=[],N=56,z0=-6,z1=6.8;
 const sect=z=>{const w=halfW(z),d=deckY(z),k=z>4?(z-4)/2.8:0;
  return [[0,-1.1+k*.9],[w*.34,-1.03+k*.84],[w*.62,-.85+k*.7],[w*.8,-.55+k*.46],[w*.91,-.15+k*.2],[w*.98,.18+k*.06],[w,.45],[w*1.035,.6],[w*1.02,.75],[w,d],[w*.975,d+.26],[w*.97,d+.5],[w*1.03,d+.55],[w*1.02,d+.63]];};
 const bands=[col.keel,col.keel,col.keel,col.keel,col.wood,col.wood,col.trim,col.trim,col.wood2,col.wood,col.wood,col.trim,col.trim];
 const M_=bands.length+1,tris={};
 const zs=[];for(let i=0;i<=N;i++)zs.push(lerp(z0,z1,i/N));
 for(const s of [1,-1]){
  const pos=[],ind=[],byBand=[];
  for(const z of zs)for(const [x,y] of sect(z))pos.push(s*x,y,z);
  for(let j=0;j<M_-1;j++){byBand[j]=[];for(let i=0;i<N;i++){const a=i*M_+j,b=a+M_;
   const q=s>0?[a,a+1,b,b,a+1,b+1]:[a,b,a+1,b,b+1,a+1];byBand[j].push(...q);ind.push(...q);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ind);g.computeVertexNormals();
  const P=g.attributes.position.array,Nn=g.attributes.normal.array;
  byBand.forEach((list,j)=>{const t=tris[bands[j]]||(tris[bands[j]]={p:[],n:[]});
   for(const v of list){t.p.push(P[v*3],P[v*3+1],P[v*3+2]);t.n.push(Nn[v*3],Nn[v*3+1],Nn[v*3+2]);}});
 }
 for(const c in tris){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(tris[c].p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(tris[c].n,3));parts.push([g,c,null]);}
 /* deck and transom */
 const flat=[],quad=(out,a,b,c,d)=>out.push(...a,...b,...c,...b,...d,...c);
 for(let i=0;i<N;i++){const za=zs[i],zb=zs[i+1],wa=halfW(za)*.99,wb=halfW(zb)*.99;quad(flat,[-wa,deckY(za),za],[-wb,deckY(zb),zb],[wa,deckY(za),za],[wb,deckY(zb),zb]);}
 const S=sect(z0),back={};
 for(let j=0;j<M_-1;j++){const list=back[bands[j]]||(back[bands[j]]=[]);quad(list,[-S[j][0],S[j][1],z0],[S[j][0],S[j][1],z0],[-S[j+1][0],S[j+1][1],z0],[S[j+1][0],S[j+1][1],z0]);}
 const flatGeo_=list=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(list,3));g.computeVertexNormals();return g;};
 parts.push([flatGeo_(flat),col.deck,null]);
 for(const c in back)parts.push([flatGeo_(back[c]),c,null]);
 /* turned rail posts and a continuous cap rail */
 for(let z=-5.6;z<5.2;z+=.95)for(const s of [1,-1])parts.push([cyl(.06,.085,.62,8),col.keel,M(s*halfW(z)*.985,deckY(z)+.33,z)]);
 for(const s of [1,-1]){const pts=[];for(let i=0;i<=24;i++){const z=lerp(z0,6.5,i/24);pts.push(new V(s*halfW(z)*1.02,deckY(z)+.66,z));}
  parts.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),48,.09,8),col.trim,null]);}
 return parts;
}

/* ---------- people ---------- */
const charMat=new THREE.MeshLambertMaterial({vertexColors:true});
charMat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',
 'outgoingLight+=diffuseColor.rgb*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.)*.8;\n#include <opaque_fragment>');};
const PSCALE=1.18;
const lathe=(pts,seg=18,from=0,len=Math.PI*2)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg,from,len);
/* a rounded, tapering limb hanging from its joint */
function taper(r0,r1,len,seg=12){
 const pts=[];
 for(let i=0;i<=4;i++){const a=i/4*Math.PI/2;pts.push([Math.sin(a)*r1,-len-Math.cos(a)*r1*.6]);}
 for(let i=0;i<=4;i++){const a=i/4*Math.PI/2;pts.push([Math.cos(a)*r0,Math.sin(a)*r0*.8]);}
 return lathe(pts,seg);
}
function tricorn(){
 const g=lathe([[.19,1.875],[.37,1.855],[.385,1.875],[.37,1.895],[.19,1.915]],42),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z),a=Math.atan2(x,z),lift=clamp((r-.2)/.17,0,1),c=Math.cos(3*a),k=1+lift*.24*c;
  p.setXYZ(i,x*k,p.getY(i)+lift*.1*(1-c),z*k);}
 g.computeVertexNormals();return g;
}
const shade=(c,k)=>'#'+C(c).multiplyScalar(k).getHexString();
function person(o={}){
 const skin=o.skin||'#c78f68',shirt=o.shirt||'#2f5266',legsC=o.legs||'#2c2622',hat=o.hat||'#8c2a22',coat=o.coat,joints=!!o.joints;
 const bones=skin==='#e8e2d0',hair=o.hair||'#3b2314',style=o.style||'tricorn',boot='#241a13';
 const g=new THREE.Group(),root=new THREE.Group(),body=new THREE.Group();g.add(root);root.add(body);root.scale.setScalar(PSCALE);
 const part=(parent,parts,x=0,y=0,z=0)=>{const p=new THREE.Group();p.position.set(x,y,z);if(parts.length)p.add(mesh(merge(parts),charMat));parent.add(p);return p;};
 const off=(parts,y)=>parts.map(([geo,c,m])=>[geo,c,new THREE.Matrix4().makeTranslation(0,y,0).multiply(m||new THREE.Matrix4())]);
 /* torso and head */
 const t=[[lathe([[0,.76],[.22,.79],[.215,.95],[.245,1.14],[.29,1.33],[.265,1.45],[.15,1.53],[0,1.54]]),shirt,M(0,0,0,0,0,0,1,1,.72)],
  [cyl(.075,.095,.14),skin,M(0,1.56,0)],
  [ball(.215,22),skin,M(0,1.755,0,0,0,0,1,1.08,1)],
  [new THREE.ConeGeometry(.038,.1,10),shade(skin,.92),M(0,1.735,.23,1.45,0,0)],
  [ball(.033,10),'#17110d',M(.075,1.78,.19)],[ball(.033,10),'#17110d',M(-.075,1.78,.19)],
  [ball(.05,10),shade(skin,.9),M(.212,1.755,0,0,0,0,.6,1,.8)],[ball(.05,10),shade(skin,.9),M(-.212,1.755,0,0,0,0,.6,1,.8)],
  [cyl(.243,.243,.1),'#3a2416',M(0,.86,0,0,0,0,1,1,.74)],[box(.12,.1,.04),'#d9a648',M(0,.86,.185)],
  [ball(.115,14),coat||shirt,M(.29,1.41,0,0,0,0,1,.9,.9)],[ball(.115,14),coat||shirt,M(-.29,1.41,0,0,0,0,1,.9,.9)]];
 if(!bones){
  t.push([box(.075,.016,.02),hair,M(.08,1.825,.2,0,0,-.08)],[box(.075,.016,.02),hair,M(-.08,1.825,.2,0,0,.08)],
   [ball(.205,16),hair,M(0,1.73,-.055,0,0,0,1.06,1,.95)]);
  if(o.beard)t.push([ball(.14,16),hair,M(0,1.645,.085,0,0,0,1.15,.95,.95)],[box(.13,.035,.04),hair,M(0,1.69,.21)]);
  else t.push([box(.08,.014,.02),'#7a4438',M(0,1.668,.198)]);
 }
 if(style==='tricorn')t.push([lathe([[.2,1.86],[.205,1.99],[.16,2.055],[0,2.07]],20),hat,null],[tricorn(),hat,null],[cyl(.212,.212,.035),o.band||'#d9a648',M(0,1.915,0)]);
 else if(style==='bandana')t.push([new THREE.SphereGeometry(.228,20,10,0,Math.PI*2,0,Math.PI*.46),hat,M(0,1.775,-.005,-.18,0,0,1,1.06,1)],[taper(.05,.02,.2),hat,M(.04,1.79,-.21,.5,0,.2)]);
 if(coat){
  t.push([lathe([[.232,.9],[.265,1.14],[.313,1.33],[.29,1.46],[.165,1.54]],22,.42,Math.PI*2-.84),coat,M(0,0,0,0,0,0,1,1,.76)],
   [lathe([[.245,1.0],[.34,.4],[.37,.4],[.27,1.0]],24,.55,Math.PI*2-1.1),coat,M(0,0,0,0,0,0,1,1,.82)],
   [cyl(.13,.19,.09),shade(coat,1.25),M(0,1.51,-.01,0,0,0,1,1,.8)]);
  for(let i=0;i<4;i++)t.push([ball(.022,8),'#e0b452',M(.135+i*.004,1.36-i*.13,.205-i*.006)]);
 }else t.push([box(.05,.4,.02),shade(shirt,.7),M(0,1.22,.2,-.1,0,0)]);
 if(o.apron)t.push([box(.36,.62,.03),o.apron,M(0,.82,.21,-.06,0,0)]);
 body.add(mesh(merge(t),charMat));
 /* legs and arms, jointed for anyone seen close up */
 const leg=side=>{
  const top=[[taper(.122,.095,.34),legsC,null]];
  const low=o.peg&&side<0?
   /* a turned oak peg: a rolled trouser cuff, a leather strap, iron bands and a worn tip */
   [[cyl(.1,.088,.09),legsC,M(0,-.02,0)],[cyl(.09,.085,.06),'#3a2416',M(0,-.09,0)],[taper(.07,.04,.34),'#8a6238',M(0,-.27,0)],
    [cyl(.062,.062,.03),'#4a4a50',M(0,-.15,0)],[cyl(.05,.05,.03),'#4a4a50',M(0,-.36,0)],[cyl(.045,.04,.05),'#2a1e16',M(0,-.425,0)]]:
   [[taper(.095,.078,.24),legsC,null],[taper(.108,.098,.2),boot,M(0,-.15,0)],[cyl(.125,.11,.07),shade(boot,1.6),M(0,-.14,0)],
   [new THREE.CapsuleGeometry(.092,.16,5,12),boot,M(0,-.365,.055,Math.PI/2,0,0,1,1,.8)]];
  const hip=part(body,joints?top:top.concat(off(low,-.38)),side*.135,.82,0);
  return [hip,joints?part(hip,low,0,-.38,0):null];
 };
 const arm=side=>{
  const sleeve=coat||shirt;
  const top=[[taper(.098,.08,.31),sleeve,null]];
  const low=[[taper(.08,.062,.26),coat||(o.sleeves?shirt:skin),null],[ball(.072,14),skin,M(0,-.345,.005,0,0,0,.9,1.2,.72)],[ball(.03,8),skin,M(-side*.055,-.33,.03)]];
  if(coat)low.push([cyl(.092,.085,.09),shade(coat,1.25),M(0,-.22,0)]);
  const sh=part(body,joints?top:top.concat(off(low,-.33)),side*.355,1.42,0);sh.rotation.z=side*.1;
  const elbow=joints?part(sh,low,0,-.33,0):null;
  const hand=part(elbow||sh,[],0,joints?-.36:-.69,.02);
  return [sh,elbow,hand];
 };
 const [legL,kneeL]=leg(1),[legR,kneeR]=leg(-1),[armL,elbowL,handL]=arm(1),[armR,elbowR,handR]=arm(-1);
 return {g,root,body,legL,legR,armL,armR,kneeL,kneeR,elbowL,elbowR,handL,handR,phase:rand(0,6)};
}
function walkPose(p,speed,dt){
 p.phase+=dt*(3+speed*1.55);
 const k=Math.min(speed/5,1),moving=speed>.3,s=moving?Math.sin(p.phase)*k*.85:0,c=Math.cos(p.phase);
 p.legL.rotation.x=s;p.legR.rotation.x=-s;p.armL.rotation.x=-s*.75;p.armR.rotation.x=s*.75;
 p.armL.rotation.z=.1;p.armR.rotation.z=-.1;
 if(p.kneeL){p.kneeL.rotation.x=moving?.05+Math.max(0,-c)*1.25*k:0;p.kneeR.rotation.x=moving?.05+Math.max(0,c)*1.25*k:0;p.elbowL.rotation.x=p.elbowR.rotation.x=-.18-k*.55;}
 p.body.position.y=moving?Math.abs(c)*.055:Math.sin(p.phase*.35)*.01;
}

/* ---------- sails ---------- */
function sailTexture(base,stitch,emblem){
 const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.scale(2,2);
 x.fillStyle=base;x.fillRect(0,0,256,256);
 for(let i=0;i<5200;i++){x.fillStyle=Math.random()<.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.05)';x.fillRect(Math.random()*256,Math.random()*256,rand(1,7),.7);}
 x.strokeStyle=stitch;x.lineWidth=1.4;for(let i=36;i<256;i+=44){x.beginPath();x.moveTo(i,0);x.lineTo(i+rand(-4,4),256);x.stroke();}
 for(let i=0;i<4;i++){x.fillStyle='rgba(60,40,20,.14)';x.fillRect(rand(10,200),rand(30,210),rand(18,40),rand(14,32));}
 const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.22)');x.fillStyle=g;x.fillRect(0,0,256,256);
 if(emblem){x.strokeStyle=x.fillStyle=emblem;x.lineWidth=14;x.lineCap='round';
  x.beginPath();x.moveTo(72,150);x.lineTo(184,208);x.moveTo(184,150);x.lineTo(72,208);x.stroke();
  x.beginPath();x.arc(128,100,44,0,7);x.fill();x.fillRect(104,124,48,34);
  x.fillStyle=base;for(const i of [110,146]){x.beginPath();x.arc(i,102,12,0,7);x.fill();}
  for(const i of [116,128,140])x.fillRect(i-2,142,4,18);}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}

/* ---------- cannon ---------- */
const cannonBarrel=merge([
 [lathe([[0,-.66],[.09,-.64],[.07,-.56],[.22,-.52],[.29,-.4],[.3,-.12],[.262,-.08],[.232,.55],[.2,1.08],[.255,1.16],[.265,1.27],[.15,1.3],[.12,1.12],[0,1.12]],20),'#2a2e33',M(0,0,0,0,0,-Math.PI/2)],
 [new THREE.TorusGeometry(.292,.035,8,22),'#474d55',M(-.2,0,0,0,Math.PI/2,0)],[new THREE.TorusGeometry(.243,.03,8,22),'#474d55',M(.55,0,0,0,Math.PI/2,0)]]);
const cannonCarriage=(()=>{const p=[[box(1,.22,.66),'#5a3218',M(0,-.3,0)],[box(.5,.2,.14),'#6b3c1e',M(-.15,-.14,.3)],[box(.5,.2,.14),'#6b3c1e',M(-.15,-.14,-.3)]];
 for(const x of [-.32,.32])for(const z of [-.42,.42])p.push([cyl(.21,.21,.13,18),'#2e1b0e',M(x,-.4,z,Math.PI/2,0,0)],[cyl(.06,.06,.16),'#15110e',M(x,-.4,z,Math.PI/2,0,0)]);
 return merge(p);})();
function cannon(side){
 const g=new THREE.Group();
 g.add(mesh(cannonBarrel),mesh(cannonCarriage,wood));
 g.rotation.y=side>0?0:Math.PI;return g;
}

/* ---------- player's ship: sloop, brigantine or galleon ---------- */
const TIERS=[
 {name:'Sloop',scale:1,hull:100,guns:1,price:0,lay:0,rel:1,trn:.62,spd:1,cols:{keel:'#2b1a12',wood:'#8a5530',wood2:'#9c6436',trim:'#d9a648',deck:'#b9895a'}},
 {name:'Brigantine',scale:1.22,hull:165,guns:2,price:2200,lay:1,rel:.93,trn:.56,spd:1.05,cols:{keel:'#1d1512',wood:'#70391f',wood2:'#8a4a26',trim:'#e5b84e',deck:'#b08052'}},
 {name:'Galleon',scale:1.45,hull:250,guns:3,price:5200,lay:2,rel:.86,trn:.50,spd:1.10,cols:{keel:'#140f12',wood:'#43242e',wood2:'#7a2f28',trim:'#f4cc5e',deck:'#a87a50'}},
 /* two more hulls: a fast, light cutter for hit-and-run, and a heavy ship of the line that trades speed for iron */
 {name:'Swiftwind Cutter',scale:1.1,hull:88,guns:2,price:1500,lay:0,rel:.95,trn:.76,spd:1.3,cols:{keel:'#1a2a2c',wood:'#c9c2ac',wood2:'#e0d9c2',trim:'#c4503a',deck:'#c9a77a'}},
 {name:"Man-o'-War",scale:1.7,hull:430,guns:4,price:9500,lay:2,rel:.78,trn:.42,spd:.94,cols:{keel:'#0c0a0b',wood:'#24191b',wood2:'#5a1b1e',trim:'#d8b25a',deck:'#8e6b45'}},
 {name:"Corsair's Pride",scale:1.5,hull:340,guns:3,price:0,party:true,lay:2,rel:.88,trn:.52,spd:1.04,cols:{keel:'#0d1712',wood:'#1f3a2c',wood2:'#2c4d3a',trim:'#e0b552',deck:'#a98a5c'}}];
const gunCount=()=>Math.min(4,TIERS[state.tier].guns+(state.up.twin?1:0));
const player=new THREE.Group();player.rotation.order='YXZ';scene.add(player);
const AMMO_SPOT={x:0,z:2.6},HELM_SPOT={x:0,z:-4.45},LADDERS=[{x:2.5,z:.4},{x:-2.5,z:.4}];
let shipScale=1;
let hullSkin=null;
const skinCols=t=>Object.assign({},TIERS[t].cols,hullSkin||{});
function playerHullGeo(tier){
 const T=TIERS[tier],C=skinCols(tier),p=hullParts(C);
 p.push([cyl(.19,.27,11,16),'#5d3a1f',M(0,6.4,.8)]);
 p.push(rod(new V(0,1.8,5.6),new V(0,2.9,9.4),.13,'#5d3a1f'));
 p.push(rod(new V(0,11.6,.8),new V(0,2.9,9.4),.025,'#2a211a'),rod(new V(0,11.6,.8),new V(0,2,-5.9),.025,'#2a211a'));
 for(const s of [1,-1])for(const z of [.1,.8,1.5])p.push(rod(new V(0,10.4,.8),new V(s*halfW(z)*.98,deckY(z)+.62,z-.8),.025,'#2a211a'));
 p.push([cyl(.75,.55,.6,18),'#6b4123',M(0,9.9,.8)],[new THREE.TorusGeometry(.76,.06,8,24),C.trim,M(0,10.2,.8,Math.PI/2,0,0)]);
 p.push([box(1.5,.55,1.3),'#5a7040',M(0,1.45,AMMO_SPOT.z)],[box(1.6,.1,1.4),'#3c4a2a',M(0,1.76,AMMO_SPOT.z)]);
 for(const [x,z] of [[1.3,-5.1],[-1.3,-5.1],[-1.2,3.9],[1.15,3.6]])p.push(...barrelParts(x,deckY(z),z,.33,.82));
 p.push([box(.22,1,.22),'#3b2212',M(0,1.7,-3.72)]); /* the wheel itself is a separate, turning part */
 for(const s of [1,-1]){ /* ladders */
  for(const dz of [-.35,.35])p.push([cyl(.055,.055,2.6,8),'#4a2c17',M(s*(halfW(.4+dz)+.12),.75,.4+dz)]);
  for(let y=-.3;y<2;y+=.42)p.push([cyl(.045,.045,.8,8),'#4a2c17',M(s*(halfW(.4)+.13),y,.4,Math.PI/2,0,0)]);
 }
 p.push([cyl(.07,.07,1.5),'#2c2f34',M(-1.75,1.0,4.3)],[new THREE.TorusGeometry(.55,.09,10,24,Math.PI),'#2c2f34',M(-1.75,.75,4.3,0,Math.PI/2,Math.PI)]);
 p.push([cyl(.05,.3,1,14),C.trim,M(0,1.9,7.1,1.25,0,0)],[ball(.28,18),C.trim,M(0,2.05,7.6)]); /* gilded figurehead */
 /* stern windows, more of them on bigger ships */
 for(let i=-1-(T.lay>0?1:0);i<=1+(T.lay>0?1:0);i++){const x=i*(T.lay>0?.55:.62);
  p.push([box(.4,.5,.05),C.trim,M(x,.95,-6.02)],[box(.29,.39,.05),'#ffd489',M(x,.95,-6.05)]);}
 if(T.lay===2)for(const s of [1,-1])for(let z=-4.6;z<4;z+=1.5)p.push([box(.06,.34,.4),C.trim,M(s*(halfW(z)*1.035+.02),.36,z)],[box(.07,.22,.27),'#120b07',M(s*(halfW(z)*1.035+.04),.36,z)]);
 return merge(p);
}
const playerHull=new THREE.Mesh(new THREE.BufferGeometry(),wood);playerHull.castShadow=playerHull.receiveShadow=true;player.add(playerHull);
lamp(player,1.3,2.45,-5.9,.2);lamp(player,-1.3,2.45,-5.9,.2);
const boom=new THREE.Group();boom.position.set(0,0,.8);player.add(boom);
boom.add(mesh(merge([rod(new V(0,4.15,0),new V(0,4.15,-5.6),.12,'#5d3a1f'),rod(new V(0,9.2,0),new V(0,10.8,-3.8),.1,'#5d3a1f')]),wood));
/* furled canvas: a lumpy roll lashed along the boom */
const furl=(()=>{const g=new THREE.CylinderGeometry(.24,.2,5,16,40),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const y=p.getY(i),k=1+.16*Math.sin(y*5.2)+.09*Math.sin(y*11+p.getX(i)*9);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k);}
 g.computeVertexNormals();const parts=[[g,'#e6d8b2',M(0,4.4,-2.9,Math.PI/2,0,0)]];
 for(let z=-.8;z>-5.2;z-=1.05)parts.push([new THREE.TorusGeometry(.27,.028,6,20),'#6b4a26',M(0,4.38,z)]);
 const o=mesh(merge(parts));boom.add(o);return o;})();
const sailMat=new THREE.MeshLambertMaterial({color:'#ffffff',map:sailTexture('#efe1b8','rgba(120,95,55,.45)'),side:THREE.DoubleSide,emissive:'#2e281c'});
const mainSail=mesh(new THREE.PlaneGeometry(1,1,24,24),sailMat);boom.add(mainSail);
const jib=mesh(new THREE.PlaneGeometry(1,1,16,16),sailMat);player.add(jib);
mainSail.frustumCulled=jib.frustumCulled=false;
function shapeSails(s,bulge){
 let p=mainSail.geometry.attributes.position,uv=mainSail.geometry.attributes.uv;
 for(let i=0;i<p.count;i++){const u=uv.getX(i),v=uv.getY(i);
  const z=-lerp(.15,lerp(5.45,3.7,v),u),top=lerp(9.2,10.7,u),y=4.3+v*(top-4.3)*s;
  p.setXYZ(i,bulge*Math.sin(Math.PI*u)*Math.sin(Math.PI*(v*.85+.08))*s,y,z);}
 p.needsUpdate=true;mainSail.geometry.computeVertexNormals();
 p=jib.geometry.attributes.position;uv=jib.geometry.attributes.uv;
 const tack=new V(0,3.15,9.2),head=new V(0,10.6,1.1),clew=new V(0,4.2,2);
 furl.visible=s<.3;mainSail.visible=jib.visible=s>=.3;
 for(let i=0;i<p.count;i++){const u=uv.getX(i),v=uv.getY(i);
  const a=new V().lerpVectors(tack,head,v*s),b=new V().lerpVectors(clew,head,v*s),q=a.lerp(b,u);
  p.setXYZ(i,q.x+bulge*.8*Math.sin(Math.PI*u)*(1-v)*s,q.y,q.z);}
 p.needsUpdate=true;jib.geometry.computeVertexNormals();
}
function squareSail(w,h,m){
 const g=new THREE.PlaneGeometry(w,h,20,14),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const u=p.getX(i)/w+.5,v=p.getY(i)/h+.5;p.setZ(i,Math.sin(Math.PI*u)*Math.sin(Math.PI*(v*.8+.1))*w*.2);}
 g.computeVertexNormals();return mesh(g,m);
}
/* extra masts for bigger ships; their square sails thin out while you steer so you can see ahead */
const rigMat=new THREE.MeshLambertMaterial({map:sailTexture('#efe1b8','rgba(120,95,55,.45)'),side:THREE.DoubleSide,emissive:'#2e281c',transparent:true});
function rig(z,h,w){
 const g=new THREE.Group();
 g.add(mesh(merge([[cyl(.14,.21,h,16),'#5d3a1f',M(0,h/2+1,z)],
  rod(new V(-w/2-.2,h-.3,z+.2),new V(w/2+.2,h-.3,z+.2),.09,'#5d3a1f'),rod(new V(-w/2-.2,h*.56,z+.2),new V(w/2+.2,h*.56,z+.2),.09,'#5d3a1f')]),wood));
 const s=squareSail(w,h*.4,rigMat);s.position.set(0,h*.76,z+.28);s.castShadow=false;g.add(s);g.userData.sail=s;
 player.add(g);g.visible=false;return g;
}
const foreRig=rig(3.9,9.6,4.6),mizzenRig=rig(-2.3,8.4,3.8);
const pennant=flag('#1c1c20',2.4,.9);pennant.position.set(0,11.6,.8);player.add(pennant);
/* cannons: more on bigger ships and from the shipwright */
const GUN_Z=[-.9,1.45,-2.5,3.05];
const guns={q:[0,1,2,3].map(()=>cannon(1)),e:[0,1,2,3].map(()=>cannon(-1))};
for(const k of ['q','e'])guns[k].forEach((g,i)=>{const s=k==='q'?1:-1;g.position.set(s*(halfW(GUN_Z[i])-.65),deckY(GUN_Z[i])+.55,GUN_Z[i]);player.add(g);g.visible=i===0;});
/* hired crew stand at their posts */
const crewModels={
 gunner:person({shirt:'#4c6141',hat:'#8c2a22',style:'bandana',joints:true}),
 musket:person({shirt:'#7a4b2a',hat:'#2d2a26',skin:'#8d5a3a',joints:true}),
 carpenter:person({shirt:'#8a7a52',hat:'#5a3d22',apron:'#6b4a2a',style:'bandana',joints:true,beard:true})};
/* musket for the musketeer */
const muskGeo=merge([[cyl(.022,.018,1.25),'#2c2c30',M(0,-.7,.02)],[box(.07,.34,.1),'#6b4123',M(0,-.12,.02)]]);
const crewSpots={gunner:[0,-1.1,1.57],musket:[0,4.75,0],carpenter:[-.9,-2.9,.8]};
for(const k in crewModels){const [x,z,r]=crewSpots[k],m=crewModels[k];m.g.position.set(x,deckY(z),z);m.g.rotation.y=r;m.g.visible=false;player.add(m.g);}
crewModels.musket.handR.add(mesh(muskGeo,charMat));
/* deckhands come with a bigger ship */
const deckhands=[[1.2,2.1,1.6,1],[-1.2,-1.9,-1.6,1],[-1.25,2.3,-1.6,2],[1.15,-3,1.2,2]].map(([x,z,r,tier],i)=>{
 const m=person({shirt:pick(['#8a3b2c','#3d5c70','#6c6a3a','#5b4463']),hat:pick(['#b23a2e','#2a5a4a','#c9a030']),style:'bandana',skin:pick(['#c78f68','#8d5a3a','#e0a880']),beard:i%2===0});
 m.g.position.set(x,deckY(z),z);m.g.rotation.y=r;m.g.visible=false;player.add(m.g);m.tier=tier;return m;});
/* apply the ship tier and fittings */
function setShip(){
 const T=TIERS[state.tier];shipScale=T.scale;player.scale.setScalar(shipScale);
 playerHull.geometry.dispose();playerHull.geometry=playerHullGeo(state.tier);
 foreRig.visible=T.lay>=1;mizzenRig.visible=T.lay>=2;
 for(const k of ['q','e'])guns[k].forEach((g,i)=>{g.visible=i<gunCount();g.scale.setScalar(1/Math.sqrt(shipScale));});
 for(const k in crewModels)crewModels[k].g.scale.setScalar(1/shipScale);
 for(const m of deckhands){m.g.visible=!T.party&&T.lay>=m.tier;m.g.scale.setScalar(1/shipScale);}
}
/* damage holes */
const holes=[];
const holeGeo=new THREE.CircleGeometry(.42,14),holeMat=new THREE.MeshBasicMaterial({color:'#0c0705',side:THREE.DoubleSide});
const splinterGeo=merge([[box(.5,.09,.06),'#c99a62']]);
function addHole(parent,list,x,y,z){
 if(list.length>=9)return;
 const g=new THREE.Group(),h=new THREE.Mesh(holeGeo,holeMat);g.add(h);
 for(let i=0;i<4;i++){const s=new THREE.Mesh(splinterGeo,mat);s.rotation.z=i*1.7+rand(0,1);s.position.set(Math.cos(s.rotation.z)*.42,Math.sin(s.rotation.z)*.42,.02);g.add(s);}
 const side=x>0?1:-1;g.position.set(side*(halfW(z)+.09),clamp(y,.25,1.5),z);g.rotation.y=side*Math.PI/2;parent.add(g);list.push(g);
}

/* ---------- enemy ships ---------- */
const TYPES={
 raider:{name:'Raider',scale:1.02,hp:6,speed:8.8,reload:6,guns:1,reward:32,crew:3,cols:{keel:'#14100e',wood:'#3b271d',wood2:'#47301f',trim:'#8d2f28',deck:'#6d513a'},sail:['#1b1c21','#d8d0ba'],flag:'#a1312a'},
 gunship:{name:'Gunship',scale:1.32,hp:11,speed:6.8,reload:6.5,guns:3,reward:70,crew:5,cols:{keel:'#0e0d10',wood:'#2b2226',wood2:'#362a2c',trim:'#b58a2e',deck:'#5d4633'},sail:['#5a1714','#e8dcc0'],flag:'#1c1c20'},
 manowar:{name:'Man-of-war',scale:1.55,hp:22,speed:6.2,reload:6,guns:3,reward:115,crew:6,cols:{keel:'#0b0b10',wood:'#1c2433',wood2:'#26314a',trim:'#d8b04a',deck:'#54453a'},sail:['#1b2340','#e8d9a8'],flag:'#8d1f1f'},
 corsair:{name:'Corsair',scale:1.18,hp:14,speed:8.6,reload:5.4,guns:3,reward:95,crew:5,cols:{keel:'#2a0f12',wood:'#5a1a1c',wood2:'#6e2326',trim:'#e8e0cc',deck:'#6d513a'},sail:['#e6dcc4','#5a1a1c'],flag:'#f0e8d8'},
 dread:{name:'Dreadnought',scale:1.8,hp:34,speed:5.4,reload:7,guns:3,dmg:7,reward:280,crew:6,cols:{keel:'#0a0a0e',wood:'#16181f',wood2:'#20242e',trim:'#9aa4b0',deck:'#3f3a36'},sail:['#1a1c24','#9aa4b0'],flag:'#9aa4b0'},
 ghost:{name:'The Drowned King',scale:1.7,hp:22,speed:5.8,reload:6.5,guns:3,reward:190,crew:6,cols:{keel:'#0a1f1c',wood:'#1d4038',wood2:'#275048',trim:'#6fe8b8',deck:'#2e4a40'},sail:['#123a33','#9dffd6'],flag:'#4fe3b0',ghost:true}};
/* the other seas fly their own fleets: smouldering ember ships in the Ashen Deep, skeleton-crewed wrecks in the Black Tide */
for(const k of ['raider','gunship','manowar','corsair','dread']){const t=TYPES[k];
 TYPES['e'+k]=Object.assign({},t,{name:'Ember '+t.name,cols:{keel:'#120806',wood:'#2a1410',wood2:'#3a1c14',trim:'#ff7a28',deck:'#3a2a24'},sail:['#3a0f0a','#ff8a3a'],flag:'#ff6a1c',ember:true,reward:Math.round(t.reward*1.3)});
 TYPES['b'+k]=Object.assign({},t,{name:'Cursed '+t.name,cols:{keel:'#05090b',wood:'#1a2326',wood2:'#232f33',trim:'#8fb8a8',deck:'#2a3438'},sail:['#10181b','#6a8a86'],flag:'#cfe8e0',skel:true,reward:Math.round(t.reward*1.6)});}
/* the Black Tide's two flagships */
TYPES.reaper={name:"The Reaper's Bride",scale:2.3,hp:34,speed:6,reload:5.2,guns:3,dmg:8,reward:420,crew:6,cols:{keel:'#04080a',wood:'#142024',wood2:'#1c2b30',trim:'#9fe8d0',deck:'#26353a'},sail:['#0c1518','#7fd0bc'],flag:'#cfe8e0',ghost:true,boss:true,skel:true};
TYPES.admiral={name:'The Hollow Admiral',scale:3.1,hp:48,speed:5,reload:4.6,guns:3,dmg:10,reward:900,crew:6,cols:{keel:'#030608',wood:'#101a1e',wood2:'#18262b',trim:'#b8ffe8',deck:'#22313a'},sail:['#070e11','#9fffe0'],flag:'#e8fff6',ghost:true,boss:true,skel:true,admiral:true};
for(const k in TYPES){const t=TYPES[k];
 const p=hullParts(t.cols);
 for(const [z,h] of [[1.8,11],[-2.6,9.5]])p.push([cyl(.2,.28,h,14),'#241812',M(0,h/2+1,z)],
  rod(new V(-3.4,h-.2,z+.3),new V(3.4,h-.2,z+.3),.12,'#241812'),rod(new V(-3.4,3.6,z+.3),new V(3.4,3.6,z+.3),.1,'#241812'));
 p.push(rod(new V(0,1.8,5.6),new V(0,3.2,9.4),.15,'#241812'),[box(3,.9,2),t.cols.wood,M(0,1.8,-4.9)],[box(3.2,.14,2.1),t.cols.trim,M(0,2.3,-4.9)]);
 for(const s of [1,-1])for(const z of [-2.8,-.6,1.6])p.push([box(.2,.55,.7),'#050404',M(s*halfW(z)*1.02,.95,z)],[cyl(.17,.2,.8,14),'#222428',M(s*(halfW(z)+.25),.95,z,0,0,Math.PI/2)]);
 t.hull=merge(p);
 t.sailMat=new THREE.MeshLambertMaterial({map:sailTexture(t.sail[0],'rgba(0,0,0,.4)',t.sail[1]),side:THREE.DoubleSide,emissive:t.ghost?'#0d5a44':t.ember?'#4a1606':t.skel?'#06241e':'#000000'});
 t.sail2=new THREE.MeshLambertMaterial({map:sailTexture(t.sail[0],'rgba(0,0,0,.4)'),side:THREE.DoubleSide,emissive:t.ghost?'#0d5a44':t.ember?'#4a1606':t.skel?'#06241e':'#000000'});
 t.hullMat=t.ghost||t.ember||t.skel?plankMaterial():wood;if(t.ghost||t.skel)t.hullMat.emissive=C('#0c3b30');if(t.ember)t.hullMat.emissive=C('#5a1c08');
}
const enemies=[];
function spawnEnemy(type,x,z,heading){
 const t=TYPES[type],g=new THREE.Group();g.rotation.order='YXZ';g.scale.setScalar(t.scale);
 g.add(mesh(t.hull,t.hullMat));
 const s1=squareSail(6.4,6.8,t.sailMat);s1.position.set(0,7.2,2.1);g.add(s1);
 const s2=squareSail(6,5.4,t.sail2);s2.position.set(0,6.3,-2.3);g.add(s2);
 const f=flag(t.flag,2.8,1.5);f.position.set(0,12.6,1.8);g.add(f);
 lamp(g,0,2.9,-5.9,.2);
 const crew=[];
 for(let i=0;i<t.crew;i++){const [cx,cz]=[[0,-4.4],[1.2,0],[-1.2,3],[.9,-2],[-1.3,-.6],[.6,4]][i];
  const p=t.ember?person({skin:'#3a2a24',shirt:pick(['#7a2a14','#5a1c10']),hat:'#1a0e0c',legs:'#1c1210',style:pick(['tricorn','bandana']),beard:false,band:'#ff7a28'}):t.ghost||t.skel?person({skin:'#e8e2d0',shirt:t.skel?pick(['#26343a','#1c2a30','#2f3d38']):'#1f4a40',hat:t.skel?'#0a1418':'#0e2a24',legs:'#13332c',band:'#4fe3b0'}):person({shirt:pick(['#6a2f36','#6b4a2c','#44465a']),hat:pick(['#7d241e','#141414']),style:pick(['tricorn','bandana']),beard:Math.random()<.5,skin:pick(['#c78f68','#8d5a3a','#e0a880'])});
  p.g.position.set(cx,deckY(cz)+(cz<-3.9?1.35:0),cz);p.g.rotation.y=cx>0?1.57:-1.57;p.g.scale.setScalar(1/t.scale);g.add(p.g);
  const sword=mesh(cutlassGeo,charMat);sword.visible=false;p.handR.add(sword);
  crew.push({p,sword,dead:0,hp:t.ghost||t.skel?130:100,x:cx,z:cz,cool:1});}
 if(t.ghost||t.skel){glow(g,0,3,0,'#3dffb4',22,.22);glow(g,0,9,2,'#3dffb4',9,.25);}
 if(t.ember){glow(g,0,3,0,'#ff7a28',20,.2);glow(g,0,9,2,'#ff6a1c',9,.22);}
 g.position.set(x,0,z);scene.add(g);
 const e={type,t,name:t.name,g,x,z,heading,speed:t.speed*.6,hp:t.hp,max:t.hp,sink:0,cool:rand(3,6),crew,holes:[],sails:[s1,s2],slowT:0,burnT:0,burnTick:0};
 enemies.push(e);return e;
}
const cutlassGeo=merge([[box(.035,.085,.95),'#dfe4ea',M(0,.02,.58,-.04,0,0)],[box(.035,.06,.18),'#dfe4ea',M(0,.07,1.08,-.45,0,0)],[new THREE.TorusGeometry(.11,.022,8,16,Math.PI*1.2),'#d9a648',M(0,-.02,.08,0,Math.PI/2,-.3)],[cyl(.038,.038,.24,10),'#3a2416',M(0,0,0,Math.PI/2)],[ball(.05,10),'#d9a648',M(0,0,-.13)]]);
function removeEnemy(e){
 scene.remove(e.g);enemies.splice(enemies.indexOf(e),1);
 for(let i=glows.length-1;i>=0;i--){let p=glows[i].s;while(p&&p!==e.g)p=p.parent;if(p)glows.splice(i,1);}
}
const alive=e=>e.sink===0&&!e.captured;
const crewLeft=e=>e.crew.filter(c=>!c.dead).length;

function floatShip(o,x,z,h,len,wid,extraRoll,dy,time){
 const f=[Math.sin(h),Math.cos(h)],l=[Math.cos(h),-Math.sin(h)];
 const b=seaHeight(x+f[0]*len,z+f[1]*len,time),s=seaHeight(x-f[0]*len,z-f[1]*len,time);
 const p=seaHeight(x+l[0]*wid,z+l[1]*wid,time),q=seaHeight(x-l[0]*wid,z-l[1]*wid,time);
 o.position.set(x,(b+s+p+q)/4+dy,z);
 o.rotation.set((s-b)/(2*len)*.8,h,(p-q)/(2*wid)*.6+extraRoll);
}

/* ---------- cannonballs ---------- */
const SPEED=46,ELEV=.12,G=9.8;
const balls=[],ballGeo=ball(.3,16),ballMat=new THREE.MeshLambertMaterial({color:'#17181a'}),ghostBall=new THREE.MeshBasicMaterial({color:'#6fffc0'}),fireBall=new THREE.MeshBasicMaterial({color:'#ff9a30'});
const chainGeo=merge([[ball(.22,14),'#24262a',M(.55,0,0)],[ball(.22,14),'#24262a',M(-.55,0,0)],[cyl(.045,.045,1.1,8),'#5a5f66',M(0,0,0,0,0,Math.PI/2)]]);
function addBall(pos,vel,owner,dmg,ghost,kind='round'){
 const o=kind==='chain'?mesh(chainGeo,mat,false):mesh(ballGeo,ghost?ghostBall:kind==='fire'?fireBall:ballMat,false);o.position.copy(pos);scene.add(o);
 const bb={o,v:vel.clone(),life:7,owner,dmg,ghost,kind,trail:0};balls.push(bb);return bb;
}
/* elevation that carries a ball across distance d to height dy */
function solveElev(d,dy,v){let e=0;for(let i=0;i<4;i++)e=Math.atan((dy+G*d*d/(2*v*v*Math.cos(e)**2))/d);return e;}
