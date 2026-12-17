const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const base=path.join(__dirname,'../playground/paper-plane');
const c=require(path.join(base,'challenge.js'));
const now=Date.parse('2026-12-16T18:00:00Z'), day=c.today(now);
assert.equal(day,'2026-12-16');
assert.equal(c.validDay('2026-02-30',now),false);
assert.equal(c.validDay('2026-12-17',now),false);
assert.equal(c.parse(c.dailyQuery(day),now).kind,'daily');
const invite=c.parse('?mode=challenge&course=v1&day='+day+'&target=84',now);
assert.equal(invite.target,84);assert.equal(invite.seed,c.seed(day));
assert.notEqual(c.seed(day),c.seed('2026-12-15'));
assert.equal(c.parse('?mode=challenge&course=v1&day='+day+'&target=-1',now).kind,'classic');
assert.equal(c.parse('?mode=daily&course=v2&day='+day,now).kind,'classic');
assert.equal(c.countdown(Date.parse('2026-12-16T23:59:59Z')),'00:00:01');
const data={};const store={getItem:k=>data[k],setItem:(k,v)=>{data[k]=v}};
const actual=c.today();const past=c.today(Date.now()-864e5);
assert(c.record(actual,17,store).saved);assert.equal(c.record(actual,2,store).best,17);
assert(c.record(past,0,store).saved);assert.equal(c.streak(c.read(store)),2);
assert.equal(c.record(actual,4,{getItem(){throw Error()},setItem(){throw Error()}}).saved,false);
const link=new URL(c.shareURL(actual,8));assert.equal(c.parse(link.search).target,8);assert.equal(link.searchParams.get('utm_campaign'),'beat_my_score');
// Same version/day must generate identical geometry and hazards through checkpoint 120.
const source=fs.readFileSync(path.join(base,'game.js'),'utf8');
const ctx=vm.createContext({console,Math,Date,JSON,performance:{now:()=>0}});vm.runInContext(source+'\n;globalThis.test={createState,fillCourse,WORLD_WIDTH,VIEW_HEIGHT,initRun};',ctx);
const course=(seed)=>{const g=ctx.test.createState(ctx.test.WORLD_WIDTH,ctx.test.VIEW_HEIGHT,seed);ctx.test.fillCourse(g,25000);return JSON.stringify(g.floors);};
assert.equal(course(c.seed(day)),course(c.seed(day)));assert.notEqual(course(c.seed(day)),course(c.seed('2026-12-15')));
console.log('PASS deterministic courses, date/invite validation, local records and streak');

// A changed ranking client must use a different URL on repeat visits, including Safari.
const rankCode=fs.readFileSync(path.join(base,'ranking.js'));
const rankingVersion=require('node:crypto').createHash('sha1').update('blob '+rankCode.length+'\0').update(rankCode).digest('hex').slice(0,12);
const indexHtml=fs.readFileSync(path.join(base,'index.html'),'utf8');
assert.ok(indexHtml.includes('./ranking.js?v='+rankingVersion+'"'),'Cache-bust ranking.js whenever its contents change');
const rankContext=vm.createContext({});vm.runInContext(rankCode.toString('utf8')+"\n;globalThis.dailyRankAvailable=typeof PaperPlaneDailyRank==='function';",rankContext);
assert.equal(rankContext.dailyRankAvailable,true,'Daily ranking client must be defined');
console.log('PASS ranking script cache version and Daily Challenge client availability');
