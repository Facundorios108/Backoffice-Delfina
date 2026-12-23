import React, { useState, useMemo, useRef } from 'react';
import AppIcon from '../components/AppIcon';
import { COLOR_CODES, COLOR_LABELS } from '../utils/colors';
import { parseLocalDate } from '../utils/dates';

const DATE_RANGE_OPTIONS = [
    { id: 'month', label: 'Este mes', subtitle: 'Mes en curso' },
    { id: 'year', label: 'Este año', subtitle: 'Año en curso' },
    { id: 'all', label: 'Todo', subtitle: 'Total histórico' },
    { id: 'custom', label: 'Personalizado', subtitle: 'Rango personalizado' }
];

function AnalyticsScreen({ onClose, transactions, stockItems }) {
    const scrollRef = useRef(null);
    const [dateRange, setDateRange] = useState('all');
    const [customRange, setCustomRange] = useState({ start: '', end: '' });
    const [analyticsProductType, setAnalyticsProductType] = useState('musculosa');
    const [stockProductType, setStockProductType] = useState('remera');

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

    const analyticsData = useMemo(() => {
        let totalIncome = 0;
        let totalExpense = 0;
        const soldByProduct = { musculosa: 0, remera: 0 };

        // Contadores para análisis
        const baseDesignCounts = {
            aceitunas: 0, concha_de_mar: 0, libelula: 0, limon: 0,
            medusa: 0, ojo_negro: 0, pimiento: 0, saturno_azul: 0,
            saturno_dorado: 0, otro: 0
        };
        const baseColorCounts = {
            azul: 0, blanco: 0, chocolate: 0,
            gris_petroleo: 0, negro: 0, verde: 0
        };
        const baseSizeCounts = { s: 0, m: 0, l: 0, xl: 0 };
        const designCountsByProduct = {
            musculosa: { ...baseDesignCounts },
            remera: { ...baseDesignCounts }
        };
        const colorCountsByProduct = {
            musculosa: { ...baseColorCounts },
            remera: { ...baseColorCounts }
        };
        const sizeCountsByProduct = {
            musculosa: { ...baseSizeCounts },
            remera: { ...baseSizeCounts }
        };
        const paymentMethodCounts = { transferencia: 0, efectivo: 0, tarjeta: 0 };
        const paymentMethodIncome = { transferencia: 0, efectivo: 0, tarjeta: 0 };
        const expenseByCategory = {
            musculosas: 0, remeras: 0, merceria: 0, logistica: 0, marketing: 0
        };

        // Análisis mensual (este mes vs mes anterior)
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const previousMonth = currentMonth === 0 ? 11 : currentMonth - 1;
        const previousYear = currentMonth === 0 ? currentYear - 1 : currentYear;
        let currentMonthIncome = 0;
        let currentMonthExpense = 0;
        let previousMonthIncome = 0;
        let previousMonthExpense = 0;

        scopedTransactions.forEach(tx => {
            const amount = parseFloat(tx.amount) || 0;
            const txDate = parseLocalDate(tx.fullDate, tx.createdAt) || new Date();
            const txMonth = txDate.getMonth();
            const txYear = txDate.getFullYear();

            if (tx.type === 'income') {
                totalIncome += amount;
                if (txYear === currentYear && txMonth === currentMonth) {
                    currentMonthIncome += amount;
                } else if (txYear === previousYear && txMonth === previousMonth) {
                    previousMonthIncome += amount;
                }

                // Contar método de pago para ingresos
                const method = tx.paymentMethod || 'transferencia';
                if (paymentMethodIncome.hasOwnProperty(method)) {
                    paymentMethodIncome[method] += amount;
                }
            } else {
                totalExpense += amount;
                if (txYear === currentYear && txMonth === currentMonth) {
                    currentMonthExpense += amount;
                } else if (txYear === previousYear && txMonth === previousMonth) {
                    previousMonthExpense += amount;
                }

                // Gastos por categoría
                if (expenseByCategory.hasOwnProperty(tx.category)) {
                    expenseByCategory[tx.category] += amount;
                }
            }

            // Contar método de pago
            const method = tx.paymentMethod || 'transferencia';
            if (paymentMethodCounts.hasOwnProperty(method)) {
                paymentMethodCounts[method]++;
            }

            // Analizar ventas por tipo de prenda
            if (tx.category === 'online') {
                // Soportar tanto el nuevo formato (products array) como el antiguo (campos individuales)
                const productsArray = tx.products || (tx.productType ? [{
                    productType: tx.productType,
                    musculosaDesign: tx.musculosaDesign,
                    musculosaColor: tx.musculosaColor,
                    musculosaSize: tx.musculosaSize
                }] : []);

                productsArray.forEach(product => {
                    if (!product.productType || !product.musculosaDesign) return;

                    const type = product.productType === 'remera' ? 'remera' : 'musculosa';
                    soldByProduct[type]++;

                    // Diseño
                    const designCounts = designCountsByProduct[type];
                    if (designCounts && designCounts.hasOwnProperty(product.musculosaDesign)) {
                        designCounts[product.musculosaDesign]++;
                    } else if (designCounts) {
                        designCounts.otro++;
                    }

                    // Color
                    const colorCounts = colorCountsByProduct[type];
                    if (product.musculosaColor && colorCounts && colorCounts.hasOwnProperty(product.musculosaColor)) {
                        colorCounts[product.musculosaColor]++;
                    }

                    // Talle
                    const sizeCounts = sizeCountsByProduct[type];
                    if (product.musculosaSize && sizeCounts) {
                        const size = product.musculosaSize.toLowerCase();
                        if (sizeCounts.hasOwnProperty(size)) {
                            sizeCounts[size]++;
                        }
                    }
                });
            } else if (tx.type === 'income') {
                // Lógica histórica para contar ventas presenciales o antiguas
                if (tx.category === 'musculosas') {
                    soldByProduct.musculosa += (tx.quantity ? Number(tx.quantity) : 1);
                } else if (tx.category === 'remeras') {
                    soldByProduct.remera += (tx.quantity ? Number(tx.quantity) : 1);
                } else if (tx.title && tx.title.toLowerCase().includes('venta')) {
                    // Fallback si la categoría no es exacta pero el título menciona "venta" y la prenda
                    const lowerTitle = tx.title.toLowerCase();
                    if (lowerTitle.includes('musculosa')) {
                        soldByProduct.musculosa += (tx.quantity ? Number(tx.quantity) : 1);
                    } else if (lowerTitle.includes('remera')) {
                        soldByProduct.remera += (tx.quantity ? Number(tx.quantity) : 1);
                    }
                }
            }
        });

        const balance = totalIncome - totalExpense;

        return {
            totalIncome, totalExpense, balance,
            soldByProduct, designCountsByProduct, colorCountsByProduct, sizeCountsByProduct,
            paymentMethodCounts, paymentMethodIncome, expenseByCategory,
            ...monthlyComparison
        };
    }, [scopedTransactions, monthlyComparison]);

    // Calcular datos para gráfico de torta
    const pieData = useMemo(() => {
        const designCounts = analyticsData.designCountsByProduct?.[analyticsProductType] || {};
        const total = Object.values(designCounts).reduce((sum, val) => sum + val, 0);
        if (total === 0) return [];

        const colors = {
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

        const labels = {
            aceitunas: 'Aceitunas',
            concha_de_mar: 'Concha de mar',
            libelula: 'Libélula',
            limon: 'Limón',
            medusa: 'Medusa',
            ojo_negro: 'Ojo negro',
            pimiento: 'Pimiento',
            saturno_azul: 'Saturno Azul',
            saturno_dorado: 'Saturno Dorado',
            otro: 'Otro'
        };

        let currentAngle = 0;
        const slices = [];

        Object.entries(designCounts).forEach(([design, count]) => {
            if (count > 0) {
                const percentage = (count / total) * 100;
                const angle = (count / total) * 360;
                slices.push({
                    design,
                    label: labels[design],
                    count,
                    percentage,
                    color: colors[design],
                    startAngle: currentAngle,
                    endAngle: currentAngle + angle
                });
                currentAngle += angle;
            }
        });

        return slices;
    }, [analyticsData, analyticsProductType]);

    // Función para crear path de slice de torta
    const createPieSlice = (startAngle, endAngle, radius = 80) => {
        const start = polarToCartesian(100, 100, radius, endAngle);
        const end = polarToCartesian(100, 100, radius, startAngle);
        const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
        return `M 100 100 L ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y} Z`;
    };

    const polarToCartesian = (centerX, centerY, radius, angleInDegrees) => {
        const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;
        return {
            x: centerX + (radius * Math.cos(angleInRadians)),
            y: centerY + (radius * Math.sin(angleInRadians))
        };
    };

    // Calcular valor del inventario
    const inventoryValue = useMemo(() => {
        let totalUnits = 0;
        const stockByColor = {
            azul: 0, blanco: 0, chocolate: 0,
            gris_petroleo: 0, negro: 0, verde: 0
        };
        const stockByColorAndSize = {};
        const productTypesByColor = {}; // Guardar tipos de prenda por color
        const stockByColorByType = {
            musculosa: { ...stockByColor },
            remera: { ...stockByColor }
        };
        const stockByColorAndSizeByType = {
            musculosa: {},
            remera: {}
        };

        stockItems.forEach(item => {
            const itemTotal = (item.stock?.s || 0) + (item.stock?.m || 0) +
                (item.stock?.l || 0) + (item.stock?.xl || 0);
            totalUnits += itemTotal;

            // Contar por color
            if (item.category && stockByColor.hasOwnProperty(item.category)) {
                stockByColor[item.category] += itemTotal;

                // Guardar desglose por talle
                if (!stockByColorAndSize[item.category]) {
                    stockByColorAndSize[item.category] = { s: 0, m: 0, l: 0, xl: 0 };
                }
                stockByColorAndSize[item.category].s += (item.stock?.s || 0);
                stockByColorAndSize[item.category].m += (item.stock?.m || 0);
                stockByColorAndSize[item.category].l += (item.stock?.l || 0);
                stockByColorAndSize[item.category].xl += (item.stock?.xl || 0);

                // Guardar tipos de prenda (Musculosa/Remera)
                if (!productTypesByColor[item.category]) {
                    productTypesByColor[item.category] = [];
                }
                const itemName = item.name || '';
                const isMusculosa = itemName.toLowerCase().includes('musculosa');
                const isRemera = itemName.toLowerCase().includes('remera') && !isMusculosa;
                const type = isMusculosa ? 'Musculosa' : isRemera ? 'Remera' : 'Prenda';
                if (!productTypesByColor[item.category].includes(type)) {
                    productTypesByColor[item.category].push(type);
                }

                // Guardar stock por color y talle por tipo de prenda
                const typeKey = isMusculosa ? 'musculosa' : isRemera ? 'remera' : null;
                if (typeKey && stockByColorByType[typeKey] && stockByColorByType[typeKey].hasOwnProperty(item.category)) {
                    stockByColorByType[typeKey][item.category] += itemTotal;
                    if (!stockByColorAndSizeByType[typeKey][item.category]) {
                        stockByColorAndSizeByType[typeKey][item.category] = { s: 0, m: 0, l: 0, xl: 0 };
                    }
                    stockByColorAndSizeByType[typeKey][item.category].s += (item.stock?.s || 0);
                    stockByColorAndSizeByType[typeKey][item.category].m += (item.stock?.m || 0);
                    stockByColorAndSizeByType[typeKey][item.category].l += (item.stock?.l || 0);
                    stockByColorAndSizeByType[typeKey][item.category].xl += (item.stock?.xl || 0);
                }
            } else {
                console.warn('  ⚠️ Color no reconocido o faltante:', item.category);
            }
        });

        const totalValue = totalUnits * 35000;
        return {
            totalUnits,
            totalValue,
            stockByColor,
            stockByColorAndSize,
            productTypesByColor,
            stockByColorByType,
            stockByColorAndSizeByType
        };
    }, [stockItems]);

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

                {/* Total de prendas vendidas */}
                <section className="bg-white rounded-2xl p-6 shadow-soft border border-pink-100">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-text-main font-bold text-xl">Prendas Vendidas</h3>
                            <p className="text-text-muted text-sm mt-1">{activeRangeSubtitle}</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mt-4">
                        <div className="flex items-center justify-between rounded-2xl bg-primary/10 px-4 py-3">
                            <span className="text-sm font-semibold text-text-main">Musculosas</span>
                            <span className="text-2xl font-bold text-primary tabular-nums">{analyticsData.soldByProduct.musculosa}</span>
                        </div>
                        <div className="flex items-center justify-between rounded-2xl bg-primary/10 px-4 py-3">
                            <span className="text-sm font-semibold text-text-main">Remeras</span>
                            <span className="text-2xl font-bold text-primary tabular-nums">{analyticsData.soldByProduct.remera}</span>
                        </div>
                    </div>
                </section>

                {/* Selector de producto para analytics */}
                <section className="bg-white rounded-2xl p-4 shadow-soft border border-pink-100">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-text-main">Filtrar analíticas por prenda</p>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setAnalyticsProductType('musculosa')}
                                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${analyticsProductType === 'musculosa' ? 'bg-primary text-white' : 'bg-pink-50 text-text-muted'}`}
                            >
                                Musculosas
                            </button>
                            <button
                                onClick={() => setAnalyticsProductType('remera')}
                                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${analyticsProductType === 'remera' ? 'bg-primary text-white' : 'bg-pink-50 text-text-muted'}`}
                            >
                                Remeras
                            </button>
                        </div>
                    </div>
                </section>

                {/* Gráfico de torta */}
                {pieData.length > 0 && (
                    <section className="bg-white rounded-2xl p-6 shadow-soft border border-pink-100">
                        <h3 className="text-text-main font-bold text-lg mb-4">Distribución por Diseño</h3>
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
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: slice.color }}></div>
                                        <span className="text-sm font-medium text-text-main">{slice.label}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold text-text-main tabular-nums">{slice.count}</span>
                                        <span className="text-xs text-text-muted tabular-nums">({slice.percentage.toFixed(1)}%)</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Gráfico de barras */}
                {pieData.length > 0 && (
                    <section className="bg-white rounded-2xl p-6 shadow-soft border border-pink-100">
                        <h3 className="text-text-main font-bold text-xl mb-6">Ventas por Diseño</h3>
                        <div className="space-y-4">
                            {(() => {
                                const maxDesignCount = Math.max(...pieData.map(s => s.count), 0);
                                return pieData.map((slice, index) => {
                                    const barWidth = maxDesignCount > 0 ? (slice.count / maxDesignCount) * 100 : 0;
                                    return (
                                        <div key={index} className="space-y-1.5">
                                            <div className="flex items-center justify-between text-sm">
                                                <span className="font-medium text-text-main">{slice.label}</span>
                                                <span className="font-bold text-text-main">{slice.count}</span>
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
                )}

                {/* Colores más vendidos */}
                {pieData.length > 0 && (
                    <section className="bg-white rounded-2xl p-6 shadow-soft border border-pink-100">
                        <h3 className="text-text-main font-bold text-xl mb-6">Colores Más Vendidos</h3>
                        <div className="space-y-4">
                            {(() => {
                                const colorEntries = Object.entries(analyticsData.colorCountsByProduct?.[analyticsProductType] || {});
                                const maxColorCount = Math.max(...colorEntries.map(([, c]) => c), 0);
                                return colorEntries
                                    .filter(([_, count]) => count > 0)
                                    .sort((a, b) => b[1] - a[1])
                                    .map(([color, count]) => {
                                        const barWidth = maxColorCount > 0 ? (count / maxColorCount) * 100 : 0;
                                        return (
                                            <div key={color} className="space-y-1.5">
                                                <div className="flex items-center justify-between text-sm">
                                                    <div className="flex items-center gap-2">
                                                        <div className={`w-4 h-4 rounded-full ${color === 'blanco' ? 'border border-gray-300' : ''}`} style={{ backgroundColor: COLOR_CODES[color] }}></div>
                                                        <span className="font-medium text-text-main">{COLOR_LABELS[color]}</span>
                                                    </div>
                                                    <span className="font-bold text-text-main">{count}</span>
                                                </div>
                                                <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                                                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${barWidth}%`, backgroundColor: COLOR_CODES[color] }}></div>
                                                </div>
                                            </div>
                                        );
                                    });
                            })()}
                        </div>
                    </section>
                )}

                {/* Talles más vendidos */}
                {pieData.length > 0 && (
                    <section className="bg-white rounded-2xl p-6 shadow-soft border border-pink-100">
                        <h3 className="text-text-main font-bold text-lg mb-6">Talles Más Vendidos</h3>
                        <div className="grid grid-cols-4 gap-3">
                            {Object.entries(analyticsData.sizeCountsByProduct?.[analyticsProductType] || {}).map(([size, count]) => (
                                <div key={size} className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-xl p-4 text-center border border-primary/20">
                                    <p className="text-2xl font-bold text-primary mb-1">{count}</p>
                                    <p className="text-xs font-medium text-text-muted uppercase">{size}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Métodos de pago */}
                <section className="bg-white rounded-2xl p-6 shadow-soft border border-pink-100">
                    <h3 className="text-text-main font-bold text-xl mb-5">Métodos de Pago</h3>
                    <div className="space-y-4">
                        <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                    <div className="bg-blue-500 rounded-full p-2 shrink-0">
                                        <AppIcon name="account_balance" size={24} className="text-white" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-blue-600">Transferencia</p>
                                        <p className="text-xs text-blue-500 mt-1 whitespace-nowrap">{analyticsData.paymentMethodCounts.transferencia} transacciones</p>
                                    </div>
                                </div>
                                <div className="text-right shrink-0 ml-2">
                                    <p className="text-lg font-bold text-blue-700 whitespace-nowrap tabular-nums">${analyticsData.paymentMethodIncome.transferencia.toLocaleString()}</p>
                                </div>
                            </div>
                        </div>
                        <div className="bg-green-50 rounded-xl p-6 border border-green-200">
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                    <div className="bg-green-500 rounded-full p-2 shrink-0">
                                        <AppIcon name="payments" size={24} className="text-white" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-green-600">Efectivo</p>
                                        <p className="text-xs text-green-500 mt-1 whitespace-nowrap">{analyticsData.paymentMethodCounts.efectivo} transacciones</p>
                                    </div>
                                </div>
                                <div className="text-right shrink-0 ml-2">
                                    <p className="text-lg font-bold text-green-700 whitespace-nowrap tabular-nums">${analyticsData.paymentMethodIncome.efectivo.toLocaleString()}</p>
                                </div>
                            </div>
                        </div>
                        <div className="bg-purple-50 rounded-xl p-6 border border-purple-200">
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                    <div className="bg-purple-500 rounded-full p-2 shrink-0">
                                        <AppIcon name="credit_card" size={24} className="text-white" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-purple-600">Tarjeta</p>
                                        <p className="text-xs text-purple-500 mt-1 whitespace-nowrap">{analyticsData.paymentMethodCounts.tarjeta || 0} transacciones</p>
                                    </div>
                                </div>
                                <div className="text-right shrink-0 ml-2">
                                    <p className="text-lg font-bold text-purple-700 whitespace-nowrap tabular-nums">${(analyticsData.paymentMethodIncome.tarjeta || 0).toLocaleString()}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Distribución de gastos */}
                <section className="bg-white rounded-2xl p-6 shadow-soft border border-pink-100">
                    <h3 className="text-text-main font-bold text-xl mb-6">Distribución de Gastos</h3>
                    <div className="space-y-4">
                        {Object.entries(analyticsData.expenseByCategory)
                            .filter(([_, amount]) => amount > 0)
                            .sort((a, b) => b[1] - a[1])
                            .map(([category, amount]) => {
                                const barWidth = analyticsData.totalExpense > 0 ? (amount / analyticsData.totalExpense) * 100 : 0;
                                const categoryLabels = {
                                    musculosas: 'Musculosas', remeras: 'Remeras', merceria: 'Mercería',
                                    logistica: 'Logística', marketing: 'Marketing'
                                };
                                const categoryColors = {
                                    musculosas: '#f59e0b', remeras: '#10b981', merceria: '#8b5cf6',
                                    logistica: '#06b6d4', marketing: '#ec4899'
                                };
                                return (
                                    <div key={category} className="space-y-2">
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="font-semibold text-text-main">{categoryLabels[category]}</span>
                                            <span className="font-bold text-text-main text-base tabular-nums">${amount.toLocaleString()}</span>
                                        </div>
                                        <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                                            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${barWidth}%`, backgroundColor: categoryColors[category] }}></div>
                                        </div>
                                        <p className="text-xs text-text-muted text-right">{barWidth.toFixed(1)}% del total</p>
                                    </div>
                                );
                            })}
                    </div>
                </section>

                {/* Valor del inventario */}
                <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-card border border-pink-100/80 relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-pink-300 to-purple-400"></div>
                    <div className="flex items-start justify-between mb-3 pt-1">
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
                    <p className="font-display text-3xl font-extrabold text-text-main tabular-nums">${inventoryValue.totalValue.toLocaleString()}</p>
                    <p className="text-xs text-text-muted mt-1.5 tabular-nums">Precio base de referencia: $35,000 por unidad</p>
                </section>

                {/* Stock por color */}
                <section className="bg-white rounded-2xl p-6 shadow-soft border border-pink-100">
                    <div className="flex items-center justify-between mb-5">
                        <h3 className="text-text-main font-bold text-xl">Stock por Color</h3>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setStockProductType('musculosa')}
                                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${stockProductType === 'musculosa' ? 'bg-primary text-white' : 'bg-pink-50 text-text-muted'}`}
                            >
                                Musculosas
                            </button>
                            <button
                                onClick={() => setStockProductType('remera')}
                                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${stockProductType === 'remera' ? 'bg-primary text-white' : 'bg-pink-50 text-text-muted'}`}
                            >
                                Remeras
                            </button>
                        </div>
                    </div>
                    <div className="space-y-4">
                        {Object.entries(inventoryValue.stockByColorByType?.[stockProductType] || {})
                            .filter(([_, count]) => count > 0)
                            .sort((a, b) => b[1] - a[1])
                            .map(([color, count]) => {
                                const sizes = inventoryValue.stockByColorAndSizeByType?.[stockProductType]?.[color] || { s: 0, m: 0, l: 0, xl: 0 };
                                const selectedTypeLabel = stockProductType === 'musculosa' ? 'Musculosa' : 'Remera';
                                return (
                                    <div key={color} className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-6 h-6 rounded-full ${color === 'blanco' ? 'border border-gray-300' : ''}`} style={{ backgroundColor: COLOR_CODES[color] }}></div>
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-text-main text-lg">{COLOR_LABELS[color]}</span>
                                                    {selectedTypeLabel && (
                                                        <div className="flex gap-1.5 mt-1">
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20">
                                                                {selectedTypeLabel}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <span className="text-xl font-bold text-primary">{count}</span>
                                        </div>
                                        <div className="grid grid-cols-4 gap-2 mt-3">
                                            <div className="bg-white rounded-lg p-2 text-center border border-gray-200">
                                                <p className="text-xs font-medium text-text-muted mb-1">S</p>
                                                <p className="text-base font-bold text-text-main">{sizes.s}</p>
                                            </div>
                                            <div className="bg-white rounded-lg p-2 text-center border border-gray-200">
                                                <p className="text-xs font-medium text-text-muted mb-1">M</p>
                                                <p className="text-base font-bold text-text-main">{sizes.m}</p>
                                            </div>
                                            <div className="bg-white rounded-lg p-2 text-center border border-gray-200">
                                                <p className="text-xs font-medium text-text-muted mb-1">L</p>
                                                <p className="text-base font-bold text-text-main">{sizes.l}</p>
                                            </div>
                                            <div className="bg-white rounded-lg p-2 text-center border border-gray-200">
                                                <p className="text-xs font-medium text-text-muted mb-1">XL</p>
                                                <p className="text-base font-bold text-text-main">{sizes.xl}</p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                    </div>
                </section>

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

                {pieData.length === 0 && (
                    <section className="bg-white rounded-2xl p-12 shadow-card border border-pink-100/80 text-center">
                        <AppIcon name="bar_chart" size={56} className="text-gray-300 mx-auto mb-4" />
                        <p className="text-text-muted font-medium">No hay ventas de {analyticsProductType === 'musculosa' ? 'musculosas' : 'remeras'} registradas</p>
                        <p className="text-text-muted text-sm mt-2">Las estadísticas aparecerán cuando registres ventas online</p>
                    </section>
                )}
                </div>
            </main>
        </div>
    );
}

export default AnalyticsScreen;
