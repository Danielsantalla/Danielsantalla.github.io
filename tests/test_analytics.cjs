// Offline regression checks. No requests leave this VM.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(__dirname + '/../assets/site-analytics.js', 'utf8');
const game = fs.readFileSync(__dirname + '/../playground/paper-plane/game.js', 'utf8');
const dropball = fs.readFileSync(__dirname + '/../playground/dropball/game.js', 'utf8');
const pref = 'ds-analytics-consent-v1';
const host = 'https://danielsantalla.com';
const browserUA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

async function load({origin=host, saved, dnt, gpc, sdkOptOut, redirect=false, qa, userAgent=browserUA, failConfig=0, failScript=0, optOutDuringRetry=false, search="?token=private"}={}) {
  const store = new Map([[pref,saved],['__ph_opt_in_out_phc_test',sdkOptOut],['ds-analytics-test-v1',qa]]);
  const records = [];
  const requests = [];
  let config, disabled = false, click;
  const button = {addEventListener(_, handler) { click=handler; }};
  const sdk = {
    init(token, options) { config=options; options.loaded(this); },
    capture(event, properties={}) {
      const result = config.before_send({event,properties});
      if (result) records.push(result);
    },
    has_opted_out_capturing: () => disabled,
    opt_out_capturing() { disabled=true; }
  };
  const context = vm.createContext({
    URL, URLSearchParams, location: new URL(origin+'/playground/paper-plane/'+search),
    setTimeout(fn) { if (optOutDuringRetry) store.set(pref,'no'); setImmediate(fn); },
    navigator: {doNotTrack:dnt, globalPrivacyControl:gpc, userAgent},
    localStorage: {getItem:k=>store.get(k)??null, setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},history:{state:null,replaceState(){}},
    document: {
      cookie:'',
      querySelector:s=>s.startsWith('meta')?redirect:s.startsWith('link')?{}:button,
      createElement:()=>({remove(){}}),
      head:{appendChild(script){requests.push(script.src);if(failScript-->0) script.onerror();else script.onload();}}
    },
    window: {posthog:sdk, addEventListener(){}},
    async fetch(url) {
      requests.push(url);
      if(failConfig-->0) return {ok:false,status:503};
      return {ok:true, json:async()=>({project_token:'phc_test',api_host:'https://us.i.posthog.com'})};
    }
  });
  vm.runInContext(source, context);
  vm.runInContext(source, context);
  const api=context.window.SiteAnalytics;
  api.capture('game_start',{game:'paper_plane',skin:'classic',pilot:'private',token:'private'});
  for(let i=0;i<5;i++) await new Promise(resolve=>setImmediate(resolve));
  return {api,config,records,requests,store,click};
}

