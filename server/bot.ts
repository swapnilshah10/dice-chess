import { getLegalMoves } from '../src/lib/gameLogic';
import { isAttacked, legalMoves, strictLegalMoves, type ChessPos, type PromoType } from '../src/lib/chessRules';
import type { Board, PieceType, Player, Position, Variant } from '../src/types';
import type { BotLevel } from '../src/lib/protocol';

// Stockfish runs as a separate local service (see server/README.md). The game server only sends it a FEN and the legal moves.
const SF_URL = process.env.STOCKFISH_URL ?? 'http://172.28.50.1:5090';
const LEVELS: Record<Exclude<BotLevel, 'beginner'>, { skill: number; depth: number; blunder: number }> = {
    easy: { skill: 2, depth: 4, blunder: 0.3 },
    normal: { skill: 10, depth: 8, blunder: 0.08 },
    hard: { skill: 20, depth: 12, blunder: 0 },
};
const VALUE: Record<PieceType, number> = { pawn: 1, knight: 3, bishop: 3, rook: 5, queen: 9, king: 100 };
const LETTER: Record<PieceType, string> = { pawn: 'p', knight: 'n', bishop: 'b', rook: 'r', queen: 'q', king: 'k' };

export interface BotMove { from: Position; to: Position; promo?: PromoType }

const sq = (p: Position) => 'abcdefgh'[p.col] + (8 - p.row);
const PROMO_LETTER: Record<PromoType, string> = { queen: 'q', rook: 'r', bishop: 'b', knight: 'n' };
export const uci = (m: BotMove) => sq(m.from) + sq(m.to) + (m.promo ? PROMO_LETTER[m.promo] : '');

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

/** Dice Chess candidates: every legal move of a rolled piece type. */
function diceCandidates(board: Board, turn: Player, dice: PieceType[], castling: ChessPos['castling']): BotMove[] {
    const out: BotMove[] = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        if (board[r][c]?.player !== turn) continue;
        for (const to of getLegalMoves(board, { row: r, col: c }, turn, dice, castling)) {
            const promo = board[r][c]?.type === 'pawn' && (to.row === 0 || to.row === 7);
            out.push({ from: { row: r, col: c }, to, ...(promo ? { promo: 'queen' as const } : {}) });
        }
    }
    return out;
}

const captureValue = (board: Board, m: BotMove) => { const t = board[m.to.row][m.to.col]; return t ? VALUE[t.type] : 0; };
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

/** Cheap fallback: take the biggest capture, else a random move. */
function heuristic(board: Board, moves: BotMove[]): BotMove {
    const best = Math.max(...moves.map(m => captureValue(board, m)));
    return pick(best > 0 ? moves.filter(m => captureValue(board, m) === best) : moves);
}

async function ask(fen: string, moves: BotMove[], lv: { skill: number; depth: number }): Promise<string | null> {
    const res = await fetch(`${SF_URL}/best`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(6000),
        body: JSON.stringify({ fen, moves: moves.map(uci), depth: lv.depth, skill: lv.skill }),
    });
    if (!res.ok) return null;
    return ((await res.json()) as { best: string | null }).best;
}

// Beginner never asks Stockfish: it mostly moves at random, and often overlooks a capture or even your king, so a first game can be won.
export const BEGINNER = { seesKing: 0.35, seesCapture: 0.25 };
function beginnerMove(board: Board, moves: BotMove[]): BotMove {
    const king = moves.find(m => board[m.to.row][m.to.col]?.type === 'king');
    if (king && Math.random() < BEGINNER.seesKing) return king;
    const rest = king ? moves.filter(m => board[m.to.row][m.to.col]?.type !== 'king') : moves;
    if (!rest.length) return king!; // capturing the king is the only legal move
    if (Math.random() < BEGINNER.seesCapture) return heuristic(board, rest);
    const quiet = rest.filter(m => !captureValue(board, m));
    return pick(quiet.length ? quiet : rest);
}

/** Choose the bot's move. Returns null only when it has no legal move at all. */
export async function chooseMove(
    variant: Variant, level: BotLevel,
    pos: { board: Board; turn: Player; castling: ChessPos['castling']; ep: Position | null; halfmove: number; dice: PieceType[] },
): Promise<BotMove | null> {
    const me = pos.turn;
    let moves: BotMove[];
    if (variant === 'chess') {
        moves = legalMoves({ board: pos.board, turn: me, castling: pos.castling, ep: pos.ep, halfmove: pos.halfmove });
    } else {
        moves = diceCandidates(pos.board, me, pos.dice, pos.castling);
    }
    if (!moves.length) return null;
    if (moves.length === 1) return moves[0];
    if (level === 'beginner') return beginnerMove(pos.board, moves);
    const lv = LEVELS[level];

    // Dice Chess: a king capture wins on the spot (and Stockfish cannot be given a position where the king is takeable).
    const kingHit = moves.find(m => pos.board[m.to.row][m.to.col]?.type === 'king');
    if (kingHit) return kingHit;

    // Easy and normal bots sometimes play a random move so they stay beatable.
    if (Math.random() < lv.blunder) return heuristic(pos.board, moves);

    // Positions Stockfish cannot handle: pawns on the back ranks, or the enemy king already attacked.
    let usable = true;
    if (variant === 'dice') {
        for (let c = 0; c < 8; c++) if (pos.board[0][c]?.type === 'pawn' || pos.board[7][c]?.type === 'pawn') usable = false;
        let k: Position | null = null;
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = pos.board[r][c]; if (p?.type === 'king' && p.player !== me) k = { row: r, col: c }; }
        if (!k || isAttacked(pos.board, k.row, k.col, me)) usable = false;
    }
    // Normal chess lets players ignore check, but Stockfish only understands textbook chess: give it the textbook moves only.
    let sfMoves = moves;
    if (variant === 'chess') {
        const strict = strictLegalMoves({ board: pos.board, turn: me, castling: pos.castling, ep: pos.ep, halfmove: pos.halfmove });
        if (strict.length) sfMoves = strict; else usable = false;
    }
    if (!usable) return heuristic(pos.board, moves);

    try {
        const fen = fenOf(pos.board, me, pos.castling, variant === 'chess' ? pos.ep : null);
        const best = await ask(fen, sfMoves, lv);
        const m = best && sfMoves.find(x => uci(x) === best);
        if (m) return m;
    } catch (e) { console.error('stockfish unavailable, using fallback:', (e as Error).message); }
    return heuristic(pos.board, moves);
}
