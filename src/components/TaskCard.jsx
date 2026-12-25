import React from 'react';
import AppIcon from './AppIcon';
import { formatDateTimeAR } from '../utils/dates';
import { formatStockSizeLabel, resolveColorInfo } from '../utils/stock';
import { useSettings } from '../context/SettingsContext';

const PRIORITY_CONFIG = {
    alta: 'bg-red-500',
    media: 'bg-yellow-500',
    baja: 'bg-green-500'
};

export default function TaskCard({
    task,
    statusConfig,
    isEditingNotes,
    notesValue,
    onNotesChange,
    onStartEditNotes,
    onSaveNotes,
    onCancelEditNotes,
    onAdvanceStatus,
    onRevertStatus,
    onDelete
}) {
    const { allColors } = useSettings();
    const isCompleted = task.status === 'entregado';
    const colorInfo = resolveColorInfo(task.color, allColors);
    const colorHex = colorInfo.hex || '#ccc';
    const priorityDot = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.media;
    const rawSize = task.sizeName || task.size || '';
    const formattedSize = rawSize ? formatStockSizeLabel(rawSize) : '';
    const isSingleSize = formattedSize === 'Único';
    const badgeSizeText = isSingleSize ? 'Ún' : formattedSize;
    const subtitleSizeText = isSingleSize ? 'Talle único' : (formattedSize ? `Talle ${formattedSize}` : '');

    return (
        <div
            className={`bg-white rounded-2xl shadow-soft p-4 ${isCompleted ? `border ${statusConfig.borderColor} opacity-75` : `${statusConfig.cardBorderClass} ${statusConfig.borderColor} transition-all`}`}
        >
            <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${colorInfo.isLight ? 'border-2 border-gray-300' : ''}`}
                        style={{ backgroundColor: colorHex }}
                    >
                        <span className={`${colorInfo.isLight ? 'text-gray-700' : 'text-white'} text-xs font-bold`}>
                            {badgeSizeText}
                        </span>
                    </div>
                    <div className="flex-1 min-w-0">
                        <h4 className={`text-text-main font-bold text-base leading-tight ${isCompleted ? 'line-through' : ''}`}>
                            {task.title}
                        </h4>
                        <p className="text-text-muted text-xs mt-0.5 line-clamp-1">
                            {subtitleSizeText && <span className="font-semibold">{subtitleSizeText}</span>}
                            {subtitleSizeText && task.description && ' - '}
                            {task.description || ''}
                        </p>
                    </div>
                </div>
                {isCompleted ? (
                    <AppIcon name="check_circle" size={24} className="text-green-500" />
                ) : (
                    <div className={`w-2 h-2 rounded-full shrink-0 ${priorityDot}`}></div>
                )}
            </div>

            {!isCompleted && (
                <div className="flex items-center gap-2 mb-3">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${statusConfig.color}`}>
                        {statusConfig.label}
                    </span>
                    <span className="text-xs text-text-muted">{formatDateTimeAR(task.createdAt)}</span>
                </div>
            )}

            {!isCompleted && isEditingNotes ? (
                <div className="mb-3 space-y-2">
                    <textarea
                        value={notesValue}
                        onChange={(e) => onNotesChange(e.target.value)}
                        placeholder="Ej: Musculosa de Sofi, usar hilo rojo..."
                        className={`w-full px-3 py-2 rounded-xl border text-base sm:text-sm text-text-main resize-none ${statusConfig.noteInputClass}`}
                        rows="2"
                        autoFocus
                    />
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => onSaveNotes(task.id)}
                            className={`flex-1 text-white py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors ${statusConfig.noteSaveBtnClass}`}
                        >
                            Guardar
                        </button>
                        <button
                            type="button"
                            onClick={onCancelEditNotes}
                            className="flex-1 bg-gray-100 text-text-muted py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-gray-200 transition-colors"
                        >
                            Cancelar
                        </button>
                    </div>
                </div>
            ) : task.notes ? (
                <div className={`mb-3 rounded-xl p-3 border ${isCompleted ? 'bg-yellow-50/50 border-yellow-200/50' : 'bg-yellow-50 border-yellow-200'}`}>
                    <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                            <p className={`text-xs font-semibold mb-1 flex items-center gap-1 ${isCompleted ? 'text-yellow-700/70' : 'text-yellow-700'}`}>
                                <AppIcon name="sticky_note_2" size={14} />
                                Nota:
                            </p>
                            <p className={`text-sm italic ${isCompleted ? 'text-yellow-900/70 line-through' : 'text-yellow-900'}`}>
                                "{task.notes}"
                            </p>
                        </div>
                        {!isCompleted && (
                            <button
                                type="button"
                                onClick={() => onStartEditNotes(task)}
                                className="text-yellow-600 hover:text-yellow-700 shrink-0"
                                aria-label="Editar nota"
                            >
                                <AppIcon name="edit" size={18} />
                            </button>
                        )}
                    </div>
                </div>
            ) : !isCompleted ? (
                <button
                    type="button"
                    onClick={() => onStartEditNotes(task)}
                    className={`mb-3 w-full py-2 px-3 rounded-xl border-2 border-dashed transition-all flex items-center justify-center gap-2 text-sm font-medium ${statusConfig.addNoteBtnClass}`}
                >
                    <AppIcon name="add_notes" size={18} />
                    <span>Agregar nota</span>
                </button>
            ) : null}

            {isCompleted ? (
                <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${statusConfig.color}`}>
                        {statusConfig.label}
                    </span>
                    <div className="flex items-center gap-1.5">
                        {statusConfig.prevStatus && onRevertStatus && (
                            <button
                                type="button"
                                onClick={() => onRevertStatus(task.id, statusConfig.prevStatus)}
                                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-text-muted text-xs font-semibold transition-colors active:scale-95"
                                title={`Volver a ${statusConfig.prevLabel}`}
                                aria-label={`Volver a ${statusConfig.prevLabel}`}
                            >
                                <AppIcon name="undo" size={14} />
                                <span>Deshacer</span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => onDelete(task.id, true)}
                            className="p-1.5 text-red-400 hover:text-red-600 transition-colors"
                            aria-label="Eliminar tarea completada"
                        >
                            <AppIcon name="delete" size={18} />
                        </button>
                    </div>
                </div>
            ) : (
                <div className="flex gap-2">
                    {statusConfig.prevStatus && onRevertStatus && (
                        <button
                            type="button"
                            onClick={() => onRevertStatus(task.id, statusConfig.prevStatus)}
                            className="bg-gray-50 text-text-muted font-semibold py-2.5 px-3 rounded-xl border border-gray-200 active:scale-[0.98] transition-all hover:bg-gray-100 flex items-center justify-center"
                            title={`Volver a ${statusConfig.prevLabel}`}
                            aria-label={`Volver a ${statusConfig.prevLabel}`}
                        >
                            <AppIcon name="undo" size={17} />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => onAdvanceStatus(task.id, task.status)}
                        className={`flex-1 font-semibold py-2.5 px-4 rounded-xl border active:scale-[0.98] transition-all flex items-center justify-center gap-2 ${statusConfig.actionBtnClass}`}
                    >
                        <AppIcon name={statusConfig.nextIcon} size={18} />
                        <span className="text-sm">{statusConfig.nextLabel}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => onDelete(task.id, false)}
                        className="bg-red-50 text-red-500 font-semibold py-2.5 px-3.5 rounded-xl border border-red-200 active:scale-[0.98] transition-all hover:bg-red-100"
                        aria-label="Eliminar tarea"
                    >
                        <AppIcon name="delete" size={18} />
                    </button>
                </div>
            )}
        </div>
    );
}
