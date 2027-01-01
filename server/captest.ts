// npx tsx server/captest.ts   The caps (500 computer games, 150 of them with Stockfish) count only games someone is playing (own server on :5089, one fake IP per player).
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
const PORT = 5089, sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const child = spawn('npx', ['tsx', 'server/index.ts'], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', DATABASE_URL: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
let n = 0;
const create = (bot = 'beginner') => new Promise<{ w: WebSocket; r: string }>(res => {
    n++; const w = new WebSocket(`ws://127.0.0.1:${PORT}/ws`, { headers: { 'cf-connecting-ip': `10.0.${n >> 8}.${n & 255}` } });
    w.on('open', () => w.send(JSON.stringify({ t: 'create', bot })));
    w.on('message', d => { const m = JSON.parse(d.toString()); if (m.t === 'joined' || m.t === 'error') res({ w, r: m.t === 'joined' ? 'ok' : m.msg }); });
});
const done = (ok: boolean, m: string) => { console.log(ok ? 'CAP OK' : 'FAIL', m); child.kill(); process.exit(ok ? 0 : 1); };
child.stdout.on('data', async d => {
    if (!String(d).includes('dice-chess server on')) return;
    for (let i = 0; i < 1000; i++) { const c = await create(); if (c.r !== 'ok') return done(false, `left game ${i + 1} refused: ${c.r}`); c.w.close(); if (i % 20 === 19) await sleep(20); }
    await sleep(300);
    const sf = await Promise.all(Array.from({ length: 150 }, () => create('easy'))), sfExtra = await create('hard');
    if (!sf.every(c => c.r === 'ok') || !/Too many computer games/.test(sfExtra.r)) return done(false, `stockfish cap: ${sf.filter(c => c.r === 'ok').length} live, next: ${sfExtra.r}`);
    const live = [...sf, ...await Promise.all(Array.from({ length: 350 }, () => create()))], extra = await create();
    done(live.every(c => c.r === 'ok') && /Too many computer games/.test(extra.r), `1000 left games, then ${live.filter(c => c.r === 'ok').length} live, next: ${extra.r}`);
});
