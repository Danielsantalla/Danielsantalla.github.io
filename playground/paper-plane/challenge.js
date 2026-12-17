/* Fair, versioned courses. UTC rollover is shared across all players. No account required. */
'use strict';
const PaperPlaneChallenge=(()=>{
  const DAY=86400000, VERSION='v1', STORAGE='paper-plane-daily-v1';
  const today=(now=Date.now())=>new Date(now).toISOString().slice(0,10);
  function validDay(value,now=Date.now()){
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
    const t=Date.parse(value+'T00:00:00Z');
    return Number.isFinite(t)&&today(t)===value&&t<=Date.parse(today(now)+'T00:00:00Z')&&t>=Date.parse('2026-01-01T00:00:00Z');
  }
  function seed(day){
    // Reserved high range, disjoint from the classic replay seed pool.
    let h=2166136261;for(const c of VERSION+':'+day)h=Math.imul(h^c.charCodeAt(0),16777619);
    return (h|0x40000000)>>>0;
  }
  function parse(search,now=Date.now()){
    const p=new URLSearchParams(search),day=p.get('day'),kind=p.get('mode'),v=p.get('course');
    if(!['daily','challenge'].includes(kind))return {kind:'classic',day:null,target:null,seed:null};
    if(v!==VERSION||!validDay(day,now))return {kind:'classic',day:null,target:null,seed:null,invalid:true};
    const raw=p.get('target'),target=kind==='challenge'&&/^(0|[1-9]\d{0,4})$/.test(raw||'')?Number(raw):null;
    if(kind==='challenge'&&target===null)return {kind:'classic',day:null,target:null,seed:null,invalid:true};
    return {kind,day,target,seed:seed(day)};
  }
  function dailyQuery(day=today()){return '?'+new URLSearchParams({mode:'daily',course:VERSION,day});}
  function shareURL(day,score){
    if(!validDay(day)||!Number.isSafeInteger(score)||score<0||score>99999)throw Error('Invalid challenge');
    return 'https://danielsantalla.com/playground/paper-plane/?'+new URLSearchParams({mode:'challenge',course:VERSION,day,target:String(score),utm_source:'paper_plane_share',utm_medium:'referral',utm_campaign:'beat_my_score'});
  }
  function read(storage){
    try{storage=storage??globalThis.localStorage;const raw=JSON.parse(storage.getItem(STORAGE)||'{}'),scores={};
      if(raw&&typeof raw==='object')for(const [day,n] of Object.entries(raw))if(validDay(day)&&Number.isSafeInteger(n)&&n>=0&&n<=99999)scores[day]=n;
      return scores;
    }catch{return {};}
  }
  function record(day,score,storage){
    if(!validDay(day)||!Number.isSafeInteger(score)||score<0||score>99999)return {saved:false,best:score};
    const scores=read(storage),previous=scores[day];
    scores[day]=Math.max(previous??0,score);
    const keys=Object.keys(scores).sort().slice(-400),trimmed=Object.fromEntries(keys.map(k=>[k,scores[k]]));
    try{storage=storage??globalThis.localStorage;storage.setItem(STORAGE,JSON.stringify(trimmed));return {saved:true,best:scores[day],newBest:previous===undefined||score>previous};}catch{return {saved:false,best:scores[day],newBest:previous===undefined||score>previous};}
  }
  function streak(scores,now=Date.now()){
    let day=Date.parse(today(now)+'T00:00:00Z'),n=0;
    if(!Object.hasOwn(scores,today(day)))day-=DAY;
    while(Object.hasOwn(scores,today(day))){n++;day-=DAY;}
    return n;
  }
  function countdown(now=Date.now()){
    const left=Math.max(0,Math.ceil((Math.floor(now/DAY)*DAY+DAY-now)/1000));return [Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(n=>String(n).padStart(2,'0')).join(':');
  }
  return Object.freeze({today,validDay,seed,parse,dailyQuery,shareURL,read,record,streak,countdown,version:VERSION});
})();
if(typeof module!=='undefined')module.exports=PaperPlaneChallenge;
