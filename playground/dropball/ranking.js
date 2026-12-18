/* Device-local identity; no email, password or signup. Public anon JWT only. */
const RANK_API='https://bkjjdprhvyronvaceaui.supabase.co/functions/v1/dropball-v1';
const RANK_ANON="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJrampkcHJodnlyb252YWNlYXVpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIxOTk4MzEsImV4cCI6MjEwNzc3NTgzMX0.W1E4VdCNAPcZ2NdsUkuSZbfLHoHhpszjK8er_JklUes";
class DropballRank{
 constructor(){this.token=null;this.pending=Promise.resolve();try{const k='dropball-rank-token-v1';let t=localStorage.getItem(k);if(!/^[a-f0-9]{64}$/.test(t||'')){t=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');localStorage.setItem(k,t);}this.token=t;}catch{}}
 async request(action,data={}){if(!this.token)throw Error('Device identity unavailable');const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);try{const r=await fetch(RANK_API,{method:'POST',headers:{apikey:RANK_ANON,Authorization:'Bearer '+RANK_ANON,'Content-Type':'application/json'},body:JSON.stringify({action,token:this.token,...data}),signal:controller.signal});if(!r.ok)throw Error('Ranking unavailable');return await r.json();}finally{clearTimeout(timer);}}

 begin(day){
   if(!this.token||!crypto.randomUUID)return null;
   const run=crypto.randomUUID();
   const started=this.pending.catch(()=>{}).then(()=>this.request('start',{run,day}));
   this.pending=started;started.catch(()=>{});
   return {run,day,started};
 }
 finish(session,name,skin,score,replay){
   if(!session)return Promise.reject(Error('No session'));
   const {run,day,started}=session;
   this.pending=started.then(r=>{
     if(!r.ok)throw Error('Run not registered');
     return this.request('finish',{run,day,name,skin,score,replay});
   }).then(r=>{if(!r.ok)throw Error('Score not accepted');return r;});
   return this.pending;
 }
 read(period,day){return this.request('rank',{period,day});}
}
const dropballRank=new DropballRank();
