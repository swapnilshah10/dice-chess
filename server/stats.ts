// Monte Carlo statistics for the SEO pages. Random legal mover, real engine. npx tsx server/stats.ts
import { INITIAL_BOARD, SIX_SIDED_DICE } from '../src/lib/constants';
import { applyDiceMove, getLegalMoves, hasAnyLegalMoves, isKingMissing } from '../src/lib/gameLogic';
import { INITIAL_CASTLING } from '../src/lib/chessRules';
import type { Board, PieceType, Player, Position } from '../src/types';

const types: PieceType[] = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const roll = (b: Board, t: Player): PieceType[] => {
    const s = new Set<PieceType>(); b.forEach(r => r.forEach(p => { if (p && p.player === t) s.add(p.type); }));
    const pool = s.size ? [...s] : SIX_SIDED_DICE; return [pick(pool), pick(pool), pick(pool)];
};
const legalFor = (b: Board, t: Player, dice: PieceType[], cs = INITIAL_CASTLING) => {
    const out: { from: Position; to: Position }[] = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = b[r][c];
        if (p?.player === t && dice.includes(p.type)) for (const to of getLegalMoves(b, { row: r, col: c }, t, dice, cs)) out.push({ from: { row: r, col: c }, to }); }
    return out;
};
// exact: first roll for white
let noMove = 0, total = 0;
for (const a of types) for (const b of types) for (const c of types) { total++; if (!hasAnyLegalMoves(INITIAL_BOARD, 'white', [a, b, c])) noMove++; }
console.log('EXACT first roll: stuck', noMove, '/', total, (noMove / total * 100).toFixed(1) + '%');
const first: Record<string, number> = {};
for (const t of types) { let n = 0; for (const a of types) for (const b of types) for (const c of types) if ([a, b, c].includes(t)) n++; first[t] = n; }
console.log('EXACT each type appears', (first.pawn / 216 * 100).toFixed(1) + '%');
// legal move counts for opening, per type
for (const t of ['pawn', 'knight']) console.log('opening legal moves with', t, legalFor(INITIAL_BOARD, 'white', [t as PieceType]).length);
// simulate
const N = 3000, PLIES = 60;
const skipByWindow = [0, 0, 0, 0, 0, 0]; const turnsByWindow = [0, 0, 0, 0, 0, 0];
let movesSum = 0, movesTurns = 0, ended = 0;
const endedPly: number[] = [];
const stuckByType: Record<string, [number, number]> = {};
for (let g = 0; g < N; g++) {
    let board: Board = INITIAL_BOARD.map(r => [...r]); let cs = { ...INITIAL_CASTLING }; let turn: Player = 'white';
    for (let ply = 0; ply < PLIES; ply++) {
        const dice = roll(board, turn); const moves = legalFor(board, turn, dice, cs);
        const w = Math.min(5, Math.floor(ply / 10)); turnsByWindow[w]++;
        if (!moves.length) { skipByWindow[w]++; }
        else { movesSum += moves.length; movesTurns++;
            const m = pick(moves); const r = applyDiceMove(board, cs, m.from, m.to); board = r.board; cs = r.castling;
            const w2 = isKingMissing(board); if (w2) { ended++; endedPly.push(ply); break; } }
        turn = turn === 'white' ? 'black' : 'white';
    }
}
console.log('skip rate per 10-ply window:', skipByWindow.map((s, i) => (s / turnsByWindow[i] * 100).toFixed(1) + '%').join(' '));
console.log('avg legal moves when a move exists:', (movesSum / movesTurns).toFixed(1));
console.log('games ended by king capture within', PLIES, 'plies:', (ended / N * 100).toFixed(1) + '%');
