import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { db, appId, doc, onSnapshot, setDoc } from '../firebase';
import { inferColorHex, inferColorClass } from '../utils/colors';

export const DEFAULT_ONLINE_FIELDS = {
    productType: true,
    musculosaDesign: true,
    musculosaColor: true,
    musculosaSize: true
};

const DEFAULT_MASTER_COLORS = [
    { id: 'azul', name: 'Azul', colorCode: 'bg-blue-500', hex: '#3b82f6', enabled: true },
    { id: 'blanco', name: 'Blanco', colorCode: 'bg-white border border-gray-200', hex: '#f3f4f6', enabled: true },
    { id: 'chocolate', name: 'Chocolate', colorCode: 'bg-[#7B3F00]', hex: '#7B3F00', enabled: true },
    { id: 'gris_petroleo', name: 'Gris Petróleo', colorCode: 'bg-gray-700', hex: '#374151', enabled: true },
    { id: 'negro', name: 'Negro', colorCode: 'bg-black', hex: '#000000', enabled: true },
    { id: 'verde', name: 'Verde', colorCode: 'bg-green-600', hex: '#22c55e', enabled: true }
];

export const DEFAULT_CONTROL_ROOM_SETTINGS = {
    transactionCategories: [
        { id: 'musculosas', name: 'Musculosas', icon: 'checkroom', enabled: true },
        { id: 'remeras', name: 'Boxy fit', icon: 'storefront', enabled: true },
        { id: 'manga_corta', name: 'Manga corta', icon: 'checkroom', enabled: true },
        { id: 'merceria', name: 'Mercería', icon: 'shopping_bag', enabled: true },
        { id: 'online', name: 'Venta Online', icon: 'shopping_cart', enabled: true },
        { id: 'logistica', name: 'Logística', icon: 'local_shipping', enabled: true },
        { id: 'marketing', name: 'Marketing', icon: 'campaign', enabled: true }
    ],
    paymentMethods: [
        { id: 'transferencia', name: 'Transferencia', icon: 'account_balance', enabled: true },
        { id: 'efectivo', name: 'Efectivo', icon: 'payments', enabled: true },
        { id: 'tarjeta', name: 'Tarjeta', icon: 'credit_card', enabled: true }
    ],
    productTypes: [
        { id: 'musculosa', name: 'Musculosa', enabled: true },
        { id: 'remera', name: 'Boxy fit', enabled: true },
        { id: 'manga_corta', name: 'Manga corta', enabled: true }
    ],
    musculosaDesigns: [
        { id: 'aceitunas', name: 'Aceitunas', enabled: true },
        { id: 'concha_de_mar', name: 'Concha de mar', enabled: true },
        { id: 'libelula', name: 'Libélula', enabled: true },
        { id: 'limon', name: 'Limón', enabled: true },
        { id: 'medusa', name: 'Medusa', enabled: true },
        { id: 'ojo_negro', name: 'Ojo negro', enabled: true },
        { id: 'pimiento', name: 'Pimiento', enabled: true },
        { id: 'saturno_azul', name: 'Saturno azul', enabled: true },
        { id: 'saturno_dorado', name: 'Saturno dorado', enabled: true },
        { id: 'otro', name: 'Otro', enabled: true }
    ],
    musculosaColors: DEFAULT_MASTER_COLORS,
    musculosaSizes: [
        { id: 's', name: 'S', enabled: true },
        { id: 'm', name: 'M', enabled: true },
        { id: 'l', name: 'L', enabled: true },
        { id: 'xl', name: 'XL', enabled: true }
    ],
    stockCategories: DEFAULT_MASTER_COLORS,
    onlineFields: DEFAULT_ONLINE_FIELDS
};

const SettingsContext = createContext(null);

