// npx tsx server/spectatetest.ts  (starts its own server on :5097, no database)
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
const PORT = 5097;
type Sock = WebSocket & { log: any[]; seen: number };
const open = () => new Promise<Sock>(r => { const w = new WebSocket(`ws://127.0.0.1:${PORT}/ws`) as Sock; w.log = []; w.seen = 0; w.on('message', d => w.log.push(JSON.parse(d.toString()))); w.on('open', () => r(w)); });
// Looks through everything received so far (so back-to-back messages are never missed), consuming up to the match.
const waitFor = (w: Sock, ok: (m: any) => boolean, ms = 3000) => new Promise<any>((res, rej) => {
    const t0 = Date.now();
    const tick = () => {
        while (w.seen < w.log.length) { const m = w.log[w.seen++]; if (ok(m)) return res(m); }
        if (Date.now() - t0 > ms) return rej(new Error('timeout'));
        setTimeout(tick, 20);
    };
    tick();
});
const send = (w: WebSocket, m: object) => w.send(JSON.stringify(m));
const child = spawn('npx', ['tsx', 'server/index.ts'], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', DATABASE_URL: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
child.stdout.on('error', () => {});
const fail = (m: string) => { console.error('FAIL', m); child.kill(); process.exit(1); };
child.stdout.on('data', async d => {
    if (!String(d).includes('dice-chess server on')) return;
    try {
        const a = await open(); send(a, { t: 'create', variant: 'chess' });
        const ja = await waitFor(a, m => m.t === 'joined');
        const st = await waitFor(a, m => m.t === 'state');
        const watchId = st.s.watchId;
        if (!watchId || watchId === ja.room) fail('watchId must exist and differ from the room code');
        const b = await open(); send(b, { t: 'join', room: ja.room });
        await waitFor(b, m => m.t === 'joined');
        const bad = await open(); send(bad, { t: 'watch', id: ja.room });  // room code must NOT work as a watch id
        if ((await waitFor(bad, m => m.t === 'error')).code !== 'no_room') fail('room code accepted as watch id');
        const w = await open(); send(w, { t: 'watch', id: watchId });
        await waitFor(w, m => m.t === 'watching');
        const s0 = (await waitFor(w, m => m.t === 'state')).s;
        if (!s0.spectator || s0.canMove || s0.watchId !== null || s0.room === ja.room) fail('spectator snapshot leaks or is interactive: ' + JSON.stringify({ sp: s0.spectator, cm: s0.canMove, wid: s0.watchId, room: s0.room }));
        const pa = (await waitFor(a, m => m.t === 'state' && m.s.watchers === 1)).s;
        if (pa.watchers !== 1) fail('players not told about spectator');
        send(a, { t: 'move', from: { row: 6, col: 4 }, to: { row: 4, col: 4 } });
        const s1 = (await waitFor(w, m => m.t === 'state' && m.s.moves.length === 1)).s;
        if (s1.board[4][4]?.type !== 'pawn') fail('spectator did not see the move');
        send(w, { t: 'move', from: { row: 1, col: 4 }, to: { row: 3, col: 4 } });  // spectator tries to play black
        await waitFor(w, m => m.t === 'error');
        send(w, { t: 'resign' });
        await new Promise(r => setTimeout(r, 400));
        send(b, { t: 'move', from: { row: 1, col: 4 }, to: { row: 3, col: 4 } });
        const s2 = (await waitFor(w, m => m.t === 'state' && m.s.moves.length === 2)).s;
        if (s2.status === 'gameover') fail('spectator resigned the game');
        w.close();
        const pb = (await waitFor(a, m => m.t === 'state' && m.s.watchers === 0)).s;
        console.log('SPECTATE OK', pb.watchers);
        child.kill(); process.exit(0);
    } catch (e) { fail(String(e)); }
});
