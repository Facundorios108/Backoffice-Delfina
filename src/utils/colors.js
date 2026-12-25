export const COLOR_CODES = {
    azul: '#3b82f6',
    blanco: '#f3f4f6',
    chocolate: '#7B3F00',
    gris_petroleo: '#374151',
    negro: '#000000',
    verde: '#22c55e'
};

export const COLOR_LABELS = {
    azul: 'Azul',
    blanco: 'Blanco',
    chocolate: 'Chocolate',
    gris_petroleo: 'Gris Petróleo',
    negro: 'Negro',
    verde: 'Verde'
};

export const COLOR_SHORT_LABELS = {
    azul: 'Azul',
    blanco: 'Blanco',
    chocolate: 'Choco',
    gris_petroleo: 'Gris',
    negro: 'Negro',
    verde: 'Verde'
};

export const COLOR_SWATCH_OPTIONS = [
    { code: 'bg-blue-500', hex: '#3b82f6', name: 'Azul' },
    { code: 'bg-white border border-gray-200', hex: '#f3f4f6', name: 'Blanco' },
    { code: 'bg-[#7B3F00]', hex: '#7B3F00', name: 'Chocolate' },
    { code: 'bg-gray-700', hex: '#374151', name: 'Gris Petróleo' },
    { code: 'bg-black', hex: '#000000', name: 'Negro' },
    { code: 'bg-green-600', hex: '#22c55e', name: 'Verde' },
    { code: 'bg-violet-500', hex: '#8b5cf6', name: 'Violeta' },
    { code: 'bg-purple-600', hex: '#9333ea', name: 'Púrpura' },
    { code: 'bg-pink-500', hex: '#ec4899', name: 'Rosa' },
    { code: 'bg-red-500', hex: '#ef4444', name: 'Rojo' },
    { code: 'bg-[#881337]', hex: '#881337', name: 'Bordó' },
    { code: 'bg-orange-500', hex: '#f97316', name: 'Naranja' },
    { code: 'bg-yellow-400', hex: '#eab308', name: 'Amarillo' },
    { code: 'bg-sky-400', hex: '#38bdf8', name: 'Celeste' },
    { code: 'bg-[#d6c7ae]', hex: '#d6c7ae', name: 'Beige' }
];

const TAILWIND_TO_HEX = {
    'bg-blue-500': '#3b82f6',
    'bg-white border border-gray-200': '#f3f4f6',
    'bg-white': '#f3f4f6',
    'bg-[#7B3F00]': '#7B3F00',
    'bg-gray-700': '#374151',
    'bg-black': '#000000',
    'bg-green-600': '#22c55e',
    'bg-green-500': '#22c55e',
    'bg-violet-500': '#8b5cf6',
    'bg-purple-600': '#9333ea',
    'bg-purple-500': '#a855f7',
    'bg-pink-500': '#ec4899',
    'bg-red-500': '#ef4444',
    'bg-[#881337]': '#881337',
    'bg-orange-500': '#f97316',
    'bg-yellow-500': '#eab308',
    'bg-yellow-400': '#eab308',
    'bg-sky-400': '#38bdf8',
    'bg-[#d6c7ae]': '#d6c7ae'
};

const SPANISH_COLOR_HEX = {
    azul: '#3b82f6',
    marino: '#1e3a8a',
    azul_marino: '#1e3a8a',
    celeste: '#38bdf8',
    blanco: '#f3f4f6',
    crudo: '#f5f0e6',
    chocolate: '#7B3F00',
    marron: '#7B3F00',
    cafe: '#6f4e37',
    gris: '#6b7280',
    gris_petroleo: '#374151',
    grafito: '#374151',
    negro: '#000000',
    verde: '#22c55e',
    verde_militar: '#4d5d53',
    oliva: '#6b7c3f',
    violeta: '#8b5cf6',
    lila: '#c084fc',
    lavanda: '#a78bfa',
    purpura: '#9333ea',
    morado: '#9333ea',
    rosa: '#ec4899',
    fucsia: '#d946ef',
    rojo: '#ef4444',
    bordo: '#881337',
    burgundy: '#881337',
    coral: '#fb7185',
    naranja: '#f97316',
    amarillo: '#eab308',
    mostaza: '#ca8a04',
    dorado: '#d4af37',
    beige: '#d6c7ae',
    crema: '#f5efe0',
    arena: '#d8c3a5',
    natural: '#ede6d6',
    turquesa: '#14b8a6',
    aqua: '#06b6d4',
    petroleo: '#0f4c5c'
};

function normalizeColorToken(value) {
    return String(value || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, '_');
}

export function inferColorHex(colorId, colorCodeClass = '', colorName = '') {
    if (colorId && COLOR_CODES[colorId]) return COLOR_CODES[colorId];

    if (colorCodeClass) {
        const trimmed = String(colorCodeClass).trim();
        if (TAILWIND_TO_HEX[trimmed]) return TAILWIND_TO_HEX[trimmed];
        const firstClass = trimmed.split(/\s+/)[0];
        if (TAILWIND_TO_HEX[firstClass]) return TAILWIND_TO_HEX[firstClass];
        const hexMatch = trimmed.match(/bg-\[(#[0-9a-fA-F]{3,8})\]/);
        if (hexMatch) return hexMatch[1];
    }

    const candidates = [normalizeColorToken(colorId), normalizeColorToken(colorName)].filter(Boolean);
    for (const token of candidates) {
        if (SPANISH_COLOR_HEX[token]) return SPANISH_COLOR_HEX[token];
    }
    for (const token of candidates) {
        const matchedEntry = Object.entries(SPANISH_COLOR_HEX).find(([k]) => token.includes(k));
        if (matchedEntry) return matchedEntry[1];
    }

    return null;
}

export function inferColorClass(colorId, hex = '', colorName = '') {
    const resolvedHex = (hex || inferColorHex(colorId, '', colorName) || '').toLowerCase();
    if (resolvedHex) {
        const swatch = COLOR_SWATCH_OPTIONS.find((opt) => opt.hex.toLowerCase() === resolvedHex);
        if (swatch) return swatch.code;
        return `bg-[${resolvedHex}]`;
    }
    return 'bg-pink-500';
}

export function isLightColorHex(hex) {
    if (!hex || typeof hex !== 'string') return false;
    const clean = hex.replace('#', '').trim();
    const expanded = clean.length === 3
        ? clean.split('').map((c) => c + c).join('')
        : clean;
    if (expanded.length !== 6) return false;
    const r = parseInt(expanded.slice(0, 2), 16);
    const g = parseInt(expanded.slice(2, 4), 16);
    const b = parseInt(expanded.slice(4, 6), 16);
    if ([r, g, b].some(Number.isNaN)) return false;
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.78;
}

export function getColorHex(colorId, fallback = '#cbd5e1') {
    return inferColorHex(colorId) || fallback;
}

export function getColorLabel(colorId, short = false) {
    const map = short ? COLOR_SHORT_LABELS : COLOR_LABELS;
    return map[colorId] || colorId || '';
}
