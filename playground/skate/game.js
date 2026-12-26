'use strict';
(()=>{
const $=id=>document.getElementById(id),canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false}),stage=$('stage'),frame=$('frame');
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),fmt=n=>String(n).padStart(3,'0');
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{$('save-warning').hidden=false;return false}};
const haptic=style=>{try{navigator.vibrate?.(style==='medium'?25:10)}catch{}};
// Audio recovery, sound cues and reward limits from Dropball.
class SfxEngine{
constructor(){
  this.ctx=null;this.master=null;this.noiseBuf=null;
  this.primed=false;this.wantAudio=false;this.resumeRequest=null;this.pending=[];this.hasRun=false;this.lastRecovery=-Infinity;
  this.lastBounce=-Infinity;this.lastTick=-Infinity;
  this.compressor=null;this.media=null;this.streamOutput=null;this.directOutput=false;
  this.output='direct';this.mediaAttempt=0;this.mediaDeadline=0;this.mediaFailed=false;this.mediaClock=0;this.mediaClockAt=0;this.mediaClockHealthy=false;
  this.clock=0;this.clockAt=0;this.clockHealthy=false;
  // iPadOS sometimes identifies itself as macOS.
  this.ios=/iPad|iPhone|iPod/.test(navigator.userAgent||'')||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
}
ensure(){try{
  if(this.ctx&&this.ctx.state!=='closed')return this.ctx;
  if(this.ctx)this.disposeGraph();
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
  const c=new AC(),comp=c.createDynamicsCompressor(),master=c.createGain();
  comp.connect(c.destination);master.gain.value=.28;master.connect(comp);
  const b=c.createBuffer(1,c.sampleRate,c.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  this.ctx=c;this.master=master;this.noiseBuf=b;this.primed=false;
  this.compressor=comp;this.directOutput=true;this.media=null;this.streamOutput=null;
  this.output='direct';this.mediaFailed=false;this.mediaAttempt++;
  this.clock=c.currentTime;this.clockAt=performance.now();this.clockHealthy=false;
  // iOS can leave a Web Audio context running but its direct output inaudible.
  // Feed the same synthesized sounds to one native media element instead.
  // This is an output-only local stream, never a microphone or recording.
  if(this.ios&&typeof c.createMediaStreamDestination==='function'&&typeof window.Audio==='function'){
    try{
      const dest=c.createMediaStreamDestination(),media=new Audio();
      media.playsInline=true;media.preload='auto';media.hidden=true;
      media.setAttribute('aria-hidden','true');media.srcObject=dest.stream;
      comp.connect(dest);document.body?.append(media);
      this.streamOutput=dest;this.media=media;
    }catch{}
  }
  this.resumeRequest=null;this.pending=[];this.hasRun=false;this.lastRecovery=-Infinity;
  c.onstatechange=()=>{
    if(this.ctx!==c)return;
    if(c.state==='running')this.pump();
    else if(c.state==='interrupted'||c.state==='suspended'){
      this.primed=false;this.clockHealthy=false;this.clockAt=performance.now();
    }
  };
  return c;
}catch{return null}}
// Use exactly one output route at a time. Never keep a failed native route
// connected to speakers; fall back to the regular Web Audio destination.
fallbackOutput(){
  this.mediaAttempt++;this.output='direct';this.mediaFailed=true;
  try{if(this.media){this.media.pause();this.media.srcObject=null;this.media.remove();}}catch{}
  try{if(this.streamOutput){this.compressor.disconnect(this.streamOutput);this.streamOutput.stream.getTracks().forEach(t=>t.stop());}}catch{}
  this.media=null;this.streamOutput=null;
  if(!this.directOutput&&this.ctx&&this.compressor){
    try{this.compressor.connect(this.ctx.destination);this.directOutput=true;}catch{}
  }
  this.drain();
}
startMedia(){
  const media=this.media,c=this.ctx;
  if(!media||this.mediaFailed||document.hidden||!this.wantAudio)return;
  if((this.output==='media'&&!media.paused)||this.output==='pending')return;
  const attempt=++this.mediaAttempt;this.output='pending';
  this.mediaDeadline=performance.now()+500;this.mediaClockHealthy=false;
  try{
    if(this.directOutput){this.compressor.disconnect(c.destination);this.directOutput=false;}
    // This must be called synchronously from the native click/touchend.
    // The element retains its permission on subsequent foreground resumes.
    Promise.resolve(media.play()).then(()=>{
      if(attempt!==this.mediaAttempt||this.ctx!==c)return;
      if(!this.wantAudio||document.hidden){media.pause();this.output='media';return;}
      this.output='media';this.mediaClock=media.currentTime;this.mediaClockAt=performance.now();this.mediaClockHealthy=false;this.pump();
    },()=>{if(attempt===this.mediaAttempt&&this.ctx===c)this.fallbackOutput();});
  }catch{this.fallbackOutput();}
}
disposeGraph(){
  this.mediaAttempt++;
  try{if(this.media){this.media.pause();this.media.srcObject=null;this.media.remove();}}catch{}
  try{this.streamOutput?.stream?.getTracks().forEach(t=>t.stop());}catch{}
  try{this.ctx?.close()?.catch(()=>{});}catch{}
  this.ctx=null;this.master=null;this.media=null;this.streamOutput=null;
  this.output='direct';this.pending=[];this.clockHealthy=false;
}
sampleClock(now=performance.now()){
  const c=this.ctx;if(!c)return false;
  if(c.state!=='running'){this.clockHealthy=false;return false;}
  if(c.currentTime>this.clock+0.0001){
    this.clock=c.currentTime;this.clockAt=now;this.clockHealthy=true;
  }else if(now-this.clockAt>300)this.clockHealthy=false;
  return this.clockHealthy;
}
pump(now=performance.now()){
  if(!this.ctx||!this.wantAudio||document.hidden)return;
  if(this.output==='pending'&&now>=this.mediaDeadline)this.fallbackOutput();
  if(this.output==='media'&&this.media){
    if(this.media.currentTime>this.mediaClock+.0001){this.mediaClock=this.media.currentTime;this.mediaClockAt=now;this.mediaClockHealthy=true;}
    else if(now-this.mediaClockAt>650)this.fallbackOutput();
  }
  this.sampleClock(now);this.drain();
  // Recover even if the first resume never finished. Do not wait until a
  // purchase, game-over overlay or second run to make another attempt.
  if((this.ctx.state!=='running'||!this.clockHealthy)&&now-this.lastRecovery>=900){
    this.lastRecovery=now;this.requestResume(this.ctx);
  }
}
// Only unlock() creates the audio graph, synchronously inside trusted input.
// A suspended/interrupted context is NOT proof that its resume succeeded.
requestResume(c,gesture=false){
  if(!c||c.state==='closed'||document.hidden||!this.wantAudio)return;
  if(c.state==='running'&&this.sampleClock()){this.drain();return;}
  // A previous resume may hang until a different iOS activation event.
  // Always allow another trusted gesture to retry; never spam from physics.
  if(!gesture&&this.resumeRequest&&performance.now()-this.resumeRequest.at<1000)return;
  const attempt={at:performance.now()};this.resumeRequest=attempt;
  try{Promise.resolve(c.resume()).then(()=>{
    if(this.ctx===c){
      if(this.resumeRequest===attempt)this.resumeRequest=null;
      this.sampleClock();this.drain();
    }
  },()=>{if(this.resumeRequest===attempt)this.resumeRequest=null;});}
  catch{if(this.resumeRequest===attempt)this.resumeRequest=null;}
}
resume(){
  if(document.hidden)return null;
  const c=this.ctx;if(!c||c.state==='closed')return null;
  this.wantAudio=true;
  if(this.media&&this.output==='media'&&this.media.paused)this.startMedia();
  this.requestResume(c);return c;
}
unlock(){
  if(document.hidden)return;
  // Safari can keep a running context with a frozen rendering clock. A fresh
  // real gesture is the safe time to rebuild it rather than reusing it forever.
  if(this.wantAudio&&this.ctx&&this.ctx.state!=='closed'&&!this.sampleClock()&&performance.now()-this.clockAt>850)
    this.disposeGraph();
  const c=this.ensure();if(!c)return;
  this.wantAudio=true;
  this.startMedia();
  // Prime the actual output inside the gesture, then resume it. A 100 ms
  // buffer allows the rendering pipeline to warm up rather than a single frame.
  const needsPrime=!this.primed||c.state!=='running'||!this.clockHealthy;
  if(needsPrime){
    try{
      const src=c.createBufferSource();
      src.buffer=c.createBuffer(1,Math.max(1,Math.ceil(c.sampleRate*.10)),c.sampleRate);
      src.connect(this.master);src.onended=()=>{try{src.disconnect()}catch{}};
      src.start(0);this.primed=true;
    }catch{}
  }
  this.requestResume(c,true);
  this.sampleClock();this.drain();
}
suspend(){
  this.wantAudio=false;this.pending=[];this.primed=false;this.resumeRequest=null;
  this.clockHealthy=false;this.clockAt=performance.now();
  this.mediaAttempt++;
  if(this.output==='pending')this.output='media';
  try{this.media?.pause();}catch{}
  const c=this.ctx;
  try{if(c&&c.state!=='closed')Promise.resolve(c.suspend()).then(()=>{
    // A quick foreground/resume can race with the earlier suspend promise.
    if(this.ctx===c&&this.wantAudio&&!document.hidden)this.requestResume(c,true);
  },()=>{});}catch{}
}
ready(){return this.wantAudio&&!document.hidden&&this.ctx?.state==='running'&&this.output!=='pending'&&(this.output!=='media'||this.mediaClockHealthy)&&this.clockHealthy&&!!this.master}
drain(){
  if(!this.ready())return;
  this.primed=true;this.hasRun=true;
  const now=performance.now(),queue=this.pending;this.pending=[];
  for(const cue of queue)if(now-cue.at<cue.ttl){try{cue.play(this.ctx)}catch{}}
}
play(cue,ttl=350){
  if(!this.ctx||this.ctx.state==='closed'||!this.wantAudio||document.hidden)return;
  this.sampleClock();
  if(this.ready()){try{cue(this.ctx)}catch{};return;}
  // A first-tap cue must not be lost while the browser is resuming audio.
  // Keep only a small, recent queue so a foreground return never dumps old SFX.
  const now=performance.now();
  this.pending=this.pending.filter(c=>now-c.at<c.ttl).slice(-11);
  this.pending.push({at:now,play:cue,ttl});
  // After a previously working graph is interrupted, retry at most once per
  // second during active play. Trusted gestures can always retry immediately.
  if(this.hasRun&&now-this.lastRecovery>=1000){
    this.lastRecovery=now;this.requestResume(this.ctx);
  }
}
tone(freq,dur,type,gain,slideTo,delay=0,ttl=350){
  this.play(c=>{const t=c.currentTime+delay,o=c.createOscillator(),e=c.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(slideTo!==undefined)o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo),t+dur);e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(gain,t+.005);e.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(e);e.connect(this.master);o.onended=()=>{try{o.disconnect();e.disconnect()}catch{}};o.start(t);o.stop(t+dur+.02)},ttl);
}
noiseBurst(dur,cutoff,gain){
  this.play(c=>{if(!this.noiseBuf)return;const t=c.currentTime,src=c.createBufferSource(),f=c.createBiquadFilter(),e=c.createGain();src.buffer=this.noiseBuf;src.loop=true;f.type='lowpass';f.frequency.setValueAtTime(cutoff,t);f.frequency.exponentialRampToValueAtTime(80,t+dur);e.gain.setValueAtTime(gain,t);e.gain.exponentialRampToValueAtTime(.0001,t+dur);src.connect(f);f.connect(e);e.connect(this.master);src.onended=()=>{try{src.disconnect();f.disconnect();e.disconnect()}catch{}};src.start(t);src.stop(t+dur+.02)});
}
bounce(metal=false){
  const t=performance.now();if(t-this.lastBounce<50)return;this.lastBounce=t;
  if(!metal){this.tone(180,.06,'sine',.22);return;}
  // Short struck-metal transient + inharmonic, quickly damped partials.
  this.noiseBurst(.035,3600,.16);
  this.tone(285,.075,'triangle',.19);
  this.tone(1037,.105,'sine',.13);
  this.tone(1689,.075,'sine',.09);
  this.tone(2633,.045,'sine',.045);
}
tick(){const t=performance.now();if(t-this.lastTick<40)return;this.lastTick=t;this.tone(880,.03,'sine',.12)}
charge(n){this.tone([440,494,587,659,784][clamp(Math.floor(n),0,4)],.09,'triangle',.18)}
breakSfx(p){this.noiseBurst(.12,1200,.45);this.tone(p??140,.1,'triangle',.2,60)}
overdrive(){this.tone(440,.1,'triangle',.18);this.tone(660,.1,'triangle',.18,undefined,.09);this.tone(880,.16,'triangle',.18,undefined,.18)}
thud(){this.tone(90,.25,'sine',.5,38)}
chirp(){this.tone(520,.08,'triangle',.16);this.tone(780,.11,'triangle',.16,undefined,.08)}
milestone(){this.tone(660,.09,'triangle',.18);this.tone(880,.14,'triangle',.18,undefined,.09)}
rankStep(fraction){const notes=[523,659,784,880,1047,1319];this.tone(notes[clamp(Math.floor(fraction*6),0,5)],.055,'triangle',.15)}
rankLand(){this.tone(784,.10,'triangle',.18);this.tone(1047,.13,'triangle',.16,undefined,.065);this.tone(1319,.19,'sine',.15,undefined,.135);this.tone(1568,.23,'sine',.08,undefined,.19)}
warnPulse(){this.tone(980,.05,'triangle',.10)}
coin(){this.tone(1320,.07,'triangle',.20);this.tone(1760,.09,'triangle',.20,undefined,.06)}
purchase(){this.tone(660,.08,'triangle',.18);this.tone(880,.08,'triangle',.18,undefined,.07);this.tone(1320,.12,'triangle',.18,undefined,.14)}
// A dry, falling impact rather than the rising reward/shield arpeggio.
damage(){this.tone(165,.16,'triangle',.31,48);this.tone(88,.12,'sine',.28,37);this.noiseBurst(.095,1300,.44)}
}
const sfx=new SfxEngine();
const SHARE_QUOTA_KEY='skate-share-quota-v1',SHARE_LIMIT=3,SHARE_COOLDOWN_MS=24*60*60*1000;
function cleanShareQuota(value,now=Date.now()){
  const count=Number(value?.count),resetAt=Number(value?.resetAt);
  if(!Number.isInteger(count)||count<0||count>SHARE_LIMIT)return {count:0,resetAt:0};
  if(count===SHARE_LIMIT){
    if(Number.isSafeInteger(resetAt)&&resetAt>now)return {count,resetAt};
    return {count:0,resetAt:0};
  }
  return {count,resetAt:0};
}
function loadShareQuota(now=Date.now()){
  try{return cleanShareQuota(JSON.parse(window.localStorage.getItem(SHARE_QUOTA_KEY)||'null'),now);}catch{return null;}
}
function saveShareQuota(quota){
  try{window.localStorage.setItem(SHARE_QUOTA_KEY,JSON.stringify(quota));return true;}catch{return false;}
}
// Coins are already credited as collected. Only successful, positive rewards consume a slot.
function claimShareBonus(run,progress,quota,now=Date.now()){
  if(!quota||!run||run.phase!=='over'||run.shareBonusClaimed||!Number.isSafeInteger(run.runCoins)||run.runCoins<=0)return 0;
  const current=cleanShareQuota(quota,now);
  if(current.count>=SHARE_LIMIT)return 0;
  const bonus=Math.min(run.runCoins,Math.max(0,999999999-progress.wallet));
  if(!bonus)return 0;
  quota.count=current.count+1;
  quota.resetAt=quota.count===SHARE_LIMIT?now+SHARE_COOLDOWN_MS:0;
  run.shareBonusClaimed=true;
  progress.wallet+=bonus;
  return bonus;
}

