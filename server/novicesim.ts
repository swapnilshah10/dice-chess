// How beatable is a level? Plays the bot against simple stand-ins for a new player. Usage: [STOCKFISH_URL=...] npx tsx server/novicesim.ts <games> [levels, default beginner]
// careless = any legal move, but takes the king when it can. greedy = also takes the most valuable piece it can.
import { randomInt } from 'node:crypto';
import { applyDiceMove, getLegalMoves, hasAnyLegalMoves, isKingMissing, openingDice } from '../src/lib/gameLogic';
import { INITIAL_BOARD } from '../src/lib/constants';
import { INITIAL_CASTLING } from '../src/lib/chessRules';
import { BOT_LEVELS, type BotLevel } from '../src/lib/protocol';
import { chooseMove } from './bot';
import type { Board, PieceType, Player, Position } from '../src/types';

const N = Number(process.argv[2] ?? 200), levels = (process.argv[3]?.split(',') ?? ['beginner']).filter((l): l is BotLevel => (BOT_LEVELS as readonly string[]).includes(l));
const VALUE: Record<PieceType, number> = { pawn: 1, knight: 3, bishop: 3, rook: 5, queen: 9, king: 100 };
const other = (p: Player): Player => (p === 'white' ? 'black' : 'white');
type Kind = 'careless' | 'greedy';
function roll(board: Board, who: Player, first: boolean): PieceType[] {
    const pool = [...new Set(board.flat().filter(p => p?.player === who).map(p => p!.type))];
    return openingDice([0, 1, 2].map(() => pool[randomInt(pool.length)]), board, who, first);
}
function novice(board: Board, turn: Player, dice: PieceType[], castling: typeof INITIAL_CASTLING, kind: Kind) {
    const all: { from: Position; to: Position; v: number }[] = [];
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) if (board[row][col]?.player === turn) {
        for (const to of getLegalMoves(board, { row, col }, turn, dice, castling)) { const t = board[to.row][to.col]; all.push({ from: { row, col }, to, v: t ? VALUE[t.type] : 0 }); }
    }
    const best = Math.max(...all.map(m => m.v));
    const from = best === 100 || (kind === 'greedy' && best > 0) ? all.filter(m => m.v === best) : all;
    return from[randomInt(from.length)];
}
async function game(level: BotLevel, kind: Kind) { // the new player is White, as in a first game on the site
    let board: Board = INITIAL_BOARD.map(r => [...r]), castling = { ...INITIAL_CASTLING }, turn: Player = 'white';
    for (let ply = 0; ply < 400; ply++) {
        const dice = roll(board, turn, ply < 2);
        if (hasAnyLegalMoves(board, turn, dice, castling)) {
            const mv = turn === 'white' ? novice(board, turn, dice, castling, kind) : (await chooseMove('dice', level, { board, turn, castling, ep: null, halfmove: 0, dice }))!;
            const r = applyDiceMove(board, castling, mv.from, mv.to); board = r.board; castling = r.castling;
            const w = isKingMissing(board); if (w) return { w, ply: ply + 1 };
        }
        turn = other(turn);
    }
    return { w: null, ply: 400 };
}
(async () => {
    for (const level of levels) for (const kind of ['careless', 'greedy'] as Kind[]) {
        let won = 0, lost = 0, ply = 0;
        for (let i = 0; i < N; i++) { const g = await game(level, kind); if (g.w === 'white') won++; else if (g.w) lost++; ply += g.ply; }
        console.log(`${level} vs ${kind}: player wins ${(100 * won / N).toFixed(0)}%, loses ${(100 * lost / N).toFixed(0)}%, unfinished ${N - won - lost}, avg ${Math.round(ply / N)} turns`);
    }
})();
