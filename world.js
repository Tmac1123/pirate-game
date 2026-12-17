'use strict';
/* world: geometry helpers, islands, port, treasure, effects, sound */
/* materials: Lambert as before at detail 1-2, physically based (roughness and sky reflections) from 3 up */
const MAT=(o,rough=.86,env=.5)=>DT.pbr?new THREE.MeshStandardMaterial({...o,roughness:rough,metalness:0,envMapIntensity:env}):new THREE.MeshLambertMaterial(o);
const mat=MAT({vertexColors:true});
const mat2=MAT({vertexColors:true,side:THREE.DoubleSide});
const _q=new THREE.Quaternion(),_e=new THREE.Euler();
function M(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
 return new THREE.Matrix4().compose(new V(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz)),new V(sx,sy,sz));}
function merge(parts){
 const P=[],N=[],Co=[];
 for(const [geo,color,m] of parts){
  const g=geo.index?geo.toNonIndexed():geo.clone();if(m)g.applyMatrix4(m);
  const c=C(color),p=g.attributes.position.array,n=g.attributes.normal.array;
  for(let i=0;i<p.length;i+=3){P.push(p[i],p[i+1],p[i+2]);N.push(n[i],n[i+1],n[i+2]);Co.push(c.r,c.g,c.b);}
 }
 const out=new THREE.BufferGeometry();
 out.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
 out.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
 out.setAttribute('color',new THREE.Float32BufferAttribute(Co,3));
 return out;
}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const cyl=(a,b,h,s=16)=>new THREE.CylinderGeometry(a,b,h,Math.round((Math.max(a,b)<.1?Math.max(s,8):Math.max(s,14))*DT.seg));
const ball=(r,s=14)=>{const n=Math.round((r<.1?Math.max(s,8):r<.3?Math.max(s,12):Math.max(s,18))*DT.seg);return new THREE.SphereGeometry(r,n,Math.max(6,n-4));};
/* a bellied barrel with two iron hoops, base at y */
function barrelParts(x,y,z,r,h){
 const prof=[[0,0],[r*.84,0],[r*.96,h*.22],[r*1.04,h*.5],[r*.96,h*.78],[r*.84,h],[r*.74,h*.96],[0,h*.96]].map(p=>new THREE.Vector2(p[0],p[1]));
 const p=[[new THREE.LatheGeometry(prof,Math.round(20*DT.seg)),'#8a552a',M(x,y,z)]];
 for(const k of [.2,.8])p.push([new THREE.TorusGeometry(r*.965,r*.055,Math.round(6*Math.min(DT.seg,2)),Math.round(24*DT.seg)),'#34302c',M(x,y+h*k,z,Math.PI/2,0,0)]);
 return p;
}
/* weathered boulders: a few smooth lumpy shapes, reused everywhere */
const rockGeos=[0,1,2].map(k=>{const g=new THREE.SphereGeometry(1,Math.round(14*DT.seg),Math.round(10*DT.seg)),p=g.attributes.position,v=new V();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=1+.24*Math.sin(v.x*2.9+k)*Math.sin(v.y*3.7+k*2)*Math.sin(v.z*3.3+1)+.1*Math.sin(v.x*6.1+v.z*5.3+k)*Math.sin(v.y*5.7);v.multiplyScalar(n);p.setXYZ(i,v.x,v.y,v.z);}
 g.computeVertexNormals();return g;});
function mesh(geo,m=mat,shadow=true){const o=new THREE.Mesh(geo,m);o.castShadow=shadow;o.receiveShadow=shadow;return o;}
function rod(a,b,r,color,r2=r){
 const d=new V().subVectors(b,a),q=new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),d.clone().normalize());
 return [cyl(r2,r,d.length(),10),color,new THREE.Matrix4().compose(new V().addVectors(a,b).multiplyScalar(.5),q,new V(1,1,1))];
}

