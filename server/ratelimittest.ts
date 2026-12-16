// E2E for per-IP limits. Run: PORT=5099 npx tsx server/index.ts & PORT=5099 npx tsx server/ratelimittest.ts
import WebSocket from 'ws';
import assert from 'node:assert/strict';
import { LIMITS } from './limits';

const URL = `ws://127.0.0.1:${process.env.PORT ?? 5099}/ws`;
const open = (ip: string) => new Promise<WebSocket>((res, rej) => {
    const ws = new WebSocket(URL, { headers: { 'cf-connecting-ip': ip } });
    ws.once('open', () => res(ws));
    ws.once('unexpected-response', (_q, r) => rej(new Error(`http ${r.statusCode}`)));
    ws.once('error', rej);
});
const next = (ws: WebSocket) => new Promise<{ t: string; code?: string }>(r => ws.once('message', d => r(JSON.parse(d.toString()))));
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

(async () => {
    // 1. concurrent sockets per IP
    const socks: WebSocket[] = [];
    for (let i = 0; i < LIMITS.socketsPerIp; i++) socks.push(await open('10.0.0.1'));
    const extra = await open('10.0.0.1');
    const closed = await new Promise<number>(r => extra.once('close', c => r(c)));
    assert.equal(closed, 1013, 'socket over the per-IP cap is closed with 1013');
    const other = await open('10.0.0.2'); other.close();       // other IP unaffected
    socks.forEach(s => s.close()); await sleep(200);

    // 2. rooms owned per IP (fresh IP, one socket creating then needing a second socket since one socket = one room)
    let refused = 0, made = 0;
    for (let i = 0; i < LIMITS.openRoomsPerIp + 2; i++) {
        const ws = await open('10.0.0.3');
        ws.send(JSON.stringify({ t: 'create', variant: 'dice' }));
        const m = await next(ws);
        if (m.t === 'error') refused++; else made++;
    }
    assert.equal(made, LIMITS.openRoomsPerIp, 'rooms up to the cap');
    assert.equal(refused, 2, 'rooms over the cap are refused');

    // 3. join guessing
    const g = await open('10.0.0.4'); let busy = 0;
    for (let i = 0; i < LIMITS.joinsPerMin + 5; i++) {
        g.send(JSON.stringify({ t: 'join', room: 'ZZZZZZ' }));
        const m = await next(g);
        if (m.code === 'busy') busy++;
    }
    assert.equal(busy, 5, 'join attempts over budget are refused');
    console.log('ratelimit e2e ok');
    process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
