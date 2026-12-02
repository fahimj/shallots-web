import { STRINGS } from './strings.js';

export function buildWhatsAppUrl(number, message) {
  const digits = String(number).replace(/\D/g, '');
  if (digits.startsWith('0') || digits.length < 8 || digits.length > 15) {
    throw new Error('WhatsApp number must include country code');
  }
  const url = `https://wa.me/${digits}`;
  return message ? `${url}?text=${encodeURIComponent(message)}` : url;
}

export function formatRfqMessage(data, labels = STRINGS.en.whatsapp) {
  const lines = [labels.intro];
  if (data.product) lines.push(`${labels.product}: ${data.product}`);
  lines.push(
    `${labels.name}: ${data.name}`,
    `${labels.company}: ${data.company}`,
    `${labels.email}: ${data.email}`,
    `${labels.phone}: ${data.phone}`,
    `${labels.destination}: ${data.destination}`,
    `${labels.volume}: ${data.volume}`,
    `${labels.incoterm}: ${data.incoterm}`,
  );
  const notes = (data.notes ?? '').trim();
  if (notes) lines.push(`${labels.notes}: ${notes}`);
  return lines.join('\n');
}
