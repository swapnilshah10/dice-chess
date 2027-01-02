// Daily dice must not depend on how a player moves. Two players move differently and must still see the same dice while the same piece types are left.
// Starts its own server, needs no database. Usage: npx tsx server/dailydicetest.ts
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import WebSocket from 'ws';
import { getLegalMoves } from '../src/lib/gameLogic';
import type { RoomSnapshot } from '../src/lib/protocol';
const PORT = 5397, SF = 5398;
createServer((q, r) => { let b = ''; q.on('data', c => { b += c; }); q.on('end', () => r.end(JSON.stringify({ best: JSON.parse(b).moves[0], score: null }))); }).listen(SF, '127.0.0.1');
const from = process.argv[2] ?? '2000-01-01'; // a date in the future shows the old behaviour
const srv = spawn(process.execPath, ['--import', 'tsx', 'server/index.ts'], { env: { ...process.env, PORT: String(PORT), DATABASE_URL: '', ALLOWED_ORIGINS: '', STOCKFISH_URL: `http://127.0.0.1:${SF}`, FIXED_DAILY_DICE_FROM: from }, stdio: ['ignore', 'pipe', 'inherit'] });
const end = (n: number, m: string) => { console.log(m); srv.kill(); process.exit(n); };
setTimeout(() => end(1, 'FAIL timeout'), 50000);
function play(seed: number, takeback: boolean): Promise<Map<string, string>> {
    return new Promise(done => {
        const seen = new Map<string, string>(), ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`, { headers: { 'cf-connecting-ip': `10.0.1.${seed}` } });
        let n = seed, asked = false, acted = '';
        ws.on('open', () => ws.send(JSON.stringify({ t: 'create', daily: true })));
        ws.on('message', d => {
            const m = JSON.parse(d.toString()); if (m.t !== 'state') return;
            const s: RoomSnapshot = m.s;
            if (s.dice.length) {
                const left = [...new Set(s.board.flat().filter(p => p?.player === s.turn).map(p => p!.type))].sort().join();
                const k = `${s.moves.length}|${left}`, was = seen.get(k);
                if (was && was !== s.dice.join()) end(1, `FAIL dice changed after a takeback: turn ${k}: ${was} then ${s.dice}`);
                seen.set(k, s.dice.join());
            }
            if (s.status === 'gameover' || s.moves.length >= 8) { ws.close(); return done(seen); }
            if (s.turn !== 'white' || s.takeback) return;
            const at = `${s.moves.length}|${s.status}|${asked}`; if (at === acted) return; acted = at;
            if (takeback && !asked && s.moves.length === 4) { asked = true; return ws.send(JSON.stringify({ t: 'takeback' })); }
            if (s.status === 'rolling') return ws.send(JSON.stringify({ t: 'roll' }));
            if (!s.canMove) return ws.send(JSON.stringify({ t: 'skip' }));
            const all = s.board.flatMap((row, a) => row.flatMap((p, b) => (p?.player === 'white' ? getLegalMoves(s.board, { row: a, col: b }, 'white', s.dice, s.castling).map(to => ({ from: { row: a, col: b }, to })) : [])));
            n = (n * 7 + 3) % 101; ws.send(JSON.stringify({ t: 'move', ...all[n % all.length] }));
        });
    });
}
srv.stdout.on('data', async d => {
    if (!String(d).includes('dice-chess server on')) return;
    const games = await Promise.all([1, 2, 3, 4, 5, 6].map(i => play(i * 13, i > 3)));
    let same = 0, diff = 0;
    for (const a of games) for (const b of games) if (a !== b) for (const [k, v] of a) if (b.has(k)) { if (b.get(k) === v) same++; else diff++; }
    end(diff || same < 60 ? 1 : 0, `${diff ? 'FAIL' : 'ok'} equal turns compared: ${same} same, ${diff} different`);
});
