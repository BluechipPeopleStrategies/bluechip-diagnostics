// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from '../cloudflare/worker.mjs';
import { resetRateLimit } from '../api/_lib/rate-limit.js';

const origin = 'https://www.bluechip-people-strategies.com';
const host = 'https://check.bluechip-people-strategies.com';
const lead = { name: 'Private QA', need: 'Synthetic delivery check', contact: 'review@example.invalid', email: 'review@example.invalid', source: 'contact form' };

function api(path, { method = 'POST', body, headers = {} } = {}) {
  return worker.fetch(new Request(host + path, {
    method,
    headers: { origin, 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  }), {});
}

describe('Cloudflare diagnostics runtime', () => {
  let provider;

  beforeEach(() => {
    resetRateLimit();
    vi.stubEnv('RESEND_API_KEY', 'synthetic-resend');
    vi.stubEnv('BLUECHIP_FROM_EMAIL', 'from@example.invalid');
    vi.stubEnv('BLUECHIP_NOTIFY_EMAIL', 'staff@example.invalid');
    vi.stubEnv('OPENPHONE_API_KEY', 'synthetic-quo');
    vi.stubEnv('OPENPHONE_FROM', '+17805550100');
    vi.stubEnv('LEAD_NOTIFY_PHONE', '+17805550101');
    vi.stubEnv('CRON_SECRET', 'synthetic-cron');
    provider = vi.fn(async () => new Response('{}'));
    vi.stubGlobal('fetch', provider);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('preserves preflight policy and does not call delivery providers', async () => {
    const allowed = await api('/api/lead', { method: 'OPTIONS' });
    expect(allowed.status).toBe(204);
    expect(allowed.headers.get('Access-Control-Allow-Origin')).toBe(origin);
    expect(allowed.headers.get('Cache-Control')).toBe('no-store');
    expect(await allowed.text()).toBe('');
    const other = await api('/api/lead', { method: 'OPTIONS', headers: { origin: 'https://example.invalid' } });
    expect(other.headers.has('Access-Control-Allow-Origin')).toBe(false);
    expect(provider).not.toHaveBeenCalled();
  });

  it('gives a contact form one staff text, one staff email with Reply-To, and one visitor receipt', async () => {
    const response = await api('/api/lead', { body: lead });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, emailSent: true, smsSent: true, confirmationSent: false, autoReplySent: true });
    const payloads = provider.mock.calls.map(([url, init]) => [url, JSON.parse(init.body)]);
    expect(payloads).toMatchObject([
      ['https://api.openphone.com/v1/messages', { to: ['+17805550101'] }],
      ['https://api.resend.com/emails', { to: 'staff@example.invalid', reply_to: lead.contact }],
      ['https://api.resend.com/emails', { to: lead.contact }],
    ]);
  });

  it('returns an error if neither staff delivery succeeds', async () => {
    provider.mockImplementation(async () => new Response('{}', { status: 503 }));
    const response = await api('/api/lead', { body: lead });
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ ok: false, autoReplySent: false });
    expect(provider).toHaveBeenCalledTimes(2);
  });

  it('keeps the diagnostics result and staff email flow', async () => {
    const response = await api('/api/submit', { body: { diagnosticId: 'org-pulse', name: 'Casey', email: 'casey@example.invalid' } });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ emailSent: true, leadNotificationSent: true });
    expect(provider).toHaveBeenCalledTimes(2);
  });

  it('preserves the private self-test and signed tracking endpoint fallback', async () => {
    expect((await api('/api/lead-selftest', { method: 'GET' })).status).toBe(401);
    const tracking = await api('/api/email-open', { method: 'HEAD' });
    expect(tracking.headers.get('Content-Type')).toBe('image/gif');
    expect(await tracking.text()).toBe('');
    expect(provider).not.toHaveBeenCalled();
    await worker.scheduled({}, { CRON_SECRET: 'synthetic-cron' });
    expect(provider).toHaveBeenCalledTimes(2);
  });

  it('preserves query strings on legacy URLs and keeps unknown API routes out of the SPA', async () => {
    const response = await api('/ai-check/?utm_source=bluechip', { method: 'GET' });
    expect(response.status).toBe(308);
    expect(response.headers.get('Location')).toBe(`${host}/ai-opportunity-check?utm_source=bluechip`);
    expect((await api('/api/unknown', { method: 'GET' })).status).toBe(404);
    expect(provider).not.toHaveBeenCalled();
  });
});
