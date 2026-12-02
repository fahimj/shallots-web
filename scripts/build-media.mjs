import { buildAll, buildOgImage } from './media.mjs';
import { IMAGES } from './media-manifest.mjs';

const hero = IMAGES.find(i => i.name === 'hero-dispatch-truck');

await buildAll({ srcDir: 'resources', outDir: 'site/assets/media' });
await buildOgImage({
  src: `resources/${hero.src}`,
  extract: hero.extract,
  outPath: 'site/assets/media/og-image.jpg',
});
console.log('Media built into site/assets/media');
