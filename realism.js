'use strict';
/* realism: sky-lit reflections for the physically based materials (detail 3 and up). The sky is baked into a small reflection map every few seconds so dawn, dusk and storms all tint the surfaces. */
(function(){
 if(!DT.pbr)return;
 const pm=new THREE.PMREMGenerator(renderer),es=new THREE.Scene();
 es.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),sky.material));
 let rt=null,t=0;
 function build(){const n=pm.fromScene(es,0,1,100);if(rt)rt.dispose();rt=n;scene.environment=rt.texture;}
 window.updateRealism=function(dt){t-=dt;if(t<=0){t=2.5;try{build();}catch(e){t=1e9;}}};
 build();
})();
