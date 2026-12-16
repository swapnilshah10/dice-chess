'use client';

import { useEffect } from 'react';
import { useGameStore } from '../store/useGameStore';
import { inCheck } from '../lib/chessRules';
import { play } from '../lib/sound';
import type { Board } from '../types';

const pieces = (b: Board) => b.reduce((n, row) => n + row.filter(Boolean).length, 0);

/** Plays the sound effects by watching the game store: dice roll, move, capture, check, game end and reactions. */
export function useSoundEffects() {
    useEffect(() => {
        let prev = useGameStore.getState();
        return useGameStore.subscribe(s => {
            const p = prev;
            prev = s;
            if (s.viewIndex !== null) return; // browsing history is silent
            if (s.status === 'gameover' && p.status !== 'gameover') {
                const mine = s.mode === 'online' ? s.myColor : null;
                play(s.winner === null ? 'draw' : mine && s.winner !== mine ? 'lose' : 'win');
                return;
            }
            if (s.moves.length === p.moves.length + 1 && s.moves[s.moves.length - 1].f) {
                const captured = pieces(s.board) < pieces(p.board);
                if (s.variant === 'chess' && s.status !== 'gameover' && inCheck(s.board, s.turn)) play('check');
                else play(captured ? 'capture' : 'move');
                return;
            }
            if (s.dice.length === 3 && p.dice.length === 0 && s.moves.length === p.moves.length) { play('roll'); return; }
            if (s.reaction && s.reaction.id !== p.reaction?.id) play('react');
        });
    }, []);
}
