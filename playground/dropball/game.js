'use strict';
/* DROPBALL development port. Original supplied constants, sound, economy and skin art.
   Motion calibrated against the 30 fps Pocket capture, simulated at 60 Hz. */
(()=>{
const $=id=>document.getElementById(id),canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false}),stage=$('stage'),frame=$('frame');
// Fill the stage with the existing course width so saved ghost coordinates still wrap.
// The preview opts in at the document root. Other clients and existing
// light-mode tests keep the original palette.
const DARK=document.documentElement?.dataset.theme==='dark';
const INK=DARK?'#f0f0f0':'#111',PAPER=DARK?'#151515':'#fff',
      FLOOR_INK=DARK?'#e8e8e8':'#000',FLOOR_PAPER=DARK?'#1c1c1c':'#fff',
      GRID_DOT=DARK?'rgba(255,255,255,.13)':'rgba(0,0,0,.09)';
const TAU=Math.PI*2,W=307.5,H=W*16/9,STEP=1000/60,shaftW=W,CX=W/2;
const R=.025*W,rowH=.03*W,spacing=.16*W,IMPACT_MS=90,REBOUND_MS=210;
// Keep floor/ghost coordinates unchanged. The capture's 420 px playfield
// contains 360.8 Pocket units. Scale motion, particles and line work together.
const U=W/(440*.82),CAMERA_LINE=W*.5225,FIRST_ROW=240;
const START_Y=FIRST_ROW-W*.435,START_CAMERA=START_Y+W*.105;
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=(v,m)=>((v%m)+m)%m,fmt=n=>String(n).padStart(3,'0');
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{$('save-warning').hidden=false;return false}};
const haptic=style=>{try{navigator.vibrate?.(style==='medium'?25:10)}catch{}};
const physics=Object.freeze({gravity:.38*U,smashGravity:1.35*U,
  bounceVel:-5.2*U,airBrakeClamp:11*U,fastFallClamp:24*U,slowFactor:1});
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
for(const type of ['pointerdown','pointerup','touchend','keydown','click']){
  document.addEventListener(type,e=>{
    if(e.isTrusted===false||phase==='paused'||document.hidden)return;
    // The initial mobile launch is a real native click, not a captured
    // pointerup (which may precede WebKit's user activation).
    if(phase==='start'){
      if(type==='pointerdown'&&e.pointerType!=='mouse')return;
      if(type==='pointerup'||type==='touchend')return;
      if(type==='click'&&(e.target===canvas||e.target===$('start')))return;
    }
    if(type==='pointerdown'&&e.pointerType!=='mouse')return;
    if(type==='pointerup'&&e.pointerType==='mouse')return;
    sfx.unlock();
  },{capture:true,passive:true});
}
const LEGACY_SKINS=[['classic','Classic',0],['outline','Outline',40],['eight','Eight Ball',40],['target','Target',40],['moon','Moon',40],['yinyang','Yin Yang',60],['spiral','Spiral',40],['dice','Dice',40],['eye','Eye',60],['skull','Skull',60],['planet','Planet',60],['earth','Earth',60],['sun','Sun',40],['flower','Flower',40],['cookie','Cookie',40],['orange','Orange',40],['basketball','Basketball',60],['tennis','Tennis',40],['football','Football',40],['vinyl','Vinyl',60],['smiley','Smiley',40],['ghost','Ghost',40],['bomb','Bomb',60],['diamond','Diamond',120],['disco','Disco',120],['watermelon','Watermelon',60],['gold','Gold',120],['glitch','Glitch',120],['polka','Polka Dot',40],['crown','Crown',120],...EXTRA_SKINS].map(([id,name,price])=>({id,name,price}));
const MAGNET_PRICES=[25,300,600,1000,1500],EXTRA_LIFE_PRICES=[50,300,600,1000,1500],FAST_FALL_PRICE=500;
// Only approved artwork is sold. Keep previously bought legacy skins available
// to their owners, and keep their IDs renderable in historical rankings/replays.
const legacyById=new Map(LEGACY_SKINS.map(s=>[s.id,s]));
const SKINS=[LEGACY_SKINS[0],...DropballSkinCatalog.skins.map(s=>({...s,price:legacyById.get(s.id)?.price??s.price}))];
const activeSkinIds=new Set(SKINS.map(s=>s.id));
const allSkinsById=new Map([...LEGACY_SKINS,...SKINS].map(s=>[s.id,s]));
const skinById=id=>allSkinsById.get(id)||SKINS[0];
const collectionSkins=()=>[...SKINS,...LEGACY_SKINS.filter(s=>!activeSkinIds.has(s.id)&&prog.ownedSkins.includes(s.id))];
function loadProgress(){const p=read('dropline_progression_v1',{})||{},owned=[...new Set(['classic',...(Array.isArray(p.ownedSkins)?p.ownedSkins.filter(x=>allSkinsById.has(x)):[])])];return {wallet:Math.max(0,Math.floor(Number(p.wallet)||0)),magnetLevel:clamp(Math.floor(Number(p.magnetLevel??p.levels?.magnet)||0),0,5),extraLifeLevel:clamp(Math.floor(Number(p.extraLifeLevel)||0),0,5),fastFallUnlocked:p.fastFallUnlocked===true,ownedSkins:owned,equippedSkin:owned.includes(p.equippedSkin)?p.equippedSkin:'classic',pendingSkinOffers:Array.isArray(p.pendingSkinOffers)?[...new Set(p.pendingSkinOffers.filter(x=>activeSkinIds.has(x)&&!owned.includes(x)))].slice(0,3):[]}}
let prog=loadProgress(),best=Math.max(0,Number(read('dropline_best',0))||0),phase='start',G,runCoins=0,runBest=best,lastResult=null,rankPeriod='all',justRevealedSkinId=null;
const save=()=>write('dropline_progression_v1',prog);
function drawSkinArt(c,id,r,night=DARK){
  if(!night){drawSkinArtOriginal(c,id,r);return;}
  if(id==='classic'){
    c.fillStyle='#f0f0f0';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
    c.fillStyle='#151515';c.beginPath();c.arc(-r*.35,-r*.35,r*.28,0,TAU);c.fill();
    return;
  }
  drawSkinArtOriginal(c,id,r);
  c.save();c.strokeStyle='#e8e8e8';c.lineWidth=Math.max(.75,r*.065);
  c.beginPath();c.arc(0,0,r-c.lineWidth*.5,0,TAU);c.stroke();c.restore();
}
function drawSkinArtOriginal(c,id,r){if(DropballSkinCatalog.draw(c,id,r))return;const u=r/10,C=(x,y,a,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,a,0,TAU);c.fill()},D=(x,y,a,f)=>C(x*u,y*u,a*u,f),ellipse=(x,y,a,b,rot,f)=>{c.fillStyle=f;c.beginPath();c.ellipse(x*u,y*u,a*u,b*u,rot,0,TAU);c.fill()},line=(pts,color,width=1.6)=>{c.strokeStyle=color;c.lineWidth=width*u;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x*u,y*u):c.moveTo(x*u,y*u));c.stroke()},arc=(x,y,a,s,e,color,width=1.6)=>{c.strokeStyle=color;c.lineWidth=width*u;c.beginPath();c.arc(x*u,y*u,a*u,s,e);c.stroke()},poly=(pts,f)=>{c.fillStyle=f;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x*u,y*u):c.moveTo(x*u,y*u));c.closePath();c.fill()};const B='#000000',F='#FFFFFF',Y='#FFCF27',RED='#E8212E',BLUE='#53B5F9',GREEN='#75F94C',PINK='#E432B7';
c.save();c.beginPath();c.arc(0,0,r,0,TAU);c.clip();
switch(id){
case'outline':C(0,0,r,F);arc(0,0,6.2,0,TAU,B,2.4);D(-3.5,-3.5,2.8,F);break;
case'eight':C(0,0,r,B);C(0,0,r*.52,F);c.fillStyle=B;c.font='800 '+r*.62+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('8',0,r*.06);break;
case'target':C(0,0,r,F);arc(0,0,6.8,0,TAU,B);C(0,0,r*.38,RED);C(0,0,r*.16,F);break;
case'moon':C(0,0,r,B);C(-1.5*u,0,r*.72,Y);C(1.8*u,-1.2*u,r*.62,B);break;
case'yinyang':C(0,0,r,F);c.fillStyle=B;c.beginPath();c.arc(0,0,r,-Math.PI/2,Math.PI/2);c.fill();C(0,-r*.5,r*.5,B);C(0,r*.5,r*.5,F);D(0,-5,1.8,F);D(0,5,1.8,B);break;
case'spiral':C(0,0,r,F);c.strokeStyle=B;c.lineWidth=1.8*u;c.beginPath();for(let a=0;a<=Math.PI*5;a+=.25){let rr=a/(Math.PI*5)*r*.92;a===0?c.moveTo(Math.cos(a)*rr,Math.sin(a)*rr):c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}c.stroke();break;
case'dice':C(0,0,r,F);for(const [x,y] of [[-5,-5],[5,-5],[0,0],[-5,5],[5,5]])D(x,y,1.7,B);break;
case'eye':C(0,0,r,F);ellipse(0,0,8.2,5,0,B);C(0,0,r*.34,BLUE);C(0,0,r*.18,B);D(-1.2,-1.2,.9,F);break;
case'skull':C(0,0,r,F);ellipse(-3.4,-1.5,2.4,3,0,B);ellipse(3.4,-1.5,2.4,3,0,B);poly([[0,1.5],[-1.6,4.5],[1.6,4.5]],B);for(let i=-1;i<=1;i++)line([[i*2.4,6.5],[i*2.4,9]],B,1.2);break;
case'planet':C(0,0,r,'#8762F6');c.strokeStyle=B;c.lineWidth=1.6*u;c.beginPath();c.ellipse(0,u,r*.95,r*.28,-.35,0,TAU);c.stroke();D(-4,-4,1.6,Y);D(3,-5,1.2,F);break;
case'earth':C(0,0,r,BLUE);ellipse(-3.5,-3,3.4,2.4,.4,GREEN);ellipse(3.8,3.5,3,2.2,-.3,GREEN);ellipse(4.5,-4.5,1.8,1.4,0,GREEN);break;
case'sun':C(0,0,r,Y);for(let i=0;i<8;i++){const a=i/8*TAU;line([[Math.cos(a)*6.2,Math.sin(a)*6.2],[Math.cos(a)*9.5,Math.sin(a)*9.5]],B)}C(0,0,r*.45,Y);arc(0,0,4.5,0,TAU,B);break;
case'flower':C(0,0,r,F);for(let i=0;i<6;i++){const a=i/6*TAU;C(Math.cos(a)*r*.52,Math.sin(a)*r*.52,r*.32,PINK)}C(0,0,r*.3,Y);break;
case'cookie':C(0,0,r,'#EFB63F');for(const [x,y] of [[-4,-3],[3.5,-4.5],[0,2],[4.5,4],[-4.5,4.5]])D(x,y,1.5,B);break;
case'orange':C(0,0,r,'#EFB63F');ellipse(2,-8.5,3,1.6,-.5,GREEN);D(-3,-2,.9,B);D(3,1,.9,B);D(-1,4,.9,B);break;
case'basketball':C(0,0,r,'#E93323');line([[-10,0],[10,0]],B);line([[0,-10],[0,10]],B);arc(-10.5,0,6.2,-.9,.9,B);arc(10.5,0,6.2,Math.PI-.9,Math.PI+.9,B);break;
case'tennis':C(0,0,r,GREEN);arc(-9,0,7,-.8,.8,F,2);arc(9,0,7,Math.PI-.8,Math.PI+.8,F,2);break;
case'football':C(0,0,r,F);poly(Array.from({length:5},(_,i)=>[Math.cos(-Math.PI/2+i/5*TAU)*3.2,Math.sin(-Math.PI/2+i/5*TAU)*3.2]),B);for(const [x,y] of [[-6,-5],[6,-5],[-7,4],[7,4],[0,7.5]])D(x,y,1.2,B);break;
case'vinyl':C(0,0,r,B);for(const rr of [8.2,6.6,5])arc(0,0,rr,0,TAU,'rgba(255,255,255,.55)',1);C(0,0,r*.3,Y);D(0,0,.9,B);break;
case'smiley':C(0,0,r,Y);D(-3.5,-3,1.6,B);D(3.5,-3,1.6,B);arc(0,1,5.2,.35,Math.PI-.35,B,1.8);break;
case'ghost':c.fillStyle=F;c.beginPath();c.arc(0,-u,r*.82,Math.PI,0);c.lineTo(r*.82,r*.8);for(let i=0;i<3;i++)c.arc(r*.82-(i+.5)*(r*.55),r*.8,r*.27,0,Math.PI);c.closePath();c.fill();D(-3.2,-2.5,1.7,B);D(3.2,-2.5,1.7,B);ellipse(0,2.5,1.6,2.2,0,B);break;
case'bomb':C(0,0,r,B);c.strokeStyle=B;c.lineWidth=1.8*u;c.beginPath();c.moveTo(3*u,-8*u);c.quadraticCurveTo(7*u,-11*u,8*u,-7*u);c.stroke();D(8,-7,1.8,Y);D(8.8,-8,1,RED);D(-3.5,-3.5,2.6,F);break;
case'diamond':C(0,0,r,BLUE);poly([[-6,-4],[6,-4],[0,8]],F);line([[-6,-4],[6,-4],[0,8],[-6,-4]],B,1.2);for(const x of [0,-3,3])line([[x,-4],[0,8]],B,1.2);break;
case'disco':C(0,0,r,'#D9D9D9');for(let i=0;i<9;i++){c.fillStyle=[PINK,BLUE,Y,GREEN][i%4];c.fillRect(((i%3)-1)*5.5*u-2.2*u,(Math.floor(i/3)-1)*5.5*u-2.2*u,4.4*u,4.4*u)}break;
case'watermelon':C(0,0,r,GREEN);C(0,0,r*.78,F);C(0,0,r*.66,RED);for(const [x,y] of [[-3,-2],[3,-3],[0,3],[-4,4],[4,3.5]])D(x,y,1,B);break;
case'gold':C(0,0,r,Y);line([[-6,-6],[-2,-2]],F,2);line([[1,-7],[5,-3]],F,2);arc(0,0,7.2,0,TAU,B,1.2);break;
case'glitch':C(0,0,r,B);c.fillStyle=BLUE;c.fillRect(-r,-4*u,r*1.5,2.6*u);c.fillStyle=PINK;c.fillRect(-r*.4,1.5*u,r*1.4,2.6*u);c.fillStyle=F;c.fillRect(-5*u,-u,10*u,2*u);break;
case'polka':C(0,0,r,F);for(const [x,y,f] of [[-5,-5,RED],[5,-5,B],[0,0,RED],[-5,5,B],[5,5,RED]])D(x,y,1.8,f);break;
case'crown':C(0,0,r,B);poly([[-6.5,5],[-6.5,-3],[-3.2,1],[0,-5.5],[3.2,1],[6.5,-3],[6.5,5]],Y);D(0,2.5,1.3,RED);break;
default:if(drawExtraSkin(c,id,r))break;C(0,0,r,B);D(-3.5,-3.5,2.8,F);
}c.restore();c.strokeStyle=B;c.lineWidth=Math.max(1.5,r*.12);c.beginPath();c.arc(0,0,r-c.lineWidth/2,0,TAU);c.stroke()}
function preview(id,size=38){const c=document.createElement('canvas'),d=Math.min(devicePixelRatio||1,2);c.width=c.height=Math.round(size*d);c.style.width=c.style.height=size+'px';const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.translate(size/2,size/2);drawSkinArt(x,id,size/2-1);return c}
const challenge=DropballChallenge.parse(location.search),fair=challenge.kind!=='classic';
const courseSeed=challenge.seed??dropballReplaySeed();
let seed=courseSeed;
function courseRoll(){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return seed/4294967296;
}
const courseRand=(lo,hi)=>lo+(hi-lo)*courseRoll();
const peers=fair?null:new DropballGhostWorld();
const replays=fair?null:new DropballReplayWorld(courseSeed);
let playerName=loadPilotName(),session,submitted,rankEpoch=0;
const pendingNameKey='dropball-pending-name-v1';
let recordView=null;
let dailyBest=fair?(DropballChallenge.read()[challenge.day]??0):0;
const lives=()=>fair?0:prog.extraLifeLevel, smashEnabled=()=>!fair&&prog.fastFallUnlocked;
const target=challenge.target;
const labelBest=()=>fair?(target===null?'DAILY BEST '+fmt(dailyBest):'BEAT '+fmt(target)):'BEST '+fmt(Math.max(best,G.score));
const guideSeen=()=>read('dropball_coached_v1',false)||best>5;
function snapshot(){
  return {seed:courseSeed,phase:phase==='start'||opening?'ready':phase==='dying'?'crashed':phase,
    beltX:wrap(G.beltOffset,shaftW),ballY:G.ballY,power:Number(fastFall()),charge:G.charge,skin:prog.equippedSkin,
    score:G.score,cameraY:ceilingY(),H};
}
function networkFrame(now,dt){
  if(!peers)return;
  const g=snapshot();
  peers.tick(g,now);
  replays.tickAmbient(dt/1000,g);
  if(phase==='playing'){replays.advance(dt/1000);replays.capture(g);}
}
const peerTracks=new Map();
const lanes=[-.155,.155,-.34,.34];
function peerPositions(visible){
  const items=visible.slice(-lanes.length);
  const trackKey=peer=>peer.id+':'+(peer.run??'replay');
  const current=new Set(items.map(({peer})=>trackKey(peer)));
  for(const id of peerTracks.keys())if(!current.has(id))peerTracks.delete(id);
  const taken=new Set([...peerTracks.values()].map(track=>track.lane));
  return items.map(({peer,pos})=>{
    const id=trackKey(peer);
    let track=peerTracks.get(id);
    if(!track){
      const lane=lanes.find(offset=>!taken.has(offset));
      taken.add(lane);
      track={lane,trail:[],frags:[],lastFloor:0};
      peerTracks.set(id,track);
    }
    // Keep the sampled world height, including upward travel during a bounce.
    return {peer,pos,x:CX+W*track.lane,y:pos.y,track};
  });
}
// The ball, trail and impact particles all live in the same space as the floors.
function updatePeerBall(b,peer,pos,x,y,now){
  const fx=peer.fx,age=fx?now-fx.start:Infinity;
  const fatal=fx?.type==='death'&&age>=0;
  const event=fx&&(fx.seq??fx.time);
  const newHit=fx&&age>=0&&age<1200&&event!==b.event;
  const bounceAge=pos.bounceAge??Infinity;
  const floor=Math.max(0,Math.floor((pos.y-FIRST_ROW-rowH-R)/spacing)+1);
  if(newHit||bounceAge<REBOUND_MS)b.lastFloor=floor;
  const elapsed=Math.max(0,now-(b.runTime??now));
  b.ballY=y;b.runTime=now;
  // Older recordings carry a fast-fall flag but no charge meter.
  b.charge=pos.charge??(pos.a>.5?5:clamp(floor-b.lastFloor,0,4));
  b.smash=pos.a>.5&&b.charge!==5;
  if((newHit&&age<STEP)||fatal){b.smash=false;b.charge=0;}
  const fast=fastFall(b);
  b.ballVy=fast?1:0;
  b.squash=fast||fatal||age<bounceAge?0:Math.max(0,REBOUND_MS-bounceAge);
  b.impact=b.squash?Math.max(0,IMPACT_MS-bounceAge):0;
  if(fast){
    ageTrail(b,elapsed);
    if(now-(b.emittedAt??-Infinity)>=STEP-.1){
      emitTrail(b,x,y);b.emittedAt=now;
    }
  }else{b.trail.length=0;b.emittedAt=null;}
  if(newHit){
    b.event=event;b.damageFx={...makeImpactFx(x,y),t:0};
    if(fatal){spawnSplash(b,x);b.fragTime=0;}
  }
  if(b.damageFx&&age>=0){
    b.damageFx.t=age/1000;
    if(age>=DAMAGE_DURATION*1000)b.damageFx=null;
  }
  b.invuln=!fatal&&age>=0?Math.max(0,1200-age):0;
  b.hidden=fatal&&age>=120;
  while(b.frags.length&&b.fragTime+STEP<=age){stepFragments(b);b.fragTime+=STEP;}
  return fatal;
}
function drawPeers(now=performance.now()){
  if(!peers||!['start','opening','playing','dying'].includes(phase))return;
  if(!peers.store.peers.size&&!replays.active.length&&!peerTracks.size)return;
  const g=snapshot();
  const visible=combineVisiblePilots(peers.store.visible(g.cameraY,H,now,courseSeed),replays.visible(g,now));
  for(const {peer,pos,x,y,track} of peerPositions(visible)){
    // Use the same independent projection for the name, ball and all effects.
    const origin=pos.origin;
    const fatal=updatePeerBall(track,peer,pos,x,y,now);
    ctx.save();ctx.globalAlpha=(peer.launchAlpha??1)*.43;
    if(!fatal){
      ctx.fillStyle=INK;ctx.font='bold 10px sans-serif';ctx.textAlign='center';
      ctx.fillText(peer.name,x,y-origin-(fastFall(track)?60:22),62);
    }
    drawFragments(track,origin);
    drawBall(track,x,origin,skinById(peer.skin).id,fatal);
    ctx.restore();
  }
}
function refreshHome(){
  const today=DropballChallenge.today(),scores=DropballChallenge.read(),streak=DropballChallenge.streak(scores);
  $('daily').href=DropballChallenge.dailyQuery(today);
  $('daily').classList.toggle('unplayed',!Object.hasOwn(scores,today));
  $('streak').hidden=!streak;
  $('streak').textContent=streak+' day streak';
  $('today').hidden=challenge.day===today;
  $('today').href=$('daily').href;
  const clock=DropballChallenge.countdown();
  $('ghost-status').textContent=fair?clock:peers.connected?(1+peers.store.peers.size)+' ONLINE':peers.mode==='connecting'?'CONNECTING…':'OFFLINE';
  $('ghost-status').classList.toggle('is-online',!!peers?.connected);
  if(fair){
    $('daily-caption').querySelector('b').textContent=challenge.day===today?'DAILY CHALLENGE':'PAST COURSE';
    document.querySelector('.subtitle').textContent=target===null?'Same course. One life. No upgrades.':'Beat '+target+' point'+(target===1?'':'s')+' to win.';
    $('daily-info').textContent=streak+' DAY STREAK · '+(challenge.day===today?'NEXT IN '+clock:challenge.day);
  }
  if(phase==='gameover')updateReward();
}
function setName(value){
  playerName=cleanPilotName(value,'Player');
  if(peers)peers.setName(playerName);
  else writeName(playerName);
  $('player').textContent=playerName||'Set player name';
}
function writeName(name){try{localStorage.setItem(PILOT_NAME_KEY,name)}catch{}}
function home(){
  stage.classList.add('ready');stage.classList.toggle('daily',fair);
  $('daily').hidden=fair;$('daily-caption').hidden=!fair;
  document.querySelector('#entry .classic').hidden=!fair;
  $('daily-results').hidden=!fair;
  document.querySelector('.subtitle').hidden=!fair;
  const keyboard=matchMedia('(hover:hover) and (pointer:fine)').matches;
  $('steer-instruction').textContent=keyboard?'Drag or use arrow keys':'Drag to shift';
  $('player').textContent=playerName||'Set player name';
  $('pilot-edit').onclick=$('rank-name').onclick=()=>{
    if(recordView)return;
    $('pilot-form').hidden=false;$('pilot-name').value=playerName;$('pilot-name').focus();
  };
  $('pilot-form').onsubmit=e=>{
    e.preventDefault();const value=cleanPilotName($('pilot-name').value,'');
    if(!value){$('pilot-name').value='';$('pilot-name').focus();return;}
    setName(value);$('pilot-form').hidden=true;showToast('NAME SAVED · NEXT RUN');
  };
  $('pilot-cancel').onclick=()=>$('pilot-form').hidden=true;
  if(challenge.invalid)showToast('INVALID CHALLENGE · CLASSIC MODE');
  if(peers)peers.name=playerName;
  if(fair)analytics(challenge.kind==='challenge'?'challenge_received':'daily_open');
  $('target-result').onclick=share;
  if(location.hostname.endsWith('.githack.com')){
    $('more-games').href='../index.html';
    document.querySelector('.game-credit a').href='../index.html';
  }
  if(location.hash==='#about-game')$('about-game').showModal();
  refreshHome();setInterval(refreshHome,1000);
}
function boardRows(root,rows,me){
  root.replaceChildren();
  let own=null;
  const data=rows.slice(0,100);
  if(root===$('daily-rows')&&me&&!data.some(r=>r.you))data.unshift(me);
  if(!data.length){boardMessage(root,'No scores yet. Set the first one!');return;}
  for(const r of data){
    const el=document.createElement('div');
    if(r.you)own=el;
    el.className='rank-row'+(r.you?' is-you':'');
    const rank=document.createElement('span'),name=document.createElement('span'),score=document.createElement('span');
    rank.className='rank-pos';rank.textContent=String(r.rank).padStart(2,'0');
    name.className='rank-name';name.textContent=cleanPilotName(r.name,'Player')+(r.you?' · YOU':'');
    score.className='rank-score';score.textContent=fmt(r.score);
    el.append(rank,preview(skinById(r.skin).id,18),name,score);root.append(el);
  }
  root.scrollTop=0;return own;
}
function boardMessage(root,msg){
  const el=document.createElement('div');el.className='local-empty';el.textContent=msg;root.replaceChildren(el);
}
function fitRankRows(){
  const rows=$('rank-rows');
  rows.style.maxHeight='';
  const height=rows.querySelector('.rank-row')?.offsetHeight;
  if(height&&rows.clientHeight>=height)rows.style.maxHeight=Math.floor(rows.clientHeight/height)*height+'px';
}
function showScores({top,me}){
  const row=boardRows($('rank-rows'),top);
  $('rank-me').hidden=!!row||!me;
  const own=row||(me&&boardRows($('rank-me'),[{...me,you:true}]));
  fitRankRows();
  return own;
}
async function renderRank(){
  const epoch=++rankEpoch,root=$('rank-rows');
  $('rank-heading').classList.toggle('long-title',fair);
  $('rank-title').textContent=fair?'DAILY CHALLENGE':'LEADERBOARD';
  $('rank-me').hidden=true;
  document.querySelectorAll('[data-period]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.period===rankPeriod)));
  boardMessage(root,'Loading scores…');
  try{
    await submitted?.catch(()=>{});
    const data=await dropballRank.read(rankPeriod,challenge.day);
    if(epoch!==rankEpoch)return;
    showScores(data);
  }catch{
    if(epoch!==rankEpoch)return;
    $('rank-heading').classList.add('long-title');
    $('rank-title').textContent='OFFLINE · MY SCORES';
    const now=new Date(),day=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate());
    const min=rankPeriod==='day'?day:rankPeriod==='week'?day-(now.getUTCDay()+6)%7*86400000:0;
    const rows=fair?(Object.hasOwn(DropballChallenge.read(),challenge.day)?[{score:dailyBest}]:[]):records().filter(x=>x.at>=min).sort((a,b)=>b.score-a.score);
    if(!rows.length)boardMessage(root,'No scores saved on this device.');
    else{boardRows(root,rows.map((r,i)=>({...r,rank:i+1,name:playerName})));fitRankRows();}
  }
}
async function submitScore({result,session,replay}){
  const board=$('daily-rows');
  $('result-rank').textContent='LOADING RANK…';
  if(fair)boardMessage(board,'Loading scores…');
  let accepted=false;
  try{
    if(replay)replay.pilot_name=playerName;
    await dropballRank.finish(session,playerName||'Player',result.skin,result.score,replay);
    accepted=true;
    const data=await dropballRank.read('all',challenge.day);
    if(lastResult===result){
      if(fair)boardRows(board,data.top,data.me);
      $('result-rank').textContent=data.me?(fair?'DAILY':'GLOBAL')+' RANK #'+data.me.rank:'LEADERBOARD';
    }
    return data;
  }catch{
    if(lastResult===result){
      $('result-rank').textContent=accepted?'RANK UNAVAILABLE':'SAVED LOCALLY';
      if(fair)boardMessage(board,'Daily rankings unavailable.');
    }
    return null;
  }
}
function recordControls(){
  const active=!!recordView;
  $('rank-record').hidden=!active;
  $('rank-name-form').hidden=!active||!!playerName;
  $('rank-continue').hidden=!active||!playerName;
  $('rank-continue').disabled=!recordView?.settled;
  $('rank-close').hidden=$('rank-name').hidden=active;
  document.querySelectorAll('[data-period]').forEach(b=>{
    b.disabled=active;b.setAttribute('aria-pressed',String(b.dataset.period===rankPeriod));
  });
}
function closeRanking(){
  if(recordView&&!recordView.settled)return;
  rankEpoch++;recordView=null;
  $('ranking').hidden=true;clearRankCelebration();
  for(const child of stage.children)child.inert=false;
  recordControls();
}
function forgetPendingName(){try{localStorage.removeItem(pendingNameKey);}catch{}}
function restoreRecord(){
  if(fair)return;
  if(playerName){forgetPendingName();return;}
  const saved=read(pendingNameKey,null);
  if(!saved||!Number.isSafeInteger(saved.score)||saved.score<0||saved.score>99999)return;
  const {score,run,record}=saved;
  const restored=typeof run==='string'&&/^[a-f0-9-]{36}$/i.test(run)?
    {run,day:null,started:Promise.resolve({ok:true})}:null;
  openRecord({result:{score,skin:skinById(saved.skin).id},session:restored,record});
}
function openRecord(run){
  const epoch=++rankEpoch;
  rankPeriod='all';recordView=run;run.settled=false;
  $('ranking').hidden=false;
  for(const child of stage.children)if(child!==$('ranking'))child.inert=true;
  $('rank-title').textContent='LEADERBOARD';$('rank-heading').classList.remove('long-title');
  $('rank-record-score').textContent=(run.record?'NEW PERSONAL BEST':'YOUR SCORE')+' · '+fmt(run.result.score);
  $('rank-record-status').hidden=false;$('rank-me').hidden=true;
  $('rank-name-input').value='';$('rank-name-input').setCustomValidity('');
  recordControls();analytics('leaderboard_open',{phase:'over'});
  // Read the old position before posting the run, even when the name is already saved.
  run.before=dropballRank.read('all',null).catch(()=>null);
  if(playerName){revealRecord(run);return;}
  write(pendingNameKey,{score:run.result.score,skin:run.result.skin,run:run.session?.run||null,record:run.record});
  $('result-rank').textContent='GLOBAL RANK · ADD YOUR NAME';
  $('rank-record-status').textContent='Choose a public nickname to post your score.';
  boardMessage($('rank-rows'),'Your new score is ready!');
  run.before.then(data=>{if(data&&epoch===rankEpoch&&!playerName)showScores(data);});
}
$('rank-name-input').oninput=e=>e.target.setCustomValidity('');
$('rank-name-form').onsubmit=e=>{
  e.preventDefault();
  if(!recordView||playerName)return;
  const input=$('rank-name-input'),name=cleanPilotName(input.value,'');
  if(!name){input.setCustomValidity('Choose a name first.');input.reportValidity();return;}
  setName(name);input.blur();sfx.resume();forgetPendingName();
  revealRecord(recordView);
};
async function revealRecord(run){
  const epoch=++rankEpoch,status=$('rank-record-status');
  recordControls();status.textContent='Finding your new position…';
  $('rank-me').hidden=true;boardMessage($('rank-rows'),'Updating leaderboard…');
  const before=await run.before;
  if(epoch!==rankEpoch)return;
  submitted=submitScore(run);
  const data=await submitted;
  if(epoch!==rankEpoch)return;
  const row=data&&showScores(data);
  const unlock=()=>{if(epoch===rankEpoch){run.settled=true;recordControls();}};
  if(!row||!data.me){
    if(!data)boardMessage($('rank-rows'),'Ranking unavailable. Your score is saved on this device.');
    status.textContent=run.record?'PERSONAL BEST SAVED':'SCORE SAVED';
    unlock();return;
  }
  status.hidden=true;fitRankRows();
  if(reducedMotion.matches){row.scrollIntoView?.({block:'nearest'});sfx.rankLand();unlock();return;}
  setTimeout(unlock,900);
  animateRecordRow(row,before?.me,data.me,epoch);
}
function animateRecordRow(row,old,me,epoch){
  const rows=$('rank-rows'),delta=old?clamp(old.rank-me.rank,0,9):3;
  let shift=Math.max(12,delta*30);
  if(row.parentElement===rows){
    rows.scrollTop=Math.max(0,row.offsetTop-rows.offsetTop-row.offsetHeight*2);
    const scale=stage.getBoundingClientRect().width/stage.clientWidth||1;
    shift=clamp((rows.getBoundingClientRect().bottom-row.getBoundingClientRect().bottom)/scale,0,shift);
  }
  row.animate?.([{opacity:.15,transform:'translateY('+shift+'px)',backgroundColor:PAPER},
    {opacity:1,transform:'translateY(0)',backgroundColor:DARK?'#59471d':'#f2c548',offset:.72},
    {opacity:1,transform:'translateY(0)',backgroundColor:DARK?'#2b2b2b':'#efefef'}],{duration:850,easing:'cubic-bezier(.2,.75,.25,1)'});
  const start=performance.now(),pos=row.querySelector('.rank-pos'),score=row.querySelector('.rank-score');
  let lastRank=old?.rank,lastTick=-Infinity,ticks=0;
  function tick(now){
    if(epoch!==rankEpoch||!row.isConnected)return;
    const elapsed=now-start,p=easeOutCubic(clamp(elapsed/720,0,1));
    if(Number.isFinite(old?.rank)&&Number.isFinite(old.score)){
      const rank=Math.round(old.rank+(me.rank-old.rank)*p);
      pos.textContent=String(rank).padStart(2,'0');
      score.textContent=fmt(Math.round(old.score+(me.score-old.score)*p));
      if(rank<lastRank&&now-lastTick>=75&&ticks<6){
        lastRank=rank;lastTick=now;ticks++;sfx.rankStep(p);
      }
    }
    if(elapsed<850){requestAnimationFrame(tick);return;}
    sfx.rankLand();haptic('light');celebrateRank();
    score.animate?.([{transform:'scale(1)'},{transform:'scale(1.12)',offset:.3},{transform:'scale(1)'}],{duration:280});
  }
  requestAnimationFrame(tick);
}
function completeRun(){
  if(!fair){
    if(G.score>runBest){best=G.score;write('dropline_best',best);}
    addRecord(G.score);generateOffers();return G.score>runBest;
  }
  const result=DropballChallenge.record(challenge.day,G.score);
  dailyBest=Math.max(dailyBest,result.best);
  if(!result.saved)$('save-warning').hidden=false;
  $('target-result').hidden=target===null;
  if(target!==null)$('target-result').textContent=
    G.score>target?'CHALLENGE BEATEN!':G.score===target?'TIED · TRY AGAIN':'BEAT '+fmt(target)+' TO WIN';
  analytics('challenge_complete',{score:G.score,duration_seconds:Math.round(G.runTime/1000)});
  if(target!==null&&G.score>target)analytics('challenge_beaten',{score:G.score});
  refreshHome();return result.newBest;
}
window.addEventListener('pagehide',()=>peers?.leave(snapshot(),performance.now()));
function splitInterval(a,b){const len=b-a;if(len<=0)return [];let k=1;if(len>=90)k=2;if(len>=160)k=2+Math.floor(courseRoll()*3);k=Math.min(k,Math.max(1,Math.floor(len/45)));if(k<=1)return [{x0:a,x1:b}];const cuts=[];for(let i=1;i<k;i++)cuts.push(a+len*i/k+courseRand(-8,8));cuts.sort((p,q)=>p-q);const bounds=[a,...cuts,b];return Array.from({length:k},(_,i)=>({x0:bounds[i],x1:bounds[i+1]}))}
const rowOffset=(row,beltOffset)=>wrap(beltOffset*row.dir*row.drift+row.phase,shaftW);
const segmentAtPattern=(row,px)=>row.segments.find(s=>px>=s.x0&&px<s.x1)||null;
function worldPieces(seg,offset=0){const start=wrap(seg.x0+offset,shaftW),len=seg.x1-seg.x0;if(len<=0)return[];const end=start+len;return end<=shaftW?[{x0:start,x1:end}]:[{x0:start,x1:shaftW},{x0:0,x1:end-shaftW}]}
const intervals=arr=>arr.flatMap(s=>worldPieces(s,0));
const inInts=(x,arr)=>arr.some(s=>x>=s.x0&&x<s.x1);
const bandOf=f=>f<9?0:f<22?1:f<45?2:3;
// First 40 cleared floors steer normally. Choose the usual randomized group
// direction afterward, without changing the seeded generation or flipping a row in play.
const REVERSE_FROM_SCORE=40;
const gapWidthForBand=b=>[112,92,78,68][b];
const blackProbForBand=b=>[.05,.18,.30,.40][b];
let nextCoinId=1;
function buildRow(y,index,spec){
const gaps=intervals(spec.gaps),forceWhite=intervals(spec.forceWhite),forceBlack=intervals(spec.forceBlack),cuts=[0,shaftW,...gaps.flatMap(s=>[s.x0,s.x1]),...forceWhite.flatMap(s=>[s.x0,s.x1]),...forceBlack.flatMap(s=>[s.x0,s.x1])].sort((a,b)=>a-b),segments=[];
for(let i=1;i<cuts.length;i++){let a=cuts[i-1],b=cuts[i],mid=(a+b)/2;if(b-a<.01||inInts(mid,gaps))continue;for(const s of splitInterval(a,b)){let m=(s.x0+s.x1)/2;s.dangerous=!inInts(m,forceWhite)&&(inInts(m,forceBlack)||courseRoll()<spec.blackProb);segments.push(s)}}
const totalSolid=segments.reduce((s,g)=>s+g.x1-g.x0,0);
let dangerW=segments.filter(s=>s.dangerous).reduce((s,g)=>s+g.x1-g.x0,0),guard=0;
while(dangerW>.45*totalSolid&&guard++<20){const candidates=segments.filter(s=>s.dangerous&&!inInts((s.x0+s.x1)/2,forceBlack));if(!candidates.length)break;const pick=candidates.reduce((a,b)=>b.x1-b.x0>a.x1-a.x0?b:a);pick.dangerous=false;dangerW-=pick.x1-pick.x0}
const spikes=[],depth=index+1,rest=depth%7===0;
if(!rest&&depth>=9&&courseRoll()<Math.min(.55,.12+depth*.009)){const cand=segments.filter(s=>s.x1-s.x0>=28&&!inInts((s.x0+s.x1)/2,forceWhite));if(cand.length){const s=cand[Math.floor(courseRoll()*cand.length)],n=depth>=35&&s.x1-s.x0>=44&&courseRoll()<.4?3:2,width=n*10,x0=courseRand(s.x0+2,Math.max(s.x0+2,s.x1-width-2));spikes.push({x0,x1:x0+width,count:n})}}
const row={id:0,y,segments,spikes,phase:spec.phase,dir:index<REVERSE_FROM_SCORE?1:spec.dir,drift:1,scored:false,removed:false,index,coins:[]};if(!validateRow(row,rest))row.spikes=[];return row
}
function validateRow(row,rest=false){const segs=[...row.segments].sort((a,b)=>a.x0-b.x0);if(!segs.length)return true;for(let i=0;i<segs.length;i++){const n=segs[(i+1)%segs.length];if(n.x0+(i===segs.length-1?shaftW:0)-segs[i].x1>=(rest?100:55))return true}for(const s of segs){if(s.dangerous)continue;let cursor=s.x0;for(const sp of [...row.spikes].sort((a,b)=>a.x0-b.x0)){if(sp.x1<=cursor||sp.x0>=s.x1)continue;if(sp.x0-cursor>=50)return true;cursor=Math.max(cursor,sp.x1)}if(s.x1-cursor>=50)return true}return false}
function generateCoinsForRow(row){const roll=courseRoll();let count=roll<.10?2+Math.floor(courseRoll()*2):roll<.40?1:0;if(!count)return[];const segs=[...row.segments].sort((a,b)=>a.x0-b.x0);if(!segs.length)return[];const candidates=[];for(let i=0;i<segs.length;i++){const cur=segs[i],nxt=segs[(i+1)%segs.length],gx0=cur.x1,gx1=nxt.x0+(i===segs.length-1?shaftW:0),gw=gx1-gx0;if(gw>=55)candidates.push({center:wrap((gx0+gx1)/2,shaftW),halfWidth:gw/2})}
for(const s of segs){if(s.dangerous)continue;const cuts=[];for(const sp of row.spikes){const a=Math.max(s.x0,sp.x0),b=Math.min(s.x1,sp.x1);if(b>a)cuts.push({x0:a,x1:b})}cuts.sort((p,q)=>p.x0-q.x0);let cursor=s.x0,best={x0:s.x0,x1:s.x0};for(const c of cuts){if(c.x0-cursor>best.x1-best.x0)best={x0:cursor,x1:c.x0};cursor=Math.max(cursor,c.x1)}if(s.x1-cursor>best.x1-best.x0)best={x0:cursor,x1:s.x1};if(best.x1-best.x0>=40)candidates.push({center:(best.x0+best.x1)/2,halfWidth:(best.x1-best.x0)/2})}
if(!candidates.length)return[];let fitting=[];while(count>0){fitting=candidates.filter(c=>c.halfWidth*2>=(count-1)*22+14);if(fitting.length)break;count--}if(!count)return[];const cx=fitting[Math.floor(courseRoll()*fitting.length)].center,offsets=count===1?[0]:count===2?[-11,11]:[-22,0,22];return offsets.map(x=>({id:nextCoinId++,rowId:row.id,patternX:cx+x,yOffset:-24,collected:false,ox:0,oy:0}))}
function generateGroup(firstY,firstIdx){
for(let attempt=0;attempt<10;attempt++){const archetypes=firstIdx<7?['RECOVERY','FREE_FALL','SHIFT']:['SMASH_RUN','TRAP','FREE_FALL','SHIFT','NEAR_MISS','RECOVERY'],archetype=archetypes[Math.floor(courseRoll()*archetypes.length)],size=3+Math.floor(courseRoll()*3),groupDir=courseRoll()<.5?-1:1,sharedPhase=courseRand(0,shaftW),anchor=courseRand(80,Math.max(81,shaftW-80)),shiftDir=courseRoll()<.5?-1:1,rows=[];let ok=true;
for(let i=0;i<size;i++){const idx=firstIdx+i,floorNum=idx+1,y=firstY+i*spacing,isRest=floorNum%7===0,b=bandOf(floorNum),gw=gapWidthForBand(b),blackProb=blackProbForBand(b);let spec;
if(isRest){const gx0=courseRand(10,Math.max(11,shaftW-150-10));spec={gaps:[{x0:gx0,x1:gx0+150}],forceWhite:[],forceBlack:[],blackProb:0,phase:courseRand(0,shaftW),dir:groupDir}}
else if(archetype==='SMASH_RUN'||archetype==='TRAP'){const last=i===size-1,gc=anchor+shaftW/2,gap={x0:gc-gw/2,x1:gc+gw/2};spec={gaps:[gap],forceWhite:last?[]:[{x0:anchor-45,x1:anchor+45}],forceBlack:last?[{x0:anchor-35,x1:anchor+35}]:[],blackProb,phase:sharedPhase,dir:groupDir}}
else if(archetype==='FREE_FALL'){const fgw=Math.max(70,Math.min(95,gw));spec={gaps:[{x0:anchor-fgw/2,x1:anchor+fgw/2}],forceWhite:[],forceBlack:[],blackProb:Math.min(blackProb,.15),phase:sharedPhase,dir:groupDir}}
else if(archetype==='SHIFT'){const a=clamp(anchor+i*28*shiftDir,80,shaftW-80),gc=a+shaftW/2;spec={gaps:[{x0:gc-gw/2,x1:gc+gw/2}],forceWhite:[{x0:a-35,x1:a+35}],forceBlack:[],blackProb,phase:sharedPhase,dir:groupDir}}
else if(archetype==='NEAR_MISS'){const a=courseRand(90,Math.max(91,shaftW-90)),gc=a+shaftW/2;spec={gaps:[{x0:gc-gw/2,x1:gc+gw/2}],forceWhite:[{x0:a-27,x1:a+27}],forceBlack:[{x0:a-82,x1:a-27},{x0:a+27,x1:a+82}],blackProb,phase:courseRand(0,shaftW),dir:groupDir}}
else{const gx0=courseRand(10,Math.max(11,shaftW-140-10)),whiteCenter=wrap(gx0+140+60,shaftW);spec={gaps:[{x0:gx0,x1:gx0+140}],forceWhite:[{x0:whiteCenter-50,x1:whiteCenter+50}],forceBlack:[],blackProb:0,phase:courseRand(0,shaftW),dir:groupDir}}
const row=buildRow(y,idx,spec);if(!validateRow(row,isRest)){ok=false;break}row.coins=fair?[]:generateCoinsForRow(row);rows.push(row)}
if(ok&&rows.length===size)return rows}
const rows=[];for(let i=0;i<4;i++){const idx=firstIdx+i,gx0=courseRand(10,Math.max(11,shaftW-150));const row=buildRow(firstY+i*spacing,idx,{gaps:[{x0:gx0,x1:gx0+140}],forceWhite:[],forceBlack:[],blackProb:0,phase:courseRand(0,shaftW),dir:1});row.coins=fair?[]:generateCoinsForRow(row);rows.push(row)}return rows}
function ensureRows(){let last=G.rows.length?G.rows[G.rows.length-1].y:FIRST_ROW-spacing;while(last<G.ballY+750){const group=generateGroup(last+spacing,G.nextRowIndex);for(const r of group){r.id=G.nextRowId++;for(const coin of r.coins)coin.rowId=r.id;G.rows.push(r);G.nextRowIndex++}last=G.rows[G.rows.length-1].y}}
function reset(keepLaunchTextures=false){const previous=G?.rows??[];seed=courseSeed;nextCoinId=1;G={ballY:START_Y,ballVy:0,cameraY:START_CAMERA,rows:[],nextRowId:0,nextRowIndex:0,score:0,consecutive:0,squash:0,impact:0,shake:0,frags:[],trail:[],collecting:[],pointers:new Map(),steerPointer:null,beltOffset:0,runTime:0,deathElapsed:0,deathReason:null,livesLeft:lives(),damageFx:null,invuln:0,warning:0,smash:false,smashLockout:false,charge:0,hidden:false};ensureRows();if(keepLaunchTextures)reuseLaunchTextures(previous);else for(const row of previous)releaseFloorTexture(row);$('hearts').dataset.lifeState='';runCoins=0;runBest=best;lastResult=null;updateHud()}
const keySet=new Set();
function analytics(event,props={}){if(location.hostname!=='danielsantalla.com')return;try{window.SiteAnalytics?.capture(event,{game:'dropball',mode:challenge.kind,...(fair?{course_day:Date.parse(challenge.day)/86400000,target_score:target}:{}),...props})}catch{}}
function showToast(t){$('ui-toast').textContent=t;$('ui-toast').hidden=false;clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>$('ui-toast').hidden=true,1700)}
// The menu platform is scenery. It never participates in row scoring or replay data.
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const HOP_MS=560,LAND_MS=550,SPLIT_MS=LAND_MS+45,RELEASE_MS=650;
const FLOOR_Y=199,RELEASE_Y=START_Y-START_CAMERA+CAMERA_LINE+R;
let hopTime=HOP_MS*.30,opening=null;
const homeOrb=$('home-orb'),launchGateHalves=[$('launch-gate-left'),$('launch-gate-right')];
let homeOrbAnimation=null,homeOrbArt='',homeBackdropDirty=true,homeHadPeers=false,launchGateArt='',openingVisuals=null;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function floorShift(index,ms){
  // Alternating entrances with a short settle just beyond the resting position.
  const t=clamp((ms-24-index*39)/285,0,1),u=t-1;
  return (index%2?1:-1)*(W+2)*(-1.62*u*u*u-.62*u*u);
}
function gateGap(ms){
  return (CX+3)*smooth((ms-SPLIT_MS)/200);
}
function paintGateHalf(c){
  c.fillStyle=INK;c.fillRect(0,0,49,7);
  c.fillStyle=PAPER;c.fillRect(0,1.6,47.4,3.8);
  c.strokeStyle=INK;c.lineWidth=1.2;c.beginPath();
  for(let x=2;x<46;x+=5){c.moveTo(x,5.5);c.lineTo(x+3,2.5)}
  c.stroke();
}
function drawGate(y,ms){
  const gap=gateGap(ms);
  if(gap>=CX)return;
  ctx.save();ctx.translate(CX,y);
  for(const sign of [-1,1]){
    ctx.save();ctx.scale(sign,1);ctx.translate(gap,0);
    paintGateHalf(ctx);ctx.restore();
  }
  ctx.restore();
}
function prepareLaunchGateArt(){
  if(launchGateHalves.some(e=>!e?.animate||!e.getContext))return false;
  const stageScale=318.975/W,sx=canvas.width/W,sy=canvas.height/H;
  const width=Math.max(1,Math.ceil(49*sx)),height=Math.max(1,Math.ceil(7*sy)),key=width+':'+height;
  if(launchGateArt===key)return true;
  for(let i=0;i<2;i++){
    const e=launchGateHalves[i];
    e.width=width;e.height=height;
    e.style.width=49*stageScale+'px';e.style.height=7*stageScale+'px';
    e.style.left=(CX-(i===0?49:0))*stageScale+'px';e.style.top=FLOOR_Y*stageScale+'px';
    const c=e.getContext('2d');if(!c)return false;
    c.setTransform((i===0?-1:1)*width/49,0,0,height/7,i===0?width:0,0);
    paintGateHalf(c);
  }
  launchGateArt=key;return true;
}
// A continuous contact pose across the loop boundary. The short grounded
// interval gives the squash a readable impact without snapping to a new pose.
function menuHopPose(ms){
  const t=wrap(ms,HOP_MS),flight=clamp((t-22)/(HOP_MS-44),0,1);
  const scale=t>=HOP_MS-22?{x:1+.44*smooth((t-HOP_MS+22)/22),y:1-.35*smooth((t-HOP_MS+22)/22)}:reboundScale(t);
  return {height:4*flight*(1-flight)*32,scale};
}
function launchPose(ms=opening?.ms??0){
  const lift=smooth((ms-90)/(LAND_MS-90)),floor=FLOOR_Y+(RELEASE_Y-FLOOR_Y)*lift;
  const radius=R+(1-lift)*2.6,landed=ms>=LAND_MS;
  const beat=opening?opening.from+opening.cycles*Math.min(1,ms/LAND_MS):hopTime/HOP_MS;
  const hop=menuHopPose(beat*HOP_MS);
  const height=reducedMotion.matches||landed?0:hop.height*(1-5*lift/32);
  const scale=reducedMotion.matches?{x:1,y:1}:landed?reboundScale((ms-LAND_MS)*REBOUND_MS/(RELEASE_MS-LAND_MS)):hop.scale;
  return {floor,radius,height,scale};
}
function stopHomeOrb(){
  if(homeOrbAnimation){
    homeBackdropDirty=true;
    const t=homeOrbAnimation.currentTime;
    if(Number.isFinite(t))hopTime=wrap(t,HOP_MS);
    homeOrbAnimation.cancel();homeOrbAnimation=null;
  }
  if(homeOrb)homeOrb.hidden=true;
}
function prepareHomeOrbArt(){
  if(!homeOrb?.animate||!homeOrb.getContext)return false;
  const radius=R+2.6,pad=3,diameter=2*(radius+pad),stageScale=318.975/W;
  const pixels=Math.max(1,Math.ceil(diameter*canvas.width/W));
  const key=prog.equippedSkin+':'+pixels;
  if(homeOrbArt!==key){
    homeOrb.width=homeOrb.height=pixels;
    homeOrb.style.width=homeOrb.style.height=(diameter*stageScale)+'px';
    homeOrb.style.left=((CX-radius-pad)*stageScale)+'px';
    homeOrb.style.top=((FLOOR_Y-2*radius-pad)*stageScale)+'px';
    const art=homeOrb.getContext('2d');
    if(!art)return false;
    const d=pixels/diameter;
    art.setTransform(d,0,0,d,pixels/2,pixels/2);
    drawSkinArt(art,prog.equippedSkin,radius);
    homeOrbArt=key;
  }
  return true;
}
function syncHomeOrb(){
  // A tiny, pre-rendered skin moves in the compositor, independent of the
  // canvas game loop (and main-thread network/rendering work).
  if(phase!=='start'||reducedMotion.matches||!prepareHomeOrbArt()){
    if(homeOrbAnimation)stopHomeOrb();
    return false;
  }
  const radius=R+2.6,stageScale=318.975/W;
  // Cache the two platform sprites while the user is still on the menu.
  prepareLaunchGateArt();
  if(!homeOrbAnimation){
    try{
      // Sample the same continuous motion curve at sub-display-frame
      // intervals. Only transform is animated; no layout or canvas repaint.
      const frames=Array.from({length:141},(_,i)=>{
        const {height,scale}=menuHopPose(i*HOP_MS/140);
        const y=(radius-height-radius*scale.y)*stageScale;
        return {offset:i/140,transform:'translate3d(0,'+y+'px,0) scale('+scale.x+','+scale.y+')'};
      });
      homeOrbAnimation=homeOrb.animate(frames,{duration:HOP_MS,iterations:Infinity,easing:'linear'});
      homeOrbAnimation.currentTime=hopTime;homeBackdropDirty=true;
    }catch{stopHomeOrb();return false;}
  }
  if(homeOrb.hidden)homeOrb.hidden=false;
  return true;
}
// The ball and both halves of its platform share a single native animation
// clock. The exact same launch curve is used by the canvas fallback.
function launchTransforms(ms){
  const p=launchPose(ms),stageScale=318.975/W,radius=R+2.6;
  const y=(p.floor-p.height-p.radius*p.scale.y-(FLOOR_Y-radius))*stageScale;
  const scaleX=p.scale.x*p.radius/radius,scaleY=p.scale.y*p.radius/radius;
  return {orb:'translate3d(0,'+y+'px,0) scale('+scaleX+','+scaleY+')',
    gateY:(p.floor-FLOOR_Y)*stageScale,gateX:gateGap(ms)*stageScale};
}
function startOpeningVisuals(){
  if(reducedMotion.matches||!prepareHomeOrbArt()||!prepareLaunchGateArt())return;
  const animations=[];
  try{
    const times=[...new Set([0,90,LAND_MS,SPLIT_MS,RELEASE_MS,
      ...Array.from({length:163},(_,i)=>i*RELEASE_MS/162)])].sort((a,b)=>a-b);
    const poses=times.map(ms=>({offset:ms/RELEASE_MS,...launchTransforms(ms)}));
    const options={duration:RELEASE_MS,easing:'linear',fill:'both'};
    animations.push(homeOrb.animate(poses.map(p=>({offset:p.offset,transform:p.orb})),options));
    for(let i=0;i<2;i++){
      const sign=i===0?-1:1;
      animations.push(launchGateHalves[i].animate(poses.map(p=>({offset:p.offset,
        transform:'translate3d('+sign*p.gateX+'px,'+p.gateY+'px,0)'})),options));
    }
    const now=document.timeline?.currentTime;
    if(Number.isFinite(now))for(const a of animations)a.startTime=now;
    openingVisuals={clock:animations[0],animations};
    homeOrb.hidden=false;for(const e of launchGateHalves)e.hidden=false;
  }catch{
    for(const a of animations)a.cancel();
    homeOrb.hidden=true;for(const e of launchGateHalves)e.hidden=true;
    openingVisuals=null;
  }
}
function stopOpeningVisuals(){
  if(!openingVisuals)return;
  for(const a of openingVisuals.animations)a.cancel();
  openingVisuals=null;homeOrb.hidden=true;for(const e of launchGateHalves)e.hidden=true;
}
function pauseOpeningVisuals(){
  if(!openingVisuals)return;
  const t=openingVisuals.clock.currentTime;
  for(const a of openingVisuals.animations){a.pause();if(Number.isFinite(t))a.currentTime=t;}
}
function resumeOpeningVisuals(){if(openingVisuals)for(const a of openingVisuals.animations)a.play();}
function drawLaunch(ms=opening?.ms??0){
  // Finish from the exact same position and deformation as the menu sprite.
  const {floor,radius,height,scale}=launchPose(ms);
  drawGate(floor,ms);
  ctx.save();ctx.translate(CX,floor-height-radius*scale.y);
  ctx.scale(scale.x,scale.y);
  drawSkinArt(ctx,prog.equippedSkin,radius);
  ctx.restore();
}
function updateOpening(){advanceOpeningTo(opening.ms+STEP);}
function advanceOpeningTo(ms){
  const prev=opening.ms;
  opening.ms=clamp(ms,prev,RELEASE_MS);
  const count=opening.soundCount;
  for(let i=0;i<count;i++){
    const at=24+i*39+215;
    if(prev<at&&opening.ms>=at)sfx.tone(320+i*42,.042,'triangle',.065);
  }
  if(prev<LAND_MS&&opening.ms>=LAND_MS)sfx.bounce();
  if(prev<SPLIT_MS&&opening.ms>=SPLIT_MS){
    sfx.tone(480,.11,'sine',.13,155);haptic('light');
  }
  if(opening.ms>=RELEASE_MS){
    stopOpeningVisuals();
    opening=null;
    G.gateExit=true;
    beginRun();
  }
}
function returnHome(){
  if(phase!=='gameover'||!$('ranking').hidden||!$('collection').hidden||!$('pilot-form').hidden)return;
  analytics('play_again',{previous_score:G.score});
  clearTimeout(finish.earnedTimer);clearTimeout(showToast.timer);
  clearPurchaseImpacts();clearInput();rankEpoch++;
  $('coin-doobers').replaceChildren();$('ui-toast').hidden=true;
  $('rank-record').hidden=true;
  $('score').classList.remove('pulse');$('wallet').classList.remove('coin-pulse');
  $('over').hidden=true;$('over').classList.remove('enter');
  $('intro').classList.remove('fading');stage.classList.remove('near-roof');
  phase='start';opening=null;hopTime=HOP_MS*.30;acc=0;lastTime=performance.now();
  sfx.suspend();
  session=null;submitted=null;peerTracks.clear();replays?.prepare();reset();
  stage.classList.add('ready');
  for(const id of ['intro','pilot-footer','entry','ready-nav','game-credit'])$(id).hidden=false;
  refreshHome();draw();
}
function start(){
  if(phase!=='start'||!$('ranking').hidden||!$('collection').hidden||
     !$('pilot-form').hidden||$('about-game').open)return;
  stopHomeOrb(); // sample the compositor's presentation time before hiding it
  $('rank-record').hidden=true;
  $('coin-doobers').replaceChildren();
  stage.classList.remove('near-roof');
  sfx.resume();reset(true);
  lastTime=performance.now();acc=STEP/2;
  for(const id of ['pause','pilot-footer','entry','ready-nav','game-credit','over','collection','ranking'])$(id).hidden=true;
  sfx.tone(230,.07,'triangle',.1,360,0,1200);
  if(reducedMotion.matches){beginRun();return}
  phase='opening';
  const from=hopTime/HOP_MS;
  opening={ms:0,from,cycles:(from<.38?1:2)-from,soundCount:G.rows.filter(row=>row.y-ceilingY()<=H+35).length};
  $('intro').classList.add('fading');
  startOpeningVisuals(); // keep both the platform and ball on the compositor
  draw(); // clear the menu platform without leaving a duplicate frame
}
function beginRun(){
  phase='playing';
  stage.classList.remove('ready');
  $('intro').hidden=true;
  $('intro').classList.remove('fading');
  session=dropballRank.begin(challenge.day);submitted=null;
  peers?.nextRun();replays?.start(snapshot(),playerName);
  if(fair)analytics('challenge_start',{skin:prog.equippedSkin});
  $('abilities').hidden=!smashEnabled();
  $('abilities').textContent='TWO FINGERS / SPACE · SMASH';
  $('steer-coach').textContent=smashEnabled()?'Tap with two fingers to smash.':matchMedia('(pointer:coarse)').matches?'Drag to shift. Fall through gaps to charge.':'Drag or use ← →. Fall through gaps to charge.';
  $('steer-coach').hidden=guideSeen();
  analytics('game_start',{skin:prog.equippedSkin});
}
function coinScreenPos(row,coin){const off=rowOffset(row,G.beltOffset),sx=wrap(coin.patternX+off+coin.ox,shaftW);return{x:sx,shaftX:sx,y:row.y+coin.yOffset+coin.oy}}
const toScreen=y=>y-G.cameraY+CAMERA_LINE;
const ceilingY=()=>G.cameraY-CAMERA_LINE;
function frag(x,y,n,color,life=300){for(let i=0;i<n;i++)G.frags.push({x,y,vx:rand(-2.5,2.5),vy:rand(-3.4,.3),rot:rand(0,TAU),vr:rand(-.2,.2),w:rand(3,7),h:rand(3,7),life,maxLife:life,color})}
const pulseAnimations=new WeakMap();
function pulse(el,cls='pulse'){
  if(reducedMotion.matches)return;
  if(!el.animate){el.classList.remove(cls);el.classList.add(cls);return;}
  pulseAnimations.get(el)?.cancel();
  const a=cls==='purchase-pop'?{scale:1.12,time:250,at:.5}:{scale:1.18,time:300,at:.4};
  pulseAnimations.set(el,el.animate([{transform:'scale(1)'},{transform:'scale('+a.scale+')',offset:a.at},{transform:'scale(1)'}],{duration:a.time,easing:'ease-out'}));
}
function coinFly(x,y){
  const b=document.createElement('i'),scale=318.975/W,target=$('wallet');
  const sr=stage.getBoundingClientRect(),tr=target.querySelector('.coin-icon').getBoundingClientRect(),sc=sr.width/318.975;
  const xx=(tr.left+tr.width/2-sr.left)/sc,yy=(tr.top+tr.height/2-sr.top)/sc;
  b.className='coin-fly';b.style.left=(x*scale-5)+'px';b.style.top=(y*scale-5)+'px';stage.append(b);
  const anim=b.animate?.([{transform:'translate(0,0) scale(1)'},{transform:'translate('+((xx-x*scale)*.45)+'px,'+((yy-y*scale)*.25-20)+'px) scale(1.25)',offset:.35},{transform:'translate('+(xx-x*scale)+'px,'+(yy-y*scale)+'px) scale(.75)'}],{duration:360,easing:'cubic-bezier(.3,.1,.5,1)',fill:'forwards'});if(anim)anim.onfinish=()=>{b.remove();pulse(target,'coin-pulse')};else b.remove()}
