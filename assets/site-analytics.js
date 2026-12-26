/* Shared analytics for static pages and games. */
(() => {
  'use strict';
  if (window.SiteAnalytics) return;

  const preference = 'ds-analytics-consent-v1';
  const testPreference = 'ds-analytics-test-v1';
  const production = location.origin === 'https://danielsantalla.com';
  const button = document.querySelector('[data-disable-analytics]');
  const pending = [];
  const path = document.querySelector('link[rel=canonical]') ? location.pathname : '/404.html';
  let sdk = null;
  let stopped = false;

  // Explicit browser-local QA mode; never changes the user's analytics consent.
  if (production) {
    try {
      const url = new URL(location.href);
      const qa = url.searchParams.get('analytics_test');
      if (qa === '1' || qa === '0') {
        if (qa === '1') {
          localStorage.setItem(testPreference, '1');
        } else {
          localStorage.removeItem(testPreference);
        }
        url.searchParams.delete('analytics_test');
        try { history.replaceState(history.state, '', url.href); } catch {}
      }
    } catch { stopped = true; }
  }

  // Single policy gate for initialisation, queued events and subsequent captures.
  function permitted() {
    if (!production || stopped || navigator.globalPrivacyControl === true ||
        [navigator.doNotTrack, window.doNotTrack].some(v => v === '1' || v === 'yes')) return false;
    try {
      if (localStorage.getItem(testPreference) === '1') return false;
      const previous = localStorage.getItem(preference);
      // "basic" permitted cookieless statistics only. Never upgrade it to persistent tracking.
      return previous === null || previous === 'yes';
    } catch {
      return false;
    }
  }

  function stop(persistOptOut = true) {
    stopped = true;
    pending.length = 0;
    if (persistOptOut) sdk?.opt_out_capturing();
    sdk = null;
  }

  function disable() {
    let saved = false;
    try {
      localStorage.setItem(preference, 'no');
      saved = true;
    } catch {}
    stop();
    if (button) {
      button.textContent = saved ? 'Analytics disabled' : 'Disabled for this page only';
      button.disabled = true;
    }
  }

  // Only game metadata and counters. Never forward an arbitrary object or player input.
  const label = /^[a-z][a-z0-9_-]{0,47}$/;
  const labels = ['game', 'skin', 'phase', 'upgrade', 'mode'];
  const counters = ['score', 'coins', 'duration_seconds', 'previous_score', 'level', 'course_day', 'target_score'];
  function capture(name, data = {}) {
    if (!permitted() || typeof name !== 'string' || !label.test(name) || !data) return;
    const props = {};
    for (const k of labels) {
      if (typeof data[k] === 'string' && label.test(data[k])) props[k] = data[k];
    }
    for (const k of counters) {
      if (Number.isSafeInteger(data[k]) && data[k] >= 0) props[k] = data[k];
    }
    if (sdk) send(name, props);
    else if (pending.length < 100) pending.push([name, props]);
  }

  // A capture failure must never interrupt a run or prevent the next queued event.
  function send(name, props) {
    try { sdk?.capture(name, props); } catch {}
  }

  window.SiteAnalytics = {capture, disable};
  if (button) {
    button.addEventListener('click', disable);
    try {
      if (localStorage.getItem(preference) === 'no') {
        button.disabled = true;
        button.textContent = 'Analytics disabled';
      }
    } catch {}
  }
  if (!permitted() || document.querySelector('meta[http-equiv="refresh" i]')) return;
  window.addEventListener('storage', e => {
    if ((e.key === preference || e.key === testPreference || e.key === null) && !permitted()) {
      // QA pause must not set the SDK's permanent privacy opt-out.
      stop(e.key === preference);
    }
  });
  window.addEventListener('pageshow', () => {
    if (!permitted() && sdk) {
      let qa = false;
      try { qa = localStorage.getItem(testPreference) === '1'; } catch {}
      stop(!qa);
    }
  });

  // Restrict SDK enrichment too, including session entry URLs and ad click identifiers.
  const fields = new Set([...labels, ...counters, 'token', 'distinct_id', '$device_id',
    '$session_id', '$window_id', '$pageview_id', '$lib', '$lib_version', '$insert_id',
    '$time', '$process_person_profile', '$browser', '$os', '$device_type', '$host',
    'utm_source', 'utm_medium', 'utm_campaign', '$referring_domain', '$session_entry_referring_domain', '$is_identified']);
  const vitalFields = new Set(['$web_vitals_FCP_value', '$web_vitals_LCP_value',
    '$web_vitals_INP_value', '$web_vitals_CLS_value']);
  function beforeSend(event) {
    if (!permitted() || !event) return null;
    if (event.event.startsWith('$') && !['$pageview', '$pageleave', '$web_vitals'].includes(event.event)) return null;
    const props = event.properties;
    for (const key of Object.keys(props)) {
      if (vitalFields.has(key)) {
        if (event.event === '$web_vitals' && typeof props[key] === 'number' &&
            Number.isFinite(props[key]) && props[key] >= 0) continue;
        delete props[key];
        continue;
      }
      if (fields.has(key)) continue;
      if (['$current_url', '$session_entry_url', '$referrer', '$session_entry_referrer'].includes(key)) {
        try {
          const url = new URL(props[key]);
          if (url.protocol === 'https:' || url.protocol === 'http:') {
            props[key] = url.origin + (url.origin === location.origin && path !== '/404.html' ? url.pathname : '/');
            continue;
          }
        } catch {}
      }
      delete props[key];
    }
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign']) {
      if (typeof props[key] !== 'string' || !label.test(props[key])) delete props[key];
    }
    // Never forward empty / malformed metrics or their diagnostic objects (DOM selectors, URLs).
    if (event.event === '$web_vitals' && ![...vitalFields].some(key => key in props)) return null;
    // Keep the real browser user agent for PostHog's bot classification.
    // Read it from navigator, never from caller-supplied event data.
    const ua = navigator.userAgent;
    if (typeof ua === 'string' && ua.trim() && ua.length <= 1024 &&
        !/[\x00-\x1f\x7f]/.test(ua)) props.$raw_user_agent = ua;
    props.$pathname = path;
    delete event.$set;
    delete event.$set_once;
    return event;
  }

  // Recover from a transient network failure once, using the same endpoint.
  // No retries after opt-out, QA mode or GPC/DNT; never bypass blockers.
  async function retryOnce(operation) {
    if (!permitted()) return null;
    try { return await operation(); } catch {
      if (!permitted()) return null;
      await new Promise(resolve => setTimeout(resolve, 750));
      if (!permitted()) return null;
      return await operation();
    }
  }

  async function start() {
    const config = await retryOnce(async () => {
      const res = await fetch('/assets/site-analytics-config.json', {cache:'no-cache', credentials:'omit'});
      if (!res.ok) {
        if (res.status >= 500) throw new Error('Temporary analytics config failure');
        return null;
      }
      return res.json();
    });
    if (!config || !permitted()) return;
    const {project_token: token, api_host: host} = config;
    if (!/^phc_[A-Za-z0-9_-]+$/.test(token) ||
        !['https://us.i.posthog.com','https://eu.i.posthog.com'].includes(host)) return;
    // Respect a previous SDK opt-out even if the site's own key is absent.
    const optOut = '__ph_opt_in_out_' + token;
    const denied = value => /^(0|false|no)$/i.test(value);
    if (denied(localStorage.getItem(optOut)) || document.cookie.split('; ').some(pair =>
        pair.startsWith(optOut + '=') && denied(pair.slice(optOut.length + 1)))) {
      stopped = true;
      pending.length = 0;
      return;
    }
    const assetsHost = host.replace('.i.posthog.com', '-assets.i.posthog.com');
    const loaded = await retryOnce(() => new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = assetsHost + '/static/array.js';
      script.referrerPolicy = 'no-referrer';
      script.onload = () => resolve(true);
      script.onerror = () => {
        script.remove();
        reject(new Error('Analytics SDK load failed'));
      };
      document.head.appendChild(script);
    }));
    if (!loaded || !permitted()) return;
    window.posthog.init(token, {
      api_host: host, defaults: '2026-08-30',
      persistence: 'localStorage+cookie', cross_subdomain_cookie: false,
      person_profiles: 'never', respect_dnt: true,
      capture_pageview: false, capture_pageleave: true,
      save_referrer: true, save_campaign_params: false,
      autocapture: false, capture_heatmaps: false, capture_dead_clicks: false,
      rageclick: false, capture_exceptions: false,
      capture_performance: {web_vitals: true, network_timing: false,
        web_vitals_allowed_metrics: ['FCP', 'LCP', 'INP', 'CLS']},
      disable_session_recording: true, disable_surveys: true, disable_conversations: true,
      disable_product_tours: true, disable_web_experiments: true,
      // The SDK needs its web-vitals extension. Allow only that script from its own asset host.
      disable_external_dependency_loading: false, advanced_disable_flags: true,
      strict_script_versioning: true,
      prepare_external_dependency_script(extension) {
        if (!permitted()) return null;
        try {
          const url = new URL(extension.src);
          if (url.origin !== assetsHost || !/^\/static\/(?:[\w.-]+\/)?web-vitals\.js$/.test(url.pathname)) return null;
          extension.referrerPolicy = 'no-referrer';
          return extension;
        } catch { return null; }
      },
      before_send: beforeSend,
      loaded(ph) {
        if (!permitted() || ph.has_opted_out_capturing()) {
          stopped = true;
          pending.length = 0;
          return;
        }
        sdk = ph;
        const params = new URLSearchParams(location.search);
        const attribution = {};
        for (const key of ['utm_source', 'utm_medium', 'utm_campaign']) {
          const value = params.get(key);
          if (value && label.test(value)) attribution[key] = value;
        }
        send('$pageview', attribution);
        for (const [name, props] of pending.splice(0)) send(name, props);
      }
    });
  }

  start().catch(() => { stopped = true; pending.length = 0; });
})();
