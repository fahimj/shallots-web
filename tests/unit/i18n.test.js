// @vitest-environment node
import { test, expect, describe } from 'vitest';
import { JSDOM } from 'jsdom';
import { LOCALES, extractStrings, localizePage, buildSitemap, generateFiles } from '../../scripts/i18n.mjs';

const FIXTURE = `<!doctype html>
<html lang="en">
<head>
  <title data-i18n="meta.title">Hello</title>
  <meta name="description" content="Desc" data-i18n-attrs="content:meta.description">
  <link rel="canonical" href="https://example.com/">
  <link rel="alternate" hreflang="en" href="https://example.com/">
  <link rel="alternate" hreflang="id" href="https://example.com/id/">
  <meta property="og:url" content="https://example.com/">
  <meta property="og:locale" content="en_US">
  <link rel="stylesheet" href="css/x.css">
  <script type="application/ld+json">
  { "@context": "https://schema.org", "@type": "Organization", "name": "Org", "url": "https://example.com/" }
  </script>
  <script type="application/ld+json">
  { "@context": "https://schema.org", "@type": "Product", "name": "Shallots", "description": "Red shallots" }
  </script>
</head>
<body>
  <nav class="lang-switch" aria-label="Language" data-i18n-attrs="aria-label:lang.navLabel">
    <a href="./" hreflang="en" aria-current="page">EN</a>
    <a href="id/" hreflang="id">ID</a>
    <a href="ms/" hreflang="ms">MS</a>
  </nav>
  <p data-i18n="intro">Bima is <mark class="todo" data-todo="x">leading</mark>.</p>
  <img data-i18n-attrs="alt:img.alt" alt="A bulb" src="assets/a.jpg" srcset="assets/a.jpg 480w, assets/b.jpg 960w">
  <a href="#about" data-i18n="nav.about">About</a>
  <a href="#about" data-i18n="nav.about">About</a>
  <a href="https://wa.me/62812000000?text=Hi%20there" data-wa-enquiry>WA</a>
  <a href="mailto:a@b.co">mail</a>
  <a href="data:text/plain,x">data</a>
  <video poster="assets/p.jpg"></video>
  <a href="assets/v.mp4" data-poster="assets/q.jpg">v</a>
  <form><input type="hidden" name="language" value="en"></form>
</body>
</html>`;

const ID = {
  'meta.title': 'Halo',
  'meta.description': 'Deskripsi',
  'lang.navLabel': 'Bahasa',
  intro: 'Bima <mark class="todo" data-todo="x">terkemuka</mark>.',
  'img.alt': 'Umbi',
  'nav.about': 'Tentang',
  'wa.enquiry': 'Halo, saya tertarik',
  'ld.product.name': 'Bawang merah',
  'ld.product.description': 'Bawang merah Bima',
};
const MS = { ...ID, 'meta.title': 'Hai' };

const idLocale = LOCALES.find(l => l.code === 'id');
const doc = html => new JSDOM(html).window.document;

describe('LOCALES', () => {
  test('en at root, id and ms in subfolders', () =>
    expect(LOCALES).toEqual([
      { code: 'en', dir: '', ogLocale: 'en_US' },
      { code: 'id', dir: 'id/', ogLocale: 'id_ID' },
      { code: 'ms', dir: 'ms/', ogLocale: 'ms_MY' },
    ]));
});

describe('extractStrings', () => {
  test('returns innerHTML, attrs and wa.enquiry', () => {
    const s = extractStrings(FIXTURE);
    expect(s['meta.title']).toBe('Hello');
    expect(s.intro).toBe('Bima is <mark class="todo" data-todo="x">leading</mark>.');
    expect(s['meta.description']).toBe('Desc');
    expect(s['img.alt']).toBe('A bulb');
    expect(s['lang.navLabel']).toBe('Language');
    expect(s['wa.enquiry']).toBe('Hi there');
    expect(s['ld.product.name']).toBe('Shallots');
    expect(s['ld.product.description']).toBe('Red shallots');
  });

  test('throws on conflicting duplicate key', () =>
    expect(() => extractStrings(FIXTURE.replace('>About</a>\n  <a', '>About us</a>\n  <a')))
      .toThrow('Key "nav.about" has conflicting values'));
});