function collectCoin(row,coin,pos){
if(coin.collected)return;coin.collected=true;G.collecting.push({shaftX:pos.shaftX,y:pos.y,elapsed:0});
for(let i=0;i<5;i++)G.frags.push({x:pos.x,y:pos.y,vx:rand(-2,2)*U,vy:rand(-2.4,-.2)*U,rot:rand(0,TAU),vr:rand(-.2,.2),w:rand(4,6)*U,h:rand(4,6)*U,life:300,maxLife:300,yellow:true,dangerous:false});
sfx.coin();haptic('light');prog.wallet++;runCoins++;save();updateHud()
}
const MAGNET_RADIUS_PER_LEVEL=.04;
const magnetRadius=(level=prog.magnetLevel)=>30*(1+MAGNET_RADIUS_PER_LEVEL*clamp(level,0,5));
function checkCoins(prevY,newY){const radius=magnetRadius(),ballShaft=shaftW/2;for(const row of G.rows){if(row.removed)continue;for(const coin of row.coins){if(coin.collected)continue;let pos=coinScreenPos(row,coin),delta=wrap(ballShaft-pos.shaftX+shaftW/2,shaftW)-shaftW/2,lo=Math.min(prevY,newY),hi=Math.max(prevY,newY),dySeg=pos.y<lo?lo-pos.y:pos.y>hi?pos.y-hi:0,dist=Math.hypot(delta,dySeg);if(dist<=radius*2){coin.ox+=delta*.18;coin.oy+=(G.ballY-pos.y)*.18;pos=coinScreenPos(row,coin);delta=wrap(ballShaft-pos.shaftX+shaftW/2,shaftW)-shaftW/2;dySeg=pos.y<lo?lo-pos.y:pos.y>hi?pos.y-hi:0;dist=Math.hypot(delta,dySeg)}if(dist<=radius)collectCoin(row,coin,pos)}}}
function hudText(id,value){
  const el=$(id),text=String(value);if(el.textContent!==text)el.textContent=text;
}
function updateHud(){
  hudText('score',fmt(G.score));hudText('best',labelBest());hudText('wallet-value',prog.wallet);
  renderLives();
  const el=$('charge'),key=String(G.charge);
  if(el.dataset.charge!==key){
    el.dataset.charge=key;el.classList.toggle('power',isOverdrive());
    for(let n=0;n<el.children.length;n++)el.children[n].classList.toggle('on',G.charge>n);
  }
}
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6C6.2 15.7 2.6 12.5 2.6 8.8C2.6 5.6 5.1 3.1 8.1 3.1C9.8 3.1 11.3 3.9 12 5.3C12.7 3.9 14.2 3.1 15.9 3.1C18.9 3.1 21.4 5.6 21.4 8.8C21.4 12.5 17.8 15.7 12 20.6Z" fill="#E8212E"/></svg>';
function renderLives(){const el=$('hearts'),key=lives()+':'+G.livesLeft;if(el.dataset.lifeState===key)return;const previous=(el.dataset.lifeState||'').split(':').map(Number),lost=previous[0]===lives()&&previous[1]>G.livesLeft?G.livesLeft:-1;el.dataset.lifeState=key;const empty=HEART.replace('fill="#E8212E"',DARK?'fill="#484848"':'fill="#D9D9D9"');el.innerHTML=Array.from({length:lives()},(_,i)=>'<span class="life-slot">'+(i<G.livesLeft?HEART:empty)+(i===lost?HEART.replace('<svg ','<svg class="life-ghost" '):'')+'</span>').join('');el.setAttribute('aria-label',G.livesLeft+' extra lives remaining');}
function stopFastFall(){
  if(G.smash||G.pointers.size>=2||keySet.has(' '))G.smashLockout=true;
  G.smash=false;G.charge=0;G.consecutive=0;G.fastAge=0;G.trail.length=0;
}
function impact(){
  G.squash=REBOUND_MS;G.impact=IMPACT_MS;
}
function bounce(row,st,metal=false){
  const wasFast=fastFall();
  stopFastFall();
  G.ballVy=st.bounceVel;impact();
  // Sample the contact itself between the regular 10 Hz position updates.
  if(peers){
    const contact={...snapshot(),ballY:row.y-R,bounce:true};
    peers.publish(contact,performance.now());
    replays.capture(contact,0,true);
  }
  sfx.bounce(metal);if(wasFast)haptic('light');
  updateHud();
  return row.y-R;
}
function rowScore(row,charge=true){
  if(row.scored)return;
  row.scored=true;G.score++;
  if(charge)G.consecutive++;
  if(G.score===6)write('dropball_coached_v1',true);
  if(charge&&!isOverdrive()){
    G.charge=Math.min(5,G.charge+1);
    sfx.charge(G.charge-1);
    if(G.charge===5){
      sfx.overdrive();haptic('medium');
    }
  }
  if(charge){if(G.score%10===0){sfx.milestone();haptic('medium')}else sfx.tick();}
  if(G.score>3)$('steer-coach').hidden=true;
  updateHud();pulse($('score'));
}
function spawnFragmentsForRow(row){
  const off=rowOffset(row,G.beltOffset),pieces=[];
  for(const seg of row.segments){
    if(seg.dangerous)continue; // Metal never shatters, even after clearing a gap.
    for(const piece of worldPieces(seg,off))pieces.push(piece);
  }
  if(!pieces.length)return false;
  const count=6+Math.floor(Math.random()*5);
  // Cycle through the breakable pieces only.
  for(let i=0;i<count;i++){
    const p=pieces[i%pieces.length],x=rand(p.x0,p.x1);
    G.frags.push({x,y:row.y+rowH/2,
      vx:((x<CX?-1:1)*rand(1,3.5)+rand(-.4,.4))*U,vy:rand(.67,2)*U,
      rot:rand(0,TAU),vr:rand(-.18,.18),w:rand(12,26)*U,h:rand(6,10)*U,
      life:rand(380,450),maxLife:450,dangerous:false});
  }
  return true;
}
function spawnSplash(b=G,x=CX){
  for(let i=0;i<10;i++){
    const a=rand(0,TAU),speed=rand(1.2,3)*U;
    b.frags.push({x:x+Math.cos(a)*4,y:b.ballY+Math.sin(a)*4,
      vx:Math.cos(a)*speed,vy:Math.sin(a)*speed-1.2*U,rot:rand(0,TAU),vr:rand(-.2,.2),
      w:rand(5,12)*U,h:rand(4,9)*U,life:450,maxLife:450,dangerous:i%3!==0});
  }
}
function breakRow(row,seg){
  if(row.removed)return;
  const shattered=spawnFragmentsForRow(row);row.removed=true;releaseFloorTexture(row);
  // Only white material shatters. Metal stays visible until it scrolls away.
  // Cleared rows still cannot score again or interact with the ball.
  if(seg)G.shake=2*U;
  if(shattered)sfx.breakSfx(Math.min(320,140+30*G.consecutive));
  haptic('medium');rowScore(row);
}
function hurt(reason,row){
  if(reason!=='ceiling'&&reason!=='spikes')return false;
  const protectedHit=G.invuln>0;
  if(protectedHit&&reason==='ceiling'){
    G.ballY=ceilingY()+56;G.ballVy=Math.max(G.ballVy,3);return false;
  }
  stopFastFall();G.impact=0;G.squash=0;
  const hitY=G.ballY;
  if(protectedHit||G.livesLeft>0){
    if(!protectedHit){
      G.livesLeft--;G.invuln=1200;
      G.damageFx={...makeImpactFx(CX,hitY),t:0};
    }
    if(row&&!row.removed){spawnFragmentsForRow(row);row.removed=true;releaseFloorTexture(row);rowScore(row,false)}
    if(reason==='ceiling')G.ballY=ceilingY()+56;
    G.ballVy=3*U;
    if(!protectedHit){
      peers?.publish(snapshot(),performance.now(),'hit');replays?.capture(snapshot(),1,true);
      sfx.damage();haptic('medium');
    }
    updateHud();return false;
  }
  phase='dying';peers?.publish(snapshot(),performance.now(),'death');
  G.deathReason=reason;G.deathElapsed=0;G.hidden=false;G.shake=3*U;
  G.damageFx={...makeImpactFx(CX,hitY),t:0};
  spawnSplash();sfx.thud();sfx.breakSfx(90);haptic('medium');
  G.pointers.clear();keySet.clear();return true;
}
function hitsSpike(row,px){return row.spikes.some(s=>{for(const d of [-R*.65,0,R*.65]){const x=wrap(px+d,shaftW);if(x>=s.x0&&x<s.x1)return true}return false})}
function stepFragments(b){
  let n=0;for(const f of b.frags){f.x+=f.vx;f.y+=f.vy;f.vy+=.15*U;f.rot+=f.vr;f.life-=STEP;if(f.life>0)b.frags[n++]=f;}
  b.frags.length=n;
}
function ageTrail(b,dt){
  let n=0;for(const t of b.trail){t.life-=dt;if(t.life>0)b.trail[n++]=t;}
  b.trail.length=n;
}
function emitTrail(b,x,y){
  b.trail.push({x,y:y-R-8*U,life:b.charge===5?260:200});
  if(b.charge===5)b.trail.push({x,y:y-R-20*U,life:260});
  if(b.trail.length>14)b.trail.splice(0,b.trail.length-14);
}
function updateParticles(){
stepFragments(G);ageTrail(G,STEP);
for(const c of G.collecting){c.elapsed+=STEP;if(c.elapsed>=120&&c.elapsed-STEP<120&&phase==='playing')coinFly(CX,toScreen(G.ballY))}G.collecting=G.collecting.filter(c=>c.elapsed<120);
G.shake=Math.max(0,G.shake-STEP*U*(phase==='playing'?.02:.015));G.impact=Math.max(0,G.impact-STEP)
}
const CAMERA_POINTS=[[0,.05],[30,.10],[60,.16],[120,.25],[240,.30]];
function cameraFraction(seconds){for(let i=1;i<CAMERA_POINTS.length;i++){const [b,v]=CAMERA_POINTS[i],[a,u]=CAMERA_POINTS[i-1];if(seconds<=b)return u+(v-u)*clamp((seconds-a)/(b-a),0,1)}return CAMERA_POINTS[CAMERA_POINTS.length-1][1]}
function stepCamera(st){
G.cameraY+=cameraFraction(G.runTime/1000)*st.slowFactor*(CAMERA_LINE/.30)*(STEP/1000);
// Continuous look-ahead: no sudden camera target jump when Overdrive engages.
const speedFrac=clamp((G.ballVy-st.airBrakeClamp)/(st.fastFallClamp-st.airBrakeClamp),0,1);
const target=G.ballY+18*U*smooth(speedFrac);if(target>G.cameraY)G.cameraY+=(target-G.cameraY)*.22;
const dist=G.ballY-R-ceilingY();if(dist<=0&&hurt('ceiling',null))return false;
if(dist<102)stage.classList.add('near-roof');
else if(dist>139)stage.classList.remove('near-roof');
if(dist<110&&G.invuln<=0){G.warning+=STEP;const interval=140+360*clamp(dist/110,0,1);if(G.warning>=interval){G.warning=0;sfx.warnPulse()}}else G.warning=0;
return true
}
function update(){
if(phase==='opening'){updateOpening();return}
updateParticles();
if(G.damageFx){
  G.damageFx.t+=STEP/1000;
  if(G.damageFx.t>=DAMAGE_DURATION)G.damageFx=null;
}
if(phase==='dying'){
  G.deathElapsed+=STEP;
  if(G.deathElapsed>=120)G.hidden=true;
  if(G.deathElapsed>=IMPACT_DURATION*1000)finish();
  return;
}
if(phase!=='playing')return;
G.runTime+=STEP;
const st=physics;
G.invuln=Math.max(0,G.invuln-STEP);G.squash=Math.max(0,G.squash-STEP);
if(keySet.has('ArrowLeft')||keySet.has('a'))G.beltOffset-=5.8;if(keySet.has('ArrowRight')||keySet.has('d'))G.beltOffset+=5.8;
const held=G.pointers.size>=2||keySet.has(' ');
if(!held)G.smashLockout=false;
if(held)activateSmash();
if(fastFall()){G.impact=0;G.squash=0;}
// Both fast-fall modes share one terminal speed. No velocity bonus when
// SMASH becomes charged, no speed resets from white platform destruction.
const fallingFast=fastFall(),limit=fallingFast?st.fastFallClamp:st.airBrakeClamp;
const prev=G.ballY;
G.fastAge=fallingFast?(G.fastAge||0)+STEP:0;
const accel=fallingFast?st.smashGravity*(.65+.35*smooth(G.fastAge/75)):st.gravity;
G.ballVy=Math.min(limit,G.ballVy+accel);
let next=prev+G.ballVy;
if(G.ballVy>=0){for(const row of G.rows){if(row.removed||row.y<prev-R-16||row.y>next+R+16)continue;const px=wrap(shaftW/2-rowOffset(row,G.beltOffset),shaftW);
if(prev+R<=row.y&&next+R>=row.y-12&&hitsSpike(row,px)&&(G.invuln<=0||fastFall())){
  G.ballY=Math.max(prev,row.y-12-R);
  if(hurt('spikes',row))return;
  next=G.ballY;break;
}
if(prev+R<=row.y&&next+R>=row.y){
  // A black section blocks both kinds of fast fall, including at a seam.
  let seg=null;
  for(const dx of [0,-R*.7,R*.7]){
    const hit=segmentAtPattern(row,wrap(px+dx,shaftW));
    if(hit)seg=hit;
    if(hit?.dangerous)break;
  }
  if(!seg)continue;
  if(!seg.dangerous&&fastFall()){breakRow(row,seg);continue;}
  next=bounce(row,st,seg.dangerous);break;
}
}}
G.ballY=next;checkCoins(prev,next);for(const row of G.rows)if(!row.removed&&prev-R<=row.y+rowH&&G.ballY-R>row.y+rowH)breakRow(row,null);
if(!stepCamera(st))return;
if(fastFall()&&G.ballVy>0)emitTrail(G,CX,G.ballY);
else if(G.trail.length)G.trail.shift();
const cutoff=ceilingY()-100;let expired=0;while(expired<G.rows.length&&G.rows[expired].y<=cutoff)expired++;if(expired){for(let i=0;i<expired;i++)releaseFloorTexture(G.rows[i]);G.rows.splice(0,expired);}ensureRows()
}
function isOverdrive(){return G.charge===5}
function fastFall(b=G){return b.smash||b.charge===5}
// Hold the contact pose for a frame, stretch on takeoff, then settle.
function reboundScale(ms){
  if(reducedMotion.matches||ms>=REBOUND_MS)return {x:1,y:1};
  const release=smooth((ms-22)/70),returning=smooth((ms-92)/65),settle=smooth((ms-157)/(REBOUND_MS-157));
  return {x:1+.44*(1-release)-.21*(release-returning)+.05*(returning-settle),
          y:1-.35*(1-release)+.29*(release-returning)-.04*(returning-settle)};
}
function ballScale(b=G){
  if(b.squash>0)return reboundScale(REBOUND_MS-b.squash);
  return fastFall(b)?{x:.9,y:1.2}:{x:1,y:1};
}
function drawCharge(remaining){
  const radius=R+7*U;
  ctx.lineWidth=2*U;
  for(let i=0;i<5;i++){
    const from=-Math.PI/2+i*TAU/5+.06,span=TAU/5-.12;
    const fraction=clamp(remaining-i,0,1);
    ctx.strokeStyle=fraction>0?FLOOR_INK:(DARK?'rgba(255,255,255,.26)':'rgba(0,0,0,.22)');
    ctx.beginPath();ctx.arc(0,0,radius,from,from+span*(fraction||1));ctx.stroke();
  }
}
const easeOutCubic=t=>1-Math.pow(1-t,3);
function mulberry32(seed){let a=seed>>>0;return()=>{a|=0;a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
const DAMAGE_DURATION=1, DAMAGE_RING_DURATION=.55;
// Visual-only damped elastic response; the collision shape and position are unchanged.
function damageJiggle(t){if(!Number.isFinite(t)||t>=DAMAGE_DURATION)return {rotation:0,x:0,y:0,sx:1,sy:1};const decay=Math.exp(-t*2.8)*Math.pow(1-clamp(t/DAMAGE_DURATION,0,1),.65),wave=Math.cos(t*32),wobble=Math.sin(t*36+0.85);return {rotation:.72*wobble*decay,x:5.5*Math.sin(t*52+1)*decay,y:3*Math.cos(t*45)*decay,sx:1+.56*wave*decay,sy:1-.40*wave*decay};}
const screenDitherCache=new WeakMap();
function screenDitherPattern(ctx,dpr,color='#555'){
 if(typeof ctx.getTransform!=='function'||typeof document==='undefined')return null;
 let cache=screenDitherCache.get(ctx);if(!cache||cache.dpr!==dpr){cache={dpr,patterns:new Map()};screenDitherCache.set(ctx,cache);}
 if(!cache.patterns.has(color)){
  const tile=document.createElement('canvas'),n=Math.max(4,Math.round(4*dpr));tile.width=tile.height=n;const t=tile.getContext('2d');
  if(!t)return null;t.fillStyle=color;t.fillRect(0,0,n*.375,n*.375);t.fillRect(n/2,n/2,n*.375,n*.375);
  const pattern=ctx.createPattern(tile,'repeat');if(!pattern?.setTransform)return null;cache.patterns.set(color,pattern);
 }
 const pattern=cache.patterns.get(color),inverse=ctx.getTransform().inverse();
 if(![inverse.a,inverse.b,inverse.c,inverse.d,inverse.e,inverse.f].every(Number.isFinite))return null;
 pattern.setTransform(inverse);return pattern;
}
const IMPACT_DURATION=0.5;
function makeImpactFx(x,y){
  const rng=mulberry32((Date.now()^Math.round(x*71)^Math.round(y*37))>>>0);
  const shapes=[],count=8,offset=rng()*Math.PI*2;
  for(let i=0;i<count;i++){
    const angle=offset+i/count*Math.PI*2+(rng()-0.5)*0.28;
    shapes.push({kind:i%3,angle,distance:27+rng()*31,size:2.2+rng()*2.4,rotation:rng()*Math.PI*2,spin:(rng()-0.5)*2.4,alpha:0.48+rng()*0.32});
  }
  return {x,y,shapes};
}
function drawImpactBurst(ctx,fx,cameraY,progress,color,detailColor,dpr){
  const p=clamp(progress,0,1);
  if(p>=1)return;
  const alpha=ctx.globalAlpha,travel=easeOutCubic(p),fade=1-p,sy=fx.y-cameraY;
  ctx.save();
  const ringPattern=screenDitherPattern(ctx,dpr,detailColor);
  if(ringPattern){ctx.save();ctx.strokeStyle=ringPattern;ctx.globalAlpha=alpha*.44*Math.pow(fade,1.4);ctx.lineWidth=2.2*(1-p*.45);ctx.beginPath();ctx.arc(fx.x-1.5,sy+2,9+travel*53,0,Math.PI*2);ctx.stroke();ctx.restore();}
  ctx.strokeStyle=color;
  ctx.lineWidth=1.55*(1-p*0.45);
  ctx.globalAlpha=alpha*0.62*Math.pow(fade,1.4);
  ctx.beginPath();
  ctx.arc(fx.x,sy,9+travel*53,0,Math.PI*2);
  ctx.stroke();
  ctx.restore();
  for(const s of fx.shapes){
    const d=7+s.distance*travel;
    const size=s.size*(1-p*0.45);
    ctx.save();
    ctx.translate(fx.x+Math.cos(s.angle)*d,sy+Math.sin(s.angle)*d);
    ctx.rotate(s.rotation+s.spin*p);
    ctx.globalAlpha=alpha*s.alpha*Math.pow(fade,1.1);
    ctx.fillStyle=color;
    ctx.strokeStyle=detailColor;
    ctx.lineWidth=1.05;
    ctx.lineCap='round';
    ctx.beginPath();
    if(s.kind===0){
      ctx.moveTo(0,-size);
      ctx.lineTo(size*0.85,size*0.65);
      ctx.lineTo(-size*0.85,size*0.65);
      ctx.closePath();
      ctx.fill();
      const dots=screenDitherPattern(ctx,dpr,detailColor);if(dots){ctx.save();ctx.strokeStyle=dots;ctx.lineWidth=2;ctx.stroke();ctx.restore();}
    }else if(s.kind===1){
      ctx.moveTo(0,-size);
      ctx.lineTo(size*0.72,0);
      ctx.lineTo(0,size);
      ctx.lineTo(-size*0.72,0);
      ctx.closePath();
      ctx.stroke();
    }else{
      ctx.moveTo(-size,0);
      ctx.lineTo(size,0);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawFragments(b,cameraY){
  for(const f of b.frags){
    if(f.y-cameraY<-35||f.y-cameraY>H+35||f.x<-35||f.x>W+35)continue;
    ctx.save();ctx.globalAlpha*=clamp(f.life/100,0,1);ctx.translate(f.x,f.y-cameraY);ctx.rotate(f.rot);
    ctx.fillStyle=f.yellow?'#FFCF27':f.dangerous?FLOOR_INK:FLOOR_PAPER;
    ctx.fillRect(-f.w/2,-f.h/2,f.w,f.h);ctx.strokeStyle=f.yellow&&DARK?'#9a771b':FLOOR_INK;ctx.lineWidth=(f.yellow?1:2)*U;
    ctx.strokeRect(-f.w/2,-f.h/2,f.w,f.h);ctx.restore();
  }
}
function drawBall(b=G,x=CX,cameraY=ceilingY(),skin=prog.equippedSkin,fatal=phase==='dying',visualY=b.ballY){
  const alpha=ctx.globalAlpha;
  const age=b.damageFx?.t??Infinity;
  if(b.damageFx&&!reducedMotion.matches){
    drawImpactBurst(ctx,b.damageFx,cameraY,age/(fatal?IMPACT_DURATION:DAMAGE_RING_DURATION),
      fatal?INK:'#E03438',fatal?(DARK?'#b0b0b0':'#444444'):'#C32B31',canvas.width/W);
  }
  if(b.hidden)return;
  ctx.save();
  for(const t of b.trail){
    ctx.globalAlpha=alpha*.7*clamp(t.life/260,0,1);ctx.fillStyle=FLOOR_INK;
    ctx.fillRect(t.x-1.5*U,t.y-cameraY-6*U,3*U,12*U);
  }
  ctx.globalAlpha=alpha;
  const scale=ballScale(b);
  ctx.translate(x,visualY-cameraY);
  if(fastFall(b)&&b.ballVy>0){
    const anim=(b.runTime/18)%16;
    ctx.strokeStyle=FLOOR_INK;ctx.lineWidth=1.5*U;ctx.beginPath();
    for(let i=0;i<2;i++){
      const x=(i?1:-1)*(R+11*U),y=-R-(18+(i*7+anim)%16)*U;
      ctx.moveTo(x,y);ctx.lineTo(x,y+16*U);
    }
    ctx.stroke();
  }
  if(b.impact>0){
    ctx.globalAlpha=alpha*b.impact/IMPACT_MS;ctx.beginPath();
    for(const x of [-12,0,12]){ctx.moveTo(x*U,R+4*U);ctx.lineTo(x*U,R+10*U);}
    ctx.strokeStyle=FLOOR_INK;ctx.lineWidth=2*U;ctx.stroke();ctx.globalAlpha=alpha;
  }
  if(b.invuln>0&&age>=.30)ctx.globalAlpha*=reducedMotion.matches ? .65 : .75+.25*Math.cos(b.invuln*.022);
  ctx.save();
  const jiggle=damageJiggle(reducedMotion.matches||fatal?Infinity:age);
  // Pin the bottom of the deformed ball to the physical contact point.
  if(b.squash>0)ctx.translate(0,R*(1-scale.y));
  ctx.translate(b===G?jiggle.x:0,jiggle.y);ctx.rotate(jiggle.rotation);
  ctx.scale(scale.x*jiggle.sx,scale.y*jiggle.sy);
  if(b.charge===5){
    ctx.strokeStyle=PAPER;ctx.lineWidth=3*U;ctx.beginPath();ctx.arc(0,0,R+4*U,0,TAU);ctx.stroke();
    ctx.strokeStyle=FLOOR_INK;ctx.lineWidth=1.5*U;ctx.beginPath();ctx.arc(0,0,R+6*U,0,TAU);ctx.stroke();
  }
  drawSkinArt(ctx,skin,R);
  if(!fatal&&age<.30){
    // Keep the selected skin legible under its red damage tint.
    ctx.globalAlpha=alpha*.78;ctx.fillStyle='#E03438';
    ctx.beginPath();ctx.arc(0,0,R-.6,0,TAU);ctx.fill();
  }
  ctx.restore();
  // The full Overdrive ring replaces the segmented charge meter for all balls.
  if(!fatal&&b.charge!==5&&(b!==G||phase==='playing'||phase==='paused'))drawCharge(b.charge);
  ctx.restore();
}
const floorTextureCache=new WeakMap();
function releaseFloorTexture(row){floorTextureCache.get(row)?.canvas.close?.();floorTextureCache.delete(row);}
function validFloorTexture(row,cached=floorTextureCache.get(row)){
  return cached&&cached.w===canvas.width&&cached.h===canvas.height&&cached.segments===row.segments&&cached.spikes===row.spikes&&cached.removed===!!row.removed;
}
function warmLaunchTextures(){
  // At most one small strip per menu frame, not a series of canvas uploads
  // in the middle of the staggered entrance. Resizes invalidate by dimensions.
  const cy=ceilingY();
  for(const row of G.rows){
    if(row.y-cy>H+35)break;
    if(!row.removed&&!validFloorTexture(row)){floorTexture(row);return;}
  }
  if(!confettiAtlas&&!confettiAtlasFailed&&!reducedMotion.matches&&typeof homeOrb?.animate==='function')getConfettiAtlas();
}
function reuseLaunchTextures(previous){
  // The seeded opening is regenerated at start. Transfer only identical art
  // from the home scene so all physics, coins & state still reset normally.
  const fresh=new Map(G.rows.map(row=>[row.index,row]));
  for(const row of previous){
    const cached=floorTextureCache.get(row),next=fresh.get(row.index);
    if(next&&validFloorTexture(row,cached)&&cached.removed===!!next.removed&&
      JSON.stringify(next.segments)===JSON.stringify(row.segments)&&
      JSON.stringify(next.spikes)===JSON.stringify(row.spikes)){
      floorTextureCache.delete(row);
      floorTextureCache.set(next,{...cached,segments:next.segments,spikes:next.spikes});
    }else releaseFloorTexture(row);
  }
}
let gridTextures=null;
function texture(width,height){
  const w=Math.max(1,Math.ceil(width)),h=Math.max(1,Math.ceil(height));
  if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(w,h);
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function freezeTexture(c){try{return c.transferToImageBitmap?.()??c;}catch{return c;}}
function gridTexture(dot,w,h){
  const c=texture(w,h),x=c.getContext('2d',{alpha:false});x.setTransform(w/W,0,0,h/H,0,0);
  x.fillStyle=PAPER;x.fillRect(0,0,W,H);
  const pitch=W*24/318.975;x.fillStyle=GRID_DOT;x.beginPath();
  for(let gx=CX-6*pitch;gx<W;gx+=pitch)for(let gy=H/2-11.5*pitch;gy<H;gy+=pitch){x.moveTo(gx+dot,gy);x.arc(gx,gy,dot,0,TAU);}
  x.fill();return freezeTexture(c);
}
function drawGrid(fade,shakeX,shakeY){
  const w=canvas.width,h=canvas.height;
  if(!gridTextures||gridTextures.w!==w||gridTextures.h!==h){
    gridTextures?.home.close?.();gridTextures?.game.close?.();
    gridTextures={w,h,home:gridTexture(1.45,w,h),game:gridTexture(.75,w,h)};
  }
  // Copy at device-pixel resolution. Avoid resampling a full-screen bitmap
  // (particularly expensive on iOS and low-powered GPUs).
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  const dx=Math.round(shakeX*w/W),dy=Math.round(shakeY*h/H);
  if(fade<1)ctx.drawImage(gridTextures.home,dx,dy);
  if(fade>0){ctx.globalAlpha=fade;ctx.drawImage(gridTextures.game,dx,dy);}
  ctx.restore();
}
const FLOOR_PAD=14,FLOOR_TEX_H=FLOOR_PAD+rowH+2;
function floorTexture(row){
  const w=canvas.width,h=canvas.height,d=h/H,cached=floorTextureCache.get(row);
  if(validFloorTexture(row,cached))return cached.canvas;
  cached?.canvas.close?.();
  const c=texture(w,FLOOR_TEX_H*d),x=c.getContext('2d');x.setTransform(w/W,0,0,d,0,FLOOR_PAD*d);
  for(const seg of row.segments){
    const start=seg.x0,span=seg.x1-start;if(span<=0||(row.removed&&!seg.dangerous))continue;
    x.fillStyle=seg.dangerous?FLOOR_INK:FLOOR_PAPER;x.fillRect(start,0,span,rowH);
    x.save();x.beginPath();x.rect(start+1,1,Math.max(0,span-2),rowH-2);x.clip();
    x.strokeStyle=seg.dangerous?FLOOR_PAPER:FLOOR_INK;x.lineWidth=1.5*U;x.beginPath();
    const pitch=(seg.dangerous?17:6)*U;
    for(let a=start-6;a<start+span+6;a+=pitch){
      if(seg.dangerous){x.moveTo(a,rowH*.64);x.lineTo(a+6*U,rowH*.38);}
      else{x.moveTo(a,rowH-U);x.lineTo(a+4*U,rowH-5*U);}
    }
    x.stroke();x.restore();x.strokeStyle=FLOOR_INK;x.lineWidth=2*U;x.strokeRect(start,0,span,rowH);
  }
  x.fillStyle='#E8212E';x.strokeStyle=DARK?'#ff6b6b':'#111';x.lineWidth=1;
  x.beginPath();
  for(const sp of row.removed?[]:row.spikes){const width=(sp.x1-sp.x0)/sp.count;
    for(let i=0;i<sp.count;i++){const bx=sp.x0+i*width;x.moveTo(bx,0);x.lineTo(bx+width/2,-12);x.lineTo(bx+width,0);x.closePath();}
  }
  x.fill();x.stroke();
  const bitmap=freezeTexture(c);
  floorTextureCache.set(row,{w,h,canvas:bitmap,segments:row.segments,spikes:row.spikes,removed:!!row.removed});
  return bitmap;
}
function drawFloor(row,off,sy,shakeX,shakeY,shift=0){
  const c=floorTexture(row),w=canvas.width,h=canvas.height;
  const x=Math.round((off+shakeX+shift)*w/W),y=Math.round((sy-FLOOR_PAD+shakeY)*h/H);
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  if(x-w< w&&x>0)ctx.drawImage(c,x-w,y);
  if(x<w&&x+w>0)ctx.drawImage(c,x,y);
  ctx.restore();
}
// Draw only the two visible, wrapped portions of a moving strip. Source
// and destination sizes match exactly, so no clip paths, resampling or
// per-row transform stack is needed during the entrance.
function blitLaunchPart(c,source,x,y,width,w){
  const skip=Math.max(0,-x),size=Math.min(width-skip,w-Math.max(0,x));
  if(size>0)ctx.drawImage(c,source+skip,0,size,c.height,x+skip,y,size,c.height);
}
function drawLaunchFloors(ms,cy,belt){
  const w=canvas.width,h=canvas.height,sx=w/W,sy=h/H;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  for(const row of G.rows){
    const y=row.y-cy;if(row.removed||y<-30||y>H+35)continue;
    const left=Math.round(floorShift(row.index,ms)*sx);
    if(left>=w||left<=-w)continue;
    const c=floorTexture(row),off=Math.round(rowOffset(row,belt)*sx)%w,top=Math.round((y-FLOOR_PAD)*sy);
    if(off)blitLaunchPart(c,w-off,left,top,off,w);
    blitLaunchPart(c,0,left+off,top,w-off,w);
  }
  ctx.restore();
}
function draw(render=null){
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);ctx.save();
  const shakeX=G.shake?rand(-G.shake,G.shake):0,shakeY=G.shake?rand(-G.shake,G.shake):0;
  ctx.translate(shakeX,shakeY);
  const cy=render?.cameraY??ceilingY(),belt=render?.beltOffset??G.beltOffset,ballY=render?.ballY??G.ballY;
  const ms=render?.openingMs??opening?.ms??0;
  const fade=opening?smooth(ms/420):phase==='start'?0:1;
  // The opaque grid covers the whole viewport at rest. Only clear when
  // shake can expose edges of the image.
  if(shakeX||shakeY){ctx.fillStyle=PAPER;ctx.fillRect(-shakeX,-shakeY,W,H);}
  drawGrid(fade,shakeX,shakeY);
if(phase==='start'){
  drawPeers();
  if(syncHomeOrb())drawGate(FLOOR_Y,0);else drawLaunch();
  homeBackdropDirty=false;homeHadPeers=!!(replays?.active.length||peers?.store.peers.size||peerTracks.size);
  ctx.restore();return;
}
if(opening){
  drawLaunchFloors(ms,cy,belt);drawPeers();if(!openingVisuals)drawLaunch(ms);ctx.restore();return;
}
for(const row of G.rows){const sy=row.y-cy;if(sy<-30||sy>H+35)continue;
if(row.removed&&!row.segments.some(s=>s.dangerous))continue;
const off=rowOffset(row,belt);drawFloor(row,off,sy,shakeX,shakeY);
if(row.removed)continue;
for(const coin of row.coins){if(coin.collected)continue;
  const x=wrap(coin.patternX+off+coin.ox,shaftW),y=row.y+coin.yOffset+coin.oy-cy;
  ctx.beginPath();ctx.arc(x,y,5,0,TAU);ctx.fillStyle='#FFCF27';ctx.fill();ctx.strokeStyle='#EAB308';ctx.lineWidth=1;ctx.stroke();
}
}
if(G.gateExit&&G.runTime<145)drawGate(START_Y+R-cy,RELEASE_MS+G.runTime);
drawFragments(G,cy);

for(const c of G.collecting){const t=clamp(c.elapsed/120,0,1),delta=wrap(shaftW/2-c.shaftX+shaftW/2,shaftW)-shaftW/2,x=wrap(c.shaftX+delta*t,shaftW),y=c.y+(ballY-c.y)*t-cy;ctx.save();ctx.globalAlpha=1-t;ctx.fillStyle='#FFCF27';ctx.strokeStyle='#111';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,5*(1-.3*t),0,TAU);ctx.fill();ctx.stroke();ctx.restore()}
ctx.restore();drawPeers();ctx.save();ctx.translate(shakeX,shakeY);drawBall(G,CX,cy,prog.equippedSkin,phase==='dying',ballY);
if(phase==='playing'||phase==='dying'){const dist=ballY-R-cy;ctx.fillStyle=INK;ctx.fillRect(0,0,shaftW,6);if(dist<110){ctx.fillStyle='rgba(232,33,46,'+(.55*(1-clamp(dist/110,0,1)))+')';ctx.fillRect(0,6,shaftW,30)}}ctx.restore()}

function generateOffers(){let a=SKINS.filter(s=>!prog.ownedSkins.includes(s.id));for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}prog.pendingSkinOffers=a.slice(0,3).map(s=>s.id);save()}
function animateEarnings(result){
  const total=Math.min(14,result.coins),wallet=$('over-wallet'),layer=$('coin-doobers');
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
      coin.remove();if(result!==lastResult)return;
      pulse(wallet,'purchase-pop');
      if(i%3===0)sfx.coin();
      if(i===total-1){coinImpact(wallet);haptic('light');}
    };
  }
}
function coinImpact(el){pulse(el,'purchase-pop');const sr=stage.getBoundingClientRect(),r=el.getBoundingClientRect(),sc=sr.width/318.975,layer=$('coin-doobers'),b=document.createElement('div');b.className='coin-arrival-burst is-final';b.style.left=(r.left+r.width/2-sr.left)/sc+'px';b.style.top=(r.top+r.height/2-sr.top)/sc+'px';for(const cls of ['coin-impact-ring','coin-impact-flash']){const i=document.createElement('i');i.className=cls;b.append(i)}for(let n=0;n<8;n++){const i=document.createElement('i');i.className='coin-impact-spark';i.style.setProperty('--spark-x',Math.cos(n*TAU/8)*20+'px');i.style.setProperty('--spark-y',Math.sin(n*TAU/8)*20+'px');b.append(i)}layer.append(b);setTimeout(()=>b.remove(),450)}
// Draw the burst above both shop sections without capturing pointer events.
const purchaseCanvas=$('purchase-impact'),purchaseCtx=purchaseCanvas.getContext('2d');
const purchaseBursts=[];
function purchaseFeedback(button){
  sfx.resume();sfx.purchase();haptic('medium');
  if(reducedMotion.matches||!purchaseCtx)return;
  const r=button.getBoundingClientRect(),sr=stage.getBoundingClientRect(),scale=sr.width/318.975;
  const x=(r.left+r.width/2-sr.left)/scale,y=(r.top+r.height/2-sr.top)/scale;
  purchaseBursts.push({fx:makeImpactFx(x,y),start:performance.now(),scroll:$('over').scrollTop});
  if(purchaseBursts.length>6)purchaseBursts.shift();
  purchaseCanvas.hidden=false;
  const punch=(el,amount,duration)=>el?.animate?.([
    {transform:'scale(1)'},{transform:'scale('+amount+')',offset:.3},{transform:'scale(1)'}
  ],{duration,easing:'cubic-bezier(.22,1.45,.42,1)'});
  button.parentElement?.animate?.([
    {transform:'scale(.97)',backgroundColor:DARK?'#4b3b17':'#fff5cf'},
    {transform:'scale(1.025)',offset:.35,backgroundColor:DARK?'#3c3118':'#fff8dc'},
    {transform:'scale(1)'}
  ],{duration:480,easing:'cubic-bezier(.2,.75,.25,1)'});
  punch(button,1.18,350);punch($('over-wallet'),1.10,260);
}
 function clearPurchaseImpacts(){
   purchaseBursts.length=0;
   if(purchaseCtx){purchaseCtx.setTransform(1,0,0,1,0,0);purchaseCtx.clearRect(0,0,purchaseCanvas.width,purchaseCanvas.height);}
   purchaseCanvas.hidden=true;
 }
 function tickPurchaseImpacts(now){
   if(!purchaseBursts.length)return;
   if(phase!=='gameover'||!$('ranking').hidden||!$('collection').hidden){clearPurchaseImpacts();return;}
   const w=canvas.width,h=canvas.height,dpr=w/318.975;
   if(purchaseCanvas.width!==w)purchaseCanvas.width=w;
   if(purchaseCanvas.height!==h)purchaseCanvas.height=h;
   purchaseCtx.setTransform(1,0,0,1,0,0);purchaseCtx.clearRect(0,0,w,h);
   purchaseCtx.setTransform(dpr,0,0,dpr,0,0);
   for(let i=purchaseBursts.length-1;i>=0;i--){
     const b=purchaseBursts[i],p=(now-b.start)/(IMPACT_DURATION*1000);
     if(p>=1){purchaseBursts.splice(i,1);continue;}
     drawImpactBurst(purchaseCtx,b.fx,$('over').scrollTop-b.scroll,p,'#F2C548','#9A771B',dpr);
   }
   if(!purchaseBursts.length)clearPurchaseImpacts();
 }
const upgradeIcons={
  magnet:'<path d="M5 3v8a7 7 0 0 0 14 0V3h-5v8a2 2 0 0 1-4 0V3Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 7h5m4 0h5" stroke="currentColor" stroke-width="1.5"/>',
  heart:'<path fill="currentColor" d="M12 22 3.4 13.5C-4 5.9 5.8-3.2 12 5.2 18.2-3.2 28 5.9 20.6 13.5Z"/>',
  smash:'<path d="M12 3v13m-6-6 6 6 6-6M4 21h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
};
const priceHtml=n=>n===null?'MAX':'<span class="coin-icon" aria-hidden="true"></span>'+n;
const upgrades=[
  {id:'magnetLevel',title:'Coin Magnet',desc:'+4% / level · +20% max',icon:'magnet',prices:MAGNET_PRICES},
  {id:'extraLifeLevel',title:'Extra Life',desc:'1 extra life per run per level',icon:'heart',prices:EXTRA_LIFE_PRICES},
  {id:'fastFallUnlocked',title:'SMASH',desc:'Two fingers to break white platforms',icon:'smash',prices:[FAST_FALL_PRICE]}
];
function setPrice(button,price){
  button.dataset.cost=price??'';
  button.innerHTML=priceHtml(price);
  button.disabled=price===null||prog.wallet<price;
}
function renderShop(){
  const shop=$('shop');
  shop.replaceChildren();
  for(const id of prog.pendingSkinOffers){
    const skin=skinById(id),card=document.createElement('div');
    card.className='offer'+(skin.price>=400?' is-premium':'');
    const title=document.createElement('strong');title.textContent=skin.name;
    const button=document.createElement('button');
    button.type='button';button.className='price';setPrice(button,skin.price);
    button.onclick=()=>{
      if(prog.wallet<skin.price||prog.ownedSkins.includes(id))return;
      prog.wallet-=skin.price;prog.ownedSkins.push(id);prog.equippedSkin=id;
      justRevealedSkinId=id;
      prog.pendingSkinOffers=prog.pendingSkinOffers.filter(x=>x!==id);
      save();purchaseFeedback(button);
      analytics('skin_purchase',{skin:id,coins:skin.price});
      // Keep the button in its original slot until the next run.
      button.disabled=true;button.textContent='OWNED';button.dataset.cost='';
      syncShopBalance();showToast('EQUIPPED · '+skin.name.toUpperCase());
    };
    card.append(preview(id),title,button);shop.append(card);
  }
  if(!shop.children.length){
    const t=document.createElement('div');t.className='shop-complete';
    t.textContent=SKINS.every(s=>prog.ownedSkins.includes(s.id))?'COLLECTION COMPLETE':'NEW OFFERS NEXT RUN';
    shop.append(t);
  }
  $('upgrades').replaceChildren();
  for(const u of upgrades){
    const lv=Number(prog[u.id]),card=document.createElement('div');
    const bars=u.prices.map((_,i)=>'<i class="'+(i<lv?'filled':'')+'"></i>').join('');
    card.className='upgrade';
    card.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" class="upgrade-icon '+(u.id==='extraLifeLevel'?'is-life':'')+'">'+upgradeIcons[u.icon]+'</svg>'+
      '<div class="upgrade-copy"><strong>'+u.title+'</strong><small>'+u.desc+'</small></div><div class="levels">'+bars+'</div>';
    const button=document.createElement('button');button.type='button';button.className='price';
    setPrice(button,u.prices[lv]??null);
    button.onclick=()=>{
      const level=Number(prog[u.id]),cost=u.prices[level];
      if(cost==null||prog.wallet<cost)return;
      prog.wallet-=cost;prog[u.id]=u.id==='fastFallUnlocked'?true:level+1;
      save();purchaseFeedback(button);
      analytics('upgrade_purchase',{upgrade:({magnetLevel:'magnet',extraLifeLevel:'life',fastFallUnlocked:'smash'})[u.id],level:level+1,coins:cost});
      setPrice(button,u.prices[level+1]??null);
      const pip=card.querySelectorAll('.levels i')[level];
      pip?.classList.add('filled');
      if(!reducedMotion.matches)pip?.animate?.([{transform:'scale(1)'},{transform:'scale(1.45)'},{transform:'scale(1)'}],{duration:300});
      syncShopBalance();showToast(u.title.toUpperCase()+' UPGRADED');
    };
    card.append(button);$('upgrades').append(card);
  }
  syncShopBalance();
}
function syncShopBalance(){
  for(const button of document.querySelectorAll('#over .price')){
    button.disabled=!button.dataset.cost||prog.wallet<Number(button.dataset.cost);
  }
  $('over-wallet-value').textContent=prog.wallet;$('wallet-value').textContent=prog.wallet;
  $('collection-button').textContent='COLLECTION · '+String(prog.ownedSkins.length).padStart(2,'0')+' / '+collectionSkins().length;
}
function renderCollection(){const grid=$('collection-grid');grid.replaceChildren();$('collection-count').textContent=String(prog.ownedSkins.length).padStart(2,'0')+' / '+collectionSkins().length;for(const s of collectionSkins()){const b=document.createElement('button'),owned=prog.ownedSkins.includes(s.id);b.type='button';b.className='collection-item'+(!owned?' locked':prog.equippedSkin===s.id?' equipped':'');b.disabled=!owned;if(owned){const label=document.createElement('span');label.textContent=prog.equippedSkin===s.id?'EQUIPPED':s.name;const art=preview(s.id,32);if(s.id===justRevealedSkinId&&!$('collection').hidden){art.classList.add('reveal-skin');justRevealedSkinId=null}b.append(art,label);b.onclick=()=>{prog.equippedSkin=s.id;save();sfx.resume();sfx.purchase();analytics('skin_equip',{skin:s.id});draw();renderCollection()}}else{b.innerHTML='<b>?</b>';b.setAttribute('aria-label','Locked skin')}grid.append(b)}}
function openCollection(){analytics('collection_open');sfx.resume();$('collection').hidden=false;renderCollection()}
function records(){const a=read('dropball_local_records_v1',[]);return Array.isArray(a)?a.filter(x=>Number.isFinite(x.score)&&Number.isFinite(x.at)):[]}
function addRecord(score){write('dropball_local_records_v1',[{score,at:Date.now()},...records()].slice(0,500))}
// Paper Plane's five full-screen bursts. Keep the colors, shapes, timing,
// damping and gravity, but sample the same trajectories by age so dropped
// JS frames cannot slow or displace the particles.
const RANK_PALETTE=['#FF496C','#FFB52E','#F9D84A','#38C98A','#35A7FF','#7965F2','#F36FC5'];
const RANK_SOURCES=[[.08,.24],[.92,.35],[.12,.76],[.88,.83],[.5,.48]];
const RANK_DURATION=2600,CONFETTI_CELL=14,CONFETTI_BINS=8;
let rankCelebration=null,confettiAtlas=null,confettiAtlasFailed=false;
function makeRankBurst(w,h,random=Math.random){
  const rand=(a,b)=>a+random()*(b-a),pieces=[],rings=[];
  RANK_SOURCES.forEach(([x,y],j)=>{
    const delay=j*.13;
    rings.push({x:x*w,y:y*h,delay});
    for(let i=0;i<22;i++){
      const angle=rand(0,TAU),speed=rand(55,205);
      pieces.push({x:x*w,y:y*h,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-65,
        delay:delay+rand(0,.09),life:rand(1.05,1.85),size:rand(2,5.4),angle:rand(0,TAU),
        spin:rand(-7,7),phase:rand(0,6.28),kind:i%3,color:Math.floor(rand(0,RANK_PALETTE.length))});
    }
  });
  return {pieces,rings};
}
function rankParticlePose(p,age){
  // Exact integral of the previous acceleration model:
  // vx' = 55*sin(9*t+phase)-1.65*vx; vy' = 125-.85*vy.
  const drag=1.65,omega=9,denom=drag*drag+omega*omega;
  const a=55*drag/denom,b=-55*omega/denom;
  const phi=p.phase,theta=omega*age+phi;
  const transient=p.vx-a*Math.sin(phi)-b*Math.cos(phi);
  const terminal=125/.85;
  return {x:transient*(1-Math.exp(-drag*age))/drag+a*(Math.cos(phi)-Math.cos(theta))/omega+b*(Math.sin(theta)-Math.sin(phi))/omega,
    y:terminal*age+(p.vy-terminal)*(1-Math.exp(-.85*age))/.85,
    angle:p.angle+p.spin*age,flip:.28+.72*Math.abs(Math.cos(age*6+phi)),
    size:p.size*(1-.23*age/p.life),opacity:.85*Math.max(0,Math.min(1,age/.045,(p.life-age)/.42))};
}
function paintConfettiShape(c,kind,size,color){
  c.fillStyle=color;c.strokeStyle=color;c.lineWidth=1.15;c.lineCap='round';c.beginPath();
  if(kind===0){c.moveTo(0,-size);c.lineTo(size*.85,size*.65);c.lineTo(-size*.85,size*.65);c.closePath();c.fill();}
  else if(kind===1){c.moveTo(0,-size);c.lineTo(size*.72,0);c.lineTo(0,size);c.lineTo(-size*.72,0);c.closePath();c.stroke();}
  else{c.moveTo(-size,0);c.lineTo(size,0);c.stroke();}
}
function getConfettiAtlas(){
  if(confettiAtlas||confettiAtlasFailed)return confettiAtlas;
  try{
  const cols=RANK_PALETTE.length*3,rows=CONFETTI_BINS,cell=CONFETTI_CELL,d=2;
  const c=document.createElement('canvas');c.width=cols*cell*d;c.height=rows*cell*d;
  const x=c.getContext('2d');if(!x||typeof c.toDataURL!=='function'){confettiAtlasFailed=true;return null;}
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    x.setTransform(d,0,0,d,(col+.5)*cell*d,(row+.5)*cell*d);
    paintConfettiShape(x,col%3,2+row*.5,RANK_PALETTE[Math.floor(col/3)]);
  }
  confettiAtlas={url:'url("'+c.toDataURL()+'")',width:cols*cell,height:rows*cell};
  return confettiAtlas;
  }catch{confettiAtlasFailed=true;return null;}
}
function clearRankCelebration(){
  const active=rankCelebration;rankCelebration=null;
  if(active){clearTimeout(active.timer);for(const a of active.animations)a.cancel();active.layer.remove();}
  else stage.querySelector('#rank-celebration')?.remove();
}
function celebrateRank(){
  if(reducedMotion.matches)return;
  clearRankCelebration();
  const w=stage.clientWidth,h=stage.clientHeight,{pieces,rings}=makeRankBurst(w,h);
  const layer=document.createElement('div');
  layer.id='rank-celebration';layer.setAttribute('aria-hidden','true');
  Object.assign(layer.style,{position:'absolute',inset:'0',width:'100%',height:'100%',zIndex:'999',pointerEvents:'none',overflow:'hidden'});
  const active={layer,animations:[],timer:null};rankCelebration=active;
  stage.append(layer);
  if(typeof layer.animate==='function'&&document.createDocumentFragment){
    try{
      const atlas=getConfettiAtlas();
      if(!atlas)throw Error('confetti sprite unavailable');
      layer.style.setProperty('--rank-confetti-atlas',atlas.url);
      const fragment=document.createDocumentFragment(),jobs=[];
      for(const r of rings){
        const e=document.createElement('i'),radius=57;
        Object.assign(e.style,{position:'absolute',left:(r.x-radius)+'px',top:(r.y-radius)+'px',
          width:radius*2+'px',height:radius*2+'px',border:'1.3px solid '+INK,borderRadius:'50%',opacity:'0',pointerEvents:'none'});
        const frames=Array.from({length:13},(_,i)=>{
          const t=i/12,s=(8+easeOutCubic(t)*49)/radius;
          return {offset:t,transform:'scale('+s+')',opacity:.42*Math.pow(1-t,1.4)};
        });
        fragment.append(e);jobs.push({e,frames,duration:550,delay:r.delay*1000});
      }
      for(const p of pieces){
        const e=document.createElement('i'),cell=CONFETTI_CELL,bin=clamp(Math.round((p.size-2)*2),0,CONFETTI_BINS-1);
        const col=p.color*3+p.kind,base=2+bin*.5;
        Object.assign(e.style,{position:'absolute',left:(p.x-cell/2)+'px',top:(p.y-cell/2)+'px',
          width:cell+'px',height:cell+'px',opacity:'0',pointerEvents:'none',
          backgroundImage:'var(--rank-confetti-atlas)',backgroundSize:atlas.width+'px '+atlas.height+'px',
          backgroundPosition:-col*cell+'px '+(-bin*cell)+'px',backgroundRepeat:'no-repeat'});
        // Interpolated native keyframes are cheap to composite at the
        // display refresh rate, including when the game loop runs at 30Hz.
        const n=Math.ceil(p.life/.065),samples=[0,.045,p.life-.42,p.life];
        for(let i=1;i<n;i++)samples.push(i*p.life/n);
        samples.sort((a,b)=>a-b);
        const frames=[...new Set(samples)].map(t=>{
          const q=rankParticlePose(p,t),scale=q.size/base;
          return {offset:t/p.life,transform:'translate3d('+q.x.toFixed(3)+'px,'+q.y.toFixed(3)+'px,0) rotate('+q.angle.toFixed(4)+'rad) scale('+(scale*q.flip).toFixed(4)+','+scale.toFixed(4)+')',opacity:q.opacity};
        });
        fragment.append(e);jobs.push({e,frames,duration:p.life*1000,delay:p.delay*1000});
      }
      layer.append(fragment);
      for(const j of jobs)active.animations.push(j.e.animate(j.frames,{duration:j.duration,delay:j.delay,easing:'linear',fill:'forwards'}));
      // Give every piece a common timeline origin, without a per-frame JS
      // callback or repeated full-screen canvas uploads.
      const now=document.timeline?.currentTime;
      if(Number.isFinite(now))for(const a of active.animations)a.startTime=now;
      active.timer=setTimeout(()=>{if(rankCelebration===active)clearRankCelebration();},RANK_DURATION);
      return;
    }catch{
      for(const a of active.animations)a.cancel();
      active.animations.length=0;layer.replaceChildren();
    }
  }
  // Compatible fallback for older embedded browsers. The absolute-time
  // trajectories still avoid frame-dependent speed and the capped dt bug.
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
  if(!c){clearRankCelebration();return;}
  const d=Math.min(1.5,window.devicePixelRatio||1);
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);layer.append(canvas);
  let start=null;
  function tick(now){
    if(rankCelebration!==active||!layer.isConnected)return;
    if($('ranking').hidden){clearRankCelebration();return;}
    if(start===null)start=now;
    const t=(now-start)/1000;
    c.setTransform(d,0,0,d,0,0);c.globalAlpha=1;c.clearRect(0,0,w,h);
    for(const r of rings){
      const p=(t-r.delay)/.55;if(p<0||p>=1)continue;
      c.globalAlpha=.42*Math.pow(1-p,1.4);c.strokeStyle=INK;c.lineWidth=1.3*(1-p*.45);c.beginPath();c.arc(r.x,r.y,8+easeOutCubic(p)*49,0,TAU);c.stroke();
    }
    for(const p of pieces){
      const age=t-p.delay;if(age<0||age>=p.life)continue;
      const q=rankParticlePose(p,age),sin=Math.sin(q.angle),cos=Math.cos(q.angle);
      c.setTransform(d*cos*q.flip,d*sin*q.flip,-d*sin,d*cos,d*(p.x+q.x),d*(p.y+q.y));
      c.globalAlpha=q.opacity;paintConfettiShape(c,p.kind,q.size,RANK_PALETTE[p.color]);
    }
    if(t<RANK_DURATION/1000)requestAnimationFrame(tick);else clearRankCelebration();
  }
  requestAnimationFrame(tick);
}
const deathIcons={spikes:'<svg viewBox="0 0 40 24"><path d="M2 20L8 4L14 20ZM14 20L20 4L26 20ZM26 20L32 4L38 20Z" fill="#E8212E" stroke="currentColor"/></svg>',ceiling:'<svg viewBox="0 0 40 24"><rect x="2" y="2" width="36" height="6" fill="currentColor"/><path d="M12 12L20 20L28 12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'};
function finish(){if(phase!=='dying')return;phase='gameover';lastResult={score:G.score,coins:runCoins,runCoins,phase:'over',skin:prog.equippedSkin,reason:G.deathReason};const record=completeRun();if(record)sfx.milestone();$('over-score').textContent=fmt(G.score);$('over-best').textContent=fair?'DAILY BEST '+fmt(dailyBest):'BEST '+fmt(best);$('new-best').hidden=!record;$('death-icon').innerHTML=deathIcons[G.deathReason];document.querySelector('.over-title').textContent=({spikes:'SPIKED',ceiling:'ROOFED'})[G.deathReason];$('death-explanation').textContent=({spikes:'Avoid the red spikes.',ceiling:'Keep falling to outrun the ceiling.'})[G.deathReason]||'';if(fair)document.querySelector('.over-title').textContent='DAILY CHALLENGE';
$('earned').textContent='+'+runCoins;$('earned').hidden=!runCoins;$('share-bonus').hidden=!runCoins;$('share-score').disabled=false;$('over').hidden=false;$('over').classList.remove('enter');void $('over').offsetWidth;[...document.querySelector('.over-inner').children].forEach((e,i)=>e.style.setProperty('--n',i));$('over').classList.add('enter');$('abilities').hidden=true;$('steer-coach').hidden=true;if(!fair)renderShop();
$('over').scrollTop=0;updateReward();scoreCard(lastResult);
const run={result:lastResult,session,replay:replays?.finish(snapshot()),record};
session=null;
if(!fair&&(!playerName||record))openRecord(run);
else submitted=submitScore(run);
clearTimeout(finish.earnedTimer);
if(runCoins){animateEarnings(lastResult);finish.earnedTimer=setTimeout(()=>$('earned').hidden=true,2300);}
analytics('game_over',{score:G.score,skin:prog.equippedSkin,coins:runCoins,duration_seconds:Math.round(G.runTime/1000),reason:G.deathReason})}
const SHARE_QUOTA_KEY='dropball-share-quota-v1',SHARE_LIMIT=3,SHARE_COOLDOWN_MS=24*60*60*1000;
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
function updateReward(){
 const quota=loadShareQuota(),eligible=!fair&&lastResult?.coins>0&&!lastResult.shareBonusClaimed&&quota&&quota.count<SHARE_LIMIT;
 $('share-bonus').hidden=!eligible;
 $('share-score').setAttribute('aria-label',eligible?'Share for '+lastResult.coins+' extra coin'+(lastResult.coins===1?'':'s'):fair?'Challenge a friend':'Share score');
}
function reward(result){
 const quota=loadShareQuota(),bonus=claimShareBonus(result,prog,quota);
 if(!bonus)return;
 const old=loadShareQuota();
 if(!saveShareQuota(quota)||!save()){
   prog.wallet-=bonus;result.shareBonusClaimed=false;if(old)saveShareQuota(old);return;
 }
 syncShopBalance();sfx.purchase();haptic('medium');coinImpact($('share-score'));
 showToast('+'+bonus+' BONUS COIN'+(bonus===1?'':'S'));analytics('score_share_reward',{score:result.score,coins:bonus});
}
function shareLink(score){
 const url=new URL(fair?DropballChallenge.shareURL(challenge.day,score):'https://danielsantalla.com/playground/dropball/?utm_source=dropball_share');
 if(location.hostname==='danielsantalla.com')return url.href;
 const preview=new URL(location.href);preview.search=url.search;preview.hash='';return preview.href;
}
async function share(){
 if(!lastResult||$('share-score').disabled)return;
 const b=$('share-score'),result=lastResult,{score,skin}=result;
 b.disabled=true;
 const log=action=>{analytics('score_share_'+action,{score,skin});if(fair)analytics('challenge_share_'+action,{score});};
 const text='I got '+score+' point'+(score===1?'':'s')+' in Dropball'+(fair?' 😈':'!')+'\nThink you can beat me?';
 const url=shareLink(score),data={title:'Dropball',text,url};
 log('open');
 try{
   if(navigator.share){
     const file=result.card;
     if(file&&navigator.canShare?.({...data,files:[file]}))data.files=[file];
     try{await navigator.share(data);}
     catch(e){if(!data.files||e.name==='AbortError')throw e;delete data.files;await navigator.share(data);}
     log('native');if(data.files)analytics('score_share_card',{score,skin});
   }else{
     await navigator.clipboard.writeText(text+'\n\n'+url);log('copy');showToast('LINK COPIED');
   }
   if(!fair&&lastResult===result)reward(result);
 }catch(e){if(e?.name!=='AbortError')showToast('SHARING UNAVAILABLE');}
 finally{b.disabled=false;updateReward();}
}
function scoreCard(result){
 const c=document.createElement('canvas');c.width=c.height=1080;
 const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1080,1080);
 x.fillStyle='#ddd';for(let i=20;i<1080;i+=40)for(let j=20;j<1080;j+=40)x.fillRect(i,j,3,3);
 x.fillStyle='#111';x.textAlign='center';x.font='bold 112px Oswald, sans-serif';x.fillText('DROPBALL',540,172);
 x.font='bold 36px sans-serif';x.fillStyle=fair?'#e8212e':'#111';x.fillText(fair?'DAILY CHALLENGE · '+challenge.day:'CLASSIC',540,245);
 x.save();x.translate(540,400);drawSkinArt(x,result.skin,82,false);x.restore();
 x.fillStyle='#111';x.font='bold 222px sans-serif';x.fillText(fmt(result.score),540,724);
 x.font='bold 44px sans-serif';x.fillText('CAN YOU BEAT MY SCORE?',540,830);
 x.font='32px sans-serif';x.fillText('danielsantalla.com/playground/dropball/',540,996);
 c.toBlob(blob=>{if(blob&&typeof File==='function')result.card=new File([blob],'dropball.png',{type:'image/png'});});
}
function resize(){const sc=(frame.getBoundingClientRect().width||318.975)/318.975;stage.style.transform='scale('+sc+')';const touch=matchMedia('(pointer:coarse)').matches;const d=Math.min(devicePixelRatio||1,touch?1.75:2,900/Math.max(1,frame.clientWidth)),bw=Math.max(1,Math.round(frame.clientWidth*d)),bh=Math.max(1,Math.round(frame.clientHeight*d));if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;homeBackdropDirty=true;if(openingVisuals){prepareHomeOrbArt();prepareLaunchGateArt();}}}
function pointX(e){return (e.clientX-canvas.getBoundingClientRect().left)/canvas.getBoundingClientRect().width*W}
function activateSmash(){
  if(smashEnabled()&&!G.smashLockout)G.smash=true;
}
function launchFromClick(e){
  if(phase!=='start')return;
  // Unlock directly in the actual native click, before hiding the button or
  // starting the intro. This path also works with keyboard-generated clicks.
  if(e?.isTrusted!==false)sfx.unlock();
  start();
}
function pressBoard(e){
  // Don't capture/prevent a mobile tap in the home screen; doing so can
  // suppress the native click that audio needs. During play steering is unchanged.
  if(phase==='start'&&(e.pointerType==='touch'||e.pointerType==='pen'))return;
  if(phase==='start'){if(e.isTrusted!==false)sfx.unlock();start();}
  if(phase!=='playing'&&phase!=='opening')return;
  e.preventDefault();sfx.resume();const x=pointX(e);G.pointers.set(e.pointerId,{lastX:x});if(G.pointers.size>=2)activateSmash();if(G.steerPointer===null)G.steerPointer=e.pointerId;try{canvas.setPointerCapture(e.pointerId)}catch{}
}
canvas.addEventListener('pointerdown',pressBoard);
$('start').addEventListener('pointerdown',pressBoard);
canvas.addEventListener('click',launchFromClick);
canvas.addEventListener('pointermove',e=>{const p=G.pointers.get(e.pointerId);if(!p||(phase!=='playing'&&phase!=='opening'))return;const x=pointX(e);if(G.steerPointer===e.pointerId)G.beltOffset+=x-p.lastX;p.lastX=x;e.preventDefault()});
function release(e){G.pointers.delete(e.pointerId);if(G.steerPointer===e.pointerId)G.steerPointer=G.pointers.keys().next().value??null}for(const t of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(t,release);
window.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','a','d',' '].includes(e.key))return;if(!$('pilot-form').hidden||$('about-game').open)return;if(e.target instanceof HTMLButtonElement&&e.key===' '&&phase!=='playing')return;if(!$('collection').hidden||!$('ranking').hidden)return;if(phase==='start')start();if(phase==='playing'||phase==='opening'){e.preventDefault();keySet.add(e.key);if(e.key===' ')activateSmash()}});
function clearInput(){keySet.clear();G.pointers.clear();G.steerPointer=null;G.smashLockout=false}
function pauseGame(){clearInput();if(phase!=='playing'&&phase!=='opening')return;pauseOpeningVisuals();phase='paused';$('pause').hidden=false;sfx.suspend();acc=0}
function resumeGame(){if(phase!=='paused'||document.hidden)return;clearInput();phase=opening?'opening':'playing';resumeOpeningVisuals();$('pause').hidden=true;lastTime=performance.now();acc=STEP/2;sfx.unlock()}
window.addEventListener('keyup',e=>keySet.delete(e.key));window.addEventListener('blur',pauseGame);window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.repeat){if(!$('pilot-form').hidden)$('pilot-form').hidden=true;else if(!$('ranking').hidden)closeRanking();else if(!$('collection').hidden)$('collection').hidden=true;else if(phase==='playing'||phase==='opening')pauseGame();else if(phase==='paused')resumeGame()}});$('pause').onclick=resumeGame;
$('start').onclick=launchFromClick;$('retry').onclick=returnHome;$('ready-collection').onclick=openCollection;$('collection-button').onclick=openCollection;$('close-collection').onclick=()=>$('collection').hidden=true;
for(const id of ['ready-ranking','over-ranking','result-rank'])$(id).onclick=()=>{
  if(recordView)return;
  rankPeriod='all';$('ranking').hidden=false;analytics('leaderboard_open');renderRank();
};
$('rank-close').onclick=closeRanking;
$('rank-continue').onclick=closeRanking;
document.querySelectorAll('[data-period]').forEach(b=>b.onclick=()=>{
  if(!recordView){rankPeriod=b.dataset.period;renderRank();}
});
$('share-score').onclick=share;
$('collection').addEventListener('click',e=>{if(e.target===$('collection'))$('collection').hidden=true});$('ranking').addEventListener('click',e=>{if(e.target===$('ranking'))closeRanking()});
window.addEventListener('pageshow',()=>{if(!document.hidden&&phase!=='paused'&&phase!=='start'&&sfx.ctx)sfx.resume()});
document.addEventListener('visibilitychange',()=>{if(homeOrbAnimation){if(document.hidden)homeOrbAnimation.pause();else homeOrbAnimation.play();}clearInput();if(document.hidden){if(phase==='playing'||phase==='opening')pauseGame();else sfx.suspend()}else if(sfx.ctx&&phase!=='paused'&&phase!=='start')sfx.resume();lastTime=performance.now();acc=0});

