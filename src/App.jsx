import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { getBiometricGraceMs, isBiometricEnabled } from './utils/pinSecurity';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import useNetworkStatus from './hooks/useNetworkStatus';
import useAuth from './hooks/useAuth';
import useFirestoreData from './hooks/useFirestoreData';

// Subcomponents
import AppIcon from './components/AppIcon';
import NavButton from './components/NavButton';
import AppSkeleton, { ModalLoadingFallback } from './components/AppSkeleton';
import ConfirmDialog from './components/ConfirmDialog';
import ToastContainer from './components/ToastContainer';
import OfflineStatusBanner from './components/OfflineStatusBanner';
import PwaUpdateBanner from './components/PwaUpdateBanner';

// Screens & Core Views (eager)
import LoginScreen from './screens/LoginScreen';
import DashboardView from './views/DashboardView';
import TransactionsView from './views/TransactionsView';
import StockView from './views/StockView';

// Lazy-loaded secondary screens, views & modals
const AccountAuthModal = lazy(() => import('./components/AccountAuthModal'));
const BiometricLock = lazy(() => import('./components/BiometricLock'));
const AddTransactionScreen = lazy(() => import('./screens/AddTransactionScreen'));
const AddStockScreen = lazy(() => import('./screens/AddStockScreen'));
const AnalyticsScreen = lazy(() => import('./screens/AnalyticsScreen'));
const StockHistoryView = lazy(() => import('./screens/StockHistoryView'));
const ProductionTasksScreen = lazy(() => import('./screens/ProductionTasksScreen'));
const ProfileView = lazy(() => import('./views/ProfileView'));

