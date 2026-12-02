import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PAGES, extractAll, generateFiles } from './i18n.mjs';

const SITE = 'site';
const I18N = 'i18n';

const sorted = obj => Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));
const writeJson = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);

const sources = Object.fromEntries(PAGES.map(page => [page, readFileSync(path.join(SITE, page, 'index.html'), 'utf8')]));
const english = sorted(extractAll(sources));
mkdirSync(I18N, { recursive: true });
writeJson(path.join(I18N, 'en.json'), { _status: 'source', strings: english });

// `npm run i18n -- --mark-translated id` records the current English as the
// source of every id string, after a translator has brought them up to date.
const markIndex = process.argv.indexOf('--mark-translated');
const marked = markIndex === -1 ? null : process.argv[markIndex + 1];

const translations = {};
for (const code of ['id', 'ms']) {
  const file = path.join(I18N, `${code}.json`);
  // A new language starts as a copy of the English for translators to overwrite.
  if (!existsSync(file)) writeJson(file, { _status: 'draft', strings: english, source: english });
  const translation = JSON.parse(readFileSync(file, 'utf8'));
  if (code === marked) writeJson(file, { ...translation, source: english });
  translations[code] = translation.strings;
}

for (const { path: rel, content } of generateFiles(sources, translations)) {
  const out = path.join(SITE, rel);
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, content);
  console.log(`wrote ${out}`);
}
