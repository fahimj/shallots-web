import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { IMAGES, VIDEOS } from './media-manifest.mjs';

const run = promisify(execFile);

export const WIDTHS = [480, 960, 1600];

// sharp drops all metadata (EXIF, GPS) unless withMetadata() is called.
function base(file, extract) {
  const img = sharp(file).rotate();
  return extract ? img.extract(extract) : img;
}

export async function processImage({ src, name, extract }, { srcDir, outDir }) {
  const file = path.join(srcDir, src);
  await mkdir(outDir, { recursive: true });

  const { info } = await base(file, extract).toBuffer({ resolveWithObject: true });
  const sourceWidth = info.width;
  // Breakpoints that fit, plus the native width so full-size viewing keeps every pixel.
  const widths = WIDTHS.filter(w => w <= sourceWidth);
  if (widths.at(-1) !== sourceWidth && sourceWidth < WIDTHS.at(-1)) widths.push(sourceWidth);

  let largest;
  for (const w of widths) {
    const resized = () => base(file, extract).resize({ width: w, withoutEnlargement: true });
    const prefix = path.join(outDir, `${name}-${w}`);
    await resized().avif({ quality: 55 }).toFile(`${prefix}.avif`);
    await resized().webp({ quality: 75 }).toFile(`${prefix}.webp`);
    largest = await resized().jpeg({ quality: 78, mozjpeg: true }).toFile(`${prefix}.jpg`);
  }

  return { name, width: largest.width, height: largest.height, widths };
}

export async function processVideo({ src, name, keepAudio }, { srcDir, outDir }) {
  const file = path.join(srcDir, src);
  await mkdir(outDir, { recursive: true });

  await run('ffmpeg', [
    '-y', '-loglevel', 'error', '-i', file,
    '-map_metadata', '-1',
    '-vf', "scale='min(720,iw)':-2",
    '-c:v', 'libx264', '-preset', 'slow', '-b:v', '1500k', '-maxrate', '2M', '-bufsize', '3M',
    '-movflags', '+faststart',
    ...(keepAudio ? ['-c:a', 'aac', '-b:a', '96k'] : ['-an']),
    path.join(outDir, `${name}.mp4`),
  ]);

  const tmp = await mkdtemp(path.join(tmpdir(), 'poster-'));
  try {
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '1', '-i', file, '-frames:v', '1', path.join(tmp, 'poster.jpg')]);
    const poster = await processImage({ src: 'poster.jpg', name: `${name}-poster` }, { srcDir: tmp, outDir });
    return { name, poster };
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

export async function buildAll({ srcDir, outDir }) {
  const dimensions = {};
  for (const entry of IMAGES) {
    const { width, height, widths } = await processImage(entry, { srcDir, outDir });
    dimensions[entry.name] = { width, height, widths };
  }
  for (const entry of VIDEOS) {
    const { poster } = await processVideo(entry, { srcDir, outDir });
    dimensions[poster.name] = { width: poster.width, height: poster.height, widths: poster.widths };
  }
  await writeFile(path.join(outDir, 'dimensions.json'), JSON.stringify(dimensions, null, 2) + '\n');
}

export async function buildOgImage({ src, outPath, extract }) {
  await base(src, extract)
    .resize({ width: 1200, height: 630, fit: 'cover', position: 'attention' })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(outPath);
}
