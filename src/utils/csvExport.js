import { getLocalDateISO } from './dates';

function escapeCsvCell(value) {
    const str = String(value ?? '').replace(/\r?\n/g, ' ');
    if (/[",]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

export function canShareCsvFiles() {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
        return false;
    }
    try {
        const probe = new File(['ok'], 'test.csv', { type: 'text/csv;charset=utf-8' });
        return navigator.canShare({ files: [probe] });
    } catch {
        return false;
    }
}

function downloadCsvBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function deliverCsv(csvText, filename, title, share) {
    const blob = new Blob(['\uFEFF' + csvText], { type: 'text/csv;charset=utf-8;' });

    if (share && canShareCsvFiles()) {
        try {
            const file = new File([blob], filename, { type: 'text/csv;charset=utf-8' });
            await navigator.share({ title, files: [file] });
            return { ok: true, shared: true };
        } catch (err) {
            if (err?.name === 'AbortError') {
                return { ok: false, cancelled: true };
            }
            console.warn('Web Share falló, descargando CSV como fallback:', err);
        }
    }

    downloadCsvBlob(blob, filename);
    return { ok: true, shared: false };
}

export async function exportTransactionsCSV(transactions, categories = [], paymentMethods = [], { share = false } = {}) {
    if (!transactions || transactions.length === 0) return { ok: false, empty: true };

    const rows = [
        ['Fecha', 'Tipo', 'Categoría', 'Metodo de Pago', 'Descripcion', 'Monto']
    ];

    transactions.forEach((tx) => {
        const fecha = tx.fullDate || '';
        const tipo = tx.type === 'income' ? 'Ingreso' : 'Egreso';
        const categoria = categories.find((c) => c.id === tx.category)?.name || tx.category || '';
        const pago = paymentMethods.find((m) => m.id === tx.paymentMethod)?.name || tx.paymentMethod || 'Efectivo';
        const desc = tx.description || '';
        const monto = tx.amount ?? 0;

        rows.push([fecha, tipo, categoria, pago, desc, monto]);
    });

    const csv = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n') + '\r\n';
    const filename = `Movimientos_Delfina_${getLocalDateISO()}.csv`;
    return deliverCsv(csv, filename, 'Movimientos Delfina Concept', share);
}

export async function exportStockCSV(stockItems, stockCategories = [], { share = false } = {}) {
    if (!stockItems || stockItems.length === 0) return { ok: false, empty: true };

    const rows = [
        ['Articulo', 'Categoría', 'Precio', 'Talle S', 'Talle M', 'Talle L', 'Talle XL', 'Total Unidades']
    ];

    stockItems.forEach((item) => {
        const nombre = item.name || '';
        const cat = stockCategories.find((c) => c.id === item.category)?.name || item.category || '';
        const precio = item.price ?? 0;
        const s = item.stock?.s || 0;
        const m = item.stock?.m || 0;
        const l = item.stock?.l || 0;
        const xl = item.stock?.xl || 0;
        const total = s + m + l + xl;

        rows.push([nombre, cat, precio, s, m, l, xl, total]);
    });

    const csv = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n') + '\r\n';
    const filename = `Stock_Delfina_${getLocalDateISO()}.csv`;
    return deliverCsv(csv, filename, 'Stock Delfina Concept', share);
}
