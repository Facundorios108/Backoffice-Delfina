const PIN_STORAGE_KEY = 'delfina_backup_pin';
const BIOMETRIC_ENABLED_KEY = 'delfina_biometric_enabled';
const BIOMETRIC_CREDENTIAL_KEY = 'delfina_biometric_credential';
const BIOMETRIC_GRACE_KEY = 'delfina_biometric_grace_ms';
const HASH_PREFIX = 'sha256:';
const PIN_SALT = 'delfina-pin-v1';

export const DEFAULT_BIOMETRIC_GRACE_MS = 3 * 60 * 1000; // 3 minutos

export const BIOMETRIC_GRACE_OPTIONS = [
    { label: 'Inmediato', value: 0 },
    { label: '1 min', value: 60 * 1000 },
    { label: '3 min', value: 3 * 60 * 1000 },
    { label: '5 min', value: 5 * 60 * 1000 }
];

function bytesToHex(bytes) {
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPin(pin) {
    const payload = `${PIN_SALT}:${pin}`;
    if (window.crypto?.subtle) {
        const encoded = new TextEncoder().encode(payload);
        const digest = await window.crypto.subtle.digest('SHA-256', encoded);
        return `${HASH_PREFIX}${bytesToHex(new Uint8Array(digest))}`;
    }
    // Fallback solo para contextos HTTP no seguros en desarrollo local
    return `${HASH_PREFIX}fallback-${btoa(payload)}`;
}

export async function savePin(pin) {
    const hashed = await hashPin(pin);
    localStorage.setItem(PIN_STORAGE_KEY, hashed);
}

export async function verifyPin(pin) {
    const stored = localStorage.getItem(PIN_STORAGE_KEY);
    if (!stored) return false;

    if (stored.startsWith(HASH_PREFIX)) {
        const candidateHash = await hashPin(pin);
        return candidateHash === stored;
    }

    // Migración transparente desde PIN legacy en texto plano
    if (pin === stored) {
        await savePin(pin);
        return true;
    }
    return false;
}

export function hasStoredPin() {
    return Boolean(localStorage.getItem(PIN_STORAGE_KEY));
}

export function removeStoredPin() {
    localStorage.removeItem(PIN_STORAGE_KEY);
}

export function isBiometricEnabled() {
    return localStorage.getItem(BIOMETRIC_ENABLED_KEY) === 'true';
}

export function setBiometricEnabled(enabled) {
    localStorage.setItem(BIOMETRIC_ENABLED_KEY, String(enabled));
    if (!enabled) {
        localStorage.removeItem(BIOMETRIC_CREDENTIAL_KEY);
    }
}

export function getBiometricGraceMs() {
    const raw = localStorage.getItem(BIOMETRIC_GRACE_KEY);
    if (raw === null) return DEFAULT_BIOMETRIC_GRACE_MS;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_BIOMETRIC_GRACE_MS;
}

export function setBiometricGraceMs(ms) {
    localStorage.setItem(BIOMETRIC_GRACE_KEY, String(ms));
}

export async function deriveUserHandleBytes(userId = 'anonymous') {
    const encoded = new TextEncoder().encode(String(userId));
    if (window.crypto?.subtle) {
        const digest = await window.crypto.subtle.digest('SHA-256', encoded);
        return new Uint8Array(digest).slice(0, 16);
    }
    const bytes = new Uint8Array(16);
    for (let i = 0; i < encoded.length; i++) {
        bytes[i % 16] = (bytes[i % 16] ^ encoded[i]) & 0xff;
    }
    return bytes;
}
