/* Draft: replace empty public project token and choose region before publishing. */
(()=>{const token='',host='https://us.i.posthog.com',key='ds-analytics-consent-v1';let sdk=null,enabled=false,panel=null;
const blocked=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1';
const allowed=()=>location.protocol==='https:'&&location.hostname==='danielsantalla.com'&&/^phc_[A-Za-z0-9_-]+$/.test(token)&&!blocked();
const read=()=>{try{return localStorage.getItem(key)}catch{return null}};
const save=v=>{try{localStorage.setItem(key,v)}catch{}};
window.SiteAnalytics={capture(name,props={}){if(enabled&&allowed()&&sdk)try{sdk.capture(name,props)}catch{}},preferences(){if(allowed())show()}};
if(!allowed())return;
function clean(v){try{const u=new URL(v);return u.origin+(u.origin===location.origin?u.pathname:'/')}catch{return ''}}
function start(){enabled=true;if(sdk){try{sdk.opt_in_capturing()}catch{}return}
const q=window.posthog=window.posthog||[];q._i=q._i||[];q.__SV=1;q.people=q.people||[];
for(const n of ['capture','opt_in_capturing','opt_out_capturing'])q[n]=(...a)=>q.push([n,...a]);sdk=q;
q._i.push([token,{api_host:host,defaults:'2026-08-30',person_profiles:'never',persistence:'localStorage',autocapture:false,disable_session_recording:true,capture_heatmaps:false,capture_dead_clicks:false,rageclick:false,disable_surveys:true,disable_product_tours:true,disable_external_dependency_loading:true,capture_performance:false,capture_pageview:true,capture_pageleave:true,respect_dnt:true,before_send(e){if(!e||!enabled||blocked())return null;const p=e.properties||{};for(const k of ['$current_url','$referrer','$initial_current_url','$initial_referrer'])if(typeof p[k]==='string')p[k]=clean(p[k]);return e},loaded(ph){sdk=ph;if(!enabled)ph.opt_out_capturing()}},'posthog']);
const e=document.createElement('script');e.async=true;e.crossOrigin='anonymous';e.src=host.replace('.i.posthog.com','-assets.i.posthog.com')+'/static/array.js';e.onerror=()=>{enabled=false};document.head.appendChild(e)}
function choose(v){save(v);if(v==='yes')start();else{enabled=false;if(sdk)try{sdk.opt_out_capturing()}catch{}}panel?.remove();panel=null}
function show(){if(panel)return;panel=document.createElement('aside');panel.setAttribute('aria-label','Analytics preferences');panel.style.cssText='position:fixed;z-index:2147483647;left:12px;right:12px;bottom:12px;margin:auto;max-width:420px;padding:12px;background:white;color:#222;border:1px solid #222;border-radius:8px;font:13px/1.4 system-ui;touch-action:manipulation';const p=document.createElement('p');p.textContent='Allow optional analytics to help improve the website and games? No session recordings.';panel.appendChild(p);for(const [label,v] of [['Allow','yes'],['Decline','no']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='padding:8px;margin-right:8px;border:1px solid #222;border-radius:4px;background:white;color:#222;font:inherit;touch-action:manipulation';b.onclick=()=>choose(v);panel.appendChild(b)}const a=document.createElement('a');a.href='/privacy/';a.textContent='Privacy';panel.appendChild(a);document.body.appendChild(panel)}
function ready(){if(read()==='yes')start();else if(read()!=='no')show()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready()})();