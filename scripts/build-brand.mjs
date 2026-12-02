// Builds the favicon and raster logos from the vector mark in site/assets/brand/logo-mark.svg.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const MARK = 'site/assets/brand/logo-mark.svg';
const svg = readFileSync(MARK, 'utf8');

// Square favicon: the mark centred in a 1500×1500 box, transparent so it works on light and dark tabs.
writeFileSync('site/favicon.svg', svg
  .replace('viewBox="40 40 1500 810"', 'viewBox="40 -305 1500 1500"')
  .replace(/ role="img" aria-label="[^"]*"/, ''));

const square = (size, pad, background) => sharp(Buffer.from(svg), { density: 300 })
  .resize(size - 2 * pad, size - 2 * pad, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .extend({ top: pad, bottom: pad, left: pad, right: pad, background })
  .flatten(background.alpha === 0 ? false : { background })
  .png();

// Organization logo for search engines: on white, as Google shows it.
await square(512, 48, { r: 255, g: 255, b: 255, alpha: 1 }).toFile('site/assets/brand/logo-512.png');
// iOS home-screen icon on the site's charcoal.
await square(180, 28, { r: 24, g: 24, b: 27, alpha: 1 }).toFile('site/apple-touch-icon.png');
console.log('Brand assets built');
