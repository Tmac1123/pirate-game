'use strict';
/* the wardrobe: gems are earned in battle and spent on how your ship, blades, guns and captain look. Nothing here changes how you fight. */
const WARD={gems:0,claimed:{},owned:{oak:1,canvas:1,steel:1,walnut:1,captain:1},eq:{hull:'oak',sail:'canvas',blade:'steel',gun:'walnut',outfit:'captain',set:null,duck:'none',leg:'none'}};
try{const w=JSON.parse(localStorage.getItem('gt-ward'));if(w&&typeof w.gems==='number'){WARD.gems=w.gems;Object.assign(WARD.claimed,w.claimed||{});Object.assign(WARD.owned,w.owned);Object.assign(WARD.eq,w.eq);if(w.duck)WARD.duck=1;if(w.duckName)WARD.duckName=w.duckName;}}catch(e){}
/* a new save keeps every skin and your gems, but the duck has to be won again */
function freshDuck(){WARD.duck=0;WARD.duckName='';WARD.eq.duck='none';saveWard();if(typeof DUCK!=='undefined')DUCK.where=null;}
function saveWard(){try{localStorage.setItem('gt-ward',JSON.stringify(WARD));}catch(e){}}

const WCAT=[
 {id:'hull',name:'Hulls',blurb:'Paint and planking for every ship you sail',items:[
  {id:'oak',name:'Tarred oak',price:0,sw:['#8a5530','#d9a648','#2b1a12'],cols:null},
  {id:'teak',name:'Weathered teak',price:40,sw:['#7d6a52','#4d7f78','#2a2420'],cols:{keel:'#2a2420',wood:'#7d6a52',wood2:'#8d7a60',trim:'#4d8f86',deck:'#b3a384'}},
  {id:'black',name:'Blackwater',price:90,sw:['#232024','#a1312a','#0e0d10'],cols:{keel:'#0e0d10',wood:'#232024',wood2:'#2e2a30',trim:'#a1312a',deck:'#6d513a'}},
  {id:'navy',name:'Navy and gilt',price:130,sw:['#27415f','#d9b45a','#14202e'],cols:{keel:'#14202e',wood:'#27415f',wood2:'#31506f',trim:'#d9b45a',deck:'#b08a5a'}},
  {id:'oxblood',name:'Corsair red',price:130,sw:['#6e2a26','#c8a054','#2a1412'],cols:{keel:'#2a1412',wood:'#6e2a26',wood2:'#823630',trim:'#c8a054',deck:'#a57a52'}},
  {id:'bone',name:'Bone and brass',price:220,sw:['#cdbf9f','#a9792e','#4a3a28'],cols:{keel:'#4a3a28',wood:'#cdbf9f',wood2:'#d9cdb0',trim:'#a9792e',deck:'#c9ad84'}}]},
 {id:'sail',name:'Sails',blurb:'Canvas, dye and the flag at the masthead',items:[
  {id:'canvas',name:'Plain canvas',price:0,sw:['#efe1b8','#1c1c20','#6b4a26'],cloth:'#efe1b8',stitch:'rgba(120,95,55,.45)',emblem:null,flag:'#1c1c20'},
  {id:'madder',name:'Madder red',price:60,sw:['#8f3a2e','#efe1b8','#2a1412'],cloth:'#8f3a2e',stitch:'rgba(40,10,8,.45)',emblem:null,flag:'#efe1b8'},
  {id:'ink',name:'Ink and bone',price:110,sw:['#1b1c22','#d8d0ba','#a1312a'],cloth:'#23242b',stitch:'rgba(0,0,0,.5)',emblem:'#d8d0ba',flag:'#a1312a'},
  {id:'sea',name:'Sea green',price:110,sw:['#3f6f66','#efe1b8','#27415f'],cloth:'#4a7a70',stitch:'rgba(10,40,36,.45)',emblem:null,flag:'#27415f'},
  {id:'gilded',name:'Ivory and gold',price:200,sw:['#ece0c4','#c9a040','#6e2a26'],cloth:'#ece0c4',stitch:'rgba(150,115,50,.5)',emblem:'#c9a040',flag:'#6e2a26'}]},
 {id:'blade',name:'Cutlasses',blurb:'The blade at your hip',items:[
  {id:'steel',name:'Sailor’s steel',price:0,sw:['#dfe4ea','#d9a648','#3a2416'],b:'#dfe4ea',g:'#d9a648',h:'#3a2416'},
  {id:'iron',name:'Blackened iron',price:40,sw:['#3b3e44','#8a6a36','#201812'],b:'#3b3e44',g:'#8a6a36',h:'#201812'},
  {id:'brassguard',name:'Brass guard',price:80,sw:['#e8ecf0','#b98a30','#5a2a1c'],b:'#e8ecf0',g:'#b98a30',h:'#5a2a1c'},
  {id:'ivory',name:'Whalebone hilt',price:120,sw:['#cfd6dc','#ece0c4','#d8cbb0'],b:'#cfd6dc',g:'#ece0c4',h:'#d8cbb0'},
  {id:'verdigris',name:'Sea-green blade',price:160,sw:['#9fc7b8','#5a8a7a','#27302c'],b:'#9fc7b8',g:'#5a8a7a',h:'#27302c'}]},
 {id:'gun',name:'Firearms',blurb:'Flintlock pistol and musket stocks and fittings',items:[
  {id:'walnut',name:'Walnut and iron',price:0,sw:['#5a3218','#2c2f34','#d9a648'],w:'#5a3218',m:'#2c2f34'},
  {id:'ebony',name:'Ebony and silver',price:60,sw:['#1f1a18','#b8bec6','#6e6a64'],w:'#1f1a18',m:'#b8bec6'},
  {id:'maple',name:'Maple and brass',price:90,sw:['#b88a52','#a9792e','#4a3a28'],w:'#b88a52',m:'#a9792e'},
  {id:'oxstock',name:'Oxblood and steel',price:130,sw:['#6e2a26','#8d949c','#2a1412'],w:'#6e2a26',m:'#8d949c'}]},
 {id:'outfit',name:'Outfits',blurb:'Coat, hat and boots',items:[
  {id:'captain',name:'Captain’s coat',price:0,sw:['#8f2630','#1b1b1f','#efe6d2'],o:{shirt:'#efe6d2',hat:'#1b1b1f',coat:'#8f2630',legs:'#2c3444',hair:'#3b2314',style:'tricorn',beard:true}},
  {id:'navy',name:'Navy officer',price:70,sw:['#27415f','#d9b45a','#efe6d2'],o:{shirt:'#efe6d2',hat:'#1f2b3b',coat:'#27415f',legs:'#e6dcc4',band:'#d9b45a',hair:'#4a3a2a',style:'tricorn',beard:false}},
  {id:'buccaneer',name:'Buccaneer',price:70,sw:['#4a5a3a','#8c2a22','#c9b890'],o:{shirt:'#c9b890',hat:'#8c2a22',coat:'#4a5a3a',legs:'#3a2f26',hair:'#2a1a10',style:'bandana',beard:true}},
  {id:'dockhand',name:'Harbour rags',price:40,sw:['#8a7a52','#5a3d22','#6b5a3a'],o:{shirt:'#8a7a52',hat:'#5a3d22',legs:'#3a3228',hair:'#6a5a4a',style:'bandana',beard:true,apron:'#6b4a2a'}},
  {id:'blacksail',name:'Black sail captain',price:150,sw:['#1c1c22','#a1312a','#d8d0ba'],o:{shirt:'#d8d0ba',hat:'#141418',coat:'#1c1c22',legs:'#1c1c22',band:'#a1312a',hair:'#1a1210',style:'tricorn',beard:true}},
  {id:'gentleman',name:'Gentleman corsair',price:190,sw:['#6e2a3a','#c9a040','#ece0c4'],o:{shirt:'#ece0c4',hat:'#2a1a1c',coat:'#6e2a3a',legs:'#241c20',band:'#c9a040',hair:'#5a3a22',style:'tricorn',beard:false}}]},
 {id:'duck',name:'Duck hats',blurb:'Something for your duck to wear',items:[
  {id:'none',name:'Bare head',price:0,sw:['#1f6b47','#d9ad2a','#f2efe6']},
  {id:'bandana',name:'Red bandana',price:25,sw:['#a1312a','#efe6d2','#1f6b47']},
  {id:'flowers',name:'Flower crown',price:35,sw:['#e8c23a','#d96a6a','#5f8f40']},
  {id:'tricorn',name:'Little tricorn',price:50,sw:['#1b1b1f','#d9b45a','#1f6b47']},
  {id:'captain',name:'Captain’s hat',price:90,sw:['#8f2630','#d9b45a','#efe6d2']},
  {id:'crown',name:'Tarnished crown',price:140,sw:['#b8923a','#8a6a2a','#1f6b47']},
  {id:'hunter',name:'Treasure hunter\u2019s hat',price:9999,secret:true,desc:'Found in a locked hut',sw:['#6b4a2c','#d9a648','#b8452c']}]},
 {id:'leg',name:'Peg leg',blurb:'Dug out from under a heap of bones in the Ashen Deep',items:[
  {id:'none',name:'Two good legs',price:0,sw:['#2c3444','#241a13','#c78f68']},
  {id:'pegleg',name:'The smith\u2019s peg leg',price:99999,secret:true,desc:'Turned oak and iron bands. Found by the ruined forge on the Obsidian Spires.',sw:['#8a6238','#4a4a50','#2a1e16']}]},
 {id:'set',name:'Ship sets',blurb:'A whole ship, not just a coat of paint',items:[
  {id:'none',name:'No set',price:0,sw:['#8a5530','#efe1b8','#1c1c20']},
  {id:'storm',name:'The Stormcaller',price:99999,secret:true,desc:'Earned by ending the story. Charcoal timbers, storm-grey sails, a crackle of lightning and blue lanterns.',sw:['#2a3238','#7ad8ff','#0b0f12']},
  {id:'phantom',name:'The Phantom Wake',price:800,sw:['#a9c6cf','#6fd6e6','#15262e'],desc:'Pale grey timbers, spectral sails, cold lanterns and a trail of sea mist. Replaces your hull and sail choices while worn.'}]}
];
const wItem=(cat,id)=>WCAT.find(c=>c.id===cat).items.find(i=>i.id===id);

