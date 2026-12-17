'use strict';
/* The Ashen Deep's last secret: a heap of bones beside the ruined forge on the Obsidian Spires.
   Search it and you dig out the old smith's peg leg, which you can wear from then on (it lives in the wardrobe). */
var PEG=null;
(function(){
 if(SEA!==1||!window.EMBER_FORGE||!window.EMBER)return;
 const F=EMBER_FORGE,is=ISLANDS[3],r=seeded(941);
 /* an open patch of ground a few strides from the forge: no spires, no lava */
 let spot=null;
 for(let k=0;k<90&&!spot;k++){
  const a=k*2.399,d=5.5+(k%5)*.9,x=F.x+Math.sin(a)*d,z=F.z+Math.cos(a)*d,y=landY(is,x,z);
  if(y<2||Math.abs(y-F.y)>2.2)continue;
  if(colliders.some(c=>Math.hypot(c.x-x,c.z-z)<c.r+1.8))continue;
  if(EMBER.SPOTS.some(s=>s.pool&&Math.hypot(s.x-x,s.z-z)<5))continue;
  spot={x,y,z};
 }
 if(!spot){const x=F.x+1.5,z=F.z+5;spot={x,y:landY(is,x,z),z};}
 const X=spot.x,Y=spot.y,Z=spot.z,B='#d9cfb4',B2='#b8ab8a',DK='#1a1410';

 const pile=new THREE.Group();pile.position.set(X,Y,Z);scene.add(pile);
 const p=[];
 p.push([new THREE.ConeGeometry(1.35,.32,14),'#3a302b',M(0,.1,0)]);                         /* a drift of ash */
 /* the skull, tipped on its side */
 p.push([ball(.23,14),B,M(.35,.38,.15,0,0,.35,1,.92,1.12)],[box(.19,.09,.13),B2,M(.4,.2,.32,0,0,.35)],
  [ball(.055,8),DK,M(.3,.43,.34)],[ball(.055,8),DK,M(.45,.37,.34)],[ball(.03,6),DK,M(.38,.3,.39)]);
 /* ribs arching out of the ash */
 for(let i=0;i<5;i++)p.push([new THREE.TorusGeometry(.34-i*.035,.026,5,12,Math.PI),i%2?B2:B,M(-.45,.08,-.4+i*.15,0,.25,0)]);
 p.push([cyl(.03,.03,.8,6),B2,M(-.45,.12,-.1,Math.PI/2,0,0)]);                                /* the spine */
 /* long bones thrown about */
 for(let i=0;i<9;i++){const ry=r()*6.28,L=.45+r()*.35,d=.3+r()*.8,a=r()*6.28,x=Math.cos(a)*d,z=Math.sin(a)*d,y=.13+r()*.12;
  const dx=Math.cos(ry)*L/2,dz=-Math.sin(ry)*L/2;
  p.push([cyl(.035,.03,L,6),i%3?B:B2,M(x,y,z,0,ry,Math.PI/2)],[ball(.055,6),B,M(x+dx,y,z+dz)],[ball(.05,6),B,M(x-dx,y,z-dz)]);}
 /* what the smith left: a squashed hat, a broken blade, a hammer */
 p.push([tricorn(),'#2a1d18',M(-.75,-1.82,.55,0,.6,0,.9,.9,.9)]);
 p.push([box(.75,.025,.07),'#5a5650',M(.75,.12,-.45,0,.7,0)],[box(.14,.05,.12),'#6b4a26',M(.42,.12,-.18,0,.7,0)]);
 p.push([cyl(.025,.03,.6,6),'#5a3d22',M(-.15,.1,.75,0,1.1,Math.PI/2)],[box(.1,.1,.22),'#3d3d42',M(.1,.1,.62,0,1.1,0)]);
 pile.add(mesh(merge(p)));
 colliders.push({x:X,z:Z,r:.55,h:.4,y:Y});

 /* the peg leg itself, hidden in the heap until you dig it out */
 const peg=new THREE.Group();
 peg.add(mesh(merge([[taper(.11,.06,.9),'#8a6238',M(0,0,0)],[cyl(.1,.1,.05),'#4a4a50',M(0,.25,0)],[cyl(.075,.075,.05),'#4a4a50',M(0,-.2,0)],
  [cyl(.065,.055,.08),'#2a1e16',M(0,-.48,0)],[cyl(.17,.15,.16),'#5a3a22',M(0,.52,0)],[box(.04,.32,.05),'#3a2416',M(.16,.62,0)]]),mat,false));
 peg.visible=false;scene.add(peg);

 let dig=0,glint=2;
 PEG={x:X,y:Y,z:Z,
  search(){
   if(dig||WARD.owned.pegleg)return;
   dig=.001;sfx.wood();shake=Math.max(shake,.35);
   for(let i=0;i<18;i++)emit(new V(X+rand(-.8,.8),Y+.3,Z+rand(-.8,.8)),new V(rand(-1,1),rand(.8,2.2),rand(-1,1)),'#5a4e46',rand(.6,1.1),.7,1.6,-.3,.5);
   toast('You dig through the bones…');
  },
  update(dt){
   const cp=camera.position,near=Math.hypot(cp.x-X,cp.z-Z)<70;
   if(!WARD.owned.pegleg&&!dig&&near){glint-=dt;if(glint<=0){glint=rand(2.5,4.5);spark(new V(X+.1,Y+.32,Z+.05),new V(0,.6,0),'#ffe6a0',.5,.5,.1,0,1);}}
   if(!dig)return;
   dig+=dt;
   /* the heap shifts while you dig */
   pile.rotation.y=Math.sin(dig*22)*.03*Math.max(0,1-dig);pile.position.y=Y-Math.min(dig,1)*.06;
   if(dig>1&&!peg.visible){peg.visible=true;sfx.chest();for(let i=0;i<14;i++)spark(new V(X,Y+.6,Z),new V(rand(-2,2),rand(1,4),rand(-2,2)),pick(['#ffe070','#fff2c0']),rand(.3,.6),.8,.2,2,1);}
   if(peg.visible){const u=clamp((dig-1)/1.4,0,1);peg.position.set(X,Y+.4+smooth(0,1,u)*1.2,Z);peg.rotation.set(.25,dig*2.4,.15);peg.scale.setScalar(.6+u*.4);}
   if(dig>3.2){
    peg.visible=false;dig=0;
    WARD.owned.pegleg=1;WARD.eq.leg='pegleg';saveWard();applyLook();
    banner('The smith’s peg leg','Turned oak and iron. You strap it on, and it fits as if it were made for you. Swap it in the wardrobe');
   }
  }};
})();
function pegInteraction(p){
 if(!PEG||WARD.owned.pegleg)return null;
 if(Math.hypot(PEG.x-p.x,PEG.z-p.z)<2.4&&Math.abs(PEG.y-p.y)<2.5)return {text:'Search the pile of bones',act:PEG.search};
 return null;
}
