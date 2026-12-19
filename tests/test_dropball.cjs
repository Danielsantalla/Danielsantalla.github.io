const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict"),{createCanvas,Path2D}=require('@napi-rs/canvas');
const src=f=>fs.readFileSync('playground/dropball/'+f,'utf8');
function device(search='',saved=[],theme='light'){
 const nodes={},requests=[],events={},store=new Map(saved);
 class Node{
   constructor(id){
    this.id=id;this.dataset={};this.style={setProperty(){}};this.classList={add(){},toggle(){},remove(){}};this.children=[];this.clientWidth=319;this.clientHeight=567;
    this.hidden=['ranking','collection','pause','pilot-form','over'].includes(id)
   }
   set innerHTML(s){this.html=s}
   get innerHTML(){return this.html}
   addEventListener(k,f){events[this.id+k]=f}
   setAttribute(k,v){this[k]=v}
   append(...items){this.children.push(...items)}
   querySelector(k){return get(k)}
   querySelectorAll(){return []}
   getBoundingClientRect(){return {width:319,left:0,top:0,height:567,right:319}}
   replaceChildren(...items){this.children=items}
   blur(){}
   setCustomValidity(value){this.error=value}
   reportValidity(){}
   remove(){}
 }
 const get=id=>nodes[id]??=new Node(id);
 const canvas=()=>{let c=createCanvas(319,567);c.style={};c.toBlob=()=>{};c.classList={add(){}};c.getBoundingClientRect=()=>get('stage').getBoundingClientRect();c.addEventListener=(k,f)=>events['canvas'+k]=f;return c};
 nodes.canvas=canvas();nodes['purchase-impact']=canvas();get('over').scrollTop=0;get('charge').children=Array.from({length:5},()=>new Node());
 const env={console,Date,URL,URLSearchParams,Path2D,crypto,performance,AbortController,devicePixelRatio:1,matchMedia:()=>({matches:true}),document:{
 documentElement:{dataset:{theme}},getElementById:get,querySelector:get,querySelectorAll:()=>[],createElement:tag=>tag==='canvas'?canvas():new Node(),hidden:false,addEventListener(k,f){events['doc'+k]=f}},
 requestAnimationFrame(){},setTimeout(){},clearTimeout(){},setInterval(){},navigator:{clipboard:{writeText:async s=>{env.shareText=s}}},
 location:{hostname:'raw.githack.com',href:'https://raw.githack.com/test/index.html'+search,search},
 localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},fetch:async(url,opt)=>{assert(url.endsWith('/dropball-v1'));const body=JSON.parse(opt.body);requests.push(body);return {ok:true,json:async()=>body.action==='replays'?[]:body.action==='rank'?{top:[{name:'Test',score:10,rank:1,you:true}],me:{rank:1,you:true}}:{ok:true}}},addEventListener(){},HTMLButtonElement:Node};
 env.window=env;vm.createContext(env);
 const run=code=>vm.runInContext(code,env);
 for(const f of ['ranking','challenge','ghosts','skins','approved-skins','game']){
 let s=src(f+'.js');if(f==='game')s=s.replace(/\}\)\(\);\s*$/, 'window.test=(code)=>eval(code);})();');
 run(s);
 }
 return {test:env.test,get,store,requests,events,env};
}
(async()=>{
 // Keep the drag cue and leaderboard artwork intact when labels change.
 const html=src('index.html');
 assert.match(html,/id="drag-demo"[^>]*>\s*<span>←<\/span>\s*<span class="drag-finger">\s*<\/span>\s*<span>→<\/span>/);
 const heading=html.split('id="rank-heading">')[1].split('</strong>')[0];
 assert.equal(heading.match(/class="rank-trophy"/g).length,2);
 assert(heading.includes('id="rank-title"'));
 for(const [query,title] of [['','LEADERBOARD'],['?mode=daily&course=v1&day='+new Date().toISOString().slice(0,10),'DAILY CHALLENGE']]){
   const ui=device(query);
   await ui.test('renderRank()');
   assert.equal(ui.get('rank-title').textContent,title);
   assert.equal(ui.get('rank-heading').textContent,undefined);
   const row=ui.get('rank-rows').children[0];
   assert.equal(row.className,'rank-row is-you');
   assert.equal(row.children[0].textContent,'01');
   assert.equal(row.children[3].textContent,'010');
   await ui.test('dropballRank.read=async()=>{throw Error("offline")};renderRank()');
   assert.equal(ui.get('rank-title').textContent,'OFFLINE · MY SCORES');
   assert.equal(ui.get('rank-heading').textContent,undefined);
 }
 // Never post under an automatic nickname. A pending result survives refresh.
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 const submitName=(ui,name)=>{
   const field=ui.get('rank-name-input');
   field.value=name;field.oninput({target:field});
   ui.get('rank-name-form').onsubmit({preventDefault(){}});
 };
 const fresh=device(),{test,get,events,store,requests}=fresh;
 test('draw()');test('openCollection()');assert.equal(get('collection-grid').children.length,101);
 assert.equal(test('new Set(SKINS.map(s=>s.id)).size'),101);
 test('SKINS.forEach(s=>preview(s.id))');
 // Reverse controls may start after 40 cleared rows only. Keep existing
 // seeded archetypes, collision shapes and rest floors independent of this gate.
 for(const [query,seeds] of [
   ['', [17391,48127,92653]],
   ['?mode=daily&course=v1&day=2026-12-12',[20701,45813,98129,124920]]
 ]){
   const {test:gen}=device(query);
   for(const initial of seeds){
     const dirs=JSON.parse(gen(`(()=>{seed=${initial};nextCoinId=1;let rows=[];
       while(rows.length<150)rows.push(...generateGroup(FIRST_ROW+rows.length*spacing,rows.length));
       return JSON.stringify(rows.map(r=>r.dir));})()`));
     assert(dirs.slice(0,40).every(dir=>dir===1));
     assert(dirs.slice(40).includes(-1));
     assert(dirs.slice(40).includes(1));
   }
 }
 // Exactly the 100 approved designs, plus Classic, with stable IDs.
 const votes='yyyyyyy--yy-yyyy---yy-y-y-yyyyyyy-y---yyyyyyy-yyyyyyy--y-y-yyyy-yy----y--y---yy-yy---------yy-y-----yyyyy-yyy-y---------------yy---yyyyyy-yyyy-y-yy-yy---yyy----y-y-y---------yy-yyyyy-yy------y----y--y';
 const chosen=Array.from(votes,(v,i)=>v==='y'?'dbp-'+String(i+1).padStart(3,'0'):null).filter(Boolean);
 assert.equal(chosen.length,100);
 assert.deepEqual(JSON.parse(test('JSON.stringify(SKINS.slice(1).map(s=>s.proposalId))')),chosen);
 assert.equal(test('skinById("basketball").proposalId'),'dbp-003');
 const old=device('',[['dropline_progression_v1',JSON.stringify({wallet:321,ownedSkins:['classic','cat','basketball','orbit0'],equippedSkin:'cat',pendingSkinOffers:['flower','dbp-002','panda']})]]);
 assert.equal(old.test('prog.wallet'),321);
 assert.equal(old.test('prog.equippedSkin'),'cat');
 assert.equal(old.test('prog.ownedSkins.length'),4);
 assert.equal(old.test('collectionSkins().length'),103);
 assert.equal(old.test('prog.pendingSkinOffers.includes("flower")'),false);
 assert.equal(old.test('prog.pendingSkinOffers.includes("dbp-002")'),true);
 old.test('collectionSkins().forEach(s=>preview(s.id));openCollection()');
 assert.equal(old.get('collection-grid').children.length,103);
 assert.equal(old.get('collection-count').textContent,'04 / 103');
 assert(old.test('Array.from({length:100},()=>{generateOffers();return prog.pendingSkinOffers.every(id=>activeSkinIds.has(id)&&!prog.ownedSkins.includes(id))}).every(Boolean)'));

 get('close-collection').onclick();get('start').onclick();
 events.canvaspointerdown({pointerId:1,clientX:180,preventDefault(){}});
 events.canvaspointermove({pointerId:1,clientX:125,preventDefault(){}});
 assert(test('G.beltOffset')<0);
 test('pauseGame();resumeGame()');
 test("for(let i=0;i<5000&&phase!=='gameover';i++){update();if(i%6===0){networkFrame(i*16,96);draw()}}");
 assert.equal(test('phase'),'gameover');
 await flush();
 assert(!get('ranking').hidden&&!get('rank-name-form').hidden&&get('rank-close').hidden);
 assert(!requests.some(a=>a.action==='finish'));
 test('closeRanking();returnHome()');
 assert(!get('ranking').hidden&&test("phase==='gameover'"));
 submitName(fresh,'    !!!');
 assert(get('rank-name-input').error&&!get('rank-name-form').hidden);
 const restored=device('',store);
 assert(!restored.get('rank-name-form').hidden&&!restored.get('ranking').hidden);
 restored.test('dropballRank.finish=()=>Promise.reject(Error("offline"))');
 submitName(restored,'Test');await flush();
 assert(!restored.get('rank-continue').disabled);
 restored.get('rank-continue').onclick();
 assert(restored.get('ranking').hidden&&restored.test("phase==='start'"));
 submitName(fresh,'  Dani  ');submitName(fresh,'Other');await flush();
 assert.equal(requests.filter(r=>r.action==='finish').length,1);
 assert.equal(requests.find(r=>r.action==='finish').name,'Dani');
 assert.equal(store.get('dropball-pilot-name-v1'),'Dani');
 assert(!store.has('dropball-pending-name-v1'));
 assert(!get('rank-continue').disabled&&get('rank-name-form').hidden);
 get('rank-continue').onclick();
 assert(get('ranking').hidden);
 const again=device('',store);
 assert(again.get('ranking').hidden&&again.test("playerName==='Dani'"));
 again.test("start();G.score=best+1;hurt('ceiling');finish()");await flush();
 assert(!again.get('ranking').hidden&&again.get('rank-name-form').hidden);
 assert.equal(again.requests.filter(r=>r.action==='finish').length,1);
 assert.equal(get("result-rank").textContent,'GLOBAL RANK #1');
 // Price progression: keep the entry tier affordable and verify every
 // purchase charges the new amount without changing existing upgrade levels.
 const economy=device('',[['dropline_progression_v1',JSON.stringify({wallet:10000,magnetLevel:0,extraLifeLevel:0})]]);
 economy.test('renderShop()');
 for(const [index,key,prices] of [[0,'magnetLevel',[25,300,600,1000,1500]],[1,'extraLifeLevel',[50,300,600,1000,1500]]]){
   const button=economy.get('upgrades').children[index].children.at(-1);
   for(const [level,price] of prices.entries()){
     assert.equal(Number(button.dataset.cost),price);
     const before=economy.test('prog.wallet');
     button.onclick();
     assert.equal(economy.test('prog.'+key),level+1);
     assert.equal(economy.test('prog.wallet'),before-price);
   }
   assert.equal(button.dataset.cost,'');
   assert(button.disabled);
 }
 assert.equal(device('',economy.store).test('prog.extraLifeLevel'),5);
 assert.equal(device('',economy.store).test('prog.magnetLevel'),5);
 // Magnet keeps the unupgraded pickup radius. Its five levels now total
 // exactly the old level-one bonus, including the outer attraction range.
 const mag=device().test;
 for(let level=0;level<=5;level++)assert(Math.abs(mag('magnetRadius('+level+')')-30*(1+level*.04))<1e-8);
 assert.equal(mag('magnetRadius(5)'),36);
 assert(mag("upgrades[0].desc.includes('+4%')&&upgrades[0].desc.includes('+20%')"));
 for(const level of [0,1,5]){
   const pulled=mag(`(()=>{prog.magnetLevel=${level};reset();G.ballY=100;const coin={patternX:CX+70,ox:0,oy:0,yOffset:0,collected:false};
    G.rows=[{y:100,phase:0,dir:1,drift:1,coins:[coin]}];checkCoins(100,100);return coin.ox<0})()`);
   assert.equal(pulled,level===5);
 }
 // All five bursts retain their 22 particles and original physics. Motion
 // sampled at a specific age is independent of the number of rendered frames.
 const confettiTest=device().test;
 assert(confettiTest(`(()=>{const b=makeRankBurst(319,567,()=>.5);
   if(b.pieces.length!==110||b.rings.length!==5)return false;
   const p=b.pieces[0],first=rankParticlePose(p,0),last=rankParticlePose(p,p.life);
   if(first.x!==0||first.y!==0||first.opacity!==0||last.opacity!==0)return false;
   const dt=.001,t=.8;let vx=p.vx,vy=p.vy,x=0,y=0;
   for(let i=1;i<=800;i++){vx+=(Math.sin(i*dt*9+p.phase)*55-vx*1.65)*dt;vy+=(125-vy*.85)*dt;x+=vx*dt;y+=vy*dt;}
   const q=rankParticlePose(p,t);return Math.abs(q.x-x)<.2&&Math.abs(q.y-y)<.2
 })()`));

 test('prog.wallet=5000;renderShop()');const buyMagnet=get('upgrades').children[0].children.at(-1);
 get('ranking').hidden=true;
 test("reducedMotion.matches=false");
 buyMagnet.onclick();
 assert.equal(test("prog.magnetLevel"),1);assert.equal(test('prog.wallet'),4975);
 get('shop').children[0].children.at(-1).onclick();assert.equal(test('prog.ownedSkins.length'),2);
 assert.equal(test('purchaseBursts.length'),2);
 test('tickPurchaseImpacts(purchaseBursts[1].start+90)');
 assert(test('purchaseCtx.getImageData(0,0,319,567).data.some(v=>v!==0)'));
 buyMagnet.onclick();assert.equal(test('prog.magnetLevel'),2);
 assert.equal(test('purchaseBursts.length'),3);
 const cost=test('prog.wallet');
 get('shop').children[0].children.at(-1).onclick();
 assert.equal(test('prog.wallet'),cost);
 test('tickPurchaseImpacts(purchaseBursts[2].start+510)');
 assert(get('purchase-impact').hidden);
 assert.equal(test('purchaseBursts.length'),0);
 test('prog.wallet=0;save()');
 for(let i=0;i<4;i++){
 test("lastResult={phase:'over',coins:5,runCoins:5,score:10};updateReward()");
 assert.equal(get("share-bonus").hidden,i===3);
 await test('share()');await test('share()');
 }
 assert.equal(test('prog.wallet'),15);
 assert.equal(test('loadShareQuota(Date.now()+86400001).count'),0);
 // Reproduce the reported silent first run: Apple-style mobile gesture rules
 // where pointerup/touchend alone cannot unlock playback, and resume reports
 // running before any audio rendering clock has advanced.
 const audio=device('',[['dropball_sound_v1','false']]);
 const calls=[];let permit=false,resolveResume,hold=false,mediaReject=false;
 const param=()=>({setValueAtTime(){},exponentialRampToValueAtTime(){}});
 audio.env.AudioContext=class{
   constructor(){this.state='suspended';this.sampleRate=8000;this.currentTime=0;this.destination={};calls.push('create')}
   createDynamicsCompressor(){return {connect(){},disconnect(){}}}
   createGain(){return {gain:param(),connect(){},disconnect(){}}}
   createBuffer(){return {getChannelData:()=>new Float32Array(8000)}}
   createBufferSource(){return {connect(){},start(){calls.push('prime')},disconnect(){}}}
   createOscillator(){return {frequency:param(),connect(){},start(){calls.push('tone')},stop(){},disconnect(){}}}
   createMediaStreamDestination(){return {stream:{getTracks:()=>[]}}}
   resume(){calls.push('resume');if(!permit)return Promise.reject(Error('gesture required'));if(hold)return new Promise(r=>{resolveResume=()=>{this.state='running';this.onstatechange?.();r()}});this.state='running';this.currentTime+=.02;this.onstatechange?.();return Promise.resolve()}
   suspend(){this.state='suspended';this.onstatechange?.();return Promise.resolve()}
   close(){this.state='closed';return Promise.resolve()}
 };
 audio.env.Audio=class{
   constructor(){this.paused=true;this.currentTime=0}
   setAttribute(){} remove(){}
   play(){calls.push('media-play');if(!permit||mediaReject)return Promise.reject(Error('media denied'));this.paused=false;return Promise.resolve()}
   pause(){this.paused=true}
 };
 audio.test('sfx.ios=true');
 audio.events.docpointerdown({isTrusted:true,pointerType:'touch'});
 audio.events.canvaspointerdown({pointerId:8,pointerType:'touch',preventDefault(){throw Error('home tap should not be canceled')}});
 audio.events.docpointerup({isTrusted:true,pointerType:'touch'});
 audio.events.canvaspointerup({type:'pointerup',pointerId:8,pointerType:'touch'});
 audio.events.doctouchend({isTrusted:true});
 assert.deepEqual(calls,[]);
 assert.equal(audio.test('phase'),'start');
 // The trusted click from the very same first tap starts native playback.
 permit=true;hold=true;
 audio.events.docclick({isTrusted:true,target:audio.get('canvas')});
 audio.events.canvasclick({isTrusted:true});
 assert.equal(audio.test('phase'),'playing');
 assert(calls.includes('media-play'));
 assert.equal(calls.filter(x=>x==='tone').length,0);
 assert.equal(audio.test('sfx.pending.length'),1);
 resolveResume();await flush();
 assert.equal(audio.test('sfx.ctx.state'),'running');
 assert.equal(calls.filter(x=>x==='tone').length,0,'state alone cannot prove audio is rendering');
 audio.test('sfx.ctx.currentTime=.05;sfx.media.currentTime=.05;sfx.pump()');
 assert.equal(calls.filter(x=>x==='tone').length,1,'the first launch cue must play before death');
 assert.equal(audio.test('sfx.pending.length'),0);
 assert.equal(audio.test('sfx.output'),'media');
 assert.equal(audio.test('sfx.directOutput'),false);
 // A second in-run cue plays through the same route, with no second gesture.
 audio.test("sfx.tone(180,.06,'sine',.22)");
 assert.equal(calls.filter(x=>x==='tone').length,2);
 // Restore an interrupted context before the first game ends.
 hold=false;audio.test("sfx.ctx.state='interrupted';sfx.ctx.onstatechange();sfx.lastRecovery=-Infinity;sfx.pump()");
 await flush();assert.equal(audio.test('sfx.ctx.state'),'running');
 audio.test("sfx.suspend()");
 assert.equal(audio.test('sfx.pending.length'),0);
 assert.equal(audio.test('sfx.media.paused'),true);
 // A blocked native output falls back to the direct route, not silence.
 mediaReject=true;audio.test("sfx.ctx.state='closed';sfx.unlock()");
 await flush();audio.test('sfx.pump()');
 assert.equal(calls.filter(x=>x==='create').length,2);
 assert.equal(audio.test('sfx.output'),'direct');
 assert.equal(audio.test('sfx.directOutput'),true);
 assert.equal(audio.test('sfx.ctx.state'),'running');
 const daily=device('?mode=challenge&day=2026-12-12&target=0&course=v1');
 const d=daily.test;
 d("prog.extraLifeLevel=5;prog.fastFallUnlocked=true;start();draw()");
 assert.equal(d('G.livesLeft'),0);assert.equal(d('smashEnabled()'),false);
 assert(d('G.rows.every(r=>r.coins.length===0)'));
 const first=d("JSON.stringify(G.rows)");
 d('for(let i=0;i<1000;i++)Math.random();reset()');assert.equal(d('JSON.stringify(G.rows)'),first);
 d("for(let i=0;i<5000&&phase!=='gameover';i++){update();if(i%10===0)draw()}");
 assert.equal(d('phase'),'gameover');await d('share()');assert(daily.env.shareText.includes('mode=challenge'));
 assert.equal(daily.store.has("dropline_best"),false);assert.equal(daily.store.has("dropline_progression_v1"),false);
 assert.equal(daily.requests.at(-1).day,'2026-12-12');
 // A two-finger tap may start and finish entirely between animation frames.
 const tap=device();
 tap.test("prog.fastFallUnlocked=true;start()");
 for(const pointerId of [1,2])tap.events.canvaspointerdown({pointerId,clientX:100,preventDefault(){}});
 for(const pointerId of [2,1])tap.events.canvaspointerup({pointerId});
 tap.test('update()');assert(tap.test('G.smash&&G.ballVy>0&&G.trail.length>0'));
 // Exercise the real recorder and projection on two independent simulated devices.
 const recording=requests.find(r=>r.action==='finish').replay;
 assert(recording&&recording.frames.length>=2);
 test('replays.add('+JSON.stringify([recording])+')');
 assert.equal(test('replays.pool.length'),0);
 const remote=device(),r=remote.test;
 r('replays.add('+JSON.stringify([recording])+');replays.departures=[0];networkFrame(0,16);draw()');
 assert.equal(r('replays.active.length'),1);
 assert.equal(r('combineVisiblePilots(replays.visible(snapshot(),0),replays.visible(snapshot(),0)).length'),1);
 assert(Math.abs(r('beltMix(307,1,.5)')-307.75)<.001);
 r('start();reducedMotion.matches=false;prog.fastFallUnlocked=true;keySet.add(" ");update();draw()');
 assert(r('G.smash'));r('clearInput()');
 // Force a collision in one physics step without mocking collision handling.
 const contact=(mode,black,setup='')=>{
   r(`keySet.clear();reset();G.ballY=240-R-2;G.ballVy=6;
      Object.assign(G.rows[0],{phase:0,spikes:[],coins:[],segments:[{x0:0,x1:shaftW,dangerous:${black}}]});
      G.charge=3;G.consecutive=3;
      if('${mode}'==='charged'){G.charge=5;}
      if('${mode}'==='smash')keySet.add(' ');
      ${setup}
      update();draw()`);
 };
 for(const mode of ['normal','smash','charged']){
   for(const lives of [0,2]){
     r('prog.extraLifeLevel='+lives);contact(mode,true);
     assert(r("phase==='playing'&&!G.rows[0].removed&&G.score===0&&G.ballVy<0"));
     assert.equal(r('G.livesLeft'),lives);
     assert(r('!G.smash&&!isOverdrive()&&!G.charge&&!G.consecutive&&!G.damageFx&&!G.trail.length'));
     assert(r('ballScale().x===1.44&&ballScale().y===.65&&G.impact===90'));
     assert(r('peers.lastPacket.bounce&&peers.lastPacket.y===240-R&&!peers.lastPacket.charge'));
     if(mode==='smash'){
       r('update()');assert(r('G.ballVy<0&&!G.smash'));
       r('keySet.clear();update();keySet.add(" ");update()');assert(r('G.smash'));
     }
   }
 }
 contact('charged',true,'G.invuln=500;');
 assert(r('G.ballVy<0&&!isOverdrive()&&!G.rows[0].removed'));
 contact('charged',false,'G.rows[0].segments=[{x0:0,x1:CX+2,dangerous:false},{x0:CX+2,x1:shaftW,dangerous:true}];');
 assert(r('G.ballVy<0&&!isOverdrive()&&!G.rows[0].removed'));
 contact('normal',false);assert(r('G.ballVy<0&&!G.charge&&!G.shake&&G.squash===REBOUND_MS'));
 r('for(let i=0;i<6;i++)update()');assert(r('!G.impact&&ballScale().x<.82&&ballScale().y>1.25'));
 r('for(let i=0;i<3;i++)update()');assert(r('ballScale().x>1&&ballScale().y<1'));
 r('for(let i=0;i<4;i++)update()');assert(r('!G.impact&&!G.squash&&ballScale().x===1&&ballScale().y===1'));
 for(const mode of ['smash','charged']){
   contact(mode,false);
   assert(r('G.rows[0].removed&&G.score===1&&G.frags.length>=6&&G.frags.length<=10'));
   assert(r('G.shake===2*U&&!G.impact&&ballScale().x===.9&&G.trail.length>0'));
   r('G.rows.forEach(row=>{row.segments=[];row.spikes=[]});for(let i=0;i<6;i++)update();draw()');
   assert(r('G.trail.length<=14&&G.trail.length>0&&ballScale().x===.9&&ballScale().y===1.2'));
 }
 // Preserve original floor art in both directions; only white material breaks.
 // Inspect actual cached canvas pixels instead of just the row flags.
 const materials=device().test;
 const tiles=JSON.parse(materials(`(()=>{start();const row=G.rows[0];
   Object.assign(row,{dir:1,phase:0,drift:1,coins:[],spikes:[],segments:[
     {x0:10,x1:100,dangerous:false},{x0:210,x1:300,dangerous:true}]});
   const measure=()=>{const c=floorTexture(row),x=c.getContext('2d'),
     sx=canvas.width/W,sy=canvas.height/H,y=Math.round((FLOOR_PAD+2)*sy),height=Math.max(1,Math.floor((rowH-4)*sy));
     return [30,230].map(left=>{
       const data=x.getImageData(Math.round(left*sx),y,Math.round(50*sx),height).data;
       let dark=0,light=0,clear=0;for(let i=0;i<data.length;i+=4){
         if(data[i+3]<128)clear++;else if(data[i]<100)dark++;else if(data[i]>200)light++;
       }return {dark,light,clear};
     });
   };
   const normal=measure();row.dir=-1;releaseFloorTexture(row);const inverted=measure();
   G.frags=[];G.ballY=row.y+rowH+R-1;G.ballVy=5;G.beltOffset=0;
   update();const after=measure();draw();
   return JSON.stringify({normal,inverted,after,score:G.score,removed:row.removed,
     fragments:G.frags.length,allWhite:G.frags.every(f=>!f.dangerous),
     scored:row.scored,drift:rowOffset(row,32),expected:shaftW-32});
 })()`));
 assert(tiles.normal[0].dark>0&&tiles.normal[0].light>40);
 assert(tiles.normal[1].light>0&&tiles.normal[1].dark>40);
 assert.deepEqual(tiles.inverted,tiles.normal);
 assert(tiles.after[0].clear>40);
 assert.deepEqual(tiles.after[1],tiles.inverted[1]);
 assert(tiles.removed&&tiles.scored&&tiles.score===1&&tiles.allWhite&&tiles.fragments>=6);
 assert.equal(tiles.drift,tiles.expected);
 assert(materials('breakRow(G.rows[0],null);G.score===1'));
 // Night rendering keeps the same material silhouettes and collision rules.
 const night=device('',[],'dark').test;
 assert(night('DARK&&PAPER==="#151515"&&FLOOR_INK==="#e8e8e8"'));
 assert(night(`(()=>{start();const row=G.rows[0];
  Object.assign(row,{phase:0,dir:1,spikes:[],coins:[],segments:[
    {x0:10,x1:100,dangerous:false},{x0:210,x1:300,dangerous:true}]});
  const sample=x=>{let c=floorTexture(row);return Array.from(c.getContext('2d').getImageData(Math.round(x*canvas.width/W),Math.round((FLOOR_PAD+2)*canvas.height/H),1,1).data)};
  const white=sample(45),metal=sample(245);
  G.frags=[];breakRow(row,null);const intact=sample(245),cleared=sample(45);
  draw();return white[0]<70&&metal[0]>200&&intact.join(',')===metal.join(',')&&cleared[3]===0&&G.frags.every(f=>!f.dangerous)&&G.score===1;
 })()`));
 assert(night(`(()=>{const c=preview('classic',38),pixel=c.getContext('2d').getImageData(19,19,1,1).data;return pixel[0]>200&&pixel[3]>240})()`));
 // Metal-only rows pay their point without shattering or breaking audio.
 assert(materials(`(()=>{reset();const row=G.rows[0];row.segments=[{x0:0,x1:50,dangerous:true}];
   let breaks=0;sfx.breakSfx=()=>breaks++;breakRow(row,null);
   return row.removed&&G.score===1&&G.frags.length===0&&breaks===0;
 })()`));
 // White impact uses the old bounce; metal has a distinct short ring
 // (including stopping an accelerated ball). Neither plays a reward sound.
 for(const black of [false,true]){
   const sound=device().test;
   const heard=JSON.parse(sound(`(()=>{start();const row=G.rows[0];Object.assign(row,{
     phase:0,spikes:[],coins:[],segments:[{x0:0,x1:shaftW,dangerous:${black}}]
   });G.ballY=row.y-R-2;G.ballVy=6;G.charge=${black?5:0};
   sfx.lastBounce=-Infinity;const cues=[];
   sfx.tone=(...a)=>cues.push(['tone',...a]);sfx.noiseBurst=(...a)=>cues.push(['noise',...a]);
   update();return JSON.stringify(cues)})()`));
   assert.equal(heard.length,black?5:1);
   assert.equal(heard[0][0],black?'noise':'tone');
   assert(sound('G.ballVy<0&&!G.charge&&!G.rows[0].removed&&G.score===0'));
 }
 // More than 2.6 seconds at full speed, with white and open rows mixed.
 for(const mode of ['charged','smash']){
   r('reset();keySet.clear();G.rows=Array.from({length:130},(_,i)=>({index:i,y:FIRST_ROW+i*spacing,phase:0,dir:1,drift:1,spikes:[],coins:[],segments:i<5||i%4===1?[]:[{x0:0,x1:shaftW,dangerous:i===100}]}))');
   if(mode==='smash')r('keySet.add(" ");update();keySet.clear();update();pauseGame();resumeGame()');
   else r('for(let i=0;i<90&&!isOverdrive();i++)update()');
   assert(r('fastFall()'));
   assert(r('(()=>{for(let tick=0;tick<210;tick++){let last=G.ballVy;update();if(!fastFall()||G.ballVy<last||!G.trail.length||G.impact||ballScale().y!==1.2)return false}return G.score>75&&isOverdrive()&&G.charge===5&&G.ballVy===physics.fastFallClamp})()'));
   r('draw();for(let tick=0;tick<100&&fastFall();tick++)update()');
   assert(r('G.score===100&&!fastFall()&&G.ballVy<0&&!G.trail.length&&G.livesLeft===lives()'));
 }
 // The speed reaches a finite plateau, stays there on gaps / white
 // floors, and doesn't jump again when manual SMASH charges Overdrive.
 const terminal=device().test;
 terminal("prog.fastFallUnlocked=true;start();G.rows=Array.from({length:140},(_,i)=>({index:i,y:FIRST_ROW+i*spacing,phase:0,dir:1,drift:1,spikes:[],coins:[],segments:i%2?[{x0:0,x1:shaftW,dangerous:false}]:[]}));G.smash=true;G.ballVy=0");
 const speeds=JSON.parse(terminal('JSON.stringify(Array.from({length:90},()=>{update();return G.ballVy}))'));
 const cap=terminal('physics.fastFallClamp'),accel=terminal('physics.smashGravity');
 assert(speeds.every((v,i)=>v<=cap&&(!i||v-speeds[i-1]<=accel+1e-8)));
 assert(speeds.slice(-50).every(v=>v===cap));
 assert(terminal('G.smash&&isOverdrive()&&G.trail.length>0'));
 // Cached tiles are reused, remain independent of horizontal offset, and
 // render interpolation is presentation-only (no change to the physics state).
 terminal('draw();renderPrevious=captureRenderPose();G.ballY+=10;G.cameraY+=6');
 assert(terminal('Math.abs(interpolatedPose(.5).ballY-(G.ballY-5))<.001'));
 assert(terminal('floorTexture(G.rows[0])===floorTexture(G.rows[0])'));
 terminal('draw(interpolatedPose(.5))');
  // Normal and peer balls must use exactly one charge indicator. The solid
 // Overdrive ring replaces all five segments until the charge is lost.
 const meter=device().test;
 assert.deepEqual(Array.from(meter(`(()=>{start();let meters=[];const old=drawCharge;
  drawCharge=n=>meters.push(n);G.charge=4;drawBall();
  G.charge=5;drawBall();drawBall({...G},CX+25,ceilingY(),'classic',false);
  G.charge=0;drawBall();drawBall({...G,charge:3},CX+25,ceilingY(),'classic',false);
  drawCharge=old;return meters})()`)),[4,0,3]);
 // A damaged floor may award its point but not a positive tick, fanfare
 // or shield chord. The impact tones both slide downward.
 const hitSound=device().test;
 const cues=JSON.parse(hitSound(`(()=>{prog.extraLifeLevel=1;start();G.score=9;const cues=[];
  sfx.tone=(...a)=>cues.push(['tone',...a]);sfx.noiseBurst=(...a)=>cues.push(['noise',...a]);
  sfx.tick=()=>cues.push(['tick']);sfx.milestone=()=>cues.push(['milestone']);
  sfx.charge=()=>cues.push(['charge']);sfx.overdrive=()=>cues.push(['overdrive']);
  hurt('spikes',G.rows[0]);return JSON.stringify(cues)})()`));
 assert.equal(hitSound('G.score'),10);assert.equal(hitSound('G.livesLeft'),0);
 assert.deepEqual(cues.map(c=>c[0]),['tone','tone','noise']);
 assert(cues.slice(0,2).every(c=>c[5]<c[1]));
 // Home pose is continuous at the contact loop, and the canvas entrance
 // starts from the exact same position, height and squash as the idle ball.
 const hopper=device().test;
 hopper('reducedMotion.matches=false');
 assert(hopper(`(()=>{const a=menuHopPose(HOP_MS-.001),b=menuHopPose(0);
  return a.height===b.height&&Math.abs(a.scale.x-b.scale.x)<1e-5&&Math.abs(a.scale.y-b.scale.y)<1e-5})()`));
 for(const ms of [0,16,70,132,280,410,539,559]){
   assert(hopper(`(()=>{phase='start';opening=null;hopTime=${ms};const idle=launchPose(0);
    start();const entry=launchPose(0);return JSON.stringify(idle)===JSON.stringify(entry)})()`));
 }
 // The compositor and canvas sample exactly the same lift/split curve.
 // Jumping across animation times (e.g. a throttled frame) must still land,
 // play each cue only once and start the run at the same physical contact.
 const launchClock=device().test;
 launchClock("reducedMotion.matches=false;start();window.launchCues=[];sfx.tone=(...a)=>launchCues.push(a);sfx.bounce=()=>launchCues.push(['bounce'])");
 assert(launchClock('launchTransforms(0).gateY===0&&launchTransforms(90).gateY===0'));
 assert(launchClock('launchTransforms(300).gateY<0&&launchTransforms(550).gateY<launchTransforms(300).gateY'));
 assert(launchClock('launchTransforms(SPLIT_MS).gateX===0&&launchTransforms(RELEASE_MS).gateX>0'));
 launchClock('advanceOpeningTo(340);advanceOpeningTo(550);advanceOpeningTo(550)');
 assert(launchClock("phase==='opening'&&G.runTime===0&&launchCues.filter(a=>a[0]==='bounce').length===1"));
 launchClock('advanceOpeningTo(650)');
 assert(launchClock("phase==='playing'&&G.runTime===0&&G.gateExit&&Math.abs(toScreen(G.ballY)+R-RELEASE_Y)<.001&&launchCues.filter(a=>a[0]===480).length===1"));
 // Prewarm exactly once per strip during home, preserve each bitmap across
 // reset and sample the launch independently of the 60Hz physics updates.
 const introCache=device().test;
 assert(introCache(`(()=>{reducedMotion.matches=false;
  const visible=G.rows.filter(r=>r.y-ceilingY()<=H+35);
  for(let i=0;i<visible.length;i++)warmLaunchTextures();
  const art=visible.map(r=>floorTextureCache.get(r)?.canvas);
  if(art.some(x=>!x))return false;
  start();return art.every((x,i)=>floorTextureCache.get(G.rows[i])?.canvas===x)})()`));
 introCache('update();draw(interpolatedPose(.5))');
 assert(introCache('interpolatedPose(.5).openingMs===opening.ms+STEP/2&&interpolatedPose(.9).openingMs>interpolatedPose(.1).openingMs&&G.runTime===0'));
 // Preserve the full sampled rebound and lane when the belt or player order changes.
 r('peerTracks.clear();G.cameraY=150;G.beltOffset=42');
 const firstPeers=r('peerPositions([1,2,3,4].map(id=>({peer:{id},pos:{x:0,y:190}})))');
 assert.equal(new Set(firstPeers.map(a=>a.x)).size,4);
 r('G.cameraY+=40;G.beltOffset=-900');
 const later=r('peerPositions([4,2,1,3].map(id=>({peer:{id},pos:{x:300,y:id===2?160:220}})))');
 for(const {peer,x,y} of later){
   const previous=firstPeers.find(a=>a.peer.id===peer.id);
   assert(x===previous.x&&x!==r('CX'));
   assert.equal(y-previous.y,peer.id===2?-30:30);
 }
 // Live packets and existing five-field replays share the same visual timeline.
 const view=device().test;
 view('start();reducedMotion.matches=false;G.cameraY=CAMERA_LINE;replays.active=[]');
 const send=(t,packet)=>view('peers.store.receive({...'+JSON.stringify({
    v:1,run:1,id:'remote-01',seq:t,phase:'fly',fx:'none',x:100,y:210,a:0,
    name:'Bo',skin:'classic',score:0,...packet
 })+',seed:courseSeed},'+t+')');
 const show=t=>view('drawPeers('+t+'+GHOST_DELAY);peerTracks.get("remote-01:1")');
 // Measure the rendered label position independently of the stored world coordinates.
 view(`window.labels=[];const text=ctx.fillText.bind(ctx);
   ctx.fillText=(str,x,y,...args)=>{
     const m=ctx.getTransform();
     labels.push([str,x,m.b*x+m.d*y+m.f]);text(str,x,y,...args);
   }`);
 const label=()=>view('labels.at(-1)[2]');
 send(100,{a:1,charge:5});send(200,{y:230,bounce:true,charge:0});send(300,{y:195});
 const peer=show(110);
 assert(peer.trail.length&&peer.charge===5);
 const fastLabel=label(),trailY=peer.trail[0].y;
 view('G.cameraY+=105');
 assert.equal(show(110).ballY,212);
 assert.equal(label(),fastLabel);
 assert.equal(peer.trail[0].y,trailY);
 assert(show(199).trail.length);
 assert.equal(show(200).squash,210);
 assert(!peer.trail.length&&peer.impact===90);
 const contactLabel=label();
 view('G.cameraY+=60');
 assert.equal(show(250).ballY,212.5);
 assert.equal(label(),contactLabel-17.5);
 view('G.cameraY-=165');
 assert(show(292).squash===118&&view('ballScale(peerTracks.get("remote-01:1")).y===1.29'));
 assert(!show(420).squash);
 send(500,{y:260,fx:'hit'});
 assert(!show(499).damageFx);
 assert(show(500).damageFx.shapes.length===8&&peer.invuln===1200);
 assert(show(600).damageFx.t===.1&&!peer.frags.length);
 send(800,{y:300,phase:'dead',fx:'death'});
 assert(!show(799).frags.length);
 assert(show(800).frags.length===10&&!peer.hidden&&!peer.invuln);
 const burst=peer.damageFx;
 assert.equal(burst.y,300);
 view('G.cameraY+=115');
 assert.equal(show(800).damageFx.y,300);
 view('G.cameraY-=115');
 assert(show(905).damageFx===burst&&peer.frags.length===10&&!peer.hidden&&peer.frags[0].life<400);
 assert(show(921).hidden&&peer.frags.length>0);
 assert(!show(1300).frags.length&&peer.hidden);
 assert(!show(1501));
 assert(view('!G.damageFx&&!G.frags.length&&!G.shake&&ctx.globalAlpha===1'));
 const frames=[[0,0,110,0,0],[100,0,220,0,0],[200,0,180,0,0],[300,0,210,1,0],[400,0,275,0,2]];
 view('peers.store.peers.clear();replays.active=[{index:0,delay:0,r:{id:"recorded",pilot_id:"11111111-1111-4111-8111-111111111111",pilot_name:"Test",skin:"classic",frames:'+JSON.stringify(frames)+'}}]');
 const play=t=>view('replays.ambientClock='+t+';drawPeers('+t+');peerTracks.get("recorded:replay")');
 assert(play(100).squash===210);
 const replayContact=label();
 view('G.cameraY+=130');
 assert.equal(play(150).ballY,200);
 assert.equal(label(),replayContact-20);
 assert(play(192).squash===118);
 view('G.cameraY-=130');
 assert(play(320).trail.length>0&&play(400).frags.length===10);
 assert(play(530).hidden&&!play(900).frags.length&&!play(960));
 // Same-speed falls used to cancel each other out. Track the rendered
 // label and actual ball pixels through a full pass, even past the local roof.
 for(const live of [true,false]){
   for(const cameraSpeed of [0,1,3]){
     view('peers.store.peers.clear();replays.active=[];peerTracks.clear();G.cameraY=CAMERA_LINE+100;labels.length=0');
     const ys=[200,270,340,410,480,550,620,690,760,830];
     if(!live){
       const frames=ys.map((y,i)=>[i*100,0,y,0,0]);frames.push([1000,0,900,0,2]);
       view('replays.active=[{index:0,delay:0,r:{id:"recorded",pilot_id:"11111111-1111-4111-8111-111111111111",pilot_name:"Test",skin:"classic",frames:'+JSON.stringify(frames)+'}}]');
     }
     for(let i=0;i<ys.length;i++){
       view('G.cameraY=CAMERA_LINE+100+'+i*70*cameraSpeed+';ctx.clearRect(0,0,canvas.width,canvas.height);labels.length=0');
       if(live)send(1000+i*100,{y:ys[i]});
       const ball=live?show(1000+i*100):play(i*100);
       if(i<7){
         assert(ball);
         assert.equal(label(),78+i*70);
         if(live||i>0)assert(view('ctx.getImageData(Math.round(CX-.155*W),'+(100+i*70)+',1,1).data[3]>0'));
       }else if(i>=8)assert(!ball,'completed passes should not restart mid-fall');
     }
   }
 }
 view('peers.store.peers.clear();replays.active=[];G.cameraY=CAMERA_LINE');
 send(3000,{y:200});send(3100,{y:240});
 assert(show(3100));
 assert(!show(3400),'stale positions should disappear well before the presence timeout');
 r('prog.extraLifeLevel=1;reducedMotion.matches=false');
 contact('smash',false,'G.ballY-=12;G.rows[0].spikes=[{x0:CX-10,x1:CX+10,count:2}];G.charge=4');
 assert(r('G.livesLeft===0&&!fastFall()&&!G.trail.length&&G.charge===0&&G.smashLockout'));
 r('update();draw()');assert(r('!fastFall()&&G.damageFx.t>0&&G.invuln>0'));
 contact('charged',true,'G.ballY-=12;G.rows[0].spikes=[{x0:CX-10,x1:CX+10,count:2}];');
 assert(r("G.livesLeft===0&&G.damageFx?.shapes.length===8&&!fastFall()&&G.charge===0&&G.ballVy<physics.airBrakeClamp&&phase==='playing'"));
 r('prog.extraLifeLevel=0;reset();hurt("ceiling",null);draw()');
 assert(r("phase==='dying'&&!G.hidden&&G.frags.length===10"));
 r('for(let i=0;i<8;i++)update();draw()');assert(r('G.hidden'));
 r('for(let i=0;i<24;i++)update()');assert.equal(r('phase'),'gameover');
 r('boardRows($("rank-rows"),Array.from({length:110},(_,i)=>({rank:i+1,skin:"classic",name:"Player",score:1000-i})))');
 assert.equal(remote.get('rank-rows').children.length,100);
 assert(r('DropballChallenge.parse("?mode=challenge&course=v1&day=2026-12-12&target=-10").invalid'));
 assert.equal(r('DropballChallenge.streak({"2026-12-11":1,"2026-12-12":0},Date.parse("2026-12-12T00:01Z"))'),2);
 for(let i=0;i<90;i++){
   const day=new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10);
   const stage=device('?mode=daily&course=v1&day='+day);
   assert(stage.test("G.rows.every(r=>!r.coins.length&&validateRow(r,(r.index+1)%7===0))"));
 }
 // The backend limit must cover a continuous Overdrive in either mode.
 const schema=fs.readFileSync('supabase/dropball/schema.sql','utf8');
 const rate=Number(schema.match(/pts>ceil\(elapsed\*(\d+)\)/)?.[1]);
 assert(rate>=Math.ceil(d('60*physics.fastFallClamp/spacing')));
 // Drive real input, including the finger staying down through the release.
 for(const query of ['', '?mode=daily&course=v1&day=2026-12-12']){
   const {test:x,events,get,requests}=device(query);
   const point=clientX=>({clientX,pointerId:7,preventDefault(){}});
   x("reducedMotion.matches=false;hopTime=397;draw()");
   get('ready-collection').onclick();x('start()');
   assert.equal(x('phase'),'start');
   get('close-collection').onclick();
   const rows=x('JSON.stringify(G.rows)');
   events.startpointerdown(point(160));
   assert.equal(x('phase'),'opening');
   x('for(let i=0;i<8;i++){update();draw()}');
   assert(x('floorShift(0,opening.ms)<0&&floorShift(1,opening.ms)>0'));
   assert(x('Math.abs(floorShift(5,opening.ms))>W'));
   const at=x('opening.ms');
   x('start();pauseGame();resumeGame()');
   assert.equal(x('opening.ms'),at);
   events.canvaspointerdown(point(160));
   events.canvaspointermove(point(125));
   x('for(let i=8;i<33;i++){update();draw()}');
   assert(x('G.rows.every(row=>row.y-ceilingY()>H+35||Math.abs(floorShift(row.index,opening.ms))<.001)'));
   assert(x('gateGap(opening.ms)===0&&G.runTime===0&&G.score===0'));
   await new Promise(resolve=>setImmediate(resolve));
   assert.equal(requests.filter(a=>a.action==='start').length,0);
   x('while(phase==="opening"&&opening.ms<RELEASE_MS){update();draw()}');
   assert(x('phase==="playing"&&G.runTime===0&&G.gateExit&&gateGap(RELEASE_MS)>R'));
   assert(x('Math.abs(toScreen(G.ballY)+R-RELEASE_Y)<.001'));
   assert.equal(x('JSON.stringify(G.rows)'),rows);
   const offset=x('G.beltOffset');
   assert(offset<0);
   events.canvaspointermove(point(100));
   x('update();draw()');
   assert(x('G.ballY>START_Y&&G.score===0&&G.runTime>0'));
   assert(x('G.beltOffset')<offset);
   await new Promise(resolve=>setImmediate(resolve));
   assert.equal(requests.filter(a=>a.action==='start').length,1);
   events.canvaspointerup(point(100));
   x('hurt("ceiling",null);for(let i=0;i<32;i++)update()');
   assert.equal(x('phase'),'gameover');
   if(!query){
     assert(!get('rank-name-form').hidden&&x('G.score===0'));
     x('reducedMotion.matches=true');
     submitName({get},'Zero');await flush();get('rank-continue').onclick();
     x('reducedMotion.matches=false');
   }
   get('retry').onclick();
   assert(x('phase==="start"&&!opening&&!G.gateExit&&!G.score&&!G.runTime&&!fastFall()'));
   for(const id of ['intro','pilot-footer','entry','ready-nav','game-credit'])assert.equal(get(id).hidden,false);
   assert(get('over').hidden);
   assert.equal(requests.filter(a=>a.action==='start').length,1);
   get('start').onclick();
   assert.equal(x('phase'),'opening');
   x('for(let i=0;i<40;i++)update()');
   assert.equal(x('phase'),'playing');
 }
 // Check the original 30 Hz Pocket trace until its four-floor cutoff.
 // Black stops replace expired charge in the rest of the course. With no
 // mid-air braking, the normal-fall reference remains intact. Frame 109
 // onward follows the eased, capped fast-fall trajectory.
 const motion=device().test;
 motion('start();reducedMotion.matches=false');
 const landings=[4,6,7,16,16,17,20,21,22,33,33,33];
 const hits=[],breaks=[];
 const keyframes=new Map([[20,303.5],[26,346.5],[33,384],[40,390],[43,385.5],
   [44,362],[50,324],[64,374.5],[82,365.5],[90,315],[109,389.5],[110,390.5],
   [112,397.9],[115,413.1]]);
 for(let tick=1;tick<=512;tick++){
   const frame=(tick+37)/2;
   motion(`for(const row of G.rows){
     row.phase=0;row.spikes=[];row.coins=[];
     const solid=row.index===${landings[hits.length]??-1}||row.index===15||row.index===27;
     row.segments=[{x0:0,x1:solid?CX+20:CX-45,dangerous:[4,16,22,33].includes(row.index)},
                   {x0:CX+45,x1:shaftW,dangerous:false}];
   }
   update()`);
   if(motion('G.impact===IMPACT_MS||G.shake===2*U')){
     if(motion('G.ballVy<0'))hits.push(frame);
     else breaks.push(frame);
   }
   if(keyframes.has(frame)){
     const y=motion('toScreen(G.ballY)*420/W+127.5');
     assert(Math.abs(y-keyframes.get(frame))<2,'reference frame '+frame+' at '+y);
   }
   if(frame===109)assert(motion('!G.trail.length&&ballScale().y===1'));
   if(frame===114)assert(motion('G.ballVy>physics.airBrakeClamp&&G.ballVy<physics.fastFallClamp&&G.trail.length===14&&ballScale().y===1.2'));
   if(frame===116)assert(motion('G.ballVy===physics.fastFallClamp&&fastFall()&&G.trail.length===14'));
   if(frame===116.5)assert(motion('!G.trail.length&&!fastFall()&&ballScale().y===.65'));
   if(frame===125)assert(motion('!G.trail.length'));
 }
 assert.deepEqual(hits,[43,64,82,116.5,130,148,171.5,189.5,207.5,244,257.5,271]);
 assert.deepEqual(breaks,[115,236]);
 assert.equal(motion('G.score'),33);
 // Check both directions of the animated cover, including the loop boundary.
 const attr=()=>({setAttribute(k,v){this[k]=String(v)}});
 const floors=Array.from({length:4},attr),orb=attr(),fx=attr();
 const cover={querySelectorAll:()=>floors,querySelector:k=>k==='.drop-orb'?orb:fx};
 const context={window:{},document:{getElementById:()=>cover,addEventListener(){}},matchMedia:()=>({matches:false}),
    requestAnimationFrame(){},cancelAnimationFrame(){}};
 vm.runInNewContext(src('cover.js').replace('  sync();\n})();','  globalThis.paint=render;\n})();'),context);
 const pos=el=>el.transform.match(/-?[0-9.]+(?:e-?\d+)?/g).map(Number);
 let prevY=0;
 for(let i=0;i<=1600;i+=4){
   context.paint(i);
   const [x,y,sx,sy]=pos(orb);
   assert(x===300&&y>120&&y<245);
   if(i)assert(Math.abs(prevY-y)<5);
   prevY=y;
   const [tx,ty,sign]=pos(floors[1]);
   if(i%800===0)assert(Math.abs(y+16*sy-ty)<.001&&sx>1.4&&sy<.7);
   if(i%800===92)assert(sx<.8&&sy>1.28);
   if(y+16*sy>=ty&&i%800>100&&y-16*sy<=ty+14)assert(Math.abs(tx+sign*170-x)+16*sx<59);
 }
 console.log('PASS · home, launch, reference motion, collision modes, effects, gallery loop, skins, controls, records, quota, ghosts, 90 daily starts');
})().catch(e=>{console.error(e);process.exitCode=1});
