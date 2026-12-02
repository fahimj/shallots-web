// Runtime UI strings, picked by <html lang>. Page copy lives in i18n/*.json.
export const STRINGS = {
  en: {
    errors: {
      name: 'Please enter your name.',
      company: 'Please enter your company name.',
      email: 'Please enter a valid business email.',
      phone: 'Please include your country code, e.g. +60 12 345 6789.',
      destination: 'Please enter your destination port.',
      consent: 'Please confirm we may contact you.',
    },
    sendError: "We couldn't send your request. Please try again, or send it to us on WhatsApp.",
    sending: 'Sending…',
    whatsapp: {
      intro: 'Hello Mitra Amanah Export, I would like a quotation.',
      name: 'Name',
      company: 'Company',
      email: 'Email',
      phone: 'Phone',
      destination: 'Destination',
      product: 'Product',
      volume: 'Volume',
      incoterm: 'Incoterm',
      notes: 'Notes',
    },
  },
  // TODO: native-speaker review (Indonesian)
  id: {
    errors: {
      name: 'Mohon masukkan nama Anda.',
      company: 'Mohon masukkan nama perusahaan Anda.',
      email: 'Mohon masukkan email bisnis yang valid.',
      phone: 'Mohon sertakan kode negara, misalnya +60 12 345 6789.',
      destination: 'Mohon masukkan pelabuhan tujuan Anda.',
      consent: 'Mohon konfirmasi bahwa kami boleh menghubungi Anda.',
    },
    sendError: 'Permintaan Anda gagal terkirim. Silakan coba lagi, atau kirimkan kepada kami lewat WhatsApp.',
    sending: 'Mengirim…',
    whatsapp: {
      intro: 'Halo Mitra Amanah Export, saya ingin meminta penawaran harga.',
      name: 'Nama',
      company: 'Perusahaan',
      email: 'Email',
      phone: 'Telepon',
      destination: 'Tujuan',
      product: 'Produk',
      volume: 'Volume',
      incoterm: 'Incoterm',
      notes: 'Catatan',
    },
  },
  // TODO: native-speaker review (Malaysian Malay)
  ms: {
    errors: {
      name: 'Sila masukkan nama anda.',
      company: 'Sila masukkan nama syarikat anda.',
      email: 'Sila masukkan e-mel perniagaan yang sah.',
      phone: 'Sila sertakan kod negara, contohnya +60 12 345 6789.',
      destination: 'Sila masukkan pelabuhan destinasi anda.',
      consent: 'Sila sahkan bahawa kami boleh menghubungi anda.',
    },
    sendError: 'Permintaan anda tidak dapat dihantar. Sila cuba lagi, atau hantarkannya kepada kami melalui WhatsApp.',
    sending: 'Menghantar…',
    whatsapp: {
      intro: 'Hai Mitra Amanah Export, saya ingin mendapatkan sebut harga.',
      name: 'Nama',
      company: 'Syarikat',
      email: 'E-mel',
      phone: 'Telefon',
      destination: 'Destinasi',
      product: 'Produk',
      volume: 'Isi padu',
      incoterm: 'Incoterm',
      notes: 'Catatan',
    },
  },
};

export const stringsFor = lang => STRINGS[lang] ?? STRINGS.en;
