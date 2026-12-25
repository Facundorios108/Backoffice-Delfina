import React, { useState, useMemo, useRef } from 'react';
import AppIcon from '../components/AppIcon';
import TaskCard from '../components/TaskCard';
import { useSettings } from '../context/SettingsContext';

const STATUS_SECTIONS = [
    {
        key: 'produccion',
        label: 'Producción',
        sectionHeading: '🔨 Producción',
        headingColor: 'text-primary',
        color: 'text-primary bg-pink-50',
        borderColor: 'border-pink-200',
        cardBorderClass: 'border-2',
        noteInputClass: 'border-pink-200 bg-pink-50/50 focus:ring-2 focus:ring-primary focus:border-primary',
        noteSaveBtnClass: 'bg-primary hover:bg-primary-dark',
        addNoteBtnClass: 'border-gray-300 text-gray-400 hover:border-pink-300 hover:text-primary hover:bg-pink-50/30',
        nextStatus: 'lavado',
        nextLabel: 'A Lavado',
        nextIcon: 'water_drop',
        prevStatus: 'pendiente',
        prevLabel: 'Pendiente',
        actionBtnClass: 'bg-cyan-50 text-cyan-600 border-cyan-200 hover:bg-cyan-100'
    },
    {
        key: 'pendiente',
        label: 'Pendiente',
        sectionHeading: '⏳ Pendientes',
        headingColor: 'text-gray-600',
        color: 'text-gray-600 bg-gray-50',
        borderColor: 'border-gray-200',
        cardBorderClass: 'border',
        noteInputClass: 'border-gray-300 bg-gray-50 focus:ring-2 focus:ring-gray-500 focus:border-gray-500',
        noteSaveBtnClass: 'bg-gray-500 hover:bg-gray-600',
        addNoteBtnClass: 'border-gray-300 text-gray-400 hover:border-gray-400 hover:text-gray-600 hover:bg-gray-50',
        nextStatus: 'produccion',
        nextLabel: 'Producción',
        nextIcon: 'construction',
        prevStatus: null,
        prevLabel: null,
        actionBtnClass: 'bg-pink-50 text-primary border-pink-200 hover:bg-pink-100'
    },
    {
        key: 'lavado',
        label: 'Lavado',
        sectionHeading: '💧 Lavado',
        headingColor: 'text-cyan-600',
        color: 'text-cyan-600 bg-cyan-50',
        borderColor: 'border-cyan-200',
        cardBorderClass: 'border-2',
        noteInputClass: 'border-cyan-200 bg-cyan-50/50 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500',
        noteSaveBtnClass: 'bg-cyan-500 hover:bg-cyan-600',
        addNoteBtnClass: 'border-cyan-300 text-cyan-400 hover:border-cyan-400 hover:text-cyan-600 hover:bg-cyan-50/30',
        nextStatus: 'entretela',
        nextLabel: 'A Entre Tela',
        nextIcon: 'checkroom',
        prevStatus: 'produccion',
        prevLabel: 'Producción',
        actionBtnClass: 'bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100'
    },
    {
        key: 'entretela',
        label: 'Entre Tela',
        sectionHeading: '👕 Entre Tela',
        headingColor: 'text-blue-600',
        color: 'text-blue-600 bg-blue-50',
        borderColor: 'border-blue-200',
        cardBorderClass: 'border-2',
        noteInputClass: 'border-blue-200 bg-blue-50/50 focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
        noteSaveBtnClass: 'bg-blue-500 hover:bg-blue-600',
        addNoteBtnClass: 'border-blue-300 text-blue-400 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/30',
        nextStatus: 'empaquetado',
        nextLabel: 'Empaquetar',
        nextIcon: 'package',
        prevStatus: 'lavado',
        prevLabel: 'Lavado',
        actionBtnClass: 'bg-orange-50 text-orange-600 border-orange-200 hover:bg-orange-100'
    },
    {
        key: 'empaquetado',
        label: 'Empaquetado',
        sectionHeading: '📦 Empaquetado',
        headingColor: 'text-orange-600',
        color: 'text-orange-600 bg-orange-50',
        borderColor: 'border-orange-200',
        cardBorderClass: 'border-2',
        noteInputClass: 'border-orange-200 bg-orange-50/50 focus:ring-2 focus:ring-orange-500 focus:border-orange-500',
        noteSaveBtnClass: 'bg-orange-500 hover:bg-orange-600',
        addNoteBtnClass: 'border-orange-300 text-orange-400 hover:border-orange-400 hover:text-orange-600 hover:bg-orange-50/30',
        nextStatus: 'entregado',
        nextLabel: 'Entregar',
        nextIcon: 'check_circle',
        prevStatus: 'entretela',
        prevLabel: 'Entre Tela',
        actionBtnClass: 'bg-green-50 text-green-600 border-green-200 hover:bg-green-100'
    },
    {
        key: 'entregado',
        label: 'Entregado',
        sectionHeading: '✅ Entregados',
        headingColor: 'text-green-600',
        color: 'text-green-600 bg-green-50',
        borderColor: 'border-green-200',
        cardBorderClass: 'border',
        nextStatus: 'entregado',
        prevStatus: 'empaquetado',
        prevLabel: 'Empaquetado'
    }
];

