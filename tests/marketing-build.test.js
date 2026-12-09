import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const checkSite = 'https://check.bluechip-people-strategies.com';
const output = mkdtempSync(join(tmpdir(), 'bluechip-marketing-'));
const read = (path) => readFileSync(join(output, path), 'utf8');
const page = (name) => new JSDOM(read(name + '.html')).window.document;

beforeAll(() => {
  execFileSync(process.execPath, ['scripts/build-marketing.mjs', output], { stdio: 'pipe' });
});
afterAll(() => rmSync(output, { recursive: true, force: true }));

describe('Cloudflare marketing build', () => {
  it('puts leadership first and keeps published homepage anchors and offers', () => {
    const home = page('index');
    const start = [...home.querySelectorAll('.srow')].map((row) => row.getAttribute('href'));
    expect(home.querySelector('h1').textContent).toMatch(/Stronger leaders\.\s*Clearer people decisions\./);
    expect(start).toEqual(['/leadership', '/embedded-hr-retainers', '/governance-evaluations', '#practical-ai']);
    for (const id of ['how', 'also', 'practical-ai']) expect(home.getElementById(id)).toBeTruthy();
    expect([...home.querySelectorAll('.hero #also a')].map(a => a.getAttribute('href'))).toEqual([
      '/workplace-investigations', '/org-architecture',
    ]);
    expect(home.getElementById('offerDlg')).toBeNull();
    expect(home.querySelector('#practical-ai a').href).toBe(checkSite + '/ai-opportunity-check');
    expect(home.querySelector('.bc-mobile-nav summary').textContent).toBe('Menu');
  });

  it('keeps the homepage network without the unverified experience date', () => {
    expect(read('index.html')).not.toMatch(/\b1854\b|eraYear|Hundreds of years/);
    expect(page('index').querySelectorAll('#why .bc-collaboration-flow li')).toHaveLength(3);
  });

  it('provides the same main navigation and working inquiry links across marketing pages', () => {
    const expected = ['/services', '/leadership', '/embedded-hr-retainers', '/#practical-ai', '/about', '/contact'];
    for (const name of ['index', 'services', 'leadership', 'embedded-hr-retainers', 'about', 'workplace-investigations', 'faq']) {
      const doc = page(name);
      const redesigned = ['about', 'embedded-hr-retainers', 'workplace-investigations'].includes(name);
      const navSelectors = redesigned
        ? ['header.site-header nav[aria-label="Main"] a', 'header.site-header nav[aria-label="Main menu"] a']
        : ['#bcx > .wrap > nav .links > a', '.bc-mobile-nav li a'];
      for (const selector of navSelectors) {
        const links = [...doc.querySelectorAll(selector)].map(link => link.getAttribute('href'));
        expect(links, name + ' ' + selector).toEqual(expected);
      }
      for (const inquiry of doc.querySelectorAll('a[data-bcw-open]')) {
        expect(inquiry.getAttribute('href')).toBe('/contact');
      }
    }
    const services = page('services');
    expect(services.querySelector('a[href="/leadership#path"]')).toBeTruthy();
    expect(services.querySelector('a[href="/embedded-hr-retainers#hr-options"]')).toBeTruthy();
    const hr = page('embedded-hr-retainers');
    expect([...hr.querySelectorAll('#hr-options .path h3')].map(heading => heading.textContent)).toEqual([
      'One-off HR support', 'Embedded HR',
    ]);
  });

  it('runs analytics only on the public hosts, never on preview, and keeps page markup free of inline trackers', () => {
    for (const name of readdirSync(output).filter((file) => file.endsWith('.html'))) {
      const doc = new JSDOM(read(name));
      try {
        for (const script of doc.window.document.scripts) {
          expect(script.src + script.text, name).not.toMatch(/gtag|posthog|googletagmanager|google-analytics|click-tracking/i);
        }
      } finally {
        doc.window.close();
      }
    }

    const loader = read('marketing-assets/site-services.js');
    for (const host of ['www.bluechip-people-strategies.com', 'bluechip-people-strategies.com']) {
      const doc = new JSDOM('<!doctype html><head></head><body><script></script></body>', {
        runScripts: 'outside-only',
        url: 'https://' + host + '/?bc_internal=0',
      });
      try {
        doc.window.eval(loader);
        const sources = [...doc.window.document.scripts].map((script) => script.src).filter(Boolean);
        expect(sources, host).toEqual(expect.arrayContaining([
          'https://www.googletagmanager.com/gtag/js?id=G-VZBXPJQXWK',
          'https://us-assets.i.posthog.com/static/array.js',
          checkSite + '/click-tracking.js',
          checkSite + '/widget.js',
        ]));
        expect(typeof doc.window.gtag, host).toBe('function');
        expect(doc.window.posthog, host).toBeDefined();
      } finally {
        doc.window.close();
      }
    }

    for (const host of ['migration-review.bluechip-migration-staging.pages.dev', 'localhost']) {
      const doc = new JSDOM('<!doctype html><head></head><body><script></script></body>', {
        runScripts: 'outside-only',
        url: 'https://' + host + '/?bc_internal=0',
      });
      try {
        doc.window.eval(loader);
        expect([...doc.window.document.scripts].map((script) => script.src).filter(Boolean), host).toEqual([]);
        expect(doc.window.gtag, host).toBeUndefined();
        expect(doc.window.posthog, host).toBeUndefined();
      } finally {
        doc.window.close();
      }
    }

    const privacy = page('privacy').body.textContent;
    expect(privacy).not.toContain('We do not use analytics or session recording on our marketing website.');
    expect(privacy).toContain('Google Analytics');
    expect(privacy).toContain('PostHog');
  });

  it('includes the missing service and policy pages as readable HTML', () => {
    for (const name of ['leadership', 'leadership-cohort', 'workplace-investigations', 'org-architecture', 'refund-policy']) {
      const doc = page(name);
      expect(doc.querySelector('h1').textContent.trim().length, name).toBeGreaterThan(8);
      expect(doc.querySelector('link[rel=canonical]').href).toBe('https://www.bluechip-people-strategies.com/' + name);
    }
  });

  it('keeps Decision Signature out of the marketing candidate', () => {
    expect(readdirSync(output)).not.toContain('decision-signature.html');
    expect(read('sitemap.xml')).not.toContain('/decision-signature');
    expect(read('_redirects')).not.toContain('/decision-signature');
    const faq = page('faq');
    expect(faq.body.textContent).not.toMatch(/decision signature/i);
    expect(faq.querySelector('a[href="/governance-eval-readiness"]')).toBeTruthy();
  });

  it('keeps the links in Terms on the current site', () => {
    const links = [...page('terms').querySelectorAll('main a[href]')];
    const policyLinks = links
      .filter((link) => ['Privacy Policy', 'Refund Policy'].includes(link.textContent.trim()))
      .map((link) => link.getAttribute('href'));

    expect(policyLinks.sort()).toEqual(['/privacy', '/refund-policy', '/refund-policy']);
  });

  it('publishes a click-through destination even when bridge scripts are disabled', () => {
    const destinations = {
      'li-handoff': checkSite + '/ai-handoff-plan',
      'li-pulse': checkSite + '/ai-opportunity-check',
      'li-updates': 'https://stats.sender.net/forms/b68O7R/view',
      'li-ai-at-work': 'https://www.tiktok.com/@aiatwork.bcps',
    };
    for (const [slug, destination] of Object.entries(destinations)) {
      const doc = page(slug);
      const link = new URL(doc.querySelector('[data-marketing-bridge]').href);
      expect(link.origin + link.pathname).toBe(destination);
      expect(link.searchParams.get('utm_source')).toBe('linkedin');
      expect(link.searchParams.get('utm_medium')).toBe('bio');
      expect(link.searchParams.get('utm_campaign')).toBe('profile');
      expect(link.searchParams.get('utm_content')).toMatch(/^thomas-featured-/);
      expect(doc.querySelector('meta[name=robots]').content).toBe('noindex');
      expect(read('sitemap.xml')).not.toContain('/' + slug);
    }
  });

  it('sends the visitor email as the contact and notification reply address', () => {
    const doc = new JSDOM(read('contact.html'), { runScripts: 'outside-only' });
    try {
      const { window } = doc;
      const requests = [];
      window.fetch = (url, options) => {
        requests.push({ url, body: JSON.parse(options.body) });
        return Promise.resolve({ ok: false });
      };
      const script = [...window.document.scripts].find((entry) => entry.text.includes(checkSite + '/api/lead'));
      window.eval(script.text);
      const form = window.document.querySelector('.bc-contact-form');
      const address = 'preview-qa@example.invalid';
      form.elements.name.value = 'Private QA';
      form.elements.email.value = address;
      form.elements.message.value = 'Synthetic launch test';
      form.requestSubmit();

      expect(requests).toHaveLength(1);
      expect(requests[0]).toMatchObject({
        url: checkSite + '/api/lead',
        body: { contact: address, email: address, consent: false, source: 'contact form' },
      });
    } finally {
      doc.window.close();
    }
  });

  it('makes the partner offer reachable from About and the marketing footers', () => {
    const href = '/partner-with-bluechip';
    const partner = page('partner-with-bluechip');
    expect(partner.querySelector('h1').textContent).toMatch(/subcontract/i);
    expect(page('about').querySelector('section a[href="' + href + '"]')).toBeTruthy();
    for (const slug of ['index', 'about', 'services', 'terms', 'partner-with-bluechip']) {
      const links = page(slug).querySelectorAll('footer a[href="' + href + '"]');
      expect(links, slug).toHaveLength(1);
    }
    const action = partner.querySelector('main a[href^="/contact"]');
    expect(action.textContent.trim()).toBe('Discuss a bid or project');
    expect(action.getAttribute('href')).toBe('/contact?topic=partnership');
  });

  it.each([
    ['/contact?topic=partnership', 'Subcontracting partnership', false],
    ['/contact?topic=one-off-hr', 'One-off HR support', true],
    ['/contact?topic=embedded-hr', 'Embedded HR', true],
    ['/contact?topic=workplace-investigation', 'Workplace investigation', true],
    ['/contact?topic=governance-evaluation', 'Governance evaluation', true],
    ['/contact?topic=leadership-development', 'Leadership development', true],
    ['/contact?topic=leadership-cohort', 'Leadership Cohort', true],
    ['/contact', '', true],
    ['/contact?topic=other', '', true],
  ])('keeps the contact handoff specific to %s', (path, topic, hidden) => {
    const doc = new JSDOM(read('contact.html'), {
      runScripts: 'outside-only',
      url: 'https://preview.example.test' + path,
    });
    try {
      const { window } = doc;
      const requests = [];
      window.fetch = (_url, options) => {
        requests.push(JSON.parse(options.body));
        return new Promise(() => {});
      };
      for (const script of window.document.scripts) {
        if (!script.src) window.eval(script.text);
      }
      const form = window.document.querySelector('.bc-contact-form');
      const checked = [...form.querySelectorAll('[name="topic"]:checked')];
      expect(checked.map(choice => choice.value)).toEqual(topic ? [topic] : []);
      const hint = form.querySelector('#partnership-message-hint');
      expect(hint.hidden).toBe(hidden);
      const description = hidden ? 'safe-intake-note' : 'safe-intake-note ' + hint.id;
      expect(form.elements.message.getAttribute('aria-describedby')).toBe(description);
      if (!hidden) {
        const [partnership] = checked;
        const other = form.querySelector('[data-topic="something-else"]');
        other.click();
        expect(hint.hidden).toBe(false);
        partnership.click();
        expect(hint.hidden).toBe(true);
        expect(form.elements.message.getAttribute('aria-describedby')).toBe('safe-intake-note');
        expect(other.checked).toBe(true);
        other.click();
        partnership.click();
        expect(hint.hidden).toBe(false);
      }
      form.elements.name.value = 'Test Partner';
      form.elements.email.value = 'partner@example.invalid';
      form.elements.message.value = 'Proposal and due date';
      form.requestSubmit();
      expect(requests).toHaveLength(1);
      expect(requests[0].need).toBe(topic ? topic + ': Proposal and due date' : 'Proposal and due date');
    } finally {
      doc.window.close();
    }
  });

  it('sends each chosen topic and preserves leadership choices when the group is collapsed', () => {
    const doc = new JSDOM(read('contact.html'), {
      runScripts: 'outside-only',
      url: 'https://preview.example.test/contact?topic=embedded-hr&topic=managing-change&topic=unknown',
    });
    try {
      const { window } = doc;
      const requests = [];
      window.fetch = (_url, options) => {
        requests.push(JSON.parse(options.body));
        return new Promise(() => {});
      };
      for (const script of window.document.scripts) {
        if (!script.src) window.eval(script.text);
      }
      const form = window.document.querySelector('.bc-contact-form');
      const more = form.querySelector('.topic-details');
      expect(more.open).toBe(true);
      expect(form.querySelector('[data-topic="managing-change"]').checked).toBe(true);
      form.querySelector('[data-topic="team-cohesion"]').click();
      expect(more.querySelector('.topic-count').textContent).toBe('2 selected');
      expect(form.querySelector('[data-topic="leadership-development"]').checked).toBe(false);
      more.open = false;
      form.elements.name.value = 'Test Lead';
      form.elements.email.value = 'lead@example.invalid';
      form.elements.message.value = 'Can we set up a call?';
      form.requestSubmit();
      expect(requests).toHaveLength(1);
      expect(requests[0].need).toBe('Embedded HR, Team cohesion, Managing change: Can we set up a call?');
    } finally {
      doc.window.close();
    }
  });

  it('keeps lower-priority topics below core services and caps prefilled and manual topics at six', () => {
    const doc = new JSDOM(read('contact.html'), {
      runScripts: 'outside-only',
      url: 'https://preview.example.test/contact?topic=leadership-development&topic=one-off-hr&topic=workplace-investigation&topic=governance-evaluation&topic=organization-design&topic=assessment&topic=embedded-hr',
    });
    try {
      const { window } = doc;
      for (const script of window.document.scripts) {
        if (!script.src) window.eval(script.text);
      }
      const form = window.document.querySelector('.bc-contact-form');
      const topLevel = [...form.querySelector('.topic-choices').querySelectorAll('input')];
      expect(topLevel.slice(0, 9).map(choice => choice.dataset.topic)).toEqual([
        'leadership-development', 'one-off-hr', 'workplace-investigation', 'governance-evaluation',
        'organization-design', 'assessment', 'embedded-hr', 'practical-ai', 'ai-handoff-plan',
      ]);
      const status = form.querySelector('.topic-status');
      const managingChange = form.querySelector('[data-topic="managing-change"]');
      expect(form.querySelectorAll('input[name="topic"]:checked')).toHaveLength(6);
      expect(status.textContent).toBe('6 of 6 selected');
      managingChange.click();
      expect(managingChange.checked).toBe(false);
      expect(status.textContent).toBe('6 of 6 selected. Clear one to choose another.');
      topLevel[1].click();
      expect(status.textContent).toBe('5 of 6 selected');
      managingChange.click();
      expect(managingChange.checked).toBe(true);
      expect(status.textContent).toBe('6 of 6 selected');
    } finally {
      doc.window.close();
    }
  });

  it('names the four main service offers and preserves specialist destinations', () => {
    const services = page('services');
    expect([...services.querySelectorAll('.bc-service-options h2')].map(heading => heading.textContent)).toEqual([
      'Leadership and team development', 'One-off and embedded HR', 'Governance evaluations', 'Practical AI',
    ]);
    expect([...services.querySelectorAll('.bc-service-options article:first-child a')].map(link => link.getAttribute('href'))).toEqual([
      '/leadership#path', '/leadership-cohort', '/assessments',
    ]);
    expect([...services.querySelectorAll('.bc-specialist-list a')].map(link => link.getAttribute('href'))).toEqual([
      '/workplace-investigations', '/org-architecture',
    ]);
  });

  it('places team development in the Leadership introduction', () => {
    const leadership = page('leadership');
    const introduction = leadership.querySelector('section[aria-labelledby="h1"]');
    expect(introduction.querySelector('h1').textContent).toBe('Leadership and team development');
    expect(introduction.querySelector('.lead').textContent).toMatch(/workshops and cohort programs.*critical conversations.*prepare successors/);
    expect(introduction.querySelector('.leadership-structure').textContent).toBe('Our organizational design work clarifies who makes decisions and who’s accountable.');
    expect(introduction.querySelector('a.btn').getAttribute('href')).toBe('/contact?topic=leadership-development');
    expect(introduction.querySelector('.ctas small').textContent).toMatch(/reply within one business day/);
    expect(introduction.querySelector('a[href="#path"]')).toBeTruthy();
    expect(leadership.querySelector('.ladder a[href="/assessments#assessment-scope"]')).toBeTruthy();
  });

  it('compares the outcomes of each HR option and explains written scoping before the inquiry', () => {
    const hr = page('embedded-hr-retainers');
    const options = [...hr.querySelectorAll('#hr-options .path .facts div:first-child')];
    expect(options.map(option => option.querySelector('dt').textContent + ': ' + option.querySelector('dd').textContent)).toEqual([
      'You leave with: A written handoff and next steps.',
      "We agree on: When to check in, how to reach us between meetings and how we'll review priorities as needs change.",
    ]);
    expect(hr.querySelector('section[aria-labelledby="ctah"] p').textContent).toMatch(/agree in writing on scope, fees and any access/);
    const inquiries = [...hr.querySelectorAll('#hr-options .path a')];
    expect(inquiries.map(inquiry => inquiry.getAttribute('href'))).toEqual([
      '/contact?topic=one-off-hr', '/contact?topic=embedded-hr',
    ]);
  });

  it('presents the three assessment scopes and describes the shared deliverable once', () => {
    const assessments = page('assessments');
    const scope = assessments.querySelector('#assessment-scope');
    expect([...scope.querySelectorAll('h3')].map(heading => heading.textContent)).toEqual([
      'Individual', 'Team', 'Organization',
    ]);
    expect(assessments.querySelector('#bcx .wrap').textContent.match(/confidential report and a structured debrief/g)).toHaveLength(1);
  });

  it('makes the founder, safe contact path and FAQ findable across marketing entry points', () => {
    const about = page('about');
    expect(about.querySelector('#founder h2').textContent).toMatch(/^Thomas Slifka/);
    expect(about.querySelector('section[aria-labelledby="ctah"] a.btn').getAttribute('href')).toBe('/contact?topic=about');
    expect(page('contact').querySelector('input[data-topic="about"]')).toBeTruthy();
    expect(about.querySelector('.avis figure')).toBeNull();
    const expectedLinks = ['/services', '/about', '/contact', '/partner-with-bluechip', '/free-diagnostics', '/faq', '/privacy', '/terms', '/refund-policy'];
    for (const slug of ['index', 'about', 'services', 'leadership', 'contact', 'terms', 'partner-with-bluechip']) {
      const footer = page(slug).querySelector('footer.bc-footer, footer.site-footer');
      expect(footer.querySelector('.tag'), slug).toBeNull();
      expect([...footer.querySelectorAll('a')].map(link => link.getAttribute('href')), slug).toEqual(expectedLinks);
    }
    const contact = page('contact');
    expect(contact.querySelector('#safe-intake-note').textContent).toMatch(/Leave out names, case details and documents/);
    expect(contact.querySelector('form a[href^="mailto:"]')).toBeTruthy();
    const confirmation = page('contact-thanks');
    expect(confirmation.querySelector('section[aria-labelledby="h1"] a[href="/faq"]')).toBeTruthy();
    expect(confirmation.querySelector('section[aria-labelledby="h1"]').textContent).toMatch(/reply within one business day/);
    expect(confirmation.querySelector('a[href*="ai-opportunity-check"]')).toBeNull();
  });

  it('carries key service choices into the existing form with useful logistics', () => {
    for (const [slug, fragment] of [
      ['governance-evaluations', 'governance-evaluation'],
      ['workplace-investigations', 'workplace-investigation'],
      ['leadership', 'leadership-development'],
      ['leadership-cohort', 'leadership-cohort'],
      ['embedded-hr-retainers', 'one-off-hr'],
      ['embedded-hr-retainers', 'embedded-hr'],
    ]) {
      const doc = page(slug);
      expect(doc.querySelector(`section a[href="/contact?topic=${fragment}"]`), slug).toBeTruthy();
    }
    const governance = page('governance-evaluations').querySelector('[aria-labelledby="evaluation-logistics"]');
    expect(governance.textContent).toMatch(/six to eight weeks.*?written report.*?closed session/s);
    expect(governance.querySelector('a[href="/governance-eval-readiness"]')).toBeTruthy();
    expect(page('leadership').querySelector('.ladder a[href="/leadership-cohort"]')).toBeTruthy();
  });

  it('links every published local page and asset and keeps lead intake on Vercel', () => {
    const paths = new Set(readdirSync(output));
    const assets = new Set(readdirSync(join(output, 'marketing-assets')));
    const redirects = new Set(read('_redirects').split('\n').filter((line) => line.startsWith('/')).map((line) => line.split(' ')[0]));
    for (const file of [...paths].filter((name) => name.endsWith('.html'))) {
      const source = read(file);
      const { window } = new JSDOM(source);
      for (const element of window.document.querySelectorAll('a[href^="/"], img[src^="/"]')) {
        const url = new URL(element.getAttribute('href') || element.getAttribute('src'), 'https://www.bluechip-people-strategies.com');
        const route = url.pathname === '/' ? 'index' : url.pathname.slice(1);
        if (route.startsWith('marketing-assets/')) {
          expect(assets.has(route.split('/')[1]), url.pathname).toBe(true);
        } else {
          expect(paths.has(route + '.html') || redirects.has(url.pathname), file + ' ' + url.pathname).toBe(true);
        }
      }
      window.close();
    }
    expect(read('contact.html')).toContain(checkSite + '/api/lead');
    expect(read('contact.html')).toContain("location.href = '/contact-thanks'");
    expect(page('contact-thanks').querySelector('h1').textContent).toBe('Message sent.');
    expect(page('contact-thanks').querySelector('meta[name=robots]').content).toBe('noindex');
    expect(read('sitemap.xml')).not.toContain('/contact-thanks');
    expect(read('_redirects')).toContain('/org-pulse/result/* ' + checkSite + '/org-pulse/result/:splat 302');
    expect(read('_redirects')).toContain('/yt /?utm_source=youtube&utm_medium=bio&utm_campaign=profile 302');
    expect(read('404.html')).toContain('Page not found');
  });
});