describe('localizePage', () => {
  const out = () => doc(localizePage(FIXTURE, { locale: idLocale, strings: ID }));

  test('sets lang, translated text and attrs', () => {
    const d = out();
    expect(d.documentElement.lang).toBe('id');
    expect(d.title).toBe('Halo');
    expect(d.querySelector('[data-i18n="intro"]').innerHTML).toBe(ID.intro);
    expect(d.querySelector('meta[name=description]').content).toBe('Deskripsi');
    expect(d.querySelector('img').alt).toBe('Umbi');
    expect(d.querySelector('.lang-switch').getAttribute('aria-label')).toBe('Bahasa');
  });

  test('prefixes ../ to relative src/href/srcset/poster only', () => {
    const d = out();
    expect(d.querySelector('img').getAttribute('src')).toBe('../assets/a.jpg');
    expect(d.querySelector('img').getAttribute('srcset')).toBe('../assets/a.jpg 480w, ../assets/b.jpg 960w');
    expect(d.querySelector('link[rel=stylesheet]').getAttribute('href')).toBe('../css/x.css');
    expect(d.querySelector('video').getAttribute('poster')).toBe('../assets/p.jpg');
    expect(d.querySelector('[data-poster]').getAttribute('data-poster')).toBe('../assets/q.jpg');
    expect(d.querySelector('[data-poster]').getAttribute('href')).toBe('../assets/v.mp4');
    expect(d.querySelector('[data-i18n="nav.about"]').getAttribute('href')).toBe('#about');
    expect(d.querySelector('a[href^="mailto:"]')).not.toBeNull();
    expect(d.querySelector('a[href^="data:"]')).not.toBeNull();
    expect(d.querySelector('link[hreflang=id]').getAttribute('href')).toBe('https://example.com/id/');
  });

  test('sets canonical and og:url to origin + dir', () => {
    const d = out();
    expect(d.querySelector('link[rel=canonical]').href).toBe('https://example.com/id/');
    expect(d.querySelector('meta[property="og:url"]').content).toBe('https://example.com/id/');
  });

  test('sets og:locale and alternates', () => {
    const d = out();
    expect(d.querySelector('meta[property="og:locale"]').content).toBe('id_ID');
    expect([...d.querySelectorAll('meta[property="og:locale:alternate"]')].map(m => m.content)).toEqual(['en_US', 'ms_MY']);
  });

  test('moves aria-current in lang switch', () => {
    const d = out();
    expect([...d.querySelectorAll('.lang-switch [aria-current]')].map(a => a.getAttribute('hreflang'))).toEqual(['id']);
    expect(d.querySelector('.lang-switch [hreflang=en]').getAttribute('href')).toBe('../');
    expect(d.querySelector('.lang-switch [hreflang=ms]').getAttribute('href')).toBe('../ms/');
  });

  test('sets language input', () => expect(out().querySelector('input[name=language]').value).toBe('id'));

  test('rebuilds wa.me text from wa.enquiry', () => {
    const url = new URL(out().querySelector('[data-wa-enquiry]').getAttribute('href'));
    expect(url.pathname).toBe('/62812000000');
    expect(url.searchParams.get('text')).toBe(ID['wa.enquiry']);
  });

  test('translates Product JSON-LD and leaves Organization alone', () => {
    const blocks = [...out().querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent));
    expect(blocks[0]).toEqual({ '@context': 'https://schema.org', '@type': 'Organization', name: 'Org', url: 'https://example.com/' });
    expect(blocks[1].name).toBe('Bawang merah');
    expect(blocks[1].description).toBe('Bawang merah Bima');
  });

  test('starts with the generated-file comment after the doctype', () =>
    expect(localizePage(FIXTURE, { locale: idLocale, strings: ID }))
      .toMatch(/^<!DOCTYPE html>\s*<!-- Generated by scripts\/build-i18n\.mjs from site\/index\.html\. Do not edit\. -->/i));

  test('throws on missing key', () => {
    const { intro, ...rest } = ID;
    expect(() => localizePage(FIXTURE, { locale: idLocale, strings: rest })).toThrow('Missing translation "intro" for id');
  });

  test('throws when a translation drops a data-todo mark', () =>
    expect(() => localizePage(FIXTURE, { locale: idLocale, strings: { ...ID, intro: 'Bima terkemuka.' } }))
      .toThrow('Translation "intro" for id must keep data-todo marks: x'));
});

describe('generateFiles', () => {
  test('writes id, ms and sitemap', () => {
    const files = generateFiles(FIXTURE, { id: ID, ms: MS });
    expect(files.map(f => f.path)).toEqual(['id/index.html', 'ms/index.html', 'sitemap.xml']);
    expect(doc(files[1].content).title).toBe('Hai');
  });

  test('throws on unknown key', () =>
    expect(() => generateFiles(FIXTURE, { id: { ...ID, stale: 'x' }, ms: MS })).toThrow('Unknown translation key "stale" in id.json'));
});

describe('buildSitemap', () => {
  test('lists 3 urls each with 4 alternates incl. x-default', () => {
    const xml = buildSitemap('https://example.com');
    const d = new JSDOM(xml, { contentType: 'text/xml' }).window.document;
    const urls = [...d.getElementsByTagName('url')];
    expect(urls.map(u => u.getElementsByTagName('loc')[0].textContent))
      .toEqual(['https://example.com/', 'https://example.com/id/', 'https://example.com/ms/']);
    for (const u of urls) {
      const links = [...u.getElementsByTagName('xhtml:link')].map(l => [l.getAttribute('hreflang'), l.getAttribute('href')]);
      expect(links).toEqual([
        ['en', 'https://example.com/'], ['id', 'https://example.com/id/'],
        ['ms', 'https://example.com/ms/'], ['x-default', 'https://example.com/'],
      ]);
    }
  });
});
