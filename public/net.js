'use strict';
/*
 * Party play (client side). Friends in the same party code share one sea and see each other's ships, wardrobe looks
 * and broadsides. Each captain still fights their own waves for now.
 *
 * Next step for shared fights: make one captain the host, let the host's game run the enemies, send a compact
 * snapshot of them every 100 ms ({type,x,z,heading,hp}) and have the others show them as puppets. The server
 * relay in /server already forwards arbitrary small messages, so only the game side needs to change.
 */
/* Put your deployed party server here once (for example 'wss://marrowtide-party.onrender.com') and players never have to type an address. */
const GT_SERVER='';
const NET={mode:'crew',host:0,ws:null,id:null,room:null,peers:new Map(),sendT:0,status:'Not in a party',url:'',name:'',ping:0,tag:null};
try{NET.url=localStorage.getItem('gt-server')||GT_SERVER;NET.name=localStorage.getItem('gt-name')||'';}catch(e){}
/* when the game is served by the party server itself, parties just work: use this same address */
NET.sameHost=false;
if(/^https?:$/.test(location.protocol)&&typeof fetch==='function')
 fetch('party.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(!j||!j.party)return;NET.sameHost=true;
  NET.url=(location.protocol==='https:'?'wss://':'ws://')+location.host;
  const f=document.getElementById('partyUrl');if(f)f.value=NET.url;}).catch(()=>{});
const inParty=()=>!!(NET.ws&&NET.ws.readyState===1&&NET.id);

function myLook(){
 const S=SETS[WARD.eq.set]||null,ph=!!S,sk=S||wItem('sail',WARD.eq.sail);
 return {c:S?S.cols:(wItem('hull',WARD.eq.hull).cols||null),cl:sk.cloth,fl:sk.flag,ph,em:S?S.em:null};
}
function netSend(o){if(NET.ws&&NET.ws.readyState===1)NET.ws.send(JSON.stringify(o));}
function netStatus(s){NET.status=s;const e=$('partyStatus');if(e&&mode==='party')e.textContent=s==='Not in a party'?'':s;}

