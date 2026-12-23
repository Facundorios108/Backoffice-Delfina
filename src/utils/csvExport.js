import { getLocalDateISO } from './dates';

function escapeCsvCell(value) {
    const str = String(value ?? '').replace(/\r?\n/g, ' ');
    if (/[",]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function downloadCsvBlob(csvText, filename) {
    const blob = new Blob(['\uFEFF' + csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportTransactionsCSV(transactions, categories = [], paymentMethods = []) {
    if (!transactions || transactions.length === 0) return false;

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
    downloadCsvBlob(csv, `Movimientos_Delfina_${getLocalDateISO()}.csv`);
    return true;
}

export function exportStockCSV(stockItems, stockCategories = []) {
    if (!stockItems || stockItems.length === 0) return false;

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
    downloadCsvBlob(csv, `Stock_Delfina_${getLocalDateISO()}.csv`);
    return true;
}
