// @vitest-environment node
import { test, expect, describe } from 'vitest';
import { findLaunchBlockers, findI18nBlockers } from '../../scripts/launch-check.mjs';

const all = () => true;

test('flags data-todo with line number', () => {
  expect(findLaunchBlockers([{ path: 'index.html', content: '<p>\n<mark data-todo="nib">x</mark>' }], all))
    .toEqual(['index.html:2 unconfirmed placeholder']);
});

test('flags TODO in js', () => {
  const blockers = findLaunchBlockers([{ path: 'js/config.js', content: "export const N = '62'; // TODO: confirm" }], all);
  expect(blockers).toEqual(['js/config.js:1 unconfirmed placeholder']);
});

test('flags references to resources/', () => {
  const blockers = findLaunchBlockers([{ path: 'index.html', content: '<a href="https://x.com/resources/a.jpg">a</a>' }], all);
  expect(blockers).toEqual(['index.html:1 references resources/']);
});

test('flags missing srcset candidate', () => {
  const html = '<img alt="a" width="1" height="1" src="a.jpg" srcset="a.jpg 480w, b.jpg 960w">';
  expect(findLaunchBlockers([{ path: 'index.html', content: html }], p => p === 'a.jpg'))
    .toEqual(['index.html missing asset b.jpg']);
});

test('checks source srcset, poster and data-poster too', () => {
  const html = `<picture><source srcset="c.avif 480w"><img alt="a" width="1" height="1" src="a.jpg"></picture>
    <a href="v.mp4" data-video data-poster="p.jpg">v</a><video poster="q.jpg"></video>`;
  expect(findLaunchBlockers([{ path: 'index.html', content: html }], p => p === 'a.jpg').sort())
    .toEqual(['index.html missing asset c.avif', 'index.html missing asset p.jpg',
      'index.html missing asset q.jpg', 'index.html missing asset v.mp4']);
});

test('ignores external, anchor, mailto, tel links', () => {
  const html = '<a href="https://wa.me/62">w</a><a href="#about">a</a><a href="mailto:x@y.z">m</a><a href="tel:+62">t</a>';
  expect(findLaunchBlockers([{ path: 'index.html', content: html }], () => false)).toEqual([]);
});

test('checks page links without their #fragment', () => {
  const html = '<a href="shallots/#contact">q</a>';
  const seen = [];
  expect(findLaunchBlockers([{ path: 'index.html', content: html }], url => { seen.push(url); return true; })).toEqual([]);
  expect(seen).toEqual(['shallots/']);
});

test('flags img without height', () => {
  const html = '<img alt="a" width="1" src="a.jpg">';
  expect(findLaunchBlockers([{ path: 'index.html', content: html }], all)).toEqual(['index.html img missing height (a.jpg)']);
});

test('flags img with empty alt', () => {
  const html = '<img alt="" width="1" height="1" src="a.jpg">';
  expect(findLaunchBlockers([{ path: 'index.html', content: html }], all)).toEqual(['index.html img missing alt (a.jpg)']);
});

test('skips the JS-filled lightbox image', () => {
  const html = '<dialog><img class="lightbox-img" alt=""></dialog>';
  expect(findLaunchBlockers([{ path: 'index.html', content: html }], all)).toEqual([]);
});

test('clean input returns []', () => {
  const html = '<img alt="a" width="1" height="1" src="a.jpg">';
  expect(findLaunchBlockers([{ path: 'index.html', content: html }, { path: 'css/x.css', content: 'a{}' }], all)).toEqual([]);
});

const config = n => ({ path: 'js/config.js', content: `export const WHATSAPP_NUMBER = '${n}';` });

test('flags placeholder domain even without a TODO marker', () => {
  expect(findLaunchBlockers([{ path: 'index.html', content: '"url": "https://example.com/",' }], all))
    .toEqual(['index.html:1 placeholder domain example.com']);
});

test('flags a business number in local format', () => {
  expect(findLaunchBlockers([config('0812 0000 0000')], all))
    .toEqual(['js/config.js invalid WHATSAPP_NUMBER (needs country code, 8–15 digits)']);
});

test('flags wa.me links that do not match WHATSAPP_NUMBER', () => {
  const html = '<a href="https://wa.me/6281111111111?text=x">a</a>\n<a href="https://wa.me/6281222222222">b</a>';
  expect(findLaunchBlockers([config('6281222222222'), { path: 'index.html', content: html }], all))
    .toEqual(['index.html:1 WhatsApp link does not match WHATSAPP_NUMBER']);
});

test('passes pagePath to exists', () => {
  const calls = [];
  findLaunchBlockers([{ path: 'id/index.html', content: '<link rel="stylesheet" href="../css/x.css">' }], (url, page) => {
    calls.push([url, page]);
    return true;
  });
  expect(calls).toEqual([['../css/x.css', 'id/index.html']]);
});

describe('findI18nBlockers', () => {
  const english = { 'hero.title': 'Premium shallots' };
  const reviewed = { _status: 'reviewed', strings: { 'hero.title': 'Bawang premium' }, source: { 'hero.title': 'Premium shallots' } };
  const generated = [{ path: 'id/index.html', content: 'ID' }, { path: 'sitemap.xml', content: 'SM' }];
  const disk = { 'id/index.html': 'ID', 'sitemap.xml': 'SM' };
  const onDisk = files => p => files[p] ?? null;
  const run = (overrides = {}) => findI18nBlockers({
    translations: { id: reviewed, ms: reviewed }, english, generated, onDisk: onDisk(disk), ...overrides,
  });

  test('flags draft translation', () =>
    expect(run({ translations: { id: { ...reviewed, _status: 'draft' }, ms: reviewed } }))
      .toEqual(['i18n/id.json not reviewed by a native speaker (_status: "draft")']));

  test('flags stale generated file', () =>
    expect(run({ onDisk: onDisk({ ...disk, 'id/index.html': 'OLD' }) }))
      .toEqual(['site/id/index.html is out of date — run npm run i18n']));

  test('flags missing generated file', () =>
    expect(run({ onDisk: onDisk({ 'sitemap.xml': 'SM' }) }))
      .toEqual(['site/id/index.html is out of date — run npm run i18n']));

  test('flags a key whose English changed since it was translated', () =>
    expect(run({ english: { 'hero.title': 'Premium Bima shallots' } })).toEqual([
      'i18n/id.json "hero.title" changed in English since it was translated',
      'i18n/ms.json "hero.title" changed in English since it was translated',
    ]));

  test('flags a key with no recorded English source', () =>
    expect(run({ translations: { id: { ...reviewed, source: {} }, ms: reviewed } }))
      .toEqual(['i18n/id.json "hero.title" changed in English since it was translated']));

  test('passes reviewed and up-to-date', () => expect(run()).toEqual([]));
});
