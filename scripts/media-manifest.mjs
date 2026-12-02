// Source → published name map from spec §2.4. Media #13 (WhatsApp status
// screenshot) is deliberately excluded; nothing from resources/generated/.

export const IMAGES = [
  { src: 'WhatsApp Image 2026-08-08 at 14.03.28.jpeg', name: 'packing-mesh-hand' },
  {
    src: 'WhatsApp Image 2026-10-21 at 09.49.54.jpeg',
    name: 'hero-dispatch-truck',
    // Landscape band across the stacked sacks and the pickup bed; drops the roof/foliage and the road.
    extract: { left: 0, top: 330, width: 720, height: 450 },
  },
  { src: 'WhatsApp Image 2026-08-08 at 14.04.08.jpeg', name: 'curing-hanging-bunches' },
  { src: 'WhatsApp Image 2026-08-08 at 14.04.09 (1).jpeg', name: 'curing-handful-1' },
  { src: 'WhatsApp Image 2026-08-08 at 14.04.09 (2).jpeg', name: 'curing-handful-2' },
  { src: 'WhatsApp Image 2026-08-08 at 14.04.09.jpeg', name: 'size-reference-cap' },
  { src: 'WhatsApp Image 2026-12-02 at 15.00.19 (1).jpeg', name: 'size-caliper-closeup' },
  { src: 'WhatsApp Image 2026-12-02 at 15.00.19.jpeg', name: 'size-caliper-bunch' },
  { src: 'WhatsApp Image 2026-12-02 at 15.00.20.jpeg', name: 'curing-bunch-floor' },
  { src: 'WhatsApp Image 2026-08-08 at 18.46.38.jpeg', name: 'packing-white-mesh' },
  { src: 'WhatsApp Image 2026-08-08 at 18.47.39.jpeg', name: 'product-closeup-bowl' },
  { src: 'WhatsApp Image 2026-08-08 at 18.48.41.jpeg', name: 'grading-red-crate' },
  { src: 'WhatsApp Image 2026-10-13 at 07.48.38.jpeg', name: 'grading-handful-night' },
  { src: 'WhatsApp Image 2026-10-13 at 08.10.16.jpeg', name: 'warehouse-curing-pile' },
  { src: 'WhatsApp Image 2026-10-21 at 09.47.54.jpeg', name: 'warehouse-floor' },
  { src: 'WhatsApp Image 2026-10-21 at 09.48.29.jpeg', name: 'grading-handful-2' },
  { src: 'WhatsApp Image 2026-10-21 at 09.49.54.jpeg', name: 'dispatch-truck-sacks' },
  { src: 'WhatsApp Image 2026-10-21 at 09.52.03.jpeg', name: 'harvest-bunch-sunset' },
  { src: 'WhatsApp Image 2026-10-21 at 09.52.04.jpeg', name: 'field-harvest-green' },
  // From blackcincau.com (our Black Cincau export site); originals kept in resources/blackcincau/.
  { src: 'blackcincau/hero-1.0xmp4ucj_ms47.jpg', name: 'cincau-drying-field' },
];

export const VIDEOS = [
  { src: 'WhatsApp Video 2026-10-13 at 07.47.16.mp4', name: 'field-irrigation-1', keepAudio: false },
  { src: 'WhatsApp Video 2026-10-13 at 07.48.39.mp4', name: 'curing-pile', keepAudio: true },
  { src: 'WhatsApp Video 2026-10-21 at 09.49.54.mp4', name: 'packed-sacks', keepAudio: true },
  { src: 'WhatsApp Video 2026-10-21 at 09.51.02.mp4', name: 'field-irrigation-2', keepAudio: false },
];