function AuthenticatedShell({
    user,
    isOnline,
    customPhotoURL,
    customDisplayName,
    updateCustomPhoto,
    updateCustomDisplayName,
    handleLinkGoogle,
    handleLoginGoogle,
    handleLogout,
    showCustomAlert,
    showCustomConfirm,
    showToast
}) {
    const { hasPendingSettingsWrite } = useSettings();
    const [activeTab, setActiveTab] = useState('dashboard');
    const [initialTxFilters, setInitialTxFilters] = useState({ type: 'all', date: 'all' });

    // Modales
    const [showTransactionModal, setShowTransactionModal] = useState(false);
    const [showStockModal, setShowStockModal] = useState(false);
    const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
    const [showStockHistoryModal, setShowStockHistoryModal] = useState(false);
    const [showProductionTasksModal, setShowProductionTasksModal] = useState(false);
    const [showAuthModal, setShowAuthModal] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState(null);
    const [editingStock, setEditingStock] = useState(null);

    // Bloqueo biométrico con período de gracia
    const [isBiometricLocked, setIsBiometricLocked] = useState(() => isBiometricEnabled());
    const lastHiddenAtRef = useRef(null);

    const {
        transactions,
        stockItems,
        stockHistory,
        productionTasks,
        financialStats,
        isDataLoading,
        isLoadingStockHistory,
        isSavingTransaction,
        isSavingStock,
        hasPendingWrites: hasPendingDataWrites,
        saveTransaction,
        deleteTransaction,
        saveStock,
        deleteStock,
        adjustStockSize,
        updateTaskStatus,
        updateTaskNotes,
        deleteTask
    } = useFirestoreData({ user, showStockHistoryModal, showToast });

    const hasPendingWrites = hasPendingDataWrites || hasPendingSettingsWrite;

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                lastHiddenAtRef.current = Date.now();
                return;
            }
            if (document.visibilityState === 'visible' && isBiometricEnabled() && lastHiddenAtRef.current !== null) {
                const elapsed = Date.now() - lastHiddenAtRef.current;
                if (elapsed >= getBiometricGraceMs()) {
                    setIsBiometricLocked(true);
                }
                lastHiddenAtRef.current = null;
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, []);

    useEffect(() => {
        requestAnimationFrame(() => {
            window.scrollTo(0, 0);
            document.documentElement.scrollTop = 0;
            document.body.scrollTop = 0;
        });
    }, [activeTab]);

    const handleSaveTransaction = async (txData) => {
        const ok = await saveTransaction(txData, editingTransaction);
        if (ok) {
            setShowTransactionModal(false);
            setEditingTransaction(null);
        }
    };

    const handleDeleteTransaction = async (id) => {
        const ok = await deleteTransaction(id);
        if (ok) {
            setShowTransactionModal(false);
            setEditingTransaction(null);
        }
    };

    const handleSaveStock = async (itemData) => {
        const ok = await saveStock(itemData, editingStock);
        if (ok) {
            setShowStockModal(false);
            setEditingStock(null);
        }
    };

    const handleDeleteStock = async (id) => {
        const ok = await deleteStock(id);
        if (ok) {
            setShowStockModal(false);
            setEditingStock(null);
        }
    };

    const handleFabClick = () => {
        if (activeTab === 'stock') {
            setEditingStock(null);
            setShowStockModal(true);
        } else {
            setEditingTransaction(null);
            setShowTransactionModal(true);
        }
    };

    if (isDataLoading) {
        return (
            <>
                <OfflineStatusBanner isOnline={isOnline} hasPendingWrites={hasPendingWrites} />
                <AppSkeleton />
            </>
        );
    }

    if (isBiometricLocked) {
        const userName = customDisplayName || (!user.isAnonymous ? (user.displayName || user.email?.split('@')[0] || 'Usuario') : 'Usuario');
        return (
            <Suspense fallback={<ModalLoadingFallback />}>
                <BiometricLock
                    onUnlock={() => setIsBiometricLocked(false)}
                    userName={userName}
                    userId={user.uid}
                />
            </Suspense>
        );
    }

    return (
        <div className="relative flex min-h-dvh w-full max-w-xl mx-auto flex-col overflow-hidden pb-32 bg-background-light">
            <OfflineStatusBanner isOnline={isOnline} hasPendingWrites={hasPendingWrites} />

            <div key={activeTab} className="flex-1 w-full h-full flex flex-col animate-[fade-in-up_0.3s_ease-out_forwards]">
                {activeTab === 'stock' ? (
                    <StockView
                        items={stockItems}
                        onItemClick={(item) => { setEditingStock(item); setShowStockModal(true); }}
                        onOpenHistory={() => setShowStockHistoryModal(true)}
                        onQuickAdjust={adjustStockSize}
                        showToast={showToast}
                    />
                ) : activeTab === 'movimientos' ? (
                    <TransactionsView
                        transactions={transactions}
                        totals={financialStats}
                        onTransactionClick={(tx) => { setEditingTransaction(tx); setShowTransactionModal(true); }}
                        initialFilterType={initialTxFilters.type}
                        initialFilterDate={initialTxFilters.date}
                        showToast={showToast}
                    />
                ) : activeTab === 'perfil' ? (
                    <Suspense fallback={<ModalLoadingFallback />}>
                        <ProfileView
                            user={user}
                            onOpenAuthModal={() => setShowAuthModal(true)}
                            onLogout={handleLogout}
                            transactions={transactions}
                            stockItems={stockItems}
                            showCustomAlert={showCustomAlert}
                            showCustomConfirm={showCustomConfirm}
                            showToast={showToast}
                            customPhotoURL={customPhotoURL}
                            onUpdateCustomPhoto={updateCustomPhoto}
                            customDisplayName={customDisplayName}
                            onUpdateCustomDisplayName={updateCustomDisplayName}
                            isOnline={isOnline}
                            hasPendingWrites={hasPendingWrites}
                        />
                    </Suspense>
                ) : (
                    <DashboardView
                        stats={financialStats}
                        transactions={transactions}
                        onTransactionClick={(tx) => { setEditingTransaction(tx); setShowTransactionModal(true); }}
                        onViewAll={() => { setInitialTxFilters({ type: 'all', date: 'all' }); setActiveTab('movimientos'); }}
                        onOpenAnalytics={() => setShowAnalyticsModal(true)}
                        onOpenProductionTasks={() => setShowProductionTasksModal(true)}
                        productionTasks={productionTasks}
                        onNavigateToTransactions={(filters) => { setInitialTxFilters(filters); setActiveTab('movimientos'); }}
                    />
                )}
            </div>

            {activeTab !== 'perfil' && (
                <div className="fixed bottom-[calc(6.5rem+max(1rem,env(safe-area-inset-bottom)))] inset-x-0 pointer-events-none z-30">
                    <div className="max-w-xl mx-auto px-5 sm:px-6 flex justify-end">
                        <button
                            onClick={handleFabClick}
                            className="pointer-events-auto h-14 w-14 rounded-full bg-primary text-white shadow-glow flex items-center justify-center hover:bg-primary-dark transition-all duration-200 active:scale-95 group"
                            aria-label={activeTab === 'stock' ? 'Agregar producto' : 'Agregar movimiento'}
                        >
                            <AppIcon name="add" size={28} className="group-hover:rotate-90 transition-transform duration-200" />
                        </button>
                    </div>
                </div>
            )}

            <nav className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 max-w-md mx-auto bg-white/80 backdrop-blur-xl border border-white/60 rounded-[2rem] shadow-glow z-40 overflow-hidden">
                <div className="flex justify-around items-center h-20 px-2 relative">
                    <NavButton icon="dashboard" label="Dashboard" isActive={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
                    <NavButton icon="receipt_long" label="Movimientos" isActive={activeTab === 'movimientos'} onClick={() => { setInitialTxFilters({ type: 'all', date: 'all' }); setActiveTab('movimientos'); }} />
                    <NavButton icon="inventory_2" label="Stock" isActive={activeTab === 'stock'} onClick={() => setActiveTab('stock')} />
                    <NavButton icon="person" label="Perfil" isActive={activeTab === 'perfil'} onClick={() => setActiveTab('perfil')} />
                </div>
            </nav>

            <Suspense fallback={<ModalLoadingFallback />}>
                {showTransactionModal && (
                    <AddTransactionScreen
                        onClose={() => { setShowTransactionModal(false); setEditingTransaction(null); }}
                        onSave={handleSaveTransaction}
                        onDelete={handleDeleteTransaction}
                        initialData={editingTransaction}
                        stockItems={stockItems}
                        isSaving={isSavingTransaction}
                        showToast={showToast}
                        showCustomConfirm={showCustomConfirm}
                    />
                )}

                {showStockModal && (
                    <AddStockScreen
                        onClose={() => { setShowStockModal(false); setEditingStock(null); }}
                        onSave={handleSaveStock}
                        onDelete={handleDeleteStock}
                        initialData={editingStock}
                        isSaving={isSavingStock}
                        showToast={showToast}
                        showCustomConfirm={showCustomConfirm}
                    />
                )}

                {showAnalyticsModal && (
                    <AnalyticsScreen onClose={() => setShowAnalyticsModal(false)} transactions={transactions} stockItems={stockItems} />
                )}

                {showStockHistoryModal && (
                    <StockHistoryView onClose={() => setShowStockHistoryModal(false)} history={stockHistory} isLoading={isLoadingStockHistory} />
                )}

                {showProductionTasksModal && (
                    <ProductionTasksScreen
                        onClose={() => setShowProductionTasksModal(false)}
                        tasks={productionTasks}
                        onUpdateStatus={updateTaskStatus}
                        onUpdateNotes={updateTaskNotes}
                        onDeleteTask={deleteTask}
                        showCustomConfirm={showCustomConfirm}
                    />
                )}

                {showAuthModal && (
                    <AccountAuthModal
                        onClose={() => setShowAuthModal(false)}
                        onLink={async () => {
                            const ok = await handleLinkGoogle();
                            if (ok) setShowAuthModal(false);
                        }}
                        onLogin={async () => {
                            const ok = await handleLoginGoogle();
                            if (ok) setShowAuthModal(false);
                        }}
                        onLogout={async () => {
                            await handleLogout();
                            setShowAuthModal(false);
                        }}
                        user={user}
                        customPhotoURL={customPhotoURL}
                        customDisplayName={customDisplayName}
                        isOnline={isOnline}
                    />
                )}
            </Suspense>

            <PwaUpdateBanner />
        </div>
    );
}

