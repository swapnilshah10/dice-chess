import type { Board, PieceType, Player, Position, Variant } from '../types';
import { isAttacked, type ChessPos } from './chessRules';
import { fenOf } from './fen';

/**
 * Scoring for the post-game analysis, shared by the browser and the server: centipawns from White's point of view, clamped to +-MATE.
 * Positions Stockfish cannot take (a pawn on a back rank, a king that can already be captured, a missing king) get a simple score instead.
 */
export const MATE = 2000;
export const MAX_POSITIONS = 161;
export const ANALYSIS = { depth: 9, skill: 20 };
export interface Score { cp?: number; mate?: number }
const VALUE: Record<PieceType, number> = { pawn: 100, knight: 300, bishop: 320, rook: 500, queen: 900, king: 0 };

const material = (b: Board) => { let s = 0; for (const row of b) for (const p of row) if (p) s += (p.player === 'white' ? 1 : -1) * VALUE[p.type]; return s; };
const clamp = (v: number) => Math.max(-MATE, Math.min(MATE, Math.round(v)));

function kingPos(b: Board, who: Player) {
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = b[r][c]; if (p?.type === 'king' && p.player === who) return { r, c }; }
    return null;
}

/** The score itself when no engine is needed, otherwise the FEN to ask Stockfish about. */
export function planEval(board: Board, turn: Player, castling: ChessPos['castling'] | null, ep: Position | null, variant: Variant): number | string {
    const wk = kingPos(board, 'white'), bk = kingPos(board, 'black');
    if (!wk) return -MATE;
    if (!bk) return MATE;
    const target = turn === 'white' ? bk : wk;
    if (isAttacked(board, target.r, target.c, turn)) return turn === 'white' ? MATE : -MATE; // the side to move can take the king
    for (let c = 0; c < 8; c++) if (board[0][c]?.type === 'pawn' || board[7][c]?.type === 'pawn') return clamp(material(board));
    return fenOf(board, turn, castling, variant === 'chess' ? ep : null);
}

/** Stockfish scores for the side to move; the analysis shows White's side. */
export function whiteScore(score: Score | null, board: Board, turn: Player): number {
    if (!score) return clamp(material(board));
    const v = score.mate !== undefined ? (score.mate > 0 ? MATE : -MATE) : (score.cp ?? 0);
    return clamp(turn === 'white' ? v : -v);
}
