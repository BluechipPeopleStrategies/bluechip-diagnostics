import handleLead from '../api/lead.js';
import handleLeadSelftest from '../api/lead-selftest.js';
import handleSubmit from '../api/submit.js';
import { handleRequest as handleEmailOpen } from '../api/_lib/email-open-tracker.mjs';

const redirects = new Map([
  ['/ai-audit', '/ai-handoff-plan'],
  ['/ai-check', '/ai-opportunity-check'],
  ['/ai-handoff-plan/municipal', '/ai-handoff-plan/public-sector'],
]);

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "frame-ancestors 'self' https://bluechip-people-strategies.com https://www.bluechip-people-strategies.com https://*.squarespace.com",
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
};

const apiRoutes = new Map([
  ['/api/lead', handleLead],
  ['/api/lead-selftest', handleLeadSelftest],
  ['/api/submit', handleSubmit],
]);

async function runHandler(handler, request) {
  const headers = Object.fromEntries(request.headers);
  // The platform owns this header. Existing throttling reads x-forwarded-for.
  headers['x-forwarded-for'] = headers['cf-connecting-ip'] || '';
  const body = request.method === 'POST' ? await request.json().catch(() => null) : null;
  const req = { headers, body, method: request.method };

  const responseHeaders = new Headers({ ...securityHeaders, 'Cache-Control': 'no-store' });
  let status = 200;
  const res = {
    setHeader(name, value) { responseHeaders.set(name, value); },
    status(code) { status = code; return this; },
    json(value) { return Response.json(value, { status, headers: responseHeaders }); },
    end() { return new Response(null, { status, headers: responseHeaders }); },
  };
  return handler(req, res);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/$/, '') || '/';
    const redirect = redirects.get(pathname);
    if (redirect) {
      url.pathname = redirect;
      return Response.redirect(url, 308);
    }

    if (pathname === '/api/email-open') return handleEmailOpen(request, env);
    const handler = apiRoutes.get(pathname);
    if (handler) return runHandler(handler, request);
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      return Response.json({ error: 'not_found' }, {
        status: 404, headers: { ...securityHeaders, 'Cache-Control': 'no-store' },
      });
    }

    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller, env) {
    if (!env.CRON_SECRET?.trim()) throw new Error('Lead self-test is missing its secret');
    const response = await runHandler(handleLeadSelftest, new Request(
      'https://check.bluechip-people-strategies.com/api/lead-selftest',
      { headers: { Authorization: `Bearer ${env.CRON_SECRET.trim()}` } },
    ));
    if (!response.ok || !(await response.json()).ok) throw new Error('Lead self-test did not confirm delivery');
  },
};
