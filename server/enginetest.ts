// Stockfish in the player's browser: the server's side of it, with fake browsers and a stub for the server's own Stockfish.
// Starts its own servers, needs no database. Usage: npx tsx server/enginetest.ts
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import WebSocket from 'ws';
import { legalMoves } from '../src/lib/chessRules';
import type { RoomSnapshot } from '../src/lib/protocol';

const PORT = 5297, SF = 5298, ANSWER_MS = 1200;
let asked = 0; // questions that reached the server's Stockfish
// The stub always picks the first move; the fake browsers pick the last. So the move shows who chose it.
createServer((req, res) => { let b = ''; req.on('data', c => { b += c; }); req.on('end', () => { asked++; res.end(JSON.stringify({ best: JSON.parse(b).moves[0], score: null })); }); }).listen(SF, '127.0.0.1');
const srv = spawn(process.execPath, ['--import', 'tsx', 'server/index.ts'], { env: { ...process.env, PORT: String(PORT), DATABASE_URL: '', ALLOWED_ORIGINS: '', STOCKFISH_URL: `http://127.0.0.1:${SF}`, ENGINE_ANSWER_MS: String(ANSWER_MS) }, stdio: ['ignore', 'pipe', 'inherit'] });
const stop = (code: number): never => { srv.kill(); process.exit(code); };
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
let bad = 0;
const ok = (name: string, v: boolean, extra: unknown = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', name, v ? '' : extra); };
let ip = 1;

class Player {
    ws: WebSocket; s: RoomSnapshot | null = null; joined: any = null; thinks: any[] = []; errors: string[] = []; joins = 0;
    constructor(address = `10.0.${ip >> 8}.${ip++ & 255}`) {
        this.ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`, { headers: { 'cf-connecting-ip': address } });
        this.ws.on('message', d => { const m = JSON.parse(d.toString()); if (m.t === 'state') this.s = m.s; if (m.t === 'joined') { this.joined = m; this.joins++; } if (m.t === 'think') this.thinks.push(m); if (m.t === 'error') this.errors.push(m.msg); });
    }
    send(m: unknown) { this.ws.send(JSON.stringify(m)); }
    async open(hello?: unknown) { if (this.ws.readyState !== WebSocket.OPEN) await new Promise(r => this.ws.once('open', r)); if (hello) { this.send(hello); await until(() => this.joined || this.errors.length); } return this; }
    n() { return this.s?.moves.length ?? 0; }
    /** Plays the i-th legal move (normal chess). */
    move(i = 0) { const s = this.s!; const m = legalMoves({ board: s.board, turn: s.turn, castling: s.castling, ep: s.ep, halfmove: s.halfmove })[i]; this.send({ t: 'move', from: m.from, to: m.to }); }
}
async function until(f: () => unknown, ms = 4000) { const end = Date.now() + ms; while (!f()) { if (Date.now() > end) return false; await sleep(10); } return true; }
const sq = (p: { row: number; col: number }) => 'abcdefgh'[p.col] + (8 - p.row);
const played = (p: Player, i: number) => { const m = p.s!.moves[i]; return sq(m.f!) + sq(m.t!); };
const game = async (extra = {}) => { const p = await new Player().open({ t: 'create', variant: 'chess', bot: 'hard', ...extra }); await until(() => p.s); return p; };
const last = (t: any) => t.moves[t.moves.length - 1];

const tests: Record<string, () => Promise<void>> = {
    async offers() {
        for (const [name, hello, want] of [['hard', { bot: 'hard' }, true], ['easy dice', { bot: 'easy', variant: 'dice' }, true], ['beginner', { bot: 'beginner' }, undefined], ['friend game', {}, undefined], ['daily', { daily: true }, undefined]] as const) {
            const p = await new Player().open({ t: 'create', ...hello });
            ok(`offer: ${name}`, p.joined?.engine === want, p.joined);
        }
        const d = await new Player().open({ t: 'create', daily: true });
        d.send({ t: 'engine', ok: true }); await until(() => d.s?.status === 'rolling'); d.send({ t: 'roll' }); await until(() => d.s?.status === 'moving');
        await sleep(300); ok('daily never asks the browser', d.thinks.length === 0);
        const x = await new Player().open(); x.send({ t: 'engine', ok: true }); x.send({ t: 'engine_move', id: 1, best: null }); await sleep(200);
        ok('engine messages outside a game are ignored silently', x.errors.length === 0, x.errors);
    },
    async browserPlays() {
        const p = await game(); p.send({ t: 'engine', ok: true });
        for (let i = 0; i < 3; i++) {
            p.move(i); ok(`browser is asked, move ${i + 1}`, await until(() => p.thinks.length === i + 1));
            p.send({ t: 'engine_move', id: p.thinks[i].id, best: last(p.thinks[i]) });
            ok(`its move is played, move ${i + 1}`, await until(() => p.n() === 2 * i + 2) && played(p, 2 * i + 1) === last(p.thinks[i]).slice(0, 4));
        }
    },
    async nonsense() {
        const p = await game(); p.send({ t: 'engine', ok: true }); p.move();
        await until(() => p.thinks.length === 1);
        p.send({ t: 'engine_move', id: 999, best: 'a1a8' }); p.send({ t: 'engine_move', id: { x: 1 }, best: {} }); await sleep(100);
        ok('wrong ids are ignored', p.n() === 1);
        p.send({ t: 'engine_move', id: p.thinks[0].id, best: 'a1a8' });
        ok('illegal move: the server plays instead', await until(() => p.n() === 2) && played(p, 1) === p.thinks[0].moves[0].slice(0, 4));
        p.move(); await until(() => p.thinks.length === 2); p.send({ t: 'engine_move', id: p.thinks[1].id, best: ['x'] }); await until(() => p.n() === 4);
        p.move(); ok('after 2 failures the server plays on', await until(() => p.n() === 6) && p.thinks.length === 2, p.thinks.length);
        p.send({ t: 'resign' }); await until(() => p.s!.status === 'gameover'); p.send({ t: 'rematch' });
        ok('rematch offers it again', await until(() => p.joins === 2) && p.joined.engine === true && p.joined.color === 'black'); p.send({ t: 'engine', ok: true });
        ok('rematch asks the browser again (computer is White)', await until(() => p.thinks.length === 3));
        p.send({ t: 'engine_move', id: p.thinks[2].id, best: last(p.thinks[2]) }); ok('and plays its move', await until(() => p.n() === 1) && played(p, 0) === last(p.thinks[2]).slice(0, 4));
    },
    async silence() {
        const p = await game(); p.send({ t: 'engine', ok: true }); p.move(); await until(() => p.thinks.length === 1); const t = Date.now();
        ok('no answer: the server plays after the time limit', await until(() => p.n() === 2) && Date.now() - t >= ANSWER_MS - 50, Date.now() - t);
        p.send({ t: 'engine_move', id: p.thinks[0].id, best: last(p.thinks[0]) }); await sleep(150); ok('a late answer changes nothing', p.n() === 2 && p.errors.length === 0, p.errors);
    },
    async breaks() {
        const p = await game(); p.send({ t: 'engine', ok: true }); p.move(); await until(() => p.thinks.length === 1); const t = Date.now(); p.send({ t: 'engine', ok: false });
        ok('engine broke: the server plays at once', await until(() => p.n() === 2) && Date.now() - t < 500, Date.now() - t);
        p.move(); ok('and keeps playing', await until(() => p.n() === 4) && p.thinks.length === 1);
    },
    async noMove() {
        const p = await game(); p.send({ t: 'engine', ok: true });
        for (let i = 0; i < 3; i++) { p.move(); await until(() => p.thinks.length === i + 1); p.send({ t: 'engine_move', id: p.thinks[i].id, best: null }); await until(() => p.n() === 2 * i + 2); }
        ok('"no move" gives the simple move and is not a failure', p.n() === 6 && p.thinks.length === 3, [p.n(), p.thinks.length]);
    },
    async reconnect() {
        const p = await game(); p.send({ t: 'engine', ok: true }); p.move(); await until(() => p.thinks.length === 1); p.ws.close(); await sleep(150);
        const q = await new Player().open({ t: 'join', room: p.joined.room, token: p.joined.token });
        ok('rejoin offers it again', q.joined?.engine === true); ok('the computer still answers', await until(() => q.n() === 2)); ok('by the server, until the new page is ready', q.thinks.length === 0);
        q.send({ t: 'engine', ok: true }); q.move(); ok('then the browser again', await until(() => q.thinks.length === 1));
        const r = await new Player().open({ t: 'join', room: p.joined.room, token: p.joined.token }); // second tab takes the seat in the middle of a search
        const t = Date.now(); ok('seat taken over in mid-search: no waiting', await until(() => r.n() === 4) && Date.now() - t < 1000, [r.n(), Date.now() - t]);
    },
    async takeback() {
        const p = await game(); p.send({ t: 'engine', ok: true }); p.move(0); await until(() => p.thinks.length === 1);
        p.send({ t: 'takeback' }); ok('takeback in mid-search is accepted', await until(() => p.n() === 0, 1100));
        p.move(5); ok('the new position is asked', await until(() => p.thinks.length === 2) && p.thinks[1].fen !== p.thinks[0].fen);
        p.send({ t: 'engine_move', id: p.thinks[0].id, best: p.thinks[0].moves[0] }); await sleep(150); ok('the old answer is not played', p.n() === 1);
        p.send({ t: 'engine_move', id: p.thinks[1].id, best: last(p.thinks[1]) }); ok('the new one is', await until(() => p.n() === 2) && played(p, 1) === last(p.thinks[1]).slice(0, 4));
        await sleep(ANSWER_MS); ok('only one computer move', p.n() === 2);
    },
    async watcher() {
        const p = await game(); p.send({ t: 'engine', ok: true }); p.move(); await until(() => p.thinks.length === 1);
        const w = await new Player().open(); w.send({ t: 'watch', id: p.s!.watchId }); await until(() => w.s); w.ws.close(); await sleep(ANSWER_MS - 300 > 0 ? 850 : 0);
        ok('people coming and going do not start a second search', p.thinks.length === 1); ok('spectators get no engine work', w.thinks.length === 0);
        p.send({ t: 'engine_move', id: p.thinks[0].id, best: last(p.thinks[0]) }); ok('the move is played once', await until(() => p.n() === 2));
    },
};

(async () => {
    await new Promise<void>(r => srv.stdout.on('data', d => { if (String(d).includes('dice-chess server on')) r(); }));
    setTimeout(() => { console.error('timeout'); stop(1); }, 60_000).unref();
    const before = asked; await tests.browserPlays(); ok('the server\'s Stockfish was not used', asked === before, asked - before); delete tests.browserPlays;
    await Promise.all(Object.entries(tests).map(([n, t]) => t().catch(e => ok(n, false, e))));
    // The cap of 150 counts only games that need the server's Stockfish. Last, because it fills the server.
    const many: Player[] = []; let full = '';
    while (!full && many.length < 200) { const p = await new Player().open({ t: 'create', bot: 'hard' }); if (p.errors.length) full = p.errors[0]; else many.push(p); }
    ok('server engine cap reached', /Too many computer games/.test(full) && many.length > 120, [full, many.length]);
    const e = await new Player().open({ t: 'create', bot: 'hard', engine: true }); ok('a browser with a working engine still gets a game', !!e.joined, e.errors); e.send({ t: 'engine', ok: true });
    const d = await new Player().open({ t: 'create', daily: true, engine: true }); ok('the daily challenge does not skip the cap', !d.joined);
    many[0].send({ t: 'engine', ok: true }); await sleep(100);
    const f = await new Player().open({ t: 'create', bot: 'hard' }); ok('a game moving to the browser frees a place', !f.joined ? false : true, f.errors);
    console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); stop(bad ? 1 : 0);
})();
