import { existsSync, readFileSync } from 'node:fs';
import { render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, it, expect } from 'vitest';
import App from '../src/App';
import vercelConfig from '../vercel.json';

afterEach(cleanup);

// Vercel's own edge redirects (vercel.json) are what production actually uses; this just
// confirms the config shape. The App-level <Navigate> is the client-side fallback for
// SPA-only dev/preview servers that never see vercel.json (see App.jsx's LegacyRedirect).
describe('vercel.json redirects', () => {
  it('301s the old /ai-audit path to /ai-handoff-plan', () => {
    const r = vercelConfig.redirects.find(r => r.source === '/ai-audit');
    expect(r).toEqual({ source: '/ai-audit', destination: '/ai-handoff-plan', permanent: true });
  });
  it('301s the old /ai-check path to /ai-opportunity-check', () => {
    const r = vercelConfig.redirects.find(r => r.source === '/ai-check');
    expect(r).toEqual({ source: '/ai-check', destination: '/ai-opportunity-check', permanent: true });
  });
});

// App.jsx owns its own <BrowserRouter>, so these drive the real jsdom URL (what BrowserRouter
// reads) instead of wrapping App in a second, conflicting router.
describe('client-side legacy redirect fallback', () => {
  it('sends /ai-audit to the new plan page and keeps query params', async () => {
    window.history.pushState({}, '', '/ai-audit?workflow=reporting');
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'The AI Handoff Plan', level: 1 })).toBeInTheDocument();
    expect(screen.getByText(/Your starting point:/)).toBeInTheDocument();
  });
  it('sends /ai-check to the free check', async () => {
    window.history.pushState({}, '', '/ai-check');
    render(<App />);
    expect(await screen.findByText('Where could your organization be losing time and money?')).toBeInTheDocument();
  });
});

describe('Cloudflare profile redirects', () => {
  it('preserves all ten temporary homepage redirects and their campaign tags', () => {
    const config = 'public/_redirects';
    expect(existsSync(config)).toBe(true);
    const rules = readFileSync(config, 'utf8').split(/\r?\n/).map(line => line.trim().split(/\s+/));
    const sourceByAlias = {
      tiktok: 'tiktok',
      instagram: 'instagram',
      ig: 'instagram',
      youtube: 'youtube',
      yt: 'youtube',
      linkedin: 'linkedin',
      li: 'linkedin',
      facebook: 'facebook',
      fb: 'facebook',
      threads: 'threads',
    };
    for (const [alias, source] of Object.entries(sourceByAlias)) {
      const path = `/${alias}`;
      const url = `/?utm_source=${source}&utm_medium=bio&utm_campaign=profile`;
      expect(rules.filter(([from]) => from === path), path).toEqual([[path, url, '302']]);
    }
  });
});
