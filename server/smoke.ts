/* eslint-disable @typescript-eslint/no-explicit-any */
// End-to-end check against a running server: npx tsx server/smoke.ts ws://127.0.0.1:5080
import WebSocket from 'ws';
import { getLegalMoves } from '../src/lib/gameLogic';
import type { ServerMsg, RoomSnapshot } from '../src/lib/protocol';

const URL = process.argv[2] ?? 'ws://127.0.0.1:5080';
const ORIGIN = process.argv[3];
let failed = 0;
const check = (name: string, ok: boolean) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failed++; };

class Client {
    ws: WebSocket; last?: RoomSnapshot; errors: string[] = []; color?: string; token?: string; room?: string;
    constructor() { this.ws = new WebSocket(URL, ORIGIN ? { origin: ORIGIN } : undefined); this.ws.on('message', d => {
        const m: ServerMsg = JSON.parse(d.toString());
        if (m.t === 'state') this.last = m.s;
        if (m.t === 'joined') { this.color = m.color; this.token = m.token; this.room = m.room; }
        if (m.t === 'error') this.errors.push(m.code);
    }); }
    open() { return new Promise<void>((res, rej) => { this.ws.once('open', () => res()); this.ws.once('error', rej); }); }
    send(o: object) { this.ws.send(JSON.stringify(o)); return new Promise(r => setTimeout(r, 120)); }
}

(async () => {
    const a = new Client(); await a.open();
    await a.send({ t: 'create' });
    check('creator is white', a.color === 'white' && !!a.room);
    check('waiting: opponent not connected', a.last?.opponentConnected === false);

    await a.send({ t: 'roll' });
    check('cannot roll alone', a.errors.includes('illegal') && a.last?.status === 'rolling');

    const b = new Client(); await b.open();
    await b.send({ t: 'join', room: a.room });
    check('joiner is black', b.color === 'black');
    check('both see each other', a.last?.opponentConnected === true && b.last?.opponentConnected === true);

    const c = new Client(); await c.open();
    await c.send({ t: 'join', room: a.room });
    check('third player rejected (full)', c.errors.includes('full'));
    const d = new Client(); await d.open();
    await d.send({ t: 'join', room: 'ZZZZZZ' });
    check('unknown room rejected', d.errors.includes('no_room'));

    await b.send({ t: 'roll' });
    check('black cannot roll on white turn', b.errors.includes('illegal') && b.last?.dice.length === 0);

    await a.send({ t: 'move', from: { row: 6, col: 0 }, to: { row: 5, col: 0 } });
    check('move before roll rejected', a.last?.board[6][0]?.type === 'pawn');

    // Play (rolling + skipping when stuck) until the mover has a legal move.
    const by: Record<string, Client> = { white: a, black: b };
    let mv: any = null, mover: Client = a, skips = 0;
    for (let i = 0; i < 20 && !mv; i++) {
        mover = by[a.last!.turn];
        await mover.send({ t: 'roll' });
        const s = mover.last!;
        if (i === 0) check('roll gives 3 dice, both see the same', s.dice.length === 3 && JSON.stringify(s.dice) === JSON.stringify((mover === a ? b : a).last?.dice));
        for (let r = 0; r < 8 && !mv; r++) for (let col = 0; col < 8 && !mv; col++) {
            const p = s.board[r][col];
            if (p?.player === s.turn && s.dice.includes(p.type)) {
                const m = getLegalMoves(s.board, { row: r, col }, s.turn, s.dice);
                if (m.length) mv = { from: { row: r, col }, to: m[0] };
            }
        }
        if (!mv) {
            check('server says no legal moves (canMove=false)', s.canMove === false);
            const turnBefore = s.turn;
            await mover.send({ t: 'skip' });
            check('skip passes turn when stuck', mover.last!.turn !== turnBefore);
            skips++;
        }
    }
    const turn0 = mover.last!.turn;
    check('found a legal move', !!mv);
    const src = mv.from;
    const wrong = by[turn0 === 'white' ? 'black' : 'white'];
    await mover.send({ t: 'move', from: src, to: { row: src.row === 0 ? 7 : 0, col: src.col === 0 ? 7 : 0 } });
    check('illegal move rejected', mover.last?.turn === turn0 && !!mover.last?.board[src.row][src.col]);
    await wrong.send({ t: 'move', ...mv });
    check('opponent cannot move on my turn', mover.last?.turn === turn0 && !!mover.last?.board[src.row][src.col]);
    await mover.send({ t: 'skip' });
    check('cannot skip with legal moves', mover.last?.turn === turn0 && mover.last?.status === 'moving');
    await mover.send({ t: 'move', ...mv });
    check('legal move applied, turn passes', mover.last?.turn !== turn0 && mover.last?.status === 'rolling' && !mover.last?.board[src.row][src.col]);
    check('opponent sees the move', wrong.last?.turn !== turn0 && !wrong.last?.board[src.row][src.col]);

    // refresh: black reconnects with token
    const bTok = b.token; b.ws.close(); await new Promise(r => setTimeout(r, 200));
    check('white sees black offline', a.last?.opponentConnected === false);
    const b2 = new Client(); await b2.open();
    await b2.send({ t: 'join', room: a.room, token: bTok });
    check('black reclaims seat via token', b2.color === 'black' && a.last?.opponentConnected === true && b2.last?.board.length === 8);

    // bad payloads must not crash the server
    a.ws.send('not json'); a.ws.send(JSON.stringify({ t: 'move', from: { row: 'x' }, to: null }));
    await new Promise(r => setTimeout(r, 150));
    check('server survives garbage', a.ws.readyState === WebSocket.OPEN);

    [a, b2, c, d].forEach(x => x.ws.close());
    console.log(failed ? `${failed} FAILED` : 'ALL PASSED');
    process.exit(failed ? 1 : 0);
})();
