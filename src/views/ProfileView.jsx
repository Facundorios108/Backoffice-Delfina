import React, { useState, useEffect, useRef } from 'react';
import ProfileAccountCard from '../components/profile/ProfileAccountCard';
import ProfileSecurityCard from '../components/profile/ProfileSecurityCard';
import ProfileControlRoom from '../components/profile/ProfileControlRoom';
import ProfileSupportCard from '../components/profile/ProfileSupportCard';

export default function ProfileView({
    user,
    onOpenAuthModal,
    onLogout,
    transactions,
    stockItems,
    showCustomAlert,
    showCustomConfirm,
    showToast,
    customPhotoURL,
    onUpdateCustomPhoto,
    customDisplayName,
    onUpdateCustomDisplayName,
    isOnline = true,
    hasPendingWrites = false
}) {
    const scrollRef = useRef(null);
    const [pwaMode, setPwaMode] = useState('Navegador Web');

    useEffect(() => {
        requestAnimationFrame(() => {
            if (scrollRef.current) scrollRef.current.scrollTop = 0;
            window.scrollTo(0, 0);
        });

        const isStandalone = window.matchMedia('(display-mode: standalone)').matches
            || window.navigator.standalone
            || document.referrer.includes('android-app://');
        if (isStandalone) {
            setPwaMode('PWA (Standalone)');
        }
    }, []);

    return (
        <div className="flex-1 w-full h-full flex flex-col bg-background-light">
            <header className="sticky top-0 bg-background-light/90 z-20 px-5 sm:px-6 pt-safe-4 pb-3.5 border-b border-pink-100/60 flex justify-between items-center backdrop-blur-xl">
                <div>
                    <h1 className="font-display text-xl font-extrabold text-text-main tracking-tight leading-tight">Perfil</h1>
                    <p className="text-xs text-text-muted font-medium">Administración y soporte</p>
                </div>
            </header>

            <main ref={scrollRef} className="flex-1 overflow-y-auto px-5 sm:px-6 pt-4 pb-36 space-y-5 hide-scrollbar">
                <ProfileAccountCard
                    user={user}
                    customPhotoURL={customPhotoURL}
                    customDisplayName={customDisplayName}
                    onUpdateCustomPhoto={onUpdateCustomPhoto}
                    onUpdateCustomDisplayName={onUpdateCustomDisplayName}
                    onOpenAuthModal={onOpenAuthModal}
                    onLogout={onLogout}
                    showCustomAlert={showCustomAlert}
                    showCustomConfirm={showCustomConfirm}
                    showToast={showToast}
                />

                <ProfileSecurityCard
                    showCustomConfirm={showCustomConfirm}
                    showToast={showToast}
                />

                <ProfileSupportCard
                    user={user}
                    customDisplayName={customDisplayName}
                    transactions={transactions}
                    stockItems={stockItems}
                    isOnline={isOnline}
                    hasPendingWrites={hasPendingWrites}
                    pwaMode={pwaMode}
                    showCustomAlert={showCustomAlert}
                    showToast={showToast}
                />

                <ProfileControlRoom
                    showCustomAlert={showCustomAlert}
                    showCustomConfirm={showCustomConfirm}
                    showToast={showToast}
                />
            </main>
        </div>
    );
}
