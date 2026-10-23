import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { findI18nBlockers, findLaunchBlockers } from './launch-check.mjs';
import { extractStrings, generateFiles } from './i18n.mjs';

const SITE = 'site';

function walk(dir, ext) {
  return readdirSync(path.join(SITE, dir), { withFileTypes: true }).flatMap(entry => {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(rel, ext);
    return rel.endsWith(ext) ? [rel] : [];
  });
}

const paths = ['index.html', 'id/index.html', 'ms/index.html', ...walk('js', '.js'), ...walk('css', '.css'), 'robots.txt', 'sitemap.xml'];
const files = paths.map(p => ({ path: p, content: readFileSync(path.join(SITE, p), 'utf8') }));
const blockers = findLaunchBlockers(files, (url, page) => existsSync(path.join(SITE, path.dirname(page), decodeURI(url))));

const translations = Object.fromEntries(['id', 'ms'].map(code => [code, JSON.parse(readFileSync(`i18n/${code}.json`, 'utf8'))]));
const source = readFileSync(path.join(SITE, 'index.html'), 'utf8');
const generated = generateFiles(
  source,
  Object.fromEntries(Object.entries(translations).map(([code, t]) => [code, t.strings])),
);
const onDisk = rel => (existsSync(path.join(SITE, rel)) ? readFileSync(path.join(SITE, rel), 'utf8') : null);
blockers.push(...findI18nBlockers({ translations, english: extractStrings(source), generated, onDisk }));

if (blockers.length) {
  console.log(`Launch check failed: ${blockers.length} blocker(s)\n`);
  for (const b of blockers) console.log(`  ${b}`);
  process.exit(1);
}
console.log('Launch check passed');
