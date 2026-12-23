import React, { useState, useEffect, useRef } from 'react';
import AppIcon from '../components/AppIcon';
import DashboardTransactionItem from '../components/DashboardTransactionItem';
import FinancialChart from '../components/FinancialChart';

function DashboardView({ stats, transactions, onTransactionClick, onViewAll, onOpenAnalytics, onOpenProductionTasks, productionTasks, onNavigateToTransactions }) {
    const scrollRef = useRef(null);
    const [isBalanceHidden, setIsBalanceHidden] = useState(() => localStorage.getItem('delfinaHideBalance') === 'true');

    useEffect(() => {
        requestAnimationFrame(() => {
            if (scrollRef.current) {
                scrollRef.current.scrollTop = 0;
            }
            window.scrollTo(0, 0);
        });
    }, []);

    const tasksInProgress = productionTasks.filter((task) => task.status === 'produccion').length;
    const tasksPending = productionTasks.filter((task) => task.status === 'pendiente').length;
    const activeTasksCount = tasksInProgress + tasksPending;

    const toggleBalanceVisibility = (e) => {
        e.stopPropagation();
        const newVal = !isBalanceHidden;
        setIsBalanceHidden(newVal);
        localStorage.setItem('delfinaHideBalance', String(newVal));
    };

    return (
        <>
            {/* Header compacto unificado */}
            <header className="sticky top-0 z-20 flex items-center justify-between px-5 sm:px-6 pt-safe-4 pb-3.5 bg-background-light/90 backdrop-blur-xl border-b border-pink-100/60">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full overflow-hidden bg-white shadow-card border border-pink-100 shrink-0">
                        <img src="/logo-delfina-dashboard.webp" alt="Delfina Logo" className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0">
                        <h1 className="font-display text-xl font-extrabold tracking-tight text-text-main leading-tight truncate">
                            Delfina Concept
                        </h1>
                        <p className="text-xs text-text-muted font-medium">Resumen financiero</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onOpenAnalytics}
                    className="h-10 w-10 rounded-full bg-white border border-pink-100/80 shadow-card flex items-center justify-center text-text-muted hover:text-primary hover:border-pink-200 transition-all active:scale-95 shrink-0"
                    aria-label="Abrir Analytics"
                    title="Analytics"
                >
                    <AppIcon name="analytics" size={19} />
                </button>
            </header>

            <main ref={scrollRef} className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4 hide-scrollbar">
                <section className="w-full flex flex-col gap-3.5">
                    {/* Hero Balance Card */}
                    <div
                        onClick={onOpenAnalytics}
                        className="w-full bg-gradient-to-br from-primary via-[#eb1e83] to-[#b81163] border border-white/20 rounded-3xl p-6 shadow-glow text-white relative overflow-hidden flex flex-col justify-center min-h-[178px] group cursor-pointer transition-all duration-200 sm:hover:-translate-y-0.5 active:scale-[0.99]"
                    >
                        <div className="absolute right-0 top-0 w-44 h-44 bg-white/10 rounded-full -mr-16 -mt-16 pointer-events-none group-hover:scale-110 transition-transform duration-500"></div>
                        <div className="absolute left-0 bottom-0 w-28 h-28 bg-black/10 rounded-full -ml-10 -mb-12 pointer-events-none"></div>
                        <div className="relative z-10">
                            <div className="flex justify-between items-center">
                                <span className="text-pink-100 text-xs font-semibold uppercase tracking-widest">Balance Total</span>
                                <button
                                    type="button"
                                    onClick={toggleBalanceVisibility}
                                    className="text-pink-100 hover:text-white transition-colors p-1 rounded-full hover:bg-white/10"
                                    aria-label={isBalanceHidden ? 'Mostrar balance' : 'Ocultar balance'}
                                >
                                    <AppIcon name={isBalanceHidden ? 'visibility_off' : 'visibility'} size={20} />
                                </button>
                            </div>
                            <p className="font-display text-[36px] sm:text-[42px] font-extrabold tracking-tight leading-none mt-2 tabular-nums">
                                {isBalanceHidden ? '••• •••' : `$${stats.totalBalance.toLocaleString()}`}
                            </p>
                            <div className={`flex items-center gap-1.5 mt-4 text-xs w-fit px-3 py-1.5 rounded-full backdrop-blur-md border border-white/15 ${stats.isBalanceUp ? 'bg-white/20' : 'bg-black/25'}`}>
                                <AppIcon name={stats.isBalanceUp ? 'trending_up' : 'trending_down'} size={15} />
                                <span className="font-semibold tabular-nums">{stats.balanceGrowth > 0 ? '+' : ''}{stats.balanceGrowth}% vs mes anterior</span>
                            </div>
                        </div>
                    </div>

                    {/* KPI Ingresos / Gastos */}
                    <div className="grid grid-cols-2 gap-3.5">
                        <div
                            onClick={() => onNavigateToTransactions && onNavigateToTransactions({ type: 'income', date: 'month' })}
                            className="bg-white border border-pink-100/80 rounded-2xl p-4 sm:p-5 shadow-card flex flex-col justify-between min-h-[138px] cursor-pointer transition-all duration-200 hover:border-emerald-200 sm:hover:-translate-y-0.5 active:scale-[0.98]"
                        >
                            <div className="flex justify-between items-start gap-2">
                                <div className="bg-emerald-50 text-emerald-600 w-9 h-9 flex items-center justify-center rounded-xl shrink-0">
                                    <AppIcon name="arrow_downward" size={20} />
                                </div>
                                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums ${stats.isIncomeUp ? 'text-emerald-700 bg-emerald-50' : 'text-rose-600 bg-rose-50'}`}>
                                    {stats.isIncomeUp ? '+' : ''}{stats.incomeGrowth}%
                                </span>
                            </div>
                            <div className="mt-3">
                                <span className="text-text-muted text-xs font-medium block mb-0.5">Ingresos (Mes)</span>
                                <p className="font-display text-text-main text-xl sm:text-2xl font-extrabold leading-tight tabular-nums truncate">
                                    ${stats.currentIncome.toLocaleString()}
                                </p>
                            </div>
                        </div>

                        <div
                            onClick={() => onNavigateToTransactions && onNavigateToTransactions({ type: 'expense', date: 'month' })}
                            className="bg-white border border-pink-100/80 rounded-2xl p-4 sm:p-5 shadow-card flex flex-col justify-between min-h-[138px] cursor-pointer transition-all duration-200 hover:border-rose-200 sm:hover:-translate-y-0.5 active:scale-[0.98]"
                        >
                            <div className="flex justify-between items-start gap-2">
                                <div className="bg-rose-50 text-rose-600 w-9 h-9 flex items-center justify-center rounded-xl shrink-0">
                                    <AppIcon name="arrow_upward" size={20} />
                                </div>
                                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums ${stats.isExpenseUp ? 'text-amber-700 bg-amber-50' : 'text-emerald-700 bg-emerald-50'}`}>
                                    {stats.isExpenseUp ? '+' : ''}{stats.expenseGrowth}%
                                </span>
                            </div>
                            <div className="mt-3">
                                <span className="text-text-muted text-xs font-medium block mb-0.5">Gastos (Mes)</span>
                                <p className="font-display text-text-main text-xl sm:text-2xl font-extrabold leading-tight tabular-nums truncate">
                                    ${stats.currentExpense.toLocaleString()}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="grid grid-cols-2 gap-3.5">
                        <div
                            onClick={onOpenAnalytics}
                            className="relative bg-white border border-pink-100/80 rounded-2xl p-4 sm:p-5 shadow-card hover:border-purple-200 transition-all duration-200 sm:hover:-translate-y-0.5 cursor-pointer active:scale-[0.98] flex flex-col justify-between min-h-[104px] group overflow-hidden"
                        >
                            <div className="flex items-center justify-between">
                                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                                    <AppIcon name="analytics" size={20} />
                                </div>
                                <AppIcon name="arrow_forward" size={16} className="text-gray-300 group-hover:text-purple-500 group-hover:translate-x-0.5 transition-all" />
                            </div>
                            <div className="mt-2.5">
                                <span className="font-display text-text-main text-sm font-bold block">Analytics</span>
                                <span className="text-text-muted text-[11px]">Ver estadísticas</span>
                            </div>
                        </div>

                        <div
                            onClick={onOpenProductionTasks}
                            className="relative bg-white border border-pink-100/80 rounded-2xl p-4 sm:p-5 shadow-card hover:border-pink-200 transition-all duration-200 sm:hover:-translate-y-0.5 cursor-pointer active:scale-[0.98] flex flex-col justify-between min-h-[104px] group overflow-hidden"
                        >
                            <div className="flex items-center justify-between">
                                <div className="w-9 h-9 rounded-xl bg-pink-50 text-primary flex items-center justify-center">
                                    <AppIcon name="checklist" size={20} />
                                </div>
                                {activeTasksCount > 0 ? (
                                    <span className="bg-primary text-white min-w-[24px] h-6 px-1.5 rounded-full flex items-center justify-center text-[11px] font-bold tabular-nums shadow-sm">
                                        {activeTasksCount}
                                    </span>
                                ) : (
                                    <AppIcon name="arrow_forward" size={16} className="text-gray-300 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                                )}
                            </div>
                            <div className="mt-2.5">
                                <span className="font-display text-text-main text-sm font-bold block">To-Do List</span>
                                <span className="text-text-muted text-[11px]">Ver producción</span>
                            </div>
                        </div>
                    </div>
                </section>

                <section>
                    <FinancialChart transactions={transactions} />
                </section>

                <section className="pb-2">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="font-display text-text-main font-bold text-lg tracking-tight">Movimientos Recientes</h3>
                        <button
                            onClick={onViewAll}
                            className="text-primary text-xs font-bold hover:text-primary-dark transition-colors px-2.5 py-1 rounded-full hover:bg-pink-50"
                        >
                            Ver todos
                        </button>
                    </div>
                    <div className="flex flex-col gap-3">
                        {transactions.length === 0 ? (
                            <p className="text-text-muted text-sm italic text-center py-6 bg-white rounded-2xl border border-pink-100/60">
                                No hay movimientos registrados.
                            </p>
                        ) : (
                            transactions.slice(0, 3).map((tx) => (
                                <DashboardTransactionItem key={tx.id} data={tx} onClick={() => onTransactionClick(tx)} />
                            ))
                        )}
                    </div>
                </section>
            </main>
        </>
    );
}

export default DashboardView;