const FILTER_TILES = [
    { key: 'pendiente', label: 'Pendientes', active: 'bg-gray-100 border-gray-400 shadow-md', idle: 'bg-gray-50 border-gray-200', countColor: 'text-gray-700', labelColor: 'text-gray-500' },
    { key: 'produccion', label: 'Producción', active: 'bg-pink-100 border-pink-400 shadow-md', idle: 'bg-pink-50 border-pink-200', countColor: 'text-primary', labelColor: 'text-primary font-medium' },
    { key: 'lavado', label: 'Lavado', active: 'bg-cyan-100 border-cyan-400 shadow-md', idle: 'bg-cyan-50 border-cyan-200', countColor: 'text-cyan-600', labelColor: 'text-cyan-600' },
    { key: 'entretela', label: 'Entre Tela', active: 'bg-blue-100 border-blue-400 shadow-md', idle: 'bg-blue-50 border-blue-200', countColor: 'text-blue-600', labelColor: 'text-blue-600' },
    { key: 'empaquetado', label: 'Empaquetado', active: 'bg-orange-100 border-orange-400 shadow-md', idle: 'bg-orange-50 border-orange-200', countColor: 'text-orange-600', labelColor: 'text-orange-600' },
    { key: 'entregado', label: 'Entregados', active: 'bg-green-100 border-green-400 shadow-md', idle: 'bg-green-50 border-green-200', countColor: 'text-green-600', labelColor: 'text-green-500' }
];

const NEXT_STATUS_MAP = Object.fromEntries(STATUS_SECTIONS.map((s) => [s.key, s.nextStatus]));

