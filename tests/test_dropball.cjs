const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict"),{createCanvas,Path2D}=require('@napi-rs/canvas');
const src=f=>fs.readFileSync('playground/dropball/'+f,'utf8');
function device(search=''){
 const nodes={},requests=[],events={},store=new Map();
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
   getBoundingClientRect(){return {width:319,left:0,top:0,height:567,right:319}}
   replaceChildren(...items){this.children=items}
   remove(){}
 }
 const get=id=>nodes[id]??=new Node(id);
 const canvas=()=>{let c=createCanvas(319,567);c.style={};c.toBlob=()=>{};c.classList={add(){}};c.getBoundingClientRect=()=>get('stage').getBoundingClientRect();c.addEventListener=(k,f)=>events['canvas'+k]=f;return c};
 nodes.canvas=canvas();get('charge').children=Array.from({length:5},()=>new Node());
 const env={console,Date,URL,URLSearchParams,Path2D,crypto,performance,AbortController,devicePixelRatio:1,matchMedia:()=>({matches:true}),document:{
 getElementById:get,querySelector:get,querySelectorAll:()=>[],createElement:tag=>tag==='canvas'?canvas():new Node(),addEventListener(){}},
 requestAnimationFrame(){},setTimeout(){},clearTimeout(){},setInterval(){},navigator:{clipboard:{writeText:async s=>{env.shareText=s}}},
 location:{hostname:'raw.githack.com',href:'https://raw.githack.com/test/index.html'+search,search},
 localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},fetch:async(url,opt)=>{assert(url.endsWith('/dropball-v1'));const body=JSON.parse(opt.body);requests.push(body);return {ok:true,json:async()=>body.action==='replays'?[]:body.action==='rank'?{top:[{name:'Test',score:10,rank:1,you:true}],me:{rank:1,you:true}}:{ok:true}}},addEventListener(){},HTMLButtonElement:Node};
 env.window=env;vm.createContext(env);
 const run=code=>vm.runInContext(code,env);
 for(const f of ['ranking','challenge','ghosts','skins','game']){
 let s=src(f+'.js');if(f==='game')s=s.replace(/\}\)\(\);\s*$/, 'window.test=(code)=>eval(code);})();');
 run(s);
 }
 return {test:env.test,get,store,requests,events,env};
}
(async()=>{
 const {test,get,events,store,requests}=device();
 test('draw()');test('openCollection()');assert.equal(get('collection-grid').children.length,100);
 assert.equal(test('new Set(SKINS.map(s=>s.id)).size'),100);
 test('SKINS.forEach(s=>preview(s.id))');
 get('close-collection').onclick();get('start').onclick();
 events.canvaspointerdown({pointerId:1,clientX:180,preventDefault(){}});
 events.canvaspointermove({pointerId:1,clientX:125,preventDefault(){}});
 assert(test('G.beltOffset')<0);
 test('pauseGame();resumeGame()');
 test("for(let i=0;i<5000&&phase!=='gameover';i++){update();if(i%6===0){networkFrame(i*16,96);draw()}}");
 assert.equal(test('phase'),'gameover');
 await new Promise(r=>setImmediate(r));console.log(requests.map(r=>[r.action,r.score,r.replay?.frames.length]));
 assert.equal(get("result-rank").textContent,'GLOBAL RANK #1');
 test('prog.wallet=5000;renderShop()');get('upgrades').children[0].children.at(-1).onclick();
 assert.equal(test("prog.magnetLevel"),1);assert.equal(test('prog.wallet'),4975);
 get('shop').children[0].children.at(-1).onclick();assert.equal(test('prog.ownedSkins.length'),2);
 test('prog.wallet=0;save()');
 for(let i=0;i<4;i++){
 test("lastResult={phase:'over',coins:5,runCoins:5,score:10};updateReward()");
 assert.equal(get("share-bonus").hidden,i===3);
 await test('share()');await test('share()');
 }
 assert.equal(test('prog.wallet'),15);
 assert.equal(test('loadShareQuota(Date.now()+86400001).count'),0);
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
 r('start();prog.fastFallUnlocked=true;keySet.add(" ");update();draw()');
 assert(r('G.smash'));r('clearInput()');
 r('prog.extraLifeLevel=1;reset();hurt("black",G.rows[0]);draw()');assert.equal(r('G.livesLeft'),0);
 r('boardRows($("rank-rows"),Array.from({length:110},(_,i)=>({rank:i+1,skin:"classic",name:"Player",score:1000-i})))');
 assert.equal(remote.get('rank-rows').children.length,100);
 assert(r('DropballChallenge.parse("?mode=challenge&course=v1&day=2026-12-12&target=-10").invalid'));
 assert.equal(r('DropballChallenge.streak({"2026-12-11":1,"2026-12-12":0},Date.parse("2026-12-12T00:01Z"))'),2);
 for(let i=0;i<90;i++){
   const day=new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10);
   const stage=device('?mode=daily&course=v1&day='+day);
   assert(stage.test("G.rows.every(r=>!r.coins.length&&validateRow(r,(r.index+1)%7===0))"));
 }
 console.log('PASS · 100 skins, controls, records, quota, ghosts, 90 daily starts');
})().catch(e=>{console.error(e);process.exitCode=1});
