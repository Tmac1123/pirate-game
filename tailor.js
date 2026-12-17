'use strict';
/* The Tailor: a shop in Port Haven with a lit stage. Your captain stands on a turntable beside a model of your ship, and both change as you try things on. */
const tailor=building({id:'tailor',name:'The Tailor',sign:'THE TAILOR',x:VX+27.5,z:VZ+13,w:9,d:8,h:4.4,wall:'#c8b79d',roof:'#47587a',door:'w',doorW:2.4,blind:'e'});
const STAGE={x:tailor.x+2.3,z:tailor.z,man:{x:tailor.x+2.3,z:tailor.z+1.5},ship:{x:tailor.x+2.3,z:tailor.z-1.6},spin:.6};
let tailorMan=null,tailorShip=null,wTailor=false,freeStage=null;
/* the same stage, floating out at sea, for the Wardrobe button on the title, pause and lobby screens */
const FREE={x:-320,y:34,z:-320};
function stageO(){return STAGE.free?{x:FREE.x,y:FREE.y,z:FREE.z}:{x:STAGE.x,y:GY,z:STAGE.z};}
function buildFreeStage(){
 if(freeStage)return;const p=[],X=FREE.x,Y=FREE.y,Z=FREE.z;
 p.push([cyl(3.4,3.7,.5,40),'#2f2117',M(X,Y-.25,Z)],[cyl(3.42,3.42,.04,40),'#4a3626',M(X,Y+.0,Z)]);
 p.push([cyl(1.05,1.15,.28,28),'#3b2a1d',M(X,Y+.14,Z+1.5)],[cyl(1.1,1.1,.05,28),'#b98a3a',M(X,Y+.3,Z+1.5)]);
 p.push([cyl(1.5,1.6,.16,28),'#3b2a1d',M(X,Y+.8,Z-1.6)],[cyl(.2,.3,.74,12),'#4f341f',M(X,Y+.4,Z-1.6)],[cyl(1.52,1.52,.04,28),'#b98a3a',M(X,Y+.9,Z-1.6)]);
 freeStage=mesh(merge(p),mat);freeStage.visible=false;scene.add(freeStage);
}
{
 const p=[],X=STAGE.x,Z=STAGE.z;
 /* a low platform with a brass rim, a table for the ship, bolts of cloth against the back wall, a mirror frame */
 p.push([cyl(1.05,1.15,.28,28),'#3b2a1d',M(STAGE.man.x,GY+.14,STAGE.man.z)],[cyl(1.1,1.1,.05,28),'#b98a3a',M(STAGE.man.x,GY+.3,STAGE.man.z)]);
 p.push([cyl(1.5,1.6,.16,28),'#3b2a1d',M(STAGE.ship.x,GY+.8,STAGE.ship.z)],[cyl(.2,.3,.74,12),'#4f341f',M(STAGE.ship.x,GY+.4,STAGE.ship.z)],[cyl(1.52,1.52,.04,28),'#b98a3a',M(STAGE.ship.x,GY+.9,STAGE.ship.z)]);
 const cols=['#8f3a2e','#27415f','#3f6f66','#d8c49a','#5a3d6b','#b88a3a'];
 for(let i=0;i<6;i++)p.push([cyl(.22,.22,1.5,12),cols[i],M(tailor.x+tailor.w/2-.55,GY+.6+(i%2)*.52,tailor.z-2.6+i*.7+0,0,0,Math.PI/2)]);
 for(let i=0;i<6;i++)p.push([cyl(.19,.19,1.3,12),cols[(i+2)%6],M(tailor.x-tailor.w/2+.7,GY+.5,tailor.z-2.8+i*1.1,0,0,Math.PI/2)]);
 p.push([box(.1,2.4,1.7),'#4a2c17',M(tailor.x+tailor.w/2-.2,GY+1.6,tailor.z+.05)],[box(.05,2.1,1.4),'#9fb7bd',M(tailor.x+tailor.w/2-.28,GY+1.6,tailor.z+.05)]);
 /* a cutting table by the door */
 p.push([box(2.4,.12,1.1),'#7a4a24',M(tailor.x-2.4,GY+1.0,tailor.z+2.6)],[box(.12,1,.12),'#4f341f',M(tailor.x-3.5,GY+.5,tailor.z+2.2)],[box(.12,1,.12),'#4f341f',M(tailor.x-1.3,GY+.5,tailor.z+2.2)],[box(.12,1,.12),'#4f341f',M(tailor.x-3.5,GY+.5,tailor.z+3.0)],[box(.12,1,.12),'#4f341f',M(tailor.x-1.3,GY+.5,tailor.z+3.0)]);
 p.push([box(1.6,.04,.8),'#d8c49a',M(tailor.x-2.4,GY+1.08,tailor.z+2.6)],[box(.5,.03,.1),'#9aa0a8',M(tailor.x-2.0,GY+1.1,tailor.z+2.7,0,.4,0)]);
 blockBox(tailor.x-2.4,tailor.z+2.6,2.4,1.1);blockBox(STAGE.man.x,STAGE.man.z,1.9,1.9,GY+.3);blockBox(STAGE.ship.x,STAGE.ship.z,2.9,2.9,GY+.9);
 scene.add(mesh(merge(p),mat));
 for(const [x,z] of [[tailor.x-.4,tailor.z-2.8],[tailor.x-.4,tailor.z+2.8],[X+.2,Z+3],[X+.2,Z-3]])lamp(scene,x,GY+3.3,z,.6);
 lamp(scene,STAGE.man.x-.2,GY+3.1,STAGE.man.z,.7);lamp(scene,STAGE.ship.x-.2,GY+3.1,STAGE.ship.z,.7);
}
function refreshTailor(){
 for(const o of [tailorMan,tailorShip])if(o){scene.remove(o);}
 const O=stageO();if(STAGE.free){buildFreeStage();freeStage.visible=true;}
 tailorMan=me.g.clone(true);tailorMan.visible=true;tailorMan.position.set(O.x,O.y+.32,O.z+1.5);tailorMan.scale.setScalar(1);tailorMan.rotation.set(0,STAGE.spin,0);scene.add(tailorMan);
 const par=player.parent;
 tailorShip=player.clone(true);tailorShip.rotation.set(0,0,0);tailorShip.scale.setScalar(.1*shipScale);tailorShip.position.set(O.x,O.y+.98,O.z-1.6);
 /* the model carries no people, no duck, no wake: just the ship as you have dressed her */
 const drop=[];tailorShip.traverse(o=>{if(o.isSprite)drop.push(o);});drop.forEach(o=>o.parent&&o.parent.remove(o));
 scene.add(tailorShip);
}
function openTailor(){STAGE.free=false;wTailor=true;wBack='play';refreshTailor();renderWardrobe();setMode('wardrobe');sfx.wood();}
function leaveTailor(){wTailor=false;if(freeStage)freeStage.visible=false;for(const o of [tailorMan,tailorShip])if(o)scene.remove(o);tailorMan=tailorShip=null;$('wardrobe').classList.remove('tailor');}
function tailorCamera(dt){
 STAGE.spin+=dt*.55;
 if(tailorMan)tailorMan.rotation.y=STAGE.spin;
 if(tailorShip)tailorShip.rotation.y=-STAGE.spin*.7+.6;
 me.g.visible=false;
 const O=stageO();camera.position.set(O.x-6.2,O.y+1.95,O.z+.1);camera.lookAt(O.x,O.y+1.0,O.z-.05);
 if(innerWidth>800)camera.setViewOffset(innerWidth,innerHeight,innerWidth*.2,0,innerWidth,innerHeight);
}
