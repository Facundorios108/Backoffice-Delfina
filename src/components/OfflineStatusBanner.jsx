import React from 'react';
import AppIcon from './AppIcon';

export default function OfflineStatusBanner({ isOnline, hasPendingWrites }) {
    if (isOnline && !hasPendingWrites) return null;

    const isOffline = !isOnline;

    return (
        <div
            className="fixed top-[calc(0.5rem+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[95] pointer-events-none max-w-[calc(100vw-2rem)]"
            role="status"
            aria-live="polite"
        >
            <div
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full shadow-lg backdrop-blur-md border text-[11px] font-bold whitespace-nowrap ${
                    isOffline
                        ? 'bg-gray-900/90 text-amber-300 border-amber-400/30'
                        : 'bg-white/95 text-primary border-pink-200'
                }`}
            >
                <AppIcon
                    name={isOffline ? 'wifi_off' : 'sync'}
                    size={14}
                    className={isOffline ? '' : 'animate-spin'}
                />
                <span>
                    {isOffline
                        ? hasPendingWrites
                            ? 'Sin conexión · Cambios pendientes'
                            : 'Sin conexión · Modo offline activo'
                        : 'Sincronizando cambios...'}
                </span>
            </div>
        </div>
    );
}
