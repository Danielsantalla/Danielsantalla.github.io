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
bounce(metal=false,ttl=350){
  const t=performance.now();if(t-this.lastBounce<50)return;this.lastBounce=t;
  if(!metal){this.tone(180,.06,'sine',.22,undefined,0,ttl);return;}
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
perfectLanding(){
  this.tone(205,.16,'sine',.43,55);
  this.noiseBurst(.065,5100,.27);
  this.tone(1150,.19,'triangle',.13,1740,.025);
}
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

const {renderer,neutral,poses,surface,length,demo}=SkatePark, paint=renderer(ctx),tau=2*Math.PI;
const challenge=SkateChallenge.parse(location.search),fair=challenge.kind!=='classic';
const online=SkateOnline,room=online.room(challenge.day);
const key='skate-progress-v1';
const prog={best:0,bestHeight:0,wallet:0,lives:0,snap:0,runs:[],...read(key,{})};
const validHeight=h=>Number.isSafeInteger(h)&&h>=0&&h<=100000000;
if(!validHeight(prog.bestHeight))prog.bestHeight=0;
const perfectBonus=[0,15,25,35];
// Transfer Quick Turn purchases tier for tier on the next normal save.
const purchased=prog.perfect??prog.speed;
prog.perfect=Number.isInteger(purchased)?clamp(purchased,0,perfectBonus.length-1):0;
delete prog.speed;
const gear=SkateGear;
const validIds=(list,items)=>items.filter(item=>Array.isArray(list)&&list.includes(item.id)).map(item=>item.id);
prog.hats=validIds(prog.hats,gear.hats).filter(id=>id!=='none');
prog.tricks=validIds(prog.tricks,gear.tricks);
if(!prog.hats.includes(prog.hat))prog.hat='none';
const save=()=>write(key,prog);
const canDo=id=>!fair&&prog.tricks.includes(id);
if(!prog.tricks.includes(prog.featured))prog.featured=null;
const show=(id,yes)=>$(id).hidden=!yes;
const label=(id,text)=>$(id).textContent=text;
const analytics=(event,props={})=>{
 if(location.hostname!=='danielsantalla.com')return;
 if(fair){props.course_day=Date.parse(challenge.day)/86400000;props.target_score=challenge.target}
 try{window.SiteAnalytics?.capture(event,{game:'skate',mode:challenge.kind,...props})}catch{}
};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let best=fair?SkateChallenge.read()[challenge.day]||0:prog.best;
let g,paused=false,drag=null,clock=0,last=0,acc=0;
const motion=SkateMotion,effects=SkateEffects(ctx,reduce),assist=()=>fair?0:prog.snap;
function resize(){
 const width=frame.getBoundingClientRect().width,scale=width/319;
 stage.style.transform='scale('+scale+')';
 canvas.width=Math.round(width*devicePixelRatio);canvas.height=Math.round(canvas.width*16/9);
 ctx.setTransform(canvas.width/319,0,0,canvas.width/319,0,0);
}
new ResizeObserver(resize).observe(frame);resize();
function heads(){
 label('score',fmt(g.displayScore));label('best','BEST '+fmt(Math.max(g.score,best)));
 $('score').style.fontSize=(g.score>999999?30:g.score>99999?37:46)+'px';
 label('wallet-value',prog.wallet+g.runCoins);
 label('over-wallet-value',prog.wallet);
 $('hearts').innerHTML='<svg viewBox="0 0 20 20"><path d="M10 18L2 10C-3 3 6 -1 10 5C14 -1 23 3 18 10Z" fill="#f32032"/></svg>'.repeat(g.lives);
}
function menu(){
 paused=false;effects.clear();resetControls();
 $('coin-doobers').replaceChildren();stage.querySelectorAll('.paper-bit').forEach(bit=>bit.remove());
 g={phase:'home',score:0,displayScore:0,lives:fair?1:1+prog.lives,runCoins:0};
 stage.classList.add('ready');stage.classList.toggle('daily',fair);
 for(const id of ['over','pause','pause-btn','tricks','boost','ranking','spin-tip'])show(id,false);
 for(const id of ['intro','hud','ready-nav','entry','game-credit','pilot-footer'])show(id,true);
 label('player',online.name||'Set player name');
 show('daily',!fair);document.querySelector('#entry .classic').hidden=!fair;
 show('daily-caption',fair);
 if(fair)label('rules','GOLD TRICKS ×2  ·  '+(challenge.target!==null?'BEAT '+challenge.target:'ONE LIFE'));
 heads();updateDay();
}
function updateDay(){
 $('daily').href=SkateChallenge.dailyQuery();
 const played=SkateChallenge.read()[SkateChallenge.today()]!==undefined;
 $('daily').classList.toggle('unplayed',!played);
 if(fair && g.phase==='home')label('controls','Next daily in '+SkateChallenge.countdown());
}
function start(){
 if(g.phase!=='home'||modal||!$('ranking').hidden)return;
 show('ui-toast',false);sfx.unlock();sfx.bounce(false,1400);
 stage.classList.remove('ready');
 for(const id of ['intro','ready-nav','entry','game-credit','pilot-footer'])show(id,false);
 show('tricks',false);show('pause-btn',true);
 Object.assign(g,{phase:'ground',s:length/2,dir:-1,height:motion.baseHeight,baseHeight:motion.baseHeight,previousJumpPoints:0,lift:1,time:0,
  pumped:false,maxAltitude:0,recordHeight:prog.bestHeight,heightMarks:[],markCenter:null,markRetry:0,markPending:false,scoring:SkateScoring.create(challenge.seed,prog.tricks,prog.featured),facing:0,rotation:0,target:0,flip:0,twist:0,peak:0,fire:0,poseIndex:0},motion.poseState(neutral));
 if(!fair&&prog.featured){prog.featured=null;save()}
 motion.resetTurn(g);
 g.hat=prog.hat;g.session=online.begin(challenge.day);refreshHeightMarks(g);
 clearJump();show('spin-tip',!spinTipLearned);analytics('game_start',{skin:g.hat});
 if(fair)analytics('challenge_start',{skin:g.hat});
}
const hotDemo=$('hot-gesture').getContext('2d');
const spinTipKey='skate-spin-tip-v2',spinTipHeight=25;
let spinTipLearned=read(spinTipKey,false)===true;
const hotHitsKey='skate-hot-hits-v1',hotHelpLimit=50;
let hotHits=clamp(Number(read(hotHitsKey,0))||0,0,hotHelpLimit);
let demoStart=0;
function showHotTip(){
 label('hot-tip','Do this trick for double points');
 $('hot-tip').classList.remove('earned');
 show('hot-tip',spinTipLearned&&hotHits<hotHelpLimit);
}
function celebrateHotTip(){
 if(hotHits<hotHelpLimit){
  hotHits++;write(hotHitsKey,hotHits);
  if(hotHits>=hotHelpLimit)show('hot-tip',false);
 }
}
function learnSpinTip(){
 if(spinTipLearned)return;
 spinTipLearned=true;write(spinTipKey,true);show('spin-tip',false);
 if(g.phase==='air'){updateTarget();showHotTip()}
}
function updateTarget(){
 if(!spinTipLearned){show('hot',false);show('hot-gesture',false);return}
 const [arrow,name,hint]=SkateScoring.targets[g.scoring.target];
 const extra=gear.byId[g.scoring.target];
 const icon=$('hot-arrow');
 const glyph=$('hot-gesture');
 glyph.hidden=!extra;
 show('finger-count',!!extra);
 if(extra){
  const keyboard=matchMedia('(pointer:fine)').matches&&!navigator.maxTouchPoints;
  label('finger-count',keyboard?'2 FINGERS · KEY '+extra.key:'2 FINGERS');
  glyph.setAttribute('aria-label',hint);
  demoStart=clock;
 }
 icon.hidden=arrow===null;
 icon.style.transform='rotate('+(arrow??0)+'deg)';
 icon.setAttribute('aria-label',hint);
 label('hot-name',name);
 show('hot',true);
 if(!reduce){
  $('hot').getAnimations().forEach(a=>a.cancel());
  $('hot').animate([{transform:'translateY(6px) scale(.86)'},{transform:'scale(1.06)',offset:.65},{transform:'none'}],{duration:210});
 }
}
function hitTarget(){
 if(!spinTipLearned)return;
 updateTarget();celebrateHotTip();
 const p=position();
 effects.bonus(p.x,p.y);
 if(reduce)return;
 const el=$('hot');
 el.getAnimations().forEach(a=>a.cancel());
 el.animate([{transform:'scale(1.22) rotate(-4deg)',background:'#fff1ac'},
  {transform:'scale(.96) rotate(1deg)',offset:.66},{transform:'none'}],{duration:235});
 for(const side of [-1,1]){
  const rays=document.createElement('i');
  rays.style[side>0?'right':'left']='-8px';
  el.append(rays);
  rays.animate([{transform:'scale(.4)'},{transform:'translateX('+side*14+'px) scale(1.5)',opacity:0}],
   {duration:265,easing:'ease-out'}).finished.then(()=>rays.remove());
 }
}
function launch(){
 // The extra height lasts one jump. Scale airtime to keep its gravity consistent.
 Object.assign(g,{phase:'air',air:0,duration:motion.jump(g.baseHeight).duration*Math.sqrt(g.lift)+(g.pumped?.05:0),lift:1,
  flip:0,nextFlip:0,twist:0,special:null,rotations:0,pumped:false});
 motion.resetTurn(g);
 clearJump();show('tricks',true);updateTarget();showHotTip();show('spin-tip',!spinTipLearned);
 if(g.previousJumpPoints>0||g.baseHeight>motion.baseHeight)updateAirPoints(0);
 g.pressV-=5;
 const queued=g.buffer;g.buffer=null;
 if(fingers.size===2)rebaseControls();
 if(drag)drag.base=0;
 if(queued&&g.time-queued.at<.14){
  if(queued.type==='drag'){
   g.target=queued.x/108;
   if(drag)g.tracking=true;else motion.release(g,queued.velocity);
  }else act(queued.type,queued.direction,queued.twist);
 }
 sfx.noiseBurst(.19,850,.12);
}
function trickCount(count){
 return count+(count===1?' TRICK':' TRICKS');
}
function formatHeightChange(meters,neutral='0 m'){
 if(meters===0)return neutral;
 const magnitude=Math.abs(meters);
 return (meters>0?'+':'−')+(magnitude<.1?'<0.1':magnitude.toLocaleString('en-US',{maximumFractionDigits:1}))+' m';
}
function updateAirPoints(points,count=0){
 label('jump-points',points.toLocaleString('en-US'));
 // Preview the same base-height change that will be applied on landing.
 const delta=(motion.nextHeight(g.baseHeight,g.previousJumpPoints,points)-g.baseHeight)/10;
 const dir=delta>0?'up':delta<0?'down':'level';
 const change=formatHeightChange(delta);
 const preview=$('height-preview');
 preview.dataset.direction=dir;
 preview.textContent=(delta>0?'↑ ':delta<0?'↓ ':'→ ')+change;
 $('in-air').setAttribute('aria-label',points+' points, '+trickCount(count)+', altitude change '+change+' on a successful landing');
 show('in-air',true);
}
function clearJump(){
 show('boost',false);show('hot-tip',false);
 $('boost').classList.remove('height-down','height-level');
 label('list','');label('jump-points','');label('height-preview','');show('in-air',false);
 show('crash-caption',false);effects.clearCombo();
}
function trick(move){
 if(gear.byId[move]&&!canDo(move))return;
 const isPose=Boolean(poses[move]);
 if(!isPose)g.rotations++;
 g.fire=Math.max(g.fire,isPose ? .48 : .86);
 const result=g.scoring.add(move);
 if(result.hot)hitTarget();
 effects.combo(result.count);
 updateAirPoints(result.points,result.count);
 const list=$('list');list.replaceChildren();
 const row=(name,points,style='',rate='')=>{
  const el=document.createElement('div'),amount=document.createElement('span');
  el.textContent=name;el.className=style;amount.textContent=points.toLocaleString('en-US');
  if(rate){
   const note=document.createElement('small');note.textContent=rate;el.append(note);
  }
  el.append(amount);list.append(el);
 };
 const overflow=result.count-result.recent.length;
 if(overflow>0)row('Earlier ×'+overflow,result.points-result.recent.reduce((n,t)=>n+t.value,0),'earlier');
 for(const {name,value,hot,repeat} of result.recent){
  const penalty=repeat?(value?'÷'+2**repeat:'REPEAT'):'';
  const showBonus=hot&&spinTipLearned;
  row(name,value,showBonus?'gold':repeat?'repeat':'',[penalty,showBonus?'×2':''].filter(Boolean).join(' '));
 }
 if(!reduce){
  $('in-air').getAnimations().forEach(animation=>animation.cancel());
  $('in-air').animate([{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:155});
  list.lastChild.animate([{transform:'translateY(4px)',opacity:.25},{transform:'none',opacity:1}],{duration:120});
 }
 if(result.hot)sfx.overdrive();else sfx.charge(result.count-1);
 haptic();
}
function countUp(){
 if(g.displayScore===g.score)return;
 // A faster crossing must still finish counting before the next jump.
 const progress=g.phase==='ground'?(g.dir>0?g.s:length-g.s)/length:1;
 const u=Math.min(1,Math.max(progress,(g.time-g.bankTime)/g.bankDuration));
 const next=u>=1?g.score:Math.floor(g.bankStart+(g.score-g.bankStart)*(1-(1-u)**2));
 if(next!==g.displayScore){
  g.displayScore=next;label('score',fmt(next));
 }
}
function special(item){
 if(!item||!canDo(item.id)||paused||g.phase!=='air'||g.flip||g.special)return;
 const left=g.duration-g.air;
 if(left<item.duration*.71)return;
 g.special={id:item.id,age:0,duration:Math.min(left,item.duration)};
 g.fire=Math.max(g.fire,item.duration);sfx.noiseBurst(.12,1600,.12);haptic();
}
const poseOrder=['DAB','SUPERMAN','GRAB','STAR','PEACE','WINDMILL'];
function act(type,direction=1,twist=0){
 if(paused)return;
 if(g.phase==='ground'&&type!=='tap'){
  g.buffer={type,direction,twist,at:g.time};
 }else if(g.phase==='ground'&&type==='tap'&&!g.pumped){
  g.pumped=true;g.height+=28;g.pressV=47;g.fire=.29;sfx.bounce();haptic();
 }else if(g.phase==='air'){
  if(g.special&&type==='flip')return;
  if(type==='tap'){
   motion.setPose(g,poseOrder[g.poseIndex++%poseOrder.length]);
   g.fire=Math.max(g.fire,.32);
   trick(g.pose);
  }else if(type==='flip'&&g.flip){
   // Accept a second swipe during the last few frames without forcing a late crash.
   if(g.flipDuration-g.flipAge<.092&&g.duration-g.air>g.flipDuration*1.05)g.nextFlip={direction,twist};
  }else if(type==='flip'){
   g.flip=direction;g.twist=twist;g.flipAge=0;
   g.flipDuration=twist ? .42 : .305;
   g.fire=Math.max(g.fire,.42);
   sfx.noiseBurst(.15,2300,.14);
  }else if(type==='spin'){g.target=motion.projected(g)+direction;g.coast=0}
 }
}
// One height metre is ten stage units. Remember the actual apex, including
// on a wipeout, but keep the previous personal-best line fixed for this run.
function rememberHeight(run){
 if(fair||!validHeight(run.maxAltitude)||run.maxAltitude<=prog.bestHeight)return;
 prog.bestHeight=run.maxAltitude;save();
}
function refreshHeightMarks(run){
 if(fair||!online.available||run.markPending||run.time<run.markRetry)return;
 const center=Math.max(run.recordHeight,run.maxAltitude);
 if(run.markCenter!==null&&center<run.markCenter+35)return;
 run.markCenter=center;run.markPending=true;run.markRetry=run.time+3;
 online.heights(center).then(({me,marks})=>{
  if(g!==run||run.phase==='over')return;
  run.heightMarks=marks;
  if(validHeight(me)&&me>run.recordHeight){
   run.recordHeight=me;
   if(me>prog.bestHeight){prog.bestHeight=me;save()}
  }
 }).catch(()=>{
  if(g===run){run.markCenter=null;run.markRetry=run.time+15}
 }).finally(()=>{run.markPending=false});
}
function position(){
 const p=surface(g.s);
 if(g.phase==='air')p.y=-4*g.height*g.air/g.duration*(1-g.air/g.duration);
 return p;
}
function land(){
 rememberHeight(g);
 const fail=landingError();
 motion.setPose(g,'');
 const p=position();
 if(fail){
  resetControls();g.scoring.finish(false);clearJump();show('spin-tip',false);
  Object.assign(g,{phase:'crash',reason:fail,fall:0,lives:g.lives-1,baseHeight:motion.baseHeight,previousJumpPoints:0,fire:0});
  show('hot',false);show('pause-btn',false);
  label('crash-caption',g.lives?'OUCH!':'WIPEOUT');show('crash-caption',true);label('list','');
  effects.impact(p.x,0,true);sfx.damage();haptic('medium');heads();return;
 }
 // Check the actual deck angle before the landing animation settles it.
 // A late turn accepted by the grace window still lands, but earns no extra lift.
 const aligned=!g.flip&&Math.abs(g.rotation-Math.round(g.rotation))<=15/360;
 // Credit a recovered turn once, including a catch just short of the final frame.
 if(g.flip)completeFlip();
 creditTurn(motion.catchDeck(g));g.pressV=41;
 const {count,points:gain}=g.scoring.finish(true);
 const perfect=aligned&&g.rotations>0&&count>0;
 const bonus=!fair&&perfect?perfectBonus[prog.perfect]:0;
 const oldHeight=g.baseHeight;
 const nextHeight=motion.nextHeight(oldHeight,g.previousJumpPoints,gain);
 const meters=(nextHeight-oldHeight)/10;
 g.baseHeight=nextHeight;g.previousJumpPoints=gain;
 if(gain){
  g.peak=Math.max(g.peak,count);
  g.bankTime=g.time;g.bankStart=g.displayScore;
  g.bankDuration=reduce?0:Math.min(.84,.23+Math.sqrt(gain)*.016);
  g.score=Math.min(999999999,g.score+gain);
  if(reduce)g.displayScore=g.score;
  g.runCoins+=fair?0:Math.ceil(gain/300);
  g.fire=1.04;
  if(!reduce)$('score').animate([{transform:'scale(1.2)'},{transform:'scale(1)'}],{duration:240});
  if(!perfect){sfx.chirp();haptic();effects.impact(p.x,0)}
 }else{g.fire=0;clearJump()}
 // Lead with the outcome; explicitly label the points banked on this jump.
 const hasLandingResult=count>0||gain>0||meters!==0;
 if(hasLandingResult){
  const boost=$('boost');
  boost.classList.toggle('height-down',meters<0);
  boost.classList.toggle('height-level',meters===0);
  boost.querySelector('strong').textContent=meters>0?'↑ HIGHER':meters<0?'↓ LOWER':'→ SAME HEIGHT';
  boost.querySelector('div').textContent=gain.toLocaleString('en-US')+' PTS · '+trickCount(count);
  show('boost',true);
 }
 show('in-air',false);
 // Visual landing quality is independent of ownership or point value.
 if(perfect){
  effects.perfect(p.x);sfx.perfectLanding();haptic('medium');
  if(reduce){
   if(hasLandingResult)$('boost').querySelector('div').prepend('PERFECT! · ');
   else{
    $('boost').querySelector('strong').textContent='PERFECT!';
    $('boost').querySelector('div').textContent='';show('boost',true);
   }
  }
 }
 show('tricks',false);effects.clearCombo();
 heads();
 const lift=1+bonus/100;
 Object.assign(g,{dir:-g.dir,phase:'ground',lift,height:g.baseHeight*lift});
 motion.resetTurn(g);
 if(fingers.size)rebaseControls();
 sfx.bounce();sfx.noiseBurst(.15,1200,.21);
}
// Simulate independently of refresh rate, including Low Power Mode.
function creditTurn(rotation=g.rotation){
 // Crossing a full turn from the last credited orientation also handles reversals.
 const delta=rotation-g.turns;
 if(Math.abs(delta)<.958)return;
 const direction=Math.sign(delta);
 g.turns+=direction;
 trick(direction>0?'right':'left');
}
function completeFlip(){
 if(g.twist)trick(g.flip>0?'downTwist':'upTwist');
 else{g.facing=1-g.facing;trick(g.flip>0?'down':'up')}
 g.flip=0;g.twist=0;g.pressV+=6;
}
function landingError(){
 if(g.flip&&g.flipAge<g.flipDuration*.71)return g.twist?'Finish the twist before landing.':'Finish the 180° before landing.';
 if(!motion.canLand(g,assist()))return 'Aim your wheels toward the wall.';
 return '';
}
function step(dt){
 g.time+=dt;
 motion.animate(g,dt,neutral,poses);
 g.fire=Math.max(0,g.fire-dt);
 if(g.phase==='ground'){
  const v=Math.sqrt(1500*(Math.min(g.height,560)+surface(g.s).y));
  g.s+=g.dir*dt*v;
  if(g.s<=0||g.s>=length){g.s=clamp(g.s,0,length);launch()}
 }else if(g.phase==='air'){
  g.air+=dt;
  const progress=Math.min(1,g.air/g.duration);
  const peak=progress>=.5?g.height:4*g.height*progress*(1-progress);
  if(!spinTipLearned&&peak>=spinTipHeight*10)learnSpinTip();
  if(!fair){
   g.maxAltitude=Math.max(g.maxAltitude,Math.floor(peak/10));
   refreshHeightMarks(g);
  }
  motion.turn(g,dt);creditTurn();
  if(g.special){
   const move=g.special;
   move.age+=dt;
   if(move.age+1e-8>=move.duration||g.air>=g.duration){
    g.special=null;trick(move.id);
   }
  }
  if(g.flip&&(g.flipAge+=dt)>=g.flipDuration){
   completeFlip();
   if(g.nextFlip){act('flip',g.nextFlip.direction,g.nextFlip.twist);g.nextFlip=0}
  }
  if(g.air>=g.duration){g.air=g.duration;land()}
 }else if(g.phase==='crash'){
  g.fall+=dt;
  g.omega*=Math.exp(-6*dt);g.rotation+=dt*g.omega;
  if(g.fall>.98){
   if(!g.lives){finish();return}
   Object.assign(g,{phase:'ground',s:length/2,dir:-g.dir,height:motion.baseHeight,baseHeight:motion.baseHeight,previousJumpPoints:0,lift:1,flip:0,twist:0,facing:0,pumped:false},motion.poseState(neutral));
   motion.resetTurn(g);show('pause-btn',true);clearJump();show('tricks',false);show('spin-tip',!spinTipLearned);
  }
 }
 effects.tick(dt,position(),g);
}
function draw(){
 if(g.phase==='over'){room.tick(performance.now(),null);return}
 const home=g.phase==='home',crash=g.phase==='crash';
 let p=home?demo(reduce?.4:clock+.34):position();
 if(crash){
  const f=Math.min(1,g.fall/.72);
  p=surface(g.s+(length/2-g.s)*f*f*(3-2*f));
  p.y-=Math.abs(Math.sin(f*3*Math.PI))*f*(1-f)*42;
 }
 const rise=Math.max(0,-p.y-6);
 const cam=home?0:rise<50?rise*rise/100:rise-25;
 const top=home?226:323+cam-97*Math.max(0,1-g.time/.32)**2;
 const night=paint.sky(reduce?0:clock,cam,home);
 stage.classList.toggle('space',night>.55);
 if(!home&&g.phase==='air'&&!fair)paint.heightMarks(top,p,g.recordHeight,g.heightMarks,night);
 if(top<599)paint.ramp(top);
 ctx.save();ctx.translate(0,top);
 room.draw(ctx,paint,top,night);
 effects.draw(night);
 if(home){room.tick(performance.now(),null);paint.skater({...p,hat:prog.hat})}
 else{
  const air=g.phase==='air',remaining=g.duration-g.air;
  const brace=air?Math.max(0,1-remaining/.135)*.32:0;
  const tuck=air?brace:Math.min(.98,p.y/150+(g.pumped?.16:0));
  const angle=motion.deckTurn(g);
  const flip=motion.trickProgress(g);
  const stunt=g.special?gear.frame(g.special.id,g.special.age/g.special.duration,g.joints):null;
  const rider={...p,night,hat:prog.hat,joints:stunt?.joints||g.joints,tuck:g.pose?0:tuck+g.press,
   twist:stunt?.twist??g.twist*tau*flip,drop:stunt?.drop,deckAngle:stunt?.deckAngle,
   lean:g.pose?0:Math.max(-.2,Math.min(.2,g.omega*.045))+Math.sin(clock*8)*.03,
   spin:(stunt?.spin||0)+tau*(angle+(crash?1.15*(1-Math.exp(-3.2*g.fall)):0)),fall:crash?Math.sin(g.fall*Math.PI):0,
   yaw:motion.yaw(g)+(stunt?.yaw||0),flip:stunt?stunt.flip:g.twist?tau*g.flip*(flip-.11*Math.sin(tau*flip)):0};
  paint.skater(rider);room.tick(performance.now(),crash?null:rider);
  if(air){
   // The intro gesture hint is centered, so keep any active combo clear of it.
   const tipFloor=spinTipLearned?-Infinity:567*($('list').childElementCount>=4?.56:.5)+55-top;
   effects.drawCombo(p,tipFloor);
  }
  if(air&&landingError()&&remaining<.24){
   ctx.strokeStyle='#ed1429';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,0,10+Math.sin(clock*30)*3,0,tau);ctx.stroke();
  }
 }
 ctx.restore();
 if(fingers.size&&g.phase==='air'&&!paused&&!fair&&prog.tricks.length)drawGesture();
}
function loop(now){
 const dt=Math.min(.1,(now-last)/1000);last=now;
 if(paused&&!document.hidden)room.tick(now,null);
 if(!paused&&!document.hidden){
  clock+=dt;sfx.pump();
  if(!['home','over'].includes(g.phase)){
   acc+=dt;while(acc>=1/120&&g.phase!=='over'){step(1/120);acc-=1/120}
  }
  if(g.phase!=='over')countUp();
  draw();
  if(spinTipLearned&&g.phase==='air'&&!$('hot-gesture').hidden){
   const phase=clamp(((clock-demoStart)%1.3-.18)/.85,0,1);
   hotDemo.setTransform(3,0,0,3,0,0);hotDemo.clearRect(0,0,56,32);
   drawTouches(hotDemo,gear.byId[g.scoring.target],phase,true);
  }
  if(modal==='trick-list'||(modal==='reveal'&&!$('prize').hidden))paintPreview();
 }
 requestAnimationFrame(loop);
}
function pause(on){
 if(!['ground','air'].includes(g.phase))return;
 paused=on;releaseDrag();show('pause',on);show('pause-btn',!on);
 if(on)sfx.suspend();else sfx.unlock();
}
$('pause-btn').onclick=()=>pause(true);$('resume').onclick=()=>pause(false);
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause(true);sfx.suspend()}});
// On iOS, touching the canvas is not sufficient to unlock playback on
// pointerdown. Launch on the native click, before hiding any home UI.
$('start').onclick=start;
canvas.addEventListener('click',()=>{if(g.phase==='home')start()});
for(const type of ['pointerdown','pointerup','touchend','keydown','click']){
 document.addEventListener(type,e=>{
  if(!e.isTrusted||paused||document.hidden)return;
  if(g.phase==='home'){
   if(type==='pointerup'||type==='touchend')return;
   // The genuine launch event itself unlocks the audio.
   if((e.target===canvas||e.target===$('start'))&&(type==='click'||type==='pointerdown'))return;
  }
  if(type==='pointerdown'&&e.pointerType!=='mouse')return;
  if(type==='pointerup'&&e.pointerType==='mouse')return;
  // Retry on the next actual interaction if WebKit interrupted playback.
  sfx.unlock();
 },{capture:true,passive:true});
}
// A single pointer always steers. With two touches, either hand can
// anchor the gesture. All distances start where the second touch joined.
const fingers=new Map();
const holdDelay=125,holdFill=170;
let stroke=null,pair=null;
function resetControls(){
 fingers.clear();drag=null;stroke=null;pair=null;
}
function releaseDrag(){
 if(drag?.mode==='spin'&&g.phase==='air'){
  motion.release(g,drag.velocity*Math.exp(-Math.max(0,performance.now()-drag.lastMove-20)/54));
 }
 resetControls();
}
function rebaseControls(tap=false,keepHold=false){
 const rect=canvas.getBoundingClientRect(),scale=319/rect.width;
 stroke=null;pair=null;drag=null;
 for(const p of fingers.values()){
  if(!keepHold||p.travelPeak>7||p.holdAt==null)p.holdAt=performance.now();
  p.x=p.clientX;p.y=p.clientY;p.scale=scale;p.peak=0;p.dx=p.dy=0;p.item=null;p.travelPeak=0;p.peakX=0;p.returnTrick=null;p.trail=[[0,0]];
  p.localX=(p.x-rect.left)*scale;p.localY=(p.y-rect.top)*scale;
 }
 if(fingers.size===1){
  const p=fingers.values().next().value;
  drag={mode:'',touch:p.touch,base:motion.projected(g),tapUntil:tap?g.time+.3:0,lastX:0,lastMove:performance.now(),
   lastTime:p.timeStamp,velocity:0};
 }
}
function bothMoving(){
 const [a,b]=fingers.values();
 return !!b&&a.travelPeak>=18&&b.travelPeak>=18;
}
function drawGesture(){
 const [first,second]=fingers.values();
 if(!first.touch)return;
 const canHold=prog.tricks.some(id=>gear.byId[id]&&!gear.byId[id].pair);
 const swiping=second&&(stroke||(first.travelPeak>second.travelPeak?first:second));
 const anchor=second?(swiping===first?second:first):first;
 // A stationary finger arms independently of when the other finger lands.
 // Neither finger is a hold anchor during a genuine two-finger stroke.
 const twoMoving=second&&(pair||bothMoving()||(!stroke&&gear.byId[g.scoring.target]?.pair));
 const elapsed=performance.now()-anchor.holdAt;
 const holding=canHold&&!twoMoving&&(second||!drag?.mode)&&anchor.touch&&anchor.travelPeak<=7&&elapsed>=holdDelay;
 const fill=reduce?1:clamp((elapsed-holdDelay)/holdFill,0,1);
 const size=319/(canvas.width/devicePixelRatio),radius=clamp(52*size,42,58);
 ctx.save();ctx.lineCap='round';
 function ring(p){
  const hx=p.localX+p.dx,hy=p.localY+p.dy;
  ctx.beginPath();ctx.arc(hx,hy,radius,0,tau);
  ctx.strokeStyle='#111';ctx.lineWidth=6;ctx.stroke();
  ctx.beginPath();ctx.arc(hx,hy,radius,-tau/4,tau*(fill-.25));
  ctx.strokeStyle='#ffcf27';ctx.lineWidth=3.5;ctx.stroke();
 }
 function trail(p){
  if(p.travelPeak<=7)return;
  // Keep the real samples, softly rounding joins without inventing a path
  // from the gesture's start, highest point and final destination.
  const pts=p.trail;
  ctx.save();ctx.translate(p.localX,p.localY);
  ctx.beginPath();ctx.moveTo(0,0);
  for(let i=1;i<pts.length-1;i++){
   const [x,y]=pts[i],[nx,ny]=pts[i+1];
   ctx.quadraticCurveTo(x,y,(x+nx)/2,(y+ny)/2);
  }
  ctx.lineTo(p.dx,p.dy);
  ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='#ffcf27';ctx.stroke();ctx.restore();
 }
 if(holding)ring(anchor);
 if(second){trail(first);trail(second)}
 const item=pair||(!bothMoving()&&stroke?.item);
 if(item&&canDo(item.id)){
  ctx.font='900 11px Arial';ctx.textAlign='center';ctx.fillStyle='#111';
  const x=pair?(first.localX+first.dx+second.localX+second.dx)/2:stroke.localX+stroke.dx;
  const y=pair?Math.min(first.localY+first.dy,second.localY+second.dy):stroke.localY+stroke.dy;
  const tx=clamp(x,49,270),ty=y>90?y-(pair?48:46):y+68;
  ctx.fillRect(tx-44,ty-12,88,18);ctx.fillStyle='#ffcf27';ctx.fillText(item.name.toUpperCase(),tx,ty+1);
 }
 ctx.restore();
}
canvas.onpointerdown=e=>{
 if(paused||e.button!==0)return;
 if(g.phase==='home'){if(e.isPrimary&&e.pointerType==='mouse')start();return}
 if(!['ground','air'].includes(g.phase))return;
 const touch=e.pointerType==='touch';
 if(fingers.size){
  if(fingers.size!==1||!touch||!drag?.touch||fair||!prog.tricks.length)return;
  // Switching fingers must never fling the rider or replay a queued drag.
  if(g.tracking)motion.release(g,0);
  if(g.buffer?.type==='drag')g.buffer=null;
  haptic();
 }
 canvas.setPointerCapture(e.pointerId);
 fingers.set(e.pointerId,{touch,clientX:e.clientX,clientY:e.clientY,timeStamp:e.timeStamp,holdAt:performance.now(),travelPeak:0});
 rebaseControls(true,true);
};
canvas.onpointermove=e=>{
 const p=fingers.get(e.pointerId);
 if(!p||paused)return;
 p.clientX=e.clientX;p.clientY=e.clientY;p.timeStamp=e.timeStamp;
 const x=(p.clientX-p.x)*p.scale,y=(p.clientY-p.y)*p.scale;
 p.dx=x;p.dy=y;p.travelPeak=Math.max(p.travelPeak,Math.hypot(x,y));
 if(fingers.size===2){
  if(g.phase!=='air')return;
  // Coalesced pointer events preserve curves even when the browser batches
  // input into a single frame. Use the same real samples for recognition.
  const samples=e.type==='pointermove'&&e.getCoalescedEvents?e.getCoalescedEvents():[];
  for(const sample of [...samples,e]){
   const sx=(sample.clientX-p.x)*p.scale,sy=(sample.clientY-p.y)*p.scale;
   if(!Number.isFinite(sx)||!Number.isFinite(sy))continue;
   const last=p.trail[p.trail.length-1];
   if(Math.hypot(sx-last[0],sy-last[1])>=.8){
    if(p.trail.length>=192)p.trail=p.trail.filter((_,i)=>i%2===0);
    p.trail.push([sx,sy]);
   }
   p.travelPeak=Math.max(p.travelPeak,Math.hypot(sx,sy));
   p.item=gear.trace(p,sx,sy);
   if(!stroke&&p.item)stroke=p;
  }
  const [a,b]=fingers.values();
  pair=gear.tracePair(a,b);
  return;
 }
 const distance=Math.hypot(x,y);
 if(!drag.mode&&distance>7){
  // A diagonal can be shallow or steep, and is screen-relative on either wall.
  // Give ambiguous curved starts a few more pixels before locking a gesture;
  // clear horizontal/vertical steering and short released flicks stay responsive.
  const angle=Math.atan2(Math.abs(y),Math.abs(x))*180/Math.PI;
  const ambiguous=angle>10&&angle<80;
  if(e.type!=='pointerup'&&distance<(ambiguous?22:16)&&e.timeStamp-drag.lastTime<(ambiguous?75:55))return;
  if(angle>=18&&angle<=72){
   drag.mode='twist';act('flip',Math.sign(y),Math.sign(x));
  }else if(angle>72){
   drag.mode='flip';act('flip',Math.sign(y));
  }else drag.mode='spin';
 }
 if(drag.mode!=='spin'||x===drag.lastX)return;
 const dt=clamp((e.timeStamp-drag.lastTime)/1000,.006,.15);
 const v=clamp((x-drag.lastX)/108/dt,-10,10);
 drag.velocity+=(v-drag.velocity)*(1-Math.exp(-dt/.033));
 drag.lastTime=e.timeStamp;drag.lastX=x;drag.lastMove=performance.now();
 if(g.phase==='air'){
  g.tracking=true;g.coast=0;g.target=drag.base+x/108;
 }else if(g.phase==='ground')g.buffer={type:'drag',x,velocity:drag.velocity,at:g.time};
};
function endPointer(e){
 if(!fingers.has(e.pointerId))return;
 const up=e.type==='pointerup'&&!paused;
 if(up)canvas.onpointermove(e);
 if(fingers.size===2){
  const item=up&&(pair||(!bothMoving()&&stroke?.item));
  fingers.delete(e.pointerId);
  // The remaining thumb can steer immediately without a jump or a phantom tap.
  rebaseControls();
  if(item&&canDo(item.id))special(item);
  return;
 }
 if(up&&!drag.mode&&g.time<drag.tapUntil)act('tap');
 releaseDrag();
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=endPointer;
window.addEventListener('keydown',e=>{
 if(e.repeat||$('about-game').open)return;
 if(modal){if(e.key==='Escape')closePanel();return}
 if(e.key==='Escape'){
  pause(!paused);
  return;
 }
 if(g.phase==='home'&&e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();start();return}
 if(paused||!['ground','air'].includes(g.phase))return;
 const item=gear.tricks.find(t=>t.key===e.key.toUpperCase());
 if(item&&canDo(item.id)){e.preventDefault();special(item);return}
 const action={ArrowUp:['flip',-1,e.shiftKey?1:0],ArrowDown:['flip',1,e.shiftKey?1:0],ArrowLeft:['spin',-1],ArrowRight:['spin',1],Space:['tap']}[e.code];
 if(action){e.preventDefault();act(...action)}
});

function toast(text){
 label('ui-toast',text);show('ui-toast',true);clearTimeout(toast.timer);
 toast.timer=setTimeout(()=>show('ui-toast',false),1600);
}
const upgrades=[
 ['snap','Landing assist','More room to land','↻',[25,75,200]],
 ['perfect','Perfect Landing',level=>'Perfect landings: +'+perfectBonus[level]+'% next jump','✦',[50,150,400]],
 ['lives','Extra life','Recover after a fall','♥',[300,700]]
];
function shop(){
 refreshShop();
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
 $('upgrades').replaceChildren();
 for(const [id,title,desc,icon,prices] of upgrades){
  const lv=prog[id],card=document.createElement('div');card.className='upgrade';
  const bars=prices.map((_,i)=>'<i class="'+(i<lv?'filled':'')+'"></i>').join('');
  const detail=typeof desc==='function'?desc(Math.min(lv+1,prices.length)):desc;
  card.innerHTML='<b>'+icon+'</b><div class="upgrade-copy"><strong>'+title+'</strong><small>'+detail+'</small></div><div class="levels">'+bars+'</div>';
  price(card,prices[lv],'MAX',()=>{
   prog[id]++;toast(title+' upgraded');analytics('upgrade_purchase',{upgrade:id,level:lv+1,coins:prices[lv]});
  });$('upgrades').append(card);
 }
}
function arrowSVG(t){
 if(t.pair){
  const arrow=(x,dx)=>'<path d="M0 7V-7M-5 -2L0 -7L5 -2" transform="translate('+x+' 12) rotate('+Math.atan2(dx,-t.y)*180/Math.PI+')"/>';
  return '<svg class="pair" viewBox="0 0 40 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">'+arrow(10,t.x)+arrow(30,-t.x)+'</svg>';
 }
 const route=t.back?'M7 21V4Q7 2 9 2H15Q17 2 17 4V21M13 17L17 21L21 17':'M12 21V3M5 10L12 3L19 10';
 const angle=Math.atan2(t.x,-t.y)*180/Math.PI;
 return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+route+'" transform="rotate('+angle+' 12 12)" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function iconHat(el,id){
 const c=el.getContext('2d'),scale=id.startsWith('hat-')?2.35:3;
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,el.width,el.height);
 c.setTransform(scale,0,0,scale,el.width/2,el.height*.76);c.fillStyle='#111';c.beginPath();c.arc(0,0,6.28,0,tau);c.fill();
 gear.hat(c,id);
}
// Results offers stay in place for this run, even as the balance changes.
const coinMarkup='<span class="coin-icon" aria-hidden="true"></span>';
let modal=null,opener=null,selection,previewStart=0,prizeTimer=0;
function openPanel(id,focus){
 if(modal||!$('ranking').hidden||!['home','over'].includes(g.phase))return false;
 modal=id;opener=document.activeElement;
 clearTimeout(toast.timer);show('ui-toast',false);
 for(const child of stage.children)child.inert=child.id!==id;
 show(id,true);$(focus).focus({preventScroll:true});
 return true;
}
function closePanel(){
 if(!modal)return;
 if(modal==='ranking'){
  if($('rank-close').hidden&&$('rank-continue').disabled)return;
  rankEpoch++;
 }
 if(modal==='reveal'&&$('prize').hidden){revealCard();return}
 show(modal,false);modal=null;
 for(const child of stage.children)child.inert=false;
 if(!opener?.disabled)opener?.focus({preventScroll:true});
 else $('open-tricks').focus({preventScroll:true});
}
function commitGear(next){
 if(!write(key,next)){toast('Could not save purchase');return false}
 Object.assign(prog,next);heads();
 if(g.phase==='over')shop();
 return true;
}
function hatCanvas(id){
 const el=document.createElement('canvas');el.width=96;el.height=84;
 el.setAttribute('aria-hidden','true');iconHat(el,id);return el;
}
function refreshShop(){
 const list=$('shop');list.replaceChildren();
 for(const h of g.offers){
  const card=document.createElement('div'),name=document.createElement('strong'),b=document.createElement('button');
  card.className='offer';name.textContent=h.name;b.className='price';b.dataset.hat=h.id;
  const owned=prog.hats.includes(h.id);
  b.disabled=owned||prog.wallet<h.cost;
  b.innerHTML=owned?'OWNED':h.cost+' '+coinMarkup;
  b.setAttribute('aria-label',h.name+(owned?' owned':' for '+h.cost+' coins'));
  b.onclick=()=>{
   if(modal||g.phase!=='over'||!g.offers.includes(h)||prog.hats.includes(h.id)||prog.wallet<h.cost)return;
   if(!commitGear({...prog,wallet:prog.wallet-h.cost,hats:[...prog.hats,h.id],hat:h.id}))return;
   if(!reduce)coinImpact(list.querySelector('[data-hat="'+h.id+'"]'));
   analytics('skin_purchase',{skin:h.id,coins:h.cost});sfx.purchase();haptic();toast(h.name+' equipped');
  };
  card.append(hatCanvas(h.id),name,b);list.append(card);
 }
 if(!list.children.length)list.innerHTML='<div class="shop-complete">COLLECTION COMPLETE ✓</div>';
 label('open-hats','MY HATS · '+prog.hats.length+' / '+(gear.hats.length-1));
 label('trick-count',prog.tricks.length+' / '+gear.tricks.length);
 const complete=prog.tricks.length===gear.tricks.length;
 $('buy-box').disabled=complete||prog.wallet<gear.boxPrice;
 label('box-desc',complete?'All tricks unlocked':fair?'New Classic trick':'New trick guaranteed');
 $('box-price').innerHTML=complete?'✓':gear.boxPrice+' '+coinMarkup;
}
function showHats(){
 if(!openPanel('collection','close-collection'))return;
 analytics('collection_open');
 const grid=$('collection-grid');grid.replaceChildren();
 label('collection-count',prog.hats.length+' / '+(gear.hats.length-1));
 for(const h of gear.hats){
  const b=document.createElement('button'),owned=!h.cost||prog.hats.includes(h.id);
  b.className='collection-item'+(owned?h.id===prog.hat?' equipped':'':' locked');
  b.disabled=!owned;
  if(owned){
   const name=document.createElement('span');name.textContent=h.name;
   b.append(hatCanvas(h.id),name);b.setAttribute('aria-pressed',String(h.id===prog.hat));
   b.onclick=()=>{
    if(h.id!==prog.hat&&!commitGear({...prog,hat:h.id}))return;
    analytics('skin_equip',{skin:h.id});sfx.tick();closePanel();toast(h.name+' equipped');
   };
  }else b.innerHTML='<b>?</b>';
  grid.append(b);
 }
}
$('ready-collection').onclick=$('open-hats').onclick=showHats;
$('close-collection').onclick=closePanel;
$('collection').onclick=e=>{if(e.target===$('collection'))closePanel()};

