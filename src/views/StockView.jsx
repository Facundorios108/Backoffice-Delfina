import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import AppIcon from '../components/AppIcon';
import { useSettings } from '../context/SettingsContext';
import { exportStockCSV, canShareCsvFiles } from '../utils/csvExport';
import { isSingleSizeItem, getItemTotalStock, hasValidMoney, resolveColorInfo, resolveItemSizeList } from '../utils/stock';

function StockView({ items, onItemClick, onOpenHistory, onQuickAdjust, showToast }) {
    const { colors, allColors, musculosaSizes, allMusculosaSizes } = useSettings();
    const supportsShare = useMemo(() => canShareCsvFiles(), []);
    const scrollRef = useRef(null);
    const [search, setSearch] = useState('');
    const [activeCategory, setActiveCategory] = useState('all');
    const [showNotifications, setShowNotifications] = useState(false);
    const [readNotifications, setReadNotifications] = useState(() => {
        try {
            const saved = localStorage.getItem('delfinaReadNotifications');
            return saved ? JSON.parse(saved) : [];
        } catch(e) { return []; }
    });

    // Scroll al top cuando la vista se monta o se vuelve a mostrar
    useEffect(() => {
        // Usar requestAnimationFrame para asegurar que el DOM está listo
        requestAnimationFrame(() => {
            if (scrollRef.current) {
                scrollRef.current.scrollTop = 0;
            }
            window.scrollTo(0, 0);
        });
    }, []);

    useEffect(() => {
        // Remover notificaciones leídas si el producto ya no tiene bajo stock
        const currentLowStockIds = items.filter(item => getItemTotalStock(item) <= 3).map(i => i.id);

        setReadNotifications(prev => {
            const valid = prev.filter(id => currentLowStockIds.includes(id));
            if (valid.length !== prev.length) {
                try { localStorage.setItem('delfinaReadNotifications', JSON.stringify(valid)); } catch(e){}
                return valid;
            }
            return prev;
        });
    }, [items]);

    const unreadNotifications = useMemo(() => {
        const lowStockList = [];
        items.forEach(item => {
            const itemTotal = getItemTotalStock(item);
            if (itemTotal <= 3) {
                lowStockList.push({ ...item, totalStock: itemTotal });
            }
        });
        return lowStockList.filter(item => !readNotifications.includes(item.id));
    }, [items, readNotifications]);

    const handleNotificationClick = (item) => {
        const newRead = [...readNotifications, item.id];
        setReadNotifications(newRead);
        try { localStorage.setItem('delfinaReadNotifications', JSON.stringify(newRead)); } catch(e){}
        
        setShowNotifications(false);
        setActiveCategory(item.category || 'all');
        setSearch(item.name);
    };

    // Filtros de Stock por Color
    const filteredItems = useMemo(() => {
        return items.filter(item => {
            const itemTotal = getItemTotalStock(item);
            const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
            
            if (activeCategory === 'low_stock') {
                return matchesSearch && itemTotal <= 3;
            }

            const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
            return matchesSearch && matchesCategory;
        });
    }, [items, search, activeCategory]);

    // Estadísticas Stock (Suma de talles)
    const stats = useMemo(() => {
        let totalItems = 0;
        let lowStockCount = 0;

        items.forEach(item => {
            const itemTotal = getItemTotalStock(item);
            totalItems += itemTotal;
            if (itemTotal <= 3) lowStockCount++;
        });

        return { totalItems, lowStockCount };
    }, [items]);

    const exportToCSV = async (share = false) => {
        const res = await exportStockCSV(filteredItems, allColors, { share, sizes: allMusculosaSizes });
        if (res.cancelled) return;
        if (!res.ok) {
            showToast?.('No hay items de stock para exportar.', 'warning');
            return;
        }
        showToast?.(res.shared ? 'Stock compartido' : 'Stock exportado a CSV', 'success');
    };

    return (
        <div className="flex flex-col h-full bg-background-light">
            <header className="flex items-center justify-between px-5 sm:px-6 pt-safe-4 pb-3.5 bg-background-light/90 backdrop-blur-xl sticky top-0 z-20 border-b border-pink-100/60">
                <div className="flex flex-col">
                    <h1 className="font-display text-xl font-extrabold text-text-main tracking-tight leading-tight">Inventario</h1>
                    <p className="text-xs text-text-muted font-medium">Gestión de stock</p>
                </div>
                <div className="flex gap-2">
                    {supportsShare && (
                        <button onClick={() => exportToCSV(true)} className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-card border border-pink-100/80 text-primary hover:bg-pink-50 transition-all active:scale-95" title="Compartir Stock CSV" aria-label="Compartir Stock CSV">
                            <AppIcon name="share" size={18} />
                        </button>
                    )}
                    <button onClick={() => exportToCSV(false)} className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-card border border-pink-100/80 text-text-muted hover:text-primary hover:bg-pink-50 transition-all active:scale-95" title="Exportar Stock a CSV" aria-label="Exportar Stock a CSV">
                        <AppIcon name="download" size={18} />
                    </button>
                    <button onClick={onOpenHistory} className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-card border border-pink-100/80 text-primary hover:bg-pink-50 transition-all active:scale-95" title="Historial de Stock" aria-label="Historial de Stock">
                        <AppIcon name="history" size={18} />
                    </button>
                    <div className="relative">
                        <button onClick={() => setShowNotifications(!showNotifications)} className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-card border border-pink-100/80 text-text-muted transition-all active:scale-95 hover:text-primary hover:bg-pink-50" aria-label="Notificaciones">
                            <AppIcon name="notifications" size={18} />
                            {unreadNotifications.length > 0 && (
                                <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-primary ring-2 ring-white animate-pulse"></span>
                            )}
                        </button>
                        {showNotifications && createPortal(
                            <>
                                <div className="fixed inset-0 z-[110] bg-black/20 backdrop-blur-[1px]" onClick={() => setShowNotifications(false)}></div>
                                <div className="fixed top-[calc(4.5rem+env(safe-area-inset-top))] right-4 left-4 sm:left-auto w-auto sm:w-80 max-w-sm ml-auto bg-white rounded-2xl shadow-2xl shadow-pink-500/10 border border-pink-100 p-0 overflow-hidden z-[111] animate-slide-up origin-top-right">
                                    <div className="flex justify-between items-center p-4 border-b border-pink-50 bg-pink-50/30">
                                        <h4 className="font-bold text-text-main text-sm uppercase tracking-wider">Notificaciones</h4>
                                        <span className={`${unreadNotifications.length > 0 ? 'bg-primary text-white' : 'bg-pink-100 text-primary'} text-[10px] font-bold px-2 py-0.5 rounded-full`}>{unreadNotifications.length}</span>
                                    </div>
                                    
                                    {unreadNotifications.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center py-8 text-center px-4">
                                            <div className="h-12 w-12 rounded-full bg-pink-50 flex items-center justify-center mb-3">
                                                <AppIcon name="notifications_paused" size={24} className="text-primary" />
                                            </div>
                                            <p className="text-text-main font-semibold text-sm">¡Todo al día!</p>
                                            <p className="text-text-muted text-xs mt-1 leading-relaxed">No tienes notificaciones<br/>nuevas en este momento.</p>
                                        </div>
                                    ) : (
                                        <div className="max-h-[60vh] overflow-y-auto">
                                            {unreadNotifications.map(item => {
                                                const catName = resolveColorInfo(item.category, allColors).name;
                                                return (
                                                    <div key={item.id} onClick={() => handleNotificationClick(item)} className="p-3 border-b border-pink-50 hover:bg-pink-50/50 cursor-pointer flex gap-3 transition-colors last:border-b-0 active:bg-pink-100">
                                                        <div className="h-10 w-10 shrink-0 rounded-full bg-red-50 text-red-500 flex items-center justify-center shadow-sm">
                                                            <AppIcon name="warning" size={20} />
                                                        </div>
                                                        <div className="flex-1 flex flex-col justify-center">
                                                            <p className="text-sm font-bold text-text-main line-clamp-1">{item.name} <span className="text-text-muted text-xs font-normal">({catName})</span></p>
                                                            <p className="text-xs text-text-muted font-medium mt-0.5">Stock crítico: <span className="text-red-500 font-bold">{item.totalStock}</span> unidades</p>
                                                        </div>
                                                        <div className="flex items-center">
                                                            <AppIcon name="chevron_right" size={16} className="text-pink-300" />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </>,
                            document.body
                        )}
                    </div>
                </div>
            </header>

            <main ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-2 space-y-6 pb-28 hide-scrollbar animate-fade-in">
                <section className="flex gap-3">
                    <div className="relative flex-1">
                        <AppIcon name="search" size={20} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-pink-300" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-11 pr-4 py-3.5 rounded-2xl border-none bg-white shadow-soft text-base sm:text-sm text-text-main focus:ring-2 focus:ring-primary/50 placeholder-pink-300/70"
                            placeholder="Buscar prendas..."
                            type="text"
                        />
                    </div>
                    <button onClick={() => setSearch('')} className="bg-white h-[52px] w-[52px] flex items-center justify-center rounded-2xl shadow-soft text-primary hover:bg-pink-50 transition-colors">
                        <AppIcon name="restart_alt" size={22} />
                    </button>
                </section>

                <section className="grid grid-cols-2 gap-4">
                    <div className="bg-primary rounded-2xl p-5 shadow-glow text-white relative overflow-hidden group">
                        <div className="absolute right-0 top-0 w-24 h-24 bg-white/10 rounded-full -mr-8 -mt-8 pointer-events-none group-hover:scale-110 transition-transform"></div>
                        <span className="text-pink-100 text-xs font-medium uppercase tracking-wider">Total Unidades</span>
                        <p className="text-3xl font-bold mt-1 tabular-nums">{stats.totalItems}</p>
                        <div className="flex items-center gap-1 mt-3 text-xs bg-white/20 w-fit px-2 py-1 rounded-lg backdrop-blur-sm">
                            <AppIcon name="check_circle" size={14} />
                            <span>Inventario OK</span>
                        </div>
                    </div>
                    <div onClick={() => setActiveCategory(activeCategory === 'low_stock' ? 'all' : 'low_stock')} className={`rounded-2xl p-5 shadow-soft flex flex-col justify-center cursor-pointer transition-all ${activeCategory === 'low_stock' ? 'bg-pink-50 border border-primary text-primary scale-[1.02]' : 'bg-white border border-pink-100 hover:bg-pink-50'}`}>
                        <span className="text-text-muted text-xs font-medium uppercase tracking-wider">Stock Bajo</span>
                        <div className="flex items-baseline gap-1 mt-1">
                            <p className="text-3xl font-bold text-text-main tabular-nums">{stats.lowStockCount}</p>
                            <span className="text-xs text-orange-500 font-medium">alertas</span>
                        </div>
                        <p className="text-xs text-text-muted mt-2">3 o menos unid.</p>
                    </div>
                </section>

                <section className="flex gap-3 overflow-x-auto hide-scrollbar pb-1">
                    <button
                        onClick={() => setActiveCategory('all')}
                        className={`px-5 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${activeCategory === 'all' ? 'bg-primary text-white shadow-md' : 'bg-white text-text-muted border border-pink-100'}`}>
                        Todas
                    </button>
                    {colors.map(cat => (
                        <button
                            key={cat.id}
                            onClick={() => setActiveCategory(cat.id)}
                            className={`px-5 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${activeCategory === cat.id ? 'bg-primary text-white shadow-md' : 'bg-white text-text-muted border border-pink-100 hover:bg-pink-50'}`}>
                            {cat.name}
                        </button>
                    ))}
                </section>

                <section className="space-y-4 pb-36">
                    {filteredItems.length === 0 ? (
                        <p className="text-text-muted text-sm text-center py-10">No se encontraron prendas.</p>
                    ) : (
                        filteredItems.map(item => {
                            // Calcular total y modo para la tarjeta
                            const isSingle = isSingleSizeItem(item);
                            const totalStock = getItemTotalStock(item);
                            const colorInfo = resolveColorInfo(item.category, allColors);
                            const cardSizes = isSingle ? [] : resolveItemSizeList(item, musculosaSizes, allMusculosaSizes);

                            return (
                                <div key={item.id} onClick={() => onItemClick(item)} className="bg-white p-3 rounded-2xl shadow-soft border border-pink-50 flex items-center gap-4 transition-transform active:scale-[0.99] cursor-pointer">
                                    <div className="h-20 w-20 shrink-0 rounded-xl overflow-hidden relative bg-gray-100 flex items-center justify-center text-primary">
                                        <AppIcon name="checkroom" size={32} />
                                        {item.category && (
                                            <div className="absolute bottom-1 right-1 px-2 py-0.5 rounded-md text-[10px] font-bold shadow-sm max-w-[90%] truncate" style={{
                                                backgroundColor: colorInfo.hex || '#cbd5e1',
                                                color: colorInfo.isLight ? '#111827' : '#fff',
                                                border: colorInfo.isLight ? '1px solid #d1d5db' : 'none'
                                            }}>
                                                {colorInfo.name}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-start">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <div className="min-w-0">
                                                    <h4 className="text-text-main font-bold text-base truncate pr-2">{item.name}</h4>
                                                    <p className="text-text-muted text-xs mt-0.5 truncate tabular-nums">
                                                        {item.collection}
                                                        {hasValidMoney(item.salePrice) && (
                                                            <span className="text-text-main/70 font-semibold"> · ${Math.round(item.salePrice).toLocaleString()}</span>
                                                        )}
                                                    </p>
                                                </div>
                                                {totalStock <= 3 && (
                                                    <span className="bg-orange-100 text-orange-600 border border-orange-200 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center shadow-sm shrink-0">
                                                        <AppIcon name="warning" size={12} className="mr-0.5" />
                                                        BAJO
                                                    </span>
                                                )}
                                            </div>
                                            <button className="text-gray-300 hover:text-primary shrink-0">
                                                <AppIcon name="edit" size={20} />
                                            </button>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 mt-3">
                                            {isSingle ? (
                                                <div
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="flex items-center justify-between gap-3 flex-1 bg-gray-50/90 border border-gray-100 rounded-xl py-2 px-3"
                                                >
                                                    <span className="text-[11px] font-bold uppercase tracking-wide text-text-muted">Talle único</span>
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            type="button"
                                                            disabled={totalStock <= 0 || !onQuickAdjust}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onQuickAdjust?.(item, 'unico', -1);
                                                            }}
                                                            className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-text-muted hover:text-rose-500 hover:border-rose-200 disabled:opacity-35 active:scale-90 transition-all"
                                                            aria-label={`Restar 1 ${item.name} talle único`}
                                                        >
                                                            <AppIcon name="remove" size={14} />
                                                        </button>
                                                        <span className="text-sm font-extrabold text-text-main tabular-nums min-w-[20px] text-center">{totalStock}</span>
                                                        <button
                                                            type="button"
                                                            disabled={!onQuickAdjust}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onQuickAdjust?.(item, 'unico', 1);
                                                            }}
                                                            className="w-7 h-7 rounded-lg bg-white border border-pink-100 flex items-center justify-center text-primary hover:bg-pink-50 active:scale-90 transition-all"
                                                            aria-label={`Sumar 1 ${item.name} talle único`}
                                                        >
                                                            <AppIcon name="add" size={14} />
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                /* Ajuste rápido +1 / -1 por talle dinámico */
                                                <div className={`grid gap-1.5 flex-1 ${cardSizes.length <= 4 ? 'grid-cols-4' : 'grid-cols-3 sm:grid-cols-4'}`}>
                                                    {cardSizes.map((sz) => {
                                                        const count = item.stock?.[sz.id] || 0;
                                                        return (
                                                            <div
                                                                key={sz.id}
                                                                onClick={(e) => e.stopPropagation()}
                                                                className="flex flex-col items-center bg-gray-50/90 border border-gray-100 rounded-xl py-1 px-1"
                                                            >
                                                                <span className="text-[10px] font-bold uppercase text-text-muted leading-none mb-1 truncate max-w-full">{sz.label}</span>
                                                                <div className="flex items-center justify-between w-full gap-0.5">
                                                                    <button
                                                                        type="button"
                                                                        disabled={count <= 0 || !onQuickAdjust}
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            onQuickAdjust?.(item, sz.id, -1);
                                                                        }}
                                                                        className="w-5 h-5 rounded-md bg-white border border-gray-200 flex items-center justify-center text-text-muted hover:text-rose-500 hover:border-rose-200 disabled:opacity-35 active:scale-90 transition-all"
                                                                        aria-label={`Restar 1 ${item.name} talle ${sz.label}`}
                                                                    >
                                                                        <AppIcon name="remove" size={11} />
                                                                    </button>
                                                                    <span className="text-xs font-extrabold text-text-main tabular-nums min-w-[14px] text-center">{count}</span>
                                                                    <button
                                                                        type="button"
                                                                        disabled={!onQuickAdjust}
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            onQuickAdjust?.(item, sz.id, 1);
                                                                        }}
                                                                        className="w-5 h-5 rounded-md bg-white border border-pink-100 flex items-center justify-center text-primary hover:bg-pink-50 active:scale-90 transition-all"
                                                                        aria-label={`Sumar 1 ${item.name} talle ${sz.label}`}
                                                                    >
                                                                        <AppIcon name="add" size={11} />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}

                                            {/* Badge de Total */}
                                            <div className={`flex flex-col items-center justify-center px-2.5 py-2 rounded-xl shrink-0 min-w-[42px] ${totalStock <= 3 ? 'bg-orange-50' : 'bg-emerald-50'}`}>
                                                <span className={`text-[9px] font-bold uppercase ${totalStock <= 3 ? 'text-orange-500' : 'text-emerald-600'}`}>Tot</span>
                                                <span className={`text-sm font-extrabold tabular-nums leading-tight ${totalStock <= 3 ? 'text-orange-600' : 'text-emerald-700'}`}>{totalStock}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </section>
            </main>
        </div>
    );
}

export default StockView;
