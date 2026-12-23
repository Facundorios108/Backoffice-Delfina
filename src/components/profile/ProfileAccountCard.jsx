import React, { useState, useRef } from 'react';
import AppIcon from '../AppIcon';
import { compressImageToDataUrl } from '../../utils/imageCompression';

export default function ProfileAccountCard({
    user,
    customPhotoURL,
    customDisplayName,
    onUpdateCustomPhoto,
    onUpdateCustomDisplayName,
    onOpenAuthModal,
    onLogout,
    showCustomAlert,
    showCustomConfirm,
    showToast
}) {
    const fileInputRef = useRef(null);
    const [isEditingName, setIsEditingName] = useState(false);
    const [tempName, setTempName] = useState('');
    const [isCompressing, setIsCompressing] = useState(false);

    const handleAvatarClick = () => {
        if (!isCompressing) fileInputRef.current?.click();
    };

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file || !user) return;

        setIsCompressing(true);
        try {
            const compressedDataUrl = await compressImageToDataUrl(file, {
                maxSize: 256,
                maxBytes: 40000
            });
            const result = await onUpdateCustomPhoto(compressedDataUrl);
            if (result?.queuedOffline) {
                showToast?.('Foto guardada localmente · Se sincronizará al reconectar', 'info');
            } else {
                showToast?.('Foto de perfil actualizada', 'success');
            }
        } catch (err) {
            console.error('Error processing profile photo:', err);
            showCustomAlert?.('Error con la imagen', err.message || 'No se pudo guardar la imagen.');
        } finally {
            setIsCompressing(false);
        }
    };

    const handleSaveName = async () => {
        const cleanName = tempName.trim();
        if (!cleanName) {
            showToast?.('Ingresá un nombre válido', 'warning');
            return;
        }
        try {
            const result = await onUpdateCustomDisplayName(cleanName);
            setIsEditingName(false);
            if (result?.queuedOffline) {
                showToast?.('Nombre guardado localmente · Se sincronizará al reconectar', 'info');
            } else {
                showToast?.('Nombre actualizado', 'success');
            }
        } catch (err) {
            console.error('Error saving profile name:', err);
            showToast?.('No se pudo guardar el nombre', 'error');
        }
    };

    return (
        <div className="bg-white rounded-3xl border border-pink-100/50 p-6 shadow-soft space-y-4">
            <div className="flex items-center gap-4">
                <div className="relative group cursor-pointer shrink-0" onClick={handleAvatarClick} title="Cambiar foto de perfil">
                    {customPhotoURL ? (
                        <img src={customPhotoURL} alt="Avatar" className="w-16 h-16 rounded-3xl border-2 border-primary/20 shadow-md object-cover group-hover:opacity-75 transition-opacity" />
                    ) : user && !user.isAnonymous && user.photoURL ? (
                        <img src={user.photoURL} alt="Avatar" className="w-16 h-16 rounded-3xl border-2 border-primary/20 shadow-md object-cover group-hover:opacity-75 transition-opacity" />
                    ) : (
                        <div className="w-16 h-16 rounded-3xl bg-pink-50 flex items-center justify-center text-primary border border-pink-100 shadow-inner group-hover:opacity-75 transition-opacity">
                            <AppIcon name="account_circle" size={36} />
                        </div>
                    )}
                    <div className={`absolute inset-0 flex items-center justify-center bg-black/45 text-white rounded-3xl transition-opacity ${isCompressing ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                        <AppIcon name={isCompressing ? 'progress_activity' : 'photo_camera'} size={20} className={isCompressing ? 'animate-spin' : ''} />
                    </div>
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept="image/*"
                        className="hidden"
                    />
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-text-main flex items-center gap-1.5 group select-none">
                        {isEditingName ? (
                            <div className="flex items-center gap-1.5 w-full">
                                <input
                                    type="text"
                                    value={tempName}
                                    onChange={(e) => setTempName(e.target.value)}
                                    className="px-2.5 py-1 text-base sm:text-sm border border-pink-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary w-full"
                                    placeholder="Tu nombre..."
                                    autoFocus
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleSaveName();
                                        if (e.key === 'Escape') setIsEditingName(false);
                                    }}
                                />
                                <button onClick={handleSaveName} className="p-1 text-green-500 hover:text-green-600 transition-colors shrink-0 active:scale-90" title="Guardar">
                                    <AppIcon name="check" size={18} />
                                </button>
                                <button onClick={() => setIsEditingName(false)} className="p-1 text-red-500 hover:text-red-600 transition-colors shrink-0 active:scale-90" title="Cancelar">
                                    <AppIcon name="close" size={18} />
                                </button>
                            </div>
                        ) : (
                            <>
                                <span className="truncate">{customDisplayName || (user && !user.isAnonymous ? (user.displayName || user.email?.split('@')[0] || 'Usuario Registrado') : 'Perfil Temporal (Invitado)')}</span>
                                {user && (
                                    <button
                                        onClick={() => {
                                            setTempName(customDisplayName || (user && !user.isAnonymous ? (user.displayName || user.email?.split('@')[0] || '') : ''));
                                            setIsEditingName(true);
                                        }}
                                        className="opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity p-0.5 hover:bg-pink-50 rounded text-text-muted hover:text-primary shrink-0 active:scale-90"
                                        title="Editar nombre"
                                    >
                                        <AppIcon name="edit" size={16} />
                                    </button>
                                )}
                            </>
                        )}
                    </h3>
                    <p className="text-xs text-text-muted truncate mt-0.5">
                        {user && !user.isAnonymous ? user.email : 'Tus datos están guardados solo de manera local'}
                    </p>

                    <div className="flex items-center mt-2.5">
                        {user && user.isAnonymous ? (
                            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-pink-50 border border-pink-100 text-primary text-[10px] font-bold">
                                <AppIcon name="cloud_upload" size={12} />
                                <span>Datos No Asegurados</span>
                            </div>
                        ) : (
                            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-green-50 border border-green-100 text-green-600 text-[10px] font-bold">
                                <AppIcon name="cloud_done" size={12} />
                                <span>Cuenta Sincronizada con Google</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <hr className="border-pink-50" />

            <div className="flex gap-3">
                {user && user.isAnonymous ? (
                    <>
                        <button
                            onClick={onOpenAuthModal}
                            className="flex-1 flex items-center justify-center gap-2 text-xs font-bold text-white bg-primary hover:bg-primary-dark py-3.5 px-4 rounded-xl shadow-md transition-all active:scale-[0.98]"
                        >
                            <AppIcon name="cloud_upload" size={16} />
                            <span>Asegurar mis Datos</span>
                        </button>
                        <button
                            onClick={() => showCustomConfirm('Cerrar Sesión', '¿Estás seguro de que deseas salir? Los datos no asegurados se perderán si no los has vinculado.', onLogout)}
                            className="flex items-center justify-center h-12 w-12 rounded-xl bg-gray-50 border border-gray-100 hover:bg-red-50 hover:text-red-500 hover:border-red-100 text-text-muted transition-colors active:scale-95 shadow-sm"
                            title="Cerrar Sesión"
                        >
                            <AppIcon name="logout" size={20} />
                        </button>
                    </>
                ) : (
                    <button
                        onClick={() => showCustomConfirm('Cerrar Sesión', '¿Estás seguro de que deseas salir de tu cuenta?', onLogout)}
                        className="w-full flex items-center justify-center gap-2 text-xs font-bold text-text-main bg-gray-50 hover:bg-red-50 hover:text-red-500 hover:border-red-100 border border-gray-100 py-3.5 px-4 rounded-xl transition-all active:scale-[0.98] shadow-sm"
                    >
                        <AppIcon name="logout" size={18} />
                        <span>Cerrar Sesión</span>
                    </button>
                )}
            </div>
        </div>
    );
}
