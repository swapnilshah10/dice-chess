// DATABASE_URL=postgres://<user>:<password>@127.0.0.1:5433/dicechess_test npx tsx server/dailytest.ts   (starts its own TEST_MODE server on :5095)
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
const PORT = 5095;
type Sock = WebSocket & { log: any[]; seen: number };
const open = () => new Promise<Sock>(r => { const w = new WebSocket(`ws://127.0.0.1:${PORT}/ws`) as Sock; w.log = []; w.seen = 0; w.on('message', d => w.log.push(JSON.parse(d.toString()))); w.on('open', () => r(w)); });
const waitFor = (w: Sock, ok: (m: any) => boolean, ms = 6000) => new Promise<any>((res, rej) => {
    const t0 = Date.now();
    const tick = () => { while (w.seen < w.log.length) { const m = w.log[w.seen++]; if (ok(m)) return res(m); } if (Date.now() - t0 > ms) return rej(new Error('timeout ' + JSON.stringify(w.log.slice(-1)).slice(0, 300))); setTimeout(tick, 20); };
    tick();
});
const send = (w: Sock, m: object) => w.send(JSON.stringify(m));
const child = spawn('npx', ['tsx', 'server/index.ts'], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', TEST_MODE: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
child.stdout.on('error', () => {});
const fail = (m: string) => { console.error('FAIL', m); child.kill(); process.exit(1); };
const tag = Math.random().toString(36).slice(2, 8), PID = 'daily_' + tag + 'x'.repeat(14);
const api = async (p: string) => (await fetch(`http://127.0.0.1:${PORT}${p}`, { headers: { 'x-pid': PID } })).json() as Promise<any>;

child.stdout.on('data', async d => {
    if (!String(d).includes('dice-chess server on')) return;
    try {
        // Same dice for everyone: first roll of two separate daily rooms must match.
        const firstRoll = async () => {
            const w = await open(); send(w, { t: 'create', daily: true, pid: PID, name: 'Dana' + tag });
            await waitFor(w, m => m.t === 'joined');
            send(w, { t: 'roll' });
            const s = (await waitFor(w, m => m.t === 'state' && m.s.dice.length === 3)).s;
            if (s.daily === null || s.bot !== 'normal' || s.variant !== 'dice') fail('daily room settings ' + JSON.stringify([s.daily, s.bot, s.variant]));
            return { w, dice: s.dice.join(','), s };
        };
        const r1 = await firstRoll(); r1.w.send(JSON.stringify({ t: 'resign' }));
        await waitFor(r1.w, m => m.t === 'state' && m.s.status === 'gameover');
        const r2 = await firstRoll();
        if (r1.dice !== r2.dice) fail(`dice differ: ${r1.dice} vs ${r2.dice}`);
        // Rematch is disabled in daily rooms.
        // Win: capture the black king with the rook (test position), possibly after some king shuffles while the dice allow no rook.
        let s = r2.s, tries = 0;
        while (s.status !== 'gameover' && tries++ < 12) {
            if (s.dice.includes('rook') && s.canMove) { send(r2.w, { t: 'move', from: { row: 0, col: 7 }, to: { row: 0, col: 0 } }); }
            else if (s.canMove) { send(r2.w, { t: 'move', from: { row: 7, col: 4 }, to: { row: 7, col: tries % 2 ? 3 : 4 } }); }
            else send(r2.w, { t: 'skip' });
            await new Promise(r => setTimeout(r, 1200));
            s = [...r2.w.log].reverse().find(m => m.t === 'state').s;
            if (s.status === 'rolling' && s.turn === 'white') { send(r2.w, { t: 'roll' }); await new Promise(r => setTimeout(r, 300)); s = [...r2.w.log].reverse().find(m => m.t === 'state').s; }
        }
        if (s.status !== 'gameover' || s.winner !== 'white') fail('could not win the test position: ' + JSON.stringify([s.status, s.winner, s.dice, s.turn]));
        await new Promise(r => setTimeout(r, 800));
        const day = await api('/api/daily');
        const me = day.top.find((x: any) => x.you);
        if (!me || me.name !== 'Dana' + tag || !day.mine || day.mine.moves < 1) fail('daily result not recorded ' + JSON.stringify(day));
        console.log('DAILY OK', JSON.stringify({ day: day.day, moves: day.mine.moves }));
        child.kill(); process.exit(0);
    } catch (err) { fail(String((err as Error).stack)); }
});
