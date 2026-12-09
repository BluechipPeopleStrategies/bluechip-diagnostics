import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const repo = fileURLToPath(new URL('..', import.meta.url));
const source = join(repo, 'marketing');
const destination = process.argv[2] ? resolve(process.argv[2]) : join(repo, 'dist-marketing');
const site = 'https://www.bluechip-people-strategies.com';
const check = 'https://check.bluechip-people-strategies.com';
const pages = readJson('pages.json');
const bridges = readJson('bridges.json');
const fontLink = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap">';
const navItems = [
  ['/services', 'Services'],
  ['/leadership', 'Leadership'],
  ['/embedded-hr-retainers', 'HR support'],
  ['/#practical-ai', 'Practical AI'],
  ['/about', 'About'],
  ['/contact', 'Contact'],
];
const navLinks = (slug) => navItems.map(([href, label]) => {
  const current = href === '/' + slug ? ' aria-current="page"' : '';
  return '<a href="' + href + '"' + current + '>' + label + '</a>';
}).join('');
const primaryNav = navLinks();
const faqLink = '<a href="/faq">FAQ</a>';
const partnerLink = '<a href="/partner-with-bluechip">Partner with BlueChip</a>';
const footer = '<footer class="bc-shell bc-footer"><span>BlueChip People Strategies</span><nav aria-label="Footer"><a href="/services">Services</a><a href="/about">About</a><a href="/contact">Contact</a>' + partnerLink + '<a href="/free-diagnostics">Free checks</a>' + faqLink + '<a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/refund-policy">Refund policy</a></nav></footer>';

function readJson(name) {
  return JSON.parse(readFileSync(join(source, name), 'utf8').replace(/^\uFEFF/, ''));
}

function escape(value) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function basePage(slug, title, description, body, { extraHead = '', beforeBody = '', noIndex = false } = {}) {
  const canonical = site + (slug === 'index' ? '/' : '/' + slug);
  const indexing = noIndex
    ? '<meta name="robots" content="noindex">'
    : `<link rel="canonical" href="${canonical}"><meta property="og:url" content="${canonical}">`;
  return `<!doctype html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="BlueChip People Strategies">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
${indexing}
${extraHead}
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/marketing-assets/marketing.css">
</head>
<body>
${beforeBody}
<a class="bc-skip" href="#main-content">Skip to content</a>
${body}
</body>
</html>
`;
}

const homeWindow = new JSDOM(readFileSync(join(source, 'content', 'index.html'), 'utf8')).window;
const wordmark = homeWindow.document.querySelector('img.wordmark').getAttribute('src');
homeWindow.close();
const header = `<header class="bc-shell bc-header"><a href="/" aria-label="BlueChip People Strategies, home"><img src="${wordmark}" alt=""> <span>People Strategies</span></a><nav aria-label="Main">${primaryNav}</nav></header>`;

const socialCard = `<meta property="og:image" content="${site}/og-image.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${site}/og-image.png">`;

function writePage(slug, html) {
  if (!html.includes('og:image')) html = html.replace('</head>', socialCard + '\n</head>');
  writeFileSync(join(destination, slug + '.html'), html);
}

function authoredPage(slug, { title, description, shell, noIndex }) {
  const content = readFileSync(join(source, 'content', slug + '.html'), 'utf8');
  if (shell === 'standalone') {
    // A complete page (own head, styles, header, footer, JSON-LD). Only the shared site script is added.
    writePage(slug, content.replace('</body>', '<script src="/marketing-assets/site-services.js"></script>\n</body>'));
    return;
  }
  let body;
  let extraHead = fontLink;
  if (shell === 'authored') {
    const { window } = new JSDOM(content);
    const doc = window.document;
    const nav = doc.querySelector('#bcx nav[aria-label="Main"], #bcx > .wrap > nav');
    if (nav) {
      const desktop = nav.querySelector('.links');
      if (desktop) desktop.innerHTML = navLinks(slug);
      const links = [...nav.querySelectorAll('.links > a')];
      if (links.length) {
        const mobile = doc.createElement('details');
        mobile.className = 'bc-mobile-nav';
        mobile.innerHTML = '<summary>Menu</summary><ul></ul>';
        for (const link of links) {
          const item = doc.createElement('li');
          item.append(link.cloneNode(true));
          mobile.querySelector('ul').append(item);
        }
        nav.append(mobile);
      }
    }
    doc.querySelector('#bcx footer')?.remove();
    // Keep inquiry links usable on the private preview and if the widget fails to load.
    for (const button of doc.querySelectorAll('button[data-bcw-open]')) {
      const fallback = doc.createElement('a');
      for (const attribute of button.attributes) {
        if (attribute.name !== 'type') fallback.setAttribute(attribute.name, attribute.value);
      }
      fallback.href = '/contact';
      fallback.append(...button.childNodes);
      button.replaceWith(fallback);
    }
    extraHead = Array.from(doc.querySelectorAll('link[rel=stylesheet], style'))
      .map((element) => {
        element.remove();
        return element.outerHTML;
      }).join('\n');
    body = `<main id="main-content">${doc.body.innerHTML}</main>${footer}`;
    window.close();
  } else {
    const className = shell === 'legal' ? 'bc-article' : 'bc-partner';
    body = `${header}<main id="main-content" class="bc-shell ${className}">${content}</main>${footer}`;
  }
  writePage(slug, basePage(slug, title, description, body, {
    extraHead,
    noIndex,
    beforeBody: '<script src="/marketing-assets/site-services.js"></script>',
  }));
}

