import { COLOR_CODES, COLOR_LABELS, inferColorHex, isLightColorHex } from './colors';

export const STOCK_SIZE_KEYS = ['s', 'm', 'l', 'xl'];

export function getSizedKeysFromStock(stockObj) {
    if (!stockObj || typeof stockObj !== 'object') return [];
    return Object.keys(stockObj).filter((key) => {
        const norm = String(key || '').trim().toLowerCase();
        return norm && norm !== 'unico' && norm !== 'único';
    });
}

export function isSingleSizeItem(item) {
    if (item?.stockMode === 'single') return true;
    if (item?.stockMode === 'sized') return false;
    return (
        typeof item?.stock?.unico === 'number' &&
        !getSizedKeysFromStock(item.stock).some((k) => (Number(item?.stock?.[k]) || 0) > 0)
    );
}

export function getItemTotalStock(item) {
    if (!item?.stock) return 0;
    if (isSingleSizeItem(item)) {
        return Math.max(0, Number(item.stock.unico) || 0);
    }
    return getSizedKeysFromStock(item.stock).reduce(
        (sum, k) => sum + Math.max(0, Number(item.stock[k]) || 0),
        0
    );
}

export function formatStockSizeLabel(sizeKey, allSizes = []) {
    const normalized = String(sizeKey || '').trim().toLowerCase();
    if (normalized === 'unico' || normalized === 'único') return 'Único';
    if (Array.isArray(allSizes) && allSizes.length > 0) {
        const matched = allSizes.find((s) => String(s?.id || '').trim().toLowerCase() === normalized);
        if (matched?.name) return matched.name;
    }
    return String(sizeKey || '').toUpperCase();
}

export function resolveItemSizeList(item, activeSizes = [], allSizes = []) {
    const list = [];
    const seen = new Set();

    const baseSizes = Array.isArray(activeSizes) && activeSizes.length > 0
        ? activeSizes
        : STOCK_SIZE_KEYS.map((id) => ({ id, name: id.toUpperCase() }));

    baseSizes.forEach((sz) => {
        const id = String(sz?.id || '').trim().toLowerCase();
        if (!id || id === 'unico' || id === 'único' || seen.has(id)) return;
        seen.add(id);
        list.push({ id, label: sz.name || id.toUpperCase() });
    });

    // Preservar talles desactivados si todavía tienen stock > 0 en el producto
    getSizedKeysFromStock(item?.stock).forEach((rawKey) => {
        const id = String(rawKey).trim().toLowerCase();
        const qty = Number(item?.stock?.[rawKey]) || 0;
        if (!id || seen.has(id) || qty <= 0) return;
        seen.add(id);
        list.push({ id, label: formatStockSizeLabel(id, allSizes) });
    });

    return list;
}

export function collectAllSizedKeys(stockItems = [], activeSizes = [], allSizes = []) {
    const list = [];
    const seen = new Set();

    const baseSizes = Array.isArray(activeSizes) && activeSizes.length > 0
        ? activeSizes
        : STOCK_SIZE_KEYS.map((id) => ({ id, name: id.toUpperCase() }));

    baseSizes.forEach((sz) => {
        const id = String(sz?.id || '').trim().toLowerCase();
        if (!id || id === 'unico' || id === 'único' || seen.has(id)) return;
        seen.add(id);
        list.push({ id, label: sz.name || id.toUpperCase() });
    });

    if (Array.isArray(stockItems)) {
        stockItems.forEach((item) => {
            if (isSingleSizeItem(item)) return;
            getSizedKeysFromStock(item?.stock).forEach((rawKey) => {
                const id = String(rawKey).trim().toLowerCase();
                const qty = Number(item?.stock?.[rawKey]) || 0;
                if (!id || seen.has(id) || qty <= 0) return;
                seen.add(id);
                list.push({ id, label: formatStockSizeLabel(id, allSizes) });
            });
        });
    }

    return list;
}

