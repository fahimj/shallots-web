import { buildWhatsAppUrl, formatRfqMessage } from './whatsapp.js';

const FIELDS = ['name', 'company', 'email', 'phone', 'destination', 'grade', 'volume', 'incoterm', 'notes', 'consent', '_gotcha'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SEND_ERROR = "We couldn't send your request. Please try again, or send it to us on WhatsApp.";

export function validateRfq(data) {
  const errors = {};
  if (!data.name?.trim()) errors.name = 'Please enter your name.';
  if (!data.company?.trim()) errors.company = 'Please enter your company name.';
  if (!EMAIL_RE.test(data.email?.trim() ?? '')) errors.email = 'Please enter a valid business email.';

  const phone = (data.phone ?? '').trim();
  if (!/^\+\d{8,15}$/.test(phone.replace(/[\s\-()]/g, ''))) {
    errors.phone = 'Please include your country code, e.g. +60 12 345 6789.';
  }

  if (!data.destination?.trim()) errors.destination = 'Please enter your destination port.';
  if (!data.consent) errors.consent = 'Please confirm we may contact you.';
  return errors;
}

export function readRfqForm(form) {
  const data = {};
  for (const name of FIELDS) {
    const el = form.elements[name];
    if (!el) continue;
    data[name] = el.type === 'checkbox' ? el.checked : el.value.trim();
  }
  return data;
}

export async function submitRfq(data, { endpoint, fetchImpl = fetch, timeoutMs = 20_000 }) {
  if (data._gotcha) return { ok: true };

  const { _gotcha, ...fields } = data;
  const controller = new AbortController();
  let timer;
  // A stalled connection must still end in the error + WhatsApp fallback.
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error('timeout'));
    }, timeoutMs);
  });
  try {
    const res = await Promise.race([
      fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...fields, _subject: `RFQ — ${data.company}` }),
        signal: controller.signal,
      }),
      timeout,
    ]);
    return res.ok ? { ok: true } : { ok: false, error: SEND_ERROR };
  } catch {
    return { ok: false, error: SEND_ERROR };
  } finally {
    clearTimeout(timer);
  }
}

function whatsAppHref(number, data) {
  try {
    return buildWhatsAppUrl(number, formatRfqMessage(data));
  } catch {
    return null;
  }
}

function setWhatsAppLink(link, href) {
  link.hidden = !href;
  if (href) link.href = href;
}

export function initRfqForm(form, { whatsappNumber, fetchImpl, timeoutMs }) {
  // Native validation stays on for visitors without JS.
  form.noValidate = true;
  const button = form.querySelector('button[type=submit]');
  const label = button.textContent;
  const success = document.getElementById('rfq-success');
  const failure = document.getElementById('rfq-error');
  let sending = false;

  const showErrors = errors => {
    let first = null;
    for (const name of FIELDS) {
      const el = form.elements[name];
      const slot = document.getElementById(`${name}-error`);
      if (!el || !slot) continue;
      if (errors[name]) {
        el.setAttribute('aria-invalid', 'true');
        slot.textContent = errors[name];
        first ??= el;
      } else {
        el.removeAttribute('aria-invalid');
        slot.textContent = '';
      }
    }
    first?.focus();
  };

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;

    const data = readRfqForm(form);
    const errors = validateRfq(data);
    showErrors(errors);
    if (Object.keys(errors).length) return;

    sending = true;
    button.disabled = true;
    button.textContent = 'Sending…';
    failure.hidden = true;

    const options = { endpoint: form.action };
    if (fetchImpl) options.fetchImpl = fetchImpl;
    if (timeoutMs) options.timeoutMs = timeoutMs;
    const result = await submitRfq(data, options);
    const waHref = whatsAppHref(whatsappNumber, data);

    sending = false;
    button.disabled = false;
    button.textContent = label;

    if (result.ok) {
      form.hidden = true;
      setWhatsAppLink(success.querySelector('a.btn-wa'), waHref);
      success.hidden = false;
      success.focus?.();
    } else {
      failure.querySelector('.rfq-error-text').textContent = result.error;
      setWhatsAppLink(failure.querySelector('a.btn-wa'), waHref);
      failure.hidden = false;
    }
  });
}