function bridgePage(slug, { title, description, destination: target, campaignContent, defaultTags, forwardCampaign, label }) {
  const url = new URL(target);
  if (campaignContent) {
    url.search = new URLSearchParams({
      utm_source: 'linkedin', utm_medium: 'bio', utm_campaign: 'profile', utm_content: campaignContent,
    }).toString();
  } else if (defaultTags) {
    url.search = defaultTags;
  }
  const pass = forwardCampaign ? ' data-forward-campaign' : '';
  const body = `${header}<main class="bc-shell bc-bridge" id="main-content">
  <h1>${escape(title)}</h1>
  <p>${escape(description)}</p>
  <a class="bc-action" data-marketing-bridge${pass} href="${escape(url.href)}">${escape(label)}</a>
</main>${footer}
<script defer src="/marketing-assets/bridges.js"></script>`;
  writePage(slug, basePage(slug, title + ' | BlueChip People Strategies', description, body, {
    extraHead: fontLink, noIndex: true,
  }));
}

mkdirSync(destination, { recursive: true });
const assets = join(destination, 'marketing-assets');
cpSync(join(source, 'assets'), assets, { recursive: true });
cpSync(join(source, 'icons'), destination, { recursive: true });
for (const file of ['marketing.css', 'bridges.js', 'site-services.js']) {
  cpSync(join(source, file), join(assets, file));
}
for (const [slug, page] of Object.entries(pages)) authoredPage(slug, page);
for (const [slug, bridge] of Object.entries(bridges)) bridgePage(slug, bridge);

const notFound = `${header}<main class="bc-shell bc-bridge" id="main-content">
  <h1>Page not found</h1><p><a href="/">Go to BlueChip’s homepage</a></p>
</main>${footer}`;
writePage('404', basePage('404', 'Page not found | BlueChip People Strategies', '', notFound, {
  extraHead: fontLink, noIndex: true,
}));

const aliases = [
  '/home-1 / 301',
  '/refund /refund-policy 301',
  '/leadership-academies /leadership-cohort 301',
  `/free-diagnostics ${check}/ 302`,
  `/ai-audit ${check}/ai-handoff-plan 301`,
  `/ai-opportunity-check ${check}/ai-opportunity-check 302`,
  `/ai-handoff-plan/public-sector ${check}/ai-handoff-plan/public-sector 302`,
  `/ai-handoff-plan/municipal ${check}/ai-handoff-plan/public-sector 301`,
];
const diagnosticSlugs = ['dqi', 'governance-eval-readiness', 'org-pulse', 'supervisor-blind-spot', 'workplace-read'];
aliases.push(...diagnosticSlugs.map((slug) => `/${slug} ${check}/${slug} 302`));
aliases.push(...diagnosticSlugs.map((slug) => `/${slug}/result/* ${check}/${slug}/result/:splat 302`));
const social = readFileSync(join(repo, 'public', '_redirects'), 'utf8').trim();
writeFileSync(join(destination, '_redirects'), social + '\n\n# Marketing aliases and diagnostics hosted on Vercel.\n' + aliases.join('\n') + '\n');
const entries = Object.entries(pages).filter(([, page]) => !page.noIndex).map(([slug]) => `<url><loc>${site}${slug === 'index' ? '/' : '/' + slug}</loc></url>`);
writeFileSync(join(destination, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries.join('\n') + '\n</urlset>\n');
writeFileSync(join(destination, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
console.log(`Built ${Object.keys(pages).length} marketing pages and ${Object.keys(bridges).length} bridges in ${destination}`);
