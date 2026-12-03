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

import { getLegalMoves } from '../src/lib/gameLogic';
import { INITIAL_BOARD } from '../src/lib/constants';
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

(async () => {
    // Chess
    {
        const { a, b } = await game('chess', '5+0');
        await mv(a, b, 'e2', 'e4');
        check(a.state().moves.length === 1, 'history records the move');
        a.send({ t: 'takeback' }); await b.until(s => s.takeback === 'white');
        check(b.state().takeback === 'white', 'opponent sees the request');
        b.send({ t: 'takeback_answer', ok: true });
        let s = await a.until(x => x.moves.length === 0);
        check(s.turn === 'white' && s.board[6][4]?.type === 'pawn' && !s.board[4][4] && s.takeback === null, 'accepted: pawn back on e2, white to move');
        check(s.clock && s.clock.active === 'white', 'clock handed back to white');
        b.send({ t: 'takeback' }); await wait(200);
        check(b.errors.some(e => /no move to take back/.test(e)), 'black has nothing to take back');

        // Two plies when it is your own turn; decline keeps everything
        await mv(a, b, 'e2', 'e4'); await mv(b, a, 'e7', 'e5');
        a.send({ t: 'takeback' }); await b.until(x => x.takeback === 'white');
        b.send({ t: 'takeback_answer', ok: false });
        s = await a.until(x => x.takeback === null);
        check(s.moves.length === 2 && s.turn === 'white', 'declined: nothing changes');
        a.send({ t: 'takeback' }); await b.until(x => x.takeback === 'white');
        a.send({ t: 'takeback_cancel' }); s = await b.until(x => x.takeback === null);
        check(s.moves.length === 2, 'cancelled request closes');
        a.send({ t: 'takeback' }); await b.until(x => x.takeback === 'white');
        b.send({ t: 'takeback_answer', ok: true });
        s = await a.until(x => x.moves.length === 0);
        check(s.turn === 'white' && s.board[6][4]?.type === 'pawn' && s.board[1][4]?.type === 'pawn' && !s.board[4][4] && !s.board[3][4], 'undid both plies on own turn');

        // Castling rights come back
        await mv(a, b, 'e2', 'e4'); await mv(b, a, 'e7', 'e5'); await mv(a, b, 'e1', 'e2');
        check(a.state().castling.wK === false, 'king move cost castling rights');
        a.send({ t: 'takeback' }); await b.until(x => x.takeback === 'white');
        b.send({ t: 'takeback_answer', ok: true });
        s = await a.until(x => x.moves.length === 2);
        check(s.castling.wK === true && s.castling.wQ === true && s.board[7][4]?.type === 'king' && s.turn === 'white', 'castling rights and king restored');
        // request limit + not allowed after the game ends
        a.send({ t: 'resign' }); await a.until(x => x.status === 'gameover');
        a.send({ t: 'takeback' }); await wait(200);
        check(a.errors.some(e => /not available/.test(e)), 'no takeback after game over');
        a.ws.close(); b.ws.close();
    }
    // Dice: the player keeps the same roll
    for (let attempt = 0; attempt < 30; attempt++) {
        const { a, b } = await game('dice', 'none');
        a.send({ t: 'roll' });
        const r = await a.until(x => x.status === 'moving');
        let from: any = null, to: any = null;
        for (let row = 0; row < 8 && !from; row++) for (let col = 0; col < 8 && !from; col++) {
            const p = r.board[row][col];
            if (p?.player === 'white' && r.dice.includes(p.type)) {
                const m = getLegalMoves(r.board, { row, col }, 'white', r.dice);
                if (m.length) { from = { row, col }; to = m[0]; }
            }
        }
        if (!from) { a.ws.close(); b.ws.close(); continue; } // this roll had no legal move: try a fresh game
        {
            const dice = [...r.dice];
            a.send({ t: 'move', from, to });
            await Promise.all([a.until(x => x.turn === 'black'), b.until(x => x.turn === 'black')]);
            check(a.state().moves.length === 1 && a.state().moves[0].d.length === 3, 'dice history stores the roll');
            a.send({ t: 'takeback' }); await b.until(x => x.takeback === 'white');
            b.send({ t: 'takeback_answer', ok: true });
            const s = await a.until(x => x.moves.length === 0);
            check(s.turn === 'white' && s.status === 'moving' && JSON.stringify(s.dice) === JSON.stringify(dice), 'dice: same roll, white to move again');
            check(JSON.stringify(s.board) === JSON.stringify(INITIAL_BOARD), 'dice: board restored');
        }
        a.ws.close(); b.ws.close();
        break;
    }
    console.log(fails ? `\n${fails} FAILED` : '\nall takeback tests passed');
    process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
