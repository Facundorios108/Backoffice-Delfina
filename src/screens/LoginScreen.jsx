import React, { useState } from 'react';
import AppIcon from '../components/AppIcon';

function LoginScreen({ onLoginGoogle, onLoginGuest, onLoginEmail, onRegisterEmail, isOnline = true }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isRegister, setIsRegister] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!email || !password) { setError('Completa todos los campos'); return; }
        setError('');
        setLoading(true);
        try {
            if (isRegister) {
                await onRegisterEmail(email, password);
            } else {
                await onLoginEmail(email, password);
            }
        } catch (err) {
            let friendlyMsg = err.message;
            if (err.code === 'auth/invalid-credential') friendlyMsg = 'Correo o contraseña incorrectos.';
            else if (err.code === 'auth/email-already-in-use') friendlyMsg = 'Este correo ya está registrado.';
            else if (err.code === 'auth/weak-password') friendlyMsg = 'La contraseña debe tener al menos 6 caracteres.';
            else if (err.code === 'auth/invalid-email') friendlyMsg = 'El formato del correo no es válido.';
            setError(friendlyMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-background-light flex flex-col justify-center items-center px-6 pt-safe-6 pb-safe-4 overflow-y-auto">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-soft border border-pink-50 p-8 pb-10 space-y-6 animate-fade-in relative my-8">
                {/* Decoración superior */}
                <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-primary via-pink-400 to-primary"></div>

                {/* Logo */}
                <div className="flex flex-col items-center gap-2 mt-2">
                    <div className="w-32 h-32 rounded-full overflow-hidden bg-white shadow-lg border-4 border-pink-50">
                        <img 
                            src="/logo-delfina-dashboard.webp" 
                            alt="Delfina Logo" 
                            className="w-full h-full object-cover"
                        />
                    </div>
                    <h2 className="text-2xl font-bold text-text-main tracking-tight mt-2">Delfina Concept</h2>
                    <p className="text-xs text-text-muted font-medium uppercase tracking-wider">Gestión Financiera & Stock</p>
                </div>

                {/* Formulario */}
                <form onSubmit={handleSubmit} className="space-y-4">
                    {!isOnline && (
                        <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs font-semibold flex items-center gap-2">
                            <AppIcon name="wifi_off" size={16} />
                            <span>Necesitás conexión a internet para iniciar sesión.</span>
                        </div>
                    )}
                    {error && (
                        <div className="p-3 bg-red-50 border border-red-100 text-red-500 rounded-xl text-xs font-semibold flex items-center gap-2">
                            <AppIcon name="error" size={16} />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-text-main ml-1 uppercase tracking-wide">Correo Electrónico</label>
                        <div className="relative">
                            <AppIcon name="mail" size={20} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input 
                                type="email" 
                                value={email} 
                                onChange={(e) => setEmail(e.target.value)} 
                                className="block w-full pl-11 pr-4 py-3 border border-pink-100 rounded-xl bg-gray-50 text-base sm:text-sm focus:ring-primary focus:border-primary text-text-main focus:outline-none" 
                                placeholder="correo@ejemplo.com" 
                                required 
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-text-main ml-1 uppercase tracking-wide">Contraseña</label>
                        <div className="relative">
                            <AppIcon name="lock" size={20} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input 
                                type="password" 
                                value={password} 
                                onChange={(e) => setPassword(e.target.value)} 
                                className="block w-full pl-11 pr-4 py-3 border border-pink-100 rounded-xl bg-gray-50 text-base sm:text-sm focus:ring-primary focus:border-primary text-text-main focus:outline-none" 
                                placeholder="••••••••" 
                                required 
                            />
                        </div>
                    </div>

                    <button 
                        type="submit" 
                        disabled={loading || !isOnline}
                        className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3.5 px-6 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-sm active:scale-[0.98] mt-2 disabled:opacity-55 disabled:cursor-not-allowed"
                    >
                        <span>{loading ? 'Procesando...' : isRegister ? 'Registrarse' : 'Ingresar'}</span>
                        <AppIcon name="arrow_forward" size={18} />
                    </button>
                </form>

                <div className="flex justify-center">
                    <button 
                        type="button"
                        onClick={() => { setIsRegister(!isRegister); setError(''); }}
                        className="text-xs text-primary font-bold hover:underline"
                    >
                        {isRegister ? '¿Ya tienes una cuenta? Iniciar Sesión' : '¿No tienes cuenta? Regístrate aquí'}
                    </button>
                </div>

                {/* Divisor */}
                <div className="relative flex items-center py-2">
                    <div className="flex-grow border-t border-gray-100"></div>
                    <span className="flex-shrink mx-4 text-[10px] text-gray-400 font-bold uppercase tracking-wider">o ingresa con</span>
                    <div className="flex-grow border-t border-gray-100"></div>
                </div>

                {/* Google Button */}
                <button 
                    type="button"
                    onClick={onLoginGoogle}
                    disabled={!isOnline}
                    className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-text-main font-bold py-3.5 px-6 rounded-xl transition-all flex items-center justify-center gap-3 text-sm active:scale-[0.98] shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                    </svg>
                    <span>Iniciar Sesión con Google</span>
                </button>

                {/* Divisor */}
                <div className="relative flex items-center py-2">
                    <div className="flex-grow border-t border-gray-100"></div>
                    <span className="flex-shrink mx-4 text-[10px] text-gray-400 font-bold uppercase tracking-wider">modo de prueba</span>
                    <div className="flex-grow border-t border-gray-100"></div>
                </div>

                {/* Guest Mode Button */}
                <button 
                    type="button"
                    onClick={onLoginGuest}
                    disabled={!isOnline}
                    className="w-full bg-pink-50/50 hover:bg-pink-100/50 border border-dashed border-pink-200 text-primary font-bold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2 text-sm active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <AppIcon name="cloud_queue" size={20} className="text-primary" />
                    <span>Modo Invitado</span>
                </button>
            </div>
        </div>
    );
}

export default LoginScreen;
