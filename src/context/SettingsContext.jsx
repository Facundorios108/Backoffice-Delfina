import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { db, appId, doc, onSnapshot, setDoc } from '../firebase';

export const DEFAULT_ONLINE_FIELDS = {
    productType: true,
    musculosaDesign: true,
    musculosaColor: true,
    musculosaSize: true
};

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
    musculosaColors: [
        { id: 'azul', name: 'Azul', enabled: true },
        { id: 'blanco', name: 'Blanco', enabled: true },
        { id: 'chocolate', name: 'Chocolate', enabled: true },
        { id: 'gris_petroleo', name: 'Gris Petróleo', enabled: true },
        { id: 'negro', name: 'Negro', enabled: true },
        { id: 'verde', name: 'Verde', enabled: true }
    ],
    musculosaSizes: [
        { id: 's', name: 'S', enabled: true },
        { id: 'm', name: 'M', enabled: true },
        { id: 'l', name: 'L', enabled: true },
        { id: 'xl', name: 'XL', enabled: true }
    ],
    stockCategories: [
        { id: 'azul', name: 'Azul', colorCode: 'bg-blue-500', enabled: true },
        { id: 'blanco', name: 'Blanco', colorCode: 'bg-white border border-gray-200', enabled: true },
        { id: 'chocolate', name: 'Chocolate', colorCode: 'bg-[#7B3F00]', enabled: true },
        { id: 'gris_petroleo', name: 'Gris Petróleo', colorCode: 'bg-gray-700', enabled: true },
        { id: 'negro', name: 'Negro', colorCode: 'bg-black', enabled: true },
        { id: 'verde', name: 'Verde', colorCode: 'bg-green-600', enabled: true }
    ],
    onlineFields: DEFAULT_ONLINE_FIELDS
};

const SettingsContext = createContext(null);

function filterEnabled(list, fallback) {
    if (!Array.isArray(list)) return fallback.filter((item) => item.enabled !== false);
    return list.filter((item) => item.enabled !== false);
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
        setRawSettings(newSettings);

        const writePromise = setDoc(settingsRef, newSettings).catch((err) => {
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
        return {
            rawSettings: current,
            transactionCategories: filterEnabled(current.transactionCategories, DEFAULT_CONTROL_ROOM_SETTINGS.transactionCategories),
            paymentMethods: filterEnabled(current.paymentMethods, DEFAULT_CONTROL_ROOM_SETTINGS.paymentMethods),
            productTypes: filterEnabled(current.productTypes, DEFAULT_CONTROL_ROOM_SETTINGS.productTypes),
            musculosaDesigns: filterEnabled(current.musculosaDesigns, DEFAULT_CONTROL_ROOM_SETTINGS.musculosaDesigns),
            musculosaColors: filterEnabled(current.musculosaColors, DEFAULT_CONTROL_ROOM_SETTINGS.musculosaColors),
            musculosaSizes: filterEnabled(current.musculosaSizes, DEFAULT_CONTROL_ROOM_SETTINGS.musculosaSizes),
            stockCategories: filterEnabled(current.stockCategories, DEFAULT_CONTROL_ROOM_SETTINGS.stockCategories),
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
            musculosaColors: DEFAULT_CONTROL_ROOM_SETTINGS.musculosaColors,
            musculosaSizes: DEFAULT_CONTROL_ROOM_SETTINGS.musculosaSizes,
            stockCategories: DEFAULT_CONTROL_ROOM_SETTINGS.stockCategories,
            onlineFields: DEFAULT_ONLINE_FIELDS,
            hasPendingSettingsWrite: false,
            saveSettings: async () => ({ queuedOffline: false })
        };
    }
    return context;
}
