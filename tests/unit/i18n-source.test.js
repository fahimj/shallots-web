// @vitest-environment node
import { test, expect, describe } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { LOCALES, PAGES, extractAll, langSwitchHref } from '../../scripts/i18n.mjs';

const sources = Object.fromEntries(PAGES.map(page => [page, readFileSync(`site/${page}index.html`, 'utf8')]));
const SKIP = 'script, .brand-name, .lang-switch';
const SYMBOLS = /^[\s·•×‹›*|]+$/;

test('extractAll has the keys the build relies on', () => {
  const strings = extractAll(sources);
  for (const key of ['meta.title', 'home.meta.title', 'ld.product.name', 'ld.product.description', 'wa.enquiry', 'wa.enquiryGeneral', 'lang.navLabel']) {
    expect(strings[key], key).toBeTruthy();
  }
});

for (const [page, html] of Object.entries(sources)) describe(`site/${page}index.html`, () => {
  const { document } = new JSDOM(html).window;

  test('every visible text node in <body> is inside a data-i18n element or allow-listed', () => {
    const walker = document.createTreeWalker(document.body, 4 /* SHOW_TEXT */);
    const offenders = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent;
      if (!text.trim() || SYMBOLS.test(text)) continue;
      const parent = node.parentElement;
      if (parent.closest(SKIP) || parent.closest('[data-i18n]')) continue;
      offenders.push(text.trim());
    }
    expect(offenders).toEqual([]);
  });

  test('alt, aria-label, placeholder, data-label, data-caption and social meta are covered by data-i18n-attrs', () => {
    const offenders = [];
    const check = (el, attr) => {
      const value = el.getAttribute(attr);
      if (!value?.trim()) return;
      const covered = (el.getAttribute('data-i18n-attrs') ?? '').split(';').some(p => p.split(':')[0].trim() === attr);
      if (!covered) offenders.push(`${el.tagName.toLowerCase()}[${attr}="${value}"]`);
    };
    for (const attr of ['alt', 'aria-label', 'placeholder', 'data-label', 'data-caption']) {
      for (const el of document.querySelectorAll(`[${attr}]`)) {
        if (el.closest(SKIP) && attr !== 'aria-label') continue;
        if (el.id === 'rfq-phone') continue;
        check(el, attr);
      }
    }
    for (const sel of ['meta[name="description"]', 'meta[property="og:title"]', 'meta[property="og:description"]']) {
      check(document.querySelector(sel), 'content');
    }
    expect(offenders).toEqual([]);
  });

  test('lang switch links to this page in each language, with hreflang and lang; en is current', () => {
    const links = [...document.querySelectorAll('.lang-switch a')];
    expect(links.map(a => [a.getAttribute('href'), a.getAttribute('hreflang'), a.getAttribute('lang')]))
      .toEqual(LOCALES.map(l => [langSwitchHref(page, LOCALES[0], l), l.code, l.code]));
    expect(links.filter(a => a.getAttribute('aria-current') === 'page').map(a => a.getAttribute('hreflang'))).toEqual(['en']);
  });

  test('head has hreflang en, id, ms, x-default on the canonical origin', () => {
    const canonical = new URL(document.querySelector('link[rel=canonical]').href);
    expect(canonical.pathname).toBe(`/${page}`);
    const origin = canonical.origin;
    const alternates = [...document.querySelectorAll('link[rel=alternate][hreflang]')]
      .map(l => [l.getAttribute('hreflang'), l.getAttribute('href')]);
    expect(alternates).toEqual([
      ['en', `${origin}/${page}`], ['id', `${origin}/id/${page}`], ['ms', `${origin}/ms/${page}`], ['x-default', `${origin}/${page}`],
    ]);
  });

  test('head has og:locale en_US', () =>
    expect(document.querySelector('meta[property="og:locale"]').content).toBe('en_US'));
});
