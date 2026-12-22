import { writeFileSync } from 'node:fs';
import { decodeGame, encodeGame } from '../src/lib/gamecode';
import { renderGamePng } from './ogimage';
import { replay, type MoveRec } from '../src/lib/history';
import { INITIAL_BOARD } from '../src/lib/constants';

const p = (r: number, c: number) => ({ row: r, col: c });
const moves: MoveRec[] = [
    { c: 'white', f: p(6, 4), t: p(4, 4), d: [] }, { c: 'black', f: p(1, 4), t: p(3, 4), d: [] },
    { c: 'white', f: p(7, 6), t: p(5, 5), d: [] }, { c: 'black', sk: true, d: [] },
    { c: 'white', f: p(7, 5), t: p(4, 2), d: [] },
];
for (const variant of ['dice', 'chess'] as const) {
    const code = encodeGame({ variant, moves, over: true, winner: 'white' });
    const g = decodeGame(code);
    if (!g || g.moves.length !== 5 || g.result !== 'white' || g.variant !== variant) throw new Error('roundtrip ' + variant);
    console.log(variant, code, replay(variant, INITIAL_BOARD, g.moves).length);
}
// Rejections: empty square, wrong colour, junk, too long, bad chars.
const bad = [encodeGame({ variant: 'dice', moves: [{ c: 'white', f: p(4, 4), t: p(3, 4), d: [] }], over: false, winner: null }),
    encodeGame({ variant: 'dice', moves: [{ c: 'white', f: p(1, 4), t: p(2, 4), d: [] }], over: false, winner: null }),
    '', '!!!', 'A', 'AAAA'.repeat(600)];
bad.forEach((b, i) => { if (decodeGame(b)) throw new Error('should reject #' + i); });
// Fuzz: random bytes must never throw or hang.
for (let i = 0; i < 2000; i++) {
    const len = 1 + Math.floor(Math.random() * 40);
    const code = Buffer.from(Array.from({ length: len }, () => Math.floor(Math.random() * 256))).toString('base64url');
    decodeGame(code);
}
const t = Date.now();
const png = renderGamePng(decodeGame(encodeGame({ variant: 'dice', moves, over: true, winner: 'white' }))!);
console.log('png bytes', png.length, 'ms', Date.now() - t);
writeFileSync(process.argv[2] ?? 'og.png', png);
console.log('OK');
