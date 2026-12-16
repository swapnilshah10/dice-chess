// Verifies the chess rules against published perft node counts. Run: npx tsx server/perft.ts
import { applyMove, legalMoves, rules, type ChessPos } from '../src/lib/chessRules';

rules.enforceCheck = true; // perft counts are for textbook chess
import type { Board, PieceType } from '../src/types';

const L: Record<string, PieceType> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
function fen(s: string): ChessPos {
    const [pl, turn, cas, ep, half] = s.split(' ');
    const board: Board = pl.split('/').map(row => {
        const out: Board[number] = [];
        for (const ch of row) {
            if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) out.push(null);
            else out.push({ type: L[ch.toLowerCase()], player: ch === ch.toLowerCase() ? 'black' : 'white' });
        }
        return out;
    });
    return {
        board, turn: turn === 'w' ? 'white' : 'black',
        castling: { wK: cas.includes('K'), wQ: cas.includes('Q'), bK: cas.includes('k'), bQ: cas.includes('q') },
        ep: ep === '-' ? null : { row: 8 - +ep[1], col: ep.charCodeAt(0) - 97 }, halfmove: +(half ?? 0),
    };
}
function perft(p: ChessPos, d: number): number {
    if (d === 0) return 1;
    let n = 0;
    for (const m of legalMoves(p)) n += perft(applyMove(p, m).pos, d - 1);
    return n;
}
const cases: [string, string, number[]][] = [
    ['start', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0', [20, 400, 8902, 197281]],
    ['kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0', [48, 2039, 97862]],
    ['pos3 (ep)', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0', [14, 191, 2812, 43238]],
    ['pos4 (promo)', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0', [6, 264, 9467]],
    ['pos5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1', [44, 1486, 62379]],
];
let bad = 0;
for (const [name, f, exp] of cases) {
    const p = fen(f);
    for (let i = 0; i < exp.length; i++) {
        const got = perft(p, i + 1);
        const ok = got === exp[i];
        if (!ok) bad++;
        console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} depth ${i + 1}: ${got} (expected ${exp[i]})`);
    }
}
process.exit(bad ? 1 : 0);
