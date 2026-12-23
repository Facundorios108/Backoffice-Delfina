import React from 'react';

const TOAST_STYLES = {
    success: {
        container: 'bg-gray-900/95 text-white border-green-500/30',
        icon: 'check_circle',
        iconColor: 'text-green-400'
    },
    error: {
        container: 'bg-red-600/95 text-white border-red-400/40',
        icon: 'error',
        iconColor: 'text-white'
    },
    warning: {
        container: 'bg-amber-500/95 text-white border-amber-300/40',
        icon: 'warning',
        iconColor: 'text-white'
    },
    info: {
        container: 'bg-gray-900/95 text-white border-pink-500/30',
        icon: 'info',
        iconColor: 'text-pink-300'
    }
};

export default function ToastContainer({ toasts, onDismiss }) {
    if (!toasts || toasts.length === 0) return null;

    return (
        <div
            className="fixed top-[calc(0.75rem+env(safe-area-inset-top))] left-4 right-4 z-[120] flex flex-col items-center gap-2 pointer-events-none"
            aria-live="polite"
        >
            {toasts.map((toast) => {
                const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
                return (
                    <button
                        key={toast.id}
                        type="button"
                        onClick={() => onDismiss(toast.id)}
                        className={`pointer-events-auto w-full max-w-sm flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl backdrop-blur-md border text-left text-xs font-semibold animate-fade-in-up transition-transform active:scale-[0.98] ${style.container}`}
                    >
                        <span className={`material-symbols-outlined !text-[20px] shrink-0 ${style.iconColor}`}>
                            {style.icon}
                        </span>
                        <span className="flex-1 leading-snug">{toast.message}</span>
                    </button>
                );
            })}
        </div>
    );
}
