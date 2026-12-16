// Bot vs random-mover simulation for the site's data pages. Usage: STOCKFISH_URL=... tsx server/botsim.ts <games per level> <max turns per side>
import { randomInt } from 'node:crypto';
import { applyDiceMove, getLegalMoves, hasAnyLegalMoves, isKingMissing } from '../src/lib/gameLogic';
import { INITIAL_BOARD } from '../src/lib/constants';
import { INITIAL_CASTLING } from '../src/lib/chessRules';
import { chooseMove } from './bot';
import type { Board, PieceType, Player } from '../src/types';
import type { BotLevel } from '../src/lib/protocol';

const N = Number(process.argv[2] ?? 10), MAXT = Number(process.argv[3] ?? 120);
const other = (p: Player): Player => (p === 'white' ? 'black' : 'white');
function roll(board: Board, who: Player): PieceType[] {
    const t = new Set<PieceType>(); for (const r of board) for (const p of r) if (p?.player === who) t.add(p.type);
    const pool = [...t]; return [0, 1, 2].map(() => pool[randomInt(pool.length)]);
}
async function game(level: BotLevel, botSide: Player) {
    let board: Board = INITIAL_BOARD.map(r => [...r]), castling = { ...INITIAL_CASTLING }, turn: Player = 'white';
    let skips = 0; const t0 = Date.now(); let botMs = 0, botMoves = 0;
    for (let ply = 0; ply < MAXT * 2; ply++) {
        const dice = roll(board, turn);
        if (!hasAnyLegalMoves(board, turn, dice, castling)) { if (turn === botSide) skips++; turn = other(turn); continue; }
        let mv;
        if (turn === botSide) { const s = Date.now(); mv = await chooseMove('dice', level, { board, turn, castling, ep: null, halfmove: 0, dice }); botMs += Date.now() - s; botMoves++; }
        else {
            const c: { from: any; to: any }[] = [];
            for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) if (board[r][q]?.player === turn) for (const to of getLegalMoves(board, { row: r, col: q }, turn, dice, castling)) c.push({ from: { row: r, col: q }, to });
            mv = c[randomInt(c.length)];
        }
        if (!mv) { turn = other(turn); continue; }
        const r = applyDiceMove(board, castling, mv.from, mv.to); board = r.board; castling = r.castling;
        const w = isKingMissing(board); if (w) return { result: w === botSide ? 'bot' : 'random', plies: ply + 1, botMs, botMoves };
        turn = other(turn);
    }
    return { result: 'unfinished', plies: MAXT * 2, botMs, botMoves };
}
(async () => {
    for (const level of ['easy', 'normal', 'hard'] as BotLevel[]) {
        const res = { bot: 0, random: 0, unfinished: 0, plies: 0, ms: 0, mv: 0 };
        for (let i = 0; i < N; i++) {
            const g = await game(level, i % 2 ? 'black' : 'white');
            res[g.result as 'bot' | 'random' | 'unfinished']++; res.plies += g.plies; res.ms += g.botMs; res.mv += g.botMoves;
            process.stderr.write(`${level} ${i + 1}/${N} ${g.result} ${g.plies}\n`);
        }
        console.log(JSON.stringify({ level, games: N, ...res, avgPlies: Math.round(res.plies / N), avgBotMs: Math.round(res.ms / Math.max(1, res.mv)) }));
    }
})();
