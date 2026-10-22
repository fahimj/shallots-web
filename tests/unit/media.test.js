// @vitest-environment node
import { describe, test, expect, beforeAll, vi } from 'vitest';

// AVIF encoding is slow; keep these from flaking under load.
vi.setConfig({ testTimeout: 30_000 });
import { mkdtemp, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import { processImage, processVideo, buildOgImage } from '../../scripts/media.mjs';
import { IMAGES, VIDEOS } from '../../scripts/media-manifest.mjs';

let srcDir;
let outDir;

async function fixture(name, width, height, { exif = false } = {}) {
  let img = sharp({ create: { width, height, channels: 3, background: '#c00' } });
  if (exif) img = img.withMetadata({ exif: { IFD0: { Copyright: 'gps-test' } } });
  await writeFile(path.join(srcDir, name), await img.jpeg().toBuffer());
}

beforeAll(async () => {
  srcDir = await mkdtemp(path.join(tmpdir(), 'media-src-'));
  outDir = await mkdtemp(path.join(tmpdir(), 'media-out-'));
  await fixture('wide.jpg', 1000, 800, { exif: true });
  await fixture('narrow.jpg', 300, 200);
});

describe('processImage', () => {
  test('strips EXIF', async () => {
    const src = await sharp(path.join(srcDir, 'wide.jpg')).metadata();
    expect(src.exif).toBeDefined();
    await processImage({ src: 'wide.jpg', name: 'x' }, { srcDir, outDir });
    expect((await sharp(path.join(outDir, 'x-1000.jpg')).metadata()).exif).toBeUndefined();
  });

  test('skips breakpoints larger than source but keeps native width', async () => {
    const result = await processImage({ src: 'wide.jpg', name: 'w' }, { srcDir, outDir });
    expect(result.widths).toEqual([480, 960, 1000]);
    expect(result.width).toBe(1000);
    expect(existsSync(path.join(outDir, 'w-480.avif'))).toBe(true);
    expect(existsSync(path.join(outDir, 'w-1000.webp'))).toBe(true);
    expect(existsSync(path.join(outDir, 'w-1000.jpg'))).toBe(true);
    expect(existsSync(path.join(outDir, 'w-1600.jpg'))).toBe(false);
  });

  test('does not duplicate a source that matches a breakpoint', async () => {
    await fixture('exact.jpg', 960, 600);
    const result = await processImage({ src: 'exact.jpg', name: 'x960' }, { srcDir, outDir });
    expect(result.widths).toEqual([480, 960]);
  });

  test('handles narrow source', async () => {
    const result = await processImage({ src: 'narrow.jpg', name: 'n' }, { srcDir, outDir });
    expect(result.widths).toEqual([300]);
    expect(existsSync(path.join(outDir, 'n-300.jpg'))).toBe(true);
  });

  test('applies extract', async () => {
    const result = await processImage(
      { src: 'wide.jpg', name: 'e', extract: { left: 0, top: 100, width: 1000, height: 600 } },
      { srcDir, outDir },
    );
    expect([result.width, result.height]).toEqual([1000, 600]);
  });
});

test('manifest excludes generated images and media #13', () => {
  const all = [...IMAGES, ...VIDEOS];
  for (const { src } of all) {
    expect(src).not.toContain('generated/');
    expect(src).not.toContain('09.48.28');
  }
  const names = all.map(e => e.name);
  expect(new Set(names).size).toBe(names.length);
});

test('buildOgImage outputs 1200x630', async () => {
  const outPath = path.join(outDir, 'og.jpg');
  await buildOgImage({ src: path.join(srcDir, 'wide.jpg'), outPath });
  const meta = await sharp(outPath).metadata();
  expect([meta.width, meta.height]).toEqual([1200, 630]);
  expect(meta.exif).toBeUndefined();
});

test('processVideo strips location metadata', async () => {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=size=320x240:rate=10:duration=2',
    '-metadata', 'location=+12.3400+056.7800/', '-metadata', 'com.apple.quicktime.location.ISO6709=+12.3400+056.7800/',
    '-c:v', 'libx264', path.join(srcDir, 'geo.mp4')]);
  const tags = file => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format_tags', '-of', 'json', file]))
    .format.tags ?? {};
  expect(JSON.stringify(tags(path.join(srcDir, 'geo.mp4')))).toContain('12.34');
  await processVideo({ src: 'geo.mp4', name: 'geo', keepAudio: false }, { srcDir, outDir });
  expect(JSON.stringify(tags(path.join(outDir, 'geo.mp4')))).not.toContain('12.34');
});
