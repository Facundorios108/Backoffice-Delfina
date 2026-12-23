import React from 'react';

export function ModalLoadingFallback() {
    return (
        <div className="fixed inset-0 z-50 bg-background-light/95 flex flex-col animate-pulse">
            <div className="w-full max-w-xl mx-auto px-5 sm:px-6 pt-safe-4 pb-safe-4 flex flex-col flex-1">
                <div className="flex items-center justify-between mb-6 pb-3.5 border-b border-pink-100/60">
                    <div className="w-10 h-10 rounded-full bg-pink-100/70"></div>
                    <div className="h-5 w-32 bg-pink-100/70 rounded-lg"></div>
                    <div className="w-10 h-10"></div>
                </div>
                <div className="space-y-4">
                    <div className="h-28 bg-white rounded-2xl border border-pink-100/60 shadow-card"></div>
                    <div className="h-20 bg-white rounded-2xl border border-pink-100/60 shadow-card"></div>
                    <div className="h-20 bg-white rounded-2xl border border-pink-100/60 shadow-card"></div>
                </div>
            </div>
        </div>
    );
}

export default function AppSkeleton() {
    return (
        <div className="relative flex min-h-dvh w-full max-w-xl mx-auto flex-col bg-background-light pb-32 animate-pulse">
            {/* Compact header skeleton */}
            <header className="flex items-center gap-3 px-5 sm:px-6 pt-safe-4 pb-3.5 border-b border-pink-100/60">
                <div className="w-11 h-11 rounded-full bg-white border border-pink-100 shadow-card shrink-0"></div>
                <div className="space-y-1.5">
                    <div className="h-4 w-32 rounded bg-gray-200"></div>
                    <div className="h-3 w-24 rounded bg-pink-100/70"></div>
                </div>
            </header>

            <main className="flex-1 px-5 sm:px-6 py-4 space-y-4">
                {/* Hero Balance Card */}
                <div className="w-full h-[184px] rounded-3xl bg-gradient-to-br from-primary/25 to-primary/10 p-6 flex flex-col justify-center gap-4">
                    <div className="flex justify-between items-center">
                        <div className="h-3.5 w-28 rounded-md bg-white/60"></div>
                        <div className="h-6 w-6 rounded-full bg-white/60"></div>
                    </div>
                    <div className="h-10 w-52 rounded-xl bg-white/70"></div>
                    <div className="h-7 w-40 rounded-xl bg-white/50"></div>
                </div>

                {/* 2 KPI Cards */}
                <div className="grid grid-cols-2 gap-3.5">
                    {[0, 1].map((i) => (
                        <div key={i} className="bg-white rounded-2xl p-4 sm:p-5 border border-pink-100/70 shadow-card h-[142px] flex flex-col justify-between">
                            <div className="flex justify-between items-start">
                                <div className="w-10 h-10 rounded-xl bg-pink-50"></div>
                                <div className="h-5 w-12 rounded-lg bg-gray-100"></div>
                            </div>
                            <div className="space-y-2">
                                <div className="h-3 w-20 rounded bg-gray-100"></div>
                                <div className="h-6 w-24 rounded bg-gray-200"></div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* 2 Quick Action Cards */}
                <div className="grid grid-cols-2 gap-3.5">
                    <div className="h-[104px] rounded-2xl bg-purple-100/60"></div>
                    <div className="h-[104px] rounded-2xl bg-pink-100/60"></div>
                </div>

                {/* Chart placeholder */}
                <div className="bg-white rounded-2xl p-5 border border-pink-100/70 shadow-card space-y-4">
                    <div className="space-y-2">
                        <div className="h-4 w-32 rounded bg-gray-200"></div>
                        <div className="h-3 w-44 rounded bg-gray-100"></div>
                    </div>
                    <div className="h-36 w-full rounded-xl bg-pink-50/60"></div>
                </div>

                {/* 3 Transaction rows */}
                <div className="space-y-3 pt-1">
                    <div className="h-5 w-44 rounded bg-gray-200"></div>
                    {[0, 1, 2].map((i) => (
                        <div key={i} className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-pink-100/60 shadow-card">
                            <div className="w-12 h-12 rounded-xl bg-pink-50 shrink-0"></div>
                            <div className="flex-1 space-y-2">
                                <div className="h-4 w-36 rounded bg-gray-200"></div>
                                <div className="h-3 w-20 rounded bg-gray-100"></div>
                            </div>
                            <div className="space-y-2 text-right">
                                <div className="h-4 w-16 rounded bg-gray-200 ml-auto"></div>
                                <div className="h-3 w-14 rounded bg-gray-100 ml-auto"></div>
                            </div>
                        </div>
                    ))}
                </div>
            </main>

            {/* Bottom Nav placeholder */}
            <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 max-w-md mx-auto bg-white/80 backdrop-blur-xl border border-white/50 rounded-[2rem] shadow-card h-20 flex items-center justify-around px-4">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="flex flex-col items-center gap-1.5">
                        <div className="w-6 h-6 rounded-md bg-gray-200"></div>
                        <div className="w-10 h-2 rounded bg-gray-100"></div>
                    </div>
                ))}
            </div>
        </div>
    );
}