// Reference book. Locked moves have no names, gestures, shortcuts or previews in the UI.
const basics=[
 ['up','180° Up',0,-1,50,'Swipe up'],['down','180° Down',0,1,50,'Swipe down'],
 ['left','Spin Left',-1,0,50,'Drag left for one full spin'],['right','Spin Right',1,0,50,'Drag right for one full spin'],
 ['upTwist','Twist Up',1,-1,300,'Swipe diagonally up, left or right'],
 ['downTwist','Twist Down',1,1,150,'Swipe diagonally down, left or right'],
 ['pose','Pose',0,0,50,'Tap in the air to cycle through six poses'],
 ['combo','180° + Twist',0,-1,SkateScoring.comboPoints,'Swipe up, then diagonally up in the same jump']
].map(([id,name,x,y,points,hint])=>({id,name,x,y,points,hint}));
function moveIcon(item){
 if(item.id==='pose')return '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="10" cy="10" r="4"/></svg>';
 if(item.id==='combo')return '<svg viewBox="0 0 24 20" aria-hidden="true"><path d="M5 18V3M1 7L5 3L9 7M11 16L22 5M14 5H22V13" stroke="currentColor" fill="none" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>';
 return arrowSVG(item);
}
function showList(){
 if(!openPanel('trick-list','list-close'))return;
 analytics('trick_list_open',{phase:g.phase});
 label('list-count',prog.tricks.length+' / '+gear.tricks.length);
 const buttons=new Map();
 for(const [id,items] of [['basics',basics],['unlocks',gear.tricks]]){
  const grid=$(id);grid.replaceChildren();
  for(const item of items){
   const b=document.createElement('button');
   if(id==='unlocks'&&!prog.tricks.includes(item.id)){
    b.disabled=true;b.textContent='????';
   }else{
    b.innerHTML=moveIcon(item)+'<strong>'+item.name+'</strong>';
    buttons.set(item.id,b);
    b.onclick=()=>{sfx.tick();selectMove(item)};
   }
   grid.append(b);
  }
 }
 function selectMove(item){
  selection=item;previewStart=clock;
  for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(id===item.id));
  label('item-name',item.name);
  label('item-sub',item.points.toLocaleString('en-US')+' PTS'+(item.key?' · KEY '+item.key:''));
  label('item-tip',item.hint||(item.pair?'2 fingers · '+item.gesture+' at the same time.':'2 fingers · Hold one. Swipe '+item.gesture+' with the other.'));
  paintPreview();
 }
 selectMove(gear.byId[prog.featured]||basics[0]);
}
$('list-close').onclick=closePanel;
$('open-tricks').onclick=$('ready-tricks').onclick=showList;
const preview=$('gear-demo').getContext('2d'),model=renderer(preview);
const cardCtx=$('card-demo').getContext('2d'),cardModel=renderer(cardCtx);
function basicPose(item,f,t){
 const turn=f*f*(3-2*f),id=item.id;
 if(id==='pose'){
  const pose=poses[poseOrder[Math.floor(t/2.15)%poseOrder.length]];
  return {joints:neutral.map((v,i)=>v+(pose[i]-v)*Math.min(1,f*6,(1-f)*6))};
 }
 if(id==='combo'){
  const first=clamp(f*2,0,1),next=clamp(f*2-1,0,1);
  return {yaw:-Math.PI*(first+next),twist:tau*next,flip:-tau*next};
 }
 if(!item.y)return {spin:item.x*tau*turn};
 const twist=id.endsWith('Twist');
 return {yaw:Math.PI*item.y*turn,twist:twist?tau*turn:0,flip:twist?tau*item.y*turn:0};
}
// The same paths drive the small live cue and the larger Trick List diagram.
function drawTouches(c,item,progress,small){
 const f=reduce?0:progress*progress*(3-2*progress);
 function dot(x,y,r){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=small?'white':'#ffcc27';c.fill();c.stroke();
 }
 function contact(x,dx,dy){
  c.save();c.translate(x,small?16:62);
  c.lineCap=c.lineJoin='round';c.strokeStyle='#111';c.lineWidth=small?1.8:2.5;
  if(!dx&&!dy){
   c.beginPath();c.arc(0,0,small?8:13,0,tau);c.stroke();dot(0,0,small?4:7);
  }else{
   c.rotate(Math.atan2(dx,-dy));
   const h=small?9:25,w=small?5:10,tip=small?4.5:7;
   const path=item.back?[[-w,h],[-w,-h],[w,-h],[w,h]]:[[0,h],[0,-h]];
   const [ex,ey]=path.at(-1),v=item.back?-tip:tip;
   c.beginPath();for(const [a,b] of path)c.lineTo(a,b);
   c.moveTo(ex-tip,ey+v);c.lineTo(ex,ey);c.lineTo(ex+tip,ey+v);c.stroke();
   const u=f*(path.length-1),i=Math.min(path.length-2,Math.floor(u)),k=u-i;
   const [a,b]=path[i],[d,e]=path[i+1];
   dot(a+(d-a)*k,b+(e-b)*k,small?3.5:6);
  }
  c.restore();
 }
 contact(small?14:155,item.pair?item.x:0,item.pair?item.y:0);
 contact(small?42:225,item.pair?-item.x:item.x,item.y);
 if(!small){
  c.fillStyle='#111';c.font='bold 9px Arial';c.textAlign='center';
  c.fillText('2 FINGERS',190,18);
  if(item.pair)c.fillText(item.gesture.toUpperCase(),190,111);
  else{c.fillText('HOLD',155,111);c.fillText('SWIPE',225,111)}
 }
}
function paintPreview(){
 const item=selection,elapsed=reduce ? .67 : clock-previewStart,t=elapsed%2.15;
 const f=clamp((t-.25)/1.15,0,1),card=modal==='reveal';
 const stunt=item.key?gear.frame(item.id,f,neutral):basicPose(item,f,elapsed);
 const c=card?cardCtx:preview,x=card?140:72;
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,280,170);
 c.fillStyle='#1112';c.beginPath();c.ellipse(x,card?156:115,27-7*Math.sin(Math.PI*f),2.2,0,0,tau);c.fill();
 (card?cardModel:model).skater({x,y:(card?138:103)-9*Math.sin(Math.PI*f),a:0,scale:card?1.98:1.45,hat:prog.hat,...stunt});
 if(card)return;
 if(item.id==='pose'){
  c.beginPath();c.arc(205,60,17,0,tau);c.lineWidth=3;c.strokeStyle='#111';c.stroke();
  c.fillStyle='#ffcb28';c.beginPath();c.arc(205,60,t<.55?12:7,0,tau);c.fill();c.stroke();
  c.fillStyle='#111';c.font='bold 10px Arial';c.textAlign='center';c.fillText(poseOrder[Math.floor(elapsed/2.15)%poseOrder.length],205,98);return;
 }
 if(item.key){drawTouches(c,item,clamp((t-.35)/.8,0,1),false);return}
 const angle=item.id==='combo'&&f>.5?Math.PI/4:Math.atan2(item.x,-item.y);
 c.save();c.translate(205,62);c.rotate(angle);
 c.lineCap='round';c.lineJoin='round';
 c.beginPath();c.moveTo(0,26);c.lineTo(0,-26);
 c.moveTo(-7,-19);c.lineTo(0,-26);c.lineTo(7,-19);
 c.strokeStyle='#111';c.lineWidth=3;c.stroke();
 const swipe=item.id==='combo'?(f<=.5?2*f:2*f-1):(t-.35)/.8;
 c.translate(0,26-52*(reduce?0:clamp(swipe,0,1)));
 c.fillStyle='#ffcc27';c.beginPath();c.arc(0,0,6,0,tau);c.fill();c.lineWidth=1.6;c.stroke();
 c.restore();
}

