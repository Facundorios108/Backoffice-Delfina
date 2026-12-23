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

export function getColorHex(colorId, fallback = '#cbd5e1') {
    return COLOR_CODES[colorId] || fallback;
}

export function getColorLabel(colorId, short = false) {
    const map = short ? COLOR_SHORT_LABELS : COLOR_LABELS;
    return map[colorId] || colorId || '';
}
