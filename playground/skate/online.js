// Public client configuration shared with the Playground games. Tokens stay on this device.
'use strict';
const SkateOnline=(()=>{
 const host='https://bkjjdprhvyronvaceaui.supabase.co';
 const api='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJrampkcHJodnlyb252YWNlYXVpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIxOTk4MzEsImV4cCI6MjEwNzc3NTgzMX0.W1E4VdCNAPcZ2NdsUkuSZbfLHoHhpszjK8er_JklUes',publishable='sb_publishable_u16AAQOvOcdT23Oc-YFAIQ_LA-1aaWI';
 const live=location.origin==='https://danielsantalla.com';
 const enabled=live||['https://raw.githack.com','https://rawcdn.githack.com','http://127.0.0.1:8391','http://127.0.0.1:8765','http://localhost:8765'].includes(location.origin);
 const clean=value=>typeof value==='string'?Array.from(value.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} _.-]/gu,'').replace(/\s+/g,' ').trim()).slice(0,16).join('').trim():'';
 let token=null,name='',id=null;
 try{
  name=clean(localStorage.getItem('skate-name-v1'));
  const stored=localStorage.getItem('skate-token-v1');
  const key=/^[a-f0-9]{64}$/.test(stored||'')?stored:Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
  localStorage.setItem('skate-token-v1',key);
  id=localStorage.getItem('skate-public-id-v1');
  if(!/^[a-f0-9-]{36}$/.test(id||'')){id=crypto.randomUUID();localStorage.setItem('skate-public-id-v1',id)}
  token=key;
 }catch{}
 function setName(input){
  const n=clean(input);if(!n)return false;
  name=n;
  try{localStorage.setItem('skate-name-v1',n)}catch{}
  return true;
 }
 async function request(action,payload){
  if(!enabled||!token||navigator.onLine===false)throw Error('Offline');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7500);
  try{
   const res=await fetch(host+'/functions/v1/skate-v1',{method:'POST',credentials:'omit',headers:{apikey:api,Authorization:'Bearer '+api,'Content-Type':'application/json'},body:JSON.stringify({action,token,...payload}),signal:controller.signal});
   if(!res.ok)throw Error('Leaderboard offline');
   const data=await res.json();
   if(action==='rank'?!Array.isArray(data.top):!data.ok)throw Error('Unavailable');
   return data;
  }finally{clearTimeout(timer)}
 }
 // A new start must not replace an unfinished submission when the player retries quickly.
 let pending=Promise.resolve();
 function begin(day){
  if(!enabled||!token)return null;
  const run=crypto.randomUUID();
  const started=pending.catch(()=>{}).then(()=>request('start',{day,run}));
  pending=started;started.catch(()=>{});
  return {day,run,started};
 }
 function finish(session,score,skin,height){
  if(!session||!name)return Promise.reject(Error('Local score'));
  const {day,run,started}=session,player=name;
  pending=started.then(()=>request('finish',{day,run,score,skin,name:player,scoring:'variety-v2',...(day==null&&Number.isSafeInteger(height)&&height>=0?{height}:{})}));
  return pending;
 }
 function rank(period,day){return request('rank',{period,day})}
 async function heights(near){
  const data=await request('heights',{near});
  const valid=h=>Number.isSafeInteger(h)&&h>=0&&h<=100000000;
  const marks=Array.isArray(data.marks)?data.marks.slice(0,24).filter(m=>m&&valid(m.height)&&m.height>0&&clean(m.name))
   .map(m=>({name:clean(m.name),height:m.height})):[];
  return {me:valid(data.me)?data.me:0,marks};
 }

 // Live positions are cosmetic only. No leaderboard IDs, raw input or saved replays.
 function room(day){
  const topic='realtime:skate-v1-'+(live?'live':'preview')+'-'+(day||'classic');
  const peers=new Map(),status=document.getElementById('ghost-status');
  let ws,joined=false,ref=0,join,heartbeat,beat=0,opened=0,retry=0,backoff=1000,sent=0,updated=-Infinity;
  function send(channel,event,payload,key=String(++ref)){
   if(ws?.readyState!==1||ws.bufferedAmount>16384)return;
   try{ws.send(JSON.stringify({topic:channel,event,payload,ref:key,join_ref:channel===topic?join:null}))}catch{}
  }
  function receive(data){
   if(!data||typeof data.id!=='string'||!/^[a-f0-9-]{36}$/.test(data.id)||data.id===id)return;
   if(data.leave){peers.delete(data.id);return}
   if(peers.size>=32&&!peers.has(data.id))return;
   const now=performance.now(),old=peers.get(data.id),v=data.v;
   if(v!=null&&(!Array.isArray(v)||v.length!==26||!v.every((n,i)=>Number.isFinite(n)&&(i===1?n>=-1000000000&&n<=200:Math.abs(n)<5000))||v[0]<0||v[0]>319||v[1]>200))return;
   const hat=SkateGear.hats.some(h=>h.id===data.hat)?data.hat:'none';
   peers.set(data.id,{now,v,prev:old?.v&&now-old.now<400?old.v:v,name:clean(data.name)||'Player',hat});
  }
  function connect(now){
   opened=now;
   try{
    const socket=new WebSocket(host.replace('https:','wss:')+'/realtime/v1/websocket?apikey='+encodeURIComponent(publishable)+'&vsn=1.0.0');
    ws=socket;
    socket.onopen=()=>{
     if(ws!==socket)return;
     join=String(++ref);beat=performance.now()+20000;
     send(topic,'phx_join',{config:{broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:[],private:false}},join);
    };
    socket.onmessage=e=>{
     if(ws!==socket||typeof e.data!=='string'||e.data.length>4096)return;
     let m;try{m=JSON.parse(e.data)}catch{return}
     if(!m)return;
     if(m.event==='phx_reply'&&m.ref===join){
      if(m.payload?.status!=='ok'){socket.close();return}
      joined=true;sent=-Infinity;backoff=1000;updated=-Infinity;
     }else if(m.event==='phx_reply'&&m.ref===heartbeat)heartbeat=null;
     else if(m.topic===topic&&m.event==='broadcast'&&m.payload?.event==='skater')receive(m.payload.payload);
     else if(m.event==='phx_error'||m.event==='phx_close')socket.close();
    };
    socket.onerror=()=>socket.close();
    socket.onclose=()=>{
     if(ws!==socket)return;
     ws=null;joined=false;peers.clear();heartbeat=null;retry=performance.now()+backoff;backoff=Math.min(30000,backoff*2);
    };
   }catch{retry=now+30000}
  }
  function broadcast(data){send(topic,'broadcast',{type:'broadcast',event:'skater',payload:{id,...data}})}
  function tick(now,pose){
   if(enabled&&token&&navigator.onLine&&!ws&&now>=retry)connect(now);
   if(ws&&!joined&&now-opened>10000)ws.close();
   if(joined&&now>=beat){
    if(heartbeat)ws.close();
    else{heartbeat=String(++ref);send('phoenix','heartbeat',{},heartbeat);beat=now+20000}
   }
   if(now-updated>450){
    for(const [key,p] of peers)if(now-p.now>5500)peers.delete(key);
    status.textContent=joined?(1+peers.size)+' ONLINE':(enabled&&token&&navigator.onLine&&ws?'CONNECTING':'OFFLINE');
    status.classList.toggle('is-online',joined);updated=now;
   }
   if(!joined||now-sent<(pose?100:1600))return;
   sent=now;
   const v=pose?[pose.x,pose.y,pose.a,pose.spin,pose.yaw,pose.twist,pose.flip,pose.tuck,pose.drop||0,pose.deckAngle||0,...pose.joints].map(n=>Math.round(n*1000)/1000):null;
   broadcast({name,hat:pose?.hat,v});
  }
  function draw(ctx,paint,top,night){
   if(!peers.size)return;
   const now=performance.now(),seen=new Set(name?[name.toLowerCase()]:[]);
   for(const p of peers.values()){
    const age=now-p.now,key=p.name.toLowerCase();
    if(!p.v||age>450||seen.has(key))continue;
    const t=Math.min(1,age/100);
    const [x,y,a,spin,yaw,twist,flip,tuck,drop,deckAngle,...joints]=p.v.map((v,i)=>p.prev[i]+(v-p.prev[i])*t);
    if(top+y<0||top+y>610)continue;
    seen.add(key);
    ctx.save();ctx.globalAlpha=.33*Math.min(1,(450-age)/180);
    paint.skater({x,y,a,spin,yaw,twist,flip,tuck,drop,deckAngle,joints,hat:p.hat,night});
    ctx.fillStyle=night?'white':'#111';ctx.textAlign='center';ctx.font='bold 9px Arial';ctx.fillText(p.name,x,y-57,80);ctx.restore();
    break;
   }
  }
  function disconnect(){
   if(joined)broadcast({leave:true});
   ws?.close();ws=null;heartbeat=null;peers.clear();joined=false;retry=0;
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)disconnect()});
  window.addEventListener('pagehide',disconnect);
  return {tick,draw};
 }
 return {begin,finish,rank,heights,room,setName,get name(){return name},get available(){return !!token&&enabled}};
})();
