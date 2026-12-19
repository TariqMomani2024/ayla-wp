// Builds the static site into ../website from the page content in content-ar.mjs and content-en.mjs.
// Run: node website-src/build.mjs
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ar from './content-ar.mjs';
import en from './content-en.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'website');
const SITE = 'https://ayla.promyra.ae';
const LANGS = { ar, en };
const SLUGS = ['', 'features', 'faq', 'contact', 'privacy', 'terms', 'dpa', 'acceptable-use', 'refunds'];
const PAGE_KEYS = ['home', 'features', 'faq', 'contact', 'privacy', 'terms', 'dpa', 'aup', 'refunds'];
const UPDATED = '2026-12-19';

const url = (lang, slug) => `/${lang}/${slug ? `${slug}/` : ''}`;
const other = (lang) => (lang === 'ar' ? 'en' : 'ar');

function layout(lang, index) {
  const c = LANGS[lang];
  const key = PAGE_KEYS[index];
  const slug = SLUGS[index];
  const page = c.pages[key];
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const canonical = SITE + url(lang, slug);
  const alt = SITE + url(other(lang), slug);
  const nav = [['', c.ui.nav.home], ['features', c.ui.nav.features], ['faq', c.ui.nav.faq], ['contact', c.ui.nav.contact]]
    .map(([s, label]) => `<a href="${url(lang, s)}"${s === slug ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const legal = [['privacy', c.ui.legal.privacy], ['terms', c.ui.legal.terms], ['dpa', c.ui.legal.dpa], ['acceptable-use', c.ui.legal.aup], ['refunds', c.ui.legal.refunds]]
    .map(([s, label]) => `<li><a href="${url(lang, s)}">${label}</a></li>`).join('');
  const body = page.layout === 'free'
    ? page.html
    : `<main id="main" class="page"><div class="wrap"><article class="doc"><h1>${page.h1 ?? page.title}</h1>${page.meta === false ? '' : `<p class="meta">${c.ui.updated}: ${c.ui.updatedDate}</p>`}${page.html}</article></div></main>`;
  const ld = page.jsonld ? `<script type="application/ld+json">${JSON.stringify(page.jsonld)}</script>` : '';

  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${page.title} | Ayla by Promyra</title>
<meta name="description" content="${page.desc}">
<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="${lang}" href="${canonical}">
<link rel="alternate" hreflang="${other(lang)}" href="${alt}">
<link rel="alternate" hreflang="x-default" href="${SITE}/">
<meta property="og:title" content="${page.title} | Ayla by Promyra">
<meta property="og:description" content="${page.desc}">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE}/assets/ayla-logo-256.png">
<meta name="theme-color" content="#1b3f78">
<link rel="icon" type="image/png" href="/assets/ayla-logo-96.png">
<link rel="stylesheet" href="/assets/site.css">
${ld}
</head>
<body>
<a class="skip" href="#main">${c.ui.skip}</a>
<header class="site"><div class="wrap">
<a class="brand" href="${url(lang, '')}"><img src="/assets/ayla-logo-96.png" width="42" height="42" alt=""><span>Ayla<small>by Promyra Digital Solutions</small></span></a>
<nav class="main" aria-label="${c.ui.menu}">${nav}<a class="lang" href="${url(other(lang), slug)}" hreflang="${other(lang)}" lang="${other(lang)}">${c.ui.switch}</a></nav>
</div></header>
${body}
<footer class="site"><div class="wrap">
<div class="foot">
<div><h4>Ayla by Promyra Digital Solutions</h4><p>${c.ui.footAbout}</p></div>
<div><h4>${c.ui.legalTitle}</h4><ul>${legal}</ul></div>
<div><h4>${c.ui.contactTitle}</h4><ul><li><a href="mailto:info@promyra.ae">info@promyra.ae</a></li><li><a href="${url(lang, 'contact')}">${c.ui.nav.contact}</a></li></ul></div>
</div>
<div class="copy">© 2026 Promyra Digital Solutions. ${c.ui.rights}</div>
</div></footer>
</body>
</html>
`;
}

function chooser() {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ayla by Promyra Digital Solutions</title>
<meta name="description" content="Ayla — مساعد ذكي لموقعك وواتساب | Ayla — your website and WhatsApp AI assistant.">
<link rel="canonical" href="${SITE}/">
<link rel="alternate" hreflang="ar" href="${SITE}/ar/">
<link rel="alternate" hreflang="en" href="${SITE}/en/">
<link rel="alternate" hreflang="x-default" href="${SITE}/">
<meta name="theme-color" content="#1b3f78">
<link rel="icon" type="image/png" href="/assets/ayla-logo-96.png">
<link rel="stylesheet" href="/assets/site.css">
<script src="/assets/route.js" defer></script>
</head>
<body>
<main class="choose"><div>
<img src="/assets/ayla-logo-256.png" width="120" height="120" alt="Ayla">
<h1>Ayla</h1>
<p>مساعد ذكي لموقعك وواتساب<br>Your website and WhatsApp AI assistant</p>
<div class="actions"><a class="btn" href="/ar/">العربية</a><a class="btn ghost" href="/en/">English</a></div>
</div></main>
</body>
</html>
`;
}

function notFound() {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<meta name="description" content="Page not found">
<title>404 | Ayla</title>
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
<main class="choose"><div>
<img src="/assets/ayla-logo-256.png" width="120" height="120" alt="Ayla">
<h1>404</h1>
<p>الصفحة غير موجودة.<br>This page does not exist.</p>
<div class="actions"><a class="btn" href="/ar/">الرئيسية</a><a class="btn ghost" href="/en/">Home</a></div>
</div></main>
</body>
</html>
`;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'assets'), { recursive: true });
cpSync(join(here, 'assets'), join(out, 'assets'), { recursive: true });
cpSync(join(here, 'static'), out, { recursive: true });

for (const lang of Object.keys(LANGS)) {
  LANGS[lang].ui.updatedDate = lang === 'ar' ? '19 ديسمبر 2026' : '19 December 2026';
  SLUGS.forEach((slug, i) => {
    const dirPath = join(out, lang, slug);
    mkdirSync(dirPath, { recursive: true });
    writeFileSync(join(dirPath, 'index.html'), layout(lang, i));
  });
}

writeFileSync(join(out, 'index.html'), chooser());
writeFileSync(join(out, '404.html'), notFound());

const urls = ['/', ...Object.keys(LANGS).flatMap((lang) => SLUGS.map((s) => url(lang, s)))];
writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${SITE}${u}</loc><lastmod>${UPDATED}</lastmod></url>`).join('\n')}\n</urlset>\n`);
console.log(`Built ${urls.length + 1} pages into ${out}`);