/* plank seams painted in the shader so every wooden thing reads as timber */
function plankMaterial(side=THREE.DoubleSide){
 const m=MAT({vertexColors:true,side},.8,.4);
 m.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec3 vObj;varying vec3 vObjN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvObj=position;vObjN=normal;');
  sh.fragmentShader='varying vec3 vObj;varying vec3 vObjN;\nfloat ph(float n){return fract(sin(n*91.3)*4375.5);}\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   {bool flatTop=abs(vObjN.y)>.75;
    float across=flatTop?vObj.x/.34:vObj.y/.27;float id=floor(across);
    float along=vObj.z/2.3+ph(id)*3.;
    float seam=smoothstep(0.,.09,min(fract(across),1.-fract(across)));
    float butt=smoothstep(0.,.012,min(fract(along),1.-fract(along)));
    float grain=sin(vObj.z*7.+ph(id)*40.+sin(vObj.z*1.7+across*9.)*3.);
    diffuseColor.rgb*=mix(.55,1.,seam*butt)*(.86+.24*ph(id+floor(along)*7.))*(1.+grain*.045);}`);
 };
 return m;
}
const wood=plankMaterial();

/* ---------- surface character: soft stains, weathering and fine relief from a tiling texture, blended in by surface direction ---------- */
function grainTexture(){
 const N=256,data=new Uint8Array(N*N*4);
 const lat=(p,seed)=>{const g=[];let s=seed;for(let i=0;i<p*p;i++){s=(s*16807)%2147483647;g.push(s/2147483647);}
  return (x,y)=>{const fx=x/N*p,fy=y/N*p,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy,sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty),at=(u,v)=>g[(v%p)*p+(u%p)];
   return lerp(lerp(at(ix,iy),at(ix+1,iy),sx),lerp(at(ix,iy+1),at(ix+1,iy+1),sx),sy);};};
 const L=[lat(3,5),lat(6,17),lat(12,29),lat(24,41),lat(48,53),lat(96,67)];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=(y*N+x)*4,f=L.map(l=>l(x,y));
  data[k]=clamp((f[0]*.6+f[1]*.4)*255,0,255);                       /* broad weathering and stains */
  data[k+1]=clamp((f[2]*.55+f[3]*.45)*255,0,255);                   /* medium relief */
  data[k+2]=clamp((f[4]*.6+f[5]*.4)*255,0,255);                     /* fine tooth */
  data[k+3]=clamp((f[1]*.4+f[3]*.35+f[5]*.25)*255,0,255);}          /* height */
 const t=new THREE.DataTexture(data,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;
 t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;
}
const grainTex=DT.micro?grainTexture():null;
function microDetail(m,amount=1){
 if(!DT.micro)return;
 const prev=m.onBeforeCompile,K=[0,.1,.16,.22][DT.micro]*amount,B=[0,.012,.02,.028][DT.micro]*amount;
 m.onBeforeCompile=sh=>{
  if(prev)prev(sh);
  sh.uniforms.tGrain={value:grainTex};
  sh.vertexShader='varying vec3 vMW;varying vec3 vMN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMW=(modelMatrix*vec4(transformed,1.)).xyz;vMN=normalize((modelMatrix*vec4(normal,0.)).xyz);');
  sh.fragmentShader='varying vec3 vMW;varying vec3 vMN;uniform sampler2D tGrain;\n'+
  `vec4 grainAt(float s){vec3 w=pow(abs(vMN),vec3(4.));w/=w.x+w.y+w.z+1e-4;
    return texture2D(tGrain,vMW.zy*s)*w.x+texture2D(tGrain,vMW.xz*s)*w.y+texture2D(tGrain,vMW.xy*s)*w.z;}\n`+
  sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float mFade=1.-smoothstep(25.,90.,length(vViewPosition));
   vec4 g1=grainAt(.37),g2=grainAt(1.9);
   float mH=g1.a*.55+g2.a*.45;
   diffuseColor.rgb*=1.+((g1.r-.5)*1.1+(g1.g-.5)*.55+(g2.g-.5)*.3)*${K.toFixed(3)}*mFade;`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);float hx=dFdx(mH),hy=dFdy(mH);
    vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float det=dot(dpx,r1);
    vec3 grad=sign(det)*(hx*r1+hy*r2);normal=normalize(abs(det)*normal-${B.toFixed(3)}*mFade*grad);}`);
 };
 m.customProgramCacheKey=()=>'micro'+DT.micro+amount+m.uuid;
}
microDetail(mat);microDetail(mat2);microDetail(wood);


/* ---------- foliage that sways ---------- */
const swayU={value:0};
const leafMat=MAT({vertexColors:true,side:THREE.DoubleSide},.7,.35);
leafMat.onBeforeCompile=sh=>{sh.uniforms.uSway=swayU;
 sh.vertexShader='uniform float uSway;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  transformed.x+=sin(uSway*1.4+position.x*.21+position.z*.13)*.16*clamp((position.y-2.)*.18,0.,1.);
  transformed.z+=cos(uSway*1.1+position.z*.19)*.12*clamp((position.y-2.)*.18,0.,1.);`);};
function frondGeo(len,wid,droop){
 const P=[],n=Math.round(9*Math.min(DT.seg,2.4));
 const at=i=>{const t=i/n;return [t*len,Math.sin(t*2.4)*len*.22-droop*t*t*len,wid*Math.sin(Math.PI*Math.min(t*.9+.06,1))*(i%2?1:.62)];};
 for(let i=0;i<n;i++){const [x0,y0,w0]=at(i),[x1,y1,w1]=at(i+1);
  for(const s of [1,-1])P.push(x0,y0,0, x1,y1,0, x1,y1-w1*.35,w1*s, x0,y0,0, x1,y1-w1*.35,w1*s, x0,y0-w0*.35,w0*s);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return g;
}
const tuftBlade=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.04,0,0,.04,0,0,0,.34,.06, -.04,0,0,.04,0,0,0,.22,-.05],3));g.computeVertexNormals();return g;})();
const pebble=new THREE.SphereGeometry(1,6,4),tuftBloom=new THREE.SphereGeometry(.05,6,4);
const flagTri=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.15,0,0,.15,0,-.34,0],3));g.computeVertexNormals();return g;})();
const frond=frondGeo(4.6,.8,.5),fernLeaf=frondGeo(1.4,.34,.55);

