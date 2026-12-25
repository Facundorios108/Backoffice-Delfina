import React, { useState } from 'react';
import AppIcon from '../components/AppIcon';
import { formatDateTimeAR } from '../utils/dates';
import { formatStockSizeLabel, resolveColorInfo, getSizedKeysFromStock } from '../utils/stock';
import { useSettings } from '../context/SettingsContext';

function StockHistoryView({ onClose, history, isLoading = false }) {
    const { allColors, allMusculosaSizes } = useSettings();
    const [visibleCount, setVisibleCount] = useState(50);
    const visibleHistory = history.slice(0, visibleCount);

    const getActionIcon = (action) => {
        switch (action) {
            case 'create': return 'add_circle';
            case 'update': return 'edit';
            case 'delete': return 'delete';
            case 'sale': return 'shopping_cart';
            default: return 'info';
        }
    };

    const getActionColor = (action) => {
        switch (action) {
            case 'create': return 'text-green-600 bg-green-50';
            case 'update': return 'text-blue-600 bg-blue-50';
            case 'delete': return 'text-red-600 bg-red-50';
            case 'sale': return 'text-primary bg-pink-50';
            default: return 'text-gray-600 bg-gray-50';
        }
    };

    const getActionLabel = (action) => {
        switch (action) {
            case 'create': return 'Creación';
            case 'update': return 'Actualización';
            case 'delete': return 'Eliminación';
            case 'sale': return 'Venta';
            default: return 'Movimiento';
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-background-light flex flex-col animate-slide-up">
            <header className="bg-background-light/95 backdrop-blur-md sticky top-0 z-20 border-b border-pink-100/60">
                <div className="max-w-xl mx-auto w-full flex items-center justify-between px-5 sm:px-6 pt-safe-4 pb-3.5">
                    <button onClick={onClose} className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-pink-50 text-text-main transition-colors">
                        <AppIcon name="arrow_back" size={22} />
                    </button>
                    <h2 className="text-text-main text-lg font-bold tracking-tight">Historial de Stock</h2>
                    <button className="w-10 h-10 opacity-0 pointer-events-none"></button>
                </div>
            </header>

            <main className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 pb-32">
                <div className="max-w-xl mx-auto w-full space-y-4">
                {isLoading ? (
                    Array.from({ length: 4 }).map((_, idx) => (
                        <div key={idx} className="bg-white rounded-2xl shadow-soft p-4 border border-pink-50 animate-pulse">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-full bg-pink-100/70 shrink-0"></div>
                                <div className="flex-1 space-y-2">
                                    <div className="h-4 w-28 bg-gray-100 rounded-md"></div>
                                    <div className="h-4 w-40 bg-gray-200 rounded-md"></div>
                                    <div className="h-3 w-24 bg-gray-100 rounded-md"></div>
                                </div>
                            </div>
                        </div>
                    ))
                ) : history.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <AppIcon name="history" size={56} className="text-gray-300 mb-4" />
                        <p className="text-text-muted text-sm">No hay movimientos registrados aún</p>
                    </div>
                ) : (
                    <>
                        {visibleHistory.map((entry, index) => (
                        <div key={entry.id || index} className="bg-white rounded-2xl shadow-soft p-4 border border-pink-50">
                            <div className="flex items-start gap-3">
                                <div className={`flex items-center justify-center w-10 h-10 rounded-full ${getActionColor(entry.action)}`}>
                                    <AppIcon name={getActionIcon(entry.action)} size={20} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className={`px-2 py-0.5 rounded-md text-xs font-bold ${getActionColor(entry.action)}`}>
                                            {getActionLabel(entry.action)}
                                        </span>
                                        <span className="text-xs text-text-muted">{formatDateTimeAR(entry.createdAt)}</span>
                                    </div>

                                    <h4 className="text-text-main font-bold text-sm">{entry.itemName}</h4>
                                    <p className="text-text-muted text-xs">
                                        {resolveColorInfo(entry.itemColor, allColors).name}
                                    </p>

                                    {entry.changes && entry.changes.length > 0 && (
                                        <div className="mt-2 space-y-1">
                                            {entry.changes.map((change, idx) => {
                                                const normalizedLabel = formatStockSizeLabel(change.size);
                                                const changePrefix = normalizedLabel === 'Único'
                                                    ? 'Cantidad (Único):'
                                                    : change.size === 'Total'
                                                        ? 'Total:'
                                                        : `Talle ${change.size}:`;
                                                return (
                                                <div key={idx} className="flex items-center gap-2 text-xs">
                                                    <span className="font-medium text-text-main">{changePrefix}</span>
                                                    <span className="text-text-muted tabular-nums">{change.oldValue}</span>
                                                    <AppIcon name="arrow_forward" size={14} className="text-primary" />
                                                    <span className={`font-bold tabular-nums ${change.difference > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                        {change.newValue}
                                                    </span>
                                                    <span className={`text-xs tabular-nums ${change.difference > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                        ({change.difference > 0 ? '+' : ''}{change.difference})
                                                    </span>
                                                </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {entry.stock && !entry.changes && (
                                        <div className="mt-2 flex flex-wrap gap-2 text-xs text-text-muted tabular-nums">
                                            {(() => {
                                                const sizedKeys = getSizedKeysFromStock(entry.stock);
                                                if (typeof entry.stock.unico === 'number' && sizedKeys.length === 0) {
                                                    return <span>Cantidad (Talle único): {entry.stock.unico}</span>;
                                                }
                                                const orderIndex = (k) => {
                                                    const idx = allMusculosaSizes.findIndex((s) => String(s.id).toLowerCase() === String(k).toLowerCase());
                                                    return idx === -1 ? 999 : idx;
                                                };
                                                const sorted = [...sizedKeys].sort((a, b) => orderIndex(a) - orderIndex(b) || a.localeCompare(b));
                                                return sorted.map((k) => (
                                                    <span key={k}>
                                                        {formatStockSizeLabel(k, allMusculosaSizes)}: {entry.stock[k] || 0}
                                                    </span>
                                                ));
                                            })()}
                                        </div>
                                    )}

                                    {entry.description && (
                                        <p className="mt-2 text-xs text-text-muted italic bg-pink-50/50 rounded-lg px-2 py-1">
                                            "{entry.description}"
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                        ))}
                        {visibleCount < history.length && (
                            <button
                                onClick={() => setVisibleCount(prev => prev + 50)}
                                className="w-full py-3.5 px-4 rounded-2xl bg-white border border-pink-100 text-primary text-sm font-bold shadow-sm hover:bg-pink-50 transition-colors active:scale-[0.98]"
                            >
                                Mostrar más registros ({history.length - visibleCount} restantes)
                            </button>
                        )}
                    </>
                )}
                </div>
            </main>
        </div>
    );
}

export default StockHistoryView;
