import React, { useState } from 'react';
import AppIcon from '../components/AppIcon';
import { useSettings } from '../context/SettingsContext';
import { isSingleSizeItem, parseOptionalMoney } from '../utils/stock';

function AddStockScreen({ onClose, onSave, onDelete, initialData, isSaving = false, showToast, showCustomConfirm }) {
    const { productTypes, colors, allColors } = useSettings();
    const initialIsSingle = isSingleSizeItem(initialData);

    const [name, setName] = useState(initialData?.name || '');
    const [collection, setCollection] = useState(initialData?.collection || '');
    const [category, setCategory] = useState(initialData?.category || '');
    const [historyDescription, setHistoryDescription] = useState('');

    // Modo de stock: 'sized' (S/M/L/XL) o 'single' (Talle único / Cantidad directa)
    const [stockMode, setStockMode] = useState(initialIsSingle ? 'single' : 'sized');
    const [stockUnico, setStockUnico] = useState(
        initialIsSingle ? String(initialData?.stock?.unico ?? '') : ''
    );

    // Estados individuales para talles
    const [stockS, setStockS] = useState(!initialIsSingle ? (initialData?.stock?.s || '') : '');
    const [stockM, setStockM] = useState(!initialIsSingle ? (initialData?.stock?.m || '') : '');
    const [stockL, setStockL] = useState(!initialIsSingle ? (initialData?.stock?.l || '') : '');
    const [stockXL, setStockXL] = useState(!initialIsSingle ? (initialData?.stock?.xl || '') : '');

    // Valorización opcional
    const [salePrice, setSalePrice] = useState(
        initialData?.salePrice != null ? String(initialData.salePrice) : ''
    );
    const [unitCost, setUnitCost] = useState(
        initialData?.unitCost != null ? String(initialData.unitCost) : ''
    );

    const hasLegacyName = Boolean(
        initialData?.name && !productTypes.some((t) => t.name === initialData.name)
    );

    const parsedSalePreview = parseOptionalMoney(salePrice);
    const parsedCostPreview = parseOptionalMoney(unitCost);
    const showMarginPreview =
        typeof parsedSalePreview === 'number' &&
        parsedSalePreview > 0 &&
        typeof parsedCostPreview === 'number' &&
        parsedCostPreview > 0;

    const handleModeChange = (nextMode) => {
        if (nextMode === stockMode) return;
        if (nextMode === 'single' && stockUnico === '') {
            const sizedSum =
                (parseInt(stockS, 10) || 0) +
                (parseInt(stockM, 10) || 0) +
                (parseInt(stockL, 10) || 0) +
                (parseInt(stockXL, 10) || 0);
            if (sizedSum > 0) {
                setStockUnico(String(sizedSum));
            }
        }
        setStockMode(nextMode);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!name || !category) {
            showToast?.('Completá el tipo de prenda y el color.', 'warning');
            return;
        }

        const parsedSalePrice = parseOptionalMoney(salePrice);
        const parsedUnitCost = parseOptionalMoney(unitCost);
        if (Number.isNaN(parsedSalePrice) || Number.isNaN(parsedUnitCost)) {
            showToast?.('El precio y el costo deben ser números válidos mayores o iguales a 0.', 'warning');
            return;
        }

        const stockPayload =
            stockMode === 'single'
                ? { unico: Math.max(0, parseInt(stockUnico, 10) || 0) }
                : {
                    s: Math.max(0, parseInt(stockS, 10) || 0),
                    m: Math.max(0, parseInt(stockM, 10) || 0),
                    l: Math.max(0, parseInt(stockL, 10) || 0),
                    xl: Math.max(0, parseInt(stockXL, 10) || 0)
                };

        const matchedType = productTypes.find((t) => t.name === name);

        const newItem = {
            id: initialData?.id || Date.now().toString(),
            name,
            productTypeId: matchedType?.id || initialData?.productTypeId || null,
            collection: collection || 'Sin colección',
            category,
            stockMode,
            stock: stockPayload,
            salePrice: parsedSalePrice && parsedSalePrice > 0 ? parsedSalePrice : null,
            unitCost: parsedUnitCost && parsedUnitCost > 0 ? parsedUnitCost : null,
            historyDescription: historyDescription
        };
        onSave(newItem);
    };

    const isEditing = !!initialData;

    return (
        <div className="fixed inset-0 z-50 bg-background-light flex flex-col animate-slide-up">
            <header className="bg-background-light/95 backdrop-blur-md sticky top-0 z-20 border-b border-pink-100/60">
                <div className="max-w-xl mx-auto w-full flex items-center justify-between px-5 sm:px-6 pt-safe-4 pb-3.5">
                    <button onClick={onClose} className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-pink-50 text-text-main transition-colors">
                        <AppIcon name="arrow_back" size={22} />
                    </button>
                    <h2 className="text-text-main text-lg font-bold tracking-tight">{isEditing ? 'Editar Producto' : 'Nuevo Producto'}</h2>
                    <button className="w-10 h-10 opacity-0 pointer-events-none"><AppIcon name="more_vert" size={22} /></button>
                </div>
            </header>
            <main className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 pb-32">
                <div className="max-w-xl mx-auto w-full">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="bg-white rounded-2xl shadow-soft p-6 space-y-5 border border-pink-50">
                        {/* Tipo de prenda */}
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-text-main ml-1">Tipo de Prenda</label>
                            <select value={name} onChange={e => setName(e.target.value)} className="block w-full px-4 py-3 border-pink-100 rounded-xl bg-gray-50 text-text-main focus:ring-primary focus:border-primary text-base sm:text-sm">
                                <option value="">Seleccionar tipo...</option>
                                {hasLegacyName && (
                                    <option value={initialData.name}>{initialData.name}</option>
                                )}
                                {productTypes.map(type => (
                                    <option key={type.id} value={type.name}>{type.name}</option>
                                ))}
                            </select>
                        </div>
                        {/* Colección */}
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-text-main ml-1">Colección / Detalle</label>
                            <input value={collection} onChange={e => setCollection(e.target.value)} className="block w-full px-4 py-3 border-pink-100 rounded-xl bg-gray-50 text-text-main focus:ring-primary focus:border-primary text-base sm:text-sm placeholder-gray-400" placeholder="Ej: Verano '24" />
                        </div>

                        {/* Modo y Stock */}
                        <div className="space-y-3">
                            <label className="text-sm font-medium text-text-main ml-1 block">Control de Stock</label>
                            <div className="grid grid-cols-2 gap-1.5 bg-gray-100/80 p-1 rounded-xl border border-pink-50">
                                <button
                                    type="button"
                                    onClick={() => handleModeChange('sized')}
                                    className={`py-2 px-2 rounded-lg text-xs font-bold transition-all ${stockMode === 'sized' ? 'bg-white text-primary shadow-sm' : 'text-text-muted hover:text-text-main'}`}
                                >
                                    Por talles (S–XL)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleModeChange('single')}
                                    className={`py-2 px-2 rounded-lg text-xs font-bold transition-all ${stockMode === 'single' ? 'bg-white text-primary shadow-sm' : 'text-text-muted hover:text-text-main'}`}
                                >
                                    Talle único / Cantidad
                                </button>
                            </div>

                            {stockMode === 'sized' ? (
                                <div className="flex gap-3">
                                    <div className="flex-1">
                                        <label className="text-xs text-text-muted mb-1 block text-center">S</label>
                                        <input type="number" min="0" inputMode="numeric" value={stockS} onChange={e => setStockS(e.target.value)} className="block w-full px-2 py-3 text-center border-pink-100 rounded-xl bg-gray-50 text-text-main focus:ring-primary focus:border-primary text-base sm:text-sm tabular-nums placeholder-gray-300 focus:placeholder:opacity-0" placeholder="0" />
                                    </div>
                                    <div className="flex-1">
                                        <label className="text-xs text-text-muted mb-1 block text-center">M</label>
                                        <input type="number" min="0" inputMode="numeric" value={stockM} onChange={e => setStockM(e.target.value)} className="block w-full px-2 py-3 text-center border-pink-100 rounded-xl bg-gray-50 text-text-main focus:ring-primary focus:border-primary text-base sm:text-sm tabular-nums placeholder-gray-300 focus:placeholder:opacity-0" placeholder="0" />
                                    </div>
                                    <div className="flex-1">
                                        <label className="text-xs text-text-muted mb-1 block text-center">L</label>
                                        <input type="number" min="0" inputMode="numeric" value={stockL} onChange={e => setStockL(e.target.value)} className="block w-full px-2 py-3 text-center border-pink-100 rounded-xl bg-gray-50 text-text-main focus:ring-primary focus:border-primary text-base sm:text-sm tabular-nums placeholder-gray-300 focus:placeholder:opacity-0" placeholder="0" />
                                    </div>
                                    <div className="flex-1">
                                        <label className="text-xs text-text-muted mb-1 block text-center">XL</label>
                                        <input type="number" min="0" inputMode="numeric" value={stockXL} onChange={e => setStockXL(e.target.value)} className="block w-full px-2 py-3 text-center border-pink-100 rounded-xl bg-gray-50 text-text-main focus:ring-primary focus:border-primary text-base sm:text-sm tabular-nums placeholder-gray-300 focus:placeholder:opacity-0" placeholder="0" />
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-1">
                                    <label className="text-xs text-text-muted ml-1 block">Cantidad disponible</label>
                                    <input
                                        type="number"
                                        min="0"
                                        inputMode="numeric"
                                        value={stockUnico}
                                        onChange={e => setStockUnico(e.target.value)}
                                        className="block w-full px-4 py-3 border-pink-100 rounded-xl bg-gray-50 text-text-main focus:ring-primary focus:border-primary text-base sm:text-sm tabular-nums placeholder-gray-300 focus:placeholder:opacity-0"
                                        placeholder="0"
                                    />
                                </div>
                            )}
                        </div>

                        {/* Valorización (Opcional) */}
                        <div className="space-y-2 pt-2 border-t border-pink-50">
                            <div className="flex items-center justify-between ml-1">
                                <label className="text-sm font-medium text-text-main">Valorización</label>
                                <span className="text-[11px] font-medium text-text-muted">Opcional</span>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs text-text-muted ml-1 block">Precio de venta</label>
                                    <div className="relative">
                                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted font-semibold text-sm">$</span>
                                        <input
                                            type="number"
                                            min="0"
                                            step="any"
                                            inputMode="decimal"
                                            value={salePrice}
                                            onChange={e => setSalePrice(e.target.value)}
                                            className="block w-full pl-8 pr-3 py-3 border-pink-100 rounded-xl bg-gray-50 text-text-main focus:ring-primary focus:border-primary text-base sm:text-sm tabular-nums placeholder-gray-400 focus:placeholder:opacity-0"
                                            placeholder="Opcional"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs text-text-muted ml-1 block">Costo unitario</label>
                                    <div className="relative">
                                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted font-semibold text-sm">$</span>
                                        <input
                                            type="number"
                                            min="0"
                                            step="any"
                                            inputMode="decimal"
                                            value={unitCost}
                                            onChange={e => setUnitCost(e.target.value)}
                                            className="block w-full pl-8 pr-3 py-3 border-pink-100 rounded-xl bg-gray-50 text-text-main focus:ring-primary focus:border-primary text-base sm:text-sm tabular-nums placeholder-gray-400 focus:placeholder:opacity-0"
                                            placeholder="Opcional"
                                        />
                                    </div>
                                </div>
                            </div>
                            {showMarginPreview && (
                                <p className="text-xs text-text-muted ml-1 tabular-nums">
                                    Margen unitario estimado:{' '}
                                    <span className={`font-bold ${parsedSalePreview - parsedCostPreview >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                        ${Math.round(parsedSalePreview - parsedCostPreview).toLocaleString()} ({(((parsedSalePreview - parsedCostPreview) / parsedSalePreview) * 100).toFixed(0)}%)
                                    </span>
                                </p>
                            )}
                        </div>

                        {/* Colores (fuente unificada de Sala de Control) */}
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-text-main ml-1">Color</label>
                            <div className="grid grid-cols-2 gap-3 mt-2">
                                {(() => {
                                    const availableColors = [...colors];
                                    if (initialData?.category && !availableColors.some((c) => c.id === initialData.category)) {
                                        const legacyColor = allColors.find((c) => c.id === initialData.category);
                                        availableColors.push(legacyColor || {
                                            id: initialData.category,
                                            name: initialData.category,
                                            hex: null,
                                            colorCode: 'bg-gray-400'
                                        });
                                    }
                                    return availableColors.map((cat) => (
                                        <label key={cat.id} className="cursor-pointer relative group">
                                            <input type="radio" name="stock_category" className="peer sr-only" checked={category === cat.id} onChange={() => setCategory(cat.id)} />
                                            <div className="flex items-center justify-center p-3 rounded-xl border border-pink-100 bg-gray-50 peer-checked:bg-pink-50 peer-checked:border-primary peer-checked:text-primary transition-all">
                                                {cat.hex ? (
                                                    <div
                                                        className="w-3 h-3 rounded-full mr-2 shrink-0 border border-black/15"
                                                        style={{ backgroundColor: cat.hex }}
                                                    ></div>
                                                ) : (
                                                    <div className={`w-3 h-3 rounded-full mr-2 shrink-0 ${cat.colorCode || 'bg-gray-400'}`}></div>
                                                )}
                                                <span className="text-xs font-medium truncate">{cat.name}</span>
                                            </div>
                                        </label>
                                    ));
                                })()}
                            </div>
                        </div>
                    </div>

                    {/* Descripción para el historial (opcional) */}
                    <div className="bg-pink-50/50 rounded-2xl shadow-sm p-6 space-y-3 border border-pink-100">
                        <div className="flex items-center gap-2">
                            <AppIcon name="history" size={20} className="text-primary" />
                            <label className="text-sm font-medium text-text-main">Nota para el Historial (Opcional)</label>
                        </div>
                        <input
                            value={historyDescription}
                            onChange={e => setHistoryDescription(e.target.value)}
                            className="block w-full px-4 py-3 border-pink-100 rounded-xl bg-white text-text-main focus:ring-primary focus:border-primary text-base sm:text-sm placeholder-gray-400"
                            placeholder="Ej: Reposición de stock, corrección de inventario, etc."
                        />
                        <p className="text-xs text-text-muted">Esta nota se guardará en el historial para recordar el motivo del cambio</p>
                    </div>

                    <div className="flex flex-col gap-3">
                        <button 
                            type="submit" 
                            disabled={isSaving}
                            className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-4 px-6 rounded-2xl shadow-lg shadow-pink-500/30 active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSaving ? (
                                <>
                                    <span>Guardando...</span>
                                    <AppIcon name="progress_activity" size={20} className="animate-spin" />
                                </>
                            ) : (
                                <>
                                    <span>{isEditing ? 'Guardar Cambios' : 'Crear Producto'}</span>
                                    <AppIcon name="check" size={20} />
                                </>
                            )}
                        </button>
                        {isEditing && (
                            <button 
                                type="button" 
                                onClick={() => {
                                    if (showCustomConfirm) {
                                        showCustomConfirm(
                                            'Eliminar Producto',
                                            `Se eliminará "${initialData.name}" del inventario y se registrará la baja en el historial de stock.`,
                                            () => onDelete(initialData.id),
                                            null,
                                            { variant: 'danger', confirmLabel: 'Eliminar' }
                                        );
                                    } else {
                                        onDelete(initialData.id);
                                    }
                                }} 
                                disabled={isSaving}
                                className="w-full bg-red-50 text-red-500 font-bold py-4 px-6 rounded-2xl border border-red-100 active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-lg hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <span>Eliminar Producto</span>
                                <AppIcon name="delete" size={20} />
                            </button>
                        )}
                    </div>
                </form>
                </div>
            </main>
        </div>
    );
}

export default AddStockScreen;
