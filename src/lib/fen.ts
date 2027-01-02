import type { Board, PieceType, Player, Position } from '../types';
import type { ChessPos, PromoType } from './chessRules';

// Positions and moves in the text form Stockfish reads. Shared by the game server and the browser.
const LETTER: Record<PieceType, string> = { pawn: 'p', knight: 'n', bishop: 'b', rook: 'r', queen: 'q', king: 'k' };
const PROMO_LETTER: Record<PromoType, string> = { queen: 'q', rook: 'r', bishop: 'b', knight: 'n' };
const sq = (p: Position) => 'abcdefgh'[p.col] + (8 - p.row);

export const uci = (m: { from: Position; to: Position; promo?: PromoType }) => sq(m.from) + sq(m.to) + (m.promo ? PROMO_LETTER[m.promo] : '');

export function fenOf(board: Board, turn: Player, castling: ChessPos['castling'] | null, ep: Position | null): string {
    const rows = board.map(row => {
        let s = '', empty = 0;
        for (const p of row) {
            if (!p) { empty++; continue; }
            if (empty) { s += empty; empty = 0; }
            const l = LETTER[p.type];
            s += p.player === 'white' ? l.toUpperCase() : l;
        }
        return s + (empty || '');
    }).join('/');
    const c = castling ? (castling.wK ? 'K' : '') + (castling.wQ ? 'Q' : '') + (castling.bK ? 'k' : '') + (castling.bQ ? 'q' : '') : '';
    return `${rows} ${turn === 'white' ? 'w' : 'b'} ${c || '-'} ${ep ? sq(ep) : '-'} 0 1`;
}
