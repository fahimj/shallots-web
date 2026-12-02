import { test, expect } from 'vitest';
import { buildWhatsAppUrl, formatRfqMessage } from '../../site/js/whatsapp.js';

test('strips formatting from number', () =>
  expect(buildWhatsAppUrl('+62 812-0000-0000')).toBe('https://wa.me/6281200000000'));

test('rejects local format', () =>
  expect(() => buildWhatsAppUrl('0812 0000 0000')).toThrow('country code'));

test('rejects too few digits', () =>
  expect(() => buildWhatsAppUrl('+62 812')).toThrow('country code'));

test('round-trips unicode and URL-special characters', () => {
  const msg = 'Company: 台灣農產 & Co. #1\nNotes: 50% mesh? yes';
  expect(new URL(buildWhatsAppUrl('6281200000000', msg)).searchParams.get('text')).toBe(msg);
});

test('formatRfqMessage omits empty notes', () => {
  const m = formatRfqMessage({
    name: 'A', company: 'B', email: 'a@b.co', phone: '+6591234567',
    destination: 'Port Klang', volume: 'Trial 1×20ft', incoterm: 'FOB Tanjung Emas', notes: '  ',
  });
  expect(m.split('\n')).toEqual([
    'Hello Mitra Amanah Export, I would like a quotation.', 'Name: A', 'Company: B',
    'Email: a@b.co', 'Phone: +6591234567', 'Destination: Port Klang',
    'Volume: Trial 1×20ft', 'Incoterm: FOB Tanjung Emas',
  ]);
});

test('formatRfqMessage includes notes when present', () => {
  const m = formatRfqMessage({
    name: 'A', company: 'B', email: 'a@b.co', phone: '+6591234567',
    destination: 'Port Klang', volume: 'Other', incoterm: 'CIF', notes: '10 kg sacks',
  });
  expect(m.split('\n').at(-1)).toBe('Notes: 10 kg sacks');
});

import { STRINGS, stringsFor } from '../../site/js/strings.js';

test('formatRfqMessage uses given labels', () => {
  const m = formatRfqMessage({
    name: 'A', company: 'B', email: 'a@b.co', phone: '+60123456789',
    destination: 'Port Klang', volume: 'Trial 1×20ft', incoterm: 'CIF', notes: 'x',
  }, STRINGS.ms.whatsapp);
  expect(m.split('\n')[0]).toBe(STRINGS.ms.whatsapp.intro);
  expect(m).toContain(`${STRINGS.ms.whatsapp.company}: B`);
  expect(m).toContain(`${STRINGS.ms.whatsapp.notes}: x`);
});

test('stringsFor falls back to English', () => expect(stringsFor('fr')).toBe(STRINGS.en));

test('every locale has the same string keys as English', () => {
  const shape = o => JSON.stringify(o, (k, v) => (typeof v === 'string' ? '' : v));
  for (const lang of ['id', 'ms']) expect(shape(STRINGS[lang])).toBe(shape(STRINGS.en));
});

test('translated strings differ from English', () => {
  for (const lang of ['id', 'ms']) {
    expect(STRINGS[lang].errors.name).not.toBe(STRINGS.en.errors.name);
    expect(STRINGS[lang].whatsapp.intro).not.toBe(STRINGS.en.whatsapp.intro);
  }
});

test('formatRfqMessage names the product after the intro when given', () => {
  const m = formatRfqMessage({
    product: 'Bima shallots', name: 'A', company: 'B', email: 'a@b.co', phone: '+60123456789',
    destination: 'Port Klang', volume: '1×40ft', incoterm: 'CIF', notes: '',
  });
  expect(m.split('\n').slice(0, 3)).toEqual([STRINGS.en.whatsapp.intro, 'Product: Bima shallots', 'Name: A']);
});
