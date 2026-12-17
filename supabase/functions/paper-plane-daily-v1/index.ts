/* Isolated public-device-token API. No service role token leaves the server. */
const allowed=new Set(['https://danielsantalla.com','https://raw.githack.com','https://rawcdn.githack.com','http://localhost:8765','http://127.0.0.1:8765']);
Deno.serve(async req=>{
  const origin=req.headers.get('origin')||'';
  const headers={'Access-Control-Allow-Origin':allowed.has(origin)?origin:'null','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
  const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
  if(!allowed.has(origin))return reply({error:'origin'},403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return reply({error:'method'},405);
  try{
    const length=Number(req.headers.get('content-length')||0);if(length>2048)return reply({error:'size'},413);
    const raw=await req.text();if(raw.length>2048)return reply({error:'size'},413);
    const b=JSON.parse(raw);
    if(!b||typeof b.token!=='string'||!/^[a-f0-9]{64}$/.test(b.token))return reply({error:'identity'},400);
    if(typeof b.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(b.day))return reply({error:'day'},400);
    const t=Date.parse(b.day+'T00:00:00Z'),today=new Date().toISOString().slice(0,10);
    if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==b.day||b.day<'2026-01-01'||b.day>today)return reply({error:'day'},400);
    const player=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(b.token))),v=>v.toString(16).padStart(2,'0')).join('');
    const args:Record<string,unknown>={p_scope:origin==='https://danielsantalla.com'?'live':'preview',p_player:player,p_day:b.day};
    let fn='';
    if(b.action==='rank')fn='rank';
    else if(b.action==='start'||b.action==='finish'){
      if(typeof b.run!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(b.run))return reply({error:'run'},400);
      fn=b.action;args.p_run=b.run;
      if(fn==='finish'){
        if(!Number.isSafeInteger(b.score)||b.score<0||b.score>99999||typeof b.name!=='string')return reply({error:'score'},400);
        args.p_score=b.score;args.p_name=Array.from(b.name.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} _.-]/gu,'').trim()).slice(0,16).join('')||'Pilot';
      }
    }else return reply({error:'action'},400);
    const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),url=Deno.env.get('SUPABASE_URL');if(!key||!url)return reply({error:'config'},503);
    const r=await fetch(url+'/rest/v1/rpc/paper_plane_daily_'+fn+'_v1',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(args)});
    if(!r.ok)return reply({error:'database'},503);
    return reply(await r.json());
  }catch{return reply({error:'request'},400);}
});
