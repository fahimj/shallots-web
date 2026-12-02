import { buildWhatsAppUrl, formatRfqMessage } from './whatsapp.js';
import { STRINGS } from './strings.js';

const FIELDS = ['name', 'company', 'email', 'phone', 'destination', 'product', 'volume', 'incoterm', 'notes', 'consent', 'language', '_gotcha'];
// Netlify Forms matches submissions to the form declared in the HTML by this name.
const FORM_NAME = 'rfq';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRfq(data, messages = STRINGS.en.errors) {
  const errors = {};
  if (!data.name?.trim()) errors.name = messages.name;
  if (!data.company?.trim()) errors.company = messages.company;
  if (!EMAIL_RE.test(data.email?.trim() ?? '')) errors.email = messages.email;

  const phone = (data.phone ?? '').trim();
  if (!/^\+\d{8,15}$/.test(phone.replace(/[\s\-()]/g, ''))) {
    errors.phone = messages.phone;
  }

  if (!data.destination?.trim()) errors.destination = messages.destination;
  if (!data.consent) errors.consent = messages.consent;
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

export async function submitRfq(data, { endpoint, fetchImpl = fetch, timeoutMs = 20_000, sendError = STRINGS.en.sendError }) {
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
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ 'form-name': FORM_NAME, ...fields, subject: `RFQ — ${data.company}` }).toString(),
        signal: controller.signal,
      }),
      timeout,
    ]);
    return res.ok ? { ok: true } : { ok: false, error: sendError };
  } catch {
    return { ok: false, error: sendError };
  } finally {
    clearTimeout(timer);
  }
}

function whatsAppHref(number, data, labels) {
  try {
    return buildWhatsAppUrl(number, formatRfqMessage(data, labels));
  } catch {
    return null;
  }
}

function setWhatsAppLink(link, href) {
  link.hidden = !href;
  if (href) link.href = href;
}

export function initRfqForm(form, { whatsappNumber, fetchImpl, timeoutMs, strings = STRINGS.en }) {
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
    const errors = validateRfq(data, strings.errors);
    showErrors(errors);
    if (Object.keys(errors).length) return;

    sending = true;
    button.disabled = true;
    button.textContent = strings.sending;
    failure.hidden = true;

    const options = { endpoint: form.action, sendError: strings.sendError };
    if (fetchImpl) options.fetchImpl = fetchImpl;
    if (timeoutMs) options.timeoutMs = timeoutMs;
    const result = await submitRfq(data, options);
    const waHref = whatsAppHref(whatsappNumber, data, strings.whatsapp);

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
