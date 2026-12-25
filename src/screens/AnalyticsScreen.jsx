import React, { useState, useMemo, useRef } from 'react';
import AppIcon from '../components/AppIcon';
import { useSettings } from '../context/SettingsContext';
import { parseLocalDate } from '../utils/dates';
import {
    isSingleSizeItem,
    getItemTotalStock,
    hasValidMoney,
    formatStockSizeLabel,
    resolveColorInfo,
    normalizeStockKey,
    getSizedKeysFromStock,
    resolveItemSizeList
} from '../utils/stock';

const DATE_RANGE_OPTIONS = [
    { id: 'month', label: 'Este mes', subtitle: 'Mes en curso' },
    { id: 'year', label: 'Este año', subtitle: 'Año en curso' },
    { id: 'all', label: 'Todo', subtitle: 'Total histórico' },
    { id: 'custom', label: 'Personalizado', subtitle: 'Rango personalizado' }
];

const DESIGN_COLOR_PALETTE = {
    aceitunas: '#22c55e',
    concha_de_mar: '#06b6d4',
    libelula: '#f97316',
    limon: '#eab308',
    medusa: '#8b5cf6',
    ojo_negro: '#1f2937',
    pimiento: '#ef4444',
    saturno_azul: '#3b82f6',
    saturno_dorado: '#fbbf24',
    otro: '#64748b'
};

const FALLBACK_CHART_COLORS = [
    '#ec4899', '#14b8a6', '#f59e0b', '#6366f1', '#10b981',
    '#f43f5e', '#0ea5e9', '#a855f7', '#84cc16', '#64748b'
];

const CATEGORY_COLORS = {
    musculosas: '#f59e0b',
    remeras: '#10b981',
    manga_corta: '#ec4899',
    merceria: '#8b5cf6',
    logistica: '#06b6d4',
    marketing: '#f43f5e',
    online: '#3b82f6'
};

const PAYMENT_METHOD_STYLES = {
    transferencia: {
        bg: 'bg-blue-50',
        border: 'border-blue-200',
        iconBg: 'bg-blue-500',
        title: 'text-blue-700',
        sub: 'text-blue-600/90',
        amount: 'text-blue-800',
        icon: 'account_balance'
    },
    efectivo: {
        bg: 'bg-emerald-50',
        border: 'border-emerald-200',
        iconBg: 'bg-emerald-500',
        title: 'text-emerald-700',
        sub: 'text-emerald-600/90',
        amount: 'text-emerald-800',
        icon: 'payments'
    },
    tarjeta: {
        bg: 'bg-purple-50',
        border: 'border-purple-200',
        iconBg: 'bg-purple-500',
        title: 'text-purple-700',
        sub: 'text-purple-600/90',
        amount: 'text-purple-800',
        icon: 'credit_card'
    }
};

const DEFAULT_PAYMENT_STYLE = {
    bg: 'bg-gray-50',
    border: 'border-gray-200',
    iconBg: 'bg-gray-600',
    title: 'text-text-main',
    sub: 'text-text-muted',
    amount: 'text-text-main',
    icon: 'payments'
};

function getColorFromPalette(key, index = 0) {
    return DESIGN_COLOR_PALETTE[key] || FALLBACK_CHART_COLORS[index % FALLBACK_CHART_COLORS.length];
}

function getCategoryColor(catId, index = 0) {
    return CATEGORY_COLORS[catId] || FALLBACK_CHART_COLORS[index % FALLBACK_CHART_COLORS.length];
}