const {renderer,skins,surface,length,demo}=SkatePark, paint=renderer(ctx),tau=2*Math.PI;
const challenge=SkateChallenge.parse(location.search),fair=challenge.kind!=='classic';
const bonus=['SPIN','FLIP','POSE'][challenge.seed%3],key='skate-progress-v1';
const prog={best:0,wallet:0,skin:0,owned:[0],lives:0,snap:0,speed:0,runs:[],...read(key,{})};
const save=()=>write(key,prog);
const show=(id,yes)=>$(id).hidden=!yes;
const label=(id,text)=>$(id).textContent=text;
const analytics=(event,props={})=>{
 if(location.hostname!=='danielsantalla.com')return;
 if(Number.isInteger(props.skin))props.skin=skins[props.skin][0].toLowerCase();
 if(fair){props.course_day=Date.parse(challenge.day)/86400000;props.target_score=challenge.target}
 window.SiteAnalytics?.capture(event,{game:'skate',mode:challenge.kind,...props});
};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let best=fair?SkateChallenge.read()[challenge.day]||0:prog.best;
let g,paused=false,drag=null,particles=[],clock=0,last=0,acc=0,offers=[];
function resize(){
 const width=frame.getBoundingClientRect().width,scale=width/319;
 stage.style.transform='scale('+scale+')';
 canvas.width=Math.round(width*devicePixelRatio);canvas.height=Math.round(canvas.width*16/9);
 ctx.setTransform(canvas.width/319,0,0,canvas.width/319,0,0);
}
new ResizeObserver(resize).observe(frame);resize();
function heads(){
 label('score',fmt(g.score));label('best','BEST '+fmt(Math.max(g.score,best)));
 $('score').style.fontSize=(g.score>999999?30:g.score>99999?37:46)+'px';
 label('wallet-value',prog.wallet+g.runCoins);
 label('over-wallet-value',prog.wallet);
 $('hearts').innerHTML='<svg viewBox="0 0 20 20"><path d="M10 18L2 10C-3 3 6 -1 10 5C14 -1 23 3 18 10Z" fill="#f32032"/></svg>'.repeat(g.lives);
}
function menu(){
 paused=false;particles=[];drag=null;
 $('coin-doobers').replaceChildren();stage.querySelectorAll('.paper-bit').forEach(bit=>bit.remove());
 g={phase:'home',score:0,combo:0,lives:fair?1:1+prog.lives,runCoins:0};
 stage.classList.add('ready');stage.classList.toggle('daily',fair);
 for(const id of ['over','pause','pause-btn','tricks','boost','coach','ranking','collection'])show(id,false);
 for(const id of ['intro','hud','ready-nav','entry','game-credit'])show(id,true);
 show('daily',!fair);document.querySelector('#entry .classic').hidden=!fair;
 show('daily-caption',fair);
 if(fair)label('rules',bonus+'S ×2  ·  '+(challenge.target!==null?'BEAT '+challenge.target:'ONE LIFE'));
 heads();updateDay();
}
function updateDay(){
 $('daily').href=SkateChallenge.dailyQuery();
 const played=SkateChallenge.read()[SkateChallenge.today()]!==undefined;
 $('daily').classList.toggle('unplayed',!played);
 if(fair && g.phase==='home')label('controls','Next daily in '+SkateChallenge.countdown());
}
function start(){
 if(g.phase!=='home'||!$('ranking').hidden||!$('collection').hidden)return;
 sfx.unlock();sfx.bounce();
 stage.classList.remove('ready');
 for(const id of ['intro','ready-nav','entry','game-credit'])show(id,false);
 show('tricks',true);show('pause-btn',true);
 Object.assign(g,{phase:'ground',s:length/2,dir:-1,height:144,time:0,jumps:0,
  pumped:false,tricks:[],rotation:0,target:0,flip:0,pose:'',boost:0,peak:0,fire:0,poseIndex:0});
 label('list','');label('combo','COMBO ×0');coach();analytics('game_start',{skin:prog.skin});
}
function coach(){
 const hint=g.jumps<4&&best<3000;
 show('coach',hint||fair);
 label('coach',hint?['Drag sideways to spin','Swipe ↑ or ↓ to flip','Tap in the air to pose','Land with wheels on the wall'][g.jumps]:fair?bonus+'S ×2':'');
}
function launch(){
 Object.assign(g,{phase:'air',air:0,duration:1.24+(g.height-144)*.00125,
  rotation:0,target:0,turns:0,flip:0,pose:'',poseTime:0,points:0,rotations:0,tricks:[],pumped:false});
 g.jumps++;label('list','');drag=null;
 sfx.noiseBurst(.19,850,.12);
}
function trick(name,value,type){
 if(type!=='POSE')g.rotations++;
 g.tricks.push(name);g.points+=value*(fair&&type===bonus?2:1);
 label('list',g.tricks.slice(-4).join('\n'));sfx.charge(g.tricks.length-1);haptic();
}
function act(type,direction=1){
 if(paused)return;
 if(g.phase==='ground'&&type==='tap'&&!g.pumped){
  g.pumped=true;g.height=Math.min(365,g.height+28);g.fire=.29;sfx.bounce();haptic();
 }else if(g.phase==='air'){
  if(type==='tap'&&g.poseTime<.09){
   g.pose=['DAB','GRAB','DAB','GRAB','SUPERMAN','WINDMILL'][g.poseIndex++%6];g.poseTime=.31;
   trick(g.pose,100,'POSE');
  }else if(type==='flip'&&!g.flip){
   g.flip=direction;g.flipAge=0;g.flipDuration=.34-(fair?0:prog.speed*.04);
   sfx.noiseBurst(.15,2300,.14);
  }else if(type==='spin')g.target=Math.round(g.target)+direction;
 }
}
function position(){
 const p=surface(g.s);
 if(g.phase==='air')p.y=-4*g.height*g.air/g.duration*(1-g.air/g.duration);
 return p;
}
function burst(x,y,n,colors,speed){
 for(let i=0;i<n;i++){
  const life=rand(.18,.54);
  particles.push({x,y,vx:rand(-1,1)*speed,vy:rand(-1.5,.65)*speed,life,max:life,
   r:rand(1.4,3.6),color:colors[i%colors.length]});
 }
}
function land(){
 drag=null;
 const fail=g.flip?'Finish the flip before landing.':Math.abs(g.rotation-Math.round(g.rotation))>.077?'Land a full turn, wheels against the wall.':'';
 const p=position();
 if(fail){
  Object.assign(g,{phase:'crash',reason:fail,fall:0,lives:g.lives-1,combo:0,risk:false,fire:0,boost:0});
  show('boost',false);show('coach',false);show('pause-btn',false);
  label('combo',g.lives?'OUCH!':'WIPEOUT');label('list','');
  burst(p.x,0,32,['#111','#fa1627','#ffbf1a'],160);sfx.damage();haptic('medium');heads();return;
 }
 if(g.points){
  // Only full spins and flips build the multiplier. Poses can save it for one jump.
  if(g.rotations){g.combo+=g.rotations;g.risk=false}
  else if(g.risk){g.combo=0;g.risk=false}
  else g.risk=g.combo>0;
  g.peak=Math.max(g.peak,g.combo);
  const gain=g.points*Math.max(1,g.combo);
  g.score=Math.min(999999999,g.score+gain);
  g.runCoins+=fair?0:Math.ceil(gain/300);
  g.fire=g.combo?2.2:.7;g.boost=1.16;g.impact=.29;g.wall=p.x;
  show('boost',true);
  $('boost').querySelector('strong').textContent=g.risk?'COMBO AT RISK':g.combo?'BOOST ×'+g.combo:'NICE POSE';
  $('boost').querySelector('div').textContent='+'+gain;
  if(!reduce)$('score').animate([{transform:'scale(1.2)'},{transform:'scale(1)'}],{duration:240});
  sfx.chirp();haptic();burst(p.x,0,25,['#ff4918','#ffbc13','#ff7930'],144);
 }else{g.combo=0;g.risk=false;g.fire=0}
 label('combo','COMBO ×'+g.combo);heads();coach();
 Object.assign(g,{dir:-g.dir,phase:'ground',height:144+Math.min(210,8*g.combo**1.58),rotation:0,pose:''});
 sfx.bounce();sfx.noiseBurst(.15,1200,.21);
}
// Simulate independently of refresh rate, including Low Power Mode.
function step(dt){
 g.time+=dt;
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=370*dt;p.life-=dt}
 particles=particles.filter(p=>p.life>0);
 if(g.boost>0&&(g.boost-=dt)<=0)show('boost',false);
 if(g.fire>0)g.fire-=dt;
 if(g.impact>0)g.impact-=dt;
 if(g.phase==='ground'){
  g.s+=g.dir*dt*Math.sqrt(1500*(g.height+surface(g.s).y));
  if(g.s<=0||g.s>=length){g.s=clamp(g.s,0,length);launch()}
 }else if(g.phase==='air'){
  g.air+=dt;
  g.rotation+=clamp(g.target-g.rotation,-3.15*dt,3.15*dt);
  const turns=Math.floor(Math.abs(g.rotation)+.054);
  if(turns>g.turns){g.turns=turns;trick('360',300,'SPIN')}
  if(g.flip&&(g.flipAge+=dt)>=g.flipDuration){trick(g.flip>0?'HEELFLIP':'KICKFLIP',300,'FLIP');g.flip=0}
  if((g.poseTime-=dt)<0)g.pose='';
  if(g.air>=g.duration)land();
 }else if(g.phase==='crash'){
  g.fall+=dt;
  if(g.fall>.98){
   if(!g.lives){finish();return}
   Object.assign(g,{phase:'ground',s:length/2,dir:-g.dir,height:144,rotation:0,flip:0,pose:'',pumped:false});
   show('pause-btn',true);label('combo','COMBO ×0');coach();
  }
 }
 if(g.fire>0&&!reduce&&Math.random()<.76){
  const p=position(),life=rand(.085,.18);
  particles.push({x:p.x+rand(-2,2),y:p.y,vx:rand(-15,15),vy:-48,life,max:life,r:rand(2,4),
   color:Math.random()>.4?'#ff4918':'#ffbc13',trail:true,a:p.a});
 }
}
function draw(){
 if(g.phase==='over')return;
 const home=g.phase==='home',crash=g.phase==='crash';
 let p=home?demo(reduce?.4:clock+.34):position();
 if(crash)p=surface(g.s+(length/2-g.s)*Math.min(1,g.fall*g.fall*2.8));
 const rise=Math.max(0,-p.y-6);
 const cam=home?0:rise<50?rise*rise/100:rise-25;
 const top=home?239:293+cam-54*Math.max(0,1-g.time/.32)**2;
 paint.sky(reduce?0:clock,cam,home);paint.ramp(top);
 ctx.save();ctx.translate(0,top);
 if(g.impact>0&&!reduce){
  ctx.save();ctx.translate(g.wall,0);ctx.scale(.38,1);ctx.globalAlpha=g.impact*3;
  for(let i=0;i<3;i++){
   ctx.beginPath();ctx.arc(0,0,10+i*10+(.29-g.impact)*140,0,tau);
   ctx.lineWidth=3;ctx.strokeStyle=['#ff4617','#ffb516','#ff4617'][i];ctx.stroke();
  }
  ctx.restore();
 }
 for(const q of particles){
  ctx.save();ctx.globalAlpha=q.life/q.max;ctx.translate(q.x,q.y);ctx.rotate(q.trail?q.a+Math.PI/2:q.vx*.008);
  ctx.beginPath();ctx.ellipse(0,0,q.r*.78,q.r*1.9,0,0,tau);ctx.fillStyle=q.color;ctx.fill();
  ctx.lineWidth=.8;ctx.strokeStyle='#111';ctx.stroke();ctx.restore();
 }
 if(home)paint.skater({...p,skin:prog.skin});
 else{
  const air=g.phase==='air';
  const tuck=air?0:Math.min(1,p.y/133+(g.pumped?.28:0));
  paint.skater({...p,dir:g.dir,tuck,skin:prog.skin,pose:g.pose,
   spin:tau*(g.rotation+(crash?g.fall*1.3:0)),fall:crash?Math.sin(g.fall*Math.PI):0,
   flip:g.flip?tau*g.flip*g.flipAge/g.flipDuration:0});
  if(air&&(g.flip||Math.abs(g.rotation-Math.round(g.rotation))>.077)&&g.duration-g.air<.24){
   ctx.strokeStyle='#ed1429';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,0,10+Math.sin(clock*30)*3,0,tau);ctx.stroke();
  }
 }
 ctx.restore();
}
function loop(now){
 const dt=Math.min(.1,(now-last)/1000);last=now;
 if(!paused&&!document.hidden){
  clock+=dt;sfx.pump();
  if(!['home','over'].includes(g.phase)){
   acc+=dt;while(acc>=1/120&&g.phase!=='over'){step(1/120);acc-=1/120}
  }
  draw();
 }
 requestAnimationFrame(loop);
}
function pause(on){
 if(!['ground','air'].includes(g.phase))return;
 paused=on;drag=null;show('pause',on);show('pause-btn',!on);
 if(on)sfx.suspend();else sfx.unlock();
}
$('pause-btn').onclick=()=>pause(true);$('resume').onclick=()=>pause(false);
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause(true);sfx.suspend()}});
$('start').onclick=start;
canvas.onpointerdown=e=>{
 if(!e.isPrimary||paused||e.button!==0)return;
 if(g.phase==='home'){start();return}
 canvas.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,base:g.target,mode:'',scale:319/canvas.getBoundingClientRect().width};
};
canvas.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId||g.phase!=='air')return;
 const x=(e.clientX-drag.x)*drag.scale,y=(e.clientY-drag.y)*drag.scale;
 if(!drag.mode&&Math.hypot(x,y)>9){
  if(Math.abs(y)>Math.abs(x)*1.15){drag.mode='flip';act('flip',Math.sign(y))}
  else drag.mode='spin';
 }
 if(drag.mode==='spin')g.target=drag.base+x/94;
};
canvas.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 canvas.onpointermove(e);
 if(!drag.mode)act('tap');
 else if(drag.mode==='spin'){
  const n=Math.round(g.target);
  if(Math.abs(g.target-n)<.29+(fair?0:prog.snap*.055))g.target=n;
 }
 drag=null;
};
canvas.onpointercancel=()=>{drag=null};
window.addEventListener('keydown',e=>{
 if(e.repeat||$('about-game').open)return;
 if(e.key==='Escape'){
  if(!$('ranking').hidden||!$('collection').hidden){show('ranking',false);show('collection',false)}
  else pause(!paused);
  return;
 }
 if(g.phase==='home'&&e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();start();return}
 if(paused||!['ground','air'].includes(g.phase))return;
 const action={ArrowUp:['flip',-1],ArrowDown:['flip',1],ArrowLeft:['spin',-1],ArrowRight:['spin',1],Space:['tap']}[e.code];
 if(action){e.preventDefault();act(...action)}
});

