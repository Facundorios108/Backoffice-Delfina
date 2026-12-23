import React, { useEffect, useRef } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import AppIcon from './AppIcon';

const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000; // 30 minutos

export default function PwaUpdateBanner() {
    const lastCheckRef = useRef(0);
    const cleanupRef = useRef(null);

    const {
        needRefresh: [needRefresh, setNeedRefresh],
        updateServiceWorker
    } = useRegisterSW({
        onRegisteredSW(_swUrl, registration) {
            if (!registration) return;

            const checkForUpdate = () => {
                if (document.visibilityState !== 'visible') return;
                const now = Date.now();
                if (now - lastCheckRef.current < UPDATE_CHECK_INTERVAL_MS) return;
                lastCheckRef.current = now;
                registration.update().catch(() => {
                    // Silencioso si no hay conexión
                });
            };

            document.addEventListener('visibilitychange', checkForUpdate);
            cleanupRef.current = () => {
                document.removeEventListener('visibilitychange', checkForUpdate);
            };
        },
        onRegisterError(error) {
            console.error('Error registrando Service Worker:', error);
        }
    });

    useEffect(() => {
        return () => {
            cleanupRef.current?.();
        };
    }, []);

    if (!needRefresh) return null;

    return (
        <div
            className="fixed bottom-[calc(5.75rem+max(1rem,env(safe-area-inset-bottom)))] left-4 right-4 max-w-md mx-auto z-[90] animate-fade-in-up"
            role="status"
            aria-live="polite"
        >
            <div className="bg-gray-900/95 backdrop-blur-md text-white rounded-2xl shadow-2xl border border-pink-500/30 px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-primary/20 text-pink-300 flex items-center justify-center shrink-0">
                    <AppIcon name="refresh" size={16} />
                </div>
                <span className="text-xs font-semibold flex-1 leading-snug">
                    Nueva versión disponible
                </span>
                <button
                    type="button"
                    onClick={() => updateServiceWorker(true)}
                    className="px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-dark text-white text-xs font-bold transition-colors active:scale-95 shrink-0"
                >
                    Actualizar
                </button>
                <button
                    type="button"
                    onClick={() => setNeedRefresh(false)}
                    className="p-1 text-gray-400 hover:text-white transition-colors shrink-0"
                    aria-label="Cerrar aviso de actualización"
                >
                    <AppIcon name="close" size={16} />
                </button>
            </div>
        </div>
    );
}
