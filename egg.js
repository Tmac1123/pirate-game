'use strict';
/* A secret: a locked hut on Gull Cay, and the key hanging on an old palm at Port Haven.
   Inside waits a chest and a hat for your duck. */
const EGG={hut:null,leaf:null,doorWall:null,keyMesh:null,palm:null,chest:null,openT:0,doorPt:null};
{
 const is=ISLANDS[PH.g],S=HUT_SITE,gy=S.y+.04,out=Math.atan2(S.z-is.z,S.x-is.x);
 const side=Math.abs(Math.cos(out))>Math.abs(Math.sin(out))?(Math.cos(out)>0?'e':'w'):(Math.sin(out)>0?'n':'s');
 const H=building({id:'hut',name:'The Hut',x:S.x,z:S.z,w:5.4,d:4.6,h:3.1,gy,wall:'#9a7a55',roof:'#5a3d2a',door:side,doorW:1.5,doorH:2.35,blind:''});
 EGG.hut=H;
 /* foundation, so the walls sit on solid ground whatever the slope does outside the pad */
 scene.add(new THREE.Mesh(box(H.w+.8,2.4,H.d+.8),new THREE.MeshLambertMaterial({color:'#7d7466'})).translateX(H.x).translateY(gy-1.3).translateZ(H.z));
 /* the door leaf, hinged on one side, and the wall that fills the doorway until it is unlocked */
 const ax=side==='n'||side==='s'?'x':'z',sgn=side==='n'||side==='e'?1:-1;
 const at=(ax==='x'?H.z:H.x)+sgn*(ax==='x'?H.d:H.w)/2;
 const dw=1.5,dh=2.35,hinge=new THREE.Group(),leaf=mesh(merge([[box(dw,dh,.1),'#6b4a2c',M(dw/2,dh/2,0)],[box(dw,.1,.12),'#2d2a27',M(dw/2,dh*.28,0)],[box(dw,.1,.12),'#2d2a27',M(dw/2,dh*.72,0)],[ball(.07,8),'#c9a24a',M(dw-.18,dh*.5,sgn*.1)]]),wood);
 hinge.add(leaf);
 if(ax==='x'){hinge.position.set(H.x-dw/2,gy,at);hinge.rotation.y=sgn>0?0:Math.PI;if(sgn<0)hinge.position.x=H.x+dw/2;}
 else{hinge.position.set(at,gy,H.z-dw/2);hinge.rotation.y=-Math.PI/2*sgn;if(sgn<0)hinge.position.z=H.z+dw/2;}
 scene.add(hinge);EGG.leaf=hinge;EGG.side=side;EGG.sgn=sgn;EGG.ax=ax;
 EGG.doorWall=ax==='x'?{x0:H.x-dw/2,x1:H.x+dw/2,z0:at-.1,z1:at+.1,top:gy+dh}:{x0:at-.1,x1:at+.1,z0:H.z-dw/2,z1:H.z+dw/2,top:gy+dh};
 walls.push(EGG.doorWall);
 EGG.doorPt={x:ax==='x'?H.x:at+sgn*1.1,z:ax==='x'?at+sgn*1.1:H.z};
 /* inside: a cot, a barrel, a lantern, a map pinned to the wall */
 const p=[],lx=H.x-sgn*(ax==='z'?1.1:0)*0,iz=H.z;
 const back=ax==='x'?{x:H.x,z:H.z-sgn*(H.d/2-.8)}:{x:H.x-sgn*(H.w/2-.8),z:H.z};
 p.push([box(1.7,.35,.8),'#6b4a2c',M(back.x+(ax==='x'?-1.3:0),gy+.35,back.z+(ax==='x'?0:-1.0),0,ax==='x'?0:Math.PI/2,0)],...barrelParts(H.x+(ax==='x'?1.6:0),gy,H.z+(ax==='x'?0:1.5),.36,.85));
 scene.add(mesh(merge(p),wood));
 lamp(scene,H.x,gy+2.4,H.z,.3);
}
/* a chest of its own, always back on the floor and shut once opened */
function placeHutChest(){
 const H=EGG.hut,gy=HUT_SITE.y+.04,o=chestModel(true);
 const cx=H.x+(EGG.ax==='x'?.9:-EGG.sgn*(H.w/2-1.0)),cz=H.z+(EGG.ax==='x'?-EGG.sgn*(H.d/2-1.0):.9);
 o.position.set(cx,gy+.05,cz);o.rotation.y=EGG.ax==='x'?(EGG.sgn>0?0:Math.PI):(EGG.sgn>0?-Math.PI/2:Math.PI/2);scene.add(o);
 const c={o,x:cx,z:cz,open:0,value:50,island:2,id:null,egg:true};
 const gl=glow(o,0,1,0,'#ffb030',3,0);gl.material.opacity=.35;glows.find(q=>q.s===gl).base=.3;
 if(state.egg&&state.egg.chest){c.open=1;o.userData.lid.rotation.x=-1.9;}
 EGG.chest=c;chests.push(c);
}
/* the old palm at Port Haven, with a brass key hung from a nail */
function buildKeyPalm(){
 const is=ISLANDS[0];let best=null;
 for(let a=-Math.PI;a<Math.PI;a+=.07)for(let u=.55;u<=.86;u+=.04){
  const R=coast(is,a)*u,x=is.x+Math.cos(a)*R,z=is.z+Math.sin(a)*R,y=landY(is,x,z);
  if(y<2.2||y>8||Math.hypot(x-(VX+16),z-VZ)<30||x<is.x-6)continue;
  if(colliders.some(c=>Math.hypot(c.x-x,c.z-z)<c.r+3.2))continue;
  const sc=-Math.hypot(x-(VX+16),z-VZ);if(!best||sc<best.sc)best={x,z,y,sc};
 }
 const s=best,p=[],h=7.2;let prev=new V(s.x,s.y-.3,s.z),top=prev;
 for(let n=1;n<=5;n++){const t=n/5,q=new V(s.x+.5*t*t,s.y+h*t,s.z+.3*t*t);p.push(rod(prev,q,.36-t*.14,n%2?'#7d5836':'#94704a',.32-t*.14));prev=q;}
 const lv=[];for(let n=0;n<9;n++)lv.push([frond,['#3f9a38','#2f7f36','#57a83c'][n%3],M(prev.x,prev.y,prev.z,0,n*.7,(n%2-.35)*.5)]);
 for(let n=0;n<3;n++)p.push([ball(.27,7),'#5a3b1e',M(prev.x+Math.cos(n*2)*.3,prev.y-.25,prev.z+Math.sin(n*2)*.3)]);
 scene.add(mesh(merge(p),wood));const lm=new THREE.Mesh(merge(lv),leafMat);lm.castShadow=true;scene.add(lm);
 colliders.push({x:s.x,z:s.z,r:.5});
 /* the nail, a loop of twine and the key itself, on the side facing the water */
 const g=new THREE.Group(),ky=s.y+1.55,gold='#d9a648';
 g.add(mesh(merge([[cyl(.015,.015,.14,6),'#2d2a27',M(0,0,.06,Math.PI/2)],[new THREE.TorusGeometry(.07,.012,5,12),'#b89a6a',M(0,-.07,.1)],[new THREE.TorusGeometry(.06,.014,6,14),gold,M(0,-.2,.1)],[cyl(.012,.012,.26,6),gold,M(0,-.38,.1)],[box(.07,.025,.02),gold,M(.04,-.46,.1)],[box(.05,.025,.02),gold,M(.035,-.41,.1)]]),wood));
 g.position.set(s.x+.34,ky+.4,s.z+.02);g.rotation.y=Math.PI/2;g.children[0].rotation.z=.06;
 scene.add(g);glow(g,0,-.3,.1,'#ffd870',1.3,.35);
 EGG.keyMesh=g;EGG.palm={x:s.x,z:s.z,y:s.y};
}
buildKeyPalm();
function eggInteraction(p){
 const e=state.egg||(state.egg={}),P=EGG.palm;
 if(!e.key&&!e.open&&EGG.keyMesh.visible&&Math.hypot(p.x-P.x,p.z-P.z)<2.3&&Math.abs(p.y-P.y)<2.2)return {text:'Take the key',act:()=>{e.key=1;EGG.keyMesh.visible=false;sfx.coin();banner('A brass key','It was hung on the palm trunk. Somewhere, a lock is waiting');save();}};
 if(!e.open&&Math.hypot(p.x-EGG.doorPt.x,p.z-EGG.doorPt.z)<2.1&&Math.abs(p.y-HUT_SITE.y)<2)
  return e.key?{text:'Unlock the door',act:unlockHut}:{text:'Try the door',act:()=>{sfx.wood();banner('Locked','This door is locked. You need a key to enter.');}};
 return null;
}
function unlockHut(){
 const e=state.egg;e.key=0;e.open=1;sfx.chest();toast('The lock gives way');openHutDoor(false);save();
}
function openHutDoor(instant){
 EGG.openT=instant?1:.001;const i=walls.indexOf(EGG.doorWall);if(i>=0)walls.splice(i,1);
}
function updateEgg(dt){
 const e=state.egg||{};
 if(EGG.keyMesh){EGG.keyMesh.visible=!e.key&&!e.open;if(EGG.keyMesh.visible)EGG.keyMesh.rotation.z=Math.sin(time*1.8)*.05;}
 if(e.open&&EGG.openT===0)openHutDoor(true);
 if(!e.open&&EGG.openT>0){EGG.openT=0;if(!walls.includes(EGG.doorWall))walls.push(EGG.doorWall);}
 if(EGG.openT>0&&EGG.openT<1)EGG.openT=Math.min(1,EGG.openT+dt*1.4);
 const open=e.open?EGG.openT:0,base=EGG.ax==='x'?(EGG.sgn>0?0:Math.PI):(-Math.PI/2*EGG.sgn);
 EGG.leaf.rotation.y=base+open*1.75*(EGG.ax==='x'?(EGG.sgn>0?-1:1):(EGG.sgn>0?1:-1));
}
function eggChestOpened(){
 const e=state.egg;e.chest=1;
 const first=!WARD.owned.hunter;WARD.owned.hunter=1;saveWard();save();
 banner(first?'A hat for your duck':'The hut chest is empty now',first?(WARD.duck?'Treasure hunter’s hat added to the duck wardrobe':'It is a duck’s size. Win a duck first, then check the wardrobe'):'');
}
