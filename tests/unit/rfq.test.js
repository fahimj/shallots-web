import { test, expect, vi, beforeEach, describe } from 'vitest';
import { validateRfq, readRfqForm, submitRfq, initRfqForm } from '../../site/js/rfq.js';
import { STRINGS } from '../../site/js/strings.js';

const valid = {
  name: 'Tan', company: 'Selayang Fresh', email: 'tan@selayang.my', phone: '+60 12-345 6789',
  destination: 'Port Klang', grade: 'Grade A', volume: 'Trial 1×20ft', incoterm: 'FOB Tanjung Emas',
  notes: '', consent: true, _gotcha: '',
};

describe('validateRfq', () => {
  test('valid data has no errors', () => expect(validateRfq(valid)).toEqual({}));

  test.each(['0812 3456 7890', '60123456789', '+60 12', '+1234567890123456'])('rejects phone %s', phone =>
    expect(validateRfq({ ...valid, phone }).phone).toBe('Please include your country code, e.g. +60 12 345 6789.'));

  test('accepts (65) style after +', () =>
    expect(validateRfq({ ...valid, phone: '+(65) 9123 4567' }).phone).toBeUndefined());

  test('requires consent', () =>
    expect(validateRfq({ ...valid, consent: false }).consent).toBe('Please confirm we may contact you.'));

  test('reports every missing required field with its message', () => {
    expect(validateRfq({ ...valid, name: ' ', company: '', email: 'nope', destination: '' })).toEqual({
      name: 'Please enter your name.',
      company: 'Please enter your company name.',
      email: 'Please enter a valid business email.',
      destination: 'Please enter your destination port.',
    });
  });
});