// Save the result before the animation. A refresh never charges for a lost card.
$('buy-box').onclick=()=>{
 if(modal||g.phase!=='over'||prog.wallet<gear.boxPrice||!$('ranking').hidden)return;
 const item=gear.drawTrick(prog.tricks);
 if(!item)return;
 if(!commitGear({...prog,wallet:prog.wallet-gear.boxPrice,tricks:[...prog.tricks,item.id],featured:item.id}))return;
 selection=item;
 show('prize',false);show('skip-box',true);$('reveal').classList.remove('opened');
 openPanel('reveal','skip-box');
 sfx.unlock();haptic('medium');
 if(reduce)revealCard();
 else{
  sfx.thud();sfx.tone(120,.64,'triangle',.16,1040);
  prizeTimer=setTimeout(revealCard,710);
 }
 analytics('trick_purchase',{trick:item.id,coins:gear.boxPrice});
};
function revealCard(){
 clearTimeout(prizeTimer);
 if(modal!=='reveal'||!$('prize').hidden)return;
 const item=selection;
 label('serial','NO. '+String(gear.tricks.indexOf(item)+1).padStart(2,'0')+' / '+gear.tricks.length);
 label('card-title',item.name);label('card-value',item.points+' PTS');
 label('card-gesture','2 FINGERS · '+item.gesture.toUpperCase());
 label('card-tip',item.pair?'Move both at the same time.':'Hold one finger. Swipe with the other.');
 $('card-icon').innerHTML=arrowSVG(item);
 show('skip-box',false);show('prize',true);
 $('reveal').classList.add('opened');
 previewStart=clock;paintPreview();
 $('claim').focus({preventScroll:true});
 sfx.noiseBurst(.13,4200,.2);sfx.purchase();haptic('medium');
 if(!reduce)celebrate($('reveal'));
}
$('skip-box').onclick=revealCard;
$('claim').onclick=closePanel;

