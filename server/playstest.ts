// DATABASE_URL=<throwaway database> npx tsx server/playstest.ts   Checks the plays table, source labels, beginner bot and rematch ids (own TEST_MODE server on :5094).
import { spawn, type ChildProcess } from 'node:child_process';
import WebSocket from 'ws';
import { pool } from './db';
import { hashPid } from './accounts';
import { sourceOf } from './source';
const PORT = 5094, tag = Math.random().toString(36).slice(2, 8);
type Sock = WebSocket & { log: any[] };
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
let child: ChildProcess;
const assert = (c: unknown, m: string) => { if (!c) { console.error('FAIL', m); child?.kill(); process.exit(1); } console.log('ok  ', m); };
const start = () => new Promise<void>(res => {
    child = spawn('npx', ['tsx', 'server/index.ts'], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', TEST_MODE: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
    child.stdout!.on('data', d => { if (String(d).includes('dice-chess server on')) res(); });
});
const stop = () => new Promise<void>(res => { child.on('exit', () => res()); child.kill('SIGTERM'); });
const open = (origin?: string) => new Promise<Sock>(r => { const w = new WebSocket(`ws://127.0.0.1:${PORT}/ws`, origin ? { origin } : {}) as Sock; w.log = []; w.on('message', d => w.log.push(JSON.parse(d.toString()))); w.on('open', () => r(w)); });
const send = (w: Sock, m: object) => w.send(JSON.stringify(m));
const state = (w: Sock) => [...w.log].reverse().find(m => m.t === 'state')?.s;
const until = async (ok: () => unknown, what: string, ms = 8000) => { const t = Date.now(); while (!ok()) { if (Date.now() - t > ms) assert(false, 'timeout: ' + what); await sleep(20); } };
const rows = async (pid: string) => (await pool!.query('SELECT * FROM plays WHERE pid = $1 ORDER BY started_at', [hashPid(pid)])).rows;

(async () => {
    assert(sourceOf('https://item-cdn.y8.com', undefined) === 'y8' && sourceOf('https://x.poki-gdn.com', 'a.com') === 'poki' && sourceOf('https://games.crazygames.com', undefined) === 'crazygames', 'portal origins');
    assert(sourceOf('https://dicechess.silentkillerop.me', 'html-classic.itch.zone') === 'itch' && sourceOf('https://dicechess.silentkillerop.me', 'Blog.Example.org') === 'blog.example.org', 'embed hosts');
    assert(sourceOf('https://evily8.com', undefined) === 'site' && sourceOf(undefined, "x'; DROP TABLE plays") === 'site' && sourceOf('junk', { a: 1 }) === 'site' && sourceOf('', 'a.'.repeat(60) + 'com') === 'site', 'bad values fall back to site');
    await start();
    // Finished beginner game from Y8, then a rematch that is left unfinished.
    const P1 = 'plays1_' + tag + 'x'.repeat(14), a = await open('https://item-cdn.y8.com');
    send(a, { t: 'create', variant: 'dice', bot: 'beginner', pid: P1 });
    await until(() => state(a), 'state');
    assert(state(a).bot === 'beginner' && state(a).players.black.name === 'Computer (beginner)', 'beginner room');
    let king = 4;
    for (let i = 0; i < 60 && state(a).status !== 'gameover'; i++) {
        await until(() => state(a).status === 'gameover' || state(a).turn === 'white', 'my turn');
        let s = state(a);
        if (s.status === 'rolling') { send(a, { t: 'roll' }); await until(() => state(a).status !== 'rolling', 'roll'); s = state(a); }
        if (s.status === 'gameover') break;
        const n = s.moves.length;
        let bk: any = null, rook: any = null;
        s.board.forEach((r: any[], row: number) => r.forEach((p, col) => { if (p?.type === 'king' && p.player === 'black') bk = { row, col }; if (p?.type === 'rook' && p.player === 'white') rook = { row, col }; }));
        if (!s.canMove) send(a, { t: 'skip' });
        else if (s.dice.includes('rook') && rook && rook.row === bk.row) send(a, { t: 'move', from: rook, to: bk });
        else if (s.dice.includes('king')) { const to = king === 4 ? 5 : 4; send(a, { t: 'move', from: { row: 7, col: king }, to: { row: 7, col: to } }); king = to; }
        else send(a, { t: 'move', from: rook, to: rook.row === 0 ? { row: 0, col: rook.col === 7 ? 6 : 7 } : { row: bk.row, col: rook.col } });
        await until(() => state(a).moves.length !== n || state(a).status === 'gameover', 'move applied');
    }
    const over = state(a);
    assert(over.status === 'gameover', 'beginner game finished');
    await until(() => state(a).rematchVotes === 1, 'bot accepts a rematch');
    send(a, { t: 'rematch' });
    await until(() => state(a).status !== 'gameover', 'rematch started');
    // Left after one roll, from an embed on itch.
    const P2 = 'plays2_' + tag + 'x'.repeat(14), b = await open('https://dicechess.silentkillerop.me');
    send(b, { t: 'create', variant: 'chess', bot: 'beginner', embed: 'html-classic.itch.zone', pid: P2 });
    await until(() => state(b), 'state');
    send(b, { t: 'move', from: { row: 6, col: 4 }, to: { row: 4, col: 4 } });
    await until(() => state(b).moves.length === 2, 'beginner replies in normal chess');
    b.close();
    // Friend game nobody joined.
    const P3 = 'plays3_' + tag + 'x'.repeat(14), c = await open();
    send(c, { t: 'create', variant: 'dice', pid: P3 }); await until(() => state(c), 'state');
    await sleep(3000);
    const r1 = await rows(P1), r2 = await rows(P2), r3 = await rows(P3);
    assert(r1.length === 2 && r1[0].source === 'y8' && r1[0].finished && r1[0].won === (over.winner === 'white') && r1[0].reason === over.reason && r1[0].moves === over.moves.length, 'finished game row: ' + JSON.stringify([over.winner, r1[0]?.won, r1[0]?.moves]));
    assert(!r1[1].finished && r1[1].won === null, 'rematch has its own unfinished row');
    assert(r2.length === 1 && r2[0].source === 'itch' && r2[0].moves === 2 && !r2[0].finished && r2[0].variant === 'chess', 'abandoned game row');
    assert(r3.length === 1 && !r3[0].joined && r3[0].bot === null && r3[0].source === 'site', 'friend game nobody joined');
    await stop(); await start(); await stop(); // restored rooms keep their play id
    assert((await rows(P1)).length === 2 && (await rows(P2)).length === 1, 'no duplicate rows after a restart');
    console.log('PLAYS OK'); process.exit(0);
})().catch(e => { console.error(e); child?.kill(); process.exit(1); });