function ProductionTasksScreen({ onClose, tasks, onUpdateStatus, onUpdateNotes, onDeleteTask, showCustomConfirm }) {
    const { productTypes } = useSettings();
    const scrollRef = useRef(null);
    const [activeFilter, setActiveFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [productTypeFilter, setProductTypeFilter] = useState('all');
    const [editingNotes, setEditingNotes] = useState(null);
    const [notesValue, setNotesValue] = useState('');

    const productFilterOptions = useMemo(() => {
        const list = [{ id: 'all', label: 'Todas' }];
        const seen = new Set(['all']);

        productTypes.forEach((pt) => {
            if (!pt?.id || seen.has(pt.id)) return;
            seen.add(pt.id);
            list.push({ id: pt.id, label: pt.name || pt.id });
        });

        tasks.forEach((task) => {
            if (!task?.productType || seen.has(task.productType)) return;
            seen.add(task.productType);
            list.push({ id: task.productType, label: task.productName || task.productType });
        });

        return list;
    }, [productTypes, tasks]);

    const filteredTasks = useMemo(() => {
        const q = searchQuery.toLowerCase();
        return tasks.filter((task) => {
            const statusMatch = activeFilter === 'all' || task.status === activeFilter;
            const typeMatch = productTypeFilter === 'all' || task.productType === productTypeFilter;
            const searchMatch = q === '' ||
                task.title?.toLowerCase().includes(q) ||
                task.description?.toLowerCase().includes(q) ||
                task.designName?.toLowerCase().includes(q) ||
                task.colorName?.toLowerCase().includes(q);
            return statusMatch && typeMatch && searchMatch;
        });
    }, [tasks, activeFilter, productTypeFilter, searchQuery]);

    const tasksByStatus = useMemo(() => {
        const groups = {
            pendiente: [],
            produccion: [],
            entretela: [],
            lavado: [],
            empaquetado: [],
            entregado: []
        };
        filteredTasks.forEach((task) => {
            if (groups[task.status]) groups[task.status].push(task);
        });
        return groups;
    }, [filteredTasks]);

    const stats = useMemo(() => {
        const counts = { total: tasks.length, pendiente: 0, produccion: 0, entretela: 0, lavado: 0, empaquetado: 0, entregado: 0 };
        tasks.forEach((t) => {
            if (counts[t.status] !== undefined) counts[t.status]++;
        });
        return counts;
    }, [tasks]);

    const handleStatusChange = (taskId, currentStatus) => {
        const next = NEXT_STATUS_MAP[currentStatus];
        if (next) onUpdateStatus(taskId, next);
    };

    const handleRevertStatus = (taskId, prevStatus) => {
        if (prevStatus) onUpdateStatus(taskId, prevStatus);
    };

    const handleSaveNotes = (taskId) => {
        onUpdateNotes(taskId, notesValue);
        setEditingNotes(null);
        setNotesValue('');
    };

    const handleEditNotes = (task) => {
        setEditingNotes(task.id);
        setNotesValue(task.notes || '');
    };

    const confirmDeleteTask = (taskId, isCompleted = false) => {
        const message = isCompleted
            ? '¿Estás segura de que quieres eliminar esta tarea completada?'
            : '¿Estás segura de que quieres eliminar esta tarea?';
        if (showCustomConfirm) {
            showCustomConfirm(
                'Eliminar Tarea',
                message,
                () => onDeleteTask(taskId),
                null,
                { variant: 'danger', confirmLabel: 'Eliminar' }
            );
        } else {
            onDeleteTask(taskId);
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-background-light flex flex-col animate-slide-up">
            <header className="bg-background-light/95 backdrop-blur-md sticky top-0 z-20 border-b border-pink-100/60">
                <div className="max-w-xl mx-auto w-full flex items-center justify-between px-5 sm:px-6 pt-safe-4 pb-3.5">
                    <button onClick={onClose} className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-pink-50 text-text-main transition-colors">
                        <AppIcon name="arrow_back" size={22} />
                    </button>
                    <div className="text-center">
                        <h2 className="text-text-main text-xl font-bold tracking-tight">To-Do List</h2>
                        <p className="text-xs text-text-muted">Gestión de Producción</p>
                    </div>
                    <div className="w-10 h-10"></div>
                </div>
            </header>

            <main ref={scrollRef} className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 pb-32">
                <div className="max-w-xl mx-auto w-full space-y-6">
                <section className="grid grid-cols-3 gap-2">
                    {FILTER_TILES.map((tile) => (
                        <button
                            key={tile.key}
                            onClick={() => setActiveFilter(activeFilter === tile.key ? 'all' : tile.key)}
                            className={`rounded-xl p-3 text-center border-2 transition-all cursor-pointer hover:scale-105 ${activeFilter === tile.key ? tile.active : tile.idle}`}
                        >
                            <p className={`text-xl font-bold tabular-nums ${tile.countColor}`}>{stats[tile.key]}</p>
                            <p className={`text-[10px] mt-0.5 ${tile.labelColor}`}>{tile.label}</p>
                        </button>
                    ))}
                </section>

                <section>
                    <div className="relative">
                        <AppIcon name="search" size={20} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-pink-300" />
                        <input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-11 pr-4 py-3.5 rounded-2xl border-none bg-white shadow-soft text-base sm:text-sm text-text-main focus:ring-2 focus:ring-primary/50 placeholder-pink-300/70"
                            placeholder="Buscar tareas..."
                            type="text"
                        />
                    </div>
                </section>

                <section className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
                    {productFilterOptions.map((pt) => (
                        <button
                            key={pt.id}
                            onClick={() => setProductTypeFilter(pt.id)}
                            className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-all ${productTypeFilter === pt.id ? 'bg-primary text-white shadow-md' : 'bg-white text-text-muted border border-pink-100 hover:bg-pink-50'}`}
                        >
                            {pt.label}
                        </button>
                    ))}
                </section>

                {filteredTasks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <AppIcon name="checklist" size={56} className="text-gray-300 mb-4" />
                        <p className="text-text-muted text-sm font-medium">No hay tareas que mostrar</p>
                        <p className="text-text-muted text-xs mt-2">Las tareas aparecerán automáticamente cuando registres ventas</p>
                    </div>
                ) : (
                    <section className="space-y-6">
                        {STATUS_SECTIONS.map((section) => {
                            const sectionTasks = tasksByStatus[section.key];
                            if ((activeFilter !== 'all' && activeFilter !== section.key) || sectionTasks.length === 0) {
                                return null;
                            }

                            return (
                                <div key={section.key}>
                                    <h3 className={`text-sm font-bold uppercase tracking-wider mb-3 ml-1 ${section.headingColor}`}>
                                        {section.sectionHeading}
                                    </h3>
                                    <div className="space-y-3">
                                        {sectionTasks.map((task) => (
                                            <TaskCard
                                                key={task.id}
                                                task={task}
                                                statusConfig={section}
                                                isEditingNotes={editingNotes === task.id}
                                                notesValue={notesValue}
                                                onNotesChange={setNotesValue}
                                                onStartEditNotes={handleEditNotes}
                                                onSaveNotes={handleSaveNotes}
                                                onCancelEditNotes={() => { setEditingNotes(null); setNotesValue(''); }}
                                                onAdvanceStatus={handleStatusChange}
                                                onRevertStatus={handleRevertStatus}
                                                onDelete={confirmDeleteTask}
                                            />
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </section>
                )}
                </div>
            </main>
        </div>
    );
}

export default ProductionTasksScreen;
