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
  // Only the file matters for existence: drop #fragments and ?queries.
  return [...new Set(urls.filter(u => u && !EXTERNAL.test(u)).map(u => u.split(/[?#]/)[0]).filter(Boolean))];
}

function whatsappNumber(files) {
  const config = files.find(f => f.path.endsWith('config.js'));
  return config?.content.match(/WHATSAPP_NUMBER\s*=\s*['"]([^'"]*)['"]/)?.[1];
}

export function findLaunchBlockers(files, exists) {
  const blockers = [];
  const number = whatsappNumber(files);

  if (number !== undefined && !/^[1-9]\d{7,14}$/.test(number)) {
    blockers.push('js/config.js invalid WHATSAPP_NUMBER (needs country code, 8–15 digits)');
  }

  for (const { path, content } of files) {
    content.split('\n').forEach((line, i) => {
      const at = `${path}:${i + 1}`;
      if (line.includes('TODO') || line.includes('data-todo')) blockers.push(`${at} unconfirmed placeholder`);
      if (line.includes('example.com')) blockers.push(`${at} placeholder domain example.com`);
      if (path.endsWith('.html') && line.includes('resources/')) blockers.push(`${at} references resources/`);
      if (number && [...line.matchAll(/wa\.me\/(\d+)/g)].some(m => m[1] !== number)) {
        blockers.push(`${at} WhatsApp link does not match WHATSAPP_NUMBER`);
      }
    });
  }

  for (const { path, content } of files.filter(f => f.path.endsWith('.html'))) {
    const { document } = new JSDOM(content).window;
    for (const url of localUrls(document)) {
      if (!exists(url, path)) blockers.push(`${path} missing asset ${url}`);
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

export function findI18nBlockers({ translations, english, generated, onDisk }) {
  const blockers = [];
  for (const [code, { _status, source = {} }] of Object.entries(translations)) {
    if (_status !== 'reviewed') blockers.push(`i18n/${code}.json not reviewed by a native speaker (_status: "${_status}")`);
    for (const [key, text] of Object.entries(english)) {
      if (source[key] !== text) blockers.push(`i18n/${code}.json "${key}" changed in English since it was translated`);
    }
  }
  for (const { path, content } of generated) {
    if (onDisk(path) !== content) blockers.push(`site/${path} is out of date — run npm run i18n`);
  }
  return blockers;
}
