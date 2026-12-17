'use strict';
/* sound: everything is synthesized, so the game stays small. A compressor and a shared room reverb glue it together. */
let ac=null,sfxBus=null,musicBus=null,ambGain=null,windGain=null,lapGain=null,noiseBuf=null,verbIn=null;
const sound={on:true,music:true,note:0,next:0,nextCreak:0,nextGull:0};
function initSound(){
 if(ac){ac.resume();return;}
 try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
 const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.knee.value=12;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.22;comp.connect(ac.destination);
 sfxBus=ac.createGain();sfxBus.connect(comp);musicBus=ac.createGain();musicBus.gain.value=.5;musicBus.connect(comp);
 noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseBuf.getChannelData(0);let last=0;
 for(let i=0;i<d.length;i++){last=last*.6+(Math.random()*2-1)*.4;d[i]=last*1.6;}
 /* a room-sized reverb from decaying noise */
 const len=Math.floor(ac.sampleRate*2.2),imp=ac.createBuffer(2,len,ac.sampleRate);
 for(let c=0;c<2;c++){const ch=imp.getChannelData(c);for(let i=0;i<len;i++)ch[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6);}
 const cv=ac.createConvolver();cv.buffer=imp;verbIn=ac.createGain();verbIn.gain.value=1;const vo=ac.createGain();vo.gain.value=.5;verbIn.connect(cv);cv.connect(vo);vo.connect(sfxBus);
 const loop=(freq,type,lfo)=>{const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;s.loop=true;f.type=type;f.frequency.value=freq;g.gain.value=0;s.connect(f);f.connect(g);g.connect(sfxBus);s.start();
  if(lfo){const o=ac.createOscillator(),og=ac.createGain();o.frequency.value=lfo;og.gain.value=freq*.35;o.connect(og);og.connect(f.frequency);o.start();}return g;};
 ambGain=loop(420,'lowpass',.11);windGain=loop(900,'bandpass',.07);lapGain=loop(170,'lowpass',.23);
}
function noise(dur,freq,vol,type='lowpass',delay=0,rev=0,q=.8,sweep=1){
 if(!ac||!sound.on||vol<.005)return;
 const t=ac.currentTime+delay,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
 s.buffer=noiseBuf;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(freq,t);if(sweep!==1)f.frequency.exponentialRampToValueAtTime(Math.max(40,freq*sweep),t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.004);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 s.connect(f);f.connect(g);g.connect(sfxBus);if(rev&&verbIn){const r=ac.createGain();r.gain.value=rev;g.connect(r);r.connect(verbIn);}
 s.start(t,Math.random());s.stop(t+dur+.02);
}
function tone(freq,dur,vol,type='triangle',delay=0,bus=sfxBus,slide=1,rev=0,cut=0){
 if(!ac||!sound.on||!bus)return;
 const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);
 if(slide!==1)o.frequency.exponentialRampToValueAtTime(Math.max(20,freq*slide),t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 let out=g;if(cut){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;o.connect(f);f.connect(g);}else o.connect(g);
 g.connect(bus);if(rev&&verbIn&&bus===sfxBus){const r=ac.createGain();r.gain.value=rev;g.connect(r);r.connect(verbIn);}
 o.start(t);o.stop(t+dur+.05);
}
/* a drum-like body hit run through a waveshaper, so big impacts have weight and grit */
let driveCurves={};
function thump(freq,dur,vol,delay=0,drive=4,slide=.4){
 if(!ac||!sound.on||!sfxBus)return;
 const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain(),w=ac.createWaveShaper();
 if(!driveCurves[drive]){const c=new Float32Array(512);for(let i=0;i<512;i++){const x=i/256-1;c[i]=Math.tanh(x*drive)/Math.tanh(drive);}driveCurves[drive]=c;}
 w.curve=driveCurves[drive];o.type='sine';o.frequency.setValueAtTime(freq*1.7,t);o.frequency.exponentialRampToValueAtTime(Math.max(18,freq*slide),t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 o.connect(w);w.connect(g);g.connect(sfxBus);if(verbIn){const r=ac.createGain();r.gain.value=.25;g.connect(r);r.connect(verbIn);}
 o.start(t);o.stop(t+dur+.05);
}
const vary=(a=.06)=>1+(Math.random()*2-1)*a;
/* what are the boots on? */
function surface(){
 try{
  if(pc.mode==='deck'||pc.mode==='helm'||pc.mode==='board')return 'wood';
  if(pc.mode==='land'){if(typeof insideOf==='function'&&insideOf(pc.pos.x,pc.pos.z))return 'wood';
   if(pc.pos.x>DOCK.x0&&pc.pos.x<DOCK.x1&&Math.abs(pc.pos.z-DOCK.z)<DOCK.half+.5&&pc.pos.y>DOCK.y-.4)return 'wood';
   return pc.pos.y<2.4?'sand':'grass';}
 }catch(e){}
 return 'sand';
}
const sfx={
 cannon:v=>{
  noise(.04,4200,.7*v,'highpass');
  noise(.18,1800,.5*v,'bandpass',0,.1,.8,.4);
  thump(88*vary(),.8,.95*v,0,6,.3);
  thump(44,1.1,.7*v,.01,2,.55);
  noise(.35,240,1.0*v,'lowpass',.02,.2,.7,.4);
  noise(2.1,300*vary(),1.0*v,'lowpass',.05,.45,.7,.3);
  noise(1.4,200,.4*v,'lowpass',.45,.6);
  tone(120,.35,.12*v,'sawtooth',.06,sfxBus,.5,.2,500);
  noise(.25,520,.2*v,'bandpass',.18,.1,2.2,.5);
 },
 splash:v=>{noise(.2,1400,.55*v,'lowpass',0,.15);noise(.9,2800,.4*v,'bandpass',.03,.25,.9,.25);noise(.5,700,.3*v,'lowpass',.1,.2);},
 hit:v=>{
  noise(.05,5200,.7*v,'highpass');
  thump(70*vary(),.7,.9*v,0,8,.25);
  noise(.8,900,1.0*v,'lowpass',0,.4,.7,.2);
  noise(.5,2400,.5*v,'bandpass',.02,.2,.9,.25);
  tone(150*vary(),.3,.25*v,'sawtooth',0,sfxBus,.35,.1,800);
  for(let i=0;i<9;i++)noise(.04+Math.random()*.05,1400+Math.random()*3200,.3*v,'bandpass',.06+Math.random()*.55,.08,3);
  for(let i=0;i<4;i++)tone(260+Math.random()*320,.06,.14*v,'square',.1+i*.11+Math.random()*.1,sfxBus,.5,0,1600);
  noise(1.3,260,.35*v,'lowpass',.15,.55);
 },
 gun:v=>{noise(.05,4000,.8*v,'highpass');noise(.12,2200,.55*v,'bandpass',0,.1,.8,.4);thump(150*vary(),.25,.6*v,0,5,.4);noise(.8,600,.55*v,'lowpass',.01,.4,.7,.35);noise(.5,300,.25*v,'lowpass',.15,.5);},
 swish:()=>{noise(.2,600*vary(.2),.34,'bandpass',0,0,1.5,3.6);tone(900*vary(.2),.12,.04,'sine',0,sfxBus,2.2);},
 coin:()=>{const f=1760*vary(.03);tone(f,.35,.12,'sine');tone(f*2.76,.2,.05,'sine');tone(f*1.5,.3,.08,'sine',.07);},
 chest:()=>{noise(.35,500,.3,'bandpass',0,0,2,2.5);[523,659,784,1047,1319].forEach((f,i)=>{tone(f,.9,.12,'sine',.18+i*.08,sfxBus,1,.25);tone(f*2,.5,.04,'sine',.18+i*.08);});},
 step:(k)=>{k=k||surface();
  if(k==='wood'){noise(.09,420,.34,'bandpass',0,.05,1.4);tone(105*vary(.12),.09,.22,'triangle');}
  else if(k==='sand'){noise(.14,1100,.16,'lowpass',0,0,.6,.5);}
  else {noise(.1,3000*vary(.2),.1,'highpass');noise(.08,500,.08,'lowpass');}},
 wood:()=>{noise(.12,900*vary(.15),.5,'bandpass',0,.08,1.6);thump(170*vary(.1),.14,.4,0,3,.6);noise(.03,3800,.2,'highpass');},
 dig:()=>{noise(.3,900,.4,'lowpass',0,0,.7,.5);noise(.1,2400,.18,'highpass',.1);},
 bell:()=>{for(const d of [0,.6]){for(const [m,vv] of [[1,.22],[2.01,.1],[2.76,.07],[5.4,.035]])tone(660*m,1.9,vv,'sine',d,sfxBus,1,.3);noise(.04,3000,.2,'highpass',d);}},
 horn:()=>{tone(116,1.8,.17,'sawtooth',0,sfxBus,1.04,.3,700);tone(174,1.8,.12,'sawtooth',.28,sfxBus,1.03,.3,800);tone(87,2,.1,'sawtooth',0,sfxBus,1,.3,400);},
 hurt:()=>{tone(170*vary(),.26,.32,'sawtooth',0,sfxBus,.55,0,900);noise(.1,500,.2,'lowpass');},
 thunder:()=>{noise(3,200,1.3,'lowpass',0,.5,.7,.35);noise(1.6,500,.55,'lowpass',.18,.5,.7,.4);tone(40,2.4,.5,'sine',.05,sfxBus,.7);},
 creak:()=>{const f=210*vary(.4),t=.5+Math.random()*.5;tone(f,t,.07,'sawtooth',0,sfxBus,1.5+Math.random()*.4,.2,520);tone(f*1.01,t,.05,'sawtooth',.01,sfxBus,1.4,0,420);},
 clash:()=>{noise(.03,4800,.6,'highpass');for(const [m,v] of [[1,.2],[2.32,.12],[3.7,.08],[5.1,.05]])tone(1100*vary(.04)*m,.7,v,'sine',0,sfxBus,1,.25);thump(240,.1,.3,0,2,.7);},
 bone:()=>{noise(.06,2600,.5,'bandpass',0,.05,2);for(let i=0;i<4;i++)tone(700+Math.random()*900,.05,.12,'square',i*.025,sfxBus,.7,0,2400);thump(120,.1,.35,0,2,.6);},
 rope:()=>{noise(.35,1200,.16,'bandpass',0,.1,1.8,.5);},
 sail:()=>{noise(.5,500,.2,'lowpass',0,.1,.7,2);},
 quack:(v=1)=>{const f=300*vary(.12);for(let i=0;i<2;i++){const d=i*.17;tone(f*(1-i*.1),.14,.17*v,'sawtooth',d,sfxBus,.72,.1,1400);tone(f*2.04,.1,.05*v,'square',d,sfxBus,.7,0,1700);noise(.09,1100,.05*v,'bandpass',d,.05,2.5);}},
 gull:()=>{const f=1500*vary(.15);for(let i=0;i<2+Math.floor(Math.random()*2);i++){const d=i*.22;tone(f,.2,.04,'sine',d,sfxBus,1.6,.3);tone(f*1.5,.2,.02,'sine',d,sfxBus,1.4);}}
};
/* An original sea shanty feel, written for this game. Day: a 6/8 jig for fiddle, squeezebox and stomping drums in D dorian.
   Fight: a driving D minor gallop with war drums, a growling bass and brass stabs. Nothing is borrowed. */
const f_=m=>440*Math.pow(2,(m-69)/12);
/* [midi, length in eighth notes]; every bar adds up to 6 */
const JIG_A=[[74,2],[77,1],[76,1],[74,2], [72,2],[74,1],[72,1],[69,2], [67,2],[69,1],[72,1],[69,2], [65,3],[62,3]];
const JIG_B=[[69,2],[72,1],[74,1],[76,2], [77,2],[76,1],[74,1],[72,2], [74,2],[72,1],[69,1],[67,2], [69,5],[0,1]];
const JIG=[...JIG_A,...JIG_B].reduce((a,[n,l])=>{a.push([n,l]);return a;},[]);
const JIG_ROOT=[38,36,43,38, 38,36,43,33];                 /* D C G D | D C G A */
const JIG_CH=[[3,7],[4,7],[3,7],[3,7],[3,7],[4,7],[3,7],[4,7]];
const GAL_ROOT=[38,38,34,36, 38,38,41,33];                 /* D D Bb C | D D F A */
const GAL=[[74,0,77,0,81,0,77,0, 76,0,74,0,72,0,69,0], [74,0,77,0,81,0,84,0, 83,0,81,0,77,0,74,0], [72,0,75,0,79,0,75,0, 74,0,72,0,70,0,67,0], [69,0,72,0,76,0,81,0, 80,0,76,0,72,0,69,0]];
function fiddle(f,dur,vol,delay,rev=.25){
 if(!ac||!sound.on)return;
 const t=ac.currentTime+delay,g=ac.createGain(),fl=ac.createBiquadFilter(),bp=ac.createBiquadFilter(),lfo=ac.createOscillator(),lg=ac.createGain();
 fl.type='lowpass';fl.frequency.setValueAtTime(1500,t);fl.frequency.linearRampToValueAtTime(3600,t+.08);fl.Q.value=2;
 bp.type='peaking';bp.frequency.value=1400;bp.gain.value=6;bp.Q.value=1.2;
 lfo.frequency.value=5.4;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*.012,t+Math.min(.25,dur*.6));lfo.connect(lg);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.035);g.gain.setValueAtTime(vol*.9,t+Math.max(.04,dur-.09));g.gain.exponentialRampToValueAtTime(.001,t+dur);
 for(const c of [-7,6]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=c;lg.connect(o.frequency);o.connect(fl);o.start(t);o.stop(t+dur+.06);}
 lfo.start(t);lfo.stop(t+dur+.06);
 fl.connect(bp);bp.connect(g);g.connect(musicBus);if(rev&&verbIn){const r=ac.createGain();r.gain.value=rev;g.connect(r);r.connect(verbIn);}
}
function squeeze(notes,dur,vol,delay){            /* a squeezebox chord with a bellows swell */
 if(!ac||!sound.on)return;
 const t=ac.currentTime+delay,g=ac.createGain(),fl=ac.createBiquadFilter(),trem=ac.createOscillator(),tg=ac.createGain();
 fl.type='lowpass';fl.frequency.value=1500;fl.Q.value=1.4;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+dur*.25);g.gain.linearRampToValueAtTime(vol*.7,t+dur*.8);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 trem.frequency.value=6;tg.gain.value=vol*.15;trem.connect(tg);tg.connect(g.gain);
 for(const m of notes)for(const [ty,dt] of [['sawtooth',-5],['square',5]]){const o=ac.createOscillator();o.type=ty;o.frequency.value=f_(m);o.detune.value=dt;const og=ac.createGain();og.gain.value=ty==='square'?.5:1;o.connect(og);og.connect(fl);o.start(t);o.stop(t+dur+.05);}
 fl.connect(g);g.connect(musicBus);trem.start(t);trem.stop(t+dur+.05);
}
function stringBass(f,dur,vol,delay,grit=false){
 if(!ac||!sound.on)return;
 const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain(),fl=ac.createBiquadFilter();
 o.type=grit?'sawtooth':'triangle';o.frequency.value=f;fl.type='lowpass';fl.frequency.setValueAtTime(grit?900:600,t);fl.frequency.exponentialRampToValueAtTime(180,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 o.connect(fl);fl.connect(g);g.connect(musicBus);o.start(t);o.stop(t+dur+.05);
}
function brass(notes,dur,vol,delay){
 if(!ac||!sound.on)return;
 const t=ac.currentTime+delay,g=ac.createGain(),fl=ac.createBiquadFilter();
 fl.type='lowpass';fl.frequency.setValueAtTime(500,t);fl.frequency.linearRampToValueAtTime(1900,t+.07);fl.frequency.exponentialRampToValueAtTime(700,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.05);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 for(const m of notes){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=f_(m);o.connect(fl);o.start(t);o.stop(t+dur+.05);}
 fl.connect(g);g.connect(musicBus);if(verbIn){const r=ac.createGain();r.gain.value=.2;g.connect(r);r.connect(verbIn);}
}
const mdrum=(d,kind,v=1)=>{
 if(!ac||!sound.on)return;
 if(kind==='kick'){const t=ac.currentTime+d,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.16);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.55*v,t+.005);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);g.connect(musicBus);o.start(t);o.stop(t+.35);}
 else if(kind==='war'){const t=ac.currentTime+d,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(48,t+.5);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.8*v,t+.006);g.gain.exponentialRampToValueAtTime(.001,t+.7);o.connect(g);g.connect(musicBus);o.start(t);o.stop(t+.75);
   if(verbIn){const r=ac.createGain();r.gain.value=.3;g.connect(r);r.connect(verbIn);}}
 else if(kind==='snare'){noise(.14,2200,.2*v,'bandpass',d,.1,.9);}
 else if(kind==='stomp'){noise(.09,300,.5*v,'lowpass',d);tone(95,.1,.3*v,'sine',d,musicBus,.5);}
 else if(kind==='clap'){noise(.05,1800,.22*v,'bandpass',d,.05,1.4);noise(.05,1800,.15*v,'bandpass',d+.012,.05,1.4);}
};
const JIGN=(()=>{const out=[];let p=0;for(const [n,l] of JIG){out.push({p,n,l});p+=l;}return out;})();   /* positions in eighth notes across 8 bars (48) */
function updateMusic(tense){
 if(!ac||!sound.on)return;
 /* sea life */
 if(ac.currentTime>sound.nextCreak){sound.nextCreak=ac.currentTime+3+Math.random()*7;if(mode==='play')sfx.creak();}
 if(ac.currentTime>sound.nextGull){sound.nextGull=ac.currentTime+9+Math.random()*16;if(mode==='play'&&!tense&&env&&env.storm<.3)sfx.gull();}
 if(!sound.music)return;
 /* each sea has its own key and pace; the Black Tide is low and slow. The ending gets a slow anthem after the storm breaks */
 const cine=typeof CINE!=='undefined'&&CINE.on,party=(typeof LOBBY!=='undefined'&&LOBBY.on)||(typeof PARTY!=='undefined'&&PARTY.on);
 const sea=party||typeof SEA==='undefined'?0:SEA,K=cine?0:[0,-2,-5][sea]||0,slow=[1,1.06,1.14][sea]||1,T=m=>f_(m+K);
 if(cine){if(CINE.t<16.5){sound.next=ac.currentTime+.1;sound.note=0;return;}tense=false;}
 const step=cine?.3:(tense?.145:.2)*slow;
 if(sound.next<ac.currentTime)sound.next=ac.currentTime+.05;
 while(sound.next<ac.currentTime+.3){
  const d=sound.next-ac.currentTime,i=sound.note++;
  if(cine){
   const s=i%6,bar=Math.floor(i/6)%8,pos=i%48,note=JIGN.find(q=>q.p===pos),r=JIG_ROOT[bar],fade=Math.min(1,(CINE.t-16.5)/4);
   if(note&&note.n)fiddle(f_(note.n+12),note.l*step*.98,.06*fade,d,.4);
   if(s===0){stringBass(f_(r),step*5.5,.2*fade,d);brass([r+12,r+12+JIG_CH[bar][0],r+19],step*5.6,.06*fade,d);mdrum(d,'kick',.5*fade);}
   if(s===3)squeeze([r+12+JIG_CH[bar][0],r+19,r+24],step*2.8,.04*fade,d);
  }else if(tense){
   /* gallop: 16 eighth notes to a bar, 8 bars */
   const s=i%16,bar=Math.floor(i/16)%8,r=GAL_ROOT[bar],run=GAL[bar%4],n=run[s];
   if(s%2===0||s===15)stringBass(T(r),step*1.7,.2,d,true);
   if(s===0||s===3||s===8||s===11)mdrum(d,'war',s===0?1.1:.8);
   if(s===4||s===12){mdrum(d,'snare',1.4);if(sea!==2)mdrum(d,'clap',1);}
   if(s%4===2)mdrum(d,'stomp',.6);
   if(n&&bar>=2)fiddle(T(n),step*1.9,.085,d,sea===2?.4:.18);
   if(s===0&&(bar%2===0))brass([r+12+K,r+19+K,r+24+K],step*6,sea?.09:.075,d);
   if(s===8&&bar%4===3)brass([r+15+K,r+19+K,r+22+K],step*3,.07,d);
  }else{
   /* jig: 6 eighth notes to a bar, 8 bars, repeating with the fiddle an octave up on the second time round */
   const s=i%6,bar=Math.floor(i/6)%8,lap=Math.floor(i/48),pos=i%48,note=JIGN.find(q=>q.p===pos),r=JIG_ROOT[bar];
   if(note&&note.n&&!(lap%4===3))fiddle(T(note.n+(lap%2?12:0)),note.l*step*.96,lap%2?.05:.06,d,sea===2?.45:.25);
   if(s===0)stringBass(T(r),step*2.6,.22,d);
   if(s===3)stringBass(T(r+7),step*2.2,.16,d);
   if(s===0||s===3){mdrum(d,s===0?'kick':'stomp',s===0?.9:.7);}
   if((s===1||s===4)&&sea!==2)mdrum(d,'clap',.8);
   if(s===0&&lap%2===1)squeeze([r+12+JIG_CH[bar][0],r+12+JIG_CH[bar][1],r+24].map(x=>x+K),step*5.6,.05,d);
   if(s===3&&lap%2===1)squeeze([r+12+JIG_CH[bar][0]+K],step*2.6,.035,d);
  }
  sound.next+=step;
 }
}