let rankEpoch=0;
const number=n=>Number(n).toLocaleString('en-US');
$('pilot-edit').onclick=()=>{
 $('pilot-name').value=online.name;
 openPanel('pilot-form','pilot-name');
};
$('pilot-cancel').onclick=closePanel;
$('pilot-form').onsubmit=e=>{
 e.preventDefault();
 if(!online.setName($('pilot-name').value)){$('pilot-name').value='';$('pilot-name').focus();return}
 label('player',online.name);closePanel();toast('Name saved');
};
function submitScore(run){
 if(run.upload)return run.upload;
 label('result-rank','SAVING SCORE…');
 run.upload=(async()=>{
  let posted=false;
  try{
   await online.finish(run.session,run.score,run.hat,fair?undefined:run.maxAltitude);
   posted=true;
   const data=await online.rank('all',challenge.day);
   if(g===run)label('result-rank',data.me?(fair?'DAILY':'GLOBAL')+' RANK #'+number(data.me.rank):'LEADERBOARD');
   return data;
  }catch{
   if(g===run)label('result-rank',posted?'LEADERBOARD':'SAVED LOCALLY · RANKS');
   return null;
  }
 })();
 return run.upload;
}
function rankRow(result){
 const row=document.createElement('div');row.className='rank-row'+(result.you?' is-you':'');
 const pos=document.createElement('span'),name=document.createElement('span'),score=document.createElement('strong');
 pos.className='rank-pos';pos.textContent='#'+number(result.rank);
 name.className='rank-name';name.textContent=result.name+(result.you?' · YOU':'');
 score.className='rank-score';score.textContent=number(result.score);
 row.append(pos,hatCanvas(result.skin||'none'),name,score);
 return row;
}
function showRanks({top,me}){
 const root=$('rank-rows');
 root.replaceChildren(...top.map(rankRow));
 if(!top.length)label('rank-rows','No scores yet. Be the first!');
 const pinned=me&&me.rank>100;
 show('rank-me',!!pinned);
 $('rank-me').replaceChildren();
 if(pinned)$('rank-me').append(rankRow(me));
 // Fit whole rows above the name field, as in Dropball.
 root.style.maxHeight='';
 const height=root.querySelector('.rank-row')?.offsetHeight;
 if(height&&root.clientHeight>=height)root.style.maxHeight=Math.floor(root.clientHeight/height)*height+'px';
}
function localRanks(period){
 label('rank-scope','OFFLINE · ON THIS DEVICE');show('rank-scope',true);
 const start=new Date();start.setUTCHours(0,0,0,0);
 if(period==='week')start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7);
 const rows=prog.runs.filter(r=>r.day===challenge.day&&(fair||period==='all'||r.time>=+start))
  .sort((a,b)=>b.score-a.score).slice(0,100);
 showRanks({top:rows.map((r,i)=>({...r,rank:i+1,name:new Date(r.time).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}))});
 if(!rows.length)label('rank-rows','No saved runs for this period.');
}
async function ranking(period='all',first=false){
 if(modal!=='ranking'){
  show('rank-record',first);show('rank-name-form',first);show('rank-continue',false);
  show('rank-close',!first);show('rank-scope',!first||fair);
  if(first){
   label('rank-record-score',($('new-best').hidden?'YOUR SCORE':'NEW PERSONAL BEST')+' · '+fmt(g.score));
   show('rank-record-status',true);
   label('rank-record-status','Choose a public nickname to post your score.');
   $('rank-name-input').value='';$('rank-name-input').setCustomValidity('');
   $('rank-continue').disabled=true;
  }
  if(!openPanel('ranking',first?'rank-rows':'rank-close'))return;
  analytics('leaderboard_open',{phase:g.phase});
 }
 const ticket=++rankEpoch,root=$('rank-rows');
 for(const tab of document.querySelectorAll('[data-period]')){
  tab.disabled=first;
  tab.setAttribute('aria-pressed',String(tab.dataset.period===period));
  tab.onclick=()=>ranking(tab.dataset.period);
 }
 label('rank-title',fair?'DAILY RANKS':'LEADERBOARD');
 label('rank-scope',fair?challenge.day:'GLOBAL');show('rank-me',false);root.scrollTop=0;
 label('rank-rows','Loading scores…');
 try{
  if(g.phase==='over')await g.upload;
  const data=await online.rank(period,challenge.day);
  if(ticket===rankEpoch)showRanks(data);
 }catch{
  if(ticket!==rankEpoch)return;
  if(first){
   show('rank-close',true);
   label('rank-record-status','Score saved on this device. Choose a nickname for future runs.');
  }
  localRanks(period);
 }
}
$('rank-name-input').oninput=e=>e.target.setCustomValidity('');
$('rank-name-form').onsubmit=async e=>{
 e.preventDefault();
 if(modal!=='ranking'||$('rank-name-form').hidden||online.name)return;
 const input=$('rank-name-input');
 if(!online.setName(input.value)){
  input.setCustomValidity('Choose a name first.');input.reportValidity();return;
 }
 const ticket=++rankEpoch;
 input.blur();label('player',online.name);
 show('rank-name-form',false);show('rank-continue',true);
 label('rank-record-status','Finding your new position…');
 const data=await submitScore(g);
 if(ticket!==rankEpoch)return;
 show('rank-record-status',!data?.me);
 if(!data?.me)label('rank-record-status','Score saved on this device.');
 if(data){
  show('rank-scope',fair);label('rank-scope',fair?challenge.day:'GLOBAL');
  showRanks(data);
 }else localRanks('all');
 const row=$('ranking').querySelector('.rank-row.is-you');
 if(row){
  const root=$('rank-rows');
  if(row.parentElement===root)root.scrollTop=Math.max(0,data.me.rank-3)*row.offsetHeight;
  if(!reduce)row.animate?.([{opacity:.2,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],{duration:350,easing:'ease-out'});
  sfx.rankLand();
 }
 $('rank-continue').disabled=false;
 $('rank-continue').focus({preventScroll:true});
};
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
function celebrate(layer=stage){
 if(layer===stage)sfx.rankLand();
 if(reduce)return;
 for(let i=0;i<66;i++){
  const bit=document.createElement('i');bit.className='paper-bit';
  bit.style.left=rand(0,100)+'%';bit.style.background=['#ff2828','#ffca15','#126eff','#151515'][i%4];
  layer.append(bit);
  bit.animate([{transform:'translateY(-12px)'},{transform:'translate('+rand(-72,72)+'px,590px) rotate('+rand(360,970)+'deg)'}],
   {duration:rand(1150,2300),delay:rand(0,650),easing:'ease-in'}).finished.then(()=>bit.remove());
 }
}
function finish(){
 rememberHeight(g);
 g.phase='over';
 for(const id of ['hud','tricks','boost','pause-btn','spin-tip'])show(id,false);
 const record=g.score>best;best=Math.max(best,g.score);
 prog.runs.push({day:challenge.day,score:g.score,skin:g.hat,time:Date.now(),...(!fair?{height:g.maxAltitude}:{})});prog.runs=prog.runs.slice(-1000);
 if(fair){
  SkateChallenge.record(challenge.day,g.score);
  analytics('challenge_complete',{score:g.score,duration_seconds:Math.round(g.time)});
  if(challenge.target!==null&&g.score>challenge.target)analytics('challenge_beaten',{score:g.score});
  label('daily-info',challenge.day+' · HOT TRICKS ×2');
  label('target-result',challenge.target===null?'BEST JUMP · '+trickCount(g.peak):(g.score>challenge.target?'YOU BEAT ':'TARGET ')+challenge.target);
  show('today',challenge.day!==SkateChallenge.today());$('today').href=SkateChallenge.dailyQuery();
 }else{
  prog.best=best;prog.wallet+=g.runCoins;
 }
 g.offers=gear.offers(prog.hats);shop();save();show('daily-results',fair);show('new-best',record);label('over-score',fmt(g.score));
 label('over-best','BEST '+fmt(best));
 show('over-height',!fair);if(!fair)label('over-height','HEIGHT '+g.maxAltitude.toLocaleString('en-US')+' m · BEST '+prog.bestHeight.toLocaleString('en-US')+' m');
 label('death-explanation',g.reason);label('over-wallet-value',prog.wallet);
 show('earned',g.runCoins>0);label('earned','+'+g.runCoins);
 show('share-bonus',g.runCoins>0&&loadShareQuota()?.count<SHARE_LIMIT);
 show('over',true);$('over').scrollTop=0;if(record)celebrate();
 if(g.runCoins)animateEarnings(g);
 label('result-rank','LEADERBOARD');
 if(g.session&&navigator.onLine){
  if(online.name)submitScore(g);
  else{label('result-rank','SAVED LOCALLY · RANKS');ranking('all',true)}
 }else label('result-rank','SAVED LOCALLY · RANKS');
 analytics('game_over',{score:g.score,skin:g.hat,coins:g.runCoins,duration_seconds:Math.round(g.time),reason:g.reason,max_combo:g.peak,...(!fair?{max_height_m:g.maxAltitude}:{})});
}
$('share-score').onclick=async()=>{
 const run=g,button=$('share-score');button.disabled=true;
 const log=action=>{analytics('score_share_'+action,{score:run.score,skin:run.hat});if(fair)analytics('challenge_share_'+action,{score:run.score})};
 log('open');
 const text='I got '+run.score+' points in Skate 😈\nThink you can beat me?';
 const url=fair?SkateChallenge.shareURL(challenge.day,run.score):location.href.split(/[?#]/)[0]+'?utm_source=skate_share&utm_medium=referral';
 try{
  if(navigator.share){await navigator.share({text,url});log('native')}
  else{await navigator.clipboard.writeText(text+'\n'+url);toast('Challenge copied');log('copy')}
  const quota=loadShareQuota();
  if(g===run&&claimShareBonus(run,prog,quota)){
   analytics('score_share_reward',{score:run.score,coins:run.runCoins});
   saveShareQuota(quota);save();show('share-bonus',false);label('earned','+'+run.runCoins*2);
   label('over-wallet-value',prog.wallet);shop();sfx.coin();
  }
 }catch(e){if(e.name!=='AbortError')toast('Could not share this score')}
 finally{button.disabled=false}
};
for(const id of ['ready-ranking','result-rank'])$(id).onclick=()=>ranking();
$('rank-close').onclick=$('rank-continue').onclick=closePanel;
$('retry').onclick=()=>{analytics('play_again',{previous_score:g.score});menu()};
$('go-home').onclick=e=>{e.preventDefault();menu()};
if(location.hostname.endsWith('githack.com')){
 for(const link of document.querySelectorAll('a[href="https://danielsantalla.com/playground/"]'))link.href='../index.html';
}
menu();setInterval(updateDay,1000);
if(challenge.invalid)toast('Invalid challenge · Classic mode');
if(fair)analytics(challenge.kind==='challenge'?'challenge_received':'daily_open');
if(location.hash==='#about-game')$('about-game').showModal();
requestAnimationFrame(loop);
})();
