import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { findI18nBlockers, findLaunchBlockers } from './launch-check.mjs';
import { LOCALES, PAGES, extractAll, generateFiles } from './i18n.mjs';

const SITE = 'site';

function walk(dir, ext) {
  return readdirSync(path.join(SITE, dir), { withFileTypes: true }).flatMap(entry => {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(rel, ext);
    return rel.endsWith(ext) ? [rel] : [];
  });
}

const pages = LOCALES.flatMap(l => PAGES.map(p => `${l.dir}${p}index.html`));
const paths = [...pages, ...walk('js', '.js'), ...walk('css', '.css'), 'robots.txt', 'sitemap.xml'];
const files = paths.map(p => ({ path: p, content: readFileSync(path.join(SITE, p), 'utf8') }));
const blockers = findLaunchBlockers(files, (url, page) => existsSync(path.join(SITE, path.dirname(page), decodeURI(url))));

const translations = Object.fromEntries(['id', 'ms'].map(code => [code, JSON.parse(readFileSync(`i18n/${code}.json`, 'utf8'))]));
const sources = Object.fromEntries(PAGES.map(page => [page, readFileSync(path.join(SITE, page, 'index.html'), 'utf8')]));
const generated = generateFiles(
  sources,
  Object.fromEntries(Object.entries(translations).map(([code, t]) => [code, t.strings])),
);
const onDisk = rel => (existsSync(path.join(SITE, rel)) ? readFileSync(path.join(SITE, rel), 'utf8') : null);
blockers.push(...findI18nBlockers({ translations, english: extractAll(sources), generated, onDisk }));

if (blockers.length) {
  console.log(`Launch check failed: ${blockers.length} blocker(s)\n`);
  for (const b of blockers) console.log(`  ${b}`);
  process.exit(1);
}
console.log('Launch check passed');
