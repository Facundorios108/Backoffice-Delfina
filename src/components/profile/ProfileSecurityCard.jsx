import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import AppIcon from '../AppIcon';
import {
    BIOMETRIC_GRACE_OPTIONS,
    getBiometricGraceMs,
    hasStoredPin,
    isBiometricEnabled,
    removeStoredPin,
    savePin,
    setBiometricEnabled,
    setBiometricGraceMs
} from '../../utils/pinSecurity';

export default function ProfileSecurityCard({ showCustomConfirm, showToast }) {
    const [biometricOn, setBiometricOn] = useState(() => isBiometricEnabled());
    const [hasBackupPin, setHasBackupPin] = useState(() => hasStoredPin());
    const [graceMs, setGraceMs] = useState(() => getBiometricGraceMs());

    const [showPinModal, setShowPinModal] = useState(false);
    const [pinModalMode, setPinModalMode] = useState('create');
    const [pinInput, setPinInput] = useState('');
    const [pinError, setPinError] = useState('');

    const handleOpenPinModal = (mode) => {
        setPinModalMode(mode);
        setPinInput('');
        setPinError('');
        setShowPinModal(true);
    };

    const handleClosePinModal = () => {
        setShowPinModal(false);
        setPinInput('');
        setPinError('');
    };

    const handlePinInputChange = (e) => {
        const value = e.target.value.replace(/\D/g, '');
        if (value.length <= 6) {
            setPinInput(value);
            setPinError('');
        }
    };

    const handleSavePin = async () => {
        if (pinInput.length < 4 || pinInput.length > 6) {
            setPinError('El PIN debe tener entre 4 y 6 dígitos');
            return;
        }
        try {
            await savePin(pinInput);
            setHasBackupPin(true);
            showToast?.(pinModalMode === 'create' ? 'PIN configurado (cifrado)' : 'PIN actualizado (cifrado)', 'success');
            handleClosePinModal();
        } catch (err) {
            console.error('Error guardando PIN:', err);
            setPinError('No se pudo guardar el PIN.');
        }
    };

    const handleGraceChange = (ms) => {
        setGraceMs(ms);
        setBiometricGraceMs(ms);
        showToast?.('Tiempo de bloqueo actualizado', 'info');
    };

    return (
        <>
            <div className="space-y-3">
                <h3 className="text-sm font-bold text-text-muted uppercase tracking-wider pl-1">Seguridad</h3>
                <div className="bg-white rounded-3xl border border-pink-100/50 p-5 shadow-soft space-y-4">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 flex-1">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-pink-600 flex items-center justify-center shrink-0">
                                <AppIcon name="fingerprint" size={26} className="text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <h4 className="text-sm font-bold text-text-main">Face ID / Touch ID</h4>
                                <p className="text-xs text-text-muted mt-0.5">
                                    Desbloquear al abrir la app
                                </p>
                            </div>
                        </div>

                        <label className="relative inline-block w-14 h-7 shrink-0 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={biometricOn}
                                onChange={(e) => {
                                    const enabled = e.target.checked;
                                    setBiometricEnabled(enabled);
                                    setBiometricOn(enabled);
                                    showToast?.(
                                        enabled ? 'Biometría activada para el próximo ingreso' : 'Biometría desactivada',
                                        enabled ? 'success' : 'info'
                                    );
                                }}
                                className="peer sr-only"
                            />
                            <div className="w-14 h-7 bg-gray-200 rounded-full peer peer-checked:bg-primary peer-focus:ring-2 peer-focus:ring-primary/20 transition-all duration-300"></div>
                            <div className="absolute left-1 top-1 w-5 h-5 bg-white rounded-full shadow-md transition-all duration-300 peer-checked:translate-x-7"></div>
                        </label>
                    </div>

                    {biometricOn && (
                        <div className="pt-1 space-y-2">
                            <p className="text-[11px] font-semibold text-text-muted">Período de gracia al cambiar de app</p>
                            <div className="grid grid-cols-4 gap-1.5">
                                {BIOMETRIC_GRACE_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => handleGraceChange(opt.value)}
                                        className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-colors ${graceMs === opt.value ? 'bg-primary text-white border-primary shadow-sm' : 'bg-gray-50 text-text-muted border-gray-100 hover:bg-pink-50'}`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {window.PublicKeyCredential === undefined && (
                        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-xl flex items-start gap-2">
                            <AppIcon name="warning" size={18} className="text-yellow-600 mt-0.5" />
                            <p className="text-xs text-yellow-800 leading-relaxed">
                                Tu navegador no soporta autenticación biométrica. Usa Safari (iOS) o Chrome (Android).
                            </p>
                        </div>
                    )}

                    <hr className="border-pink-50" />

                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 flex-1">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shrink-0">
                                <AppIcon name="pin" size={26} className="text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <h4 className="text-sm font-bold text-text-main">PIN de Respaldo</h4>
                                <p className="text-xs text-text-muted mt-0.5">
                                    {hasBackupPin ? 'PIN configurado (SHA-256)' : 'Método alternativo (4-6 dígitos)'}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            {hasBackupPin ? (
                                <>
                                    <button
                                        onClick={() => {
                                            showCustomConfirm(
                                                'Cambiar PIN',
                                                '¿Deseas cambiar tu PIN de respaldo?',
                                                () => handleOpenPinModal('change')
                                            );
                                        }}
                                        className="px-3 py-1.5 bg-purple-50 text-purple-600 text-xs font-semibold rounded-lg hover:bg-purple-100 transition-colors active:scale-95"
                                    >
                                        Cambiar
                                    </button>
                                    <button
                                        onClick={() => {
                                            showCustomConfirm(
                                                'Eliminar PIN',
                                                '¿Estás seguro? Solo podrás usar biometría para desbloquear.',
                                                () => {
                                                    removeStoredPin();
                                                    setHasBackupPin(false);
                                                    showToast?.('PIN eliminado', 'info');
                                                },
                                                null,
                                                { variant: 'danger', confirmLabel: 'Eliminar' }
                                            );
                                        }}
                                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors active:scale-95"
                                        title="Eliminar PIN"
                                    >
                                        <AppIcon name="delete" size={18} />
                                    </button>
                                </>
                            ) : (
                                <button
                                    onClick={() => handleOpenPinModal('create')}
                                    className="px-4 py-2 bg-purple-50 text-purple-600 text-xs font-semibold rounded-xl hover:bg-purple-100 transition-colors active:scale-95"
                                >
                                    Configurar
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {showPinModal && createPortal(
                <div className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white rounded-3xl shadow-2xl p-6 max-w-sm w-full border border-pink-100/50 animate-slide-up">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center">
                                <AppIcon name="pin" size={24} className="text-purple-600" />
                            </div>
                            <h4 className="text-base font-bold text-text-main">
                                {pinModalMode === 'create' ? 'Configurar PIN' : 'Cambiar PIN'}
                            </h4>
                        </div>

                        <p className="text-sm text-text-muted leading-relaxed mb-6">
                            {pinModalMode === 'create'
                                ? 'Crea un PIN de 4-6 dígitos para desbloquear la app cuando la biometría no esté disponible.'
                                : 'Ingresa tu nuevo PIN de 4-6 dígitos.'}
                        </p>

                        <div className="space-y-4 mb-6">
                            <input
                                type="password"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                maxLength={6}
                                value={pinInput}
                                onChange={handlePinInputChange}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && pinInput.length >= 4) {
                                        handleSavePin();
                                    }
                                }}
                                placeholder="Ingresa tu PIN"
                                className="w-full px-6 py-4 text-center text-2xl font-bold tracking-[0.5em] rounded-2xl border-2 border-pink-200 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                                autoFocus
                            />

                            <div className="flex justify-center gap-2">
                                {[...Array(6)].map((_, i) => (
                                    <div
                                        key={i}
                                        className={`w-3 h-3 rounded-full transition-all ${i < pinInput.length ? 'bg-purple-600 scale-110' : 'bg-gray-200'}`}
                                    />
                                ))}
                            </div>

                            {pinError && (
                                <p className="text-xs text-red-500 text-center font-medium animate-shake">
                                    {pinError}
                                </p>
                            )}
                        </div>

                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={handleClosePinModal}
                                className="px-5 py-2.5 text-xs font-bold text-text-muted hover:bg-gray-100 rounded-xl border border-gray-100 transition-colors focus:outline-none"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleSavePin}
                                disabled={pinInput.length < 4}
                                className="px-5 py-2.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-md transition-colors focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {pinModalMode === 'create' ? 'Guardar PIN' : 'Actualizar PIN'}
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
}
