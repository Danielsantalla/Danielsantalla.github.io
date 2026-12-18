/* Dropball ambient multiplayer and short-lived cosmetic run recordings. No account or shared collisions.
 * Configure only a project URL and a public publishable/anon key. Never a secret/service-role key.
 * Public Realtime Broadcast is a cosmetic, untrusted transport, not an authoritative leaderboard.
 * Until configured, BroadcastChannel provides a same-origin, same-browser test only.
 */
const DROPBALL_REALTIME = Object.freeze({"url":"https://bkjjdprhvyronvaceaui.supabase.co","key":"sb_publishable_u16AAQOvOcdT23Oc-YFAIQ_LA-1aaWI","topic":"dropball-ghosts-v1-"+(location.hostname==="danielsantalla.com"?"live":"preview")});
// Interpolate along the short arc when platforms wrap.
const beltMix=(a,b,f)=>a+(((b-a+461.25)%307.5)-153.75)*f;
const GHOST_TTL=6000,GHOST_DELAY=140,GHOST_LIMIT=32,GHOST_DRAW_LIMIT=12;
const ghostClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const PILOT_NAME_KEY='dropball-pilot-name-v1';
function cleanPilotName(value,fallback='Player'){
 const safe=typeof value==='string'?Array.from(value.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} _.-]/gu,'').replace(/\s+/g,' ').trim()).slice(0,16).join('').trim():'';
 return safe||fallback;
}
function loadPilotName(){try{return cleanPilotName(window.localStorage.getItem(PILOT_NAME_KEY),'');}catch{return '';}}
// Use the same public, pseudonymous browser ID for live runs and recordings.
function remotePilotKeys(p){
 const keys=['name:'+cleanPilotName(p.name??p.pilot_name).toLowerCase()];
 if(validReplayPilotId(p.pilot_id))keys.push('pilot:'+p.pilot_id.toLowerCase());
 return keys;
}
// Deduplicate the labels as well as the identities, including older live clients
// that do not send a persistent ID. Never count duplicates against the draw budget.
function uniqueVisiblePilots(list,seen=new Set(),limit=Infinity){
 const result=[];
 for(const item of list){
  if(result.length>=limit)break;
  const keys=remotePilotKeys(item.peer);
  if(keys.some(k=>seen.has(k)))continue;
  keys.forEach(k=>seen.add(k));result.push(item);
 }
 return result;
}
function combineVisiblePilots(live,replays){
 const seen=new Set(),real=uniqueVisiblePilots(live,seen,GHOST_DRAW_LIMIT);
 const recorded=uniqueVisiblePilots(replays,seen,Math.max(0,3-real.length));
 return [...recorded,...real]; // draw the live pilot in front; never display its recording too
}
function ghostPacket(p){
 if(!p||p.v!==1||typeof p.id!=='string'||!/^[a-zA-Z0-9-]{8,64}$/.test(p.id)||!Number.isSafeInteger(p.seq)||p.seq<0||!Number.isSafeInteger(p.run)||p.run<0)return null;
 if(!['idle','fly','dead','leave'].includes(p.phase)||!['none','hit','death'].includes(p.fx))return null;
 if(![p.x,p.y,p.a,p.score].every(Number.isFinite)||p.x<0||p.x>375||p.y<0||p.y>1e8||p.a<0||p.a>8||!Number.isSafeInteger(p.score)||p.score<0||p.score>1e7||typeof p.skin!=='string'||p.skin.length>24)return null;
 if(!DROPBALL_REPLAY_SEEDS.includes(p.seed))return null;
 return {v:1,seed:p.seed,id:p.id,pilot_id:validReplayPilotId(p.pilot_id)?p.pilot_id.toLowerCase():null,seq:p.seq,run:p.run,phase:p.phase,fx:p.fx,x:p.x,y:p.y,a:p.a,charge:Number.isInteger(p.charge)&&p.charge>=0&&p.charge<=5?p.charge:undefined,bounce:p.bounce===true,skin:p.skin,score:p.score,name:cleanPilotName(p.name)};
}
// A nearby run gets its own fixed view for one pass. Only the initial
// encounter depends on the viewer. Following the viewer frame by frame
// cancels the descent when both players are falling at the same speed.
function projectPeer(run,pos,cameraY,height){
  const relative=pos.y-cameraY;
  const nearby=relative>=-70&&relative<=height+70;
  if(run.origin==null){
    if(!nearby)return false;
    // A player caught from below should enter the frame, not spawn below it.
    run.origin=relative>height-40?pos.y+40:cameraY;
  }
  pos.origin=run.origin;
  const y=pos.y-run.origin;
  if(y>=-70&&y<=height+70)return true;
  // Don't restart an offscreen pass while the two runs are still together.
  if(!nearby)run.origin=null;
  return false;
}
class GhostPeers{
 constructor(id,pilotId=null){this.id=id;this.pilotId=pilotId;this.peers=new Map();}
 receive(raw,now){
  const p=ghostPacket(raw);if(!p||p.id===this.id||(this.pilotId&&p.pilot_id===this.pilotId))return false;
  let peer=this.peers.get(p.id);if(peer&&p.seq<=peer.seq)return false;
  if(p.phase==='leave'){this.peers.delete(p.id);return true;}
  if(!peer&&this.peers.size>=GHOST_LIMIT)return false;
  const reset=!peer||peer.run!==p.run||peer.phase==='idle'||now-peer.last>900;
  if(reset){peer={id:p.id,run:p.run,samples:[],last:now,seq:-1,phase:p.phase,fx:null};this.peers.set(p.id,peer);}
  peer.seed=p.seed;peer.pilot_id=p.pilot_id;peer.seq=p.seq;peer.last=now;peer.phase=p.phase;peer.skin=p.skin;peer.score=p.score;peer.name=p.name;
  const last=peer.samples.at(-1),prev=peer.samples.at(-2);
  // Legacy clients have no contact flag. Recover their peak before projection.
  if(last&&prev&&last.y>prev.y&&last.y>p.y&&!last.fx)last.bounceAt=last.t;
  peer.samples.push({x:p.x,y:p.y,a:p.a,charge:p.charge,t:now,fx:p.fx!=='none',
    bounceAt:p.bounce?now:last?.bounceAt});if(peer.samples.length>8)peer.samples.shift();
  if(p.fx!=='none')peer.fx={type:p.fx,x:p.x,y:p.y,start:now+GHOST_DELAY,seq:p.seq};
  return true;
 }
 prune(now){for(const [id,p] of this.peers)if(now-p.last>GHOST_TTL)this.peers.delete(id);}
 sample(peer,now){
  const q=peer.samples;if(!q.length)return null;
  const t=now-GHOST_DELAY;
  if(t<q[0].t)return null;
  let a=q[0],b=q[0];for(let i=1;i<q.length;i++){b=q[i];if(b.t>t)break;a=b;}
  if(t>=q[q.length-1].t)a=b=q[q.length-1];
  const f=a===b?0:ghostClamp((t-a.t)/Math.max(1,b.t-a.t),0,1);
  return {x:beltMix(a.x,b.x,f),y:a.y+(b.y-a.y)*f,a:a.a,charge:a.charge,
    bounceAge:a.bounceAt==null||a.bounceAt>t?undefined:t-a.bounceAt};
 }
 visible(cameraY,height,now,seed){
  this.prune(now);const list=[];
  for(const p of this.peers.values()){
   if(p.phase==='idle'||(seed!==undefined&&p.seed!==seed))continue;
   const pos=this.sample(p,now);if(!pos)continue;
   if(p.phase==='dead'&&(!p.fx||now-p.fx.start>700))continue;
   // Presence lasts longer than motion data. Fade a disconnected player
   // instead of painting its last packet for the full six-second timeout.
   const stale=now-GHOST_DELAY-p.last;
   p.launchAlpha=p.phase==='dead'?1:ghostClamp(1-stale/240,0,1);
   if(!p.launchAlpha||!projectPeer(p,pos,cameraY,height))continue;
   list.push({peer:p,pos});
  }
  return uniqueVisiblePilots(list.sort((a,b)=>Math.abs(a.pos.y-a.pos.origin-height*.3)-Math.abs(b.pos.y-b.pos.origin-height*.3)),new Set(),GHOST_DRAW_LIMIT);
 }
}
class DropballGhostWorld{
 constructor(config=DROPBALL_REALTIME){
  this.config=config;this.id=globalThis.crypto?.randomUUID?.()||('pilot-'+Date.now()+'-'+Math.random().toString(36).slice(2));this.pilotId=getReplayPilotId();this.store=new GhostPeers(this.id,this.pilotId);
  this.name=loadPilotName();this.seq=0;this.run=0;this.lastSend=-Infinity;this.lastPrune=0;this.lastPacket=null;this.mode='offline';this.connected=false;this.ws=null;this.retryAt=0;this.retryDelay=1000;this.ref=0;this.joinRef=null;this.heartbeatAt=0;this.awaitHeartbeat=null;
  this.remote=typeof config.url==='string'&&/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(config.url)&&typeof config.key==='string'&&(config.key.startsWith('sb_publishable_')||/^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(config.key));
  // Refuse legacy privileged JWTs rather than accidentally transmitting them.
  if(this.remote&&config.key.startsWith('eyJ')){try{const role=JSON.parse(atob(config.key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role;if(role!=='anon')this.remote=false;}catch{this.remote=false;}}
  if(this.remote){this.mode='connecting';this.connect();}
  else if(typeof BroadcastChannel!=='undefined'){try{this.local=new BroadcastChannel(config.topic);this.local.onmessage=e=>this.store.receive(e.data,performance.now());this.mode='local';this.connected=true;}catch{}}
 }
 wire(topic,event,payload,joinRef=null,ref=String(++this.ref)){
  if(this.ws?.readyState!==1)return false;
  try{this.ws.send(JSON.stringify({topic,event,payload,ref,join_ref:joinRef}));return true;}catch{return false;}
 }
 connect(){
  if(!this.remote||this.ws||typeof WebSocket==='undefined')return;
  try{
   const url=this.config.url.replace(/^https:/,'wss:').replace(/\/$/,'')+'/realtime/v1/websocket?apikey='+encodeURIComponent(this.config.key)+'&vsn=1.0.0';
   const ws=new WebSocket(url),topic='realtime:'+this.config.topic;this.ws=ws;this.mode='connecting';this.openedAt=performance.now();
   ws.onopen=()=>{if(this.ws!==ws)return;this.joinRef=String(++this.ref);this.wire(topic,'phx_join',{config:{broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:[],private:false}},this.joinRef,this.joinRef);this.heartbeatAt=performance.now()+20000;};
   ws.onmessage=e=>{if(this.ws!==ws||typeof e.data!=='string'||e.data.length>8192)return;let m;try{m=JSON.parse(e.data);}catch{return;}if(m.event==='phx_reply'&&m.ref===this.joinRef){if(m.payload?.status==='ok'){this.connected=true;this.mode='online';this.retryDelay=1000;this.lastSend=-Infinity;}else ws.close();}else if(m.event==='phx_reply'&&m.ref===this.awaitHeartbeat)this.awaitHeartbeat=null;else if(m.topic===topic&&m.event==='broadcast'&&m.payload?.event==='pilot')this.store.receive(m.payload.payload,performance.now());else if(m.event==='phx_error'||m.event==='phx_close')ws.close();};
   ws.onerror=()=>{if(this.ws===ws)ws.close();};
   ws.onclose=()=>{if(this.ws!==ws)return;this.ws=null;this.connected=false;this.mode='connecting';this.awaitHeartbeat=null;this.retryAt=performance.now()+this.retryDelay;this.retryDelay=Math.min(30000,this.retryDelay*2);};
  }catch{this.retryAt=performance.now()+this.retryDelay;this.retryDelay=Math.min(30000,this.retryDelay*2);}
 }
 setName(name){this.name=cleanPilotName(name,'');try{window.localStorage.setItem(PILOT_NAME_KEY,this.name);}catch{}this.lastSend=-Infinity;return this.name;}
 nextRun(){this.run++;this.lastSend=-Infinity;}
 publish(g,now,fx='none',forcedPhase){
  const phase=forcedPhase||(['playing','starting'].includes(g.phase)?'fly':g.phase==='crashed'?'dead':'idle');
  const packet={v:1,seed:g.seed,id:this.id,pilot_id:this.pilotId,seq:++this.seq,run:this.run,phase,fx,x:ghostClamp(g.beltX,0,375),y:ghostClamp(g.ballY,0,1e8),a:g.power,charge:g.charge,bounce:g.bounce===true,skin:g.skin||'classic',score:g.score,name:this.name||'Player'};
  this.lastPacket=packet;this.lastSend=now;
  if(this.local){try{this.local.postMessage(packet);}catch{}}
  if(this.connected&&this.ws?.bufferedAmount<16000)this.wire('realtime:'+this.config.topic,'broadcast',{type:'broadcast',event:'pilot',payload:packet},this.joinRef);
 }
 tick(g,now){
  if(this.remote){
   if(!this.ws&&now>=this.retryAt)this.connect();
   if(this.ws&&!this.connected&&now-this.openedAt>10000)this.ws.close();
   if(this.ws?.readyState===1&&now>=this.heartbeatAt){if(this.awaitHeartbeat)this.ws.close();else{this.awaitHeartbeat=String(++this.ref);this.wire('phoenix','heartbeat',{},null,this.awaitHeartbeat);this.heartbeatAt=now+20000;}}
  }
  if(now-this.lastPrune>500){this.store.prune(now);this.lastPrune=now;}
  if(!this.connected)return;
  const active=g.phase==='playing'||g.phase==='starting';
  if(now-this.lastSend>=(active?100:1500)&&g.phase!=='crashed')this.publish(g,now);
 }
 leave(g,now){if(this.connected)this.publish(g,now,'none','leave');}
}


// Real, cosmetic recordings only. No fabricated pilots or ranking writes.
// Three rotating tracks keep geometry compatible; version the table if generation changes.
const DROPBALL_REPLAY_SEEDS=Object.freeze([17391,48127,92653]);
function dropballReplaySeed(day=Math.floor(Date.now()/86400000)){
 return DROPBALL_REPLAY_SEEDS[((day%3)+3)%3];
}
const REPLAY_MAX_MS=180000,REPLAY_SAMPLE_MS=100,REPLAY_PILOT_KEY='dropball-replay-pilot-v1';
const validReplayPilotId=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
function getReplayPilotId(){
 try{
  const saved=localStorage.getItem(REPLAY_PILOT_KEY);
  if(validReplayPilotId(saved))return saved.toLowerCase();
  const id=globalThis.crypto?.randomUUID?.();
  if(!validReplayPilotId(id))return null;
  localStorage.setItem(REPLAY_PILOT_KEY,id);
  const persisted=localStorage.getItem(REPLAY_PILOT_KEY);
  return validReplayPilotId(persisted)?persisted.toLowerCase():null;
 }catch{return null;}
}
function parseDropballReplay(r,seed){
 if(!r||r.seed!==seed||!validReplayPilotId(r.pilot_id)||typeof r.id!=='string'||!/^[0-9a-f-]{36}$/i.test(r.id)||typeof r.skin!=='string'||! /^[a-zA-Z0-9_-]{1,24}$/.test(r.skin)||!Number.isSafeInteger(r.score)||r.score<0||r.score>10000||!Array.isArray(r.frames)||r.frames.length<2||r.frames.length>1802)return null;
 let last=-1;
 for(let i=0;i<r.frames.length;i++){
  const f=r.frames[i];
  if(!Array.isArray(f)||f.length!==5||!f.every(Number.isFinite)||!Number.isInteger(f[0])||f[0]<=last||f[0]>REPLAY_MAX_MS||f[1]<0||f[1]>375||f[2]<0||f[2]>1e6||f[3]<0||f[3]>8||![0,1,2].includes(f[4])||(f[4]===2&&i!==r.frames.length-1))return null;
  last=f[0];
 }
 if(r.frames[0][0]!==0||r.frames.at(-1)[4]!==2||last<400)return null;
 return {id:r.id,pilot_id:r.pilot_id.toLowerCase(),seed:r.seed,skin:r.skin,pilot_name:cleanPilotName(r.pilot_name),score:r.score,frames:r.frames};
}
class DropballReplayWorld{
 constructor(seed,config=DROPBALL_REALTIME,rng=Math.random){
  this.seed=seed;this.config=config;this.rng=rng;this.pilotId=getReplayPilotId();this.pool=[];this.active=[];this.clock=0;this.ambientClock=0;this.departures=[];this.used=new Set();this.recording=null;this.lastFetch=-Infinity;this.fetching=false;
  // Legacy local recordings lack ownership; never use them as ambient traffic.
  this.prepare();this.refresh();
 }
 isOther(r){return !!this.pilotId&&validReplayPilotId(r?.pilot_id)&&r.pilot_id.toLowerCase()!==this.pilotId;}
 add(rows){
  const map=new Map(this.pool.filter(r=>this.isOther(r)).map(r=>[r.id,r]));
  for(const row of rows){const r=parseDropballReplay(row,this.seed);if(r&&this.isOther(r)){map.delete(r.id);map.set(r.id,r);}}
  this.pool=Array.from(map.values()).slice(-12);
 }
 async refresh(force=false){
  if(!this.pilotId||this.fetching||(!force&&performance.now()-this.lastFetch<30000))return;
  this.fetching=true;this.lastFetch=performance.now();
  try{
   const rows=await dropballRank.request('replays',{seed:this.seed,pilot_id:this.pilotId});
   if(Array.isArray(rows))this.add(rows.reverse());
  }catch{}finally{this.fetching=false;}
 }
 // Choose sparse departures on entering the ready screen, not when the player taps.
 // 55% of attempts have no recorded traffic; most other attempts have just one.
 prepare(){
  this.ambientClock=0;this.active=[];this.used.clear();this.departures=[];
  const roll=this.rng(),count=roll<.55?0:roll<.90?1:2;
  if(count){
   const first=800+this.rng()*5200;
   this.departures.push(first);
   if(count===2)this.departures.push(first+1800+this.rng()*4000);
  }
  this.refresh();
 }
 tickAmbient(dt,g){
  if(!['ready','starting','playing','crashed'].includes(g.phase))return;
  this.ambientClock+=dt*1000;
  const now=this.ambientClock;
  this.active=this.active.filter(a=>now-a.delay<=a.r.frames.at(-1)[0]+550);
  if(g.phase==='crashed')return;
  while(this.departures.length&&this.departures[0]<=now){
   const due=this.departures[0];
   // Never teleport a late replay into the middle of a run. Depart from the start.
   if(g.ballY>g.H*.85||now-due>2500){this.departures.shift();continue;}
   const available=this.pool.filter(r=>this.isOther(r)&&!remotePilotKeys(r).some(k=>this.used.has(k)));
   if(!available.length)break; // allow a slow fetch a small grace period
   const r=available[Math.min(available.length-1,Math.floor(this.rng()*available.length))];
   this.departures.shift();remotePilotKeys(r).forEach(k=>this.used.add(k));
   this.active.push({r,delay:now,index:0,fx:null});
  }
 }
 start(g,pilotName='Player'){
  // The recording clock is local to the player. Ambient runs keep their own clock.
  this.clock=0;
  const id=globalThis.crypto?.randomUUID?.();
  this.recording=id&&this.pilotId?{id,pilot_id:this.pilotId,seed:this.seed,skin:g.skin||'classic',pilot_name:cleanPilotName(pilotName),score:0,frames:[]}:null;
  this.capture(g,0,true);this.refresh();
 }
 advance(dt){this.clock+=dt*1000;}
 capture(g,fx=0,force=false){
  const r=this.recording;if(!r)return;
  const t=Math.round(this.clock),last=r.frames.at(-1);
  if(t>REPLAY_MAX_MS||r.frames.length>=1802){this.recording=null;return;}
  if(!force&&!fx&&last&&t-last[0]<REPLAY_SAMPLE_MS)return;
  const f=[t,Math.round(g.beltX*10)/10,Math.round(g.ballY*10)/10,g.power,fx];
  if(last&&t===last[0]){f[4]=Math.max(f[4],last[4]);r.frames[r.frames.length-1]=f;}
  else r.frames.push(f);
 }
 finish(g){
  this.capture(g,2,true);const r=this.recording;this.recording=null;if(!r)return;
  r.score=g.score;if(!parseDropballReplay(r,this.seed))return;
  return r; // Sent with the verified classic run only.
 }
 visible(g,now){
  const result=[];
  for(const a of this.active){
   if(!this.isOther(a.r))continue;
   const t=this.ambientClock-a.delay,fs=a.r.frames,end=fs.at(-1)[0];if(t<0||t>end+550)continue;
   while(a.index+1<fs.length&&fs[a.index+1][0]<=t){
    a.index++;const f=fs[a.index];
    if(!f[4]&&f[2]>fs[a.index-1][2]&&f[2]>fs[a.index+1]?.[2])a.bounceAt=f[0];
    if(f[4]){a.fx={type:f[4]===2?'death':'hit',x:f[1],y:f[2],time:f[0]};}
   }
   const p=fs[a.index],q=fs[Math.min(a.index+1,fs.length-1)],k=p===q?0:ghostClamp((t-p[0])/(q[0]-p[0]),0,1);
   const pos={x:beltMix(p[1],q[1],k),y:p[2]+(q[2]-p[2])*k,a:p[3],bounceAge:a.bounceAt==null?undefined:t-a.bounceAt};
   if(!projectPeer(a,pos,g.cameraY,g.H))continue;
   const fx=a.fx?{...a.fx,start:now-(t-a.fx.time)}:null;
   result.push({pos,peer:{id:a.r.id,pilot_id:a.r.pilot_id,phase:t>=end?'dead':'fly',skin:a.r.skin,name:a.r.pilot_name,last:now,fx,replay:true,launchAlpha:ghostClamp(t/220,0,1)}});
  }
  return result;
 }
}