function netJoin(url,name,room,create){
 netLeave();
 NET.url=url.trim();NET.name=(name||'Captain').trim().slice(0,16);try{localStorage.setItem('gt-server',NET.url);localStorage.setItem('gt-name',NET.name);}catch(e){}
 if(!/^wss?:\/\//i.test(NET.url))return netStatus('Enter a server address that starts with ws:// or wss://');
 let ws;try{ws=new WebSocket(NET.url);}catch(e){return netStatus('That address does not look right.');}
 NET.ws=ws;netStatus('Connecting...');
 ws.onopen=()=>{netSend({t:'join',room,create:!!create,name:NET.name,look:myLook()});};
 ws.onmessage=ev=>{let m;try{m=JSON.parse(ev.data);}catch(e){return;}netHandle(m);};
 ws.onerror=()=>netStatus('Could not reach the server.');
 ws.onclose=()=>{if(LOBBY.on){clearLobbyWorld();const sv=loadSave();newGame(!!sv);$('continue').hidden=!sv;setMode('title');}
  if(PARTY.on){partyEnd();if(mode==='play'||mode==='over'||mode==='win')setMode('title');}const was=NET.id;NET.id=null;clearPeers();NET.ws=null;netStatus(was?'Disconnected from the party':NET.status.startsWith('Could')||NET.status.startsWith('Enter')?NET.status:'Not in a party');toast&&was&&toast('Left the party');};
}
function netLeave(){if(NET.ws){NET.ws.onclose=null;try{NET.ws.close();}catch(e){}}NET.ws=null;NET.id=null;NET.room=null;clearPeers();}
function clearPeers(){for(const p of NET.peers.values())removePeer(p);NET.peers.clear();}

function netHandle(m){
 if(typeof partyNet==='function'&&partyNet(m))return;
 if(m.t==='welcome'){NET.id=m.id;NET.room=m.room;NET.mode=m.mode||'crew';NET.host=m.host;for(const p of m.peers)if(p.id!==m.id)addPeer(p);netStatus('In party '+m.room+' ('+(NET.peers.size+1)+' of '+m.max+')');LOBBY.code=m.room;enterLobby(true);}
 else if(m.t==='joined'){addPeer(m);toast(m.name+' joined the party');netStatus('In party '+NET.room+' ('+(NET.peers.size+1)+')');renderLobby();}
 else if(m.t==='left'){const p=NET.peers.get(m.id);if(p){toast(p.name+' left the party');removePeer(p);NET.peers.delete(m.id);}netStatus('In party '+NET.room+' ('+(NET.peers.size+1)+')');renderLobby();}
 else if(m.t==='s'){const p=NET.peers.get(m.id);if(p&&isFinite(m.x)&&isFinite(m.z)&&isFinite(m.h)){
  const wasDead=p.dead;p.tx=m.x;p.tz=m.z;p.th=m.h;p.sp=isFinite(m.sp)?clamp(m.sp,-5,40):0;p.dead=!!m.d;p.inv=!!m.v;
  if(p.dead&&!wasDead){p.sinkT=0;if(p.seen)peerSinkFx(p);}
  const tr=m.tier|0;if(p.tier!==tr&&TIERS[tr]){p.tier=tr;rebuildPeer(p);}
  /* first sight, a respawn or a big jump: put the ship there instead of sliding it across the sea */
  if(!p.seen||(wasDead&&!p.dead)||Math.hypot(m.x-p.x,m.z-p.z)>40){p.seen=1;p.x=m.x;p.z=m.z;p.h=m.h;}}}
 else if(m.t==='look'){const p=NET.peers.get(m.id);if(p){p.look=m.look;rebuildPeer(p);}}
 else if(m.t==='fire'){const p=NET.peers.get(m.id);if(p&&p.seen&&!PARTY.coop){if(!partyPeerBalls(p,m)&&m.side!=='g')peerFire(p,m.side,m.n);}}
 else if(m.t==='error'){
  if(m.code==='taken'&&LOBBY.create&&LOBBY.retry++<4){const c=newCode();netLeave();LOBBY.code=c;netJoin(NET.url,NET.name,c,true);return;}
  netLeave();netStatus(m.msg);$('partyStatus').textContent=m.msg;if(mode!=='party')openParty();}
}

/* ---------- other captains' ships ---------- */
function nameTag(text){
 const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
 x.font='700 28px Cinzel,Georgia,serif';x.textAlign='center';x.fillStyle='rgba(8,22,32,.7)';
 const w=Math.min(250,x.measureText(text).width+28);x.fillRect(128-w/2,10,w,44);x.fillStyle='#f4ead2';x.fillText(text,128,43);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));s.scale.set(6.4,1.6,1);s.position.set(0,12.8,0);return s;
}
function addPeer(m){
 const p={id:m.id,name:m.name||'Captain',look:m.look,tier:0,x:0,z:0,h:0,tx:0,tz:0,th:0,sp:0,seen:0,g:new THREE.Group()};
 p.g.rotation.order='YXZ';p.g.visible=false;scene.add(p.g);NET.peers.set(m.id,p);rebuildPeer(p);
}
function rebuildPeer(p){
 while(p.g.children.length){const c=p.g.children[0];p.g.remove(c);if(c.geometry)c.geometry.dispose();}
 const prev=hullSkin;hullSkin=p.look&&p.look.c?p.look.c:null;const geo=playerHullGeo(p.tier||0);hullSkin=prev;
 const hm=hullMat.clone();hm.emissive.set(p.look&&p.look.ph?(p.look.em||'#1a4650'):'#000000');
 p.g.add(new THREE.Mesh(geo,hm));
 const cloth=new THREE.MeshLambertMaterial({color:p.look?p.look.cl:'#efe1b8',side:THREE.DoubleSide,transparent:!!(p.look&&p.look.ph),opacity:p.look&&p.look.ph?.82:1});
 const sl=[[0,6.6,.8,5.4,5.8]];if(TIERS[p.tier||0].lay>=1)sl.push([0,6.2,3.9,4.4,4.4]);if(TIERS[p.tier||0].lay>=2)sl.push([0,5.6,-2.3,3.6,3.8]);
 for(const [x,y,z,w,h] of sl){const s=squareSail(w,h,cloth);s.position.set(x,y,z+.3);p.g.add(s);}
 const f=flag(p.look?p.look.fl:'#1c1c20',2.4,.9);f.position.set(0,11.6,.8);p.g.add(f);
 p.g.add(nameTag(p.name));p.g.scale.setScalar(TIERS[p.tier||0].scale);
}
function peerSinkFx(p){for(let i=0;i<4;i++)_origExplode(new V(p.x+rand(-4,4),3,p.z+rand(-6,6)),1.3);debris(new V(p.x,3,p.z),40,'#4a3020');sfx.hit(clamp(40/Math.max(Math.hypot(p.x-state.x,p.z-state.z),1),.1,.9));}
function removePeer(p){scene.remove(p.g);p.g.traverse(o=>{if(o.geometry)o.geometry.dispose();});}
function peerFire(p,side,n){
 const s=side==='q'?1:-1,f=[Math.sin(p.h),Math.cos(p.h)],l=[Math.cos(p.h),-Math.sin(p.h)],sc=TIERS[p.tier||0].scale,d=Math.hypot(p.x-state.x,p.z-state.z);
 p.g.updateMatrixWorld();
 for(let i=0;i<Math.max(1,n);i++){
  const z=GUN_Z[i]!==undefined?GUN_Z[i]:0,pos=p.g.localToWorld(new V(s*(halfW(z)+.6),1.5,z)),dir=new V(l[0]*s,.12,l[1]*s).normalize();
  muzzleFlash(pos,dir,1);addBall(pos,dir.clone().multiplyScalar(SPEED).add(new V(f[0]*p.sp*.35,0,f[1]*p.sp*.35)),'peer',0,false);
 }
 sfx.cannon(clamp(40/Math.max(d,1),.08,.8));
}
function updateNet(dt){
 if(!inParty())return;
 NET.sendT-=dt;
 if(typeof updateParty==='function')updateParty(dt);
 if(LOBBY.on){for(const p of NET.peers.values())p.g.visible=false;return;}
 if(NET.sendT<=0&&(mode==='play'||mpSim())&&!(PARTY.coop)){NET.sendT=PARTY.pvp?.07:.1;netSend({t:'s',d:(typeof PVP!=='undefined'&&PVP.dead>0)?1:0,v:(PARTY.pvp&&PVP.inv>0)?1:0,x:+state.x.toFixed(2),z:+state.z.toFixed(2),h:+state.heading.toFixed(3),sp:+state.speed.toFixed(2),tier:state.tier});}
 for(const p of NET.peers.values()){
  if(!p.seen)continue;
  /* a sunk captain's ship goes down where it was; a freshly spawned one blinks while it cannot be hurt */
  if(p.dead){p.sinkT=(p.sinkT||0)+dt;p.g.visible=!PARTY.coop&&p.sinkT<4.5;
   if(p.g.visible){floatShip(p.g,p.x,p.z,p.h,6,2.4,Math.min(p.sinkT*.14,.7),-p.sinkT*p.sinkT*.3,time);p.g.rotation.x-=Math.min(p.sinkT*.07,.4);if(Math.random()<dt*12)splash(p.x+rand(-5,5),.3,p.z+rand(-5,5),.5);}
   continue;}
  p.g.visible=!PARTY.coop&&!(p.inv&&Math.floor(time*8)%2);
  /* the target keeps sailing between updates (dead reckoning), and the drawn ship eases onto it: smooth, and close to where the captain really is */
  p.tx+=Math.sin(p.th)*p.sp*dt;p.tz+=Math.cos(p.th)*p.sp*dt;
  const k=Math.min(1,dt*8);p.x+=(p.tx-p.x)*k;p.z+=(p.tz-p.z)*k;p.h+=angDiff(p.th,p.h)*k;
  floatShip(p.g,p.x,p.z,p.h,6,2.4,0,0,time);
 }
}
/* a ship friend moving through the same water: stay out of each other's way a little */
function netSolid(){if(PARTY.coop||LOBBY.on)return;for(const p of NET.peers.values()){if(!p.seen||p.dead)continue;const dx=state.x-p.x,dz=state.z-p.z,d=Math.hypot(dx,dz),r=12;if(d<r&&d>.01){state.x+=dx/d*(r-d)*.1;state.z+=dz/d*(r-d)*.1;}}}

/* the party screens (create or join, the lobby island, the vote) live in lobby.js */
