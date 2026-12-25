import React, { useState, useMemo } from 'react';
import AppIcon from '../AppIcon';
import { db, appId, collection, addDoc, serverTimestamp } from '../../firebase';
import { useSettings } from '../../context/SettingsContext';
import { exportTransactionsCSV, exportStockCSV, canShareCsvFiles } from '../../utils/csvExport';

export default function ProfileSupportCard({
    user,
    customDisplayName,
    transactions,
    stockItems,
    isOnline,
    hasPendingWrites,
    pwaMode,
    showCustomAlert,
    showToast
}) {
    const { allTransactionCategories, allPaymentMethods, allColors, allMusculosaSizes } = useSettings();
    const supportsShare = useMemo(() => canShareCsvFiles(), []);
    const [ticketTitle, setTicketTitle] = useState('');
    const [ticketMessage, setTicketMessage] = useState('');
    const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);

    const handleExportTransactions = async (share = false) => {
        const res = await exportTransactionsCSV(transactions, allTransactionCategories, allPaymentMethods, { share });
        if (res.cancelled) return;
        if (!res.ok) {
            showToast?.('No hay transacciones para exportar.', 'warning');
            return;
        }
        showToast?.(res.shared ? 'Finanzas compartidas en CSV' : 'Historial financiero exportado a CSV', 'success');
    };

    const handleExportStock = async (share = false) => {
        const res = await exportStockCSV(stockItems, allColors, { share, sizes: allMusculosaSizes });
        if (res.cancelled) return;
        if (!res.ok) {
            showToast?.('No hay items en el stock para exportar.', 'warning');
            return;
        }
        showToast?.(res.shared ? 'Stock compartido en CSV' : 'Catálogo de stock exportado a CSV', 'success');
    };

    const handleSubmitTicket = async (e) => {
        e.preventDefault();
        if (!isOnline) {
            showToast?.('Necesitás conexión a internet para enviar un ticket.', 'warning');
            return;
        }
        if (!ticketTitle.trim() || !ticketMessage.trim()) {
            showCustomAlert?.('Campos Incompletos', 'Por favor, completa el título y el mensaje del ticket.');
            return;
        }

        setIsSubmittingTicket(true);
        try {
            const supportTicketsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'supportTickets');
            await addDoc(supportTicketsRef, {
                type: 'soporte',
                title: ticketTitle,
                message: ticketMessage,
                createdAt: serverTimestamp(),
                status: 'abierto'
            });

            const emailDest = 'facundomatiasrios108@gmail.com';
            const emailSubject = `[Soporte Delfina] Nuevo Ticket: ${ticketTitle}`;
            const userName = customDisplayName || user.displayName || user.email?.split('@')[0] || 'Usuario Registrado';
            const userEmail = user.email || 'No proporcionado (Invitado)';
            const clientIdentifier = `${userName} (${userEmail})`;

            const response = await fetch(`https://formsubmit.co/ajax/${emailDest}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json'
                },
                body: JSON.stringify({
                    _subject: emailSubject,
                    name: clientIdentifier,
                    email: userEmail,
                    'Cliente Emisor': clientIdentifier,
                    'Usuario ID (Firebase)': user.uid,
                    'Asunto del Ticket': ticketTitle,
                    'Mensaje o Reclamo': ticketMessage,
                    'Fecha de Creación': new Date().toLocaleString('es-AR'),
                    Origen: 'Backoffice Delfina App'
                })
            });

            if (response.ok) {
                setTicketTitle('');
                setTicketMessage('');
                showCustomAlert?.('Mensaje Enviado', '¡Tu ticket de soporte ha sido enviado directamente a Facundo con éxito! Nos comunicaremos a la brevedad.');
            } else {
                throw new Error('Formsubmit rejection');
            }
        } catch (err) {
            console.error('Error al registrar ticket:', err);
            showCustomAlert?.('Error al Enviar', 'Hubo un inconveniente al enviar tu ticket directamente. Intentaremos registrarlo nuevamente.');
        } finally {
            setIsSubmittingTicket(false);
        }
    };

    return (
        <>
            <div className="space-y-3">
                <h3 className="text-sm font-bold text-text-muted uppercase tracking-wider pl-1">Centro de Backup & Descarga</h3>
                <div className="bg-white rounded-3xl border border-pink-100/50 p-5 shadow-soft space-y-4">
                    <p className="text-xs text-text-muted leading-relaxed">
                        Descarga copias de seguridad locales en formato de hoja de cálculo (CSV) para auditar o almacenar en tu equipo.
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            onClick={() => handleExportTransactions(false)}
                            className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-gray-50/70 border border-gray-100 hover:bg-pink-50/40 hover:border-primary/20 text-text-main transition-all group active:scale-[0.97]"
                        >
                            <AppIcon name="receipt_long" size={26} className="text-green-500 group-hover:scale-110 transition-transform" />
                            <span className="text-[11px] font-bold text-center">Exportar Finanzas</span>
                        </button>

                        <button
                            onClick={() => handleExportStock(false)}
                            className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-gray-50/70 border border-gray-100 hover:bg-pink-50/40 hover:border-primary/20 text-text-main transition-all group active:scale-[0.97]"
                        >
                            <AppIcon name="inventory_2" size={26} className="text-primary group-hover:scale-110 transition-transform" />
                            <span className="text-[11px] font-bold text-center">Exportar Stock</span>
                        </button>
                    </div>
                    {supportsShare && (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                            <button
                                onClick={() => handleExportTransactions(true)}
                                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 text-[11px] font-bold hover:bg-emerald-100 transition-colors active:scale-95"
                            >
                                <AppIcon name="share" size={14} />
                                <span>Compartir Finanzas</span>
                            </button>
                            <button
                                onClick={() => handleExportStock(true)}
                                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-pink-50 text-primary border border-pink-100 text-[11px] font-bold hover:bg-pink-100 transition-colors active:scale-95"
                            >
                                <AppIcon name="share" size={14} />
                                <span>Compartir Stock</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className="space-y-3">
                <h3 className="text-sm font-bold text-text-muted uppercase tracking-wider pl-1">Soporte y Reclamos</h3>
                <form onSubmit={handleSubmitTicket} className="bg-white rounded-3xl border border-pink-100/50 p-6 shadow-soft space-y-4">
                    <p className="text-xs text-text-muted leading-relaxed">
                        ¿Tenés alguna duda, queja o propuesta de mejora? Completá el formulario para enviarle un ticket directamente a Facundo sin intermediarios.
                    </p>

                    {!isOnline && (
                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2 text-amber-800 text-xs font-medium">
                            <AppIcon name="wifi_off" size={16} />
                            <span>Necesitás conexión a internet para enviar un ticket de soporte.</span>
                        </div>
                    )}

                    <div className="space-y-1">
                        <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">Asunto / Título</label>
                        <input
                            type="text"
                            value={ticketTitle}
                            onChange={(e) => setTicketTitle(e.target.value)}
                            disabled={!isOnline}
                            placeholder="Ej: Modificar catálogo de invierno"
                            className="w-full px-4 py-3 rounded-xl border border-gray-100 text-base sm:text-sm text-text-main placeholder-gray-300 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary disabled:opacity-50"
                        />
                    </div>

                    <div className="space-y-1">
                        <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">Detalle del Mensaje</label>
                        <textarea
                            rows="4"
                            value={ticketMessage}
                            onChange={(e) => setTicketMessage(e.target.value)}
                            disabled={!isOnline}
                            placeholder="Escribí detalladamente tu sugerencia o el reclamo técnico aquí..."
                            className="w-full px-4 py-3 rounded-xl border border-gray-100 text-base sm:text-sm text-text-main placeholder-gray-300 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary resize-none disabled:opacity-50"
                        ></textarea>
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmittingTicket || !isOnline}
                        className={`w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-xs font-bold text-white shadow-glow transition-all active:scale-[0.98] ${isSubmittingTicket || !isOnline ? 'bg-primary/50 cursor-not-allowed' : 'bg-primary hover:bg-primary-dark'}`}
                    >
                        <AppIcon name="mail" size={16} />
                        <span>{isSubmittingTicket ? 'Enviando...' : 'Enviar Ticket & Contactar'}</span>
                    </button>
                </form>
            </div>

            <div className="bg-gray-50/70 border border-gray-100 rounded-3xl p-5 space-y-3">
                <div className="flex justify-between items-center text-xs">
                    <span className="text-text-muted font-medium">Versión del Sistema</span>
                    <span className="font-bold text-text-main tabular-nums">v1.3.0</span>
                </div>

                <div className="flex justify-between items-center text-xs">
                    <span className="text-text-muted font-medium">Servidor de Datos</span>
                    <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-amber-500 animate-pulse'}`}></span>
                        <span className="font-bold text-text-main">{isOnline ? 'Firestore Conectado' : 'Sin Conexión'}</span>
                    </div>
                </div>

                <div className="flex justify-between items-center text-xs">
                    <span className="text-text-muted font-medium">Sincronización Offline</span>
                    <span className={`font-bold flex items-center gap-1 ${hasPendingWrites ? 'text-amber-600' : 'text-green-600'}`}>
                        <AppIcon name={hasPendingWrites ? 'sync' : 'save'} size={14} className={hasPendingWrites ? 'animate-spin' : ''} />
                        <span>{hasPendingWrites ? 'Cambios pendientes' : 'Local + Nube Activa'}</span>
                    </span>
                </div>

                <div className="flex justify-between items-center text-xs">
                    <span className="text-text-muted font-medium">Modo de Pantalla</span>
                    <span className="font-bold text-text-main">{pwaMode}</span>
                </div>

                <div className="flex justify-between items-center text-xs">
                    <span className="text-text-muted font-medium">Seguridad de Canal</span>
                    <span className="font-bold text-green-600">SSL Activo (HTTPS)</span>
                </div>
            </div>
        </>
    );
}
