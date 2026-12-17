'use strict';
/* The Hunter's Board: unlocked by ending the story. Hunt contracts send much harder fleets at you for much bigger rewards.
   Nothing here touches your wave progress. */
var HUNT={on:false,i:0,off:0,reward:null,board:null};
(function(){
 const CONTRACTS=[
  {name:'Ember Raiders',blurb:'Three smouldering ships out of the Ashen Deep, hit harder than any you have met.',fleet:['ecorsair','egunship','eraider'],off:16,coins:900,gems:12},
  {name:'The Drowned Flotilla',blurb:'Skeleton dreadnoughts with a man-of-war behind them.',fleet:['bdread','bdread','bmanowar'],off:24,coins:1900,gems:26},
  {name:'The Hollow Convoy',blurb:'Three dreadnoughts of the Black Tide and the Reaper’s Bride at their head.',fleet:['bdread','bdread','bdread','reaper'],off:32,coins:3800,gems:55},
  {name:'Wrath of the Deep',blurb:'The worst the three seas can field, all at once. Almost nobody comes back.',fleet:['edread','edread','bdread','bdread','reaper'],off:40,coins:7000,gems:100}];
 const el=id=>document.getElementById(id);
 /* the board itself, standing on the dock beside the bell */
 SPOTS.hunt={x:DOCK.x0+13.5,z:DOCK.z-1.5};
 {
  const g=new THREE.Group(),b=SPOTS.hunt,p=[];
  p.push([cyl(.1,.13,3.2,10),'#33291f',M(b.x-.9,DOCK.y+1.6,b.z)],[cyl(.1,.13,3.2,10),'#33291f',M(b.x+.9,DOCK.y+1.6,b.z)],[box(2.3,1.7,.14),'#3a1512',M(b.x,DOCK.y+2.2,b.z)],[box(2.5,.14,.22),'#33291f',M(b.x,DOCK.y+3.15,b.z)]);
  for(let i=0;i<4;i++)p.push([box(.5,.62,.03),i%2?'#d8cfb0':'#c9bd98',M(b.x-.85+i*.57,DOCK.y+2.3+(i%2)*.1,b.z-.09,0,0,(i-1.5)*.05)]);
  p.push([ball(.2,10),'#e8e2d0',M(b.x,DOCK.y+2.9,b.z-.1)],[box(.24,.08,.04),'#e8e2d0',M(b.x,DOCK.y+2.68,b.z-.1)]);
  g.add(mesh(merge(p),mat2));
  const lamp1=lamp(g,b.x-.9,DOCK.y+3.35,b.z-.2,.15);
  scene.add(g);HUNT.board=g;colliders.push({x:b.x-.9,z:b.z,r:.25},{x:b.x+.9,z:b.z,r:.25});
 }
 window.huntRefresh=function(){HUNT.board.visible=!!WARD.claimed.ending;};
 huntRefresh();
 window.openHunt=function(){
  if(inFight())return toast('Finish the fight first');
  renderHunt();setMode('hunt');sfx.wood();
 };
 function renderHunt(){
  const L=el('huntList');L.textContent='';
  CONTRACTS.forEach((c,i)=>{
   const done=(WARD.claimed['hunt'+i]||0);
   const b=document.createElement('button');b.className='item';
   const t=document.createElement('span'),n=document.createElement('b'),d=document.createElement('small'),e=document.createElement('em');
   n.textContent=c.name+(done?' ×'+done:'');d.textContent=c.blurb+' '+c.fleet.length+(c.fleet.length===1?' ship':' ships')+'.';e.textContent=c.coins+' coins, '+c.gems+' gems';
   t.append(n,d);b.append(t,e);b.onclick=()=>startHunt(i);L.append(b);
  });
 }
 function startHunt(i){
  const c=CONTRACTS[i];
  if(inFight())return;
  setMode('play');
  Object.assign(HUNT,{on:true,i,off:c.off});
  planks=PLANKS;
  const k_=hardness(state.wave+1),base=rand(-1.2,1.2)+state.heading;
  c.fleet.forEach((type,j)=>{
   let x=0,z=0;
   for(let k=0;k<70;k++){const a=base+(j-(c.fleet.length-1)/2)*.5+rand(-.3,.3)+(k>20?k*.4:0),d=rand(110,145);x=state.x+Math.sin(a)*d;z=state.z+Math.cos(a)*d;
    if(shoreGap(x,z).gap>26&&Math.hypot(x,z)<400)break;}
   const e=spawnEnemy(type,x,z,Math.atan2(state.x-x,state.z-z));
   e.hp=e.max=Math.round(e.max*k_.hp);e.reward=Math.round((e.reward||60)*1.5);
  });
  waveActive=true;sfx.bell();sfx.horn();
  banner('Hunt: '+c.name,c.fleet.length+' ships on the horizon. Sink them all');
 }
 window.huntDone=function(){
  const c=CONTRACTS[HUNT.i];
  waveActive=false;HUNT.on=false;planks=PLANKS;
  WARD.claimed['hunt'+HUNT.i]=(WARD.claimed['hunt'+HUNT.i]||0)+1;
  state.coins+=c.coins;state.hull=Math.min(maxHull(),state.hull+Math.round(maxHull()*.25));addGems(c.gems);sfx.chest();
  banner('Hunt complete','+'+c.coins+' coins, +'+c.gems+' gems');
  save();
 };
 const sh=el('huntLeave');if(sh)sh.onclick=()=>setMode('play');
})();
