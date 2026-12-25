import React, { useState, useEffect } from 'react';
import AppIcon from '../AppIcon';
import { useSettings, mergeMasterColors } from '../../context/SettingsContext';
import { COLOR_SWATCH_OPTIONS, inferColorHex } from '../../utils/colors';

const ICON_OPTIONS = [
    { id: 'checkroom', label: '👕 Percha' },
    { id: 'storefront', label: '🏪 Negocio' },
    { id: 'shopping_cart', label: '🛒 Carrito' },
    { id: 'shopping_bag', label: '🛍️ Bolsa' },
    { id: 'local_shipping', label: '🚚 Camión' },
    { id: 'campaign', label: '📢 Megáfono' },
    { id: 'payments', label: '💵 Dinero' },
    { id: 'credit_card', label: '💳 Tarjeta' },
    { id: 'account_balance', label: '🏦 Banco' },
    { id: 'category', label: '📦 Paquete' }
];

export default function ProfileControlRoom({ showCustomAlert, showCustomConfirm, showToast }) {
    const { rawSettings, saveSettings } = useSettings();
    const [tempSettings, setTempSettings] = useState(null);
    const [isSavingSettings, setIsSavingSettings] = useState(false);
    const [selectedListKey, setSelectedListKey] = useState('transactionCategories');
    const [newItemName, setNewItemName] = useState('');
    const [newItemIcon, setNewItemIcon] = useState('checkroom');
    const [newItemColorCode, setNewItemColorCode] = useState('bg-violet-500');
    const [editingItemId, setEditingItemId] = useState(null);
    const [editingItemName, setEditingItemName] = useState('');
    const [editingItemColorCode, setEditingItemColorCode] = useState('');

    useEffect(() => {
        if (rawSettings) {
            const cloned = JSON.parse(JSON.stringify(rawSettings));
            const unifiedColors = mergeMasterColors(cloned.musculosaColors, cloned.stockCategories);
            cloned.musculosaColors = unifiedColors;
            cloned.stockCategories = unifiedColors;
            setTempSettings(cloned);
        }
    }, [rawSettings]);

    if (!tempSettings) return null;

    const getSwatchByCode = (code) => COLOR_SWATCH_OPTIONS.find((opt) => opt.code === code) || null;

    const handleAddItem = () => {
        if (!newItemName.trim()) return;
        const key = newItemName.trim().toLowerCase().replace(/\s+/g, '_').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const newList = [...(tempSettings[selectedListKey] || [])];

        if (newList.some((item) => item.id === key)) {
            showCustomAlert?.('Duplicado', 'Ya existe una opción con un nombre similar.');
            return;
        }

        const newItem = { id: key, name: newItemName.trim(), enabled: true };
        if (selectedListKey === 'transactionCategories') {
            newItem.icon = newItemIcon;
        } else if (selectedListKey === 'musculosaColors') {
            const swatch = getSwatchByCode(newItemColorCode);
            newItem.colorCode = newItemColorCode;
            newItem.hex = swatch?.hex || inferColorHex(key, newItemColorCode, newItemName.trim()) || '#ec4899';
        }

        const updatedList = [...newList, newItem];
        const nextSettings = {
            ...tempSettings,
            [selectedListKey]: updatedList
        };
        if (selectedListKey === 'musculosaColors') {
            nextSettings.stockCategories = updatedList;
        }

        setTempSettings(nextSettings);
        setNewItemName('');
    };

    const handleToggleItem = (itemId) => {
        const updatedList = (tempSettings[selectedListKey] || []).map((item) =>
            item.id === itemId ? { ...item, enabled: !item.enabled } : item
        );
        const nextSettings = { ...tempSettings, [selectedListKey]: updatedList };
        if (selectedListKey === 'musculosaColors') {
            nextSettings.stockCategories = updatedList;
        }
        setTempSettings(nextSettings);
    };

    const handleDeleteItem = (itemId) => {
        const remaining = (tempSettings[selectedListKey] || []).filter((item) => item.id !== itemId);
        if (remaining.length === 0) {
            showCustomAlert?.('Error', 'Debe haber al menos una opción en la lista.');
            return;
        }

        showCustomConfirm?.(
            'Confirmar Eliminación',
            '¿Estás seguro de que deseas eliminar esta opción? Los movimientos o stock existentes con esta categoría seguirán registrados, pero no podrás seleccionarla para nuevos registros.',
            () => {
                const nextSettings = { ...tempSettings, [selectedListKey]: remaining };
                if (selectedListKey === 'musculosaColors') {
                    nextSettings.stockCategories = remaining;
                }
                setTempSettings(nextSettings);
            },
            null,
            { variant: 'danger', confirmLabel: 'Eliminar' }
        );
    };

    const handleSaveEdit = () => {
        if (!editingItemName.trim()) return;
        const updatedList = (tempSettings[selectedListKey] || []).map((item) => {
            if (item.id !== editingItemId) return item;
            const updated = { ...item, name: editingItemName.trim() };
            if (selectedListKey === 'musculosaColors') {
                const swatch = getSwatchByCode(editingItemColorCode);
                updated.colorCode = editingItemColorCode || item.colorCode;
                updated.hex = swatch?.hex || inferColorHex(item.id, editingItemColorCode, editingItemName.trim()) || item.hex;
            }
            return updated;
        });

        const nextSettings = { ...tempSettings, [selectedListKey]: updatedList };
        if (selectedListKey === 'musculosaColors') {
            nextSettings.stockCategories = updatedList;
        }
        setTempSettings(nextSettings);
        setEditingItemId(null);
        setEditingItemName('');
        setEditingItemColorCode('');
    };

    const handleSaveControlRoom = async () => {
        setIsSavingSettings(true);
        try {
            const payload = {
                ...tempSettings,
                stockCategories: tempSettings.musculosaColors
            };
            const result = await saveSettings(payload);
            if (result?.queuedOffline) {
                showToast?.('Ajustes guardados localmente · Se sincronizarán al reconectar', 'info');
            } else {
                showToast?.('Ajustes de Sala de Control guardados', 'success');
            }
        } catch (err) {
            console.error(err);
            showToast?.('Hubo un error al guardar los ajustes.', 'error');
        } finally {
            setIsSavingSettings(false);
        }
    };

    return (
        <div className="space-y-3">
            <h3 className="text-sm font-bold text-text-muted uppercase tracking-wider pl-1">Sala de Control</h3>
            <div className="bg-white rounded-3xl border border-pink-100/50 p-6 shadow-soft space-y-5">
                <p className="text-xs text-text-muted leading-relaxed">
                    Personalizá los campos de tus formularios (categorías, opciones de prendas, diseños, colores y campos de Venta Online) sin tocar código.
                </p>

                <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-text-main">1. Mostrar/Ocultar Campos en Venta Online</h4>
                    <div className="grid grid-cols-2 gap-3">
                        {[
                            { key: 'productType', label: 'Tipo Prenda' },
                            { key: 'musculosaDesign', label: 'Diseño Estampado' },
                            { key: 'musculosaColor', label: 'Color Prenda' },
                            { key: 'musculosaSize', label: 'Talle Prenda' }
                        ].map((f) => (
                            <label key={f.key} className="flex items-center gap-2.5 p-3 rounded-xl border border-gray-50 bg-gray-50/30 cursor-pointer hover:bg-pink-50/20 transition-colors">
                                <input
                                    type="checkbox"
                                    checked={Boolean(tempSettings.onlineFields?.[f.key])}
                                    onChange={(e) => {
                                        setTempSettings({
                                            ...tempSettings,
                                            onlineFields: {
                                                ...tempSettings.onlineFields,
                                                [f.key]: e.target.checked
                                            }
                                        });
                                    }}
                                    className="rounded border-pink-200 text-primary focus:ring-primary h-4.5 w-4.5"
                                />
                                <span className="text-xs font-semibold text-text-main">{f.label}</span>
                            </label>
                        ))}
                    </div>
                </div>

                <hr className="border-pink-50" />

                <div className="space-y-3">
                    <h4 className="text-xs font-bold text-text-main">2. Personalizar Opciones de Listas y Selectores</h4>

                    <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block ml-0.5">Selecciona el selector a editar</label>
                        <select
                            value={selectedListKey}
                            onChange={(e) => {
                                setSelectedListKey(e.target.value);
                                setEditingItemId(null);
                                setEditingItemName('');
                                setEditingItemColorCode('');
                                setNewItemName('');
                            }}
                            className="w-full px-4 py-3 rounded-xl border border-pink-100 bg-gray-50/30 text-base sm:text-xs font-bold text-text-main focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                        >
                            <option value="transactionCategories">Categorías de Finanzas (Ingreso/Egreso)</option>
                            <option value="paymentMethods">Métodos de Pago</option>
                            <option value="productTypes">Tipos de Prenda</option>
                            <option value="musculosaDesigns">Diseños de Estampado</option>
                            <option value="musculosaColors">Colores de Prenda (Stock y Ventas)</option>
                            <option value="musculosaSizes">Talles de Prenda</option>
                        </select>
                    </div>

                    <div className="p-4 rounded-2xl border border-pink-50 bg-pink-50/20 space-y-3">
                        <span className="text-xs font-bold text-primary block">
                            {editingItemId ? '✏️ Editar Opción' : '➕ Agregar Nueva Opción'}
                        </span>

                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={editingItemId ? editingItemName : newItemName}
                                onChange={(e) => (editingItemId ? setEditingItemName(e.target.value) : setNewItemName(e.target.value))}
                                placeholder="Ej: Violeta, Crop top, Rayado..."
                                className="flex-1 px-3.5 py-2.5 rounded-xl border border-gray-100 text-base sm:text-xs text-text-main placeholder-gray-300 bg-white focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                            />

                            {editingItemId ? (
                                <div className="flex gap-1.5">
                                    <button
                                        type="button"
                                        onClick={handleSaveEdit}
                                        className="px-3 py-2 rounded-xl bg-green-500 hover:bg-green-600 text-white font-bold text-xs shadow-sm active:scale-95"
                                    >
                                        Ok
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => { setEditingItemId(null); setEditingItemName(''); setEditingItemColorCode(''); }}
                                        className="px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-text-muted font-bold text-xs active:scale-95"
                                    >
                                        Esc
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleAddItem}
                                    className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-dark text-white font-bold text-xs shadow-md active:scale-95 flex items-center justify-center shrink-0"
                                >
                                    Agregar
                                </button>
                            )}
                        </div>

                        {!editingItemId && selectedListKey === 'transactionCategories' && (
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">Seleccionar Ícono</label>
                                <div className="flex flex-wrap gap-1.5">
                                    {ICON_OPTIONS.map((iconOpt) => (
                                        <button
                                            key={iconOpt.id}
                                            type="button"
                                            onClick={() => setNewItemIcon(iconOpt.id)}
                                            className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold transition-all ${newItemIcon === iconOpt.id ? 'bg-primary-soft border-primary text-primary shadow-sm' : 'bg-white border-gray-100 hover:border-pink-100 text-text-muted'}`}
                                        >
                                            {iconOpt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {selectedListKey === 'musculosaColors' && (
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">
                                    Color visual (se usa en Stock, Ventas y Analytics)
                                </label>
                                <div className="flex flex-wrap gap-1.5">
                                    {COLOR_SWATCH_OPTIONS.map((colorOpt) => {
                                        const currentCode = editingItemId ? editingItemColorCode : newItemColorCode;
                                        const isSelected = currentCode === colorOpt.code;
                                        return (
                                            <button
                                                key={colorOpt.code}
                                                type="button"
                                                onClick={() => (editingItemId ? setEditingItemColorCode(colorOpt.code) : setNewItemColorCode(colorOpt.code))}
                                                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[10px] font-bold transition-all ${isSelected ? 'bg-primary-soft border-primary text-primary shadow-sm' : 'bg-white border-gray-100 hover:border-pink-100 text-text-muted'}`}
                                            >
                                                <span className="w-2.5 h-2.5 rounded-full border border-black/10" style={{ backgroundColor: colorOpt.hex }}></span>
                                                <span>{colorOpt.name}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                        {(tempSettings[selectedListKey] || []).map((item) => (
                            <div key={item.id} className="flex justify-between items-center px-3 py-2 rounded-xl bg-gray-50 border border-gray-100 text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                    {selectedListKey === 'transactionCategories' && (
                                        <span className="text-primary bg-pink-50 p-1.5 rounded-lg shrink-0 flex items-center justify-center">
                                            <AppIcon name={item.icon || 'category'} size={16} />
                                        </span>
                                    )}
                                    {selectedListKey === 'musculosaColors' && (
                                        <span
                                            className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm border border-black/10"
                                            style={{ backgroundColor: item.hex || inferColorHex(item.id, item.colorCode, item.name) || '#cbd5e1' }}
                                        ></span>
                                    )}
                                    <span className="font-bold text-text-main truncate">{item.name}</span>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => handleToggleItem(item.id)}
                                        className={`w-9 h-5 rounded-full p-0.5 transition-colors duration-200 outline-none focus:outline-none ${item.enabled ? 'bg-primary flex justify-end' : 'bg-gray-200 flex justify-start'}`}
                                    >
                                        <span className="w-4 h-4 rounded-full bg-white shadow-md"></span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditingItemId(item.id);
                                            setEditingItemName(item.name);
                                            setEditingItemColorCode(item.colorCode || '');
                                        }}
                                        className="text-text-muted hover:text-primary p-1 active:scale-95"
                                    >
                                        <AppIcon name="edit" size={16} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteItem(item.id)}
                                        className="text-text-muted hover:text-red-500 p-1 active:scale-95"
                                    >
                                        <AppIcon name="delete" size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <hr className="border-pink-50" />

                <button
                    onClick={handleSaveControlRoom}
                    disabled={isSavingSettings}
                    className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold text-white shadow-glow transition-all active:scale-[0.98] ${isSavingSettings ? 'bg-primary/70 cursor-not-allowed' : 'bg-primary hover:bg-primary-dark'}`}
                >
                    <AppIcon name="save" size={16} />
                    <span>{isSavingSettings ? 'Guardando Ajustes...' : 'Guardar Ajustes de Sala de Control'}</span>
                </button>
            </div>
        </div>
    );
}
