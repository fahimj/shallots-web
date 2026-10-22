export function buildWhatsAppUrl(number, message) {
  const digits = String(number).replace(/\D/g, '');
  if (digits.startsWith('0') || digits.length < 8 || digits.length > 15) {
    throw new Error('WhatsApp number must include country code');
  }
  const url = `https://wa.me/${digits}`;
  return message ? `${url}?text=${encodeURIComponent(message)}` : url;
}

export function formatRfqMessage(data) {
  const lines = [
    'Hello Amanah Indo Trade, I would like a quotation.',
    `Name: ${data.name}`,
    `Company: ${data.company}`,
    `Email: ${data.email}`,
    `Phone: ${data.phone}`,
    `Destination: ${data.destination}`,
    `Grade: ${data.grade}`,
    `Volume: ${data.volume}`,
    `Incoterm: ${data.incoterm}`,
  ];
  const notes = (data.notes ?? '').trim();
  if (notes) lines.push(`Notes: ${notes}`);
  return lines.join('\n');
}