export function parseOptionalMoney(value) {
    if (value === '' || value === null || value === undefined) return null;
    const normalized = typeof value === 'string' ? value.trim().replace(',', '.') : value;
    if (normalized === '') return null;
    const num = Number(normalized);
    if (!Number.isFinite(num) || num < 0) return NaN;
    return num;
}

export function hasValidMoney(value) {
    return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export function normalizeStockKey(value) {
    return String(value || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ');
}

export function buildProductTypeAliases(productTypeId, productTypes = []) {
    const aliases = new Set();
    const addWithPluralVariants = (raw) => {
        const key = normalizeStockKey(raw);
        if (!key) return;
        aliases.add(key);
        if (key.endsWith('s') && key.length > 3) {
            aliases.add(key.slice(0, -1));
        } else if (key.length > 2) {
            aliases.add(`${key}s`);
        }
    };

    const normId = normalizeStockKey(productTypeId);
    addWithPluralVariants(productTypeId);

    const productTypeData = productTypes.find((p) => p.id === productTypeId);
    const normName = normalizeStockKey(productTypeData?.name);
    if (normName) {
        addWithPluralVariants(productTypeData.name);
    }

    // Alias histórico: "remera" fue renombrada a "Boxy fit" en Sala de Control
    const isRemeraFamily =
        normId === 'remera' ||
        normId === 'remeras' ||
        normName.includes('boxy') ||
        normName.includes('remera');
    if (isRemeraFamily) {
        aliases.add('remera');
        aliases.add('remeras');
        aliases.add('boxy fit');
        aliases.add('boxyfit');
    }

    return aliases;
}

export function resolveColorInfo(colorId, stockCategories = [], musculosaColors = []) {
    const safeId = colorId || 'sin_color';
    const normTarget = normalizeStockKey(safeId);
    const findMatch = (list) => list.find(
        (c) => c.id === safeId || normalizeStockKey(c.id) === normTarget || normalizeStockKey(c.name) === normTarget
    );
    const primary = findMatch(stockCategories);
    const secondary = findMatch(musculosaColors);
    const matched = primary || secondary;

    const canonicalId = matched?.id || safeId;
    const name =
        primary?.name ||
        secondary?.name ||
        COLOR_LABELS[canonicalId] ||
        COLOR_LABELS[safeId] ||
        (safeId === 'sin_color' ? 'Sin color' : safeId);

    const colorCodeClass = primary?.colorCode || secondary?.colorCode || '';
    const hex =
        primary?.hex ||
        secondary?.hex ||
        inferColorHex(canonicalId, colorCodeClass, name) ||
        inferColorHex(safeId, '', name) ||
        COLOR_CODES[canonicalId] ||
        COLOR_CODES[safeId] ||
        null;

    return {
        id: safeId,
        name,
        hex,
        colorCodeClass,
        isLight: isLightColorHex(hex)
    };
}

export function mergeColorOptions(musculosaColors = [], stockCategories = []) {
    const seen = new Set();
    const merged = [];

    const addOption = (opt) => {
        if (!opt?.id) return;
        const norm = normalizeStockKey(opt.id);
        if (seen.has(norm)) return;
        seen.add(norm);
        merged.push({ id: opt.id, name: opt.name || opt.id });
    };

    musculosaColors.forEach(addOption);
    stockCategories.forEach(addOption);

    return merged;
}

export function getAvailableUnitsForSize(stockItem, sizeKey) {
    if (!stockItem?.stock) return 0;
    if (isSingleSizeItem(stockItem)) {
        return Math.max(0, Number(stockItem.stock.unico) || 0);
    }
    if (!sizeKey) return getItemTotalStock(stockItem);
    const normSize = String(sizeKey).trim().toLowerCase();
    return Math.max(0, Number(stockItem.stock[normSize]) || 0);
}

export function findMatchingStockCandidates(
    stockList = [],
    product,
    productTypes = [],
    stockCategories = [],
    musculosaColors = []
) {
    if (!Array.isArray(stockList) || stockList.length === 0 || !product) return [];

    // 1. Prioridad absoluta: vínculo directo por stockId real
    if (product.stockId) {
        const directMatch = stockList.find((item) => item.id === product.stockId);
        if (directMatch) {
            return [{ item: directMatch, score: 100, matchType: 'id' }];
        }
    }

    // 2. Fallback inteligente por tipo de prenda + color (compatibilidad legacy)
    if (!product.productType || !product.musculosaColor) return [];

    const targetColorKeys = new Set();
    const addColorKey = (val) => {
        const k = normalizeStockKey(val);
        if (k) targetColorKeys.add(k);
    };

    addColorKey(product.musculosaColor);
    const resolvedSaleColor = resolveColorInfo(product.musculosaColor, stockCategories, musculosaColors);
    addColorKey(resolvedSaleColor.id);
    addColorKey(resolvedSaleColor.name);

    const productTypeData = productTypes.find((p) => p.id === product.productType);
    const exactTypeKeys = new Set(
        [normalizeStockKey(productTypeData?.name), normalizeStockKey(product.productType)].filter(Boolean)
    );
    const aliasTypeKeys = buildProductTypeAliases(product.productType, productTypes);

    const candidates = [];

    stockList.forEach((item) => {
        const itemColorKeys = new Set();
        const addItemColorKey = (val) => {
            const k = normalizeStockKey(val);
            if (k) itemColorKeys.add(k);
        };
        addItemColorKey(item.category);
        const resolvedItemColor = resolveColorInfo(item.category, stockCategories, musculosaColors);
        addItemColorKey(resolvedItemColor.id);
        addItemColorKey(resolvedItemColor.name);

        let colorMatches = false;
        for (const key of itemColorKeys) {
            if (targetColorKeys.has(key)) {
                colorMatches = true;
                break;
            }
        }
        if (!colorMatches) return;

        const normItemName = normalizeStockKey(item.name);
        let baseScore = 0;
        let matchType = '';

        if (item.productTypeId && item.productTypeId === product.productType) {
            baseScore = 90;
            matchType = 'productTypeId';
        } else if (exactTypeKeys.has(normItemName)) {
            baseScore = 80;
            matchType = 'exactName';
        } else if (aliasTypeKeys.has(normItemName)) {
            baseScore = 60;
            matchType = 'alias';
        } else {
            return;
        }

        // Desempate inteligente cuando hay múltiples colecciones del mismo producto/color
        const sizeUnits = getAvailableUnitsForSize(item, product.musculosaSize);
        const totalUnits = getItemTotalStock(item);
        const score = baseScore + (sizeUnits > 0 ? 10 : totalUnits > 0 ? 5 : 0);

        candidates.push({ item, score, matchType, sizeUnits, totalUnits });
    });

    candidates.sort((a, b) => b.score - a.score || b.sizeUnits - a.sizeUnits || b.totalUnits - a.totalUnits);
    return candidates;
}

export function findBestMatchingStock(
    stockList = [],
    product,
    productTypes = [],
    stockCategories = [],
    musculosaColors = []
) {
    return (
        findMatchingStockCandidates(stockList, product, productTypes, stockCategories, musculosaColors)[0]?.item ||
        null
    );
}

export function inferProductTypeIdFromStockItem(stockItem, productTypes = []) {
    if (!stockItem) return '';
    if (stockItem.productTypeId && productTypes.some((p) => p.id === stockItem.productTypeId)) {
        return stockItem.productTypeId;
    }

    const normName = normalizeStockKey(stockItem.name);
    const exactMatch = productTypes.find(
        (p) => normalizeStockKey(p.name) === normName || normalizeStockKey(p.id) === normName
    );
    if (exactMatch) return exactMatch.id;

    // Fallback para alias histórico ("remera" ↔ "boxy fit")
    const aliasMatch = productTypes.find((p) => {
        const aliases = buildProductTypeAliases(p.id, productTypes);
        return aliases.has(normName);
    });
    if (aliasMatch) return aliasMatch.id;

    return normName.replace(/\s+/g, '_');
}
