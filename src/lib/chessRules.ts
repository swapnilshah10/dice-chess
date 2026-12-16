import { Board, PieceType, Player, Position } from '../types';

/**
 * Standard chess rules for the "Normal chess" variant: check, checkmate, stalemate, castling,
 * en passant, promotion, insufficient material and the fifty-move rule. Row 0 is black's back rank.
 * (The dice variant keeps its own rules in gameLogic.ts and is untouched.)
 */

export type PromoType = 'queen' | 'rook' | 'bishop' | 'knight';
export const PROMO_TYPES: PromoType[] = ['queen', 'rook', 'bishop', 'knight'];

export interface Castling { wK: boolean; wQ: boolean; bK: boolean; bQ: boolean }
export interface ChessPos { board: Board; turn: Player; castling: Castling; ep: Position | null; halfmove: number }
export interface Move { from: Position; to: Position; promo?: PromoType }
export type Outcome = { over: false } | { over: true; winner: Player | null; reason: string };

/**
 * House rule: nobody has to answer a check. You may leave your king in check or step into one, and the game ends when a king is
 * captured. Tests that need textbook chess (perft) switch this on.
 */
export const rules = { enforceCheck: false };
const safe = (pos: ChessPos, m: Move) => !rules.enforceCheck || !inCheck(applyMove(pos, m).pos.board, pos.turn);

export const INITIAL_CASTLING: Castling = { wK: true, wQ: true, bK: true, bQ: true };

const other = (p: Player): Player => (p === 'white' ? 'black' : 'white');
const inb = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;
const KNIGHT: [number, number][] = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const ORTHO: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIAG: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

/** Is square (r,c) attacked by any piece of `by`? */
export function isAttacked(board: Board, r: number, c: number, by: Player): boolean {
    const dir = by === 'white' ? -1 : 1;
    for (const dc of [-1, 1]) {
        const p = board[r - dir]?.[c + dc];
        if (p && p.player === by && p.type === 'pawn') return true;
    }
    for (const [dr, dc] of KNIGHT) {
        const p = board[r + dr]?.[c + dc];
        if (p && p.player === by && p.type === 'knight') return true;
    }
    for (const [dr, dc] of [...ORTHO, ...DIAG]) {
        const p = board[r + dr]?.[c + dc];
        if (p && p.player === by && p.type === 'king') return true;
    }
    for (const [dirs, kinds] of [[ORTHO, ['rook', 'queen']], [DIAG, ['bishop', 'queen']]] as [[number, number][], PieceType[]][]) {
        for (const [dr, dc] of dirs) {
            let rr = r + dr, cc = c + dc;
            while (inb(rr, cc)) {
                const p = board[rr][cc];
                if (p) { if (p.player === by && kinds.includes(p.type)) return true; break; }
                rr += dr; cc += dc;
            }
        }
    }
    return false;
}

function findKing(board: Board, who: Player): Position | null {
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type === 'king' && p.player === who) return { row: r, col: c };
    }
    return null;
}

export function inCheck(board: Board, who: Player): boolean {
    const k = findKing(board, who);
    return !!k && isAttacked(board, k.row, k.col, other(who));
}

function pseudoMoves(pos: ChessPos, from: Position): Move[] {
    const { board } = pos;
    const piece = board[from.row][from.col];
    if (!piece || piece.player !== pos.turn) return [];
    const me = piece.player, opp = other(me);
    const moves: Move[] = [];
    const add = (r: number, c: number, promo?: PromoType) => moves.push({ from, to: { row: r, col: c }, ...(promo ? { promo } : {}) });

    if (piece.type === 'pawn') {
        const dir = me === 'white' ? -1 : 1;
        const startRow = me === 'white' ? 6 : 1;
        const lastRow = me === 'white' ? 0 : 7;
        const push = (r: number, c: number) => { if (r === lastRow) PROMO_TYPES.forEach(p => add(r, c, p)); else add(r, c); };
        const r1 = from.row + dir;
        if (inb(r1, from.col) && !board[r1][from.col]) {
            push(r1, from.col);
            if (from.row === startRow && !board[r1 + dir][from.col]) add(r1 + dir, from.col);
        }
        for (const dc of [-1, 1]) {
            const c = from.col + dc;
            if (!inb(r1, c)) continue;
            const t = board[r1][c];
            if (t && t.player === opp) push(r1, c);
            else if (!t && pos.ep && pos.ep.row === r1 && pos.ep.col === c) add(r1, c);
        }
    } else if (piece.type === 'knight' || piece.type === 'king') {
        const steps = piece.type === 'knight' ? KNIGHT : [...ORTHO, ...DIAG];
        for (const [dr, dc] of steps) {
            const r = from.row + dr, c = from.col + dc;
            if (inb(r, c) && board[r][c]?.player !== me) add(r, c);
        }
        if (piece.type === 'king') {
            const row = me === 'white' ? 7 : 0;
            if (from.row === row && from.col === 4 && !isAttacked(board, row, 4, opp)) {
                const ks = me === 'white' ? pos.castling.wK : pos.castling.bK;
                const qs = me === 'white' ? pos.castling.wQ : pos.castling.bQ;
                const rookAt = (c: number) => board[row][c]?.type === 'rook' && board[row][c]?.player === me;
                if (ks && rookAt(7) && !board[row][5] && !board[row][6] && !isAttacked(board, row, 5, opp) && !isAttacked(board, row, 6, opp)) add(row, 6);
                if (qs && rookAt(0) && !board[row][1] && !board[row][2] && !board[row][3] && !isAttacked(board, row, 3, opp) && !isAttacked(board, row, 2, opp)) add(row, 2);
            }
        }
    } else {
        const dirs = piece.type === 'rook' ? ORTHO : piece.type === 'bishop' ? DIAG : [...ORTHO, ...DIAG];
        for (const [dr, dc] of dirs) {
            let r = from.row + dr, c = from.col + dc;
            while (inb(r, c)) {
                const t = board[r][c];
                if (t) { if (t.player !== me) add(r, c); break; }
                add(r, c);
                r += dr; c += dc;
            }
        }
    }
    return moves;
}

