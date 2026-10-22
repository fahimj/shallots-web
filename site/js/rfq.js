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

export async function submitRfq(data, { endpoint, fetchImpl = fetch }) {
  if (data._gotcha) return { ok: true };

  const { _gotcha, ...fields } = data;
  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...fields, _subject: `RFQ — ${data.company}` }),
    });
    return res.ok ? { ok: true } : { ok: false, error: SEND_ERROR };
  } catch {
    return { ok: false, error: SEND_ERROR };
  }
}

export function initRfqForm(form, { whatsappNumber, fetchImpl }) {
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

    const fetchOpt = fetchImpl ? { fetchImpl } : {};
    const result = await submitRfq(data, { endpoint: form.action, ...fetchOpt });
    const waHref = buildWhatsAppUrl(whatsappNumber, formatRfqMessage(data));

    sending = false;
    button.disabled = false;
    button.textContent = label;

    if (result.ok) {
      form.hidden = true;
      success.querySelector('a.btn-wa').href = waHref;
      success.hidden = false;
      success.focus?.();
    } else {
      failure.querySelector('.rfq-error-text').textContent = result.error;
      failure.querySelector('a.btn-wa').href = waHref;
      failure.hidden = false;
    }
  });
}
