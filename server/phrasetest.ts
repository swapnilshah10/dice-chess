import WebSocket from 'ws';
const URL = process.env.WS ?? 'ws://localhost:5099/ws';
const open = () => new Promise<WebSocket>(r => { const w = new WebSocket(URL, { headers: { origin: 'http://localhost:5099' } }); w.on('open', () => r(w)); });
const next = (w: WebSocket, t: string, ms = 1500) => new Promise<any>((res, rej) => {
    const to = setTimeout(() => rej(new Error('timeout ' + t)), ms);
    const h = (d: Buffer) => { const m = JSON.parse(d.toString()); if (m.t === t) { clearTimeout(to); w.off('message', h); res(m); } };
    w.on('message', h);
});
(async () => {
const a = await open(); a.send(JSON.stringify({ t: 'create' }));
const j = await next(a, 'joined');
const b = await open(); b.send(JSON.stringify({ t: 'join', room: j.room })); await next(b, 'joined');
await new Promise(r => setTimeout(r, 300));
a.send(JSON.stringify({ t: 'react', n: 9 }));
const got = await next(b, 'reaction');
if (got.n !== 9 || got.from !== j.color) throw new Error('bad reaction ' + JSON.stringify(got));
a.send(JSON.stringify({ t: 'react', n: 16 })); // out of range, must be ignored
let leaked = false; b.on('message', d => { if (JSON.parse(d.toString()).t === 'reaction') leaked = true; });
await new Promise(r => setTimeout(r, 500));
if (leaked) throw new Error('out of range phrase delivered');
console.log('phrases OK'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
