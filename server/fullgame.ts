/* eslint-disable @typescript-eslint/no-explicit-any */
// Plays complete random games through the server to game over, then votes a rematch.
import WebSocket from 'ws';
import { getLegalMoves, isValidMove } from '../src/lib/gameLogic';
import type { ServerMsg, RoomSnapshot } from '../src/lib/protocol';
const URL = process.argv[2] ?? 'ws://127.0.0.1:5080';
const mk = () => new Promise<{ ws: WebSocket; st: { s?: RoomSnapshot; color?: string; room?: string } }>(res => {
    const ws = new WebSocket(URL); const st: any = {};
    ws.on('message', d => { const m: ServerMsg = JSON.parse(d.toString()); if (m.t === 'state') st.s = m.s; if (m.t === 'joined') { st.color = m.color; st.room = m.room; } });
    ws.on('open', () => res({ ws, st }));
});
const tx = (c: any, o: object) => c.ws.send(JSON.stringify(o));
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
(async () => {
    const a = await mk(), b = await mk();
    tx(a, { t: 'create' }); await wait(100); tx(b, { t: 'join', room: a.st.room }); await wait(100);
    let moves = 0, skips = 0;
    for (let i = 0; i < 4000 && a.st.s!.status !== 'gameover'; i++) {
        const s = a.st.s!; const mover = [a, b].find(c => c.st.color === s.turn)!;
        if (s.status === 'rolling') tx(mover, { t: 'roll' });
        else if (!s.canMove) { tx(mover, { t: 'skip' }); skips++; }
        else {
            const all: any[] = [];
            for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = s.board[r][c];
                if (p?.player === s.turn && s.dice.includes(p.type)) for (const to of getLegalMoves(s.board, { row: r, col: c }, s.turn, s.dice)) all.push({ from: { row: r, col: c }, to }); }
            const checks = all.filter(x => { const nb = s.board.map(r => [...r]); const pc = nb[x.from.row][x.from.col]!; nb[x.to.row][x.to.col] = pc; nb[x.from.row][x.from.col] = null;
                let k: any = null; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (nb[r][c]?.type === 'king' && nb[r][c]?.player !== s.turn) k = { row: r, col: c };
                return k && isValidMove(nb, x.to, k, s.turn, [pc.type]); });
            const caps = checks.length && Math.random() < 0.9 ? checks : all.filter(x => s.board[x.to.row][x.to.col]); const pool = caps.length && Math.random() < 0.9 ? caps : all; const kc = all.filter(x => s.board[x.to.row][x.to.col]?.type === 'king'); const m = kc.length ? kc[0] : pool[Math.floor(Math.random() * pool.length)]; tx(mover, { t: 'move', ...m }); moves++;
        }
        await wait(3);
    }
    const s = a.st.s!;
    console.log(`gameover=${s.status === 'gameover'} winner=${s.winner} moves=${moves} skips=${skips}`);
    const aColor = a.st.color;
    tx(a, { t: 'rematch' }); await wait(100);
    console.log('votes after one:', a.st.s!.rematchVotes);
    tx(b, { t: 'rematch' }); await wait(150);
    const ok = a.st.s!.status === 'rolling' && a.st.s!.turn === 'white' && a.st.color !== aColor && a.st.s!.board[0][0]?.type === "king" || a.st.s!.board[7][4]?.type === "king";
    console.log('rematch reset + colours swapped:', ok, `(a was ${aColor}, now ${a.st.color})`);
    process.exit(s.status === 'gameover' && ok ? 0 : 1);
})();
