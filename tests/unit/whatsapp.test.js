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
    destination: 'Port Klang', grade: 'Grade A', volume: 'Trial 1×20ft', incoterm: 'FOB Tanjung Emas', notes: '  ',
  });
  expect(m.split('\n')).toEqual([
    'Hello Amanah Indo Trade, I would like a quotation.', 'Name: A', 'Company: B',
    'Email: a@b.co', 'Phone: +6591234567', 'Destination: Port Klang', 'Grade: Grade A',
    'Volume: Trial 1×20ft', 'Incoterm: FOB Tanjung Emas',
  ]);
});

test('formatRfqMessage includes notes when present', () => {
  const m = formatRfqMessage({
    name: 'A', company: 'B', email: 'a@b.co', phone: '+6591234567',
    destination: 'Port Klang', grade: 'Mixed', volume: 'Other', incoterm: 'CIF', notes: '10 kg sacks',
  });
  expect(m.split('\n').at(-1)).toBe('Notes: 10 kg sacks');
});