/* ---------- islands ---------- */
const landMat=MAT({vertexColors:true},.97,.3);
landMat.onBeforeCompile=sh=>{sh.uniforms.uDetail=envU.uDetail;
 sh.vertexShader='varying vec3 vWp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=position;');
 sh.fragmentShader='varying vec3 vWp;uniform sampler2D uDetail;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {float a=texture2D(uDetail,vWp.xz*.11).b,b=texture2D(uDetail,vWp.xz*.037+.3).a,c=texture2D(uDetail,vWp.xz*.6).a;
   diffuseColor.rgb*=.78+a*.14+b*.24+c*.12;
   diffuseColor.rgb*=mix(.62,1.,smoothstep(.15,.95,vWp.y));}`);};
function seeded(n){let s=n*97+13;return()=>(s=(s*16807)%2147483647)/2147483647;}
const colliders=[];            /* circles the walking pirate cannot enter */
microDetail(landMat,.8);
/* the island is drawn as a grid; this gives the height of the drawn triangles, so feet and props sit on what you see */
const MESH_RINGS=Math.round(60*DT.mesh),MESH_SEGS=Math.round(128*DT.mesh),MESH_U=1.22;
const meshVert=(is,i,j)=>{const a=j/MESH_SEGS*Math.PI*2,R=coast(is,a)*(i/MESH_RINGS*MESH_U),x=is.x+Math.cos(a)*R,z=is.z+Math.sin(a)*R;return [x,groundHeight(is,x,z),z];};
function landY(is,x,z){
 const dx=x-is.x,dz=z-is.z;let a=Math.atan2(dz,dx);if(a<0)a+=Math.PI*2;
 const u=Math.hypot(dx,dz)/coast(is,a);
 if(u>=MESH_U||u<.03)return groundHeight(is,x,z);
 const i=Math.min(MESH_RINGS-1,Math.floor(u/MESH_U*MESH_RINGS)),j=Math.min(MESH_SEGS-1,Math.floor(a/(Math.PI*2)*MESH_SEGS));
 const A=meshVert(is,i,j),B=meshVert(is,i,j+1),Cc=meshVert(is,i+1,j),D=meshVert(is,i+1,j+1);
 /* the two triangles of this cell: (A,B,C) and (B,D,C) */
 const tri=(P,Q,R)=>{const d=(Q[2]-R[2])*(P[0]-R[0])+(R[0]-Q[0])*(P[2]-R[2]);if(Math.abs(d)<1e-9)return null;
  const l1=((Q[2]-R[2])*(x-R[0])+(R[0]-Q[0])*(z-R[2]))/d,l2=((R[2]-P[2])*(x-R[0])+(P[0]-R[0])*(z-R[2]))/d,l3=1-l1-l2;
  return {l1,l2,l3,y:l1*P[1]+l2*Q[1]+l3*R[1],inside:Math.min(l1,l2,l3)>=-.02};};
 const t1=tri(A,B,Cc),t2=tri(B,D,Cc);
 if(t1&&t1.inside)return t1.y;if(t2&&t2.inside)return t2.y;
 return t1&&t2?(Math.min(t1.l1,t1.l2,t1.l3)>Math.min(t2.l1,t2.l2,t2.l3)?t1.y:t2.y):groundHeight(is,x,z);
}
function islandSpot(is,r,uMin,uMax){
 for(let k=0;;k++){
  const a=r()*Math.PI*2,R=coast(is,a)*(uMin+r()*(uMax-uMin)),x=is.x+Math.cos(a)*R,z=is.z+Math.sin(a)*R;
  /* nothing grows or wanders into the levelled ground around a built site */
  if(k<30&&[is.flat,...(is.flats||[])].some(f=>f&&Math.hypot(x-f.x,z-f.z)<f.rOut-4))continue;
  return {x,z,y:landY(is,x,z),a};}
}
function islandMesh(is,idx){
 const palmCrowns=[],solid=[],leaves=[],rings=MESH_RINGS,segs=MESH_SEGS,pos=[],col=[],ind=[],c=new THREE.Color();
 const TH=is.th==='ember'?['#1d1816','#352c28','#4a3c34','#2c2421','#6a4a3a','#2a2220']:is.th==='tide'?['#2d3638','#5a6466','#46584c','#33423a','#6c777c','#424b50']:['#b79a66','#efd89c','#5c9a3e','#2d6a35','#8d8276','#6f665e'];
 const RK=is.th==='ember'?['#2b2523','#3a2f2b','#4a3a33']:is.th==='tide'?['#59646a','#4a5459','#6a757a']:['#8d857a','#7a736a','#9a9184'];
 const wet=C(TH[0]),sand=C(TH[1]),grass=C(TH[2]),dark=C(TH[3]),rock=C(TH[4]),cliff=C(TH[5]),hot=C('#a8431c'),ashc=C('#6b625b');
 for(let i=0;i<=rings;i++)for(let j=0;j<=segs;j++){
  const a=j/segs*Math.PI*2,u=i/rings*MESH_U,R=coast(is,a)*u,x=is.x+Math.cos(a)*R,z=is.z+Math.sin(a)*R,y=groundHeight(is,x,z);
  pos.push(x,y,z);
  const n=.5+.5*Math.sin(x*.21+Math.sin(z*.13)*2)*Math.cos(z*.17);
  const slope=Math.abs(groundHeight(is,x+1.2,z)-y)+Math.abs(groundHeight(is,x,z+1.2)-y);
  if(y<.55)c.copy(wet);else if(y<1.9+n*.5)c.copy(sand);else if(y>is.h*.72)c.copy(rock);else c.copy(grass).lerp(dark,n);
  if(y>2.2&&slope>1.15)c.lerp(cliff,clamp((slope-1.15)*1.6,0,1));
  if(is.th==='ember'){const q=Math.sin(x*.11+Math.sin(z*.07)*3)*Math.cos(z*.13+Math.sin(x*.05)*2);if(q>.62&&y>.9)c.lerp(hot,clamp((q-.62)*3,0,.85));else if(q<-.5&&y>1)c.lerp(ashc,clamp((-.5-q)*1.6,0,.6));}
  col.push(c.r,c.g,c.b);
 }
 for(let i=0;i<rings;i++)for(let j=0;j<segs;j++){const a=i*(segs+1)+j,b=a+segs+1;ind.push(a,a+1,b,a+1,b+1,b);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ind);g.computeVertexNormals();
 const land=new THREE.Mesh(g,landMat);land.receiveShadow=true;scene.add(land);
 const r=seeded(idx+1);
 const palms=is.port?16:Math.round(is.r*.8*(is.pal===undefined?1:is.pal));
 for(let k=0,made=0;k<200&&made<palms;k++){
  const s=islandSpot(is,r,.42,.92);if(s.y<.8||s.y>is.h*.6+2)continue;
  if(is.port&&Math.abs(s.z-is.z)<21&&s.x<is.x+4)continue;
  made++;colliders.push({x:s.x,z:s.z,r:.5});
  const h=5+r()*4,lx=(r()-.5)*2.6,lz=(r()-.5)*2.6;let prev=new V(s.x,s.y-.3,s.z);
  for(let n=1;n<=5;n++){const t=n/5,p=new V(s.x+lx*t*t,s.y+h*t,s.z+lz*t*t);
   solid.push(rod(prev,p,.34-t*.14,n%2?'#7d5836':'#94704a',.3-t*.14));prev=p;}
  palmCrowns.push({x:prev.x,y:prev.y,z:prev.z});
  for(let n=0;n<9;n++)leaves.push([frond,pick(['#3f9a38','#2f7f36','#57a83c']),M(prev.x,prev.y,prev.z,0,n*.7+r()*.5,(r()-.35)*.5)]);
  for(let n=0;n<3;n++)solid.push([ball(.27,7),'#5a3b1e',M(prev.x+Math.cos(n*2)*.3,prev.y-.25,prev.z+Math.sin(n*2)*.3)]);
 }
 for(let k=0;k<is.r*5*(is.th?.25:1);k++){
  const s=islandSpot(is,r,.3,.9);if(s.y<1.9||s.y>is.h*.72)continue;
  const big=r()<.25,sc=big?1.4+r():.45+r()*.55,col2=pick(is.th==='ember'?['#3d2c22','#54301c','#2e241f']:is.th==='tide'?['#34453b','#2b3a34','#3f5246']:['#4a8f35','#37782f','#6aa843']);
  for(let n=0;n<(big?7:4);n++)leaves.push([fernLeaf,col2,M(s.x,s.y+.1,s.z,0,n*(big?.9:1.6)+r(),.5,sc,sc,sc)]);
  if(r()<.08&&!(is.port&&Math.abs(s.z-is.z)<18&&s.x<is.x))solid.push([ball(.13,6),pick(['#e0574a','#f0b640','#e88fc0']),M(s.x,s.y+.7*sc,s.z)]);
 }
 for(let k=0;k<is.r*.5;k++){const s=islandSpot(is,r,.5,.95),sc=.5+r()*1.5;if(is.port&&Math.abs(s.z-is.z)<20&&s.x<is.x+2)continue;
  solid.push([rockGeos[k%3],pick(RK),M(s.x,s.y,s.z,r()*3,r()*3,0,sc,sc*.7,sc)]);if(sc>.85)colliders.push({x:s.x,z:s.z,r:sc*.85,h:sc*.7,y:s.y});}
 for(let k=0;k<18;k++){const a=r()*Math.PI*2,R=coast(is,a)*(1+r()*.09),sc=.6+r()*2.2;if(is.port&&Math.cos(a)<-.7)continue;
  solid.push([rockGeos[k%3],RK[1],M(is.x+Math.cos(a)*R,-.2,is.z+Math.sin(a)*R,r()*3,r()*3,0,sc,sc*(.7+r()),sc)]);}
 /* higher detail levels: a second, separate random stream adds growth without disturbing the original layout */
 if(DT.fol>1){
  const rx=seeded(idx+101),more=DT.fol-1,greens=is.th==='ember'?['#3d2c22','#54301c','#2e241f','#4a3626']:is.th==='tide'?['#34453b','#2b3a34','#3f5246','#2f3f38']:['#4a8f35','#37782f','#6aa843','#58a03a'];
  for(let k=0;k<is.r*5*more;k++){const s=islandSpot(is,rx,.3,.9);if(s.y<1.9||s.y>is.h*.72)continue;
   const sc=.4+rx()*.9,col2=greens[Math.floor(rx()*4)];for(let n=0;n<4;n++)leaves.push([fernLeaf,col2,M(s.x,s.y+.1,s.z,0,n*1.6+rx(),.5,sc,sc,sc)]);}
  for(let k=0;k<is.r*14*more;k++){const s=islandSpot(is,rx,.25,.9);if(s.y<1.7||s.y>is.h*.7)continue;
   const col2=greens[Math.floor(rx()*4)],sc=.5+rx()*.7;
   for(let n=0;n<5;n++)leaves.push([tuftBlade,col2,M(s.x+(rx()-.5)*.35,s.y,s.z+(rx()-.5)*.35,(rx()-.5)*.5,rx()*6.3,(rx()-.5)*.5,sc,sc*(.7+rx()*.7),sc)]);
   if(rx()<.07){const fc=['#f4e36a','#f08fc0','#ffffff','#e8574a'][Math.floor(rx()*4)];solid.push([cyl(.012,.012,.3*sc,5),'#4a8f35',M(s.x,s.y+.15*sc,s.z)],[tuftBloom,fc,M(s.x,s.y+.32*sc,s.z)]);}}
  for(let k=0;k<is.r*4*more;k++){const s=islandSpot(is,rx,.78,1);if(s.y<.5||s.y>1.9)continue;const sc=.06+rx()*.1;
   solid.push([pebble,['#d8cfbf','#b9ad9a','#e8dcc8','#9a9288'][Math.floor(rx()*4)],M(s.x,s.y+.02,s.z,rx()*3,rx()*3,rx()*3,sc*1.4,sc*.7,sc)]);}
  for(let k=0;k<is.r*.25*more;k++){const s=islandSpot(is,rx,.5,.95),sc=.35+rx()*.9;if(is.port&&Math.abs(s.z-is.z)<20&&s.x<is.x+2)continue;
   solid.push([rockGeos[k%3],RK[k%3],M(s.x,s.y,s.z,rx()*3,rx()*3,0,sc,sc*.7,sc)]);if(sc>.5)colliders.push({x:s.x,z:s.z,r:sc*.85,h:sc*.7,y:s.y});}
  /* extra fronds so palm crowns look full */
  if(DT.fol>2.2)for(const pm of palmCrowns)for(let n=0;n<Math.round(DT.fol*2);n++)leaves.push([frond,['#3f9a38','#2f7f36','#57a83c'][n%3],M(pm.x,pm.y,pm.z,0,n*1.9+rx(),(rx()-.1)*.6,.8,.8,.8)]);
 }
 const sm=new THREE.Mesh(merge(solid),mat);sm.castShadow=sm.receiveShadow=true;scene.add(sm);
 const lm=new THREE.Mesh(merge(leaves),leafMat);lm.castShadow=true;scene.add(lm);
}
ISLANDS.forEach((is,i)=>{if(!is.ph)islandMesh(is,i);});

/* flags, lantern glows */
const flagGeos=[];
function flag(color,w,h){
 const g=new THREE.PlaneGeometry(w,h,10,2);g.translate(w/2,0,0);
 const o=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color,side:THREE.DoubleSide}));
 flagGeos.push({g,base:g.attributes.position.array.slice(),w});return o;
}
function puffTexture(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,31);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
const puff=puffTexture();
const glows=[];
function glow(parent,x,y,z,color,size,base){
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puff,color,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
 s.position.set(x,y,z);s.scale.setScalar(size);parent.add(s);glows.push({s,base,p:rand(0,6),size});return s;
}
const lampMat=new THREE.MeshBasicMaterial({color:'#ffc066'});lampMat.color.multiplyScalar(1.8);
function lamp(parent,x,y,z,base=.25){const o=new THREE.Mesh(ball(.17,8),lampMat);o.position.set(x,y,z);parent.add(o);glow(parent,x,y,z,'#ff9a30',2.6,base);return o;}

/* ---------- landmarks and the port ---------- */
const DOCK=(()=>{const is=ISLANDS[0],edge=is.x-coast(is,Math.PI);return {x0:edge-16,x1:edge+7,z:is.z,half:2,y:1.7};})();
const onDock=(x,z)=>x>DOCK.x0&&x<DOCK.x1&&Math.abs(z-DOCK.z)<DOCK.half;
{
 const is=ISLANDS[0],p=[];
 for(let x=DOCK.x0;x<DOCK.x1;x+=.62)p.push([box(.55,.16,DOCK.half*2),(x*7|0)%3?'#9b6d42':'#8a5f39',M(x+.3,DOCK.y-.09,DOCK.z)]);
 for(let x=DOCK.x0+.2;x<=DOCK.x1;x+=4.4)for(const s of [1,-1]){p.push([cyl(.24,.28,5.4,14),'#4f341f',M(x,DOCK.y-2,DOCK.z+s*(DOCK.half-.05))],[cyl(.28,.28,.12,14),'#2d2a27',M(x,DOCK.y+.75,DOCK.z+s*(DOCK.half-.05))]);colliders.push({x,z:DOCK.z+s*(DOCK.half-.05),r:.3});}
 scene.add(mesh(merge(p),wood));
}
if(!SEA){ /* skull fort on the big island, stone arches and wrecks elsewhere */
 const p=[];
 let is=ISLANDS[1],x=is.x-25,z=is.z-27,y=groundHeight(is,x,z);
 p.push([cyl(3.2,3.9,13,12),'#b3a58b',M(x,y+4.5,z)],[cyl(3.9,3.9,1,12),'#968970',M(x,y+11.4,z)]);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;p.push([box(1,1.2,1),'#b3a58b',M(x+Math.cos(a)*3.4,y+12.4,z+Math.sin(a)*3.4,0,-a,0)]);}
 colliders.push({x,z,r:4.2});
 lamp(scene,x,y+13.2,z,.3);
 const f=flag('#8f2a26',4,2);f.position.set(x,y+17,z);scene.add(f);p.push([cyl(.12,.12,7,6),'#3a2416',M(x,y+14.5,z)]);
 for(const i of [2,3,4]){is=ISLANDS[i];const r=seeded(i*31);
  for(let k=0;k<5;k++){const s=islandSpot(is,r,.38,.6);p.push([box(1.3,3+r()*4,1.3),'#9a9180',M(s.x,s.y+1.4,s.z,(r()-.5)*.25,r()*3,(r()-.5)*.25)]);colliders.push({x:s.x,z:s.z,r:1});}
 }
 /* a wrecked hull on Gull Cay */
 is=ISLANDS[2];x=is.x+coast(is,0)*.86;z=is.z;y=groundHeight(is,x,z);
 for(let k=-3;k<=3;k++){p.push([new THREE.TorusGeometry(2.4-Math.abs(k)*.25,.17,6,10,Math.PI),'#5a4330',M(x,y+.2,z+k*1.2,.1,0,Math.PI)],);}
 p.push([box(.35,.35,9),'#4a3626',M(x,y-.1,z,0,0,0)],[cyl(.2,.25,7,7),'#4a3626',M(x-1,y+1.6,z+1,.3,0,1.1)]);
 scene.add(mesh(merge(p),wood));
}
for(const [x,z,s] of [[560,500,1],[-660,320,1.4],[-320,-690,1.1],[690,-280,.8],[90,800,1.2],[-760,-260,.9]]){
 const p=[];
 for(let i=0;i<5;i++){const h=30+((i*53+s*40)%60),rr=36+((i*31)%40),prof=[];
  for(let k=0;k<=12;k++){const t=k/12;prof.push(new THREE.Vector2(rr*(1-t)*(1-.35*t*(1-t))+(t===1?0:2),h*Math.pow(t,1.1)));}
  const g=new THREE.LatheGeometry(prof,40),q=g.attributes.position;
  for(let n=0;n<q.count;n++){const X=q.getX(n),Y=q.getY(n),Z=q.getZ(n),a=Math.atan2(X,Z),k=1+.16*Math.sin(a*3+i)+.08*Math.sin(a*7+Y*.2)+.05*Math.sin(Y*.45+a*2);q.setXYZ(n,X*k,Y*(1+.06*Math.sin(a*5+i)),Z*k);}
  g.computeVertexNormals();p.push([g,i%2?'#4f7470':'#5d7f76',M(x+i*40*s-80,-3,z+((i*47)%50)-25)]);}
 scene.add(new THREE.Mesh(merge(p),mat));
}
const gulls=[];
{ const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.3,-1.6,.3,-.2,0,0,-.3, 0,0,-.3,1.6,.3,-.2,0,0,.3],3));g.computeVertexNormals();
 const m=new THREE.MeshBasicMaterial({color:'#f4f4f0',side:THREE.DoubleSide});
 for(let i=0;i<14;i++){const o=new THREE.Mesh(g,m);scene.add(o);gulls.push({o,c:ISLANDS[i%5],r:rand(16,55),y:rand(18,38),s:rand(.12,.26),p:rand(0,6)});}
}

/* ---------- treasure ---------- */
function chestModel(rare){
 const g=new THREE.Group(),body=rare?'#7d2a22':'#7a4a22',band=rare?'#e8b843':'#c29a4a';
 g.add(mesh(merge([[box(1.3,.7,.85),body,M(0,.35,0)],[box(.14,.74,.89),band,M(-.45,.35,0)],[box(.14,.74,.89),band,M(.45,.35,0)],[box(.22,.26,.06),band,M(0,.52,-.44)]]),wood));
 const lid=new THREE.Group();lid.position.set(0,.7,.42);
 const top=new THREE.CylinderGeometry(.43,.43,1.3,12,1,false,0,Math.PI);
 lid.add(mesh(merge([[top,body,M(0,0,-.42,0,0,Math.PI/2)],[box(.14,.12,.9),band,M(-.45,.4,-.42)],[box(.14,.12,.9),band,M(.45,.4,-.42)]]),wood));
 g.add(lid);g.userData.lid=lid;return g;
}
const chests=[],coins=[],digs=[];
const coinGeo=new THREE.CylinderGeometry(.26,.26,.07,20);coinGeo.rotateX(Math.PI/2);
const coinMat=new THREE.MeshLambertMaterial({color:'#ffcf48',emissive:'#8a5c08'});
function placeTreasure(){
 for(let i=glows.length-1;i>=0;i--)if(chests.some(c=>c.o===glows[i].s.parent))glows.splice(i,1);
 chests.forEach(c=>scene.remove(c.o));coins.forEach(c=>scene.remove(c.o));
 /* a job's marked hoard stays put when the islands restock */
 const kept=digs.filter(d=>d.quest);digs.forEach(d=>{if(!d.quest)scene.remove(d.o);});
 chests.length=coins.length=digs.length=0;digs.push(...kept);
 ISLANDS.forEach((is,i)=>{
  if(is.port||is.tut)return;
  const spot=(uMin,uMax)=>{for(let k=0;k<60;k++){const s=islandSpot(is,Math.random,uMin,uMax);
    if(s.y>.9&&!colliders.some(c=>Math.hypot(c.x-s.x,c.z-s.z)<c.r+1.4))return s;}return islandSpot(is,Math.random,.7,.75);};
  for(let k=0;k<3;k++){const s=spot(.35,.8),rare=k===0,o=chestModel(rare);o.position.set(s.x,s.y,s.z);o.rotation.y=rand(0,6);scene.add(o);
   const gl=glow(o,0,1,0,rare?'#ffb030':'#ffd870',rare?3:2,0);gl.material.opacity=.35;glows.find(q=>q.s===gl).base=rare?.3:.18;
   chests.push({o,x:s.x,z:s.z,open:0,value:rare?45:20,island:i,id:'c'+i+'_'+k});}
  for(let k=0;k<14;k++){const s=spot(.45,.95),o=new THREE.Mesh(coinGeo,coinMat);o.position.set(s.x,s.y+.55,s.z);scene.add(o);coins.push({o,taken:false,value:2,id:'k'+i+'_'+k});}
  const s=spot(.6,.85),g=new THREE.Group();
  const bar=box(2.2,.1,.4),red=new THREE.MeshBasicMaterial({color:'#c8231c'});
  for(const a of [.785,-.785]){const m=new THREE.Mesh(bar,red);m.rotation.y=a;m.position.y=.14;g.add(m);}
  g.position.set(s.x,s.y,s.z);scene.add(g);digs.push({o:g,x:s.x,z:s.z,y:s.y,progress:0,done:false,island:i,id:'d'+i});
 });
 if(typeof placeCryptChests==='function')placeCryptChests();
 if(typeof placeHutChest==='function')placeHutChest();
 if(typeof placeFortChests==='function')placeFortChests();
}
placeTreasure();

/* ---------- barrels ---------- */
const barrelGeo=merge(barrelParts(0,-.9,0,.76,1.8).concat([[new THREE.CylinderGeometry(.8,.8,.3,22,1,true),'#c9382e']]));
const barrels=[[-22,35],[18,52],[-6,110],[34,100],[-70,30],[55,20],[-35,-75],[5,-100],[-90,110],[70,70]].map(([x,z])=>{
 const o=mesh(barrelGeo,wood);scene.add(o);return {o,x,z,dead:0};});

/* ---------- effects ---------- */
function spritePool(n,additive){
 const list=[];let i=0;
 for(let k=0;k<n;k++){const o=new THREE.Sprite(new THREE.SpriteMaterial({map:puff,transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending}));
  o.visible=false;scene.add(o);list.push({o,v:new V(),life:0,max:1,s0:1,s1:2,g:0,a:1,drag:1.2});}
 return {list,emit(pos,vel,color,max,s0,s1,g,a,drag=1.2){const p=list[i=(i+1)%list.length];p.o.position.copy(pos);p.v.copy(vel);p.o.material.color.set(color);
  p.life=p.max=max;p.s0=s0;p.s1=s1;p.g=g;p.a=a;p.drag=drag;p.o.visible=true;p.o.scale.setScalar(s0);p.o.material.opacity=a;}};
}
const smoke=spritePool(320,false),fire_=spritePool(220,true);
const emit=smoke.emit, spark=fire_.emit;
const flatGeo=new THREE.CircleGeometry(1,20);flatGeo.rotateX(-Math.PI/2);
const ringGeo=new THREE.RingGeometry(.82,1,28);ringGeo.rotateX(-Math.PI/2);
function flatPool(n,geo,map){
 const list=[];let i=0;
 for(let k=0;k<n;k++){const o=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:'#e8f6f8',map,transparent:true,depthWrite:false}));o.visible=false;scene.add(o);list.push({o,life:0});}
 return {list,next:()=>list[i=(i+1)%list.length]};
}
const wakes=flatPool(220,flatGeo,puff),ripples=flatPool(30,ringGeo,null);
function addWake(x,z,vx,vz,size=1,life=4){const w=wakes.next();Object.assign(w,{x:x+rand(-.35,.35),z:z+rand(-.35,.35),vx,vz,k:rand(.6,1.35)*size,life,max:life});w.o.visible=true;}
function ripple(x,z,size){const r=ripples.next();Object.assign(r,{x,z,size,life:1.4,max:1.4});r.o.visible=true;}
const chips=[];let ci=0;const chipGeo=box(.5,.14,.22),chipMats={};
for(let i=0;i<140;i++){const o=new THREE.Mesh(chipGeo,mat);o.visible=false;scene.add(o);chips.push({o,v:new V(),life:0,floor:0});}
function chipMat(c){return chipMats[c]||(chipMats[c]=new THREE.MeshLambertMaterial({color:c}));}
function debris(pos,n,color,floor=0){
 for(let i=0;i<n;i++){const c=chips[ci=(ci+1)%chips.length];c.o.material=chipMat(color);c.o.position.copy(pos);c.o.scale.setScalar(rand(.6,1.5));
  c.v.set(rand(-7,7),rand(3,11),rand(-7,7));c.life=rand(1,2.6);c.floor=floor;c.o.visible=true;}
}
function splash(x,y,z,big){
 for(let i=0;i<16*big;i++)emit(new V(x+rand(-.5,.5),y,z+rand(-.5,.5)),new V(rand(-2.5,2.5),rand(3,11)*big,rand(-2.5,2.5)),'#eaf7fa',rand(.7,1.4),.6,2.2,14,.9);
 for(let i=0;i<7*big;i++)emit(new V(x+rand(-.3,.3),y+i*.5*big,z+rand(-.3,.3)),new V(0,rand(1,4),0),'#f6ffff',rand(.5,1),1.2*big,2.4*big,7,.8);
 ripple(x,z,5*big);
}
const flashLight=new THREE.PointLight('#ffb050',0,34,1.5);scene.add(flashLight);let flashT=0;
function muzzleFlash(pos,dir,size=1){
 flashLight.position.copy(pos);flashT=.12;
 for(let i=0;i<9;i++)spark(pos,dir.clone().multiplyScalar(rand(4,16)*size).add(new V(rand(-1,1),rand(-1,1),rand(-1,1))),pick(['#ffb84a','#ff7a20','#ffe09a']),rand(.1,.24),1.9*size,.3,0,1);
 for(let i=0;i<22*size;i++)emit(pos,dir.clone().multiplyScalar(rand(1,10)*size).add(new V(rand(-1,1),rand(-.3,1.4),rand(-1,1))),pick(['#d9d4ca','#bdb8b0','#e8e4da']),rand(1,2.6),.9*size,rand(3,5.5)*size,-.3,.65);
}
function explode(pos,size){
 for(let i=0;i<14*size;i++)spark(pos,new V(rand(-6,6),rand(-1,7),rand(-6,6)),pick(['#ffb030','#ff6a18','#ffd870']),rand(.25,.7),2.2*size,.4,3,.95);
 for(let i=0;i<10*size;i++)emit(pos,new V(rand(-3,3),rand(0,4),rand(-3,3)),pick(['#45413e','#6d6a66']),rand(1,2.4),1.2,4.5*size,-.5,.8);
}
/* rain */
const RAIN=900,rainPos=new Float32Array(RAIN*6),rainSeed=[];
for(let i=0;i<RAIN;i++)rainSeed.push([rand(-30,30),rand(0,30),rand(-30,30)]);
const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));
const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:'#b9cbd6',transparent:true,opacity:0}));
rain.frustumCulled=false;scene.add(rain);

