import React, { useState, useEffect, useMemo } from 'react';
import AppIcon from '../components/AppIcon';
import { useSettings } from '../context/SettingsContext';
import { getLocalDateISO } from '../utils/dates';
import {
    isSingleSizeItem,
    getItemTotalStock,
    formatStockSizeLabel,
    findMatchingStockCandidates,
    getAvailableUnitsForSize,
    inferProductTypeIdFromStockItem,
    resolveColorInfo,
    normalizeStockKey
} from '../utils/stock';

function createEmptyProduct() {
    return {
        id: crypto.randomUUID(),
        stockId: '',
        productType: '',
        musculosaDesign: '',
        musculosaCustomDesign: '',
        musculosaColor: '',
        musculosaSize: ''
    };
}

function hydrateInitialProducts(initialData) {
    if (Array.isArray(initialData?.products) && initialData.products.length > 0) {
        return initialData.products.map((p) => ({
            ...createEmptyProduct(),
            ...p,
            id: p.id || crypto.randomUUID(),
            stockId: p.stockId || ''
        }));
    }
    if (initialData?.productType) {
        return [{
            ...createEmptyProduct(),
            productType: initialData.productType || '',
            musculosaDesign: initialData.musculosaDesign || '',
            musculosaCustomDesign: initialData.musculosaCustomDesign || '',
            musculosaColor: initialData.musculosaColor || '',
            musculosaSize: initialData.musculosaSize || ''
        }];
    }
    return [createEmptyProduct()];
}

