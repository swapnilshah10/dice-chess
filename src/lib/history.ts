import type { Board, Castling, PieceType, Player, Position, Variant } from '../types';
import { applyMove, INITIAL_CASTLING, inCheck, type PromoType } from './chessRules';
import { applyDiceMove, hasAnyLegalMoves } from './gameLogic';

/**
 * One played action. Everything else (every board, castling rights, en passant, the notation) is derived by replaying these,
 * so the server only has to store this short list and the client can scrub back to the very start of the game.
 */
export interface MoveRec {
    c: Player;          // who played it
    f?: Position;       // from (absent for a skipped turn)
    t?: Position;       // to
    pr?: PromoType;     // promotion piece
    sk?: true;          // dice variant: the player had no legal move and skipped
    d: PieceType[];     // dice that were rolled for this action (empty in normal chess)
}

export const MAX_MOVES = 1000;
const other = (p: Player): Player => (p === 'white' ? 'black' : 'white');

export interface Step {
    board: Board;
    turn: Player;
    castling: Castling;
    ep: Position | null;
    halfmove: number;
    piece?: PieceType;  // piece that moved to get here
    capture?: boolean;
    check?: boolean;
}

/** steps[0] is the start; steps[i] is the position after moves[i-1]. */
export function replay(variant: Variant, start: Board, moves: MoveRec[]): Step[] {
    let cur: Step = { board: start, turn: 'white', castling: { ...INITIAL_CASTLING }, ep: null, halfmove: 0 };
    const out: Step[] = [cur];
    for (const m of moves) {
        if (m.sk || !m.f || !m.t) {
            cur = { ...cur, turn: other(cur.turn), ep: null, piece: undefined, capture: false, check: false };
        } else if (variant === 'chess') {
            const piece = cur.board[m.f.row][m.f.col]?.type;
            const r = applyMove({ board: cur.board, turn: cur.turn, castling: cur.castling, ep: cur.ep, halfmove: cur.halfmove }, { from: m.f, to: m.t, promo: m.pr });
            cur = { ...r.pos, piece, capture: r.capture, check: inCheck(r.pos.board, r.pos.turn) };
        } else {
            const piece = cur.board[m.f.row][m.f.col]?.type;
            const capture = !!cur.board[m.t.row][m.t.col];
            const r = applyDiceMove(cur.board, cur.castling, m.f, m.t, m.pr);
            cur = { ...cur, board: r.board, castling: r.castling, turn: other(cur.turn), piece, capture, check: false };
        }
        out.push(cur);
    }
    return out;
}

const LETTER: Record<PieceType, string> = { king: 'K', queen: 'Q', rook: 'R', bishop: 'B', knight: 'N', pawn: '' };
const sq = (p: Position) => `${String.fromCharCode(97 + p.col)}${8 - p.row}`;

/** Long algebraic notation, e.g. Ng1-f3, e2xd3, O-O, e7-e8=Q+. `after` is the step produced by this move. */
export function notation(rec: MoveRec, after: Step): string {
    if (rec.sk || !rec.f || !rec.t) return 'skip';
    if (after.piece === 'king' && Math.abs(rec.t.col - rec.f.col) === 2) return (rec.t.col === 6 ? 'O-O' : 'O-O-O') + (after.check ? '+' : '');
    return `${LETTER[after.piece ?? 'pawn']}${sq(rec.f)}${after.capture ? 'x' : '-'}${sq(rec.t)}${rec.pr ? '=' + LETTER[rec.pr] : ''}${after.check ? '+' : ''}`;
}

/** How many actions must be undone so `requester` gets their last move back (0 = nothing to take back). */
export function takebackSteps(moves: MoveRec[], requester: Player): number {
    const n = moves.length;
    if (n === 0) return 0;
    if (moves[n - 1].c === requester) return 1;
    return n >= 2 && moves[n - 2].c === requester ? 2 : 0;
}

/** The game state after undoing `n` actions: the requester is back on move with the dice they had. */
export function undoState(variant: Variant, start: Board, moves: MoveRec[], n: number) {
    const earliest = moves[moves.length - n];
    const kept = moves.slice(0, moves.length - n);
    const pos = replay(variant, start, kept)[kept.length];
    const dice = variant === 'chess' ? [] : earliest.d;
    const last = kept[kept.length - 1];
    return {
        moves: kept,
        board: pos.board, turn: earliest.c, castling: pos.castling, ep: pos.ep, halfmove: pos.halfmove,
        dice, status: 'moving' as const,
        canMove: variant === 'chess' ? true : hasAnyLegalMoves(pos.board, earliest.c, dice, pos.castling),
        lastMove: last && !last.sk && last.f && last.t ? { from: last.f, to: last.t } : null,
    };
}

/** Length of a game for people: full moves (as on the daily rankings), plus single turns. */
export const moveCount = (turns: number) => { const n = Math.ceil(turns / 2); return `${n} ${n === 1 ? 'move' : 'moves'} (${turns} ${turns === 1 ? 'turn' : 'turns'})`; };
