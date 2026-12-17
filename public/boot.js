'use strict';
/* everything is defined: show the harbour and start the loop */
setShip();applyLook();
$('continue').hidden=!loadSave();
placeSkeletons();
applyQuality();
camera.position.set(START.x,12,START.z-30);
last=performance.now();requestAnimationFrame(frame);
{let act=null;try{act=sessionStorage.getItem('gt-boot');sessionStorage.removeItem('gt-boot');}catch(e){}
 if(act==='continue'&&loadSave()){newGame(true);if(SEA>0)setTimeout(()=>{banner(SEAS[SEA].name,SEAS[SEA].blurb);sfx.horn();},900);}
 else if(act==='new'){freshDuck();newGame(false);startTutorial('new');}
 else if(act==='party'){openParty();}}
