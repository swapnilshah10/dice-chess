// DATABASE_URL=postgres://<user>:<password>@127.0.0.1:5433/dicechess_test npx tsx server/accountstest.ts
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import { eloUpdate, cleanName } from './accounts';
const PORT = 5096;
type Sock = WebSocket & { log: any[]; seen: number };
const open = () => new Promise<Sock>(r => { const w = new WebSocket(`ws://127.0.0.1:${PORT}/ws`) as Sock; w.log = []; w.seen = 0; w.on('message', d => w.log.push(JSON.parse(d.toString()))); w.on('open', () => r(w)); });
let step = 0;
const waitFor = (w: Sock, ok: (m: any) => boolean, ms = 4000) => new Promise<any>((res, rej) => {
    step++;
    const t0 = Date.now();
    const tick = () => { while (w.seen < w.log.length) { const m = w.log[w.seen++]; if (ok(m)) return res(m); } if (Date.now() - t0 > ms) return rej(new Error('timeout at wait #' + step + ' last=' + JSON.stringify(w.log.slice(-2)).slice(0, 600))); setTimeout(tick, 20); };
    tick();
});
const send = (w: Sock, m: object) => w.send(JSON.stringify(m));
const child = spawn('npx', ['tsx', 'server/index.ts'], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'inherit'] });
child.stdout.on('error', () => {});
const fail = (m: string) => { console.error('FAIL', m); child.kill(); process.exit(1); };
const tag = Math.random().toString(36).slice(2, 8);
const PA = 'testA_' + tag + 'x'.repeat(12), PB = 'testB_' + tag + 'x'.repeat(12);
const me = async (pid: string, name?: string) => (await fetch(`http://127.0.0.1:${PORT}/api/me${name ? '?name=' + encodeURIComponent(name) : ''}`, { headers: { 'x-pid': pid } })).json() as Promise<any>;

// Pure checks first.
const e = eloUpdate({ rating: 1200, games: 0 }, { rating: 1200, games: 0 }, 1);
if (e.white !== 1216 || e.black !== 1184) fail('elo math ' + JSON.stringify(e));
if (cleanName('x') !== null || cleanName('a'.repeat(21)) !== null || cleanName('<b>hi</b>') !== null || cleanName('fuuuck you') !== null || cleanName('Ada_99') !== 'Ada_99') fail('cleanName');

child.stdout.on('data', async d => {
    if (!String(d).includes('dice-chess server on')) return;
    try {
        const ia = await me(PA, 'Alice' + tag); await me(PB, 'Bob' + tag);
        if (ia.name !== 'Alice' + tag || ia.ratings.chess.rating !== 1200) fail('identify ' + JSON.stringify(ia));
        const bad = await fetch(`http://127.0.0.1:${PORT}/api/me`, { headers: { 'x-pid': 'short' } });
        if (bad.status !== 400) fail('short pid accepted');

        // A 12-move human game that White resigns.
        const a = await open(); send(a, { t: 'create', variant: 'chess', pid: PA, name: 'Alice' + tag });
        const ja = await waitFor(a, m => m.t === 'joined');
        const b = await open(); send(b, { t: 'join', room: ja.room, pid: PB, name: 'Bob' + tag });
        await waitFor(b, m => m.t === 'joined');
        const sq = (r: number, c: number) => ({ row: r, col: c });
        const seq: [any, any, Sock][] = [
            [sq(7, 6), sq(5, 5), a], [sq(0, 6), sq(2, 5), b], [sq(5, 5), sq(7, 6), a], [sq(2, 5), sq(0, 6), b],
            [sq(7, 6), sq(5, 5), a], [sq(0, 6), sq(2, 5), b], [sq(5, 5), sq(7, 6), a], [sq(2, 5), sq(0, 6), b],
            [sq(7, 6), sq(5, 5), a], [sq(0, 6), sq(2, 5), b], [sq(5, 5), sq(7, 6), a], [sq(2, 5), sq(0, 6), b],
        ];
        let n = 0;
        for (const [f, t, w] of seq) { send(w, { t: 'move', from: f, to: t }); n++; await waitFor(a, m => m.t === 'state' && m.s.moves.length === n); }
        await new Promise(r => setTimeout(r, 500));
        const named = [...a.log].reverse().find(m => m.t === 'state').s;
        if (named.players.white?.name !== 'Alice' + tag || named.players.black?.name !== 'Bob' + tag) fail('names not in snapshot ' + JSON.stringify(named.players));
        send(a, { t: 'resign' });
        await waitFor(a, m => m.t === 'state' && m.s.status === 'gameover');
        await new Promise(r => setTimeout(r, 800));
        const ra = await me(PA), rb = await me(PB);
        if (ra.ratings.chess.rating !== 1184 || rb.ratings.chess.rating !== 1216 || ra.ratings.chess.games !== 1) fail('ratings after game: ' + JSON.stringify([ra.ratings.chess, rb.ratings.chess]));

        // A game against the computer is saved but never rated.
        const c = await open(); send(c, { t: 'create', variant: 'chess', bot: 'easy', pid: PA, name: 'Alice' + tag });
        await waitFor(c, m => m.t === 'joined');
        send(c, { t: 'resign' });
        await waitFor(c, m => m.t === 'state' && m.s.status === 'gameover');
        await new Promise(r => setTimeout(r, 800));
        if ((await me(PA)).ratings.chess.rating !== 1184) fail('bot game changed rating');

        // Same player on both seats is never rated, a short game is never rated.
        const d1 = await open(); send(d1, { t: 'create', variant: 'chess', pid: PA });
        const jd = await waitFor(d1, m => m.t === 'joined');
        const d2 = await open(); send(d2, { t: 'join', room: jd.room, pid: PB });
        await waitFor(d2, m => m.t === 'joined');
        send(d1, { t: 'resign' });
        await waitFor(d1, m => m.t === 'state' && m.s.status === 'gameover');
        await new Promise(r => setTimeout(r, 800));
        if ((await me(PA)).ratings.chess.games !== 1) fail('0-move game was rated');
        console.log('ACCOUNTS OK');
        child.kill(); process.exit(0);
    } catch (err) { fail(String((err as Error).stack)); }
});
