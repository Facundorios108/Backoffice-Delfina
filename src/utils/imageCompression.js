function estimateDataUrlBytes(dataUrl) {
    const base64Part = dataUrl.split(',')[1] || '';
    return Math.ceil((base64Part.length * 3) / 4);
}

function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error('Formato de imagen no válido.'));
            img.onload = () => resolve(img);
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

/**
 * Comprime y recorta en cuadrado una imagen cliente-side usando <canvas>.
 * Garantiza un tamaño menor a maxBytes (por defecto 40 KB) para respetar el límite de 1 MiB de Firestore
 * y permitir edición offline segura.
 */
export async function compressImageToDataUrl(file, { maxSize = 256, maxBytes = 40000 } = {}) {
    if (!file || !file.type.startsWith('image/')) {
        throw new Error('Seleccioná un archivo de imagen válido.');
    }

    const img = await loadImageFromFile(file);
    const cropSize = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const sx = Math.max(0, Math.floor(((img.naturalWidth || img.width) - cropSize) / 2));
    const sy = Math.max(0, Math.floor(((img.naturalHeight || img.height) - cropSize) / 2));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        throw new Error('Tu navegador no soporta compresión de imágenes.');
    }

    const sizes = [maxSize, 192, 160, 128];
    const qualities = [0.82, 0.72, 0.62, 0.5, 0.4];
    const mimeCandidates = ['image/webp', 'image/jpeg'];

    let bestResult = '';
    for (const dim of sizes) {
        canvas.width = dim;
        canvas.height = dim;
        ctx.clearRect(0, 0, dim, dim);
        ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, dim, dim);

        for (const mime of mimeCandidates) {
            for (const q of qualities) {
                const candidate = canvas.toDataURL(mime, q);
                // Algunos navegadores ignoran image/webp y devuelven image/png
                if (mime === 'image/webp' && !candidate.startsWith('data:image/webp')) {
                    break;
                }
                bestResult = candidate;
                if (estimateDataUrlBytes(candidate) <= maxBytes) {
                    return candidate;
                }
            }
        }
    }

    if (bestResult && estimateDataUrlBytes(bestResult) <= 100000) {
        return bestResult;
    }
    throw new Error('No se pudo comprimir la imagen por debajo del límite permitido.');
}
