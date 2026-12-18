const origins = new Set(['https://danielsantalla.com','https://raw.githack.com','https://rawcdn.githack.com','http://localhost:8765','http://127.0.0.1:8765']);
const uuid = (s:unknown) => typeof s==='string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(s);
const seeds=[17391,48127,92653];
function validFrames(frames:number[][]){
  if(!Array.isArray(frames)||frames.length<2||frames.length>1802)return false;
  let last=-1;
  for(const f of frames){
    if(!Array.isArray(f)||f.length!==5||!f.every(Number.isFinite))return false;
    const [time,x,y,power,fx]=f;
    if(!Number.isInteger(time)||time<=last||time>180000||x<0||x>375||y<0||y>1e6||
       ![0,1].includes(power)||![0,1,2].includes(fx)||(fx===2&&f!==frames.at(-1)))return false;
    last=time;
  }
  return frames[0][0]===0&&last>=400&&frames.at(-1)?.[4]===2;
}
Deno.serve(async req=>{
  const origin=req.headers.get('origin')||'';
  const headers={'Access-Control-Allow-Origin':origins.has(origin)?origin:'null','Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
  const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
  if(!origins.has(origin))return reply({error:'origin'},403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return reply({error:'method'},405);
  try{
    if(Number(req.headers.get('content-length'))>95000)return reply({},413);
    const raw=await req.text();
    if(raw.length>95000)return reply({},413);
    const b=JSON.parse(raw);
    if(typeof b?.token!=='string'||!/^[a-f0-9]{64}$/.test(b.token))return reply({},400);
    if(b.day!=null){
      const day=b.day;
      if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<'2026-01-01'||
         new Date(day+'T00:00Z').toISOString().slice(0,10)!==day||day>new Date().toISOString().slice(0,10))return reply({},400);
    }
    if(b.action==='replays'){
      if(!uuid(b.pilot_id)||!seeds.includes(b.seed))return reply({},400);
    }else if(b.action==='rank'){
      if(!['day','week','all'].includes(b.period))return reply({},400);
    }else if(['start','finish'].includes(b.action)&&uuid(b.run)){
      if(b.action==='finish'){
        if(!Number.isSafeInteger(b.score)||b.score<0||b.score>99999||typeof b.name!=='string'||
           typeof b.skin!=='string'||!/^[a-zA-Z0-9_-]{1,24}$/.test(b.skin))return reply({},400);
        b.name=Array.from(b.name.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} _.-]/gu,'').trim()).slice(0,16).join('')||'Player';
        const r=b.replay;
        if(!r||b.day||!uuid(r.pilot_id)||!seeds.includes(r.seed)||!validFrames(r.frames)||JSON.stringify(r.frames).length>72000)delete b.replay;
      }
    }else return reply({},400);
    const p=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(b.token))),v=>v.toString(16).padStart(2,'0')).join('');
    delete b.token;
    const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),url=Deno.env.get('SUPABASE_URL');
    if(!key||!url)return reply({},503);
    const s=origin==='https://danielsantalla.com'?'live':'preview';
    const response=await fetch(url+'/rest/v1/rpc/dropball_v1',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({s,p,b})});
    if(!response.ok)return reply({error:'database'},503);
    return reply(await response.json());
  }catch{return reply({error:'request'},400);}
});
