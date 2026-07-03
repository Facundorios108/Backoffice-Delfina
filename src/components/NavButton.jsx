import React from 'react';

function NavButton({ icon, label, isActive, onClick }) {
    return (
        <button onClick={onClick} className={`relative flex flex-col items-center justify-center gap-1 w-16 h-14 rounded-2xl group transition-all duration-300 ease-out ${isActive ? 'text-primary' : 'text-gray-400 hover:text-primary hover:bg-gray-50/50'}`}>
            <span className={`material-symbols-outlined transition-all duration-300 ${isActive ? 'filled-icon scale-110 -translate-y-0.5' : 'group-hover:scale-105'}`}>{icon}</span>
            <span className={`text-[10px] font-bold transition-all duration-300 ${isActive ? 'opacity-100' : 'opacity-70 group-hover:opacity-100'}`}>{label}</span>
        </button>
    );
}

export default NavButton;