export default function App() {
    const isOnline = useNetworkStatus();
    const [dialog, setDialog] = useState(null);
    const [toasts, setToasts] = useState([]);

    const dismissToast = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const showToast = useCallback((message, type = 'info', duration = 3500) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, duration);
    }, []);

    const showCustomAlert = useCallback((title, message, onConfirm = null) => {
        setDialog({ type: 'alert', title, message, onConfirm });
    }, []);

    const showCustomConfirm = useCallback((title, message, onConfirm, onCancel = null, options = {}) => {
        setDialog({ type: 'confirm', title, message, onConfirm, onCancel, ...options });
    }, []);

    const {
        user,
        isAuthLoading,
        customPhotoURL,
        customDisplayName,
        updateCustomPhoto,
        updateCustomDisplayName,
        handleLinkGoogle,
        handleLoginGoogle,
        handleLoginEmail,
        handleRegisterEmail,
        handleLoginGuest,
        handleLogout
    } = useAuth({ showCustomAlert, showCustomConfirm, showToast });

    if (isAuthLoading) {
        return <AppSkeleton />;
    }

    if (!user) {
        return (
            <>
                <OfflineStatusBanner isOnline={isOnline} hasPendingWrites={false} />
                <LoginScreen
                    onLoginGoogle={handleLoginGoogle}
                    onLoginGuest={handleLoginGuest}
                    onLoginEmail={handleLoginEmail}
                    onRegisterEmail={handleRegisterEmail}
                    isOnline={isOnline}
                />
                <PwaUpdateBanner />
                <ConfirmDialog dialog={dialog} onClose={() => setDialog(null)} />
                <ToastContainer toasts={toasts} onDismiss={dismissToast} />
            </>
        );
    }

    return (
        <SettingsProvider user={user}>
            <AuthenticatedShell
                user={user}
                isOnline={isOnline}
                customPhotoURL={customPhotoURL}
                customDisplayName={customDisplayName}
                updateCustomPhoto={updateCustomPhoto}
                updateCustomDisplayName={updateCustomDisplayName}
                handleLinkGoogle={handleLinkGoogle}
                handleLoginGoogle={handleLoginGoogle}
                handleLogout={handleLogout}
                showCustomAlert={showCustomAlert}
                showCustomConfirm={showCustomConfirm}
                showToast={showToast}
            />
            <ConfirmDialog dialog={dialog} onClose={() => setDialog(null)} />
            <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        </SettingsProvider>
    );
}
