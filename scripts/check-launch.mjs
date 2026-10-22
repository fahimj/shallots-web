import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { findLaunchBlockers } from './launch-check.mjs';

const SITE = 'site';

function walk(dir, ext) {
  return readdirSync(path.join(SITE, dir), { withFileTypes: true }).flatMap(entry => {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(rel, ext);
    return rel.endsWith(ext) ? [rel] : [];
  });
}

const paths = ['index.html', ...walk('js', '.js'), ...walk('css', '.css'), 'robots.txt', 'sitemap.xml'];
const files = paths.map(p => ({ path: p, content: readFileSync(path.join(SITE, p), 'utf8') }));
const blockers = findLaunchBlockers(files, url => existsSync(path.join(SITE, decodeURI(url))));

if (blockers.length) {
  console.log(`Launch check failed: ${blockers.length} blocker(s)\n`);
  for (const b of blockers) console.log(`  ${b}`);
  process.exit(1);
}
console.log('Launch check passed');