function AnalyticsScreen({ onClose, transactions, stockItems }) {
    const {
        productTypes,
        paymentMethods,
        musculosaSizes,
        allProductTypes,
        allMusculosaDesigns,
        allMusculosaSizes,
        allPaymentMethods,
        allTransactionCategories,
        allColors
    } = useSettings();
    const stockCategories = allColors;
    const musculosaColors = allColors;

    const scrollRef = useRef(null);
    const [dateRange, setDateRange] = useState('all');
    const [customRange, setCustomRange] = useState({ start: '', end: '' });
    const [analyticsProductType, setAnalyticsProductType] = useState('all');
    const [stockProductType, setStockProductType] = useState('all');

    const activeRangeMeta = DATE_RANGE_OPTIONS.find((opt) => opt.id === dateRange) || DATE_RANGE_OPTIONS[2];

    const activeRangeSubtitle = useMemo(() => {
        if (dateRange === 'custom') {
            if (customRange.start && customRange.end) {
                return `${customRange.start} a ${customRange.end}`;
            }
            if (customRange.start) return `Desde ${customRange.start}`;
            if (customRange.end) return `Hasta ${customRange.end}`;
            return 'Elegí fechas';
        }
        return activeRangeMeta.subtitle;
    }, [dateRange, customRange, activeRangeMeta]);

    const scopedTransactions = useMemo(() => {
        if (dateRange === 'all') return transactions;
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        let customStart = null;
        let customEnd = null;
        if (dateRange === 'custom') {
            if (customRange.start) {
                const parsedStart = parseLocalDate(customRange.start);
                if (parsedStart) {
                    parsedStart.setHours(0, 0, 0, 0);
                    customStart = parsedStart.getTime();
                }
            }
            if (customRange.end) {
                const parsedEnd = parseLocalDate(customRange.end);
                if (parsedEnd) {
                    parsedEnd.setHours(23, 59, 59, 999);
                    customEnd = parsedEnd.getTime();
                }
            }
        }

        return transactions.filter((tx) => {
            const txDate = parseLocalDate(tx.fullDate, tx.createdAt);
            if (!txDate) return false;
            if (dateRange === 'month') {
                return txDate.getFullYear() === currentYear && txDate.getMonth() === currentMonth;
            }
            if (dateRange === 'year') {
                return txDate.getFullYear() === currentYear;
            }
            if (dateRange === 'custom') {
                const txTime = txDate.getTime();
                if (customStart !== null && txTime < customStart) return false;
                if (customEnd !== null && txTime > customEnd) return false;
                return true;
            }
            return true;
        });
    }, [transactions, dateRange, customRange]);

    const monthlyComparison = useMemo(() => {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const previousMonth = currentMonth === 0 ? 11 : currentMonth - 1;
        const previousYear = currentMonth === 0 ? currentYear - 1 : currentYear;

        let currentMonthIncome = 0;
        let currentMonthExpense = 0;
        let previousMonthIncome = 0;
        let previousMonthExpense = 0;

        transactions.forEach((tx) => {
            const amount = parseFloat(tx.amount) || 0;
            const txDate = parseLocalDate(tx.fullDate, tx.createdAt);
            if (!txDate) return;
            const txMonth = txDate.getMonth();
            const txYear = txDate.getFullYear();

            if (tx.type === 'income') {
                if (txYear === currentYear && txMonth === currentMonth) currentMonthIncome += amount;
                else if (txYear === previousYear && txMonth === previousMonth) previousMonthIncome += amount;
            } else {
                if (txYear === currentYear && txMonth === currentMonth) currentMonthExpense += amount;
                else if (txYear === previousYear && txMonth === previousMonth) previousMonthExpense += amount;
            }
        });

        return { currentMonthIncome, currentMonthExpense, previousMonthIncome, previousMonthExpense };
    }, [transactions]);

    const productTypeLabelMap = useMemo(() => {
        const map = {};
        allProductTypes.forEach((pt) => {
            if (pt?.id) map[pt.id] = pt.name || pt.id;
        });
        return map;
    }, [allProductTypes]);

    const analyticsData = useMemo(() => {
        let totalIncome = 0;
        let totalExpense = 0;
        const soldByProduct = {};
        const designCountsByProduct = { all: {} };
        const colorCountsByProduct = { all: {} };
        const sizeCountsByProduct = { all: {} };
        const paymentMethodStats = {};
        const expenseByCategory = {};

        // Inicializar tipos conocidos de Sala de Control
        productTypes.forEach((pt) => {
            if (!pt?.id) return;
            soldByProduct[pt.id] = 0;
            designCountsByProduct[pt.id] = {};
            colorCountsByProduct[pt.id] = {};
            sizeCountsByProduct[pt.id] = {};
        });

        // Inicializar métodos de pago conocidos de Sala de Control
        paymentMethods.forEach((pm) => {
            if (!pm?.id) return;
            paymentMethodStats[pm.id] = {
                id: pm.id,
                name: pm.name || pm.id,
                icon: pm.icon || PAYMENT_METHOD_STYLES[pm.id]?.icon || 'payments',
                incomeCount: 0,
                expenseCount: 0,
                incomeAmount: 0
            };
        });

        const ensureProductBucket = (typeKey) => {
            if (soldByProduct[typeKey] === undefined) soldByProduct[typeKey] = 0;
            if (!designCountsByProduct[typeKey]) designCountsByProduct[typeKey] = {};
            if (!colorCountsByProduct[typeKey]) colorCountsByProduct[typeKey] = {};
            if (!sizeCountsByProduct[typeKey]) sizeCountsByProduct[typeKey] = {};
        };

        const ensurePaymentBucket = (methodId) => {
            if (!paymentMethodStats[methodId]) {
                paymentMethodStats[methodId] = {
                    id: methodId,
                    name: allPaymentMethods.find((m) => m.id === methodId)?.name || methodId,
                    icon: PAYMENT_METHOD_STYLES[methodId]?.icon || 'payments',
                    incomeCount: 0,
                    expenseCount: 0,
                    incomeAmount: 0
                };
            }
            return paymentMethodStats[methodId];
        };

        const incrementMap = (obj, key, delta = 1) => {
            if (!obj || !key) return;
            obj[key] = (obj[key] || 0) + delta;
        };

        scopedTransactions.forEach((tx) => {
            const amount = parseFloat(tx.amount) || 0;
            const method = tx.paymentMethod || 'transferencia';
            const pmBucket = ensurePaymentBucket(method);

            if (tx.type === 'income') {
                totalIncome += amount;
                pmBucket.incomeCount += 1;
                pmBucket.incomeAmount += amount;
            } else {
                totalExpense += amount;
                pmBucket.expenseCount += 1;
                const expCat = tx.category || 'sin_categoria';
                expenseByCategory[expCat] = (expenseByCategory[expCat] || 0) + amount;
            }

            // Analizar prendas vendidas (online + ventas directas con deductStock)
            const hasStructuredProducts =
                tx.type === 'income' &&
                (tx.category === 'online' || tx.deductStock === true) &&
                (Array.isArray(tx.products) || Boolean(tx.productType));

            if (hasStructuredProducts) {
                const productsArray = Array.isArray(tx.products) && tx.products.length > 0
                    ? tx.products
                    : (tx.productType ? [{
                        productType: tx.productType,
                        musculosaDesign: tx.musculosaDesign,
                        musculosaColor: tx.musculosaColor,
                        musculosaSize: tx.musculosaSize
                    }] : []);

                productsArray.forEach((product) => {
                    const typeKey = product.productType || 'otro_producto';
                    ensureProductBucket(typeKey);
                    soldByProduct[typeKey] += 1;

                    if (product.musculosaDesign) {
                        incrementMap(designCountsByProduct[typeKey], product.musculosaDesign);
                        incrementMap(designCountsByProduct.all, product.musculosaDesign);
                    }

                    if (product.musculosaColor) {
                        incrementMap(colorCountsByProduct[typeKey], product.musculosaColor);
                        incrementMap(colorCountsByProduct.all, product.musculosaColor);
                    }

                    if (product.musculosaSize) {
                        const normSize = String(product.musculosaSize).trim().toLowerCase();
                        incrementMap(sizeCountsByProduct[typeKey], normSize);
                        incrementMap(sizeCountsByProduct.all, normSize);
                    }
                });
            } else if (tx.type === 'income') {
                // Compatibilidad histórica para ventas presenciales sin array products
                const qty = tx.quantity ? Number(tx.quantity) : 1;
                if (tx.category === 'musculosas') {
                    ensureProductBucket('musculosa');
                    soldByProduct.musculosa += qty;
                } else if (tx.category === 'remeras') {
                    ensureProductBucket('remera');
                    soldByProduct.remera += qty;
                } else if (tx.category === 'manga_corta') {
                    ensureProductBucket('manga_corta');
                    soldByProduct.manga_corta += qty;
                } else if (tx.title && tx.title.toLowerCase().includes('venta')) {
                    const lowerTitle = normalizeStockKey(tx.title);
                    if (lowerTitle.includes('musculosa')) {
                        ensureProductBucket('musculosa');
                        soldByProduct.musculosa += qty;
                    } else if (lowerTitle.includes('manga corta')) {
                        ensureProductBucket('manga_corta');
                        soldByProduct.manga_corta += qty;
                    } else if (lowerTitle.includes('remera') || lowerTitle.includes('boxy fit')) {
                        ensureProductBucket('remera');
                        soldByProduct.remera += qty;
                    }
                }
            }
        });

        const balance = totalIncome - totalExpense;
        const soldEntries = Object.entries(soldByProduct)
            .map(([id, count]) => ({
                id,
                label: productTypeLabelMap[id] || (id === 'otro_producto' ? 'Otros' : id),
                count
            }))
            .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es'));

        const paymentEntries = Object.values(paymentMethodStats).filter(
            (pm) => pm.incomeCount > 0 || pm.expenseCount > 0 || paymentMethods.some((m) => m.id === pm.id)
        );

        const expenseEntries = Object.entries(expenseByCategory)
            .filter(([, amount]) => amount > 0)
            .sort((a, b) => b[1] - a[1])
            .map(([catId, amount], idx) => {
                const catName =
                    allTransactionCategories.find((c) => c.id === catId)?.name ||
                    (catId === 'sin_categoria' ? 'Sin categoría' : catId);
                return {
                    id: catId,
                    label: catName,
                    amount,
                    color: getCategoryColor(catId, idx)
                };
            });

        return {
            totalIncome,
            totalExpense,
            balance,
            soldEntries,
            designCountsByProduct,
            colorCountsByProduct,
            sizeCountsByProduct,
            paymentEntries,
            expenseEntries,
            ...monthlyComparison
        };
    }, [scopedTransactions, monthlyComparison, productTypes, productTypeLabelMap, paymentMethods, allPaymentMethods, allTransactionCategories]);

    const analyticsProductTabs = useMemo(() => {
        const tabs = [{ id: 'all', label: 'Todas' }];
        const seen = new Set(['all']);
        analyticsData.soldEntries.forEach((entry) => {
            if (seen.has(entry.id)) return;
            seen.add(entry.id);
            tabs.push({ id: entry.id, label: entry.label });
        });
        return tabs;
    }, [analyticsData.soldEntries]);

    const activeAnalyticsProductType = analyticsProductTabs.some((t) => t.id === analyticsProductType)
        ? analyticsProductType
        : 'all';

    const activeAnalyticsProductLabel =
        analyticsProductTabs.find((t) => t.id === activeAnalyticsProductType)?.label || 'Todas';

    const pieData = useMemo(() => {
        const designCounts = analyticsData.designCountsByProduct?.[activeAnalyticsProductType] || {};
        const entries = Object.entries(designCounts).filter(([, count]) => count > 0);
        const total = entries.reduce((sum, [, count]) => sum + count, 0);
        if (total === 0) return [];

        entries.sort((a, b) => b[1] - a[1]);

        let currentAngle = 0;
        return entries.map(([design, count], idx) => {
            const percentage = (count / total) * 100;
            const angle = (count / total) * 360;
            const label =
                allMusculosaDesigns.find((d) => d.id === design)?.name ||
                (design === 'otro' ? 'Otro' : design.replace(/_/g, ' '));
            const slice = {
                design,
                label,
                count,
                percentage,
                color: getColorFromPalette(design, idx),
                startAngle: currentAngle,
                endAngle: currentAngle + angle
            };
            currentAngle += angle;
            return slice;
        });
    }, [analyticsData.designCountsByProduct, activeAnalyticsProductType, allMusculosaDesigns]);

    const activeColorEntries = useMemo(() => {
        const raw = analyticsData.colorCountsByProduct?.[activeAnalyticsProductType] || {};
        return Object.entries(raw)
            .filter(([, count]) => count > 0)
            .sort((a, b) => b[1] - a[1])
            .map(([colorId, count]) => ({
                colorId,
                count,
                ...resolveColorInfo(colorId, stockCategories, musculosaColors)
            }));
    }, [analyticsData.colorCountsByProduct, activeAnalyticsProductType, stockCategories, musculosaColors]);

    const activeSizeEntries = useMemo(() => {
        const raw = analyticsData.sizeCountsByProduct?.[activeAnalyticsProductType] || {};
        const preferredOrder = [
            ...allMusculosaSizes.map((s) => String(s?.id || '').trim().toLowerCase()).filter(Boolean),
            'unico'
        ];
        return Object.entries(raw)
            .filter(([, count]) => count > 0)
            .sort((a, b) => {
                const idxA = preferredOrder.indexOf(a[0]);
                const idxB = preferredOrder.indexOf(b[0]);
                if (idxA !== -1 && idxB !== -1) return idxA - idxB;
                if (idxA !== -1) return -1;
                if (idxB !== -1) return 1;
                return a[0].localeCompare(b[0], 'es');
            })
            .map(([sizeKey, count]) => ({
                sizeKey,
                label: formatStockSizeLabel(sizeKey, allMusculosaSizes),
                count
            }));
    }, [analyticsData.sizeCountsByProduct, activeAnalyticsProductType, allMusculosaSizes]);

    const polarToCartesian = (centerX, centerY, radius, angleInDegrees) => {
        const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;
        return {
            x: centerX + (radius * Math.cos(angleInRadians)),
            y: centerY + (radius * Math.sin(angleInRadians))
        };
    };

    const createPieSlice = (startAngle, endAngle, radius = 80) => {
        const start = polarToCartesian(100, 100, radius, endAngle);
        const end = polarToCartesian(100, 100, radius, startAngle);
        const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
        return `M 100 100 L ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y} Z`;
    };

    // Valorización real del inventario (sin multiplicador fijo de $35.000)
    const inventoryValue = useMemo(() => {
        let totalUnits = 0;
        let potentialRevenue = 0;
        let investedCapital = 0;
        let estimatedProfit = 0;
        let pricedItemsCount = 0;
        let costedItemsCount = 0;
        let completeItemsCount = 0;
        let missingEitherCount = 0;

        stockItems.forEach((item) => {
            const units = getItemTotalStock(item);
            totalUnits += units;

            const hasSalePrice = hasValidMoney(item.salePrice);
            const hasUnitCost = hasValidMoney(item.unitCost);

            if (hasSalePrice) {
                pricedItemsCount += 1;
                potentialRevenue += item.salePrice * units;
            }
            if (hasUnitCost) {
                costedItemsCount += 1;
                investedCapital += item.unitCost * units;
            }
            if (hasSalePrice && hasUnitCost) {
                completeItemsCount += 1;
                estimatedProfit += (item.salePrice - item.unitCost) * units;
            } else {
                missingEitherCount += 1;
            }
        });

        return {
            totalUnits,
            potentialRevenue,
            investedCapital,
            estimatedProfit,
            pricedItemsCount,
            costedItemsCount,
            completeItemsCount,
            missingEitherCount,
            totalProducts: stockItems.length
        };
    }, [stockItems]);

    // Tabs 100% dinámicos para "Stock por Color" a partir de los productos reales
    const stockTypeTabs = useMemo(() => {
        const names = Array.from(
            new Set(stockItems.map((i) => (i.name || '').trim()).filter(Boolean))
        ).sort((a, b) => a.localeCompare(b, 'es'));
        return ['all', ...names];
    }, [stockItems]);

    const activeStockType = stockTypeTabs.includes(stockProductType) ? stockProductType : 'all';

    // Desglose 100% dinámico por color (incluye todos los tipos, colores y Talle único)
    const stockByColorBreakdown = useMemo(() => {
        const filtered = activeStockType === 'all'
            ? stockItems
            : stockItems.filter((item) => (item.name || '').trim() === activeStockType);

        const groups = {};
        let filteredTotalUnits = 0;

        filtered.forEach((item) => {
            const units = getItemTotalStock(item);
            filteredTotalUnits += units;
            const colorKey = item.category || 'sin_color';

            if (!groups[colorKey]) {
                const colorInfo = resolveColorInfo(colorKey, stockCategories, musculosaColors);
                groups[colorKey] = {
                    colorKey,
                    label: colorInfo.name,
                    hex: colorInfo.hex,
                    colorClass: colorInfo.colorCodeClass,
                    isLight: colorInfo.isLight,
                    total: 0,
                    sizes: {},
                    unico: 0,
                    hasSized: false,
                    hasSingle: false,
                    productNames: []
                };
            }

            const g = groups[colorKey];
            g.total += units;

            const trimmedName = (item.name || '').trim();
            if (trimmedName && !g.productNames.includes(trimmedName)) {
                g.productNames.push(trimmedName);
            }

            if (isSingleSizeItem(item)) {
                g.hasSingle = true;
                g.unico += Math.max(0, Number(item.stock?.unico) || 0);
            } else {
                g.hasSized = true;
                getSizedKeysFromStock(item.stock).forEach((rawKey) => {
                    const sizeId = String(rawKey).trim().toLowerCase();
                    g.sizes[sizeId] = (g.sizes[sizeId] || 0) + Math.max(0, Number(item.stock[rawKey]) || 0);
                });
            }
        });

        const entries = Object.values(groups)
            .filter((g) => g.total > 0)
            .sort((a, b) => b.total - a.total || a.label.localeCompare(b.label, 'es'))
            .map((g) => ({
                ...g,
                productNames: g.productNames.sort((a, b) => a.localeCompare(b, 'es'))
            }));

        return { entries, filteredTotalUnits };
    }, [stockItems, activeStockType, stockCategories, musculosaColors]);

    return (
        <div className="fixed inset-0 z-50 bg-background-light flex flex-col animate-slide-up">
            <header className="bg-background-light/90 backdrop-blur-xl sticky top-0 z-20 border-b border-pink-100/60">
                <div className="max-w-xl mx-auto flex items-center justify-between px-5 sm:px-6 pt-safe-4 pb-3.5">
                    <button onClick={onClose} className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-pink-50 text-text-main transition-colors" aria-label="Volver">
                        <AppIcon name="arrow_back" size={20} />
                    </button>
                    <div className="text-center">
                        <h2 className="font-display text-text-main text-lg font-extrabold tracking-tight leading-tight">Analytics</h2>
                        <p className="text-[11px] text-text-muted font-medium">Métricas ejecutivas</p>
                    </div>
                    <div className="w-10 h-10"></div>
                </div>
            </header>

            <main ref={scrollRef} className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 pb-28">
                <div className="max-w-xl mx-auto w-full space-y-5">
                    {/* Selector de período */}
                    <section className="space-y-2.5">
                        <div className="bg-white rounded-2xl p-1.5 border border-pink-100/80 shadow-card grid grid-cols-4 gap-1">
                            {DATE_RANGE_OPTIONS.map((opt) => (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => setDateRange(opt.id)}
                                    className={`py-2 px-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all truncate ${dateRange === opt.id ? 'bg-primary text-white shadow-sm' : 'text-text-muted hover:bg-pink-50'}`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                        {dateRange === 'custom' && (
                            <div className="bg-white rounded-2xl p-3.5 border border-pink-100/80 shadow-card grid grid-cols-2 gap-3 animate-fade-in">
                                <div>
                                    <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-1">Desde</label>
                                    <input
                                        type="date"
                                        value={customRange.start}
                                        onChange={(e) => setCustomRange((prev) => ({ ...prev, start: e.target.value }))}
                                        className="w-full rounded-xl border border-pink-100 bg-gray-50 px-2.5 py-2 text-base sm:text-sm text-text-main focus:ring-primary focus:border-primary"
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-1">Hasta</label>
                                    <input
                                        type="date"
                                        value={customRange.end}
                                        onChange={(e) => setCustomRange((prev) => ({ ...prev, end: e.target.value }))}
                                        className="w-full rounded-xl border border-pink-100 bg-gray-50 px-2.5 py-2 text-base sm:text-sm text-text-main focus:ring-primary focus:border-primary"
                                    />
                                </div>
                            </div>
                        )}
                    </section>

                    {/* Divisor: Métricas filtradas por período */}
                    <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] font-extrabold uppercase tracking-widest text-text-muted">Métricas del período</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-pink-50 border border-pink-100 text-[10px] font-bold text-primary">
                            {activeRangeSubtitle}
                        </span>
                    </div>

                    {/* Tarjetas principales — Jerarquía editorial Boutique Fintech */}
                    <section className="space-y-3">
                        <div className="bg-gradient-to-br from-[#2a111d] via-[#3b1528] to-[#5a1738] rounded-3xl p-6 shadow-soft border border-white/10 text-white relative overflow-hidden">
                            <div className="absolute right-0 top-0 w-40 h-40 bg-primary/25 blur-2xl rounded-full -mr-14 -mt-14 pointer-events-none"></div>
                            <div className="relative z-10 flex items-start justify-between gap-4">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-widest text-pink-200/90">Balance Neto · {activeRangeSubtitle}</p>
                                    <p className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mt-2 tabular-nums">
                                        ${analyticsData.balance.toLocaleString()}
                                    </p>
                                </div>
                                <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-pink-200 shrink-0">
                                    <AppIcon name="account_balance_wallet" size={22} />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3.5">
                            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-pink-100/80 shadow-card">
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-xs font-semibold text-text-muted">Ingresos</span>
                                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                        <AppIcon name="arrow_downward" size={16} />
                                    </div>
                                </div>
                                <p className="font-display text-xl sm:text-2xl font-extrabold text-text-main tabular-nums truncate">
                                    ${analyticsData.totalIncome.toLocaleString()}
                                </p>
                            </div>

                            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-pink-100/80 shadow-card">
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-xs font-semibold text-text-muted">Egresos</span>
                                    <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                                        <AppIcon name="arrow_upward" size={16} />
                                    </div>
                                </div>
                                <p className="font-display text-xl sm:text-2xl font-extrabold text-text-main tabular-nums truncate">
                                    ${analyticsData.totalExpense.toLocaleString()}
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* Total de prendas vendidas (dinámico) */}
                    <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-card border border-pink-100/80">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="font-display text-text-main font-bold text-lg">Prendas Vendidas</h3>
                                <p className="text-text-muted text-xs mt-0.5">{activeRangeSubtitle}</p>
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-pink-50 text-primary text-xs font-bold tabular-nums">
                                {analyticsData.soldEntries.reduce((sum, e) => sum + e.count, 0)} unid.
                            </span>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            {analyticsData.soldEntries.map((entry) => (
                                <div key={entry.id} className="flex items-center justify-between rounded-2xl bg-primary/10 px-3.5 py-3 gap-2">
                                    <span className="text-xs sm:text-sm font-semibold text-text-main truncate">{entry.label}</span>
                                    <span className="text-xl sm:text-2xl font-bold text-primary tabular-nums shrink-0">{entry.count}</span>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Selector dinámico de prenda para analytics */}
                    <section className="bg-white rounded-2xl p-4 shadow-card border border-pink-100/80 space-y-2.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-text-muted">Filtrar analíticas por prenda</p>
                        <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-0.5">
                            {analyticsProductTabs.map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setAnalyticsProductType(tab.id)}
                                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${activeAnalyticsProductType === tab.id ? 'bg-primary text-white shadow-sm' : 'bg-pink-50 text-text-muted hover:bg-pink-100/70'}`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </section>

                    {/* Bloques de ventas por prenda o estado vacío contextual */}
                    {pieData.length === 0 ? (
                        <section className="bg-white rounded-2xl p-10 shadow-card border border-pink-100/80 text-center">
                            <AppIcon name="bar_chart" size={48} className="text-gray-300 mx-auto mb-3" />
                            <p className="text-text-muted font-semibold text-sm">
                                {activeAnalyticsProductType === 'all'
                                    ? 'No hay ventas con diseño registradas en este período'
                                    : `No hay ventas de ${activeAnalyticsProductLabel} registradas en este período`}
                            </p>
                            <p className="text-text-muted text-xs mt-1.5">Las estadísticas de diseño, color y talle aparecen al registrar ventas online</p>
                        </section>
                    ) : (
                        <>
                            {/* Gráfico de torta */}
                            <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-card border border-pink-100/80">
                                <h3 className="font-display text-text-main font-bold text-lg mb-4">Distribución por Diseño</h3>
                                <div className="flex items-center justify-center mb-6">
                                    <svg width="200" height="200" viewBox="0 0 200 200">
                                        {pieData.length === 1 || (pieData[0]?.endAngle - pieData[0]?.startAngle >= 359.99) ? (
                                            <circle
                                                cx="100"
                                                cy="100"
                                                r="80"
                                                fill={pieData[0].color}
                                                stroke="white"
                                                strokeWidth="2"
                                            />
                                        ) : (
                                            pieData.map((slice, index) => (
                                                <path
                                                    key={index}
                                                    d={createPieSlice(slice.startAngle, slice.endAngle)}
                                                    fill={slice.color}
                                                    stroke="white"
                                                    strokeWidth="2"
                                                />
                                            ))
                                        )}
                                    </svg>
                                </div>
                                <div className="space-y-2">
                                    {pieData.map((slice, index) => (
                                        <div key={index} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: slice.color }}></div>
                                                <span className="text-sm font-medium text-text-main truncate">{slice.label}</span>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className="text-sm font-bold text-text-main tabular-nums">{slice.count}</span>
                                                <span className="text-xs text-text-muted tabular-nums">({slice.percentage.toFixed(1)}%)</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            {/* Gráfico de barras */}
                            <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-card border border-pink-100/80">
                                <h3 className="font-display text-text-main font-bold text-lg mb-5">Ventas por Diseño</h3>
                                <div className="space-y-4">
                                    {(() => {
                                        const maxDesignCount = Math.max(...pieData.map((s) => s.count), 0);
                                        return pieData.map((slice, index) => {
                                            const barWidth = maxDesignCount > 0 ? (slice.count / maxDesignCount) * 100 : 0;
                                            return (
                                                <div key={index} className="space-y-1.5">
                                                    <div className="flex items-center justify-between text-sm">
                                                        <span className="font-medium text-text-main">{slice.label}</span>
                                                        <span className="font-bold text-text-main tabular-nums">{slice.count}</span>
                                                    </div>
                                                    <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                                                        <div
                                                            className="h-full rounded-full transition-all duration-500"
                                                            style={{ width: `${barWidth}%`, backgroundColor: slice.color }}
                                                        ></div>
                                                    </div>
                                                </div>
                                            );
                                        });
                                    })()}
                                </div>
                            </section>

                            {/* Colores más vendidos */}
                            {activeColorEntries.length > 0 && (
                                <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-card border border-pink-100/80">
                                    <h3 className="font-display text-text-main font-bold text-lg mb-5">Colores Más Vendidos</h3>
                                    <div className="space-y-4">
                                        {(() => {
                                            const maxColorCount = Math.max(...activeColorEntries.map((c) => c.count), 0);
                                            return activeColorEntries.map((entry) => {
                                                const barWidth = maxColorCount > 0 ? (entry.count / maxColorCount) * 100 : 0;
                                                const barColor = entry.hex || '#f4258c';
                                                return (
                                                    <div key={entry.colorId} className="space-y-1.5">
                                                        <div className="flex items-center justify-between text-sm">
                                                            <div className="flex items-center gap-2">
                                                                {entry.hex ? (
                                                                    <div className={`w-4 h-4 rounded-full shrink-0 ${entry.isLight ? 'border border-gray-300' : ''}`} style={{ backgroundColor: entry.hex }}></div>
                                                                ) : (
                                                                    <div className={`w-4 h-4 rounded-full shrink-0 ${entry.colorCodeClass || 'bg-gray-300'}`}></div>
                                                                )}
                                                                <span className="font-medium text-text-main">{entry.name}</span>
                                                            </div>
                                                            <span className="font-bold text-text-main tabular-nums">{entry.count}</span>
                                                        </div>
                                                        <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                                                            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${barWidth}%`, backgroundColor: barColor }}></div>
                                                        </div>
                                                    </div>
                                                );
                                            });
                                        })()}
                                    </div>
                                </section>
                            )}

                            {/* Talles más vendidos */}
                            {activeSizeEntries.length > 0 && (
                                <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-card border border-pink-100/80">
                                    <h3 className="font-display text-text-main font-bold text-lg mb-5">Talles Más Vendidos</h3>
                                    <div className="grid grid-cols-4 gap-2.5">
                                        {activeSizeEntries.map((entry) => (
                                            <div key={entry.sizeKey} className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-xl p-3.5 text-center border border-primary/20">
                                                <p className="text-2xl font-bold text-primary mb-1 tabular-nums">{entry.count}</p>
                                                <p className="text-[11px] font-semibold text-text-muted uppercase truncate">{entry.label}</p>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            )}
                        </>
                    )}

                    {/* Métodos de pago (dinámico + separación clara ingresos vs egresos) */}
                    <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-card border border-pink-100/80">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-display text-text-main font-bold text-lg">Métodos de Pago</h3>
                            <span className="text-[11px] font-medium text-text-muted">Ingresos cobrados</span>
                        </div>
                        <div className="space-y-3">
                            {analyticsData.paymentEntries.map((pm) => {
                                const style = PAYMENT_METHOD_STYLES[pm.id] || DEFAULT_PAYMENT_STYLE;
                                return (
                                    <div key={pm.id} className={`${style.bg} rounded-xl p-4 sm:p-5 border ${style.border}`}>
                                        <div className="flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                <div className={`${style.iconBg} rounded-full p-2 shrink-0`}>
                                                    <AppIcon name={pm.icon || style.icon} size={20} className="text-white" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className={`text-sm font-bold ${style.title} truncate`}>{pm.name}</p>
                                                    <p className={`text-xs ${style.sub} mt-0.5 tabular-nums`}>
                                                        {pm.incomeCount} {pm.incomeCount === 1 ? 'ingreso' : 'ingresos'}
                                                        {pm.expenseCount > 0 ? ` · ${pm.expenseCount} ${pm.expenseCount === 1 ? 'egreso' : 'egresos'}` : ''}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <p className={`text-lg font-extrabold ${style.amount} whitespace-nowrap tabular-nums`}>
                                                    ${pm.incomeAmount.toLocaleString()}
                                                </p>
                                                <p className={`text-[10px] font-semibold ${style.sub} mt-0.5`}>Total cobrado</p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* Distribución de gastos (100% dinámico) */}
                    <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-card border border-pink-100/80">
                        <h3 className="font-display text-text-main font-bold text-lg mb-5">Distribución de Gastos</h3>
                        {analyticsData.expenseEntries.length === 0 ? (
                            <p className="text-sm text-text-muted text-center py-6">No hay egresos registrados en este período.</p>
                        ) : (
                            <div className="space-y-4">
                                {analyticsData.expenseEntries.map((entry) => {
                                    const barWidth = analyticsData.totalExpense > 0 ? (entry.amount / analyticsData.totalExpense) * 100 : 0;
                                    return (
                                        <div key={entry.id} className="space-y-2">
                                            <div className="flex items-center justify-between text-sm gap-2">
                                                <span className="font-semibold text-text-main truncate">{entry.label}</span>
                                                <span className="font-bold text-text-main text-base tabular-nums shrink-0">${entry.amount.toLocaleString()}</span>
                                            </div>
                                            <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                                                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${barWidth}%`, backgroundColor: entry.color }}></div>
                                            </div>
                                            <p className="text-xs text-text-muted text-right tabular-nums">{barWidth.toFixed(1)}% del total</p>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* Divisor: Foto actual del inventario (independiente del filtro de fechas) */}
                    <div className="flex items-center justify-between pt-3">
                        <span className="text-[11px] font-extrabold uppercase tracking-widest text-text-muted">Inventario actual</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-gray-100 border border-gray-200 text-[10px] font-bold text-text-muted">
                            Foto actual · sin filtro de fecha
                        </span>
                    </div>

                    {/* Valor del inventario (dinámico real, sin multiplicador fijo) */}
                    <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-card border border-pink-100/80 relative overflow-hidden">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-pink-300 to-purple-400"></div>
                        <div className="flex items-start justify-between mb-4 pt-1 gap-3">
                            <div>
                                <h3 className="font-display font-bold text-lg text-text-main">Valor del Inventario</h3>
                                <span className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-pink-50 text-primary text-[11px] font-bold tabular-nums">
                                    {inventoryValue.totalUnits} unidades totales
                                </span>
                            </div>
                            <div className="w-10 h-10 rounded-xl bg-pink-50 text-primary flex items-center justify-center shrink-0">
                                <AppIcon name="inventory_2" size={20} />
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Valor de venta potencial</p>
                                {inventoryValue.pricedItemsCount > 0 ? (
                                    <p className="font-display text-3xl font-extrabold text-text-main tabular-nums mt-0.5">
                                        ${Math.round(inventoryValue.potentialRevenue).toLocaleString()}
                                    </p>
                                ) : (
                                    <p className="text-lg font-bold text-text-muted mt-1">Sin precios cargados</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-1">
                                <div className="rounded-2xl bg-gray-50/90 border border-gray-100 p-3.5">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Capital invertido</p>
                                    {inventoryValue.costedItemsCount > 0 ? (
                                        <p className="font-display text-lg font-extrabold text-text-main tabular-nums mt-1 truncate">
                                            ${Math.round(inventoryValue.investedCapital).toLocaleString()}
                                        </p>
                                    ) : (
                                        <p className="text-sm font-semibold text-text-muted mt-1">Sin costos</p>
                                    )}
                                </div>

                                <div className="rounded-2xl bg-gray-50/90 border border-gray-100 p-3.5">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Ganancia potencial</p>
                                    {inventoryValue.completeItemsCount > 0 ? (
                                        <p className={`font-display text-lg font-extrabold tabular-nums mt-1 truncate ${inventoryValue.estimatedProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                            ${Math.round(inventoryValue.estimatedProfit).toLocaleString()}
                                        </p>
                                    ) : (
                                        <p className="text-sm font-semibold text-text-muted mt-1">Faltan datos</p>
                                    )}
                                </div>
                            </div>

                            {inventoryValue.missingEitherCount > 0 && (
                                <div className="flex items-start gap-2 rounded-xl bg-amber-50/70 border border-amber-100 px-3 py-2 text-[11px] text-amber-800">
                                    <AppIcon name="info" size={14} className="shrink-0 mt-0.5 text-amber-600" />
                                    <span className="leading-snug tabular-nums">
                                        {inventoryValue.missingEitherCount}{' '}
                                        {inventoryValue.missingEitherCount === 1 ? 'producto' : 'productos'} sin precio de venta o costo asignado (excluidos del cálculo correspondiente).
                                    </span>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* Stock por color (100% dinámico + Talle único) */}
                    <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-card border border-pink-100/80">
                        <div className="flex items-center justify-between gap-2 mb-3">
                            <h3 className="font-display text-text-main font-bold text-lg">Stock por Color</h3>
                            <span className="px-2.5 py-0.5 rounded-full bg-pink-50 text-primary text-[11px] font-bold tabular-nums shrink-0">
                                {stockByColorBreakdown.filteredTotalUnits} unid.
                            </span>
                        </div>

                        <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1 mb-4">
                            {stockTypeTabs.map((tabName) => {
                                const isAll = tabName === 'all';
                                const isActive = activeStockType === tabName;
                                return (
                                    <button
                                        key={tabName}
                                        type="button"
                                        onClick={() => setStockProductType(tabName)}
                                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${isActive ? 'bg-primary text-white shadow-sm' : 'bg-pink-50 text-text-muted hover:bg-pink-100/70'}`}
                                    >
                                        {isAll ? 'Todas' : tabName}
                                    </button>
                                );
                            })}
                        </div>

                        {stockByColorBreakdown.entries.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-8 text-center">
                                <div className="w-12 h-12 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-300 mb-3">
                                    <AppIcon name="inventory_2" size={24} />
                                </div>
                                <p className="text-sm font-semibold text-text-muted">No hay unidades en stock para este filtro</p>
                            </div>
                        ) : (
                            <div className="space-y-3.5">
                                {stockByColorBreakdown.entries.map((entry) => (
                                    <div key={entry.colorKey} className="bg-gray-50/90 rounded-xl p-4 border border-gray-200/80">
                                        <div className="flex items-center justify-between gap-2 mb-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                {entry.hex ? (
                                                    <div
                                                        className={`w-6 h-6 rounded-full shrink-0 ${entry.isLight ? 'border border-gray-300' : ''}`}
                                                        style={{ backgroundColor: entry.hex }}
                                                    ></div>
                                                ) : (
                                                    <div className={`w-6 h-6 rounded-full shrink-0 ${entry.colorClass || 'bg-gray-300'}`}></div>
                                                )}
                                                <div className="flex flex-col min-w-0">
                                                    <span className="font-bold text-text-main text-base truncate">{entry.label}</span>
                                                    {entry.productNames.length > 0 && (
                                                        <div className="flex flex-wrap gap-1 mt-1">
                                                            {entry.productNames.map((pName) => (
                                                                <span
                                                                    key={pName}
                                                                    className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20"
                                                                >
                                                                    {pName}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <span className="text-xl font-extrabold text-primary tabular-nums shrink-0">{entry.total}</span>
                                        </div>

                                        {entry.hasSized && (() => {
                                            const entrySizes = resolveItemSizeList({ stock: entry.sizes }, musculosaSizes, allMusculosaSizes);
                                            return (
                                                <div className={`grid gap-2 ${entrySizes.length <= 4 ? 'grid-cols-4' : 'grid-cols-3 sm:grid-cols-4'}`}>
                                                    {entrySizes.map((sz) => (
                                                        <div key={sz.id} className="bg-white rounded-lg p-2 text-center border border-gray-200/80">
                                                            <p className="text-[11px] font-medium text-text-muted uppercase mb-0.5 truncate">{sz.label}</p>
                                                            <p className="text-base font-bold text-text-main tabular-nums">{entry.sizes[sz.id] || 0}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            );
                                        })()}

                                        {entry.hasSingle && (
                                            <div className={`bg-white rounded-lg px-3 py-2 flex items-center justify-between border border-gray-200/80 ${entry.hasSized ? 'mt-2' : ''}`}>
                                                <span className="text-xs font-medium text-text-muted">Talle único</span>
                                                <span className="text-sm font-bold text-text-main tabular-nums">{entry.unico} unid.</span>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Divisor: Comparativa histórica fija */}
                    <div className="flex items-center justify-between pt-3">
                        <span className="text-[11px] font-extrabold uppercase tracking-widest text-text-muted">Comparativa histórica</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-gray-100 border border-gray-200 text-[10px] font-bold text-text-muted">
                            Siempre mes actual vs anterior
                        </span>
                    </div>

                    {/* Comparativa mensual */}
                    <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-card border border-pink-100/80">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-display text-text-main font-bold text-lg">Comparativa Mensual</h3>
                            <span className="text-[11px] font-medium text-text-muted">Mes actual vs anterior</span>
                        </div>
                        <div className="space-y-3">
                            <div className="bg-gray-50/70 rounded-2xl p-4 border border-gray-100 border-l-4 border-l-emerald-500">
                                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1.5">Ingresos</p>
                                <div className="flex items-end justify-between gap-2">
                                    <div>
                                        <p className="text-[11px] text-text-muted mb-0.5">Mes Actual</p>
                                        <p className="font-display text-2xl font-extrabold text-text-main tabular-nums">${analyticsData.currentMonthIncome.toLocaleString()}</p>
                                    </div>
                                    {analyticsData.previousMonthIncome > 0 && (
                                        <div className="text-right">
                                            <p className="text-[11px] text-text-muted mb-0.5">Mes Anterior</p>
                                            <p className="text-base font-bold text-text-muted tabular-nums">${analyticsData.previousMonthIncome.toLocaleString()}</p>
                                        </div>
                                    )}
                                </div>
                                {analyticsData.previousMonthIncome > 0 && (
                                    <div className={`mt-3 pt-2.5 border-t border-gray-200/70 flex items-center gap-1.5 ${analyticsData.currentMonthIncome >= analyticsData.previousMonthIncome ? 'text-emerald-700' : 'text-rose-600'}`}>
                                        <AppIcon name={analyticsData.currentMonthIncome >= analyticsData.previousMonthIncome ? 'trending_up' : 'trending_down'} size={16} />
                                        <span className="text-xs font-bold tabular-nums">
                                            {analyticsData.currentMonthIncome >= analyticsData.previousMonthIncome ? '+' : ''}
                                            {((analyticsData.currentMonthIncome - analyticsData.previousMonthIncome) / analyticsData.previousMonthIncome * 100).toFixed(1)}%
                                        </span>
                                        <span className="text-xs font-medium tabular-nums">({analyticsData.currentMonthIncome >= analyticsData.previousMonthIncome ? '+' : '-'}${Math.abs(analyticsData.currentMonthIncome - analyticsData.previousMonthIncome).toLocaleString()})</span>
                                    </div>
                                )}
                            </div>
                            <div className="bg-gray-50/70 rounded-2xl p-4 border border-gray-100 border-l-4 border-l-rose-500">
                                <p className="text-xs font-bold uppercase tracking-wider text-rose-700 mb-1.5">Egresos</p>
                                <div className="flex items-end justify-between gap-2">
                                    <div>
                                        <p className="text-[11px] text-text-muted mb-0.5">Mes Actual</p>
                                        <p className="font-display text-2xl font-extrabold text-text-main tabular-nums">${analyticsData.currentMonthExpense.toLocaleString()}</p>
                                    </div>
                                    {analyticsData.previousMonthExpense > 0 && (
                                        <div className="text-right">
                                            <p className="text-[11px] text-text-muted mb-0.5">Mes Anterior</p>
                                            <p className="text-base font-bold text-text-muted tabular-nums">${analyticsData.previousMonthExpense.toLocaleString()}</p>
                                        </div>
                                    )}
                                </div>
                                {analyticsData.previousMonthExpense > 0 && (
                                    <div className={`mt-3 pt-2.5 border-t border-gray-200/70 flex items-center gap-1.5 ${analyticsData.currentMonthExpense >= analyticsData.previousMonthExpense ? 'text-rose-600' : 'text-emerald-700'}`}>
                                        <AppIcon name={analyticsData.currentMonthExpense >= analyticsData.previousMonthExpense ? 'trending_up' : 'trending_down'} size={16} />
                                        <span className="text-xs font-bold tabular-nums">
                                            {analyticsData.currentMonthExpense >= analyticsData.previousMonthExpense ? '+' : ''}
                                            {((analyticsData.currentMonthExpense - analyticsData.previousMonthExpense) / analyticsData.previousMonthExpense * 100).toFixed(1)}%
                                        </span>
                                        <span className="text-xs font-medium tabular-nums">({analyticsData.currentMonthExpense >= analyticsData.previousMonthExpense ? '+' : '-'}${Math.abs(analyticsData.currentMonthExpense - analyticsData.previousMonthExpense).toLocaleString()})</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>
                </div>
            </main>
        </div>
    );
}

export default AnalyticsScreen;