// Round elapsed time to the nearest physics tick. A few microseconds of
// display-clock jitter shouldn't alternate a skipped frame and a double step.
let lastTime=performance.now(),acc=0,renderPrevious=null;
function captureRenderPose(){
  return {game:G,phase,ballY:G.ballY,cameraY:ceilingY(),beltOffset:G.beltOffset};
}
function interpolatedPose(fraction){
  // Launch has no physics to extrapolate: sample its easing at the actual
  // presentation time, even at 90/120 Hz, instead of repeating 60 Hz poses.
  if(phase==='opening'&&opening)return {openingMs:openingVisuals?opening.ms:Math.min(RELEASE_MS,opening.ms+clamp(fraction,0,1)*STEP)};
  if(!renderPrevious||renderPrevious.game!==G||renderPrevious.phase!=='playing'||phase!=='playing')return null;
  const a=clamp(fraction,0,1),p=renderPrevious;
  return {ballY:G.squash===REBOUND_MS?G.ballY:p.ballY+(G.ballY-p.ballY)*a,
    cameraY:p.cameraY+(ceilingY()-p.cameraY)*a,
    beltOffset:G.pointers.size||!keySet.size?G.beltOffset:p.beltOffset+(G.beltOffset-p.beltOffset)*a};
}
function loop(now){
  sfx.pump(now);
  const dt=Math.max(0,Math.min(120,now-lastTime));lastTime=now;
  if(!document.hidden&&phase==='opening'&&openingVisuals){
    // Gate, ball, obstacle entrance, sound cues and physics handoff all use
    // the compositor clock instead of trying to catch up a capped JS dt.
    const ms=openingVisuals.clock.currentTime;
    if(Number.isFinite(ms))advanceOpeningTo(ms);
    acc=0;renderPrevious=null;
  }else if(!document.hidden&&(phase==='playing'||phase==='dying'||phase==='opening')){
    acc+=dt;let n=0;
    while(acc>=STEP&&n++<8){renderPrevious=captureRenderPose();update();acc-=STEP;}
    if(acc>=STEP)acc=0;
  }else{acc=0;renderPrevious=null;}
  if(!document.hidden&&phase!=='paused'){
    networkFrame(now,dt);tickPurchaseImpacts(now);
    if(phase==='start')warmLaunchTextures();
    if(phase==='playing'||phase==='dying'||phase==='opening')draw(interpolatedPose(acc/STEP));
    else if(phase==='start'){
      if(!homeOrbAnimation&&!reducedMotion.matches)hopTime=(hopTime+dt)%HOP_MS;
      const composed=syncHomeOrb(),hasPeers=!!(replays?.active.length||peers?.store.peers.size||peerTracks.size);
      // With a composited orb, a home scene with no ghosts is completely
      // static. Only repaint the full canvas for a resize or ghost activity.
      if(homeBackdropDirty||hasPeers||homeHadPeers||(!composed&&(!reducedMotion.matches||now-(loop.lastHome??0)>=250))){
        loop.lastHome=now;draw();
      }
    }
  }
  requestAnimationFrame(loop);
}
reset();resize();home();restoreRecord();window.addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe(frame);requestAnimationFrame(loop);
})();