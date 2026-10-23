// @vitest-environment node
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { extractStrings } from '../../scripts/i18n.mjs';

const html = readFileSync('site/index.html', 'utf8');
const { document } = new JSDOM(html).window;
const SKIP = 'script, .brand-name, .lang-switch';
const SYMBOLS = /^[\s·•×‹›*|]+$/;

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

test('extractStrings has the keys the build relies on', () => {
  const strings = extractStrings(html);
  for (const key of ['meta.title', 'ld.product.name', 'ld.product.description', 'wa.enquiry', 'lang.navLabel']) {
    expect(strings[key], key).toBeTruthy();
  }
});

test('lang switch links to ./, id/ and ms/ with hreflang and lang; en is current', () => {
  const links = [...document.querySelectorAll('.lang-switch a')];
  expect(links.map(a => [a.getAttribute('href'), a.getAttribute('hreflang'), a.getAttribute('lang')]))
    .toEqual([['./', 'en', 'en'], ['id/', 'id', 'id'], ['ms/', 'ms', 'ms']]);
  expect(links.filter(a => a.getAttribute('aria-current') === 'page').map(a => a.getAttribute('hreflang'))).toEqual(['en']);
});

test('head has hreflang en, id, ms, x-default on the canonical origin', () => {
  const origin = new URL(document.querySelector('link[rel=canonical]').href).origin;
  const alternates = [...document.querySelectorAll('link[rel=alternate][hreflang]')]
    .map(l => [l.getAttribute('hreflang'), l.getAttribute('href')]);
  expect(alternates).toEqual([
    ['en', `${origin}/`], ['id', `${origin}/id/`], ['ms', `${origin}/ms/`], ['x-default', `${origin}/`],
  ]);
});

test('head has og:locale en_US', () =>
  expect(document.querySelector('meta[property="og:locale"]').content).toBe('en_US'));
