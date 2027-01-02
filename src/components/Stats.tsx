'use client';

import React from 'react';
import { Flame } from 'lucide-react';
import { dayStreak, today, useLastResult, useStats } from '@/lib/stats';

/** Wins and streaks against the computer. Hidden until the first finished game. */
export const StatsBar: React.FC = () => {
    const s = useStats();
    if (s.wins + s.losses + s.draws === 0) return null;
    const cell = (label: string, value: number, hot = false) => (
        <div className="flex-1 min-w-0 text-center">
            <div className={`text-lg leading-tight font-black flex items-center justify-center gap-1 ${hot ? 'text-[#f7c631]' : 'text-white'}`}>{hot && <Flame className="w-4 h-4" aria-hidden />}{value}</div>
            <div className="text-xs text-[#b5b2ad]">{label}</div>
        </div>
    );
    return (
        <div className="shrink-0 flex rounded-lg bg-[#312e2b] border border-[#403d39] py-2" role="group" aria-label="Your record">
            {cell('Win streak', s.streak, s.streak >= 2)}{cell('Best streak', s.best)}{cell('Wins', s.wins)}
        </div>
    );
};

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** Days in a row with a finished daily challenge. Nothing until there is one that still counts. */
export const DailyStreak: React.FC = () => {
    const s = useStats(), days = dayStreak(s);
    if (!days) return null;
    return <p className="text-sm font-bold text-[#f7c631]">{plural(days, 'day')} in a row{s.day === today() ? '. Come back tomorrow!' : '. Play today to keep it going.'}</p>;
};

/** On the result screen: a few words for the player and where their streak stands. */
export const ResultNote: React.FC = () => {
    const r = useLastResult(), s = useStats();
    if (!r) return null;
    return (
        <div className="result-note -mt-3 mb-5 space-y-1">
            <p className="font-bold text-white">{r.message}</p>
            {r.daily && r.outcome === 'win' && <p className="text-sm text-[#f7c631]">Daily challenge won in {plural(r.moves, 'move')}{s.dayMoves < r.moves ? ` (your best today: ${s.dayMoves})` : ''}</p>}
            {r.daily && <p className="text-sm text-[#b5b2ad]">Daily challenge: {plural(s.days, 'day')} in a row</p>}
            <p className="text-sm text-[#b5b2ad]">Win streak <b className={r.newBest ? 'text-[#f7c631]' : 'text-white'}>{s.streak}</b> · Best <b className="text-white">{s.best}</b> · Wins <b className="text-white">{s.wins}</b></p>
        </div>
    );
};
