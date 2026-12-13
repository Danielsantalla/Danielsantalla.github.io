/* Paper Plane ambient multiplayer. No account, no shared collisions, no persistent remote data.
 * Configure only a project URL and a public publishable/anon key. Never a secret/service-role key.
 * Public Realtime Broadcast is a cosmetic, untrusted transport, not an authoritative leaderboard.
 * Until configured, BroadcastChannel provides a same-origin, same-browser test only.
 */
const PAPER_PLANE_REALTIME = Object.freeze({"url":"https://bkjjdprhvyronvaceaui.supabase.co","key":"sb_publishable_u16AAQOvOcdT23Oc-YFAIQ_LA-1aaWI","topic":"paper-plane-dev-ghosts-v1"});
const GHOST_TTL=6000,GHOST_DELAY=140,GHOST_LIMIT=32,GHOST_DRAW_LIMIT=12;
const ghostClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const PILOT_NAME_KEY='paper-plane-pilot-name-v1';
function cleanPilotName(value,fallback='Pilot'){
 const safe=typeof value==='string'?Array.from(value.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} _.-]/gu,'').replace(/\s+/g,' ').trim()).slice(0,16).join('').trim():'';
 return safe||fallback;
}
function loadPilotName(){try{return cleanPilotName(window.localStorage.getItem(PILOT_NAME_KEY),'');}catch{return '';}}
function ghostPacket(p){
 if(!p||p.v!==1||typeof p.id!=='string'||!/^[a-zA-Z0-9-]{8,64}$/.test(p.id)||!Number.isSafeInteger(p.seq)||p.seq<0||!Number.isSafeInteger(p.run)||p.run<0)return null;
 if(!['idle','fly','dead','leave'].includes(p.phase)||!['none','hit','death'].includes(p.fx))return null;
 if(![p.x,p.y,p.a,p.score].every(Number.isFinite)||p.x<0||p.x>375||p.y<0||p.y>1e8||p.a<0||p.a>8||!Number.isSafeInteger(p.score)||p.score<0||p.score>1e7||typeof p.skin!=='string'||p.skin.length>24)return null;
 return {v:1,id:p.id,seq:p.seq,run:p.run,phase:p.phase,fx:p.fx,x:p.x,y:p.y,a:p.a,skin:p.skin,score:p.score,name:cleanPilotName(p.name)};
}
class GhostPeers{
 constructor(id){this.id=id;this.peers=new Map();}
 receive(raw,now){
  const p=ghostPacket(raw);if(!p||p.id===this.id)return false;
  let peer=this.peers.get(p.id);if(peer&&p.seq<=peer.seq)return false;
  if(p.phase==='leave'){this.peers.delete(p.id);return true;}
  if(!peer&&this.peers.size>=GHOST_LIMIT)return false;
  const reset=!peer||peer.run!==p.run||peer.phase==='idle'||now-peer.last>900;
  if(reset){peer={id:p.id,run:p.run,samples:[],last:now,seq:-1,phase:p.phase,fx:null};this.peers.set(p.id,peer);}
  peer.seq=p.seq;peer.last=now;peer.phase=p.phase;peer.skin=p.skin;peer.score=p.score;peer.name=p.name;
  peer.samples.push({x:p.x,y:p.y,a:p.a,t:now});if(peer.samples.length>8)peer.samples.shift();
  if(p.fx!=='none')peer.fx={type:p.fx,x:p.x,y:p.y,start:now,seq:p.seq};
  return true;
 }
 prune(now){for(const [id,p] of this.peers)if(now-p.last>GHOST_TTL)this.peers.delete(id);}
 sample(peer,now){
  const q=peer.samples;if(!q.length)return null;
  const t=now-GHOST_DELAY;let a=q[0],b=q[0];for(let i=1;i<q.length;i++){b=q[i];if(b.t>=t)break;a=b;}
  if(t>=q[q.length-1].t)a=b=q[q.length-1];
  const f=a===b?0:ghostClamp((t-a.t)/Math.max(1,b.t-a.t),0,1);
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,a:a.a+(b.a-a.a)*f};
 }
 visible(cameraY,height,now){
  this.prune(now);const list=[];
  for(const p of this.peers.values()){
   if(p.phase==='idle')continue;
   const pos=this.sample(p,now);if(!pos)continue;
   if(p.phase==='dead'&&(!p.fx||now-p.fx.start>700))continue;
   if(pos.y<cameraY-70||pos.y>cameraY+height+70)continue;
   list.push({peer:p,pos});
  }
  return list.sort((a,b)=>Math.abs(a.pos.y-cameraY-height*.3)-Math.abs(b.pos.y-cameraY-height*.3)).slice(0,GHOST_DRAW_LIMIT);
 }
}
class PaperPlaneGhostWorld{
 constructor(config=PAPER_PLANE_REALTIME){
  this.config=config;this.id=globalThis.crypto?.randomUUID?.()||('pilot-'+Date.now()+'-'+Math.random().toString(36).slice(2));this.store=new GhostPeers(this.id);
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
  const packet={v:1,id:this.id,seq:++this.seq,run:this.run,phase,fx,x:ghostClamp(g.planeX,0,375),y:ghostClamp(g.planeY,0,1e8),a:g.angleIndex,skin:g.skin||'classic',score:g.score,name:this.name||'Pilot'};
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