/** Applies a move that is assumed legal. Returns the next position. */
export function applyMove(pos: ChessPos, m: Move): { pos: ChessPos; capture: boolean } {
    const { from, to } = m;
    const b: Board = pos.board.map(r => [...r]);
    const piece = b[from.row][from.col]!;
    const me = piece.player;
    let capture = !!b[to.row][to.col];

    if (piece.type === 'pawn' && pos.ep && to.row === pos.ep.row && to.col === pos.ep.col && from.col !== to.col && !b[to.row][to.col]) {
        b[from.row][to.col] = null; // en passant removes the pawn beside us
        capture = true;
    }
    b[to.row][to.col] = piece;
    b[from.row][from.col] = null;
    if (piece.type === 'pawn' && (to.row === 0 || to.row === 7)) b[to.row][to.col] = { type: m.promo ?? 'queen', player: me };
    if (piece.type === 'king' && Math.abs(to.col - from.col) === 2) {
        if (to.col === 6) { b[to.row][5] = b[to.row][7]; b[to.row][7] = null; }
        else { b[to.row][3] = b[to.row][0]; b[to.row][0] = null; }
    }

    const castling = { ...pos.castling };
    if (piece.type === 'king') { if (me === 'white') { castling.wK = castling.wQ = false; } else { castling.bK = castling.bQ = false; } }
    for (const s of [from, to]) {
        if (s.row === 7 && s.col === 0) castling.wQ = false;
        if (s.row === 7 && s.col === 7) castling.wK = false;
        if (s.row === 0 && s.col === 0) castling.bQ = false;
        if (s.row === 0 && s.col === 7) castling.bK = false;
    }
    const ep = piece.type === 'pawn' && Math.abs(to.row - from.row) === 2 ? { row: (from.row + to.row) / 2, col: from.col } : null;
    const halfmove = piece.type === 'pawn' || capture ? 0 : pos.halfmove + 1;
    return { pos: { board: b, turn: other(pos.turn), castling, ep, halfmove }, capture };
}

/** Every legal move (promotions expanded into four moves). */
export function legalMoves(pos: ChessPos): Move[] {
    const out: Move[] = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        if (pos.board[r][c]?.player !== pos.turn) continue;
        for (const m of pseudoMoves(pos, { row: r, col: c })) {
            if (safe(pos, m)) out.push(m);
        }
    }
    return out;
}

/** Destination squares for the piece on `from` (what the board highlights). */
export function legalMovesFrom(pos: ChessPos, from: Position): Position[] {
    const seen = new Set<number>();
    const out: Position[] = [];
    for (const m of pseudoMoves(pos, from)) {
        const key = m.to.row * 8 + m.to.col;
        if (seen.has(key)) continue;
        if (safe(pos, m)) { seen.add(key); out.push(m.to); }
    }
    return out;
}

/** Is this exact move legal? A missing promotion piece means queen. */
export function findLegalMove(pos: ChessPos, from: Position, to: Position, promo?: PromoType): Move | null {
    const wanted = promo ?? 'queen';
    for (const m of pseudoMoves(pos, from)) {
        if (m.to.row !== to.row || m.to.col !== to.col) continue;
        if (m.promo && m.promo !== wanted) continue;
        if (safe(pos, m)) return m;
    }
    return null;
}

export function needsPromotion(board: Board, from: Position, to: Position): boolean {
    const p = board[from.row][from.col];
    return !!p && p.type === 'pawn' && (to.row === 0 || to.row === 7);
}

/** Moves that also keep your own king safe (what a textbook chess engine may play). */
export function strictLegalMoves(pos: ChessPos): Move[] {
    const prev = rules.enforceCheck;
    rules.enforceCheck = true;
    try { return legalMoves(pos); } finally { rules.enforceCheck = prev; }
}

export function outcome(pos: ChessPos): Outcome {
    if (!rules.enforceCheck) {
        // The side that just moved captured the king if the side to move no longer has one.
        if (!findKing(pos.board, pos.turn)) return { over: true, winner: other(pos.turn), reason: 'King captured' };
        if (!findKing(pos.board, other(pos.turn))) return { over: true, winner: pos.turn, reason: 'King captured' };
    }
    if (legalMoves(pos).length === 0) {
        return rules.enforceCheck && inCheck(pos.board, pos.turn)
            ? { over: true, winner: other(pos.turn), reason: 'Checkmate' }
            : { over: true, winner: null, reason: 'Stalemate' };
    }
    const minors: PieceType[] = [];
    let heavy = false;
    for (const row of pos.board) for (const p of row) {
        if (!p || p.type === 'king') continue;
        if (p.type === 'bishop' || p.type === 'knight') minors.push(p.type); else heavy = true;
    }
    if (!heavy && minors.length <= 1) return { over: true, winner: null, reason: 'Insufficient material' };
    if (pos.halfmove >= 100) return { over: true, winner: null, reason: 'Fifty-move rule' };
    return { over: false };
}
