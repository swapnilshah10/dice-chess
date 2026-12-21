import type { Player, Variant } from '../types';
import { INITIAL_BOARD } from './constants';
import { replay, type MoveRec } from './history';
import type { PromoType } from './chessRules';

/**
 * Shareable game link payload. The whole game is the URL: no database, nothing stored on the server.
 * Layout (before base64url): byte 0 = variant (bit 0: 1 = chess) | result << 1 (0 unfinished, 1 white won, 2 black won, 3 draw);
 * then 2 bytes per action, 15 bits: from(6) | to(6) | promo(3). All ones = skipped turn. Colours alternate, so they are not stored.
 */
export const MAX_SHARE_MOVES = 600;
const PROMOS: (PromoType | undefined)[] = [undefined, 'knight', 'bishop', 'rook', 'queen'];
const SKIP = 0x7fff;
export type ShareResult = 'white' | 'black' | 'draw' | null;
export interface SharedGame { variant: Variant; moves: MoveRec[]; result: ShareResult }

const sq = (r: number, c: number) => r * 8 + c;

export function encodeGame(g: { variant: Variant; moves: MoveRec[]; over: boolean; winner: Player | null }): string {
    const moves = g.moves.slice(0, MAX_SHARE_MOVES);
    const result = !g.over ? 0 : g.winner === 'white' ? 1 : g.winner === 'black' ? 2 : 3;
    const buf = new Uint8Array(1 + moves.length * 2);
    buf[0] = (g.variant === 'chess' ? 1 : 0) | (result << 1);
    moves.forEach((m, i) => {
        const v = m.sk || !m.f || !m.t ? SKIP : (sq(m.f.row, m.f.col) << 9) | (sq(m.t.row, m.t.col) << 3) | Math.max(0, PROMOS.indexOf(m.pr));
        buf[1 + i * 2] = v >> 8; buf[2 + i * 2] = v & 0xff;
    });
    let bin = '';
    buf.forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Returns null for anything malformed or not a legal-looking sequence (empty square, wrong colour, off the board). Never throws. */
export function decodeGame(code: string): SharedGame | null {
    try {
        if (!/^[A-Za-z0-9_-]{2,2000}$/.test(code)) return null;
        const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
        if (bin.length < 1 || (bin.length - 1) % 2 !== 0 || (bin.length - 1) / 2 > MAX_SHARE_MOVES) return null;
        const b = (i: number) => bin.charCodeAt(i);
        const variant: Variant = b(0) & 1 ? 'chess' : 'dice';
        const r = (b(0) >> 1) & 3;
        if (b(0) >> 3) return null;
        const moves: MoveRec[] = [];
        for (let i = 0; i < (bin.length - 1) / 2; i++) {
            const c: Player = i % 2 === 0 ? 'white' : 'black';
            const v = (b(1 + i * 2) << 8) | b(2 + i * 2);
            if (v === SKIP) { moves.push({ c, sk: true, d: [] }); continue; }
            const f = { row: (v >> 12) & 7, col: (v >> 9) & 7 }, t = { row: (v >> 6) & 7, col: (v >> 3) & 7 };
            const pr = PROMOS[v & 7];
            if ((v & 7) > 4) return null;
            moves.push({ c, f, t, ...(pr ? { pr } : {}), d: [] });
            // Replay one step at a time so a bad move is rejected before it reaches the rules code.
            const piece = replay(variant, INITIAL_BOARD, moves.slice(0, -1)).at(-1)!.board[f.row][f.col];
            if (!piece || piece.player !== c) return null;
        }
        replay(variant, INITIAL_BOARD, moves);
        return { variant, moves, result: r === 1 ? 'white' : r === 2 ? 'black' : r === 3 ? 'draw' : null };
    } catch { return null; }
}
