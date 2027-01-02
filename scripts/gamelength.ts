// Monte Carlo: how long do random-legal-move Dice Chess games last, and who wins? npx tsx scripts/gamelength.ts [games]
// Uses the live opening rule (each side's first roll includes a pawn). `first60` covers turns 1 to 60 of the same games.
// Parallel runs: add "raw" to print mergeable totals instead of the summary.
import { INITIAL_BOARD, SIX_SIDED_DICE } from '../src/lib/constants';
import { applyDiceMove, getLegalMoves, isKingMissing, openingDice } from '../src/lib/gameLogic';
import { INITIAL_CASTLING } from '../src/lib/chessRules';
import type { Board, PieceType, Player, Position } from '../src/types';

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const roll = (b: Board, t: Player): PieceType[] => {
    const s = new Set<PieceType>(); b.forEach(r => r.forEach(p => { if (p && p.player === t) s.add(p.type); }));
    const pool = s.size ? [...s] : SIX_SIDED_DICE; return [pick(pool), pick(pool), pick(pool)];
};
const legalFor = (b: Board, t: Player, dice: PieceType[], cs: typeof INITIAL_CASTLING) => {
    const out: { from: Position; to: Position }[] = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = b[r][c];
        if (p?.player === t && dice.includes(p.type)) for (const to of getLegalMoves(b, { row: r, col: c }, t, dice, cs)) out.push({ from: { row: r, col: c }, to }); }
    return out;
};
const N = Number(process.argv[2] || 4000), CAP = 800;
const lens: number[] = []; let white = 0, black = 0, unfinished = 0, skips = 0, turns = 0, caps = 0;
const binTurns = [0, 0, 0, 0, 0, 0], binSkips = [0, 0, 0, 0, 0, 0]; let movable = 0, options = 0, ended60 = 0;
for (let g = 0; g < N; g++) {
    let board: Board = INITIAL_BOARD.map(r => [...r]); let cs = { ...INITIAL_CASTLING }; let turn: Player = 'white'; let done = false;
    for (let ply = 1; ply <= CAP; ply++) {
        const dice = openingDice(roll(board, turn), board, turn, ply <= 2); const moves = legalFor(board, turn, dice, cs); turns++;
        if (ply <= 60) { const b = Math.floor((ply - 1) / 10); binTurns[b]++; if (moves.length) { movable++; options += moves.length; } else binSkips[b]++; }
        if (!moves.length) skips++;
        else {
            const m = pick(moves);
            if (board[m.to.row][m.to.col]) caps++;
            const r = applyDiceMove(board, cs, m.from, m.to); board = r.board; cs = r.castling;
            if (isKingMissing(board)) { lens.push(Math.ceil(ply / 2)); if (ply <= 60) ended60++; turn === 'white' ? white++ : black++; done = true; break; }
        }
        turn = turn === 'white' ? 'black' : 'white';
    }
    if (!done) unfinished++;
}
lens.sort((a, b) => a - b); const q = (p: number) => lens[Math.floor(p * (lens.length - 1))];
if (process.argv[3] === 'raw') { console.log(JSON.stringify({ N, lens, white, black, unfinished, skips, turns, caps, binTurns, binSkips, movable, options, ended60 })); process.exit(0); }
console.log(JSON.stringify({ N, CAP, finished: lens.length, unfinished, whiteWinPct: +(white / lens.length * 100).toFixed(1), blackWinPct: +(black / lens.length * 100).toFixed(1),
    movesEach: { p10: q(.1), p25: q(.25), median: q(.5), p75: q(.75), p90: q(.9), mean: +(lens.reduce((a, b) => a + b, 0) / lens.length).toFixed(1) },
    skipRatePct: +(skips / turns * 100).toFixed(1), capturesPerGame: +(caps / N).toFixed(1),
    first60: { skipPctPer10Turns: binTurns.map((t, i) => +(binSkips[i] / t * 100).toFixed(1)), movesPerRoll: +(options / movable).toFixed(1), endedPct: +(ended60 / N * 100).toFixed(1) } }));
