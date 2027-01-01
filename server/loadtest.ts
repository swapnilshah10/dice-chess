// Load on the game server itself: npx tsx server/loadtest.ts <games> <seconds>   Starts its own server on :5088 and plays Beginner games with human-like pauses.
import { spawn, execSync } from 'node:child_process';
import WebSocket from 'ws';
import { getLegalMoves } from '../src/lib/gameLogic';
const N = Number(process.argv[2] ?? 500), SEC = Number(process.argv[3] ?? 30), PORT = 5088;
const child = spawn(process.execPath, ['--import', 'tsx', 'server/index.ts'], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'inherit'] });
let live = 0, moves = 0, refused = 0, closed = 0; const reply: number[] = [];
function player(i: number) {
    const w = new WebSocket(`ws://127.0.0.1:${PORT}/ws`, { headers: { 'cf-connecting-ip': `10.1.${i >> 8}.${i & 255}` } }); let timer = false, sent = 0, acted = '', seated = false;
    w.on('open', () => w.send(JSON.stringify({ t: 'create', bot: 'beginner', pid: `load_${i}_${'x'.repeat(16)}` }))); w.on('close', () => closed++);
    w.on('message', d => { // a rematch sends joined again, so a game is counted once
        const m = JSON.parse(d.toString()); if (m.t === 'joined') { if (!seated) live++; seated = true; return; } if (m.t === 'error') return void refused++; if (m.t !== 'state') return; const s = m.s;
        if (sent) { reply.push(Date.now() - sent); sent = 0; }
        if (s.status === 'gameover') { if (acted !== 'over') { acted = 'over'; setTimeout(() => w.send(JSON.stringify({ t: 'rematch' })), 2000); } return; }
        if (s.turn !== s.you || timer) return;
        const send = (o: object) => { sent = Date.now(); w.send(JSON.stringify(o)); };
        if (s.status === 'rolling') { acted = ''; timer = true; return void setTimeout(() => { timer = false; send({ t: 'roll' }); }, 50); }
        timer = true;
        setTimeout(() => { timer = false; if (!s.canMove) return send({ t: 'skip' });
            const all: object[] = []; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (s.board[r][c]?.player === s.you) for (const to of getLegalMoves(s.board, { row: r, col: c }, s.you, s.dice, s.castling)) all.push({ from: { row: r, col: c }, to });
            moves++; send({ t: 'move', ...all[Math.floor(Math.random() * all.length)] }); }, 3000 + Math.random() * 6000);
    });
}
const cpu = () => { const [m, s] = execSync(`ps -o time= -p ${child.pid}`).toString().trim().split(':').slice(-2); return Number(m) * 60 + Number(s); };
child.stdout.on('data', async d => {
    if (!String(d).includes('dice-chess server on')) return;
    for (let i = 0; i < N; i++) { player(i); if (i % 25 === 24) await new Promise(r => setTimeout(r, 100)); }
    await new Promise(r => setTimeout(r, 4000)); const c0 = cpu(), m0 = moves, t0 = Date.now(); reply.length = 0;
    await new Promise(r => setTimeout(r, SEC * 1000)); const t = (Date.now() - t0) / 1000, used = cpu() - c0; reply.sort((a, b) => a - b);
    console.log(`${live} of ${N} games live, ${refused} errors, ${closed} dropped; ${((moves - m0) / t).toFixed(0)} player moves/s; server CPU ${(100 * used / t).toFixed(0)}% of one core, RAM ${Math.round(Number(execSync(`ps -o rss= -p ${child.pid}`)) / 1024)} MB; answer p50 ${reply[reply.length >> 1]} ms, p99 ${reply[Math.floor(reply.length * .99)]} ms`);
    child.kill(); process.exit(live === N && !refused && !closed ? 0 : 1);
});