/* ---------- applying a look ---------- */
const PHANTOM={cols:{keel:'#1d2a30',wood:'#6f8d98',wood2:'#80a0ab',trim:'#7fe6f2',deck:'#9fb4ba'},cloth:'#cfe3ea',stitch:'rgba(60,110,130,.5)',emblem:'#7fe6f2',flag:'#6fd6e6'};
const SETS={phantom:Object.assign({id:'phantom',fx:'#5ad8ff',em:'#1a4650',sailEm:'#2d5a66'},PHANTOM),
 storm:{id:'storm',cols:{keel:'#0b0f12',wood:'#2a3238',wood2:'#343e46',trim:'#7ad8ff',deck:'#59646a'},cloth:'#3b4650',stitch:'rgba(150,220,255,.5)',emblem:'#7ad8ff',flag:'#7ad8ff',fx:'#7ad8ff',em:'#0a2a3a',sailEm:'#16303c'}};
const hullMat=wood.clone();playerHull.material=hullMat;
const furlMat=furl.material.clone();furl.material=furlMat;
const phantomFx=[];
function applyLook(){
 const S=SETS[WARD.eq.set]||null,ph=!!S;
 hullSkin=S?S.cols:(wItem('hull',WARD.eq.hull).cols||null);
 const sk=S||wItem('sail',WARD.eq.sail);
 for(const m of [sailMat,rigMat]){const old=m.map;m.map=sailTexture(sk.cloth,sk.stitch,m===sailMat?sk.emblem:null);if(old)old.dispose();
  m.emissive.set(S?S.sailEm:'#2e281c');m.opacity=S&&S.id==='phantom'?.82:1;m.transparent=(S&&S.id==='phantom')||m===rigMat;m.needsUpdate=true;}
 pennant.material.color.set(sk.flag);furlMat.color.set(sk.cloth).lerp(new THREE.Color('#ffffff'),.35);
 hullMat.emissive.set(S?S.em:'#000000');hullMat.needsUpdate=true;
 if(ph&&!phantomFx.length){
  for(const [x,y,z,s] of [[0,2.9,-5.9,2.6],[1.9,1.6,3.6,1.7],[-1.9,1.6,3.6,1.7],[0,11.2,.8,2.2]])phantomFx.push(glow(player,x,y,z,'#5ad8ff',s,.22));
 }
 phantomFx.forEach(s=>{s.visible=ph;if(S)s.material.color.set(S.fx);});
 setShip();if(typeof inParty==='function'&&inParty())netSend({t:'look',look:myLook()});
 const b=wItem('blade',WARD.eq.blade);held[0].geometry=merge([[box(.035,.085,.95),b.b,M(0,.02,.58,-.04,0,0)],[box(.035,.06,.18),b.b,M(0,.07,1.08,-.45,0,0)],[new THREE.TorusGeometry(.11,.022,8,16,Math.PI*1.2),b.g,M(0,-.02,.08,0,Math.PI/2,-.3)],[cyl(.038,.038,.24,10),b.h,M(0,0,0,Math.PI/2)],[ball(.05,10),b.g,M(0,0,-.13)]]);
 const g=wItem('gun',WARD.eq.gun);
 held[1].geometry=merge([[box(.08,.2,.14),g.w,M(0,-.06,0,.4,0,0)],[cyl(.045,.055,.5,8),g.m,M(0,.06,.26,Math.PI/2)]]);
 held[2].geometry=merge([[box(.1,.16,.6),g.w,M(0,0,-.05)],[cyl(.035,.04,1.2,8),g.m,M(0,.08,.6,Math.PI/2)]]);
 const o=wItem('outfit',WARD.eq.outfit).o,p2=person(Object.assign({joints:true},o,{peg:WARD.eq.leg==='pegleg'&&!!WARD.owned.pegleg}));
 /* the held weapons ride on handR, so only compare the body parts */
 const skip=new Set(held);
 const walk2=(a,b)=>{if(skip.has(a))return;if(a.isMesh&&b.isMesh&&!a.userData.keep){a.geometry=b.geometry;}const ac=a.children.filter(c=>!skip.has(c)),bc=b.children;for(let i=0;i<ac.length&&i<bc.length;i++)walk2(ac[i],bc[i]);};
 walk2(me.g,p2.g);
}
/* a faint sea mist trails the Phantom Wake */
let mistT=0;
let arcT=0;
function updateLook(dt){
 if(WARD.eq.set==='storm'&&mode!=='title'){arcT-=dt;if(arcT<=0){arcT=.12;player.updateMatrixWorld();const p=player.localToWorld(new V(rand(-1.6,1.6),rand(2,11),rand(-4,4)));
  spark(p,new V(rand(-2,2),rand(-1,2),rand(-2,2)),'#aef0ff',rand(.12,.3),.9,.1,0,1);if(Math.random()<.12)emit(player.localToWorld(new V(rand(-1.6,1.6),.5,rand(-5,4))),new V(0,.4,0),'#6a7c8a',rand(1.8,2.6),.7,3,-.2,.25);}return;}
 if(WARD.eq.set!=='phantom'||mode==='title')return;
 mistT-=dt;if(mistT>0)return;mistT=.07;
 player.updateMatrixWorld();
 const p=player.localToWorld(new V(rand(-1.6,1.6),.5,rand(-5,4)));
 emit(p,new V(rand(-.3,.3),rand(.3,.9),rand(-.3,.3)),'#9fe0ee',rand(1.8,2.8),.7,3.4,-.2,.28);
}

