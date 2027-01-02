import { useSyncExternalStore } from 'react';
import type { BotLevel } from './protocol';

/**
 * Wins, streaks and days in a row with the daily challenge, against the computer, in this browser.
 * Kept in local storage only; without storage they last until the page closes.
 */
export interface Stats {
    wins: number; losses: number; draws: number;
    streak: number; best: number;             // wins in a row against the computer, any level
    day: string;                              // last day a daily challenge was finished, '' = never
    days: number; bestDays: number;           // days in a row with a finished daily challenge
    dayMoves: number;                         // fewest moves in a win on `day`, 0 = not won
}
export interface Result { outcome: 'win' | 'loss' | 'draw'; message: string; newBest: boolean; daily: boolean; moves: number }

const KEY = 'dicechess:stats';
const EMPTY: Stats = { wins: 0, losses: 0, draws: 0, streak: 0, best: 0, day: '', days: 0, bestDays: 0, dayMoves: 0 };
const COUNTED_KEY = 'dicechess:counted';
let memory = '', counted = '';
let last: Result | null = null;
const listeners = new Set<() => void>();

const read = (): string => { try { return localStorage.getItem(KEY) ?? memory; } catch { return memory; } };
function parse(raw: string): Stats {
    try {
        const o = JSON.parse(raw || '{}') as Partial<Stats> | null, s = { ...EMPTY };
        for (const k of Object.keys(EMPTY) as (keyof Stats)[]) {
            const v = o?.[k];
            if (k === 'day') { if (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v)) s.day = v; }
            else if (typeof v === 'number' && Number.isInteger(v) && v >= 0) s[k] = v;
        }
        return s;
    } catch { return { ...EMPTY }; }
}

/** The day of the daily challenge, in UTC like on the site: it changes at the same moment for everyone. */
export const today = (): string => new Date().toISOString().slice(0, 10);
const dayBefore = (day: string) => new Date(Date.parse(day) - 86_400_000).toISOString().slice(0, 10);
/** Days in a row that still count: the last one was today or yesterday. */
export const dayStreak = (s: Stats, now = today()): number => (s.day === now || s.day === dayBefore(now) ? s.days : 0);

const WIN = [
    'Well played! Can you do it again?',
    'The dice helped, but you made the moves.',
    'King captured, crown earned. Who is next?',
    'You saw your chance and took it.',
    'Sharp play! Keep it rolling.',
    'That was a fine hunt. Ready for another?',
];
const LOSS = [
    'Every roll is a fresh start. Go again!',
    'The next roll could be yours.',
    'Good fight. You know its tricks a little better now.',
    'Kings fall, players rise. Set them up again!',
    'One different roll and this story changes. Try it.',
    'Even strong players lose to the dice. Shake it off!',
];
const DRAW = ['Nobody blinked. Settle it in the next one?', 'Dead even. One more to decide it!'];
function pick(list: string[]): string {
    const rest = list.filter(m => m !== last?.message); // never the same message twice in a row
    return rest[Math.floor(Math.random() * rest.length)];
}
function messageFor(outcome: Result['outcome'], s: Stats, level: BotLevel, endedStreak: number, newBest: boolean): string {
    if (outcome === 'draw') return pick(DRAW);
    if (outcome === 'win') {
        if (s.wins === 1) return 'Your first win! The next one starts a streak.';
        if (newBest) return `${s.streak} wins in a row, your best ever! Can you make it ${s.streak + 1}?`;
        if (s.streak >= 3) return `${s.streak} wins in a row. You are on fire!`;
        return pick(WIN);
    }
    if (endedStreak >= 2) return `A streak of ${endedStreak} is something to be proud of. Start the next one!`;
    if (level === 'hard' && Math.random() < 0.5) return 'Hard is the top level. Taking it on is already brave. Again?';
    return pick(LOSS);
}

/** Counts one finished computer game. `daily` is the day of the challenge, or null for a normal game. */
export function recordResult(outcome: Result['outcome'], level: BotLevel, moves: number, daily: string | null) {
    const s = parse(read()), endedStreak = s.streak, bestBefore = s.best;
    if (outcome === 'win') { s.wins++; s.streak++; s.best = Math.max(s.best, s.streak); }
    else if (outcome === 'loss') { s.losses++; s.streak = 0; }
    else s.draws++; // a draw neither adds to a streak nor ends it
    if (daily && daily >= s.day) { // a game that ran past midnight must not overwrite a newer day
        if (s.day !== daily) { s.days = s.day === dayBefore(daily) ? s.days + 1 : 1; s.day = daily; s.dayMoves = 0; }
        s.bestDays = Math.max(s.bestDays, s.days);
        if (outcome === 'win') s.dayMoves = s.dayMoves ? Math.min(s.dayMoves, moves) : moves;
    }
    const newBest = outcome === 'win' && s.streak >= 2 && s.streak > bestBefore;
    last = { outcome, message: messageFor(outcome, s, level, endedStreak, newBest), newBest, daily: !!daily, moves };
    memory = JSON.stringify(s);
    try { localStorage.setItem(KEY, memory); } catch { /* private mode */ }
    listeners.forEach(f => f());
}
/** Counts a game only once: a reload of a finished game shows its result again. `id` must differ from the game before it. */
export function recordOnce(id: string, ...game: Parameters<typeof recordResult>) {
    let before = counted;
    try { before = localStorage.getItem(COUNTED_KEY) ?? counted; } catch { /* private mode */ }
    if (before === id) return;
    counted = id;
    try { localStorage.setItem(COUNTED_KEY, id); } catch { /* private mode */ }
    recordResult(...game);
    showResult(true);
}
/** A new game started: the last result no longer belongs on the screen. Its message is still not repeated next time. */
let shown = false;
export const showResult = (on: boolean) => { if (shown === on) return; shown = on; listeners.forEach(f => f()); };

const subscribe = (f: () => void) => {
    listeners.add(f); window.addEventListener('storage', f);
    return () => { listeners.delete(f); window.removeEventListener('storage', f); };
};
export const useStats = (): Stats => parse(useSyncExternalStore(subscribe, read, () => ''));
export const useLastResult = (): Result | null => useSyncExternalStore(subscribe, () => (shown ? last : null), () => null);
