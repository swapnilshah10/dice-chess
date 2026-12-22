'use client';
import { useEffect } from 'react';
import { initAnalytics, track } from '@/lib/analytics';
import { useGameStore } from '@/store/useGameStore';

/** Counts games, not people: one game_start and one game_end per game, on one side only for friend games. */
export function Analytics() {
    useEffect(() => {
        initAnalytics();
        const describe = () => {
            const s = useGameStore.getState();
            if (s.spectating) return null;
            if (s.mode === 'online') {
                if (!s.botLevel && s.myColor === 'black') return null; // friend game: only the white seat reports
                const mode = s.daily ? 'daily' : s.botLevel ? 'computer' : 'friend';
                return { mode, variant: s.variant, ...(s.botLevel ? { level: s.botLevel } : {}) };
            }
            return { mode: 'same_device', variant: s.variant };
        };
        let ended = false;
        return useGameStore.subscribe((s, prev) => {
            if (s.moves.length === 1 && prev.moves.length === 0) {
                ended = false;
                const p = describe(); if (p) track('game_start', p);
            }
            if (s.status === 'gameover' && prev.status !== 'gameover' && !ended && s.moves.length > 0) {
                ended = true;
                const p = describe();
                if (p) track('game_end', { ...p, result: !s.winner ? 'draw' : /resign/i.test(s.reason ?? '') ? 'resign' : 'win' });
            }
        });
    }, []);
    return null;
}
