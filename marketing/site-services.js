/* Production analytics (GA4, PostHog) and Vercel widget. Preview and local hosts do not collect leads or visits. */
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

  /* Click, form and FAQ events (Dec 2026). One shared script replaces the per-page copies. No personal data is sent:
     label, destination, page area and page only. Form values are never read. Events go to GA4, and PostHog mirrors bc_* events. */
  function bcSend(n, p) { try { if (typeof window.gtag === 'function') window.gtag('event', n, p); } catch (e) {} }
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest && e.target.closest('a, button, [role="radio"], [data-offer]');
    if (!el) return;
    var label = (el.getAttribute('aria-label') || el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90);
    var box = el.closest('dialog, section, header, footer, nav');
    var head = box && box.querySelector('h1, h2');
    var area = box ? (box.id || (head ? head.innerText.replace(/\s+/g, ' ').trim().slice(0, 60) : box.tagName.toLowerCase())) : '';
    var href = el.getAttribute('href') || '';
    var kind = el.hasAttribute('data-bcw-open') ? 'chat'
      : /^mailto:/.test(href) ? 'email'
      : /^tel:/.test(href) ? 'phone'
      : /ai-opportunity-check/.test(href) ? 'ai_pulse'
      : /ai-handoff-plan/.test(href) ? 'ai_handoff_plan'
      : /\/contact/.test(href) ? 'contact'
      : (/^https?:/.test(href) && href.indexOf(location.hostname) < 0) ? 'outbound'
      : href ? 'internal' : 'control';
    var p = { link_text: label, link_url: href.replace(/^(mailto|tel):.*/, '$1'), click_kind: kind, page_area: area, page_path: location.pathname, transport_type: 'beacon' };
    /* bc_click, bc_chat_open, bc_ai_pulse_click and bc_handoff_plan_click come from click-tracking.js (ui-v1).
       Sending them here too counted every click twice (found Dec 9). Only events that script lacks are sent here. */
    if (kind === 'email' || kind === 'phone') bcSend('bc_contact_click', p);
    if (el.hasAttribute('data-offer')) bcSend('bc_offer_open', { offer: el.getAttribute('data-offer'), page_path: location.pathname });
  }, true);
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f || f.tagName !== 'FORM') return;
    var t = (location.search.match(/[?&]topic=([a-z-]{1,40})/) || [])[1] || '';
    /* The contact form counts only after a successful send: it redirects to /contact-thanks, which fires bc_form_submit below. */
    if (f.classList.contains('bc-contact-form')) { try { sessionStorage.setItem('bc_form_topic', t); sessionStorage.removeItem('bc_form_counted'); } catch (x) {} return; }
    bcSend('bc_form_submit', { form_id: f.id || f.getAttribute('name') || 'form', topic: t, page_path: location.pathname, transport_type: 'beacon' });
  }, true);
  try {
    if (/^\/contact-thanks\/?$/.test(location.pathname) && !sessionStorage.getItem('bc_form_counted')) {
      sessionStorage.setItem('bc_form_counted', '1');
      bcSend('bc_form_submit', { form_id: 'contact', topic: sessionStorage.getItem('bc_form_topic') || '', page_path: location.pathname, transport_type: 'beacon' });
    }
  } catch (x) {}
  document.addEventListener('focusin', function (e) {
    var f = e.target && e.target.form; if (!f || f.__bcStarted) return; f.__bcStarted = 1;
    var t = (location.search.match(/[?&]topic=([a-z-]{1,40})/) || [])[1] || '';
    bcSend('bc_form_start', { form_id: f.id || f.getAttribute('name') || 'form', topic: t, page_path: location.pathname });
  }, true);
  document.addEventListener('toggle', function (e) {
    var d = e.target; if (!d || !d.open || !d.matches || !d.matches('.fq-item')) return;
    bcSend('bc_faq_open', { question: (d.querySelector('summary') || d).textContent.trim().slice(0, 90), page_path: location.pathname });
  }, true);
  window.__bcTrack = 1;
  load('https://www.googletagmanager.com/gtag/js?id=G-VZBXPJQXWK');
  load('https://check.bluechip-people-strategies.com/click-tracking.js');
  load('https://check.bluechip-people-strategies.com/widget.js');
})();
