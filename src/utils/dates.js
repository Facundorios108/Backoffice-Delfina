export function getLocalDateISO() {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().split('T')[0];
}

export function getMonthKey(dateObj) {
    return `${dateObj.getFullYear()}-${dateObj.getMonth()}`;
}

export function parseLocalDate(dateStr, fallbackTimestamp) {
    if (dateStr && typeof dateStr === 'string' && dateStr.includes('-')) {
        const parts = dateStr.split('-').map(Number);
        if (parts.length === 3 && !parts.some(Number.isNaN)) {
            const [y, m, d] = parts;
            return new Date(y, m - 1, d);
        }
    }
    if (fallbackTimestamp?.seconds) {
        return new Date(fallbackTimestamp.seconds * 1000);
    }
    if (typeof fallbackTimestamp === 'number' && fallbackTimestamp > 0) {
        return new Date(fallbackTimestamp);
    }
    return null;
}

export function formatDateTimeAR(timestamp) {
    if (!timestamp) return 'Fecha desconocida';
    const date = timestamp.seconds ? new Date(timestamp.seconds * 1000) : new Date(timestamp);
    if (Number.isNaN(date.getTime())) return 'Fecha desconocida';
    return date.toLocaleDateString('es-AR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}
