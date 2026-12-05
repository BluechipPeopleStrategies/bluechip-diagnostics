/* Existing production analytics and Vercel widget. Preview hosts do not collect leads or visits. */
(function () {
  if (!['www.bluechip-people-strategies.com', 'bluechip-people-strategies.com'].includes(location.hostname)) return;
  function load(src) {
    const script = document.createElement('script');
    script.src = src;
    script.defer = true;
    document.head.append(script);
  }
  (function () { try { var q = location.search.match(/[?&]bc_internal=([01])/); if (q) localStorage.setItem('bc_internal', q[1]);
  if (localStorage.getItem('bc_internal') === '1') window['ga-disable-G-VZBXPJQXWK'] = true; } catch (e) {} })();
  window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', 'G-VZBXPJQXWK');
  !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug getPageViewId captureTraceFeedback captureTraceMetric".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
{
  posthog.init('phc_mkn6e8rKo7rWY43CNYGBqFn3Bui7wBvKfcaDymqm9Edw', { api_host: 'https://us.i.posthog.com', person_profiles: 'identified_only', mask_all_text: true, mask_all_element_attributes: true, capture_pageview: true, session_recording: { maskAllInputs: true }, capture_performance: { web_vitals: true } });
}
/* Own devices: visit any page once with ?bc_internal=1 to stop PostHog recording this browser (?bc_internal=0 undoes it). */
try { var bcq = location.search.match(/[?&]bc_internal=([01])/); if (bcq) localStorage.setItem('bc_internal', bcq[1]); if (localStorage.getItem('bc_internal') === '1' && window.posthog) posthog.opt_out_capturing(); else if (bcq && bcq[1] === '0' && window.posthog) posthog.opt_in_capturing(); } catch (e) {}
/* Site clicks: the #bcx tracker's bc_* events (chat, AI Pulse, Handoff Plan, offer panels) also go to PostHog for the daily email. ROLLBACK: delete this line. */
(function () { var g = window.gtag; if (typeof g !== 'function' || g.__bcMirrorClicks) return; var w = function () { try { var n = arguments[1], p = arguments[2] || {}; if (arguments[0] === 'event' && /^bc_/.test(n) && window.posthog && posthog.capture) posthog.capture(n, p); } catch (e) {} return g.apply(this, arguments); }; w.__bcMirror = 1; w.__bcMirrorClicks = true; window.gtag = w; })();
  window.__bcTrack = 1;
  load('https://www.googletagmanager.com/gtag/js?id=G-VZBXPJQXWK');
  load('https://check.bluechip-people-strategies.com/click-tracking.js');
  load('https://check.bluechip-people-strategies.com/widget.js');
})();