/* ---------- gems ---------- */
const gemsFor=n=>4+Math.floor(n/2);
function addGems(n){WARD.gems+=n;saveWard();}

/* ---------- the wardrobe screen ---------- */
let wTab='hull',wBack='title';
function openWardrobe(){wBack=mode;if(typeof STAGE!=='undefined'){STAGE.free=true;wTailor=true;}renderWardrobe();setMode('wardrobe');sfx.wood();}
function renderWardrobe(){
 $('wardrobe').classList.toggle('tailor',typeof wTailor!=='undefined'&&wTailor);
 if(typeof wTailor!=='undefined'&&wTailor&&typeof refreshTailor==='function')refreshTailor();
 const tabs=$('wardTabs'),list=$('wardList');tabs.textContent=list.textContent='';
 $('wardGems').textContent=WARD.gems+' gems';
 for(const c of WCAT){if(c.id==='duck'&&!WARD.duck)continue;if(c.id==='leg'&&!WARD.owned.pegleg)continue;const b=document.createElement('button');b.textContent=c.name;b.className=c.id===wTab?'main':'';b.onclick=()=>{wTab=c.id;renderWardrobe();};tabs.append(b);}
 const cat=WCAT.find(c=>c.id===wTab);$('wardBlurb').textContent=cat.blurb;
 for(const it of cat.items){
  if(it.secret&&!WARD.owned[it.id])continue;
  const owned=!!WARD.owned[it.id]||it.price===0,eq=wTab==='set'?(it.id==='none'?!WARD.eq.set:WARD.eq.set===it.id):WARD.eq[wTab]===it.id;
  const b=document.createElement('button');b.className='item';
  const sw=document.createElement('span');sw.className='sw';for(const c of it.sw){const i=document.createElement('i');i.style.background=c;sw.append(i);}
  const t=document.createElement('span'),n=document.createElement('b'),d=document.createElement('small'),c=document.createElement('em');
  n.textContent=it.name;d.textContent=it.desc||'';t.append(n);if(it.desc)t.append(d);
  c.textContent=eq?'Worn':owned?'Wear':it.price+' gems';
  b.disabled=eq||(!owned&&WARD.gems<it.price);
  b.append(sw,t,c);
  b.onclick=()=>{
   if(!owned&&WARD.gems<it.price)return;
   if(!owned){WARD.gems-=it.price;WARD.owned[it.id]=1;sfx.chest();}else sfx.wood();
   if(wTab==='set')WARD.eq.set=it.id==='none'?null:it.id;else WARD.eq[wTab]=it.id;
   saveWard();applyLook();if(typeof duckHat==='function')duckHat();renderWardrobe();};
  list.append(b);
 }
}
$('wardDone').onclick=()=>{if(typeof wTailor!=='undefined'&&wTailor)leaveTailor();setMode(wBack);};
document.querySelectorAll('[data-ward]').forEach(b=>b.onclick=openWardrobe);
