import { useState, useEffect, useMemo, useCallback } from 'react';
import {
    db,
    appId,
    collection,
    doc,
    onSnapshot,
    query,
    orderBy,
    serverTimestamp,
    writeBatch
} from '../firebase';
import { useSettings } from '../context/SettingsContext';
import { getLocalDateISO, getMonthKey, parseLocalDate } from '../utils/dates';

const COMMIT_TIMEOUT_MS = 2500;

export default function useFirestoreData({ user, showStockHistoryModal, showToast }) {
    const { productTypes, musculosaDesigns, musculosaColors } = useSettings();

    const [transactions, setTransactions] = useState([]);
    const [stockItems, setStockItems] = useState([]);
    const [stockHistory, setStockHistory] = useState([]);
    const [productionTasks, setProductionTasks] = useState([]);

    const [isDataLoading, setIsDataLoading] = useState(true);
    const [isLoadingStockHistory, setIsLoadingStockHistory] = useState(false);
    const [isSavingTransaction, setIsSavingTransaction] = useState(false);
    const [isSavingStock, setIsSavingStock] = useState(false);

    const [pendingTxWrites, setPendingTxWrites] = useState(false);
    const [pendingStockWrites, setPendingStockWrites] = useState(false);
    const [pendingTaskWrites, setPendingTaskWrites] = useState(false);

    // Suscripción principal con metadata para detectar escrituras offline pendientes
    useEffect(() => {
        if (!user) {
            setTransactions([]);
            setStockItems([]);
            setStockHistory([]);
            setProductionTasks([]);
            setPendingTxWrites(false);
            setPendingStockWrites(false);
            setPendingTaskWrites(false);
            setIsDataLoading(false);
            return;
        }

        setIsDataLoading(true);
        const userBase = ['artifacts', appId, 'users', user.uid];

        const qTx = query(collection(db, ...userBase, 'transactions'), orderBy('createdAt', 'desc'));
        const unsubTx = onSnapshot(
            qTx,
            { includeMetadataChanges: true },
            (snapshot) => {
                setPendingTxWrites(snapshot.metadata.hasPendingWrites);
                const txs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
                txs.sort((a, b) => {
                    const dateA = a.createdAt?.seconds ? new Date(a.createdAt.seconds * 1000) : parseLocalDate(a.fullDate) || new Date(0);
                    const dateB = b.createdAt?.seconds ? new Date(b.createdAt.seconds * 1000) : parseLocalDate(b.fullDate) || new Date(0);
                    return dateB - dateA;
                });
                setTransactions(txs);
            },
            (e) => console.error('Error txs:', e)
        );

        const qStock = query(collection(db, ...userBase, 'stock'), orderBy('name', 'asc'));
        const unsubStock = onSnapshot(
            qStock,
            { includeMetadataChanges: true },
            (snapshot) => {
                setPendingStockWrites(snapshot.metadata.hasPendingWrites);
                const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
                setStockItems(items);
                setIsDataLoading(false);
            },
            (e) => {
                console.error('Error stock:', e);
                setIsDataLoading(false);
            }
        );

        const qTasks = query(collection(db, ...userBase, 'productionTasks'), orderBy('createdAt', 'desc'));
        const unsubTasks = onSnapshot(
            qTasks,
            { includeMetadataChanges: true },
            (snapshot) => {
                setPendingTaskWrites(snapshot.metadata.hasPendingWrites);
                const tasks = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
                setProductionTasks(tasks);
            },
            (e) => console.error('Error tasks:', e)
        );

        return () => {
            unsubTx();
            unsubStock();
            unsubTasks();
        };
    }, [user]);

    // Suscripción bajo demanda al historial de stock
    useEffect(() => {
        if (!user || !showStockHistoryModal) return;

        setIsLoadingStockHistory(true);
        const qHistory = query(
            collection(db, 'artifacts', appId, 'users', user.uid, 'stockHistory'),
            orderBy('createdAt', 'desc')
        );
        const unsubHistory = onSnapshot(
            qHistory,
            (snapshot) => {
                const history = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
                setStockHistory(history);
                setIsLoadingStockHistory(false);
            },
            (e) => {
                console.error('Error history:', e);
                setIsLoadingStockHistory(false);
            }
        );

        return () => unsubHistory();
    }, [user, showStockHistoryModal]);

    const hasPendingWrites = pendingTxWrites || pendingStockWrites || pendingTaskWrites;

    // Cálculos financieros (idéntica lógica de negocio)
    const financialStats = useMemo(() => {
        const now = new Date();
        const currentMonthKey = getMonthKey(now);
        const prevMonthDate = new Date();
        prevMonthDate.setMonth(now.getMonth() - 1);
        const prevMonthKey = getMonthKey(prevMonthDate);

        let currentIncome = 0;
        let currentExpense = 0;
        let prevIncome = 0;
        let prevExpense = 0;
        let totalBalance = 0;

        transactions.forEach((tx) => {
            const dateStr = tx.fullDate || getLocalDateISO();
            const txDate = parseLocalDate(dateStr) || new Date();
            const txMonthKey = getMonthKey(txDate);
            const amount = parseFloat(tx.amount) || 0;

            if (tx.type === 'income') totalBalance += amount;
            else totalBalance -= amount;

            if (txMonthKey === currentMonthKey) {
                if (tx.type === 'income') currentIncome += amount;
                else currentExpense += amount;
            } else if (txMonthKey === prevMonthKey) {
                if (tx.type === 'income') prevIncome += amount;
                else prevExpense += amount;
            }
        });

        const calculateGrowth = (current, previous) => {
            if (previous === 0) return current > 0 ? 100 : 0;
            return ((current - previous) / previous) * 100;
        };

        const incomeGrowth = calculateGrowth(currentIncome, prevIncome);
        const expenseGrowth = calculateGrowth(currentExpense, prevExpense);
        const balanceGrowth = calculateGrowth(currentIncome - currentExpense, prevIncome - prevExpense);

        return {
            totalBalance,
            currentIncome,
            currentExpense,
            incomeGrowth: incomeGrowth.toFixed(1),
            expenseGrowth: expenseGrowth.toFixed(1),
            balanceGrowth: balanceGrowth.toFixed(1),
            isIncomeUp: incomeGrowth >= 0,
            isExpenseUp: expenseGrowth > 0,
            isBalanceUp: balanceGrowth >= 0
        };
    }, [transactions]);

    /**
     * Ejecuta un writeBatch sin bloquear la UI cuando no hay conexión (o la red está inestable).
     * Firestore ya persiste el batch en IndexedDB de forma sincrónica al invocar batch.commit().
     */
    const commitBatchOfflineSafe = useCallback(async (batch) => {
        const commitPromise = batch.commit().catch((err) => {
            console.error('Error syncing Firestore batch:', err);
            showToast?.('No se pudo sincronizar un cambio con el servidor', 'error');
            throw err;
        });

        if (!navigator.onLine) {
            // Evitar unhandledRejection si falla luego al reconectar
            commitPromise.catch(() => {});
            return { queuedOffline: true };
        }

        const timeoutPromise = new Promise((resolve) => {
            setTimeout(() => resolve({ queuedOffline: true }), COMMIT_TIMEOUT_MS);
        });

        return Promise.race([
            commitPromise.then(() => ({ queuedOffline: false })),
            timeoutPromise
        ]);
    }, [showToast]);

    /**
     * Construye un mapa mutable de borrador de stock en memoria para que revertir y aplicar
     * (incluyendo 2 prendas iguales en la misma venta online) acumule deltas sin pisarse.
     */
    const createStockDraftMap = useCallback(() => {
        const draft = new Map();
        stockItems.forEach((item) => {
            draft.set(item.id, {
                id: item.id,
                name: item.name,
                category: item.category,
                stock: { ...(item.stock || {}) },
                dirty: false
            });
        });
        return draft;
    }, [stockItems]);

    const findMatchingStockDraft = useCallback((draftMap, product) => {
        const productTypeData = productTypes.find((p) => p.id === product.productType);
        for (const draftItem of draftMap.values()) {
            if (draftItem.name === productTypeData?.name && draftItem.category === product.musculosaColor) {
                return draftItem;
            }
        }
        return null;
    }, [productTypes]);

    const flushDirtyStockDrafts = (batch, stockCol, draftMap) => {
        for (const draftItem of draftMap.values()) {
            if (!draftItem.dirty) continue;
            batch.update(doc(stockCol, draftItem.id), { stock: draftItem.stock });
        }
    };

    const queueRevertStockAndTasks = useCallback((batch, tx, stockDraftMap, tasksCol, historyCol) => {
        if (!tx || tx.category !== 'online' || !tx.products) return [];

        const relatedTasks = productionTasks
            .filter((t) => t.transactionId === tx.id)
            .sort((a, b) => {
                const timeA = a.createdAt?.toMillis?.() || (a.createdAt?.seconds ? a.createdAt.seconds * 1000 : 0);
                const timeB = b.createdAt?.toMillis?.() || (b.createdAt?.seconds ? b.createdAt.seconds * 1000 : 0);
                return timeA - timeB;
            });

        const savedTasksMetadata = relatedTasks.map((taskData) => {
            batch.delete(doc(tasksCol, taskData.id));
            return {
                id: taskData.id,
                status: taskData.status,
                createdAt: taskData.createdAt || serverTimestamp(),
                notes: taskData.notes || '',
                productId: taskData.productId,
                productType: taskData.productType,
                color: taskData.color,
                size: taskData.size,
                design: taskData.design,
                customDesign: taskData.customDesign
            };
        });

        tx.products.forEach((product) => {
            const matching = findMatchingStockDraft(stockDraftMap, product);
            if (!matching || !product.musculosaSize) return;
            const sizeKey = product.musculosaSize.toLowerCase();
            const currentStock = matching.stock[sizeKey] || 0;
            const newStock = currentStock + 1;
            matching.stock[sizeKey] = newStock;
            matching.dirty = true;

            batch.set(doc(historyCol), {
                action: 'update',
                itemName: matching.name,
                itemColor: product.musculosaColor,
                changes: [{
                    size: product.musculosaSize.toUpperCase(),
                    oldValue: currentStock,
                    newValue: newStock,
                    difference: 1
                }],
                description: `Reversión por edición/eliminación de venta online (${tx.id})`,
                createdAt: serverTimestamp()
            });
        });

        return savedTasksMetadata;
    }, [productionTasks, findMatchingStockDraft]);

    const queueApplyStockAndTasks = useCallback((batch, tx, savedTasksMetadata, stockDraftMap, tasksCol, historyCol) => {
        if (!tx || tx.category !== 'online' || !tx.products) return;

        tx.products.forEach((product, i) => {
            const designName = product.musculosaDesign === 'otro'
                ? product.musculosaCustomDesign
                : musculosaDesigns.find((d) => d.id === product.musculosaDesign)?.name;
            const productTypeData = productTypes.find((p) => p.id === product.productType);
            const productName = productTypeData?.name || product.productType;
            const colorName = musculosaColors.find((c) => c.id === product.musculosaColor)?.name || product.musculosaColor;
            const sizeName = product.musculosaSize.toUpperCase();

            let matchingTask = savedTasksMetadata.find((saved) => saved.productId && saved.productId === product.id);
            if (!matchingTask) matchingTask = savedTasksMetadata[i];

            batch.set(doc(tasksCol), {
                status: matchingTask ? matchingTask.status : 'pendiente',
                productType: product.productType,
                productName,
                design: product.musculosaDesign,
                designName,
                customDesign: product.musculosaCustomDesign || '',
                color: product.musculosaColor,
                colorName,
                size: product.musculosaSize,
                sizeName,
                title: `${productName} ${colorName} - ${designName}`,
                description: tx.description || 'Sin descripción',
                notes: matchingTask ? matchingTask.notes : '',
                transactionId: tx.id,
                productId: product.id || null,
                priority: 'media',
                createdAt: matchingTask ? matchingTask.createdAt : serverTimestamp()
            });

            const matchingStock = findMatchingStockDraft(stockDraftMap, product);
            if (matchingStock && product.musculosaSize) {
                const sizeKey = product.musculosaSize.toLowerCase();
                const currentStock = matchingStock.stock[sizeKey] || 0;
                const newStock = Math.max(0, currentStock - 1);
                matchingStock.stock[sizeKey] = newStock;
                matchingStock.dirty = true;

                batch.set(doc(historyCol), {
                    action: 'sale',
                    itemName: matchingStock.name,
                    itemColor: product.musculosaColor,
                    changes: [{
                        size: product.musculosaSize.toUpperCase(),
                        oldValue: currentStock,
                        newValue: newStock,
                        difference: -1
                    }],
                    description: `Venta online - ${designName}`,
                    createdAt: serverTimestamp()
                });
            }
        });
    }, [musculosaDesigns, productTypes, musculosaColors, findMatchingStockDraft]);

    const saveTransaction = useCallback(async (txData, editingTransaction) => {
        if (!user) {
            showToast?.('No hay usuario autenticado. Recargá la página.', 'error');
            return false;
        }

        setIsSavingTransaction(true);
        const userBase = ['artifacts', appId, 'users', user.uid];
        const txCol = collection(db, ...userBase, 'transactions');
        const stockCol = collection(db, ...userBase, 'stock');
        const tasksCol = collection(db, ...userBase, 'productionTasks');
        const historyCol = collection(db, ...userBase, 'stockHistory');

        const cleanData = { ...txData, amount: parseFloat(txData.amount) };
        Object.keys(cleanData).forEach((key) => {
            if (cleanData[key] === undefined) delete cleanData[key];
        });

        try {
            const batch = writeBatch(db);
            const stockDraftMap = createStockDraftMap();

            if (editingTransaction) {
                const txRef = doc(txCol, txData.id);
                const oldTx = transactions.find((t) => t.id === txData.id) || editingTransaction;
                const savedTasksMetadata = queueRevertStockAndTasks(batch, oldTx, stockDraftMap, tasksCol, historyCol);

                const { id, createdAt, ...dataToUpdate } = cleanData;
                batch.update(txRef, dataToUpdate);

                queueApplyStockAndTasks(batch, { id: txData.id, ...dataToUpdate }, savedTasksMetadata, stockDraftMap, tasksCol, historyCol);
            } else {
                const txRef = doc(txCol);
                const { id, ...newTxData } = cleanData;
                batch.set(txRef, { ...newTxData, createdAt: serverTimestamp() });

                queueApplyStockAndTasks(batch, { id: txRef.id, ...newTxData }, [], stockDraftMap, tasksCol, historyCol);
            }

            flushDirtyStockDrafts(batch, stockCol, stockDraftMap);

            const { queuedOffline } = await commitBatchOfflineSafe(batch);
            showToast?.(
                queuedOffline
                    ? 'Guardado sin conexión · Se sincronizará al reconectar'
                    : editingTransaction
                        ? 'Movimiento actualizado'
                        : 'Movimiento guardado',
                queuedOffline ? 'info' : 'success'
            );
            setIsSavingTransaction(false);
            return true;
        } catch (e) {
            console.error('Error al guardar transacción:', e);
            showToast?.(`Error al guardar: ${e.message}`, 'error');
            setIsSavingTransaction(false);
            return false;
        }
    }, [user, transactions, createStockDraftMap, queueRevertStockAndTasks, queueApplyStockAndTasks, commitBatchOfflineSafe, showToast]);

    const deleteTransaction = useCallback(async (id) => {
        if (!user) {
            showToast?.('No hay usuario autenticado.', 'error');
            return false;
        }

        setIsSavingTransaction(true);
        const userBase = ['artifacts', appId, 'users', user.uid];
        const txCol = collection(db, ...userBase, 'transactions');
        const stockCol = collection(db, ...userBase, 'stock');
        const tasksCol = collection(db, ...userBase, 'productionTasks');
        const historyCol = collection(db, ...userBase, 'stockHistory');

        try {
            const batch = writeBatch(db);
            const stockDraftMap = createStockDraftMap();
            const oldTx = transactions.find((t) => t.id === id);

            if (oldTx) {
                queueRevertStockAndTasks(batch, oldTx, stockDraftMap, tasksCol, historyCol);
            }
            flushDirtyStockDrafts(batch, stockCol, stockDraftMap);
            batch.delete(doc(txCol, id));

            const { queuedOffline } = await commitBatchOfflineSafe(batch);
            showToast?.(
                queuedOffline ? 'Eliminado localmente · Se sincronizará al reconectar' : 'Movimiento eliminado',
                queuedOffline ? 'info' : 'success'
            );
            setIsSavingTransaction(false);
            return true;
        } catch (e) {
            console.error('Error al eliminar transacción:', e);
            showToast?.(`Error al eliminar: ${e.message}`, 'error');
            setIsSavingTransaction(false);
            return false;
        }
    }, [user, transactions, createStockDraftMap, queueRevertStockAndTasks, commitBatchOfflineSafe, showToast]);

    const saveStock = useCallback(async (itemData, editingStock) => {
        if (!user) return false;
        setIsSavingStock(true);

        const userBase = ['artifacts', appId, 'users', user.uid];
        const stockCol = collection(db, ...userBase, 'stock');
        const historyCol = collection(db, ...userBase, 'stockHistory');

        try {
            const batch = writeBatch(db);
            const { id, createdAt, historyDescription, ...payload } = itemData;

            if (editingStock) {
                const stockRef = doc(stockCol, id);
                const oldData = stockItems.find((i) => i.id === id) || editingStock;

                batch.update(stockRef, payload);

                if (oldData) {
                    const changes = [];
                    ['s', 'm', 'l', 'xl'].forEach((size) => {
                        const oldVal = oldData.stock?.[size] || 0;
                        const newVal = itemData.stock?.[size] || 0;
                        if (oldVal !== newVal) {
                            changes.push({
                                size: size.toUpperCase(),
                                oldValue: oldVal,
                                newValue: newVal,
                                difference: newVal - oldVal
                            });
                        }
                    });

                    if (changes.length > 0) {
                        batch.set(doc(historyCol), {
                            action: 'update',
                            itemName: itemData.name,
                            itemColor: itemData.category,
                            changes,
                            description: historyDescription || 'Actualización manual de stock',
                            createdAt: serverTimestamp()
                        });
                    }
                }
            } else {
                const stockRef = doc(stockCol);
                batch.set(stockRef, { ...payload, createdAt: serverTimestamp() });
                batch.set(doc(historyCol), {
                    action: 'create',
                    itemName: payload.name,
                    itemColor: payload.category,
                    stock: payload.stock,
                    description: historyDescription || 'Producto creado',
                    createdAt: serverTimestamp()
                });
            }

            const { queuedOffline } = await commitBatchOfflineSafe(batch);
            showToast?.(
                queuedOffline
                    ? 'Stock guardado sin conexión · Se sincronizará al reconectar'
                    : editingStock
                        ? 'Stock actualizado'
                        : 'Producto creado',
                queuedOffline ? 'info' : 'success'
            );
            setIsSavingStock(false);
            return true;
        } catch (e) {
            console.error('Error al guardar stock:', e);
            showToast?.('Error al guardar stock.', 'error');
            setIsSavingStock(false);
            return false;
        }
    }, [user, stockItems, commitBatchOfflineSafe, showToast]);

    const deleteStock = useCallback(async (id) => {
        if (!user) return false;
        setIsSavingStock(true);

        const userBase = ['artifacts', appId, 'users', user.uid];
        const stockCol = collection(db, ...userBase, 'stock');
        const historyCol = collection(db, ...userBase, 'stockHistory');

        try {
            const batch = writeBatch(db);
            const itemData = stockItems.find((i) => i.id === id);

            batch.delete(doc(stockCol, id));

            if (itemData) {
                batch.set(doc(historyCol), {
                    action: 'delete',
                    itemName: itemData.name,
                    itemColor: itemData.category,
                    stock: itemData.stock,
                    description: 'Producto eliminado',
                    createdAt: serverTimestamp()
                });
            }

            const { queuedOffline } = await commitBatchOfflineSafe(batch);
            showToast?.(
                queuedOffline ? 'Producto eliminado localmente · Pendiente de sincronizar' : 'Producto eliminado',
                queuedOffline ? 'info' : 'success'
            );
            setIsSavingStock(false);
            return true;
        } catch (e) {
            console.error('Error al eliminar producto:', e);
            showToast?.('Error al eliminar producto.', 'error');
            setIsSavingStock(false);
            return false;
        }
    }, [user, stockItems, commitBatchOfflineSafe, showToast]);

    const updateTaskStatus = useCallback(async (taskId, newStatus) => {
        if (!user) return;
        try {
            const batch = writeBatch(db);
            batch.update(doc(db, 'artifacts', appId, 'users', user.uid, 'productionTasks', taskId), { status: newStatus });
            const { queuedOffline } = await commitBatchOfflineSafe(batch);
            showToast?.(
                queuedOffline ? 'Estado actualizado offline · Pendiente de sincronizar' : 'Estado de tarea actualizado',
                queuedOffline ? 'info' : 'success'
            );
        } catch (e) {
            console.error('Error al actualizar tarea:', e);
            showToast?.('Error al actualizar la tarea', 'error');
        }
    }, [user, commitBatchOfflineSafe, showToast]);

    const updateTaskNotes = useCallback(async (taskId, notes) => {
        if (!user) return;
        try {
            const batch = writeBatch(db);
            batch.update(doc(db, 'artifacts', appId, 'users', user.uid, 'productionTasks', taskId), { notes });
            const { queuedOffline } = await commitBatchOfflineSafe(batch);
            showToast?.(
                queuedOffline ? 'Notas guardadas offline · Pendiente de sincronizar' : 'Notas actualizadas',
                queuedOffline ? 'info' : 'success'
            );
        } catch (e) {
            console.error('Error al actualizar notas:', e);
            showToast?.('Error al actualizar las notas', 'error');
        }
    }, [user, commitBatchOfflineSafe, showToast]);

    const deleteTask = useCallback(async (taskId) => {
        if (!user) return;
        try {
            const batch = writeBatch(db);
            batch.delete(doc(db, 'artifacts', appId, 'users', user.uid, 'productionTasks', taskId));
            const { queuedOffline } = await commitBatchOfflineSafe(batch);
            showToast?.(
                queuedOffline ? 'Tarea eliminada offline · Pendiente de sincronizar' : 'Tarea eliminada',
                queuedOffline ? 'info' : 'success'
            );
        } catch (e) {
            console.error('Error al eliminar tarea:', e);
            showToast?.('Error al eliminar la tarea', 'error');
        }
    }, [user, commitBatchOfflineSafe, showToast]);

    const adjustStockSize = useCallback(async (item, sizeKey, delta) => {
        if (!user || !item?.id || !sizeKey) return;
        const oldVal = item.stock?.[sizeKey] || 0;
        const newVal = Math.max(0, oldVal + delta);
        if (newVal === oldVal) return;

        const userBase = ['artifacts', appId, 'users', user.uid];
        const stockCol = collection(db, ...userBase, 'stock');
        const historyCol = collection(db, ...userBase, 'stockHistory');

        try {
            const batch = writeBatch(db);
            batch.update(doc(stockCol, item.id), { [`stock.${sizeKey}`]: newVal });
            batch.set(doc(historyCol), {
                action: 'update',
                itemName: item.name,
                itemColor: item.category,
                changes: [{
                    size: sizeKey.toUpperCase(),
                    oldValue: oldVal,
                    newValue: newVal,
                    difference: newVal - oldVal
                }],
                description: delta > 0 ? `Ajuste rápido (+${delta})` : `Ajuste rápido (${delta})`,
                createdAt: serverTimestamp()
            });

            const { queuedOffline } = await commitBatchOfflineSafe(batch);
            showToast?.(
                `${item.name} (${sizeKey.toUpperCase()}): ${oldVal} → ${newVal}${queuedOffline ? ' · Offline' : ''}`,
                queuedOffline ? 'info' : 'success',
                2200
            );
        } catch (e) {
            console.error('Error en ajuste rápido de stock:', e);
            showToast?.('Error al ajustar el stock', 'error');
        }
    }, [user, commitBatchOfflineSafe, showToast]);

    return {
        transactions,
        stockItems,
        stockHistory,
        productionTasks,
        financialStats,
        isDataLoading,
        isLoadingStockHistory,
        isSavingTransaction,
        isSavingStock,
        hasPendingWrites,
        saveTransaction,
        deleteTransaction,
        saveStock,
        deleteStock,
        adjustStockSize,
        updateTaskStatus,
        updateTaskNotes,
        deleteTask
    };
}
