'use strict';
/* party state is declared first so every later script can read it */
var PARTY={on:false,mode:null,coop:false,pvp:false,role:null,hostId:null,slot:0};
var REMOTE={helm:0,turn:0,sail:0};
var TUTW={on:false};
var LOBBY={on:false};
/* detail level 1..6: how much the world is built from and how hard it is drawn. 2 is the original look. */
var DETAIL=(function(){let n=0;
 try{n=+(window.GT_DETAIL||0);}catch(e){}
 try{if(!n)n=+(new URLSearchParams(location.search).get('detail')||0);}catch(e){}
 try{if(!n)n=+(localStorage.getItem('gt-detail')||0);}catch(e){}
 return n>=1&&n<=6?Math.round(n):3;})();
var DT=[null,
 /* 1 is the original look. Each step up adds realism: softer light, then real materials and reflections, then contact shadows, then density. */
 {seg:1,  pr:1.5, shadow:2048,shr:24,water:240,mesh:1,  fol:1,  micro:0,dress:0,msaa:4,pbr:0,ao:0,grade:0},
 {seg:1.3,pr:1.75,shadow:3072,shr:28,water:280,mesh:1.2,fol:1.4,micro:1,dress:1,msaa:4,pbr:0,ao:0,grade:1},
 {seg:1.6,pr:1.75,shadow:4096,shr:32,water:340,mesh:1.5,fol:1.9,micro:2,dress:2,msaa:4,pbr:1,ao:1,grade:2},
 {seg:2,  pr:2,   shadow:4096,shr:38,water:420,mesh:1.8,fol:2.4,micro:3,dress:3,msaa:4,pbr:1,ao:2,grade:2},
 {seg:2.6,pr:2,   shadow:6144,shr:44,water:520,mesh:2.4,fol:3.2,micro:3,dress:3,msaa:8,pbr:1,ao:2,grade:2},
 {seg:3.2,pr:2.5, shadow:6144,shr:52,water:640,mesh:3,  fol:4,  micro:3,dress:4,msaa:8,pbr:1,ao:3,grade:2}][DETAIL];
/* base: renderer, shared helpers, sky, ocean, post-processing */
const $=id=>document.getElementById(id);
let renderer;
try{ renderer=new THREE.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'}); }
catch(e){ $('fail').hidden=false; $('title').hidden=true; throw e; }

const V=THREE.Vector3, C=h=>new THREE.Color(h), clamp=THREE.MathUtils.clamp, lerp=THREE.MathUtils.lerp;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const rand=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)];
const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(55,1,0.3,3000);
const FOG=0.0016;
scene.fog=new THREE.FogExp2('#bcd5e6',FOG);
const sunDir=new V(0.7,0.55,0.12).normalize();
const hemi=new THREE.HemisphereLight('#d4e8ff','#56676a',1.7); scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff0d6',2.5);
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
sun.shadow.mapSize.set(DT.shadow,DT.shadow); sun.shadow.bias=-0.0006; sun.shadow.normalBias=0.05;
Object.assign(sun.shadow.camera,{left:-DT.shr,right:DT.shr,top:DT.shr,bottom:-DT.shr,near:1,far:140});
scene.add(sun,sun.target);

/* ---------- tileable detail texture: rg = ripple slope, b = foam lace, a = soft noise ---------- */
function detailTexture(){
 const N=256,h=new Float32Array(N*N),data=new Uint8Array(N*N*4);
 const lattice=(p,seed)=>{const g=[];let s=seed;for(let i=0;i<p*p;i++){s=(s*16807)%2147483647;g.push(s/2147483647);}
  return (x,y)=>{const fx=x/N*p,fy=y/N*p,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy,sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty),at=(a,b)=>g[(b%p)*p+(a%p)];
   return lerp(lerp(at(ix,iy),at(ix+1,iy),sx),lerp(at(ix,iy+1),at(ix+1,iy+1),sx),sy);};};
 const o=[lattice(8,11),lattice(16,23),lattice(32,37),lattice(64,53)],soft=lattice(6,71);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0,a=.5;for(const f of o){v+=Math.abs(f(x,y)*2-1)*a;a*=.55;}h[y*N+x]=1-v;}
 const P=14,cells=[];let s=999;const r=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let j=0;j<P;j++)for(let i=0;i<P;i++)cells.push([i+r(),j+r()]);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const fx=x/N*P,fy=y/N*P,ix=Math.floor(fx),iy=Math.floor(fy);let a=9,b=9;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const cx=(ix+i+P)%P,cy=(iy+j+P)%P,c=cells[cy*P+cx];
   const d=Math.hypot(fx-(c[0]-cx+ix+i),fy-(c[1]-cy+iy+j));if(d<a){b=a;a=d;}else if(d<b)b=d;}
  const k=(y*N+x)*4,R=(x+1)%N,D=((y+1)%N)*N;
  data[k]=clamp((h[y*N+x]-h[y*N+R])*420+128,0,255);
  data[k+1]=clamp((h[y*N+x]-h[D+x])*420+128,0,255);
  data[k+2]=clamp((1-(b-a)*2.6)*255,0,255);
  data[k+3]=clamp(soft(x,y)*255,0,255);
 }
 const t=new THREE.DataTexture(data,N,N,THREE.RGBAFormat);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;
 t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}