function toast(text){
 label('ui-toast',text);show('ui-toast',true);clearTimeout(toast.timer);
 toast.timer=setTimeout(()=>show('ui-toast',false),1600);
}
function preview(id){
 const el=document.createElement('canvas');el.width=el.height=120;
 const c=el.getContext('2d');c.scale(2.2,2.2);
 renderer(c).skater({x:27,y:51,a:0,skin:id});return el;
}
function collection(){
 const grid=$('collection-grid');grid.replaceChildren();
 label('collection-count',prog.owned.length+' / '+skins.length);
 skins.forEach(([name,,,cost],id)=>{
  const owned=prog.owned.includes(id),b=document.createElement('button');
  b.className='collection-item'+(owned?'':' locked')+(prog.skin===id?' equipped':'');
  b.innerHTML='<span>'+name+'</span>';b.prepend(preview(id));
  b.onclick=()=>{
   if(!owned){toast(name+' · '+cost+' coins in Skate Shop');return}
   prog.skin=id;save();sfx.tick();collection();analytics('skin_equip',{skin:id});
  };
  grid.append(b);
 });
 show('collection',true);
}
const upgrades=[
 ['snap','Landing assist','Wider snap window','↻',[25,75,200]],
 ['speed','Quick flip','Finish flips faster','↕',[50,125,300]],
 ['lives','Extra life','Recover after a fall','♥',[300,700]]
];
function shop(){
 function price(card,cost,done,buy){
  const b=document.createElement('button');b.className='price';b.disabled=cost==null||cost>prog.wallet;
  b.innerHTML=cost==null?done:cost+' <span class="coin-icon"></span>';
  b.onclick=()=>{
   if(cost==null||cost>prog.wallet)return;
   if(!reduce)coinImpact(b);
   prog.wallet-=cost;buy();save();heads();shop();sfx.purchase();haptic();
  };
  card.append(b);
 }
 $('shop').replaceChildren();$('upgrades').replaceChildren();
 if(!offers.length)$('shop').innerHTML='<div class="shop-complete">COLLECTION COMPLETE</div>';
 for(const id of offers){
  const [name,,,cost]=skins[id],card=document.createElement('div');card.className='offer';
  card.innerHTML='<strong>'+name+'</strong>';card.prepend(preview(id));
  price(card,prog.owned.includes(id)?null:cost,'OWNED',()=>{
   prog.owned.push(id);prog.skin=id;toast('Equipped · '+name);analytics('skin_purchase',{skin:id,coins:cost});
  });$('shop').append(card);
 }
 for(const [id,title,desc,icon,prices] of upgrades){
  const lv=prog[id],card=document.createElement('div');card.className='upgrade';
  const bars=prices.map((_,i)=>'<i class="'+(i<lv?'filled':'')+'"></i>').join('');
  card.innerHTML='<b>'+icon+'</b><div class="upgrade-copy"><strong>'+title+'</strong><small>'+desc+'</small></div><div class="levels">'+bars+'</div>';
  price(card,prices[lv],'MAX',()=>{
   prog[id]++;toast(title+' upgraded');analytics('upgrade_purchase',{upgrade:id,level:lv+1,coins:prices[lv]});
  });$('upgrades').append(card);
 }
}
function ranking(period='all'){
 const start=new Date();start.setHours(0,0,0,0);
 if(period==='week')start.setDate(start.getDate()-(start.getDay()+6)%7);
 const runs=prog.runs.filter(r=>r.day===challenge.day&&(fair||period==='all'||r.time>=+start))
  .sort((a,b)=>b.score-a.score).slice(0,100);
 for(const tab of document.querySelectorAll('[data-period]')){
  tab.setAttribute('aria-pressed',String(period===tab.dataset.period));
  tab.onclick=()=>ranking(tab.dataset.period);
 }
 label('rank-rows',runs.length?'':'No runs yet');
 runs.forEach((run,i)=>{
  const row=document.createElement('div');row.className='rank-row';
  const score=document.createElement('strong');score.textContent=fmt(run.score);
  row.append('#'+(i+1)+'   '+new Date(run.time).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}),score);
  $('rank-rows').append(row);
 });
 show('ranking',true);$('rank-rows').scrollTop=0;
}
function pulse(el,cls){
 if(reduce)return;
 el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);
}
function animateEarnings(result){
  const total=Math.min(14,result.runCoins),wallet=$('over-wallet'),layer=$('coin-doobers');
  if(!wallet.animate||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  for(let i=0;i<total;i++){
    const coin=document.createElement('span');coin.className='coin-icon reward-flight';
    layer.append(coin);
    const dx=wallet.offsetLeft+6-159,dy=wallet.offsetTop+6-123;
    const a=coin.animate([
      {transform:'translate(0,0) scale(.2)',opacity:0},
      {transform:'translate('+rand(-36,48)+'px,'+rand(-54,-10)+'px) scale(1.15)',opacity:1,offset:.34},
      {transform:'translate('+dx+'px,'+dy+'px) scale(.75)',opacity:1}
    ],{duration:470,delay:260+i*61,easing:'ease-in',fill:'both'});
    a.onfinish=()=>{
      coin.remove();if(result!==g)return;
      pulse(wallet,'purchase-pop');
      if(i%3===0)sfx.coin();
      if(i===total-1){coinImpact(wallet);haptic('light');}
    };
  }
}
function coinImpact(el){pulse(el,'purchase-pop');const sr=stage.getBoundingClientRect(),r=el.getBoundingClientRect(),sc=sr.width/318.975,layer=$('coin-doobers'),b=document.createElement('div');b.className='coin-arrival-burst is-final';b.style.left=(r.left+r.width/2-sr.left)/sc+'px';b.style.top=(r.top+r.height/2-sr.top)/sc+'px';for(const cls of ['coin-impact-ring','coin-impact-flash']){const i=document.createElement('i');i.className=cls;b.append(i)}for(let n=0;n<8;n++){const i=document.createElement('i');i.className='coin-impact-spark';i.style.setProperty('--spark-x',Math.cos(n*tau/8)*20+'px');i.style.setProperty('--spark-y',Math.sin(n*tau/8)*20+'px');b.append(i)}layer.append(b);setTimeout(()=>b.remove(),450)}
function celebrate(){
 sfx.rankLand();if(reduce)return;
 for(let i=0;i<66;i++){
  const bit=document.createElement('i');bit.className='paper-bit';
  bit.style.left=rand(0,100)+'%';bit.style.background=['#ff2828','#ffca15','#126eff','#151515'][i%4];
  stage.append(bit);
  bit.animate([{transform:'translateY(-12px)'},{transform:'translate('+rand(-72,72)+'px,590px) rotate('+rand(360,970)+'deg)'}],
   {duration:rand(1150,2300),delay:rand(0,650),easing:'ease-in'}).finished.then(()=>bit.remove());
 }
}
function finish(){
 g.phase='over';
 for(const id of ['hud','tricks','boost','coach','pause-btn'])show(id,false);
 const record=g.score>best;best=Math.max(best,g.score);
 prog.runs.push({day:challenge.day,score:g.score,time:Date.now()});prog.runs=prog.runs.slice(-1000);
 if(fair){
  SkateChallenge.record(challenge.day,g.score);
  label('daily-info',challenge.day+' · '+bonus+'S ×2');
  label('target-result',challenge.target===null?'MAX COMBO ×'+g.peak:(g.score>challenge.target?'YOU BEAT ':'TARGET ')+challenge.target);
  show('today',challenge.day!==SkateChallenge.today());$('today').href=SkateChallenge.dailyQuery();
 }else{
  prog.best=best;prog.wallet+=g.runCoins;
  const ids=skins.map((_,id)=>id).filter(id=>!prog.owned.includes(id));offers=[];
  while(ids.length&&offers.length<3)offers.push(ids.splice(Math.floor(Math.random()*ids.length),1)[0]);
  shop();
 }
 save();show('daily-results',fair);show('new-best',record);label('over-score',fmt(g.score));
 label('over-best','BEST '+fmt(best));label('death-explanation',g.reason);label('over-wallet-value',prog.wallet);
 show('earned',g.runCoins>0);label('earned','+'+g.runCoins);
 show('share-bonus',g.runCoins>0&&loadShareQuota()?.count<SHARE_LIMIT);
 show('over',true);$('over').scrollTop=0;if(record)celebrate();
 if(g.runCoins)animateEarnings(g);
 analytics('game_over',{score:g.score,skin:prog.skin,coins:g.runCoins,duration_seconds:Math.round(g.time),reason:g.reason,max_combo:g.peak});
}
$('share-score').onclick=async()=>{
 const run=g,button=$('share-score');button.disabled=true;
 const text='I got '+run.score+' points in Skate 😈\nThink you can beat me?';
 const url=fair?SkateChallenge.shareURL(challenge.day,run.score):location.href.split(/[?#]/)[0]+'?utm_source=skate_share&utm_medium=referral';
 try{
  if(navigator.share){await navigator.share({text,url});analytics('score_share_native',{score:run.score})}
  else{await navigator.clipboard.writeText(text+'\n'+url);toast('Challenge copied');analytics('score_share_copy',{score:run.score})}
  const quota=loadShareQuota();
  if(g===run&&claimShareBonus(run,prog,quota)){
   saveShareQuota(quota);save();show('share-bonus',false);label('earned','+'+run.runCoins*2);
   label('over-wallet-value',prog.wallet);shop();sfx.coin();
  }
 }catch(e){if(e.name!=='AbortError')toast('Could not share this score')}
 finally{button.disabled=false}
};
for(const id of ['ready-ranking','over-ranking','result-rank'])$(id).onclick=()=>ranking();
for(const id of ['ready-collection','collection-button'])$(id).onclick=collection;
$('rank-close').onclick=()=>show('ranking',false);
$('close-collection').onclick=()=>show('collection',false);
$('retry').onclick=()=>{analytics('play_again');menu()};
$('go-home').onclick=e=>{e.preventDefault();menu()};
if(location.hostname.endsWith('githack.com')){
 for(const link of document.querySelectorAll('a[href="https://danielsantalla.com/playground/"]'))link.href='../index.html';
}
menu();setInterval(updateDay,1000);
if(fair)analytics(challenge.kind==='challenge'?'challenge_received':'daily_open');
if(location.hash==='#about-game')$('about-game').showModal();
requestAnimationFrame(loop);
})();
