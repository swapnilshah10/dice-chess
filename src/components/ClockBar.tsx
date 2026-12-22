'use client';

import React, { useEffect, useState } from 'react';
import clsx from 'clsx';
import { useGameStore } from '../store/useGameStore';
import type { Player } from '../types';

export function formatClock(ms: number): string {
    const v = Math.max(0, ms);
    if (v < 20_000) return `${Math.floor(v / 1000)}.${Math.floor((v % 1000) / 100)}`;
    const total = Math.ceil(v / 1000);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Player strip with a live countdown. Renders nothing when the game has no clock. */
export const PlayerBar: React.FC<{ color: Player }> = ({ color }) => {
    const { clock, mode, myColor, turn, status, spectating, players } = useGameStore();
    const [now, setNow] = useState(() => Date.now());
    const running = !!clock?.active;
    useEffect(() => {
        if (!running) return;
        const id = setInterval(() => setNow(Date.now()), 100);
        return () => clearInterval(id);
    }, [running]);
    const who = mode === 'online' ? players[color] : null;
    if (!clock && !who) return null;

    const active = !!clock && clock.active === color && status !== 'gameover';
    const left = clock ? clock[color] - (clock.active === color ? Math.max(0, now - clock.at) : 0) : 0;
    const side = color === 'white' ? 'White' : 'Black';
    const label = who ? `${who.name}${who.rating ? ` (${who.rating})` : ''}${!spectating && color === myColor ? ' · you' : ''}`
        : mode === 'online' && !spectating ? (color === myColor ? 'You' : 'Opponent') : side;
    const low = left < 10_000;

    return (
        <div className={clsx(
            'w-full flex items-center justify-between rounded-md px-3 py-1.5 border transition-colors',
            active ? 'bg-[#3a4a28] border-[#6b9a3a]' : 'bg-[#262421] border-[#3d3b39]'
        )}>
            <div className="flex items-center gap-2 min-w-0">
                <span className={clsx('w-3.5 h-3.5 rounded-sm border', color === 'white' ? 'bg-white border-white' : 'bg-black border-gray-500')} />
                <span className="text-sm font-bold text-gray-200 truncate">{label}</span>
                {status !== 'gameover' && turn === color && !active && <span className="text-xs text-[#989693]">to move</span>}
            </div>
            {clock && (
                <span
                    className={clsx('font-mono text-xl font-bold tabular-nums', low && left > 0 ? 'text-[#fa7369]' : left <= 0 ? 'text-[#fa7369]' : 'text-white')}
                    aria-label={`${label} time ${formatClock(left)}`}
                >
                    {formatClock(left)}
                </span>
            )}
        </div>
    );
};
