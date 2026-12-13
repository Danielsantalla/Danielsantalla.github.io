/* Hybrid analytics: explicit choice, cookieless fallback, full opt-out. */
(()=>{'use strict';
const key='ds-analytics-consent-v1', configURL='/assets/site-analytics-config.json';
const prod=location.protocol==='https:'&&location.hostname==='danielsantalla.com';
const blocked=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1';
const read=()=>{try{return localStorage.getItem(key)}catch{return null}};
const save=v=>{try{localStorage.setItem(key,v)}catch{}};
let sdk=null,enabled=false,loading=false,loaded=false,panel=null,mode=null,pageviewSent=false;
const measurable=v=>v==='yes'||v==='basic';
window.SiteAnalytics={capture(name,props={}){if(enabled&&prod&&!blocked()&&sdk)try{sdk.capture(name,props)}catch{}},preferences(){if(prod&&!blocked())show()}};
if(!prod||blocked())return;
function clean(v){try{const u=new URL(v);return u.origin+(u.origin===location.origin?u.pathname:'/')}catch{return ''}}
function installStub(t,e){var o,n,p,r;e.__SV||(window.posthog&&window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}p||((p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",p.onerror=function(){p=null;enabled=false;loading=false},(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r));var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}
function applyChoice(){
 enabled=false;
 if(!loaded||!sdk)return;
 try{
  if(mode==='yes'&&!blocked())sdk.opt_in_capturing({captureEventName:false});
  else sdk.opt_out_capturing();
  enabled=measurable(mode)&&!blocked();
  if(enabled&&!pageviewSent){pageviewSent=true;sdk.capture('$pageview');}
 }catch{enabled=false}
}
async function start(){
 if(!measurable(mode)||blocked())return;
 if(loaded){applyChoice();return}
 if(loading)return;loading=true;
 try{
 const res=await fetch(configURL,{credentials:'same-origin',cache:'no-cache'});if(!res.ok)throw Error('Analytics config missing');
 const {project_token,api_host}=await res.json();
 if(!measurable(mode)||blocked()||!/^phc_[A-Za-z0-9_-]+$/.test(project_token)||!['https://us.i.posthog.com','https://eu.i.posthog.com'].includes(api_host))return;
 installStub(document,window.posthog||[]);
 window.posthog.init(project_token,{api_host,defaults:'2026-08-30',person_profiles:'never',persistence:'localStorage',cookieless_mode:'on_reject',opt_out_capturing_by_default:true,
 autocapture:false,disable_session_recording:true,capture_heatmaps:false,capture_dead_clicks:false,rageclick:false,
 disable_surveys:true,disable_product_tours:true,disable_external_dependency_loading:true,disable_web_experiments:true,
 capture_performance:{web_vitals:true},capture_pageview:false,capture_pageleave:true,respect_dnt:true,
 before_send(e){if(!e||!enabled||blocked())return null;const p=e.properties||{};for(const k of ['$current_url','$referrer','$initial_current_url','$initial_referrer','$prev_pageview_url'])if(typeof p[k]==='string')p[k]=clean(p[k]);return e},
 loaded(ph){sdk=ph;loading=false;loaded=true;applyChoice()}});
 sdk=window.posthog;
 }catch{enabled=false;loading=false}
 finally{if(!sdk)loading=false}
}
function choose(v){mode=v;save(v);enabled=false;if(measurable(v))start();else applyChoice();panel?.remove();panel=null}
function show(){if(panel)return;panel=document.createElement('aside');panel.setAttribute('aria-label','Analytics preferences');panel.style.cssText='position:fixed;z-index:2147483647;left:12px;right:12px;bottom:max(12px,env(safe-area-inset-bottom));margin:auto;max-width:420px;padding:12px;background:white;color:#222;border:1px solid #222;border-radius:8px;font:13px/1.4 system-ui;touch-action:manipulation;box-shadow:0 2px 10px #0002';const p=document.createElement('p');p.textContent='Allow cookies to help me improve the website and games :)';p.style.margin='0 0 4px';panel.appendChild(p);const detail=document.createElement('p');detail.textContent='Without cookies: basic analytics. No analytics: opt out entirely.';detail.style.cssText='margin:0 0 10px;font-size:12px;color:#555';panel.appendChild(detail);const actions=document.createElement('div');actions.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:6px';for(const [label,v] of [['Accept','yes'],['Without cookies','basic'],['No analytics','no']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='padding:8px 10px;min-height:36px;border:1px solid #222;border-radius:4px;background:white;color:#222;font:inherit;touch-action:manipulation;cursor:pointer';b.onclick=()=>choose(v);actions.appendChild(b)}const a=document.createElement('a');a.href='/privacy/';a.textContent='Privacy';a.style.cssText='color:#555;padding:6px 2px';actions.appendChild(a);panel.appendChild(actions);document.body.appendChild(panel)}
function ready(){mode=read();if(measurable(mode))start();else if(mode!=='no')show()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();