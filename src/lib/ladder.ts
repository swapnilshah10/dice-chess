import { useSyncExternalStore } from 'react';
import type { Variant } from '../types';
import { BOT_LEVELS, type BotLevel } from './protocol';

// The computer ladder: which levels this browser has beaten, per game type. Kept in local storage only; without storage it lasts until the page closes.
const KEY = 'dicechess:ladder';
type Beaten = Partial<Record<Variant, BotLevel[]>>;
let memory = '';
const listeners = new Set<() => void>();

const read = (): string => { try { return localStorage.getItem(KEY) ?? memory; } catch { return memory; } };
function parse(raw: string, variant: Variant): BotLevel[] {
    try {
        const list = (JSON.parse(raw || '{}') as Beaten)?.[variant];
        return Array.isArray(list) ? BOT_LEVELS.filter(l => list.includes(l)) : [];
    } catch { return []; }
}

export function recordWin(variant: Variant, level: BotLevel) {
    const raw = read();
    if (parse(raw, variant).includes(level)) return;
    const next: Beaten = { dice: parse(raw, 'dice'), chess: parse(raw, 'chess') };
    next[variant] = [...next[variant]!, level];
    memory = JSON.stringify(next);
    try { localStorage.setItem(KEY, memory); } catch { /* private mode */ }
    listeners.forEach(f => f());
}

/** The level after this one, or null at the top. */
export const levelAfter = (level: BotLevel): BotLevel | null => BOT_LEVELS[BOT_LEVELS.indexOf(level) + 1] ?? null;
/** The level to suggest: one above the highest level beaten (Hard once everything is beaten). Someone who skips levels is never sent back down. */
export function suggested(beaten: BotLevel[]): BotLevel {
    const top = Math.max(-1, ...beaten.map(l => BOT_LEVELS.indexOf(l)));
    return BOT_LEVELS[Math.min(top + 1, BOT_LEVELS.length - 1)];
}

const subscribe = (f: () => void) => {
    listeners.add(f); window.addEventListener('storage', f);
    return () => { listeners.delete(f); window.removeEventListener('storage', f); };
};
export function useBeaten(variant: Variant): BotLevel[] {
    return parse(useSyncExternalStore(subscribe, read, () => ''), variant);
}
