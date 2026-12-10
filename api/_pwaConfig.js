/**
 * Fecha límite de vigencia del ícono navideño:
 * 26 de diciembre de 2026 a las 00:00:00 hs (Argentina, UTC-3) => 03:00:00 UTC.
 */
export const CHRISTMAS_END_UTC_MS = Date.parse('2026-12-26T03:00:00.000Z');

export function isChristmasIconActive(nowMs = Date.now()) {
  return nowMs < CHRISTMAS_END_UTC_MS;
}

const CHRISTMAS_ICONS = [
  {
    src: '/logo-delfina-navidad-512.png',
    sizes: '512x512',
    type: 'image/png',
    purpose: 'any maskable'
  },
  {
    src: '/logo-delfina-navidad-192.png',
    sizes: '192x192',
    type: 'image/png',
    purpose: 'any maskable'
  },
  {
    src: '/logo-delfina-navidad-180.png',
    sizes: '180x180',
    type: 'image/png',
    purpose: 'any'
  }
];

const DEFAULT_ICONS = [
  {
    src: '/logo-delfina.png',
    sizes: '512x512',
    type: 'image/png',
    purpose: 'any'
  },
  {
    src: '/logo-delfina.png',
    sizes: '192x192',
    type: 'image/png',
    purpose: 'any'
  },
  {
    src: '/logo-delfina.png',
    sizes: '180x180',
    type: 'image/png',
    purpose: 'any'
  }
];

export function getManifestData(nowMs = Date.now()) {
  return {
    name: 'Delfina Concept Finance',
    short_name: 'Delfina',
    description: 'Gestión financiera y stock para Delfina Concept',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#f4258c',
    orientation: 'portrait',
    icons: isChristmasIconActive(nowMs) ? CHRISTMAS_ICONS : DEFAULT_ICONS
  };
}
