/* Device-local identity; no email, password or signup. Public anon JWT only. */
const RANK_API='https://bkjjdprhvyronvaceaui.supabase.co/functions/v1/paper-plane-dev-leaderboard';
const RANK_ANON="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJrampkcHJodnlyb252YWNlYXVpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIxOTk4MzEsImV4cCI6MjEwNzc3NTgzMX0.W1E4VdCNAPcZ2NdsUkuSZbfLHoHhpszjK8er_JklUes";
class PaperPlaneRank{
 constructor(){this.token=null;this.pending=Promise.resolve();try{const k='paper-plane-rank-token-v1';let t=localStorage.getItem(k);if(!/^[a-f0-9]{64}$/.test(t||'')){t=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');localStorage.setItem(k,t);}this.token=t;}catch{}}
 async request(action,data={}){if(!this.token)throw Error('Device identity unavailable');const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);try{const r=await fetch(RANK_API,{method:'POST',headers:{apikey:RANK_ANON,Authorization:'Bearer '+RANK_ANON,'Content-Type':'application/json'},body:JSON.stringify({action,token:this.token,...data}),signal:controller.signal});if(!r.ok)throw Error('Ranking unavailable');return await r.json();}finally{clearTimeout(timer);}}
 begin(){let run;try{run=crypto.randomUUID();}catch{return null;}const started=this.pending.catch(()=>{}).then(()=>this.request('start',{run}));this.pending=started;started.catch(()=>{});return {run,started};}
 finish(session,name,skin,score){if(!session)return Promise.reject(Error('No session'));const p=session.started.then(r=>{if(!r.ok)throw Error('Run not registered');return this.request('finish',{run:session.run,name,skin,score});}).then(r=>{if(!r.ok)throw Error('Score not accepted');return r;});this.pending=p;p.catch(()=>{});return p;}
 read(period){return this.request('rank',{period,limit:100});}
}

/* Separate fair-course leaderboard. Never submits to the classic endpoint. */
class PaperPlaneDailyRank extends PaperPlaneRank {
  async request(action,data={}){
    if(!this.token)throw Error('Device identity unavailable');
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);
    try{
      const r=await fetch(RANK_API.replace(/paper-plane-dev-leaderboard$/,'paper-plane-daily-v1'),{
        method:'POST',headers:{apikey:RANK_ANON,Authorization:'Bearer '+RANK_ANON,'Content-Type':'application/json'},
        body:JSON.stringify({action,token:this.token,...data}),signal:controller.signal});
      if(!r.ok)throw Error('Daily ranking unavailable');return await r.json();
    }finally{clearTimeout(timer);}
  }
  begin(day){
    let run;try{run=crypto.randomUUID();}catch{return null;}
    const started=this.pending.catch(()=>{}).then(()=>this.request('start',{day,run}));
    this.pending=started;started.catch(()=>{});return {day,run,started};
  }
  finish(session,name,score){
    if(!session)return Promise.reject(Error('No session'));
    const p=session.started.then(r=>{if(!r.ok)throw Error('Run not registered');return this.request('finish',{day:session.day,run:session.run,name,score});});
    this.pending=p;p.catch(()=>{});return p;
  }
  read(day){return this.request('rank',{day});}
}