function normalizeColorKey(id) {
    return String(id || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ');
}

function resolveList(list, fallback) {
    return Array.isArray(list) ? list : fallback;
}

function filterEnabled(list, fallback) {
    return resolveList(list, fallback).filter((item) => item.enabled !== false);
}

/**
 * Unifica `musculosaColors` y `stockCategories` en una única lista maestra de colores.
 * Mantiene retrocompatibilidad con documentos ya guardados en Firestore (ej. colores agregados
 * en cualquiera de las dos listas previas) e infiere `hex` / `colorCode` si faltan.
 */
export function mergeMasterColors(musculosaColors, stockCategories) {
    const primary = Array.isArray(musculosaColors) ? musculosaColors : [];
    const secondary = Array.isArray(stockCategories) ? stockCategories : [];

    const source = primary.length > 0 || secondary.length > 0
        ? [primary, secondary]
        : [DEFAULT_MASTER_COLORS, []];

    const byKey = new Map();
    const order = [];

    const upsert = (item, isPrimary) => {
        if (!item?.id) return;
        const key = normalizeColorKey(item.id);
        if (!key) return;

        const existing = byKey.get(key);
        if (!existing) {
            const name = item.name || item.id;
            const hex = item.hex || inferColorHex(item.id, item.colorCode, name) || null;
            const colorCode = item.colorCode || inferColorClass(item.id, hex, name);
            byKey.set(key, {
                id: item.id,
                name,
                enabled: item.enabled !== false,
                hex,
                colorCode
            });
            order.push(key);
            return;
        }

        // Si viene de la lista secundaria (stockCategories), solo completar metadata visual faltante
        if (!isPrimary) {
            const nextHex = existing.hex || item.hex || inferColorHex(existing.id, item.colorCode, existing.name) || null;
            const nextColorCode = existing.colorCode || item.colorCode || inferColorClass(existing.id, nextHex, existing.name);
            byKey.set(key, {
                ...existing,
                hex: nextHex,
                colorCode: nextColorCode
            });
        }
    };

    source[0].forEach((item) => upsert(item, true));
    source[1].forEach((item) => upsert(item, false));

    return order.map((key) => byKey.get(key));
}

export function SettingsProvider({ user, children }) {
    const [rawSettings, setRawSettings] = useState(DEFAULT_CONTROL_ROOM_SETTINGS);
    const [hasPendingSettingsWrite, setHasPendingSettingsWrite] = useState(false);

    useEffect(() => {
        if (!user) {
            setRawSettings(DEFAULT_CONTROL_ROOM_SETTINGS);
            setHasPendingSettingsWrite(false);
            return;
        }

        const settingsRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'controlRoom');
        const unsubscribe = onSnapshot(
            settingsRef,
            { includeMetadataChanges: true },
            (snap) => {
                setHasPendingSettingsWrite(snap.metadata.hasPendingWrites);
                if (snap.exists()) {
                    setRawSettings(snap.data());
                } else {
                    setRawSettings(DEFAULT_CONTROL_ROOM_SETTINGS);
                    // Solo sembrar cuando viene del servidor para evitar escrituras fantasma offline
                    if (!snap.metadata.fromCache && navigator.onLine) {
                        setDoc(settingsRef, DEFAULT_CONTROL_ROOM_SETTINGS).catch((err) => {
                            console.error('Error seeding controlRoom settings:', err);
                        });
                    }
                }
            },
            (err) => {
                console.error('Error loading settings:', err);
            }
        );

        return () => unsubscribe();
    }, [user]);

    const saveSettings = useCallback(async (newSettings) => {
        if (!user) return { queuedOffline: false };
        const settingsRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'controlRoom');

        const unifiedColors = mergeMasterColors(
            newSettings?.musculosaColors,
            newSettings?.musculosaColors ? [] : newSettings?.stockCategories
        );

        const normalizedSettings = {
            ...newSettings,
            musculosaColors: unifiedColors,
            stockCategories: unifiedColors
        };

        setRawSettings(normalizedSettings);

        const writePromise = setDoc(settingsRef, normalizedSettings).catch((err) => {
            console.error('Error saving controlRoom settings:', err);
            throw err;
        });

        if (!navigator.onLine) {
            return { queuedOffline: true };
        }

        const timeoutPromise = new Promise((resolve) => {
            setTimeout(() => resolve({ queuedOffline: true }), 2500);
        });

        return Promise.race([
            writePromise.then(() => ({ queuedOffline: false })),
            timeoutPromise
        ]);
    }, [user]);

    const value = useMemo(() => {
        const current = rawSettings || DEFAULT_CONTROL_ROOM_SETTINGS;
        const allColors = mergeMasterColors(current.musculosaColors, current.stockCategories);
        const activeColors = allColors.filter((c) => c.enabled !== false);

        const allTransactionCategories = resolveList(current.transactionCategories, DEFAULT_CONTROL_ROOM_SETTINGS.transactionCategories);
        const allPaymentMethods = resolveList(current.paymentMethods, DEFAULT_CONTROL_ROOM_SETTINGS.paymentMethods);
        const allProductTypes = resolveList(current.productTypes, DEFAULT_CONTROL_ROOM_SETTINGS.productTypes);
        const allMusculosaDesigns = resolveList(current.musculosaDesigns, DEFAULT_CONTROL_ROOM_SETTINGS.musculosaDesigns);
        const allMusculosaSizes = resolveList(current.musculosaSizes, DEFAULT_CONTROL_ROOM_SETTINGS.musculosaSizes);

        return {
            rawSettings: current,
            transactionCategories: filterEnabled(allTransactionCategories, DEFAULT_CONTROL_ROOM_SETTINGS.transactionCategories),
            paymentMethods: filterEnabled(allPaymentMethods, DEFAULT_CONTROL_ROOM_SETTINGS.paymentMethods),
            productTypes: filterEnabled(allProductTypes, DEFAULT_CONTROL_ROOM_SETTINGS.productTypes),
            musculosaDesigns: filterEnabled(allMusculosaDesigns, DEFAULT_CONTROL_ROOM_SETTINGS.musculosaDesigns),
            musculosaSizes: filterEnabled(allMusculosaSizes, DEFAULT_CONTROL_ROOM_SETTINGS.musculosaSizes),
            // Listas completas (incluyen desactivados para resolver etiquetas históricas y edición)
            allTransactionCategories,
            allPaymentMethods,
            allProductTypes,
            allMusculosaDesigns,
            allMusculosaSizes,
            // Única fuente de verdad para colores en toda la app
            colors: activeColors,
            allColors,
            musculosaColors: activeColors,
            stockCategories: activeColors,
            onlineFields: current.onlineFields || DEFAULT_ONLINE_FIELDS,
            hasPendingSettingsWrite,
            saveSettings
        };
    }, [rawSettings, hasPendingSettingsWrite, saveSettings]);

    return (
        <SettingsContext.Provider value={value}>
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    const context = useContext(SettingsContext);
    if (!context) {
        return {
            rawSettings: DEFAULT_CONTROL_ROOM_SETTINGS,
            transactionCategories: DEFAULT_CONTROL_ROOM_SETTINGS.transactionCategories,
            paymentMethods: DEFAULT_CONTROL_ROOM_SETTINGS.paymentMethods,
            productTypes: DEFAULT_CONTROL_ROOM_SETTINGS.productTypes,
            musculosaDesigns: DEFAULT_CONTROL_ROOM_SETTINGS.musculosaDesigns,
            musculosaSizes: DEFAULT_CONTROL_ROOM_SETTINGS.musculosaSizes,
            allTransactionCategories: DEFAULT_CONTROL_ROOM_SETTINGS.transactionCategories,
            allPaymentMethods: DEFAULT_CONTROL_ROOM_SETTINGS.paymentMethods,
            allProductTypes: DEFAULT_CONTROL_ROOM_SETTINGS.productTypes,
            allMusculosaDesigns: DEFAULT_CONTROL_ROOM_SETTINGS.musculosaDesigns,
            allMusculosaSizes: DEFAULT_CONTROL_ROOM_SETTINGS.musculosaSizes,
            colors: DEFAULT_MASTER_COLORS,
            allColors: DEFAULT_MASTER_COLORS,
            musculosaColors: DEFAULT_MASTER_COLORS,
            stockCategories: DEFAULT_MASTER_COLORS,
            onlineFields: DEFAULT_ONLINE_FIELDS,
            hasPendingSettingsWrite: false,
            saveSettings: async () => ({ queuedOffline: false })
        };
    }
    return context;
}
