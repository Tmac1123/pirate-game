'use strict';
/* small things around the game: the death screen, lesson replay, the feedback note, what is new in the shops */
const BUILD='Marrowtide 1.0';
const ERRLOG=[];
addEventListener('error',e=>{ERRLOG.push((e.message||'error')+' @'+String(e.filename||'').split('/').pop()+':'+(e.lineno||0));if(ERRLOG.length>6)ERRLOG.shift();});

/* ---------- the death screen ---------- */
const TIPS={
 general:['Hold C, or the middle mouse button, to slow time and line up a broadside.','Repair at the Shipwright between waves. A full hull is a free life.','Fire the side that faces the enemy: Q for the left guns, E for the right.','A ship that sits still is easy to hit. Keep her moving and keep your broadside to them.','Plating takes a fifth off every hit you take.','The carpenter patches holes while you fight. Hire him once you reach wave 4.','The chart (M) shows the islands, and the chests left on each.','Leaving the wheel drops anchor. Go back to the helm before the next wave starts.'],
 kraken:['The Kraken reaches from the water on every side. Keep sailing rather than trading shots at a standstill.'],
 levi:['The Leviathan hits hardest when you are close and slow. Keep your distance and keep moving.'],
 golem:['The Colossus slams the sea in a ring. When the ring turns red, sail out of it, then hit the glowing core while it kneels.'],
 shockwave:['The Colossus slams the sea in a ring. When the ring turns red, sail out of it.'],
 dragonfire:['The Drake breathes along a lane. When the red lane appears, turn out of it, then shoot its head when it lands.'],
 lightning:['Lightning marks the water first. Keep moving and never sit in a glowing ring.'],
 aground:['You ran aground. Watch the chart (M), and steer wide of the shallows around the islands.'],
 broadside:['Bring plating before the late waves, and hire a gunner so your guns reload faster.']
};
function overScreen(cause){
 const own=TIPS[cause]||[],pool=own.length&&Math.random()<.6?own:TIPS.general,tip=pool[Math.floor(Math.random()*pool.length)];
 $('overText').textContent='You cleared '+state.wave+(state.wave===1?' wave':' waves')+' of '+SEAS[state.sea].name+' and sank '+state.sunk+(state.sunk===1?' ship.':' ships.')+(state.coins>0?' The sea takes '+Math.floor(state.coins*LOSS)+' of your '+state.coins+' coins.':'');
 $('overTip').textContent=tip;
 $('overStats').innerHTML='';
 for(const [k,v] of [['Waves',state.wave+' / '+finalWave()],['Ships sunk',state.sunk],['Chests',state.chests],['Coins',state.coins]]){const d=document.createElement('div');d.innerHTML='<b></b><small></small>';d.firstChild.textContent=v;d.lastChild.textContent=k;$('overStats').append(d);}
}

/* ---------- replay the lessons ---------- */
function replayLessons(){
 if(PARTY.on)return toast('Not during a party');
 save();startTutorial('replay');
}

/* ---------- feedback ---------- */
let fbBack='title';
function openFeedback(){fbBack=mode;$('fbText').value='';$('fbState').textContent='';setMode('feedback');setTimeout(()=>$('fbText').focus(),50);}
function feedbackReport(){
 const lines=[BUILD,new Date().toString(),navigator.userAgent,innerWidth+'x'+innerHeight+' dpr '+devicePixelRatio+', graphics '+quality,
  'sea '+state.sea+', wave '+state.wave+', ship tier '+state.tier+', coins '+state.coins+', mode '+fbBack,'errors: '+(ERRLOG.join(' | ')||'none'),'','Notes:',$('fbText').value.trim()];
 return lines.join('\n');
}
async function sendFeedback(){
 const rep=feedbackReport();let msg=[];
 try{await navigator.clipboard.writeText(rep);msg.push('Copied. Paste it in a message to the developer.');}catch(e){$('fbText').value=rep;$('fbText').select();msg.push('Select all and copy the text above.');}
 if(typeof inParty==='function'&&inParty()){netSend({t:'fb',text:rep.slice(0,1800)});msg.push('Also sent to the party server.');}
 $('fbState').textContent=msg.join(' ');
}
$('fbSend').onclick=sendFeedback;
$('fbBack').onclick=()=>setMode(fbBack==='feedback'?'title':fbBack);
document.querySelectorAll('[data-feedback]').forEach(b=>b.onclick=openFeedback);
document.querySelectorAll('[data-replay]').forEach(b=>b.onclick=replayLessons);

/* ---------- what is new in the shops ---------- */
let SEEN={};try{SEEN=JSON.parse(localStorage.getItem('gt-seen'))||{};}catch(e){}
const isNewItem=(id,need)=>need>0&&unlocked(need)&&!SEEN[id]&&!state.sea;
function markSeen(ids){let ch=false;for(const id of ids)if(!SEEN[id]){SEEN[id]=1;ch=true;}if(ch)try{localStorage.setItem('gt-seen',JSON.stringify(SEEN));}catch(e){}}

/* daily bounties were removed; kept as no-ops so old call sites stay safe */
function dayBounty(){}
function renderBounties(){}
