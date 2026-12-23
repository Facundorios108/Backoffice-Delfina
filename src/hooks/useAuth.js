import { useState, useEffect, useCallback } from 'react';
import {
    auth,
    db,
    appId,
    doc,
    setDoc,
    onSnapshot,
    signInAnonymously,
    onAuthStateChanged,
    GoogleAuthProvider,
    linkWithPopup,
    signInWithPopup,
    signOut,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword
} from '../firebase';

export default function useAuth({ showCustomAlert, showCustomConfirm, showToast }) {
    const [user, setUser] = useState(null);
    const [isAuthLoading, setIsAuthLoading] = useState(true);
    const [customPhotoURL, setCustomPhotoURL] = useState('');
    const [customDisplayName, setCustomDisplayName] = useState('');

    useEffect(() => {
        const unsubAuth = onAuthStateChanged(auth, (u) => {
            setUser(u);
            setIsAuthLoading(false);
        });
        return () => unsubAuth();
    }, []);

    useEffect(() => {
        if (!user) {
            setCustomPhotoURL('');
            setCustomDisplayName('');
            return;
        }

        const cachedPhoto = localStorage.getItem(`delfinaCustomPhoto_${user.uid}`);
        if (cachedPhoto) setCustomPhotoURL(cachedPhoto);

        const cachedName = localStorage.getItem(`delfinaCustomName_${user.uid}`);
        if (cachedName) setCustomDisplayName(cachedName);

        const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'profile');
        const unsubProfile = onSnapshot(
            profileRef,
            (snap) => {
                if (!snap.exists()) return;
                const data = snap.data();
                if (data.customPhotoURL) {
                    setCustomPhotoURL(data.customPhotoURL);
                    try {
                        localStorage.setItem(`delfinaCustomPhoto_${user.uid}`, data.customPhotoURL);
                    } catch (err) {
                        console.warn('No se pudo cachear avatar en localStorage:', err);
                    }
                }
                if (data.customDisplayName) {
                    setCustomDisplayName(data.customDisplayName);
                    try {
                        localStorage.setItem(`delfinaCustomName_${user.uid}`, data.customDisplayName);
                    } catch (err) {
                        console.warn('No se pudo cachear nombre en localStorage:', err);
                    }
                }
            },
            (e) => {
                console.error('Error loading profile:', e);
            }
        );

        return () => unsubProfile();
    }, [user]);

    const saveProfilePatch = useCallback(async (patch) => {
        if (!user) return { queuedOffline: false };
        const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'profile');
        const writePromise = setDoc(profileRef, patch, { merge: true }).catch((err) => {
            console.error('Error saving profile:', err);
            showToast?.('No se pudo sincronizar tu perfil con el servidor', 'error');
        });

        if (!navigator.onLine) {
            return { queuedOffline: true };
        }

        const timeoutPromise = new Promise((resolve) => {
            setTimeout(() => resolve({ queuedOffline: true }), 2500);
        });

        return Promise.race([
            writePromise.then(() => ({ queuedOffline: false })),
            timeoutPromise
        ]);
    }, [user, showToast]);

    const updateCustomPhoto = useCallback(async (dataUrl) => {
        if (!user) return { queuedOffline: false };
        setCustomPhotoURL(dataUrl);
        try {
            localStorage.setItem(`delfinaCustomPhoto_${user.uid}`, dataUrl);
        } catch (err) {
            console.warn('No se pudo guardar avatar en localStorage:', err);
        }
        return saveProfilePatch({ customPhotoURL: dataUrl });
    }, [user, saveProfilePatch]);

    const updateCustomDisplayName = useCallback(async (name) => {
        if (!user) return { queuedOffline: false };
        setCustomDisplayName(name);
        try {
            localStorage.setItem(`delfinaCustomName_${user.uid}`, name);
        } catch (err) {
            console.warn('No se pudo guardar nombre en localStorage:', err);
        }
        return saveProfilePatch({ customDisplayName: name });
    }, [user, saveProfilePatch]);

    const handleLoginGoogle = useCallback(async () => {
        const provider = new GoogleAuthProvider();
        try {
            const result = await signInWithPopup(auth, provider);
            setUser(result.user);
            return true;
        } catch (error) {
            console.error('Error al iniciar sesión con Google:', error);
            showCustomAlert?.('Error de Inicio', error.message);
            return false;
        }
    }, [showCustomAlert]);

    const handleLinkGoogle = useCallback(async () => {
        if (!user) return false;
        const provider = new GoogleAuthProvider();
        try {
            const result = await linkWithPopup(auth.currentUser, provider);
            setUser(result.user);
            showCustomAlert?.('¡Cuenta Vinculada!', 'Tu cuenta se ha enlazado con éxito a Google. Ahora puedes acceder desde cualquier dispositivo.');
            return true;
        } catch (error) {
            console.error('Error al vincular cuenta:', error);
            if (error.code === 'auth/credential-already-in-use') {
                showCustomConfirm?.(
                    'Cuenta en Uso',
                    'Esta cuenta de Google ya está vinculada a otro perfil con datos guardados.\n\n¿Deseas cerrar sesión en este perfil temporal para entrar al perfil guardado de Google? (Se perderán los cambios locales no guardados en este navegador)',
                    async () => { await handleLoginGoogle(); }
                );
            } else {
                showCustomAlert?.('Error al Vincular', error.message);
            }
            return false;
        }
    }, [user, showCustomAlert, showCustomConfirm, handleLoginGoogle]);

    const handleLoginEmail = useCallback(async (email, password) => {
        const result = await signInWithEmailAndPassword(auth, email, password);
        setUser(result.user);
    }, []);

    const handleRegisterEmail = useCallback(async (email, password) => {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        setUser(result.user);
    }, []);

    const handleLoginGuest = useCallback(async () => {
        try {
            setIsAuthLoading(true);
            const result = await signInAnonymously(auth);
            setUser(result.user);
        } catch (error) {
            console.error('Error al entrar como invitado:', error);
            showCustomAlert?.('Error de Acceso', error.message);
            setIsAuthLoading(false);
        }
    }, [showCustomAlert]);

    const handleLogout = useCallback(async () => {
        try {
            setIsAuthLoading(true);
            await signOut(auth);
        } catch (error) {
            console.error('Error al cerrar sesión:', error);
            showCustomAlert?.('Error de Sesión', error.message);
            setIsAuthLoading(false);
        }
    }, [showCustomAlert]);

    return {
        user,
        isAuthLoading,
        customPhotoURL,
        customDisplayName,
        updateCustomPhoto,
        updateCustomDisplayName,
        handleLinkGoogle,
        handleLoginGoogle,
        handleLoginEmail,
        handleRegisterEmail,
        handleLoginGuest,
        handleLogout
    };
}