describe('submitRfq', () => {
  test('honeypot short-circuits', async () => {
    const fetchImpl = vi.fn();
    expect(await submitRfq({ ...valid, _gotcha: 'x' }, { endpoint: 'https://e', fetchImpl })).toEqual({ ok: true });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  test('non-2xx is a failure', async () =>
    expect((await submitRfq(valid, { endpoint: 'https://e', fetchImpl: async () => ({ ok: false, status: 500 }) })).ok).toBe(false));

  test('network error is a failure with the fallback message', async () => {
    const result = await submitRfq(valid, { endpoint: 'https://e', fetchImpl: async () => { throw new TypeError('net'); } });
    expect(result).toEqual({ ok: false, error: "We couldn't send your request. Please try again, or send it to us on WhatsApp." });
  });

  test('payload excludes _gotcha and is posted as JSON', async () => {
    const fetchImpl = vi.fn(async () => ({ ok: true }));
    expect(await submitRfq(valid, { endpoint: 'https://e', fetchImpl })).toEqual({ ok: true });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://e');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/json', Accept: 'application/json' });
    const body = JSON.parse(init.body);
    expect(body).not.toHaveProperty('_gotcha');
    expect(body._subject).toBe('RFQ — Selayang Fresh');
    expect(body.company).toBe('Selayang Fresh');
  });
});

const FORM = `
  <form id="rfq" action="https://formspree.io/f/test" method="POST" novalidate>
    <input name="name" aria-describedby="name-error"><p id="name-error"></p>
    <input name="company" aria-describedby="company-error"><p id="company-error"></p>
    <input name="email" aria-describedby="email-error"><p id="email-error"></p>
    <input name="phone" aria-describedby="phone-error"><p id="phone-error"></p>
    <input name="destination" aria-describedby="destination-error"><p id="destination-error"></p>
    <select name="grade"><option>Grade A</option></select>
    <select name="volume"><option>Trial 1×20ft</option></select>
    <select name="incoterm"><option>FOB Tanjung Emas</option></select>
    <textarea name="notes"></textarea>
    <input type="checkbox" name="consent" aria-describedby="consent-error"><p id="consent-error"></p>
    <input name="_gotcha">
    <button type="submit">Send request</button>
  </form>
  <div id="rfq-success" hidden><a class="btn-wa">WhatsApp</a></div>
  <div id="rfq-error" hidden><p class="rfq-error-text"></p><a class="btn-wa">WhatsApp</a></div>`;

describe('initRfqForm', () => {
  let form;
  const fill = data => {
    for (const [k, v] of Object.entries(data)) {
      const el = form.elements[k];
      if (!el) continue;
      if (el.type === 'checkbox') el.checked = v; else el.value = v;
    }
  };
  const submit = () => form.dispatchEvent(new Event('submit', { cancelable: true }));
  const flush = () => new Promise(r => setTimeout(r, 0));

  beforeEach(() => {
    document.body.innerHTML = FORM;
    form = document.getElementById('rfq');
  });

  test('readRfqForm trims strings and reads consent', () => {
    fill({ ...valid, name: '  Tan  ' });
    expect(readRfqForm(form)).toEqual({ ...valid, name: 'Tan' });
  });

  test('invalid submit focuses first invalid field and sets aria-invalid', () => {
    const fetchImpl = vi.fn();
    initRfqForm(form, { whatsappNumber: '6281200000000', fetchImpl });
    fill({ ...valid, company: '', phone: '0812' });
    submit();
    expect(form.elements.company.getAttribute('aria-invalid')).toBe('true');
    expect(form.elements.phone.getAttribute('aria-invalid')).toBe('true');
    expect(form.elements.name.hasAttribute('aria-invalid')).toBe(false);
    expect(document.getElementById('company-error').textContent).toBe('Please enter your company name.');
    expect(document.activeElement).toBe(form.elements.company);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  test('success hides form and offers WhatsApp with the enquiry', async () => {
    initRfqForm(form, { whatsappNumber: '6281200000000', fetchImpl: async () => ({ ok: true }) });
    fill(valid);
    submit();
    await flush();
    expect(form.hidden).toBe(true);
    const success = document.getElementById('rfq-success');
    expect(success.hidden).toBe(false);
    const text = new URL(success.querySelector('a.btn-wa').href).searchParams.get('text');
    expect(text).toContain('Company: Selayang Fresh');
  });

  test('failure keeps values, shows error, re-enables button', async () => {
    initRfqForm(form, { whatsappNumber: '6281200000000', fetchImpl: async () => ({ ok: false, status: 500 }) });
    fill(valid);
    submit();
    await flush();
    const error = document.getElementById('rfq-error');
    expect(error.hidden).toBe(false);
    expect(error.querySelector('.rfq-error-text').textContent).toContain("couldn't send");
    expect(error.querySelector('a.btn-wa').href).toContain('wa.me/6281200000000');
    expect(form.hidden).toBe(false);
    expect(form.elements.email.value).toBe('tan@selayang.my');
    expect(form.querySelector('button[type=submit]').disabled).toBe(false);
  });

  test('button disabled while in flight and a second submit does not resend', async () => {
    const fetchImpl = vi.fn(() => new Promise(() => {}));
    initRfqForm(form, { whatsappNumber: '6281200000000', fetchImpl });
    fill(valid);
    submit();
    const button = form.querySelector('button[type=submit]');
    expect(button.disabled).toBe(true);
    expect(button.textContent).toBe('Sending…');
    submit();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  test('fixing a field clears its error on resubmit', () => {
    initRfqForm(form, { whatsappNumber: '6281200000000', fetchImpl: () => new Promise(() => {}) });
    fill({ ...valid, company: '' });
    submit();
    fill({ company: 'Selayang Fresh' });
    submit();
    expect(form.elements.company.hasAttribute('aria-invalid')).toBe(false);
    expect(document.getElementById('company-error').textContent).toBe('');
  });
});

describe('review fixes', () => {
  test('a request that never answers times out as a failure', async () => {
    const result = await submitRfq(valid, { endpoint: 'https://e', fetchImpl: () => new Promise(() => {}), timeoutMs: 20 });
    expect(result).toEqual({ ok: false, error: "We couldn't send your request. Please try again, or send it to us on WhatsApp." });
  });

  test('a stalled request unlocks the form and shows the fallback', async () => {
    document.body.innerHTML = FORM;
    const form = document.getElementById('rfq');
    initRfqForm(form, { whatsappNumber: '6281200000000', fetchImpl: () => new Promise(() => {}), timeoutMs: 20 });
    for (const [k, v] of Object.entries(valid)) {
      const el = form.elements[k];
      if (el) { if (el.type === 'checkbox') el.checked = v; else el.value = v; }
    }
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise(r => setTimeout(r, 60));
    expect(document.getElementById('rfq-error').hidden).toBe(false);
    expect(form.querySelector('button[type=submit]').disabled).toBe(false);
  });

  test('a malformed business number does not lock the form after a successful send', async () => {
    document.body.innerHTML = FORM;
    const form = document.getElementById('rfq');
    initRfqForm(form, { whatsappNumber: '0812 0000 0000', fetchImpl: async () => ({ ok: true }) });
    for (const [k, v] of Object.entries(valid)) {
      const el = form.elements[k];
      if (el) { if (el.type === 'checkbox') el.checked = v; else el.value = v; }
    }
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise(r => setTimeout(r, 0));
    expect(document.getElementById('rfq-success').hidden).toBe(false);
    expect(form.querySelector('button[type=submit]').disabled).toBe(false);
  });

  test('initRfqForm turns off native validation only once JS is running', () => {
    document.body.innerHTML = FORM.replace(' novalidate', '');
    const form = document.getElementById('rfq');
    expect(form.noValidate).toBe(false);
    initRfqForm(form, { whatsappNumber: '6281200000000' });
    expect(form.noValidate).toBe(true);
  });
});

describe('localized strings', () => {
  test('validateRfq uses given messages', () =>
    expect(validateRfq({ ...valid, name: '' }, STRINGS.id.errors).name).toBe(STRINGS.id.errors.name));

  test('submitRfq returns given sendError on failure', async () => {
    const r = await submitRfq(valid, { endpoint: 'x', fetchImpl: async () => ({ ok: false }), sendError: 'GAGAL' });
    expect(r).toEqual({ ok: false, error: 'GAGAL' });
  });

  test('readRfqForm includes language', () => {
    document.body.innerHTML = FORM.replace('<input name="_gotcha">', '<input name="_gotcha"><input type="hidden" name="language" value="ms">');
    expect(readRfqForm(document.getElementById('rfq')).language).toBe('ms');
  });

  test('initRfqForm shows errors and sending label in the given language', () => {
    document.body.innerHTML = FORM;
    const form = document.getElementById('rfq');
    initRfqForm(form, { whatsappNumber: '6281200000000', fetchImpl: () => new Promise(() => {}), strings: STRINGS.ms });
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(document.getElementById('name-error').textContent).toBe(STRINGS.ms.errors.name);
    for (const [k, v] of Object.entries(valid)) {
      const el = form.elements[k];
      if (el) { if (el.type === 'checkbox') el.checked = v; else el.value = v; }
    }
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(form.querySelector('button[type=submit]').textContent).toBe(STRINGS.ms.sending);
  });
});
