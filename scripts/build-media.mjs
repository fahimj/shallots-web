import { buildAll } from './media.mjs';

await buildAll({ srcDir: 'resources', outDir: 'site/assets/media' });
console.log('Media built into site/assets/media');
