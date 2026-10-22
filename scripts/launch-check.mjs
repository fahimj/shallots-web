import { JSDOM } from 'jsdom';

const EXTERNAL = /^(#|https?:|mailto:|tel:|data:)/;

function localUrls(document) {
  const urls = [];
  for (const el of document.querySelectorAll('[src], [href], [poster], [data-poster]')) {
    for (const attr of ['src', 'href', 'poster', 'data-poster']) {
      const value = el.getAttribute(attr);
      if (value) urls.push(value);
    }
  }
  for (const el of document.querySelectorAll('[srcset]')) {
    for (const candidate of el.getAttribute('srcset').split(',')) {
      urls.push(candidate.trim().split(/\s+/)[0]);
    }
  }
  return [...new Set(urls.filter(u => u && !EXTERNAL.test(u)))];
}

export function findLaunchBlockers(files, exists) {
  const blockers = [];

  for (const { path, content } of files) {
    content.split('\n').forEach((line, i) => {
      if (line.includes('TODO') || line.includes('data-todo')) blockers.push(`${path}:${i + 1} unconfirmed placeholder`);
      if (path.endsWith('.html') && line.includes('resources/')) blockers.push(`${path}:${i + 1} references resources/`);
    });
  }

  for (const { path, content } of files.filter(f => f.path.endsWith('.html'))) {
    const { document } = new JSDOM(content).window;
    for (const url of localUrls(document)) {
      if (!exists(url)) blockers.push(`${path} missing asset ${url}`);
    }
    // The lightbox image is filled by JS when a photo is opened.
    for (const img of document.querySelectorAll('img:not(.lightbox-img)')) {
      for (const attr of ['alt', 'width', 'height']) {
        if (!img.getAttribute(attr)?.trim()) blockers.push(`${path} img missing ${attr} (${img.getAttribute('src')})`);
      }
    }
  }

  return blockers;
}