const detail=detailTexture();

/* ---------- sky ---------- */
const envU={uHorizon:{value:C('#bcd5e6')},uZenith:{value:C('#2f74bd')},uSun:{value:sunDir},uSunCol:{value:C('#ffe6b8')},
 uCloud:{value:C('#ffffff')},uCloudDark:{value:C('#93a9c2')},uStars:{value:0},uStorm:{value:0},uFlash:{value:0},uTime:{value:0},uDetail:{value:detail}};
const SKY=`
uniform vec3 uHorizon,uZenith,uSun,uSunCol;
uniform float uFlash;
vec3 skyColor(vec3 d){
 float h=clamp(d.y,0.,1.);
 vec3 c=mix(uHorizon,uZenith,pow(h,.5));
 float s=max(dot(d,uSun),0.);
 return c+uSunCol*(pow(s,8.)*.16+pow(s,90.)*.22)+vec3(uFlash*.6);
}`;
const sky=new THREE.Mesh(new THREE.SphereGeometry(1500,32,16),new THREE.ShaderMaterial({
 uniforms:envU,side:THREE.BackSide,depthWrite:false,
 vertexShader:`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:SKY+`uniform float uTime,uStars,uStorm;uniform vec3 uCloud,uCloudDark;uniform sampler2D uDetail;varying vec3 vDir;
 float fbm(vec2 p){return texture2D(uDetail,p).a*.62+texture2D(uDetail,p*2.7+.37).a*.26+texture2D(uDetail,p*7.1+.11).a*.12;}
 void main(){vec3 d=normalize(vDir);vec3 c=skyColor(d);
  float s=max(dot(d,uSun),0.);
  c+=uSunCol*smoothstep(.99935,.99968,s)*4.;
  if(d.y>0.){
   if(uStars>0.){vec2 g=floor(d.xz/(d.y+.6)*260.);float h=fract(sin(dot(g,vec2(12.9898,78.233)))*43758.5453);
    c+=vec3(step(.9965,h))*uStars*smoothstep(.02,.2,d.y)*(.6+.4*sin(uTime*2.+h*90.));}
   vec2 p=d.xz/(d.y+.11)*.085+vec2(uTime*.0009,uTime*.0003);
   float n=fbm(p),cover=mix(.56,.34,uStorm);
   float cl=smoothstep(cover,cover+.16,n)*smoothstep(.004,.1,d.y);
   float shade=smoothstep(cover,cover+.3,fbm(p+uSun.xz*.014));
   vec3 cc=mix(uCloud,uCloudDark,shade)+uSunCol*pow(s,6.)*.35*(1.-shade)+vec3(uFlash);
   c=mix(c,cc,cl*.94);
  }
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`}));
sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky);

/* ---------- islands: one shape function for mesh, foam, walking and collisions ---------- */
/* which sea this page was loaded into. Each sea has its own islands, so sailing to another one reloads the page into it */
var SEA=(()=>{try{const m=/[?&]sea=(\d)/.exec(location.search);if(m)return Math.min(2,+m[1]);const o=sessionStorage.getItem('gt-sea');if(o!==null){sessionStorage.removeItem('gt-sea');return Math.min(2,+o||0);}const v=JSON.parse(localStorage.getItem('bb-save'));return Math.min(2,v&&v.sea||0);}catch(e){return 0;}})();
const PORT={name:'Port Haven',x:78,z:-52,r:40,h:11,s:5.2,port:true};
const CAY={name:'Cutlass Cay',x:1650,z:1500,r:30,h:6,s:1.9,tut:true,pal:1};
const ISL_SUN=[
 {name:'Skull Rock',x:105,z:175,r:52,h:27,s:1.3,pal:.28},
 {name:'Gull Cay',x:-175,z:-30,r:32,h:13,s:4.1,pal:1.25},
 {name:"Dead Man's Reach",x:20,z:-235,r:42,h:19,s:2.2,pal:.1},
 {name:'Coral Teeth',x:-135,z:210,r:36,h:16,s:3.3,pal:.4}];
/* the Ashen Deep: a sea of volcanoes */
const ISL_EMBER=[
 {name:'Mount Cinder',x:-150,z:-125,r:52,h:40,s:2.7,v:1,th:'ember',pal:0},
 {name:'Brimstone Cay',x:150,z:165,r:30,h:16,s:5.5,v:1,th:'ember',pal:0},
 {name:'The Obsidian Spires',x:-35,z:-295,r:40,h:24,s:1.1,th:'ember',pal:0},
 {name:'Slagwind Reef',x:-205,z:175,r:38,h:22,s:3.9,v:1,th:'ember',pal:0}];
/* the Black Tide: dead islands under a permanent storm */
const ISL_TIDE=[
 {name:'Gallows Hollow',x:175,z:-185,r:44,h:24,s:4.4,th:'tide',pal:0},
 {name:"Widow's Rest",x:-195,z:-35,r:30,h:12,s:2.4,th:'tide',pal:0},
 {name:'Bone Harbor',x:-25,z:230,r:40,h:18,s:3.1,th:'tide',pal:0},
 {name:'The Maelstrom Teeth',x:-175,z:-255,r:34,h:22,s:1.7,th:'tide',pal:0}];
/* the old sunlit sites (crypt, fort, hut, grave) are built on stand-in islands far off the map in the other seas, so they never show there */
const ISLANDS=[PORT,...(SEA===1?ISL_EMBER:SEA===2?ISL_TIDE:ISL_SUN),CAY];
const PH=SEA?{c:6,f:7,g:8}:{c:3,f:4,g:2};
if(SEA)[[ISL_SUN[2],9000],[ISL_SUN[3],9400],[ISL_SUN[1],9800]].forEach(([o,dx])=>ISLANDS.push(Object.assign({},o,{x:o.x+dx,z:o.z+9000,tut:true,ph:true})));
const coast=(is,a)=>is.r*(1+0.17*Math.sin(3*a+is.s)+0.09*Math.sin(5*a+is.s*2.7));
function groundBase(is,x,z){
 const dx=x-is.x,dz=z-is.z,a=Math.atan2(dz,dx),u=Math.hypot(dx,dz)/coast(is,a);
 if(u>=1) return -(u-1)*16;
 const beach=Math.min(1,(1-u)/0.18)*1.5;
 /* the port's hill sits behind the village so the streets and houses are level */
 const t=Math.max(0,1-(is.port?((dx-17)*(dx-17)+dz*dz)/289:Math.pow(u/.72,2)));
 const bump=1+0.22*Math.sin(x*0.13+is.s)*Math.cos(z*0.11)+0.09*Math.sin(x*0.31+z*0.27);
 if(is.v){ /* a volcano: a steep cone with a flat-floored crater for the lava lake */
  const cone=Math.pow(Math.max(0,1-u/.92),1.25)*(1+.1*Math.sin(x*.17+is.s)*Math.cos(z*.14)+.05*Math.sin(x*.33+z*.29));
  const w=Math.max(0,Math.min(1,(.22-u)/.1)),sm=w*w*(3-2*w),hh=is.h*cone;
  return beach+hh+(is.h*.5-hh)*sm;}
 return beach+is.h*Math.pow(t,1.6)*bump;
}
/* the Drowned Crypt stands on a levelled terrace; the hill is cut away behind it and blends back into the slope in front */
function groundHeight(is,x,z){
 let h=groundBase(is,x,z);
 for(const f of [is.flat,...(is.flats||[])]){if(!f)continue;
  const d=Math.hypot(x-f.x,z-f.z);if(d>=f.rOut||h<.5)continue;
  const t=d<=f.rIn?1:1-(d-f.rIn)/(f.rOut-f.rIn),w=t*t*(3-2*t);
  h=h+(f.y-h)*w;}
 return h;
}
ISLANDS[PH.c].flat={x:ISLANDS[PH.c].x,z:ISLANDS[PH.c].z+24,rIn:13.6,rOut:27,y:0};
ISLANDS[PH.c].flat.y=groundBase(ISLANDS[PH.c],ISLANDS[PH.c].flat.x,ISLANDS[PH.c].flat.z)-.35;
/* Barnacle Fort: a level hilltop on Coral Teeth. The plateau height is the hill's own height around the ring, so it reads as a mesa */
ISLANDS[PH.f].flat={x:ISLANDS[PH.f].x,z:ISLANDS[PH.f].z,rIn:17,rOut:26,y:0};
ISLANDS[PH.f].flat.y=(()=>{const is=ISLANDS[PH.f];let s=0;for(let k=0;k<12;k++){const a=k/12*Math.PI*2;s+=groundBase(is,is.x+Math.cos(a)*17,is.z+Math.sin(a)*17);}return Math.round(s/12*4)/4;})();
/* Perry's grave: a small levelled shelf on Gull Cay, picked from the gentlest grassy ground away from the wreck */
const GRAVE_SITE=(()=>{
 const is=ISLANDS[PH.g];let best=null;
 for(let a=.9;a<Math.PI*2-.9;a+=.05)for(let u=.46;u<=.74;u+=.04){
  const R=coast(is,a)*u,x=is.x+Math.cos(a)*R,z=is.z+Math.sin(a)*R,y=groundBase(is,x,z);
  if(y<2.6||y>6.8)continue;
  const sl=Math.abs(groundBase(is,x+2.5,z)-y)+Math.abs(groundBase(is,x,z+2.5)-y)+Math.abs(groundBase(is,x-2.5,z)-y)+Math.abs(groundBase(is,x,z-2.5)-y),sc=sl+Math.abs(y-4.2)*.15;
  if(!best||sc<best.sc)best={x,z,y,a,sc};
 }
 is.flat={x:best.x,z:best.z,rIn:3.8,rOut:10,y:best.y};
 return best;
})();
/* a small hut on Gull Cay, on its own levelled pad: the gentlest dry ground away from the grave, the wreck and the beach */
const HUT_SITE=(()=>{
 const is=ISLANDS[PH.g];let best=null;
 for(let a=.9;a<Math.PI*2-.9;a+=.05)for(let u=.42;u<=.66;u+=.03){
  const R=coast(is,a)*u,x=is.x+Math.cos(a)*R,z=is.z+Math.sin(a)*R,y=groundBase(is,x,z);
  if(y<3||y>6.5||Math.hypot(x-GRAVE_SITE.x,z-GRAVE_SITE.z)<20)continue;
  let sl=0;for(let k=0;k<8;k++){const b=k*.785;sl+=Math.abs(groundBase(is,x+Math.cos(b)*4.5,z+Math.sin(b)*4.5)-y);}
  const sc=sl;if(!best||sc<best.sc)best={x,z,y:Math.round(y*4)/4,a,sc};
 }
 (is.flats=is.flats||[]).push({x:best.x,z:best.z,rIn:5.6,rOut:11,y:best.y});
 return best;
})();
function shoreGap(x,z){
 let best=null;
 for(const is of ISLANDS){const dx=x-is.x,dz=z-is.z,a=Math.atan2(dz,dx),gap=Math.hypot(dx,dz)-coast(is,a);if(!best||gap<best.gap)best={gap,a,is};}
 return best;
}

/* ---------- ocean ---------- */
let seaAmp=1;
const WAVES=[[1,.35,61,.3],[.85,.6,37,.44],[.6,-.8,23,.24],[-.2,1,14,.12],[.9,.7,8,.05]].map(([x,z,L,A])=>{
 const l=Math.hypot(x,z),k=2*Math.PI/L;return {x:x/l,z:z/l,k,A,c:Math.sqrt(9.8/k)};});
function waveDisp(x,z,t){
 let dx=0,dy=0,dz=0;
 for(const w of WAVES){const p=w.k*(w.x*x+w.z*z-w.c*t),co=Math.cos(p),A=w.A*seaAmp;
  dx+=w.x*0.7*A*co;dz+=w.z*0.7*A*co;dy+=A*Math.sin(p);}
 return [dx,dy,dz];
}
function seaHeight(x,z,t){
 let px=x,pz=z,d;
 for(let i=0;i<3;i++){d=waveDisp(px,pz,t);px=x-d[0];pz=z-d[2];}
 return waveDisp(px,pz,t)[1];
}
const waveGLSL=WAVES.map(w=>`addWave(vec2(${w.x.toFixed(6)},${w.z.toFixed(6)}),${w.k.toFixed(6)},${w.A.toFixed(4)},${w.c.toFixed(6)},xz,fade,p,n);`).join('\n');
const waterU=Object.assign({uAmp:{value:1},uDeep:{value:C('#063a5c')},uLit:{value:C('#0d7286')},uShallow:{value:C('#35d0b8')},uSSS:{value:C('#2ee0b0')},
 uFoam:{value:C('#eef8f8')},uIsl:{value:Array.from({length:9},(_,k)=>ISLANDS[k]&&!ISLANDS[k].ph?new THREE.Vector4(ISLANDS[k].x,ISLANDS[k].z,ISLANDS[k].r,ISLANDS[k].s):new THREE.Vector4(1e5,1e5,1,0))},uFog:{value:FOG}},envU);
function makeGrid(seg,size){
 const g=new THREE.PlaneGeometry(2,2,seg,seg);g.rotateX(-Math.PI/2);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);
  p.setX(i,Math.sign(x)*(0.12*Math.abs(x)+0.88*Math.pow(Math.abs(x),2.6))*size);
  p.setZ(i,Math.sign(z)*(0.12*Math.abs(z)+0.88*Math.pow(Math.abs(z),2.6))*size);}
 return g;
}
const water=new THREE.Mesh(makeGrid(DT.water,1400),new THREE.ShaderMaterial({uniforms:waterU,
 vertexShader:`uniform float uTime,uAmp;varying vec3 vW;varying vec3 vN;varying float vH;
 void addWave(vec2 d,float k,float A,float c,vec2 xz,float fade,inout vec3 p,inout vec3 n){
  float ph=k*(dot(d,xz)-c*uTime),s=sin(ph),co=cos(ph);A*=fade*uAmp;
  p.x+=d.x*.7*A*co;p.z+=d.y*.7*A*co;p.y+=A*s;
  n.x-=d.x*k*A*co;n.z-=d.y*k*A*co;n.y-=.7*k*A*s;}
 void main(){
  vec3 p=(modelMatrix*vec4(position,1.)).xyz;vec2 xz=p.xz;
  float fade=1.-smoothstep(160.,520.,distance(xz,cameraPosition.xz));
  vec3 n=vec3(0,1,0);
  ${waveGLSL}
  vW=p;vN=n;vH=p.y;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:SKY+`uniform float uTime,uFog,uStorm,uAmp;uniform vec3 uDeep,uLit,uShallow,uSSS,uFoam,uCloud;uniform vec4 uIsl[9];uniform sampler2D uDetail;
 varying vec3 vW;varying vec3 vN;varying float vH;
 void main(){
  vec3 toEye=cameraPosition-vW;float dist=length(toEye);vec3 v=toEye/dist;
  vec2 p=vW.xz;float t=uTime;
  vec4 a=texture2D(uDetail,p*.047+vec2(t*.016,t*.009));
  vec4 b=texture2D(uDetail,p*.118+vec2(-t*.021,t*.034));
  vec4 c=texture2D(uDetail,p*.009+vec2(t*.004,-t*.003));
  vec2 slope=(a.rg-.5)*.75+(b.rg-.5)*.45+(c.rg-.5)*.3;
  float det=1.-smoothstep(120.,620.,dist)*.8;
  vec3 n=normalize(normalize(vN)+vec3(slope.x,0.,slope.y)*det*(1.+uStorm*.5));
  float fres=.02+.98*pow(1.-max(dot(n,v),0.),5.);
  vec3 r=reflect(-v,n);r.y=abs(r.y);
  vec3 body=mix(uDeep,uLit,clamp(vH/uAmp*.5+.35+dot(n,uSun)*.25-.12,0.,1.));
  /* light passing through wave crests */
  float back=pow(max(dot(v,-normalize(vec3(uSun.x,0.,uSun.z))),0.)*.75+.25,2.);
  body+=uSSS*smoothstep(-.1,1.1,vH/uAmp)*back*(.35+.65*max(1.-n.y,0.)*4.)*.34;
  float shore=1e5;
  for(int i=0;i<9;i++){vec2 d=p-uIsl[i].xy;float an=atan(d.y,d.x);
   float R=uIsl[i].z*(1.+.17*sin(3.*an+uIsl[i].w)+.09*sin(5.*an+uIsl[i].w*2.7));
   shore=min(shore,length(d)-R);}
  float sh=1.-smoothstep(-1.,24.,shore);
  body=mix(body,uShallow,sh*sh*.95);
  float caus=texture2D(uDetail,p*.09+slope*.12+vec2(t*.012)).b;
  body+=uShallow*smoothstep(.6,1.,caus)*sh*.28*(1.-uStorm);
  vec3 col=mix(body,skyColor(r),fres*.8);
  float spec=max(dot(r,uSun),0.);
  col+=uSunCol*(pow(spec,420.)*5.+pow(spec,60.)*.22)*(1.-uStorm*.8);
  float lace=texture2D(uDetail,p*.085+slope*.22+(c.rg-.5)*.9+vec2(t*.008,0.)).b*(.55+.9*b.a);
  float patchy=c.a;
  float crest=smoothstep(.62,1.05,vH/uAmp+(patchy-.5)*.7)*smoothstep(.35,.75,lace+uStorm*.2);
  float streak=smoothstep(.66,.86,patchy)*smoothstep(.7,.98,lace)*(.08+uStorm*.55);
  float surf=(1.-smoothstep(0.,3.6,shore))*smoothstep(.1,.6,lace+.45*sin(shore*2.2-t*2.1));
  surf=max(surf,(1.-smoothstep(3.,8.,shore))*smoothstep(.55,.95,lace)*(.5+.5*sin(shore*1.1-t*1.6)));
  float foam=clamp((crest*(.55+uStorm*.3)+streak)*det+surf,0.,1.);
  col=mix(col,uFoam*(.75+.25*max(dot(n,uSun),0.)),foam);
  float f=1.-exp(-uFog*uFog*dist*dist);
  gl_FragColor=vec4(mix(col,uHorizon+vec3(uFlash*.4),f),1.);
  #include <colorspace_fragment>
 }`}));
water.frustumCulled=false;scene.add(water);

/* ---------- time of day and weather ---------- */
const KEYS={
 day:  {zen:'#2a6fbb',hor:'#b6d6ea',sunc:'#ffe2ae',cl:'#ffffff',cd:'#93abc6',sunI:2.6,hs:'#d4e8ff',hg:'#5b6a66',hi:1.7,deep:'#063a5c',lit:'#0c7287',sh:'#35d3ba',sss:'#27d6a6',stars:0,el:.62},
 sunset:{zen:'#34447e',hor:'#f2a067',sunc:'#ff9a45',cl:'#ffc59a',cd:'#6d4f76',sunI:2.3,hs:'#ffc9a8',hg:'#4c4658',hi:1.35,deep:'#12304f',lit:'#1f5f73',sh:'#3fb6a2',sss:'#2fbf97',stars:.08,el:.14},
 night:{zen:'#050d24',hor:'#1c3458',sunc:'#8fb2e6',cl:'#2c3f63',cd:'#121c33',sunI:1.35,hs:'#7d9cd4',hg:'#263244',hi:1.55,deep:'#041526',lit:'#0a3148',sh:'#146a70',sss:'#0f6a63',stars:1,el:.5},
 storm:{zen:'#2b3643',hor:'#66757f',sunc:'#aebac4',cl:'#6e7b88',cd:'#2c343f',sunI:.8,hs:'#a7b7c6',hg:'#2c3438',hi:1.45,deep:'#0c2a36',lit:'#1d4f54',sh:'#2f8a80',sss:'#1f8a72',stars:0,el:.4}
};
for(const k in KEYS)for(const p in KEYS[k])if(typeof KEYS[k][p]==='string')KEYS[k][p]=C(KEYS[k][p]);
/* the look of each sea is a set of colour overrides on the same four skies; they are copied in place so the day cycle keeps working */
const LOOKS=[null,{
 day:  {zen:'#3b1a26',hor:'#ff9150',sunc:'#ffb066',cl:'#ff9a66',cd:'#5a2a22',sunI:2.2,hs:'#ffb27a',hg:'#5a2a1c',hi:1.5,deep:'#240a06',lit:'#7a2a10',sh:'#ff7a24',sss:'#ff9a30'},
 sunset:{zen:'#2a1226',hor:'#ff5a22',sunc:'#ff7a30',cl:'#ff7a4a',cd:'#401820',sunI:2,hs:'#ff9a6a',hg:'#4a2018',hi:1.3,deep:'#1a0604',lit:'#5a1a0a',sh:'#ff5a14',sss:'#ff7a20'},
 night:{zen:'#0c0610',hor:'#6a1c0e',sunc:'#ff6a30',cl:'#4a1c18',cd:'#1a0c10',sunI:1.1,hs:'#b0503a',hg:'#2a1210',hi:1.3,deep:'#120403',lit:'#3a0f08',sh:'#c03c10',sss:'#e05010',stars:.6},
 storm:{zen:'#241418',hor:'#7a3a2a',sunc:'#d08a60',cl:'#80504a',cd:'#2c1a1c',sunI:.8,hs:'#c08a70',hg:'#3a2018',hi:1.3,deep:'#1c0806',lit:'#552012',sh:'#d05a1c',sss:'#e07020'}},{
 day:  {zen:'#0d1822',hor:'#3a4e5a',sunc:'#9fb8c8',cl:'#4a5c6a',cd:'#141c24',sunI:.95,hs:'#8aa4b8',hg:'#2a3640',hi:1.9,deep:'#02080d',lit:'#0b2a36',sh:'#14605c',sss:'#0f7a6c',stars:0},
 sunset:{zen:'#0d1620',hor:'#3f525e',sunc:'#9ab0be',cl:'#445664',cd:'#121a22',sunI:.9,hs:'#7f98ac',hg:'#26323c',hi:1.8,deep:'#02070c',lit:'#0a2630',sh:'#125650',sss:'#0e6c60',stars:0},
 night:{zen:'#050a10',hor:'#1c2a34',sunc:'#6a88a0',cl:'#243240',cd:'#070c12',sunI:.7,hs:'#5a7488',hg:'#161e26',hi:1.5,deep:'#01050a',lit:'#071e28',sh:'#0e4442',sss:'#0b564c',stars:0},
 storm:{zen:'#0a121a',hor:'#2c3e48',sunc:'#88a4b8',cl:'#34444f',cd:'#0c1218',sunI:.85,hs:'#7a96aa',hg:'#222e38',hi:1.8,deep:'#01070c',lit:'#082630',sh:'#10504c',sss:'#0c5e54',stars:0}}];
const KEYS0={};for(const k in KEYS){KEYS0[k]={};for(const p in KEYS[k])KEYS0[k][p]=KEYS[k][p].isColor?KEYS[k][p].clone():KEYS[k][p];}
let curLook=-1;
function applySeaLook(n){
 if(n===curLook)return;curLook=n;const L=LOOKS[n];
 for(const k in KEYS)for(const p in KEYS[k]){const o=L&&L[k]&&L[k][p]!==undefined?L[k][p]:KEYS0[k][p];
  if(KEYS[k][p].isColor)KEYS[k][p].copy(typeof o==='string'?C(o):o);else KEYS[k][p]=o;}
}
const DAY=[[0,'day'],[.46,'day'],[.56,'sunset'],[.66,'night'],[.86,'night'],[.94,'sunset'],[1,'day']];
const env={day:.08,storm:0,night:0,flash:0,boltT:4};
function blend(a,b,t){const o={};for(const p in a)o[p]=a[p].isColor?a[p].clone().lerp(b[p],t):lerp(a[p],b[p],t);return o;}
function updateEnvironment(dt,stormTarget){
 applySeaLook(typeof CINE!=='undefined'&&CINE.look!==null?CINE.look:typeof LOBBY!=='undefined'&&(LOBBY.on||TUTW.on||PARTY.on)?0:SEA);
 env.day=(env.day+dt/540)%1;
 if(typeof CINE!=='undefined'&&CINE.calm)stormTarget=0;else if(typeof state!=='undefined'&&state.sea)stormTarget=Math.max(stormTarget,SEAS[state.sea].storm);
 env.storm+=clamp(stormTarget-env.storm,-dt*.12,dt*.12);
 let i=0;while(env.day>DAY[i+1][0])i++;
 const t=smooth(DAY[i][0],DAY[i+1][0],env.day);
 let k=blend(KEYS[DAY[i][1]],KEYS[DAY[i+1][1]],t);
 env.night=k.stars*(1-env.storm);
 if(env.storm>0)k=blend(k,KEYS.storm,env.storm);
 env.flash=Math.max(0,env.flash-dt*3.5);
 if(env.storm>.6){env.boltT-=dt;if(env.boltT<=0){env.boltT=rand(3,9);env.flash=1;thunderT=rand(.3,1.4);}}
 const az=1.4+Math.sin(env.day*Math.PI*2)*.5;
 sunDir.set(Math.sin(az)*Math.cos(k.el),Math.sin(k.el),Math.cos(az)*Math.cos(k.el));
 envU.uHorizon.value.copy(k.hor);envU.uZenith.value.copy(k.zen);envU.uSunCol.value.copy(k.sunc);
 envU.uCloud.value.copy(k.cl);envU.uCloudDark.value.copy(k.cd);envU.uStars.value=k.stars*(1-env.storm);
 envU.uStorm.value=env.storm;envU.uFlash.value=env.flash;
 waterU.uDeep.value.copy(k.deep);waterU.uLit.value.copy(k.lit);waterU.uShallow.value.copy(k.sh);waterU.uSSS.value.copy(k.sss);
 waterU.uFoam.value.copy(k.cl).lerp(KEYS.day.cl,.45);
 seaAmp=1+env.storm*.6;waterU.uAmp.value=seaAmp;
 sun.color.copy(k.sunc);sun.intensity=k.sunI+env.flash*3;
 hemi.color.copy(k.hs);hemi.groundColor.copy(k.hg);hemi.intensity=(k.hi+env.flash*2)*(DT.pbr?.85:1);
 scene.fog.color.copy(k.hor);scene.fog.density=FOG*(1+env.storm*1.6);waterU.uFog.value=scene.fog.density;
}
let thunderT=0;

/* ---------- post-processing: glow, gentle filmic shoulder, color and vignette ---------- */
const post=(function(){
 const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),sc=new THREE.Scene();
 quad.frustumCulled=false;sc.add(quad);
 const vs=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
 const mk=(fs,u)=>new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false});
 const bright=mk(`uniform sampler2D tMap;varying vec2 vUv;void main(){vec3 c=texture2D(tMap,vUv).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,1.7,l),1.);}`,{tMap:{value:null}});
 const blur=mk(`uniform sampler2D tMap;uniform vec2 uStep;varying vec2 vUv;void main(){
   vec3 c=texture2D(tMap,vUv).rgb*.227;
   c+=(texture2D(tMap,vUv+uStep*1.385).rgb+texture2D(tMap,vUv-uStep*1.385).rgb)*.316;
   c+=(texture2D(tMap,vUv+uStep*3.23).rgb+texture2D(tMap,vUv-uStep*3.23).rgb)*.07;
   gl_FragColor=vec4(c,1.);}`,{tMap:{value:null},uStep:{value:new THREE.Vector2()}});
 const comp=mk(`uniform sampler2D tMap,tGlow,tAO;uniform float uHurt,uUnder,uScope,uTime,uAspect,uGrade,uAOk;varying vec2 vUv;
  void main(){vec2 uv=vUv;if(uUnder>0.)uv+=vec2(sin(uv.y*30.+uTime*3.),cos(uv.x*26.+uTime*2.6))*.004*uUnder;
   vec3 c=texture2D(tMap,uv).rgb*mix(1.,texture2D(tAO,uv).r,uAOk)+texture2D(tGlow,uv).rgb*.75;
   if(uGrade<.5){vec3 over=max(c-.78,0.);c=min(c,vec3(.78))+.22*(1.-exp(-over/.22));
    float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,1.12),0.);}
   else{ /* filmic curve with a little more contrast, warm lights and cool shadows */
    vec3 x=c*(1.0+.06*uGrade);c=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
    float l=dot(c,vec3(.2126,.7152,.0722));
    c=mix(c,c*c*(3.-2.*c),.08*uGrade);c+=.012*(1.-c);
    c*=mix(vec3(.95,.99,1.05),vec3(1.05,1.01,.94),smoothstep(.15,.75,l));
    l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,1.1+.03*uGrade),0.);}
   vec2 q=vUv-.5;float d=dot(q,q);
   c*=1.-smoothstep(.12,.55,d)*.38;
   c=mix(c,c*vec3(.35,.8,.9)+vec3(0.,.03,.05),uUnder);
   c=mix(c,vec3(.45,0.,0.),uHurt*smoothstep(.04,.4,d));
   if(uScope>0.){float r=length(q*vec2(uAspect,1.));c*=mix(1.,1.-smoothstep(.42,.445,r),uScope);}
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`,{tMap:{value:null},tGlow:{value:null},tAO:{value:null},uHurt:{value:0},uUnder:{value:0},uScope:{value:0},uTime:{value:0},uAspect:{value:1},uGrade:{value:DT.grade},uAOk:{value:0}});
 /* contact shadows: a half-size normal and depth pass, then screen-space ambient occlusion, blurred, multiplied into the picture */
 const aoN=DT.ao?[0,10,14,20][DT.ao]:0,nmat=new THREE.MeshNormalMaterial({side:THREE.DoubleSide});
 const aoM=DT.ao?mk(`uniform sampler2D tN,tD;uniform mat4 uProj,uInv;uniform float uRad;varying vec2 vUv;
  vec3 vp(vec2 uv,float d){vec4 c=uInv*vec4(uv*2.-1.,d*2.-1.,1.);return c.xyz/c.w;}
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  void main(){float d=texture2D(tD,vUv).r;if(d>=.99999){gl_FragColor=vec4(1.);return;}
   vec3 P=vp(vUv,d),N=normalize(texture2D(tN,vUv).xyz*2.-1.);
   vec3 T=normalize(abs(N.y)<.9?cross(N,vec3(0.,1.,0.)):cross(N,vec3(1.,0.,0.))),B=cross(N,T);
   float rot=ign(gl_FragCoord.xy)*6.2831,occ=0.,fade=1.-smoothstep(30.,70.,-P.z);
   for(int i=0;i<${aoN};i++){float fi=(float(i)+.5)/${aoN}.,a=rot+fi*11.7,h=sqrt(fi),r=uRad*mix(.2,1.,fract(fi*5.3+ign(gl_FragCoord.yx)));
    vec3 s=P+(T*cos(a)*h+B*sin(a)*h+N*sqrt(1.-h*h))*r;
    vec4 q=uProj*vec4(s,1.);vec2 uv=q.xy/q.w*.5+.5;float d2=texture2D(tD,uv).r;
    if(d2>=.99999)continue;float z2=vp(uv,d2).z;
    occ+=step(s.z+.04,z2)*smoothstep(0.,1.,uRad/max(abs(P.z-z2),.001));}
   float ao=1.-occ/${aoN}.*.95*fade;gl_FragColor=vec4(vec3(clamp(ao,0.,1.)),1.);}`,{tN:{value:null},tD:{value:null},uProj:{value:new THREE.Matrix4()},uInv:{value:new THREE.Matrix4()},uRad:{value:.8}}):null;
 const aoB=DT.ao?mk(`uniform sampler2D tMap,tD;uniform vec2 uStep;varying vec2 vUv;
  void main(){float d0=texture2D(tD,vUv).r,s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 u=vUv+uStep*float(i);float d=texture2D(tD,u).r,k=exp(-abs(d-d0)*9000.)*(1.-abs(float(i))*.12);s+=texture2D(tMap,u).r*k;w+=k;}
   gl_FragColor=vec4(vec3(s/max(w,.0001)),1.);}`,{tMap:{value:null},tD:{value:null},uStep:{value:new THREE.Vector2()}}):null;
 let main=null,a=null,b=null,nd=null,ao1=null,ao2=null;
 const opts={type:THREE.HalfFloatType,depthBuffer:false};
 function resize(w,h){
  if(main){main.dispose();a.dispose();b.dispose();}
  main=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:DT.msaa});
  a=new THREE.WebGLRenderTarget(w>>2||1,h>>2||1,opts);b=a.clone();
  comp.uniforms.uAspect.value=w/h;
  if(nd){nd.depthTexture.dispose();nd.dispose();ao1.dispose();ao2.dispose();nd=ao1=ao2=null;}
  if(DT.ao){const s=DT.ao>=3?1:.5,aw=Math.max(1,Math.round(w*s)),ah=Math.max(1,Math.round(h*s));
   nd=new THREE.WebGLRenderTarget(aw,ah,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthTexture:new THREE.DepthTexture(aw,ah)});
   ao1=new THREE.WebGLRenderTarget(aw,ah,{depthBuffer:false});ao2=ao1.clone();}
 }
 const hide=[];
 function aoPass(){
  hide.length=0;
  scene.traverseVisible(o=>{const m=o.material;
   if(o.isPoints||o.isSprite||o.isLine||o.userData.noAO||(o.isMesh&&m&&(Array.isArray(m)?m[0].transparent:(m.isShaderMaterial||m.transparent||m.isMeshBasicMaterial&&!m.vertexColors))))hide.push(o);});
  for(const o of hide)o.visible=false;
  const fogOn=scene.fog;scene.fog=null;scene.overrideMaterial=nmat;
  renderer.setRenderTarget(nd);renderer.setClearColor(0x8080ff,1);renderer.clear();renderer.render(scene,camera);
  scene.overrideMaterial=null;scene.fog=fogOn;for(const o of hide)o.visible=true;
  aoM.uniforms.tN.value=nd.texture;aoM.uniforms.tD.value=nd.depthTexture;aoM.uniforms.uProj.value.copy(camera.projectionMatrix);aoM.uniforms.uInv.value.copy(camera.projectionMatrixInverse);
  aoM.uniforms.uRad.value=[0,.7,.85,1.0][DT.ao];pass(aoM,ao1);
  for(const k of [0,1]){aoB.uniforms.tD.value=nd.depthTexture;aoB.uniforms.tMap.value=k?ao2.texture:ao1.texture;
   aoB.uniforms.uStep.value.set(k?0:1/ao1.width,k?1/ao1.height:0);pass(aoB,k?ao1:ao2);}
  comp.uniforms.tAO.value=ao1.texture;comp.uniforms.uAOk.value=1;
 }
 function pass(m,target){quad.material=m;renderer.setRenderTarget(target);renderer.render(sc,cam);}
 function render(){
  const clr=new THREE.Color();renderer.getClearColor(clr);const ca=renderer.getClearAlpha();
  if(DT.ao&&nd){aoPass();renderer.setClearColor(clr,ca);}
  renderer.setRenderTarget(main);renderer.render(scene,camera);
  bright.uniforms.tMap.value=main.texture;pass(bright,a);
  for(let i=1;i<=2;i++){
   blur.uniforms.tMap.value=a.texture;blur.uniforms.uStep.value.set(i/a.width,0);pass(blur,b);
   blur.uniforms.tMap.value=b.texture;blur.uniforms.uStep.value.set(0,i/a.height);pass(blur,a);
  }
  comp.uniforms.tMap.value=main.texture;comp.uniforms.tGlow.value=a.texture;pass(comp,null);
 }
 return {resize,render,u:comp.uniforms};
})();