(async()=>{
  for(const options of [{saved:'basic'},{saved:'no'},{dnt:'1'},{gpc:true},{redirect:true},
      {origin:'https://test--3001--preview.chatgpt.site'},{origin:'http://localhost:3000'}]){
    assert.equal((await load(options)).requests.length,0);
  }
  assert.equal((await load({sdkOptOut:'0'})).records.length,0);
  assert.equal((await load({qa:'1'})).records.length,0);
  assert.equal((await load({search:'?analytics_test=1'})).requests.length,0);
  assert.equal((await load({qa:'1',search:'?analytics_test=0',saved:'no'})).requests.length,0);
  // Initialisation failures recover exactly once without losing or double-counting queued plays.
  for (const failure of [{failConfig:1},{failScript:1},{failConfig:1,failScript:1}]) {
    const sample=await load(failure);
    assert.deepEqual(sample.records.map(e=>e.event),['$pageview','game_start']);
    assert.equal(sample.records[1].properties.$raw_user_agent,browserUA);
  }
  const blocked=await load({failScript:2});
  assert.equal(blocked.requests.length,3);
  assert.equal(blocked.records.length,0);
  const optedOut=await load({failConfig:1,optOutDuringRetry:true});
  assert.equal(optedOut.requests.length,1);
  assert.equal(optedOut.records.length,0);
  const active=await load({qa:'1',search:'?analytics_test=0&utm_source=twitter&utm_medium=social&utm_campaign=launch'});
  assert.equal(active.records[0].properties.$raw_user_agent,browserUA);
  assert.equal(active.records[0].properties.utm_source,'twitter');
  assert.equal(active.records[0].properties.utm_medium,'social');
  assert.equal(active.records[0].properties.utm_campaign,'launch');
  active.api.capture('game_start',{game:'dropball',mode:'classic',$raw_user_agent:'private'});
  assert.equal(active.records.at(-1).properties.game,'dropball');
  assert.equal(active.records.at(-1).properties.$raw_user_agent,browserUA);
  active.api.capture('challenge_start',{mode:'challenge',course_day:20803,target_score:84,playerName:'private'});
  assert.equal(active.records.at(-1).properties.mode,'challenge');
  assert.equal(active.records.at(-1).properties.target_score,84);
  assert.ok(!JSON.stringify(active.records).includes('private'));
  // Missing or invalid UA must stay unknown rather than be marked human.
  for (const userAgent of ['', ' ', 'x'.repeat(1025), 'test\nagent']) {
    const sample = await load({userAgent});
    assert.ok(sample.records.every(e => !('$raw_user_agent' in e.properties)));
  }
  const botUA = 'Mozilla/5.0 (compatible; ExampleBot/1.0)';
  const bot = await load({userAgent:botUA});
  assert.ok(bot.records.every(e => e.properties.$raw_user_agent === botUA));
  for(const saved of [null,'yes']){
    const {api,config,records,requests,store,click}=await load({saved});
    assert.equal(requests.length,2);
    assert.equal(config.persistence,'localStorage+cookie');
    assert.ok(config.disable_session_recording && config.disable_surveys);
    assert.equal(config.capture_pageview,false);
    assert.equal(config.autocapture,false);
    assert.equal(config.capture_heatmaps,false);
    assert.equal(config.capture_performance.web_vitals,true);
    assert.equal(config.capture_performance.network_timing,false);
    assert.equal(config.advanced_disable_flags,true);
    const vitalsScript = {src:'https://us-assets.i.posthog.com/static/1.459.0/web-vitals.js'};
    assert.equal(config.prepare_external_dependency_script(vitalsScript),vitalsScript);
    assert.equal(vitalsScript.referrerPolicy,'no-referrer');
    assert.equal(config.prepare_external_dependency_script({src:'https://us-assets.i.posthog.com/static/recorder.js'}),null);
    assert.equal(config.prepare_external_dependency_script({src:'https://example.com/static/web-vitals.js'}),null);
    const vital = config.before_send({event:'$web_vitals',properties:{
      $web_vitals_FCP_value:123, $web_vitals_LCP_value:432, $web_vitals_CLS_value:0,
      $web_vitals_INP_value:'private', $web_vitals_LCP_event:{url:'private',target:'private'},
      $current_url:host+'/?token=private'}});
    assert.equal(vital.properties.$raw_user_agent,browserUA);
    assert.equal(vital.properties.$web_vitals_FCP_value,123);
    assert.equal(vital.properties.$web_vitals_LCP_value,432);
    assert.equal(vital.properties.$web_vitals_CLS_value,0);
    assert.ok(!JSON.stringify(vital).includes('private'));
    assert.equal(config.before_send({event:'$web_vitals',properties:{$web_vitals_LCP_value:NaN}}),null);
    assert.equal(config.before_send({event:'$autocapture',properties:{}}),null);
    const events=['game_start','game_over','collection_open','leaderboard_open',
                  'play_again','skin_equip','skin_purchase','upgrade_purchase'];
    for(const event of events) assert.ok(game.includes("gameAnalytics('"+event+"'"));
    for(const event of ['game_start','game_over','play_again']) assert.ok(dropball.includes("analytics('"+event+"'"));
    for(const event of events.slice(1)) api.capture(event,{game:'paper_plane',score:4,playerName:'private'});
    assert.deepEqual(records.map(e=>e.event),['$pageview',...events]);
    assert.ok(records.every(e=>e.properties.$raw_user_agent === browserUA));
    const leave = config.before_send({event:'$pageleave',properties:{$raw_user_agent:'private',$user_agent:'private'}});
    assert.equal(leave.properties.$raw_user_agent,browserUA);
    assert.ok(!('$user_agent' in leave.properties));
    assert.ok(!JSON.stringify(records).includes('private'));
    const event=config.before_send({event:'$pageview',properties:{
      $current_url:host+'/?token=private', $referrer:'https://example.com/private',gclid:'private'}});
    assert.ok(!JSON.stringify(event).includes('private'));
    click();
    assert.equal(store.get(pref),'no');
    api.capture('game_start');
    assert.equal(records.length,9);
    assert.equal(config.before_send({event:'$web_vitals',properties:{$web_vitals_FCP_value:8}}),null);
    assert.equal(config.prepare_external_dependency_script(vitalsScript),null);
  }
  console.log('PASS: analytics privacy, duplicate loads, pageviews, numeric web vitals, authentic user-agent classification, bounded startup recovery and eight Paper Plane events');
})().catch(err=>{console.error(err);process.exitCode=1;});
