import React from 'react';

export default function ConfirmDialog({ dialog, onClose }) {
    if (!dialog) return null;

    const isConfirm = dialog.type === 'confirm';
    const isDanger = dialog.variant === 'danger';

    const iconBg = isDanger
        ? 'bg-red-50 text-red-500'
        : isConfirm
            ? 'bg-pink-50 text-primary'
            : 'bg-green-50 text-green-600';

    const iconName = isDanger ? 'warning' : isConfirm ? 'help_outline' : 'info';

    const confirmBtnClass = isDanger
        ? 'bg-red-500 hover:bg-red-600'
        : 'bg-primary hover:bg-primary-dark';

    return (
        <div
            className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
            role="dialog"
            aria-modal="true"
        >
            <div className="bg-white rounded-3xl shadow-2xl p-6 max-w-sm w-full border border-pink-100/50 animate-slide-up">
                <div className="flex items-center gap-3 mb-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}>
                        <span className="material-symbols-outlined !text-[24px]">{iconName}</span>
                    </div>
                    <h4 className="text-base font-bold text-text-main">{dialog.title}</h4>
                </div>
                <p className="text-sm text-text-muted leading-relaxed whitespace-pre-line mb-6">{dialog.message}</p>
                <div className="flex gap-3 justify-end">
                    {isConfirm && (
                        <button
                            type="button"
                            onClick={() => {
                                dialog.onCancel?.();
                                onClose();
                            }}
                            className="px-4 py-2.5 text-xs font-bold text-text-muted hover:bg-gray-100 rounded-xl border border-gray-100 transition-colors focus:outline-none active:scale-95"
                        >
                            {dialog.cancelLabel || 'Cancelar'}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => {
                            dialog.onConfirm?.();
                            onClose();
                        }}
                        className={`px-5 py-2.5 text-xs font-bold text-white rounded-xl shadow-md transition-colors focus:outline-none active:scale-95 ${confirmBtnClass}`}
                    >
                        {dialog.confirmLabel || (isDanger ? 'Eliminar' : 'Aceptar')}
                    </button>
                </div>
            </div>
        </div>
    );
}
