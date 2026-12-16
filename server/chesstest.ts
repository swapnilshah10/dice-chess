// End-to-end test of normal chess + clocks against a running server. Run: npx tsx server/chesstest.ts [ws://localhost:5080/ws]
import WebSocket from 'ws';
const URL = process.argv[2] ?? 'ws://localhost:5080/ws';
type S = any;
function client(name: string) {
    const ws = new WebSocket(URL, { origin: 'http://localhost:5080' });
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

(async () => {
    // 1. Scholar's mate, no clock
    {
        const { a, b } = await game('chess', 'none');
        check(a.state().variant === 'chess' && a.state().status === 'moving' && a.state().clock === null, 'chess room: status moving, no clock');
        a.send({ t: 'roll' }); await new Promise(r => setTimeout(r, 200));
        check(a.errors.some(e => /No dice/.test(e)), 'roll refused in chess');
        b.send({ t: 'move', from: sq('e7'), to: sq('e5') }); await new Promise(r => setTimeout(r, 200));
        check(b.errors.some(e => /Not your turn/.test(e)), 'black cannot move first');
        a.send({ t: 'move', from: sq('e2'), to: sq('e5') }); await new Promise(r => setTimeout(r, 200));
        check(a.errors.some(e => /Illegal/.test(e)), 'illegal pawn jump refused');
        await mv(a, b, 'e2', 'e4'); await mv(b, a, 'e7', 'e5'); await mv(a, b, 'd1', 'h5'); await mv(b, a, 'b8', 'c6');
        await mv(a, b, 'f1', 'c4'); await mv(b, a, 'g8', 'f6'); await mv(a, b, 'h5', 'f7');
        check(a.state().status === 'moving', 'check is not enforced: game goes on after Qxf7+');
        await mv(b, a, 'a7', 'a6'); // black ignores the check
        await mv(a, b, 'f7', 'e8');
        const s = await a.until(x => x.status === 'gameover');
        check(s.winner === 'white' && s.reason === 'King captured', `king capture ends the game: ${s.winner} ${s.reason}`);
        a.ws.close(); b.ws.close();
    }
    // 2. Castling + increment + resign (3+2)
    {
        const { a, b } = await game('chess', '3+2');
        check(!!a.state().clock && a.state().clock.active === 'white', 'clock running for white after both joined');
        await mv(a, b, 'e2', 'e4'); await mv(b, a, 'e7', 'e5'); await mv(a, b, 'g1', 'f3'); await mv(b, a, 'b8', 'c6');
        await mv(a, b, 'f1', 'c4'); await mv(b, a, 'g8', 'f6');
        const c = a.state().clock;
        check(c.white > 183_000 && c.white <= 186_000, `white clock = 180s + 3 moves x 2s increment, minus think time (${c.white}ms)`);
        check(c.active === 'white', 'white to move, clock on white');
        await mv(a, b, 'e1', 'g1'); // castle kingside
        const s = a.state();
        check(s.board[7][6]?.type === 'king' && s.board[7][5]?.type === 'rook' && !s.board[7][7], 'castling moved king and rook');
        b.send({ t: 'resign' });
        const e = await a.until(x => x.status === 'gameover');
        check(e.winner === 'white' && e.reason === 'Resignation', `resign: ${e.winner} ${e.reason}`);
        a.ws.close(); b.ws.close();
    }
    // 3. Flag fall (1+0): white never moves
    {
        const { a, b } = await game('chess', '1+0');
        const t0 = Date.now();
        const s = await a.until(x => x.status === 'gameover', 70_000);
        check(s.winner === 'black' && s.reason === 'Timeout' && Date.now() - t0 > 58_000, `timeout: ${s.winner} ${s.reason} after ${Math.round((Date.now() - t0) / 1000)}s`);
        a.ws.close(); b.ws.close();
    }
    // 4. Dice variant still works with a clock
    {
        const { a, b } = await game('dice', '5+0');
        check(a.state().variant === 'dice' && a.state().status === 'rolling' && a.state().clock?.active === 'white', 'dice room with clock');
        a.send({ t: 'roll' });
        const s = await a.until(x => x.status === 'moving');
        check(s.dice.length === 3, 'dice rolled');
        a.ws.close(); b.ws.close();
    }
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
    process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