function AddTransactionScreen({
    onClose,
    onSave,
    onDelete,
    initialData,
    stockItems = [],
    isSaving = false,
    showToast,
    showCustomConfirm
}) {
    const {
        transactionCategories,
        paymentMethods,
        productTypes,
        musculosaDesigns,
        musculosaSizes,
        allTransactionCategories,
        allPaymentMethods,
        allMusculosaDesigns,
        allMusculosaSizes,
        colors,
        allColors,
        onlineFields
    } = useSettings();
    const stockCategories = allColors;
    const musculosaColors = allColors;

    const [type, setType] = useState(initialData?.type || 'income');
    const [amount, setAmount] = useState(initialData?.amount || '');
    const [category, setCategory] = useState(initialData?.category || '');
    const [paymentMethod, setPaymentMethod] = useState(initialData?.paymentMethod || '');
    const [desc, setDesc] = useState(
        initialData
            ? (initialData.description ?? (initialData.category === 'online' ? '' : (initialData.title === 'Movimiento' ? '' : initialData.title || '')))
            : ''
    );
    const [date, setDate] = useState(initialData?.fullDate || getLocalDateISO());

    const [deductStock, setDeductStock] = useState(Boolean(initialData?.deductStock));
    const [quantity, setQuantity] = useState(initialData?.quantity || 1);
    const [products, setProducts] = useState(() => hydrateInitialProducts(initialData));

    const isOnlineSale = category === 'online' && type === 'income';
    const isDirectStockSale = type === 'income' && Boolean(category) && category !== 'online' && deductStock;
    const showProductSelector = isOnlineSale || isDirectStockSale;

    // Colores activos desde la única fuente de verdad (Sala de Control)
    const allColorOptions = useMemo(() => colors, [colors]);

    // Tipos de prenda unificados (Control Room + nombres reales en Stock)
    const allProductTypeOptions = useMemo(() => {
        const list = [...productTypes];
        const seenNames = new Set(productTypes.map((t) => normalizeStockKey(t.name)));
        const seenIds = new Set(productTypes.map((t) => normalizeStockKey(t.id)));

        stockItems.forEach((item) => {
            const normName = normalizeStockKey(item.name);
            if (!normName || seenNames.has(normName)) return;
            const inferredId = inferProductTypeIdFromStockItem(item, productTypes);
            if (seenIds.has(normalizeStockKey(inferredId))) return;
            seenNames.add(normName);
            seenIds.add(normalizeStockKey(inferredId));
            list.push({ id: inferredId, name: item.name });
        });

        return list;
    }, [productTypes, stockItems]);

    // Unidades que ya había descontado esta misma venta (para evitar falso "sin stock" al editar)
    const previouslyDeductedByKey = useMemo(() => {
        const counts = new Map();
        if (!initialData || initialData.type !== 'income') return counts;
        const wasStockSale = initialData.category === 'online' || initialData.deductStock === true;
        if (!wasStockSale) return counts;

        const prevProducts = Array.isArray(initialData.products) && initialData.products.length > 0
            ? initialData.products
            : (initialData.productType ? [initialData] : []);

        prevProducts.forEach((p) => {
            if (p.stockDeducted === false) return;
            const candidates = findMatchingStockCandidates(
                stockItems,
                p,
                allProductTypeOptions,
                stockCategories,
                allColorOptions
            );
            const matched = candidates[0]?.item;
            if (!matched) return;
            const sizeKey = isSingleSizeItem(matched)
                ? 'unico'
                : String(p.musculosaSize || '').trim().toLowerCase();
            if (!sizeKey) return;
            const mapKey = `${matched.id}::${sizeKey}`;
            counts.set(mapKey, (counts.get(mapKey) || 0) + 1);
        });

        return counts;
    }, [initialData, stockItems, allProductTypeOptions, stockCategories, allColorOptions]);

    // Sincronizar cantidad de filas de productos cuando cambia quantity
    useEffect(() => {
        if (showProductSelector && quantity && Number.isInteger(quantity) && quantity > 0) {
            setProducts((prev) => {
                if (prev.length === quantity) return prev;
                const next = [...prev];
                if (quantity > next.length) {
                    for (let i = next.length; i < quantity; i++) {
                        next.push(createEmptyProduct());
                    }
                } else {
                    next.splice(quantity);
                }
                return next;
            });
        }
    }, [quantity, showProductSelector]);

    // Pre-evaluar resolución de stock y stock disponible acumulado por fila
    const productResolutions = useMemo(() => {
        const activeCount = showProductSelector && Number.isInteger(quantity) && quantity > 0 ? quantity : 0;
        const cumulativeUsage = new Map();

        return Array.from({ length: activeCount }).map((_, index) => {
            const product = products[index] || {};
            const candidates = findMatchingStockCandidates(
                stockItems,
                product,
                allProductTypeOptions,
                stockCategories,
                allColorOptions
            );
            const explicitStock = product.stockId
                ? stockItems.find((s) => s.id === product.stockId) || null
                : null;
            const resolvedStockItem = explicitStock || candidates[0]?.item || null;
            const isSingle = resolvedStockItem ? isSingleSizeItem(resolvedStockItem) : false;
            const effectiveSizeKey = isSingle
                ? 'unico'
                : String(product.musculosaSize || '').trim().toLowerCase();

            let available = 0;
            let neededSoFar = 0;
            if (resolvedStockItem && effectiveSizeKey) {
                const mapKey = `${resolvedStockItem.id}::${effectiveSizeKey}`;
                const restored = previouslyDeductedByKey.get(mapKey) || 0;
                available = getAvailableUnitsForSize(resolvedStockItem, effectiveSizeKey) + restored;
                neededSoFar = (cumulativeUsage.get(mapKey) || 0) + 1;
                cumulativeUsage.set(mapKey, neededSoFar);
            }

            return {
                candidates,
                resolvedStockItem,
                isSingle,
                effectiveSizeKey,
                available,
                neededSoFar,
                hasEnoughStock: Boolean(resolvedStockItem && effectiveSizeKey && available >= neededSoFar)
            };
        });
    }, [
        showProductSelector,
        quantity,
        products,
        stockItems,
        allProductTypeOptions,
        stockCategories,
        allColorOptions,
        previouslyDeductedByKey
    ]);

    const updateProduct = (index, field, value) => {
        setProducts((prev) => {
            const next = [...prev];
            const current = { ...(next[index] || createEmptyProduct()), [field]: value };
            // Si cambia manualmente tipo o color, soltar el stockId previo para recalcular el cruce
            if (field === 'productType' || field === 'musculosaColor') {
                current.stockId = '';
            }
            next[index] = current;
            return next;
        });
    };

    const handleSelectInventoryItem = (index, stockId) => {
        setProducts((prev) => {
            const next = [...prev];
            const current = { ...(next[index] || createEmptyProduct()) };

            if (!stockId) {
                current.stockId = '';
                next[index] = current;
                return next;
            }

            const selectedItem = stockItems.find((s) => s.id === stockId);
            if (!selectedItem) {
                current.stockId = '';
                next[index] = current;
                return next;
            }

            const inferredTypeId = inferProductTypeIdFromStockItem(selectedItem, allProductTypeOptions);
            const single = isSingleSizeItem(selectedItem);

            next[index] = {
                ...current,
                stockId: selectedItem.id,
                productType: inferredTypeId || current.productType,
                musculosaColor: selectedItem.category || current.musculosaColor,
                musculosaSize: single ? 'unico' : (current.musculosaSize === 'unico' ? '' : current.musculosaSize)
            };
            return next;
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!amount || !category) {
            showToast?.('Completa los campos requeridos', 'warning');
            return;
        }

        const preparedProducts = [];

        if (showProductSelector) {
            if (!quantity || quantity < 1 || !Number.isInteger(quantity)) {
                showToast?.('Ingresá una cantidad válida (mínimo 1)', 'warning');
                return;
            }

            for (let i = 0; i < quantity; i++) {
                const product = products[i] || {};
                const resolution = productResolutions[i] || {};
                const requiresType = isOnlineSale ? onlineFields.productType : true;
                const requiresDesign = isOnlineSale ? onlineFields.musculosaDesign : false;
                const requiresColor = isOnlineSale ? onlineFields.musculosaColor : true;
                const requiresSize = (isOnlineSale ? onlineFields.musculosaSize : true) && !resolution.isSingle;

                if (requiresType && !product.productType) {
                    showToast?.(`Seleccioná el tipo de prenda para el artículo ${i + 1}`, 'warning');
                    return;
                }
                if (requiresDesign && !product.musculosaDesign) {
                    showToast?.(`Seleccioná el diseño para el artículo ${i + 1}`, 'warning');
                    return;
                }
                if (requiresDesign && product.musculosaDesign === 'otro' && !product.musculosaCustomDesign) {
                    showToast?.(`Especificá el diseño personalizado para el artículo ${i + 1}`, 'warning');
                    return;
                }
                if (requiresColor && !product.musculosaColor) {
                    showToast?.(`Seleccioná el color para el artículo ${i + 1}`, 'warning');
                    return;
                }
                if (requiresSize && !product.musculosaSize) {
                    showToast?.(`Seleccioná el talle para el artículo ${i + 1}`, 'warning');
                    return;
                }

                const finalSize = resolution.isSingle ? 'unico' : (product.musculosaSize || '');
                preparedProducts.push({
                    ...product,
                    id: product.id || crypto.randomUUID(),
                    stockId: resolution.resolvedStockItem?.id || product.stockId || '',
                    musculosaSize: finalSize
                });
            }
        }

        const selectedCat = allTransactionCategories.find((c) => c.id === category);

        let finalTitle = desc || 'Movimiento';
        if (isOnlineSale && preparedProducts.length > 0) {
            if (preparedProducts.length === 1) {
                const product = preparedProducts[0];
                const colorName = resolveColorInfo(product.musculosaColor, stockCategories, allColorOptions).name;
                const sizeLabel = formatStockSizeLabel(product.musculosaSize, allMusculosaSizes);
                const sizeText = sizeLabel === 'Único' ? '(Talle único)' : `talle ${sizeLabel}`;
                const designName = product.musculosaDesign === 'otro'
                    ? product.musculosaCustomDesign
                    : allMusculosaDesigns.find((d) => d.id === product.musculosaDesign)?.name || product.musculosaDesign;
                const productName = allProductTypeOptions.find((p) => p.id === product.productType)?.name || product.productType;
                finalTitle = `${productName} ${colorName} ${sizeText}${designName ? ` - ${designName}` : ''}`;
                if (desc) finalTitle += ` (${desc})`;
            } else {
                finalTitle = `Venta de ${preparedProducts.length} prendas`;
                if (desc) finalTitle += ` - ${desc}`;
            }
        } else if (isDirectStockSale && preparedProducts.length > 0 && !desc) {
            if (preparedProducts.length === 1) {
                const product = preparedProducts[0];
                const colorName = resolveColorInfo(product.musculosaColor, stockCategories, allColorOptions).name;
                const sizeLabel = formatStockSizeLabel(product.musculosaSize, allMusculosaSizes);
                const sizeText = sizeLabel === 'Único' ? '(Talle único)' : `talle ${sizeLabel}`;
                const productName = allProductTypeOptions.find((p) => p.id === product.productType)?.name || product.productType;
                finalTitle = `${productName} ${colorName} ${sizeText}`;
            } else {
                finalTitle = `Venta de ${preparedProducts.length} prendas`;
            }
        }

        const newTx = {
            id: initialData?.id || Date.now(),
            type,
            title: finalTitle,
            description: desc || '',
            subtitle: selectedCat?.name,
            amount: parseFloat(amount),
            date: 'Hoy',
            fullDate: date,
            icon: selectedCat?.icon || 'star',
            category,
            paymentMethod: paymentMethod || 'transferencia'
        };

        if (isOnlineSale) {
            newTx.quantity = quantity;
            newTx.products = preparedProducts;
        } else if (isDirectStockSale) {
            newTx.deductStock = true;
            newTx.quantity = quantity;
            newTx.products = preparedProducts;
        } else {
            newTx.deductStock = false;
        }

        onSave(newTx);
    };

    const isEditing = !!initialData;
    const isExpense = type === 'expense';
    const formattedAmount = amount ? Number(amount).toLocaleString('es-AR') : '';

    return (
        <div className="fixed inset-0 z-50 bg-background-light flex flex-col animate-slide-up">
            <header className="bg-background-light/95 backdrop-blur-md sticky top-0 z-20 border-b border-pink-100/60">
                <div className="max-w-xl mx-auto w-full flex items-center justify-between px-5 sm:px-6 pt-safe-4 pb-3.5">
                    <button onClick={onClose} className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-pink-50 text-text-main transition-colors">
                        <AppIcon name="arrow_back" size={22} />
                    </button>
                    <h2 className="text-text-main text-lg font-bold tracking-tight">{isEditing ? 'Editar Movimiento' : 'Nuevo Movimiento'}</h2>
                    <button className="w-10 h-10 opacity-0 pointer-events-none"></button>
                </div>
            </header>
            <main className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 pb-32">
                <div className="max-w-xl mx-auto w-full">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="flex justify-center mb-8">
                        <div className="relative bg-pink-100 p-1.5 rounded-full flex w-full max-w-[320px]">
                            <div className={`absolute w-[calc(50%-6px)] h-[calc(100%-12px)] bg-white rounded-full shadow-sm transition-transform duration-300 ease-in-out top-1.5 left-1.5 ${isExpense ? 'translate-x-full' : 'translate-x-0'}`}></div>
                            <label className="flex-1 relative z-10 cursor-pointer" onClick={() => setType('income')}>
                                <div className={`w-full py-2.5 text-center text-sm font-semibold transition-colors ${!isExpense ? 'text-green-600' : 'text-text-muted'}`}>Ingreso</div>
                            </label>
                            <label className="flex-1 relative z-10 cursor-pointer" onClick={() => setType('expense')}>
                                <div className={`w-full py-2.5 text-center text-sm font-semibold transition-colors ${isExpense ? 'text-primary' : 'text-text-muted'}`}>Egreso</div>
                            </label>
                        </div>
                    </div>

                    <div className="flex items-center justify-center py-6">
                        <div className="inline-flex items-baseline justify-center gap-1.5">
                            <span className={`font-display text-5xl font-bold leading-none select-none ${isExpense ? 'text-primary' : 'text-green-600'}`}>$</span>
                            <input
                                type="text"
                                inputMode="numeric"
                                value={formattedAmount}
                                onChange={(e) => {
                                    const cleanVal = e.target.value.replace(/\D/g, '');
                                    setAmount(cleanVal);
                                }}
                                style={{ width: `${Math.max(1.2, (formattedAmount || '0').length + 0.5)}ch` }}
                                className={`min-w-[1.5ch] max-w-[260px] bg-transparent text-left font-display text-5xl font-bold leading-none tabular-nums placeholder-primary/30 focus:placeholder:opacity-0 focus:outline-none focus:ring-0 border-none outline-none focus-visible:ring-0 focus-visible:outline-none p-0 ${isExpense ? 'text-primary' : 'text-green-600'}`}
                                placeholder="0"
                                autoFocus
                            />
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl shadow-soft p-6 space-y-5 border border-pink-50">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-text-main ml-1">Fecha</label>
                            <input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="block w-full pl-4 py-3 border-pink-100 rounded-xl bg-gray-50 text-text-main focus:ring-primary text-base sm:text-sm"
                            />
                        </div>

                        {category === 'online' && type === 'expense' && (
                            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2.5 text-xs text-amber-800">
                                <AppIcon name="info" size={16} className="shrink-0 mt-0.5 text-amber-600" />
                                <span>Los egresos en Venta Online no descuentan stock ni generan tareas de producción.</span>
                            </div>
                        )}

                        {type === 'income' && category && category !== 'online' && (
                            <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-pink-50/40 border border-pink-100 cursor-pointer hover:bg-pink-50/70 transition-colors">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-8 h-8 rounded-lg bg-white text-primary flex items-center justify-center shadow-sm shrink-0">
                                        <AppIcon name="inventory_2" size={17} />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-text-main">Descontar del inventario</p>
                                        <p className="text-[11px] text-text-muted leading-tight">Vinculá la venta a un producto del stock</p>
                                    </div>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={deductStock}
                                    onChange={(e) => setDeductStock(e.target.checked)}
                                    className="rounded border-pink-200 text-primary focus:ring-primary h-5 w-5 shrink-0"
                                />
                            </label>
                        )}

                        {showProductSelector && (
                            <>
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-text-main ml-1">
                                        Cantidad de Prendas <span className="text-primary">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        inputMode="numeric"
                                        value={quantity}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (val === '') {
                                                setQuantity('');
                                            } else {
                                                const num = parseInt(val, 10);
                                                if (!isNaN(num) && num >= 1) {
                                                    setQuantity(num);
                                                }
                                            }
                                        }}
                                        className="block w-full pl-4 py-3 border-pink-100 rounded-xl bg-gray-50 text-text-main focus:ring-primary text-base sm:text-sm tabular-nums"
                                        placeholder="Ej: 2"
                                    />
                                    <p className="text-xs text-text-muted ml-1">
                                        {isOnlineSale
                                            ? 'Completá cada prenda para descontar stock y generar la tarea de producción'
                                            : 'Seleccioná cada prenda para descontarla del stock (no crea tarea de producción)'}
                                    </p>
                                </div>

                                <div className="h-px bg-gradient-to-r from-transparent via-pink-200 to-transparent my-2"></div>

                                {quantity && Number.isInteger(quantity) && quantity > 0 && Array.from({ length: quantity }).map((_, index) => {
                                    const product = products[index] || {};
                                    const resolution = productResolutions[index] || {};
                                    const resolvedItem = resolution.resolvedStockItem;
                                    const showSizeSelect = (isOnlineSale ? onlineFields.musculosaSize : true) && !resolution.isSingle;
                                    const hasSelectedPair = Boolean(product.productType && product.musculosaColor);
                                    const resolvedColorLabel = resolvedItem
                                        ? resolveColorInfo(resolvedItem.category, stockCategories, allColorOptions).name
                                        : '';
                                    const resolvedSizeLabel = resolution.effectiveSizeKey
                                        ? formatStockSizeLabel(resolution.effectiveSizeKey, allMusculosaSizes)
                                        : '';

                                    return (
                                        <div key={product.id || index} className="space-y-4 p-4 bg-pink-50/50 rounded-xl border border-pink-100">
                                            <h3 className="text-sm font-bold text-primary">Prenda {index + 1}</h3>

                                            {/* Selector rápido directo desde el inventario real */}
                                            {stockItems.length > 0 && (
                                                <div className="space-y-1.5">
                                                    <label className="text-xs font-semibold text-text-muted ml-1 block">
                                                        Vincular directo con Inventario (recomendado)
                                                    </label>
                                                    <select
                                                        value={product.stockId || ''}
                                                        onChange={(e) => handleSelectInventoryItem(index, e.target.value)}
                                                        className="block w-full pl-3.5 pr-8 py-2.5 border-pink-200 rounded-xl bg-white text-text-main focus:ring-primary focus:border-primary text-base sm:text-xs font-medium"
                                                    >
                                                        <option value="">Elegir producto del stock...</option>
                                                        {stockItems.map((item) => {
                                                            const colorLabel = resolveColorInfo(item.category, stockCategories, allColorOptions).name;
                                                            const total = getItemTotalStock(item);
                                                            const modeHint = isSingleSizeItem(item) ? ' · Talle único' : '';
                                                            return (
                                                                <option key={item.id} value={item.id}>
                                                                    {item.name} · {colorLabel} ({item.collection || 'Sin colección'}){modeHint} — {total} unid.
                                                                </option>
                                                            );
                                                        })}
                                                    </select>
                                                </div>
                                            )}

                                            {/* Si el cruce automático encontró más de una colección, dejar elegir */}
                                            {!product.stockId && resolution.candidates?.length > 1 && (
                                                <div className="space-y-1.5">
                                                    <label className="text-xs font-semibold text-amber-700 ml-1 block">
                                                        Hay {resolution.candidates.length} colecciones para esta prenda — elegí cuál descontar
                                                    </label>
                                                    <select
                                                        value={resolvedItem?.id || ''}
                                                        onChange={(e) => handleSelectInventoryItem(index, e.target.value)}
                                                        className="block w-full pl-3.5 py-2.5 border-amber-200 rounded-xl bg-amber-50 text-text-main focus:ring-primary focus:border-primary text-base sm:text-xs font-medium"
                                                    >
                                                        {resolution.candidates.map((cand) => {
                                                            const avail = getAvailableUnitsForSize(cand.item, product.musculosaSize);
                                                            return (
                                                                <option key={cand.item.id} value={cand.item.id}>
                                                                    {cand.item.name} · {cand.item.collection || 'Sin colección'} ({avail} disp.)
                                                                </option>
                                                            );
                                                        })}
                                                    </select>
                                                </div>
                                            )}

                                            {(isOnlineSale ? onlineFields.productType : true) && (
                                                <div className="space-y-1.5">
                                                    <label className="text-sm font-medium text-text-main ml-1">
                                                        Tipo de Prenda <span className="text-primary">*</span>
                                                    </label>
                                                    <select
                                                        value={product.productType || ''}
                                                        onChange={(e) => updateProduct(index, 'productType', e.target.value)}
                                                        className="block w-full pl-4 py-3 border-pink-100 rounded-xl bg-white text-text-main focus:ring-primary focus:border-primary text-base sm:text-sm"
                                                    >
                                                        <option value="">Seleccionar tipo...</option>
                                                        {allProductTypeOptions.map((pt) => (
                                                            <option key={pt.id} value={pt.id}>{pt.name}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            )}

                                            {isOnlineSale && onlineFields.musculosaDesign && (
                                                <>
                                                    <div className="space-y-1.5">
                                                        <label className="text-sm font-medium text-text-main ml-1">
                                                            Diseño <span className="text-primary">*</span>
                                                        </label>
                                                        <select
                                                            value={product.musculosaDesign || ''}
                                                            onChange={(e) => updateProduct(index, 'musculosaDesign', e.target.value)}
                                                            className="block w-full pl-4 py-3 border-pink-100 rounded-xl bg-white text-text-main focus:ring-primary focus:border-primary text-base sm:text-sm"
                                                        >
                                                            <option value="">Seleccionar diseño...</option>
                                                            {musculosaDesigns.map((design) => (
                                                                <option key={design.id} value={design.id}>{design.name}</option>
                                                            ))}
                                                            {product.musculosaDesign && !musculosaDesigns.some((d) => d.id === product.musculosaDesign) && (
                                                                <option value={product.musculosaDesign}>
                                                                    {allMusculosaDesigns.find((d) => d.id === product.musculosaDesign)?.name || product.musculosaDesign}
                                                                </option>
                                                            )}
                                                        </select>
                                                    </div>

                                                    {product.musculosaDesign === 'otro' && (
                                                        <div className="space-y-1.5">
                                                            <label className="text-sm font-medium text-text-main ml-1">
                                                                Especificar diseño <span className="text-primary">*</span>
                                                            </label>
                                                            <input
                                                                type="text"
                                                                value={product.musculosaCustomDesign || ''}
                                                                onChange={(e) => updateProduct(index, 'musculosaCustomDesign', e.target.value)}
                                                                className="block w-full pl-4 py-3 border-pink-100 rounded-xl bg-white text-text-main focus:ring-primary text-base sm:text-sm"
                                                                placeholder="Ej: Pato, Estrella..."
                                                            />
                                                        </div>
                                                    )}
                                                </>
                                            )}

                                            {(isOnlineSale ? onlineFields.musculosaColor : true) && (
                                                <div className="space-y-1.5">
                                                    <label className="text-sm font-medium text-text-main ml-1">
                                                        Color <span className="text-primary">*</span>
                                                    </label>
                                                    <select
                                                        value={product.musculosaColor || ''}
                                                        onChange={(e) => updateProduct(index, 'musculosaColor', e.target.value)}
                                                        className="block w-full pl-4 py-3 border-pink-100 rounded-xl bg-white text-text-main focus:ring-primary focus:border-primary text-base sm:text-sm"
                                                    >
                                                        <option value="">Seleccionar color...</option>
                                                        {allColorOptions.map((color) => (
                                                            <option key={color.id} value={color.id}>{color.name}</option>
                                                        ))}
                                                        {product.musculosaColor && !allColorOptions.some((c) => c.id === product.musculosaColor) && (
                                                            <option value={product.musculosaColor}>
                                                                {resolveColorInfo(product.musculosaColor, allColors).name}
                                                            </option>
                                                        )}
                                                    </select>
                                                </div>
                                            )}

                                            {resolution.isSingle ? (
                                                <div className="rounded-xl bg-white border border-pink-100 px-3.5 py-2.5 flex items-center justify-between text-xs">
                                                    <span className="font-semibold text-text-main">Talle único</span>
                                                    <span className="font-bold text-primary tabular-nums">{resolution.available} disponibles</span>
                                                </div>
                                            ) : showSizeSelect && (
                                                <div className="space-y-1.5">
                                                    <label className="text-sm font-medium text-text-main ml-1">
                                                        Talle <span className="text-primary">*</span>
                                                    </label>
                                                    <select
                                                        value={product.musculosaSize || ''}
                                                        onChange={(e) => updateProduct(index, 'musculosaSize', e.target.value)}
                                                        className="block w-full pl-4 py-3 border-pink-100 rounded-xl bg-white text-text-main focus:ring-primary focus:border-primary text-base sm:text-sm"
                                                    >
                                                        <option value="">Seleccionar talle...</option>
                                                        {(() => {
                                                            const sizeOptions = [...musculosaSizes];
                                                            if (
                                                                product.musculosaSize &&
                                                                product.musculosaSize !== 'unico' &&
                                                                !sizeOptions.some((s) => String(s.id).toLowerCase() === String(product.musculosaSize).toLowerCase())
                                                            ) {
                                                                const legacy = allMusculosaSizes.find(
                                                                    (s) => String(s.id).toLowerCase() === String(product.musculosaSize).toLowerCase()
                                                                );
                                                                sizeOptions.push(legacy || {
                                                                    id: product.musculosaSize,
                                                                    name: formatStockSizeLabel(product.musculosaSize, allMusculosaSizes)
                                                                });
                                                            }
                                                            return sizeOptions.map((size) => {
                                                                const sizeUnits = resolvedItem
                                                                    ? getAvailableUnitsForSize(resolvedItem, size.id) +
                                                                      (previouslyDeductedByKey.get(`${resolvedItem.id}::${String(size.id).toLowerCase()}`) || 0)
                                                                    : null;
                                                                return (
                                                                    <option key={size.id} value={size.id}>
                                                                        {size.name}{sizeUnits !== null ? ` (${sizeUnits} disp.)` : ''}
                                                                    </option>
                                                                );
                                                            });
                                                        })()}
                                                    </select>
                                                </div>
                                            )}

                                            {/* Feedback de stock en tiempo real (cero fallos silenciosos) */}
                                            {resolvedItem && resolution.effectiveSizeKey ? (
                                                resolution.hasEnoughStock ? (
                                                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-start gap-2 text-xs text-emerald-800">
                                                        <AppIcon name="check_circle" size={15} className="shrink-0 mt-0.5 text-emerald-600" />
                                                        <span className="tabular-nums">
                                                            Descontará de <strong>{resolvedItem.name} · {resolvedColorLabel}</strong> ({resolvedItem.collection || 'Sin colección'}) · {resolvedSizeLabel}:{' '}
                                                            <strong>{resolution.available - resolution.neededSoFar + 1} → {resolution.available - resolution.neededSoFar}</strong>
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 flex items-start gap-2 text-xs text-amber-800">
                                                        <AppIcon name="warning" size={15} className="shrink-0 mt-0.5 text-amber-600" />
                                                        <span className="tabular-nums">
                                                            Stock insuficiente en <strong>{resolvedItem.name} · {resolvedColorLabel}</strong> ({resolvedSizeLabel}: {Math.max(0, resolution.available)} disp.) — se guardará la venta sin descontar stock.
                                                        </span>
                                                    </div>
                                                )
                                            ) : hasSelectedPair && !resolvedItem ? (
                                                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 flex items-start gap-2 text-xs text-amber-800">
                                                    <AppIcon name="warning" size={15} className="shrink-0 mt-0.5 text-amber-600" />
                                                    <span>
                                                        Esta combinación no existe en Inventario — se guardará la venta sin descontar stock. Podés vincularla arriba o crear el producto en Stock.
                                                    </span>
                                                </div>
                                            ) : null}
                                        </div>
                                    );
                                })}

                                <div className="h-px bg-gradient-to-r from-transparent via-pink-200 to-transparent my-2"></div>
                            </>
                        )}

                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-text-main ml-1">Descripción {!isOnlineSale && '(Opcional)'}</label>
                            <input
                                type="text"
                                value={desc}
                                onChange={(e) => setDesc(e.target.value)}
                                className="block w-full pl-4 py-3 border-pink-100 rounded-xl bg-gray-50 text-text-main focus:ring-primary text-base sm:text-sm"
                                placeholder="Detalle adicional..."
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-text-main ml-1">Método de Pago</label>
                            <select
                                value={paymentMethod}
                                onChange={(e) => setPaymentMethod(e.target.value)}
                                className="block w-full pl-4 py-3 border-pink-100 rounded-xl bg-gray-50 text-text-main focus:ring-primary focus:border-primary text-base sm:text-sm"
                            >
                                <option value="">Seleccionar...</option>
                                {paymentMethods.map((method) => (
                                    <option key={method.id} value={method.id}>{method.name}</option>
                                ))}
                                {paymentMethod && !paymentMethods.some((m) => m.id === paymentMethod) && (
                                    <option value={paymentMethod}>
                                        {allPaymentMethods.find((m) => m.id === paymentMethod)?.name || paymentMethod}
                                    </option>
                                )}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-text-main ml-1">Categoría</label>
                            <div className="grid grid-cols-2 gap-3 mt-2">
                                {(() => {
                                    const visibleCats = [...transactionCategories];
                                    if (category && !visibleCats.some((c) => c.id === category)) {
                                        const legacyCat = allTransactionCategories.find((c) => c.id === category);
                                        visibleCats.push(legacyCat || { id: category, name: category, icon: 'category' });
                                    }
                                    return visibleCats.map((cat) => (
                                        <label key={cat.id} className="cursor-pointer relative group">
                                            <input
                                                type="radio"
                                                name="category"
                                                className="peer sr-only"
                                                checked={category === cat.id}
                                                onChange={() => setCategory(cat.id)}
                                            />
                                            <div className="flex flex-col items-center justify-center p-3 rounded-xl border border-pink-100 bg-gray-50 peer-checked:bg-pink-50 peer-checked:border-primary peer-checked:text-primary transition-all">
                                                <AppIcon name={cat.icon} size={22} className={`mb-1 ${category === cat.id ? 'text-primary' : 'text-gray-400'}`} />
                                                <span className="text-xs font-medium">{cat.name}</span>
                                            </div>
                                        </label>
                                    ));
                                })()}
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3">
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="w-full bg-primary text-white font-bold py-4 px-6 rounded-2xl shadow-lg active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSaving ? (
                                <>
                                    <span>Guardando...</span>
                                    <AppIcon name="progress_activity" size={20} className="animate-spin" />
                                </>
                            ) : (
                                <>
                                    <span>{isEditing ? 'Guardar Cambios' : 'Guardar'}</span>
                                    <AppIcon name="check" size={20} />
                                </>
                            )}
                        </button>
                        {isEditing && (
                            <button
                                type="button"
                                onClick={() => {
                                    const revertsStock = initialData.type === 'income' && (initialData.category === 'online' || initialData.deductStock === true);
                                    const message = initialData.category === 'online'
                                        ? 'Se eliminará este movimiento y se revertirán automáticamente el stock y las tareas de producción asociadas.'
                                        : revertsStock
                                            ? 'Se eliminará este movimiento y se reintegrará automáticamente el stock descontado.'
                                            : '¿Estás segura de que deseas eliminar este movimiento? Esta acción no se puede deshacer.';
                                    if (showCustomConfirm) {
                                        showCustomConfirm(
                                            'Eliminar Movimiento',
                                            message,
                                            () => onDelete(initialData.id),
                                            null,
                                            { variant: 'danger', confirmLabel: 'Eliminar' }
                                        );
                                    } else {
                                        onDelete(initialData.id);
                                    }
                                }}
                                disabled={isSaving}
                                className="w-full bg-red-50 text-red-500 font-bold py-4 rounded-2xl border border-red-100 active:scale-[0.98] hover:bg-red-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Eliminar
                            </button>
                        )}
                    </div>
                </form>
                </div>
            </main>
        </div>
    );
}

export default AddTransactionScreen;
