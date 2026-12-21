// Needs a Postgres: DATABASE_URL=postgres://<user>:<password>@127.0.0.1:5433/dicechess_test npx tsx server/persisttest.ts
import { spawn, type ChildProcess } from 'node:child_process';
import WebSocket from 'ws';
const PORT = 5098, URL = `ws://127.0.0.1:${PORT}/ws`;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
let child: ChildProcess;
async function start() {
    child = spawn('npx', ['tsx', 'server/index.ts'], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'inherit'] });
    await new Promise<void>(res => child.stdout!.on('data', d => { process.stdout.write(d); if (String(d).includes('dice-chess server on')) res(); }));
}
const stop = () => new Promise<void>(res => { child.on('exit', () => res()); child.kill('SIGTERM'); });
const open = () => new Promise<WebSocket>(r => { const w = new WebSocket(URL); w.on('open', () => r(w)); });
const waitFor = (w: WebSocket, ok: (m: any) => boolean, ms = 4000) => new Promise<any>((res, rej) => {
    const to = setTimeout(() => rej(new Error('timeout')), ms);
    const h = (d: Buffer) => { const m = JSON.parse(d.toString()); if (ok(m)) { clearTimeout(to); w.off('message', h); res(m); } };
    w.on('message', h);
});
const send = (w: WebSocket, m: object) => w.send(JSON.stringify(m));
const assert = (c: unknown, msg: string) => { if (!c) { console.error('FAIL', msg); child?.kill(); process.exit(1); } };

(async () => {
    await start();
    // Human game, chess variant so no dice are needed: e2-e4, e7-e5.
    const a = await open(); send(a, { t: 'create', variant: 'chess', time: '10+0' });
    const ja = await waitFor(a, m => m.t === 'joined');
    const b = await open(); send(b, { t: 'join', room: ja.room });
    const jb = await waitFor(b, m => m.t === 'joined');
    await waitFor(a, m => m.t === 'state' && m.s.opponentConnected);
    send(a, { t: 'move', from: { row: 6, col: 4 }, to: { row: 4, col: 4 } });
    await waitFor(b, m => m.t === 'state' && m.s.moves.length === 1);
    send(b, { t: 'move', from: { row: 1, col: 4 }, to: { row: 3, col: 4 } });
    await waitFor(a, m => m.t === 'state' && m.s.moves.length === 2);
    // Computer game, dice variant.
    const c = await open(); send(c, { t: 'create', variant: 'dice', bot: 'easy' });
    const jc = await waitFor(c, m => m.t === 'joined');
    await sleep(2500); // let the flush run
    a.close(); b.close(); c.close();
    await stop();
    console.log('--- restarted');
    await start();
    const a2 = await open(); send(a2, { t: 'join', room: ja.room, token: ja.token });
    const s1 = (await waitFor(a2, m => m.t === 'state')).s;
    assert(s1.you === 'white' && s1.moves.length === 2 && s1.turn === 'white', 'human game restored with seat + moves');
    assert(s1.board[4][4]?.type === 'pawn' && s1.board[3][4]?.player === 'black', 'board restored');
    assert(s1.clock && s1.clock.white > 590_000 && s1.clock.white <= 600_000, 'clock restored, downtime not charged: ' + s1.clock?.white);
    const b2 = await open(); send(b2, { t: 'join', room: ja.room, token: jb.token });
    assert((await waitFor(b2, m => m.t === 'joined')).color === 'black', 'black reclaimed seat');
    send(a2, { t: 'move', from: { row: 7, col: 6 }, to: { row: 5, col: 5 } });
    await waitFor(b2, m => m.t === 'state' && m.s.moves.length === 3);
    const c2 = await open(); send(c2, { t: 'join', room: jc.room, token: jc.token });
    const s2 = (await waitFor(c2, m => m.t === 'state')).s;
    assert(s2.bot === 'easy' && s2.you === 'white', 'bot room restored');
    send(c2, { t: 'roll' });
    await waitFor(c2, m => m.t === 'state' && m.s.dice.length === 3 && m.s.status !== 'rolling');
    console.log('PERSISTENCE OK');
    await stop(); process.exit(0);
})().catch(e => { console.error(e); child?.kill(); process.exit(1); });
