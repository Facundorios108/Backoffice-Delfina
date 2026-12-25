import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import AppIcon from '../components/AppIcon';
import { useSettings } from '../context/SettingsContext';
import { exportTransactionsCSV, canShareCsvFiles } from '../utils/csvExport';
import DetailedTransactionItem from '../components/DetailedTransactionItem';

function TransactionsView({ transactions, totals, onTransactionClick, initialFilterType = 'all', initialFilterDate = 'all', showToast }) {
    const { transactionCategories, paymentMethods, allTransactionCategories, allPaymentMethods } = useSettings();
    const scrollRef = useRef(null);

    // --- State para Filtros ---
    const [filterDate, setFilterDate] = useState(initialFilterDate);
    const [filterCategory, setFilterCategory] = useState('all');
    const [filterType, setFilterType] = useState(initialFilterType);
    const [filterPaymentMethod, setFilterPaymentMethod] = useState('all');
    const [customRange, setCustomRange] = useState({ start: '', end: '' });
    const [searchQuery, setSearchQuery] = useState('');
    const supportsShare = useMemo(() => canShareCsvFiles(), []);

    const [activeDropdown, setActiveDropdown] = useState(null);
    const [showCustomDateModal, setShowCustomDateModal] = useState(false);
    const [visibleCount, setVisibleCount] = useState(50);

    useEffect(() => {
        setVisibleCount(50);
    }, [filterDate, filterCategory, filterType, filterPaymentMethod, customRange, searchQuery]);

    const hasActiveFilters = filterDate !== 'all'
        || filterCategory !== 'all'
        || filterType !== 'all'
        || filterPaymentMethod !== 'all'
        || searchQuery.trim() !== '';

    const clearAllFilters = () => {
        setFilterDate('all');
        setFilterCategory('all');
        setFilterType('all');
        setFilterPaymentMethod('all');
        setCustomRange({ start: '', end: '' });
        setSearchQuery('');
    };

    useEffect(() => {
        const handleClick = () => setActiveDropdown(null);
        if (activeDropdown) window.addEventListener('click', handleClick);
        return () => window.removeEventListener('click', handleClick);
    }, [activeDropdown]);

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

    // --- Lógica de Filtrado ---
    const filteredTransactions = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return transactions.filter(tx => {
            const dateStr = tx.fullDate || "2023-01-01";
            const [y, m, d] = dateStr.split('-').map(Number);
            const txDate = new Date(y, m - 1, d);
            const now = new Date();
            now.setHours(0, 0, 0, 0);

            let dateMatch = true;
            if (filterDate === 'year') dateMatch = txDate.getFullYear() === now.getFullYear();
            else if (filterDate === 'month') dateMatch = txDate.getMonth() === now.getMonth() && txDate.getFullYear() === now.getFullYear();
            else if (filterDate === 'week') {
                const day = now.getDay() || 7; if (day !== 1) now.setHours(-24 * (day - 1));
                const weekStart = now.getTime(); const weekEnd = weekStart + (7 * 24 * 60 * 60 * 1000);
                const txTime = txDate.getTime(); dateMatch = txTime >= weekStart && txTime < weekEnd;
            } else if (filterDate === 'custom') {
                if (customRange.start && customRange.end) {
                    const start = new Date(customRange.start + 'T00:00:00').getTime();
                    const end = new Date(customRange.end + 'T23:59:59').getTime();
                    const txTime = txDate.getTime(); dateMatch = txTime >= start && txTime <= end;
                }
            }

            let catMatch = filterCategory === 'all' || tx.category === filterCategory;
            let typeMatch = filterType === 'all' || tx.type === filterType;

            // Filtro de método de pago: si está activo, solo mostrar las que coincidan
            let paymentMatch = true;
            if (filterPaymentMethod !== 'all') {
                paymentMatch = tx.paymentMethod === filterPaymentMethod;
            }

            let searchMatch = true;
            if (q) {
                const catName = allTransactionCategories.find(c => c.id === tx.category)?.name || '';
                searchMatch = (tx.title || '').toLowerCase().includes(q)
                    || (tx.description || '').toLowerCase().includes(q)
                    || (tx.subtitle || '').toLowerCase().includes(q)
                    || catName.toLowerCase().includes(q);
            }

            return dateMatch && catMatch && typeMatch && paymentMatch && searchMatch;
        }).sort((a, b) => {
            const dateA = a.fullDate || "2023-01-01";
            const dateB = b.fullDate || "2023-01-01";
            return dateB.localeCompare(dateA);
        });
    }, [transactions, filterDate, filterCategory, filterType, customRange, filterPaymentMethod, searchQuery, allTransactionCategories]);

    const visibleTransactions = useMemo(
        () => filteredTransactions.slice(0, visibleCount),
        [filteredTransactions, visibleCount]
    );

    const grouped = useMemo(() => {
        return visibleTransactions.reduce((acc, tx) => {
            const parts = (tx.fullDate || "").split('-').map(Number);
            let label = "Sin fecha";
            if (parts.length === 3 && !parts.some(isNaN)) {
                const [y, m, d] = parts;
                const dateObj = new Date(y, m - 1, d);
                const today = new Date();
                const yesterday = new Date(today);
                yesterday.setDate(yesterday.getDate() - 1);

                label = dateObj.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
                if (dateObj.toDateString() === today.toDateString()) label = "Hoy";
                else if (dateObj.toDateString() === yesterday.toDateString()) label = "Ayer";
            }

            if (!acc[label]) acc[label] = [];
            acc[label].push(tx);
            return acc;
        }, {});
    }, [visibleTransactions]);
    const sections = Object.keys(grouped);

    const getFilterLabel = () => {
        if (filterDate === 'all') return 'Todo';
        if (filterDate === 'year') return 'Este Año';
        if (filterDate === 'month') return 'Este Mes';
        if (filterDate === 'week') return 'Esta Semana';
        if (filterDate === 'custom') return 'Personalizado';
    };

    const exportToCSV = async (share = false) => {
        const res = await exportTransactionsCSV(filteredTransactions, allTransactionCategories, allPaymentMethods, { share });
        if (res.cancelled) return;
        if (!res.ok) {
            showToast?.('No hay movimientos para exportar con estos filtros.', 'warning');
            return;
        }
        showToast?.(res.shared ? 'CSV compartido' : 'Movimientos exportados a CSV', 'success');
    };

    const getCategoryLabel = () => {
        if (filterCategory === 'all') return 'Categoría';
        const cat = allTransactionCategories.find(c => c.id === filterCategory);
        return cat ? cat.name : 'Categoría';
    };

    const getTypeLabel = () => {
        if (filterType === 'all') return 'Tipo';
        if (filterType === 'income') return 'Ingresos';
        if (filterType === 'expense') return 'Egresos';
    };

    const getPaymentMethodLabel = () => {
        if (filterPaymentMethod === 'all') return 'Pago';
        const method = allPaymentMethods.find(m => m.id === filterPaymentMethod);
        return method ? method.name : 'Pago';
    };

    return (
        <div className="flex flex-col h-full bg-background-light">
            <div className="z-20 flex flex-col bg-background-light/90 backdrop-blur-xl sticky top-0 border-b border-pink-100/60">
                <div className="flex items-center justify-between px-5 sm:px-6 pt-safe-4 pb-3.5">
                    <div className="flex flex-col">
                        <h1 className="font-display text-xl font-extrabold tracking-tight text-text-main leading-tight">Mis Movimientos</h1>
                        <p className="text-xs text-text-muted font-medium">Control de caja</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        {supportsShare && (
                            <button onClick={() => exportToCSV(true)} className="flex items-center justify-center h-10 w-10 shrink-0 rounded-full bg-white border border-pink-100/80 text-primary hover:bg-pink-50 transition-all active:scale-95 shadow-card" title="Compartir CSV" aria-label="Compartir CSV">
                                <AppIcon name="share" size={18} />
                            </button>
                        )}
                        <button onClick={() => exportToCSV(false)} className="flex items-center justify-center h-10 w-10 shrink-0 rounded-full bg-white border border-pink-100/80 text-text-muted hover:text-primary hover:border-pink-200 hover:bg-pink-50/50 transition-all active:scale-95 shadow-card" title="Exportar Movimientos a CSV" aria-label="Exportar Movimientos a CSV">
                            <AppIcon name="download" size={18} />
                        </button>
                    </div>
                </div>
                <div className="px-5 sm:px-6 pb-2.5">
                    <div className="relative">
                        <AppIcon name="search" size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-pink-300" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Buscar por título, descripción o cliente..."
                            className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-pink-100/80 bg-white shadow-card text-base sm:text-sm text-text-main placeholder-gray-400 focus:ring-2 focus:ring-primary/30 focus:border-primary/40"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-primary"
                                aria-label="Limpiar búsqueda"
                            >
                                <AppIcon name="close" size={15} />
                            </button>
                        )}
                    </div>
                </div>
                <div className="flex w-full gap-2 flex-wrap px-5 sm:px-6 pb-3.5 relative">
                    {/* Fecha */}
                    <div className="relative shrink-0">
                        <button onClick={(e) => { e.stopPropagation(); setActiveDropdown(activeDropdown === 'date' ? null : 'date'); }} className={`group flex h-9 shrink-0 items-center justify-center gap-x-1.5 rounded-full pl-3.5 pr-2.5 shadow-card transition-all active:scale-95 ${filterDate !== 'all' ? 'bg-primary text-white shadow-sm' : 'bg-white border border-pink-100/80 text-text-muted hover:border-pink-200'}`}><AppIcon name="schedule" size={14} /><span className="text-xs font-semibold leading-normal capitalize">{getFilterLabel()}</span><AppIcon name="expand_more" size={15} /></button>
                        {activeDropdown === 'date' && (
                            <div className="absolute top-full mt-2 left-0 z-50 bg-white rounded-xl shadow-xl border border-gray-100 p-2 w-48 animate-fade-in">
                                <button onClick={() => setFilterDate('all')} className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-50">Todo</button>
                                <button onClick={() => setFilterDate('year')} className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-50">Este Año</button>
                                <button onClick={() => setFilterDate('month')} className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-50">Este Mes</button>
                                <button onClick={() => setFilterDate('week')} className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-50">Esta Semana</button>
                                <div className="h-px bg-gray-100 my-1"></div>
                                <button onClick={() => { setShowCustomDateModal(true); setFilterDate('custom'); setActiveDropdown(null); }} className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-50">Personalizado...</button>
                            </div>
                        )}
                    </div>

                    {/* Categoría */}
                    <div className="relative shrink-0">
                        <button onClick={(e) => { e.stopPropagation(); setActiveDropdown(activeDropdown === 'category' ? null : 'category'); }} className={`group flex h-9 shrink-0 items-center justify-center gap-x-1.5 rounded-full pl-3.5 pr-2.5 shadow-card border transition-all active:scale-95 ${filterCategory !== 'all' ? 'bg-primary text-white border-transparent' : 'bg-white border-pink-100/80 text-text-muted hover:border-pink-200'}`}><AppIcon name="category" size={14} /><span className="text-xs font-semibold leading-normal">{getCategoryLabel()}</span><AppIcon name="expand_more" size={15} /></button>
                        {activeDropdown === 'category' && (
                            <div className="absolute top-full mt-2 left-0 z-50 bg-white rounded-xl shadow-xl border border-gray-100 p-2 w-48 animate-fade-in max-h-60 overflow-y-auto">
                                <button onClick={() => setFilterCategory('all')} className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-50">Todas</button>
                                {transactionCategories.map(cat => (
                                    <button key={cat.id} onClick={() => setFilterCategory(cat.id)} className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-50">{cat.name}</button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Tipo */}
                    <div className="relative shrink-0">
                        <button onClick={(e) => { e.stopPropagation(); setActiveDropdown(activeDropdown === 'type' ? null : 'type'); }} className={`group flex h-9 shrink-0 items-center justify-center gap-x-1.5 rounded-full pl-3.5 pr-2.5 shadow-card border transition-all active:scale-95 ${filterType !== 'all' ? 'bg-primary text-white border-transparent' : 'bg-white border-pink-100/80 text-text-muted hover:border-pink-200'}`}><AppIcon name="insights" size={14} /><span className="text-xs font-semibold leading-normal">{getTypeLabel()}</span><AppIcon name="expand_more" size={15} /></button>
                        {activeDropdown === 'type' && (
                            <div className="absolute top-full mt-2 left-0 z-50 bg-white rounded-xl shadow-xl border border-gray-100 p-2 w-40 animate-fade-in">
                                <button onClick={() => setFilterType('all')} className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-50">Todos</button>
                                <button onClick={() => setFilterType('income')} className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-50">Ingresos</button>
                                <button onClick={() => setFilterType('expense')} className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-50">Egresos</button>
                            </div>
                        )}
                    </div>

                    {/* Pago */}
                    <div className="relative shrink-0">
                        <button onClick={(e) => { e.stopPropagation(); setActiveDropdown(activeDropdown === 'payment' ? null : 'payment'); }} className={`group flex h-9 shrink-0 items-center justify-center gap-x-1.5 rounded-full pl-3.5 pr-2.5 shadow-card border transition-all active:scale-95 ${filterPaymentMethod !== 'all' ? 'bg-primary text-white border-transparent' : 'bg-white border-pink-100/80 text-text-muted hover:border-pink-200'}`}><AppIcon name="credit_card" size={14} /><span className="text-xs font-semibold leading-normal">{getPaymentMethodLabel()}</span><AppIcon name="expand_more" size={15} /></button>
                        {activeDropdown === 'payment' && (
                            <div className="absolute top-full mt-2 left-0 z-50 bg-white rounded-xl shadow-xl border border-gray-100 p-2 w-48 animate-fade-in">
                                <button onClick={() => setFilterPaymentMethod('all')} className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-50">Todos</button>
                                {paymentMethods.map(method => (
                                    <button key={method.id} onClick={() => setFilterPaymentMethod(method.id)} className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-50">{method.name}</button>
                                ))}
                            </div>
                        )}
                    </div>
                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={clearAllFilters}
                            className="flex h-9 shrink-0 items-center justify-center gap-1 rounded-full px-3 bg-pink-50 text-primary border border-pink-200 text-xs font-bold hover:bg-pink-100 transition-all active:scale-95"
                        >
                            <AppIcon name="close" size={13} />
                            <span>Limpiar filtros</span>
                        </button>
                    )}
                </div>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto pb-24 scroll-smooth animate-fade-in">
                <div className="px-6 pt-6 pb-2">
                    <div className="flex w-full items-center justify-between rounded-2xl bg-gradient-to-br from-primary-soft to-white border border-primary/10 p-4 shadow-sm">
                        <div className="flex flex-col gap-1"><span className="text-xs font-semibold uppercase tracking-wider text-text-sub">Balance Total</span><span className="text-2xl font-bold text-text-main tabular-nums">${totals.totalBalance.toLocaleString()}</span></div>
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary shadow-sm"><AppIcon name="account_balance_wallet" size={22} /></div>
                    </div>
                </div>
                {sections.length === 0 ? <div className="flex flex-col items-center justify-center py-20 opacity-50"><AppIcon name="filter_list_off" size={44} className="mb-3 text-gray-300" /><p className="font-medium text-gray-400">No se encontraron movimientos</p></div> : sections.map(sectionDate => (
                    <div key={sectionDate} className="flex flex-col mt-4 first:mt-2">
                        <div className="sticky top-0 z-10 bg-background-light/95 backdrop-blur-sm px-6 py-3"><h3 className="text-sm font-bold uppercase tracking-wider text-text-sub capitalize">{sectionDate}</h3></div>
                        <div className="flex flex-col px-4 gap-2">{grouped[sectionDate].map(tx => <DetailedTransactionItem key={tx.id} data={tx} onClick={() => onTransactionClick(tx)} />)}</div>
                    </div>
                ))}
                {visibleCount < filteredTransactions.length && (
                    <div className="px-6 pt-6">
                        <button
                            onClick={() => setVisibleCount(prev => prev + 50)}
                            className="w-full py-3.5 px-4 rounded-2xl bg-white border border-pink-100 text-primary text-sm font-bold shadow-sm hover:bg-pink-50 transition-colors active:scale-[0.98]"
                        >
                            Mostrar más movimientos ({filteredTransactions.length - visibleCount} restantes)
                        </button>
                    </div>
                )}
                <div className="h-24"></div>
            </div>

            {showCustomDateModal && createPortal(
                <div
                    className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in"
                    onClick={() => setShowCustomDateModal(false)}
                >
                    <div
                        className="bg-white rounded-2xl p-6 w-full max-w-xs shadow-2xl animate-slide-up"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-lg font-bold text-text-main mb-4">Filtrar por Fecha</h3>
                        <div className="space-y-4">
                            <div><label className="text-xs font-semibold text-text-muted uppercase mb-1 block">Desde</label><input type="date" value={customRange.start} onChange={(e) => setCustomRange({ ...customRange, start: e.target.value })} className="w-full rounded-xl border-gray-200 bg-gray-50 text-base sm:text-sm focus:ring-primary focus:border-primary" /></div>
                            <div><label className="text-xs font-semibold text-text-muted uppercase mb-1 block">Hasta</label><input type="date" value={customRange.end} onChange={(e) => setCustomRange({ ...customRange, end: e.target.value })} className="w-full rounded-xl border-gray-200 bg-gray-50 text-base sm:text-sm focus:ring-primary focus:border-primary" /></div>
                            <div className="flex gap-2 pt-2">
                                <button onClick={() => { setShowCustomDateModal(false); setFilterDate('all'); }} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-text-muted font-medium text-sm">Cancelar</button>
                                <button onClick={() => setShowCustomDateModal(false)} className="flex-1 py-2.5 rounded-xl bg-primary text-white font-bold text-sm shadow-lg shadow-primary/30">Aplicar</button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

export default TransactionsView;
