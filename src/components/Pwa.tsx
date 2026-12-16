'use client';

import React, { useEffect, useSyncExternalStore } from 'react';
import { Download } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

let deferred: InstallEvent | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());

/** Registers the service worker (production only) and captures the browser's install prompt. */
export function PwaRegister() {
    useEffect(() => {
        if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
            navigator.serviceWorker.register('/sw.js').catch(() => { /* offline mode is optional */ });
        }
        const onPrompt = (e: Event) => { e.preventDefault(); deferred = e as InstallEvent; emit(); };
        const onInstalled = () => { deferred = null; emit(); };
        window.addEventListener('beforeinstallprompt', onPrompt);
        window.addEventListener('appinstalled', onInstalled);
        return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
    }, []);
    return null;
}

/** "Install" button, shown only when the browser says the app can be installed. */
export const InstallButton: React.FC = () => {
    const ev = useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => deferred, () => null);
    const started = useGameStore(s => s.moves.length > 0);
    if (!ev || started) return null;
    const install = async () => { await ev.prompt(); await ev.userChoice.catch(() => null); deferred = null; emit(); };
    return (
        <button onClick={install} title="Install Dice Chess as an app"
            className="flex items-center gap-1.5 text-sm font-bold text-gray-200 px-3 min-h-9 rounded-md border border-[#403d39] hover:bg-[#3d3b39]">
            <Download className="w-4 h-4" /> Install
        </button>
    );
};
