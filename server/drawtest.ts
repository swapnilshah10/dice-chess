// End-to-end test of takeback requests + move history against a running server. Run: npx tsx server/takeback.ts [ws://localhost:5080/ws]
import WebSocket from 'ws';
const URL = process.argv[2] ?? 'ws://localhost:5080/ws';
type S = any;
function client(name: string) {
    const ws = new WebSocket(URL, { origin: process.env.ORIGIN ?? 'http://localhost:5090' });
    const opened = new Promise<void>(r => ws.on('open', () => r()));
    let last: S = null; const waiters: ((s: S) => boolean)[] = []; const errors: string[] = [];
    ws.on('message', d => {
        const m = JSON.parse(d.toString());
        if (m.t === 'state') { last = m.s; for (let i = waiters.length - 1; i >= 0; i--) if (waiters[i](last)) waiters.splice(i, 1); }
        if (m.t === 'error') errors.push(m.msg);
    });
    return {
        name, ws, errors,
        send: (m: object) => ws.send(JSON.stringify(m)),
        state: () => last,
        until: (f: (s: S) => boolean, ms = 5000) => new Promise<S>((res, rej) => {
            if (last && f(last)) return res(last);
            const t = setTimeout(() => rej(new Error(`${name}: timeout waiting`)), ms);
            waiters.push(s => { if (f(s)) { clearTimeout(t); res(s); return true; } return false; });
        }),
        open: () => opened,
    };
}
let fails = 0;
const check = (ok: boolean, msg: string) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const sq = (s: string) => ({ row: 8 - +s[1], col: s.charCodeAt(0) - 97 });
async function game(variant: string, time: string) {
    const a = client('A'), b = client('B');
    await a.open(); a.send({ t: 'create', variant, time });
    const s0 = await a.until(s => !!s.room);
    await b.open(); b.send({ t: 'join', room: s0.room });
    await b.until(s => s.opponentConnected);
    await a.until(s => s.opponentConnected);
    return { a, b };
}
const mv = async (c: ReturnType<typeof client>, o: ReturnType<typeof client>, f: string, t: string, promo?: string) => {
    const turn = c.state().turn;
    c.send({ t: 'move', from: sq(f), to: sq(t), promo });
    const moved = (s: S) => s.turn !== turn || s.status === 'gameover';
    await Promise.all([c.until(moved), o.until(moved)]); // both sides must have seen it before the next move
};


const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
(async () => {
    for (const variant of ['chess', 'dice']) {
        const { a, b } = await game(variant, 'none');
        a.send({ t: 'draw' }); await b.until(s => s.draw === 'white');
        check(true, variant + ': opponent sees draw offer');
        b.send({ t: 'draw_answer', ok: false });
        let s = await a.until(x => x.draw === null);
        check(s.status !== 'gameover', variant + ': declined, game goes on');
        a.send({ t: 'draw' }); await b.until(x => x.draw === 'white');
        a.send({ t: 'draw_cancel' }); await b.until(x => x.draw === null);
        check(true, variant + ': cancel works');
        b.send({ t: 'draw' }); await a.until(x => x.draw === 'black');
        a.send({ t: 'draw_answer', ok: true });
        s = await b.until(x => x.status === 'gameover');
        check(s.winner === null && s.reason === 'Draw by agreement', variant + ': accepted -> Draw by agreement');
        a.send({ t: 'resign' }); await new Promise(r => setTimeout(r, 300));
        check(a.state().reason === 'Draw by agreement', variant + ': resign after draw ignored');
    }
    {
        const { a, b } = await game('dice', 'none');
        const got: any[] = [];
        b.ws.on('message', (d: any) => { const m = JSON.parse(d.toString()); if (m.t === 'reaction') got.push(m); });
        a.send({ t: 'react', n: 2 }); a.send({ t: 'react', n: 99 }); a.send({ t: 'react', n: 'x' });
        await wait(300);
        check(got.length === 1 && got[0].n === 2 && got[0].from === 'white', 'reaction delivered once, bad indexes dropped');
        for (let i = 0; i < 10; i++) a.send({ t: 'react', n: 1 });
        await wait(300);
        check(got.length <= 5, 'reactions rate limited (' + got.length + ' total)');
    }
    console.log(fails ? 'FAILED' : 'draw tests passed'); process.exit(fails ? 1 : 0);
})();
