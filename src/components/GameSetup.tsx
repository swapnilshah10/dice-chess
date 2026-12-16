'use client';

import React from 'react';
import clsx from 'clsx';
import { useGameStore } from '../store/useGameStore';
import { TIME_PRESETS } from '../lib/constants';

/** Pick the game type and clock. Applies to the local game and to the next online game you create. */
export const GameSetup: React.FC = () => {
    const { variant, timeId, setVariant, setTimeId } = useGameStore();
    const chip = (on: boolean) => clsx(
        'px-3 py-2 rounded-lg text-sm font-bold border transition-colors',
        on ? 'bg-[#4a7a24] border-[#6b9a3a] text-white' : 'bg-[#262421] border-[#403d39] text-[#c3c0bb] hover:bg-[#3d3b39]'
    );
    return (
        <div className="bg-[#312e2b] p-4 rounded-lg border border-[#403d39] space-y-3">
            <h2 className="text-white font-bold text-sm uppercase tracking-wider">Game setup</h2>
            <div role="radiogroup" aria-label="Game type" className="grid grid-cols-2 gap-2">
                <button role="radio" aria-checked={variant === 'dice'} onClick={() => setVariant('dice')} className={chip(variant === 'dice')}>🎲 Dice Chess</button>
                <button role="radio" aria-checked={variant === 'chess'} onClick={() => setVariant('chess')} className={chip(variant === 'chess')}>♟️ Normal chess</button>
            </div>
            <div role="radiogroup" aria-label="Time control" className="flex flex-wrap gap-2">
                {TIME_PRESETS.map(t => (
                    <button key={t.id} role="radio" aria-checked={timeId === t.id} onClick={() => setTimeId(t.id)} className={chip(timeId === t.id)}>{t.label}</button>
                ))}
            </div>
            <p className="text-xs text-[#989693]">
                {variant === 'dice' ? 'Roll three dice, move a piece they name. Capture the king to win.' : 'Chess where check is not enforced: capture the king to win. Castling, en passant and promotion are on.'}
                {timeId !== 'none' && ' Your clock runs on your turn; "3 | 2" means 3 minutes plus 2 seconds per move.'}
            </p>
        </div>
    );
};
